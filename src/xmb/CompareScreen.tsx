// Compare Trophies: from a friend's card, the games you both own that have them; from a game in Trophy Collection, the
// friends who have it. Then one game's trophies with a column
// for each of you (laid out as the PS3's). Over the XMB, which passes what's pressed on to `input`.
import { GamepadButton } from "@decky/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { refreshCardStats, useCardStats } from "../cardStats";
import { SharedGame, useGameFriends, useShared, useUnlocks } from "../compare";
import { formatDateTime } from "../datetime";
import { Friend, friendMiniProfile, loadFriends, myMiniProfile } from "../friends";
import { gameByAppid, lastTrophies, loadTrophies, sortTrophies, Trophy, TROPHY_SORTS } from "../library";
import { updateSettings, useSettings } from "../settings";
import { playSound } from "../sound";
import { consume, FallbackImg, Hint } from "./common";
import type { MenuInput } from "./GameMenu";
import { LOCKED_TROPHY } from "./locked";
import { Cup, Tier, tierOf, TrophyDetail } from "./TrophyPage";

const LEFT = 125;
const WIDTH = 1030;
const MINE = 780; // the columns' left edges
const THEIRS = 970;
const GAMES = { top: 166, row: 70, shown: 8 };
// One game's page: the selected trophy stays where it is and the column moves past it, as the XMB's; the two cups stand
// under each of your cards (their centres).
const ONE = { at: 343, above: 222, below: 478, row: 70, before: 2, after: 4 };
const COLUMNS = [930, 1090];
const MOVE = "top 160ms ease-out, left 160ms ease-out, width 160ms ease-out, height 160ms ease-out, font-size 160ms ease-out, opacity 160ms";
const yOf = (d: number) => (d < 0 ? ONE.above + (d + 1) * ONE.row : d > 0 ? ONE.below + (d - 1) * ONE.row : ONE.at);

const art = (appid: number) =>
  gameByAppid(appid)?.icon ?? [`https://steamloopback.host/assets/${appid}/header.jpg`, `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`];

const clip = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } as const;

function At({ x, y, w, size = 17, dim, centre, children }: { x: number; y: number; w?: number; size?: number; dim?: boolean; centre?: boolean; children: any }) {
  return (
    <div className="xmb-text" style={{ position: "absolute", left: x, top: y, width: w, fontSize: size, opacity: dim ? 0.5 : 1, textAlign: centre ? "center" : undefined, ...clip }}>
      {children}
    </div>
  );
}

function Bar({ x, y, width, pct }: { x: number; y: number; width: number; pct: number }) {
  return (
    <div style={{ position: "absolute", left: x, top: y, width, height: 8, borderRadius: 4, border: "1px solid rgba(255,255,255,.35)", background: "rgba(0,0,0,.3)", overflow: "hidden" }}>
      <div style={{ width: `${pct}%`, height: "100%", background: "linear-gradient(180deg, #fff, #9fd0ff)" }} />
    </div>
  );
}

const percent = (got: number, total: number) => (total ? Math.floor((got / total) * 100) : 0);
const rule = (top: number) => <div style={{ position: "absolute", left: LEFT, width: WIDTH, top, height: 1, background: "rgba(255,255,255,.45)" }} />;

