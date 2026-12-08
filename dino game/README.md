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
# Unit & deterministic progression tests (Vitest)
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
| `X` | Fire ranged attack |
| `Escape` | Pause / Resume (also auto-pauses on window blur) |
| `R` | Restart current run |

## Unified Gameplay

All mechanics are integrated into **one unified, continuous run** across both **DESERT** (day/night cycle) and **MOON** (`1/6x` low gravity) worlds with deterministic seed support:

- **Full Core Systems**: `3 HP` with post-hit immunity, collectibles (**Coin**, **Health**, **Shield**, **Time Warp**), ranged combat (`X`) against flying drones, cacti, variable-altitude pterodactyls, spikes, and cyber-barriers.
- **Continuous Zones**:
  - `ZONE 01 · THE BEGINNING` (`0–360m`): Solvable warm-up with pickups and flying drones.
  - `ZONE 02 · IMPOSSIBLE JUMP` (`360–580m`): `115 px` wall at `x=4200` (default peak jump is `81 px`).
  - `ZONE 03 · NO WAY OUT` (`580–800m`): Fatal `150 px` barrier at `x=6400`.
  - `ZONE 04 · ONE MORE JUMP` (`800–1080m`): `380 px` wide spike chasm at `x=8800` beyond default jump range.
  - `ZONE ∞ · ENDLESS OVERDRIVE` (`1080m+`): Infinite seeded procedural Endless with accelerating speed.

## Modifying Real Source Rules

Game physics and mechanics are driven directly by `src/rules/`:
- `src/rules/player.js` (`maxHealth`, `runSpeed`, `jumpPower`, `gravity`, `invincible`, etc.)
- `src/rules/world.js` (`desert` day/night cycle, `moon` `1/6x` gravity)
- `src/rules/combat.js`, `src/rules/items.js`, `src/rules/difficulty.js`

See [RULE_MODIFICATION_GUIDE.md](docs/RULE_MODIFICATION_GUIDE.md) for examples and [ARCHITECTURE.md](docs/ARCHITECTURE.md) for engine details.
