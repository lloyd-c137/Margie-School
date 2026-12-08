import { UNIFIED_ZONES } from '../levels/unified-track.js';
import {
  DINO_STAND_1,
  DINO_RUN_FRAMES,
  DINO_JUMP,
  DINO_DUCK_FRAMES,
  PTERO_FRAMES,
  DRONE_FRAMES,
  COIN_FRAMES,
  SHIELD_SPRITE,
  HEALTH_SPRITE,
  WARP_SPRITE,
  CRESCENT_MOON,
  PIXEL_EARTH,
  CACTUS_SMALL_SPRITE,
  CACTUS_TALL_SPRITE,
  CACTUS_CLUSTER_SPRITE,
  drawSpriteMatrix
} from './sprites.js';

/**
 * Terminal Arcade Canvas 2D Renderer (V0.2 Visual Overhaul).
 * Logical viewport: 960 x 380, ground baseline at y = 310.
 */

export const LOGICAL_WIDTH = 960;
export const LOGICAL_HEIGHT = 380;
export const GROUND_Y = 310;
export const DINO_SCREEN_X = 120;

// Deterministic organic ridge profile (no repeating 2-block staircase)
const FAR_RIDGE_PROFILE = [
  18, 22, 34, 48, 52, 46, 32, 24, 20, 28, 42, 60, 64, 58, 40, 26,
  18, 14, 22, 36, 44, 38, 28, 19, 25, 45, 56, 50, 34, 22, 16, 20
];

