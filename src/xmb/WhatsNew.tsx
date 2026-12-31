// What's New's tiles (whatsNew.ts), as the PS3 laid its own out: the sale banner, the news of your games, and what's
// trending among your friends. They show small beside the column while What's New is highlighted; ✕ on it brings them
// up to be moved through, and a story opens to be read.
import { GamepadButton } from "@decky/ui";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { playSound } from "../sound";
import { openWeb } from "../system";
import { loadWhatsNew, News, SALE_PAGE, storePage, useWhatsNew, whatsNew } from "../whatsNew";
import { consume, STAGE_H } from "./common";
import type { MenuInput } from "./GameMenu";
import { Icon } from "./icons";

const LEFT = 320; // where the rows start, brought up
const SHOWN = 3; // tiles seen in a row
const TILE_W = 290;
const GAP = 16;
const ROW_W = SHOWN * TILE_W + (SHOWN - 1) * GAP;
const BANNER = { top: 110, width: 580, height: 190, left: (ROW_W - 580) / 2 }; // (centred over the rows)
const ROWS = {
  news: { head: 318, top: 344, height: 163 },
  trend: { head: 576, top: 602, height: 136 },
};
// (highlighted only: the same, smaller, to the right of the column's names)
const SMALL = { scale: 0.62, left: 680, top: 270 };
const SCROLL = 120;

type Row = "banner" | "news" | "trend";
type Tile = { id: string; image: string; label?: string; title: string; open: () => void };

