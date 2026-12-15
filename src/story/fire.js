import { have } from './birth.js';
import { q, xp, buff, o, die } from './../engine/options.js';
import { availableFire, mergeLotus } from './alchemy.js';
import { B, L, statsText, flag, seq } from './../engine/stats.js';
function* fire(s, parent, specific = '') {
  if (
    B(s) ||
    !s.element.includes('火') ||
    s.rank < 1 ||
    (s.fires.length && !s.mantra) ||
    s.fires.length >= 5 ||
    s.fires.includes(specific)
  )
    return;
  if (specific && !availableFire(s, specific)) {
    yield q(
      'owner',
      '异火有主',
      [xp(s, '参悟残火', 18), buff('拜访持火者', { sense: 1 })],
      parent,
      '本源已被收服',
    );
    return;
  }
  let fireName = specific,
    ref = parent;
  if (!specific) {
    const names = Object.keys(L.fires)
      .slice(0, 8)
      .filter((n) => n !== '青莲地心火' || s.year < 2);
    if ((s.year < -90 || s.ringVengeance) && s.rank >= 4) names.push('海心焰');
    if (s.rank >= 5) names.push('九龙雷罡火', '生灵之焱');
    if ((s.disciple || s.year < -90) && s.rank >= 6) names.push('骨灵冷火');
    if (s.rank >= 8 && (s.year < -1000 || s.hall || s.yanDead || s.clan === '魂族'))
      names.push('虚无吞炎');
    if (s.rank >= 7 && (s.year < -90 || s.yanDead)) {
      if (!s.yanDead || s.deadAt <= 13 || s.flameDest === '天地') names.push('三千焱炎火');
      if (!s.yanDead || s.deadAt <= 7 || s.flameDest === '天地') names.push('陨落心炎');
    }
    if (s.rank >= 9 && (s.year < -90 || (s.yanDead && (s.deadAt <= 19 || s.flameDest === '天地'))))
      names.push('净莲妖火');
    if (s.clan === '药族' || (s.rank >= 6 && s.year < -90)) names.push('龟灵地火', '九幽风炎');
    if (s.clan === '炎族' || (s.rank >= 7 && s.year < -1000))
      names.push('八荒破灭焱', '九幽金祖火', '红莲业火');
    if ((s.clan === '古族' || (s.rank >= 8 && s.year < -1000)) && s.year < -15) names.push('金帝焚天炎');
    const free = [...new Set(names)].filter((n) => !s.fires.includes(n) && availableFire(s, n));
    if (!free.length) {
      yield q('ember', '异火已易主', [xp(s, '温养余焰', 16), buff('参悟火纹', { sense: 1 })], parent);
      return;
    }
    if (free.length === 1) return yield* fire(s, parent, free[0]);
    const f = yield q(
      'fireName',
      '异火种类',
      free.map((n) => o(n, { next: 'firePrep', target: n }, 1, '炼化成功后' + statsText(L.fires[n]))),
      parent,
      '火属性斗者，按时代及血脉筛选，焚诀允许多火',
    );
    fireName = f.label;
    ref = f.round;
  }
  const prep = yield q(
    'firePrep',
    '异火炼化条件',
    [
      have(s, '护火') && o('旧藏护火', { add: '可炼化' }, 9, '以已得护火灵物抵消反噬风险'),
      o('血莲丹、冰灵寒泉、纳灵', { add: '可炼化' }, 5, '可炼化' + fireName),
      s.rank >= 8 && o('斗尊强行护体', { add: '可炼化' }, 4, '可炼化' + fireName),
      !s.loot.includes('纳灵') && xp(s, '缺纳灵，只吸收余火', 14, 2),
      buff('寒泉失效，经脉灼伤', { rate: -6 }, 1),
    ],
    ref,
    '目标为' + fireName + '，护持不足会中断炼化',
  );
  if (!flag(s, '可炼化')) return;
  const item = yield q(
    'refine',
    '炼化异火',
    [
      buff(
        '收服' + fireName,
        L.fires[fireName],
        5 +
          (s.mantra ? 3 : 0) +
          (s.fires.includes('青莲地心火') ? 2 : 0) +
          (have(s, '护火') ? 3 : 0) +
          (fireName === '净莲妖火' && (have(s, '残图') || s.map36 || s.pieces)
            ? s.pieces === 4
              ? 12
              : 6
            : 0),
        { fire: fireName, remove: '可炼化' },
      ),
      xp(s, '火焰反噬', -25, 2, { remove: '可炼化' }) ||
        buff('火焰反噬', { armor: -14 }, 2, { remove: '可炼化' }),
      { ...die(s, '异火焚身', 1), f: { ...die(s, '异火焚身').f, remove: '可炼化' } },
    ],
    prep.round,
    '已具备炼化条件，目标为' + fireName,
  );
  if (s.dead || !item.f.fire) return;
  if (s.mantra && s.grade < 11) {
    const grades = seq(Math.min(5, 11 - s.grade)).map((k) => k + 1 + s.grade);
    yield q(
      'mantra',
      '焚诀进化',
      [
        ...grades.map((i) =>
          buff(L.methods[i][0], { rate: L.methods[i][1] - L.methods[s.grade][1] }, 1, {
            set: { grade: i, method: '焚诀·' + L.methods[i][0] },
          }),
        ),
        ...(grades.length === 1 ? [xp(s, '未进阶，吸收火能', 34)] : []),
      ],
      item.round,
      '焚诀每次收服不同异火后进化',
    );
  }
  if (s.fires.length >= 2) yield* mergeLotus(s, item.round);
}

export { fire };
