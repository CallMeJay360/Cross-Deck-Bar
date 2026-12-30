// What Game Settings reads and changes: a game's details as Steam keeps them, and Steam's own calls for each setting,
// the ones its Properties page makes. (Names and values as its code has them, confirmed on device 2026-12.)
import { call, FileSelectionType, openFilePicker } from "@decky/api";
import { callService, findExport, lookup } from "./webpack";
import { steamText } from "./steamText";

const client = () => (globalThis as any).SteamClient;
const clientSettings = (): any => (globalThis as any).settingsStore?.clientSettings ?? {};

/** Steam's wording with its blanks (%1$s, %2$s) filled, and its marks (<1>…</1>) taken out. */
export function said(token: string, english: string, ...blanks: string[]): string {
  return blanks.reduce((s, b, i) => s.split(`%${i + 1}$s`).join(b), steamText(token, english)).replace(/<\/?\d+>/g, "");
}
export const prop = (name: string, english: string, ...blanks: string[]) => said(`#AppProperties_${name}`, english, ...blanks);

const bySignature = (...methods: string[]) => lookup<any>(() => findExport(methods[0], (v) => methods.every((m) => typeof v?.[m] === "function")));
const compatService = bySignature("GetCompatTools", "SpecifyCompatTool");
const recordingService = bySignature("GetPerGameSettings", "SetPerGameSettings", "DeletePerGameSettings");
const privacyService = bySignature("ToggleAppPrivacy");

/** A game's details, told again each time they change. What's returned stops it. */
export function watchDetails(appid: number, got: (details: any) => void): () => void {
  try {
    const handle = client().Apps.RegisterForAppDetails(appid, got);
    return () => handle?.unregister?.();
  } catch (e) {
    console.warn("[DeckyXMB] game's details", e);
    return () => {};
  }
}

// ---- Compatibility

export interface CompatTools {
  tools: { name: string; display_name: string; is_active: boolean; is_legacy: boolean; is_incompatible: boolean }[];
  aliases: { alias: string; display_name: string }[];
  selected_tool_identifier: string;
  default_tool_identifier: string;
}

export async function compatTools(appid: number): Promise<CompatTools | null> {
  const service = compatService();
  if (!service) return null;
  const r: any = await service.GetCompatTools({ appid });
  if (!r?.BSuccess?.()) return null;
  const body = r.Body().toObject();
  return { ...body, tools: body.tools ?? [], aliases: body.aliases ?? [] };
}
export const setCompatTool = (appid: number, name: string) => compatService()?.SpecifyCompatTool({ appid, tool_name: name });
export const showsAllTools = () => !!clientSettings().compat_show_all_tools;

// ---- Maximum game resolution (Steam's list: those of the screen's shape first, the rest under More Options)

const SIZES =
  "5120x2880 3840x2160 2560x1440 1920x1080 1600x900 1280x720 1024x576 800x450 640x360 3840x2400 2560x1600 1920x1200 1600x1000 1280x800 1024x640 800x500 640x400 5120x2160 3840x1600 3440x1440 2560x1080 2160x900 1920x800 1680x720 1440x600 1280x540 7680x2160 6400x1800 5760x1620 5120x1440 3840x1080 2560x720 1600x1200 1400x1050 1024x768 800x600 640x480 2040x1080"
    .split(" ")
    .map((s) => s.split("x").map(Number) as [number, number]);

export interface Screen {
  native: [number, number];
  recommended?: [number, number];
}

export async function screenSize(): Promise<Screen> {
  try {
    const state: any = await (globalThis as any).SystemDisplayManagerStore?.GetState?.();
    const size = (s: any): [number, number] | undefined => (s?.width && s?.height ? [s.width, s.height] : undefined);
    const main = state?.displays?.find((d: any) => d.is_primary) ?? state?.displays?.find((d: any) => d.is_enabled);
    const native = size(state?.game_resolution_override_native) ?? size(main?.modes?.find((m: any) => m.id === main.current_mode_id));
    if (native) return { native, recommended: size(state?.game_resolution_override_default) };
  } catch (e) {
    console.warn("[DeckyXMB] screen's size", e);
  }
  return { native: [1280, 800] };
}

