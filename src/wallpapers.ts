// Wallpaper Engine's Video and Web wallpapers as XMB backgrounds (Theme Settings > Theme). The backend
// finds the ones Steam has downloaded and serves their files; picking one takes the theme's place.
import { call } from "@decky/api";
import { signal } from "./signal";
import { getSettings, updateSettings } from "./settings";

export interface Wallpaper {
  id: string;
  title: string;
  type: "video" | "web";
  url: string;
}

let found: Wallpaper[] = [];
const changes = signal();

export async function refreshWallpapers() {
  const list = await call<[], Wallpaper[]>("list_wallpapers").catch(() => []);
  const next = Array.isArray(list) ? list : [];
  if (JSON.stringify(next) === JSON.stringify(found)) return;
  found = next;
  changes.notify();
}

export const allWallpapers = () => found;

/** Those listed in Theme: their kind switched on, and not unticked in Choose Wallpapers. */
export function listedWallpapers() {
  const s = getSettings();
  return found.filter((w) => (w.type === "video" ? s.wallpaperVideo : s.wallpaperWeb) === "on" && !s.wallpaperHidden.includes(w.id));
}

/** The one on show, if one is chosen and still there (else the theme, or the wave, is). */
export const activeWallpaper = () => found.find((w) => w.id === getSettings().wallpaper);

/** Show a wallpaper in place of the theme. */
export const applyWallpaper = (id: string) => updateSettings({ wallpaper: id, customTheme: "" });

export function toggleListed(id: string) {
  const hidden = getSettings().wallpaperHidden;
  updateSettings({ wallpaperHidden: hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id] });
}

export const useWallpapers = changes.use;

// Moving through the XMB (D-pad or stick) moves a pointer over a Web wallpaper, for those that react to a mouse.
export type Nudge = { dx: number; dy: number };
const nudged = new Set<(n: Nudge) => void>();
export const nudgeWallpaper = (dx: number, dy: number) => nudged.forEach((f) => f({ dx, dy }));
export function onNudge(f: (n: Nudge) => void) {
  nudged.add(f);
  return () => void nudged.delete(f);
}
