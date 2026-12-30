# A Steam account's level progress, as its public badges page on steamcommunity.com says it: Steam's client has the level
# of others but not their XP. No sign-in, so only public profiles give it.
import re
import ssl
import urllib.request

HEADERS = {"User-Agent": "Cross-Deck-Bar"}


def _context():
    try:
        import certifi

        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        return ssl.create_default_context()


def progress(steamid: str) -> dict:
    """{"level", "percent"} of the way to the next level; {} if the page doesn't say (private). Raises if it can't be read."""
    if not steamid.isdigit():
        return {}
    url = f"https://steamcommunity.com/profiles/{steamid}/badges?l=english"
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=20, context=_context()) as r:
        page = r.read().decode("utf-8", "replace")
    percent = re.search(r'profile_xp_block_remaining_bar_progress"\s+style="width:\s*(\d+)%', page)
    level = re.search(r'friendPlayerLevelNum">(\d+)<', page)
    if not percent or not level:
        # (a private profile's page says so; anything else unexpected is an error, to be asked again)
        if "profile_private_info" in page:
            return {}
        raise ValueError("badges page not as expected")
    return {"level": int(level.group(1)), "percent": int(percent.group(1))}
