// Pictures saved from a chat: kept by the backend in Pictures/Steam Chat Images, and listed in the Screenshots column.
import { call } from "@decky/api";
import { signal } from "./signal";

export interface ChatImage {
  name: string;
  saved: number; // unix seconds
  url: string; // the picture itself (a data address)
}

const changes = signal();
export const useChatImages = changes.use;
let images: ChatImage[] = [];
/** Newest first (empty until loaded: see refreshChatImages). */
export const chatImages = () => images;

const key = (list: ChatImage[]) => list.map((i) => `${i.name}:${i.saved}`).join();

export async function refreshChatImages(): Promise<void> {
  try {
    const found = await call<[], { name: string; saved: number }[]>("list_chat_images");
    const next: ChatImage[] = [];
    for (const f of [...(found ?? [])].sort((a, b) => b.saved - a.saved)) {
      // (each is read the once)
      const url = images.find((i) => i.name === f.name && i.saved === f.saved)?.url ?? (await call<[string], string | null>("get_chat_image", f.name));
      if (url) next.push({ ...f, url });
    }
    if (key(next) === key(images)) return;
    images = next;
    changes.notify();
  } catch (e) {
    console.warn("[DeckyXMB] chat pictures unavailable", e);
  }
}

const KINDS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/webp": "webp" };

/** Saves one, from its address in the chat. The same picture saved again replaces itself. */
export async function saveChatImage(url: string): Promise<void> {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error("It couldn't be downloaded");
  const blob = await reply.blob();
  const data = await new Promise<string>((done, failed) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => failed(reader.error);
    reader.readAsDataURL(blob);
  });
  const id = (url.split(/[?#]/)[0].split("/").filter(Boolean).pop() ?? "picture").replace(/\.[^.]*$/, "").replace(/[^A-Za-z0-9_-]/g, "").slice(-16);
  if (!(await call<[string, string], boolean>("save_chat_image", `chat_${id}.${KINDS[blob.type] ?? "jpg"}`, data))) throw new Error("It couldn't be written");
  await refreshChatImages();
}

export async function deleteChatImage(name: string): Promise<void> {
  if (!(await call<[string], boolean>("delete_chat_image", name))) throw new Error("It couldn't be deleted");
  await refreshChatImages();
}
