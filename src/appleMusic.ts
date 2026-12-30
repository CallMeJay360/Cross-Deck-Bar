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
  // (watched while it runs too: it can close by itself)
  if (state?.installing || state?.starting || state?.running) timer = window.setTimeout(() => void refreshApple(), state.running ? 5000 : 2000);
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

// The sign-in screen (XMBHome draws it).
let signingIn = false;
export const appleSignInShown = () => signingIn;
export function showAppleSignIn(on: boolean) {
  signingIn = on;
  changes.notify();
}

interface AppleScreen {
  field: "email" | "password" | "code" | "";
  error: string;
  signedIn: boolean;
}
export type SignInResult = "done" | "code" | { error: string };

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
const NO_ANSWER = { error: "Apple didn't answer. Try again." };

/** Started out of sight and Apple's sign-in box opened: "signedin" if there's no need. */
export async function readyAppleSignIn(): Promise<"signedin" | "open" | ""> {
  if (!(await ask<boolean>("start").catch(() => false))) return "";
  void refreshApple();
  return (await ask<"signedin" | "open" | "">("signin").catch(() => "" as const)) || "";
}

/** Waits for Apple to move on to one of `want`, to say what's wrong, or to sign you in. */
async function next(want: AppleScreen["field"][]): Promise<AppleScreen | null> {
  for (let i = 0; i < 30; i++) {
    await pause(1000);
    const at = await ask<AppleScreen | null>("screen").catch(() => null);
    if (at && (at.signedIn || at.error || want.includes(at.field))) return at;
  }
  return null;
}

const outcome = (at: AppleScreen | null): SignInResult => (at?.signedIn ? "done" : at?.error ? { error: at.error } : at?.field === "code" ? "code" : NO_ANSWER);

/** The email, then the password, into Apple's own page. Neither is kept or logged. */
export async function appleSignIn(email: string, password: string): Promise<SignInResult> {
  let at = await next(["email"]);
  if (at?.field !== "email" || !(await ask<boolean>("enter", "email", email))) return NO_ANSWER;
  at = await next(["password", "code"]);
  if (at?.field !== "password" || at.error) return outcome(at);
  if (!(await ask<boolean>("enter", "password", password))) return NO_ANSWER;
  return outcome(await next(["code"]));
}

export async function appleCode(code: string): Promise<SignInResult> {
  if (!(await ask<boolean>("enter", "code", code))) return NO_ANSWER;
  await pause(2000); // (the old screen, and any old complaint, gone first)
  const at = await next([]);
  return at?.signedIn ? "done" : { error: at?.error || NO_ANSWER.error };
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
