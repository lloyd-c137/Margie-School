/**
 * Single Canonical Rule Registry & Validator.
 * Defines all typed rule IDs, finite bounds, stage permissions, and atomic validation.
 * No silent clamping of material out-of-range edits.
 */

export const RULE_REGISTRY = {
  // 1. Physics (L01+)
  jumpPower: {
    id: 'jumpPower',
    family: 'physics',
    type: 'number',
    min: 100,
    max: 1200,
    defaultValue: 540,
    unit: 'px/s',
    label: 'Jump Power',
    labelZh: '跳跃初速度'
  },
  effectiveGravity: {
    id: 'effectiveGravity',
    family: 'physics',
    type: 'number',
    min: 150,
    max: 4000,
    defaultValue: 1800,
    unit: 'px/s²',
    label: 'Gravity',
    labelZh: '重力加速度'
  },
  runSpeed: {
    id: 'runSpeed',
    family: 'physics',
    type: 'number',
    min: 100,
    max: 1200,
    defaultValue: 320,
    unit: 'px/s',
    label: 'Run Speed',
    labelZh: '奔跑速度'
  },
  fastFallGravityMultiplier: {
    id: 'fastFallGravityMultiplier',
    family: 'physics',
    type: 'number',
    min: 1,
    max: 6,
    defaultValue: 2.8,
    unit: 'x',
    label: 'Fast Fall Multiplier',
    labelZh: '快速下落倍率'
  },

  // 2. Damage & Health (L02+)
  maxHealth: {
    id: 'maxHealth',
    family: 'health',
    type: 'integer',
    min: 1,
    max: 100,
    defaultValue: 3,
    unit: 'HP',
    label: 'Max Health',
    labelZh: '最大生命值'
  },
  invincible: {
    id: 'invincible',
    family: 'health',
    type: 'boolean',
    defaultValue: false,
    unit: '',
    label: 'Invincible',
    labelZh: '无敌状态'
  },
  damageMultiplier: {
    id: 'damageMultiplier',
    family: 'health',
    type: 'number',
    min: 0,
    max: 3,
    defaultValue: 1,
    unit: 'x',
    label: 'Damage Multiplier',
    labelZh: '受伤倍率'
  },
  damageImmunityDuration: {
    id: 'damageImmunityDuration',
    family: 'health',
    type: 'number',
    min: 0,
    max: 5,
    defaultValue: 1.0,
    unit: 's',
    label: 'Post-Hit Immunity',
    labelZh: '受击保护时间'
  },
  startingShieldHits: {
    id: 'startingShieldHits',
    family: 'health',
    type: 'integer',
    min: 0,
    max: 10,
    defaultValue: 0,
    unit: 'hits',
    label: 'Starting Shield',
    labelZh: '初始护盾次数'
  },

  // 3. Abilities & Composition (L03+)
  maxJumps: {
    id: 'maxJumps',
    family: 'abilities',
    type: 'integer',
    min: 1,
    max: 10,
    defaultValue: 1,
    unit: 'jumps',
    label: 'Max Jumps',
    labelZh: '最大连跳次数'
  },
  jetpackEnabled: {
    id: 'jetpackEnabled',
    family: 'abilities',
    type: 'boolean',
    defaultValue: false,
    unit: '',
    label: 'Jetpack Enabled',
    labelZh: '喷气背包开关'
  },
  jetpackFuelDuration: {
    id: 'jetpackFuelDuration',
    family: 'abilities',
    type: 'number',
    min: 0.5,
    max: 10,
    defaultValue: 2.0,
    unit: 's',
    label: 'Jetpack Fuel',
    labelZh: '喷气燃料时长'
  },
  jetpackThrust: {
    id: 'jetpackThrust',
    family: 'abilities',
    type: 'number',
    min: 400,
    max: 3500,
    defaultValue: 2300,
    unit: 'px/s²',
    label: 'Jetpack Thrust',
    labelZh: '喷气推力'
  },
  jetpackMaxUpSpeed: {
    id: 'jetpackMaxUpSpeed',
    family: 'abilities',
    type: 'number',
    min: 120,
    max: 800,
    defaultValue: 340,
    unit: 'px/s',
    label: 'Jetpack Max Ascent',
    labelZh: '喷气最大上升速度'
  },
  dashEnabled: {
    id: 'dashEnabled',
    family: 'abilities',
    type: 'boolean',
    defaultValue: false,
    unit: '',
    label: 'Dash Enabled',
    labelZh: '冲刺开关'
  },
  dashMultiplier: {
    id: 'dashMultiplier',
    family: 'abilities',
    type: 'number',
    min: 1,
    max: 4,
    defaultValue: 2.0,
    unit: 'x',
    label: 'Dash Speed Multiplier',
    labelZh: '冲刺速度倍率'
  },
  dashDuration: {
    id: 'dashDuration',
    family: 'abilities',
    type: 'number',
    min: 0.1,
    max: 0.6,
    defaultValue: 0.25,
    unit: 's',
    label: 'Dash Duration',
    labelZh: '冲刺持续时间'
  },
  dashCooldown: {
    id: 'dashCooldown',
    family: 'abilities',
    type: 'number',
    min: 0.3,
    max: 5,
    defaultValue: 1.0,
    unit: 's',
    label: 'Dash Cooldown',
    labelZh: '冲刺冷却'
  },
  magnetEnabled: {
    id: 'magnetEnabled',
    family: 'abilities',
    type: 'boolean',
    defaultValue: false,
    unit: '',
    label: 'Coin Magnet',
    labelZh: '金币磁铁开关'
  },
  magnetRadius: {
    id: 'magnetRadius',
    family: 'abilities',
    type: 'number',
    min: 20,
    max: 500,
    defaultValue: 260,
    unit: 'px',
    label: 'Magnet Radius',
    labelZh: '磁铁吸附半径'
  },
  magnetAttractionSpeed: {
    id: 'magnetAttractionSpeed',
    family: 'abilities',
    type: 'number',
    min: 150,
    max: 1200,
    defaultValue: 560,
    unit: 'px/s',
    label: 'Magnet Pull Speed',
    labelZh: '磁铁吸附速度'
  },
  scale: {
    id: 'scale',
    family: 'abilities',
    type: 'number',
    min: 0.25,
    max: 3,
    defaultValue: 1.0,
    unit: 'x',
    label: 'Dino Scale',
    labelZh: '恐龙体型缩放'
  },

  // 4. Combat (L04+)
  combatEnabled: {
    id: 'combatEnabled',
    family: 'combat',
    type: 'boolean',
    defaultValue: false,
    unit: '',
    label: 'Weapon Enabled',
    labelZh: '武器开关'
  },
  attackDamage: {
    id: 'attackDamage',
    family: 'combat',
    type: 'number',
    min: 1,
    max: 1000,
    defaultValue: 10,
    unit: 'dmg',
    label: 'Attack Damage',
    labelZh: '攻击伤害'
  },
  attackCooldown: {
    id: 'attackCooldown',
    family: 'combat',
    type: 'number',
    min: 0.1,
    max: 5,
    defaultValue: 0.5,
    unit: 's',
    label: 'Attack Cooldown',
    labelZh: '攻击冷却'
  },
  projectileSpeed: {
    id: 'projectileSpeed',
    family: 'combat',
    type: 'number',
    min: 200,
    max: 2000,
    defaultValue: 760,
    unit: 'px/s',
    label: 'Projectile Speed',
    labelZh: '子弹速度'
  },
  projectileSize: {
    id: 'projectileSize',
    family: 'combat',
    type: 'number',
    min: 0.5,
    max: 4,
    defaultValue: 1,
    unit: 'x',
    label: 'Projectile Size',
    labelZh: '子弹大小倍率'
  },
  enemyHealthMultiplier: {
    id: 'enemyHealthMultiplier',
    family: 'combat',
    type: 'number',
    min: 0.1,
    max: 5,
    defaultValue: 1,
    unit: 'x',
    label: 'Enemy HP Multiplier',
    labelZh: '敌人血量倍率'
  },
  enemySpeedMultiplier: {
    id: 'enemySpeedMultiplier',
    family: 'combat',
    type: 'number',
    min: 0.1,
    max: 3,
    defaultValue: 1,
    unit: 'x',
    label: 'Enemy Speed Multiplier',
    labelZh: '敌人速度倍率'
  },

  // 5. Automation (L05+)
  autopilotEnabled: {
    id: 'autopilotEnabled',
    family: 'automation',
    type: 'boolean',
    defaultValue: false,
    unit: '',
    label: 'Autopilot Enabled',
    labelZh: '自动驾驶开关'
  },
  autoJump: {
    id: 'autoJump',
    family: 'automation',
    type: 'boolean',
    defaultValue: false,
    unit: '',
    label: 'Auto Jump',
    labelZh: '自动跳跃'
  },
  autoDuck: {
    id: 'autoDuck',
    family: 'automation',
    type: 'boolean',
    defaultValue: false,
    unit: '',
    label: 'Auto Duck',
    labelZh: '自动下蹲'
  },
  autoAttack: {
    id: 'autoAttack',
    family: 'automation',
    type: 'boolean',
    defaultValue: false,
    unit: '',
    label: 'Auto Attack',
    labelZh: '自动攻击'
  },
  autoFire: {
    id: 'autoFire',
    family: 'automation',
    type: 'boolean',
    defaultValue: false,
    unit: '',
    label: 'Auto Fire',
    labelZh: '自动连射'
  },
  reactionDistance: {
    id: 'reactionDistance',
    family: 'automation',
    type: 'number',
    min: 20,
    max: 500,
    defaultValue: 95,
    unit: 'px',
    label: 'Reaction Distance',
    labelZh: '反应触发距离'
  },

  // 6. Scoring (L06+)
  coinScore: {
    id: 'coinScore',
    family: 'scoring',
    type: 'integer',
    min: 0,
    max: 100000000,
    defaultValue: 25,
    unit: 'pts',
    label: 'Coin Score',
    labelZh: '金币分值'
  },
  killReward: {
    id: 'killReward',
    family: 'scoring',
    type: 'integer',
    min: 0,
    max: 100000000,
    defaultValue: 50,
    unit: 'pts',
    label: 'Kill Reward',
    labelZh: '击杀分值'
  },
  distanceScore: {
    id: 'distanceScore',
    family: 'scoring',
    type: 'integer',
    min: 0,
    max: 100000000,
    defaultValue: 1,
    unit: 'pts/10px',
    label: 'Distance Score',
    labelZh: '距离分值'
  },
  survivalScore: {
    id: 'survivalScore',
    family: 'scoring',
    type: 'integer',
    min: 0,
    max: 100000000,
    defaultValue: 0,
    unit: 'pts/s',
    label: 'Survival Score',
    labelZh: '生存每秒分值'
  },
  scoreMultiplier: {
    id: 'scoreMultiplier',
    family: 'scoring',
    type: 'number',
    min: 0,
    max: 100,
    defaultValue: 1,
    unit: 'x',
    label: 'Score Multiplier',
    labelZh: '全局分数倍率'
  },
  timeScale: {
    id: 'timeScale',
    family: 'abilities',
    type: 'number',
    min: 0.1,
    max: 2,
    defaultValue: 1,
    unit: 'x',
    label: 'World Time Scale',
    labelZh: '世界时间流速'
  }
};