function Faces({ me, friend, top }: { me: Friend; friend: Friend; top: number }) {
  return (
    <>
      {[me, friend].map((p, i) => (
        <div key={i}>
          <div style={{ position: "absolute", left: (i ? THEIRS : MINE) + 52, top, width: 56, height: 56, borderRadius: 6, overflow: "hidden", boxShadow: "0 2px 6px rgba(0,0,0,.5)" }}>
            <FallbackImg srcs={[p.avatarFull, p.avatar].filter(Boolean)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </div>
          <At x={(i ? THEIRS : MINE) + 4} y={top + 60} w={152} size={16} centre>
            {i ? p.name : "You"}
          </At>
        </div>
      ))}
    </>
  );
}

const lit = (on: boolean) => ({
  background: on ? "linear-gradient(90deg, rgba(255,255,255,.26), rgba(255,255,255,.1))" : undefined,
  borderTop: `1px solid ${on ? "rgba(255,255,255,.4)" : "transparent"}`,
  borderBottom: `1px solid ${on ? "rgba(255,255,255,.4)" : "rgba(255,255,255,.08)"}`,
});

const Message = ({ top, text, left = LEFT + 8 }: { top: number; text: string; left?: number }) => (
  <At x={left} y={top + 24} w={WIDTH} size={20}>
    {text}
  </At>
);

const Hints = ({ children }: { children: any }) => (
  <div className="xmb-text" style={{ position: "absolute", right: LEFT, bottom: 26, display: "flex", gap: 28, fontSize: 17 }}>
    {children}
  </div>
);

/** The row shown first, keeping the selected one in view. */
const topOf = (sel: number, count: number, shown: number) => Math.max(0, Math.min(count - shown, sel - 3));

export function CompareScreen({ me, friend, input, close }: { me: Friend; friend: Friend; input: { current: MenuInput | undefined }; close: () => void }) {
  const games = useShared(me.steamid, friend.steamid);
  const [sel, setSel] = useState(0);
  const [byName, setByName] = useState(false);
  const [open, setOpen] = useState<SharedGame | null>(null);
  const list = useMemo(
    () => (Array.isArray(games) ? [...games].sort((a, b) => (byName ? a.name.localeCompare(b.name) : b.played - a.played || a.name.localeCompare(b.name))) : []),
    [games, byName],
  );
  const move = (to: number) => {
    const n = Math.max(0, Math.min(list.length - 1, to));
    if (n !== sel) {
      setSel(n);
      playSound("move");
    }
  };
  // (with a game open, its page takes the buttons)
  if (!open) {
    input.current = {
      dir: (e) => {
        consume(e);
        const b = e.detail?.button;
        if (b === GamepadButton.DIR_DOWN) move(sel + 1);
        else if (b === GamepadButton.DIR_UP) move(sel - 1);
      },
      down: (e) => {
        const b = e.detail?.button;
        if (b !== GamepadButton.BUMPER_LEFT && b !== GamepadButton.BUMPER_RIGHT) return;
        consume(e);
        move(sel + (b === GamepadButton.BUMPER_RIGHT ? GAMES.shown : -GAMES.shown));
      },
      ok: (e) => {
        consume(e);
        if (!list[sel]) return;
        playSound("open");
        setOpen(list[sel]);
      },
      secondary: (e) => {
        consume(e);
        setByName(!byName);
        setSel(0);
        playSound("category");
      },
      options: consume,
      back: (e) => {
        consume(e);
        playSound("back");
        close();
      },
    };
  }
  if (open) return <OneGame me={me} friend={friend} game={open} input={input} close={() => setOpen(null)} />;

  const top = topOf(sel, list.length, GAMES.shown);
  return (
    <div className="xmb-wait" style={{ position: "absolute", inset: 0 }}>
      <At x={LEFT} y={62} size={32}>
        Compare Trophies
      </At>
      <At x={LEFT} y={110} dim>
        Games you both own that have trophies
      </At>
      <Faces me={me} friend={friend} top={44} />
      {rule(152)}
      {games === null && <Message top={GAMES.top} text="Loading games…" />}
      {games === "error" && <Message top={GAMES.top} text="Steam couldn't read the games. Try again in a moment." />}
      {games === "private" && <Message top={GAMES.top} text={`${friend.name}'s games are private.`} />}
      {Array.isArray(games) && !games.length && <Message top={GAMES.top} text="You have no games with trophies in common." />}
      {list.slice(top, top + GAMES.shown).map((g, k) => {
        const y = GAMES.top + k * GAMES.row;
        return (
          <div key={g.appid}>
            <div style={{ position: "absolute", left: LEFT, width: WIDTH, top: y, height: GAMES.row - 2, boxSizing: "border-box", ...lit(top + k === sel) }} />
            <div style={{ position: "absolute", left: LEFT + 20, top: y + 10, width: 104, height: 48, borderRadius: 4, overflow: "hidden", background: "rgba(0,0,0,.3)", boxShadow: "0 2px 6px rgba(0,0,0,.5)" }}>
              <FallbackImg srcs={art(g.appid)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            </div>
            <At x={LEFT + 143} y={y + 20} w={MINE - LEFT - 160} size={20}>
              {g.name}
            </At>
            {[g.mine, g.theirs].map((c, i) => {
              const x = (i ? THEIRS : MINE) + 20;
              return (
                <div key={i}>
                  <At x={x} y={y + 11}>
                    {c.got} <span style={{ opacity: 0.55 }}>/ {c.total}</span>
                  </At>
                  <div style={{ position: "absolute", left: x + 102, top: y + 11 }}>
                    <Cup tier="platinum" size={20} dim={c.got < c.total} />
                  </div>
                  <Bar x={x} y={y + 42} width={120} pct={percent(c.got, c.total)} />
                  <At x={x + 128} y={y + 36} size={14}>
                    {percent(c.got, c.total)}%
                  </At>
                </div>
              );
            })}
          </div>
        );
      })}
      <Hints>
        <Hint b="face-lf">Sort: {byName ? "Name" : "Recently Played"}</Hint>
        <Hint b="face-dn">Compare</Hint>
        <Hint b="face-rt">Back</Hint>
      </Hints>
    </div>
  );
}

/** Trophy Collection's "Compare with Friends": who of your friends has the game, then its trophies against theirs. */
export function FriendsCompareScreen({ me, game, input, close }: { me: Friend; game: { appid: number; name: string }; input: { current: MenuInput | undefined }; close: () => void }) {
  const found = useGameFriends(game.appid);
  const [sel, setSel] = useState(0);
  const [open, setOpen] = useState<Friend | null>(null);
  const known = useMemo(() => new Map(loadFriends().map((f) => [f.steamid, f])), []);
  // (most trophies first, as you'd look for who's ahead; those who don't show theirs last)
  const list = useMemo(
    () =>
      (Array.isArray(found) ? found : [])
        .flatMap((f) => (known.has(f.steamid) ? [{ friend: known.get(f.steamid)!, count: f.count }] : []))
        .sort((a, b) => (b.count?.got ?? -1) - (a.count?.got ?? -1) || a.friend.name.localeCompare(b.friend.name)),
    [found, known],
  );
  const move = (to: number) => {
    const n = Math.max(0, Math.min(list.length - 1, to));
    if (n !== sel) {
      setSel(n);
      playSound("move");
    }
  };
  if (!open) {
    input.current = {
      dir: (e) => {
        consume(e);
        const b = e.detail?.button;
        if (b === GamepadButton.DIR_DOWN) move(sel + 1);
        else if (b === GamepadButton.DIR_UP) move(sel - 1);
      },
      down: (e) => {
        const b = e.detail?.button;
        if (b !== GamepadButton.BUMPER_LEFT && b !== GamepadButton.BUMPER_RIGHT) return;
        consume(e);
        move(sel + (b === GamepadButton.BUMPER_RIGHT ? GAMES.shown : -GAMES.shown));
      },
      ok: (e) => {
        consume(e);
        if (!list[sel]) return;
        playSound("open");
        setOpen(list[sel].friend);
      },
      options: consume,
      back: (e) => {
        consume(e);
        playSound("back");
        close();
      },
    };
  }
  if (open) return <OneGame me={me} friend={open} game={game} input={input} close={() => setOpen(null)} />;

  const top = topOf(sel, list.length, GAMES.shown);
  return (
    <div className="xmb-wait" style={{ position: "absolute", inset: 0 }}>
      <At x={LEFT} y={62} w={WIDTH - 250} size={32}>
        Compare with Friends
      </At>
      <At x={LEFT} y={110} w={WIDTH - 250} dim>
        {game.name}
      </At>
      <div style={{ position: "absolute", left: LEFT + WIDTH - 208, top: 44, width: 208, height: 97, borderRadius: 3, overflow: "hidden", boxShadow: "0 2px 12px rgba(0,0,0,.5)" }}>
        <FallbackImg srcs={art(game.appid)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      </div>
      {rule(152)}
      {found === null && <Message top={GAMES.top} text="Looking for friends with this game…" />}
      {found === "error" && <Message top={GAMES.top} text="Steam couldn't say which friends have it. Try again in a moment." />}
      {Array.isArray(found) && !list.length && <Message top={GAMES.top} text="None of your friends have this game." />}
      {list.slice(top, top + GAMES.shown).map(({ friend: f, count }, k) => {
        const y = GAMES.top + k * GAMES.row;
        return (
          <div key={f.steamid}>
            <div style={{ position: "absolute", left: LEFT, width: WIDTH, top: y, height: GAMES.row - 2, boxSizing: "border-box", ...lit(top + k === sel) }} />
            <div style={{ position: "absolute", left: LEFT + 20, top: y + 9, width: 50, height: 50, borderRadius: 5, overflow: "hidden", boxShadow: "0 2px 6px rgba(0,0,0,.5)" }}>
              <FallbackImg srcs={[f.avatarFull, f.avatar].filter(Boolean)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            </div>
            <At x={LEFT + 90} y={y + 20} w={THEIRS - LEFT - 110} size={20}>
              {f.name}
            </At>
            {count ? (
              <>
                <At x={THEIRS - 40} y={y + 11}>
                  {count.got} <span style={{ opacity: 0.55 }}>/ {count.total}</span>
                </At>
                <Bar x={THEIRS - 40} y={y + 42} width={160} pct={percent(count.got, count.total)} />
                <At x={THEIRS + 128} y={y + 36} size={14}>
                  {percent(count.got, count.total)}%
                </At>
              </>
            ) : (
              <At x={THEIRS - 40} y={y + 22} size={15} dim>
                Not shown
              </At>
            )}
          </div>
        );
      })}
      <Hints>
        <Hint b="face-dn">Compare</Hint>
        <Hint b="face-rt">Back</Hint>
      </Hints>
    </div>
  );
}

interface Line {
  id: string;
  tier: Tier;
  name: string;
  description: string;
  image?: string;
  achieved: boolean;
  unlocked: number;
  hidden: boolean;
  rarity?: number;
  progress?: { current: number; max: number };
  their: number | null; // when they earned it (0: earned, no date; null: not)
}

function OneGame({ me, friend, game, input, close }: { me: Friend; friend: Friend; game: { appid: number; name: string }; input: { current: MenuInput | undefined }; close: () => void }) {
  const [mine, setMine] = useState<Trophy[] | null | "error">(null);
  const theirs = useUnlocks(friend.steamid, game.appid, Array.isArray(mine) ? mine : null);
  const [s] = useSettings();
  const sort = s.trophySort;
  const [sel, setSel] = useState(0);
  const [detail, setDetail] = useState(false);
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    void lastTrophies(game.appid).then((t) => !gone.current && t && setMine((had) => had ?? t));
    loadTrophies(game.appid)
      .then((t) => !gone.current && setMine(t))
      .catch(() => !gone.current && setMine((had) => had ?? "error"));
    return () => {
      gone.current = true;
    };
  }, [game.appid]);

  const list = Array.isArray(mine) ? mine : [];
  const got = list.filter((t) => t.achieved).length;
  const known = theirs && theirs !== "error" ? theirs : null;

  const rows: Line[] = useMemo(() => {
    const label = (t: Trophy) => (t.hidden && !t.achieved ? "Hidden Trophy" : t.name);
    const out: Line[] = sortTrophies(list, sort, label).map((t) => ({ ...t, tier: tierOf(t), their: known && t.id in known ? known[t.id] : null }));
    if (list.length) {
      const all = got === list.length;
      const theyAll = !!known && list.every((t) => t.id in known);
      out.unshift({
        id: "__platinum",
        tier: "platinum",
        name: "Platinum Trophy",
        description: `Earn every other trophy in ${game.name}.`,
        achieved: all,
        unlocked: all ? Math.max(...list.map((t) => t.unlocked)) : 0,
        hidden: false,
        their: theyAll ? Math.max(...list.map((t) => known![t.id])) : null,
      });
    }
    return out;
  }, [mine, theirs, sort]);

  const move = (to: number) => {
    const n = Math.max(0, Math.min(rows.length - 1, to));
    if (!detail && n !== sel) {
      setSel(n);
      playSound("move");
    }
  };
  input.current = {
    dir: (e) => {
      consume(e);
      const b = e.detail?.button;
      if (b === GamepadButton.DIR_DOWN) move(sel + 1);
      else if (b === GamepadButton.DIR_UP) move(sel - 1);
    },
    down: (e) => {
      const b = e.detail?.button;
      if (b !== GamepadButton.BUMPER_LEFT && b !== GamepadButton.BUMPER_RIGHT) return;
      consume(e);
      move(sel + (b === GamepadButton.BUMPER_RIGHT ? ONE.after + 1 : -ONE.after - 1));
    },
    ok: (e) => {
      consume(e);
      if (!rows[sel]) return;
      setDetail(!detail);
      playSound(detail ? "back" : "open");
    },
    secondary: (e) => {
      consume(e);
      const at = TROPHY_SORTS.findIndex(([id]) => id === sort);
      updateSettings({ trophySort: TROPHY_SORTS[(at + 1) % TROPHY_SORTS.length][0] });
      setSel(0);
      playSound("category");
    },
    options: consume,
    back: (e) => {
      consume(e);
      playSound("back");
      if (detail) setDetail(false);
      else close();
    },
  };

  return (
    <div className="xmb-wait" style={{ position: "absolute", inset: 0 }}>
      {[me, friend].map((p, i) => (
        <Card key={i} person={p} name={i ? p.name : "You"} x={COLUMNS[i]} mine={!i} />
      ))}
      {/* (the game, the column's way back to it) */}
      <div style={{ position: "absolute", left: 78, top: 338, width: 208, height: 97, borderRadius: 4, overflow: "hidden", boxShadow: "0 4px 14px rgba(0,0,0,.6)" }}>
        <FallbackImg srcs={art(game.appid)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      </div>
      <At x={304} y={371} size={22} dim>
        ◀
      </At>
      {mine === null && <Message top={ONE.at} left={360} text="Loading trophies…" />}
      {mine === "error" && <Message top={ONE.at} left={360} text="Couldn't load achievements for this game." />}
      {rows.map((r, i) => {
        const d = i - sel;
        if (d < -ONE.before - 1 || d > ONE.after + 1) return null;
        const on = d === 0;
        const y = yOf(d);
        const secret = r.hidden && !r.achieved;
        const size = on ? 86 : 52;
        const place = (style: object) => ({ position: "absolute" as const, transition: MOVE, ...style });
        return (
          <div key={r.id} style={{ opacity: d < -ONE.before || d > ONE.after ? 0 : detail ? 0.15 : 1, transition: "opacity 160ms" }}>
            <div style={place({ left: on ? 338 : 354, top: y, width: size, height: size, borderRadius: 6, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: on ? "0 0 16px rgba(255,255,255,.4)" : "0 2px 8px rgba(0,0,0,.5)" })}>
              {!r.achieved ? (
                <img src={LOCKED_TROPHY} draggable={false} style={{ width: "100%", height: "100%" }} />
              ) : r.image ? (
                <img src={r.image} draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <Cup tier={r.tier} size={size - 10} />
              )}
            </div>
            <div style={place({ left: on ? 436 : 431, top: on ? y + 13 : y + 4 })}>
              <Cup tier={r.tier} size={on ? 26 : 19} />
            </div>
            <div className="xmb-text" style={place({ left: on ? 470 : 458, top: on ? y + 8 : y + 1, width: on ? 380 : 392, fontSize: on ? 27 : 19, ...clip })}>
              {secret ? "Hidden Trophy" : r.name}
            </div>
            <div className="xmb-text" style={place({ left: on ? 436 : 432, top: on ? y + 49 : y + 30, width: on ? 414 : 418, fontSize: on ? 16 : 14, opacity: on ? 1 : 0.6, ...clip })}>
              {secret ? "Details of this trophy are hidden until you earn it." : r.description}
            </div>
            {[r.achieved ? r.unlocked : null, r.their].map((when, k) => {
              const cup = on ? 72 : 36;
              const unread = k === 1 && !known;
              return (
                <div key={k}>
                  <div style={place({ left: COLUMNS[k] - cup / 2, top: on ? y - 21 : y + 8 })}>
                    <Cup tier={r.tier} size={cup} dim={when === null} />
                  </div>
                  {on && (
                    <At x={COLUMNS[k] - 80} y={y + 55} w={160} size={15} dim={when === null} centre>
                      {unread ? (theirs === "error" ? "Not read" : "…") : when === null ? "Not earned" : when ? formatDateTime(when) : "Earned"}
                    </At>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
      {detail && rows[sel] && <TrophyDetail row={{ ...rows[sel], key: rows[sel].id }} />}
      <Hints>
        <Hint b="face-lf">Sort: {TROPHY_SORTS.find(([id]) => id === sort)?.[1]}</Hint>
        <Hint b="face-dn">{detail ? "Close" : "Details"}</Hint>
        <Hint b="face-rt">Back</Hint>
      </Hints>
    </div>
  );
}

/** One of you, as the PS3's small card: picture, level star with how far to the next, name. */
function Card({ person, name, x, mine }: { person: Friend; name: string; x: number; mine: boolean }) {
  const { stats } = useCardStats(person.steamid);
  useEffect(() => refreshCardStats(person.steamid), [person.steamid]);
  const level = (mine ? myMiniProfile() : friendMiniProfile(person.steamid))?.level ?? stats?.level ?? null;
  const done = stats && stats.level === level ? stats.percent : null;
  const dark = { position: "absolute" as const, color: "#222", ...clip };
  return (
    <div style={{ position: "absolute", left: x - 73, top: 44, width: 146, height: 92, borderRadius: 12, background: "linear-gradient(180deg, #e6e6e6, #a9a9a9 55%, #8c8c8c)", boxShadow: "0 4px 14px rgba(0,0,0,.5), inset 0 0 0 1px rgba(255,255,255,.7)" }}>
      <div style={{ position: "absolute", left: 8, top: 8, width: 56, height: 56, borderRadius: 8, overflow: "hidden" }}>
        <FallbackImg srcs={[person.avatarFull, person.avatar].filter(Boolean)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      </div>
      <svg style={{ position: "absolute", left: 70, top: 11 }} width="26" height="26" viewBox="0 0 24 24">
        <path d="M12 1.5l3.2 6.6 7.3 1-5.3 5 1.3 7.2-6.5-3.5-6.5 3.5 1.3-7.2-5.3-5 7.3-1z" fill="#f4c51c" stroke="#6b5200" />
      </svg>
      <div style={{ ...dark, left: 100, top: 6, fontSize: 25 }}>{level ?? "–"}</div>
      {done !== null && (
        <>
          <div style={{ ...dark, left: 70, width: 66, top: 40, fontSize: 13, textAlign: "right" }}>{done}%</div>
          <div style={{ position: "absolute", left: 70, top: 60, width: 66, height: 6, borderRadius: 3, background: "#666", overflow: "hidden" }}>
            <div style={{ width: `${done}%`, height: "100%", background: "#f2c515" }} />
          </div>
        </>
      )}
      <div style={{ ...dark, left: 6, width: 134, top: 68, fontSize: 15, textAlign: "center" }}>{name}</div>
    </div>
  );
}
