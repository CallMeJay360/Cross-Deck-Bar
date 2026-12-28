// What's been copied, for the chat's Paste. Text goes on the device's clipboard, so it can be used elsewhere and text copied
// elsewhere can be pasted here. A picture or video copied in the XMB is remembered here: the device's clipboard only holds
// it as a file, which can't be read back or pasted into a chat.
export type Clip = { kind: "text"; text: string } | { kind: "picture" | "video"; url: string; appid: number };

let own: { clip: Clip; textThen: string } | null = null; // the last copied here, and the clipboard's text just after

/** The device clipboard's text; "" if there's none, or it can't be read. */
async function systemText(win: Window): Promise<string> {
  try {
    return (await Promise.race([win.navigator.clipboard.readText(), new Promise<string>((done) => setTimeout(() => done(""), 1000))])) ?? "";
  } catch {
    return "";
  }
}

export async function copyText(text: string, win: Window): Promise<void> {
  await win.navigator.clipboard?.writeText(text).catch(() => {});
  own = { clip: { kind: "text", text }, textThen: await systemText(win) };
}

export async function copyMedia(clip: Clip, win: Window): Promise<void> {
  own = { clip, textThen: await systemText(win) };
}

/** What Paste would paste: null if nothing's been copied. */
export async function readClipboard(win: Window): Promise<Clip | null> {
  const text = await systemText(win);
  if (own && (!text || text === own.textThen)) return own.clip;
  own = null; // (something else has been copied since)
  return text.trim() ? { kind: "text", text } : null;
}
