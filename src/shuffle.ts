// Theme Shuffle (Theme Settings > Theme Shuffle): another theme, out of Original and the installed ones, each time a game
// is closed, the system wakes, or Steam starts afresh (powered on, restarted, or back from desktop mode: Steam restarts
// for each). It's changed quietly, without "Please wait...". (Names confirmed on device 2026-12.)
import { getSettings, updateSettings } from "./settings";
import { installedThemes, installProgress, themeSwitching } from "./themes";
import { findExport, lookup } from "./webpack";

declare const SteamClient: any;

const GAMEPAD_UI = 4; // Steam's UI mode in Game Mode and Big Picture

/** A theme other than the one on show, if there is one (and Theme Shuffle is on). */
export function shuffleTheme() {
  if (!getSettings().enabled || getSettings().themeShuffle !== "on" || themeSwitching() || installProgress()) return;
  const current = getSettings().customTheme;
  const others = ["", ...installedThemes().map((t) => t.id)].filter((id) => id !== current);
  if (others.length) updateSettings({ customTheme: others[Math.floor(Math.random() * others.length)] });
}

/**
 * Shuffles if Steam has just started: not as the plugin is only loaded again (the mark is on Steam's window, which outlasts
 * it), nor as Steam starts in desktop mode (it shuffles on the way back).
 */
export async function shuffleAtStart() {
  const w = globalThis as any;
  if (w.__xmbStarted) return;
  w.__xmbStarted = true;
  const mode = await Promise.resolve(SteamClient?.UI?.GetUIMode?.()).catch(() => undefined);
  if (mode === undefined || mode === GAMEPAD_UI) shuffleTheme();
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
  watch("games", () => SteamClient.GameSessions.RegisterForAppLifetimeNotifications((n: any) => n && !n.bRunning && shuffleTheme()));
  watch("wake", () =>
    sleepManager()?.RegisterForNotifyResumeFromSuspend(() => {
      shuffleTheme();
      return 1; // (handled: Steam's EResult OK)
    }),
  );
  return () => subs.forEach((s) => s?.unregister?.());
}
