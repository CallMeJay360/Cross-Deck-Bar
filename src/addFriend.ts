// Adding a friend by their friend code (your Steam account number), through Steam's friends UI's own store. A code is looked
// up first, so who it is can be shown before anything's sent.
const ui = () => (globalThis as any).friendStore?.m_FriendsUIFriendStore;
const LOOK_MS = 200;
const WAIT_MS = 6000; // (a code that's nobody's is never answered)

export interface Found {
  name: string;
  avatar: string;
  player: any;
}

export const myCode = (): string => String(ui()?.self?.accountid ?? "");

/** Who has this code, or why they can't be asked. */
export async function findByCode(code: string): Promise<Found | string> {
  const account = Number(code);
  if (!account || account > 0xffffffff) return "That isn't a friend code.";
  if (code === myCode()) return "That's your own friend code.";
  const player = ui()?.GetPlayer?.(account);
  if (!player) return "Friend codes can't be looked up here.";
  player.LoadIfNecessary?.();
  for (let waited = 0; ; waited += LOOK_MS) {
    const p = player.persona;
    // (a stranger's name arrives without the rest ever counting as loaded)
    if (p?.m_strPlayerName) break;
    if (waited >= WAIT_MS) return "No one was found with that friend code.";
    await new Promise((r) => setTimeout(r, LOOK_MS));
  }
  const name: string = player.display_name || player.persona.m_strPlayerName;
  // (Steam's relationships: 3 friends, 4 asked by you already)
  if (player.efriendrelationship === 3) return `You're already friends with ${name}.`;
  if (player.efriendrelationship === 4) return `You've already sent ${name} a request.`;
  return { name, avatar: player.persona.avatar_url_full || player.persona.avatar_url_medium || "", player };
}

export async function sendRequest(found: Found): Promise<boolean> {
  const said = await ui().SendFriendInvite(found.player);
  return said?.eResult === 1;
}

// The screen itself is the XMB's (XMBHome): the menu says so here.
const openers = new Set<() => boolean>();
export function onShowAddFriend(open: () => boolean) {
  openers.add(open);
  return () => void openers.delete(open);
}
export const showAddFriend = () => void [...openers].some((open) => open());
