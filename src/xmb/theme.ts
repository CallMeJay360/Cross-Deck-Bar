import { ThemeKey } from "../settings";

type RGB = [number, number, number];

// The PS3's colours, measured from its own colour squares (RPCS3 recording, 2026-10).
// Declared January → December: the order "Original" cycles through by month.
export const THEME_COLORS: Record<Exclude<ThemeKey, "monthly">, RGB> = {
  silver: [182, 191, 200], // grey
  gold: [204, 184, 27],
  lime: [114, 169, 40],
  pink: [222, 110, 129],
  green: [29, 124, 29],
  magenta: [146, 112, 190], // lavender
  teal: [37, 184, 170],
  blue: [9, 56, 165],
  violet: [140, 53, 155], // purple
  amber: [194, 144, 17],
  brown: [100, 67, 22],
  red: [183, 53, 35],
  plum: [130, 55, 152], // deep purple, not one of the PS3's squares: it fades to black (fadesToBlack)
  black: [0, 0, 0], // not one of the PS3's squares: a grey-white wave on black
};

// (plum and black are only ever chosen: Original never cycles to them)
const MONTHS = (Object.keys(THEME_COLORS) as Exclude<ThemeKey, "monthly">[]).filter((k) => k !== "plum" && k !== "black");

/**
 * The PS3's Colour setting, in its order: Original (the default, changes by
 * month) as a named option, then the fixed colours, shown only as squares.
 */
export const COLOUR_OPTIONS: Record<ThemeKey, string> = {
  monthly: "Original",
  silver: "", // grey
  gold: "",
  lime: "",
  pink: "",
  green: "",
  magenta: "", // lavender
  teal: "",
  blue: "",
  violet: "", // purple
  amber: "",
  brown: "",
  red: "",
  plum: "", // deep purple
  black: "",
};

/** The colour a setting stands for: Original's is the month's. */
const colourOf = (key: ThemeKey, now: Date) => (key === "monthly" ? MONTHS[now.getMonth()] : key);

export const themeColor = (key: ThemeKey, now = new Date()): RGB => THEME_COLORS[colourOf(key, now)];

/** The white icons' colour over the wave, by Icon Color Intensity (0: white; 5: mostly the wave's colour at its brightest, as the PS3's are). */
export const iconTint = (c: RGB, level: number): RGB => {
  const top = Math.max(1, ...c);
  const k = (Math.max(0, Math.min(5, level)) / 5) * 0.7;
  return c.map((v) => 255 * (1 - k) + ((v * 255) / top) * k) as RGB;
};

/** Brightness: Normal, then the PS3's five steps darker. */
export const BRIGHTNESS_OPTIONS: Record<string, string> = { "0": "Normal", "1": "-1", "2": "-2", "3": "-3", "4": "-4", "5": "-5" };
// How much of the background each step leaves (measured from the PS3: about 17.5% less a step).
const BRIGHTNESS = [1, 0.82, 0.645, 0.47, 0.3, 0.13];
export const brightnessOf = (level: string | undefined) => BRIGHTNESS[Math.max(0, Math.min(5, Number(level) || 0))];

/** The colour square for a colour option (Original has no square: it's shown by name). */
// (plum's square is its darkened self, to tell it from violet's)
export const swatchColor = (key: ThemeKey): RGB => (key === "plum" ? [74, 22, 92] : THEME_COLORS[key === "monthly" ? "silver" : key]);

/** Whether a colour's background glows along the top and is black below the wave, rather than the colour throughout. */
export const fadesToBlack = (key: ThemeKey) => key === "plum";

/** The friend card's colour: a brighter, slightly whitened version of the theme colour. */
export const glowColor = ([r, g, b]: RGB): RGB => [r, g, b].map((v) => Math.min(255, v * 1.5) * 0.7 + 255 * 0.3) as RGB;

export const rgb = ([r, g, b]: RGB, k = 1, a = 1) =>
  `rgba(${Math.round(Math.min(255, r * k))},${Math.round(Math.min(255, g * k))},${Math.round(Math.min(255, b * k))},${a})`;

// The colour of the side panels' light for each colour, measured from the PS3 (RPCS3, 2026-10: the panel's peak over the
// background beside it, at the panel's opacity). Not derived from the squares: gold and amber share one, for one.
const SHEET_COLORS: Record<Exclude<ThemeKey, "monthly">, RGB> = {
  silver: [204, 204, 204],
  gold: [238, 218, 119],
  lime: [197, 225, 112],
  pink: [235, 154, 180],
  green: [78, 194, 117],
  magenta: [171, 138, 202],
  teal: [106, 217, 231],
  blue: [106, 159, 248],
  violet: [205, 127, 250],
  amber: [238, 218, 119],
  brown: [160, 142, 102],
  red: [223, 95, 92],
  plum: [178, 92, 208],
  black: [140, 147, 158], // a dark silver
};

/** The colour of the side panels' light (the month's, for Original). */
export const sheetColor = (key: ThemeKey, now = new Date()): RGB => SHEET_COLORS[colourOf(key, now)];
