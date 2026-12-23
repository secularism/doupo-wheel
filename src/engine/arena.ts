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

type Cell = { x: number; y: number };
export function inStrikeRange(cell: Cell, aim: Cell | null): boolean {
  return !!aim && Math.abs(cell.x - aim.x) + Math.abs(cell.y - aim.y) <= 1;
}
