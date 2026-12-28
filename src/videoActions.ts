// A video's options (△): send, link and delete, using Steam's own boxes for its recordings as its Media page does.
// (Steam's parts aren't exported; each is found by what its code says: newer clients only, see webpack.ts.)
import { showContextMenu, showModal } from "@decky/ui";
import { call } from "@decky/api";
import { createElement } from "react";
import { canUpload, showChat, uploadToChat } from "./chat";
import { ChatPicker, need, part, sendFile } from "./shotActions";
import { getSettings } from "./settings";
import { clipService, fileFromPath, forgetVideo, refreshVideos, Video } from "./videos";

declare const SteamClient: any;

/** Longer than this (seconds), Steam won't send a recording to a phone or a chat, or make a link to it. */
export const CLIP_LIMIT_S = 60;
const LINK_MB = 30; // Steam's sizes: a link's or a chat's file, and a phone's
const PHONE_MB = 100;
// Steam's export sizes, best first: kbit/s, width, height, frames a second
const PRESETS = [[30000, 3840, 2160, 60], [24000, 3840, 2160, 30], [12000, 1920, 1080, 60], [8000, 1920, 1080, 30], [5000, 1280, 720, 30], [4000, 1280, 720, 30]];

const OtherDeviceDialog = part("#SendClip_Title", "zipResult:");
const PhoneDialog = part("onExportClipToFit:", "onShowCreateLink:");
const LinkDialog = part("#CreateLink_Title", "uploadInProgress:");
const PhoneFileDialog = part("#SendToPhone_", "onSendToPhone:", "minAppVersion:");
const zipClip = part(".ZipClip({clip_id:");
const exporter = part("browserContext:", "strFilePath:", "eConvertResult");
const upload = part("tempcloud/beginfileupload", "PopulateBeginFileUploadFormData");
const sendExport = part("StartFileExportToUpload(", "displayFilename:", "unAssociatedAppID:");

const chatContext = () => (globalThis as any).g_FriendsUIApp.GetDefaultBrowserContext();
const gameID = (appid: number, id: string) => ({ GetAppID: () => appid, ConvertTo64BitString: () => id });

/** A saved recording as Steam's share boxes take one. */
function asRequest(v: Video, name: string): any {
  const c = v.clip!;
  const size = Number(c.summary.file_size) || 0;
  return {
    nClipLengthSeconds: c.ms / 1000,
    gameID: gameID(c.appid, c.summary.game_id),
    bExistingClip: true,
    strSrcClipID: c.id,
    strSuggestedClipName: name,
    nEstimatedBitrateKbps: size && c.ms ? (size * 8) / (1024 * (c.ms / 1000)) : undefined,
    create: async () => ({ result: 1, clipSummary: c.summary }),
    cleanup: async () => {},
  };
}

/** Steam's export of it, made to fit under a size. */
function fitted(request: any, mb: number, win: Window) {
  const room = (mb * 1024 * 1024 * 8) / 1024 / request.nClipLengthSeconds;
  const preset = PRESETS.find(([kbps]) => kbps <= room);
  const settings =
    (request.nEstimatedBitrateKbps ?? 12000) <= room ? {} : preset && { bitrate_kbps: preset[0], width: preset[1], height: preset[2], frames_per_second: preset[3] };
  if (!settings) throw new Error("too long to fit");
  return need<any>(exporter)(request, { browserContext: { ownerWindow: win }, settings });
}

export async function sendToOtherDevice(v: Video, name: string) {
  const zip = need<any>(zipClip)(v.clip!.id); // (the box waits for it itself: it takes the promise, not the path)
  showModal(createElement(need(OtherDeviceDialog) as any, { handle: v.clip!.id, zipResult: zip, clipCreationRequest: asRequest(v, name) }));
}

