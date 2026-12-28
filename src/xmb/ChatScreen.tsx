// A conversation with a friend, laid out as the PS3's message page (from a picture of one): "Message" over a rule, a pane of
// glass, Reply under it. In the pane, the friend over a line and everything said under it, stacked as Steam's chat has it,
// the latest at the foot. The words are typed on Steam's own keyboard, where Enter sends.
// Up from Reply lights the pane, and ✕ goes into it: a message at a time, ✕ on a video playing it and on a picture showing
// it full screen (△ saves or copies it) and on an invite that's still good, offering to join.
// Come to by Share to Chat, the screenshot or video is shown under the messages and Reply is Send: ○ leaves without sending.
import { GamepadButton } from "@decky/ui";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Attachment, ChatLine, conversation, leftChat, liveInvite, loadHistory, loadOlder, markRead, sendChat } from "../chat";
import { formatDate, formatTime } from "../datetime";
import { openKeyboard, typeInto } from "../keyboard";
import type { Shot } from "../screenshots";
import { copyToClipboard, saveImage } from "../shotActions";
import { playSound } from "../sound";
import { consume, FallbackImg, onScreen } from "./common";
import type { MenuInput } from "./GameMenu";
import { Page, WAIT_RULE_TOP } from "./pages";

const BOX = { left: 250, width: 780, top: 164, height: 434 };
const TYPING = { top: 158, height: 266 }; // while the keyboard's up, clear of it
const REPLY = { left: 575, top: 608, width: 130, height: 36 };
const LOOK_MS = 500;
const LONGEST = 2000;
const TOGETHER_S = 300; // one's messages this close together go under one name

// The typing cursor, and Reply's glow (it's the one thing to press).
const CSS = `
.xmb-chat-cursor { display: inline-block; width: 2px; height: 19px; margin: 0 -1px; vertical-align: -4px; background: #fff; animation: xmbChatCursor 1s steps(1) infinite; }
@keyframes xmbChatCursor { 50% { opacity: 0; } }
.xmb-chat-lit { box-shadow: 0 0 9px 1px rgba(255,255,255,.55), inset 0 0 8px rgba(255,255,255,.35); }
`;

function when(unix: number): string {
  const d = new Date(unix * 1000);
  return d.toDateString() === new Date().toDateString() ? formatTime(d) : `${formatDate(d, false)} ${formatTime(d)}`;
}

