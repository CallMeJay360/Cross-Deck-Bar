// Which of Steam's two faces is up. Decky loads plugins in desktop mode too, where the XMB has no place (its
// notification banners, sounds and so on would be on the desktop's Steam).
declare const SteamClient: any;

export const BIG_PICTURE = 4; // Steam's UI mode in Game Mode and Big Picture

/**
 * Runs `start` whenever Steam's in Big Picture, and what it returns as Steam leaves it; `stop()` ends both. Where Steam
 * can't say which it is, taken to be Big Picture.
 */
export function whileInBigPicture(start: () => () => void): { stop: () => void } {
  let undo: (() => void) | undefined;
  let stopped = false;
  let told = false; // (a change heard of: newer than the first answer)
  let watching: any;
  const set = (mode: unknown) => {
    if (stopped) return;
    if (mode === undefined || mode === BIG_PICTURE) undo ??= start();
    else {
      undo?.();
      undo = undefined;
    }
  };
  try {
    watching = SteamClient?.UI?.RegisterForUIModeChanged?.((mode: number) => {
      told = true;
      set(mode);
    });
  } catch (e) {
    console.warn("[DeckyXMB] UI mode not watched", e);
  }
  void Promise.resolve()
    .then(() => SteamClient?.UI?.GetUIMode?.())
    .catch(() => undefined)
    .then((mode) => told || set(mode))
    .catch((e) => console.warn("[DeckyXMB] not started", e));
  return {
    stop() {
      stopped = true;
      watching?.unregister?.();
      undo?.();
      undo = undefined;
    },
  };
}
