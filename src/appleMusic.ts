// Apple Music in the Music column (py_modules/applemusic.py): installing Sidra or choosing another program, and
// starting it out of sight.
import { call, openFilePicker, FileSelectionType } from "@decky/api";
import { getSettings, updateSettings } from "./settings";
import { signal } from "./signal";

declare const SteamClient: any;

export interface AppleState {
  installed: boolean;
  installing: boolean;
  failed: boolean;
  removable: boolean; // Sidra is here to delete
  chosen: string;
  running: boolean;
  starting: boolean;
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
  if (state?.installing || state?.starting) timer = window.setTimeout(() => void refreshApple(), 2000);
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

/** ✕ on Apple Music: started out of sight. False if it couldn't be. */
export async function openApple(): Promise<boolean> {
  const ok = await ask<boolean>("start").catch(() => false);
  void refreshApple();
  return !!ok;
}

export async function closeApple() {
  await ask("close");
  await refreshApple();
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

/** △ > Delete: Sidra and its sign-in. */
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
