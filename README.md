<div align="center">

![Social banner](screenshots/pomodoro-social-banner.jpg)

# 🍅 Pomodoro

**A bright focus timer on your Stream Dock keys and knobs: work, take a break, repeat, without a window on the screen**

Made for the Ajazz AKP03E. Also for MiraBox, VSDinside and [Fifine AmpliGame D6](#no-knobs-on-your-device), which use the same app. There are also versions for [Elgato Stream Deck](elgato) and, in beta, for [Ulanzi decks](ulanzi).

[![Download](https://img.shields.io/badge/⬇_Download-ZIP-2ecc71?style=for-the-badge)](https://github.com/cherry-terry/ajazz-pomodoro/releases/latest)
[![Live demo](https://img.shields.io/badge/▶_Live_demo-deck.k10pixel.com-f3fe39?style=for-the-badge)](https://deck.k10pixel.com/?app=pomodoro)
[![Downloads](https://img.shields.io/github/downloads/cherry-terry/ajazz-pomodoro/total?style=for-the-badge&label=downloads&color=2ecc71)](https://github.com/cherry-terry/ajazz-pomodoro/releases)
[![Report a problem](https://img.shields.io/badge/Report_a_problem-GitHub-ff6b5e?style=for-the-badge)](https://github.com/cherry-terry/ajazz-pomodoro/issues/new)

![Device](https://img.shields.io/badge/device-Ajazz_AKP03E_%7C_any_Stream_Dock-3ddc84)
![Platform](https://img.shields.io/badge/platform-Windows_10%2F11-0078d4)
![No admin](https://img.shields.io/badge/admin_rights-not_needed-3ddc84)
[![Elgato](https://img.shields.io/badge/Elgato_Stream_Deck-supported-3ddc84)](elgato)
[![Ulanzi](https://img.shields.io/badge/Ulanzi-beta-f3fe39)](ulanzi)
![License](https://img.shields.io/github/license/cherry-terry/ajazz-pomodoro)

<img src="screenshots/keys.png" alt="Pomodoro keys" width="820">

</div>

---

## ✨ Features

- ⏱️ **Four timer looks**: Block, Minutes, Track and Dial, with an icon or a word for the session.
- 🎛️ **Keys and knobs**: tap to start or pause, turn a knob to add or remove a minute.
- 🔁 **The whole cycle**: focus, short breaks and a long rest. Every length can be changed.
- 📊 **Today and Week**: finished focus sessions, a daily goal and the last 7 days.
- 🔔 **Sounds**: three melodies for the end of a session and an optional pop on key presses.
- 💾 **Keeps going**: the timer survives page switches, unplugging the device and restarting Stream Dock.

## 📖 How it works

Work for 25 minutes, rest for 5. After four focus sessions take a longer rest, then start again.

<img src="screenshots/guide.png" alt="How to read the timer key, one cycle, colours and icons" width="820">

The dots on the **Today** key are different: they show today's finished sessions against your daily goal. On the **Week** key the red bar is today and the number is the total for 7 days.

## 🖥️ Supported devices

| Device | Download | Status |
|---|---|---|
| Ajazz AKP03E | [Pomodoro-v1.0.1.zip](https://github.com/cherry-terry/ajazz-pomodoro/releases/latest/download/Pomodoro-v1.0.1.zip) | ✅ Tested: keys and knobs |
| Other Ajazz, MiraBox and VSDinside devices with the Stream Dock app | [Pomodoro-v1.0.1.zip](https://github.com/cherry-terry/ajazz-pomodoro/releases/latest/download/Pomodoro-v1.0.1.zip) | 🟡 Should work, not tested |
| Fifine AmpliGame D6 with the fifine Control Deck app | [Pomodoro-v1.0.1.zip](https://github.com/cherry-terry/ajazz-pomodoro/releases/latest/download/Pomodoro-v1.0.1.zip) | 🟡 Should work, not tested. No knobs |
| Elgato Stream Deck, Stream Deck + with its touch strip | [com.diy.pomodoro.streamDeckPlugin](https://github.com/cherry-terry/ajazz-pomodoro/releases/latest/download/com.diy.pomodoro.streamDeckPlugin) | ✅ Tested with Stream Deck Mobile |
| Ulanzi D200, D200H, D200X, Dial | [Pomodoro-Ulanzi-beta.zip](https://github.com/cherry-terry/ajazz-pomodoro/releases/latest/download/Pomodoro-Ulanzi-beta.zip) | 🧪 Beta, not tested on a device |

### No knobs on your device?

Start, pause, reset, skip and the statistics all work from keys. Only these need a knob:

| What you want | With a knob | With keys only |
|---|---|---|
| Add or remove a minute while the timer runs | Turn **Timer** | Not available |
| Change the length of a session | Turn **Session Length** | In the settings of any Pomodoro key |

## 📦 Installation

### Ajazz, MiraBox, VSDinside and Fifine

> [!IMPORTANT]
> Quit Stream Dock completely, including the tray icon, before copying files.

1. Download the ZIP from the [latest release](../../releases/latest) and unpack it.
2. Copy the `com.diy.pomodoro.sdPlugin` folder to
   `%APPDATA%\HotSpot\StreamDock\plugins\`
3. Start Stream Dock.
4. Drag actions from the **Pomodoro** category onto your keys and knobs.

On a Fifine D6 the app is called **fifine Control Deck** (3.10.188 or newer). The folder and the steps are the same.

### Elgato Stream Deck

1. Download [com.diy.pomodoro.streamDeckPlugin](https://github.com/cherry-terry/ajazz-pomodoro/releases/latest/download/com.diy.pomodoro.streamDeckPlugin).
2. Double-click the file and confirm the installation in the Stream Deck app.
3. Drag actions from the **Pomodoro** category onto your keys, or onto the dials of a Stream Deck +.

Needs Windows and the Stream Deck app 7.1 or newer.

<img src="screenshots/elgato-touch-strip.png" alt="Four timer looks on the touch strip of Stream Deck +" width="820">

### Ulanzi (beta)

1. Download [Pomodoro-Ulanzi-beta.zip](https://github.com/cherry-terry/ajazz-pomodoro/releases/latest/download/Pomodoro-Ulanzi-beta.zip) and unpack it.
2. Quit Ulanzi Studio completely.
3. Copy the `com.ulanzi.diypomodoro.ulanziPlugin` folder to
   `%APPDATA%\Ulanzi\UlanziDeck\Plugins\`
4. Start Ulanzi Studio and drag actions from the **Pomodoro** category onto your keys or dials.

The Ulanzi version was tested on a simulated device only. If something does not work, please [open an issue](https://github.com/cherry-terry/ajazz-pomodoro/issues/new).

## 🎮 Actions

| Action | Key | Knob |
|---|---|---|
| **Timer** | Tap: start or pause. Hold: reset. Hold again: back to the first session | Turn: add or remove a minute. Press: start or pause. Hold: reset |
| **Session Length** | Tap: next one (Focus, Break, Rest) | Turn: change the length. Press: next one |
| **Skip** | Tap: go to the next session. The colour shows which one | |
| **Today** | Finished focus sessions and your daily goal | |
| **Week** | The last 7 days | |

A hold is half a second. Only finished focus sessions count, a skipped one does not.

## ⚙️ Settings

Open any Pomodoro key in Stream Dock. The look and the icon or text belong to that one Timer key, the rest is shared by all keys.

| Setting | Default |
|---|---|
| Focus, Break, Rest | 25, 5 and 15 minutes (1 to 90) |
| Rest after | 4 focus sessions (2 to 6) |
| Daily goal | 8 sessions (1 to 12) |
| Start the next session by itself | Off. When on, the timer still waits for a tap after Rest |
| End of session | Bell, Marimba, Beep or Off |
| Pop sound on key presses | Off |

After four hours without the timer, a new cycle starts from the first session. A paused timer stays paused.

<details>
<summary><b>Building the sound helper</b></summary>

`bin\pomosound.exe` plays the sounds without a delay. Source: `source/pomosound.c`

```bash
python3 -m ziglang cc -target x86_64-windows-gnu -Os -s -municode -o pomosound.exe pomosound.c -lwinmm
```

</details>

## 🛠️ Troubleshooting

- **No sound**: check the volume in the settings and press **Play end of session**. Sounds use the default Windows output. Your antivirus may have blocked `pomosound.exe`: add the plugin folder to its exclusions.
- **The plugin is not in the list**: the folder must be `plugins\com.diy.pomodoro.sdPlugin` with `manifest.json` right inside.
- The log is in `com.diy.pomodoro.sdPlugin\plugin\log\plugin.log`.

## 💻 Requirements

Windows 10 or 11, and Stream Dock or fifine Control Deck 3.10.188 or newer, Stream Deck 7.1 or newer, or Ulanzi Studio. No admin rights, no account, and nothing is sent to the internet.

## 🌐 More plugins

More free, open-source plugins for the same devices:

| Plugin | What it does |
|---|---|
| 📈 [**Metrics**](https://github.com/cherry-terry/ajazz-system-metrics) | CPU, RAM, GPU, disk, network, battery and FPS, live on your keys |
| 🎧 [**Audio Profiles**](https://github.com/cherry-terry/ajazz-audio-profiles) | Switch speakers, headphones and microphones, mix programs, push to talk |
| 🎥 [**OBS Deck**](https://github.com/cherry-terry/obs-deck-v1.0.0) | Control OBS Studio: scenes, recording, streaming and sound |
| 🎺 [**Soundboard**](https://github.com/cherry-terry/ajazz-soundboard) | Play short sounds into your microphone while you talk |
| 🚛 [**ETS2 Dash**](https://github.com/cherry-terry/ajazz-ets2-dash) | Live telemetry and truck controls for Euro Truck Simulator 2 and American Truck Simulator |
| 💬 [**Slack Keys**](https://github.com/cherry-terry/ajazz-slack-keys) | Unread Slack messages, people, channels, your status and a notification pause |
| 🎵 [**Now Playing**](https://github.com/cherry-terry/ajazz-now-playing) | Control your music player: cover, track, volume and VU meter |
| 📅 [**Meeting Deck**](https://github.com/cherry-terry/ajazz-meeting-deck) | Google Meet, Zoom and Teams: next meeting, one-tap join, mic, camera and hand |
| 🎨 [**Icon Packs**](https://github.com/cherry-terry/ajazz-icon-packs) | 111 app icons for your keys in three styles, PNG and SVG |

Try them in the browser at [deck.k10pixel.com](https://deck.k10pixel.com/).

Something does not work, or you have an idea? [Write to me on GitHub](https://github.com/cherry-terry/ajazz-pomodoro/issues/new): name your device, the plugin version and what happened.

## 📄 License

[MIT](LICENSE). Digits and words are drawn with [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), SIL Open Font License 1.1. Not affiliated with Ajazz, MiraBox, VSDinside, Elgato or Ulanzi.
