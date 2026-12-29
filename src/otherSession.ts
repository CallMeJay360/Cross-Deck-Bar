// Steam's "You are logged in on another computer already playing…" box, held back so the XMB can ask instead (launch.ts).
// Steam hands each launch's questions to an object of its own for that launch: its answer to this one question is put
// aside on it, and the rest go on to Steam as before. If it isn't found, Steam's box shows as it always has.
import { steamText } from "./steamText";
import { findExport, lookup } from "./webpack";

declare const SteamClient: any;

export const OTHER_SESSION = "KickingOtherSession"; // Steam's name for the question
const HANDLER = "OnGameActionUserRequest";

// Steam's list of the launches under way (found by what it holds).
const actions = lookup<any>(() => {
  const is = (v: any) =>
    typeof v === "object" && typeof v?.m_mapGameActions?.get === "function" && typeof v.ShowGameLaunchingDialog === "function";
  return findExport("m_mapGameActions", is);
});

/** Steam's wording, for the game being started and the one playing elsewhere (filled in as Steam's own box does). */
export const otherSessionText = (starting: string, playing: string): string =>
  steamText(
    "#LaunchApp_OtherSessionPlaying_Text",
    "You are logged in on another computer already playing %2$s.\nLaunching %1$s here will disconnect the other session from Steam.",
  )
    .replace("%1$s", () => starting)
    .replace("%2$s", () => playing);

/**
 * Has Steam keep that question to itself for the launch `action`, while `take` says it's still wanted here. (To be called
 * as the launch starts: Steam hears of it first, so its object for it is there.)
 */
export function holdOtherSession(action: number, take: () => boolean): void {
  try {
    const at = actions()?.m_mapGameActions.get(action);
    const own = at?.[HANDLER];
    if (typeof own !== "function") return;
    at[HANDLER] = function (this: any, ...args: any[]) {
      if (args[2] === OTHER_SESSION && take()) return;
      return own.apply(this, args);
    };
  } catch (e) {
    console.warn("[DeckyXMB] Steam's question about the other session not held", e);
  }
}

/** Yes: the other computer's session is disconnected and the launch goes on. */
export function endOtherSession(action: number, appid: number): void {
  SteamClient.Apps.ContinueGameAction(action, "KickOtherSession");
  (globalThis as any).SteamUIStore?.SetRunningApp?.(appid);
}
