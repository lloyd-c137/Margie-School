# Implementation Progress & Verification Evidence

> Branch: `codex/break-the-rules-dino-v0.1` · Date: 2026-12-08

## Milestone Status

- **M1 — Core Game Engine**: Complete. Fixed-timestep (`1/60 s`) kinematics, swept anti-tunneling collision, deterministic RNG (`Mulberry32`), keyboard input with blur pause.
- **M2 — Game Systems**: Complete. Health/post-hit immunity/shield/invincibility, Coin/Health/Shield/Time Warp items, ranged combat with cooldown & kill rewards, Desert (day/night) & Moon (`1/6x` gravity) worlds.
- **M3 — Unified Gameplay**: Complete. Consolidated all mechanics, authored rule-breaking Zones (01–04), and infinite seeded Endless Overdrive into a single continuous mode with Desert/Moon worlds and local high scores.
- **M4 — Visual & Gameplay Experience**: Complete. Terminal Arcade (`#080D14` / `#A3E635`) pixel-matrix sprite library, continuous 3-layer parallax silhouettes, hash-scattered stars, squash & stretch, floating text, screen shake, Web Audio 8-bit synth, and mute/volume/reduced-motion preferences.
- **M5 — Programmability & Engineering Quality**: Complete. Authoritative `src/rules/*.js`, headless `createGame()` API, versioned `exportSnapshot` / `importSnapshot`, README & guides.
- **M6 — Full Verification**: Complete (`5` unit test files, `19/19` tests passed; `vite build` succeeded; Playwright Chromium E2E `1/1` passed with 0 console/page errors).

## Tuning Notes & Practical Decisions

- **Exact Constant-Acceleration Kinematics**: `stepDinoPhysics` uses `y += vy * dt + 0.5 * ay * dt^2` so discrete 60 Hz simulation matches the analytical jump height formula (`540^2 / (2 * 1800) = 81.0 px`).
- **Single Unified Mode**: Consolidated Classic, Enhanced, Missions, and Sandbox into one continuous run (`Zone 01–04` -> `Endless Overdrive`) per user direction.
- **Standalone Location**: Placed in `dino game/` per explicit user directory instruction.

## Known Limitations

- Desktop-first V0.1 (`1440×900` primary, `1280×720` and `1920×1080` verified); mobile touch controls are intentionally out of scope for V0.1.
- Browser E2E executed on desktop Chromium; WebKit/Firefox were not separately run.
