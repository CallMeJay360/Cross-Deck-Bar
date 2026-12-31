// The XMB over a running game, as the PS3 shows it when the PS button is pressed: here the Steam button.
// Steam keeps its /apprunning page, clear, over the game: in Game Mode in Big Picture's own window, and in Big Picture on
// the desktop in a window of the game's own (Steam's overlay). The XMB is drawn on it (index.tsx), and Steam asked meanwhile
// to show that page over the game and give it the controller, as it does for its own pages over one (its composition state).
// Steam's button is taken only then, on that page: anywhere else, or with a menu of Steam's open, it does what it always did.
// (Names confirmed on device 2026-12.)
import { homeArrives } from "./arrival";
import { tvAddresses } from "./tv";
import { webKey } from "./webApp";
import { call } from "@decky/api";
import { takeView } from "./bannerView";
import { showChat, wantChat } from "./chat";
import { openChat, openSteamChat } from "./inbox";
import { openTrophy, wantTrophy } from "./library";
import { getSettings, subscribeSettings } from "./settings";
import { signal } from "./signal";
import { hushSteamMoves, playSound } from "./sound";
import { watchHold } from "./steamButton";
import { mainHistory } from "./system";

declare const SteamClient: any;

export const IN_GAME_ROUTE = "/apprunning";
export const HOME_ROUTE = "/library/home";
const OVERLAY = 2; // Steam's composition states: Hidden, Notification, Overlay, Opaque, OverlayKeyboard
const REQUEST = "DeckyXMB";
const REQUEST_EDITOR = "DeckyXMB-editor";
const RETURN_HOLD_MS = 1000; // back from the layout editor: till the XMB has asked for itself
const HOME_PRESS_MS = 800; // (what the Steam button does to the page comes a moment after it)
const SHORTCUT = 1073741824; // (a non-Steam game's app type)
const GAME = 1;
const DEMO = 8;
const STEAM_APPID = 769; // (what's focused while Big Picture's in front)
const STEAM_KEY = 0; // (the Steam button, among Steam's system keys)
const MAIN_MENU = 1; // Steam's side menus: its main menu, and Quick Access (2)
const WATCH_MS = 1000;
const TWICE_MS = 350; // (one press told of twice, as with Remote Play Together's second controller: it opened and shut at once)
const OPENING_MS = 900; // (Steam's cursor sound for the XMB taking the focus comes within this: after 400 ms and more over a game, seen on device 2026-12)
const JUST_OPENED_MS = 700; // (Steam opening its menu as its overlay comes up, for the same press: not over the XMB)
const HOME_IN_MS = 700; // (gone there with the game still running: the XMB to have come up)

const steamUI = (): any => (globalThis as any).SteamUIStore;

/** Steam's windows that can be over a game: Big Picture's, and each game's overlay (outside Game Mode). */
function gameWindows(): any[] {
  try {
    const store = steamUI().WindowStore;
    const main = store.GamepadUIMainWindowInstance;
    return [...new Set([main, ...(store.SteamUIWindows ?? [])])].filter((w) => w?.MenuStore && (w === main || w.IsGamepadUIOverlayWindow?.()));
  } catch {
    return [];
  }
}

/** The game a window's over (its app id), if there's one. */
const gameOf = (win: any): number | undefined => Number(win?.MainRunningAppID) || undefined;

/** Whether an app's running. */
export function appRunning(appid: number): boolean {
  try {
    return steamUI().RunningApps.some((a: any) => a?.appid === appid);
  } catch {
    return false;
  }
}

/** The games running besides this one (not the tools and the like Steam counts as running). */
export function otherGames(appid: number): { appid: number; name: string }[] {
  try {
    return steamUI()
      .RunningApps.filter((a: any) => a?.appid !== appid && !Object.values(getSettings().tvShortcuts ?? {}).includes(a?.appid) && (a.app_type & (GAME | DEMO) || a.app_type === SHORTCUT))
      .map((a: any) => ({ appid: a.appid, name: String(a.display_name ?? "") }));
  } catch {
    return [];
  }
}

