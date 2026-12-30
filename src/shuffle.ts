// Theme Shuffle (Theme Settings > Theme Shuffle): another theme, out of Original and the installed ones, each time a game
// is closed, the system wakes, or Steam starts afresh (powered on, restarted, or back from desktop mode: Steam restarts
// for each). It's changed quietly, without "Please wait...". (Names confirmed on device 2026-12.)
import { BIG_PICTURE } from "./uiMode";
import { getSettings, ThemeKey, updateSettings } from "./settings";
import { COLOUR_OPTIONS, themeColor } from "./xmb/theme";
import { installedThemes, installProgress, themeSwitching } from "./themes";
import { findExport, lookup } from "./webpack";
import { applyWallpaper, listedWallpapers, refreshWallpapers } from "./wallpapers";

declare const SteamClient: any;


/** A theme other than the one on show, if there is one (and Theme Shuffle is on). */
export function shuffleTheme() {
  if (!getSettings().enabled || getSettings().themeShuffle !== "on" || themeSwitching() || installProgress()) return;
  const s = getSettings();
  // Original, the installed themes, and the wallpapers listed in Theme; all but the one on show.
  const others = [
    ...["", ...installedThemes().map((t) => t.id)].map((id) => ({ theme: id, wallpaper: "" })),
    ...listedWallpapers().map((w) => ({ theme: "", wallpaper: w.id })),
  ].filter((o) => (s.wallpaper ? o.wallpaper !== s.wallpaper : o.wallpaper !== "" || o.theme !== s.customTheme));
  if (!others.length) return;
  const next = others[Math.floor(Math.random() * others.length)];
  if (next.wallpaper) applyWallpaper(next.wallpaper);
  else updateSettings({ customTheme: next.theme, wallpaper: "" });
}

/** A colour other than the one on show, out of the squares (not Original), if Colour Shuffle is on. */
export function shuffleColour() {
  if (!getSettings().enabled || getSettings().colourShuffle === "off") return;
  const shown = themeColor(getSettings().theme).join(); // (Original's is the month's)
  const others = (Object.keys(COLOUR_OPTIONS) as ThemeKey[]).filter((k) => k !== "monthly" && themeColor(k).join() !== shown);
  updateSettings({ theme: others[Math.floor(Math.random() * others.length)] });
}

/** Both shuffles, at the times they share. */
function shuffle() {
  shuffleTheme();
  shuffleColour();
}

const MINUTE_S = 60;
let waited = 0; // seconds spent on the XMB towards the next colour

/** Each second the XMB is on show: Colour Shuffle's "On - 1 Minute". */
export function colourShuffleSecond() {
  if (getSettings().colourShuffle !== "minute") waited = 0;
  else if (++waited >= MINUTE_S) {
    waited = 0;
    shuffleColour();
  }
}

/**
 * Shuffles if Steam has just started: not as the plugin is only loaded again (the mark is on Steam's window, which outlasts
 * it), nor as Steam starts in desktop mode (it shuffles on the way back).
 */
export async function shuffleAtStart() {
  const w = globalThis as any;
  if (w.__xmbStarted) return;
  w.__xmbStarted = true;
  await refreshWallpapers(); // (they take part too)
  const mode = await Promise.resolve(SteamClient?.UI?.GetUIMode?.()).catch(() => undefined);
  if (mode === undefined || mode === BIG_PICTURE) shuffle();
}

// Waking: Steam's sleep service says so (SteamClient has no event for it). Listened to beside Steam's own suspend store,
// whose methods can't be replaced (they're read-only).
export const sleepManager = lookup<any>(() =>
  findExport("SleepManager.NotifyResumeFromSuspend#1", (v) => typeof v?.RegisterForNotifyResumeFromSuspend === "function" && !!v.NotifyResumeFromSuspendHandler),
);

/** Watches for games closing and the system waking; returns how to stop. */
export function watchThemeShuffle(): () => void {
  const subs: any[] = [];
  // Neither is worth the plugin failing to load over, if Steam's internals have changed.
  const watch = (what: string, register: () => any) => {
    try {
      subs.push(register());
    } catch (e) {
      console.warn(`[DeckyXMB] theme shuffle: ${what}`, e);
    }
  };
  watch("games", () => SteamClient.GameSessions.RegisterForAppLifetimeNotifications((n: any) => n && !n.bRunning && shuffle()));
  watch("wake", () =>
    sleepManager()?.RegisterForNotifyResumeFromSuspend(() => {
      shuffle();
      return 1; // (handled: Steam's EResult OK)
    }),
  );
  return () => subs.forEach((s) => s?.unregister?.());
}
