import { Friend, loadFriends } from "./friends";

export const accountOfFriend = (f: Friend): number => Number(BigInt.asUintN(32, BigInt(f.steamid)));
export const findByAccount = (account: number): Friend | undefined => loadFriends().find((f) => accountOfFriend(f) === account);
