// The PS3's full pages, as several screens share them: a message or a question between two rules, the buttons under it.
import { useEffect, useState } from "react";
import { sizeOf } from "../downloads";
import type { GlyphButton } from "../glyphs";
import type { Game } from "../library";
import { FallbackImg, Hint, STAGE_W } from "./common";
import { Icon, IconName } from "./icons";

// The PS3's "Please wait..." screen (measured from it, scaled to the stage): the setting's
// name top-left over a full-width rule, the message in the middle, a second rule below.
export const WAIT_RULE_TOP = 148;
export const WAIT_RULE_BOTTOM = 655;

/** A full-width rule across the screen (not just the stage). */
const Rule = ({ top }: { top: number }) => (
  <div
    style={{
      position: "absolute",
      top,
      left: "calc(-1 * var(--xmb-edge, 0px))",
      right: "calc(-1 * var(--xmb-edge, 0px))",
      height: 1,
      background: "rgba(255,255,255,.5)",
    }}
  />
);

/**
 * The frame of the PS3's full-screen pages: their name top-left (if they have one) over a rule, a rule near the bottom,
 * and the buttons' hints under it (each at its own left). `open`: with no rule at the top (System Update's).
 */
export function Page({ title, hints = [], open, rules = [WAIT_RULE_TOP, WAIT_RULE_BOTTOM], children }: { rules?: number[]; open?: boolean; title?: { text: string; icon: IconName }; hints?: [GlyphButton, string, number][]; children: any }) {
  return (
    <div className="xmb-wait" style={{ position: "absolute", inset: 0 }}>
      {title && (
        <div
          className="xmb-text"
          style={{ position: "absolute", left: 72, top: WAIT_RULE_TOP - 38, display: "flex", alignItems: "center", gap: 8, fontSize: 18 }}
        >
          <Icon name={title.icon} size={30} badge={!["update", "friends", "addUser"].includes(title.icon)} plain={!["friends", "addUser"].includes(title.icon)} />
          {title.text}
        </div>
      )}
      {!open && <Rule top={rules[0]} />}
      {children}
      <Rule top={rules[1]} />
      {hints.map(([b, label, left]) => (
        <div key={b} className="xmb-text" style={{ position: "absolute", left, top: rules[1] + 8, fontSize: 18 }}>
          <Hint b={b}>{label}</Hint>
        </div>
      ))}
    </div>
  );
}

// The PS3's own full-screen question (Turn Off System): between the two rules, Yes and No side by side, the chosen one
// glowing; Enter and Back under them (measured from the PS3, its rules placed as the other screens' are).
const ASK_TEXT_TOP = 360;
const ASK_CHOICE_TOP = 415;
const ASK_CHOICE_GAP = 105; // between Yes's and No's centres

/** Something Steam asks, in its own words, and nothing else: ✕ goes on, ○ doesn't. */
export function QuestionScreen({ text }: { text: string }) {
  return (
    <Page
      hints={[
        ["face-dn", "Enter", 480],
        ["face-rt", "Back", 770],
      ]}
    >
      <div
        className="xmb-text"
        style={{ position: "absolute", left: 190, right: 190, top: ASK_TEXT_TOP, textAlign: "center", fontSize: 19, lineHeight: "28px", whiteSpace: "pre-line" }}
      >
        {text}
      </div>
    </Page>
  );
}

// About a game (Delete), measured from the PS3: it on the left (picture, name, size), the question and Yes and No on the
// right, all placed from the middle between the rules.
const ASK_MID = (WAIT_RULE_TOP + WAIT_RULE_BOTTOM) / 2;
const ASK_GAME_X = 428; // its centre line
const ASK_GAME_W = 212;
const ASK_GAME_H = 116;
const ASK_RULES = [ASK_MID - 227, ASK_MID + 226]; // (closer together than the other questions')
const ASK_SIDE_X = 715; // the question's left edge

function AskGame({ game }: { game: Game }) {
  const [size, setSize] = useState("");
  useEffect(() => {
    let on = true;
    void sizeOf([game.appid])
      .then((s) => on && setSize(s))
      .catch(() => {}); // (no size, no line)
    return () => {
      on = false;
    };
  }, [game.appid]);
  const line = (top: number, text: string) => (
    <div
      className="xmb-text"
      style={{ position: "absolute", left: ASK_GAME_X - 250, width: 500, top, textAlign: "center", fontSize: 18, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
    >
      {text}
    </div>
  );
  return (
    <>
      <div style={{ position: "absolute", left: ASK_GAME_X - ASK_GAME_W / 2, top: ASK_MID - ASK_GAME_H / 2, width: ASK_GAME_W, height: ASK_GAME_H }}>
        <FallbackImg srcs={game.icon} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
      </div>
      {line(ASK_MID + 108, game.name)}
      {line(ASK_MID + 137, size)}
    </>
  );
}

export function ConfirmScreen({ text, yes, game }: { text: string; yes: boolean; game?: Game }) {
  const choice = (label: string, on: boolean, cx: number) => (
    <div
      className={on ? "xmb-text xmb-pulse" : "xmb-text"}
      style={{ position: "absolute", left: cx - 100, width: 200, top: game ? ASK_MID + 24 : ASK_CHOICE_TOP, textAlign: "center", fontSize: 19, opacity: on ? 1 : 0.85 }}
    >
      {label}
    </div>
  );
  return (
    <Page
      rules={game ? ASK_RULES : undefined}
      hints={[
        ["face-dn", "Enter", game ? 478 : 480],
        ["face-rt", "Back", game ? 764 : 770],
      ]}
    >
      {game && <AskGame game={game} />}
      <div
        className="xmb-text"
        style={{
          position: "absolute",
          ...(game ? { left: ASK_SIDE_X, top: ASK_MID - 47, lineHeight: "22.5px" } : { left: 0, right: 0, top: ASK_TEXT_TOP, textAlign: "center" }),
          fontSize: game ? 17.5 : 19,
          whiteSpace: "pre-line",
        }}
      >
        {text}
      </div>
      {choice("Yes", yes, game ? 801 : STAGE_W / 2 - ASK_CHOICE_GAP / 2)}
      {choice("No", !yes, game ? 906 : STAGE_W / 2 + ASK_CHOICE_GAP / 2)}
    </Page>
  );
}
