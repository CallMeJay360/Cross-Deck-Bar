// The Music column's full-screen pages, as the PS3 had them: Information on a song or a folder (✕ edits what can be),
// and Delete Multiple.
import { GamepadButton } from "@decky/ui";
import { MutableRefObject, useState } from "react";
import { coverOf, Song, tagsOf, useLocalMusic } from "../localMusic";
import { getSettings } from "../settings";
import { playSound } from "../sound";
import { CLIP, consume, FallbackImg, STAGE_W } from "./common";
import type { MenuInput } from "./GameMenu";
import { Icon } from "./icons";
import { ConfirmScreen, Page } from "./pages";
import { RenameField } from "./RenameField";

/** A song with no picture of its own: the PS3's, a big grey note on a dark square. */
export const NO_COVER = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a4a4a"/><stop offset="1" stop-color="#0c0c0c"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#777"/></linearGradient></defs><rect width="200" height="200" fill="url(#a)"/><path fill="url(#b)" d="M140 0H200V98C196 150 148 198 84 198C38 198 14 176 14 146C14 94 72 34 140 33Z"/></svg>',
)}`;

/** A length as the PS3 wrote one: 3'56''. */
export const songLength = (s: number) => (s ? `${Math.floor(s / 60)}'${String(s % 60).padStart(2, "0")}''` : "");

export type TagField = "title" | "album" | "artist" | "genre" | "date" | "disc" | "track";

export type MusicInfo =
  | { kind: "song"; path: string; label: string }
  // `dir`: a folder on the device (its album is its name); `group`: one of Group Content's; `loose`: Uncategorized.
  | { kind: "folder"; label: string; songs: Song[]; dir?: string; loose?: boolean }
  // (Steam's: nothing to change)
  | { kind: "fixed"; label: string; cover?: string[]; rows: [string, string][] };

interface Row {
  label: string;
  value: string;
  /** ✕ edits it: what's in it now, and what to do with what's typed. */
  edit?: { from: string; to: (value: string) => void };
}

const size = (bytes: number) => (!bytes ? "-" : bytes < 1 << 20 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${Math.round(bytes / (1 << 20))} MB`);
const when = (ms: number) => {
  const d = new Date(ms);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()}  ${d.getHours()}:${two(d.getMinutes())}`;
};

function rowsFor(info: MusicInfo, retag: (paths: string[], field: TagField, value: string) => void, rename: (dir: string, name: string) => void): Row[] {
  if (info.kind === "fixed") return info.rows.map(([label, value]) => ({ label, value }));
  if (info.kind === "song") {
    const t = tagsOf(info.path);
    const played = getSettings().musicPlays[info.path];
    const field = (label: string, f: TagField, v: string | number | undefined): Row => ({ label, value: v ? String(v) : "-", edit: { from: v ? String(v) : "", to: (value) => retag([info.path], f, value) } });
    const codec = t?.codec ? `${t.codec.startsWith("pcm") ? "PCM" : t.codec.toUpperCase()}${t.bitrate ? ` ${Math.round(t.bitrate / 1000)} kbps` : ""}` : "-";
    return [
      field("Track", "title", t?.title || info.label),
      field("Album", "album", t?.album),
      field("Artist", "artist", t?.artist),
      field("Genre", "genre", t?.genre),
      field("Released", "date", t?.released),
      field("Disc Number", "disc", t?.disc),
      field("Track Number", "track", t?.number),
      { label: "Size", value: size(t?.size ?? 0) },
      { label: "Length", value: songLength(t?.seconds ?? 0) || "-" },
      { label: "Codec", value: codec },
      { label: "Sampling Frequency", value: t?.rate ? `${(t.rate / 1000).toFixed(3)} kHz` : "-" },
      { label: "Last Played", value: played ? when(played.at) : "-" },
      { label: "Times Played", value: String(played?.n ?? 0) },
    ];
  }
  const tags = info.songs.map((s) => tagsOf(s.path));
  // (what they all share, or nothing)
  const common = (of: "album" | "artist") => (tags.length && tags.every((t) => t && t[of] === tags[0]![of]) ? tags[0]![of] : "");
  const paths = info.songs.map((s) => s.path);
  const artist = common("artist");
  const album = info.dir || info.loose ? info.label : common("album");
  return [
    {
      label: "Album",
      value: album || "-",
      edit: info.loose ? undefined : { from: album, to: (v) => (info.dir ? rename(info.dir, v) : retag(paths, "album", v)) },
    },
    { label: "Artist", value: artist || "-", edit: { from: artist, to: (v) => retag(paths, "artist", v) } },
    { label: "Tracks", value: String(info.songs.length) },
    { label: "Size", value: size(tags.reduce((n, t) => n + (t?.size ?? 0), 0)) },
    { label: "Length", value: songLength(tags.reduce((n, t) => n + (t?.seconds ?? 0), 0)) || "-" },
  ];
}

