export type ArenaLayout = 'canyon' | 'magma';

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

const MAGMA_ROCKS: readonly (readonly [number, number])[] = [
  [3, 1],
  [3, 4],
  [5, 2],
  [6, 4],
  [2, 2],
];

export function arenaRocks(layout: ArenaLayout = 'canyon'): readonly (readonly [number, number])[] {
  return layout === 'magma' ? MAGMA_ROCKS : arena.rocks;
}

type Cell = { x: number; y: number };
export function inStrikeRange(cell: Cell, aim: Cell | null): boolean {
  return !!aim && Math.abs(cell.x - aim.x) + Math.abs(cell.y - aim.y) <= 1;
}
