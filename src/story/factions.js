import { pill } from './treasure.js';
import { fire } from './fire.js';
import { strength } from './../engine/odds.ts';
import { clamp, B } from './../engine/stats.ts';
import { o, qChoice, buff, q, xp } from './../engine/options.ts';
function* faction36(s, parent) {
  const guilds = [
    ['星陨阁', '风尊者', '护送药尘旧部', '星陨令', { ward: 1 }],
    ['风雷阁', '雷尊者', '闯过九天雷狱', '风雷真意', { power: 2 }],
    ['焚炎谷', '唐震', '替唐火儿稳住丹火', '九龙火印', { rate: 13 }],
    ['冰河谷', '冰尊者', '镇压寒潭毒雾', '玄冰护体', { armor: 18 }],
    ['花宗', '云韵', '护持花宗继位大典', '花宗信物', { pass: 6 }],
    ['丹塔', '曹颖', '为丹塔修复灵魂古阵', '丹塔客卿', { sense: 2 }],
    ['天冥宗', '天冥宗长老', '潜入九幽秘境', '幽冥古卷', { power: 1, armor: 8 }],
    ['古族', '古薰儿', '为古界守门', '古界令', { pass: 5 }],
    ['魂殿', '魂殿护法', '护送分殿密函', '分殿令', { power: 1, rate: 7 }],
  ];
  const opts = guilds
    .filter(
      ([n]) =>
        !(n === '花宗' && s.year < 11) && !(n === '星陨阁' && s.hall) && !(n === '魂殿' && s.coalition),
    )
    .map(([n, who, task, gift, d]) =>
      o(
        n + ' · ' + task,
        { next: 'job', n, who, gift, duty: d },
        1,
        '完成可获' + gift + '，留下客卿身份。' + (n === '魂殿' ? '将投靠魂殿。' : ''),
      ),
    );
  const act = yield qChoice(
    'guild36',
    '中州 · 九方请帖',
    [...opts, buff('独行，不受征召', { pass: 2 })],
    parent,
    '选一方势力结交，原修行门派保留。声望、境界与故人情分可提高成功率。',
  );
  if (!act.f.next) return;
  const { n, who, gift, duty } = act.f,
    chance = clamp(42 + strength(s) * 4 + (s.bonds[who] || 0) / 3 + Math.min(10, s.standing), 30, 95);
  yield q(
    'guildTrial',
    n + ' · 试炼',
    [
      buff('受赐' + gift, duty, Math.round(chance), {
        ties: { [who]: 35 },
        set: { guest36: n, ...(n === '魂殿' ? { hall: true, coalition: false } : {}) },
      }),
      buff('错失客卿之位', { sense: 1 }, 100 - Math.round(chance)),
    ],
    act.round,
    '结交成功率 ' + Math.round(chance) + '%',
  );
  if (
    s.guest36 === '焚炎谷' &&
    !B(s) &&
    s.element?.includes('火') &&
    (!s.fires.length || s.mantra) &&
    !s.fires.includes('九龙雷罡火')
  )
    yield* fire(s, act.round, '九龙雷罡火');
  if (s.guest36 === '丹塔' && s.pill) yield* pill(s, act.round);
}
function* benefactor(s, parent) {
  const cards = [];
  const offer = (n, l, d, desc) => {
    if (s.bonds[n] >= 30)
      cards.push(buff(n + ' · ' + l, d, 1, { ties: { [n]: -20 } }, desc + '，消耗20情分'));
  };
  if (!s.yanDead && !s.enmity) offer('萧炎', '赠丹', { pass: 5 }, '请故友炼制破境灵丹');
  offer('雅妃', '商会分红', { silver: 32 }, '取回寄售所得');
  offer('海波东', '冰皇护法', { ward: 1 }, '获得一次免死');
  offer('紫妍', '古龙精血', { power: 1 }, '淬炼肉身');
  offer('云韵', '风之极', { rate: 12 }, '参悟风系传承');
  offer('药尘', '灵魂指点', { sense: 2 }, '修行灵魂力量');
  offer('小医仙', '疗毒', { armor: 8, ...(s.scars ? { scars: -1 } : {}) }, '缓解伤势');
  offer('美杜莎', '蛇族接应', { ward: 1 }, '免死一次');
  if (!cards.length) return false;
  yield qChoice(
    'favor36',
    '故人之约',
    [...cards, xp(s, '保留情分，闭关自修', 12)],
    parent,
    '不同故人提供不同的援助',
  );
  return true;
}

export { faction36, benefactor };
