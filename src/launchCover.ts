// Black over Big Picture while a game just started is still coming in (launch.ts). Steam only puts a game's window in front
// once its app running page is up, so that page can't be held till the game's in: it's let go at the first window, and
// covered instead. Behind a window nothing of this is seen; between one closing and the next (a launcher or a small
// splash box, then the game) it's in place of Steam's logo, loading bar and bottom bar.
import { page } from "./cover";
import { getSettings } from "./settings";
import { playSound } from "./sound";
import { appRunning, beginStarting, drawnNow, endStarting, hasWindow, inGameOpen, loadingOpen, openOverStarting, quittingGame, showStarting, takeLaunchPress, watchMenuOpening, IN_GAME_ROUTE } from "./ingame";

declare const SteamClient: any;

const ID = "cross-deck-bar-launch-cover";
const STEAM_APPID = 769;
const LOOK_MS = 200;
const SHOW_MS = 30; // (whether it's seen: looked at more often)
const IN_MS = 20000; // the game's own window in front this long: it's in
const BARE_MS = 30000; // Big Picture in front this long: whatever Steam has there is shown
const MOST_MS = 5 * 60000;
// Launchers, by their program's name as gamescope tells it: in front, the game's not in yet.
// (upc.exe is Ubisoft Connect, seen on device 2026-12; the others are by name only.)
const LAUNCHERS = new Set(["upc.exe", "ubisoftconnect.exe", "eadesktop.exe", "epicgameslauncher.exe"]);

let drop = () => {};
let seen = false; // the XMB's been over this game while it came
let covered = 0; // the game the cover's for
const POPUP_AFTER_MS = 1000; // (its fade out)
let popupTill = 0; // one of Steam's pop-ups is up till then

/**
 * One of Steam's pop-ups is about to show (notifications.tsx). Over a game it brings Big Picture in front of the game's
 * window, the cover with it: a black screen (the first message after starting a game). Out of its way while it's up.
 */
export function popupComing(ms: number) {
  popupTill = Math.max(popupTill, Date.now() + ms + POPUP_AFTER_MS);
  const cover = page()?.getElementById(ID);
  if (cover && underPopup()) cover.style.display = "none";
}
// (with no window there's nothing behind it to show: it stays)
const underPopup = (): boolean => Date.now() < popupTill && hasWindow(covered);
/**
 * The XMB's about to be drawn over the game: the cover out of its way before that's painted. And from then on it isn't put
 * back over a window, or it's a black flash on the next opening (seen on device 2026-12).
 */
export function uncover() {
  const cover = page()?.getElementById(ID);
  if (!cover) return;
  seen = true;
  cover.style.display = "none";
}

const menuOpen = (): boolean => {
  try {
    return (globalThis as any).SteamUIStore.WindowStore.GamepadUIMainWindowInstance.MenuStore.GetOpenSideMenu() !== 0;
  } catch {
    return false;
  }
};

// Steam's loading page, under the cover or the XMB, takes the controller whenever the game has no window (between its
// launcher's and its own, say), and ○ there quits the game, unseen (seen on device 2026-12). Only then is a quit held
// back: with a window, or from another of Steam's pages or menus, it's one that was asked for (Steam's Exit Game was
// swallowed too, seen on device 2026-12). Returns what gives Steam its way back.
const unseenPage = (appid: number): boolean => {
  try {
    const win = (globalThis as any).SteamUIStore.WindowStore.GamepadUIMainWindowInstance;
    // (XMB in games off: games are Steam's own affair, nothing held back)
    return getSettings().inGame && !hasWindow(appid) && win.m_history?.location?.pathname === IN_GAME_ROUTE && !menuOpen();
  } catch {
    return false;
  }
};

function keepRunning(appid: number): () => void {
  const apps = SteamClient.Apps;
  const was = apps.TerminateApp;
  let gameid = "";
  try {
    gameid = String((globalThis as any).SteamUIStore.RunningApps.find((a: any) => a?.appid === appid)?.gameid ?? "");
  } catch {
    /* not known: by its app id */
  }
  let on = true;
  const mine = (id: any, ...rest: any[]) => {
    if (on && !quittingGame() && unseenPage(appid) && (String(id) === gameid || String(id) === String(appid))) return;
    return was.call(apps, id, ...rest);
  };
  apps.TerminateApp = mine;
  return () => {
    on = false;
    if (apps.TerminateApp === mine) apps.TerminateApp = was;
  };
}

/** Covers Big Picture till the game's settled in or closed; out of the way while the XMB or a menu of Steam's is up. */
export function coverTillGame(appid: number) {
  drop();
  const doc = page();
  if (!doc) return;
  const cover = doc.createElement("div");
  cover.id = ID;
  cover.style.cssText = "position:fixed;inset:0;background:#000;z-index:2147483000;pointer-events:none";
  doc.body.appendChild(cover);
  seen = false;
  covered = appid;
  const show = setInterval(() => {
    // (not out of the way till what takes its place is drawn, or Steam's page is seen between)
    cover.style.display = menuOpen() || (inGameOpen() && drawnNow()) || (seen && hasWindow(appid)) || underPopup() ? "none" : "";
  }, SHOW_MS);
  const from = Date.now();
  let front = { appid: STEAM_APPID, exe: "" };
  let since = from; // (how long what's in front has been)
  let handle: { unregister?: () => void } | undefined;
  try {
    handle = SteamClient.System.UI.RegisterForFocusChangeEvents((e: any) => {
      const app = e?.focusedApp;
      if (!app) return;
      const now = { appid: Number(app.appid), exe: String(app.strExeName ?? "").toLowerCase() };
      if (now.appid !== front.appid || now.exe !== front.exe) since = Date.now();
      front = now;
    });
  } catch {
    /* not told: it comes down after BARE_MS */
  }
  const look = setInterval(() => {
    const steam = front.appid === STEAM_APPID;
    const held = Date.now() - since;
    const used = menuOpen() || (inGameOpen() && !loadingOpen()); // (the loading screen alone: still waiting)
    if (used) since = Date.now();
    const settled = steam ? held > BARE_MS : !LAUNCHERS.has(front.exe) && held > IN_MS;
    if ((!used && settled) || Date.now() - from > MOST_MS || !appRunning(appid)) return drop();
    if (!used) showStarting(appid); // (no window: the loading screen, its clock and ○ with it)
  }, LOOK_MS);
  // (the Steam button between windows: the XMB, not Steam's menu)
  const unpress = takeLaunchPress(() => {
    if (openOverStarting(appid)) playSound("options");
  });
  const unwatch = watchMenuOpening(uncover);
  const letQuit = keepRunning(appid);
  beginStarting(appid);
  drop = () => {
    drop = () => {};
    letQuit();
    unpress();
    unwatch();
    endStarting(appid);
    clearInterval(look);
    clearInterval(show);
    handle?.unregister?.();
    cover.remove();
  };
}
