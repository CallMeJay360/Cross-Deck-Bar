"""Apple Music in the Music column: Sidra (github.com/wimpysworld/sidra), a free app round music.apple.com, from its
author's own Flatpak source (it isn't on Flathub), or a program chosen instead. The XMB only installs it, says how to
start it (the XMB starts it as a non-Steam game, so it's on screen to sign in) and deletes it."""
import json
import shutil
import subprocess
import time

import spotify  # (how programs are run, and a chosen one's command)

APP = "world.wimpys.sidra"
SOURCE = f"https://flatpak.wimpys.world/{APP}.flatpakref"  # (signed: it brings its key; its runtime is Flathub's)

CONFIG = ""  # the file the chosen executable is kept in (main.py sets it)
_install = None


def _chosen() -> str:
    try:
        with open(CONFIG, encoding="utf-8") as f:
            return json.load(f).get("path", "")
    except (OSError, ValueError, AttributeError):
        return ""


def _installed():
    """"--user" or "--system" for Sidra's Flatpak, else None."""
    if not shutil.which("flatpak"):
        return None
    return next((w for w in ("--user", "--system") if spotify._run(["flatpak", "info", w, APP]).returncode == 0), None)


def state() -> dict:
    where = _installed()
    path = _chosen()
    cmd = None
    try:
        if path:
            cmd = spotify._runs(path)
    except (OSError, ValueError):
        path = ""
    if not cmd and where:
        cmd = [shutil.which("flatpak"), "run", APP]
    installing = bool(_install and _install.poll() is None)
    return {"installed": bool(cmd), "installing": installing, "removable": bool(where), "chosen": path if cmd else "",
            "failed": bool(_install and not installing and _install.returncode and not where), "command": cmd or []}


def install() -> bool:
    """For this user, so no password is needed."""
    global _install
    if _install and _install.poll() is None:
        return True
    if not shutil.which("flatpak"):
        return False
    script = f"flatpak remote-add --user --if-not-exists flathub {spotify.FLATHUB} && flatpak install --user -y --noninteractive --from {SOURCE}"
    _install = subprocess.Popen(["sh", "-c", script], env=spotify._env(), stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    return True


def choose(path: str) -> bool:
    """Start this instead of Sidra ("" goes back to Sidra)."""
    if path and not spotify._runs(path):
        return False
    with open(CONFIG, "w", encoding="utf-8") as f:
        json.dump({"path": path}, f)
    return True


def quit() -> bool:
    if shutil.which("flatpak"):
        spotify._run(["flatpak", "kill", APP])
        time.sleep(0.3)
    return True


def uninstall() -> bool:
    """Removes Sidra and its saved sign-in (a program you chose yourself is left alone)."""
    where = _installed()
    if not where:
        return False
    quit()
    return spotify._run(["flatpak", "uninstall", where, "--delete-data", "-y", "--noninteractive", APP], 120).returncode == 0
