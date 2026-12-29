// Cross-Deck-Bar's own updates: looks for a newer release on its GitHub, and hands the checked download to Decky,
// which installs it (main.py, py_modules/selfupdate.py).
import { call, toaster } from "@decky/api";
import { signal } from "./signal";
import { getSettings } from "./settings";
import { sleepManager } from "./shuffle";
import { isNewer } from "./updates";

declare const SteamClient: any;
declare const __PLUGIN_NAME__: string;
declare const __PLUGIN_VERSION__: string; // (package.json's, set as it's built)

const KEY = "DeckyXMB.selfUpdate";
const FIRST_CHECK_MS = 20000; // (Wi-Fi's up by then)
const WAKE_CHECK_MS = 15000; // (and back after a sleep)
const GAME_CHECK_MS = 3000; // (the home screen's back)
const RETRY_MS = [30000, 60000, 180000]; // (the Deck can be a while getting back online)
const EVERY_MS = 6 * 60 * 60 * 1000;
const DECKY_UPDATE = 2; // Decky's PluginInstallType.UPDATE
const DECKY_PROMPT = "loader/add_plugin_install_prompt"; // what Decky's backend sends to have its box shown
const KEPT_MS = 10 * 60 * 1000; // an update under way is forgotten after this

export interface SelfUpdate {
  current: string; // the version that's here
  latest: string; // the newest released ("": not known)
  notes: string;
  checked: number | null; // unix seconds of the last check that got through
  checking: boolean;
  error: string | null;
}

const kept = (): Partial<SelfUpdate> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
};

// (the version is this copy's own, not kept: after an update the kept one would be the old one)
let state: SelfUpdate = { latest: "", notes: "", checked: null, ...kept(), current: __PLUGIN_VERSION__, checking: false, error: null };
export const OFFLINE = "you're offline"; // (as selfupdate.py words it)
const changes = signal();
const set = (next: Partial<SelfUpdate>) => {
  state = { ...state, ...next };
  changes.notify();
};

export const selfUpdate = () => state;
export const useSelfUpdate = changes.use;
export const updateAvailable = () => !!state.latest && isNewer(state.latest, state.current);

const because = (e: unknown) => (e instanceof Error ? e.message : String(e));

let checking: Promise<boolean> | null = null;
let asked = false; // (someone's waiting on the check: else a failure is let pass, as offline is nothing wrong)
/** Ask GitHub for the newest release (once at a time); whether it got through. `quiet`: a check of its own accord, which says nothing if it can't. */
export function checkSelfUpdate(quiet = false): Promise<boolean> {
  asked ||= !quiet;
  checking ??= (async () => {
    set({ checking: true, error: null });
    let through = false;
    try {
      const r = await call<[], { current: string; version?: string; notes?: string; error?: string }>("check_update");
      if (!r?.version) set({ current: r?.current ?? state.current, error: asked ? (r?.error ?? "it couldn't be checked for") : null });
      else {
        set({ current: r.current, latest: r.version, notes: r.notes ?? "", checked: Math.floor(Date.now() / 1000) });
        through = true;
        const { latest, notes, checked } = state;
        localStorage.setItem(KEY, JSON.stringify({ latest, notes, checked }));
      }
    } catch (e) {
      set({ error: asked ? because(e) : null });
    } finally {
      set({ checking: false });
      checking = null;
      asked = false;
    }
    return through;
  })();
  return checking;
}

/**
 * For an update already agreed to on the XMB's own page: Decky's box for exactly this download (name, version and
 * checksum) is answered without being shown; anything else asked meanwhile goes to Decky as ever. If Decky's parts
 * aren't as expected, nothing's changed and its box shows. Returns what puts Decky's listener back, and whether it was
 * answered.
 */
function answerDecky(backend: any, version: string, sha256: string) {
  let answered = false;
  const theirs: any[] = [...(backend.eventListeners?.get?.(DECKY_PROMPT) ?? [])];
  const ours = (name: string, asked: string, requestId: string, hash: string, type: number) => {
    if (name !== __PLUGIN_NAME__ || asked !== version || hash !== sha256) return theirs.forEach((l) => l(name, asked, requestId, hash, type));
    answered = true;
    restore();
    // (not waited for: it only returns once the plugin's been replaced)
    void backend.call("utilities/confirm_plugin_install", requestId).catch((e: unknown) => console.warn("[DeckyXMB] update not confirmed", e));
  };
  let swapped = false;
  const restore = () => {
    if (!swapped) return;
    swapped = false;
    backend.removeEventListener(DECKY_PROMPT, ours);
    theirs.forEach((l) => backend.addEventListener(DECKY_PROMPT, l));
  };
  if (theirs.length && backend.addEventListener && backend.removeEventListener) {
    swapped = true;
    theirs.forEach((l) => backend.removeEventListener(DECKY_PROMPT, l));
    backend.addEventListener(DECKY_PROMPT, ours);
  }
  return { restore, answered: () => answered };
}

