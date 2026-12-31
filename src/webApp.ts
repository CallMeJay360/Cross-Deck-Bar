// A web app's non-Steam shortcut: the chosen browser on the service's address, its tabs and address bar showing (not
// kiosk mode: a sign-in page opened over the app could never be closed). It's hidden from Steam's
// library, and the XMB lists it nowhere but TV/Video Services (library.ts leaves tvShortcuts out).
import { call } from "@decky/api";
import { appRunning, openControllerSettings } from "./ingame";
import { page } from "./cover";
import { startGame } from "./launch";
import { appById } from "./library";
import { getSettings, updateSettings } from "./settings";

export interface Browser {
  id: string;
  name: string;
  exe?: string; // (none in the browser preview, where nothing's made)
  args?: string[];
}

// (Steam's "Web Browser" layout; the controller's own layout screen changes it)
// (the last value Steam's own screen passes: without it nothing's selected, seen on a Legion Go 2026-12)
const LAYOUT = "template://controller_neptune_webbrowser.vdf";
const SELECTED = 1;
const OVERVIEW_WAIT_MS = 5000;

const steam = () => (globalThis as any).SteamClient;
/** Whether shortcuts can be made here (not in the browser preview). */
export const canMake = () => typeof steam()?.Apps?.AddShortcut === "function";

const overview = (id: number) => (globalThis as any).appStore?.GetAppOverviewByAppID?.(id);
const quote = (word: string) => (/^[\w@%+=:,./-]+$/.test(word) ? word : `"${word.replace(/(["\\$`])/g, "\\$1")}"`);

/** The screen in real pixels (Big Picture draws to it scaled), to the nearest 16. */
function screenSize(): { width: number; height: number } | undefined {
  const w: any = page()?.defaultView;
  const real = (n: number) => Math.round((n * w.devicePixelRatio) / 16) * 16;
  return w?.screen?.width ? { width: real(w.screen.width), height: real(w.screen.height) } : undefined;
}

/** To open the window the size of the screen: without kiosk mode it takes whatever size it last was. */
function fill(browser: Browser, size: { width: number; height: number }): string[] {
  return /firefox|librewolf|waterfox|floorp|zen/i.test(browser.id)
    ? ["--width", String(size.width), "--height", String(size.height)]
    : // (and past a newly installed one's setting-up screens)
      [`--window-size=${size.width},${size.height}`, "--window-position=0,0", "--no-first-run", "--no-default-browser-check"];
}

/** The key's shortcut, made if it isn't there, pointed at this browser and address. */
export async function makeShortcut(key: string, name: string, browser: Browser, address: string): Promise<number> {
  const apps = steam().Apps;
  const size = screenSize();
  const options = [...(browser.args ?? []), ...(size ? fill(browser, size) : []), "--new-window", address].map(quote).join(" ");
  let id = getSettings().tvShortcuts[key];
  const fresh = !id || !overview(id);
  if (fresh) {
    id = await apps.AddShortcut(name, browser.exe, "", options);
    updateSettings({ tvShortcuts: { ...getSettings().tvShortcuts, [key]: id } }); // (at once: it's not to be listed)
  }
  for (const until = Date.now() + OVERVIEW_WAIT_MS; !overview(id) && Date.now() < until; ) await new Promise((r) => setTimeout(r, 200));
  apps.SetShortcutName(id, name);
  apps.SetShortcutExe(id, `"${browser.exe}"`);
  apps.SetShortcutLaunchOptions(id, options);
  // (Steam runs a non-Steam game at 1280x800 unless told: the window wouldn't match)
  if (size) apps.SetAppResolutionOverride?.(id, `${size.width}x${size.height}`);
  try {
    await (globalThis as any).collectionStore.SetAppsAsHidden([id], true);
  } catch (e) {
    console.warn("[DeckyXMB] web app not hidden", e);
  }
  await webLayout(id);
  return id;
}

/** Web Browser, once for each kind of controller: what you pick for it afterwards is left alone. */
async function webLayout(id: number) {
  try {
    // (Steam's numbers for them: the one built in isn't always 0)
    const pads: any[] = (globalThis as any).ControllerStore?.GetControllers?.() ?? [];
    for (const pad of pads) {
      const done = `${id}:${pad.eControllerType}`;
      if (getSettings().tvLayouts.includes(done)) continue;
      await steam().Input.SetSelectedConfigForApp(id, pad.nControllerIndex, LAYOUT, false, SELECTED);
      updateSettings({ tvLayouts: [...getSettings().tvLayouts, done] });
    }
  } catch (e) {
    console.warn("[DeckyXMB] web app layout not set", e);
  }
}

const CLOSE_WAIT_MS = 3000;
let opening = false;

/**
 * One web app at a time: a browser still open takes the new one's address, and the new one quits at once. So another one
 * running is closed first, and any left running that Steam no longer knows of (the backend looks for those).
 */
export async function closeOthers(addresses: string[]) {
  const other = runningWebApp();
  const gone = async () => {
    for (const until = Date.now() + CLOSE_WAIT_MS; other && appRunning(other.appid) && Date.now() < until; ) await new Promise((r) => setTimeout(r, 100));
  };
  // (the browser first, so it quits properly: Steam ending it looks to it like a crash)
  try {
    await call<[string[]], number>("close_web_apps", addresses);
  } catch (e) {
    console.warn("[DeckyXMB] web apps left running not closed", e);
  }
  await gone();
  if (other && appRunning(other.appid)) {
    steam().Apps.TerminateApp(String(overview(other.appid)?.gameid ?? other.appid), false);
    await gone();
  }
}

/** Opened as a game is from the XMB (black till its window is there, not Steam's library), or gone back to. */
export async function runShortcut(id: number, addresses: string[]) {
  if (opening) return;
  opening = true;
  try {
    if (!appRunning(id)) await closeOthers(addresses);
    const g = appById(id);
    if (g) startGame(g);
  } finally {
    opening = false;
  }
}
/** The web app that's running, if one is. */
export function runningWebApp(): { key: string; appid: number } | undefined {
  const found = Object.entries(getSettings().tvShortcuts).find(([, id]) => appRunning(id));
  return found && { key: found[0], appid: found[1] };
}
/** The web app a running app id is, if it's one. */
export const webKey = (appid: number): string | undefined => Object.entries(getSettings().tvShortcuts).find(([, id]) => id === appid)?.[0];

export function removeShortcut(key: string) {
  const { [key]: id, ...rest } = getSettings().tvShortcuts;
  if (!id) return;
  if (canMake()) steam().Apps.RemoveShortcut(id);
  updateSettings({ tvShortcuts: rest });
}

/** Steam's layout screen for it; false if there's nothing to open it for. */
export function shortcutControls(key: string): boolean {
  const id = getSettings().tvShortcuts[key];
  if (!id || !canMake()) return false;
  openControllerSettings(id);
  return true;
}
