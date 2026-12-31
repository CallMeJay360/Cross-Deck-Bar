// TV/Video Services: streaming sites as web apps, each a hidden non-Steam shortcut to a browser (webApp.ts). In the
// browser preview nothing can be added, and ✕ on one shows a stand-in page. Switched off unless the preview asks (tvOn).
import { call } from "@decky/api";
import { getSettings, updateSettings } from "./settings";
import { signal } from "./signal";
import { TV_ICONS } from "./tvIcons";
import { Browser, canMake, closeOthers, makeShortcut, removeShortcut, runningWebApp, runShortcut, shortcutControls } from "./webApp";

export const tvOn = () => !!(window as any).__tvServices;

export interface TvService {
  key: string;
  name: string;
  url: string;
  bg: string;
  fg: string;
  cat: number;
}

const list = (cat: number, rows: [string, string, string, string][]): TvService[] => rows.map(([name, url, bg, fg]) => ({ key: `${cat}:${name}`, name, url, bg, fg, cat }));

export const TV_CATEGORIES: { name: string; colours: [string, string]; services: TvService[] }[] = [
  {
    name: "Movies & TV",
    colours: ["#8e1b2c", "#3d0a12"],
    services: list(0, [["Netflix", "netflix.com", "#000", "#e50914"], ["Hulu", "hulu.com", "#000", "#1ce783"], ["HBO Max", "hbomax.com", "#1b0b52", "#fff"], ["Disney+", "disneyplus.com", "#0b1f5c", "#fff"], ["Prime Video", "primevideo.com", "#00a8e1", "#fff"], ["Apple TV", "tv.apple.com", "#111", "#fff"], ["Paramount+", "paramountplus.com", "#0064ff", "#fff"], ["Peacock", "peacocktv.com", "#000", "#ffd21e"], ["Crunchyroll", "crunchyroll.com", "#f47521", "#fff"], ["Discovery+", "discoveryplus.com", "#001a70", "#fff"], ["STARZ", "starz.com", "#0d0d0d", "#fff"], ["AMC+", "amcplus.com", "#141414", "#f4d35e"], ["Shudder", "shudder.com", "#1a0505", "#ff3b30"], ["MUBI", "mubi.com", "#fff", "#001489"]]),
  },
  {
    name: "Video & Livestreaming",
    colours: ["#6d28a8", "#2b0a4a"],
    services: list(1, [["YouTube", "youtube.com", "#fff", "#f00"], ["Twitch", "twitch.tv", "#9146ff", "#fff"], ["Kick", "kick.com", "#0b0e0f", "#53fc18"], ["Vimeo", "vimeo.com", "#1ab7ea", "#fff"], ["Dailymotion", "dailymotion.com", "#0d0d0d", "#fff"], ["Rumble", "rumble.com", "#85c742", "#06210a"], ["TikTok", "tiktok.com", "#010101", "#fff"], ["Nebula", "nebula.tv", "#2cb1ff", "#041423"], ["Floatplane", "floatplane.com", "#00aeef", "#fff"]]),
  },
  {
    name: "Free Movies & Live TV",
    colours: ["#0d7a6f", "#04342f"],
    services: list(2, [["Pluto TV", "pluto.tv", "#000", "#fff200"], ["Tubi", "tubitv.com", "#7408ff", "#fff"], ["Plex", "app.plex.tv", "#1f2326", "#e5a00d"], ["The Roku Channel", "therokuchannel.roku.com", "#662d91", "#fff"], ["Xumo Play", "play.xumo.com", "#12081f", "#ff4b8b"], ["FilmRise", "filmrise.com", "#b3121b", "#fff"]]),
  },
  {
    name: "Live TV & Sports",
    colours: ["#1f6b2c", "#0a2f12"],
    services: list(3, [["YouTube TV", "tv.youtube.com", "#fff", "#f00"], ["Sling TV", "watch.sling.com", "#0a1a3f", "#2fb4ff"], ["Fubo", "fubo.tv", "#e8380d", "#fff"], ["ESPN", "espn.com/watch", "#cd0000", "#fff"], ["DAZN", "dazn.com", "#f8f8f5", "#0c161c"], ["NFL", "nfl.com", "#013369", "#fff"], ["NBA", "nba.com", "#1d428a", "#fff"], ["MLB.TV", "mlb.com/tv", "#041e42", "#fff"], ["F1 TV", "f1tv.formula1.com", "#e10600", "#fff"]]),
  },
  {
    name: "Personal Media Servers",
    colours: ["#1d5c99", "#0a2440"],
    services: list(4, [["Plex", "app.plex.tv", "#1f2326", "#e5a00d"], ["Jellyfin", "jellyfin.org", "#000b25", "#aa5cc3"], ["Emby", "app.emby.media", "#1c1c1c", "#52b54b"], ["Stremio", "web.stremio.com", "#2a1b5e", "#8a5aab"]]),
  },
];

