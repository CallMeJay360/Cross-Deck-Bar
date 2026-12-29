// Steam's install pop-up (its compatibility warning, then where to put the game), held back so the XMB can ask instead.
// Steam's install manager still runs the install: its two "is there something to show?" tests answer no while the XMB has
// it, and what it would then do at once (go ahead) waits for the XMB's answer. Its licence agreements are left to it.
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

export interface Hold {
  confirm: (drive: number) => void;
  cancel: () => void;
}

const METHODS = ["BShowDeckCompatForInstall", "BShowDiskSettingsForInstall", "StartRequestedInstall"] as const;
const ASKING_MS = 10000; // Steam hasn't got to its question: left to it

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
 * Asks Steam to install a game, and hands its questions over: `asked` once it's ready to be answered, `left` if it never
 * is (Steam is left to get on by itself). Null if Steam's install manager isn't found: nothing's been asked then.
 */
export function holdInstall(appid: number, asked: (a: Asked) => void, left: () => void): Hold | null {
  const m = manager();
  if (!m) return null;
  current?.cancel();
  let state: "waiting" | "asking" | "over" = "waiting";
  let display = 0;
  let warn = false;
  let request: any = null;
  const was = METHODS.map((k) => ({ k, own: Object.prototype.hasOwnProperty.call(m, k), f: m[k] }));
  const [deck, disk, start] = was.map((w) => w.f);
  const ours: any[] = [];
  const restore = () =>
    was.forEach((w, i) => {
      if (m[w.k] !== ours[i]) return; // (another has taken it over since)
      if (w.own) m[w.k] = w.f;
      else delete m[w.k];
    });
  const over = () => {
    state = "over";
    clearTimeout(late);
    restore();
    if (current === hold) current = null;
  };
  ours.push(
    (id: number, d: number) => {
      display = d;
      // (a Steam Machine's or Frame's warning is Steam's own to show: its pop-up's left to do it all)
      if (d === 3 || d === 4) {
        over();
        left();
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
      state = "asking";
      clearTimeout(late);
      try {
        const [drives, warning] = await Promise.all([drivesFor(request), warn ? warningFor(appid, display !== 1) : null]);
        if ((state as string) === "over") return;
        if (!drives.length) throw new Error("no drives");
        asked({ warning, drives, chosen: request.iInstallFolder, size: Number(request.nDiskSpaceRequired) || 0 });
      } catch (e) {
        console.warn("[DeckyXMB] install", e);
        // (nothing to show: it goes where Steam had it, as its own pop-up's Install would)
        over();
        void start.call(m);
        left();
      }
    },
  );
  METHODS.forEach((k, i) => (m[k] = ours[i]));

  const hold: Hold = {
    confirm: (drive) => {
      if (state !== "asking") return;
      state = "over";
      void (async () => {
        try {
          if (drive !== request.iInstallFolder) await SteamClient.Installs.SetInstallFolder(drive);
          await start.call(m);
        } catch (e) {
          console.warn("[DeckyXMB] install", e);
        } finally {
          over();
        }
      })();
    },
    cancel: () => {
      if (state === "over") return;
      over();
      SteamClient.Installs.CancelInstall();
      m.ResetInstallState?.();
    },
  };
  const late = setTimeout(() => {
    over();
    left();
  }, ASKING_MS);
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