const SHOWN = 8; // rows at a time
const STEP = 29;
const TOP = 366;
const LABEL_RIGHT = 535;
const VALUE_LEFT = 560;
const BOX = 129;

type Input = { input: MutableRefObject<MenuInput | undefined>; close: () => void };

export function MusicInfoScreen({ info, input, close, retag, rename }: Input & { info: MusicInfo; retag: (paths: string[], field: TagField, value: string) => void; rename: (dir: string, name: string) => void }) {
  useLocalMusic(); // (tags read, or read again after an edit)
  const [at, setAt] = useState(0);
  const [editing, setEditing] = useState<Row | null>(null);
  const rows = rowsFor(info, retag, rename);
  const sel = Math.min(at, rows.length - 1);
  const first = Math.max(0, Math.min(sel - 3, rows.length - SHOWN));
  if (!editing)
    input.current = {
      dir: (e: any) => {
        consume(e);
        const b = e.detail?.button;
        const way = b === GamepadButton.DIR_UP ? -1 : b === GamepadButton.DIR_DOWN ? 1 : 0;
        const next = Math.max(0, Math.min(rows.length - 1, sel + way));
        if (next === sel) return;
        setAt(next);
        playSound("move");
      },
      ok: (e: any) => {
        consume(e);
        if (!rows[sel].edit) return playSound("error");
        playSound("open");
        setEditing(rows[sel]);
      },
      back: (e: any) => {
        consume(e);
        playSound("back");
        close();
      },
    };
  const cover =
    info.kind === "song" ? [coverOf(info.path) ?? NO_COVER, NO_COVER] : info.kind === "fixed" ? info.cover : info.songs.map((s) => coverOf(s.path)).filter((c): c is string => !!c).slice(0, 1);
  const barTop = TOP - 6;
  const barHeight = SHOWN * STEP;
  return (
    <>
      <Page hints={rows[sel].edit ? [["face-dn", "Edit", 480], ["face-rt", "Back", 770]] : [["face-rt", "Back", 770]]}>
        <div style={{ position: "absolute", left: 548 - BOX / 2, top: 190, width: BOX, height: BOX, display: "flex", alignItems: "center", justifyContent: "center", background: info.kind === "song" ? undefined : "rgba(255,255,255,.12)", border: info.kind === "song" ? undefined : "1px solid rgba(255,255,255,.35)", borderRadius: 4, boxSizing: "border-box" }}>
          {cover?.length ? <FallbackImg srcs={cover} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Icon name="musicFolder" size={BOX} />}
        </div>
        {rows.slice(first, first + SHOWN).map((r, i) => {
          const on = first + i === sel;
          return (
            <div key={r.label} className="xmb-text" style={{ position: "absolute", left: 0, top: TOP + i * STEP, width: STAGE_W, height: STEP, fontSize: 18, lineHeight: "25px", whiteSpace: "nowrap" }}>
              <span style={{ position: "absolute", right: STAGE_W - LABEL_RIGHT }}>{r.label}</span>
              <span
                style={{ position: "absolute", left: VALUE_LEFT - 4, maxWidth: 620, padding: "0 4px", borderRadius: 3, ...CLIP, textOverflow: "ellipsis", border: `1px solid ${on ? "rgba(255,255,255,.9)" : r.edit ? "rgba(255,255,255,.22)" : "transparent"}`, background: on ? "rgba(255,255,255,.22)" : r.edit ? "rgba(255,255,255,.08)" : "transparent" }}
              >
                {r.value}
              </span>
            </div>
          );
        })}
        {rows.length > SHOWN && (
          <div style={{ position: "absolute", left: 139, top: barTop, width: 6, height: barHeight, background: "rgba(255,255,255,.22)" }}>
            <div style={{ position: "absolute", left: 0, width: 6, top: (first / rows.length) * barHeight, height: (SHOWN / rows.length) * barHeight, background: "#fff" }} />
          </div>
        )}
      </Page>
      {editing && <RenameField title={editing.label} enterLabel="OK" name={editing.edit!.from} input={input} accept={editing.edit!.to} close={() => setEditing(null)} />}
    </>
  );
}

