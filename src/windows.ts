// A running game's windows (a launcher and the game, say), as Steam's own menu lists them to switch between, for the
// XMB over that game.
import { signal } from "./signal";

declare const SteamClient: any;

export interface GameWindow {
  id: number;
  title: string;
  front: boolean; // the one seen behind the XMB
}

const LOOK_MS = 1000;
const known = new Map<number, GameWindow[]>();
export const windowsChanged = signal();

const windowStore = (): any => (globalThis as any).SteamUIStore?.WindowStore;

/** The one on screen first. Empty if there's nothing to choose between. */
export const gameWindowList = (appid: number): GameWindow[] => known.get(appid) ?? [];

async function look(appid: number) {
  let list: GameWindow[] = [];
  try {
    const ids: number[] = Array.from(windowStore().GetAppWindowIDs(appid).values());
    if (ids.length > 1) {
      const info: any[] = await SteamClient.System.UI.GetGameWindowsInfo(appid, ids);
      const titles = new Map(info.map((w) => [w.windowid, String(w.strTitle ?? "")]));
      const chosen = windowStore().GetAppFocusedWindowID(appid) || ids[0]; // (as Steam marks it)
      list = ids.flatMap((id) => (titles.get(id) ? [{ id, title: titles.get(id)!, front: id === chosen }] : []));
      list = list.length > 1 ? list.sort((a, b) => Number(b.front) - Number(a.front)) : [];
    }
  } catch (e) {
    console.warn("[DeckyXMB] game's windows not listed", e);
  }
  if (JSON.stringify(list) === JSON.stringify(gameWindowList(appid))) return;
  known.set(appid, list);
  windowsChanged.notify();
}

/** Keeps the list up to date till what's returned is called. */
export function watchGameWindows(appid: number): () => void {
  void look(appid);
  const id = setInterval(() => void look(appid), LOOK_MS);
  return () => clearInterval(id);
}

export function switchGameWindow(appid: number, id: number) {
  try {
    windowStore().SetFocusedAppWindowID(appid, id);
  } catch (e) {
    console.warn("[DeckyXMB] window not switched to", e);
  }
}
