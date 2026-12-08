/**
 * Deterministic local autopilot system (L05 & Free Lab).
 * Inspects actual obstacle/enemy entities within rules.reactionDistance and
 * emits legal game inputs without any per-frame LLM calls.
 */
export function computeAutopilotInput(state) {
  const { rules, dino, entities, combat } = state;
  if (!rules.autopilotEnabled) {
    return {
      input: { jump: false, jumpEdge: false, duck: false, dash: false, attack: false },
      respondedObstacleIds: []
    };
  }

  let jump = false;
  let duck = false;
  let attack = false;
  const respondedObstacleIds = [];

  // Combat automation
  if (rules.combatEnabled) {
    if (rules.autoFire && combat.cooldownTimer <= 0) {
      attack = true;
    } else if (rules.autoAttack && combat.cooldownTimer <= 0) {
      for (const enemy of entities.enemies) {
        if (!enemy.alive) continue;
        const dist = enemy.x - (dino.x + dino.width);
        if (dist > 0 && dist <= Math.max(260, rules.reactionDistance * 2.5)) {
          attack = true;
          break;
        }
      }
    }
  }

  // Obstacle sensing
  const reactDist = rules.reactionDistance;
  for (const obs of entities.obstacles) {
    const dist = obs.x - (dino.x + dino.width);
    const isMidFlyer = obs.type === 'pterodactyl' && obs.y >= 26 && obs.y <= 46;
    const isLowHazard = !isMidFlyer && obs.y < 34;

    if (isMidFlyer && rules.autoDuck) {
      if (dist > -(obs.width + dino.width + 10) && dist <= reactDist) {
        duck = true;
        respondedObstacleIds.push(obs.id);
      }
    } else if (isLowHazard && rules.autoJump) {
      if (dist > 0 && dist <= reactDist && dino.grounded) {
        jump = true;
        respondedObstacleIds.push(obs.id);
      }
    }
  }

  return {
    input: {
      jump,
      jumpEdge: jump,
      duck,
      dash: false,
      attack
    },
    respondedObstacleIds
  };
}
