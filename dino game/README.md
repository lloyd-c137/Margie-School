# BREAK THE RULES — Dino Game V0.1

A standalone, deterministic, Terminal Arcade 2D runner game built for **Margie School** Lesson 001 (*Break the Rules*). Enjoyable directly in a desktop browser with zero AI, backend, or API keys required.

## Quick Start

```bash
cd "dino game"
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`) in a desktop browser (`1440×900` recommended; `1280×720` and `1920×1080` verified).

## Build & Test Commands

```bash
# Unit & deterministic mission tests (Vitest)
npm test

# Production build
npm run build

# Serve production build locally
npm run preview

# Browser E2E tests (Playwright Chromium)
npm run test:e2e
```

## Keyboard Controls

| Key | Action |
| --- | --- |
| `Space` / `ArrowUp` | Start run / Jump / Retry |
| `ArrowDown` / `S` | Duck (on ground) / Fast Fall (in air) |
| `X` | Fire ranged attack (Enhanced Endless & Enhanced Sandbox) |
| `Escape` | Pause / Resume (also auto-pauses on window blur) |
| `R` | Restart current run |

## Game Modes

- **Classic Endless**: Single HP, cacti & variable-altitude pterodactyls, progressive speed ramp, local high score per world.
- **Enhanced Endless**: 3 HP with post-hit immunity, spikes & jumpable walls, collectibles (Coin, Health, Shield, Time Warp), ranged combat (`X`) against flying drones.
- **Mission (00–03)**:
  - `M00 · The Beginning`: Solvable introductory track under default rules.
  - `M01 · Impossible Jump`: `115 px` wall at `x=4200` (default peak jump is `81 px`).
  - `M02 · No Way Out`: Forced-damage `150 px` barrier at `x=2400`.
  - `M03 · One More Jump`: `380 px` wide spike chasm at `x=2800` beyond default jump range.
- **Sandbox**: Free play with selectable World (`DESERT` / `MOON`), rule profile (`Classic` / `Enhanced`), and deterministic random seed.

## Modifying Real Source Rules

Game physics and mechanics are driven directly by `src/rules/`:
- `src/rules/player.js` (`maxHealth`, `runSpeed`, `jumpPower`, `gravity`, `invincible`, etc.)
- `src/rules/world.js` (`desert` day/night cycle, `moon` `1/6x` gravity)
- `src/rules/combat.js`, `src/rules/items.js`, `src/rules/difficulty.js`

See [RULE_MODIFICATION_GUIDE.md](docs/RULE_MODIFICATION_GUIDE.md) for examples and [ARCHITECTURE.md](docs/ARCHITECTURE.md) for engine details.