const ALL = TV_CATEGORIES.flatMap((c) => c.services);
export const tvService = (key: string) => ALL.find((s) => s.key === key);

/** Its app's icon (tvIcons.ts), square; for one with none, its name on a square of its colour. */
export const tvArt = (s: TvService) =>
  TV_ICONS[s.name] ??
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" rx="24" fill="${s.bg}"/><text x="128" y="140" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="700" font-size="${s.name.length > 8 ? 30 : 48}" fill="${s.fg}">${s.name.replace("&", "&amp;")}</text></svg>`)}`;

/** The installed ones, as Sort By has them. */
export function tvInstalled(): TvService[] {
  const s = getSettings();
  const apps = s.tvApps.flatMap((k) => tvService(k) ?? []);
  if (s.tvSort === "recent") return apps.sort((a, b) => (s.tvUsed[b.key] ?? 0) - (s.tvUsed[a.key] ?? 0));
  return apps.sort((a, b) => a.name.localeCompare(b.name) * (s.tvSort === "az" ? 1 : -1));
}

const used = (key: string) => ({ ...getSettings().tvUsed, [key]: Date.now() });
export function tvInstall(key: string, browser = "") {
  updateSettings({ tvApps: [...getSettings().tvApps.filter((k) => k !== key), key], tvUsed: used(key), tvAppBrowser: { ...getSettings().tvAppBrowser, [key]: browser } });
  void ready(key).catch((e) => console.warn("[DeckyXMB] web app not added", e));
}
export const tvDelete = (key: string) => {
  removeShortcut(key);
  updateSettings({ tvApps: getSettings().tvApps.filter((k) => k !== key) });
};

/** What's on screen past the column: the category boxes, a category's services, one of them, or a whole page about one. */
export type TvView =
  | { at: "boxes" | "list" | "detail"; box: number; svc: number }
  | { at: "install" | "open" | "info" | "pad" | "gone" | "server" | "video"; app: string; from?: { box: number; svc: number } }
  | null;

const changes = signal();
export const useTv = changes.use;
let view: TvView = null;
export const tvView = () => view;
export function tvShow(next: TvView) {
  view = next;
  changes.notify();
}
/** A page is up in place of the XMB. */
export const tvPage = () => view?.at === "install" || view?.at === "open" || view?.at === "info" || view?.at === "pad" || view?.at === "gone" || view?.at === "server" || view?.at === "video";

// The installed browsers, asked of the system (main.py) as the screens come up: they may have changed since.
let found: { browsers: Browser[]; default: string } = { browsers: [], default: "" };
export const tvBrowsers = () => found.browsers;
export const tvDefaultBrowser = () => Math.max(0, found.browsers.findIndex((b) => b.id === found.default));
export function tvAskBrowser() {
  void call<[], typeof found>("list_browsers").then(
    (r) => {
      found = r?.browsers ? r : { browsers: [], default: "" };
      changes.notify();
    },
    () => {}, // (not known: left unnamed)
  );
}
/** What a web app opens in, as words: its chosen browser, the only one, or the one still to be chosen. */
export function tvBrowser(key: string) {
  const { browsers } = found;
  const b = browsers.find((x) => x.id === getSettings().tvAppBrowser[key]) ?? (browsers.length === 1 ? browsers[0] : undefined);
  if (b) return b.id === found.default ? `your default browser (${b.name})` : b.name;
  return browsers.length ? "the browser you choose" : "your default browser";
}

