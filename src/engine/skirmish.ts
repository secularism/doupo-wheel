import { arena, inStrikeRange } from './arena.ts';
export { arena };
type Cell = { x: number; y: number };
type Unit = Cell & { hp: number; max: number };
export type Battle = {
  tick: number;
  hero: Unit & { energy: number; skill: number; dodge: number };
  enemy: Unit & { phase: 'hunt' | 'windup' | 'recover'; aim: Cell | null };
  damage: number;
  bite: number;
  outcome: null | 'won' | 'lost' | 'escaped';
  log: string[];
};
type Move = 'left' | 'right' | 'up' | 'down';
type Action = { label: string; description: string } & (
  { id: Move; dx: number; dy: number } | { id: 'attack' | 'skill' | 'dodge' | 'rest' | 'escape' }
);
export type CombatAction = Action['id'];
// 固定步长场景战斗。每次输入推进一拍，完整状态可由人生轨迹回放。
const blocked = (x: number, y: number) =>
  x < 0 ||
  y < 0 ||
  x >= arena.width ||
  y >= arena.height ||
  arena.rocks.some((p) => p[0] === x && p[1] === y);
const distance = (a: Cell, b: Cell) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
function pursue(e: Cell, h: Cell) {
  const queue: (Cell & { path: [number, number][] })[] = [{ x: e.x, y: e.y, path: [] }],
    seen = new Set([`${e.x},${e.y}`]);
  while (queue.length) {
    const p = queue.shift()!;
    if (distance(p, h) === 1) return p.path[0];
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const x = p.x + dx,
        y = p.y + dy,
        k = `${x},${y}`;
      if (blocked(x, y) || seen.has(k) || (x === h.x && y === h.y)) continue;
      seen.add(k);
      queue.push({ x, y, path: [...p.path, [x, y]] });
    }
  }
}
export function startSkirmish(s: {
  rank: number;
  armor: number;
  power: number;
  difficulty?: string;
}): Battle {
  return {
    tick: 0,
    hero: {
      x: 1,
      y: 3,
      hp: 32 + Math.min(30, Math.max(0, s.rank) * 4) + Math.min(12, Math.max(0, s.armor)),
      max: 32 + Math.min(30, Math.max(0, s.rank) * 4) + Math.min(12, Math.max(0, s.armor)),
      energy: 3,
      skill: 0,
      dodge: 0,
    },
    enemy: { x: 7, y: 2, hp: 28, max: 28, phase: 'hunt', aim: null },
    damage: 6 + Math.min(8, Math.max(0, s.rank)) + Math.min(5, Math.max(0, s.power)),
    bite: s.difficulty === '逆境' ? 13 : s.difficulty === '闲游' ? 7 : 10,
    outcome: null,
    log: ['赤砂蝎挡在峡口。它会先蓄力标记攻击位置，下一拍才落钳。西侧出口可以撤离。'],
  };
}
export function combatActions(b: Battle): Action[] {
  if (b.outcome) return [];
  const h = b.hero,
    e = b.enemy;
  const moves: [Move, string, number, number][] = [
    ['left', '向左', -1, 0],
    ['right', '向右', 1, 0],
    ['up', '向上', 0, -1],
    ['down', '向下', 0, 1],
  ];
  const list: Action[] = moves
    .filter(([, , dx, dy]) => !blocked(h.x + dx, h.y + dy) && !(h.x + dx === e.x && h.y + dy === e.y))
    .map(([id, label, dx, dy]) => ({
      id,
      label,
      dx,
      dy,
      description: '移动一格。岩石不可穿越，敌人同时行动',
    }));
  if (distance(h, e) <= 1)
    list.push({ id: 'attack', label: '近身攻击', description: `造成${b.damage}伤害，不消耗斗气` });
  if (distance(h, e) <= 3 && h.energy >= 2 && h.skill === 0)
    list.push({
      id: 'skill',
      label: '斗气冲击',
      description: `三格内命中，造成${b.damage + 7}伤害，消耗2斗气，冷却3拍`,
    });
  if (h.energy >= 1 && h.dodge === 0)
    list.push({ id: 'dodge', label: '闪避防守', description: '消耗1斗气，本拍免疫落钳攻击，冷却2拍' });
  list.push({ id: 'rest', label: '调整气息', description: '恢复1斗气，上限3。敌人仍会行动' });
  if (h.x <= 1)
    list.push({
      id: 'escape',
      label: '从西侧撤离',
      description: '放弃守卫奖励，返回调查，可继续其他道路',
    });
  return list;
}
export function skirmishStep(previous: Battle, id: CombatAction): Battle {
  const action = combatActions(previous).find((a) => a.id === id);
  if (!action) throw Error('无效战斗行动');
  const b = structuredClone(previous),
    h = b.hero,
    e = b.enemy;
  b.tick++;
  h.skill = Math.max(0, h.skill - 1);
  h.dodge = Math.max(0, h.dodge - 1);
  const log = [];
  if ('dx' in action) {
    h.x += action.dx;
    h.y += action.dy;
    log.push(action.label + '一格');
  }
  if (id === 'escape') {
    b.outcome = 'escaped';
    b.log = ['沿西侧退路离开，未获得守卫奖励'];
    return b;
  }
  if (id === 'attack' || id === 'skill') {
    const damage = b.damage + (id === 'skill' ? 7 : 0);
    e.hp = Math.max(0, e.hp - damage);
    log.push(`命中赤砂蝎，伤害${damage}`);
    if (id === 'skill') {
      h.energy -= 2;
      h.skill = 3;
    }
  }
  if (id === 'dodge') {
    h.energy--;
    h.dodge = 2;
    log.push('收身闪避，本拍免疫落钳');
  }
  if (id === 'rest') {
    h.energy = Math.min(3, h.energy + 1);
    log.push('恢复1斗气');
  }
  if (e.hp === 0) {
    b.outcome = 'won';
    b.log = [...log, '赤砂蝎倒下，峡口退路畅通'];
    return b;
  }
  if (e.phase === 'windup') {
    const hit = inStrikeRange(h, e.aim);
    if (hit && id !== 'dodge') {
      h.hp = Math.max(0, h.hp - b.bite);
      log.push(`落钳命中，气血－${b.bite}`);
    } else log.push(hit ? '闪避落钳成功' : '离开预警区域，落钳扑空');
    e.phase = 'recover';
    e.aim = null;
  } else if (e.phase === 'recover') {
    e.phase = 'hunt';
    log.push('赤砂蝎回收双钳，露出破绽');
  } else if (distance(h, e) <= 2) {
    e.phase = 'windup';
    e.aim = { x: h.x, y: h.y };
    log.push('赤砂蝎蓄力，标记你当前的位置及相邻四格，下一拍攻击');
  } else {
    const next = pursue(e, h);
    if (next) {
      [e.x, e.y] = next;
      log.push('赤砂蝎绕过岩石逼近');
    }
  }
  if (h.hp === 0) {
    b.outcome = 'lost';
    log.push('经脉受创，借岩壁掩护退回峡口');
  }
  if (!b.outcome && b.tick >= 48) {
    b.outcome = 'escaped';
    log.push('鏖战过久，趁风沙退出峡口');
  }
  b.log = log;
  return b;
}
