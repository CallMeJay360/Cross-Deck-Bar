// Steam's Remote Play PIN box (this device pairing with a PC it's about to stream from), shown on an XMB page instead.
// Steam's store of it is told to show and hide it; those two are answered here. Where the store isn't found, or the XMB
// can't be shown, it's Steam's box as ever.
import { signal } from "./signal";
import { playSound } from "./sound";
import { findValue, lookup } from "./webpack";

declare const SteamClient: any;

export interface Pairing {
  pc: string; // where the PIN's to be entered
  pin: string;
}

const store = lookup<any>(() =>
  findValue((v) => typeof v === "object" && typeof v.ShowRemoteDeviceClientPairingDialog === "function" && typeof v.GetDeviceName === "function"),
);

/** A PC's name, as Steam has it. */
export function pcName(clientId: string | undefined): string {
  try {
    return store()?.GetDeviceName({ toString: () => clientId }) || "your computer";
  } catch {
    return "your computer";
  }
}

let asked: Pairing | null = null;
let done: (() => void) | undefined; // (the XMB put up for it, taken down)
const changes = signal();
export const usePairing = () => {
  changes.use();
  return asked;
};

function end() {
  if (!asked) return;
  asked = null;
  changes.notify();
  done?.();
  done = undefined;
}

/** ○ gives the pairing up; ✕ only puts the page away (the PIN's been entered). */
export function closePairing(cancel: boolean) {
  playSound(cancel ? "back" : "open");
  if (cancel) {
    try {
      SteamClient.RemotePlay.CancelRemoteClientPairing();
    } catch (e) {
      console.warn("[DeckyXMB] pairing not cancelled", e);
    }
  }
  end();
}

/** `show`: puts the XMB on screen for it, returning how to take that down; nothing if it can't. Returns what stops this. */
export function watchPairing(show: () => (() => void) | undefined): () => void {
  const s = store();
  if (!s) return () => {};
  const theirs = { show: s.ShowRemoteDeviceClientPairingDialog, hide: s.HideRemoteDeviceClientPairingDialog };
  const ours = {
    show(this: any, pc: unknown) {
      try {
        const pin = String(s.sRemoteDevicePairingPIN ?? "");
        const up = asked ? done : show();
        if (pin && up) {
          done = up;
          asked = { pc: String(pc || "your computer"), pin };
          playSound("dialog");
          return changes.notify();
        }
      } catch (e) {
        console.warn("[DeckyXMB] PIN not shown in the XMB", e);
      }
      theirs.show.call(s, pc);
    },
    hide(this: any) {
      end();
      theirs.hide.call(s);
    },
  };
  s.ShowRemoteDeviceClientPairingDialog = ours.show;
  s.HideRemoteDeviceClientPairingDialog = ours.hide;
  return () => {
    end();
    // (the store's own again: they're its class's, under these)
    if (s.ShowRemoteDeviceClientPairingDialog === ours.show) delete s.ShowRemoteDeviceClientPairingDialog;
    if (s.HideRemoteDeviceClientPairingDialog === ours.hide) delete s.HideRemoteDeviceClientPairingDialog;
  };
}
