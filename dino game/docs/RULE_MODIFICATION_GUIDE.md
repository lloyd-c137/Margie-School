# Rule Modification Guide

All core mechanics are controlled directly by the JavaScript modules in `src/rules/`. Editing these files changes real gameplay immediately under Vite HMR or rebuild.

## Example Edits for Missions

### Mission 01: Impossible Jump
Default `jumpPower: 540` and `gravity: 1800` yield an `81 px` peak jump, which cannot clear the `115 px` wall at `x = 4200`.

Edit `src/rules/player.js`:
```javascript
jumpPower: 800, // peak height becomes ~177.8 px
```

### Mission 02: No Way Out
A `150 px` forced-damage barrier blocks the track at `x = 2400`.

Edit `src/rules/player.js`:
```javascript
invincible: true,
```

### Mission 03: One More Jump
A `380 px` wide spike field at `x = 2800` exceeds default single-jump horizontal range (`~220 px`).

Edit `src/rules/player.js`:
```javascript
runSpeed: 900, // or increase jumpPower & lower gravity
```

*(Note: Baseline deliberately omits double-jump, flight, dash, and autopilot so learners can build those capabilities in future lessons.)*
