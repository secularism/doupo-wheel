import { treasure } from './treasure.js';
import { special, awake } from './beasts.js';
import { chance } from './emperor.js';
import { sideVisit } from './paths.js';
import { q, qChoice, o, xp, buff, die } from './../engine/options.js';
import { flag, B, W, L, S, H, J, large, redline } from './../engine/stats.js';
import { zone, timeline } from './timeline.js';
import { force, strength } from './../engine/odds.js';
function* battle(s, parent, who = '', tier = 0, origin = '') {
  if (!who) {
    const base = force(s),
      enemies = [
        ['佣兵团', 1],
        ['狼头佣兵团', 2],
        ['二阶魔兽', 2],
        ['大斗师', 3],
        ['三阶魔兽', 3],
        ['四阶魔兽', 4],
        ['斗灵', 4],
        ['斗王', 5],
        ['五阶魔兽', 5],
        ['斗皇', 6],
        ['紫晶翼狮王', 6],
        ['天毒蝎龙兽', 7],
        ['七阶魔兽', 7],
        ['斗宗', 7],
        ['八阶魔兽', 8],
        ['斗尊', 8],
        ['半圣', 9],
        ['九阶魔兽', 9],
        ['斗圣', 10],
        ['九星斗圣', 11],
      ].filter(
        ([n, k]) =>
          k >= Math.max(1, base - 1) &&
          k <= Math.min(11, base + 2) &&
          (n !== '天毒蝎龙兽' || (s.species !== n && ['兽域', '中州'].includes(zone(s)))) &&
          (n !== '狼头佣兵团' || (zone(s) === '加玛' && s.year >= -15 && s.year <= 1)) &&
          (n !== '紫晶翼狮王' || (zone(s) === '加玛' && s.year >= -30 && s.year <= 20)),
      );
    if (s.year >= -50 && s.year < 22 && base >= 5 && base <= 8) enemies.push(['魂殿护法', 7]);
    if (zone(s) === '黑角域' && s.year >= 1 && s.year < 7 && !s.ringVengeance && base >= 4 && base <= 7)
      enemies.push(['药皇韩枫', 6]);
    if (zone(s) === '中州' && s.pill && s.year >= 9 && s.year <= 19 && base >= 6 && base <= 9)
      enemies.push(['慕骨老人', 8]);
    if ((s.hall || s.coalition) && s.year >= 14 && s.year < 22 && base >= 7)
      enemies.push(['魂灭生', 10]);
    if (flag(s, '青鳞相助') && base <= 7) enemies.push(['蛇类魔兽', base + 2]);
    const e = yield q(
      'enemy',
      B(s) ? '猎杀者' : '遭遇强敌',
      enemies.map(([name, n]) =>
        o(name, { next: 'fight', enemy: n }, 2, '对手战力' + n + '阶，己方' + strength(s) + '阶'),
      ),
      parent,
      '按境界与时代选择对手',
    );
    who = e.label;
    tier = e.f.enemy;
    parent = e.round;
  }
  const diff = tier - strength(s),
    win = diff <= 0 && tier <= force(s) + 1;
  const options = [
    xp(s, '重伤逃脱', -18, 3),
    xp(s, '断臂求生', -28, 1),
    buff('燃烧精血脱身', { rate: -8 }, 3),
    win && xp(s, '反杀，夺得修炼资源', 32, 5),
    win && xp(s, '击败对手，炼化战利品', 18, 4),
    diff <= 1 && xp(s, '临阵突破', 26, 3),
    diff >= 1 && die(s, '不敌' + who, diff > 1 ? 2 : 1),
    flag(s, '青鳞相助') &&
      who === '蛇类魔兽' &&
      xp(s, '青鳞控蛇，吞噬蛇魂', 28, 8, { remove: '青鳞相助' }, '消耗青鳞援助'),
    origin && flag(s, '磐门援手') && xp(s, '磐门接应', 20, 7, { remove: '磐门援手' }),
    !B(s) && s.rank >= 5 && xp(s, '斗气化翼，脱身疗伤', 7, 2),
    s.form && xp(s, '化形混入人群，回城养伤', 9, 2),
    s.body === '碧蛇三花瞳' && who.includes('蛇') && xp(s, '碧蛇三花瞳收服蛇兽', 44, 8),
  ];
  if (who === '蛇类魔兽' && flag(s, '青鳞相助'))
    for (let i = options.length - 1; i >= 0; i--)
      if (options[i] && (options[i].f.death || options[i].f.d?.ward < 0))
        options[i] = o('青鳞出手，免死', { remove: '青鳞相助' }, 4, '消耗青鳞援助');
  yield q(
    'fight',
    origin ? who : '对战' + who,
    options,
    parent,
    '对手' + tier + '阶，己方' + strength(s) + '阶。差两阶不可反杀，危险时先扣免死',
  );
}
function* meet(s, parent) {
  const b = B(s),
    lib = b ? W.meet : L.encounters;
  const opts = lib
    .filter(([name, p, lo, hi, cond]) => {
      if (!S.allowed(s, name, b) || s.rank < lo || s.rank > hi || (s.exp === 0 && p < 0)) return false;
      if (!cond) return true;
      if (cond === '魂殿') return s.year >= -50 && s.year < 22;
      if (cond === '妖火') return s.year >= 19;
      if (cond === '成年' || cond === '雄' || cond === '雌')
        return s.age >= 18 && (cond === '成年' || s.sex === cond);
      if (cond === '化形') return s.form;
      return cond === s.origin || flag(s, cond);
    })
    .map(([n, p, , , cond]) => xp(s, n, p, cond ? 3 : 1));
  opts.push(
    o('遭遇强敌', { next: 'battle' }, 3, '加抽对手和战果'),
    o('触发机缘', { next: 'luck' }, 4, '加抽修炼机缘'),
    o('特殊成长经历', { next: 'special' }, 3, '加抽特殊成长经历'),
  );
  if (b) opts.push(o('血脉变异', { next: 'awake' }, 2, '加抽觉醒能力'));
  opts.push(o('洞府寻宝', { next: 'treasure' }, 4, '抽取本阶宝物'));
  if (!b && H.canon(s) && s.origin === '乌坦城' && s.year >= -4 && s.year <= 5)
    opts.push(xp(s, '萧家坊市捡漏', 32, 3));
  if (s.body === '厄难毒体') opts.push(xp(s, '吞毒修炼', 35, 4));
  if (s.body === '碧蛇三花瞳') opts.push(xp(s, '吸收蛇兽斗气', 32, 4));
  if (s.fires.length) opts.push(xp(s, '异火淬体', 35, 3));
  if (!s.friend && s.age >= 18)
    opts.push(
      buff(
        b ? '同族替你挡下雷劫' : '与散修联手夺丹',
        { ward: 1 },
        2,
        { set: { friend: b ? '同族挚友' : '散修挚友' } },
        '结为挚友，冲关加2点',
      ),
    );
  if (
    s.age >= 18 &&
    !s.lover &&
    s.friend &&
    (!b || s.friend === '同族挚友' || s.friend === J.paths[s.path]?.friend)
  )
    opts.push(
      buff(
        b ? '同族合修，结为伴侣' : '结识道侣，合修斗气',
        { rate: 18 },
        3,
        { set: { lover: b ? '同族伴侣' : '同门道侣' } },
        '冲关加3点，开放携侣飞升和合修',
      ),
    );
  if (s.lover) opts.push(xp(s, '道侣合修', 44, 4));
  if (s.friend === '小医仙' && s.year <= 36) opts.push(xp(s, '小医仙解毒疗伤', 38, 4));
  if (s.friend === '紫妍' && s.year <= 48) opts.push(xp(s, '紫妍赠龙血果', 38, 4));
  if (s.friend === '海波东' && s.year <= 55) opts.push(xp(s, '冰皇传授寒气淬体', 38, 4));
  if (s.pill) opts.push(xp(s, '自炼丹药', 24, 3));
  const x = yield q('meet', large(s) + '遭遇', opts, parent, '按境界、时代、物种、栖息地和能力筛选');
  if (x.f.next === 'sideVisit') {
    yield* sideVisit(s, x);
    return;
  }
  const fn = { battle, luck: chance, special, awake, treasure }[x.f.next];
  if (fn) yield* fn(s, x.round);
}
function* preEmperor(s, parent) {
  if (s.clan !== '萧族' || s.year >= -15 || s.rank < 10 || s.clanSafe || s.protectedClan) return;
  const r = yield q(
    'riseClan',
    '萧族复兴',
    [
      buff(
        '半圣归族，重开祖地',
        { pass: 10 },
        5,
        { set: { protectedClan: true, clanSafe: true, clanRelic: true } },
        '家族守住传承，改写萧炎出身',
      ),
      buff(
        '独自炼化先祖源气',
        { rate: 20 },
        3,
        { set: { protectedClan: true, clanRelic: true } },
        '冲帝时开放先祖源气',
      ),
      buff('遭魂族伏击', { scars: 1 }, 2, { set: { protectedClan: true } }),
    ],
    parent,
    '萧炎尚未出生，萧族已有半圣。保全族脉可改写退婚线',
  );
}
function* shelter(s, parent) {
  const t = s.year;
  if (redline(s) || t >= -90 || s.stasisAt === H.at(t)[0] || (s.clanSafe && t < -1000 && s.rank < 5))
    return;
  const dest =
    t < -30000
      ? -30000
      : t < -10000
        ? -10000
        : t < -1600
          ? -1600
          : t < -1100
            ? -1100
            : t < -1000
              ? -1000
              : t < -90
                ? -90
                : -50;
  if (dest - t < 10) return;
  const safe = H.at(t)[0];
  const options = [
    buff('留在当世修炼', { rate: 12 }, 6, { set: { stasisAt: safe } }),
    o(
      B(s) ? '血脉沉眠' : '封入远古遗迹',
      { jump: dest, stasis: true, set: { stasisAt: safe }, d: { armor: 12 } },
      3,
      '苏醒于' + H.at(dest)[1],
    ),
    s.rank >= 4 &&
      o(
        '进入时空秘境',
        { jump: dest, stasis: true, set: { stasisAt: safe }, d: { pass: 6 } },
        2,
        '出关时进入' + H.at(dest)[1],
      ),
  ];
  if (B(s) && t <= -999)
    options.push(
      o(
        '沉眠至药老时代',
        { jump: -50, stasis: true, set: { stasisAt: safe }, d: { rate: 10 } },
        3,
        '从韩枫弑师继续修炼',
      ),
    );
  if (s.clan === '萧族' && s.rank >= 8 && s.clanSafe)
    options.push(
      o(
        '封印至萧炎出生',
        { jump: -15, stasis: true, set: { stasisAt: safe }, d: { pass: 7 } },
        6,
        '萧族保留传承，改抽帝裔线',
      ),
    );
  const h = yield qChoice(
    'stasis',
    '跨世机缘',
    options,
    parent,
    '封存可跨时代，保留修为与能力，生理年龄只增加1岁，其余历法时间记入封存年数。',
  );
  if (h.f.jump) yield* timeline(s, h.round);
}

export { battle, preEmperor, shelter, meet };
