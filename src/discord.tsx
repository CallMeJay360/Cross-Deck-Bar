// The Steamcord plugin (Discord in Game Mode), worked with as it is: nothing of it is changed or called but what it puts
// out for Steam. It gives Steam each Discord notification as a message from a made-up friend, with an account number
// from a range of its own, and takes over Steam's "open this friend's chat" for those (inbox.ts, openSteamChat).
import { Navigation } from "@decky/ui";
import { dropCoverOncePopupUp, holdCover } from "./cover";
import { freezeBehindPopup } from "./freeze";

// Steamcord's made-up accounts (src/notify.ts of Steamcord: FAKE_ACCOUNT_BASE and MASK).
const FIRST = 0xde000000;
const LAST = 0xde0fffff;

/** Whether Steamcord is running. */
export const hasSteamcord = (): boolean => typeof (globalThis as any).STEAMCORD?.dispatchNotification === "function";

/** Whether a friend message is really one of Steamcord's. */
export const isDiscordAccount = (account: number): boolean => hasSteamcord() && account >= FIRST && account <= LAST;

/**
 * Steamcord's full view, by the address it has for Steam's menu entry (it opens the view and goes back). A still of the
 * XMB is held till the view's up, or the screen flashed black. `closed`: called as the view goes.
 */
export function openSteamcord(closed?: () => void) {
  try {
    holdCover(true);
    dropCoverOncePopupUp();
    freezeBehindPopup(closed);
    Navigation.Navigate("/discord");
  } catch (e) {
    console.warn("[DeckyXMB] Steamcord not opened", e);
  }
}

// Discord's mark, from Font Awesome Free 6.7.2 (CC BY 4.0: see NOTICE).
const MARK =
  "M524.531,69.836a1.5,1.5,0,0,0-.764-.7A485.065,485.065,0,0,0,404.081,32.03a1.816,1.816,0,0,0-1.923.91,337.461,337.461,0,0,0-14.9,30.6,447.848,447.848,0,0,0-134.426,0,309.541,309.541,0,0,0-15.135-30.6,1.89,1.89,0,0,0-1.924-.91A483.689,483.689,0,0,0,116.085,69.137a1.712,1.712,0,0,0-.788.676C39.068,183.651,18.186,294.69,28.43,404.354a2.016,2.016,0,0,0,.765,1.375A487.666,487.666,0,0,0,176.02,479.918a1.9,1.9,0,0,0,2.063-.676A348.2,348.2,0,0,0,208.12,430.4a1.86,1.86,0,0,0-1.019-2.588,321.173,321.173,0,0,1-45.868-21.853,1.885,1.885,0,0,1-.185-3.126c3.082-2.309,6.166-4.711,9.109-7.137a1.819,1.819,0,0,1,1.9-.256c96.229,43.917,200.41,43.917,295.5,0a1.812,1.812,0,0,1,1.924.233c2.944,2.426,6.027,4.851,9.132,7.16a1.884,1.884,0,0,1-.162,3.126,301.407,301.407,0,0,1-45.89,21.83,1.875,1.875,0,0,0-1,2.611,391.055,391.055,0,0,0,30.014,48.815,1.864,1.864,0,0,0,2.063.7A486.048,486.048,0,0,0,610.7,405.729a1.882,1.882,0,0,0,.765-1.352C623.729,277.594,590.933,167.465,524.531,69.836ZM222.491,337.58c-28.972,0-52.844-26.587-52.844-59.239S193.056,219.1,222.491,219.1c29.665,0,53.306,26.82,52.843,59.239C275.334,310.993,251.924,337.58,222.491,337.58Zm195.38,0c-28.971,0-52.843-26.587-52.843-59.239S388.437,219.1,417.871,219.1c29.667,0,53.307,26.82,52.844,59.239C470.715,310.993,447.538,337.58,417.871,337.58Z";

/** The mark in the box of the XMB's icons (64 by 64). */
export const discordPath = <path fill="currentColor" transform="translate(4 9.6) scale(0.0875)" d={MARK} />;
