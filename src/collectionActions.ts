// Renaming and deleting one of Steam's collections, from △ on its folder.
import { collectionsChanged } from "./library";

declare const collectionStore: any;

export async function renameCollection(id: string, name: string) {
  const c = collectionStore.GetCollection(id);
  c.displayName = name;
  await c.Save();
  collectionsChanged.notify();
}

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
