// Party Chat > Steam Call, laid out as the PS4's party: who's in it on the left, what can be done on the right. Nothing
// is called till a friend's invited. Leaving the screen keeps the call; only Leave Voice Chat ends it.
import * as DeckyUI from "@decky/ui";
import { GamepadButton } from "@decky/ui";
import { useEffect, useState } from "react";
import { Friend, loadFriends, loadMe } from "../friends";
import * as party from "../party";
import { accountOfFriend, findByAccount } from "../partyFriends";
import { playSound } from "../sound";
import invitePng from "../icons/invite.png";
import controllerPng from "../icons/game.png"; // the PS3's own PlayStation controller
import { consume } from "./common";
import type { MenuInput } from "./GameMenu";
import { Icon } from "./icons";
import { Page } from "./pages";

const Together: any = (DeckyUI as any).IconsModule?.RemotePlayTogether; // Steam's own mark for it
export const PARTY_ROW = 52;
const ROW = PARTY_ROW;
const LOOK_MS = 250; // the call read again this often
const SHOWN = 7; // friends shown at once in the list to invite from
export const PARTY_CSS = `
.xmb-party-row { position: absolute; box-sizing: border-box; display: flex; align-items: center; gap: 16px; border: 1px solid rgba(255,255,255,.4); font-size: 19px; }
.xmb-party-option { border-color: transparent; border-width: 2px; }
.xmb-party-lit { border: 2px solid rgba(255,255,255,.95); box-shadow: 0 0 10px rgba(255,255,255,.35); background: rgba(255,255,255,.08); }
.xmb-party-dim > * { opacity: .35; }
`;

const line = (d: string, muted = false) => (
  <svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
    {muted && <path d="M4 3l16 18" strokeWidth={2.6} />}
  </svg>
);
const MIC = "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6";
const SPEAKER = "M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7";
const LEAVE = "M9 8l7-5 6 5v12H9v-4M13 12H2M6 8l-4 4 4 4";

interface Option {
  id: string;
  label: string;
  icon: any;
  top: number;
  dim?: boolean;
  knob?: party.Knob;
  run?: () => void;
}

