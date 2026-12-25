import { qChoice, q, o, buff } from '../engine/options.ts';
import { dateLabel } from '../engine/calendar.ts';
import { explore } from './explore.js';
import { brew } from './camp.js';
import { bazaar } from './market.js';
import { timeline } from './timeline.js';
import { itinerary, visit, localPeople, routeOptions } from './itinerary.js';
import { desertQuest } from './desert.js';
import { academyQuest } from './academy.js';
import { jiamaQuest } from './jiama.js';
import { beastQuest } from './beast-realm.js';
import { centralQuest } from './central.js';
import { upperQuest } from './upper-realm.js';
import { expedition } from './expedition.js';

import { den, denAction } from './den.js';
import { letters, letterAction } from './letters.js';
function recipients(s) {
  const known = new Set([
    ...Object.keys(s.world?.people || {}),
    ...s.contacts.map((contact) => contact.name),
    s.friend,
    ...(s.yanFriend ? ['萧炎'] : []),
    ...(s.disciple ? ['药尘'] : []),
  ]);
  return [...known].filter((name) => s.bonds[name] > 0 && !(name === '萧炎' && s.yanDead));
}

export function planningOptions(s) {
  return [
    o(
      '连续修炼五次',
      { set: { planUntil: s.roundsLived + 5 } },
      1,
      '沿用修炼与机缘流程，五次修炼后再安排；途中仍可处理重大抉择',
    ),
    o('本轮专心修炼', { next: 'train' }, 1, '直接进入本轮修炼，下轮可重新安排'),
    o('山河游历', { next: 'explore', days: 20 }, 1, '主动进入山河图，探幽后继续修炼'),
    s.herbs >= 1 &&
      s.pill >= 1 &&
      o('开炉炼丹', { next: 'brew', days: 7, d: { herbs: -1 } }, 1, '按丹术判定成丹，灵草在开炉前扣除'),
    o('前往坊市', { next: 'market', days: 3 }, 1, '可寄售、竞宝或参悟古物'),
    s.rank >= 1 &&
      o(
        '险地探宝',
        { next: 'expedition', days: 15 },
        1,
        '先查看本难度的收益与致命风险，再决定是否深入；可选外围采集',
      ),
    s.year === 2 &&
      s.region === '沙漠' &&
      !s.desert &&
      !s.fires.includes('青莲地心火') &&
      o(
        '追查沙漠火道',
        { next: 'desert' },
        1,
        '参与石漠城异火主线，准备、调查与立场影响异火归属和后来的人情',
      ),
    routeOptions(s).length > 0 &&
      o('跨域远行', { next: 'itinerary' }, 1, '选择相邻区域，按路程耗时，年界可处理剧情或中止行程'),
    localPeople(s).length > 0 &&
      o('寻访当地故人', { next: 'visit' }, 1, '先选人物再启程，七日后核对行踪，按情分判定会面'),
    recipients(s).length > 0 &&
      s.silver >= 2 &&
      o(
        '寄信故人',
        { next: 'letter', days: 10, d: { silver: -2 } },
        1,
        '托人送信，回信机会取决于现有情分',
      ),
    s.scars > 0 &&
      s.herbs >= 1 &&
      buff('草药调养', { herbs: -1, scars: -1 }, 1, { days: 10 }, '以灵草调理一层暗伤'),
    letterAction(s),
    denAction(s),
    !s.academy &&
      (s.region === '黑角域' ||
        s.flags.includes('外院') ||
        s.flags.includes('内院') ||
        s.flags.includes('磐门援手') ||
        (s.year != null && s.year >= 5 && s.year <= 10 && s.rank >= 2)) &&
      o(
        '探访迦南内院',
        { next: 'academy' },
        1,
        '进入天焚炼气塔可探索区域地图，挑战多敌人精英战炎狱双卫，获取后续因果助力',
      ),
    !s.jiama &&
      (s.region === '加玛' || (s.year != null && s.year >= 0 && s.year <= 9)) &&
      o(
        '踏足云岚圣山',
        { next: 'jiama' },
        1,
        '进入加玛帝国可探索区域地图，登云岚之巅迎战云山',
      ),
    !s.beastRealm &&
      (s.region === '兽域' || (s.year != null && s.year >= 5 && s.year <= 16) || s.rank >= 3) &&
      o(
        '探寻龙凰遗迹',
        { next: 'beastRealm' },
        1,
        '进入兽域远古遗迹地图，赴造化圣殿挑战天妖凰圣子与古兽',
      ),
    !s.central &&
      (s.region === '中州' || (s.year != null && s.year >= 8 && s.year <= 18) || s.rank >= 4) &&
      o(
        '赴丹塔星域',
        { next: 'central' },
        1,
        '进入中州圣丹城探索地图，赴三千星域迎战慕骨老人与魂殿护法',
      ),
    !s.upperRealm &&
      (s.upper || s.emperor || s.rank >= 5 || (s.year != null && s.year >= 10)) &&
      o(
        '奔赴大千天域',
        { next: 'upperRealm' },
        1,
        '进入大千世界前线探索地图，赴天邪王座迎战天魔帝影',
      ),
  ].filter(Boolean);
}

