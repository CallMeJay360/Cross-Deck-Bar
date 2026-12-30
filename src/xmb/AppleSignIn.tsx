// Signing in to Apple Music from the XMB: what's typed here is put into Apple's own page inside Sidra, out of sight.
// The email address, password and code are only held while this screen is up, and are never saved or logged.
import { MutableRefObject, useEffect, useRef, useState } from "react";
import { GamepadButton } from "@decky/ui";
import { appleCode, appleSignIn, readyAppleSignIn, showAppleSignIn, SignInResult } from "../appleMusic";
import { openKeyboard, typeInto } from "../keyboard";
import { playSound } from "../sound";
import { consume } from "./common";
import { Icon } from "./icons";
import { Page } from "./pages";
import type { MenuInput } from "./GameMenu";

type Field = "email" | "password" | "code";
type Spot = Field | "show" | "go" | "forgot";
const LONGEST: Record<Field, number> = { email: 254, password: 128, code: 6 };

export function AppleSignIn({ input }: { input: MutableRefObject<MenuInput | undefined> }) {
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<"check" | "signin" | "code" | "done">("check");
  const [spot, setSpot] = useState<Spot>("email");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [, draw] = useState(0);
  const words = useRef<Record<Field, { text: string; at: number }>>({ email: { text: "", at: 0 }, password: { text: "", at: 0 }, code: { text: "", at: 0 } });
  const typing = useRef<Field | null>(null);
  const hideKeys = useRef<(() => void) | null>(null);
  const ready = useRef<ReturnType<typeof readyAppleSignIn> | null>(null);
  const here = useRef(true);

  // Sidra is started and Apple's box opened while you type.
  const prepare = () => {
    ready.current = readyAppleSignIn();
    void ready.current.then((r) => here.current && setStep((was) => (r === "signedin" ? "done" : was === "check" ? "signin" : was)));
  };
  useEffect(() => {
    here.current = true;
    prepare();
    return () => {
      here.current = false;
      hideKeys.current?.();
    };
  }, []);

  const closeKeys = () => {
    hideKeys.current?.();
    hideKeys.current = null;
    typing.current = null;
  };
  const move = (to: Spot) => {
    if (to === spot) return;
    setSpot(to);
    playSound("move");
  };
  const type = (field: Field, key: string) => {
    if (field === "code" && key.length === 1 && !/\d/.test(key)) return;
    words.current[field] = typeInto(words.current[field], key, LONGEST[field]);
    draw((n) => n + 1);
  };
  const open = (field: Field) => {
    closeKeys();
    typing.current = field;
    hideKeys.current = openKeyboard({
      typed: (key) => type(field, key),
      enter: () => entered(field),
      enterLabel: field === "email" ? "Next" : "Done",
      closed: () => ((hideKeys.current = null), (typing.current = null)),
    });
  };
  const entered = (field: Field) => {
    closeKeys();
    setSpot(field === "email" ? "password" : "go");
  };

  const settle = (result: SignInResult) => {
    if (!here.current) return;
    setBusy(false);
    if (result === "done") {
      words.current = { email: { text: "", at: 0 }, password: { text: "", at: 0 }, code: { text: "", at: 0 } };
      setStep("done");
    } else if (result === "code") {
      setMessage("");
      setSpot("code");
      setStep("code");
    } else {
      setMessage(result.error);
      words.current.code = { text: "", at: 0 };
      if (step === "signin") prepare(); // (a fresh box for the next go)
    }
  };
  const submit = async () => {
    const { email, password, code } = words.current;
    if (step === "code" ? code.text.length !== 6 : !email.text.trim() || !password.text) {
      playSound("error");
      setMessage(step === "code" ? "Enter the 6-digit code." : "Enter your email address and password.");
      return;
    }
    playSound("open");
    setBusy(true);
    setMessage("");
    if (step === "code") return settle(await appleCode(code.text).catch(() => ({ error: "Couldn't send the code." })));
    const at = await ready.current;
    if (at === "signedin") return settle("done");
    if (!at) return settle({ error: "Apple's sign-in page couldn't be opened." });
    settle(await appleSignIn(email.text.trim(), password.text).catch(() => ({ error: "Couldn't sign in. Try again." })));
  };

  const press = () => {
    if (busy || step === "check") return;
    if (step === "done") return back();
    if (spot === "email" || spot === "password" || spot === "code") return open(spot);
    if (spot === "show") return (playSound("open"), setShow(!show));
    if (spot === "forgot") return (playSound("open"), setMessage("Reset it at iforgot.apple.com on your phone."));
    void submit();
  };
  const back = () => {
    playSound("back");
    closeKeys();
    showAppleSignIn(false);
  };

  // A real keyboard types into the chosen field.
  useEffect(() => {
    const win = root.current?.ownerDocument.defaultView;
    if (!win) return;
    const key = (e: KeyboardEvent) => {
      const field = typing.current ?? (spot === "email" || spot === "password" || spot === "code" ? spot : null);
      if (busy || step === "check" || !field || e.ctrlKey || e.altKey || e.metaKey || ([...e.key].length > 1 && e.key !== "Backspace")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      type(field, e.key);
    };
    win.addEventListener("keydown", key, true);
    return () => win.removeEventListener("keydown", key, true);
  });

  input.current = {
    dir: (e: any) => {
      consume(e);
      if (busy || step === "done" || step === "check") return;
      const b = e?.detail?.button;
      const down = b === GamepadButton.DIR_DOWN ? 1 : b === GamepadButton.DIR_UP ? -1 : 0;
      if (!down) {
        if (b === GamepadButton.DIR_RIGHT && spot === "password") move("show");
        if (b === GamepadButton.DIR_LEFT && spot === "show") move("password");
        return;
      }
      const order: Spot[] = step === "code" ? ["code", "go"] : ["email", "password", "go", "forgot"];
      const at = order.indexOf(spot === "show" ? "password" : spot);
      move(order[Math.max(0, Math.min(order.length - 1, at + down))]);
    },
    ok: (e: any) => (consume(e), press()),
    back: (e: any) => (consume(e), back()),
    down: () => {},
  };

  const at = (style: object, text: any, size = 22, opacity = 1) => (
    <div className="xmb-text" style={{ position: "absolute", fontSize: size, opacity, ...style }}>
      {text}
    </div>
  );
  const center = (top: number, text: any, size = 22, opacity = 1) => at({ left: 0, right: 0, top, textAlign: "center" }, text, size, opacity);
  const lit = (on: boolean) => (on ? { border: "2px solid #fff", boxShadow: "0 0 16px rgba(255,255,255,.8)" } : { border: "1px solid rgba(255,255,255,.55)" });
  const box = (field: Field, top: number, label: string) => {
    const { text, at: cursor } = words.current[field];
    const chars = field === "password" && !show ? [..."•".repeat([...text].length)] : [...text];
    return (
      <>
        {at({ left: 260, top, width: 190, textAlign: "right", lineHeight: "48px" }, label)}
        <div className="xmb-text" style={{ position: "absolute", left: 478, top, width: 480, height: 46, boxSizing: "border-box", padding: "0 14px", display: "flex", alignItems: "center", overflow: "hidden", whiteSpace: "pre", background: "rgba(0,0,0,.25)", fontSize: 22, letterSpacing: field === "code" ? 8 : 0, ...lit(spot === field) }}>
          {chars.slice(0, cursor).join("")}
          {spot === field && !busy && <span style={{ width: 2, height: 24, background: "#fff", flex: "none" }} />}
          {chars.slice(cursor).join("")}
        </div>
      </>
    );
  };
  const button = (top: number, label: string) => (
    <div className="xmb-text" style={{ position: "absolute", left: 478, top, width: 480, height: 48, lineHeight: "46px", boxSizing: "border-box", textAlign: "center", fontSize: 22, borderRadius: 6, background: "rgba(255,255,255,.18)", ...(spot === "go" ? lit(true) : { border: "1px solid transparent" }) }}>
      {busy ? "Signing in…" : label}
    </div>
  );
  return (
    <div ref={root} style={{ position: "absolute", inset: 0 }}>
      <Page rules={[118, 680]} hints={step === "done" || step === "check" ? [["face-rt", "Back", 600]] : [["face-dn", "Enter", 520], ["face-rt", "Back", 660]]}>
        <div style={{ position: "absolute", left: 56, top: 40 }}>
          <Icon name="appleMusic" size={52} />
        </div>
        {at({ left: 122, top: 46 }, "Apple Music", 28)}
        {step === "check" && center(300, "Checking whether you're signed in…")}
        {step === "done" && center(300, "You're signed in to Apple Music.")}
        {step === "done" && center(344, "Press ○, then ✕ on Apple Music for your playlists and albums.", 18, 0.8)}
        {step === "signin" && (
          <>
            {center(160, "Sign in with your Apple Account.")}
            {box("email", 226, "Email Address")}
            {box("password", 296, "Password")}
            <div className="xmb-text" style={{ position: "absolute", left: 978, top: 307, fontSize: 18, display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ width: 20, height: 20, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", ...lit(spot === "show"), borderWidth: 2, borderStyle: "solid", borderColor: "#fff" }}>{show ? "✓" : ""}</span>
              Show password
            </div>
            {button(372, "Sign In")}
            <div className="xmb-text" style={{ position: "absolute", left: 0, right: 0, top: 436, textAlign: "center", fontSize: 18, textDecoration: spot === "forgot" ? "underline" : "none", textShadow: spot === "forgot" ? "0 0 12px #fff" : undefined }}>
              Forgot password?
            </div>
          </>
        )}
        {step === "code" && (
          <>
            {center(160, "Enter the verification code Apple sent to your devices.")}
            {box("code", 261, "Verification Code")}
            {button(372, "Continue")}
          </>
        )}
        {message && center(474, message, 18)}
        {step !== "done" && step !== "check" &&
          center(
            520,
            <div style={{ lineHeight: "30px" }}>
              Cross-Deck-Bar does not save, log or send your email address, password or verification code anywhere else.
              <br />
              What you type is passed on your Steam Deck to Apple's own sign-in page, inside the Sidra app, which keeps you signed in.
              <br />
              To remove it all, press △ on Apple Music and choose Delete: this deletes the app and your sign-in.
              <br />
              Cross-Deck-Bar is not made or endorsed by Apple.
            </div>,
            18,
            0.6,
          )}
      </Page>
    </div>
  );
}