let openIn: any = null; // the window the XMB's open in, over its game
let menuPad: number | null = null; // the menu for the button held is what's open, for this controller (null: the XMB)
let openedAt = 0;
let resumed = false; // opened again where it was left (back from the layout editor), not afresh on the game
let homePressedAt = 0; // when the Steam button was last pressed
let toggledAt = 0; // when it last opened or shut the XMB over a game
const changed = signal();
// A trophy's page shown over the game, in the XMB's place (from its banner); "back": to the XMB, that having been open.
let trophyOver: { appid: number; back: boolean } | null = null;

// Whether what's opening is the XMB coming back to where it was with nobody asking for it (from the layout editor, say):
// it doesn't play its entrance again then.
let cameBack = false;
export const openedBack = (): boolean => cameBack;

function setOpen(win: any, again = false, pad: number | null = null, back = again) {
  if (!win) {
    trophyOver = null;
    loadingView = false;
  }
  if (openIn === win && menuPad === pad) return;
  menuPad = pad;
  resumed = again;
  cameBack = back;
  openIn = win;
  openedAt = Date.now();
  if (win) hushSteamMoves(OPENING_MS);
  changed.notify();
  if (win) setTimeout(() => drawAnew(win), DRAWN_MS);
}

// The plugin loaded with a game already on screen (an update or reload): Steam's page over it was drawn before this copy
// could put anything on it, so nothing would show. Gone to again (the same page: nothing moves), it's drawn with it.
const DRAWN_MS = 150; // (the XMB's up well within this, if it's coming)
let drawn = 0; // how many of what's over a game are on screen
export function drawnOverGame(): () => void {
  drawn++;
  return () => void drawn--;
}
export const drawnNow = (): boolean => drawn > 0;
function drawAnew(win: any) {
  if (drawn || openIn !== win || win.m_history?.location?.pathname !== IN_GAME_ROUTE) return;
  try {
    win.m_history.replace(IN_GAME_ROUTE);
  } catch (e) {
    console.warn("[DeckyXMB] the page over the game not drawn anew", e);
  }
}

export const closeInGame = () => setOpen(null);

/**
 * The XMB over a game that's only just started (the Steam button was for it while it came: launch.ts, launchCover.ts),
 * where it was left, window or no window. False if it can't be there (yet). Till it's in (endStarting), the button with
 * no window there goes between the XMB and the loading screen, in the same place; with one, to the game.
 */
export function openOverStarting(appid: number, quiet = false): boolean {
  try {
    const win = steamUI().WindowStore.GamepadUIMainWindowInstance;
    const s = getSettings();
    // (the loading screen's up: the XMB over it)
    if (openIn === win && loadingView && startingGame === appid) {
      loadingView = false;
      cameBack = quiet;
      toggledAt = Date.now();
      changed.notify();
      return true;
    }
    if (openIn || !s.enabled || !s.inGame || gameOf(win) !== appid) return false;
    if (win.m_history?.location?.pathname !== IN_GAME_ROUTE || win.MenuStore.GetOpenSideMenu() !== 0) return false;
    startingGame = appid;
    loadingView = false;
    toggledAt = Date.now();
    setOpen(win, true, null, quiet);
    return true;
  } catch {
    return false;
  }
}

let startingGame = 0; // the game still coming that the XMB was opened over
let loadingView = false; // the loading screen in the XMB's place
/**
 * A game's still coming (launchCover.ts), however the XMB over it is opened: Steam's loading page isn't drawn behind it
 * (one built as the launcher's window goes flashes the whole XMB, seen on device 2026-12).
 */
export function beginStarting(appid: number) {
  if (startingGame === appid) return;
  startingGame = appid;
  changed.notify();
}

export function endStarting(appid: number) {
  if (startingGame !== appid) return;
  startingGame = 0;
  if (loadingView) closeInGame();
}

