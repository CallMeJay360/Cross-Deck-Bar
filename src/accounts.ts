// The Steam accounts saved on this device, as Steam's own user chooser lists them (its login store), and switching
// between them or adding one, by the calls its Change Account box makes. Either one restarts Steam. (Confirmed on
// device 2026-12.)
import { hushMusic } from "./player";
import { loadMe } from "./friends";
import { userName } from "./system";

declare const SteamClient: any;

export interface Account {
  accountName: string; // the name it signs in with
  name: string; // its Steam profile name
  avatar: string[]; // its profile picture, the freshest first
  current: boolean;
}

/** Every saved account, yours first. Yours alone if Steam's list can't be read. */
export function loadAccounts(): Account[] {
  const me = loadMe();
  const mine = [me?.avatarFull, me?.avatar].filter((src): src is string => !!src);
  let saved: any[] = [];
  let signedIn = "";
  try {
    const g: any = globalThis;
    saved = [...(g.loginStore?.m_vecLoginUsers ?? [])];
    signedIn = String(g.loginStore?.m_strAccountName || g.App?.m_CurrentUser?.strAccountName || "");
  } catch (e) {
    console.warn("[DeckyXMB] accounts not read", e);
  }
  const accounts: Account[] = saved
    .filter((u) => u?.accountName)
    .map((u) => {
      const current = u.accountName === signedIn;
      return {
        accountName: String(u.accountName),
        name: current ? userName() : String(u.personaName || u.accountName),
        // (avatarUrl: the picture Steam keeps of each saved account, shown whoever is signed in)
        avatar: [...(current ? mine : []), ...(u.avatarUrl ? [String(u.avatarUrl)] : [])],
        current,
      };
    })
    .sort((a, b) => Number(b.current) - Number(a.current));
  if (!accounts[0]?.current) accounts.unshift({ accountName: signedIn, name: userName(), avatar: mine, current: true });
  return accounts;
}

/** Restarts Steam signed in to another saved account (asking for its sign-in or PIN first, if it needs one). */
export const switchAccount = (accountName: string) => hushMusic().then(() => SteamClient.User.RestartAsUser(accountName));

/** Restarts Steam at its sign-in screen, to add an account (the saved ones stay). */
export const addAccount = () => hushMusic().then(() => SteamClient.User.RestartToLoginScreen());
