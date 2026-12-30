// Renaming and deleting one of Steam's collections, from △ on its folder.
import { collectionsChanged } from "./library";

declare const collectionStore: any;

export async function renameCollection(id: string, name: string) {
  const c = collectionStore.GetCollection(id);
  c.displayName = name;
  await c.Save();
  collectionsChanged.notify();
}

/** A new, empty collection in Steam. */
export async function createCollection(name: string) {
  await collectionStore.NewUnsavedCollection(name, undefined, []).Save();
  collectionsChanged.notify();
}

// Its name is asked on the XMB (XMBHome): the menu says so here.
const openers = new Set<() => void>();
export function onNewCollection(open: () => void) {
  openers.add(open);
  return () => void openers.delete(open);
}
export const askNewCollection = () => void openers.forEach((open) => open());

/** Puts a game in it or takes it out (Steam's own call, which saves it). */
export function setInCollection(id: string, appid: number, on: boolean) {
  collectionStore.AddOrRemoveApp([appid], on, id);
  collectionsChanged.notify();
}

/** Deletes it from Steam (its games stay in the library). */
export async function deleteCollection(id: string) {
  await collectionStore.GetCollection(id).Delete();
  collectionsChanged.notify();
}
