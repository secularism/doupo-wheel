import { arena, inStrikeRange } from '../engine/arena.ts';

type Cell = Readonly<{ x: number; y: number }>;
export const tileSize = 40;
export function screenPoint({ x, y }: Cell) {
  return { x: (x + 0.5) * tileSize, y: (y + 0.5) * tileSize };
}
// Y 向上，地面为 XZ 平面，原点在地图中心，一格一个世界单位。
export function worldPoint({ x, y }: Cell) {
  return { x: x + 0.5 - arena.width / 2, y: 0, z: y + 0.5 - arena.height / 2 };
}
export function arenaFrame(battle: { hero: Cell; enemy: Cell & { aim: Cell | null } }) {
  const cells = Array.from({ length: arena.width * arena.height }, (_, i) => {
    const cell = { x: i % arena.width, y: Math.floor(i / arena.width) };
    return { ...cell, danger: inStrikeRange(cell, battle.enemy.aim) };
  });
  return {
    width: arena.width,
    height: arena.height,
    cells,
    rocks: arena.rocks.map(([x, y]) => ({ x, y })),
    hero: { x: battle.hero.x, y: battle.hero.y },
    enemy: { x: battle.enemy.x, y: battle.enemy.y },
  };
}
