import { bonded } from './lineage.js';
import { q, skill, xp, buff, qChoice, o, die } from './../engine/options.ts';
import { H, learnt } from './../engine/stats.ts';
// 3.6 · 因果与支线。事件均通过原有的 apply / commit 结算。
const marks = {
  丹心: { sense: 2 },
  余烬: { rate: 7 },
  兽魂: { armor: 9 },
  道心: { pass: 4 },
  故人: { ward: 1 },
  商印: { silver: 30 },
  // 结局印记只在当次转生时提供，沿用单局 mark 字段回放。
  劫痕: { armor: 6 },
  长明: { sense: 1 },
  静修: { rate: 5 },
  行囊: { silver: 15 },
};
const lines36 = [
  '萧炎陨落',
  '古玉封存',
  '萧族存续',
  '药老易主',
  '云岚长存',
  '纳兰胜约',
  '化干戈为玉帛',
  '双帝并肩',
  '魂帝统治',
  '雏丹易主',
  '蛇族新盟',
  '龙凰降世',
];
const fireInfo = {
  青莲地心火: '沙漠寻火 · 莲座护持后续炼化',
  陨落心炎: '天焚炼气塔／岩浆幼火 · 每次修行额外获得本境4%修为',
  骨灵冷火: '药尘传承 · 炼药考核加权',
  海心焰: '清算韩枫 · 护持交易行船',
  三千焱炎火: '丹会星域 · 免死两次',
  九龙雷罡火: '焚炎谷 · 丹雷淬体加权',
  生灵之焱: '药园 · 低阶限龄延后八年，免死两次',
  金帝焚天炎: '古族 · 破境加成',
  净莲妖火: '妖火空间 · 净化已有暗伤',
  虚无吞炎: '远古与魂族机缘 · 每次修行额外获得本境6%修为',
};
function availableFire(s, n) {
  if (n === '青莲地心火' && s.desert?.owner && s.desert.owner !== '散落') return false;
  if (!H.canon(s)) return true;
  const y = s.year;
  if (n === '青莲地心火') return y <= 2;
  if (n === '陨落心炎') return y <= 5 || y === 10;
  if (n === '三千焱炎火') return y <= 13;
  if (n === '净莲妖火') return y <= 19;
  if (n === '骨灵冷火') return y < -90 || s.disciple;
  return true;
}
function* mergeLotus(s, parent) {
  const n = s.fires.length;
  if (n < 2 || s.lotus >= n) return;
  const name = [
    '',
    '',
    s.year >= 3 && H.canon(s) ? '佛怒火莲' : '异火莲台',
    '毁灭火莲·三火归一',
    '四色火莲',
    '五色火莲',
  ][n];
  const w = Math.max(2, 6 + s.soul + Math.floor(s.pill / 3) - n);
  yield q(
    'merge',
    '异火融合',
    [
      skill(
        name,
        { power: s.lotus ? 1 : n + 1, pass: s.lotus ? 1 : 4 },
        w,
        { set: { lotus: n } },
        '保留旧招，领悟更高阶火莲',
      ),
      xp(s, '收拢余焰，暂缓融合', 38, 2),
      buff('灵魂震荡，来日再试', { armor: -6 }, Math.max(1, n - s.soul)),
    ],
    parent,
    '灵魂境界与丹术可提高融合机会，失败后可再试',
  );
}
const materials = (s) => [
  s.fires.length >= 3 || s.borrowFire,
  s.loot.includes('七阶天毒蝎龙兽魔核'),
  s.loot.includes('菩提化体涎'),
];
function* toxic(s, parent) {
  const [flame, core, dew] = materials(s);
  if (learnt(s, '毒丹凝成')) return;
  const ally = s.disciple || bonded(s) || s.pill >= 6 || s.bonds.小医仙 >= 30;
  if (flame && core && dew) {
    const act = yield qChoice(
      'antidote',
      '毒丹之法',
      [
        o('开炉凝丹', { next: 'cure' }, 1, '失手将受伤，可能身亡'),
        buff('温养经脉，择日再试', { armor: 3 }),
      ],
      parent,
    );
    if (act.f.next)
      yield q(
        'cure',
        '凝聚毒丹',
        [
          skill('毒丹凝成', { rate: 30, armor: 12 }, ally ? 9 : 5),
          buff('凝丹失败，封存材料', { armor: -15 }),
          die(s, '毒力反噬'),
        ],
        act.round,
        '三火、魔核与菩提化体涎齐备。好友或丹术可助力',
      );
    return;
  }
  const offers = [
    !flame && o('请人借火', { next: 1 }, 1, '三火之力，师承与挚友可助力'),
    !core && o('深入落神涧', { next: 2 }, 1, '追寻天毒蝎龙兽'),
    !dew && o('赴黑角域拍卖会', { next: 3 }, 1, '寻找菩提化体涎'),
    buff('暂封毒体，保留进度', { armor: 2 }),
    s.silver >= 30 &&
      (!dew || !core) &&
      o(
        '商会代购',
        { loot: !dew ? '菩提化体涎' : '七阶天毒蝎龙兽魔核', d: { silver: -30 } },
        1,
        '直接补足一份材料',
      ),
  ];
  const a = yield qChoice(
    'antidote',
    '寻访毒丹材料',
    offers,
    parent,
    '每三次修行可再访，已有材料计入进度',
  );
  const k = a.f.next;
  if (!k) return;
  const name = ['', '三火之约', '七阶天毒蝎龙兽魔核', '菩提化体涎'][k];
  yield q(
    'material',
    '毒丹机缘',
    [
      o(
        '取得' + name,
        k === 1 ? { set: { borrowFire: true } } : { loot: name },
        ally || s.fires.length >= 2 || s.herbMap ? 9 : 5,
        '材料入手',
      ),
      buff('空手而归，记下路径', { sense: 1 }, 2),
    ],
    a.round,
  );
}

export { availableFire, mergeLotus, toxic, materials, marks, lines36, fireInfo };
