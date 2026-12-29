import { morph } from './beasts.js';
import { art } from './treasure.js';
import { advance } from './emperor.js';
import { beastAge, H, B, L, seq, cn, snake, privilege, lords, W, S, V, learnt } from './../engine/stats.ts';
import { qChoice, q, field, o, buff, skill, optionsOf, xp } from './../engine/options.ts';
function* setup(s) {
  const start = yield (['同期', '自选'].includes(s.mode) ? qChoice : q)('route', '种族', [
    field('人类', 'route', '人类', '开放出生地、学院与炼药传承', 7),
    field('萧族', 'route', '萧族', '抽萧族亲缘，开放帝血觉醒', 5),
    field('远古族裔', 'route', '远古族裔', '萧族以外的远古家族，开放天墓', 4),
    field('蛇人族', 'route', '蛇人族', '开放伴生蛇魂与异火进化', 3),
    field('魔兽', 'route', '魔兽', '按族群抽本体，开放进化与化形', 5),
    field('太虚古龙', 'route', '太虚古龙', '开放古龙岛、虚空雷池与龙凰本源果', 2),
    field('天妖凰', 'route', '天妖凰', '开放妖凰祖冢与龙凰本源果', 2),
    field('九幽地冥蟒', 'route', '九幽地冥蟒', '开放九幽黄泉与黄泉石碑', 2),
  ]);
  const eraNodes = H.nodes.filter(([t]) =>
    s.mode === '远古'
      ? t <= -1000
      : s.mode === '后世'
        ? t >= 23
        : ![-999, -11, -5, 6, 7, 10, 12, 15, 17, 18, 20, 21, 48].includes(t),
  );
  if (s.mode === '同期')
    yield qChoice(
      'era',
      '退婚当年',
      [
        o('赴乌坦城观礼', { set: { year: 0, era: '萧家退婚', region: '加玛' } }, 1, '从加玛启程'),
        o('留在故乡修行', { set: { year: 0, era: '萧家退婚' }, d: { rate: 3 } }, 1, '从故乡启程'),
      ],
      start.round,
    );
  else
    yield (s.mode === '自选' ? qChoice : q)(
      'era',
      '所处时间线',
      eraNodes.map(([t, n]) =>
        o(
          n,
          { set: { year: t, era: n } },
          t <= -1000 ? 3 : t < -15 ? 4 : t <= 3 ? 3 : 1,
          '进入' + n + '时期',
        ),
      ),
    );
  if (B(s)) yield* beastSetup(s, start.round);
  else yield* personSetup(s, start.round);
}
function* personSetup(s, parent) {
  if (s.route === '萧族') {
    const kin = yield q(
      'kin',
      '萧族血缘',
      [
        ['萧家近支', 3, 12],
        ['萧家旁支', 2, 8],
        ['萧族远支', 1, 5],
      ].map(([n, k, v]) =>
        buff(
          n,
          { rate: v },
          4 - k,
          { set: { clan: '萧族', kin: k, fullBlood: s.year <= -1000 || s.year >= 22 } },
          '亲缘决定帝血觉醒幅度',
        ),
      ),
      parent,
      '萧族专属，保留到新帝出现',
    );
    if (s.year > -1000 && s.year < 22)
      yield q(
        'xiao',
        '萧家血脉',
        [
          buff('血脉枯竭', { pass: -4, rate: 12 }),
          buff('残留血脉', { pass: 5 }),
          buff('血脉返祖', { rate: 20, pass: 3 }, 1, { set: { reverted: true } }),
        ],
        kin.round,
        '萧玄冲帝失败后，帝血衰竭',
      );
    else
      yield q(
        'xiaoFull',
        '萧族族纹',
        [
          skill('青色族纹', { pass: 6 }),
          skill('金色族纹', { power: 1 }),
          skill('紫金族纹', { rate: 22 }),
          skill('护族印记', { ward: 1 }),
        ],
        kin.round,
        '萧族仍有血脉传承',
      );
  } else if (s.route === '远古族裔') {
    const active = Object.fromEntries(
      Object.entries(L.clans).filter(
        ([k]) => k !== '萧族' && s.year < ({ 灵族: 16, 石族: 19, 药族: 20, 魂族: 23 }[k] ?? Infinity),
      ),
    );
    const c = yield q('clan', '远古八族', optionsOf(active, 'clan'), parent, '所处时代仍有族人传承');
    {
      const g = yield q(
        'blood',
        '血脉品级',
        seq(10).map((i) =>
          buff(i === 9 ? '神品' : cn[i + 1] + '品', { rate: (i + 1) * 4 }, i > 7 ? 1 : 3, {
            set: { blood: i + 1 },
          }),
        ),
        c.round,
        '远古血脉',
      );
      if (s.clan === '古族' && s.blood >= 4)
        yield q(
          'tattoo',
          '古族族纹',
          [
            skill('银色族纹', { pass: 6 }),
            skill('金色族纹', { power: 1 }),
            s.blood >= 7 && skill('紫金族纹', { power: 2 }),
            s.blood === 10 && skill('七彩金族纹', { ward: 2 }),
          ],
          g.round,
          '古族血脉四品起，神品可抽七彩金',
        );
    }
  } else if (snake(s)) {
    yield q('tribe', '蛇人部落', optionsOf(L.snake, 'origin'), parent, '蛇人血统');
    yield q(
      'serpent',
      '伴生蛇魂',
      [
        skill('双头火灵蛇', { rate: 14 }),
        skill('赤冰蛇', { armor: 15 }),
        skill('岩蛇', { pass: 6 }),
        skill('紫幽炎蛇', { rate: 20 }),
      ],
      parent,
      '蛇人伴生魂',
    );
  } else
    yield (s.mode === '自选' ? qChoice : q)(
      'home',
      '出生地',
      optionsOf(
        s.year < -90
          ? {
              中州北域: { armor: 16 },
              兽域边境: { rate: 15 },
              莽荒古域: { power: 1 },
              远古遗迹: { pass: 6 },
              西北荒原: { rate: 12, armor: 8 },
            }
          : L.homes,
        'origin',
      ),
    );
  if (s.clan && (s.clan !== '萧族' || s.fullBlood)) {
    const high = s.fullBlood || s.blood >= 7;
    const pos = (name, lineage, d, w) =>
      buff(
        name,
        d,
        w,
        { set: { lineage, position: name } },
        lineage >= 2 ? '家族直供，前五境额外加速，斗师可入族库' : '按血脉与身份核算初始修为',
      );
    yield q(
      'position',
      '族中身份',
      [
        pos('支脉子弟', 0, { armor: 8 }, 5),
        pos('嫡系子弟', 1, { rate: 12 }, 4),
        pos('长老亲传', 2, { pass: 4, rate: 14 }, high ? 5 : 2),
        high && pos('少族长', 3, { pass: 6, rate: 18 }, 2),
      ],
      parent,
      '七品以上或萧族全盛时可抽少族长。任何身份都不会预设阵营',
    );
  }
  yield q(
    'element',
    '斗气属性',
    optionsOf(L.affinities, 'element').map((x) => ({
      ...x,
      w: x.label === '火中带木' ? 4 : x.label === '火属性' ? 3 : 1,
    })),
  );
  yield q('sense', '灵魂感知力', [
    buff('寻常', { sense: 1 }),
    buff('出众', { sense: 2 }),
    buff('天生强横', { sense: 3 }),
    buff('灵魂变异', { sense: 4 }),
  ]);
  yield q('talent', '修炼天赋', optionsOf(L.talent, 'talent'));
  yield q(
    'body',
    '特殊体质',
    optionsOf(L.body, 'body').filter((x) => x.label !== '碧蛇三花瞳' || s.route === '人类'),
  );
  const age = yield q(
    'age',
    '开局年龄',
    [10, 12, 14, 15, 16, 17, 18, 19].map((v) =>
      o(v + '岁', { set: { age: v, rank: 0 } }, 1, '从斗之气开始，未满二十可参加招生'),
    ),
  );
  const startXP =
    privilege(s) >= 7
      ? [70, 80, 90, 110, 135, 165, 200]
      : privilege(s) >= 4
        ? [40, 50, 60, 70, 80, 90, 105, 130]
        : [5, 10, 15, 20, 30, 40, 50, 60, 70, 80, 90];
  const init = yield q(
    'initial',
    '初始修为',
    startXP.map((v) =>
      o(
        cn[Math.min(9, Math.floor(v / 10) + 1)] + '段斗之气（' + v + '）',
        { xp: v },
        v >= 90 && privilege(s) >= 7 ? 4 : v >= 90 ? 1 : 2,
      ),
    ),
    age.round,
    '高品血脉可直接凝聚气旋，溢出修为计入斗者',
  );
  yield* advance(s, init.round);
  if (s.dead || s.ended) return;
  yield* art(s, age.round);
  if (s.age < 20 && (s.rank > 0 || s.exp >= 70) && !snake(s) && s.year >= -50) {
    const entry = yield q(
      'school',
      '迦南学院招生',
      [
        buff('录取', { rate: 15 }, 4, { add: '外院' }, '开放内院选拔'),
        xp(s, '落选，闭关苦修', 18, 2),
        buff('导师亲传', { pass: 7 }, 2, { add: '外院' }, '开放内院选拔'),
      ],
      init.round,
      '未满二十，斗之气八段以上',
    );
  }
}
function* beastSetup(s, parent) {
  let fam = { round: parent },
    sp = fam;
  if (lords[s.route]) {
    const family = lords[s.route],
      species = s.route,
      [, minTier] = W.species[family].find((a) => a[0] === species);
    const heritage = {
      太虚古龙: [
        ['龙皇一脉', { power: 2 }],
        ['虚空龙印', { pass: 9 }],
        ['太虚龙体', { armor: 24 }],
      ],
      天妖凰: [
        ['妖凰圣翼', { armor: 22 }],
        ['远古凰血', { rate: 25 }],
        ['妖凰钟', { power: 1, pass: 5 }],
      ],
      九幽地冥蟒: [
        ['黄泉寒体', { armor: 24 }],
        ['冥蛇王血', { rate: 24 }],
        ['九幽蛇魂', { pass: 10 }],
      ],
    };
    sp = yield q(
      'royalBlood',
      species + '传承',
      heritage[species].map(([n, d]) =>
        skill(n, d, 1, { set: { family, species, minTier } }, '起步' + cn[minTier] + '阶'),
      ),
      parent,
      '三大魔兽族群专属传承',
    );
  } else {
    fam = yield q(
      'family',
      '魔兽种类',
      Object.keys(W.species).map((k) =>
        field(
          k,
          'family',
          k,
          '可抽' +
            W.species[k]
              .filter(([n]) => !lords[n])
              .map(([n]) => n)
              .join('、'),
        ),
      ),
      parent,
      '魔兽出身',
    );
    sp = yield q(
      'species',
      '魔兽本体',
      W.species[s.family]
        .filter(([n]) => !lords[n])
        .map(([n, r, d]) => buff(n, d, 1, { set: { species: n, minTier: r } }, '起步' + cn[r] + '阶')),
      fam.round,
      '按种类选择本体',
    );
  }
  const regions = W.habitats[s.species];
  if (!regions || regions.length < 2 || regions.some((n) => !W.regions[n]))
    throw Error('栖息地未配置 ' + s.species);
  yield q(
    'habitat',
    '栖息地',
    regions.map((n) => buff(n, W.regions[n], 1, { set: { origin: n } })),
    sp.round,
    '按本体筛选栖息地',
  );
  yield q('sex', '雌雄', [
    field('雄性', 'sex', '雄', S.noble(s) ? '统御本族，成年可争兽王之位' : '成年开放争偶与族群统御', 1, {
      power: 1,
    }),
    field(
      '雌性',
      'sex',
      '雌',
      S.noble(s) ? '血脉纯化，成年可孕育神兽后裔' : '成年开放孕育灵胎与血脉反哺',
      1,
      { rate: 8 },
    ),
  ]);
  const base = s.minTier;
  const purity = yield q('purity', '血脉纯度', [
    buff('驳杂', { rate: -15 }, 2),
    buff('普通', { rate: 5 }, 5),
    buff('纯血', { rate: 18 }, 3),
    buff('上古血脉', { rate: 30 }, 1),
    buff('返祖', { pass: 10 }, 1),
  ]);
  const weights = {
    驳杂: [12, 2, 0],
    普通: [7, 4, 1],
    纯血: [3, 6, 2],
    上古血脉: [2, 5, 5],
    返祖: [1, 3, 8],
  }[purity.label];
  const init = yield q(
    'tier',
    '初始阶位',
    seq(base === 1 ? 2 : 3).map((i) => {
      const age = beastAge(s.route, base + i);
      return o(
        cn[i + base] + '阶魔兽',
        { set: { rank: i + base, age, since: age } },
        weights[i],
        '突破需要' + L.beast[i + base] + '修为',
      );
    }),
    purity.round,
    s.species + '最低' + cn[base] + '阶，' + purity.label + '血脉决定各阶权重',
  );
  yield q(
    'innate',
    '本命天赋',
    (W.innate[s.species] || W.innate[s.family]).map((n, i) =>
      skill(n, i === 0 ? { power: 1 } : i === 1 ? { ward: 1 } : { rate: 20 }),
    ),
    fam.round,
    '按本体选择天赋',
  );
  if (lords[s.route]) {
    const home = {
      太虚古龙: ['虚空雷池', '吸收黑魔雷', '虚空穿梭术'],
      天妖凰: ['妖凰祖冢', '炼化凰骨', '妖凰翼'],
      九幽地冥蟒: ['九幽黄泉', '冥水淬骨', '黄泉指'],
    }[s.route];
    yield q(
      'ancestry',
      home[0],
      [
        xp(s, home[1], 30, 4),
        skill(home[2], { power: 1, pass: 5 }, 3),
        buff('血脉反噬', { scars: 1 }, 1),
      ],
      sp.round,
      '本族祖地专属机缘',
    );
  }
  if (s.rank >= 7) yield* morph(s, init.round);
}

