// Decky's "install this?" for Cross-Deck-Bar itself (an update pushed to the Deck, or started outside the XMB's own
// update page), asked on an XMB page instead of Decky's box and the side menu it opens. Anything else Decky asks, or a
// time the XMB can't be shown, goes to Decky as ever.
import { signal } from "./signal";
import { playSound } from "./sound";

declare const __PLUGIN_NAME__: string;

const PROMPT = "loader/add_plugin_install_prompt"; // what Decky's backend sends to have its box shown
const INSTALL_MS = 90000; // the new copy takes this one's place well within this

export interface InstallAsk {
  version: string;
  type: number; // Decky's: 0 install, 1 reinstall, 2 update, 3 downgrade, 4 overwrite
  requestId: string;
  installing: boolean; // said yes to
}

let asked: InstallAsk | null = null;
let done: (() => void) | undefined; // (the XMB put up for it, taken down)
let late: ReturnType<typeof setTimeout> | undefined;
const changes = signal();
export const useInstallAsk = () => {
  changes.use();
  return asked;
};

function end() {
  clearTimeout(late);
  asked = null;
  changes.notify();
  done?.();
  done = undefined;
}

export function answerInstall(yes: boolean) {
  const ask = asked;
  if (!ask || ask.installing) return;
  const backend = (globalThis as any).DeckyBackend;
  const tell = (what: string) =>
    void backend.call(what, ask.requestId).catch((e: unknown) => console.warn("[DeckyXMB] Decky not answered", e));
  if (!yes) {
    playSound("back");
    tell("utilities/cancel_plugin_install");
    return end();
  }
  playSound("open");
  asked = { ...ask, installing: true };
  changes.notify();
  late = setTimeout(end, INSTALL_MS);
  tell("utilities/confirm_plugin_install"); // (not waited for: it only returns once the plugin's been replaced)
}

/** `show`: puts the XMB on screen for it, returning how to take that down; nothing if it can't. Returns what stops this. */
export function watchInstallPrompt(show: () => (() => void) | undefined): () => void {
  const backend = (globalThis as any).DeckyBackend;
  const theirs: any[] = [...(backend?.eventListeners?.get?.(PROMPT) ?? [])];
  if (!theirs.length || !backend.addEventListener || !backend.removeEventListener) return () => {};
  const ours = (...args: any[]) => {
    const [name, version, requestId, , type] = args;
    if (name === __PLUGIN_NAME__ && !asked) {
      try {
        asked = { version: String(version), type: Number(type), requestId, installing: false };
        done = show();
        if (done) return changes.notify();
      } catch (e) {
        console.warn("[DeckyXMB] install not asked in the XMB", e);
      }
      asked = null;
    }
    theirs.forEach((l) => l(...args));
  };
  theirs.forEach((l) => backend.removeEventListener(PROMPT, l));
  backend.addEventListener(PROMPT, ours);
  return () => {
    clearTimeout(late);
    asked = null;
    done = undefined;
    backend.removeEventListener(PROMPT, ours);
    theirs.forEach((l) => backend.addEventListener(PROMPT, l));
  };
}
