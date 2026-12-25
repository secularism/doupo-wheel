import type { GameState } from './types.ts';
import { B } from './stats.ts';
// 游戏平衡参数，表示本局自然寿限，并非原著的逐境界定值。
export function lifespan(s: GameState) {
  if (s.emperor || s.upper) return Infinity;
  const rank = Math.max(0, s.rank);
  const years = B(s)
    ? [120, 180, 300, 500, 800, 1200, 1800, 3000, 5000, 10000][Math.min(9, rank)]
    : [90, 110, 140, 180, 240, 320, 450, 700, 1200, 2200, 4000, 6000][Math.min(11, rank)];
  return years + (s.extraYears || 0);
}
export function endingReason(s: GameState) {
  if (s.endKind === 'natural') return `自然寿终，达到本局寿限${s.endLimit}岁`;
  if (s.fallen && !s.reborn)
    return s.ended ? '肉身已陨，残魂故事结束 · ' + s.ending : '肉身已陨，残魂尚有一次重塑机会';
  if (s.dead) return '遇险身亡，具体原因见结局与最后一条纪事';
  if (s.ended) return '归宿结局，当前年龄为结束冒险时的年龄，仍然在世';
  return `仍在修行，自然寿限${Number.isFinite(lifespan(s)) ? lifespan(s) + '岁' : '已超出凡俗寿限'}`;
}
