// A video file full screen, as the PS3 played one: ✕ pauses, ◀ ▶ skip ten seconds, ○ closes (XMBHome sends them).
// Cutting one (△ > Edit): □ marks the start, △ the end, ▲ saves that part as a new file; ◀ ▶ go a second.
import { RefObject, useEffect, useState } from "react";
import { makeRoom, unduck } from "../player";

const SHOWN_MS = 3000;
const clock = (t: number) => (Number.isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}` : "0:00");

export interface Cut {
  path: string;
  start?: number; // (seconds; unset: from the beginning)
  end?: number; // (unset: to the end)
  note?: string; // said over the hints: saving, saved, or why not
}

export function VideoPlayer({ video, src, label, cut }: { video: RefObject<HTMLVideoElement>; src: string; label: string; cut?: Cut }) {
  const [at, setAt] = useState({ now: 0, of: 0 });
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  // The name and time: for a few seconds after anything's done, and while paused.
  const [shown, setShown] = useState(1);
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(0), SHOWN_MS);
    return () => clearTimeout(t);
  }, [shown]);
  const touched = () => setShown((n) => n + 1);
  useEffect(() => (makeRoom("video"), () => unduck("video")), []);
  return (
    <div style={{ position: "absolute", inset: 0, background: "#000", zIndex: 20 }}>
      <video
        ref={video}
        src={src}
        autoPlay
        onTimeUpdate={(e) => setAt({ now: e.currentTarget.currentTime, of: e.currentTarget.duration })}
        onPause={() => (setPaused(true), touched())}
        onPlay={() => (setPaused(false), touched())}
        onSeeked={touched}
        onError={() => setFailed(true)}
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
      />
      {failed && <div style={{ position: "absolute", left: 0, right: 0, top: "48%", textAlign: "center", fontSize: 18 }}>This video can't be played.</div>}
      <div className="xmb-text" style={{ position: "absolute", left: "5%", right: "5%", bottom: "6%", fontSize: 17, opacity: shown || paused || cut ? 1 : 0, transition: "opacity 300ms" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <span>
            {paused ? "❚❚ " : "▶ "}
            {label}
          </span>
          <span>
            {clock(at.now)} / {clock(at.of)}
          </span>
        </div>
        <div style={{ position: "relative", height: 4, background: "rgba(255,255,255,.3)" }}>
          {cut && at.of > 0 && (
            <div
              style={{
                position: "absolute",
                top: -5,
                height: 14,
                left: `${(100 * (cut.start ?? 0)) / at.of}%`,
                width: `${(100 * ((cut.end ?? at.of) - (cut.start ?? 0))) / at.of}%`,
                border: "2px solid #ffd35a",
                boxSizing: "border-box",
              }}
            />
          )}
          <div style={{ height: "100%", width: `${at.of ? (100 * at.now) / at.of : 0}%`, background: "#fff" }} />
        </div>
        {cut && (
          <div style={{ marginTop: 14, textAlign: "center", fontSize: 14 }}>
            {cut.note && <div style={{ marginBottom: 6, color: "#ffd35a" }}>{cut.note}</div>}
            Keeping {clock(cut.start ?? 0)} to {clock(cut.end ?? at.of)}
            <div>□ Start here · △ End here · ▲ Save copy · ✕ Play / Pause · ◀ ▶ 1 sec · ○ Close</div>
          </div>
        )}
      </div>
    </div>
  );
}
