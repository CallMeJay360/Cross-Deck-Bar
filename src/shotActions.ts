// A screenshot's options (△): copy, save, send and delete, using Steam's own parts and dialogs as its Media page does.
// Steam's parts aren't exported; each is found by what its code says (newer clients only: see webpack.ts).
import { showContextMenu, showModal } from "@decky/ui";
import { createElement } from "react";
import { canUpload, showChat, uploadToChat } from "./chat";
import { forgetScreenshot, Shot } from "./screenshots";
import { codeOf, findValue, lookup } from "./webpack";

declare const SteamClient: any;

export const part = (...needles: string[]) => lookup<any>(() => findValue((v) => needles.every((n) => codeOf(v).includes(n))));
export const short = (max: number, ...needles: string[]) =>
  lookup<any>(() => findValue((v) => codeOf(v).length < max && needles.every((n) => codeOf(v).includes(n))));

const UploadDialog = part("screenshot_defaultprivacy", "strCaption:``", "screenshot:n}=e");
const PhoneDialog = part("onSendToPhone:", "eBucket:3", "screenshot");
export const ChatPicker = part("#ExportClip_AllChats_SearchPlaceholder");
const fileFromPath = part("SetPendingFilePath", "valvefile");
export const sendFile = short(120, ".SetFileToUpload(", "unAssociatedAppID:");
const sendLink = short(70, ".SendChatMessage(");
const copyShot = part("CopyFilesToClipboard", "Failed to write remote screenshot");
const downloadShot = part("Cannot download non-remote screenshot");
const deleteUploaded = part("Failed to delete remote screenshot with result");

/** A screenshot as Steam's own parts take it. */
function asSteam(s: Shot): any {
  const local = s.cloud ? undefined : s.raw;
  return {
    id: local ? `${local.strGameID}_${local.hHandle}` : s.raw.publishedfileid,
    strGameID: local?.strGameID ?? String(s.appid),
    strUrl: local?.strUrl ?? s.url,
    rtCreated: s.created,
    bUploaded: s.uploaded,
    local,
    remote: s.cloud ? { ...s.raw, image_url: s.url } : undefined,
  };
}

export function need<T>(found: () => T | null): T {
  const it = found();
  if (!it) throw new Error("not in this version of Steam");
  return it;
}

const localPath = (s: Shot): Promise<string> => SteamClient.Screenshots.GetLocalScreenshotPath(s.raw.strGameID, s.raw.hHandle);

/** Steam's "Share on Steam" box (caption, visibility, spoiler, cloud space). Only for one not uploaded yet. */
export function shareOnSteam(s: Shot) {
  showModal(createElement(need(UploadDialog) as any, { screenshot: asSteam(s) }));
}

/** Steam's "Send to Phone" box. Only for one on this device (Steam sends the file). */
export function sendToPhone(s: Shot) {
  showModal(createElement(need(PhoneDialog) as any, { screenshot: asSteam(s) }));
}

export async function copyToClipboard(s: Shot) {
  if (!(await need<any>(copyShot)(asSteam(s)))) throw new Error("Steam couldn't copy it");
}

/** Asks where (Steam's file box) and saves it there. False if the box was closed without choosing. */
export async function saveImage(s: Shot, win: any): Promise<boolean> {
  const from: string = s.cloud ? String(s.raw.filename ?? "") : await localPath(s);
  const file = from.split(/[\\/]/).pop() || "screenshot.jpg";
  const ext = file.includes(".") ? file.split(".").pop()! : "jpg";
  const name = s.cloud ? file.replace(/\.[^.]*$/, "") : `${s.raw.strGameID}_${s.raw.hHandle}`;
  const system = win?.SteamClient?.System?.OpenFileDialog ? win.SteamClient.System : SteamClient.System;
  const to = await system
    .OpenFileDialog({
      strTitle: "Save Image",
      bSaveMode: true,
      strInitialFile: `${name}.${ext}`,
      rgFilters: [{ rFilePatterns: [`*.${ext}`], strFileTypeName: `*.${ext}`, bUseAsDefault: true }],
    })
    .catch(() => undefined);
  if (!to) return false;
  const ok = s.cloud ? await need<any>(downloadShot)(asSteam(s), to) : await SteamClient.System.CopyFile(from, to);
  if (ok === false) throw new Error("Steam couldn't write the file");
  return true;
}

/** Steam's "All Chats" list, with its search by name. A friend's chat picked opens with the screenshot ready to send. */
export function shareToChat(s: Shot, win: Window, anchor: EventTarget, failed: (e: unknown) => void) {
  const Picker = need(ChatPicker) as any;
  const onSendToChat = async (chat: any) => {
    try {
      const context = (globalThis as any).g_FriendsUIApp.GetDefaultBrowserContext();
      const account: number | undefined = chat?.accountid_partner; // (a group chat has none: Steam's own way)
      if (account && (s.cloud || canUpload())) {
        const send = async (from: EventTarget, window: Window, progress: (done: number) => void) => {
          if (s.cloud) return void (await need<any>(sendLink)(s.url, chat, context));
          const file = await need<any>(fileFromPath)(await localPath(s), { ownerWindow: window }, from);
          await uploadToChat(account, (u) => u.SetImageFileToUpload(file, { info: { unAssociatedAppID: s.appid } }), progress);
        };
        if (showChat(account, { kind: "picture", preview: s.url, name: "Screenshot", send })) return;
      }
      if (s.cloud) return void need<any>(sendLink)(s.url, chat, context);
      const file = await need<any>(fileFromPath)(await localPath(s), { ownerWindow: win }, anchor);
      need<any>(sendFile)(file, chat, context, s.appid);
    } catch (e) {
      failed(e);
    }
  };
  showContextMenu(createElement(Picker, { onSendToChat }), anchor);
}

/** Deletes it: the copy on this device (an uploaded one stays on your profile), or one that's only on your profile. */
export async function deleteScreenshot(s: Shot) {
  if (s.cloud) {
    const transport = (globalThis as any).App?.m_cm?.m_ServiceTransport;
    const left = await need<any>(deleteUploaded)(transport, [asSteam(s)]);
    if (left.length) throw new Error("Steam didn't delete it");
  } else {
    const r = await SteamClient.Screenshots.DeleteLocalScreenshots([{ gameID: s.raw.strGameID, rgHandles: [s.raw.hHandle] }]);
    if (!r?.bSuccess) throw new Error("Steam didn't delete it");
  }
  forgetScreenshot(s.id);
}
