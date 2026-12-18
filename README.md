# Neon Ronin (ネオン浪人)

[![Play Online](https://img.shields.io/badge/Play-Online-00f0ff?style=for-the-badge)](https://neon-ronin-kairo-86.edgyatlas256.chatgpt.site/)
[![Android APK](https://img.shields.io/badge/Download-Android%20APK-3ddc84?style=for-the-badge&logo=android&logoColor=white)](https://neon-ronin-kairo-86.edgyatlas256.chatgpt.site/Neon-Ronin.apk)

A fast-paced **2D cyberpunk rooftop runner** built with zero external runtime dependencies using HTML5 Canvas, vanilla JavaScript, and the Web Audio API. Double-jump across rain-soaked neon rooftops, slash through drones and red gates, deflect a gunship's missiles, and activate Overdrive.

---

## Features

- **Two Game Modes**
  - **Campaign**: Race across three handcrafted sectors (*Sector 01–03*) with escalating speed and confront a **Gunship Boss** by deflecting its missiles back at it.
  - **Endless**: A procedurally generated daily course seeded by the UTC date — every player gets the exact same layout until midnight UTC.
- **Responsive 120 Hz Physics & Combat**
  - Fixed `1/120 s` simulation ticks with coyote time, input buffering, double-jump, and katana slash mechanics.
  - **Overdrive**: Collect **14 shards** to unleash a 5-second surge that auto-slashes enemies, magnetizes shards, and awards **2× points**.
  - **Perks & Combos**: Gold shields absorb one hit, every **20 shards** restore a heart (up to 3), and clean strike chains scale up to a **4× score multiplier**.
- **Built-in Sound Mixer & Rain Atmosphere**
  - Independent volume controls for **Music**, **Sound Effects**, and **City Rain**, complete with a live 16-bar audio visualizer.
- **Offline-Ready PWA & Native Android APK**
  - Installable Progressive Web App (`manifest.webmanifest` + `sw.js`) that caches assets on first visit.
  - Includes a **zero-Gradle pure-Python Android APK builder** (`android/build.py`) that compiles Dalvik bytecode (`classes.dex`), binary `AndroidManifest.xml`, and an APK v2 signature directly into `dist/Neon-Ronin.apk`.

---

## Controls

| Action | Keyboard | Touch / Mobile | Description |
| :--- | :--- | :--- | :--- |
| **Jump / Double Jump** | `Space` | Left tap / Jump button | Leap across gaps; press again mid-air to double-jump |
| **Slash** | `J` | Right tap / Slash button | Cut drones, break red gates, and deflect boss missiles |
| **Overdrive** | `K` | Center Overdrive button | Activate at 14 shards for 5s of auto-slash & 2× points |
| **Mute / Unmute** | `M` | Sound icon | Toggle all game audio |
| **Fullscreen** | `F` | Expand icon | Toggle fullscreen cabinet view |
| **Pause** | `Esc` | Pause icon | Pause run or open sound settings |

---

## Project Structure

```text
Neon-Ronin/
├── dist/                   # Production web app, PWA assets, and signed Android APK
│   ├── index.html          # Game entry point & SVG icon sprite sheet
│   ├── game.js             # Main loop, UI state, input handling, and HUD
│   ├── run.js              # Deterministic 120 Hz physics, sectors, boss, and daily RNG
│   ├── actors.js           # Player, drones, gates, shards, and gunship rendering
│   ├── city.js             # Parallax cyberpunk skyline & rain effects
│   ├── audio.js            # Web Audio API mixer, visualizer, and SFX engine
│   ├── install.js          # PWA install prompt & offline dialog controller
│   ├── sw.js               # Generated service worker for offline caching
│   ├── manifest.webmanifest
│   ├── Neon-Ronin.apk      # Self-contained offline Android WebView APK
│   ├── audio/              # Soundtrack, ambient rain, and SFX bank
│   └── fonts/              # Bundled WOFF fonts & OFL licenses
├── studio/                 # Asset & offline build tooling
│   ├── offline.py          # Bundles single-file portable HTML & updates dist/sw.js
│   ├── compose.py          # Audio/asset composition helpers
│   ├── effects.py          # Audio/visual effect generators
│   └── sw-template.js      # Service worker template
├── android/
│   └── build.py            # Pure-Python Android WebView APK + v2 signer
└── tests/
    ├── run.cjs             # Physics, campaign, boss, and daily Endless simulation tests
    ├── offline.cjs         # Offline bundle & service worker verification
    └── apk.py              # Android APK integrity checks
```

---

## Development & Building

### Prerequisites

- **Python 3** with `cryptography` (for offline bundling & APK signing)
- **Node.js 22+** (for running the simulation and offline test suites)

### Run Locally

Serve `dist/` over `localhost` or HTTPS using any static file server:

```sh
python3 -m http.server 8080 --directory dist
```

Then open `http://localhost:8080` in Chrome or any modern browser.

### Build & Test

Run from the repository root:

```sh
# 1. Build portable offline bundle (build/index.html) and refresh dist/sw.js
python3 studio/offline.py

# 2. Run gameplay, physics, and daily-seed simulation tests
node tests/run.cjs

# 3. Verify offline bundle and service worker
node tests/offline.cjs

# 4. Build and sign the Android APK (keep your .pem key outside the repo!)
python3 android/build.py "$HOME/neon-ronin.pem"

# 5. Verify the generated APK
python3 tests/apk.py
```

> **Note on Android Signing:** `android/build.py` generates a new private signing key if the supplied `.pem` path does not exist. Always store your signing key outside the repository and back it up privately—app updates require the original key and an incremented `versionCode`. Always test on an Android device before distributing a new build.

---

## Credits

- **Created by:** [Chandan](https://github.com/chandan3669)
- **Soundtrack:** *"I Really Want to Stay at Your House"* by Rosa Walton. Rights to the recording remain with the respective copyright holders.