/** △ > Delete Multiple: tick the songs, then △ deletes them (asked first, starting on No). */
export function MusicPickScreen({ songs, input, close, remove }: Input & { songs: { path: string; label: string }[]; remove: (paths: string[]) => void }) {
  const [at, setAt] = useState(0);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [asking, setAsking] = useState<{ yes: boolean } | null>(null);
  const first = Math.max(0, Math.min(at - 4, songs.length - SHOWN));
  const back = (e: any) => {
    consume(e);
    playSound("back");
    if (asking) setAsking(null);
    else close();
  };
  input.current = {
    dir: (e: any) => {
      consume(e);
      const b = e.detail?.button;
      if (asking) {
        if (b === GamepadButton.DIR_LEFT || b === GamepadButton.DIR_RIGHT) {
          setAsking({ yes: b === GamepadButton.DIR_LEFT });
          playSound("move");
        }
        return;
      }
      const way = b === GamepadButton.DIR_UP ? -1 : b === GamepadButton.DIR_DOWN ? 1 : 0;
      const next = Math.max(0, Math.min(songs.length - 1, at + way));
      if (next === at) return;
      setAt(next);
      playSound("move");
    },
    ok: (e: any) => {
      consume(e);
      if (asking) {
        if (!asking.yes) return back(e);
        playSound("open");
        remove([...ticked]);
        return close();
      }
      playSound("move");
      const next = new Set(ticked);
      if (!next.delete(songs[at].path)) next.add(songs[at].path);
      setTicked(next);
    },
    back,
    options: (e: any) => {
      consume(e);
      if (asking || e?.detail?.is_repeat) return;
      if (!ticked.size) return playSound("error");
      playSound("dialog");
      setAsking({ yes: false });
    },
  };
  if (asking)
    return <ConfirmScreen text={`This will delete ${ticked.size} ${ticked.size === 1 ? "song" : "songs"} from your Steam Deck. This can't be undone.\nAre you sure you want to continue?`} yes={asking.yes} />;
  return (
    <Page title={{ text: "Delete Multiple", icon: "music" }} hints={[["face-dn", "Select", 400], ["face-up", `Delete (${ticked.size})`, 580], ["face-rt", "Back", 820]]}>
      {songs.slice(first, first + SHOWN).map((s, i) => {
        const on = first + i === at;
        return (
          <div key={s.path} className="xmb-text" style={{ position: "absolute", left: 330, width: 620, top: 215 + i * 48, height: 40, display: "flex", alignItems: "center", gap: 14, padding: "0 12px", boxSizing: "border-box", borderRadius: 4, fontSize: 19, background: on ? "rgba(255,255,255,.22)" : "transparent", border: `1px solid ${on ? "rgba(255,255,255,.7)" : "transparent"}` }}>
            <span style={{ width: 20, height: 20, flex: "none", border: "2px solid #fff", borderRadius: 3, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>{ticked.has(s.path) ? "✓" : ""}</span>
            <span style={{ ...CLIP, textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.label}</span>
          </div>
        );
      })}
    </Page>
  );
}
