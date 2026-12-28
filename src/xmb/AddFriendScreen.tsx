// Add Friend, laid out as the message page: your friend code over a line, a field for theirs under it. It's typed on
// Steam's keyboard; who has it is then shown, and the request goes only on Yes.
import { GamepadButton } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { findByCode, Found, myCode, sendRequest } from "../addFriend";
import { openKeyboard, typeInto } from "../keyboard";
import { playSound } from "../sound";
import { consume } from "./common";
import type { MenuInput } from "./GameMenu";
import { Page, WAIT_RULE_TOP } from "./pages";

const BOX = { left: 250, width: 780, top: 164, height: 434 };
const TYPING = { top: 158, height: 266 }; // while the keyboard's up, clear of it
const LONGEST = 10;
const CSS = `
.xmb-add-lit { box-shadow: 0 0 9px 1px rgba(255,255,255,.55), inset 0 0 8px rgba(255,255,255,.35); }
.xmb-add-cursor { display: inline-block; width: 2px; height: 22px; vertical-align: -4px; background: #fff; animation: xmbAddCursor 1s steps(1) infinite; }
@keyframes xmbAddCursor { 50% { opacity: 0; } }
`;

export function AddFriendScreen({ input, close }: { input: { current: MenuInput | undefined }; close: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [words, setWords] = useState({ text: "", at: 0 });
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<Found | null>(null);
  const [yes, setYes] = useState(true);
  const [said, setSaid] = useState("");
  const now = useRef(words); // (keys can come quicker than it's drawn)
  const hide = useRef<(() => void) | null>(null);
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      hide.current?.();
    };
  }, []);
  const put = (next: typeof words) => {
    now.current = next;
    setWords(next);
  };
  // (only digits: a code is a number)
  const typed = (key: string) => {
    if ([...key].length === 1 && !/[0-9]/.test(key)) return;
    setSaid("");
    put(typeInto(now.current, key, LONGEST));
  };
  const stopTyping = () => {
    hide.current?.();
    hide.current = null;
    setTyping(false);
  };
  const look = () => {
    const code = now.current.text;
    if (!code) return playSound("error");
    stopTyping();
    playSound("open");
    setSaid("");
    setBusy(true);
    void findByCode(code)
      .catch(() => "It couldn't be looked up.")
      .then((who) => {
        if (gone.current) return;
        setBusy(false);
        if (typeof who === "string") {
          playSound("error");
          return setSaid(who);
        }
        setYes(true);
        setFound(who);
      });
  };
  const ask = () => {
    const who = found!;
    setFound(null);
    setBusy(true);
    void sendRequest(who)
      .catch(() => false)
      .then((went) => {
        if (gone.current) return;
        setBusy(false);
        if (went) put({ text: "", at: 0 });
        else playSound("error");
        setSaid(went ? `Friend request sent to ${who.name}.` : "Steam couldn't send the request.");
      });
  };
  const type = () => {
    if (hide.current) return;
    playSound("open");
    hide.current = openKeyboard({
      typed,
      enter: look,
      enterLabel: "OK",
      closed: () => {
        hide.current = null;
        setTyping(false);
      },
    });
    setTyping(!!hide.current);
  };

  // (a keyboard that's plugged in types into it too)
  useEffect(() => {
    const win = root.current?.ownerDocument.defaultView;
    if (!win || !typing) return;
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === "Enter") return void (e.preventDefault(), look());
      if ([...e.key].length > 1 && e.key !== "Backspace" && e.key !== "Delete") return;
      e.preventDefault();
      typed(e.key);
    };
    win.addEventListener("keydown", key);
    return () => win.removeEventListener("keydown", key);
  }, [typing]);

  const answer = (send: boolean) => {
    playSound(send ? "open" : "back");
    if (send) ask();
    else setFound(null);
  };
  input.current = {
    dir: (e) => {
      consume(e);
      const b = e.detail?.button;
      if (!found || (b !== GamepadButton.DIR_LEFT && b !== GamepadButton.DIR_RIGHT)) return;
      const to = b === GamepadButton.DIR_LEFT;
      if (to === yes) return;
      setYes(to);
      playSound("move");
    },
    ok: (e) => {
      consume(e);
      if (found) return answer(yes);
      if (!busy) type();
    },
    options: consume,
    back: (e) => {
      consume(e);
      playSound("back");
      if (found) setFound(null);
      else if (hide.current) stopTyping();
      else close();
    },
  };

  const box = typing ? TYPING : BOX;
  const chars = [...words.text];
  const centred = { textAlign: "center" as const, fontSize: 19 };
  return (
    <div ref={root} style={{ position: "absolute", inset: 0 }}>
      <style>{CSS}</style>
      <Page title={{ text: "Add Friend", icon: "addUser" }} hints={typing ? [] : [["face-dn", "Enter", 480], ["face-rt", "Back", 770]]} rules={typing ? [WAIT_RULE_TOP, 2000] : undefined}>
        <div className="xmb-text" style={{ position: "absolute", left: BOX.left, width: BOX.width, top: box.top, height: box.height, boxSizing: "border-box", padding: "14px 32px", display: "flex", flexDirection: "column", borderRadius: 5, border: "1px solid rgba(255,255,255,.28)", background: "rgba(255,255,255,.14)" }}>
          <div style={{ textAlign: "center", fontSize: 21, paddingBottom: 12, borderBottom: "1px solid rgba(255,255,255,.55)" }}>Your Friend Code: {myCode()}</div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: typing ? 10 : 18 }}>
            {found ? (
              <>
                <img src={found.avatar} style={{ width: 96, height: 96, border: "1px solid rgba(255,255,255,.8)" }} />
                <div style={{ fontSize: 23 }}>{found.name}</div>
                <div style={centred}>Send a friend request?</div>
                <div style={{ display: "flex", gap: 60 }}>
                  {[true, false].map((v) => (
                    <div key={String(v)} className={v === yes ? "xmb-add-lit" : undefined} onClick={() => answer(v)} style={{ width: 110, textAlign: "center", fontSize: 19, padding: "5px 0", borderRadius: 4 }}>
                      {v ? "Yes" : "No"}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div style={centred}>{busy ? "Please wait..." : "Enter your friend's Friend Code"}</div>
                <div className={typing ? undefined : "xmb-add-lit"} onClick={type} style={{ width: 420, height: 44, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, borderRadius: 4, background: "rgba(255,255,255,.22)", border: "1px solid rgba(255,255,255,.8)" }}>
                  {!typing && !words.text ? (
                    <span style={{ opacity: 0.75 }}>Add Friend</span>
                  ) : (
                    <span style={{ whiteSpace: "pre" }}>
                      {chars.slice(0, words.at).join("")}
                      {typing && <span className="xmb-add-cursor" />}
                      {chars.slice(words.at).join("")}
                    </span>
                  )}
                </div>
                {said && <div style={{ ...centred, fontSize: 17 }}>{said}</div>}
              </>
            )}
          </div>
        </div>
      </Page>
    </div>
  );
}
