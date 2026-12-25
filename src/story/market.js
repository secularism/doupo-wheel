import { fire } from './fire.js';
import { strength } from './../engine/odds.ts';
import { materials } from './alchemy.js';
import { B } from './../engine/stats.ts';
import { buff, xp, o, qChoice, q } from './../engine/options.ts';
function* bazaar(s, parent) {
  const price = s.bonds.雅妃 >= 25 ? 12 : 18;
  const options = [
    buff('寄售沿途所得', { silver: 12 }),
    xp(s, '参悟古物上的斗气', 14),
    s.silver >= price && buff('拍下护心古玉', { silver: -price, ward: 1 }),
    s.silver >= price &&
      s.pieces < 4 &&
      buff(
        '拍下妖火残片',
        { silver: -price },
        1,
        { set: { pieces: s.pieces + 1 } },
        '集齐四角可破妖火幻境',
      ),
    s.silver >= 30 &&
      s.protege &&
      buff(
        '资助弟子远游',
        { silver: -30, pass: 4 },
        1,
        { set: { heir36: true } },
        '弟子游历归来，可传位归隐',
      ),
  ];
  if (!B(s) && s.silver >= 35 && s.element?.includes('火') && !s.mantra && s.rank > 0)
    options.push(
      buff(
        '换取焚诀残本',
        { silver: -35 },
        1,
        { set: { mantra: true, grade: Math.max(0, s.grade), method: '焚诀·残卷' } },
        '保留原有功法加成，开启多火融合',
      ),
    );
  if (s.body === '厄难毒体' && s.silver >= 25 && !materials(s)[2])
    options.push(o('竞得菩提化体涎', { loot: '菩提化体涎', d: { silver: -25 } }, 1, '毒丹材料'));
  yield qChoice(
    'bazaar',
    '行商 · 竞宝',
    options,
    parent,
    '商金 ' + s.silver + ' · ' + (price === 12 ? '雅妃为你留了折扣' : '可先寄售，再等下次开市'),
  );
}
function* fireThief(s, parent) {
  const allowed =
    !B(s) &&
    s.element?.includes('火') &&
    s.rank >= 1 &&
    (!s.fires.length || s.mantra) &&
    s.fires.length < 5;
  if (!allowed) return;
  const name = s.year === 2 ? '青莲地心火' : s.year === 7 ? '海心焰' : s.year === 19 ? '净莲妖火' : '';
  if (!name || s.fires.includes(name)) return;
  const conditions =
    s.year === 7 ? s.hanTrail || s.rank >= 5 : s.year === 19 ? s.pieces >= 4 || s.rank >= 8 : true;
  if (!conditions) return;
  const a = yield qChoice(
    'seek36',
    name + ' · 归属',
    [
      o('抢先寻找本源', { next: 'find' }, 1, '通过试炼后仍须自行炼化'),
      buff('留下火种，换取人情', { pass: 2 }, 1, { ties: { 萧炎: 15 } }),
      xp(s, '收取余火，安全离开', 15),
    ],
    parent,
    s.year === 7 ? '韩枫败走，海心焰失去庇护' : '若先行收服，原有持火者将失去机缘',
  );
  if (!a.f.next) return;
  const weight =
    3 +
    strength(s) +
    ((s.snakePact && s.year === 2) || (s.pieces >= 4 && s.year === 19) || (s.hanTrail && s.year === 7)
      ? 5
      : 0);
  const r = yield q(
    'seekTrial',
    '寻火试炼',
    [
      o('锁定本源', { next: 'refine' }, weight, '开启炼化'),
      buff('火浪逼退，错失先机', { armor: -5 }, 4),
    ],
    a.round,
  );
  if (r.f.next) yield* fire(s, r.round, name);
}

export { fireThief, bazaar };
