// Holds a picture of the XMB over Steam's screen while the plugin is replaced (an update or reload), so that Steam's own
// home and Library aren't seen on the way: put up by the copy that's going, taken down by the new one once it's drawn.
// Also over the trip to Steamcord's full view (discord.tsx).
import { getSettings } from "./settings";
import { mainHistory } from "./system";

const ID = "cross-deck-bar-cover";
export const XMB = "[data-cdb-xmb]"; // the home screen's XMB (XMBHome.tsx)
const HOME = "/library/home";
const MOST_MS = 10000; // taken down regardless (the plugin removed, or no new copy came)
const SETTLE_MS = 600; // the new one's art and wave in
const FADE_MS = 200;
const LOOK_MS = 100;

export const page = (): Document | undefined => (globalThis as any).SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance?.BrowserWindow?.document;

/** Whether the XMB's home screen is drawn. */
export const xmbDrawn = (): boolean => !!page()?.querySelector(XMB);

/** Put the picture up, if the XMB's what is on screen (and Seamless Refresh is on, unless `always`). */
export function holdCover(always = false) {
  try {
    const doc = page();
    if (!(always || getSettings().seamlessRefresh) || !doc || doc.getElementById(ID) || mainHistory()?.location?.pathname !== HOME) return;
    const xmb = doc.querySelector<HTMLElement>(XMB);
    const at = xmb?.getBoundingClientRect();
    if (!xmb || !at?.width || !at.height) return;
    const picture = xmb.cloneNode(true) as HTMLElement;
    picture.removeAttribute("data-cdb-xmb");
    // (a copied wallpaper would load afresh from a server that's going down, and show the browser's error face: left
    // out, so it's black behind the menu until the new copy's is up)
    picture.querySelectorAll("iframe, video").forEach((e) => e.remove());
    // (a copied canvas is blank, so each is painted from the one it's a copy of)
    const canvases = xmb.querySelectorAll("canvas");
    picture.querySelectorAll("canvas").forEach((c, i) => c.getContext("2d")?.drawImage(canvases[i], 0, 0));
    const cover = doc.createElement("div");
    cover.id = ID;
    cover.style.cssText = `position:fixed;left:${at.left}px;top:${at.top}px;width:${at.width}px;height:${at.height}px;overflow:hidden;background:#000;z-index:2147483000;pointer-events:none;transition:opacity ${FADE_MS}ms`;
    const still = doc.createElement("style");
    // (as they ended, not played over again from the start)
    still.textContent = `#${ID} *{animation-delay:-1000s!important;animation-play-state:paused!important;transition:none!important}`;
    cover.append(picture, still);
    doc.body.appendChild(cover);
    setTimeout(() => cover.remove(), MOST_MS);
  } catch (e) {
    console.warn("[DeckyXMB] no picture held", e);
  }
}

const BLACK_MOST_MS = 4000;

/** Black over Steam's screen, while its own home is swapped for the XMB (back from desktop mode). */
export function holdBlack() {
  const doc = page();
  if (!doc?.body || doc.getElementById(ID)) return;
  const cover = doc.createElement("div");
  cover.id = ID;
  cover.style.cssText = `position:fixed;inset:0;background:#000;z-index:2147483000;pointer-events:none;transition:opacity ${FADE_MS}ms`;
  doc.body.appendChild(cover);
  setTimeout(() => cover.remove(), BLACK_MOST_MS);
}

/** Take it down once an XMB is drawn under it. */
export function dropCoverWhenDrawn(settle = SETTLE_MS) {
  const look = setInterval(() => {
    const doc = page();
    const cover = doc?.getElementById(ID);
    if (cover && !(mainHistory()?.location?.pathname === HOME && xmbDrawn())) return;
    clearInterval(look);
    if (!cover) return;
    setTimeout(() => {
      cover.style.opacity = "0";
      setTimeout(() => cover.remove(), FADE_MS);
    }, settle);
  }, LOOK_MS);
}

const POPUP = ".ModalOverlayContent.active"; // one of Steam's pop-up windows, open
const POPUP_MOST_MS = 1000;

/** How many of Steam's pop-up windows are open (one that's closing no longer counts). */
export const popups = (): number => page()?.querySelectorAll(POPUP).length ?? 0;

/** Take it down as soon as a pop-up opened from here on is up (the picture's over it till then), or after a second. */
export function dropCoverOncePopupUp() {
  const before = popups();
  const from = Date.now();
  const look = setInterval(() => {
    if (popups() <= before && Date.now() - from < POPUP_MOST_MS) return;
    clearInterval(look);
    page()?.getElementById(ID)?.remove();
  }, 16);
}
