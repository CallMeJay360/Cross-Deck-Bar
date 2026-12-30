// The Game column's Search: what's been typed, and what it finds in the library (games, software, tools, or all).
import { allGamesByName, Game, gameByAppid, softwareByName, toolsByName } from "./library";

// What's looked through, □ going from one to the next; `name` is what the empty text box asks for.
const KINDS = [
  { label: "All", name: "Search", none: "Nothing found", list: () => [...allGamesByName(), ...softwareByName(), ...toolsByName()].sort((a, b) => a.name.localeCompare(b.name)) },
  { label: "Games", name: "Game name", none: "No games found", list: allGamesByName },
  { label: "Software", name: "Software name", none: "No software found", list: softwareByName },
  { label: "Tools", name: "Tool name", none: "No tools found", list: toolsByName },
];

let query = "";
let kind = 0;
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

export const searchKind = () => KINDS[kind];
export function nextSearchKind() {
  kind = (kind + 1) % KINDS.length;
  library = null;
}

/** A new search: nothing typed, all of the library looked through, and it's read again. */
export function newSearch() {
  query = "";
  kind = 0;
  library = null;
}

/**
 * What's found: each word typed starts a word of the name (or all of it starts the name, spaces aside), those whose
 * name starts with it first, each lot in order of name.
 */
export function foundGames(): Game[] {
  const typed = wordsOf(query);
  if (!typed.length) return [];
  library ??= KINDS[kind].list().map((g) => ({ appid: g.appid, name: g.name, words: wordsOf(g.name) }));
  const whole = typed.join("");
  const starts: number[] = [];
  const others: number[] = [];
  for (const g of library) {
    if (g.words.join("").startsWith(whole)) starts.push(g.appid);
    else if (typed.every((t) => g.words.some((w) => w.startsWith(t)))) others.push(g.appid);
  }
  return [...starts, ...others].flatMap((appid) => gameByAppid(appid) ?? []); // (each as it is now: installed or not)
}
