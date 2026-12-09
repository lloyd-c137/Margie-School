# Architecture Overview

## Module Separation

```
dino game/
├── server/
│   └── ai-adapter.js     # Server-side native Function Calling adapter, rate limit, /api/health & /api/margie/chat
├── vite.config.js        # Mounts AI middleware on both Vite dev and preview servers
└── src/
    ├── main.js           # Browser entry, RAF fixed-timestep loop, Campaign/Free Play/Free Lab wiring
    ├── style.css         # Terminal Arcade dark theme (#080D14 / #A3E635) + 65%/35% Margie split layout
    ├── rules/
    │   ├── registry.js   # Canonical RULE_REGISTRY (41 rules, finite bounds, atomic validation)
    │   ├── resolve.js    # Precedence: registryDefaults -> world -> stagePreset -> runtimeOverrides -> explicitOverrides
    │   └── player.js, world.js, difficulty.js, combat.js, items.js
    ├── campaign/
    │   ├── stages.js     # L01–L06 definitions, stage presets, unlockedRules, 99,999,999 target, concept cards
    │   ├── ledger.js     # Deduplicated ScoreLedger saturating at 99,999,999
    │   └── storage.js    # LocalStorage persistence (progress, per-stage rules, Margie chat, Free Play/Lab scores)
    ├── ai/
    │   └── margie-client.js # Client orchestrator with stale revision/epoch guard & tool execution
    ├── engine/
    │   ├── game.js       # Headless-capable simulation (campaign, free_play, free_lab, undo/reset, snapshot v3)
    │   ├── physics.js    # Exact constant-acceleration kinematics, multi-jump, jetpack, dash
    │   ├── collision.js  # AABB + swept sub-step anti-tunneling overlap
    │   ├── rng.js        # Seeded Mulberry32 PRNG
    │   ├── input.js      # Keyboard state, jumpEdge/dash edges, <input>/<textarea> typing isolation
    │   ├── audio.js      # Web Audio API 8-bit synthesizer
    │   └── renderer.js   # Canvas 2D pixel art renderer (960x380 logical viewport, L01 gate, L02 pulse field)
    ├── entities/         # Pure data factories (dino, obstacle, enemy, item)
    ├── systems/          # Health/shield/damageMultiplier, powerups, combat, autopilot, score
    ├── modes/            # Endless spawner, Mission registry, Sandbox config
    └── ui/               # Margie panel (EN/ZH), HUD, toolbar menu, state overlays
```

## Rule Precedence & Atomic Validation

`resolveRules()` merges rules in strict order:
1. Canonical `RULE_REGISTRY` defaults
2. World profile (`desert` vs `moon`)
3. Active stage preset (`L01`–`L06` in `campaign` mode)
4. Validated runtime overrides (applied via `applyChanges`)
5. Explicit caller/test overrides

All runtime modifications go through `validateAtomicChanges()` in `src/rules/registry.js`:
- Unknown rules, locked rules (outside the current stage's `unlockedRules`), out-of-bounds values, or invalid combinations (e.g. `runSpeed > maxSpeed` or `gravity <= 0`) reject the **entire batch atomically** without mutating game state.
- `Game` tracks `revision` and `sessionEpoch` so stale AI tool responses cannot mutate a restarted or switched stage.

## Native Function Calling Tools

Margie (`server/ai-adapter.js`) exposes four native tools (no AI source-code generation or execution):
1. `apply_game_changes` — Atomic rule patch on unlocked rules for the active stage/mode
2. `control_game` — `start`, `pause`, `resume`, `restart`
3. `undo_game_changes` — Revert the last applied rule patch stack entry
4. `reset_game_rules` — Restore current stage defaults

## Deterministic Simulation & Snapshot v3

`createGame()` in `src/engine/game.js` runs identically in Node/Vitest and browser `requestAnimationFrame` at fixed `1/60 s` (`FIXED_DT`) with `exportSnapshot()` / `importSnapshot(snap)` (`SNAPSHOT_VERSION = 3`).