export const ALL_RULE_IDS = Object.keys(RULE_REGISTRY);

export function validateSingleChange(ruleId, value, allowedRuleIds) {
  const def = RULE_REGISTRY[ruleId];
  if (!def) {
    return { ok: false, code: 'UNKNOWN_RULE', message: `Unknown rule: "${ruleId}"` };
  }
  if (allowedRuleIds && !allowedRuleIds.includes(ruleId)) {
    return {
      ok: false,
      code: 'LOCKED_RULE',
      message: `Rule "${ruleId}" is locked in this stage.`
    };
  }

  if (def.type === 'boolean') {
    if (typeof value !== 'boolean') {
      return { ok: false, code: 'INVALID_VALUE', message: `"${ruleId}" must be a boolean.` };
    }
    return { ok: true, value };
  }

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return { ok: false, code: 'INVALID_VALUE', message: `"${ruleId}" must be a finite number.` };
  }

  if (def.type === 'integer' && !Number.isInteger(value)) {
    return { ok: false, code: 'INVALID_VALUE', message: `"${ruleId}" must be an integer.` };
  }

  if (value < def.min || value > def.max) {
    return {
      ok: false,
      code: 'INVALID_VALUE',
      message: `"${ruleId}" must be between ${def.min} and ${def.max} ${def.unit}.`
    };
  }

  return { ok: true, value };
}

