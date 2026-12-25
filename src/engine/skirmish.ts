import { arena, arenaRocks, inStrikeRange, type ArenaLayout } from './arena.ts';
export { arena };

type Cell = { x: number; y: number };
type Unit = Cell & { hp: number; max: number };
export type EnemyKind = 'scorpion' | 'lizard' | 'flameBeast';
export type EnemyUnit = Unit & {
  id: string;
  name: string;
  kind: EnemyKind;
  elite?: boolean;
  bite: number;
  phase: 'hunt' | 'windup' | 'recover';
  aim: Cell | null;
};

export type Battle = {
  tick: number;
  layout?: ArenaLayout;
  hero: Unit & {
    energy: number;
    skill: number;
    dodge: number;
    flame?: number;
    guard?: number;
    hasFlame?: boolean;
    shield?: boolean;
  };
  enemy: Unit & { phase: 'hunt' | 'windup' | 'recover'; aim: Cell | null };
  enemies?: EnemyUnit[];
  damage: number;
  bite: number;
  outcome: null | 'won' | 'lost' | 'escaped';
  log: string[];
};

type Move = 'left' | 'right' | 'up' | 'down';
type Action = { label: string; description: string } & (
  | { id: Move; dx: number; dy: number }
  | { id: 'attack' | 'skill' | 'flame' | 'guard' | 'dodge' | 'rest' | 'escape' }
);
export type CombatAction = Action['id'];
export type EncounterId = 'gorge' | 'tower';

const distance = (a: Cell, b: Cell) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function isBlocked(layout: ArenaLayout, x: number, y: number): boolean {
  return (
    x < 0 ||
    y < 0 ||
    x >= arena.width ||
    y >= arena.height ||
    arenaRocks(layout).some((p) => p[0] === x && p[1] === y)
  );
}

function getEnemies(b: Battle): EnemyUnit[] {
  if (b.enemies && b.enemies.length) return b.enemies;
  return [
    {
      ...b.enemy,
      id: 'primary',
      name: '赤砂蝎',
      kind: 'scorpion',
      bite: b.bite,
    },
  ];
}

function livingEnemies(b: Battle): EnemyUnit[] {
  return getEnemies(b).filter((e) => e.hp > 0);
}

function syncPrimaryEnemy(b: Battle) {
  if (!b.enemies?.length) return;
  const target = b.enemies.find((e) => e.hp > 0) || b.enemies[0];
  b.enemy = {
    x: target.x,
    y: target.y,
    hp: target.hp,
    max: target.max,
    phase: target.phase,
    aim: target.aim ? { ...target.aim } : null,
  };
  b.bite = target.bite;
}

function pursue(layout: ArenaLayout, e: Cell, h: Cell, occupied: Set<string>) {
  const queue: (Cell & { path: [number, number][] })[] = [{ x: e.x, y: e.y, path: [] }];
  const seen = new Set([`${e.x},${e.y}`]);
  while (queue.length) {
    const p = queue.shift()!;
    if (distance(p, h) === 1) return p.path[0];
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const x = p.x + dx;
      const y = p.y + dy;
      const k = `${x},${y}`;
      if (isBlocked(layout, x, y) || seen.has(k) || (x === h.x && y === h.y) || occupied.has(k)) continue;
      seen.add(k);
      queue.push({ x, y, path: [...p.path, [x, y]] });
    }
  }
}

function nearestTarget(h: Cell, list: EnemyUnit[]): EnemyUnit {
  return [...list].sort(
    (a, b) => distance(h, a) - distance(h, b) || a.hp - b.hp,
  )[0];
}

export function startSkirmish(s: {
  rank: number;
  armor: number;
  power: number;
  difficulty?: string;
  fires?: string[];
}): Battle {
  const maxHp = 32 + Math.min(30, Math.max(0, s.rank) * 4) + Math.min(12, Math.max(0, s.armor));
  const bite = s.difficulty === '逆境' ? 13 : s.difficulty === '闲游' ? 7 : 10;
  const primary: EnemyUnit = {
    id: 'scorpion-1',
    name: '赤砂蝎',
    kind: 'scorpion',
    x: 7,
    y: 2,
    hp: 28,
    max: 28,
    bite,
    phase: 'hunt',
    aim: null,
  };
  return {
    tick: 0,
    layout: 'canyon',
    hero: {
      x: 1,
      y: 3,
      hp: maxHp,
      max: maxHp,
      energy: 3,
      skill: 0,
      dodge: 0,
      flame: 0,
      guard: 0,
      hasFlame: (s.fires?.length || 0) > 0,
    },
    enemy: { x: primary.x, y: primary.y, hp: primary.hp, max: primary.max, phase: 'hunt', aim: null },
    enemies: [primary],
    damage: 6 + Math.min(8, Math.max(0, s.rank)) + Math.min(5, Math.max(0, s.power)),
    bite,
    outcome: null,
    log: ['赤砂蝎挡在峡口。它会先蓄力标记攻击位置，下一拍才落钳。西侧出口可以撤离。'],
  };
}