/** `shown`: What's New is highlighted; `active`: it has the controller. */
export function WhatsNew({ shown, active, input, close }: { shown: boolean; active: boolean; input: { current: MenuInput | undefined }; close: () => void }) {
  useWhatsNew();
  useEffect(() => void (shown && loadWhatsNew()), [shown]);
  const { news, trending, sale } = whatsNew();
  const [at, setAt] = useState<Row>("banner");
  const [picks, setPicks] = useState({ news: { sel: 0, first: 0 }, trend: { sel: 0, first: 0 } });
  const [reading, setReading] = useState<News>();
  const page = useRef<HTMLDivElement>(null);

  const rows: Row[] = [...(sale ? (["banner"] as const) : []), ...(news.length ? (["news"] as const) : []), ...(trending.length ? (["trend"] as const) : [])];
  const row = rows.includes(at) ? at : rows[0];

  const tiles: Record<"news" | "trend", Tile[]> = {
    news: news.map((n) => ({ id: n.id, image: n.image, label: n.when, title: `${n.title} · ${n.game}`, open: () => setReading(n) })),
    trend: trending.map((t) => ({
      id: String(t.appid),
      image: t.image,
      title: `${t.name} · ${t.friends.length ? t.friends.slice(0, 2).join(", ") + (t.total > 2 ? ` +${t.total - 2}` : "") : t.total === 1 ? "1 friend" : `${t.total} friends`}`,
      open: () => openWeb(storePage(t.appid)),
    })),
  };

  // (left or right in a row: the three on show move on only once you're past them)
  const across = (r: "news" | "trend", by: number) => {
    const p = picks[r];
    const sel = Math.max(0, Math.min(tiles[r].length - 1, p.sel + by));
    if (sel === p.sel) return;
    playSound("move");
    setPicks({ ...picks, [r]: { sel, first: Math.max(sel - SHOWN + 1, Math.min(sel, p.first)) } });
  };

  input.current = active
    ? {
        dir: (e) => {
          consume(e);
          const b = e.detail?.button;
          const up = b === GamepadButton.DIR_UP ? -1 : b === GamepadButton.DIR_DOWN ? 1 : 0;
          const side = b === GamepadButton.DIR_LEFT ? -1 : b === GamepadButton.DIR_RIGHT ? 1 : 0;
          // ◀ with nothing further that way: out, as ○ (not by a held ◀ running into the end)
          if (side < 0 && (reading || row === "banner" || !row || !picks[row].sel)) {
            if (e.detail?.is_repeat) return;
            playSound("back");
            if (reading) setReading(undefined);
            else close();
          } else if (reading) {
            if (up) page.current?.scrollBy({ top: up * SCROLL, behavior: "smooth" });
          } else if (up) {
            const to = rows[Math.max(0, Math.min(rows.length - 1, rows.indexOf(row) + up))];
            if (to !== row) (playSound("move"), setAt(to));
          } else if (side && row !== "banner" && row) across(row, side);
        },
        ok: (e) => {
          consume(e);
          if (reading || !row) return;
          playSound("open");
          if (row === "banner") openWeb(SALE_PAGE);
          else tiles[row][picks[row].sel]?.open();
        },
        back: (e) => {
          consume(e);
          playSound("back");
          if (reading) setReading(undefined);
          else close();
        },
      }
    : undefined;

  // (left behind: it opens at the top again)
  useEffect(() => {
    if (shown) return;
    setAt("banner");
    setReading(undefined);
    setPicks({ news: { sel: 0, first: 0 }, trend: { sel: 0, first: 0 } });
  }, [shown]);

  if (!shown) return null;
  if (reading) return <Story story={reading} page={page} />;

  const ring = (on: boolean): CSSProperties => ({
    borderRadius: 6,
    outline: on ? "2px solid #fff" : "none",
    boxShadow: on ? "0 0 18px 4px rgba(255,255,255,.7)" : "0 4px 12px rgba(0,0,0,.45)",
  });
  const band = (r: Row): CSSProperties => ({
    position: "absolute",
    left: (r === "banner" ? BANNER.left : 0) - 14,
    top: r === "banner" ? BANNER.top - 8 : ROWS[r].top - 8,
    width: (r === "banner" ? BANNER.width : ROW_W) + 28,
    height: (r === "banner" ? BANNER.height : ROWS[r].height) + 16,
    borderRadius: 8,
    background: "linear-gradient(180deg, rgba(255,196,40,.85), rgba(255,160,20,.55))",
  });

  return (
    <div
      style={{
        position: "absolute",
        left: active ? LEFT : SMALL.left,
        top: active ? 0 : SMALL.top - BANNER.top * SMALL.scale,
        transform: `scale(${active ? 1 : SMALL.scale})`,
        transformOrigin: "0 0",
        transition: "left .28s ease, top .28s ease, transform .28s ease",
        height: STAGE_H,
      }}
    >
      {active && (
        <div style={{ position: "absolute", left: -200, top: BANNER.top + 40, display: "flex", alignItems: "center", gap: 18 }}>
          <Icon name="whatsNew" size={110} />
          <div style={{ width: 0, height: 0, borderTop: "8px solid transparent", borderBottom: "8px solid transparent", borderRight: "11px solid #fff" }} />
        </div>
      )}
      {active && row && <div style={band(row)} />}
      {!rows.length && (
        <div className="xmb-text" style={{ position: "absolute", top: BANNER.top, fontSize: 24, whiteSpace: "nowrap" }}>
          Nothing new yet.
        </div>
      )}
      {sale && <img src={sale.image} alt={sale.alt} draggable={false} style={{ position: "absolute", left: BANNER.left, top: BANNER.top, width: BANNER.width, height: BANNER.height, objectFit: "cover", ...ring(active && row === "banner") }} />}
      {(["news", "trend"] as const).map((r) => {
        const { sel, first } = picks[r];
        const { head, top, height } = ROWS[r];
        if (!tiles[r].length) return null;
        return (
          <div key={r}>
            <div className="xmb-text" style={{ position: "absolute", left: 0, top: head - 14, fontSize: 18, whiteSpace: "nowrap" }}>
              {r === "news" ? "What's New" : "Trending Among Friends"}
            </div>
            {tiles[r].map((t, i) => {
              const slot = i - first;
              if (slot < -1 || slot > SHOWN) return null;
              const on = active && row === r && i === sel;
              // (one gone by tucks in under the first and is out of sight: nothing runs on past the left edge)
              const hidden = slot < 0 || slot >= SHOWN;
              return (
                <div
                  key={t.id}
                  style={{
                    position: "absolute",
                    left: Math.max(0, Math.min(slot, SHOWN - 1)) * (TILE_W + GAP),
                    top,
                    width: TILE_W,
                    height,
                    zIndex: on ? 3 : hidden ? 0 : 1,
                    opacity: hidden ? 0 : 1,
                    transform: `scale(${hidden ? 0.8 : on ? 1.06 : 1})`,
                    transition: "left .3s ease, opacity .3s ease, transform .3s ease",
                    background: "rgba(0,0,0,.45)",
                    ...ring(on),
                  }}
                >
                  <img src={t.image} draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 6 }} />
                  {t.label && <span style={{ position: "absolute", left: 6, top: 6, padding: "2px 8px", borderRadius: 4, background: "rgba(0,0,0,.72)", fontSize: 14 }}>{t.label}</span>}
                </div>
              );
            })}
            {active && row === r && tiles[r][sel] && (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: top + height + 14,
                  width: SHOWN * TILE_W + (SHOWN - 1) * GAP,
                  padding: "6px 12px",
                  boxSizing: "border-box",
                  borderRadius: 6,
                  background: "rgba(20,26,32,.82)",
                  fontSize: 17,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  zIndex: 4,
                }}
              >
                {tiles[r][sel].title}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** One story, read: its picture, then the post itself (▲▼ scrolls, ○ back to the tiles). */
function Story({ story, page }: { story: News; page: { current: HTMLDivElement | null } }) {
  const [body] = useState(() => story.body());
  return (
    <div style={{ position: "absolute", left: 160, top: 110, width: 960, height: 640, display: "flex", flexDirection: "column", background: "rgba(10,14,20,.78)", borderRadius: 10, padding: "24px 32px", boxSizing: "border-box" }}>
      <div style={{ fontSize: 27, fontWeight: 700, lineHeight: 1.2 }}>{story.title}</div>
      <div style={{ fontSize: 16, opacity: 0.75, margin: "6px 0 14px" }}>{[story.game, story.when, story.kind].filter(Boolean).join(" · ")}</div>
      <div ref={(el) => void (page.current = el)} style={{ flex: 1, minHeight: 0, overflow: "hidden", fontSize: 19, lineHeight: 1.45 }}>
        <img src={story.image} draggable={false} style={{ display: "block", maxWidth: 520, maxHeight: 292, margin: "0 auto 16px", borderRadius: 6 }} />
        {body.map((b, i) =>
          "image" in b ? (
            <img key={i} src={b.image} draggable={false} style={{ display: "block", maxWidth: "100%", maxHeight: 420, margin: "12px auto" }} />
          ) : (
            <p key={i} style={{ margin: b.head ? "18px 0 8px" : "0 0 10px", fontSize: b.head ? 22 : undefined, fontWeight: b.head ? 700 : undefined, overflowWrap: "anywhere" }}>
              {b.text}
            </p>
          ),
        )}
      </div>
      <div style={{ fontSize: 15, opacity: 0.7, textAlign: "right", marginTop: 12 }}>▲▼ Scroll · ○ Back</div>
    </div>
  );
}
