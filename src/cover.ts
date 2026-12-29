// Holds a picture of the XMB over Steam's screen while the plugin is replaced (an update or reload), so that Steam's own
// home and Library aren't seen on the way: put up by the copy that's going, taken down by the new one once it's drawn.
import { getSettings } from "./settings";
import { mainHistory } from "./system";

const ID = "cross-deck-bar-cover";
const XMB = "[data-cdb-xmb]"; // the home screen's XMB (XMBHome.tsx)
const HOME = "/library/home";
const MOST_MS = 10000; // taken down regardless (the plugin removed, or no new copy came)
const SETTLE_MS = 600; // the new one's art and wave in
const FADE_MS = 200;
const LOOK_MS = 100;

const page = (): Document | undefined => (globalThis as any).SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance?.BrowserWindow?.document;

/** Whether the XMB's home screen is drawn. */
export const xmbDrawn = (): boolean => !!page()?.querySelector(XMB);

/** Put the picture up, if the XMB's what is on screen (and Seamless Refresh is on). */
export function holdCover() {
  try {
    const doc = page();
    if (!getSettings().seamlessRefresh || !doc || doc.getElementById(ID) || mainHistory()?.location?.pathname !== HOME) return;
    const xmb = doc.querySelector<HTMLElement>(XMB);
    const at = xmb?.getBoundingClientRect();
    if (!xmb || !at?.width || !at.height) return;
    const picture = xmb.cloneNode(true) as HTMLElement;
    picture.removeAttribute("data-cdb-xmb");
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

/** Take it down once an XMB is drawn under it. */
export function dropCoverWhenDrawn() {
  const look = setInterval(() => {
    const doc = page();
    const cover = doc?.getElementById(ID);
    if (cover && !(mainHistory()?.location?.pathname === HOME && xmbDrawn())) return;
    clearInterval(look);
    if (!cover) return;
    setTimeout(() => {
      cover.style.opacity = "0";
      setTimeout(() => cover.remove(), FADE_MS);
    }, SETTLE_MS);
  }, LOOK_MS);
}
