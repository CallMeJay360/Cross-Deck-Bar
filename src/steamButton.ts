// The Steam button held down. Steam tells of a press only once it's over, so its buttons are followed as its controller
// pages follow them (its controller service's state messages, sent as a button changes). Steam has a menu of its own for
// it held (Power, with Turn Off Controller), which it says it's opening: put away when the XMB's comes instead.
// (Names confirmed on device 2026-12.)
import { getSettings } from "./settings";
import { findExport, lookup } from "./webpack";

declare const SteamClient: any;

const RELEASE_MS = 400;
const GAP_MS = 300; // as a stick moves, Steam can tell of the button let go and down again: shorter than this, it was never let go
const BUTTONS_FLOW = { flow_mode: 0 }; // (the buttons alone: not the sticks, pads and gyro)
const AXES_FLOW = { flow_mode: 1 }; // (the sticks, pads and triggers: followed only while the button's down)
const STICK_MOVED = 0.3; // of the way from the middle to the edge (less can be a stick's own drift)
const HANDLED = 1; // (what a message's handler answers)

const service = lookup<any>(() =>
  findExport("StartControllerStateFlow", (v) => typeof v?.StartControllerStateFlow === "function" && typeof v.RegisterForNotifyControllerPowerMenu === "function"),
);
const store = lookup<any>(() =>
  findExport("GetControllerPowerMenuVisible", (v) => typeof v === "object" && typeof v.GetControllers === "function" && typeof v.GetControllerPowerMenuVisible === "function"),
);
const menus = lookup<any>(() => findExport("GetContextMenuManagerFromWindow", (v) => typeof v === "object" && typeof v.GetContextMenuManagerFromWindow === "function"));

export interface Pad {
  index: number;
  number: number; // which it is, from 1
  name: string;
  wireless: boolean; // (it can be turned off)
  battery: number | null; // percent, while it runs on one
  charging: boolean;
}

/** A controller, by Steam's index for it (not given: the one last used). */
export function controller(index?: number): Pad | null {
  try {
    const all: any[] = store()?.GetControllers() ?? [];
    const want = index ?? (globalThis as any).SteamUIStore?.MostRecentlyActiveControllerIndex;
    const at = Math.max(
      0,
      all.findIndex((c) => c.nControllerIndex === want),
    );
    const c = all[at];
    if (!c) return null;
    const wireless = !!(c.bWireless || c.bBluetooth);
    return {
      index: c.nControllerIndex,
      number: at + 1,
      name: String(c.strName ?? ""),
      wireless,
      battery: wireless && c.ucBatteryLevel > 0 ? Math.min(100, Number(c.ucBatteryLevel)) : null,
      charging: !!c.bCharging,
    };
  } catch {
    return null;
  }
}

export function turnOffController(index: number) {
  try {
    SteamClient.Input.TurnOffController(index);
  } catch (e) {
    console.warn("[DeckyXMB] controller not turned off", e);
  }
}

/** Puts away Steam's own menu for the button held, if that's what's open. */
function hidePowerMenu() {
  try {
    if (store()?.GetControllerPowerMenuVisible()) menus()?.GetContextMenuManagerFromWindow(null)?.ActiveMenu?.Hide();
  } catch (e) {
    console.warn("[DeckyXMB] Steam's power menu not put away", e);
  }
}

/** Whether a button besides the Steam one is down (a shortcut with it, then, not it held). */
const otherDown = (b: Record<string, unknown>) =>
  Object.keys(b).some((k) => b[k] === true && k !== "button_steam" && /^(button_|dpad_|[lr][45]$)|_(click|bumper|trigger)$/.test(k));

/**
 * Calls `held` once the Steam button's been held alone for as long as Controller Settings has it, with the controller's index, while `wanted()`:
 * the controllers are followed only then. A stick moved meanwhile (the mouse, with Steam's button) puts it off till the
 * next press. `check` is to be called now and then, for that and as controllers come and go.
 */
