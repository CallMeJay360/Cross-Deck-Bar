// The text box over what Search for Game has found.
import { useEffect, useRef } from "react";
import { Glyph } from "./common";

const CSS = `
.xmb-find-cursor { display: inline-block; width: 2px; height: 24px; vertical-align: -5px; background: #fff; animation: xmbFindCursor 1s steps(1) infinite; }
@keyframes xmbFindCursor { 50% { opacity: 0; } }
`;
export const FIELD = { left: 360, top: 170, width: 620, height: 48 };

export function SearchField({ text, at, typing, faded, empty, typed }: { faded: boolean; empty: boolean; text: string; at: number; typing: boolean; typed: (key: string) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const put = useRef(typed);
  put.current = typed;
  // (a keyboard that's plugged in types into it too: before the XMB takes its letters for buttons)
  useEffect(() => {
    const win = root.current?.ownerDocument.defaultView;
    if (!win || !typing) return;
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if ([...e.key].length > 1 && e.key !== "Backspace" && e.key !== "Delete") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      put.current(e.key);
    };
    win.addEventListener("keydown", key, true);
    return () => win.removeEventListener("keydown", key, true);
  }, [typing]);
  const chars = [...text];
  return (
    <div
      ref={root}
      className="xmb-enter-late"
      style={{ position: "absolute", ...FIELD, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 14px", borderRadius: 5, border: `2px solid rgba(255,255,255,${typing ? 0.9 : 0.45})`, background: "rgba(0,0,0,.3)", fontSize: 22, opacity: faded ? 0.3 : 1, boxShadow: typing ? "0 0 10px rgba(255,255,255,.4)" : undefined }}
    >
      <style>{CSS}</style>
      <span style={{ whiteSpace: "pre", overflow: "hidden" }}>
        {chars.slice(0, at).join("")}
        {typing && <span className="xmb-find-cursor" />}
        {chars.slice(at).join("")}
        {!typing && !text && <span style={{ opacity: 0.6 }}>Game name</span>}
      </span>
      {!typing && <span style={{ fontSize: 16, opacity: 0.75, whiteSpace: "nowrap", paddingLeft: 12, display: "flex", alignItems: "center", gap: 7 }}>
          {empty && (
            <>
              <Glyph b="face-dn" size={20} />/
            </>
          )}
          <Glyph b="face-lf" size={20} />
          Type
        </span>}
    </div>
  );
}
