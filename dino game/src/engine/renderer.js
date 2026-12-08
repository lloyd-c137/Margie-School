/**
 * Terminal Arcade Canvas 2D Renderer.
 * Logical viewport: 960 x 380, ground baseline at y = 310 (so height above ground y=0 maps to screenY = 310).
 * Keeps logical physics completely independent of CSS display scaling.
 */

export const LOGICAL_WIDTH = 960;
export const LOGICAL_HEIGHT = 380;
export const GROUND_Y = 310;
export const DINO_SCREEN_X = 120;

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

  function drawBackground(state, { reducedMotion }) {
    const { rules, worldTime, dino } = state;
    const isMoon = rules.worldId === 'moon';

    // Day/Night blend in Desert
    let nightFactor = 1;
    if (!isMoon && rules.dayNightCycle && rules.dayNightPeriod > 0) {
      const phase = (worldTime % rules.dayNightPeriod) / rules.dayNightPeriod;
      nightFactor = 0.5 + 0.5 * Math.cos(phase * Math.PI * 2);
    }

    if (isMoon) {
      ctx.fillStyle = '#05080F';
    } else {
      // Interpolate between #080D14 (night) and #101D2E (day)
      const r = Math.round(8 + (1 - nightFactor) * 10);
      const g = Math.round(13 + (1 - nightFactor) * 18);
      const b = Math.round(20 + (1 - nightFactor) * 28);
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    }
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Subtle terminal grid
    ctx.strokeStyle = isMoon ? 'rgba(117, 185, 242, 0.045)' : 'rgba(163, 230, 53, 0.035)';
    ctx.lineWidth = 1;
    const gridOffset = -(dino.x * 0.25) % 48;
    for (let gx = gridOffset; gx < LOGICAL_WIDTH; gx += 48) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, GROUND_Y);
      ctx.stroke();
    }

    // Celestial body (Moon / Sun or Earth in Moon world)
    if (isMoon) {
      // Distant Earth
      drawPixelRect(760, 52, 42, 42, '#1A365D');
      drawPixelRect(764, 56, 22, 16, '#3B82F6');
      drawPixelRect(776, 72, 18, 12, '#75B9F2');
    } else {
      const celestialY = 46 + (1 - nightFactor) * 18;
      if (nightFactor > 0.45) {
        drawPixelRect(780, celestialY, 24, 24, '#E6EDF5');
        drawPixelRect(786, celestialY + 4, 14, 14, '#080D14'); // crescent cutout
      } else {
        drawPixelRect(780, celestialY, 26, 26, '#F5CC62');
      }
    }

    // Stars
    if (!reducedMotion) {
      ctx.fillStyle = isMoon ? 'rgba(230, 237, 245, 0.55)' : `rgba(230, 237, 245, ${0.15 + nightFactor * 0.4})`;
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 173 - dino.x * 0.05) % LOGICAL_WIDTH + LOGICAL_WIDTH) % LOGICAL_WIDTH;
        const sy = 24 + ((i * 67) % 150);
        ctx.fillRect(Math.round(sx), sy, 2, 2);
      }
    }

    // Parallax terrain ridges
    const ridgeColor = isMoon ? '#0E1726' : '#0F1824';
    const ridgeScroll = -(dino.x * 0.18) % 240;
    ctx.fillStyle = ridgeColor;
    for (let rx = ridgeScroll - 240; rx < LOGICAL_WIDTH + 240; rx += 240) {
      if (isMoon) {
        ctx.fillRect(rx + 20, GROUND_Y - 26, 80, 26);
        ctx.fillRect(rx + 40, GROUND_Y - 38, 40, 12);
        ctx.fillRect(rx + 150, GROUND_Y - 18, 60, 18);
      } else {
        ctx.fillRect(rx + 30, GROUND_Y - 32, 90, 32);
        ctx.fillRect(rx + 50, GROUND_Y - 48, 50, 16);
        ctx.fillRect(rx + 165, GROUND_Y - 22, 55, 22);
      }
    }

    // Ground horizon line
    const terrainColor = isMoon ? '#75B9F2' : '#8A9BAE';
    drawPixelRect(0, GROUND_Y, LOGICAL_WIDTH, 2, terrainColor);

    // Ground pebbles / craters
    ctx.fillStyle = isMoon ? 'rgba(117, 185, 242, 0.25)' : 'rgba(138, 155, 174, 0.35)';
    const groundScroll = -(dino.x) % 120;
    for (let gx = groundScroll - 120; gx < LOGICAL_WIDTH + 120; gx += 120) {
      ctx.fillRect(Math.round(gx + 14), GROUND_Y + 8, 14, 2);
      ctx.fillRect(Math.round(gx + 54), GROUND_Y + 16, 6, 2);
      ctx.fillRect(Math.round(gx + 88), GROUND_Y + 10, 22, 2);
    }

    // Time Warp subtle frame tint
    if (state.powerups.timeWarpTimer > 0) {
      ctx.strokeStyle = 'rgba(117, 185, 242, 0.45)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, LOGICAL_WIDTH - 4, LOGICAL_HEIGHT - 4);
    }
  }

  function drawDino(state) {
    const { dino, health, rules } = state;
    const x = DINO_SCREEN_X;
    const y = toScreenY(dino.y, dino.height);

    // Blink during post-hit immunity
    if (health.immunityTimer > 0 && Math.floor(health.immunityTimer * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    const bodyColor =
      dino.hurtFlashTimer > 0
        ? '#E85D68'
        : rules.invincible
        ? '#75B9F2'
        : '#A3E635';
    const shadeColor =
      dino.hurtFlashTimer > 0
        ? '#A63A43'
        : rules.invincible
        ? '#3B82F6'
        : '#65A30D';
    const eyeColor = '#080D14';

    if (dino.ducking && dino.grounded) {
      // Crouch 42 x 22 pixel silhouette
      drawPixelRect(x + 2, y + 6, 22, 12, bodyColor); // torso
      drawPixelRect(x, y + 8, 6, 6, shadeColor); // tail
      drawPixelRect(x + 24, y + 2, 16, 12, bodyColor); // stretched head
      drawPixelRect(x + 34, y + 5, 3, 3, eyeColor); // eye
      drawPixelRect(x + 26, y + 11, 12, 2, shadeColor); // jaw
      const stride = Math.floor(dino.animTime * 14) % 2;
      drawPixelRect(x + 8 + stride * 4, y + 18, 4, 4, bodyColor);
      drawPixelRect(x + 18 - stride * 4, y + 18, 4, 4, shadeColor);
    } else {
      // Standing / Running / Jumping 32 x 40 pixel silhouette
      // Head
      drawPixelRect(x + 14, y, 18, 13, bodyColor);
      drawPixelRect(x + 25, y + 3, 3, 3, eyeColor);
      drawPixelRect(x + 18, y + 10, 12, 3, shadeColor);
      // Neck & Torso
      drawPixelRect(x + 8, y + 12, 16, 17, bodyColor);
      drawPixelRect(x + 24, y + 17, 5, 4, shadeColor); // arm
      // Tail
      drawPixelRect(x, y + 15, 8, 8, bodyColor);
      drawPixelRect(x, y + 13, 4, 4, shadeColor);
      // Legs
      if (!dino.grounded) {
        drawPixelRect(x + 9, y + 29, 5, 8, bodyColor);
        drawPixelRect(x + 17, y + 29, 5, 6, shadeColor);
      } else {
        const frame = Math.floor(dino.animTime * 14) % 2;
        if (frame === 0) {
          drawPixelRect(x + 9, y + 29, 5, 11, bodyColor);
          drawPixelRect(x + 17, y + 29, 5, 7, shadeColor);
        } else {
          drawPixelRect(x + 9, y + 29, 5, 7, shadeColor);
          drawPixelRect(x + 17, y + 29, 5, 11, bodyColor);
        }
      }
    }

    ctx.globalAlpha = 1;

    // Active Shield ring
    if (health.shieldHits > 0) {
      ctx.strokeStyle = '#75B9F2';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 5, y - 5, dino.width + 10, dino.height + 10);
    }
  }

  function drawObstacles(state) {
    const { entities, dino } = state;

    for (const obs of entities.obstacles) {
      const sx = toScreenX(obs.x, dino.x);
      if (sx + obs.width < -60 || sx > LOGICAL_WIDTH + 60) continue;
      const sy = toScreenY(obs.y, obs.height);

      if (obs.type === 'cactus') {
        drawPixelRect(sx + obs.width * 0.32, sy, obs.width * 0.36, obs.height, '#8A9BAE');
        drawPixelRect(sx, sy + 10, obs.width * 0.28, 12, '#8A9BAE');
        drawPixelRect(sx + obs.width * 0.72, sy + 6, obs.width * 0.28, 14, '#8A9BAE');
        drawPixelRect(sx + obs.width * 0.36, sy + 2, 3, obs.height - 4, '#A3E635');
      } else if (obs.type === 'pterodactyl') {
        const flap = Math.floor(obs.animTime * 9) % 2;
        drawPixelRect(sx + 6, sy + 9, 24, 9, '#8A9BAE');
        drawPixelRect(sx, sy + 11, 8, 5, '#E85D68'); // beak
        if (flap === 0) {
          drawPixelRect(sx + 12, sy, 14, 9, '#E6EDF5');
        } else {
          drawPixelRect(sx + 12, sy + 16, 14, 8, '#E6EDF5');
        }
      } else if (obs.type === 'spikes') {
        const teeth = Math.max(2, Math.floor(obs.width / 12));
        const toothW = obs.width / teeth;
        for (let i = 0; i < teeth; i++) {
          const tx = sx + i * toothW;
          drawPixelRect(tx + 1, sy + obs.height * 0.45, toothW - 2, obs.height * 0.55, '#8A9BAE');
          drawPixelRect(tx + toothW * 0.25, sy, toothW * 0.5, obs.height * 0.5, '#E85D68');
        }
      } else if (obs.type === 'wall') {
        drawPixelRect(sx, sy, obs.width, obs.height, '#1D2939');
        ctx.strokeStyle = '#E85D68';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx + 1, sy + 1, obs.width - 2, obs.height - 2);
        // Hazard stripes
        for (let wy = sy + 8; wy < sy + obs.height - 8; wy += 16) {
          drawPixelRect(sx + 4, wy, obs.width - 8, 5, '#E85D68');
        }
        // Height readout
        ctx.fillStyle = '#E6EDF5';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${obs.height}px`, sx + obs.width * 0.5, sy - 6);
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

      const core = enemy.hitFlashTimer > 0 ? '#FFFFFF' : '#E85D68';
      drawPixelRect(sx + 4, sy + 4, enemy.width - 8, enemy.height - 8, '#253344');
      drawPixelRect(sx + 10, sy + 8, enemy.width - 20, enemy.height - 16, core);
      drawPixelRect(sx, sy + 10, 6, 6, '#75B9F2');
      drawPixelRect(sx + enemy.width - 6, sy + 10, 6, 6, '#75B9F2');

      // HP bar
      const hpRatio = enemy.hp / enemy.maxHp;
      drawPixelRect(sx, sy - 7, enemy.width, 3, '#253344');
      drawPixelRect(sx, sy - 7, enemy.width * hpRatio, 3, '#E85D68');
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
        drawPixelRect(sx + 4, sy + 2, 14, 18, '#F5CC62');
        drawPixelRect(sx + 8, sy + 5, 6, 12, '#080D14');
      } else if (item.type === 'health') {
        drawPixelRect(sx + 2, sy + 2, 18, 18, '#131C28');
        drawPixelRect(sx + 8, sy + 5, 6, 12, '#A3E635');
        drawPixelRect(sx + 5, sy + 8, 12, 6, '#A3E635');
      } else if (item.type === 'shield') {
        drawPixelRect(sx + 3, sy + 2, 16, 18, '#75B9F2');
        drawPixelRect(sx + 7, sy + 6, 8, 10, '#080D14');
      } else if (item.type === 'time_warp') {
        drawPixelRect(sx + 3, sy + 2, 16, 4, '#75B9F2');
        drawPixelRect(sx + 6, sy + 6, 10, 10, '#E6EDF5');
        drawPixelRect(sx + 3, sy + 16, 16, 4, '#75B9F2');
      }
    }
  }

  function drawProjectiles(state) {
    const { combat, dino } = state;
    for (const p of combat.projectiles) {
      const sx = toScreenX(p.x, dino.x);
      const sy = toScreenY(p.y, p.height);
      drawPixelRect(sx, sy, p.width, p.height, '#75B9F2');
      drawPixelRect(sx + 4, sy + 1, p.width - 6, p.height - 2, '#E6EDF5');
    }
  }

  function drawMissionFinishLine(state) {
    if (!state.mission) return;
    const fx = toScreenX(state.mission.finishX, state.dino.x);
    if (fx < -40 || fx > LOGICAL_WIDTH + 40) return;

    drawPixelRect(fx, GROUND_Y - 120, 4, 120, '#A3E635');
    for (let i = 0; i < 4; i++) {
      drawPixelRect(fx + 4, GROUND_Y - 120 + i * 10, 18, 10, i % 2 === 0 ? '#A3E635' : '#131C28');
    }
    ctx.fillStyle = '#A3E635';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('FINISH', fx + 12, GROUND_Y - 128);
  }

  function drawParticles(state, { reducedMotion }) {
    if (reducedMotion) return;
    for (const p of state.particles) {
      const sx = toScreenX(p.x, state.dino.x);
      const sy = toScreenY(p.y, 4);
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      drawPixelRect(sx, sy, 4, 4, p.color);
    }
    ctx.globalAlpha = 1;
  }

  return {
    render(state, prefs = { reducedMotion: false }) {
      drawBackground(state, prefs);
      drawMissionFinishLine(state);
      drawItems(state, prefs);
      drawObstacles(state);
      drawEnemies(state);
      drawProjectiles(state);
      drawDino(state);
      drawParticles(state, prefs);
    }
  };
}
