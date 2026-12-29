// Which drive a game here is on: Steam's library folders say for its own games, a non-Steam game's paths for it.
import { useEffect } from "react";
import { Game, isShortcut } from "./library";
import { signal } from "./signal";

declare const SteamClient: any;

export type Drive = "SSD" | "EXTERNAL"; // the built-in drive; an SD card or an external one

const changed = signal();
const external = new Set<number>(); // app ids on an SD card or external drive
const shortcuts = new Map<number, boolean>(); // non-Steam games asked about: whether they're on one
const STALE_MS = 10000; // (a game moved, a card put in or taken out)
let folderApps: number[] = [];
let readAt = 0;

async function readFolders() {
  readAt = Date.now();
  try {
    const folders: any[] = (await SteamClient.InstallFolder.GetInstallFolders()) ?? [];
    const next = folders.filter((f) => !f.bIsFixed).flatMap((f) => (f.vecApps ?? []).map((a: any) => Number(a.nAppID)));
    if (next.join() === folderApps.join()) return;
    folderApps.forEach((id) => external.delete(id));
    next.forEach((id) => external.add(id));
    folderApps = next;
    changed.notify();
  } catch (e) {
    console.warn("[DeckyXMB] install folders not read", e);
  }
}

// (SteamOS puts cards and drives under /run/media)
const onMedia = (path: unknown) => String(path ?? "").replace(/^"/, "").startsWith("/run/media/");

function readShortcut(appid: number) {
  shortcuts.set(appid, false);
  try {
    let done = false;
    let handle: any;
    handle = SteamClient.Apps.RegisterForAppDetails(appid, (d: any) => {
      if (done) return;
      done = true;
      setTimeout(() => handle?.unregister?.(), 0);
      if (!onMedia(d?.strShortcutExe) && !onMedia(d?.strShortcutStartDir)) return;
      shortcuts.set(appid, true);
      changed.notify();
    });
  } catch (e) {
    console.warn("[DeckyXMB] shortcut details not read", e);
  }
}

/** The drive a game is on, or none if it isn't on this device; drawn again once it's known. */
export function useDrive(g: Game | undefined): Drive | null {
  changed.use();
  useEffect(() => {
    if (!g?.local) return;
    if (Date.now() - readAt > STALE_MS) void readFolders();
    if (isShortcut(g) && !shortcuts.has(g.appid)) readShortcut(g.appid);
  }, [g?.appid, g?.local]);
  if (!g?.local) return null;
  return (isShortcut(g) ? shortcuts.get(g.appid) : external.has(g.appid)) ? "EXTERNAL" : "SSD";
}