export function* planning(s, parent) {
  if (s.roundsLived < (s.planUntil || 0)) return parent;
  const beforeYear = s.year;
  const action = yield qChoice(
    'plan',
    '安排这段人生',
    planningOptions(s),
    parent,
    `${dateLabel(s)}。本轮可安排一次事务，随后继续修炼。炼丹需要丹术与灵草，寄信需要正向情分及2商金。`,
  );
  let anchor = action.round;
  // Each action takes less than one year, so it can cross at most one year boundary.
  // Resolve that year's story before granting the activity's result.
  if (s.year !== beforeYear) yield* timeline(s, anchor);
  if (s.ended) return anchor;
  if (action.f.next === 'den') yield* den(s, anchor);
  if (action.f.next === 'letters') yield* letters(s, anchor);
  if (action.f.next === 'explore') yield* explore(s, anchor);
  if (action.f.next === 'brew') yield* brew(s, anchor);
  if (action.f.next === 'market') yield* bazaar(s, anchor);
  if (action.f.next === 'expedition') yield* expedition(s, anchor);
  if (action.f.next === 'desert') yield* desertQuest(s, anchor);
  if (action.f.next === 'academy') yield* academyQuest(s, anchor);
  if (action.f.next === 'jiama') yield* jiamaQuest(s, anchor);
  if (action.f.next === 'beastRealm') yield* beastQuest(s, anchor);
  if (action.f.next === 'central') yield* centralQuest(s, anchor);
  if (action.f.next === 'upperRealm') yield* upperQuest(s, anchor);
  if (action.f.next === 'itinerary') yield* itinerary(s, anchor);
  if (action.f.next === 'visit') yield* visit(s, anchor);
  if (action.f.next === 'letter') {
    const names = recipients(s);
    const target = yield qChoice(
      'letterTarget',
      '尺素寄故人',
      [
        ...names.map((name) => o('寄给' + name, { target: name }, 1, '当前情分 ' + s.bonds[name])),
        o('暂不寄出', {}, 1, '准备耗时与邮资已经消耗，保留信笺等待下次'),
        o('将近况留入纪事', {}, 1, '暂不寄送，不增加情分'),
      ],
      anchor,
    );
    if (target.f.target) {
      const name = target.f.target;
      const chance = Math.min(95, 45 + Math.floor(s.bonds[name] / 2));
      yield q(
        'letterReply',
        name + ' · 回音',
        [
          buff('故人回信，互道珍重', {}, chance, { ties: { [name]: 7 } }, '尺素传情，情分最高为100'),
          buff('行踪未定，暂未收到回信', {}, 100 - chance, {}, '情分不变，等待以后重逢'),
        ],
        target.round,
        `回信机会${chance}%，不会召回故人或改变其所在地。`,
      );
    }
  }
  return anchor;
}
