// Party Chat > Discord Call: your Discord friends who are about, one picked and asked about, then Steamcord's own call
// screen. In a call already, it goes straight to that.
import { GamepadButton } from "@decky/ui";
import { useEffect, useState } from "react";
import { openCallView } from "../discordFriends";
import { callDiscordFriend, DiscordFriend, discordFriends, inDiscordCall, isAbout, recentFriends } from "../discordCall";
import { backOverGame } from "../ingame";
import { playSound } from "../sound";
import { consume } from "./common";
import type { MenuInput } from "./GameMenu";
import { Page } from "./pages";
import { PARTY_CSS, PARTY_ROW as ROW } from "./PartyScreen";

const SHOWN = 6; // friends on screen at once
const STATUS: Record<string, string> = { online: "Online", idle: "Idle", dnd: "Do Not Disturb" };
// □ goes round these. Recent is your chats, whether they're about or not; by name, only friends who are.
const SORTS = ["recent", "az", "za"] as const;
const SORT_NAMES = { recent: "Recent", az: "Name (A to Z)", za: "Name (Z to A)" };

export function DiscordCallScreen({ input, close, say }: { input: { current: MenuInput | undefined }; close: () => void; say: (label: string) => void }) {
  const [lists, setLists] = useState<{ all: DiscordFriend[]; recent: DiscordFriend[] } | null>(null);
  const [sort, setSort] = useState<(typeof SORTS)[number]>("recent");
  const byName = () => lists!.all.filter(isAbout).sort((a, b) => a.name.localeCompare(b.name) * (sort === "za" ? -1 : 1));
  const friends = !lists ? null : sort === "recent" ? lists.recent : byName();
  const [picked, setPicked] = useState(0);
  const [calling, setCalling] = useState<DiscordFriend | null>(null); // picked: asked before they're rung
  const [yes, setYes] = useState(false);
  const [said, setSaid] = useState("");
  const [busy, setBusy] = useState(false);
  const toSteamcord = () => {
    const back = backOverGame(); // (asked while the XMB's still there)
    close();
    openCallView(back);
  };
  useEffect(() => {
    let on = true;
    void (async () => {
      try {
        if (await inDiscordCall()) return on && toSteamcord();
        const [all, recent] = await Promise.all([discordFriends(), recentFriends()]);
        if (on) setLists({ all, recent });
      } catch (e) {
        console.warn("[DeckyXMB] Discord friends", e);
        if (on) setSaid("Steamcord couldn't give your friends. Check that you're signed in there.");
      }
    })();
    return () => void (on = false);
  }, []);

  // (No is lit first, so a second ✕ pressed by mistake rings no one)
  const ask = (f: DiscordFriend) => {
    playSound("open");
    setSaid("");
    setYes(false);
    setCalling(f);
  };
  const answer = (sure: boolean) => {
    playSound(sure ? "open" : "back");
    const who = calling!;
    setCalling(null);
    if (!sure) return;
    setBusy(true);
    callDiscordFriend(who.id).then(toSteamcord, (e) => {
      console.warn("[DeckyXMB] Discord call", e);
      playSound("error");
      setBusy(false);
      setSaid("Discord couldn't start the call.");
    });
  };

  const resort = () => {
    if (calling || busy || !lists) return;
    const next = SORTS[(SORTS.indexOf(sort) + 1) % SORTS.length];
    playSound("options");
    setSort(next);
    setPicked(0);
    say(SORT_NAMES[next]);
  };

  input.current = {
    dir: (e) => {
      consume(e);
      const b = e.detail?.button;
      if (calling) {
        const left = b === GamepadButton.DIR_LEFT;
        if ((left || b === GamepadButton.DIR_RIGHT) && left !== yes) {
          setYes(left);
          playSound("move");
        }
        return;
      }
      const step = b === GamepadButton.DIR_UP ? -1 : b === GamepadButton.DIR_DOWN ? 1 : 0;
      const to = Math.max(0, Math.min((friends?.length ?? 1) - 1, picked + step));
      if (to !== picked) {
        setPicked(to);
        playSound("move");
      }
    },
    ok: (e) => {
      consume(e);
      if (busy) return;
      if (calling) return answer(yes);
      if (friends?.[picked]) ask(friends[picked]);
    },
    options: consume,
    secondary: (e) => {
      consume(e);
      resort();
    },
    back: (e) => {
      consume(e);
      playSound("back");
      if (calling) setCalling(null);
      else close();
    },
  };

  const first = Math.max(0, Math.min(picked - Math.floor(SHOWN / 2), (friends?.length ?? 0) - SHOWN));
  const middle = { position: "absolute" as const, left: 327, width: 626 };
  return (
    <div className="xmb-text" style={{ position: "absolute", inset: 0 }}>
      <style>{PARTY_CSS}</style>
      <Page hints={[["face-dn", "Enter", 480], ["face-rt", "Back", 770], ["face-lf", "Sort", 1100]]}>
        <div style={{ position: "absolute", left: 74, top: 92, fontSize: 34 }}>Discord Call</div>
        {calling ? (
          <div style={{ ...middle, top: 196, display: "flex", flexDirection: "column", alignItems: "center", gap: 20, fontSize: 21 }}>
            <img src={calling.avatar} style={{ width: 120, height: 120, border: "1px solid rgba(255,255,255,.8)" }} />
            <div>Are you sure you want to call {calling.name}?</div>
            <div style={{ display: "flex", gap: 60 }}>
              {[true, false].map((v) => (
                <div key={String(v)} className={`xmb-party-row xmb-party-option${v === yes ? " xmb-party-lit" : ""}`} onClick={() => answer(v)} style={{ position: "relative", width: 130, height: ROW, justifyContent: "center" }}>
                  {v ? "Yes" : "No"}
                </div>
              ))}
            </div>
          </div>
        ) : busy || !friends ? (
          <div style={{ ...middle, top: 340, textAlign: "center", fontSize: 21 }}>{busy ? "Calling..." : said || "Please wait..."}</div>
        ) : friends.length ? (
          <>
            {friends.slice(first, first + SHOWN).map((f, i) => (
              <div key={f.id} className={`xmb-party-row${first + i === picked ? " xmb-party-lit" : ""}`} onClick={() => (setPicked(first + i), ask(f))} style={{ ...middle, top: 170 + i * 68, height: ROW + 6, paddingRight: 18 }}>
                <img src={f.avatar} style={{ width: ROW, height: ROW, marginLeft: 2 }} />
                <span style={{ flex: 1, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{f.name}</span>
                <span style={{ fontSize: 15, opacity: 0.7 }}>{STATUS[f.status] ?? "Offline"}</span>
              </div>
            ))}
            <div style={{ ...middle, top: 598, textAlign: "center", fontSize: 17 }}>{said || `${picked + 1} of ${friends.length}`}</div>
          </>
        ) : (
          <div style={{ ...middle, top: 340, textAlign: "center", fontSize: 21 }}>{sort === "recent" ? "No recent chats." : "No friends are online."}</div>
        )}
      </Page>
    </div>
  );
}
