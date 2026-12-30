// Which of Party Chat's two calls are live: what its menu says "Active" under, and what △ on Party Chat can leave.
import { useEffect, useState } from "react";
import { hasSteamcord } from "./discord";
import { ask, callDiscordFriend, leaveDiscordCall } from "./discordCall";
import { inRoom, leaveRoom, Party } from "./party";
import { pauseMusic } from "./player";

const LOOK_MS = 1000;
let discord = false; // (Steamcord can only be asked, not read: as it last said)
let channel = ""; // the Discord call's
let withWhom = ""; // and whose it is, if it's a one-on-one
let version = 0;
let last = "";
const listeners = new Set<() => void>();

export const isLive = (which: Party): boolean => (which === "steam" ? inRoom() : discord);

/** Whether it's them you're on a Discord call with. */
export const onDiscordCallWith = (user: string): boolean => discord && withWhom === user;

async function lookDiscord() {
  const vc = hasSteamcord() ? (await ask<any>("get_state").catch(() => undefined))?.vc : undefined;
  discord = !!vc;
  const now = String(vc?.channel_id ?? "");
  if (now === channel) return;
  channel = now;
  withWhom = "";
  if (!now) return;
  const chats = await ask<any>("get_dm_channels").catch(() => []);
  const chat = Array.isArray(chats) ? chats.find((c: any) => String(c.id) === now && c.type === 1) : undefined;
  withWhom = String(chat?.recipients?.[0]?.id ?? "");
}

/** A call joined from Steamcord's own screens pauses the music too (it says nothing: asked); returns what stops it. */
export function watchCallJoins(): () => void {
  let was: string | undefined; // (the first answer is only what's so already)
  const id = setInterval(async () => {
    if (!hasSteamcord()) return;
    const said = await ask<any>("get_state").catch(() => undefined);
    if (!said) return;
    const now = String(said.vc?.channel_id ?? "");
    if (was !== undefined && now && now !== was) pauseMusic();
    was = now;
  }, LOOK_MS);
  return () => clearInterval(id);
}

export async function ringDiscord(user: string) {
  await callDiscordFriend(user);
  await liveCalls();
}

export async function liveCalls(): Promise<Party[]> {
  await lookDiscord();
  const key = `${isLive("steam")}|${discord}|${withWhom}`;
  if (key !== last) {
    last = key;
    version++;
    listeners.forEach((told) => told());
  }
  return (["discord", "steam"] as const).filter(isLive);
}

export async function leaveCall(which: Party) {
  if (which === "steam") leaveRoom();
  else await leaveDiscordCall().catch((e) => console.warn("[DeckyXMB] Discord call not left", e));
  await liveCalls();
}

/** Looked at while Party Chat is open; returns what stops it. */
export function watchCalls() {
  void liveCalls();
  const id = setInterval(() => void liveCalls(), LOOK_MS);
  return () => clearInterval(id);
}

/** Changes as a call starts or ends. */
export function useCalls() {
  const [seen, setSeen] = useState(version);
  useEffect(() => {
    const told = () => setSeen(version);
    listeners.add(told);
    told();
    return () => void listeners.delete(told);
  }, []);
  return seen;
}
