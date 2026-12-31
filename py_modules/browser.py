"""The installed web browsers (for TV/Video Services' web apps), and closing a web app that was left running."""
import configparser
import os
import shlex
import shutil
import signal
import time


def _ini(path: str):
    p = configparser.ConfigParser(interpolation=None, strict=False, delimiters=("=",))
    try:
        p.read(path, encoding="utf-8")
    except (OSError, UnicodeError, configparser.Error):
        pass
    return p


def _chosen(home: str):
    """The .desktop files set to open web pages, the one that counts first."""
    config = os.path.join(home, ".config")
    data = os.path.join(home, ".local", "share", "applications")
    lists = [os.path.join(config, "kde-mimeapps.list"), os.path.join(config, "mimeapps.list"), os.path.join(data, "mimeapps.list"),
             "/etc/xdg/mimeapps.list", "/usr/share/applications/kde-mimeapps.list", "/usr/share/applications/mimeapps.list"]
    for path in lists:
        ini = _ini(path)
        for key in ("x-scheme-handler/https", "x-scheme-handler/http", "text/html"):
            yield from ini.get("Default Applications", key, fallback="").split(";")
    # (where KDE keeps its own choice)
    yield _ini(os.path.join(config, "kdeglobals")).get("General", "BrowserApplication", fallback="")


def _places(home: str):
    return [os.path.join(home, ".local", "share", "applications"), os.path.join(home, ".local", "share", "flatpak", "exports", "share", "applications"),
            "/var/lib/flatpak/exports/share/applications", "/usr/local/share/applications", "/usr/share/applications"]


def command(line: str):
    """A .desktop file's Exec as the program and the arguments before a web address, or None."""
    try:
        words = shlex.split(line)
    except ValueError:
        return None
    # (where the file manager would put what's opened, and Flatpak's marks around it)
    words = [w for w in words if not (w.startswith("%") or w.startswith("@@") or w == "--file-forwarding")]
    if not words:
        return None
    program = words[0] if os.path.isabs(words[0]) else shutil.which(words[0])
    return (program, words[1:]) if program else None


def installed(home: str) -> dict:
    """{"browsers": [{"id", "name", "exe", "args"}], "default": an id, or "" if the system has none set}."""
    found = {}
    for place in _places(home):
        try:
            files = sorted(os.listdir(place))
        except OSError:
            continue
        for file in files:
            if not file.endswith(".desktop") or file in found:
                continue
            entry = _ini(os.path.join(place, file))
            get = lambda key: entry.get("Desktop Entry", key, fallback="")
            # (one that takes web addresses and calls itself a browser; hidden ones are helpers)
            if "x-scheme-handler/https" in get("MimeType") and "WebBrowser" in get("Categories"):
                run = command(get("Exec"))
                hidden = "true" in (get("NoDisplay").lower(), get("Hidden").lower())
                found[file] = None if hidden or not run else {"id": file, "name": get("Name"), "exe": run[0], "args": run[1]}
    browsers = sorted((b for b in found.values() if b and b["name"]), key=lambda b: b["name"].lower())
    ids = {b["id"] for b in browsers}
    default = next((e for e in (os.path.basename(c.strip()) for c in _chosen(home)) if e in ids), "")
    return {"browsers": browsers, "default": default}


def web_apps(uid: int, addresses, proc: str = "/proc"):
    """The processes of this user's that are a browser showing one of these addresses as a web app."""
    found = []
    try:
        entries = os.listdir(proc)
    except OSError:
        return found
    for entry in entries:
        if not entry.isdigit():
            continue
        path = os.path.join(proc, entry)
        try:
            if os.stat(path).st_uid != uid:
                continue
            with open(os.path.join(path, "cmdline"), "rb") as f:
                # (Chromium's browsers rewrite theirs as one line, spaces for the NULs; none of ours has a space)
                words = f.read().decode("utf-8", "replace").replace("\0", " ").split()
        except OSError:  # (gone meanwhile)
            continue
        # (--kiosk: how they were opened before their tabs were shown)
        if ("--new-window" in words or "--kiosk" in words) and any(a in words for a in addresses):
            found.append(int(entry))
    return found


# What starts the browser rather than being it: ending one of these takes the browser down with it, unsaved.
_WRAPPERS = {"bwrap", "flatpak", "flatpak-spawn", "reaper", "sh", "bash", "steam-launch-wrapper"}


