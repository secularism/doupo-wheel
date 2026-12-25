import type { GameState, EndingFactor, EndingEvaluation } from './types.ts';
import { lifespan } from './longevity.ts';

// 结局评价是展示层指标，不参与剧情分支、奖励或存档兼容。
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function evaluateEnding(s: GameState): EndingEvaluation {
  const factors: EndingFactor[] = [];
  const add = (label: string, points: number, detail: EndingFactor['detail']) => factors.push({ label, points, detail });
  const rank = Math.max(0, Number(s.rank) || 0);
  add('修为根基', clamp(rank * 5, 0, 45), s.upper || s.emperor ? '已越过凡俗极限' : `达到${rank}阶`);
  add(
    '志业完成',
    s.vocation ? clamp((s.renown36 || 0) * 5 + (s.pathRank || 0) * 3, 0, 20) : 0,
    s.vocation ? `${s.vocation} · 声望${s.renown36 || 0}` : '未选择志业',
  );
  add(
    '因果与传承',
    clamp((s.fires?.length || 0) * 3 + (s.friend ? 5 : 0) + (s.protege || s.successor ? 5 : 0), 0, 20),
    s.protege || s.successor || s.friend || '独行',
  );
  add(
    '逆境取舍',
    clamp((s.merit || 0) + (s.ward || 0), 0, 10),
    s.merit ? `功勋${s.merit}` : '未留下功勋记录',
  );
  if (s.upper || s.emperor) add('超凡入帝', 5, '突破凡俗寿限');
  if (s.fallen && !s.reborn) add('结局代价', -8, '肉身陨落，残魂故事结束');
  else if (s.dead && s.endKind !== 'natural') add('结局代价', s.rank >= 7 ? -8 : -18, '在险境中陨落');
  else if (s.endKind === 'natural') add('结局代价', 0, '寿终正寝');
  else add('结局代价', 0, '主动选择归宿');
  const score = clamp(
    factors.reduce((sum, item) => sum + item.points, 0),
    0,
    100,
  );
  const grade =
    score >= 85
      ? '天命圆满'
      : score >= 70
        ? '一方宗师'
        : score >= 50
          ? '不负此生'
          : score >= 30
            ? '留有遗憾'
            : '壮志未酬';
  const reason =
    s.fallen && !s.reborn
      ? '肉身陨落后未能重返人间，已留下的传承仍计入评价。'
      : s.dead && s.endKind !== 'natural'
        ? '生命在险境中提前终止，评价保留已完成的修行与因果。'
        : s.endKind === 'natural'
          ? `自然寿终于${s.endLimit ?? lifespan(s)}岁，按终局时的积累评定。`
          : '你主动为这一生选择了落点，评价依据是已经兑现的志业与传承。';
  return { score, grade, reason, factors };
}