/** A picture from a chat, as Steam's own save and copy take one (as one of your uploaded screenshots). */
function asShot(url: string): Shot {
  const name = url.split(/[?#]/)[0].split("/").filter(Boolean).pop() ?? "picture";
  const filename = /\.(jpe?g|png|gif|webp)$/i.test(name) ? name : `chat_${name.slice(-16)}.jpg`;
  return { appid: 0, id: `chat:${url}`, url, thumb: url, width: 0, height: 0, created: 0, caption: "", cloud: true, uploaded: true, raw: { filename, publishedfileid: "0", file_url: url, preview_url: url } };
}

interface Choice {
  label: string;
  run: () => void;
}

function Line({ line, name, selected, account, open, at }: { line: ChatLine; name: string | null; selected: boolean; account: number; open: () => void; at: (el: HTMLDivElement | null) => void }) {
  return (
    <div ref={at} style={{ paddingTop: name ? 8 : 0 }}>
      {name && (
        <div style={{ fontSize: 18, lineHeight: "24px" }}>
          {name}
          <span style={{ fontSize: 13, opacity: 0.7, marginLeft: 12 }}>{when(line.at)}</span>
        </div>
      )}
      <div
        className={selected ? "xmb-chat-lit" : undefined}
        onClick={open}
        style={{ fontSize: 18, lineHeight: "28px", padding: "0 6px 3px", borderRadius: selected ? 4 : 0, background: selected ? "rgba(255,255,255,.2)" : undefined, borderBottom: "1px solid rgba(255,255,255,.16)", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
      >
        {line.parts.map((p, i) =>
          "video" in p ? (
            // (its first frame, with the sign that it plays)
            <div key={i} style={{ position: "relative", width: 256, height: 160, margin: "4px 0", background: "rgba(0,0,0,.45)" }}>
              <video src={`${p.video}#t=0.1`} preload="metadata" muted style={{ width: "100%", height: "100%", objectFit: "contain" }} />
              <div style={{ position: "absolute", left: 116, top: 64, borderTop: "16px solid transparent", borderBottom: "16px solid transparent", borderLeft: "28px solid rgba(255,255,255,.9)" }} />
            </div>
          ) : "text" in p ? (
            <span key={i}>
              {p.text}
              {p.invite && !line.mine && <span style={{ fontSize: 14, marginLeft: 12, opacity: 0.75 }}>{liveInvite(account, line.at) ? "Join" : "No longer active"}</span>}
            </span>
          ) : p.kind === "emoticon" ? (
            <img key={i} src={p.img} style={{ width: 22, height: 22, verticalAlign: "-5px", margin: "0 1px" }} />
          ) : (
            // (a height kept for it, so what's above doesn't move as it arrives)
            <img key={i} src={p.img} style={{ display: "block", height: p.kind === "sticker" ? 110 : 160, maxWidth: "100%", objectFit: "contain", objectPosition: "left", margin: "4px 0" }} />
          ),
        )}
      </div>
    </div>
  );
}

export function ChatScreen({ account, attached, input, close }: { account: number; attached?: Attachment; input: { current: MenuInput | undefined }; close: () => void }) {
  const [file, setFile] = useState(attached); // waiting for Send
  const [sending, setSending] = useState<number | null>(null); // how far it's gone, 0 to 1
  const root = useRef<HTMLDivElement>(null);
  const [, look] = useState(0);
  const chat = conversation(account);
  const last = chat.lines[chat.lines.length - 1]?.key;

  useEffect(() => {
    loadHistory(account);
    const t = setInterval(() => onScreen(root.current) && look((n) => n + 1), LOOK_MS);
    return () => {
      clearInterval(t);
      leftChat(account);
    };
  }, [account]);
  useEffect(() => markRead(account), [account, last]);

  // Where the controller is: on Reply, on the pane, or in it on one message.
  const [focus, setFocus] = useState<"reply" | "box" | "log">("reply");
  const [picked, setPicked] = useState<string>();
  const rows = useRef(new Map<string, HTMLDivElement>());
  const [viewing, setViewing] = useState<{ src: string; video?: true } | null>(null); // a picture or video, full screen
  const player = useRef<HTMLVideoElement>(null);
  const [menu, setMenu] = useState<{ choices: Choice[]; sel: number } | null>(null);
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => setSaid(""), 3000);
    return () => clearTimeout(t);
  }, [said]);
  const win = () => root.current!.ownerDocument.defaultView!;

  const pictureIn = (line?: ChatLine) => line?.parts.map((p) => ("img" in p && p.kind === "picture" ? p.full ?? p.img : "")).find(Boolean);
  const openLine = (line: ChatLine) => {
    const video = line.parts.map((p) => ("video" in p ? p.video : "")).find(Boolean);
    if (video) {
      playSound("open");
      return setViewing({ src: video, video: true });
    }
    const picture = pictureIn(line);
    if (picture) {
      playSound("open");
      return setViewing({ src: picture });
    }
    if (line.mine || !line.parts.some((p) => "text" in p && p.invite)) return;
    const invite = liveInvite(account, line.at);
    if (!invite) {
      playSound("error");
      return setSaid("This invite is no longer active.");
    }
    playSound("options");
    const join = () => {
      invite.accept();
      close();
    };
    setMenu({ choices: [{ label: "Join Game", run: join }, { label: "Decline", run: invite.decline }], sel: 0 });
  };
  const pictureMenu = (url: string) => {
    const failed = (e: unknown) => {
      console.warn("[DeckyXMB] chat picture", e);
      playSound("error");
      setSaid("That didn't work.");
    };
    playSound("options");
    setMenu({
      choices: [
        { label: "Save Image", run: () => void saveImage(asShot(url), win()).then((saved) => saved && setSaid("Image saved."), failed) },
        { label: "Copy to Clipboard", run: () => void copyToClipboard(asShot(url)).then(() => setSaid("Copied."), failed) },
      ],
      sel: 0,
    });
  };

  // How far up from the latest it's scrolled: kept from the foot, so older ones arriving don't move what's being read.
  const view = useRef<HTMLDivElement>(null);
  const all = useRef<HTMLDivElement>(null);
  const [up, setUp] = useState(0);
  const [most, setMost] = useState(0);
  useLayoutEffect(() => {
    const m = Math.max(0, (all.current?.offsetHeight ?? 0) - (view.current?.clientHeight ?? 0));
    if (m !== most) setMost(m);
  });
  useEffect(() => {
    if (focus !== "log") setUp(0);
  }, [last]);
  const at = Math.min(up, most);
  // (the one picked is kept in sight)
  useLayoutEffect(() => {
    const row = focus === "log" && picked ? rows.current.get(picked) : undefined;
    if (!row || !view.current || !all.current) return;
    const height = all.current.offsetHeight;
    const shown = view.current.clientHeight;
    const top = row.offsetTop;
    const foot = top + row.offsetHeight;
    if (top < height - shown - at) setUp(Math.max(0, height - shown - top));
    else if (foot > height - at) setUp(Math.max(0, height - foot));
  }, [focus, picked, most, chat.lines.length]);
  const step = (by: number) => {
    const i = chat.lines.findIndex((l) => l.key === picked);
    const to = Math.max(0, Math.min(chat.lines.length - 1, i < 0 ? chat.lines.length - 1 : i + by));
    if (by < 0 && to === 0 && chat.more) loadOlder(account);
    if (to === i || !chat.lines[to]) return;
    setPicked(chat.lines[to].key);
    playSound("move");
  };
  const go = (to: typeof focus) => {
    setFocus(to);
    playSound(to === "log" ? "open" : "move");
  };

  const [words, setWords] = useState({ text: "", at: 0 });
  const [typing, setTyping] = useState(false);
  const [failed, setFailed] = useState(false);
  const now = useRef(words); // (keys can come quicker than it's drawn)
  const hide = useRef<(() => void) | null>(null);
  useEffect(() => () => hide.current?.(), []);
  const put = (next: typeof words) => {
    now.current = next;
    setWords(next);
  };
  const typed = (key: string) => put(typeInto(now.current, key, LONGEST));
  const stopTyping = () => {
    hide.current?.();
    hide.current = null;
    setTyping(false);
  };
  const send = () => {
    const text = now.current.text.trim();
    if (!text) return playSound("error");
    stopTyping();
    playSound("open");
    put({ text: "", at: 0 });
    setFailed(false);
    setUp(0);
    void sendChat(account, text).then((went) => {
      if (went) return;
      playSound("error");
      setFailed(true);
      // (given back to try again, unless something else has been typed since)
      if (!now.current.text) put({ text, at: [...text].length });
    });
  };
  const sendFile = () => {
    if (!file || sending !== null) return;
    playSound("open");
    setSending(0);
    setUp(0);
    void file.send(root.current!, win(), setSending).then(
      () => {
        setFile(undefined);
        setSending(null);
      },
      (e) => {
        console.warn("[DeckyXMB] file not sent", e);
        playSound("error");
        setSending(null);
        setSaid(e?.message || "It couldn't be sent.");
      },
    );
  };
  const reply = () => {
    if (file) return sendFile();
    if (hide.current) return;
    playSound("open");
    hide.current = openKeyboard({
      typed,
      enter: send,
      enterLabel: "Send",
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
      if (e.key === "Enter") return void (e.preventDefault(), send());
      if ([...e.key].length > 1 && e.key !== "Backspace" && e.key !== "Delete") return;
      e.preventDefault();
      typed(e.key);
    };
    win.addEventListener("keydown", key);
    return () => win.removeEventListener("keydown", key);
  }, [typing]);

  input.current = {
    dir: (e) => {
      consume(e);
      const b = e.detail?.button;
      const by = b === GamepadButton.DIR_UP ? -1 : b === GamepadButton.DIR_DOWN ? 1 : 0;
      if (viewing?.video && player.current && (b === GamepadButton.DIR_LEFT || b === GamepadButton.DIR_RIGHT)) {
        player.current.currentTime += b === GamepadButton.DIR_RIGHT ? 5 : -5;
        return;
      }
      if (!by || (viewing && !menu)) return;
      if (menu) {
        const sel = Math.max(0, Math.min(menu.choices.length - 1, menu.sel + by));
        if (sel === menu.sel) return;
        setMenu({ ...menu, sel });
        return playSound("move");
      }
      if (focus === "log") return step(by);
      if (by < 0 && focus === "reply" && chat.lines.length) go("box");
      else if (by > 0 && focus === "box") go("reply");
    },
    ok: (e) => {
      consume(e);
      if (menu) {
        playSound("open");
        setMenu(null);
        return menu.choices[menu.sel].run();
      }
      if (viewing) {
        const v = player.current;
        if (v) v.paused ? void v.play() : v.pause();
        return;
      }
      if (focus === "reply") return reply();
      if (focus === "box") {
        if (!chat.lines.length) return;
        setPicked(last);
        return go("log");
      }
      const line = chat.lines.find((l) => l.key === picked);
      if (line) openLine(line);
    },
    options: (e) => {
      consume(e);
      if (menu) {
        playSound("back");
        return setMenu(null);
      }
      const picture = viewing ? (viewing.video ? undefined : viewing.src) : focus === "log" ? pictureIn(chat.lines.find((l) => l.key === picked)) : undefined;
      if (picture) pictureMenu(picture);
    },
    back: (e) => {
      consume(e);
      playSound("back");
      if (menu) setMenu(null);
      else if (viewing) setViewing(null);
      else if (hide.current) stopTyping();
      else if (focus === "log") setFocus("box");
      else close();
    },
  };

  const box = typing ? TYPING : BOX;
  const chars = [...words.text];
  const arrow = (top: boolean) => (
    <div style={{ position: "absolute", left: "50%", marginLeft: -6, [top ? "top" : "bottom"]: 2, borderLeft: "6px solid transparent", borderRight: "6px solid transparent", [top ? "borderBottom" : "borderTop"]: "8px solid rgba(255,255,255,.8)" }} />
  );
  return (
    <div ref={root} style={{ position: "absolute", inset: 0 }}>
      <style>{CSS}</style>
      <Page
        title={{ text: "Message", icon: "friends" }}
        hints={typing ? [] : [["face-dn", focus === "reply" ? (file ? "Send" : "Reply") : focus === "box" ? "Read" : "Select", 480], ["face-rt", "Back", 770]]}
        rules={typing ? [WAIT_RULE_TOP, 2000] : undefined}
      >
        <div
          className={focus === "box" ? "xmb-text xmb-chat-lit" : "xmb-text"}
          style={{ position: "absolute", left: BOX.left, width: BOX.width, top: box.top, height: box.height, boxSizing: "border-box", padding: "10px 32px 12px", display: "flex", flexDirection: "column", borderRadius: 5, border: "1px solid rgba(255,255,255,.28)", background: "rgba(255,255,255,.14)" }}
        >
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, paddingBottom: 8, borderBottom: "1px solid rgba(255,255,255,.55)" }}>
            <div style={{ width: 36, height: 36, border: "1px solid rgba(255,255,255,.7)", background: "rgba(0,0,0,.25)" }}>
              {chat.avatar.length > 0 && <FallbackImg key={chat.avatar[0]} srcs={chat.avatar} style={{ display: "block", width: "100%", height: "100%" }} />}
            </div>
            <span style={{ fontSize: 21 }}>{chat.name}</span>
          </div>
          <div style={{ position: "relative", flex: 1, minHeight: 0 }}>
            <div ref={view} style={{ position: "absolute", left: 0, right: 0, top: 12, bottom: 12, overflow: "hidden" }}>
              <div ref={all} style={{ position: "absolute", left: 0, right: 0, bottom: 0, transform: `translateY(${at}px)`, transition: "transform 140ms ease-out" }}>
                {chat.lines.map((line, i) => {
                  const before = chat.lines[i - 1];
                  const same = before && before.mine === line.mine && line.at - before.at < TOGETHER_S;
                  return (
                    <Line
                      key={line.key}
                      line={line}
                      name={same ? null : line.mine ? chat.myName : chat.name}
                      account={account}
                      selected={focus === "log" && picked === line.key}
                      open={() => openLine(line)}
                      at={(el) => void (el ? rows.current.set(line.key, el) : rows.current.delete(line.key))}
                    />
                  );
                })}
              </div>
              {!chat.lines.length && (
                <div style={{ position: "absolute", left: 0, right: 0, top: "40%", textAlign: "center", fontSize: 18, opacity: 0.8 }}>{chat.loaded ? "No messages yet." : "Please wait..."}</div>
              )}
            </div>
            {at < most && arrow(true)}
            {at > 0 && arrow(false)}
          </div>
          {file && (
            <div style={{ display: "flex", alignItems: "center", gap: 14, flexShrink: 0, marginTop: 6, padding: 8, border: "1px dashed rgba(255,255,255,.7)", borderRadius: 5 }}>
              <div style={{ position: "relative", width: 192, height: 120, background: "rgba(0,0,0,.45)", flexShrink: 0 }}>
                {file.preview && <img src={file.preview} style={{ width: "100%", height: "100%", objectFit: "contain" }} />}
                {file.kind === "video" && <div style={{ position: "absolute", left: 82, top: 46, borderTop: "14px solid transparent", borderBottom: "14px solid transparent", borderLeft: "24px solid rgba(255,255,255,.9)" }} />}
              </div>
              <div style={{ fontSize: 17, minWidth: 0, overflow: "hidden" }}>
                <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{file.name}</div>
                <div style={{ opacity: 0.75, fontSize: 15, marginTop: 4 }}>{sending === null ? "Not sent yet" : `Sending... ${Math.round(sending * 100)}%`}</div>
              </div>
            </div>
          )}
          {failed && !typing && <div style={{ fontSize: 15, color: "#ffd0c0" }}>The message couldn't be sent.</div>}
          {(typing || words.text) && (
            <div style={{ display: "flex", justifyContent: "flex-start", height: 30, boxSizing: "border-box", border: "2px solid rgba(255,255,255,.85)", borderRadius: 5, padding: "0 8px", fontSize: 18, lineHeight: "26px", overflow: "hidden", flexShrink: 0 }}>
              {/* (the end by the cursor's what's seen, if it's too long) */}
              <div style={{ minWidth: 0, maxWidth: "100%", display: "flex", justifyContent: "flex-end" }}>
                <span style={{ whiteSpace: "pre" }}>
                  {chars.slice(0, words.at).join("")}
                  {typing && <span className="xmb-chat-cursor" />}
                  {chars.slice(words.at).join("")}
                </span>
              </div>
            </div>
          )}
        </div>
        {!typing && (
          <div
            className={focus === "reply" ? "xmb-text xmb-chat-lit" : "xmb-text"}
            onClick={reply}
            style={{ position: "absolute", ...REPLY, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 19, borderRadius: 4, background: "rgba(255,255,255,.22)", border: "1px solid rgba(255,255,255,.75)" }}
          >
            {file ? "Send" : "Reply"}
          </div>
        )}
      </Page>
      {viewing && (
        <div className="xmb-wait" style={{ position: "absolute", top: 0, bottom: 0, left: "calc(-1 * var(--xmb-edge, 0px))", right: "calc(-1 * var(--xmb-edge, 0px))", background: "#000" }}>
          {viewing.video ? (
            <video ref={player} src={viewing.src} autoPlay style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" }} />
          ) : (
            <img src={viewing.src} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" }} />
          )}
          {!menu && (
            <div className="xmb-text" style={{ position: "absolute", left: 24, bottom: 16, fontSize: 15, opacity: 0.85 }}>
              {viewing.video ? "✕ Play / Pause" : "△ Options"}&nbsp;&nbsp;&nbsp;○ Back
            </div>
          )}
        </div>
      )}
      {menu && (
        <div className="xmb-text" style={{ position: "absolute", top: 0, bottom: 0, right: "calc(-1 * var(--xmb-edge, 0px))", width: 320, display: "flex", flexDirection: "column", justifyContent: "center", gap: 6, padding: "0 28px", background: "rgba(0,0,0,.72)", borderLeft: "1px solid rgba(255,255,255,.35)" }}>
          {menu.choices.map((c, i) => (
            <div key={c.label} className={i === menu.sel ? "xmb-chat-lit" : undefined} style={{ fontSize: 19, padding: "6px 12px", borderRadius: 4 }}>
              {c.label}
            </div>
          ))}
        </div>
      )}
      {said && (
        <div className="xmb-text" style={{ position: "absolute", left: 0, right: 0, top: 700, textAlign: "center", fontSize: 18 }}>
          {said}
        </div>
      )}
    </div>
  );
}
