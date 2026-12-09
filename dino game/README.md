# BREAK THE RULES — Campaign & AI MVP V0.1

A natural-language programming educational game built for **Margie School** (*Same Goal. Different Rules.*). Players start in a pure, full-width Chrome Dino runner (`L01`) with no visible AI chat panel, hit a deliberately impossible `115 px` wall, and meet **Margie**, who translates natural language into validated runtime rule changes via native Function Calling.

## Quick Start

```bash
cd "dino game"
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`) in a desktop browser (`1440×900` recommended; `1280×720` and `1920×1080` verified).

### Optional AI Model Configuration (Server-Side Only)

Natural-language rule editing with Margie uses a server-side Vite middleware (`/api/margie/chat` and `/api/health`) so credentials are never exposed to the browser:

```bash
export AI_API_KEY="your-openai-compatible-api-key"
export AI_BASE_URL="https://api.openai.com/v1"   # optional
export AI_MODEL="gpt-4o-mini"                    # optional
npm run dev
```

Without `AI_API_KEY`, `/api/margie/chat` returns `503 AI_UNAVAILABLE`, while **Free Play**, **Free Lab**, and deterministic simulation all run locally without any API key.

## Build & Test Commands

```bash
# Unit & deterministic 6-stage campaign tests (Vitest)
npm test

# Production build
npm run build

# Serve production build locally (includes /api/margie/chat middleware)
npm run preview

# Browser E2E tests (Playwright Chromium on port 4179)
npm run test:e2e
```

## Keyboard Controls

| Key | Action |
| --- | --- |
| `Space` / `ArrowUp` | Start run / Jump (or multi-jump / jetpack hold when unlocked) / Retry |
| `ArrowDown` / `S` | Duck (on ground) / Fast Fall (in air) |
| `Shift` | Dash burst (when `dashEnabled: true`) |
| `X` | Fire ranged attack (when `weaponEnabled: true`) |
| `Escape` | Pause / Resume (also auto-pauses on window blur) |
| `R` | Restart current run |

*(Keyboard hotkeys automatically ignore `<input>` and `<textarea>` focus so typing in Margie's chat never triggers gameplay.)*

## Game Modes & Six-Stage Campaign

Every campaign stage (`L01`–`L06`) starts at score `0` with the exact same target: **`99,999,999` points**, using deduplicated, non-retroactive event scoring (`ScoreLedger`):

- **L01 — The Impossible Run** *(Physics & Parameters)*: `115 px` physical gate at `x=1000`. Cross into `x=1200..2200` to earn `1,000,000` pts per `10 px`.
- **L02 — Death Is Optional** *(Damage Rules & Conditions)*: Unavoidable hazard pulse field. Survive full seconds inside the field (`10,000,000` pts/sec, up to `10s`).
- **L03 — The Gold Rush** *(Ability Composition)*: High-altitude & wide-gap coin lanes (`1,000,000` pts per collected coin).
- **L04 — Dino vs. Everything** *(Combat Optimization)*: Timed `15s` enemy waves (`2,000,000` pts per defeated enemy).
- **L05 — Let the Machine Play** *(Automation)*: `20s` high-speed obstacle gauntlet where only **autopilot-attributed** obstacle passes score (`2,500,000` pts per pass).
- **L06 — Break the Score** *(Scoring Rule Design)*: `20s` sprint with all scoring multipliers unlocked (`scorePerMeter`, `coinValue`, `killScore`, `scoreMultiplier`).

Additional modes:
- **FREE PLAY**: Preserves the continuous Chrome Dino runner across **DESERT** (day/night) and **MOON** (`1/6x` low gravity) with zero AI required.
- **FREE LAB**: Open-ended sandbox with all 41 rules unlocked, separate local high scores, and zero campaign win side effects.

See [ARCHITECTURE.md](docs/ARCHITECTURE.md), [RULE_MODIFICATION_GUIDE.md](docs/RULE_MODIFICATION_GUIDE.md), and [PROGRESS_AND_EVIDENCE.md](docs/PROGRESS_AND_EVIDENCE.md).