export function startEncounter(
  s: { rank: number; armor: number; power: number; difficulty?: string; fires?: string[] },
  encounter: EncounterId,
): Battle {
  if (encounter === 'gorge') return startSkirmish(s);
  const diffScale = s.difficulty === '逆境' ? 1.25 : s.difficulty === '闲游' ? 0.8 : 1;
  const maxHp = 40 + Math.min(34, Math.max(0, s.rank) * 4) + Math.min(14, Math.max(0, s.armor));
  const bossBite = Math.round(13 * diffScale);
  const minionBite = Math.round(8 * diffScale);
  const enemies: EnemyUnit[] = [
    {
      id: 'boss',
      name: '炎蜥统领',
      kind: 'flameBeast',
      elite: true,
      x: 7,
      y: 2,
      hp: 36,
      max: 36,
      bite: bossBite,
      phase: 'hunt',
      aim: null,
    },
    {
      id: 'lizard-a',
      name: '岩浆火蜥',
      kind: 'lizard',
      x: 6,
      y: 0,
      hp: 18,
      max: 18,
      bite: minionBite,
      phase: 'hunt',
      aim: null,
    },
    {
      id: 'lizard-b',
      name: '赤鳞火蜥',
      kind: 'lizard',
      x: 7,
      y: 5,
      hp: 18,
      max: 18,
      bite: minionBite,
      phase: 'hunt',
      aim: null,
    },
  ];
  const battle: Battle = {
    tick: 0,
    layout: 'magma',
    hero: {
      x: 1,
      y: 3,
      hp: maxHp,
      max: maxHp,
      energy: 3,
      skill: 0,
      dodge: 0,
      flame: 0,
      guard: 0,
      hasFlame: true,
    },
    enemy: { x: 7, y: 2, hp: 36, max: 36, phase: 'hunt', aim: null },
    enemies,
    damage: 7 + Math.min(9, Math.max(0, s.rank)) + Math.min(6, Math.max(0, s.power)),
    bite: bossBite,
    outcome: null,
    log: ['天焚塔底岩浆翻涌！精英炎蜥统领率两只火蜥封锁退路。可借余烬催动异火莲华（F）或斗气护铠（G）。'],
  };
  return battle;
}

export function combatActions(b: Battle): Action[] {
  if (b.outcome) return [];
  const layout = b.layout || 'canyon';
  const h = b.hero;
  const alive = livingEnemies(b);
  const occupied = new Set(alive.map((e) => `${e.x},${e.y}`));
  const moves: [Move, string, number, number][] = [
    ['left', '向左', -1, 0],
    ['right', '向右', 1, 0],
    ['up', '向上', 0, -1],
    ['down', '向下', 0, 1],
  ];
  const list: Action[] = moves
    .filter(([, , dx, dy]) => !isBlocked(layout, h.x + dx, h.y + dy) && !occupied.has(`${h.x + dx},${h.y + dy}`))
    .map(([id, label, dx, dy]) => ({
      id,
      label,
      dx,
      dy,
      description: '移动一格。障碍不可穿越，敌人同时行动',
    }));
  if (alive.some((e) => distance(h, e) <= 1)) {
    list.push({ id: 'attack', label: '近身攻击', description: `造成${b.damage}伤害，不消耗斗气` });
  }
  if (alive.some((e) => distance(h, e) <= 3) && h.energy >= 2 && h.skill === 0) {
    list.push({
      id: 'skill',
      label: '斗气冲击',
      description: `三格内命中最近敌人，造成${b.damage + 7}伤害，消耗2斗气，冷却3拍`,
    });
  }
  if (h.hasFlame && alive.some((e) => distance(h, e) <= 3) && h.energy >= 3 && (h.flame ?? 0) === 0) {
    list.push({
      id: 'flame',
      label: '异火莲华',
      description: `以目标为中心十字爆发，造成${b.damage + 11}群体火焰伤害，消耗3斗气，冷却4拍`,
    });
  }
  if ((b.layout === 'magma' || h.hasFlame || alive.length > 1) && h.energy >= 1 && (h.guard ?? 0) === 0) {
    list.push({
      id: 'guard',
      label: '斗气护铠',
      description: '消耗1斗气，本拍减伤60%并反震邻格敌人4点伤害，冷却2拍',
    });
  }
  if (h.energy >= 1 && h.dodge === 0) {
    list.push({ id: 'dodge', label: '闪避防守', description: '消耗1斗气，本拍免疫落击攻击，冷却2拍' });
  }
  list.push({ id: 'rest', label: '调整气息', description: '恢复1斗气，上限3。敌人仍会行动' });
  if (h.x <= 1) {
    list.push({
      id: 'escape',
      label: '从西侧撤离',
      description: '放弃守卫奖励，返回调查，可继续其他道路',
    });
  }
  return list;
}

