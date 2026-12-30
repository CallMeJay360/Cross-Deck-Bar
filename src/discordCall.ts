// Party Chat's Discord Call, through the Steamcord plugin: its own backend is asked for your Discord friends and to
// start the call (the methods its own friend list and Call button use). Its call screen is its own.
import { makeRoom, unduck } from "./player";

export const ask = <T>(method: string, ...args: unknown[]): Promise<T> => (globalThis as any).DeckyBackend.call("loader/call_plugin_method", "Steamcord", method, ...args);

export interface DiscordFriend {
  id: string;
  name: string;
  avatar: string;
  status: string; // "online", "idle", "dnd", or anything else: offline
}

/** Whether you're in a Discord call (or voice channel) already. */
export const inDiscordCall = async (): Promise<boolean> => !!(await ask<any>("get_state"))?.vc;

export const avatarUrl = (id?: string, avatar?: string) => (id && avatar ? `https://cdn.discordapp.com/avatars/${id}/${avatar}.png?size=128` : "https://cdn.discordapp.com/embed/avatars/0.png");

const person = (f: any): DiscordFriend => ({
  id: String(f.id),
  name: String(f.global_name || f.username),
  avatar: avatarUrl(f.id, f.avatar),
  status: String(f.status),
});

export const isAbout = (f: DiscordFriend): boolean => ["online", "idle", "dnd"].includes(f.status);

/** All your Discord friends. */
export async function discordFriends(): Promise<DiscordFriend[]> {
  const said = await ask<any>("get_friends");
  if (!Array.isArray(said?.friends)) throw new Error("no friends list");
  return said.friends.map(person);
}

/** The friends you have one-on-one chats with, the latest talked with first (a message's id rises with time). */
export async function recentFriends(): Promise<DiscordFriend[]> {
  const chats = await ask<any>("get_dm_channels");
  if (!Array.isArray(chats)) throw new Error("no chats list");
  const latest = (c: any) => BigInt(c.last_message_id || 0);
  return chats
    .filter((c: any) => c.type === 1 && c.recipients?.[0]?.relationship === 1)
    .sort((a: any, b: any) => (latest(a) < latest(b) ? 1 : latest(a) > latest(b) ? -1 : 0))
    .map((c: any) => person(c.recipients[0]));
}

export const leaveDiscordCall = (): Promise<unknown> => (unduck("discord"), ask("disconnect_vc"));

/** Rings them: your conversation with them (made if there's none), then its call. */
export async function callDiscordFriend(id: string): Promise<void> {
  const dm = await ask<any>("open_dm", id);
  if (!dm?.id) throw new Error("no conversation");
  makeRoom("discord"); // (it rings now)
  await ask("dm_call", String(dm.id), false);
}
