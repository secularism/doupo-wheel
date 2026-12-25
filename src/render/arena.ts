import { arena, arenaRocks, inStrikeRange, type ArenaLayout } from '../engine/arena.ts';
import type { EnemyUnit } from '../engine/skirmish.ts';

type Cell = Readonly<{ x: number; y: number }>;
export const tileSize = 40;
export function screenPoint({ x, y }: Cell) {
  return { x: (x + 0.5) * tileSize, y: (y + 0.5) * tileSize };
}
// Y 向上，地面为 XZ 平面，原点在地图中心，一格一个世界单位。
export function worldPoint({ x, y }: Cell) {
  return { x: x + 0.5 - arena.width / 2, y: 0, z: y + 0.5 - arena.height / 2 };
}
export function arenaFrame(battle: {
  layout?: ArenaLayout;
  hero: Cell;
  enemy: Cell & { aim: Cell | null };
  enemies?: EnemyUnit[];
}) {
  const layout: ArenaLayout = battle.layout || 'canyon';
  const list =
    battle.enemies && battle.enemies.length
      ? battle.enemies.filter((e) => e.hp > 0)
      : [{ ...battle.enemy, id: 'primary', name: '赤砂蝎', kind: 'scorpion' as const, elite: false, hp: 1, max: 1, bite: 10, phase: 'hunt' as const }];
  const aims = [battle.enemy.aim, ...list.map((e) => e.aim)].filter((aim): aim is Cell => Boolean(aim));
  const cells = Array.from({ length: arena.width * arena.height }, (_, i) => {
    const cell = { x: i % arena.width, y: Math.floor(i / arena.width) };
    return { ...cell, danger: aims.some((aim) => inStrikeRange(cell, aim)) };
  });
  return {
    layout,
    width: arena.width,
    height: arena.height,
    cells,
    rocks: arenaRocks(layout).map(([x, y]) => ({ x, y })),
    hero: { x: battle.hero.x, y: battle.hero.y },
    enemy: { x: battle.enemy.x, y: battle.enemy.y },
    enemies: list.map((e) => ({
      id: e.id,
      name: e.name,
      kind: e.kind,
      elite: Boolean(e.elite),
      x: e.x,
      y: e.y,
      hp: e.hp,
      max: e.max,
      phase: e.phase,
    })),
  };
}