/**
 * Validates an atomic batch of changes against stage permissions and cross-field constraints.
 */
export function validateAtomicChanges(changes, currentRules, allowedRuleIds) {
  if (!Array.isArray(changes) || changes.length === 0) {
    return { ok: false, code: 'INVALID_VALUE', message: 'changes must be a non-empty array.' };
  }

  const candidate = { ...currentRules };
  const validated = [];

  for (const item of changes) {
    if (!item || typeof item !== 'object' || typeof item.rule !== 'string') {
      return { ok: false, code: 'INVALID_VALUE', message: 'Each change must have { rule, value }.' };
    }
    const res = validateSingleChange(item.rule, item.value, allowedRuleIds);
    if (!res.ok) {
      return res; // Fail atomically on first locked/invalid rule
    }
    candidate[item.rule] = res.value;
    validated.push({ rule: item.rule, value: res.value });
  }

  // Cross-field validation: prevent absurd combinations
  const peakJump = (candidate.jumpPower * candidate.jumpPower) / (2 * candidate.effectiveGravity);
  if (peakJump > 5000) {
    return {
      ok: false,
      code: 'INVALID_COMBINATION',
      message: `Combination of jumpPower (${candidate.jumpPower}) and effectiveGravity (${candidate.effectiveGravity}) yields excessive jump height (${Math.round(peakJump)} px).`
    };
  }

  if (candidate.runSpeed * (candidate.dashEnabled ? candidate.dashMultiplier : 1) > 3600) {
    return {
      ok: false,
      code: 'INVALID_COMBINATION',
      message: 'Combined runSpeed and dashMultiplier exceeds maximum safe simulation speed (3600 px/s).'
    };
  }

  return { ok: true, validated, candidate };
}
