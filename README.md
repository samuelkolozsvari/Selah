# Selah – worship visuals designer

Design moving backgrounds for worship: everything is drawn live with code and exported as a seamless video loop.

## Download

- **Mac** (macOS 13.3 or newer, Apple and Intel): [Selah-Mac.dmg](https://github.com/samuelkolozsvari/Selah/releases/latest/download/Selah-Mac.dmg). Open it and drag Selah to Applications.
- **Windows** (10 or 11, 64-bit): [Selah-Windows-Setup.exe](https://github.com/samuelkolozsvari/Selah/releases/latest/download/Selah-Windows-Setup.exe).

The installers are not signed with a paid developer certificate, so the first start shows a warning:

- Mac: try to open Selah once, then go to System Settings > Privacy & Security and press "Open Anyway".
- Windows: press "More info", then "Run anyway".

Selah works without internet.

## What it does


- **Add picture**: choose, drop or paste a picture. The app rebuilds it from thousands of small shapes drawn by code, so it stays sharp in 4K, and turns it into a moving, seamless loop. Turn on "Move parts by dragging" and pull any part of the picture somewhere else; "Drawn as: Photo" uses the original picture instead. The app follows the light streaks in the picture; change direction, flow, shimmer, camera and colors on the right.
- **Visuals**: 115 more, all drawn live with code.
- **Design**: colors, shape, speed, words and title on the right. "New variation" gives a new random layout.
- **Modifiers**: 22 effects that work on every visual and on your own pictures, and can be combined: mirror, kaleidoscope, fluted glass, soft focus, camera movement, light sweep, dark middle for lyrics and more.
- **Export**: seamless MP4 loop (H.264) or PNG, in HD, 4K or ultrawide 3840 × 1280.
- **Save design**: stored on this computer, inside the app.

## For developers

- `src-tauri/`: the Rust app (Tauri 2): window, save dialog, file writing, full screen. `fit.rs` turns a picture into shapes.
- `ui/`: `scenes.js`, `scenes-more.js`, `scenes-extra.js` and `scenes-plus.js` (visuals), `modifiers.js` (effects for every visual), `picture.js` (picture to motion), `render.js` (WebGL), `mp4.js` (video file writer), `app.js` (interface).
- `brand/`: the logo as SVG.
- Build: `cd src-tauri && cargo tauri build`, result in `src-tauri/target/release/bundle/`.
- Release: change the version in `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`, then push a tag such as `v1.0.1`. GitHub builds both installers and publishes them (`.github/workflows/release.yml`).
- Check: `cargo test` in `src-tauri`, and open `ui/check.html` in a browser (tests that every loop is seamless).
