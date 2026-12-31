// △ > Game Settings: Steam's Properties for a game, as a PS3 page. Its categories on the left over the rule, what the one
// chosen holds on the right; a setting's choices come up in the XMB's side panel, and text is typed on Steam's keyboard.
// Which categories a game has, and what each call is, follow Steam's own page (gameSettings.ts).
import { GamepadButton, Navigation } from "@decky/ui";
import { ReactNode, useEffect, useRef, useState } from "react";
import * as gs from "../gameSettings";
import { openControllerSettings } from "../ingame";
import { openKeyboard, typeInto } from "../keyboard";
import { isShortcut, type Game } from "../library";
import { playSound } from "../sound";
import { steamText } from "../steamText";
import { CLIP, consume, FallbackImg, Glyph } from "./common";
import type { MenuInput } from "./GameMenu";
import { Page } from "./pages";

declare const SteamClient: any;

const TOP = 166; // the right side: from here to here, scrolled to keep what's selected in sight
const BOTTOM = 648;
const LEFT = 428;
const WIDTH = 790;
const TAB_STEP = 45;
const SHEET = 884;
const OPTION = 30;
const LONGEST = 1000;

interface Option {
  value: string;
  label: string;
}
interface Choices {
  options: Option[];
  current?: string;
  more?: Option[];
  wide?: boolean;
  pick: (value: string) => void | Choices; // (more choices: a question about the one picked)
}
interface Cell {
  x: number;
  w: number;
  act?: (e?: any) => void;
  draw: (on: boolean) => ReactNode;
}
interface Row {
  key: string;
  h: number;
  gap?: number;
  cells: Cell[]; // (none: only to be read)
  under?: ReactNode;
}
interface Tab {
  id: string;
  label: string;
  rows: () => Row[];
}
interface Typing {
  key: string;
  save: (text: string) => void;
  live?: boolean; // (saved as it's typed: a search)
}

/** Lines a note takes at this size, near enough. */
const lines = (text: string, width: number) => text.split("\n").reduce((n, l) => n + Math.max(1, Math.ceil((l.length * 9) / width)), 0);

const box = (on: boolean, style: object = {}): object => ({
  boxSizing: "border-box",
  height: 44,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 16,
  padding: "0 16px",
  whiteSpace: "nowrap",
  borderRadius: 3,
  border: `2px solid ${on ? "rgba(255,255,255,.95)" : "transparent"}`,
  background: on ? "rgba(255,255,255,.1)" : undefined,
  boxShadow: on ? "0 0 10px rgba(255,255,255,.35)" : undefined,
  ...style,
});
const clip = { ...CLIP, textOverflow: "ellipsis" } as const;
const note = { fontSize: 16, lineHeight: "22px", opacity: 0.72, padding: "2px 18px 0", whiteSpace: "pre-line" } as const;

/** A line with a name, and what it's set to at its right. */
function item(key: string, label: string, o: { value?: string; desc?: string; dim?: boolean; gap?: number; act?: (e?: any) => void } = {}): Row {
  return {
    key,
    gap: o.gap,
    h: 48 + (o.desc ? lines(o.desc, WIDTH - 40) * 22 + 8 : 0),
    cells: [
      {
        x: 0,
        w: WIDTH,
        act: o.dim ? undefined : o.act,
        draw: (on) => (
          <div style={box(on, { opacity: o.dim ? 0.4 : 1 })}>
            <span style={clip}>{label}</span>
            {o.value !== undefined && <span style={{ ...clip, opacity: 0.75, flex: "none", maxWidth: 420 }}>{o.value}</span>}
          </div>
        ),
      },
    ],
    under: o.desc && <div style={{ ...note, width: WIDTH }}>{o.desc}</div>,
  };
}
const info = (key: string, text: string, gap = 0): Row => ({ key, gap, h: lines(text, WIDTH - 40) * 22 + 6, cells: [], under: <div style={{ ...note, width: WIDTH }}>{text}</div> });

/** The page where a side panel is over it: faint from the panel's edge on, so its choices can be read. */
const under = (at: number) => {
  const mask = `linear-gradient(90deg, #000 ${at - 8}px, rgba(0,0,0,.14) ${at + 8}px)`;
  return { maskImage: mask, WebkitMaskImage: mask };
};

