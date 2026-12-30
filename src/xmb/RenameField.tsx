// Renaming a collection: a bar in Search's style at the top, the name it has in it, and Steam's keyboard up.
import { useEffect, useRef, useState } from "react";
import { openKeyboard, typeInto } from "../keyboard";
import { playSound } from "../sound";
import { consume, Glyph, STAGE_W } from "./common";
import type { MenuInput } from "./GameMenu";
import { CSS, FIELD } from "./SearchField";

const LONGEST = 64;

export function RenameField({ name, input, accept, close }: { name: string; input: { current: MenuInput | undefined }; accept: (name: string) => void; close: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [words, setWords] = useState(() => ({ text: name, at: [...name].length }));
  const now = useRef(words); // (keys can come quicker than it's drawn)
  const hideKeys = useRef<(() => void) | null>(null);
  const done = useRef(false);
  const typed = (key: string) => {
    now.current = typeInto(now.current, key, LONGEST);
    setWords(now.current);
  };
  const finish = (keep: boolean) => {
    if (done.current) return;
    done.current = true;
    const next = now.current.text.trim();
    if (keep && next && next !== name) accept(next);
    close();
  };
  // Accepted from the keyboard; put away without that (○), it's left as it was. Without Steam's keyboard the bar stays, for
  // one that's plugged in.
  const open = () => {
    if (hideKeys.current) return;
    hideKeys.current = openKeyboard({ typed, enter: () => finish(true), enterLabel: "Rename", closed: () => ((hideKeys.current = null), finish(false)) });
  };
  useEffect(() => {
    open();
    return () => hideKeys.current?.();
  }, []);
  useEffect(() => {
    const win = root.current?.ownerDocument.defaultView;
    if (!win) return;
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if ([...e.key].length > 1 && !["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Enter", "Escape"].includes(e.key)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key === "Enter" || e.key === "Escape") finish(e.key === "Enter");
      else typed(e.key);
    };
    win.addEventListener("keydown", key, true);
    return () => win.removeEventListener("keydown", key, true);
  });
  input.current = {
    dir: consume,
    ok: (e) => (consume(e), open()),
    back: (e) => (consume(e), playSound("back"), finish(false)),
  };
  const chars = [...words.text];
  return (
    <div ref={root} style={{ position: "absolute", inset: -600, background: "rgba(0,0,0,.65)" }}>
      <div style={{ position: "absolute", left: 600, top: 600 }}>
      <style>{CSS}</style>
      <div style={{ position: "absolute", left: (STAGE_W - FIELD.width) / 2, top: FIELD.top - 34, fontSize: 18, whiteSpace: "nowrap" }} className="xmb-text">
        Rename Collection
      </div>
      <div style={{ position: "absolute", left: (STAGE_W - FIELD.width) / 2, top: FIELD.top, width: FIELD.width, height: FIELD.height, boxSizing: "border-box", display: "flex", alignItems: "center", padding: "0 14px", borderRadius: 5, border: "2px solid rgba(255,255,255,.9)", background: "rgba(0,0,0,.3)", fontSize: 22, boxShadow: "0 0 10px rgba(255,255,255,.4)" }}>
        <span style={{ whiteSpace: "pre", overflow: "hidden" }}>
          {chars.slice(0, words.at).join("")}
          <span className="xmb-find-cursor" />
          {chars.slice(words.at).join("")}
        </span>
      </div>
      <div style={{ position: "absolute", left: (STAGE_W - FIELD.width) / 2, top: FIELD.top + FIELD.height + 10, width: FIELD.width, display: "flex", justifyContent: "flex-end", gap: 18, fontSize: 16, opacity: 0.8 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <Glyph b="face-dn" size={20} />
          Type
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <Glyph b="face-rt" size={20} />
          Cancel
        </span>
      </div>
      </div>
    </div>
  );
}
