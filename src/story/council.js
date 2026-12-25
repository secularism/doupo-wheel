import { buff, qChoice, q } from '../engine/options.ts';
export function* lastStand(s, parent) {
  const chance = Math.min(
    90,
    Math.max(15, s.world.strength - 42 + 5 * s.pill + 6 * s.world.allies.length),
  );
  const action = yield qChoice(
    'council',
    '天府急令',
    [
      buff(
        '护送伤员退入西北',
        { armor: 12 },
        1,
        { set: { order: '群雄割据', warResolved: true } },
        '保存宗门，放弃帝路',
      ),
      !s.hall &&
        !s.enmity &&
        buff('借魂力续接传承', { armor: -6 }, 1, { next: 'aid' }, `破境机会 ${chance}%`),
      buff(
        '随诸族封界',
        { pass: 5 },
        1,
        { set: { order: '诸族封界', warResolved: true } },
        '封闭位面，庇护族人',
      ),
      s.silver >= 30 &&
        !s.hall &&
        !s.enmity &&
        buff(
          '请丹塔合炼天丹',
          { silver: -30 },
          1,
          { next: 'pill' },
          `破境机会 ${Math.min(95, chance + 15)}%`,
        ),
    ],
    parent,
    `帝路积累 ${s.world.strength}/100。联军大阵将破，药鼎内只剩最后一缕火光。`,
  );
  if (!action.f.next) return;
  const win = action.f.next === 'pill' ? Math.min(95, chance + 15) : chance;
  yield q(
    'rekindle',
    '重燃帝火',
    [
      buff('万火归一，炎帝出关', { ward: 1 }, win, {
        set: { rescuedYan: true, warResolved: true, frontSaved: true },
      }),
      buff('古阵崩解，魂族夺势', { scars: 1 }, 100 - win, {
        set: { warResolved: true, order: '魂帝统治' },
      }),
    ],
    action.round,
    `联军破境 ${win}%`,
  );
}
