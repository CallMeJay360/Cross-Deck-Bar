# What's new in Cross-Deck-Bar

On top of [DeckyXMB](https://github.com/Callum-Bell/DeckyXMB) 1.1.0 by InsaneCallum. By CallMeJay, made with help from Claude.

## Additions

### Video column
- Lists your saved Steam recordings and the video files in your Videos folder, newest first, with thumbnails.
- **Settings > Video Settings**: add more folders to scan (and remove them again with △).
- A Steam recording plays in Steam's own player. A video file plays full screen: ✕ pauses, ◀ ▶ skip ten seconds, ○ closes.
- **□** or △ > **Group Content**: All, By Album (Steam Clips and each scanned folder) or By Game.
- **△** on a video: **View**, **Edit**, **Share...** and **Delete**.
- Edit: a recording opens Steam's own page for it. A video file can be cut (□ start, △ end, ▲ save) into a new copy; the original stays.
- Share a recording: Send to Other Device, Send to Phone, Create QR Link, Share to Chat. Over 60 seconds, only Send to Other Device is available. A video file has Send to Phone and Share to Chat.

### Game options menu
- **Controller Settings**, with the solid white PS3 controller icon.
- **Delete** for installed Steam games (not for non-Steam games or a running game).
- **Sort By**: Recently Played, A to Z, Z to A.
- **Group Content**: All, By Album (Steam Games and Non-Steam Games), A to Z and Z to A (letter folders).

### Deleting a game
- PS3-style confirmation screen with the game's picture, name and size, starting on **No**.
- Progress screen ending in "Game deleted." and ○ to go back. Steam doesn't report delete progress, so the percentage is an estimate.
- The deleted game leaves the Game column and can still be found in All Games.

### Game column
- **□** steps through the groupings, with a label coming down from the top and a △ : Options reminder.
- PS3-style folders showing the first game's art and how many titles are inside.

### Screenshots column
- **□** steps through By Game, Local Only (not uploaded) and Uploaded to Steam, with the camera label coming down from the top.
- **△** on a game's folder: **Group Content**, with the same three choices.

### Screenshot options
- **△** or Start on a screenshot: **View**, **Share...** and **Delete**.
- Share: Share on Steam (not for ones already uploaded), Copy to Clipboard, Save Image, Send to Phone (only for ones on the device) and Share to Chat, using Steam's own boxes.
- Delete asks first, starting on **No**. It removes the copy on the device and keeps an uploaded one on your profile; one that's only on your profile is deleted from there.

### Controller symbols
- New **XMB** option (Settings → Controller Settings → Controller Symbols): thin white ✕ ○ □ △, plus Start, Select and D-pad, also used on the trophy and Store screens.
- Start, Select and D-pad images are from RetroArch's Systematic set ([retroarch-assets](https://github.com/libretro/retroarch-assets), CC BY 4.0).

## Changes

### Menus
- Game options restyled like the PS3's: no icons, rows close together, in your theme colour.
- New order: Move Category, Sort By, Group Content, then Play (or Install / Update), Controller Settings, Trophies, Game Details, Game Properties, Delete. Quit Game still shows while a game is running.
- Sort By and Group Content open a second panel of choices, and every icon in the column becomes the same size while they're selected.
- The All Games △ menu is now a compact list: Favorites, Locally Installed Games and Collections, each with On or Off.

### Icons
- New PS3-style Settings icons, and the icons across the top redone to match.
- Semi-transparent with a soft bright edge.

### Name and About
- Renamed to **Cross-Deck-Bar**.
- About reads "Forked by CallMeJay, originally created by InsaneCallum".
- Removed the Patreon button and the "Opens in Steam's browser." text.

## Fixes
- Friends icon: both faces have both eyes again (the original shape, see-through like the others).
- Browser preview (for development): your settings are now kept when the trophy page reloads.
