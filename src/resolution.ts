// The resolutions the original wave can be drawn at, for the screen Steam is running on: its shape's own sizes, from
// the 720p one up to the screen's. (Theme Settings > Resolution of Original Wave.)
import { page } from "./cover";
import { getSettings } from "./settings";

const WIDE = [720, 900, 1080, 1440, 2160]; // 16:9, and 21:9 and 4:3, whose sizes go by the same heights
const TALL = [800, 1000, 1200, 1600, 2400]; // 16:10: the same widths, taller
const SLACK = 4; // (the screen's pixels, worked out from Steam's scaled layout, can be one or two out)

const steam = (): any => page()?.defaultView ?? window;

/** The heights on offer, lowest first. A screen whose own height isn't one of them has it added. */
export function waveHeights(win: any = steam()): number[] {
  const dpr = win.devicePixelRatio || 1;
  const height = Math.round(win.innerHeight * dpr);
  const shape = win.innerWidth / win.innerHeight;
  const list = (shape >= 1.48 && shape < 1.69 ? TALL : WIDE).filter((h) => h <= height + SLACK);
  if (!list.length || height > list[list.length - 1] + SLACK) list.push(height);
  return list;
}

/** The one in use: the chosen one, or the nearest below it this screen has (none chosen: the lowest). */
export function waveHeight(win: any = steam()): number {
  const list = waveHeights(win);
  const chosen = Number(getSettings().waveResolution) || 0;
  return list.filter((h) => h <= chosen).pop() ?? list[0];
}

export const resolutionName = (h: number) => (h === 2160 ? "4K" : `${h}p`);