def _wrapper(pid: int, proc: str = "/proc") -> bool:
    try:
        with open(os.path.join(proc, str(pid), "cmdline"), "rb") as f:
            return os.path.basename(f.read().split(b"\0")[0].decode("utf-8", "replace")) in _WRAPPERS
    except OSError:
        return False


def close_web_apps(home: str, addresses) -> int:
    """Ends any still running, asking first. A browser left open takes a new one's address and the new one quits."""
    uid = os.stat(home).st_uid
    first = web_apps(uid, addresses)
    # (with no browser among them to ask, there is nothing to wait for)
    asked = 8.0 if any(not _wrapper(pid) for pid in first) else 0.0
    for sig, wait in ((signal.SIGTERM, asked), (getattr(signal, "SIGKILL", signal.SIGTERM), 1.0)):
        for pid in web_apps(uid, addresses):
            if sig == signal.SIGTERM and _wrapper(pid):
                continue  # (the browser itself is asked: it saves and quits, with no crash warning next time)
            try:
                os.kill(pid, sig)
            except OSError:
                pass
        until = time.time() + wait
        while web_apps(uid, addresses) and time.time() < until:
            time.sleep(0.1)
    return len(first)


# Protected video (Netflix, Prime Video...) needs Widevine, which Firefox downloads itself, once DRM is turned on.
_FIREFOXES = ("firefox", "librewolf", "waterfox", "floorp", "zen")
_DRM = ('user_pref("media.eme.enabled", true);', 'user_pref("media.gmp-widevinecdm.enabled", true);')


def _profiles(home: str, browser_id: str):
    """The folders this Firefox keeps its settings in (none before it's first run)."""
    app = browser_id[: -len(".desktop")] if browser_id.endswith(".desktop") else browser_id
    flatpak = os.path.join(home, ".var", "app", app)
    roots = [flatpak] if os.path.isdir(flatpak) else [os.path.join(home, ".mozilla"), os.path.join(home, ".config", "mozilla")]
    for root in roots:
        for folder, inside, files in os.walk(root):
            if "prefs.js" in files:
                inside[:] = []
                yield folder
            elif folder[len(root) :].count(os.sep) >= 4:
                inside[:] = []
            else:
                inside[:] = [d for d in inside if d != "cache"]


def video_ready(home: str, browser_id: str) -> bool:
    """False if it's a Firefox that hasn't got Widevine yet. (Others bring their own, or it can't be told.)"""
    if not any(name in browser_id.lower() for name in _FIREFOXES):
        return True
    for profile in _profiles(home, browser_id):
        cdm = os.path.join(profile, "gmp-widevinecdm")
        for folder, _, files in os.walk(cdm):
            if "libwidevinecdm.so" in files:
                return True
    return False


def enable_video(home: str, browser_id: str) -> None:
    """Turns DRM on, so it fetches Widevine as it starts. Only while it's closed: it writes its settings as it quits."""
    for profile in _profiles(home, browser_id):
        path = os.path.join(profile, "prefs.js")
        try:
            with open(path, encoding="utf-8") as f:
                have = f.read()
            with open(path, "a", encoding="utf-8", newline="\n") as f:
                for line in _DRM:
                    if line not in have:
                        f.write(line + "\n")
        except (OSError, UnicodeError):
            pass


# Game Mode doesn't resize a Firefox window that asks to go full screen, so a video stays small: this has it
# fill the window it's in (already the size of the screen). user.js is read as Firefox starts, and never rewritten.
_FILL = 'user_pref("full-screen-api.ignore-widgets", true);'


def fill_video(home: str, browser_id: str) -> None:
    if not any(name in browser_id.lower() for name in _FIREFOXES):
        return
    for profile in _profiles(home, browser_id):
        path = os.path.join(profile, "user.js")
        try:
            have = ""
            if os.path.exists(path):
                with open(path, encoding="utf-8") as f:
                    have = f.read()
            if "full-screen-api.ignore-widgets" in have:
                continue  # (theirs, or already there)
            with open(path, "a", encoding="utf-8", newline="\n") as f:
                f.write(("\n" if have and not have.endswith("\n") else "") + _FILL + "\n")
        except (OSError, UnicodeError):
            pass
