export type ArenaLayout = 'canyon' | 'magma' | 'cloud' | 'ruins' | 'starfield' | 'abyss';

export const arena = {
  width: 9,
  height: 6,
  rocks: [
    [4, 1],
    [4, 2],
    [4, 4],
    [1, 1],
    [7, 4],
  ],
} as const;

const LAYOUT_ROCKS: Record<Exclude<ArenaLayout, 'canyon'>, readonly (readonly [number, number])[]> = {
  magma: [
    [3, 1],
    [3, 4],
    [5, 2],
    [6, 4],
    [2, 2],
  ],
  cloud: [
    [3, 1],
    [3, 3],
    [5, 2],
    [5, 4],
    [2, 4],
  ],
  ruins: [
    [2, 1],
    [4, 2],
    [4, 4],
    [6, 1],
    [6, 3],
  ],
  starfield: [
    [3, 2],
    [4, 0],
    [4, 5],
    [5, 3],
    [6, 1],
  ],
  abyss: [
    [2, 2],
    [3, 4],
    [5, 1],
    [6, 3],
    [4, 2],
  ],
};

export function arenaRocks(layout: ArenaLayout = 'canyon'): readonly (readonly [number, number])[] {
  return layout === 'canyon' ? arena.rocks : LAYOUT_ROCKS[layout];
}

type Cell = { x: number; y: number };
export function inStrikeRange(cell: Cell, aim: Cell | null): boolean {
  return !!aim && Math.abs(cell.x - aim.x) + Math.abs(cell.y - aim.y) <= 1;
}