/** A game still coming with no window (between its launcher's and its own): the loading screen, till one's there. */
export function showStarting(appid: number) {
  try {
    const win = steamUI().WindowStore.GamepadUIMainWindowInstance;
    const s = getSettings();
    if (openIn || !s.enabled || !s.inGame || gameOf(win) !== appid || hasWindow(appid)) return;
    if (win.m_history?.location?.pathname !== IN_GAME_ROUTE || win.MenuStore.GetOpenSideMenu() !== 0) return;
    startingGame = appid;
    loadingView = true;
    setOpen(win);
  } catch {
    /* the cover's there */
  }
}

/** Whether what's open over the game is just its loading screen. */
export const loadingOpen = (): boolean => !!openIn && loadingView;

// The XMB left over a game with no window yet: the loading screen takes its place (closed, Steam's own loading page
// would be seen before the cover was back over it).
function toLoading(win: any): boolean {
  if (!startingGame || loadingView || menuPad !== null || openIn !== win || gameOf(win) !== startingGame || hasWindow(startingGame)) return false;
  loadingView = true;
  hushSteamMoves(OPENING_MS); // (the controller going to it: not heard on top of the sound for it)
  changed.notify();
  return true;
}

// Whether what's open there is for a game still coming, with no window: the XMB or its loading screen.
const stillComing = (win: any): boolean =>
  !!startingGame && openIn === win && menuPad === null && gameOf(win) === startingGame && !hasWindow(startingGame);

// The Steam button then: from the one to the other.
function swapLoading(win: any) {
  if (Date.now() - toggledAt < TWICE_MS) return; // (one press, told of both ways)
  toggledAt = Date.now();
  playSound(loadingView ? "options" : "back");
  if (toLoading(win)) return;
  loadingView = false;
  cameBack = false;
  hushSteamMoves(OPENING_MS);
  changed.notify();
}

/** ○ on the XMB over a game, with nothing to back out of: to the game, or to its loading screen if it's still to come. */
export function backToGame() {
  if (!toLoading(openIn)) closeInGame();
}

/** Whether a game has a window to be seen behind the XMB. */
export function hasWindow(appid: number): boolean {
  try {
    return steamUI().WindowStore.GamepadUIMainWindowInstance.CompositionStateStore.BHasAnyFocusableWindowsForAppID(appid) !== false;
  } catch {
    return true;
  }
}

/** Whether the XMB (or its menu) is open over a game. */
export const inGameOpen = (): boolean => !!openIn;
/** ○ on the trophy page over the game: back to the XMB if that was open, else the game. */
export function leaveTrophy() {
  if (!trophyOver?.back) return closeInGame();
  trophyOver = null;
  cameBack = true;
  changed.notify();
}
/** What closes it only where it's open now (it can be opened over another game before this one's is taken down). */
export function inGameCloser(): () => void {
  const win = openIn;
  return () => {
    if (openIn === win) closeInGame();
  };
}

/**
 * For something of Steam's that takes the XMB's place over a game (Steamcord's view: going to it closes the XMB): returns
 * what opens the XMB again, where it was left. Nothing if it isn't open over a game.
 */
export function backOverGame(): (() => void) | undefined {
  const win = openIn;
  const appid = gameOf(win);
  if (!win || !appid) return undefined;
  // (not over one of Steam's menus or another page gone to meanwhile, nor a game that's gone)
  return () => void (!openIn && appRunning(appid) && canOpen(win) && setOpen(win, true));
}

/** Puts an XMB on screen to ask something on (installAsk.ts): returns how to take it down again, or nothing if it can't. */
export function xmbForAsking(): (() => void) | undefined {
  if (openIn) return menuPad === null && !trophyOver ? () => {} : undefined;
  if (atHome()) return () => {};
  const win = gameWindows().find(canOpen);
  if (!win) return undefined;
  setOpen(win);
  const close = inGameCloser();
  return close; // (back to the game)
}

// The menu for the button held, over the home screen's XMB (no game: just the system and the controller).
let homeReady = false; // (the XMB's there to show it over, not starting a game or the like)
let homePad: number | null = null; // it's open, for this controller
const homeChanged = signal();

