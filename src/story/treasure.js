import { awake, morph } from './beasts.js';
import { prop } from './../engine/odds.js';
import { B, V, redline, flag, snake, capRank, learnt, cn, L, seq } from './../engine/stats.js';
import { q, buff, o, xp } from './../engine/options.js';
import { artList, have } from './birth.js';
function* art(s, parent) {
  const choices = artList(s);
  if (choices.length >= 2)
    yield q('art', '斗技', choices, parent, '按属性、兵器、境界与血脉筛选，排除已掌握的斗技');
  else
    yield q(
      'trainArt',
      '斗技修炼',
      [buff('小成', { power: 1 }), buff('大成', { pass: 8 }), buff('圆满', { rate: 20 })],
      parent,
      '本阶新斗技不足两门，改修已有斗技',
    );
}
function pool(s) {
  const b = B(s);
  return V.items.filter(
    (x) =>
      s.rank >= x.lo &&
      s.rank <= x.hi &&
      !s.loot.includes(x.name) &&
      (!x.reserve || s.clan === '药族' || s.pill >= 1 || s.disciple) &&
      (x.tag !== '延寿' || !!redline(s)) &&
      (x.tag !== '化形' || (b && !s.form && !flag(s, '化形丹'))) &&
      (!b || s.form || !['兵器', '灵宝'].includes(x.kind)) &&
      (s.year >= -90 ||
        !/(萧炎|云韵|纳兰|萧厉|美杜莎|薰儿|林修崖|柳擎|吴昊|韩枫|唐震|迦南|米特尔|药尘|魂天帝)/.test(
          x.source,
        )) &&
      (x.source !== '萧炎' ||
        (s.year >= 0 && !s.ringOwner && !s.clanSafe && (!s.yanDead || s.deadAt >= 1))) &&
      (x.source !== '魂天帝' || (s.year >= 22 && !s.yanDead && !s.sealedJade)) &&
      (x.tag !== '魂殿' || s.hall || s.clan === '魂族' || s.rank >= 7),
  );
}
function drop(s, x) {
  const d = { ...x.d },
    f = { loot: x.name, d },
    notes = [];
  if (x.pct) f.xp = prop(s, x.pct);
  if (x.tag === '延寿') {
    f.set = { extraYears: (s.extraYears || 0) + 10 };
    notes.push('斗宗前各道年龄门槛推迟10年');
  }
  if (x.tag === '蛇族' && (snake(s) || s.family === '蛇族')) {
    d.rate = 25;
    d.power = 1;
    notes.push('蛇族血脉蜕变');
  }
  if (x.tag === '疗伤' && s.scars) d.scars = -1;
  if (x.tag === '化形') {
    f.add = '化形丹';
    f.next = 'morph';
    notes.push('提前开放化形');
  }
  if (x.tag === '破境' && !flag(s, '破境丹') && !capRank(s)) {
    f.add = '破境丹';
    notes.push('下次冲关加15点');
  }
  if (x.tag === '龙吟' && !learnt(s, '龙吟九天')) {
    f.skill = '龙吟九天';
    d.power = 1;
    notes.push('领悟龙吟九天');
  }
  if (x.tag === '护火') notes.push('可护持异火炼化');
  if (x.tag === '残图') notes.push('妖火炼化时提高成功率');
  if (x.tag === '丹鼎') notes.push('炼丹可额外开炉');
  if (x.tag === '残卷') {
    f.next = 'art';
    notes.push('另抽斗技');
  }
  if (x.tag === '药材' && s.pill > 0) {
    f.next = 'brew';
    notes.push('开放炼丹');
  }
  if (x.tag === '尺') notes.push('尺法权重提高');
  if (x.tag === '雷' || x.tag === '风') notes.push('开放' + x.tag + '属性斗技');
  return o(x.name, f, 1, notes.join('，'));
}
function* treasure(s, parent) {
  const groups = new Map();
  for (const x of pool(s)) {
    if (!groups.has(x.kind)) groups.set(x.kind, []);
    groups.get(x.kind).push(x);
  }
  const types = [...groups]
    .filter(([, xs]) => xs.length >= 2)
    .map(([k]) =>
      o(
        k,
        { next: 'loot' },
        k === '药材' && (s.pill || have(s, '丹鼎')) ? 5 : 3,
        '抽取本境界可得的' + k,
      ),
    );
  types.push(
    o(
      B(s) && !s.form ? '血脉觉醒' : '斗技秘卷',
      { next: B(s) && !s.form ? 'awake' : 'art' },
      3,
      '获得本阶传承',
    ),
  );
  if (types.length < 2) {
    yield* (B(s) && !s.form ? awake : art)(s, parent);
    return;
  }
  const type = yield q(
    'cache',
    '机缘种类',
    types,
    parent,
    '按境界与化形状态筛选。相同宝物一生只抽取一次',
  );
  if (type.f.next === 'art') {
    yield* art(s, type.round);
    return;
  }
  if (type.f.next === 'awake') {
    yield* awake(s, type.round);
    return;
  }
  const item = yield q(
    'loot',
    type.label,
    groups.get(type.label).map((x) => drop(s, x)),
    type.round,
    '本境界可得，获得即结算。药材、秘卷与化形丹可能触发隐藏盘',
  );
  if (item.f.next === 'morph') yield* morph(s, item.round);
  if (item.f.next === 'art') yield* art(s, item.round);
  if (item.f.next === 'brew') yield* brew(s, item);
}
function* brew(s, item) {
  const ds = pool(s)
    .filter((x) => x.kind === '丹药' && x.tag !== '化形' && x.recipe <= s.pill)
    .map((x) => drop(s, x));
  const quality =
    (have(s, '丹鼎') ? 2 : 0) + (s.clan === '药族' ? 2 : 0) + (s.pill || 0) + (s.disciple ? 3 : 0);
  const bonus = ds.map((x) => ({ ...x, w: 1 + Math.floor(quality / 3) }));
  yield q(
    'brew',
    '开炉炼丹',
    [
      ...bonus,
      buff('提炼药液', { rate: 4 }, 2),
      xp(s, '药渣回收', 12, 2),
      buff('炸鼎受伤', { scars: 1 }, Math.max(1, 5 - quality)),
    ],
    item.round,
    '取得' + item.label + '。仅开' + cn[s.pill] + '品及以下丹方，丹鼎和师承降低炸鼎风险',
  );
}
function* method(s, parent) {
  const set = L.methods
    .slice(0, s.clan ? 9 : 7)
    .map(([name, p], i) => buff(name, { rate: p }, 2, { set: { method: name + '功法', grade: i } }));
  if (s.element.includes('火'))
    set.push(
      buff(
        '焚诀',
        { rate: 5 },
        5,
        { set: { method: '焚诀', grade: 0, mantra: true } },
        '吞噬异火可进化',
      ),
    );
  const m = yield q('method', '功法', set, parent, '凝聚气旋后；火属性开放焚诀');
  if (s.element === '火中带木' && s.sense >= 2 && !s.pill) {
    yield q(
      'alchemy',
      '炼药师入门',
      [
        buff('一品炼药师', { pill: 1 }, 4, {}, '炼丹修炼＋4%'),
        buff('二品炼药师', { pill: 2 }, 2, {}, '炼丹修炼＋8%'),
        xp(s, '炸鼎，改修斗气', 24, 1),
      ],
      m.round,
      '火中带木、感知至少2，已凝旋',
    );
  }
}
export const soulLimit = (s) => (s.rank >= 11 ? 3 : s.rank >= 7 ? 2 : s.rank >= 3 ? 1 : 0);
export const pillLimit = (s) => Math.min(s.rank + 2, [7, 8, 9, 9][s.soul]);
function* soul(s, parent) {
  const cap = soulLimit(s);
  if (cap > s.soul) {
    yield q(
      'soul',
      '灵魂突破',
      [
        buff(['灵境', '天境', '帝境'][s.soul], { soul: 1 }, 4, {}, '修炼＋5%，提高炼药上限'),
        xp(s, '灵魂反噬', -15, 2) || buff('识海受损', { rate: -5 }),
        buff('感知增强', { sense: 1 }, 2, {}, '修炼＋3%'),
      ],
      parent,
      '达到灵魂进阶门槛',
    );
  }
}
function* pill(s, parent) {
  if (!s.pill) return;
  const cap = pillLimit(s);
  if (cap > s.pill) {
    const p = yield q(
      'exam',
      '炼药师考核',
      [
        ...seq(Math.min(2, cap - s.pill)).map((i) =>
          buff(
            cn[s.pill + i + 1] + '品炼药师',
            { pill: i + 1 },
            s.fires.includes('骨灵冷火') || s.recipe36 ? 7 : 4,
            {},
            '修炼＋' + 4 * (i + 1) + '%',
          ),
        ),
        xp(s, '炼废一炉，回收药力', 8, 2),
        xp(s, '炸鼎反噬', -12, 1),
      ],
      parent,
      '灵境可升八品，天境可升九品',
    );
    if (p.f.d?.pill && s.pill >= 8)
      yield q(
        'thunderPill',
        s.pill === 8 ? '八品丹雷' : '九品丹药',
        s.pill === 8
          ? [
              xp(s, '两色丹雷淬体', 15),
              xp(s, '五色丹雷淬体', 30),
              buff('九色丹雷淬体', { pass: 9 }, s.fires.includes('九龙雷罡火') ? 4 : 1),
              buff('丹毁重伤', { armor: -10 }),
            ]
          : [xp(s, '九品宝丹', 30), xp(s, '九品玄丹', 45), buff('九品金丹', { ward: 2 })],
        p.round,
        '刚晋升高品炼药师',
      );
  }
}

export { art, soul, method, treasure, pill, pool, drop, brew };
