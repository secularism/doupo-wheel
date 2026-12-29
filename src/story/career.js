import { assessment } from '../engine/assessment.ts';
import { finish } from './milestones.js';
import { evolution } from './beasts.js';
import { toxic } from './alchemy.js';
import { fire } from './fire.js';
import { pill, treasure } from './treasure.js';
import { strength } from './../engine/odds.ts';
import { qChoice, field, o, buff, q } from './../engine/options.ts';
import { B, clamp, cn } from './../engine/stats.ts';
import { vocations, beastNames } from './../data/vocations.js';
function* vocation(s, parent) {
  const names = Object.keys(vocations).filter(
    (k) =>
      ({
        万兽: B(s),
        帝裔: !!s.clan,
        火道: !B(s) && s.element?.includes('火'),
        毒道: s.body === '厄难毒体',
        丹道: !B(s) && !!(s.pill || s.element?.includes('火')),
        暗殿: s.year >= -1000 && s.year < 22,
      })[k] ?? true,
  );
  yield qChoice(
    'vow',
    '此生志向',
    [
      ...names.map((k) => field(k, 'vocation', k, vocations[k][5])),
      field('随缘 · 精简支线', 'chapter36', 4, '沿用原版地域与年代触发，跳过志业和额外支线'),
    ],
    parent,
    '志向与门派并行。每三次修行推进一章，四章中立功三次有机会达成专属归宿。',
  );
}
function* work36(s, parent) {
  const k = s.vocation,
    i = s.chapter36,
    v = vocations[k],
    name = k === '万兽' && i === 2 ? beastNames[s.species] || beastNames[s.route] || v[i] : v[i];
  const { chance: challenge, basis } = assessment(s),
    assisted = assessment(s, true).chance;
  const step = { chapter36: i + 1 };
  const choice = yield qChoice(
    'calling',
    k + ' · ' + cn[i + 1],
    [
      o(name, { next: 'try', set: step }, 1, '成功率 ' + challenge + '% · 成功获志业与专属奖励'),
      s.silver >= 25 &&
        o(
          '请商队相助',
          { next: 'paid', set: step, d: { silver: -25 } },
          1,
          '物资支援 · 成功率 ' + assisted + '%，仍需考核',
        ),
      o('另谋生计', { set: step, d: { silver: 18 } }, 1, '放弃本章志业，赚取商金'),
      k === '暗殿' &&
        i === 3 &&
        buff('放走囚徒，脱离分殿', { ward: 1, renown36: 1 }, 1, {
          set: { ...step, hall: false, rebel36: true },
        }),
    ],
    parent,
    basis + ' · 志业 ' + s.renown36 + ' / 3　商金 ' + s.silver,
  );
  if (choice.f.next) {
    const paid = choice.f.next === 'paid';
    const bonus = {
      商道: { silver: 35 },
      剑道: i % 2 ? { power: 1 } : { pass: 3 },
      丹道: { sense: 1 },
      薪火: { rate: 6 },
      宗师: { pass: 3 },
      暗殿: { power: 1 },
      游侠: { silver: 12, armor: 5 },
      护道: i % 2 ? { ward: 1 } : { armor: 6 },
      帝裔: { pass: 4 },
      万兽: { armor: 6, rate: 6 },
      火道: { rate: 7 },
      毒道: { armor: 8 },
    }[k];
    const effect = {
      renown: k === '宗师' ? 2 : 0,
      set:
        k === '薪火'
          ? { protege: s.protege || '山村弟子', successor: true }
          : k === '暗殿'
            ? { hall: true }
            : {},
    };
    const win = buff(name + '有成', { ...bonus, renown36: 1 }, challenge, effect);
    const rate = paid ? assisted : challenge;
    const result = yield q(
      paid ? 'patron' : 'venture',
      paid ? '商队助力' : '志业考验',
      [{ ...win, w: rate }, buff('功亏一篑，吸取教训', { sense: 1 }, 100 - rate)],
      choice.round,
    );
    if (result.f.d.renown36) {
      if (k === '丹道') {
        if (!s.pill)
          yield q(
            'study',
            '药铺入门',
            [buff('拜师学丹', { pill: 1 }, 4), buff('从辨药学起', { sense: 1 })],
            result.round,
          );
        else yield* pill(s, result.round);
      }
      if (k === '火道' && i % 2) yield* fire(s, result.round);
      if (k === '毒道' && s.rank >= 5) yield* toxic(s, result.round);
      if (k === '游侠') yield* treasure(s, result.round);
      if (k === '万兽' && i === 2 && !s.ended) yield* evolution(s, result.round);
    }
  }
  if (s.ended || i !== 3 || s.renown36 < 3) return;
  const end = s.rebel36 ? '弃暗投明，万魂归乡' : v[4];
  yield qChoice(
    'fulfil',
    '志业已成',
    [finish(end, 1, end), buff('心愿已了，继续修行', { pass: 3 }, B(s) ? 9 : 3)],
    choice.round,
    '功成归隐，或继续追寻帝境',
  );
}

export { vocation, work36 };
