import { buff, field, qChoice } from '../engine/options.ts';
export function* prologue(s) {
  const start = yield qChoice(
    'mode',
    '此生起点',
    [
      field('随机人生', 'mode', '随机', '种族与时代随缘而定'),
      field('原著同期', 'mode', '同期', '从退婚当年开始'),
      field('浮世奇缘', 'mode', '自选', '出身与时代皆由机缘而定'),
      field('远古八族', 'mode', '远古', '回到千年前，见证萧族盛衰'),
      field('双帝之后', 'mode', '后世', '从战后或位面通道重开时启程'),
    ],
    0,
    '时代影响可遇见的人物和机缘。',
  );
  const traits = [
    ['丹心通明', { sense: 3 }],
    ['经商奇才', { silver: 35 }],
    ['厚积薄发', { rate: 12 }],
    ['不灭灵魂', { ward: 1 }],
    ['铜筋铁骨', { armor: 15 }],
    ['剑心初成', { power: 1, pass: 2 }],
    ['背水一战', { scars: 1, rate: 25 }],
    ['福缘深厚', { pass: 6 }],
  ];
  const offers = [...traits];
  for (let i = 0; i < 2; i++) {
    const chosen = yield qChoice(
      'gift' + i,
      '先天命格 · ' + (i + 1),
      offers.map(([name, d]) => buff(name, d, 1, { set: { traits: [...(s.traits || []), name] } })),
      start.round,
      '从八种命格中随机获得两种，每种只生效一次。',
    );
    offers.splice(
      offers.findIndex(([n]) => n === chosen.label),
      1,
    );
  }
}
