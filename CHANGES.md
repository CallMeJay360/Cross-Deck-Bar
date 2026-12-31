# What's new in Cross-Deck-Bar

On top of [DeckyXMB](https://github.com/Callum-Bell/DeckyXMB) 1.1.0 by InsaneCallum. By CallMeJay, made with help from Claude.

## 1.1.0

- A new **TV/Video Services** column: streaming and video services (Netflix, Prime Video, YouTube, Twitch, Kick and more) in the XMB. **These are web apps**: each one is the service's website opened in a browser you have installed, not the service's own app. **My Channels** adds them, you choose the browser for each, and they can be quit and resumed from the XMB.
  - You need a browser installed first (add one from Discover in Desktop Mode). Firefox, Chrome, Brave and Opera GX are the ones found so far in testing. Services with protected video, such as Netflix and Prime Video, also need it to play DRM video.
  - **Not every service has been tested.** I've tried Netflix, Prime Video, Twitch and Kick; the others may not work properly. Prime Video's **Join** button may freeze.
- **Theme Settings > Wave Glow Quality**: how finely the original wave's glow is drawn. **Medium** (to start with) is finer than before, **High** finer still, and **Native** matches the wave's resolution (the most performance and battery). **Low** is as before.
- A new **Steam Network** column, between **Network** and **Friends**. **Account Management** holds **View My Profile**, **Account Details**, **Redeem Codes** and **Privacy Settings**, and **Trophy Collection**, **Steam Store** and **Shopping Cart** have moved there from **Network**, which keeps **Download Management**.
- **Steam Network > What's New** shows Steam's own news as you highlight it: the sale banner, the news of your games, and what's trending among your friends. **✕** goes into the tiles, **✕** on a story opens it to read (**▲▼** scrolls), and **○** goes back, as does **◀** where there is nothing further to the left. The banner opens Special Offers and a trending game its page, both in the XMB's Store, and **○** brings you back to the tile you were on. Stories grow out of their tiles and go back into them, and the screen eases through to the Store and back.
- With the original wave, the white icons take on its colour (**Theme Settings > Icon Color Intensity**, 0 to 5). Folders stay white, and are drawn as the PS3's, and are see-through glass with a rim lit from the top left, as on the PS3.
- Icons no longer glow when selected. **Theme Settings > Icon Glow Size** has **Off** (the default), **Standard** and **Brighter**.
- **Friends** has **Players Met** and **Block List**; **Add a Friend** is in the column, above Notifications.
- The background blurs behind anything you open: folders and submenus, What's New, and TV/Video Services.
- **Screenshots**' folders look like the Game column's, each with its picture inside.
- **Theme Settings > Resolution of Original Wave**: draw the original wave sharper, at the sizes your screen has, from 720p (800p on a 16:10 screen) up to its own. It starts on the lowest. Higher costs more performance, and more battery on a handheld.
- **Settings > System Settings > Startup Style**: **Alternative** is a second way for a game to start, the PS3's wave turning red behind your **Startup Text**, with its own sound and the clock going round at the top. **Classic**, the black screen, stays as it was. An empty Startup Text still turns both off.
- Every side menu is now the PS3's slim one, with no large icons. Things you switch on and off have a small square instead of a tick: hollow while off, filled while on.
- **Users** is laid out as on the PS3: Turn Off System at the top, then Restart, Suspend, Switch to Desktop and your accounts. It starts on the account that's signed in, marked with a diamond, and stays where you leave it until a game starts or closes.
- Cleaner icons all over the XMB, from the PS3's own set, and a new Steam logo. Switch to Desktop, Suspend and the shopping cart have new ones to match.
- The parts behind **Spotify** and **Apple Music** load only once you open **Music**, not as your Steam Deck starts.

**Good to know**
- Don't switch between Desktop and Game Mode in quick succession. Decky's failsafe can switch Decky off (restart to get it back), and SteamOS can reset Steam: a black screen, language and time zone setup, then an update. Stay in Game Mode for over a minute before switching out.
- You may see Steam's screen for a moment before the XMB appears. In our testing it showed once right after Steam had reset itself, and not clearly in the later runs.
- For 1.0.9 we reinstalled SteamOS and added plugins and themes back one at a time: nothing broke or made it worse. (Tested on a Legion Go, not a Steam Deck.)

## 1.0.9

- **Apple Music** is in **Music**, under Spotify. **✕** asks before installing **Sidra**, a free app from outside the Discover store, then shows its sign-in on the XMB: email address, password and verification code, typed into Apple's own page in Sidra, which stays out of sight. Signed in, your playlists and albums are folders, and songs play with the XMB's own player. A song Apple Music doesn't offer is dimmed. **△** on it has **Close**, **Choose Executable** (a program of your own) and **Delete**. It needs an Apple Music subscription.
- When Decky updates, reloads or removes the plugin, **Spotify** and **Apple Music** are closed with it. An update could hang on this; that's fixed, but if it happens again, restart your Steam Deck.
- **Spotify** and **Apple Music** say under their names whether each is running.
- **Settings > Music Settings > Spotify and Apple Music Controls** (on) can be turned off, so selecting one of their songs doesn't open the control panel.

## 1.0.8

- **Spotify** is in **Music**, above your folders. **✕** offers to install it from the Discover store if you don't have it (then starts it), shows its sign-in QR code to scan with your phone, or opens Liked Songs, your playlists and albums; songs play with the XMB's own player while Spotify stays out of sight. It closes, and your own music stops, when you turn the plugin off, switch account, or go to Desktop Mode, and makes room, as your own music does, for a video or when you ring someone (**Video Music Volume Control**). **△** on it has **Close** (while it's running; **△** on the player, or **□** on its control panel, does the same), **Choose Executable** (a program or desktop shortcut of your own) and **Delete** (which also signs you out), and you can sort and group your music from it (**△** or **□**).
- Coming back from Desktop Mode gets to the XMB sooner: Steam's home gives way to a brief black screen, without the Library showing in between.
- **Screenshots > Group Content** has **All**: every picture, with no folders.
- The **Soundtracks** column is now **Music**.
- While a song plays, its artist, album and title are at the top of **Music**, by the PS3's broken ring. ✕ on it, or on a song in a folder or soundtrack, opens a small control panel: previous, next, pause, stop, repeat, shuffle and volume, with how far into the song you are. The pause button shows ▶ while the song plays and ❚❚ while it is paused. Over a song, the rest of the list hides while the panel is up. **L1** and **R1** skip while it's open, ○ puts it away. **□** on the control panel closes the player. **✕** on the speaker opens the volume, 0 to 10 (it starts at 5), changed with ◀ ▶. A video pauses the music, and so does ringing someone on a Steam or Discord call, unless **Video Music Volume Control** (below) is set to lower it. The control panel is drawn as the PS3's: glossy buttons, the time, and a lime bar that fills as the song plays.
- **Settings > Music Settings > Video Music Volume Control**: **Videos**, **Discord Calls** and **Steam Calls** each choose **Pause Music** or **Lower to 5**, **4**, **3**, **2** or **1**. Music already quieter than that is left as it is. A call lowers it as it starts, answered or not, and leaves it there after you hang up: turn it up again yourself. After a video the volume comes back.
- **Settings > Music Settings**: the **Music** folder is always searched for songs, and **Add Folder** adds others. Songs can be MP3, OGG, M4A, FLAC or WAV.
- Your own songs are in **Music**: an album for each, by its album tag or the folder they're in (**Unknown** for those with neither), saying how many tracks it has and how long they play. A folder with a song that has cover art shows that cover in it. Your Steam soundtracks are together in a **Steam Soundtracks** folder.
- △ on a music folder, as on the PS3: **Sort By** (Artist Name, Album Name) and **Group Content** (By Album, By Artist, By Genre, By Track, By Release Year, All; □ goes through them) above **Play**, **Delete** and **Information**. △ on a song: **Delete Multiple** above **Play**, **Delete** and **Information**.
- **Information** is the PS3's page. A song shows its track, album, artist, genre, release, disc and track numbers, size, length, codec, sampling frequency, last played and times played; ✕ changes the first seven. A folder shows its album, artist, tracks, size and length; changing the album of a folder renames it. A selected song shows its cover large (a grey note if it has none), with the artist and album, title and length, as on the PS3.
- Music keeps playing when you start a game. Open the XMB to pause or stop it.
- The PS3's spinning orb marks the running game (in place of the blue dot) and the playing song, with the folders it's in.
- **Wallpaper Engine backgrounds:** Video and Web wallpapers downloaded through Steam are listed in **Theme Settings > Theme**, and take the theme's place. **Wallpaper Engine Settings**, under Install, switches either kind off or picks which to list. **Theme Shuffle** picks from the listed wallpapers too. Scene wallpapers can't be shown. They may affect performance and battery life.
- With a side panel open, the description under the selected item is hidden, so it no longer runs into the panel.
- The **Friends** list is more like the PS3's:
  - Your entry has the PlayStation Plus mark and a small silver diamond beside it; friends at Steam level 30 or higher have the mark. The mark is in the status bar too. Their messages' envelope sits under it.
  - △ on a profile makes its card and picture grow, leaving only the others' pictures behind it.
  - The selected card is shorter and taller, and has your or your friend's **Steam level** by a trophy star at the top right. **Settings > System Settings > Friend Card** shows the art of the game being played there instead.
  - An offline friend has a red dot with a white ✕ and **Last Sign-In**, when Steam says how long it's been.
  - A friend who has sent you a message or an invite you haven't read has a mail mark left of their picture, with how many on the selected one. With Steamcord, Discord friends have it too, for messages that have come while Cross-Deck-Bar is running.
- **Profile cards** are more like the PS3's:
  - Your colour, or your friend's, on the top and around the edge, greys inside, and a new level star.
  - How far the level is to the next, as a bar with a percentage, for public profiles.
  - **R1** and **L1** slide smoothly to a second page: **Platinum**, **Gold**, **Silver** and **Bronze** trophies, by the same rarity as the trophy page; a platinum is a game with every achievement.
  - A friend's has **Message**, **Trophies** and **Call** buttons under it.
  - In **Network > Trophy Collection**, △ on a game has **Compare with Friends**: pick a friend who has it. The percentages dim while the menu is open.
  - **Trophies** compares yours with theirs: the games you both own, then each game's trophies side by side, with the dates for friends whose profile is public.
  - The level bar and the trophy counts are saved, and read again after 12 hours when you open the profile.
  - **Settings > System Settings > Profile Background** turns the animated background off.
- **Create Collection** in the Collections folder makes a new collection in Steam.
- The **Collections** folder is on to start with. Switched off (△ on All Games), it stays off.
- △ on a game has **Collection Settings**: tick the collections it belongs in, untick to take it out. Saved as you tick.
- **Search for Game** is now **Search** (at the top of the **Game** column), and it finds more than games:
  - **□** switches between **All**, **Games**, **Software** and **Tools**. The box says which you're in, and what's listed changes with it, keeping what you've typed.
  - It opens with the keyboard down: press ✕ on the box to type. ○ puts the keyboard away, and up from the first result goes back to the box.
  - ✕ on a result opens its options, to play or install it.
- The menu for the Steam button held has **Suspend System** under **Turn Off the System**, over the XMB and over a game. It asks first, then puts the system to sleep.
- Quitting a game from the XMB, starting or already playing, goes to black, then the XMB comes back as a PS3's does: the background first, then the categories and clock, then the column sliding down. The game's own artwork waits a few seconds, the theme seen first.
- The XMB opened over a game (or while one is still coming) comes in as a PS3's does: the menu settles in from a little larger, the clock just after.
- In Game Mode, a game that takes a while to show its window no longer shows Steam's loading logo and bottom bar after the XMB: the screen stays black till the game is in, with the clock turning in the corner if it's more than a few seconds. The same goes for the gap after Ubisoft Connect closes. Hold ○ to give the launch up, or press the Steam button for the XMB while it loads: it stays on top, the launcher and game seen behind it as their windows come, till you press it again. A tap of ○ no longer quits the game by way of Steam's hidden loading page.
- In Game Mode, a first-time installer that waits for input (the EA app's, say) is no longer left hidden behind the XMB: after a few seconds it's brought forward.
- A game with more than one window (a launcher and the game, say): ✕ on it in the XMB over it lists them, the one on screen first, to switch to another.
- **Collections**: switched on, the Game column has one **Collections** folder, not a row per collection. Inside, **Collection Settings** sets which of them get a folder of their own, with a game's art in it, under Group Content > By Album. Those stay with the Collections folder switched off. △ on one has **Open**, **Rename**, **Hide** and **Delete** (rename and delete change the collection in Steam), and □ groups what's in it.
- **Game Settings**: △ on a game has it, under Trophies: Steam's Properties for the game as a PS3 page. Its categories are on the left, their settings on the right, and choices come up in the XMB's side panel: General (overlay, language, maximum resolution, Steam Cloud, launch options), Compatibility, Updates, Installed Files, Game Versions & Betas, Controller, DLC, Game Recording, Privacy and Customization. A non-Steam game has Shortcut (name, target, start in, launch options), Compatibility, Controller, Game Recording and Customization. Game Properties (Steam's own menu) and Game Details are under it.
- **Change Artwork** on △, under Game Settings, opens SteamGridDB's page for the game or app. It needs the SteamGridDB plugin from Decky: without it, you hear the error sound and are told to install it.
- Theme Settings: Icon Glow Size. Brighter makes the glow round a selected picture reach into its corners.
- Fixed: the dark shadow behind menu text was cut flat on the left, where the text starts. It's rounded all the way now, in the side menus, the columns and other lists.
- Tip: with **XMB in games** on, the Steam button in a game is the XMB's. For Steam's own menu there, open Quick Access first (the **⋯** button), then press the Steam button.
- Fixed: a message or other notification just after starting a game could black out the screen.

## 1.0.7

### Game folders

- △ on **All Games**, **Favorites**, **Installed**, **Demos** or a collection now has **Sort By** and **Group Content** for what's in that folder, remembered for each one. They're still by name till you choose.
- □ in the Game column (and the Friends column) leaves you on what you were on as it regroups.
- With Steamcord, △ on your own name in the Friends column has Sort By and Group By too.

### Over a game

- Over a game, Steam's button bar no longer shows along the bottom for a second as the XMB opens.
- Over a game, opening the XMB no longer sounds like a double click.
- **Open Game XMB on Last Location** in System Settings (off to start with): over a game, the XMB opens where you left it, out of any folder or menu, instead of on the game.
- Over a game, a Steam button press reported twice (seen with Remote Play Together) no longer opens the XMB and shuts it at once.

### Party Chat
- △ on a Steam friend, over a game: **Remote Play Together** and **Invite to Game**, each only where the game has it. Choosing one asks first, calls them into the voice chat and sends the invitation.
- **Discord friends** in the Friends column (with Steamcord), mixed in with Steam's and marked with Discord's icon; ✕ opens your chat with them in Steamcord's small chat window. △ on a friend has **Group By** (all friends, Steam first, Discord first, Steam only, Discord only; □ goes through them too) and **Sort By** (standard, A to Z, Z to A, and on Discord only, Recents, which is kept just for it).
- **Call** on △ for Steam and Discord friends, asking first. A Steam call opens Party Chat's voice chat; a Discord call brings up Steamcord's view of it over the XMB, and ○ closes that. While a call's on, **Party Chat** has the orb a running game has. While you're on one, △ on that friend has **Leave Call**.
- **Party Chat** in the Friends column, under Notifications. **Steam Call** opens a Voice Chat screen: invite a friend to call them (it asks first), mute with □, choose your friend to mute them or (if you started the call) kick them, see when they've muted their microphone, set the microphone and speaker levels, invite them to Remote Play Together or to your game (dimmed when the game can't), and leave.
- **Discord Call** (with Steamcord) lists your recent Discord chats (□ sorts: Recent, A to Z, Z to A), asks before ringing the one you pick, and opens Steamcord's call screen.
- A call that's on (or a Steam voice chat you've opened and not left, alone or not) is marked **Active** in Party Chat, and △ on Party Chat leaves it, as does **Leave Call**, listed at the top of Party Chat only while a call is on.

### Steamcord (Discord in Game Mode)
These appear only with the [Steamcord](https://github.com/Necrosiak/Steamcord) plugin installed.
- It says **Active** or **Disabled** under its name in Friends. △ on it turns Discord off or on, and ✕ while it's off turns it on and opens it. Your Discord friends are left out of the list while it's off.
- After turning Discord on, Steamcord opens once Discord has started, so it doesn't show an error while it loads.
- A Discord message's PS3 banner has the Discord mark in place of the friends icon, and says it's from Discord. Steamcord's own notices (updates) say they're Steamcord's.
- Pressing the Steam button on that banner opens Steamcord's chat on that message, not a Steam chat.
- **Steamcord** in the Friends column, under Notifications, opens Steamcord's full view, over the XMB.
- While Steamcord is open over the XMB, the XMB behind it holds still.
- Steamcord opened from the XMB has Steam's top bar hidden, and its full view is taller. It moves up with the on-screen keyboard, and so does a single chat, which is now taller and a little wider. In a game, closing the full view opened from the XMB takes you back to the XMB.
- Settings > Notification Settings > Discord Notification Hold (shown with Steamcord): 0 to 5 seconds, 5 as before. At 0 each Discord message shows its own notification instead of waiting to be bundled.
- Discord direct messages are listed in Friends > Notifications, marked with the Discord mark, until opened or cleared.

## 1.0.6

### Desktop Mode
- Fixed: coming back to Game Mode from Desktop Mode showed Steam's home, and it took two presses of ○ to get to the XMB. It now goes to the XMB by itself.
- Fixed: Cross-Deck-Bar no longer does anything in Desktop Mode. Its notification banners were showing at the top right of the desktop's Steam.

## 1.0.5

### Updating and reloading
- When the plugin is updated or reloaded with the XMB on screen, the XMB stays on screen until the new one is drawn, without Steam's home or Library showing in between. Turn it off with **Settings > System Settings > Seamless Refresh**.
- After an update or reload a banner says **XMB refreshed**, so you know it refreshed even when the game is on screen.
- An update sent to the device while the XMB or a game is on screen is now confirmed on an XMB page (✕ to update, ○ to cancel), over the game if one is running, instead of in Decky's box and side menu.
- Fixed: after updating or reloading the plugin with a game running, the Steam button over the game played its sound but showed nothing until the game was restarted.

### Notifications
- **PS3 Notification Timer** under **Settings > Notification Settings**: how long each kind of PS3 banner stays on screen (friend online, friend starts a game, messages, trophies, downloads and updates, voice chat, system warnings), in steps of 1 second. They start at Steam's own times and are kept through updates.
- **Press the Steam button to view:** trophy and friend message banners now tell you which button to press (the PlayStation button if you use PlayStation or XMB controller symbols, STEAM if you use Steam symbols). Press it while the banner is up to open the trophy you just earned, or the message in the XMB's chat.
- Over a game, ○ on a message opened from its banner goes straight back to the game.
- Fixed: the trophy page no longer has Steam's top bar over it.
- The banners look closer to the PS3's: its darker grey, a faint edge and rounder corners.
- Fixed: the low battery banner was a bit messy, cut off at the right edge on a TV or monitor.

### Installed here, or streamed from your PC
- **Group Content > Locally Installed** (also a step of □): only the games installed on this device.
- **By Album** has a **Remote Play Games** folder: games installed on another PC that can be streamed from it, Steam and non-Steam. They're no longer mixed into Steam Games and Non-Steam Games. It's there while the PC is in reach.
- A game that's only on the other PC no longer offers **Delete**.

### PS3-style game labels
- Under the selected game's title, in place of when you last played: **SSD** (built-in drive) or **EXTERNAL** (SD card or external drive), a cloud if a PC in reach has it installed, and **STEAM** or **NON-STEAM**.

### Stream
- In a game's △ / Start menu, **Stream** plays it from the PC that has it. A game that's only on the PC shows **Stream** where **Play** was; one that's here as well shows both.
- ✕ on a game that's both on your device and on your PC asks which to do: **Play** here or **Stream** from the PC.
- The Remote Play pairing PIN is shown on an XMB page instead of Steam's box.
- Fixed: ✕ on a game that's only on your PC now streams it, instead of failing with "Invalid platform".

### Performance
- With the XMB open over a game, the work Steam's processor does to draw it is about halved (from 48% of one core to 25%, measured on a Steam Deck), and the graphics process's share fell from 30% to 12%.
- The glow on the selected item and the light on a running game now update 30 times a second instead of on every screen refresh.

## 1.0.4

### Playing on another computer
- Starting a game while your account is already playing on another computer now asks in the XMB, in Steam's own words, instead of Steam's error box: ✕ goes on (which disconnects the other computer), ○ goes back.
- Joining a friend (or accepting an invite) in a game that isn't installed now opens the XMB's own install screen instead of Steam's pop-up. Join again once it's installed.

### Steam button and stick mouse
- **Steam button + right analog stick** for mouse movement keeps the XMB menu away, so the stick can be used as a mouse.
- **Steam Button Hold** under **Settings > Controller Settings**: how long the button is held before that menu appears, from 1 second (the default) to 5.

## 1.0.3

- The **Demos** folder is now off to begin with. Switch it on beside Favorites, Locally Installed Games and Collections. Demos and free trials still show in the Game column, and grouping **By Album** still has its Demos folder.
- A highlighted description that runs off the screen now scrolls: it holds, moves left until its end shows, holds, and starts again. On screens wide enough to show it all, it stays still.
- **Colour Shuffle** under **Theme Settings**, below Theme Shuffle. **On** picks another colour as you close a game, wake or power on, or come back from desktop mode; **On - 1 Minute** does that and also changes it every minute you're on the XMB. Off to begin with.
- The **Black** colour's side menus are a dark silver.
- A **Deep Purple** colour there too: purple along the top with a magenta glow at the right, black below a pinker wave, as the PS3's music visualiser shows it.
- A **Black** colour under **Settings > Theme Settings > Colour**: a grey-white wave on black, with grey side menus. It's only used when you choose it; **Original** still cycles through the PS3's twelve by month.
- After updating from **Settings > Cross-Deck-Bar Update**, the home screen restarts straight back to the XMB, with no **Restart** to press.

## 1.0.2

### Installing from the XMB
- **Install** on a game's options no longer brings up Steam's pop-up. If Steam has a compatibility warning for the game, the XMB shows it first, in Steam's own words (✕ to install, ○ to cancel).
- Then **Install to**: the game, its size and your drives, with Steam's default one starred and already chosen, and **Manage Storage** under them, which opens Steam's storage settings.
- A game's licence agreement (EULA) is asked the same way: pick its language, ✕ on the text to read it full screen (○ back), then **Accept**, or ○ to cancel the install. Installing from the Store works as before.
- **Cancel** on a download now uninstalls it rather than leaving it half installed.

### Demos and free trials
- Fixed: a demo or free trial (the Final Fantasy XIV one, say) showed while it downloaded, then vanished from the Game column once installed. They're now in the Game column, All Games and Search for Game, and **Go to Demo** on a store page works.
- A **Demos** folder under All Games has every demo and trial in your library, installed or not. Grouped **By Album**, Demos is a folder beside Steam Games and Non-Steam Games instead (following Installed Only, as they do).

## 1.0.1

### Cross-Deck-Bar Update
- In the XMB, **Settings > Cross-Deck-Bar Update**, under System Update: shows whether there's a newer release on GitHub and when it last looked. It shows the release notes (✕ to update, ○ to cancel; no separate Decky box), a download bar, and once Decky has installed it, **Update complete** and ✕ to restart the home screen.
- The same check and update at the bottom of the plugin's Quick Access panel.
- Offline, checking says so and asks you to connect; the checks it makes by itself are skipped, waiting a few minutes in case the Deck is still connecting.
- When a newer version is out, you get a notification.
- **When it checks:** as Steam starts (power on, restart, account switch, and coming back from desktop mode), when you close a game, when you wake the Deck from sleep, and every few hours. You can also check yourself at any time.
- The download is checked against GitHub's checksum before Decky is given it, so a damaged one can't remove the plugin.

### Enable switch
- **Use XMB as Home** is now **Enable**, and turns the whole plugin off: Steam's own home, sounds, button symbols and pop-ups, nothing over games, and no theme shuffle. The other options are hidden until it's on again, and keep your choices.
- Fixed: the plugin could be started twice as it was installed, leaving a copy that ignored the switches.

### Refreshes itself after an update
- The XMB on screen now redraws itself with the new version once an update is installed, with no restart or trip to another page. Not while a game is running: then it changes the next time you come back to the home screen.

### Updates keep your settings
- Updating no longer resets anything: Decky removes the old version before installing the new one, and the plugin was deleting its settings when that happened. The update **from 1.0.0** still resets them once, as the old version does the deleting. Installed themes and your startup sound file are kept either way.
- Settings aren't saved over before they've been read, and a damaged settings file is replaced by the copy from the save before.
- Coming from DeckyXMB: its settings, themes and startup sound are copied over the first time. Install Cross-Deck-Bar before removing DeckyXMB.
- Removing the plugin now leaves its settings on the device, so reinstalling brings them back.

## Additions

### Theme Shuffle
- **Settings > Theme Settings > Theme Shuffle** (under Theme): Off or On, off to begin with.
- On, another theme is picked whenever a game is closed, the system wakes from sleep, it's powered on or restarted, or you come back from desktop mode. Never the one already showing.
- It picks from **Original** (the wave) and every installed PS3 theme, still and animated alike, with that theme's icons and sounds. It changes without the "Please wait..." screen. With no themes installed there's nothing to change to.

### Battery
- A battery sits past the clock in the status bar: Steam's own icon, in white, filled to the charge left, with a bolt while charging and a tick once full.
- **Settings > System Settings > Battery Percentage** shows the charge beside it. Off to begin with.
- Hidden on a system without a battery, and with the status bar turned off (**Clock** in Quick Access).

### Search
- **Search**, with a magnifying glass, at the top of the **Game** column. The column still opens on the item under it.
- ✕ opens it on an empty text box, with the keyboard down. ✕ on the box brings up Steam's keyboard. What matches is listed as you type: each word typed has to start a word of the name ("creed" finds Assassin's Creed).
- **□** beside the box chooses what's searched: **All**, **Games**, **Software** or **Tools**. The empty box says which ("Search", "Game name", "Software name", "Tool name").
- ○ puts the keyboard away so you can go through what was found. Up from the first one goes back to the box.
- ✕ on one found opens its options (Play or Install, and the rest).

### Running games and Pause Games
- Games that are running stay at the top of the **Game** column, with a pulsing light on the top left of their banner.
- A game frozen by the [Pause Games](https://github.com/popsUlfr/SDH-PauseGames) plugin shows a still pause sign instead, and reads **Paused**. That plugin is optional and still does the pausing.
- Quitting a paused game from the XMB resumes it first, so that it can close.

### Multiple accounts
- The **Users** column lists the Steam accounts saved on the device, each with its profile picture and name; yours is first and says "Signed in".
- ✕ on another account asks "Are you sure you want to switch?"; **Yes** restarts Steam on that account (Steam asks for a sign-in or PIN if it needs one).
- **Add Account**, with the PS3's new-user face, asks first, then restarts Steam at its sign-in screen.
- With a game running, both questions warn that it will be closed and start on **No**.

### Chat
- **Friends > Friends & Chat** is now a folder with the PS3's message icon: **Chats** (friends you have a conversation with, latest first) and **Steam Friends** (Steam's side panel, as before).
- A chat opens as the PS3's Message page: the friend at the top, messages stacked under their names, and **Reply**, which opens Steam's keyboard. Opening a chat marks it as read.
- Emoticons, stickers, pictures and videos are shown; ✕ on a video plays it (✕ pauses, ◀ ▶ skip five seconds).
- **Share to Chat** on a screenshot or video, with a friend picked, opens their chat with it ready: **Send** sends it (with its progress), ○ leaves without sending. Group chats go Steam's own way.
- **Add Friend** in Friends & Chat: shows your friend code, takes theirs on Steam's keyboard, shows who it is, and sends the request only on Yes.
- In a chat, △ on a message copies it (text, picture or video). **Paste** appears beside Reply: text goes into the field, a picture or video waits for Send (up from Send selects it, □ deletes it).
- **Save Image** on a chat picture saves straight to Pictures/Steam Chat Images, listed in the Screenshots column. △ on one there deletes it (after asking). (A screenshot's Save Image asks for a folder; Steam's own save box never showed in Game Mode.)
- Up from Reply lights the chat box; ✕ goes into it, a message at a time.
- ✕ on a picture shows it full screen; △ has **Save Image** and **Copy to Clipboard**.
- ✕ on a game invite, while the friend is still in that game: **Join Game** or **Decline**.
- **Open Chat** is in a friend's △ menu.
- **Join Game** is at the top of that menu while the friend is in a game you can join, with no invite needed. It goes by the same check as Steam's friends list, and you need to own the game.

### Notifications in Friends
- **Friends > Notifications**, above Friends & Chat, with a count of what's waiting: game invites, friend requests and unread messages.
- ✕ on an invite or friend request: **Accept**, **Decline** or **View Profile**, in the same small list as other options. ✕ on a message opens that chat, and ○ backs out.
- A game invite is one entry, not an invite and a message. It can be accepted while the friend is still in the game; after that ✕ opens the chat.
- **□** dismisses one; **△** has **Dismiss** and, apart at the top, **Clear All**. These only take it off the XMB: nothing is declined, deleted or marked read in Steam.
- The status bar's envelope goes by the same list.

### PS3-style notifications
- Steam's pop-ups appear as the PS3's banner at the top right, fading in and out where the status bar is, on the home screen and in games.
- Friend notifications have the two-faces icon. A message reads "A message has been received.", then the sender, then the message; the banner grows downwards for a long one. A game invite names the game.
- An earned achievement is a trophy: its picture, "You have earned a trophy.", and a bronze, silver or gold cup beside its name, by how rare it is (as on the trophy page).
- Other notifications are text only. Your Steam notification settings still apply.
- Silent, except trophies, which chime. **Notification Sound** turns Steam's sounds back on.
- **Settings > Notification Settings**, also in Quick Access: **PS3 Notifications** (off for Steam's own pop-ups) and **Notification Sound**.

### PS3 startup splash
- As a game starts, the screen goes black, your text fades in with the PS3's chime, then grows towards you and is gone, timed from a real PS3.
- Games with a launch option you've already settled get it too.
- So does joining a friend's game: from an invite, in Notifications or chat, or with **Join Game** in their △ menu.
- No splash or chime while another game is still running: the launch animation plays without them.
- **Settings > System Settings > Startup Text**: "Steam Deck" to begin with. Leave it empty to turn the splash off (the black screen with sparkles comes back).
- **Startup Sound**, under it: use your own MP3, WAV, OGG or FLAC file (up to 5 MB). △ for **Play**, **Choose File** and **Use Built-in**.
- The chime is the PlayStation 3's game start sound. It belongs to Sony Interactive Entertainment, all rights reserved; this free fan project isn't affiliated with or endorsed by Sony.
- The text is in Webslinger Bold (listed as public domain on FontSpace, though the font file itself says All Rights Reserved).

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
- **XMB** is now the default.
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
- Animated PS3 themes that play sheets of frames (Assassin's Creed Revelations, Destiny) showed every frame at once: they now play one at a time, at the theme's own speed.
- Animated themes with a light that doesn't fade with distance (Iron Man) were washed out white.
- Friends icon: both faces have both eyes again (the original shape, see-through like the others).
- Browser preview (for development): your settings are now kept when the trophy page reloads.
