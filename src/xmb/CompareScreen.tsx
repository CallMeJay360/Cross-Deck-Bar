// Compare Trophies, from a friend's card: the games you both own that have them, then one game's trophies with a column
// for each of you. Over the XMB, which passes what's pressed on to `input`.
import { GamepadButton } from "@decky/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { SharedGame, useShared, useUnlocks } from "../compare";
import { formatDateTime } from "../datetime";
import type { Friend } from "../friends";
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
const ONE = { top: 192, row: 76, shown: 7 };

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

const Message = ({ top, text }: { top: number; text: string }) => (
  <At x={LEFT + 8} y={top + 24} w={WIDTH} size={20}>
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

function OneGame({ me, friend, game, input, close }: { me: Friend; friend: Friend; game: SharedGame; input: { current: MenuInput | undefined }; close: () => void }) {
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
  const theirGot = known ? list.filter((t) => t.id in known).length : game.theirs.got;
  const total = list.length || game.mine.total;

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
      move(sel + (b === GamepadButton.BUMPER_RIGHT ? ONE.shown : -ONE.shown));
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

  const top = topOf(sel, rows.length, ONE.shown);
  return (
    <div className="xmb-wait" style={{ position: "absolute", inset: 0 }}>
      <div style={{ position: "absolute", left: LEFT, top: 54, width: 208, height: 97, borderRadius: 3, overflow: "hidden", boxShadow: "0 2px 12px rgba(0,0,0,.5)" }}>
        <FallbackImg srcs={art(game.appid)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      </div>
      <At x={357} y={50} w={400} size={28}>
        {game.name}
      </At>
      {[
        ["You", got],
        [friend.name, theirGot],
      ].map(([who, n], i) => {
        const y = 100 + i * 32;
        return (
          <div key={i}>
            <At x={357} y={y} w={90} size={16} dim>
              {who}
            </At>
            <Bar x={452} y={y + 8} width={170} pct={percent(n as number, total)} />
            <At x={636} y={y} size={16}>
              {percent(n as number, total)}% <span style={{ opacity: 0.55 }}>{`\u00a0${n} / ${total}`}</span>
            </At>
          </div>
        );
      })}
      <Faces me={me} friend={friend} top={54} />
      {rule(178)}
      {mine === null && <Message top={ONE.top} text="Loading trophies…" />}
      {mine === "error" && <Message top={ONE.top} text="Couldn't load achievements for this game." />}
      {rows.slice(top, top + ONE.shown).map((r, k) => {
        const y = ONE.top + k * ONE.row;
        const on = top + k === sel;
        const secret = r.hidden && !r.achieved;
        return (
          <div key={r.id} style={{ opacity: detail ? 0.15 : 1 }}> {/* (faint behind the details, to read them) */}
            <div style={{ position: "absolute", left: LEFT, width: WIDTH, top: y, height: ONE.row - 1, boxSizing: "border-box", ...lit(on) }} />
            <div style={{ position: "absolute", left: LEFT + 20, top: y + 10, width: 56, height: 56, borderRadius: 5, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {!r.achieved ? (
                <img src={LOCKED_TROPHY} draggable={false} style={{ width: "100%", height: "100%" }} />
              ) : r.image ? (
                <img src={r.image} draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <Cup tier={r.tier} size={46} />
              )}
            </div>
            <At x={LEFT + 97} y={y + 11} w={MINE - LEFT - 112} size={on ? 21 : 19}>
              {secret ? "Hidden Trophy" : r.name}
            </At>
            <At x={LEFT + 97} y={y + 44} w={MINE - LEFT - 112} size={14} dim>
              {secret ? "Details of this trophy are hidden until you earn it." : r.description}
            </At>
            {[r.achieved ? r.unlocked : null, r.their].map((when, i) => {
              const x = i ? THEIRS : MINE;
              const unread = i === 1 && !known;
              return (
                <div key={i}>
                  <div style={{ position: "absolute", left: x + 66, top: y + 11 }}>
                    <Cup tier={r.tier} size={28} dim={when === null} />
                  </div>
                  <At x={x} y={y + 46} w={160} size={14} dim={when === null} centre>
                    {unread ? (theirs === "error" ? "Not read" : "…") : when === null ? "Not earned" : when ? formatDateTime(when) : "Earned"}
                  </At>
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