export function watchHold(
  wanted: () => boolean,
  held: (index: number) => void,
): { check(): void; heldNow(): boolean; mousedNow(): boolean; stop(): void } {
  const followed = new Map<number, string>(); // by index: its serial number (another can take its place)
  // the button down ("held": long enough; "mouse": a stick moved first; null: a shortcut)
  const holding = new Map<number, ReturnType<typeof setTimeout> | "held" | "mouse" | null>();
  const sticks = new Set<number>(); // the controllers whose sticks are followed
  const lifting = new Map<number, ReturnType<typeof setTimeout>>(); // told let go, and not down again yet
  const registered: { unregister?: () => void }[] = [];
  let releasedAt = 0;
  let mousedAt = 0;

  const followSticks = (index: number) => {
    if (sticks.has(index)) return;
    sticks.add(index);
    try {
      void Promise.resolve(service()?.StartControllerStateFlow({ controller_index: index, ...AXES_FLOW })).catch(() => {});
    } catch {
      /* not followed */
    }
  };
  const leaveSticks = (index: number) => {
    if (!sticks.delete(index)) return;
    try {
      void Promise.resolve(service()?.EndControllerStateFlow({ controller_index: index, ...AXES_FLOW })).catch(() => {});
    } catch {
      /* gone */
    }
  };
  const stopTimer = (index: number) => {
    const h = holding.get(index);
    if (typeof h !== "string" && h) clearTimeout(h);
  };
  const stayDown = (index: number) => {
    clearTimeout(lifting.get(index));
    lifting.delete(index);
  };
  const letGo = (index: number, at = Date.now()) => {
    stayDown(index);
    stopTimer(index);
    if (holding.get(index) === "held") releasedAt = at;
    if (holding.get(index) === "mouse") mousedAt = at;
    holding.delete(index);
    leaveSticks(index);
  };
  const onButtons = (m: any) => {
    const b = m.Body().toObject();
    const index = b.controller_index ?? 0;
    if (!followed.has(index)) return HANDLED;
    if (!b.button_steam) {
      const at = Date.now();
      if (holding.has(index) && !lifting.has(index)) lifting.set(index, setTimeout(() => letGo(index, at), GAP_MS));
      return HANDLED;
    }
    stayDown(index);
    if (otherDown(b)) {
      if (typeof holding.get(index) === "string") return HANDLED; // (a click of the mouse, say)
      stopTimer(index);
      holding.set(index, null);
    } else if (!holding.has(index)) {
      if (wanted()) followSticks(index);
      const due = () => {
        // (perhaps let go just now: seen which before the menu comes up)
        if (lifting.has(index)) return void holding.set(index, setTimeout(due, GAP_MS));
        if (!wanted()) return void holding.set(index, null);
        holding.set(index, "held");
        held(index);
      };
      holding.set(index, setTimeout(due, (Number(getSettings().steamHold) || 1) * 1000));
    }
    return HANDLED;
  };
  const onAxes = (m: any) => {
    const a = m.Body().toObject();
    const index = a.controller_index ?? 0;
    if (!sticks.has(index)) return HANDLED;
    const moved = [a.joystick_left, a.joystick_right].some((j) => Math.hypot(j?.x ?? 0, j?.y ?? 0) > STICK_MOVED);
    if (moved) {
      stopTimer(index);
      holding.set(index, "mouse");
    }
    return HANDLED;
  };
  const onPowerMenu = (m: any) => {
    if (!wanted()) return HANDLED;
    const index = m.Body().toObject().idx ?? 0;
    hidePowerMenu();
    setTimeout(hidePowerMenu, 0); // (told before Steam's own handler)
    if (!holding.has(index)) held(index); // (a controller whose buttons aren't told of: when Steam takes it as held)
    return HANDLED;
  };
  const register = () => {
    if (registered.length || !service()) return;
    try {
      registered.push(service().RegisterForNotifyButtonStateChanged(onButtons), service().RegisterForNotifyControllerPowerMenu(onPowerMenu));
      registered.push(service().RegisterForNotifyAxesStateChanged?.(onAxes) ?? {});
    } catch (e) {
      console.warn("[DeckyXMB] Steam button held not followed", e);
    }
  };
  const unfollow = (index: number) => {
    followed.delete(index);
    letGo(index);
    try {
      void Promise.resolve(service()?.EndControllerStateFlow({ controller_index: index, ...BUTTONS_FLOW })).catch(() => {});
    } catch {
      /* gone */
    }
  };
  return {
    check() {
      const on = wanted();
      if (on) register();
      let now: any[] = [];
      try {
        now = on ? (store()?.GetControllers() ?? []) : [];
      } catch {
        /* none */
      }
      for (const [index, serial] of [...followed]) if (!now.some((c) => c.nControllerIndex === index && String(c.strSerialNumber) === serial)) unfollow(index);
      for (const c of now) {
        if (followed.has(c.nControllerIndex)) continue;
        followed.set(c.nControllerIndex, String(c.strSerialNumber));
        try {
          void Promise.resolve(service()?.StartControllerStateFlow({ controller_index: c.nControllerIndex, ...BUTTONS_FLOW })).catch(() => {});
        } catch {
          /* not followed */
        }
      }
    },
    /** It's still down from being held, or was let go of a moment ago (Steam tells of a press as it's let go: not another one). */
    heldNow: () => [...holding.values()].includes("held") || Date.now() - releasedAt < RELEASE_MS,
    /** Likewise for a press a stick was moved during: it was for the mouse, not for a menu. */
    mousedNow: () => [...holding.values()].includes("mouse") || Date.now() - mousedAt < RELEASE_MS,
    stop() {
      [...followed.keys()].forEach(unfollow);
      registered.splice(0).forEach((r) => r?.unregister?.());
    },
  };
}
