import { lifespan } from '../engine/longevity.ts';
import { nextStop, timeline } from './timeline.js';
import { o, q, buff, qChoice } from './../engine/options.ts';
import { finish } from './milestones.js';
import { redline, limitsName, J, cn, flag, yearsLeft, H } from './../engine/stats.ts';
function* ageExit(s, parent) {
  const edge = redline(s);
  if (!edge || s.age < edge || s.ended) return;
  const goal = limitsName[s.rank],
    why = edge + '岁尚未达到' + goal + '，这是修炼进度提醒。此后可能继续修行十年，也可能就此归隐';
  const end = (title, w, desc = title) =>
    finish(title, w, desc, { set: { retiredAt: s.age, missed: goal } });
  const list = [
    buff(
      '继续十年，重整根基',
      { rate: -3 },
      1,
      { set: { deadlineDelay: (s.deadlineDelay || 0) + 10 } },
      '本次修炼节奏放缓3点，延后进度提醒，仍可修炼与寻找机缘；不会延长自然寿限',
    ),
    s.path && end(J.paths[s.path].retire, 4),
    end('放弃冲关，经营坊市', 3),
    end('回乡收徒', 2),
    s.rank >= 2 && end('坐镇一城', 3),
    s.pill && end('开设丹堂', 5, cn[s.pill] + '品炼药师，退居丹堂'),
    s.clan && end('回族执掌藏经阁', 4),
    s.lover && end('与道侣归隐', 5),
    flag(s, '内院') && end('留任迦南导师', 4),
    s.friend && end('与挚友开办商会', 4),
  ];
  yield qChoice('ageExit', '修炼进度 · 去留', list, parent, why);
}
function* deepTrain(s, parent) {
  const left = yearsLeft(s),
    next = nextStop(s);
  const dt = Math.min(lifespan(s) - s.age, left, next ? next[0] - s.year : left);
  const med = yield q(
    'temper',
    '帝境沉淀',
    [
      buff('闭关' + dt + '年', { pass: 3 }, 5, { dt }, '锤炼帝境根基'),
      buff('参悟天地' + dt + '年', { sense: 1 }, 3, { dt }, '稳固灵魂境界'),
      buff('闭关受阻' + dt + '年', { scars: 1 }, 2, { dt }),
      !s.emperorMark &&
        !s.clanRelic &&
        !flag(s, '古帝传承') &&
        !flag(s, '帝品雏丹') &&
        buff('得古帝残印', { pass: 4 }, 1, { set: { emperorMark: true } }, '帝境沉淀缩至12年'),
    ],
    parent,
    '巅峰修为已满，尚需沉淀' + left + '年。古帝机缘可缩短，跨过主线时优先结算事件',
  );
  if (med.f.dt && H.id(s.year) !== undefined) yield* timeline(s, med.round);
}

export { deepTrain, ageExit };
