// Steam's install pop-up (its compatibility warning, then where to put the game), held back so the XMB can ask instead.
// Steam's install manager still runs the install: its two "is there something to show?" tests answer no while the XMB has
// it, and what it would then do at once (go ahead) waits for the XMB's answer. A licence agreement it would show is
// hidden from what draws its pop-up, and the XMB asks that too, answering as Steam's own dialog does.
import { installGame } from "./downloads";
import { steamText } from "./steamText";
import { findExport, lookup } from "./webpack";

declare const SteamClient: any;
declare const appStore: any;
declare const appDetailsStore: any;

const manager = lookup<any>(() => {
  const is = (v: any) =>
    typeof v?.BShowDeckCompatForInstall === "function" && typeof v?.BShowDiskSettingsForInstall === "function" && typeof v?.StartRequestedInstall === "function";
  return findExport("BShowDiskSettingsForInstall", is);
});

export interface Drive {
  index: number;
  name: string;
  free: number;
  star: boolean; // (Steam's default: where it goes unless told otherwise)
  fits: boolean;
}

/** What Steam says of a game that isn't verified, in the pop-up's own words. */
export interface Warning {
  title: string;
  kind: "unknown" | "unsupported" | "playable";
  summary: string;
  notes: string[];
}

export interface Asked {
  warning: Warning | null;
  drives: Drive[];
  chosen: number; // (the drive Steam would use)
  size: number; // bytes (0: Steam doesn't say)
}

export interface Licence {
  id: string;
  url: string;
  version: number;
}

export interface Hold {
  confirm: (drive: number) => void;
  accept: () => void; // (every licence asked about)
  cancel: () => void;
}

export interface Asks {
  asked: (a: Asked) => void; // where to put it
  licences: (l: Licence[]) => void; // what has to be agreed to
  done: () => void; // nothing more to ask: it's installing, or Steam's been left to get on with it
}

const METHODS = ["BShowDeckCompatForInstall", "BShowDiskSettingsForInstall", "StartRequestedInstall", "GetInstallManager"] as const;
const ASKING_MS = 10000; // Steam hasn't got to a question: left to it
const AFTER_MS = 15000; // gone ahead, and neither a licence nor its end seen
const LOOK_MS = 100;
const CANCELLED_MS = 2000; // (its licence's pop-up stays hidden while Steam puts the install away)
// Steam's install states (EInstallMgrState)
const LICENCES = 8;
const ENDED = [9, 14, 15, 16]; // making it, done, failed, cancelled
const KEYS_AND_PASSWORDS = [4, 6, 12, 13]; // (Steam's own to ask)

async function warningFor(appid: number, os: boolean): Promise<Warning> {
  const o = appStore.GetAppOverviewByAppID(appid);
  const category = Number(os ? o?.steam_os_compat_category : o?.steam_deck_compat_category) || 0;
  const set = os ? "SteamOSCompatibility" : "SteamDeckVerified";
  const kind = category === 1 ? "unsupported" : category === 2 && !os ? "playable" : "unknown";
  const word = kind === "unsupported" ? "Unsupported" : kind === "playable" ? "Playable" : "Unknown";
  const device = os ? "devices running SteamOS" : "Steam Deck";
  let summary: string;
  if (kind === "unknown") {
    summary = steamText(`#${set}_DescriptionHeader_Unknown`, `Valve is still learning about this game. We do not currently have further information regarding ${device} compatibility.`);
  } else {
    const detail = steamText(
      `#${set}_DescriptionHeader_${word}`,
      kind === "unsupported" ? "Some or all of this game currently doesn't function." : "Some of this game may need changes to your settings.",
    );
    summary = steamText(`#${set}_DescriptionHeader`, `Our testing indicates that this game is %1$s on ${device}. %2$s`)
      .replace("%1$s", steamText(`#${set}_Category_${word}`, word))
      .replace("%2$s", detail);
  }
  let notes: string[] = [];
  try {
    const d: any = (await appDetailsStore.RequestAppDetails(appid)) ?? appDetailsStore.GetAppDetails?.(appid);
    const results: any[] = (os ? d?.vecSteamOSCompatTestResults : d?.vecDeckCompatTestResults) ?? [];
    notes = results.map((r) => steamText(r.test_loc_token, "")).filter(Boolean);
  } catch {
    /* no details: the summary says it */
  }
  return {
    title: steamText(`#${set}_Store_CompatSectionHeader_GamepadUI`, os ? "SteamOS Compatibility" : "Steam Deck Compatibility"),
    kind,
    summary: summary.replace(/<[^>]*>/g, ""),
    notes,
  };
}

async function drivesFor(request: any): Promise<Drive[]> {
  const folders: any[] = (await SteamClient.InstallFolder.GetInstallFolders()) ?? [];
  const need = Number(request.nDiskSpaceRequired) || 0;
  return folders
    .filter((f) => f.bIsMounted && (request.bCanChangeInstallFolder !== false || f.nFolderIndex === request.iInstallFolder))
    .map((f) => ({
      index: f.nFolderIndex,
      name: f.strUserLabel || (f.bIsFixed ? "Internal Drive" : "microSD Card"),
      free: Number(f.nFreeSpace) || 0,
      star: !!f.bIsDefaultFolder,
      fits: need < (Number(f.nFreeSpace) || 0),
    }));
}

let current: Hold | null = null;

/**
 * Asks Steam to install a game, and hands its questions over to `ask`. Null if Steam's install manager isn't found, or
 * the asking fails: nothing's been asked then.
 */
