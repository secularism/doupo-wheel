import { buff, field, qChoice } from '../engine/options.js';
export function* prologue(s, random) {
  const start = yield qChoice(
    'mode',
    '此生起点',
    [
      field('随机人生', 'mode', '随机', '由轮盘决定种族与时代'),
      field('原著同期', 'mode', '同期', '从退婚当年开始，可自选种族'),
      field('自选人生', 'mode', '自选', '自选种族、时代与人类出生地'),
      field('远古八族', 'mode', '远古', '回到千年前，见证萧族盛衰'),
      field('双帝之后', 'mode', '后世', '从战后或位面通道重开时启程'),
    ],
    0,
    '时代影响可遇见的人物和机缘。',
  );
  yield qChoice(
    'difficulty',
    '修行难度',
    [
      field('标准', 'difficulty', '标准', '保留基础突破规则'),
      field('闲游', 'difficulty', '闲游', '开局两次免死，突破加 8 个百分点，受上限约束', 1, { ward: 2 }),
      field('逆境', 'difficulty', '逆境', '突破减 8 个百分点，起始多 20 商金', 1, { silver: 20 }),
    ],
    start.round,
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
  const offers = [];
  while (offers.length < 3) offers.push(...traits.splice(Math.floor(random() * traits.length), 1));
  for (let i = 0; i < 2; i++) {
    const chosen = yield qChoice(
      'gift' + i,
      '先天命格 · ' + (i + 1),
      offers.map(([name, d]) => buff(name, d, 1, { set: { traits: [...(s.traits || []), name] } })),
      start.round,
      '三选二，每枚命格只生效一次。',
    );
    offers.splice(
      offers.findIndex(([n]) => n === chosen.label),
      1,
    );
  }
}
