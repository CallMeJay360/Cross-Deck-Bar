// How long each kind of PS3 banner stays up (Settings > Notification Settings > PS3 Notification Timer). Steam's own times
// to begin with; only what's been changed is saved.
import { getSettings, updateSettings } from "./settings";

export interface BannerKind {
  id: string;
  label: string;
  types: number[]; // Steam's numbers for them
  standard: number; // Steam's own seconds; 0: they differ among themselves (the warnings: 15, and one 60)
}

const WARNINGS = "warnings";
const LONG_MS = 15000; // what Steam gives 15 s or more, voice chat apart, is taken for a system warning
const VOICE = 17;

export const BANNER_KINDS: BannerKind[] = [
  { id: "online", label: "Friend Online", types: [4], standard: 5 },
  { id: "ingame", label: "Friend Starts a Game", types: [3], standard: 5 },
  { id: "messages", label: "Messages", types: [8, 9], standard: 5 },
  { id: "trophies", label: "Trophies", types: [5], standard: 5 },
  { id: "downloads", label: "Downloads, Screenshots and Updates", types: [1, 7, 14], standard: 5 },
  { id: "voice", label: "Voice Chat Requests", types: [VOICE], standard: 15 },
  { id: WARNINGS, label: "System Warnings", types: [], standard: 0 },
];

/** The seconds to choose from: by 1, further for the warnings (one of which Steam leaves up for 60). */
export function bannerSecondsChoices(kind: BannerKind): { value: string; label: string }[] {
  const to = kind.id === WARNINGS ? 60 : 30;
  const all = Array.from({ length: to - 1 }, (_, i) => ({ value: String(i + 2), label: `${i + 2} seconds` }));
  return kind.standard ? all : [{ value: "0", label: "Standard (15 or 60)" }, ...all];
}

export const bannerSeconds = (kind: BannerKind): string => String(getSettings().bannerTimes[kind.id] ?? kind.standard);

export function setBannerSeconds(kind: BannerKind, value: string) {
  const times = { ...getSettings().bannerTimes };
  if (Number(value) === kind.standard) delete times[kind.id];
  else times[kind.id] = Number(value);
  updateSettings({ bannerTimes: times });
}

const STEAMS = Symbol("steams time");

/** Puts the chosen time on one of Steam's notifications about to be shown (Steam's own back, if it's Standard again). */
export function timeToast(toast: any) {
  if (!toast || typeof toast.nToastDurationMS !== "number") return;
  const steams: number = (toast[STEAMS] ??= toast.nToastDurationMS);
  const type = Number(toast.eType);
  const kind = BANNER_KINDS.find((k) => k.types.includes(type)) ?? (steams >= LONG_MS ? BANNER_KINDS.find((k) => k.id === WARNINGS) : undefined);
  const chosen = kind && getSettings().bannerTimes[kind.id];
  toast.nToastDurationMS = chosen ? chosen * 1000 : steams;
}