function have(s, tag) {
  return V.items.some((x) => x.tag === tag && s.loot.includes(x.name));
}
function canStudy(s, c) {
  return (
    !c ||
    (c === '天妖凰' && s.species === '天妖凰') ||
    (c === '火' && s.element?.includes('火')) ||
    (c === '双火' && s.fires.length >= 2 && s.year >= 3 && H.canon(s)) ||
    (c === '蛇瞳' && s.body === '碧蛇三花瞳') ||
    c === s.clan ||
    (['冰', '风', '雷'].includes(c) && (s.element === c + '属性' || have(s, c))) ||
    (c === '灵魂' && s.sense >= 2) ||
    (c === '魂殿' && (s.hall || s.clan === '魂族'))
  );
}
function artList(s) {
  const table = [...L.arts, ...V.arts];
  return table
    .filter(
      ([name, , min = 0, c, src]) =>
        !learnt(s, name) &&
        s.rank >= min &&
        canStudy(s, c) &&
        (!['炎玄爆', '焰分噬浪尺'].includes(name) || s.element?.includes('火') || s.fires.length) &&
        (name !== '铁山拳' || s.rank > 0 || s.exp >= 60) &&
        (!src ||
          s.year >= -90 ||
          !/(迦南|黑角|海波东|乌坦|萧厉|云岚|曹颖|天冥|风雷|慕兰|冰河谷|血宗|青鳞)/.test(src)) &&
        (name !== '佛怒火莲' || !s.yanDead),
    )
    .map(([n, d, , c, src]) =>
      skill(n, d, (c ? 3 : 1) + (n.includes('尺') && have(s, '尺') ? 5 : 0), {}, src || ''),
    );
}

export { artList, have, setup };
