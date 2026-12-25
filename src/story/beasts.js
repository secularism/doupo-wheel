import { strength } from './../engine/odds.ts';
import { fire } from './fire.js';
import { art, soul } from './treasure.js';
import { qChoice, buff, o, xp, die, q, skill } from './../engine/options.ts';
import { flag, W, learnt, V, B } from './../engine/stats.ts';
function* morph(s, parent) {
  if (s.form || (s.rank < 7 && !flag(s, '化形丹'))) return;
  const f = yield qChoice(
    'morph',
    '魔兽化形',
    [
      s.rank >= 7 &&
        buff(
          '归族争夺领地',
          { power: 1 },
          1,
          { set: { territory36: true } },
          '保留本体，争夺兽王之位时更有优势',
        ),
      s.rank >= 7 &&
        s.year >= -90 &&
        o('化形后潜入学院', { add: '雷劫', set: { college36: true } }, 1, '先渡雷劫，成功后可入外院'),
      flag(s, '化形丹') &&
        o(
          '服用化形丹',
          { set: { form: true }, remove: '化形丹', d: { rate: 15 } },
          4,
          '开放人类城镇遭遇',
        ),
      s.rank >= 7 && o('渡化形雷劫', { add: '雷劫' }, 5, '转化形雷劫'),
      buff('保留本体', { armor: 10 }, 2),
      xp(s, '压制化形，炼化兽血', 18, 2),
    ],
    parent,
    '化形丹可提前化形，七阶以上可选渡劫',
  );
  if (flag(s, '雷劫')) {
    const items = [
      buff('渡劫成功', { rate: 22 }, 6, { set: { form: true } }, '开放人类城镇遭遇'),
      buff('渡劫失败，兽体重创', { armor: -12 }, 2),
      die(s, '雷劫轰杀'),
    ];
    for (const x of items) x.f.remove = '雷劫';
    yield q('lightning', '化形雷劫', items, f.round, '七阶以上主动渡劫');
    if (!s.ended && s.form && f.f.set?.college36)
      yield q(
        'infiltrate',
        '隐姓埋名',
        [
          buff('通过导师考核', { sense: 2 }, 5, {
            set: { academy36: true },
            add: flag(s, '外院') ? undefined : '外院',
          }),
          buff('身份暴露，退回兽域', { armor: 6 }),
        ],
        f.round,
      );
  }
}
function* awake(s, parent) {
  const choices = W.awaken.filter(([n]) => !learnt(s, n)).map(([n, d]) => skill(n, d));
  if (s.species === '太虚古龙' && !learnt(s, '太虚龙威'))
    choices.push(skill('太虚龙威', { power: 2, armor: 12 }));
  if (s.species === '天妖凰')
    for (const [n, d, min, , src] of V.arts)
      if (src === '天妖凰族' && s.rank >= min && !learnt(s, n)) choices.push(skill(n, d, 2));
  if (s.species === '九幽地冥蟒' && !learnt(s, '黄泉妖圣血脉'))
    choices.push(skill('黄泉妖圣血脉', { rate: 35 }));
  if (choices.length >= 2) yield q('awake', '觉醒能力', choices, parent, '只转尚未觉醒的能力');
  else
    yield q(
      'bloodBoost',
      '血脉强化',
      [buff('肉身强化', { armor: 12 }), buff('血脉提纯', { pass: 6 }), buff('灵智提升', { rate: 20 })],
      parent,
      '已掌握本阶觉醒能力',
    );
}
function* special(s, parent) {
  const b = B(s);
  const choices = [
    xp(s, b ? '误食万年灵果' : '得到强者灌顶', 36, 3),
    xp(s, '炼化地心淬体乳', 24, 3),
    buff('捡到护身玉简', { ward: 1 }, 3),
    buff('顿悟', { rate: 18 }, 2),
    buff('经脉重塑', { pass: 8 }, 2),
    buff('淬体成功', { armor: 20 }, 2),
    o(
      b ? '血脉觉醒' : '获得斗技卷轴',
      { next: b ? 'awake' : 'art' },
      4,
      b ? '加抽觉醒能力' : '加抽斗技',
    ),
    !b &&
      s.rank > 0 &&
      s.element.includes('火') &&
      (!s.fires.length || s.mantra) &&
      s.fires.length < 5 &&
      o('发现异火', { next: 'fire' }, 4, '转异火种类'),
    !b &&
      s.rank >= 3 &&
      s.soul < (s.rank >= 11 ? 3 : s.rank >= 7 ? 2 : 1) &&
      o('获得魂技', { next: 'soul' }, 3, '转灵魂突破'),
    !b && s.pill && xp(s, '炼成同品极品丹药', 45, 3),
    b &&
      !s.form &&
      !flag(s, '化形丹') &&
      o('抢到七品化形丹', { add: '化形丹', next: 'morph' }, 3, '提前获得化形资格'),
    b && buff('返祖变异', { pass: 6, rate: 12 }, 2),
    xp(s, '误服废丹', -12, 1),
    xp(s, '夺宝负伤', -18, 1),
  ];
  const pick = yield q(
    'special',
    '特殊成长经历',
    choices,
    parent,
    '机缘或进化触发，按血脉、功法与境界筛选',
  );
  const fn = { awake, art, fire, soul, morph }[pick.f.next];
  if (fn) yield* fn(s, pick.round);
}
function* evolution(s, parent) {
  const e = yield q(
    'evolution',
    '魔兽进化',
    [
      o('觉醒天赋', { next: 'awake' }, 4, '加抽觉醒能力'),
      o('特殊机遇', { next: 'special' }, 3, '加抽特殊成长经历'),
      buff('血脉提纯', { pass: 7 }, 2),
      buff('二次发育', { armor: 15 }, 2),
      buff('变异魔核', { rate: 20 }, 2),
      xp(s, '吞噬同族精血', 26, 2),
    ],
    parent,
    '每次升阶成功触发一次',
  );
  if (e.f.next === 'awake') yield* awake(s, e.round);
  if (e.f.next === 'special') yield* special(s, e.round);
  if (!s.dead && !s.form && s.rank >= 7) yield* morph(s, e.round);
}