export function sendClipToPhone(v: Video, name: string, win: Window) {
  const request = asRequest(v, name);
  showModal(createElement(need(PhoneDialog) as any, { clipCreationRequest: request, onExportClipToFit: fitted(request, PHONE_MB, win) }));
}

/** Steam's box with the link (and its QR code) as it uploads. */
export function createClipLink(v: Video, name: string, win: Window) {
  const request = asRequest(v, name);
  const uploadInProgress = need<any>(upload)({
    dataToUpload: fitted(request, LINK_MB, win),
    eBucket: 1,
    eMediaType: 1,
    gameID: request.gameID,
    clipLength: request.nClipLengthSeconds,
  });
  showModal(createElement(need(LinkDialog) as any, { clipCreationRequest: request, showConfirmation: () => {}, uploadInProgress }));
}

const readFile = (path: string, win: Window, anchor: EventTarget): Promise<File> => need<any>(fileFromPath)(path, { ownerWindow: win }, anchor);

/** A video file to your phone, by Steam's "Send to Phone" box. */
export async function sendFileToPhone(v: Video, win: Window, anchor: EventTarget) {
  const file = await readFile(v.file!.path, win, anchor);
  const onSendToPhone = async ({ performUpload }: any) =>
    performUpload({ dataToUpload: file, eBucket: 3, eMediaType: 1, strMachineName: await SteamClient.Auth.GetLocalHostname().catch(() => "") });
  showModal(createElement(need(PhoneFileDialog) as any, { onSendToPhone, minAppVersion: "3.9.1" }));
}

/** Steam's "All Chats" list. A friend's chat picked opens with the video ready to send. */
export function shareVideoToChat(v: Video, name: string, win: Window, anchor: EventTarget, failed: (e: unknown) => void) {
  const Picker = need(ChatPicker) as any;
  const onSendToChat = async (chat: any) => {
    try {
      const account: number | undefined = chat?.accountid_partner; // (a group chat has none: Steam's own way)
      if (account && canUpload()) {
        const send = async (from: EventTarget, window: Window, progress: (done: number) => void) => {
          if (v.clip) {
            const request = asRequest(v, name);
            const made = fitted(request, LINK_MB, window); // (a recording is made into a file first)
            await uploadToChat(account, (u) => u.StartFileExportToUpload(made, { displayFilename: name, info: { unAssociatedAppID: v.clip!.appid } }), progress);
          } else {
            const file = await readFile(v.file!.path, window, from);
            await uploadToChat(account, (u) => u.SetImageFileToUpload(file), progress);
          }
        };
        if (showChat(account, { kind: "video", preview: v.clip?.thumb ?? v.file?.thumb, name, send })) return;
      }
      if (v.clip) {
        const request = asRequest(v, name);
        need<any>(sendExport)(fitted(request, LINK_MB, win), chat, chatContext(), request.nClipLengthSeconds, request.gameID, name);
      } else need<any>(sendFile)(await readFile(v.file!.path, win, anchor), chat, chatContext(), 0);
    } catch (e) {
      failed(e);
    }
  };
  showContextMenu(createElement(Picker, { onSendToChat }), anchor);
}

/** Saves start..end of a video file as a new one beside it; the new file's name. */
export async function trimVideo(path: string, start: number, end: number): Promise<string> {
  const name = await call<[string, number, number, string[]], string | null>("trim_video", path, start, end, getSettings().videoFolders);
  if (!name) throw new Error("the cut couldn't be saved");
  await refreshVideos();
  return name;
}

/** Deletes a recording from Steam, or a file from the device. */
export async function deleteVideo(v: Video) {
  if (v.clip) {
    const r: any = await need<any>(clipService).DeleteClip({ clip_id: v.clip.id });
    if (r?.GetEResult?.() !== 1) throw new Error("Steam didn't delete it");
  } else if (!(await call<[string, string[]], boolean>("delete_video", v.file!.path, getSettings().videoFolders))) throw new Error("the file couldn't be deleted");
  forgetVideo(v.id);
}

