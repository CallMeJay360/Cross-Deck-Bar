// Quitting a game that's still starting, as a PS3 closes one (timed from a video of it): plain black while it closes,
// then the XMB comes back in steps: its background out of the black, the categories and clock, then the column sliding
// down into place (XMBHome draws those). Steam's loading screen is never seen in between.
import { page, xmbDrawn } from "./cover";
import { appRunning } from "./ingame";
import { signal } from "./signal";

const CLOSED_MS = 1200; // plain black this long from the game's being gone, however long it took to close
const NO_XMB_MS = 3000; // (no XMB to come back to: the black goes anyway)
const MOST_MS = 8000; // (nor is it ever left up, if the game won't close)
const UNDER_MS = 80; // (the XMB's own black drawn under this one before it goes)
export const ARRIVE_MS = 2600; // the XMB coming back
const ART_AFTER_MS = 3000; // the quit game's artwork, from when the XMB begins coming back: the theme's seen first
export const arrival = signal();
const OVERLAY = 2; // (Steam's composition state: its window drawn over the game's)
const REQUEST = "DeckyXMB-quit";
let release: (() => void) | undefined;

// The black is only seen over the game while Steam's window is drawn there, and the XMB closing lets go of that: held
// here too, or the game shows again while it closes (seen on device 2026-12).
function holdOverGame() {
  release?.();
  release = undefined;
  try {
    const store = (globalThis as any).SteamUIStore.WindowStore.GamepadUIMainWindowInstance.CompositionStateStore;
    store.AddMinimumCompositionStateRequest(OVERLAY, REQUEST);
    release = () => store.RemoveMinimumCompositionStateRequest(OVERLAY, REQUEST);
  } catch (e) {
    console.warn("[DeckyXMB] black not held over the game", e);
  }
}
let quit = 0; // the game quit, till another's been selected
let since = 0; // when the XMB began coming back
let black: HTMLElement | undefined;
let poll: ReturnType<typeof setInterval> | undefined;

export const comingBack = (): boolean => Date.now() - since < ARRIVE_MS;

/** How long the artwork of this game, now selected, waits yet (another selected: the quit one's is as ever after). */
export function artWait(appid: number | undefined): number {
  if (appid !== quit) {
    if (since) quit = 0;
    return 0;
  }
  return since ? Math.max(0, since + ART_AFTER_MS - Date.now()) : ART_AFTER_MS;
}

/** Black from now until this game's closed, then the XMB comes in. */
export function homeArrives(appid: number) {
  const doc = page();
  if (!doc?.body) return;
  clearInterval(poll);
  quit = appid;
  since = 0;
  black?.remove();
  black = doc.createElement("div");
  black.style.cssText = "position:fixed;inset:0;background:#000;z-index:2147483001";
  doc.body.appendChild(black);
  holdOverGame();
  const from = Date.now();
  let closed = 0;
  poll = setInterval(() => {
    const waited = Date.now() - from;
    if (!closed && !appRunning(appid)) closed = Date.now();
    const ready = !!closed && Date.now() - closed >= CLOSED_MS && (xmbDrawn() || waited >= NO_XMB_MS);
    if (!ready && waited < MOST_MS) return;
    clearInterval(poll);
    since = Date.now();
    arrival.notify();
    const gone = black;
    const letGo = release;
    release = undefined;
    setTimeout(() => {
      gone?.remove();
      letGo?.();
    }, UNDER_MS);
  }, 100);
}
