import type { GameState } from './types.ts';
import { heroTier, duelLabel } from './progress.ts';
import { H, clamp } from './stats.ts';
function yanStatus(s: GameState) {
  if (s.year == null || s.year < -15) return '萧炎尚未降生';
  if (s.yanDead) return '萧炎已陨落 · ' + H.read(s)[1];
  if (!H.canon(s)) return '原著命运已改写 · ' + H.read(s)[1];
  const y = s.year,
    rank = H.yan(s)
      ? '斗帝'
      : ['斗之气', '斗者', '斗师', '大斗师', '斗灵', '斗王', '斗皇', '斗宗', '斗尊', '斗圣'][
          heroTier(s)
        ];
  const flames = Object.keys(s.hero?.owners || {}).filter((n) => s.hero!.owners[n] === '萧炎');
  return `萧炎 · ${y + 15} 岁 · 估计${rank}\n${y >= 0 ? '药尘门下 · 焚诀' : '乌坦城萧家'}\n主要异火　${flames.join('、') || '尚无'}\n三年之约　${duelLabel(s)}`;
}

export { yanStatus };
