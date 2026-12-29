import type { PendingTurn, WheelLifeLike } from './types.ts';

// peek 已按种子和权重抽好结果。沿用它，读档后仍能重现同一幕。
export function randomStep(life: WheelLifeLike): PendingTurn {
  const first = life.peek();
  if (!first) throw Error('本局已结束');
  let turn = first;
  for (;;) {
    life.commit();
    // 合并连续的地图移动和战斗回合，纪事与回放仍逐条记录。
    if (!turn.slot.scene || turn.slot.id !== first.slot.id) return turn;
    const next = life.peek();
    if (!next || (next.slot.id !== first.slot.id && next.slot.id !== first.slot.id + 'Result')) return turn;
    turn = next;
  }
}