function* beastMilestone(s, parent) {
  if (!B(s) || s.age < 18 || s.rank < 5 || s.beastLineageDone) return;
  const male = s.sex === '雄';
  const opts = male
    ? [
        buff(
          '击败同族兽王，独霸祖巢',
          { power: 2, pass: 5 },
          4,
          { set: { beastLineageDone: true, beastKing: true } },
          '雄兽争王胜出，神兽之原声望大增',
        ),
        s.form &&
          buff(
            '化形结识人族道侣，生下混血灵胎',
            { rate: 18, ward: 1 },
            3,
            { set: { beastLineageDone: true, lover: '人族道侣', protege: '半兽子嗣', successor: true } },
            '化形后代继承双系天赋',
          ),
        buff(
          '与同族神兽结伴，血脉共鸣',
          { rate: 22 },
          3,
          { set: { beastLineageDone: true, lover: '同族伴侣' } },
          '双兽共修，突破更稳',
        ),
        buff('争王负伤，独闯兽域', { scars: 1, power: 1 }, 2, { set: { beastLineageDone: true } }),
      ]
    : [
        buff(
          '孕育变异灵胎，血脉反哺',
          { pass: 8, rate: 20 },
          4,
          { set: { beastLineageDone: true, protege: '变异幼兽', successor: true } },
          '雌兽产下神兽幼崽，反哺本源',
        ),
        s.form &&
          buff(
            '化形结缘，诞下灵体后裔',
            { sense: 2, ward: 1 },
            3,
            { set: { beastLineageDone: true, lover: '人族道侣', protege: '灵体子嗣', successor: true } },
            '子嗣继承灵智与血脉',
          ),
        buff(
          '涅槃蜕鳞，血脉提纯',
          { armor: 20, pass: 6 },
          3,
          { set: { beastLineageDone: true } },
          '雌兽本源蜕变，冲关更稳',
        ),
        buff('产崽元气大伤，闭关调息', { scars: 1, armor: 10 }, 2, {
          set: { beastLineageDone: true, protege: '幼兽' },
        }),
      ];
  const way = yield qChoice(
    'beastWay',
    '成年之志',
    [
      o('争夺族长之位', { next: 'king' }, 1, '以实力争王'),
      o('追寻远古血脉', { next: 'blood' }, 1, '淬炼本源'),
      o('回归族群', { next: 'old' }, 1, '结伴、传承与族群生活'),
    ],
    parent,
  );
  if (way.f.next !== 'old') {
    const king = way.f.next === 'king';
    yield q(
      'totem',
      '祖地试炼',
      [
        buff(
          king ? '群兽俯首' : '祖血复苏',
          king ? { power: 2, pass: 5 } : { armor: 12, rate: 20 },
          strength(s) + (s.territory36 ? 4 : 0),
          { set: { beastLineageDone: true, beastKing: king } },
        ),
        buff('试炼受挫，磨炼筋骨', { scars: 1, armor: 8 }, 2, { set: { beastLineageDone: true } }),
      ],
      way.round,
    );
    return;
  }
  yield q(
    'beastBlood',
    male ? '兽王争锋' : '神兽孕灵',
    opts,
    parent,
    '五阶成年魔兽触发，雌雄分化出不同族群与子嗣线',
  );
}

export { morph, awake, evolution, beastMilestone, special };