export function resolutions({ native, recommended }: Screen, current: string) {
  const [w, h] = native;
  const best = recommended ?? native;
  const text = (s: [number, number]) => `${s[0]}x${s[1]}`;
  const fits = SIZES.filter(
    ([x, y]) => (x === best[0] && y === best[1]) || (x === w && y === h) || (x <= w && y <= h && Math.abs(x / y - w / h) < 0.001),
  ).sort((a, b) => b[0] - a[0]);
  const global: string = clientSettings().gamescope_game_resolution_global ?? "Default";
  const globalSize = global === "Native" ? text(native) : global === "Default" || !global ? text(best) : global;
  const main = [
    { value: "Native", label: `${said("#Settings_Display_GameResolution_Native", "Native")} (${text(native)})` },
    { value: "Default", label: `${said("#Settings_Display_GameResolution_GlobalSetting", "Global Setting")} (${globalSize})` },
    ...fits.map((s) => ({ value: text(s), label: text(s) })),
  ];
  const more = SIZES.filter(([x, y]) => !fits.some(([a, b]) => a === x && b === y)).map((s) => ({ value: text(s), label: text(s) }));
  if (current && ![...main, ...more].some((o) => o.value === current)) main.push({ value: current, label: current });
  return { main, more };
}

// ---- Installed files

export interface Drive {
  nFolderIndex: number;
  strFolderPath: string;
  strUserLabel: string;
  nFreeSpace: number;
  bIsFixed: boolean;
  bIsMounted: boolean;
}

export async function drives(): Promise<Drive[]> {
  return (await client().InstallFolder.GetInstallFolders()) ?? [];
}
export const driveName = (d: Drive) => d.strUserLabel || (d.bIsFixed ? "Internal Drive" : "microSD Card");

export function gigabytes(n: number): string {
  return n >= 2 ** 30 ? `${(n / 2 ** 30).toFixed(2)} GB` : `${Math.max(n ? 0.01 : 0, n / 2 ** 20).toFixed(2)} MB`;
}

/** Steam's check of a game's files. `done` once it's finished; what's returned stops listening (the check goes on). */
export function verifyFiles(appid: number, done: () => void): () => void {
  const apps = client().Apps;
  let action: number | undefined;
  const handles = [
    apps.RegisterForGameActionStart?.((id: number, gameid: string, what: string) => {
      if (String(gameid) === String(appid) && /verify|validat/i.test(what)) action = id;
    }),
    apps.RegisterForGameActionEnd?.((id: number) => {
      if (id === action) done();
    }),
  ];
  apps.VerifyApp(appid);
  return () => handles.forEach((h) => h?.unregister?.());
}

/** Moves a game's files to another drive, told how far it's got; `done` with "" or what went wrong. */
export function moveGame(appid: number, to: number, progress: (share: number) => void, done: (failed: string) => void): () => void {
  const folders = client().InstallFolder;
  let over = false;
  const end = (failed: string) => {
    if (over) return;
    over = true;
    handle?.unregister?.();
    done(failed);
  };
  const handle = folders.RegisterForMoveContentProgress((p: any) => {
    if (p.appid !== appid) return;
    // (0: done; 20: still going)
    if (p.eError === 20) progress(p.flProgress);
    else end(p.eError === 0 ? "" : "The game couldn't be moved.");
  });
  Promise.resolve(folders.MoveInstallFolderForApp(appid, to)).catch(() => end("The game couldn't be moved."));
  return () => {
    if (!over) folders.CancelMove();
    end("The move was cancelled.");
  };
}

// ---- Game versions

/** A private version's code; its name if it unlocked one, else null. */
export async function betaCode(appid: number, code: string): Promise<string | null> {
  try {
    const r: any = await client().Apps.JoinAppContentBetaByPassword(appid, code);
    return r?.strName ?? "";
  } catch {
    return null;
  }
}

// ---- Controller (Steam Input)

const CONTROLLERS = [
  { id: "Xbox", label: "Xbox Controller", mask: 2 },
  { id: "PlayStation", label: "PlayStation", mask: 1 },
  { id: "NintendoSwitch", label: "Nintendo Switch", mask: 8 },
  { id: "Generic", label: "Generic Controller", mask: 4 },
  { id: "Steam", label: "Steam Controller", mask: 0 },
  { id: "Remote", label: "Remote Play", mask: 0 },
];

