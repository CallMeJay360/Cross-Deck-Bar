# Cross-Deck-Bar

A [Decky Loader](https://decky.xyz) plugin that replaces the Steam Deck home screen with a PS3-style **XrossMediaBar**.

Forked by [CallMeJay](https://github.com/CallMeJay360) from [DeckyXMB](https://github.com/Callum-Bell/DeckyXMB), originally created by **InsaneCallum**.

## A fully fledged upgrade: over 20 new features, changes and fixes and the list keeps growing. If you want to see the rest check the [Releases Page!](https://github.com/CallMeJay360/Cross-Deck-Bar/releases)

This isn't a small tweak. Cross-Deck-Bar takes DeckyXMB and builds a lot more on top of it:

- 💬 **A full chat inside the XMB**, with friends, invites, stickers, pictures and videos, plus **Join Game** straight from your friends list
- 🔔 **PS3-style notifications** and trophy banners, on the home screen and in games
- 🚀 **The PS3's game start splash and chime** when you launch a game, with your own text and sound
- 🎮 **A far more powerful Game column**: search, sorting, grouping, running and paused games, and delete
- 📸 **Screenshots and videos** you can view, share and delete without leaving the XMB
- 👥 **Multiple accounts**, Add Friend, Theme Shuffle, a battery icon and new icons
- 🛠️ **Fixes for animated PS3 themes** that played wrongly or looked washed out

[See everything that's new ↓](#what-this-fork-adds)

Category bar: **Users · Settings · Screenshots · Soundtracks · Video · Game · Network · Friends**.

## What this fork adds

### Games
- **Controller Settings** in a game's options menu, opens that game's controller layout directly, without going through Game Details. Press △ on a game.
- **Square Button sorts the Game column.** Each press moves to the next grouping, such as Steam and non-Steam games or A to Z letter folders.
- **Sort By and Group Content** in the options menu: Recently Played, A to Z or Z to A, in PS3-style folders. Press △ on a game in the Game column.
- **Search for Game** at the top of the Game column: results appear as you type on Steam's keyboard. Go up to the top of the Game column.
- **Running games** stay at the top of the column with a pulsing light. With [Pause Games](https://github.com/popsUlfr/SDH-PauseGames), a paused game shows a pause sign.
- **Delete** an installed Steam game from the XMB, with PS3-style confirmation and progress screens. Press △ on the game, then **Delete**.
- **Install from the XMB**: compatibility warnings, the drive to install to (with **Manage Storage**) and licence agreements, without Steam's pop-ups. Press △ on a game, then **Install**.
- **Demos and free trials** show in the Game column. There's also an optional **Demos** folder, off to begin with.
- **Restyled options menu**, closer to the PS3's, in your theme colour.

### Launching a game
- **PS3 splash and chime when you launch a game**, including when you join a friend's game.
- **Your own text and sound:** show "Steam Deck" or anything else, and use your own audio file. Leave the text empty to turn the splash off. Change these in **Settings > System Settings > Startup Text** and **Startup Sound** (△ on Startup Sound to play it, choose a file or go back to the built-in one).

### Notifications
- **PS3-style banners** at the top right replace Steam's pop-ups, on the home screen and in games. Prefer Steam's own pop-ups? Turn off **PS3 Notifications** in **Settings > Notification Settings**, or in Quick Access (…).
- **Trophy banners** with bronze, silver or gold cups. Only trophies make a sound unless you turn sounds on. Turn sounds on for other notifications with **Notification Sound**, in the same place.
- **Notifications folder** in Friends: accept or decline game invites and friend requests, and open unread messages. Find it in **Friends > Notifications**.

### Friends and chat
- **PS3-style chat inside the XMB**, with emoticons, stickers, pictures and videos. Find it in **Friends > Friends & Chat**.
- **Join Game from a friend's options menu**, with no invite needed. Press △ on a friend who's in a game you own and can join.
- **Open Chat** from a friend's options menu, and **Join Game** from an invite. Press △ on a friend for Open Chat.
- **Add Friend** with a friend code. Find it in **Friends > Friends & Chat > Add Friend**.
- **Copy and paste** text, pictures and videos. In a chat, press △ on a message to copy it; **Paste** is beside Reply.
- **Save chat pictures** to the Screenshots column, and delete them when you're done. Press ✕ on a picture, then △ for **Save Image**. To delete one, press △ on it in the Screenshots column.

### Screenshots and video
- **Screenshot options:** View, Share and Delete without leaving the XMB. Press △ or Start on a screenshot.
- **Square Button sorts screenshots:** By Game, Local Only or Uploaded to Steam. Use it in the Screenshots column.
- **Share to Chat** for screenshots and videos. Press △ on a screenshot or video, then **Share...**.
- **Video column:** your Steam recordings and video files, with View, Edit, Share and Delete, and extra folders if you want them. Add folders in **Settings > Video Settings**.

### Accounts, themes and looks
- **Multiple accounts** in the Users column: switch accounts or add one.
- **Theme Shuffle:** a different theme after a game, sleep, restart or desktop mode. Off to begin with; turn it on in **Settings > Theme Settings > Theme Shuffle**.
- **Animated themes fixed:** frame-sheet animations play properly (such as Assassin's Creed Revelations and Destiny), and Iron Man is no longer washed out.
- **Battery icon** beside the clock, with an optional percentage. Turn the percentage on in **Settings > System Settings > Battery Percentage**.
- **XMB controller symbols:** a slim, original-style set, now the default. Pick another set in **Settings > Controller Settings > Controller Symbols**.
- **New see-through icons.**

The full details are in [CHANGES.md](CHANGES.md).

## Also included, from the original DeckyXMB

- The animated wave, and support for your own PS3 themes (`.p3t` or `.pkg`), including dynamic themes.
- A PS3 Store-style Steam Store.
- Steam achievements shown as PS3 trophies.
- Soundtracks, Friends and PS3-style Settings.

## Install

1. Install Decky Loader. In Decky settings → General, turn on **Developer mode**.
2. Copy `Cross-Deck-Bar-x.y.z.zip` to the Deck, then go to Decky → Developer → **Install Plugin from ZIP**.

### Also new in looks

- **Black** and **Deep Purple** wave colours, in **Settings > Theme Settings > Colour**.
- **Colour Shuffle** (under Theme Shuffle): another colour after a game, waking, power on or desktop mode, or also every minute.
- Long highlighted descriptions scroll instead of running off the screen.

### Updating

In the XMB, go to **Settings > Cross-Deck-Bar Update** (under System Update), or use **Check for Update** at the bottom of the plugin's Quick Access (…) panel. It shows the release notes, downloads the new version and has Decky install it. From Settings, pressing ✕ on the release notes is your confirmation; from Quick Access, Decky asks you to confirm. You're also told once when a newer version is out. Version 1.0.0 has no updater, so install the first version that has it from the ZIP, as above.

> **When it checks for updates:** as Steam starts (power on, restart, account switch, and coming back from desktop mode), when you close a game, when you wake the Deck from sleep, and every few hours. You can also check yourself at any time.

Turning off "Enable" or uninstalling the plugin brings Steam's normal home back.

PS3 themes, packages and `.rap` files are not included. Use your own.

## Controls

| Steam Deck | PS3 | Action |
| --- | --- | --- |
| D-pad ◀ ▶ | | Switch category (in a folder, ◀ goes back) |
| D-pad ▲ ▼ | | Move through items |
| L1 / R1 | | Jump by letter in game folders, or 6 items elsewhere |
| A | ✕ | Open the item |
| B | ○ | Back |
| X | □ | Change grouping (Game, Screenshots, Video) or dismiss a notification |
| Y or ≡ | △ | Options |

## Your privacy

The plugin has no analytics, no ads and no server of its own. Your settings, themes and saved pictures stay on your device. Friends, chat, accounts and purchases go through the Steam client you're already signed in to.

To look for its own updates, the plugin asks [GitHub](https://github.com/CallMeJay360/Cross-Deck-Bar/releases) for this project's latest release: shortly after Steam starts (including a restart, an account switch or coming back from desktop mode), after a game closes, after waking from sleep, every few hours, and when you check yourself. Nothing about you or your Deck is put in the request, though GitHub sees your IP address, as any website does. An update is downloaded from GitHub only when you choose to install it. It doesn't check by itself while the Deck is offline, or with **Enable** off.

Two optional trophy features look things up elsewhere: DLC trophy groups send a game's Steam app ID to [Steam Hunters](https://steamhunters.com), and RetroAchievements uses your own account through Emuchievements.

## Build

```bash
npm install
npm run build      # → dist/index.js
npm run package    # → release/Cross-Deck-Bar-<version>.zip
npm run preview    # browser preview with a fake library at http://localhost:5178
```

## Credits

- **Original plugin:** [DeckyXMB](https://github.com/Callum-Bell/DeckyXMB) by [InsaneCallum](https://github.com/Callum-Bell). Go and check it out.
- **This fork:** CallMeJay.
- Start, Select and D-pad symbols: the Systematic set in [RetroArch's assets](https://github.com/libretro/retroarch-assets) (CC BY 4.0).
- DualShock symbols: [Button Prompts Galore](https://github.com/Callum-Bell/sdh-controller-prompts) (ZeusOfTheCrows and InsaneCallum, CC0).
- DLC trophy groups: [Steam Hunters](https://steamhunters.com), found through BossSloth's [SteamHunter plugin](https://github.com/BossSloth/SteamHunter-plugin).
- Home-route patch, Steam store access and native menu lookup adapted from [Spindeck](https://github.com/justinca92/spindeck) (BSD-3-Clause).
- The game launch chime is the PlayStation 3's game start sound, property of Sony Interactive Entertainment. This free fan project isn't affiliated with or endorsed by Sony.

See `LICENSE` and `NOTICE` for licenses.

> [!NOTE]
> **AI disclosure:** this project, including this fork, was built with heavy use of AI. The fork's changes were made with help from Claude.