/** Its shortcut, made or brought up to date (0: no browser to make it with). */
async function ready(key: string): Promise<number> {
  const s = tvService(key)!;
  const b = found.browsers.find((x) => x.id === getSettings().tvAppBrowser[key]) ?? found.browsers[0];
  if (!canMake() || !b?.exe) return 0;
  await call<[string], void>("fill_video", b.id).catch(() => {}); // (only the video's full screen is at stake)
  return makeShortcut(key, s.name, b, tvAddress(s));
}
/** △ > Controller Settings: Steam's own screen, once there's a shortcut. */
export const tvControls = (key: string) => shortcutControls(key) || tvShow({ at: "pad", app: key });

/** Jellyfin's website is only the project's: yours is at your own server, whose address is asked for. */
export const tvNeedsServer = (s: TvService) => s.name === "Jellyfin";
/** Where a web app goes: your server's address once given, or the service's website. */
export const tvAddress = (s: TvService) => (tvNeedsServer(s) ? (getSettings().tvServers[s.key] ?? "your server") : `https://${s.url}`);
/** A typed address kept, "http://" added if it was left off (a server at home). False if it isn't one. */
export function tvSetServer(key: string, typed: string) {
  const address = /^https?:\/\//i.test(typed) ? typed : `http://${typed}`;
  try {
    if (/\s/.test(address) || !new URL(address).hostname) return false;
  } catch {
    return false;
  }
  updateSettings({ tvServers: { ...getSettings().tvServers, [key]: address } });
  return true;
}
export const tvAddresses = () => Object.keys(getSettings().tvShortcuts).flatMap((k) => (tvService(k) ? [tvAddress(tvService(k)!)] : []));
const chosenBrowser = (key: string) => found.browsers.find((x) => x.id === getSettings().tvAppBrowser[key]) ?? found.browsers[0];

/** Whether its browser still lacks what plays protected video (not known: taken to have it). */
async function lacksVideo(key: string): Promise<boolean> {
  const b = chosenBrowser(key);
  if (!b || runningWebApp()?.key === key) return false;
  try {
    return (await call<[string], boolean>("video_ready", b.id)) === false;
  } catch {
    return false;
  }
}
/** ✕ on the page saying so: DRM turned on in the browser (with it closed, or it writes over that), and opened. */
export async function tvGetVideo(key: string) {
  tvShow(null);
  try {
    await closeOthers(tvAddresses());
    await call<[string], void>("enable_video", chosenBrowser(key)!.id);
  } catch (e) {
    console.warn("[DeckyXMB] video parts not turned on", e);
  }
  tvStart(key, true);
}

/** Opens a web app, unless its browser has been uninstalled since: then another is asked for first. */
export function tvStart(key: string, checked = false) {
  const open = async () => {
    const s = tvService(key);
    if (s && tvNeedsServer(s) && !getSettings().tvServers[key]) return tvShow({ at: "server", app: key });
    if (!checked && (await lacksVideo(key))) return tvShow({ at: "video", app: key });
    updateSettings({ tvUsed: used(key) });
    if (!canMake()) return tvShow({ at: "open", app: key });
    tvShow(null);
    void ready(key)
      .then((id) => (id ? runShortcut(id, tvAddresses()) : undefined))
      .catch((e) => console.warn("[DeckyXMB] web app not started", e));
  };
  void call<[], typeof found>("list_browsers").then((r) => {
    if (!r?.browsers) return open();
    found = r;
    const chosen = getSettings().tvAppBrowser[key];
    const there = chosen ? r.browsers.some((b) => b.id === chosen) : r.browsers.length < 2;
    if (there) open();
    else tvShow({ at: "gone", app: key });
  }, open); // (not known: left to try)
}
/** The browser picked for a web app, on the page that says its own has gone. */
export function tvChooseBrowser(key: string, browser: string) {
  updateSettings({ tvAppBrowser: { ...getSettings().tvAppBrowser, [key]: browser } });
  tvStart(key);
}
