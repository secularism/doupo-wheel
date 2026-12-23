export const obstacles = new Set([3, 9, 12, 15, 21, 25, 28, 32, 39, 43]);
export const cell = (x: number, y: number) => y * 9 + x;
export function route(start: number, end: number): number[] {
  const queue = [[start]],
    seen = new Set([start]);
  for (const path of queue) {
    const i = path[path.length - 1];
    if (i === end) return path;
    const x = i % 9,
      y = Math.floor(i / 9);
    for (const [a, b] of [
      [x + 1, y],
      [x - 1, y],
      [x, y - 1],
      [x, y + 1],
    ]) {
      const n = cell(a, b);
      if (a < 0 || a >= 9 || b < 0 || b >= 5 || seen.has(n) || obstacles.has(n)) continue;
      seen.add(n);
      queue.push([...path, n]);
    }
  }
  return [];
}