export function useHomeMenu(): number | null {
  homeChanged.use();
  return homePad;
}
function setHomeMenu(pad: number | null) {
  if (homePad === pad) return;
  homePad = pad;
  openedAt = Date.now();
  homeChanged.notify();
}
export const closeHomeMenu = () => setHomeMenu(null);
export function setHomeReady(on: boolean) {
  homeReady = on;
  if (!on) closeHomeMenu();
}

// The Steam button pressed on the home screen: Steam's menu, unless what's open there (the Store) has a use for it.
let homePress: (() => boolean) | null = null;
/** `press`: whether it's been used. Returns what gives it back. */
export function takeHomePress(press: () => boolean): () => void {
  homePress = press;
  return () => {
    if (homePress === press) homePress = null;
  };
}

// The Steam button pressed while a game's still coming in, the screen black (launch.ts, launchCover.ts): the XMB, not
// Steam's menu.
let launchPress: (() => void) | null = null;
/** Returns what gives it back. */
export function takeLaunchPress(press: () => void): () => void {
  launchPress = press;
  return () => {
    if (launchPress === press) launchPress = null;
  };
}

// One of Steam's side menus about to open: the launch cover's out of the way first, or it's a black flash over the game
// (seen on device 2026-12).
let menuOpening: (() => void) | null = null;
/** Returns what gives it back. */
export function watchMenuOpening(f: () => void): () => void {
  menuOpening = f;
  return () => {
    if (menuOpening === f) menuOpening = null;
  };
}

/** Whether the home screen's XMB is what's in front (not a game over it, nor one of Steam's menus). */
function atHome(): boolean {
  try {
    const win = steamUI().WindowStore.GamepadUIMainWindowInstance;
    return (
      homeReady &&
      getSettings().enabled &&
      win.m_history?.location?.pathname === HOME_ROUTE &&
      win.MenuStore.GetOpenSideMenu() === 0 &&
      win.CompositionStateStore.GetCurrentlyFocusedAppidSubscribableValue().Value === STEAM_APPID &&
      // (on the desktop a game can be in front of Big Picture, on its home screen or not)
      (win.BrowserWindow.document.hasFocus() || !gameWindows().some(canOpen))
    );
  } catch {
    return false;
  }
}

/** The window the XMB is open in (Steam's own object for it), over a game; re-renders as it's opened and closed. */
export function useInGameWindow(): { browser: Window; appid: number; resumed: boolean; menuPad: number | null; trophy: number | null; loading: boolean; starting: boolean } | null {
  changed.use();
  const appid = gameOf(openIn);
  return openIn && appid ? { browser: openIn.BrowserWindow, appid, resumed, menuPad, trophy: trophyOver?.appid ?? null, loading: loadingView, starting: startingGame === appid } : null;
}

/** Whether the Steam button is the XMB's now: a game's on screen (not still starting), with no menu of Steam's over it. */
function canOpen(win: any): boolean {
  try {
    const s = getSettings();
    const app = gameOf(win);
    return (
      s.enabled &&
      s.inGame &&
      !!app &&
      win.m_history?.location?.pathname === IN_GAME_ROUTE &&
      win.MenuStore.GetOpenSideMenu() === 0 &&
      win.CompositionStateStore.BHasAnyFocusableWindowsForAppID(app)
    );
  } catch {
    return false;
  }
}

/** The controller goes to what's now shown over the game. */
export function focusInGame() {
  try {
    openIn?.FocusApplicationRoot?.();
  } catch {
    /* it has it */
  }
}