export function holdInstall(appid: number, ask: Asks): Hold | null {
  const m = manager();
  if (!m) return null;
  current?.cancel();
  let state: "waiting" | "drive" | "going" | "licences" | "over" = "waiting";
  let display = 0;
  let warn = false;
  let request: any = null;
  let licences: Licence[] = [];
  let late: ReturnType<typeof setTimeout> | undefined;
  let before = m.m_InstallManager; // (what's left of an install before this one, or answered: not to be read)
  const was = METHODS.map((k) => ({ k, own: Object.prototype.hasOwnProperty.call(m, k), f: m[k] }));
  const [deck, disk, start, installing] = was.map((w) => w.f);
  const ours: any[] = [];
  const restore = () =>
    was.forEach((w, i) => {
      if (m[w.k] !== ours[i]) return; // (another has taken it over since)
      if (w.own) m[w.k] = w.f;
      else delete m[w.k];
    });
  const over = (after = 0) => {
    state = "over";
    clearTimeout(late);
    clearInterval(looking);
    if (after) setTimeout(restore, after);
    else restore();
    if (current === hold) current = null;
  };
  const finish = () => {
    over();
    ask.done();
  };
  const wait = (ms: number) => {
    clearTimeout(late);
    late = setTimeout(finish, ms);
  };
  // Where Steam has got to, once it has nothing to ask about drives.
  const look = async () => {
    const r = m.m_InstallManager;
    if (!r || r === before || (state !== "waiting" && state !== "going")) return;
    const at = r.eInstallState;
    if (at === LICENCES && r.currentAppID === appid) {
      state = "licences";
      clearTimeout(late);
      try {
        licences = [...((await SteamClient.Apps.LoadEula(appid)) ?? [])];
        if ((state as string) !== "licences") return;
        if (!licences.length) throw new Error("no licences");
        ask.licences(licences);
      } catch (e) {
        console.warn("[DeckyXMB] licence", e);
        finish(); // (no longer hidden: Steam's own shows)
      }
    } else if (state === "going" && (ENDED.includes(at) || KEYS_AND_PASSWORDS.includes(at))) finish();
  };
  ours.push(
    (id: number, d: number) => {
      display = d;
      // (a Steam Machine's or Frame's warning is Steam's own to show: its pop-up's left to do it all)
      if (d === 3 || d === 4) {
        finish();
        return deck.call(m, id, d);
      }
      warn = !!deck.call(m, id, d);
      return false;
    },
    (e: any) => {
      if (e?.rgApps && !e.rgApps.some((a: any) => a.nAppID === appid)) return disk.call(m, e); // (another game's)
      request = e;
      return false;
    },
    async () => {
      if (state !== "waiting" || !request) return; // (asked again as the drive's set: answered already)
      state = "drive";
      clearTimeout(late);
      try {
        const [drives, warning] = await Promise.all([drivesFor(request), warn ? warningFor(appid, display !== 1) : null]);
        if ((state as string) !== "drive") return;
        if (!drives.length) throw new Error("no drives");
        ask.asked({ warning, drives, chosen: request.iInstallFolder, size: Number(request.nDiskSpaceRequired) || 0 });
      } catch (e) {
        console.warn("[DeckyXMB] install", e);
        // (nothing to show: it goes where Steam had it, as its own pop-up's Install would)
        state = "going";
        wait(AFTER_MS);
        void start.call(m);
      }
    },
    () => {
      const r = installing.call(m);
      // (what draws Steam's pop-up is told there's none, for this game's licence)
      return r?.eInstallState === LICENCES && r.currentAppID === appid ? null : r;
    },
  );
  METHODS.forEach((k, i) => (m[k] = ours[i]));
  const looking = setInterval(() => void look(), LOOK_MS);

  const hold: Hold = {
    confirm: (drive) => {
      if (state !== "drive") return;
      state = "going";
      wait(AFTER_MS);
      void (async () => {
        try {
          if (drive !== request.iInstallFolder) await SteamClient.Installs.SetInstallFolder(drive);
          await start.call(m);
        } catch (e) {
          console.warn("[DeckyXMB] install", e);
          finish();
        }
      })();
    },
    accept: () => {
      if (state !== "licences") return;
      before = m.m_InstallManager; // (Steam says the same till it has moved on: not asked twice)
      for (const l of licences) SteamClient.Apps.MarkEulaAccepted(appid, l.id, l.version);
      state = "going";
      wait(AFTER_MS);
      SteamClient.Installs.ContinueInstall();
    },
    cancel: () => {
      if (state === "over") return;
      over(CANCELLED_MS);
      SteamClient.Installs.CancelInstall();
      m.ResetInstallState?.();
    },
  };
  wait(ASKING_MS);
  current = hold;
  m.m_unAppIDExpectedInstall = appid; // (as Steam's own Install notes it: its tests go by this)
  try {
    installGame(appid);
  } catch (e) {
    console.warn("[DeckyXMB] install", e);
    over();
    return null;
  }
  return hold;
}

/** A licence's text, in a language it's given in, with the others it has. */
export async function readLicence(l: Licence, language: string): Promise<{ text: string; language: string; languages: string[] }> {
  const url = new URL(l.url.replace("http://", "https://"));
  url.searchParams.append("eulaLang", language);
  url.searchParams.append("json", "1");
  const d: any = await (await fetch(url.toString())).json();
  if (!d?.content) throw new Error("no text");
  // (in BBCode, as Steam draws it: only the words are kept)
  const text = String(d.content)
    .replace(/\r/g, "")
    .replace(/\[\*\]/g, "•  ")
    .replace(/\[\/?(b|i|u|h\d|list|olist|url|img|p|table|tr|td|th|strike|quote|code|hr|noparse|c|center)(=[^\]]*)?\]/gi, "");
  return { text, language: String(d.eulaLang || language), languages: d.rgLanguages ?? [] };
}
