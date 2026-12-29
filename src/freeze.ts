// The XMB held still behind one of Steam's pop-ups that covers it (Steamcord's view and chat): once the pop-up has
// faded in, the wave, an animated theme and the XMB's own animations stop where they are, and go on from there as the
// pop-up starts to close. Nothing jumps: what's frozen is what's on screen.
// Meanwhile Steam's top bar is away, and Steamcord's full view or single chat is given the room (less the on-screen keyboard's).
import { page, popups, XMB } from "./cover";

const EITHER = `${XMB}, [data-cdb-ingame]`; // the home screen's XMB, or the one over a game

const UP_MOST_MS = 1500; // no pop-up by then: none is coming
const FADE_IN_MS = 1500; // (well past its opening: held any sooner it looked like a stall)
const LOOK_MS = 50;

// Steamcord's full view holds itself to 80% of the screen (its .sc-xv-side is the column down its left): given all but
// the same small margin above and below, while it's opened from here. It follows the pop-up's box (100cqh), which Steam
// shortens for the keyboard: but only a moment after the keyboard starts up, so the view is told of it at once
// (`keyboard`: the height that will be left), and slides with it.
// Its single chat (ChatView, on its own) is 70% of the screen in Steam's dialog: given the same margins, and a
// little more width.
const CHAT = `#steamcord-root-fs[style*="70vh"]`; // (in the full view it has no height of its own)
const roomFor = (keyboard: number) => {
  const room = keyboard ? `min(${keyboard}px, 100cqh)` : "100cqh";
  return `.ModalOverlayContent > div:has(.sc-xv-side) { padding-top: 0 !important; padding-bottom: 0 !important; container-type: size !important; }
.DialogContent:has(.sc-xv-side) { padding-top: 0 !important; padding-bottom: 0 !important; margin-top: 0 !important; margin-bottom: 0 !important; }
html body .ModalOverlayContent .Panel:has(> .sc-xv-side) { height: calc(${room} - 32px) !important; margin-top: 16px !important; transition: height .2s ease-out; }
.ModalOverlayContent > div:has(${CHAT}) { padding-top: 0 !important; padding-bottom: 0 !important; container-type: size !important; }
html body .ModalOverlayContent .DialogContent:has(${CHAT}) { width: 84vw !important; max-width: 84vw !important; min-width: 0 !important; box-sizing: border-box !important; margin-top: 16px !important; margin-bottom: 0 !important; padding-top: 12px !important; padding-bottom: 12px !important; align-self: flex-start !important; }
html body .ModalOverlayContent .DialogContent:has(${CHAT}) .DialogContent_InnerWidth { width: 100% !important; max-width: none !important; }
html body .ModalOverlayContent div:has(> ${CHAT}) { max-width: none !important; }
html body .ModalOverlayContent ${CHAT} { height: calc(${room} - 110px) !important; transition: height .2s ease-out; }`;
};
const ABOVE_KEYBOARD = 338 / 577; // of the screen's height (measured on the Deck)
const KEYBOARD_LOOK_MS = 16;

let restore: (() => void) | undefined;

/** Steam's top bar away and the view its room, till restore() (each undone on its own). */
function makeRoom() {
  const doc = page();
  const win = (globalThis as any).SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance;
  const header = win?.HeaderStore;
  const style = doc?.createElement("style");
  let typing: boolean | undefined;
  const fit = () => {
    const open = !!win?.m_VirtualKeyboardManager?.m_bIsInlineVirtualKeyboardOpen?.m_currentValue;
    if (!style || open === typing) return;
    typing = open;
    style.textContent = roomFor(open ? Math.round((win.BrowserWindow?.innerHeight ?? 0) * ABOVE_KEYBOARD) : 0);
  };
  fit();
  if (style) doc!.head.appendChild(style);
  const keyboard = setInterval(fit, KEYBOARD_LOOK_MS);
  const hid = typeof header?.IncrementHideHeader === "function";
  if (hid) header.IncrementHideHeader();
  restore = () => {
    restore = undefined;
    clearInterval(keyboard);
    style?.remove();
    if (hid) header.DecrementHideHeader();
  };
}

let frozen = false;
/** Whether what's drawn frame by frame (Wave.tsx, DynamicBackground.tsx) is to hold. */
export const isFrozen = () => frozen;

function freeze(on: boolean) {
  frozen = on;
  page()?.querySelector(EITHER)?.toggleAttribute("data-cdb-frozen", on); // (its CSS animations: XMBHome.tsx)
}

let look: ReturnType<typeof setInterval> | undefined;

/** To be called before the pop-up's asked for. `closed`: called once it's been up and has gone. */
export function freezeBehindPopup(closed?: () => void) {
  clearInterval(look);
  freeze(false);
  restore?.();
  makeRoom();
  const before = popups();
  const from = Date.now();
  let up = 0; // when it was seen
  look = setInterval(() => {
    if (popups() > before) {
      up ||= Date.now();
      if (!frozen && Date.now() - up >= FADE_IN_MS) freeze(true);
    } else if (up || Date.now() - from > UP_MOST_MS) {
      clearInterval(look);
      freeze(false);
      restore?.();
      if (up) closed?.();
    }
  }, LOOK_MS);
}
