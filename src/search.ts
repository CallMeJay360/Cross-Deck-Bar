// The Game column's Search for Game: what's been typed, and the games in the library it finds.
import { allGamesByName, Game, gameByAppid } from "./library";

let query = "";
let library: { appid: number; name: string; words: string[] }[] | null = null;

/** A name as it's matched: no capitals, accents or marks ("Assassin's" is found by "assassins"). */
const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\p{M}'’™®©]/gu, "")
    .toLowerCase();
const wordsOf = (s: string) => plain(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

export const searchQuery = () => query;
export const setSearchQuery = (text: string) => void (query = text);

/** A new search: nothing typed, and the library read again. */
export function newSearch() {
  query = "";
  library = null;
}

/**
 * The games found: each word typed starts a word of the name (or all of it starts the name, spaces aside), those whose
 * name starts with it first, each lot in order of name.
 */
export function foundGames(): Game[] {
  const typed = wordsOf(query);
  if (!typed.length) return [];
  library ??= allGamesByName().map((g) => ({ appid: g.appid, name: g.name, words: wordsOf(g.name) }));
  const whole = typed.join("");
  const starts: number[] = [];
  const others: number[] = [];
  for (const g of library) {
    if (g.words.join("").startsWith(whole)) starts.push(g.appid);
    else if (typed.every((t) => g.words.some((w) => w.startsWith(t)))) others.push(g.appid);
  }
  return [...starts, ...others].flatMap((appid) => gameByAppid(appid) ?? []); // (each as it is now: installed or not)
}