/**
 * Download the newest release and have Decky install it. `onPercent`: how far the download is. `agreed`: it's been said
 * yes to already, so Decky's box isn't shown. Returns once Decky's been asked, with whether it was answered for you
 * (else its box is up); throws with why not.
 */
export async function installSelfUpdate(onPercent: (pct: number) => void = () => {}, agreed = false): Promise<boolean> {
  const timer = setInterval(() => void call<[], number>("update_progress").then((p) => onPercent(p ?? 0), () => {}), 250);
  try {
    const r = await call<[], { version?: string; path?: string; sha256?: string; error?: string }>("download_update");
    if (!r?.path) throw new Error(r?.error ?? "the download failed");
    onPercent(100);
    const backend = (globalThis as any).DeckyBackend;
    if (!backend?.call) throw new Error("Decky's installer isn't available");
    const decky = agreed ? answerDecky(backend, r.version!, r.sha256!) : null;
    try {
      await backend.call("utilities/install_plugin", `file://${r.path}`, __PLUGIN_NAME__, r.version, r.sha256, DECKY_UPDATE);
      return !!decky?.answered();
    } finally {
      decky?.restore();
    }
  } finally {
    clearInterval(timer);
  }
}

// An update started from the XMB's page is noted on Steam's window, which outlasts the copy of the plugin that asked.
interface Under {
  version: string;
  at: number;
  done: boolean; // the new copy has started
}
const under = (): Under | null => {
  const u: Under | undefined = (globalThis as any).__crossDeckBarUpdate;
  return u && Date.now() - u.at < KEPT_MS ? u : null;
};
export const expectUpdate = (version: string) => void ((globalThis as any).__crossDeckBarUpdate = { version, at: Date.now(), done: false });
export const forgetUpdate = () => void delete (globalThis as any).__crossDeckBarUpdate;
/** The version that's just been installed from the XMB, its page not yet left (null: none). */
export const justUpdated = (): string | null => (under()?.done ? under()!.version : null);
/** Called as a copy of the plugin starts: whether it's the one an update from the XMB's page was waiting for. */
export function arrivedAsUpdate(): boolean {
  const u = under();
  if (!u || u.done) return false;
  u.done = true;
  return true;
}

/** Whether Steam says there's a network to ask over (not in Offline Mode, or with Wi-Fi off or not connected). */
function deckOnline(): boolean {
  try {
    const g = globalThis as any;
    return !g.App?.BIsOfflineMode?.() && g.SystemNetworkStore?.hasNetworkConnection !== false;
  } catch {
    return true; // (not known: asked, and GitHub's answer tells)
  }
}

/**
 * Looks while the plugin's on: as Steam starts (power on, back from desktop mode, another account), as a game closes, on
 * waking, and every few hours; says so once when there's a newer version. Returns what stops it.
 */
export function watchSelfUpdate(): () => void {
  let stopped = false;
  const look = async (tries = 0) => {
    if (!getSettings().enabled) return;
    // (nothing's sent while offline)
    if (!deckOnline() || !(await checkSelfUpdate(true))) {
      // (still connecting, say: seen to again shortly, then left till the next time)
      if (!stopped && tries < RETRY_MS.length) lookIn(RETRY_MS[tries], tries + 1);
      return;
    }
    const told = globalThis as any;
    if (!updateAvailable() || told.__crossDeckBarTold === state.latest) return;
    told.__crossDeckBarTold = state.latest;
    toaster.toast({ title: "Cross-Deck-Bar", body: `Version ${state.latest} is available. Update it in Settings.` });
  };
  let soon = setTimeout(() => void look(), FIRST_CHECK_MS);
  const lookIn = (ms: number, tries = 0) => {
    clearTimeout(soon);
    soon = setTimeout(() => void look(tries), ms);
  };
  const often = setInterval(() => void look(), EVERY_MS);
  const subs: any[] = [];
  // Neither is worth the plugin failing to load over, if Steam's internals have changed.
  const watch = (what: string, register: () => any) => {
    try {
      subs.push(register());
    } catch (e) {
      console.warn(`[DeckyXMB] update check: ${what}`, e);
    }
  };
  watch("games", () => SteamClient.GameSessions.RegisterForAppLifetimeNotifications((n: any) => n && !n.bRunning && lookIn(GAME_CHECK_MS)));
  watch("wake", () =>
    sleepManager()?.RegisterForNotifyResumeFromSuspend(() => {
      lookIn(WAKE_CHECK_MS);
      return 1; // (handled: Steam's EResult OK)
    }),
  );
  return () => {
    stopped = true;
    clearTimeout(soon);
    clearInterval(often);
    subs.forEach((s) => s?.unregister?.());
  };
}