const MID_DUNE_PROFILE = [
  10, 14, 20, 24, 22, 16, 12, 8, 12, 18, 28, 30, 26, 18, 11, 9,
  14, 22, 26, 21, 14, 10, 15, 24, 29, 25, 17, 12, 9, 13, 19, 14
];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = LOGICAL_WIDTH;
  canvas.height = LOGICAL_HEIGHT;

  function toScreenY(worldY, height = 0) {
    return GROUND_Y - worldY - height;
  }

  function toScreenX(worldX, cameraX) {
    return DINO_SCREEN_X + (worldX - cameraX);
  }

  function drawPixelRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function hash01(n) {
    const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
    return s - Math.floor(s);
  }

  function drawParallaxBand(profile, scrollX, segmentW, baseY, fillColor, rimColor) {
    const totalW = profile.length * segmentW;
    const offset = ((scrollX % totalW) + totalW) % totalW;

    for (let rep = -1; rep <= 1; rep++) {
      const startX = -offset + rep * totalW;
      if (startX + totalW < -20 || startX > LOGICAL_WIDTH + 20) continue;

      ctx.beginPath();
      ctx.moveTo(startX, baseY);
      for (let i = 0; i < profile.length; i++) {
        ctx.lineTo(startX + i * segmentW, baseY - profile[i]);
      }
      ctx.lineTo(startX + profile.length * segmentW, baseY - profile[0]);
      ctx.lineTo(startX + profile.length * segmentW, baseY);
      ctx.closePath();
      ctx.fillStyle = fillColor;
      ctx.fill();

      if (rimColor) {
        ctx.beginPath();
        for (let i = 0; i < profile.length; i++) {
          const px = startX + i * segmentW;
          const py = baseY - profile[i];
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.lineTo(startX + profile.length * segmentW, baseY - profile[0]);
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }

  function drawBackground(state, { reducedMotion }) {
    const { rules, worldTime, simTime, dino } = state;
    const isMoon = rules.worldId === 'moon';

    let nightFactor = 1;
    if (!isMoon && rules.dayNightCycle && rules.dayNightPeriod > 0) {
      const phase = (worldTime % rules.dayNightPeriod) / rules.dayNightPeriod;
      nightFactor = 0.5 + 0.5 * Math.cos(phase * Math.PI * 2);
    }

    // Sky gradient with warm paper-ink daylight & charcoal dusk cycle
    const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    if (isMoon) {
      skyGrad.addColorStop(0, '#1B2029');
      skyGrad.addColorStop(0.75, '#232934');
      skyGrad.addColorStop(1, '#2D3544');
    } else {
      // Smooth blend between warm paper day (nightFactor=0) and warm charcoal dusk (nightFactor=1)
      // At worldTime=0, cos(0)=1 -> nightFactor=1 in original formula, so invert phase for bright day opening!
      const dusk = rules.dayNightCycle ? 1 - nightFactor : 0;
      const topR = Math.round(250 - dusk * 214);
      const topG = Math.round(247 - dusk * 213);
      const topB = Math.round(240 - dusk * 209);
      const horR = Math.round(241 - dusk * 193);
      const horG = Math.round(235 - dusk * 190);
      const horB = Math.round(221 - dusk * 181);
      skyGrad.addColorStop(0, `rgb(${topR}, ${topG}, ${topB})`);
      skyGrad.addColorStop(1, `rgb(${horR}, ${horG}, ${horB})`);
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, GROUND_Y);

    // Sub-ground fill
    const isDusk = !isMoon && rules.dayNightCycle && (1 - nightFactor) > 0.55;
    ctx.fillStyle = isMoon ? '#161A22' : (isDusk ? '#1E1C19' : '#ECE4D3');
    ctx.fillRect(0, GROUND_Y, LOGICAL_WIDTH, LOGICAL_HEIGHT - GROUND_Y);

    // Subtle stars (only visible on Moon or dusk)
    const starAlphaBase = isMoon ? 0.62 : (rules.dayNightCycle ? Math.max(0, (1 - nightFactor) - 0.35) * 0.85 : 0);
    if (starAlphaBase > 0.02) {
      for (let i = 0; i < 42; i++) {
        const baseX = hash01(i + 1) * LOGICAL_WIDTH;
        const sx = ((baseX - dino.x * 0.03) % LOGICAL_WIDTH + LOGICAL_WIDTH) % LOGICAL_WIDTH;
        const sy = 16 + Math.floor(hash01(i + 101) * 180);
        const twinkle = reducedMotion ? 1 : 0.55 + 0.45 * Math.sin(simTime * 2.2 + i * 1.7);
        ctx.fillStyle = `rgba(246, 243, 236, ${(starAlphaBase * twinkle).toFixed(2)})`;
        const size = i % 6 === 0 ? 3 : 2;
        ctx.fillRect(Math.round(sx), sy, size, size);
      }
    }

    // True pixel-matrix celestial body
    if (isMoon) {
      drawSpriteMatrix(ctx, PIXEL_EARTH, 760, 44, 4, {
        'C': '#3B82F6',
        '1': '#4ADE80',
        '2': '#93C5FD'
      });
    } else {
      const dusk = rules.dayNightCycle ? 1 - nightFactor : 0;
      const cy = 40 + dusk * 16;
      if (dusk > 0.55) {
        drawSpriteMatrix(ctx, CRESCENT_MOON, 770, cy, 3, { 'W': '#F6F3EC' });
      } else {
        drawPixelRect(772, cy + 4, 24, 24, 'rgba(217, 78, 40, 0.14)');
        drawPixelRect(776, cy + 8, 16, 16, '#D94E28');
      }
    }

    // Layer 1: Far mountain / crater ridge (0.08x parallax)
    drawParallaxBand(
      FAR_RIDGE_PROFILE,
      dino.x * 0.08,
      36,
      GROUND_Y,
      isMoon ? '#232936' : (isDusk ? '#2A2723' : '#E5DEC9'),
      isMoon ? 'rgba(148, 163, 184, 0.22)' : (isDusk ? 'rgba(220, 212, 196, 0.14)' : 'rgba(110, 104, 92, 0.18)')
    );

    // Layer 2: Mid dunes / lunar rims (0.22x parallax)
    drawParallaxBand(
      MID_DUNE_PROFILE,
      dino.x * 0.22,
      28,
      GROUND_Y,
      isMoon ? '#2D3546' : (isDusk ? '#332F2A' : '#DDD4BE'),
      isMoon ? 'rgba(148, 163, 184, 0.30)' : (isDusk ? 'rgba(220, 212, 196, 0.20)' : 'rgba(110, 104, 92, 0.24)')
    );

    // Ground horizon & textured sub-soil
    const terrainColor = isMoon ? '#94A3B8' : (isDusk ? '#A89F8E' : '#1C1B18');
    drawPixelRect(0, GROUND_Y, LOGICAL_WIDTH, 2, terrainColor);
    drawPixelRect(0, GROUND_Y + 2, LOGICAL_WIDTH, 6, isMoon ? 'rgba(148, 163, 184, 0.12)' : 'rgba(28, 27, 24, 0.05)');

    // Varied ground pebbles & lunar craters (1.0x)
    const pebbleColor = isMoon ? 'rgba(148, 163, 184, 0.35)' : (isDusk ? 'rgba(220, 212, 196, 0.28)' : 'rgba(28, 27, 24, 0.22)');
    const groundScroll = -(dino.x) % 180;
    for (let gx = groundScroll - 180; gx < LOGICAL_WIDTH + 180; gx += 180) {
      drawPixelRect(gx + 16, GROUND_Y + 10, 14, 2, pebbleColor);
      drawPixelRect(gx + 64, GROUND_Y + 20, 6, 2, pebbleColor);
      drawPixelRect(gx + 102, GROUND_Y + 12, 22, 2, pebbleColor);
      drawPixelRect(gx + 148, GROUND_Y + 24, 10, 2, pebbleColor);
      if (isMoon) {
        // Subtle crater ellipse rim
        drawPixelRect(gx + 40, GROUND_Y + 14, 18, 3, 'rgba(117, 185, 242, 0.18)');
      }
    }

    // Campaign stage zones (L01 Bonus Zone / L02 Hazard Field)
    if (state.stage && state.stage.bonusZone) {
      const bz = state.stage.bonusZone;
      const sx = toScreenX(bz.startX, dino.x);
      const ex = toScreenX(bz.endX, dino.x);
      if (ex > 0 && sx < LOGICAL_WIDTH) {
        const left = Math.max(0, sx);
        const right = Math.min(LOGICAL_WIDTH, ex);
        ctx.fillStyle = 'rgba(42, 123, 76, 0.12)';
        ctx.fillRect(Math.round(left), GROUND_Y - 12, Math.round(right - left), 12);
        drawPixelRect(left, GROUND_Y, right - left, 2, '#2A7B4C');
      }
    }

    if (state.stage && state.stage.hazardField) {
      const hf = state.stage.hazardField;
      const sx = toScreenX(hf.startX, dino.x);
      if (sx < LOGICAL_WIDTH) {
        const left = Math.max(0, sx);
        const pulse = 0.08 + 0.07 * Math.abs(Math.sin(state.simTime * 3));
        ctx.fillStyle = `rgba(217, 78, 40, ${pulse.toFixed(2)})`;
        ctx.fillRect(Math.round(left), GROUND_Y - 14, LOGICAL_WIDTH - Math.round(left), 14);
        drawPixelRect(left, GROUND_Y, LOGICAL_WIDTH - left, 2, '#D94E28');
      }
    }

    // Time Warp visual speed-lines & cool tint
    if (state.powerups.timeWarpTimer > 0) {
      ctx.fillStyle = 'rgba(117, 185, 242, 0.05)';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      if (!reducedMotion) {
        ctx.fillStyle = 'rgba(117, 185, 242, 0.25)';
        for (let i = 0; i < 6; i++) {
          const ly = 35 + i * 48;
          const lx = ((LOGICAL_WIDTH - ((simTime * 520 + i * 190) % (LOGICAL_WIDTH + 120))));
          ctx.fillRect(Math.round(lx), ly, 56, 2);
        }
      }
    }
  }

  function getDinoPalette(state, ghost = false) {
    if (ghost) {
      return {
        '1': 'rgba(117, 185, 242, 0.28)',
        '2': 'rgba(117, 185, 242, 0.16)',
        'E': 'transparent',
        'W': 'rgba(230, 237, 245, 0.2)'
      };
    }
    if (state.dino.hurtFlashTimer > 0) {
      return { '1': '#E85D68', '2': '#C93B3B', 'E': '#1C1B18', 'W': '#FFFDF8' };
    }
    if (state.rules.invincible) {
      return { '1': '#3B82F6', '2': '#1D4ED8', 'E': '#1C1B18', 'W': '#FFFDF8' };
    }
    return state.rules.worldId === 'moon'
      ? { '1': '#A3E635', '2': '#65A30D', 'E': '#1C1B18', 'W': '#FFFDF8' }
      : { '1': '#2E3A32', '2': '#1C1B18', 'E': '#FFFDF8', 'W': '#FAF7F0' };
  }

  function drawDino(state, { reducedMotion }) {
    const { dino, health, simTime, powerups, landSquashTimer } = state;
    const x = DINO_SCREEN_X;
    const y = toScreenY(dino.y, dino.height);

    // Blink during post-hit immunity
    if (health.immunityTimer > 0 && Math.floor(health.immunityTimer * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    let matrix = DINO_STAND_1;
    if (dino.ducking && dino.grounded) {
      const f = Math.floor(dino.animTime * 14) % DINO_DUCK_FRAMES.length;
      matrix = DINO_DUCK_FRAMES[f];
    } else if (!dino.grounded) {
      matrix = DINO_JUMP;
    } else if (state.status === 'running') {
      const f = Math.floor(dino.animTime * 16) % DINO_RUN_FRAMES.length;
      matrix = DINO_RUN_FRAMES[f];
    } else {
      // Idle gentle breathing bob
      matrix = DINO_STAND_1;
    }

    // Time Warp cyan afterimage trails
    if (powerups.timeWarpTimer > 0 && !reducedMotion && state.status === 'running') {
      const ghostPal = getDinoPalette(state, true);
      drawSpriteMatrix(ctx, matrix, x - 18, y, 2, ghostPal);
      drawSpriteMatrix(ctx, matrix, x - 9, y, 2, ghostPal);
    }

    // Squash & Stretch transform anchored at dino's feet (bottom-center)
    let scaleX = 1;
    let scaleY = 1;
    if (!reducedMotion) {
      if (landSquashTimer > 0) {
        const t = landSquashTimer / 0.12;
        scaleX = 1 + 0.14 * t;
        scaleY = 1 - 0.12 * t;
      } else if (!dino.grounded && dino.vy > 180) {
        scaleX = 0.92;
        scaleY = 1.08;
      }
    }

    const entityScale = state.rules.scale || 1;
    const palette = getDinoPalette(state, false);
    const pivotX = x + dino.width * 0.5;
    const pivotY = y + dino.height;

    // Jetpack flame
    if (dino.jetpackActive && !reducedMotion) {
      drawPixelRect(x + 2 * entityScale, y + dino.height - 6 * entityScale, 6 * entityScale, 10 * entityScale, '#F5CC62');
      drawPixelRect(x + 4 * entityScale, y + dino.height + 2 * entityScale, 4 * entityScale, 6 * entityScale, '#E85D68');
    }

    // Dash trail
    if (dino.dashTimer > 0 && !reducedMotion) {
      const ghostPal = getDinoPalette(state, true);
      drawSpriteMatrix(ctx, matrix, x - 16 * entityScale, y, 2 * entityScale, ghostPal);
    }

    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.scale(scaleX, scaleY);
    drawSpriteMatrix(ctx, matrix, -dino.width * 0.5, -dino.height, 2 * entityScale, palette);
    ctx.restore();

    ctx.globalAlpha = 1;

    // Active Shield energy ring
    if (health.shieldHits > 0) {
      const pulse = reducedMotion ? 0 : Math.sin(simTime * 6) * 2;
      ctx.strokeStyle = '#75B9F2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(
        x + dino.width * 0.5,
        y + dino.height * 0.5,
        Math.max(dino.width, dino.height) * 0.68 + pulse,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }
  }

  function drawCactus(sx, sy, w, h) {
    let matrix = CACTUS_SMALL_SPRITE;
    if (w >= 36) matrix = CACTUS_CLUSTER_SPRITE;
    else if (h >= 46) matrix = CACTUS_TALL_SPRITE;

    drawSpriteMatrix(ctx, matrix, sx, sy, 2, {
      '1': '#2A7B4C',
      '2': '#1E5B37'
    });
  }

  function drawObstacles(state) {
    const { entities, dino, simTime } = state;

    for (const obs of entities.obstacles) {
      const sx = toScreenX(obs.x, dino.x);
      if (sx + obs.width < -60 || sx > LOGICAL_WIDTH + 60) continue;
      const sy = toScreenY(obs.y, obs.height);

      if (obs.type === 'cactus') {
        drawCactus(sx, sy, obs.width, obs.height);
      } else if (obs.type === 'pterodactyl') {
        const frame = Math.floor(obs.animTime * 10) % PTERO_FRAMES.length;
        drawSpriteMatrix(ctx, PTERO_FRAMES[frame], sx, sy, 2, {
          '1': '#3F3D37',
          '2': '#6E685C',
          'R': '#D94E28'
        });
      } else if (obs.type === 'spikes') {
        const teeth = Math.max(3, Math.floor(obs.width / 12));
        const toothW = obs.width / teeth;
        for (let i = 0; i < teeth; i++) {
          const tx = sx + i * toothW;
          drawPixelRect(tx + 1, sy + obs.height * 0.5, toothW - 2, obs.height * 0.5, '#3F3D37');
          drawPixelRect(tx + toothW * 0.25, sy + obs.height * 0.2, toothW * 0.5, obs.height * 0.35, '#6E685C');
          drawPixelRect(tx + toothW * 0.36, sy, Math.max(3, toothW * 0.28), obs.height * 0.3, '#D94E28');
        }
      } else if (obs.type === 'wall') {
        // Architectural monolith barrier with terracotta hazard bands
        drawPixelRect(sx, sy, obs.width, obs.height, '#262420');
        drawPixelRect(sx + 2, sy + 2, 4, obs.height - 4, '#3D3A34');
        ctx.strokeStyle = '#D94E28';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 1, sy + 1, obs.width - 2, obs.height - 2);

        const glow = 0.65 + 0.30 * Math.sin(simTime * 5);
        ctx.fillStyle = `rgba(217, 78, 40, ${glow.toFixed(2)})`;
        ctx.fillRect(Math.round(sx + 4), Math.round(sy + 2), obs.width - 8, 4);

        for (let wy = sy + 14; wy < sy + obs.height - 10; wy += 18) {
          drawPixelRect(sx + 6, wy, obs.width - 12, 5, '#D94E28');
        }

        // Crisp height tag
        drawPixelRect(sx + obs.width * 0.5 - 22, sy - 20, 44, 15, '#1C1B18');
        ctx.strokeStyle = '#D94E28';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx + obs.width * 0.5 - 22, sy - 20, 44, 15);
        ctx.fillStyle = '#FFFDF8';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${obs.height}px`, sx + obs.width * 0.5, sy - 9);
      }
    }
  }

  function drawEnemies(state) {
    const { entities, dino } = state;
    for (const enemy of entities.enemies) {
      if (!enemy.alive) continue;
      const sx = toScreenX(enemy.x, dino.x);
      if (sx + enemy.width < -40 || sx > LOGICAL_WIDTH + 40) continue;
      const sy = toScreenY(enemy.y, enemy.height);

      const f = Math.floor(enemy.animTime * 12) % DRONE_FRAMES.length;
      const flash = enemy.hitFlashTimer > 0;
      drawSpriteMatrix(ctx, DRONE_FRAMES[f], sx, sy, 2, {
        'C': flash ? '#FFFFFF' : '#75B9F2',
        'R': flash ? '#FFFFFF' : '#E85D68',
        'W': '#FFFFFF',
        '2': '#475569',
        '3': '#1E293B'
      });

      const hpRatio = enemy.hp / enemy.maxHp;
      drawPixelRect(sx + 2, sy - 7, enemy.width - 4, 3, '#253344');
      drawPixelRect(sx + 2, sy - 7, (enemy.width - 4) * hpRatio, 3, '#E85D68');
    }
  }

  function drawItems(state, { reducedMotion }) {
    const { entities, dino, simTime } = state;
    for (const item of entities.items) {
      if (item.collected) continue;
      const sx = toScreenX(item.x, dino.x);
      if (sx + item.width < -40 || sx > LOGICAL_WIDTH + 40) continue;
      const bob = reducedMotion ? 0 : Math.sin(simTime * 5 + item.bobPhase) * 4;
      const sy = toScreenY(item.y + bob, item.height);

      if (item.type === 'coin') {
        const cf = Math.floor(simTime * 8 + item.bobPhase) % COIN_FRAMES.length;
        drawSpriteMatrix(ctx, COIN_FRAMES[cf], sx + 2, sy + 2, 2.5, {
          'G': '#F5CC62',
          '2': '#B45309',
          'W': '#FEF3C7'
        });
      } else if (item.type === 'health') {
        drawSpriteMatrix(ctx, HEALTH_SPRITE, sx + 2, sy + 2, 2.5, {
          '1': '#A3E635',
          '3': '#1E293B',
          'W': '#ECFCCB'
        });
      } else if (item.type === 'shield') {
        drawSpriteMatrix(ctx, SHIELD_SPRITE, sx + 2, sy + 2, 2.5, {
          'C': '#75B9F2',
          '2': '#2563EB',
          'W': '#E6EDF5'
        });
      } else if (item.type === 'time_warp') {
        drawSpriteMatrix(ctx, WARP_SPRITE, sx + 2, sy + 2, 2.5, {
          'C': '#75B9F2',
          'G': '#F5CC62',
          '2': '#B45309',
          'W': '#E6EDF5'
        });
      }
    }
  }

  function drawProjectiles(state) {
    const { combat, dino } = state;
    for (const p of combat.projectiles) {
      const sx = toScreenX(p.x, dino.x);
      const sy = toScreenY(p.y, p.height);
      // Glowing laser bolt with fade trail
      drawPixelRect(sx - 12, sy + 1, 12, p.height - 2, 'rgba(117, 185, 242, 0.35)');
      drawPixelRect(sx, sy, p.width, p.height, '#75B9F2');
      drawPixelRect(sx + 4, sy + 1, p.width - 5, p.height - 2, '#FFFFFF');
    }
  }

  function drawZoneGates(state) {
    if (state.stage) {
      if (state.stage.finishX) {
        const fx = toScreenX(state.stage.finishX, state.dino.x);
        if (fx >= -80 && fx <= LOGICAL_WIDTH + 80) {
          drawPixelRect(fx - 2, GROUND_Y - 120, 4, 120, '#75B9F2');
          ctx.fillStyle = '#75B9F2';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('ROUTE END', fx, GROUND_Y - 128);
        }
      }
      return;
    }

    for (const z of UNIFIED_ZONES) {
      if (z.startX <= 0) continue;
      const gx = toScreenX(z.startX, state.dino.x);
      if (gx < -80 || gx > LOGICAL_WIDTH + 80) continue;

      // Dual-pillar arcade portal beam
      ctx.fillStyle = 'rgba(163, 230, 53, 0.12)';
      ctx.fillRect(Math.round(gx - 6), GROUND_Y - 128, 12, 128);
      drawPixelRect(gx - 6, GROUND_Y - 128, 2, 128, '#A3E635');
      drawPixelRect(gx + 4, GROUND_Y - 128, 2, 128, '#A3E635');
      drawPixelRect(gx - 70, GROUND_Y - 148, 140, 18, '#131C28');
      ctx.strokeStyle = '#A3E635';
      ctx.lineWidth = 1;
      ctx.strokeRect(gx - 70, GROUND_Y - 148, 140, 18);

      ctx.fillStyle = '#A3E635';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`ZONE ${z.code}: ${z.name}`, gx, GROUND_Y - 135);
    }
  }

  function drawParticlesAndText(state, { reducedMotion }) {
    if (!reducedMotion) {
      for (const p of state.particles) {
        const sx = toScreenX(p.x, state.dino.x);
        const sy = toScreenY(p.y, 4);
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        drawPixelRect(sx, sy, 4, 4, p.color);
      }
      ctx.globalAlpha = 1;
    }

    for (const ft of state.floatingTexts || []) {
      const sx = toScreenX(ft.x, state.dino.x);
      const sy = toScreenY(ft.y, 12);
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, Math.round(sx), Math.round(sy));
    }
    ctx.globalAlpha = 1;
  }

  return {
    render(state, prefs = { reducedMotion: false }) {
      ctx.save();
      if (!prefs.reducedMotion && state.shakeTimer > 0 && state.shakeIntensity > 0) {
        const sx = (Math.sin(state.simTime * 80) * state.shakeIntensity);
        const sy = (Math.cos(state.simTime * 95) * state.shakeIntensity * 0.6);
        ctx.translate(Math.round(sx), Math.round(sy));
      }

      drawBackground(state, prefs);
      drawZoneGates(state);
      drawItems(state, prefs);
      drawObstacles(state);
      drawEnemies(state);
      drawProjectiles(state);
      drawDino(state, prefs);
      drawParticlesAndText(state, prefs);

      ctx.restore();
    }
  };
}
