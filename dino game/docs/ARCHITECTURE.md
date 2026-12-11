# Architecture Overview

## Module Separation

```
src/
├── main.js               # Browser entry, RAF fixed-timestep loop, UI/Audio wiring
├── style.css             # Terminal Arcade dark theme (#080D14 / #A3E635)
├── rules/                # Authoritative source-code rules & precedence resolver
│   ├── player.js
│   ├── world.js
│   ├── difficulty.js
│   ├── combat.js
│   ├── items.js
│   └── resolve.js
├── engine/               # Deterministic, headless-capable simulation & rendering
│   ├── game.js           # Core simulation (loadLevel, start, pause, resume, reset, step, getState, subscribe, exportSnapshot, importSnapshot)
│   ├── physics.js        # Exact constant-acceleration kinematics (y >= 0 above ground)
│   ├── collision.js      # AABB + swept sub-step anti-tunneling overlap
│   ├── rng.js            # Seeded Mulberry32 PRNG with state export/import
│   ├── input.js          # Keyboard state, blur clearing, focus-safe scroll lock
│   ├── audio.js          # Web Audio API 8-bit synthesizer
│   └── renderer.js       # Canvas 2D pixel art renderer (960x380 logical viewport)
├── entities/             # Pure data factories (dino, obstacle, enemy, item)
├── systems/              # Health/shield, powerups, combat, score & localStorage
├── modes/                # Endless spawner, Mission registry, Sandbox config
├── levels/               # Deterministic Mission 00–03 definitions
└── ui/                   # Compact toolbar menu, HUD, and state overlays
```

## Rule Precedence

`resolveRules()` merges rules in strict order:
1. Base source rules (`src/rules/*.js`)
2. Mode profile (`classic` vs `enhanced`) & World (`desert` vs `moon`)
3. Level overrides (e.g. `maxHealth: 1` on Mission 00–03)
4. Explicit developer/test overrides

## Deterministic Simulation & Headless API

`createGame()` in `src/engine/game.js` has zero DOM dependencies and runs identically in Node/Vitest and browser `requestAnimationFrame`:
- Fixed `1/60 s` timestep (`FIXED_DT`) with bounded accumulator catch-up.
- Exact kinematics (`y += vy * dt + 0.5 * ay * dt^2`) so analytical jump heights (`81 px` default, `177.8 px` at `jumpPower = 800`) match discrete runs.
- `exportSnapshot()` / `importSnapshot(snap)` serialize RNG state, timers, entities, and counters with version validation (`SNAPSHOT_VERSION = 1`).