/** Has Steam show the XMB's window over its game, the controller going to it, till what's returned is called. */
export function overGame(): () => void {
  const win = openIn;
  const store = win?.CompositionStateStore;
  const app = gameOf(win);
  // (games that pause themselves under Steam's overlay do so under this too; a game's own overlay window tells it itself)
  const tell = (on: boolean) => {
    try {
      if (!win.IsGamepadUIOverlayWindow?.()) SteamClient.System.NotifyGameOverlayStateChanged(on, app);
    } catch {
      /* not told */
    }
  };
  let asked = false;
  let watch: { unregister?: () => void } | undefined;
  try {
    store.AddMinimumCompositionStateRequest(OVERLAY, REQUEST);
    asked = true;
    tell(true);
    win.HeaderStore?.IncrementHideHeader?.(); // (Steam's own clock and battery: the XMB has its bar there)
    win.FocusApplicationRoot?.();
    // (Steam's overlay put away some other way, from the keyboard say: the XMB with it)
    watch = SteamClient.Overlay?.RegisterForOverlayActivated?.(
      (_pid: number, appid: number, active: boolean, byUser: boolean) => appid === app && !active && byUser && openIn === win && closeInGame(),
    );
  } catch (e) {
    console.warn("[DeckyXMB] not shown over the game", e);
  }
  return () => {
    // (each on its own: the game's window may be gone already, and the rest's still to be done)
    const undo = (f: () => void) => {
      try {
        f();
      } catch {
        /* gone with it */
      }
    };
    undo(() => watch?.unregister?.());
    if (!asked) return;
    undo(() => store.RemoveMinimumCompositionStateRequest(OVERLAY, REQUEST));
    tell(false);
    undo(() => win.HeaderStore?.DecrementHideHeader?.());
  };
}

/** Puts `make(what was there)` in place of an object's method; returns what puts it back. */
function wrap(target: any, name: string, make: (next: (...a: any[]) => any) => (...a: any[]) => any): () => void {
  const own = Object.prototype.hasOwnProperty.call(target, name);
  const was = target[name];
  let on = true;
  const mine = make(was);
  // (another plugin may wrap this in turn: then it's left there, passing straight through)
  const put = function (this: any, ...a: any[]) {
    return (on ? mine : was).apply(this, a);
  };
  Object.defineProperty(target, name, { configurable: true, writable: true, enumerable: own, value: put });
  return () => {
    on = false;
    if (target[name] !== put) return;
    if (own) target[name] = was;
    else delete target[name];
  };
}

/** The Steam button while a trophy's or a message's banner is up: opens what it's about. False if there's none. */
function viewBanner(win: any): boolean {
  const view = takeView();
  if (!view) return false;
  if (view.kind !== "discord") playSound("options"); // (Steamcord's pop-up makes its own)
  closeHomeMenu();
  const overAGame = !!gameOf(win) && win.m_history?.location?.pathname === IN_GAME_ROUTE;
  if (view.kind === "discord") {
    openSteamChat(view.account); // (Steamcord's full chat, on that message)
  } else if (view.kind === "chat") {
    // (an XMB already up: there at once. Else it comes up on the message, over a game or at home)
    if (showChat(view.account)) return true;
    if (!wantChat(view.account)) openChat(view.account); // (Steam's own chat, then)
    else if (overAGame) setOpen(win);
    else mainHistory()?.push(HOME_ROUTE);
  } else if (overAGame) {
    // (drawn over the game, as the XMB is: going to Steam's page for it flashed Steam's own colour first)
    wantTrophy(view.trophy);
    trophyOver = { appid: view.appid, back: openIn === win };
    setOpen(win);
    changed.notify(); // (the XMB was open already, say)
  } else openTrophy(view.appid, view.trophy);
  return true;
}

