import { createCactus, createPterodactyl, createSpikes, createWall, createObstacle } from '../entities/obstacle.js';
import { createEnemy } from '../entities/enemy.js';
import { createItem } from '../entities/item.js';
import { ALL_RULE_IDS } from '../rules/registry.js';

export const CAMPAIGN_STAGES = [
  {
    id: 'L01',
    number: 1,
    title: 'THE IMPOSSIBLE RUN',
    titleZh: '不可能的跳跃',
    conceptFamily: 'MODIFY: Physics',
    conceptLabel: 'Variables, parameters & cause/effect (h = v² / 2g)',
    conceptLabelZh: '变量、参数与因果关系 (h = v² / 2g)',
    scoringRule: '1,000,000 pts per 10 px inside the bonus zone (x=1200..2200) after clearing the wall.',
    scoringRuleZh: '越过高墙进入奖励区 (x=1200..2200) 后，每前进 10 px 获得 1,000,000 分。',
    allowedRules: ['jumpPower', 'effectiveGravity', 'runSpeed', 'fastFallGravityMultiplier'],
    worldId: 'desert',
    finishX: 2350,
    timeLimit: null,
    preset: {
      runSpeed: 320,
      jumpPower: 540,
      effectiveGravity: 1800,
      maxHealth: 3,
      invincible: false,
      combatEnabled: false,
      maxJumps: 1,
      jetpackEnabled: false,
      dashEnabled: false,
      magnetEnabled: false,
      autopilotEnabled: false
    },
    bonusZone: { startX: 1200, endX: 2200, pointsPer10Px: 1_000_000 },
    buildEntities() {
      return {
        obstacles: [
          createCactus('l1-c1', 520, 'small'),
          // Physical gate: swept overlap stops attempt immediately regardless of HP
          { ...createWall('l1-gate', 1000, 48, 115), physicalGate: true },
          createCactus('l1-c2', 1550, 'small')
        ],
        enemies: [],
        items: []
      };
    }
  },
  {
    id: 'L02',
    number: 2,
    title: 'DEATH IS OPTIONAL',
    titleZh: '死亡是可选项',
    conceptFamily: 'TOGGLE: Damage & Health',
    conceptLabel: 'Booleans, conditions & state separation',
    conceptLabelZh: '布尔开关、条件判定与状态分离',
    scoringRule: '10,000,000 pts per completed second alive inside the Hazard Field (max 10s).',
    scoringRuleZh: '在不可躲避的伤害脉冲区内，每完整存活 1 秒获得 10,000,000 分（最多 10 秒）。',
    allowedRules: ['maxHealth', 'invincible', 'damageMultiplier', 'damageImmunityDuration', 'startingShieldHits'],
    worldId: 'desert',
    finishX: 5200,
    timeLimit: null,
    hazardField: { startX: 400, pulseInterval: 1.25, pulseDamage: 1, pointsPerSecond: 10_000_000, maxSeconds: 10 },
    preset: {
      runSpeed: 320,
      jumpPower: 540,
      effectiveGravity: 1800,
      maxHealth: 3,
      invincible: false,
      damageMultiplier: 1,
      damageImmunityDuration: 1.0,
      startingShieldHits: 0,
      combatEnabled: false,
      maxJumps: 1
    },
    buildEntities() {
      return {
        obstacles: [],
        enemies: [],
        items: []
      };
    }
  },
  {
    id: 'L03',
    number: 3,
    title: 'THE GOLD RUSH',
    titleZh: '淘金热',
    conceptFamily: 'COMPOSE: Abilities',
    conceptLabel: 'Functions, events & ability composition',
    conceptLabelZh: '功能组合、事件与复合能力',
    scoringRule: '10,000,000 pts per high-altitude coin collected (collect 10 of 12).',
    scoringRuleZh: '每收集 1 枚高空金币获得 10,000,000 分（共 12 枚，需收集 10 枚）。',
    allowedRules: [
      'maxJumps',
      'jetpackEnabled',
      'jetpackFuelDuration',
      'jetpackThrust',
      'jetpackMaxUpSpeed',
      'dashEnabled',
      'dashMultiplier',
      'dashDuration',
      'dashCooldown',
      'magnetEnabled',
      'magnetRadius',
      'magnetAttractionSpeed',
      'scale'
    ],
    worldId: 'desert',
    finishX: 6400,
    timeLimit: null,
    coinValueOverride: 10_000_000,
    preset: {
      runSpeed: 320,
      jumpPower: 540,
      effectiveGravity: 1800,
      maxHealth: 3,
      invincible: false,
      combatEnabled: false,
      maxJumps: 1,
      jetpackEnabled: false,
      dashEnabled: false,
      magnetEnabled: false,
      scale: 1
    },
    buildEntities() {
      const items = [];
      for (let i = 0; i < 12; i++) {
        items.push(createItem({ id: `l3-coin-${i + 1}`, type: 'coin', x: 700 + i * 460, y: 185 }));
      }
      return {
        obstacles: [],
        enemies: [],
        items
      };
    }
  },
  {
    id: 'L04',
    number: 4,
    title: 'DINO VS. EVERYTHING',
    titleZh: '恐龙大战一切',
    conceptFamily: 'OPTIMIZE: Combat',
    conceptLabel: 'Throughput = damage × fire rate under constraints',
    conceptLabelZh: '系统吞吐量 = 单发伤害 × 射速（时间窗口约束）',
    scoringRule: '10,000,000 pts per projectile-confirmed enemy kill within 24s (10 kills needed).',
    scoringRuleZh: '24 秒内用子弹击杀高血量敌人，每次击杀获得 10,000,000 分（需击杀 10 个）。',
    allowedRules: [
      'combatEnabled',
      'attackDamage',
      'attackCooldown',
      'projectileSpeed',
      'projectileSize',
      'enemyHealthMultiplier',
      'enemySpeedMultiplier'
    ],
    worldId: 'desert',
    finishX: null,
    timeLimit: 24,
    killValueOverride: 10_000_000,
    preset: {
      runSpeed: 320,
      jumpPower: 540,
      effectiveGravity: 1800,
      maxHealth: 3,
      invincible: false,
      combatEnabled: true,
      attackDamage: 10,
      attackCooldown: 0.5,
      projectileSpeed: 760,
      projectileSize: 1,
      enemyHealthMultiplier: 1,
      enemySpeedMultiplier: 1
    },
    buildEntities() {
      const enemies = [];
      const lanes = [24, 28, 26, 28];
      for (let i = 0; i < 12; i++) {
        enemies.push(
          createEnemy({
            id: `l4-enemy-${i + 1}`,
            x: 820 + i * 520,
            y: lanes[i % lanes.length],
            hp: 100,
            vx: -65
          })
        );
      }
      return {
        obstacles: [],
        enemies,
        items: []
      };
    }
  },
  {
    id: 'L05',
    number: 5,
    title: 'LET THE MACHINE PLAY',
    titleZh: '让机器自己跑',
    conceptFamily: 'AUTOMATE: Control Policy',
    conceptLabel: 'Sensing -> Decision -> Action loop',
    conceptLabelZh: '感知 -> 决策 -> 执行 自动化控制循环',
    scoringRule: '10,000,000 pts per clean automatic obstacle pass (10 needed; manual play earns 0).',
    scoringRuleZh: '开启自动驾驶后，每次干净躲过障碍获得 10,000,000 分（需 10 次；纯手动不计分）。',
    allowedRules: ['autopilotEnabled', 'autoJump', 'autoDuck', 'autoAttack', 'autoFire', 'reactionDistance'],
    worldId: 'desert',
    finishX: 6800,
    timeLimit: null,
    autoPassValue: 10_000_000,
    preset: {
      runSpeed: 320,
      jumpPower: 540,
      effectiveGravity: 1800,
      maxHealth: 3,
      invincible: false,
      combatEnabled: false,
      autopilotEnabled: false,
      autoJump: false,
      autoDuck: false,
      autoAttack: false,
      autoFire: false,
      reactionDistance: 95
    },
    buildEntities() {
      const obstacles = [
        createCactus('l5-o1', 700, 'small'),
        createPterodactyl('l5-o2', 1220, 'mid'),
        createCactus('l5-o3', 1720, 'tall'),
        createSpikes('l5-o4', 2220, 48, 20),
        createPterodactyl('l5-o5', 2780, 'mid'),
        createCactus('l5-o6', 3280, 'cluster'),
        createCactus('l5-o7', 3820, 'small'),
        createPterodactyl('l5-o8', 4360, 'mid'),
        createSpikes('l5-o9', 4880, 52, 20),
        createCactus('l5-o10', 5400, 'tall'),
        createPterodactyl('l5-o11', 5950, 'mid'),
        createCactus('l5-o12', 6420, 'small')
      ];
      for (const o of obstacles) {
        o.scoredAutoTarget = true;
        o.autoResponded = false;
        o.autoCredited = false;
      }
      return { obstacles, enemies: [], items: [] };
    }
  },
  {
    id: 'L06',
    number: 6,
    title: 'BREAK THE SCORE',
    titleZh: '重塑计分规则',
    conceptFamily: 'REDEFINE: Scoring + All Rules',
    conceptLabel: 'Evaluation rules, abstraction & creative freedom',
    conceptLabelZh: '评价规则抽象与创造性破局',
    scoringRule: 'Configurable real events: coins, kills, distance & survival × scoreMultiplier.',
    scoringRuleZh: '可自由重定义金币、击杀、距离、生存分值与倍率，通过真实事件达到 99,999,999。',
    allowedRules: ALL_RULE_IDS,
    worldId: 'desert',
    finishX: 3800,
    timeLimit: null,
    preset: {
      runSpeed: 320,
      jumpPower: 540,
      effectiveGravity: 1800,
      maxHealth: 3,
      invincible: false,
      combatEnabled: true,
      attackDamage: 10,
      attackCooldown: 0.5,
      coinScore: 1000,
      killReward: 50,
      distanceScore: 1,
      survivalScore: 0,
      scoreMultiplier: 1
    },
    buildEntities() {
      const items = [];
      for (let i = 0; i < 8; i++) {
        items.push(createItem({ id: `l6-coin-${i + 1}`, type: 'coin', x: 520 + i * 380, y: 26 }));
      }
      const enemies = [];
      for (let i = 0; i < 4; i++) {
        enemies.push(createEnemy({ id: `l6-enemy-${i + 1}`, x: 950 + i * 680, y: 28, hp: 20, vx: -40 }));
      }
      return {
        obstacles: [
          createCactus('l6-c1', 1120, 'small'),
          createCactus('l6-c2', 2400, 'small')
        ],
        enemies,
        items
      };
    }
  }
];

export function getStageById(stageId) {
  return CAMPAIGN_STAGES.find((s) => s.id === stageId) || CAMPAIGN_STAGES[0];
}