export function PartyScreen({ input, close }: { input: { current: MenuInput | undefined }; close: () => void }) {
  const [, setTick] = useState(0);
  const redraw = () => setTick((n) => n + 1);
  const [column, setColumn] = useState(1); // 0: the people, 1: the options
  const [sel, setSel] = useState(0);
  const [adjusting, setAdjusting] = useState(false);
  const [picking, setPicking] = useState<Friend[] | null>(null); // the friends to invite one of
  const [picked, setPicked] = useState(0);
  const [together, setTogether] = useState(false);
  const [said, setSaid] = useState("");
  const [calling, setCalling] = useState<Friend | null>(null); // picked: asked before they're rung
  const [yes, setYes] = useState(false);
  const [asked, setAsked] = useState<number | null>(null); // the choice lit in the prompt about your friend, while it's up
  useEffect(() => {
    let on = true;
    party.enterRoom();
    void party.canPlayTogether().then((can) => on && setTogether(can));
    const id = setInterval(redraw, LOOK_MS);
    return () => {
      on = false;
      clearInterval(id);
    };
  }, []);

  const me = loadMe();
  const account = party.callAccount();
  const friend = account ? findByAccount(account) : undefined;
  const connected = !!account && party.callConnected(account);
  const muted = party.micMuted();
  const people = friend ? 2 : 1;
  const row = column === 0 ? Math.min(sel, people - 1) : sel;

  // ✕ on your friend: Mute (for you), and Kick if it's your call.
  const theirs = !!account && party.silenced(account);
  const choices = [
    { label: theirs ? "Unmute" : "Mute", run: () => party.silence(account, !theirs) },
    ...(party.leading() ? [{ label: "Kick", run: () => party.hangUp() }] : []), // (two of you: that ends the call)
  ];
  const prompt = friend && asked !== null ? Math.min(asked, choices.length - 1) : null;
  const pick = (i: number) => {
    playSound("open");
    setAsked(null);
    choices[i].run();
    if (choices[i].label === "Kick") setSel(0);
    redraw();
  };

  const invite = () => {
    if (account) return setSaid("A Steam call holds two people.");
    const online = loadFriends().filter((f) => f.presence !== "offline");
    if (!online.length) return setSaid("No friends are online.");
    setSaid("");
    setPicked(0);
    setPicking(online);
  };
  const sent = (went: boolean, what: string) => {
    if (!went) playSound("error");
    setSaid(went ? what : "Steam couldn't send it.");
  };
  const withFriend = (run: (account: number) => void) => () => (account ? run(account) : setSaid("Invite someone first."));
  const options: Option[] = [
    { id: "invite", label: "Invite", icon: <img src={invitePng} style={{ width: 28, height: 28 }} />, top: 156, run: invite },
    {
      id: "together",
      label: "Remote Play Together",
      icon: Together ? <span style={{ width: 28, height: 28, display: "flex" }}><Together /></span> : <Icon name="game" size={28} plain />,
      top: 212,
      dim: !together,
      run: withFriend((a) => sent(party.playTogether(a), "Remote Play Together invitation sent.")),
    },
    { id: "game", label: "Invite to Game", icon: <img src={controllerPng} style={{ width: 34, height: 34 }} />, top: 268, dim: !party.canInviteToGame(), run: withFriend((a) => sent(party.inviteToGame(a), "Invitation to your game sent.")) },
    { id: "mic", label: "Microphone", icon: line(MIC), top: 340, knob: "mic" },
    { id: "speaker", label: "Speaker", icon: line(SPEAKER), top: 396, knob: "speaker" },
    {
      id: "leave",
      label: "Leave Voice Chat",
      icon: line(LEAVE),
      top: 468,
      run: () => {
        party.leaveRoom();
        close();
      },
    },
  ];

  const choose = (o: Option) => {
    if (o.dim) return;
    playSound("open");
    if (o.knob) setAdjusting(true);
    else o.run?.();
    redraw();
  };
  // (No is lit first, so a second ✕ pressed by mistake rings no one)
  const ask = (f: Friend) => {
    playSound("open");
    setYes(false);
    setCalling(f);
  };
  const answer = (sure: boolean) => {
    playSound(sure ? "open" : "back");
    setCalling(null);
    if (!sure) return;
    setPicking(null);
    party.call(accountOfFriend(calling!));
    redraw();
  };
  const mute = () => {
    party.toggleMic();
    playSound("options");
    redraw();
  };

  input.current = {
    dir: (e) => {
      consume(e);
      const b = e.detail?.button;
      const vertical = b === GamepadButton.DIR_UP ? -1 : b === GamepadButton.DIR_DOWN ? 1 : 0;
      const across = b === GamepadButton.DIR_LEFT ? -1 : b === GamepadButton.DIR_RIGHT ? 1 : 0;
      if (calling) {
        if (across && (across < 0) !== yes) {
          setYes(across < 0);
          playSound("move");
        }
        return;
      }
      if (picking) {
        const to = Math.max(0, Math.min(picking.length - 1, picked + vertical));
        if (to !== picked) {
          setPicked(to);
          playSound("move");
        }
        return;
      }
      if (prompt !== null) {
        const to = Math.max(0, Math.min(choices.length - 1, prompt + vertical));
        if (to !== prompt) {
          setAsked(to);
          playSound("move");
        }
        return;
      }
      if (adjusting) {
        const which = options[sel].knob!;
        if (across) {
          party.setKnob(which, party.knob(which) + across * 5);
          playSound("move");
          redraw();
        }
        return;
      }
      if (across && (across < 0 ? 0 : 1) !== column) {
        setColumn(across < 0 ? 0 : 1);
        setSel(0);
        return playSound("move");
      }
      if (vertical) {
        const to = Math.max(0, Math.min((column ? options.length : people) - 1, row + vertical));
        if (to === row) return;
        setSel(to);
        setSaid("");
        playSound("move");
      }
    },
    ok: (e) => {
      consume(e);
      if (calling) return answer(yes);
      if (picking) return ask(picking[picked]);
      if (adjusting) return setAdjusting(false);
      if (prompt !== null) return pick(prompt);
      if (column === 1) return choose(options[sel]);
      if (row === 1 && friend) {
        playSound("open");
        setAsked(0);
      }
    },
    secondary: (e) => {
      consume(e);
      mute();
    },
    options: consume,
    back: (e) => {
      consume(e);
      playSound("back");
      if (prompt !== null) setAsked(null);
      else if (calling) setCalling(null);
      else if (picking) setPicking(null);
      else if (adjusting) setAdjusting(false);
      else close();
    },
  };

  const person = (i: number, f: Friend | undefined, name: string, mark: any) => (
    <div
      className={`xmb-party-row${!picking && column === 0 && row === i ? " xmb-party-lit" : ""}`}
      onClick={() => (setColumn(0), setSel(i), i === 1 && setAsked(0))}
      style={{ left: 126, width: 626, top: 158 + i * (ROW + 30), height: ROW + 6, paddingRight: 18 }}
    >
      {f?.avatar ? <img src={f.avatarFull || f.avatar} style={{ width: ROW, height: ROW, marginLeft: 2 }} /> : <div style={{ width: ROW, height: ROW, marginLeft: 2, background: "rgba(255,255,255,.18)" }} />}
      <span style={{ flex: 1, alignSelf: "flex-start", paddingTop: 7 }}>{name}</span>
      {mark}
    </div>
  );
  const first = Math.max(0, Math.min(picked - Math.floor(SHOWN / 2), (picking?.length ?? 0) - SHOWN));

  return (
    <div className="xmb-text" style={{ position: "absolute", inset: 0 }}>
      <style>{PARTY_CSS}</style>
      <Page
        hints={[
          ["face-dn", "Enter", 126],
          ["face-rt", "Back", 290],
          ["face-lf", muted ? "Unmute" : "Mute", 450],
        ]}
      >
        <div style={{ position: "absolute", left: 74, top: 92, fontSize: 34 }}>Voice Chat</div>
        {calling ? (
          <div style={{ position: "absolute", left: 126, width: 626, top: 196, display: "flex", flexDirection: "column", alignItems: "center", gap: 20, fontSize: 21 }}>
            <img src={calling.avatarFull || calling.avatar} style={{ width: 120, height: 120, border: "1px solid rgba(255,255,255,.8)" }} />
            <div>Are you sure you want to call {calling.name}?</div>
            <div style={{ display: "flex", gap: 60 }}>
              {[true, false].map((v) => (
                <div key={String(v)} className={`xmb-party-row xmb-party-option${v === yes ? " xmb-party-lit" : ""}`} onClick={() => answer(v)} style={{ position: "relative", width: 130, height: ROW, justifyContent: "center" }}>
                  {v ? "Yes" : "No"}
                </div>
              ))}
            </div>
          </div>
        ) : picking ? (
          <>
            <div style={{ position: "absolute", left: 126, top: 158, fontSize: 19 }}>Invite which friend?</div>
            {picking.slice(first, first + SHOWN).map((f, i) => (
              <div key={f.steamid} className={`xmb-party-row${first + i === picked ? " xmb-party-lit" : ""}`} onClick={() => ask(f)} style={{ left: 126, width: 626, top: 196 + i * 62, height: ROW + 4 }}>
                <img src={f.avatar} style={{ width: ROW - 4, height: ROW - 4, marginLeft: 3 }} />
                {f.name}
              </div>
            ))}
          </>
        ) : (
          <>
            {person(0, me ?? undefined, me?.name ?? "You", line(MIC, muted))}
            {friend && person(1, friend, connected ? friend.name : `${friend.name}  (calling...)`, <>
                {theirs && line(SPEAKER, true)}
                {line(MIC, party.theirMicMuted(account))}
              </>)}
          </>
        )}
        {prompt !== null && (
          <div style={{ position: "absolute", left: 512, top: 312, width: 240, padding: 6, background: "rgba(10,10,12,.88)", border: "1px solid rgba(255,255,255,.4)" }}>
            {choices.map((c, i) => (
              <div key={c.label} className={`xmb-party-row xmb-party-option${i === prompt ? " xmb-party-lit" : ""}`} onClick={() => pick(i)} style={{ position: "relative", height: ROW, justifyContent: "center" }}>
                {c.label}
              </div>
            ))}
          </div>
        )}
        {options.map((o, i) => (
          <div
            key={o.id}
            className={`xmb-party-row xmb-party-option${!picking && column === 1 && sel === i ? " xmb-party-lit" : ""}${o.dim ? " xmb-party-dim" : ""}`}
            onClick={() => (setColumn(1), setSel(i), choose(o))}
            style={{ left: 818, width: 374, top: o.top, height: ROW, padding: "0 16px", background: adjusting && sel === i ? "rgba(255,255,255,.2)" : undefined }}
          >
            <span style={{ width: 32, display: "flex", justifyContent: "center" }}>{o.icon}</span>
            <span>{o.label}</span>
            {o.knob && (
              <span style={{ marginLeft: "auto", width: 130, height: 5, background: "rgba(255,255,255,.25)", position: "relative" }}>
                <i style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${party.knob(o.knob)}%`, background: "#fff" }} />
                {adjusting && sel === i && <b style={{ position: "absolute", left: `calc(${party.knob(o.knob)}% - 8px)`, top: -5, width: 16, height: 16, borderRadius: "50%", background: "#fff" }} />}
              </span>
            )}
          </div>
        ))}
        {[328, 456].map((top) => (
          <div key={top} style={{ position: "absolute", left: 820, width: 370, top, height: 1, background: "rgba(255,255,255,.3)" }} />
        ))}
        <div style={{ position: "absolute", left: 126, width: 626, top: 610, textAlign: "center", fontSize: 17 }}>{said}</div>
      </Page>
    </div>
  );
}