/** Takes the Steam button in a window of Steam's; `used()`: a press Steam tells of now is the end of it held down. */
function hook(win: any, used: () => boolean, moused: () => boolean): () => void {
  let pressed = false; // (in the Steam button's own handling: Steam opens its main menu from there last)
  const undo = [
    wrap(
      win,
      "OnHomeButtonPressed",
      (next) =>
        function (this: any) {
          pressed = true;
          homePressedAt = Date.now();
          try {
            return next.call(this);
          } finally {
            pressed = false;
          }
        },
    ),
    wrap(
      win.MenuStore,
      "ToggleSideMenu",
      (next) =>
        function (this: any, menu: number, ...rest: any[]) {
          const ours = openIn === win && win.MenuStore.GetOpenSideMenu() === 0;
          if (pressed && menu === MAIN_MENU && moused()) return; // (the button was for the mouse)
          if (pressed && menu === MAIN_MENU && !used() && win.MenuStore.GetOpenSideMenu() === 0 && viewBanner(win)) return;
          if (pressed && ours && menuPad !== null && used()) return;
          if (pressed && menu === MAIN_MENU && homePad !== null && !openIn) {
            if (used()) return;
            playSound("back");
            return closeHomeMenu();
          }
          if (pressed && menu === MAIN_MENU && !openIn && homePress && atHome() && (used() || homePress())) return;
          if (pressed && menu === MAIN_MENU && !openIn && launchPress && getSettings().enabled && (getSettings().inGame || win.m_history?.location?.pathname !== IN_GAME_ROUTE) && win.MenuStore.GetOpenSideMenu() === 0 && !canOpen(win)) {
            return launchPress();
          }
          if (pressed && menu === MAIN_MENU && ours && stillComing(win)) return swapLoading(win);
          if (pressed && menu === MAIN_MENU && (ours || canOpen(win))) {
            if (Date.now() - toggledAt < TWICE_MS) return;
            toggledAt = Date.now();
            playSound(ours ? "back" : "options");
            setOpen(ours ? null : win);
            return;
          }
          return next.call(this, menu, ...rest);
        },
    ),
    // (Steam's main menu opened from the XMB: it takes its place)
    wrap(
      win.MenuStore,
      "OpenSideMenu",
      (next) =>
        function (this: any, menu: number, ...rest: any[]) {
          closeHomeMenu();
          if (menu === MAIN_MENU && openIn === win) {
            if (Date.now() - openedAt < JUST_OPENED_MS) return;
            closeInGame();
          }
          menuOpening?.();
          return next.call(this, menu, ...rest);
        },
    ),
  ];
  return () => undo.forEach((u) => u());
}

/** Takes the Steam button while the plugin's loaded (Steam's windows come and go: a game's overlay with the game). */
export function watchSteamButton(): () => void {
  const hooked = new Map<any, () => void>();
  // (held: its menu, in place of the XMB if that's open)
  const holder = () => (openIn && openIn.MenuStore.GetOpenSideMenu() === 0 ? openIn : gameWindows().find(canOpen));
  const hold = watchHold(
    () => !!openIn || atHome() || !!holder(),
    (pad) => {
      const home = !openIn && atHome();
      const win = home ? null : holder();
      if (!home && !win) return;
      playSound("options");
      if (home) setHomeMenu(pad);
      else setOpen(win, false, pad);
    },
  );
  const used = () => hold.heldNow() || Date.now() - openedAt < JUST_OPENED_MS;
  const look = () => {
    const now = gameWindows();
    for (const [win, unhook] of hooked) {
      if (now.includes(win)) continue;
      unhook();
      hooked.delete(win);
      if (openIn === win) closeInGame();
      stopReturn?.();
    }
    for (const win of now) {
      if (hooked.has(win)) continue;
      try {
        hooked.set(win, hook(win, used, hold.mousedNow));
      } catch (e) {
        hooked.set(win, () => {}); // (not tried over and over)
        console.warn("[DeckyXMB] Steam button not taken", e);
      }
    }
    hold.check();
  };
  look();
  const id = setInterval(look, WATCH_MS);
  // (with no window Steam doesn't pass the press on to Big Picture: only its system key is told of, seen on device 2026-12)
  let keys: { unregister?: () => void } | undefined;
  try {
    keys = SteamClient.System.UI.RegisterForSystemKeyEvents((e: any) => {
      if (e?.eKey === STEAM_KEY && openIn && stillComing(openIn)) swapLoading(openIn);
    });
  } catch {
    /* not there */
  }
  // (the plugin turned off: nothing of it left over a game, or the home screen)
  const unsub = subscribeSettings(() => {
    if (getSettings().enabled) return;
    stopReturn?.();
    closeHomeMenu();
    closeInGame();
  });
  return () => {
    unsub();
    clearInterval(id);
    keys?.unregister?.();
    hold.stop();
    hooked.forEach((unhook) => unhook());
    stopReturn?.();
    closeHomeMenu();
    closeInGame();
  };
}