export function GameSettingsScreen({ input, game, close }: { input: { current: MenuInput | undefined }; game: Game; close: () => void }) {
  const appid = game.appid;
  const root = useRef<HTMLDivElement>(null);
  const [details, setDetails] = useState<any>(null);
  const [, setTick] = useState(0);
  const again = () => setTick((n) => n + 1);
  const [at, setAt] = useState({ tab: 0, inRows: false, row: 0, col: 0 });
  const [menu, setMenu] = useState<{ c: Choices; sel: number; more: boolean; moreSel: number } | null>(null);
  const [typing, setTyping] = useState<Typing | null>(null);
  const words = useRef({ text: "", at: 0 });
  const hideKeys = useRef<(() => void) | null>(null);
  const scroll = useRef(0);
  const [tools, setTools] = useState<gs.CompatTools | null>(null);
  const [allTools, setAllTools] = useState(gs.showsAllTools);
  const [screen, setScreen] = useState<gs.Screen>({ native: [1280, 800] });
  const [drives, setDrives] = useState<gs.Drive[]>([]);
  const [recording, setRecording] = useState<gs.Recording | null>(null);
  const [verifying, setVerifying] = useState("");
  const [moving, setMoving] = useState<{ share: number; cancel: () => void } | null>(null);
  const [said, setSaid] = useState(""); // (what became of something done)
  const [find, setFind] = useState("");
  const [sort, setSort] = useState<{ by: "name" | "added" | "size"; up: boolean }>({ by: "added", up: false });
  const [unlocked, setUnlocked] = useState("");

  const shortcut = isShortcut(game);
  const failed = (what: string) => (e: unknown) => {
    console.warn("[DeckyXMB] game settings", what, e);
    setSaid(`${what} couldn't be changed.`);
  };
  const loadTools = () => void gs.compatTools(appid).then(setTools).catch((e) => console.warn("[DeckyXMB] compatibility tools", e));
  const loadDrives = () => void gs.drives().then(setDrives).catch((e) => console.warn("[DeckyXMB] drives", e));
  const loadRecording = () => void gs.recording(String(game.overview?.gameid ?? appid)).then(setRecording);
  const stopVerify = useRef<() => void>();
  useEffect(() => {
    const stop = gs.watchDetails(appid, (d) => setDetails({ ...d }));
    loadTools();
    loadDrives();
    loadRecording();
    void gs.screenSize().then(setScreen);
    return () => {
      stop();
      stopVerify.current?.();
      hideKeys.current?.();
    };
  }, [appid]);

  // A side panel's left edge. It goes over the page: nothing under it moves.
  const panelLeft = menu?.more ? SHEET - 400 : menu?.c.wide ? SHEET - 104 : SHEET;

  // ---- Typing

  const endTyping = () => {
    hideKeys.current?.();
    hideKeys.current = null;
    setTyping((t) => {
      if (t && !t.live) t.save(words.current.text);
      return null;
    });
  };
  const typed = (key: string) => {
    words.current = typeInto(words.current, key, LONGEST);
    if (typing?.live) typing.save(words.current.text);
    again();
  };
  const typedNow = useRef(typed);
  typedNow.current = typed;
  const startTyping = (t: Typing, text: string) => {
    words.current = { text, at: [...text].length };
    setTyping(t);
    hideKeys.current = openKeyboard({
      typed: (k) => typedNow.current(k),
      enter: () => endTyping(),
      enterLabel: "Done",
      closed: () => {
        hideKeys.current = null;
        endTyping();
      },
    });
  };
  // (a keyboard that's plugged in types too)
  useEffect(() => {
    const win = root.current?.ownerDocument.defaultView;
    if (!win || !typing) return;
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if ([...e.key].length > 1 && e.key !== "Backspace" && e.key !== "Delete") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      typedNow.current(e.key);
    };
    win.addEventListener("keydown", key, true);
    return () => win.removeEventListener("keydown", key, true);
  }, [typing]);

  const field = (key: string, value: string, placeholder: string, on: boolean, width: number) => {
    const live = typing?.key === key;
    const chars = [...(live ? words.current.text : value)];
    const cursor = live ? words.current.at : chars.length;
    // (long text: the end of it, or round the cursor)
    const most = Math.floor((width - 40) / 10);
    const from = live ? Math.max(0, cursor - most) : 0;
    return (
      <div style={box(on || live, { border: `2px solid rgba(255,255,255,${on || live ? 0.95 : 0.45})`, background: "rgba(0,0,0,.32)", justifyContent: "flex-start", width })}>
        <span style={{ whiteSpace: "pre", ...CLIP, overflowClipMargin: 10, textOverflow: live ? undefined : "ellipsis" }}>
          {chars.slice(from, cursor).join("")}
          {live && <span className="xmb-find-cursor" />}
          {chars.slice(cursor).join("")}
          {!live && !chars.length && <span style={{ opacity: 0.5 }}>{placeholder}</span>}
        </span>
      </div>
    );
  };
  /** A name, a note, and a box to type in under them. */
  const textRow = (key: string, label: string, desc: string, value: string, placeholder: string, save: (text: string) => void): Row => {
    const head = 30 + (desc ? lines(desc, WIDTH - 40) * 22 + 4 : 0);
    return {
      key,
      h: head + 54,
      cells: [
        {
          x: 0,
          w: WIDTH,
          act: () => startTyping({ key, save }, value),
          draw: (on) => (
            <div>
              <div style={{ padding: "2px 18px 0", height: 28 }}>{label}</div>
              {desc && <div style={{ ...note, width: WIDTH, height: head - 30, boxSizing: "border-box" }}>{desc}</div>}
              {field(key, value, placeholder, on, WIDTH)}
            </div>
          ),
        },
      ],
    };
  };

  // ---- Rows that open the side panel

  const open = (c: Choices) => {
    const i = c.options.findIndex((o) => o.value === c.current);
    const inMore = i < 0 && !!c.more?.some((o) => o.value === c.current);
    setSaid("");
    setMenu({ c, sel: inMore ? c.options.length : Math.max(0, i), more: false, moreSel: Math.max(0, c.more?.findIndex((o) => o.value === c.current) ?? 0) });
  };
  const choice = (key: string, label: string, c: Choices, o: { desc?: string; value?: string; dim?: boolean; gap?: number } = {}) =>
    item(key, label, { ...o, value: o.value ?? [...c.options, ...(c.more ?? [])].find((x) => x.value === c.current)?.label ?? "", act: () => open(c) });
  const button = (key: string, label: string, act: (e?: any) => void, o: { value?: string; desc?: string; gap?: number; dim?: boolean } = {}) => item(key, label, { ...o, act });

  // (on or off: switched where it is, with no side panel)
  const onOff = (key: string, label: string, on: boolean, set: (on: boolean) => void, desc?: string) =>
    button(key, label, () => (playSound("open"), setSaid(""), set(!on)), { value: on ? "On" : "Off", desc });

  // ---- The categories

  const d = details ?? {};
  const overlayOff = (globalThis as any).settingsStore?.clientSettings?.enable_overlay === false;
  const overlay = () => onOff("overlay", gs.prop("EnableOverlay", "Enable the Steam Overlay while in-game"), !!d.bOverlayEnabled && !overlayOff, () => SteamClient.Apps.ToggleEnableSteamOverlayForApp(appid));
  const resolution = (): Row[] => {
    if (d.strResolutionOverride === undefined) return [];
    const { main, more } = gs.resolutions(screen, d.strResolutionOverride);
    return [
      choice("resolution", gs.prop("ResolutionOverride", "Maximum Game Resolution"), {
        options: main,
        more,
        current: d.strResolutionOverride || "Default",
        wide: true,
        pick: (v) => void (SteamClient.Apps as any).SetAppResolutionOverride(appid, v),
      }),
      onOff("internal", gs.prop("ResolutionOverride_ApplyToInternal", "Apply to internal display"), !!d.bOverrideInternalResolution, () => (SteamClient.Apps as any).ToggleOverrideResolutionForInternalDisplay(appid)),
    ];
  };
  const sharing = (): Row[] => {
    if (d.bIsExcludedFromSharing && !(d.eAppOwnershipFlags & 262144)) return [info("sharing", gs.prop("SharingNotSupported", "Steam Family Sharing is currently not supported by this title."), 12)];
    const me = (globalThis as any).App?.m_CurrentUser?.strSteamID;
    if (me && d.bIsSubscribedTo && d.strOwnerSteamID !== me) return [info("sharing", gs.prop("BorrowedFromFamily", "Shared from your Steam Family library."), 12)];
    return [];
  };

  const general = (): Row[] => {
    const name = d.strDisplayName ?? game.name;
    const languages: any[] = d.vecLanguages ?? [];
    const language = (s: string) => steamText(`#Language_${s}`, s.charAt(0).toUpperCase() + s.slice(1));
    return [
      overlay(),
      ...(languages.length > 1
        ? [
            choice("language", gs.prop("SelectLanguage", "Language"), {
              options: languages.map((l) => ({ value: l.strShortName, label: language(l.strShortName) })),
              current: d.selectedLanguage?.strShortName,
              pick: (v) => void SteamClient.Apps.SetAppCurrentLanguage(appid, v),
            }),
          ]
        : []),
      ...resolution(),
      ...(d.bCloudAvailable
        ? [
            d.bCloudEnabledForAccount === false
              ? info("cloud", gs.prop("SteamCloudGlobalDisabled", "Steam Cloud disabled in global Steam settings."))
              : onOff("cloud", gs.prop("EnableSteamCloud", "Keep game's saves in the Steam Cloud for %1$s", name), !!d.bCloudEnabledForApp, () => (SteamClient.Apps as any).ToggleAppSteamCloudEnabled(appid), gs.prop("SteamCloudDescription", "The Steam Cloud stores information so your product experience is consistent across computers.")),
          ]
        : []),
      textRow("launch", gs.prop("LaunchOptionsSection", "Launch Options"), gs.prop("LaunchOptionsDescription", "Advanced users may choose to enter modifications to their launch options."), d.strLaunchOptions ?? "", "None", (t) => SteamClient.Apps.SetAppLaunchOptions(appid, t)),
      ...sharing(),
    ];
  };

  const shortcutPage = (): Row[] => [
    textRow("name", steamText("#AppProperties_Shortcut_Name", "Name"), "", d.strDisplayName ?? game.name, "", (t) => t.trim() && (SteamClient.Apps as any).SetShortcutName(appid, t.trim())),
    textRow("target", gs.prop("Shortcut_TargetExecutable", "Target"), "", d.strShortcutExe ?? "", "", (t) => t.trim() && (SteamClient.Apps as any).SetShortcutExe(appid, t)),
    textRow("startin", gs.prop("Shortcut_StartInFolder", "Start In"), "", d.strShortcutStartDir ?? "", "", (t) => (SteamClient.Apps as any).SetShortcutStartDir(appid, t)),
    textRow("launch", gs.prop("LaunchOptionsSection", "Launch Options"), "", d.strShortcutLaunchOptions ?? "", "None", (t) => (SteamClient.Apps as any).SetShortcutLaunchOptions(appid, t)),
    overlay(),
    ...resolution(),
  ];

  const compatibility = (): Row[] => {
    if (!tools) return [info("none", "No compatibility tools.")];
    const named = (id: string) => tools.aliases.find((a) => a.alias === id)?.display_name ?? tools.tools.find((t) => t.name === id)?.display_name ?? "";
    const active = tools.tools.find((t) => t.is_active);
    const standard = named(tools.default_tool_identifier);
    const options: Option[] = [
      { value: "", label: standard ? gs.said("#Settings_SteamPlay_DefaultToolEntry", "Default (%1$s)", standard) : "Default" },
      ...tools.aliases.map((a) => ({ value: a.alias, label: a.display_name })),
      ...tools.tools.filter((t) => allTools || t.is_active || (!t.is_legacy && !t.is_incompatible)).map((t) => ({ value: t.name, label: t.display_name })),
    ];
    const chosen = tools.selected_tool_identifier || tools.default_tool_identifier;
    const desc = active?.is_incompatible
      ? gs.prop("Compat_Incompatible", "Warning: %1$s is incompatible with this application.", active.display_name)
      : active && chosen && chosen !== active.name && named(chosen)
        ? gs.prop("Compat_Alias", "%1$s is currently %2$s", named(chosen), active.display_name)
        : undefined;
    return [
      choice(
        "tool",
        gs.prop("Compat_SelectTool", "Select compatibility tool"),
        {
          options,
          current: tools.selected_tool_identifier,
          wide: true,
          pick: (v) => {
            gs.setCompatTool(appid, v);
            setTools({ ...tools, selected_tool_identifier: v });
            setTimeout(loadTools, 700);
          },
        },
        { desc },
      ),
      button("all", steamText("#Settings_SteamPlay_ShowAllTools", "Show All Compatibility Tools"), () => (playSound("open"), setAllTools(!allTools)), { value: allTools ? "On" : "Off" }),
    ];
  };

  const updates = (): Row[] => {
    const s = (globalThis as any).settingsStore?.clientSettings ?? {};
    const update: Record<number, [string, string]> = {
      1: [gs.prop("AutoUpdateOnLaunch", "Wait until I launch the game"), ""],
      3: [gs.prop("AutoUpdateAlways", "Let Steam decide when to update"), gs.prop("AutoUpdateAlways_Description", "Considers factors like when you last played the game, etc.")],
      2: [gs.prop("AutoUpdateHighPriority", "Immediately download updates"), gs.prop("AutoUpdateHighPriority_Description", "Prioritize this game before other downloads")],
    };
    const global = update[s.default_app_update_behavior]?.[0];
    update[0] = [
      global ? gs.prop("AutoUpdateUseDefault_Combine", "%1$s: %2$s", gs.prop("AutoUpdateUseDefault", "Use global setting"), global) : gs.prop("AutoUpdateUseDefault", "Use global setting"),
      gs.prop("AutoUpdateUseDefault_Description", "Set from Settings > Downloads"),
    ];
    const during = s.download_while_app_running ? gs.prop("BackgroundDownloadGlobal_Allow", "Allow background downloads while I'm playing") : gs.prop("BackgroundDownloadGlobal_Pause", "Pause background downloads while I'm playing");
    const updated = d.rtLastUpdated ? new Date(d.rtLastUpdated * 1000) : null;
    return [
      ...(d.bIsThirdPartyUpdater ? [info("third", gs.prop("IsThirdPartyUpdater", "%1$s is using third party software to update its own files. Content updates and file management by Steam are not available.", game.name))] : []),
      ...(d.bHasAnyLocalContent
        ? [
            choice(
              "auto",
              gs.prop("AutoUpdateSection", "Automatic Updates"),
              { options: [0, 1, 3, 2].map((n) => ({ value: String(n), label: update[n][0] })), current: String(d.eAutoUpdateValue ?? 0), wide: true, pick: (v) => void (SteamClient.Apps as any).SetAppAutoUpdateBehavior(appid, Number(v)) },
              { desc: update[d.eAutoUpdateValue ?? 0]?.[1] || undefined, dim: d.bIsThirdPartyUpdater },
            ),
          ]
        : []),
      choice(
        "background",
        gs.prop("BackgroundDownloadsSection", "Background Downloads"),
        {
          options: [
            { value: "0", label: `${during} ${gs.prop("BackgroundDownloadGlobal_Description", "(Per my global Steam Settings)")}` },
            { value: "1", label: gs.prop("BackgroundDownloadAlways", "Always allow background downloads") },
            { value: "2", label: gs.prop("BackgroundDownloadNever", "Never allow background downloads") },
          ],
          current: String(d.eBackgroundDownloads ?? 0),
          wide: true,
          pick: (v) => void (SteamClient.Apps as any).SetAppBackgroundDownloadsBehavior(appid, Number(v)),
        },
        {
          desc: gs.prop("BackgroundDownloadsDescription", "While playing %1$s, should Steam be allowed to download other updates?", game.name),
          value: ["Per my global settings", "Always allow", "Never allow"][d.eBackgroundDownloads ?? 0],
          dim: d.bIsThirdPartyUpdater,
        },
      ),
      info(
        "build",
        [
          gs.prop("AppID", "App ID: %1$s", String(appid)),
          gs.prop("AutoUpdateBuild", "Build ID: %1$s", String(d.nBuildID ?? "")),
          updated ? gs.prop("AutoUpdateDate", "Installed content updated: %1$s at %2$s", updated.toLocaleDateString(), updated.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })) : "",
        ]
          .filter(Boolean)
          .join("\n"),
        24,
      ),
    ];
  };

  const files = (): Row[] => {
    const here = drives.find((x) => x.nFolderIndex === d.iInstallFolder);
    const size = gs.gigabytes(Number(d.lDiskUsageBytes ?? 0));
    const others = drives.filter((x) => x.bIsMounted && x.nFolderIndex !== d.iInstallFolder);
    const move = (to: number) => {
      setSaid("");
      const cancel = gs.moveGame(
        appid,
        to,
        (share) => setMoving((m) => m && { ...m, share }),
        (why) => {
          setMoving(null);
          setSaid(why || "The game has been moved.");
          loadDrives();
        },
      );
      setMoving({ share: 0, cancel });
    };
    return [
      info("size", `${gs.prop("LocalFilesSize", "Size of installation:")} ${here ? gs.prop("LocalFilesSizeOnDrive", "%1$s on %2$s", size, gs.driveName(here)) : size}`),
      button(
        "verify",
        gs.prop("LocalFilesVerify_game", "Verify integrity of game files"),
        () => {
          playSound("open");
          setVerifying(gs.prop("LocalFilesVerify_VerifyingFiles", "Verifying integrity of files..."));
          stopVerify.current?.();
          stopVerify.current = gs.verifyFiles(appid, () => setVerifying("Finished checking. Any files that failed will be downloaded again."));
        },
        { desc: verifying || gs.prop("LocalFilesVerifyLabel_game", "Verify this game's files are installed correctly"), dim: !!moving || d.bIsThirdPartyUpdater, gap: 12 },
      ),
      ...(d.bCanMoveInstallFolder
        ? [
            moving
              ? button("cancel", "Cancel Move", () => moving.cancel(), { value: `${Math.round(moving.share)}%`, gap: 12 })
              : choice(
                  "move",
                  gs.prop("LocalFilesMove", "Move install folder"),
                  {
                    options: others.map((x) => ({ value: String(x.nFolderIndex), label: `${gs.driveName(x)}  (${gs.gigabytes(x.nFreeSpace)} free)` })),
                    wide: true,
                    pick: (v) => ({ options: [{ value: "yes", label: "Move" }, { value: "no", label: "Cancel" }], current: "no", pick: (a) => void (a === "yes" && move(Number(v))) }),
                  },
                  { value: here ? gs.driveName(here) : "", desc: others.length ? gs.prop("LocalFilesMoveLabel_game", "Move this game's content to another folder or drive") : "There's no other drive to move it to.", dim: !others.length || d.bIsThirdPartyUpdater, gap: 12 },
                ),
          ]
        : []),
    ];
  };

  const betas = (): Row[] => {
    const list: any[] = d.vecBetas ?? [];
    const join = (name: string) => {
      playSound("open");
      (SteamClient.Apps as any).JoinAppContentBeta(appid, name);
    };
    const rows = list.map((b, i): Row => {
      const value = i === 0 || b.strName === "public" ? "" : b.strName;
      const current = d.strSelectedBeta === b.strName;
      const main = b.strName === "public";
      const name = main ? gs.prop("Beta_Select_Default", "Default Public Version") : b.strName;
      const desc = main ? gs.prop("Beta_Select_Default_Desc", "Most common version of the game") : b.strDescription;
      return {
        key: `beta-${b.strName}`,
        h: 58,
        cells: [
          {
            x: 0,
            w: WIDTH,
            act: () => !current && join(value),
            draw: (on) => (
              <div style={box(on, { height: 54, background: current ? "rgba(255,255,255,.2)" : on ? "rgba(255,255,255,.1)" : "rgba(0,0,0,.18)" })}>
                <span style={{ ...clip, display: "flex", flexDirection: "column", lineHeight: "22px", minWidth: 0 }}>
                  <span style={clip}>{name}</span>
                  <span style={{ ...clip, fontSize: 15, opacity: 0.7 }}>{desc}</span>
                </span>
                <span style={{ flex: "none", fontSize: 16, opacity: 0.8 }}>
                  {b.rtLastUpdated ? new Date(b.rtLastUpdated * 1000).toLocaleDateString() : ""} {current ? "✓" : ""}
                </span>
              </div>
            ),
          },
        ],
      };
    });
    return [
      info("about", gs.prop("Beta_SelectionDescription", "Versions here are provided by the game developer and may be unstable test builds or old versions of the game. Proceed with caution.")),
      info("heads", `${gs.prop("Beta_Name", "Name & Description")}  ·  ${gs.prop("Beta_LastUpdated", "Last Updated")}`, 8),
      ...rows,
      textRow("code", gs.prop("Beta_Private", "Private Versions"), gs.prop("Beta_AccessCode", "Enter access code to unlock a private game version or beta:"), "", "Access code", (t) => {
        if (!t.trim()) return;
        void gs.betaCode(appid, t.trim()).then((name) => {
          setUnlocked(name ?? "");
          setSaid(name === null ? gs.prop("Beta_AccessCodeInvalid", "Beta access code invalid") : gs.prop("Beta_AccessCodeSuccess", "Success! Beta unlocked."));
        });
      }),
      ...(unlocked && unlocked !== d.strSelectedBeta ? [button("optin", gs.prop("Beta_OptInto", "Opt into: %1$s", unlocked), () => (join(unlocked), setUnlocked("")))] : []),
    ];
  };

  const controller = (): Row[] => [
    choice(
      "steaminput",
      gs.prop("SteamInputOverride", "Override for %1$s", game.name),
      {
        options: [
          { value: "0", label: gs.prop("SteamInputOff", "Disable Steam Input") },
          { value: "1", label: gs.prop("SteamInputDefaultSettings", "Use default settings") },
          { value: "2", label: gs.prop("SteamInputOn", "Enable Steam Input") },
        ],
        current: String(d.eEnableThirdPartyControllerConfiguration ?? 1),
        wide: true,
        pick: (v) => void SteamClient.Apps.SetThirdPartyControllerConfiguration(appid, Number(v)),
      },
      { desc: gs.prop("SteamInputRequiresRestart", "(Changing requires restart of game)") },
    ),
    button("configure", "Controller Settings", () => (playSound("open"), openControllerSettings(appid))),
    info("status", gs.prop("SteamInputStatus", "Steam Input status:"), 18),
    ...gs.steamInputStatus(d).map(
      (c): Row => ({
        key: c.name,
        h: 30,
        cells: [],
        under: (
          <div style={{ display: "flex", width: WIDTH, padding: "0 18px", boxSizing: "border-box", fontSize: 17 }}>
            <span style={{ width: 260 }}>{c.name}</span>
            <span style={{ opacity: 0.75 }}>{c.state}</span>
          </div>
        ),
      }),
    ),
  ];

  const addOns = (): Row[] => {
    const COLS = { box: 0, name: 80, added: 480, size: 650 };
    const by = sort.by === "name" ? (x: any) => x.strName.toLocaleLowerCase() : sort.by === "added" ? (x: any) => x.rtPurchaseDate ?? 0 : (x: any) => Number(x.lDiskUsageBytes ?? 0);
    const list = [...(d.vecDLC ?? [])]
      .filter((x: any) => x.strName.toLocaleLowerCase().includes(find.toLocaleLowerCase()))
      .sort((a: any, b: any) => (by(a) > by(b) ? 1 : by(a) < by(b) ? -1 : 0) * (sort.up ? 1 : -1));
    const half = (WIDTH - 10) / 2;
    const head = (id: typeof sort.by, label: string, x: number, w: number): Cell => ({
      x,
      w,
      act: () => (playSound("move"), setSort({ by: id, up: sort.by === id ? !sort.up : true })),
      draw: (on) => <div style={box(on, { height: 36, fontSize: 17, padding: "0 6px" })}>{`${label}${sort.by === id ? (sort.up ? "  ▲" : "  ▼") : ""}`}</div>,
    });
    return [
      {
        key: "top",
        h: 54,
        cells: [
          {
            x: 0,
            w: half,
            act: () => (playSound("open"), Navigation.NavigateToExternalWeb(`https://store.steampowered.com/dlc/${appid}`)),
            draw: (on) => <div style={box(on, { justifyContent: "center", border: `2px solid rgba(255,255,255,${on ? 0.95 : 0.45})` })}>{gs.prop("Dlc_ViewInStore", "View more in Store")}</div>,
          },
          { x: half + 10, w: half, act: () => startTyping({ key: "find", save: setFind, live: true }, find), draw: (on) => field("find", find, gs.prop("Dlc_Search", "Search..."), on, half) },
        ],
      },
      {
        key: "columns",
        h: 40,
        cells: [
          head("name", gs.prop("Dlc_Name", "Name"), COLS.name, 390),
          head("added", gs.prop("Dlc_DateAdded", "Added"), COLS.added, 160),
          head("size", gs.prop("Dlc_SizeDisk", "Size"), COLS.size, 130),
        ],
        under: <div style={{ position: "absolute", left: 16, top: 8, fontSize: 17, opacity: 0.7 }}>{gs.prop("Dlc_Installed", "Install")}</div>,
      },
      ...list.map(
        (x: any): Row => ({
          key: `dlc-${x.unAppID}`,
          h: 54,
          cells: [
            {
              x: 0,
              w: WIDTH,
              act: () => (playSound("move"), (SteamClient.Apps as any).SetDLCEnabled(appid, x.unAppID, !x.bEnabled)),
              draw: (on) => (
                <div style={{ ...box(on, { height: 50, justifyContent: "flex-start", background: on ? "rgba(255,255,255,.1)" : "rgba(0,0,0,.18)" }), position: "relative", padding: 0 }}>
                  <span style={{ marginLeft: 20, width: 26, height: 26, flex: "none", border: "2px solid rgba(255,255,255,.75)", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center" }}>{x.bEnabled ? "✓" : ""}</span>
                  <FallbackImg
                    srcs={[`https://shared.steamstatic.com/store_item_assets/steam/apps/${x.unAppID}/header.jpg`]}
                    style={{ position: "absolute", left: COLS.name, width: 82, height: 38, objectFit: "cover" }}
                    fallback={<span style={{ position: "absolute", left: COLS.name, width: 82, height: 38, background: "rgba(255,255,255,.2)" }} />}
                  />
                  <span style={{ ...clip, position: "absolute", left: COLS.name + 96, width: 290 }}>{x.strName}</span>
                  <span style={{ position: "absolute", left: COLS.added + 6, fontSize: 16, opacity: 0.8 }}>{x.rtPurchaseDate ? new Date(x.rtPurchaseDate * 1000).toLocaleDateString() : ""}</span>
                  <span style={{ position: "absolute", left: COLS.size + 6, fontSize: 16, opacity: 0.8 }}>{Number(x.lDiskUsageBytes) ? gs.gigabytes(Number(x.lDiskUsageBytes)) : ""}</span>
                </div>
              ),
            },
          ],
        }),
      ),
    ];
  };

  const record = (): Row[] => {
    if (!recording) return [];
    const { mode, enabled, minutes } = recording;
    const gameid = String(game.overview?.gameid ?? appid);
    const status =
      mode === 1
        ? gs.prop("GameRecording_GlobalStatus_Background", "Steam Game Recording is currently enabled for all games.")
        : mode === 2
          ? gs.prop("GameRecording_GlobalStatus_Manual", "Steam will record video only after you press %1$s.", gs.prop("GameRecording_GlobalStatus_ManualHotkeyFallback", "the manual recording hotkey configured in Game Recording Settings"))
          : gs.prop("GameRecording_GlobalStatus_Never", "Steam Game Recording is currently disabled for all games.");
    const on = mode === 1 && enabled;
    const go = (to: string) => () => (playSound("open"), Navigation.Navigate(to));
    return [
      button("manage", gs.prop("GameRecording_GlobalStatus", "Game Recording"), go("/settings/gamerecording"), { value: gs.prop("GameRecording_GlobalStatus_Button", "Manage Game Recording"), desc: status.replace(/\n\n/g, "\n") }),
      button(
        "background-recording",
        gs.prop("GameRecording_Enabled_Label", "Background Recording"),
        () => {
          playSound("open");
          setRecording({ ...recording, enabled: !on });
          void gs.setRecording(gameid, !on).then(() => setTimeout(loadRecording, 500), failed("Background recording"));
        },
        {
          value: on ? gs.prop("GameRecording_Enabled", "Enabled") : gs.prop("GameRecording_Disabled", "Disabled"),
          dim: mode !== 1,
          desc: on ? gs.prop("GameRecording_Enabled_Description", "Steam will automatically record this game.") : gs.prop("GameRecording_Disabled_Description", "Steam will not record gameplay for this game."),
        },
      ),
      ...(on ? [button("length", "Length", go(`/app/${appid}/properties/gamerecording`), { value: minutes })] : []),
    ];
  };

  const privacy = (): Row[] => {
    const hidden = gs.isHidden(appid);
    const secret = gs.isPrivate(appid);
    return [
      onOff("hidden", gs.prop("Privacy_MarkAppHidden", "Hide in library"), hidden, (v) => void Promise.resolve(gs.setHidden(appid, v)).then(again, failed("Hiding")), gs.prop("Privacy_MarkAppHidden_Description", "Hide this game in the Steam Library.")),
      onOff(
        "private",
        gs.prop("Privacy_MarkAppPrivate", "Mark as Private"),
        secret,
        (v) =>
          void gs
            .setPrivate([appid, ...(d.vecDLC ?? []).map((x: any) => x.unAppID)], v)
            .then((ok) => (ok ? again() : failed("Privacy")(ok)), failed("Privacy")),
        gs.prop("Privacy_MarkAppPrivate_Description", "Hide your activity in this game from others."),
      ),
    ];
  };

  const customization = (): Row[] => [
    choice(
      "artwork",
      "Set Custom Artwork",
      {
        options: [...gs.ARTWORK.map((a) => ({ value: String(a.type), label: a.label })), { value: "reset", label: "Reset Artwork" }],
        pick: (v) => {
          const done = v === "reset" ? gs.clearArtwork(appid).then(() => true) : gs.chooseArtwork(appid, Number(v));
          void done.then((changed) => changed && setSaid(v === "reset" ? "Artwork reset." : "Artwork changed."), failed("Artwork"));
        },
      },
      { value: "" },
    ),
    textRow(
      "sort",
      gs.prop("Customization_SortOrder", "Custom Sort Name"),
      gs.prop("Customization_SortOrder_Description", "This name will not be displayed, but will be used instead of the displayed name when sorting games in your library."),
      gs.sortName(appid),
      game.name,
      (t) => {
        gs.setSortName(appid, t.trim());
        setTimeout(again, 500);
      },
    ),
  ];

  // (the categories Steam's own page would have for this game)
  const tab = (id: string, token: string, english: string, rows: () => Row[]): Tab => ({ id, label: gs.prop(token, english), rows });
  const compatTab = tab("compatibility", "CompatibilityPage", "Compatibility", compatibility);
  const controllerTab = tab("controller", "ControllerPage", "Controller", controller);
  const recordTab = tab("recording", "GameRecording", "Game Recording", record);
  const custom = tab("custom", "Customization", "Customization", customization);
  const tabs: Tab[] = shortcut
    ? [tab("shortcut", "ShortcutPage", "Shortcut", shortcutPage), compatTab, controllerTab, recordTab, custom]
    : [
        tab("general", "GeneralPage", "General", general),
        compatTab,
        tab("updates", "UpdatesPage", "Updates", updates),
        ...(d.bHasAnyLocalContent ? [tab("files", "LocalFilesPage", "Installed Files", files)] : []),
        ...(d.vecBetas?.length > 1 || d.bHasLockedPrivateBetas ? [tab("betas", "BetasPage", "Game Versions & Betas", betas)] : []),
        controllerTab,
        ...(d.vecDLC?.length ? [tab("dlc", "DLCPage", "DLC", addOns)] : []),
        recordTab,
        tab("privacy", "PrivacyPage", "Privacy", privacy),
        custom,
      ];
  const tabAt = Math.min(at.tab, tabs.length - 1);
  const rows: Row[] = details ? [...tabs[tabAt].rows(), ...(said ? [info("said", said, 12)] : [])] : [info("wait", "Please wait...")];
  const picks = rows.map((r, i) => (r.cells.some((c) => c.act) || r.cells.length ? i : -1)).filter((i) => i >= 0);
  const rowAt = picks.includes(at.row) ? at.row : (picks.filter((i) => i <= at.row).pop() ?? picks[0] ?? -1);
  const colAt = Math.min(at.col, Math.max(0, (rows[rowAt]?.cells.length ?? 1) - 1));

  // ---- The controller

  const list = menu ? [...menu.c.options, ...(menu.c.more ? [{ value: "more", label: `${gs.said("#Settings_Display_GameResolution_MoreOptions", "More Options")}  ▸` }] : [])] : [];
  const pick = (value: string) => {
    if (!menu) return;
    playSound("open");
    const next = menu.c.pick(value);
    if (next) open(next);
    else setMenu(null);
  };
  const step = (from: number, by: number, length: number) => {
    const to = Math.max(0, Math.min(length - 1, from + by));
    if (to !== from) playSound("move");
    return to;
  };
  const enterRows = () => {
    if (!picks.length) return;
    playSound("open");
    setAt({ tab: tabAt, inRows: true, row: picks[0], col: 0 });
  };
  input.current = {
    dir: (e) => {
      consume(e);
      if (typing) return;
      const b = e.detail?.button;
      const by = b === GamepadButton.DIR_DOWN ? 1 : b === GamepadButton.DIR_UP ? -1 : 0;
      if (menu) {
        if (menu.more) {
          if (by) setMenu({ ...menu, moreSel: step(menu.moreSel, by, menu.c.more!.length) });
          else if (b === GamepadButton.DIR_LEFT) setMenu({ ...menu, more: false });
          return;
        }
        if (by) setMenu({ ...menu, sel: step(menu.sel, by, list.length) });
        else if (b === GamepadButton.DIR_RIGHT && list[menu.sel]?.value === "more") setMenu({ ...menu, more: true });
        else if (b === GamepadButton.DIR_LEFT) (playSound("back"), setMenu(null));
        return;
      }
      if (!at.inRows) {
        if (by) {
          setSaid("");
          scroll.current = 0;
          setAt({ tab: step(tabAt, by, tabs.length), inRows: false, row: 0, col: 0 });
        } else if (b === GamepadButton.DIR_RIGHT) enterRows();
        return;
      }
      if (by) {
        const i = picks.indexOf(rowAt);
        const to = step(i, by, picks.length);
        // (nothing further to select: what's only to be read is still scrolled to)
        if (to !== i) setAt({ tab: tabAt, inRows: true, row: picks[to], col: colAt });
      } else if (b === GamepadButton.DIR_RIGHT && colAt < rows[rowAt].cells.length - 1) (playSound("move"), setAt({ ...at, row: rowAt, col: colAt + 1 }));
      else if (b === GamepadButton.DIR_LEFT) {
        playSound("move");
        setAt(colAt > 0 ? { ...at, row: rowAt, col: colAt - 1 } : { ...at, inRows: false });
      }
    },
    ok: (e) => {
      consume(e);
      if (e?.detail?.is_repeat) return;
      if (typing) return hideKeys.current ? undefined : endTyping();
      if (menu) {
        if (menu.more) return pick(menu.c.more![menu.moreSel].value);
        const value = list[menu.sel]?.value;
        if (value === "more") return (playSound("open"), setMenu({ ...menu, more: true }));
        return value === undefined ? undefined : pick(value);
      }
      if (!at.inRows) return enterRows();
      rows[rowAt]?.cells[colAt]?.act?.(e);
    },
    back: (e) => {
      consume(e);
      if (typing) return endTyping();
      playSound("back");
      if (menu) return setMenu(menu.more ? { ...menu, more: false } : null);
      if (at.inRows) return setAt({ ...at, inRows: false });
      close();
    },
    // (△: the sizes not of this screen's shape, as Steam has Y for them)
    options: (e) => {
      consume(e);
      if (menu?.c.more) (playSound("options"), setMenu({ ...menu, more: !menu.more }));
    },
  };

  // ---- Drawing

  let y = 0;
  const placed = rows.map((r) => {
    y += r.gap ?? 0;
    const top = y;
    y += r.h;
    return { r, top };
  });
  const room = BOTTOM - TOP;
  const selected = at.inRows ? placed[rowAt] : undefined;
  if (!selected) scroll.current = 0;
  else if (rowAt === picks[0]) scroll.current = Math.max(0, selected.top + selected.r.h - room);
  else if (rowAt === picks[picks.length - 1]) scroll.current = Math.max(0, y - room);
  else scroll.current = Math.min(Math.max(scroll.current, selected.top + selected.r.h - room), selected.top);

  const options = (items: Option[], x: number, sel: number, current: string | undefined, onPick: (v: string) => void, live: boolean, wide: number) => {
    const first = Math.max(180, 390 - items.length * 14);
    const offset = Math.max(0, first + sel * OPTION - 610);
    return items.map((o, i) => {
      const top = first + i * OPTION - offset;
      if (top < 110 || top > 620) return null;
      return (
        <div
          key={o.value}
          className={i === sel && live ? "xmb-list-name xmb-pulse" : "xmb-list-name"}
          onClick={() => onPick(o.value)}
          style={{ position: "absolute", left: x + 12, width: wide, top, height: OPTION, fontSize: 19, ...clip, whiteSpace: "nowrap", opacity: live || o.value === current ? 1 : 0.5 }} // (not in it yet: the current one stands out)
        >
          {o.label}
        </div>
      );
    });
  };
  const sheet = (left: number) => (
    <div className="xmb-sheet" style={{ position: "absolute", left, top: -40, bottom: -40, right: "calc(-40px - var(--xmb-edge, 0px))" }}>
      <div className="xmb-sheet-glow" />
      <div className="xmb-sheet-edge" />
    </div>
  );

  return (
    <div ref={root} style={{ position: "absolute", inset: 0 }}>
      <style>{`.xmb-find-cursor { display: inline-block; width: 2px; height: 22px; vertical-align: -4px; background: #fff; animation: xmbFindCursor 1s steps(1) infinite; } @keyframes xmbFindCursor { 50% { opacity: 0; } }`}</style>
      <Page
        hints={[
          ["face-dn", "Enter", 480],
          ["face-rt", "Back", 770],
        ]}
      >
        <div className="xmb-text" style={{ position: "absolute", left: 72, top: 108, width: 1100, fontSize: 20, whiteSpace: "nowrap", ...clip }}>
          {`${game.name}  —  Game Settings`}
        </div>
        {tabs.map((t, i) => (
          <div
            key={t.id}
            className="xmb-text"
            onClick={() => (setMenu(null), setAt({ tab: i, inRows: false, row: 0, col: 0 }))}
            style={{ position: "absolute", left: 66, width: 318, top: 168 + i * TAB_STEP, fontSize: 19, ...box(i === tabAt && !at.inRows, { height: 42, background: i === tabAt ? "rgba(255,255,255,.12)" : undefined }) }}
          >
            <span style={clip}>{t.label}</span>
          </div>
        ))}
        <div style={{ position: "absolute", left: 404, top: 168, height: 470, width: 1, background: "rgba(255,255,255,.3)" }} />
        <div className="xmb-text" style={{ position: "absolute", left: LEFT - 12, width: WIDTH + 24, top: TOP - 6, height: room + 12, overflow: "hidden", fontSize: 19, ...(menu && under(panelLeft - LEFT + 12)) }}>
          {placed.map(({ r, top }, i) => {
            const cy = top - scroll.current;
            if (cy + r.h < -20 || cy > room + 20) return null;
            return (
              <div key={r.key} style={{ position: "absolute", left: 12, top: cy + 6, width: WIDTH }}>
                {r.cells.map((c, j) => (
                  <div
                    key={j}
                    onClick={(e) => (setAt({ tab: tabAt, inRows: true, row: i, col: j }), c.act?.(e))}
                    style={r.cells.length > 1 ? { position: "absolute", left: c.x, width: c.w, top: 0 } : { position: "relative", left: c.x, width: c.w }}
                  >
                    {c.draw(at.inRows && i === rowAt && j === colAt && !menu)}
                  </div>
                ))}
                <div style={r.cells.length > 1 ? { position: "absolute", left: 0, top: 0 } : undefined}>{r.under}</div>
              </div>
            );
          })}
        </div>
        {y > room && at.inRows && !menu && (
          <div style={{ position: "absolute", left: LEFT + WIDTH + 16, top: TOP, height: room, width: 3, background: "rgba(255,255,255,.15)" }}>
            <div style={{ position: "absolute", left: 0, width: 3, top: (scroll.current / y) * room, height: (room / y) * room, background: "rgba(255,255,255,.7)" }} />
          </div>
        )}
        {menu && (
          <>
            {sheet(panelLeft)}
            {options(list, panelLeft, menu.more ? list.length - 1 : menu.sel, menu.c.current, (v) => (v === "more" ? setMenu({ ...menu, more: true }) : pick(v)), !menu.more, menu.more ? 370 : 1270 - panelLeft)}
            {menu.more && (
              <>
                {sheet(SHEET)}
                {options(menu.c.more!, SHEET, menu.moreSel, menu.c.current, pick, true, 370)}
              </>
            )}
            {menu.c.more && (
              <div className="xmb-text" style={{ position: "absolute", left: 930, top: 663, fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
                <Glyph b="face-up" size={20} />
                {gs.said("#Settings_Display_GameResolution_MoreOptions", "More Options")}
              </div>
            )}
          </>
        )}
      </Page>
    </div>
  );
}
