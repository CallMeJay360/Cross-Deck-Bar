// The Music column's own songs: those in the device's Music folder and in any added in Settings > Music Settings,
// with their tags (read as they're listed or played).
import { call, FileSelectionType, openFilePicker } from "@decky/api";
import { timeout } from "./async";
import { getSettings, updateSettings } from "./settings";
import { signal } from "./signal";

export interface Song {
  path: string;
  name: string; // the file's name
  dir: string; // the folder it's in
  top: boolean; // loose in the Music folder itself (listed under Uncategorized)
}

export interface Tags {
  title: string;
  artist: string;
  album: string;
  genre: string;
  number: number;
  disc: number;
  seconds: number;
  released: string;
  codec: string;
  rate: number; // samples a second
  bitrate: number;
  size: number; // bytes
}

const WAIT_MS = 30000;
const AT_ONCE = 20; // tags read this many at a time, shown as they come
const changes = signal();
let songs: Song[] = [];
let loading: Promise<void> | null = null;
let again = false;

export const allSongs = () => songs;
export const useLocalMusic = changes.use;

/** Search again; notifies if any are new or gone. */
export function refreshMusic(): Promise<void> {
  if (loading) again = true; // (a folder added as they're being read)
  loading ??= (async () => {
    do {
      again = false;
      try {
        const next = (await timeout(call<[string[]], Song[]>("list_music", getSettings().musicFolders), WAIT_MS, "music")) ?? [];
        const key = (l: Song[]) => l.map((s) => s.path).join("|");
        if (key(next) !== key(songs)) {
          songs = next;
          changes.notify();
        }
      } catch (e) {
        console.warn("[DeckyXMB] music unavailable", e);
      }
    } while (again);
    loading = null;
  })();
  return loading;
}

const known = new Map<string, Tags | null>(); // by path (null: being read, or couldn't be)

/** A song's tags, if read yet. */
export const tagsOf = (path: string) => known.get(path) ?? undefined;

/** Read the tags of any of these not read yet. */
export async function readTags(paths: string[]): Promise<void> {
  const wanted = paths.filter((p) => !known.has(p));
  for (const p of wanted) known.set(p, null);
  for (let i = 0; i < wanted.length; i += AT_ONCE) {
    const some = wanted.slice(i, i + AT_ONCE);
    try {
      const got = await timeout(call<[string[], string[]], Record<string, Tags>>("music_tags", some, getSettings().musicFolders), WAIT_MS, "tags");
      for (const p of some) if (got?.[p]) known.set(p, got[p]);
      changes.notify();
    } catch (e) {
      console.warn("[DeckyXMB] tags unavailable", e);
      for (const p of some) known.delete(p); // (asked again later)
    }
  }
}

const covers = new Map<string, string>(); // a song's own picture, by its path ("": it has none)
let covering = false;
let coverWanted: string[] = [];

/** A song's cover, if it has one and it's been read. */
export const coverOf = (path: string) => covers.get(path) || undefined;

/** Read the covers of these (the list last asked for first), shown as they come. */
export async function readCovers(paths: string[]): Promise<void> {
  coverWanted = paths;
  if (covering) return;
  covering = true;
  try {
    for (let path; (path = coverWanted.find((p) => !covers.has(p))); ) {
      const uri = await timeout(call<[string, string[]], string | null>("music_cover", path, getSettings().musicFolders), WAIT_MS, "cover").catch(() => null);
      covers.set(path, uri ?? "");
      if (uri) changes.notify();
    }
  } finally {
    covering = false;
  }
}

async function change<A extends unknown[]>(method: string, ...args: A) {
  const done = await timeout(call<A, unknown>(method, ...args), WAIT_MS, method);
  if (!done) throw new Error("not done");
  return done;
}

export async function deleteSongs(paths: string[]) {
  await change("delete_songs", paths, getSettings().musicFolders);
  await refreshMusic();
}

/** Change a tag of these songs, and read theirs again. */
export async function writeTags(paths: string[], field: string, value: string) {
  try {
    await change("write_music_tags", paths, field, value, getSettings().musicFolders);
  } finally {
    for (const p of paths) known.delete(p);
    await readTags(paths);
  }
}

export async function deleteMusicFolder(dir: string) {
  await change("delete_music_folder", dir, getSettings().musicFolders);
  await refreshMusic();
}

export async function renameMusicFolder(dir: string, name: string) {
  const to = String(await change("rename_music_folder", dir, name, getSettings().musicFolders));
  // (added folders at or under it moved with it, and so did how each was sorted)
  const moved = (p: string) => (p === dir || p.startsWith(`${dir}/`) ? to + p.slice(dir.length) : p);
  const { musicFolders, musicFolderViews, musicPlays } = getSettings();
  const rekey = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [moved(k), v]));
  updateSettings({ musicFolders: musicFolders.map(moved), musicFolderViews: rekey(musicFolderViews), musicPlays: rekey(musicPlays) });
  await refreshMusic();
}

const inHome = "/home/deck";

/** Music Settings > Add Folder: chosen in Decky's file browser, then searched too. */
export async function addMusicFolder() {
  let folder: string;
  try {
    const picked = await openFilePicker(FileSelectionType.FOLDER, inHome, false, true);
    folder = (picked.realpath || picked.path).replace(/\/+$/, "");
  } catch {
    return; // closed without choosing
  }
  const had = getSettings().musicFolders;
  if (!folder || had.includes(folder)) return;
  updateSettings({ musicFolders: [...had, folder] });
  void refreshMusic();
}

/** No longer searched (its files stay where they are). */
export function removeMusicFolder(folder: string) {
  updateSettings({ musicFolders: getSettings().musicFolders.filter((f) => f !== folder) });
  void refreshMusic();
}