let stopReturn: (() => void) | undefined;

/**
 * Opens the XMB again once Steam's layout editor is backed out of. Left with the Steam button it's the game instead, to try
 * the layout in (Steam's own: the button goes back to the editor after). Steam's overlay is kept up while the editor's
 * open, or it would be put away and brought back between the two.
 */
function returnFromEditor(win: any, appid: number) {
  stopReturn?.();
  const pad = menuPad; // (from the menu for the button held: back to that)
  const editor = `/app/${appid}/controllerconfigurator`;
  let inEditor = false;
  let held = false;
  const hold = (on: boolean) => {
    if (held === on) return;
    held = on;
    try {
      const store = win.CompositionStateStore;
      if (on) store.AddMinimumCompositionStateRequest(OVERLAY, REQUEST_EDITOR);
      else store.RemoveMinimumCompositionStateRequest(OVERLAY, REQUEST_EDITOR);
    } catch {
      /* the window's gone */
    }
  };
  const unlisten = win.m_history.listen((to: any, action: string) => {
    const was = inEditor;
    inEditor = !!to?.pathname?.startsWith(editor);
    if (inEditor) return hold(true);
    if (!was || to?.pathname !== IN_GAME_ROUTE || action !== "POP" || Date.now() - homePressedAt < HOME_PRESS_MS) return hold(false);
    stop(RETURN_HOLD_MS);
    if (appRunning(appid)) setOpen(win, true, pad);
  });
  const stop = (releaseAfter = 0) => {
    unlisten();
    if (stopReturn === stop) stopReturn = undefined;
    if (releaseAfter) setTimeout(() => hold(false), releaseAfter);
    else hold(false);
  };
  stopReturn = stop;
}

/**
 * Steam's controller layout editor for a game, in the window the XMB's open in (which it takes the place of).
 * The XMB isn't closed first, or Steam's overlay would be put away before the page is there.
 */
export function openControllerSettings(appid: number) {
  try {
    returnFromEditor(openIn, appid);
    openIn.Navigator.ControllerConfigurator.Main(appid);
  } catch {
    try {
      SteamClient.Apps.ShowControllerConfigurator(appid);
    } catch (e) {
      console.warn("[DeckyXMB] controller settings not opened", e);
    }
  }
}

/** From over a game (Game Mode) to the home screen's XMB, the game left running behind it; then does `then`, from there. */
export function goHomeThen(then: () => void) {
  try {
    mainHistory()?.push(HOME_ROUTE);
  } catch (e) {
    console.warn("[DeckyXMB] not gone home", e);
  }
  closeInGame(); // (after: the game isn't seen between the two)
  setTimeout(then, HOME_IN_MS);
}

let quitting = false; // (a quit asked for here, not by Steam's own loading page: launchCover.ts)
export const quittingGame = (): boolean => quitting;

/** Quits a game, as Steam's Exit Game does (one that Pause Games has frozen resumed first, or it couldn't close). */
export async function quitGame(appid: number) {
  homeArrives(appid);
  try {
    await call<[number], void>("resume_game", appid);
  } catch (e) {
    console.warn("[DeckyXMB] game not resumed", e);
  }
  // (a web app's browser is asked to quit first: Steam ending it looks to it like a crash)
  if (webKey(appid)) await call<[string[]], number>("close_web_apps", tvAddresses()).catch((e) => console.warn("[DeckyXMB] web app not closed", e));
  // (home first, or Steam's own pages are seen in the moment before Steam takes you there)
  try {
    const history = mainHistory();
    if (history && history.location?.pathname !== HOME_ROUTE) history.push(HOME_ROUTE);
  } catch (e) {
    console.warn("[DeckyXMB] not gone home", e);
  }
  closeInGame();
  try {
    const gameid = steamUI().RunningApps.find((a: any) => a?.appid === appid)?.gameid;
    quitting = true;
    if (gameid) SteamClient.Apps.TerminateApp(String(gameid), false);
  } catch (e) {
    console.warn("[DeckyXMB] game not quit", e);
  } finally {
    quitting = false;
  }
}
