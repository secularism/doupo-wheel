import { qChoice, q, o, buff, die } from '../engine/options.ts';
import { need, learnt } from '../engine/stats.ts';
export function expeditionOdds(s) {
  const success = s.difficulty === '闲游' ? 70 : s.difficulty === '逆境' ? 45 : 55;
  const fatal = s.difficulty === '闲游' ? 5 : s.difficulty === '逆境' ? 25 : 15;
  return { success, fatal, wounded: 100 - success - fatal };
}
export function* expedition(s, parent) {
  const odds = expeditionOdds(s);
  const scout = ['百兽和鸣谱', '裂齿破罡劲', '夜渡安魂曲', '照魄剪影术', '星炬连心阵'].find((n) =>
    learnt(s, n),
  );
  const decision = yield qChoice(
    'expeditionChoice',
    '险地 · 是否深入',
    [
      o(
        '深入遗迹争夺灵藏',
        { next: 'risk' },
        1,
        `成功${odds.success}%，受伤${odds.wounded}%，致命险情${odds.fatal}%。免死剩余${s.ward}次；成功获40商金、3灵草及本境20%修为`,
      ),
      scout &&
        buff(
          '以' + scout + '引开守藏兽',
          { silver: 12, herbs: 2 },
          1,
          {},
          '取走外围药匣，不触发坍塌，也不取核心灵藏',
        ),
      o('只在外围采集', { d: { herbs: 1 } }, 1, '获得1灵草，避开核心争夺与致命险情'),
      o('观察退路后返回', {}, 1, '保留资源，继续本轮修炼'),
    ],
    parent,
    '高风险高回报。进入前明确选择，免死可以抵消一次致命险情，失去后仍可遇险身亡。',
  );
  if (decision.f.next !== 'risk') return;
  yield q(
    'expeditionRoll',
    '遗迹深处 · 灵藏争夺',
    [
      buff(
        '夺得灵藏，循原路返回',
        { silver: 40, herbs: 3 },
        odds.success,
        { xp: Math.max(1, Math.floor(need(s) * 0.2)) },
        '物资与修为均已带回',
      ),
      buff(
        '守藏兽苏醒，带伤逃离',
        { scars: 1, armor: -6 },
        odds.wounded,
        {},
        '没有取得灵藏，可用灵草调养暗伤',
      ),
      die(s, '遗迹坍塌，退路被断', odds.fatal),
    ],
    decision.round,
    `成功${odds.success}%，受伤${odds.wounded}%，致命险情${odds.fatal}%。`,
  );
}