/** Each kind of controller and whether Steam Input is used for it, and why, as Steam's page says it. */
export function steamInputStatus(details: any): { name: string; state: string }[] {
  const s = clientSettings();
  const chosen = (s.controller_generic_support ? 4 : 0) + (s.controller_xbox_support ? 2 : 0) + (s.controller_ps_support === 1 || s.controller_ps_support === 2 ? 1 : 0) + (s.controller_switch_support ? 8 : 0);
  const own = details.eEnableThirdPartyControllerConfiguration;
  return CONTROLLERS.map(({ id, label, mask }) => {
    let on = true;
    let why = "";
    if (!mask) why = prop("SteamInput_ReasonRequired", ", always required");
    else if (own === 2 || own === 0) [on, why] = [own === 2, prop("SteamInput_ReasonGameOverride", ", per-game override")];
    else if (chosen & mask) why = prop("SteamInput_ReasonGeneralSetting", ", general setting");
    else if (details.eSteamInputControllerMask & mask) why = prop("SteamInput_ReasonDeveloperSetting", ", set by developer");
    else if (id !== "Generic") why = prop("SteamInput_ReasonDeckDefault", ", SteamOS Default");
    const state = why ? (on ? prop("SteamInput_Enabled", "Enabled") : prop("SteamInput_Disabled", "Disabled")) + why : "—";
    return { name: prop(`Controller_${id}`, label), state };
  });
}

// ---- Game recording

export interface Recording {
  mode: number; // 0 off, 1 in the background, 2 by hand
  enabled: boolean; // for this game
  minutes: string;
}

export async function recording(gameid: string): Promise<Recording> {
  const s = clientSettings();
  let enabled = true;
  let minutes: any = parseInt(s.gamerecording_background_max_keep, 10) || 120;
  try {
    const r: any = await recordingService()?.GetPerGameSettings({});
    const own = r?.GetEResult?.() === 1 ? r.Body().toObject().settings?.find((x: any) => String(x.gameid) === gameid) : null;
    if (own) [enabled, minutes] = [own.enabled, own.infinite ? "No limit" : (own.minutes ?? minutes)];
  } catch (e) {
    console.warn("[DeckyXMB] recording settings", e);
  }
  return { mode: s.gamerecording_background_mode ?? 0, enabled, minutes: typeof minutes === "number" ? `${minutes} minutes` : minutes };
}

/** Off for this game, or back to what every game has (as Steam's page does it). */
export async function setRecording(gameid: string, on: boolean): Promise<void> {
  const service = recordingService();
  if (on) await service?.DeletePerGameSettings({ gameid });
  else await service?.SetPerGameSettings({ game_settings: { gameid, enabled: false } });
}

// ---- Privacy, sort name

export const isHidden = (appid: number) => !!(globalThis as any).collectionStore?.BIsHidden?.(appid);
export const setHidden = (appid: number, hidden: boolean) => (globalThis as any).collectionStore.SetAppsAsHidden([appid], hidden);
export const isPrivate = (appid: number) => !!(globalThis as any).appStore?.BIsAppPrivate?.(appid);
export async function setPrivate(appids: number[], hide: boolean): Promise<boolean> {
  const service = privacyService();
  const reply = await callService(service, "ToggleAppPrivacy", { appids, private: hide });
  if (!reply) return false;
  const set = (globalThis as any).appStore?.m_setPrivateApps;
  appids.forEach((id) => (hide ? set?.add(id) : set?.delete(id)));
  return true;
}

export const sortName = (appid: number): string => (globalThis as any).appStore?.GetAppOverviewByAppID?.(appid)?.custom_sort_as_display ?? "";
export const setSortName = (appid: number, name: string) => (globalThis as any).appStore?.SetCustomSortAs?.(appid, name);

// ---- Artwork

export const ARTWORK = [
  { type: 0, label: "Capsule" },
  { type: 3, label: "Wide Capsule" },
  { type: 1, label: "Background" },
  { type: 2, label: "Logo" },
];

/** A picture picked from the Deck's files, made a game's artwork. False if none was picked. */
export async function chooseArtwork(appid: number, type: number): Promise<boolean> {
  let path: string;
  try {
    const picked = await openFilePicker(FileSelectionType.FILE, "/home/deck", true, true, undefined, ["png", "jpg", "jpeg"], false, false);
    path = picked.realpath ?? picked.path;
  } catch {
    return false; // (closed without one)
  }
  const data = await call<[string], string | null>("read_picture", path);
  if (!data) throw new Error("picture not read");
  await client().Apps.ClearCustomArtworkForApp(appid, type);
  await client().Apps.SetCustomArtworkForApp(appid, data, /\.png$/i.test(path) ? "png" : "jpg", type);
  return true;
}
export async function clearArtwork(appid: number): Promise<void> {
  for (const { type } of ARTWORK) await client().Apps.ClearCustomArtworkForApp(appid, type);
}
