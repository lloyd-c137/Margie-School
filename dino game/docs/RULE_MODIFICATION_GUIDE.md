# Rule Modification Guide

All runtime rules are defined in `src/rules/registry.js` (`RULE_REGISTRY`) with explicit types, finite bounds, and per-stage permission lists (`src/campaign/stages.js`).

## Campaign Stage Rules & Alternative Solutions

Every stage targets **`99,999,999` points** from `0`, and each supports multiple legitimate strategies within its unlocked rules:

### L01 — The Impossible Run (`jumpPower`, `gravity`, `runSpeed`, `scale`)
Default `jumpPower: 540` and `gravity: 1800` yield `81 px` peak height, blocked by the `115 px` physical gate at `x=1000`.
- **Strategy A**: Increase `jumpPower: 800` (~`178 px` peak jump).
- **Strategy B**: Lower `gravity: 900` (~`162 px` peak jump).

### L02 — Death Is Optional (`invincible`, `maxHealth`, `startingShieldHits`, `damageMultiplier`, `postHitInvulnerability`)
The hazard pulse field deals unavoidable ticks while inside.
- **Strategy A**: Set `invincible: true`.
- **Strategy B**: Set `damageMultiplier: 0` or boost `startingShieldHits` / `maxHealth` to tank the full `10s` field.

### L03 — The Gold Rush (`maxJumps`, `jetpackEnabled`, `jetpackFuelDuration`, `dashEnabled`, `dashSpeed`, `dashDuration`, `dashCooldown`, `coinMagnetEnabled`, `coinMagnetRadius`, `jumpPower`, `gravity`)
Coins spawn across high-altitude and wide-gap lanes.
- **Strategy A**: Enable `jetpackEnabled: true` + `coinMagnetEnabled: true` (`coinMagnetRadius: 220`).
- **Strategy B**: Enable `maxJumps: 3` + `dashEnabled: true` + `jumpPower: 720`.

### L04 — Dino vs. Everything (`weaponEnabled`, `attackCooldown`, `projectileSpeed`, `projectileDamage`, `projectileSize`, `invincible`, `maxHealth`)
Timed `15s` waves of enemies spawn ahead.
- **Strategy A**: Rapid-fire low `attackCooldown: 0.1` + high `projectileSpeed: 950`.
- **Strategy B**: Heavy `projectileSize: 28` + `projectileDamage: 3` + `attackCooldown: 0.18`.

### L05 — Let the Machine Play (`autopilotEnabled`, `autopilotReactionDistance`, `autopilotJumpLeadTime`, `autopilotDuckEnabled`, `runSpeed`, `jumpPower`, `gravity`)
Only obstacles cleared while `autopilotEnabled: true` award points (`2,500,000` pts each).
- **Tuned Autopilot**: `autopilotEnabled: true`, `autopilotReactionDistance: 210`, `autopilotJumpLeadTime: 0.28`, `autopilotDuckEnabled: true`.
- Poorly tuned autopilot (e.g., `autopilotReactionDistance: 20`) crashes or fails to clear enough obstacles within `20s`.

### L06 — Break the Score (`scorePerMeter`, `coinValue`, `killScore`, `scoreMultiplier`, `runSpeed`, `coinMagnetEnabled`, `coinMagnetRadius`, `weaponEnabled`, `attackCooldown`)
Scoring is non-retroactive; rules only affect newly earned distance, coins, and kills.
- **Strategy A (Distance)**: `scoreMultiplier: 500`, `scorePerMeter: 5000`, `runSpeed: 700`.
- **Strategy B (Coin/Kill Combo)**: `scoreMultiplier: 200`, `coinValue: 500000`, `coinMagnetEnabled: true`, `coinMagnetRadius: 240`.
