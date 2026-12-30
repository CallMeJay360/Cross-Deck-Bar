// Apple Music in the Music column (py_modules/applemusic.py): installing Sidra or choosing another program, and
// starting it as a non-Steam game called Apple Music, so it's on screen to sign in and pick music in.
import { call, openFilePicker, FileSelectionType } from "@decky/api";
import { appById } from "./library";
import { startGame } from "./launch";
import { getSettings, updateSettings } from "./settings";
import { signal } from "./signal";

declare const SteamClient: any;

export interface AppleState {
  installed: boolean;
  installing: boolean;
  failed: boolean;
  removable: boolean; // Sidra is here to delete
  chosen: string;
  command: string[];
}
let state: AppleState | null = null;
let asked = false;
let timer: number | undefined;
const changes = signal();
export const onApple = changes.subscribe;

const ask = <T>(what: string, ...args: unknown[]) => call<[string, unknown[]], T>("apple_music", what, args);

export async function refreshApple() {
  asked = true;
  try {
    const next = await ask<AppleState | null>("state");
    if (next && JSON.stringify(next) !== JSON.stringify(state)) {
      state = next;
      changes.notify();
    }
  } catch (e) {
    console.warn("[DeckyXMB] Apple Music's state", e);
  }
  window.clearTimeout(timer);
  if (state?.installing) timer = window.setTimeout(() => void refreshApple(), 2000);
}

export function appleState(): AppleState | null {
  if (!asked) void refreshApple();
  return state;
}

export async function installApple() {
  if (state) state = { ...state, installing: true, failed: false };
  changes.notify();
  await ask("install");
  await refreshApple();
}

const quoted = (word: string) => `"${word}"`;

/** The shortcut that starts it, made the first time and pointed at the current program. */
async function shortcut(): Promise<number> {
  const [exe, ...args] = state!.command;
  let id = getSettings().appleShortcut;
  if (!id || !appById(id)) {
    id = await SteamClient.Apps.AddShortcut("Apple Music", exe, "", "");
    updateSettings({ appleShortcut: id });
  }
  const apps = SteamClient.Apps;
  apps.SetShortcutName(id, "Apple Music");
  apps.SetShortcutExe(id, quoted(exe));
  apps.SetShortcutLaunchOptions(id, args.map(quoted).join(" "));
  // (Steam lists a new one a moment later)
  for (let i = 0; i < 20 && !appById(id); i++) await new Promise((done) => setTimeout(done, 250));
  return id;
}

/** ✕ on Apple Music: on screen (back to it, if it's running). False if it couldn't be started. */
export async function openApple(): Promise<boolean> {
  try {
    const game = appById(await shortcut());
    if (!game) return false;
    startGame(game);
    return true;
  } catch (e) {
    console.warn("[DeckyXMB] Apple Music not started", e);
    return false;
  }
}

export async function closeApple() {
  const id = getSettings().appleShortcut;
  const game = id ? appById(id) : undefined;
  if (game) SteamClient.Apps.TerminateApp(game.gameid, false);
  await ask("close");
}

/** △ > Choose Executable. */
export async function chooseApple() {
  let path: string;
  try {
    const picked = await openFilePicker(FileSelectionType.FILE, "/home/deck/Desktop", true, true);
    path = picked.realpath || picked.path;
  } catch {
    return; // closed without choosing
  }
  await useAppleAt(path);
}

export async function useAppleAt(path: string) {
  await ask("choose", path);
  await refreshApple();
}

/** △ > Delete: Sidra, its sign-in and the shortcut. */
export async function uninstallApple(): Promise<boolean> {
  const ok = await ask<boolean>("uninstall");
  const id = getSettings().appleShortcut;
  if (ok && id) {
    SteamClient.Apps.RemoveShortcut(id);
    updateSettings({ appleShortcut: 0 });
  }
  await refreshApple();
  return !!ok;
}
