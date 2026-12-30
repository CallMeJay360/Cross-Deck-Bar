// The Video column's videos: Steam's saved recordings (its Game Recording clips, opened in Steam's own player) and
// the video files in the device's Videos folder and any added in Settings > Video Settings (played by the XMB).
import { makeRoom, unduck } from "./player";
import { call, FileSelectionType, openFilePicker } from "@decky/api";
import { timeout } from "./async";
import { getSettings, updateSettings } from "./settings";
import { signal } from "./signal";
import { mainHistory } from "./system";
import { codeOf, findValue, lookup, steamService } from "./webpack";

export interface Video {
  id: string; // "clip:<id>" or "file:<path>"
  name: string; // a file's name ("" for a clip: it's named after its game)
  created: number; // unix seconds
  clip?: { id: string; appid: number; ms: number; thumb: string; summary: any }; // (summary: Steam's own record)
  file?: { path: string; size: number; album: string; thumb?: string }; // (album: the scanned folder it's in)
}

const WAIT_MS = 15000;
const changes = signal();
let clips: Video[] = [];
let files: Video[] = [];
let videos: Video[] = [];
let loading: Promise<void> | null = null;
let again = false;

/** Every video, newest first (empty until loaded: see refreshVideos). */
export const allVideos = () => videos;
export const useVideos = changes.use;

export const clipService = steamService("GameRecording.GetClips#1", (v) => typeof v?.GetClips === "function" && !!v.GetClipsHandler);

async function readClips() {
  if (!clipService()) return; // (not in this Steam)
  const r: any = await timeout(Promise.resolve(clipService().GetClips({})), WAIT_MS, "recordings");
  if (r?.GetEResult?.() !== 1) return;
  clips = (r.Body().clip() ?? []).map((c: any) => {
    const o = c.toObject();
    return {
      id: `clip:${o.clip_id}`,
      name: "",
      created: Number(o.date_recorded) || 0,
      clip: { id: String(o.clip_id), appid: Number(o.game_id) || 0, ms: Number(o.duration_ms) || 0, thumb: String(o.thumbnail_url ?? ""), summary: o },
    };
  });
}

async function readFiles() {
  const list = await timeout(call<[string[]], { path: string; name: string; size: number; mtime: number; album: string }[]>("list_videos", getSettings().videoFolders), WAIT_MS, "videos");
  files = (list ?? []).map((f) => ({ id: `file:${f.path}`, name: f.name, created: f.mtime, file: { path: f.path, size: f.size, album: f.album, thumb: thumbs.get(f.path) } }));
}

const thumbs = new Map<string, string>(); // a file's picture, by its path ("": none could be made)
let picturing = false;

/** A picture of each file that has none yet (made by the plugin's backend), shown as they come. */
async function readThumbs() {
  if (picturing) return;
  picturing = true;
  try {
    for (let v; (v = files.find((f) => !thumbs.has(f.file!.path))); ) {
      const path = v.file!.path;
      const uri = await timeout(call<[string, string[]], string | null>("video_thumb", path, getSettings().videoFolders), WAIT_MS, "picture").catch(() => null);
      thumbs.set(path, uri ?? "");
      if (!uri) continue;
      for (const f of files) if (f.file!.path === path) f.file!.thumb = uri;
      changes.notify();
    }
  } finally {
    picturing = false;
  }
}

/** One just deleted: gone from the list at once. */
export function forgetVideo(id: string) {
  clips = clips.filter((v) => v.id !== id);
  files = files.filter((v) => v.id !== id);
  videos = videos.filter((v) => v.id !== id);
  changes.notify();
}

/** Read them again; notifies if any are new or gone. */
export function refreshVideos(): Promise<void> {
  if (loading) again = true; // (a folder added as they're being read)
  loading ??= (async () => {
    do {
      again = false;
      for (const read of [readClips, readFiles]) await read().catch((e) => console.warn("[DeckyXMB] videos unavailable", e));
      const next = [...clips, ...files].sort((a, b) => b.created - a.created);
      const key = (l: Video[]) => l.map((v) => v.id).join("|");
      if (key(next) !== key(videos)) {
        videos = next;
        changes.notify();
      }
    } while (again);
    loading = null;
    void readThumbs();
  })();
  return loading;
}

/** A recording, in Steam's own player (as its Media page opens one). */
export function openClip(id: string) {
  makeRoom("video");
  const history = mainHistory();
  history?.push(`/media/item/clip/${id}`, { item: { type: "clip", id } });
  // (Steam's player left: the volume back)
  const left = history?.listen((to: any) => {
    if (String((to?.pathname ?? to?.location?.pathname) || "").startsWith("/media/item/clip")) return;
    left?.();
    unduck("video");
  });
}

// Steam's way of reading a file of the device's into the page (as for a chat attachment).
export const fileFromPath = lookup<any>(() => findValue((v) => ["SetPendingFilePath", "valvefile"].every((n) => codeOf(v).includes(n))));

/** An address a <video> can play a file from (to be given back with URL.revokeObjectURL). */
export async function videoUrl(path: string, win: Window, anchor: EventTarget): Promise<string> {
  const read = fileFromPath();
  if (!read) throw new Error("not in this version of Steam");
  const file = await timeout(read(path, { ownerWindow: win }, anchor) as Promise<File>, WAIT_MS, "video file");
  return (win as any).URL.createObjectURL(file);
}

const inHome = "/home/deck";

/** Video Settings > Add Folder: chosen in Decky's file browser, then scanned too. */
export async function addVideoFolder() {
  let folder: string;
  try {
    const picked = await openFilePicker(FileSelectionType.FOLDER, inHome, false, true);
    folder = (picked.realpath || picked.path).replace(/\/+$/, "");
  } catch {
    return; // closed without choosing
  }
  const had = getSettings().videoFolders;
  if (!folder || had.includes(folder)) return;
  updateSettings({ videoFolders: [...had, folder] });
  void refreshVideos();
}

/** No longer scanned (its files stay where they are). */
export function removeVideoFolder(folder: string) {
  updateSettings({ videoFolders: getSettings().videoFolders.filter((f) => f !== folder) });
  void refreshVideos();
}