export function skirmishStep(previous: Battle, id: CombatAction): Battle {
  const action = combatActions(previous).find((a) => a.id === id);
  if (!action) throw Error('无效战斗行动');
  const b = structuredClone(previous);
  const layout = b.layout || 'canyon';
  const h = b.hero;
  const enemies = getEnemies(b);
  b.enemies = enemies;
  b.tick++;
  h.skill = Math.max(0, h.skill - 1);
  h.dodge = Math.max(0, h.dodge - 1);
  h.flame = Math.max(0, (h.flame ?? 0) - 1);
  h.guard = Math.max(0, (h.guard ?? 0) - 1);
  h.shield = false;

  const log: string[] = [];
  if ('dx' in action) {
    h.x += action.dx;
    h.y += action.dy;
    log.push(action.label + '一格');
  }
  if (id === 'escape') {
    b.outcome = 'escaped';
    b.log = ['沿西侧退路离开，未获得守卫奖励'];
    syncPrimaryEnemy(b);
    return b;
  }
  if (id === 'attack' || id === 'skill') {
    const inRange = enemies.filter((e) => e.hp > 0 && distance(h, e) <= (id === 'skill' ? 3 : 1));
    const target = nearestTarget(h, inRange);
    const damage = b.damage + (id === 'skill' ? 7 : 0);
    target.hp = Math.max(0, target.hp - damage);
    log.push(`命中${target.name}，伤害${damage}` + (target.hp === 0 ? '（击败）' : ''));
    if (id === 'skill') {
      h.energy -= 2;
      h.skill = 3;
    }
  }
  if (id === 'flame') {
    const inRange = enemies.filter((e) => e.hp > 0 && distance(h, e) <= 3);
    const center = nearestTarget(h, inRange);
    const damage = b.damage + 11;
    const hitNames: string[] = [];
    for (const e of enemies) {
      if (e.hp > 0 && inStrikeRange(e, center)) {
        e.hp = Math.max(0, e.hp - damage);
        hitNames.push(e.name + (e.hp === 0 ? '（击败）' : ''));
      }
    }
    h.energy -= 3;
    h.flame = 4;
    log.push(`异火莲华绽放，灼烧${hitNames.join('、')}各${damage}伤害`);
  }
  if (id === 'guard') {
    h.energy--;
    h.guard = 2;
    h.shield = true;
    const bounced: string[] = [];
    for (const e of enemies) {
      if (e.hp > 0 && distance(h, e) <= 1) {
        e.hp = Math.max(0, e.hp - 4);
        bounced.push(e.name + (e.hp === 0 ? '（击败）' : ''));
      }
    }
    log.push(bounced.length ? `凝成斗气护铠，反震${bounced.join('、')}4点伤害` : '凝成斗气护铠，本拍减伤60%');
  }
  if (id === 'dodge') {
    h.energy--;
    h.dodge = 2;
    log.push('收身闪避，本拍免疫落击');
  }
  if (id === 'rest') {
    h.energy = Math.min(3, h.energy + 1);
    log.push('恢复1斗气');
  }

  if (enemies.every((e) => e.hp === 0)) {
    syncPrimaryEnemy(b);
    b.outcome = 'won';
    b.log = [...log, layout === 'magma' ? '炎狱众兽溃散，塔底通道暂告清静' : '赤砂蝎倒下，峡口退路畅通'];
    return b;
  }

  for (const e of enemies) {
    if (e.hp <= 0) continue;
    if (e.phase === 'windup') {
      const hit = inStrikeRange(h, e.aim);
      if (hit && id !== 'dodge') {
        const dmg = id === 'guard' ? Math.max(1, Math.round(e.bite * 0.4)) : e.bite;
        h.hp = Math.max(0, h.hp - dmg);
        log.push(
          id === 'guard'
            ? `护铠卸去${e.name}重击，气血－${dmg}`
            : `${e.name}重击命中，气血－${dmg}`,
        );
      } else {
        log.push(hit ? `闪避${e.name}攻击成功` : `离开预警区域，${e.name}扑空`);
      }
      e.phase = 'recover';
      e.aim = null;
    } else if (e.phase === 'recover') {
      e.phase = 'hunt';
      log.push(`${e.name}收招整势，露出破绽`);
    } else if (distance(h, e) <= 2) {
      e.phase = 'windup';
      e.aim = { x: h.x, y: h.y };
      log.push(`${e.name}蓄力，标记当前格及邻格，下一拍攻击`);
    } else {
      const others = new Set(enemies.filter((o) => o !== e && o.hp > 0).map((o) => `${o.x},${o.y}`));
      const next = pursue(layout, e, h, others);
      if (next) {
        [e.x, e.y] = next;
        log.push(`${e.name}绕过障碍逼近`);
      }
    }
  }

  syncPrimaryEnemy(b);
  if (h.hp === 0) {
    b.outcome = 'lost';
    log.push(layout === 'magma' ? '热浪袭体，借玄铁石柱掩护退回封印层' : '经脉受创，借岩壁掩护退回峡口');
  }
  if (!b.outcome && b.tick >= 48) {
    b.outcome = 'escaped';
    log.push('鏖战过久，趁风沙退出战场');
  }
  b.log = log;
  return b;
}
