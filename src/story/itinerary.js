import { qChoice, q, o, buff } from '../engine/options.ts';
import { timeline, zone } from './timeline.js';

export const routes = {
  加玛: { 沙漠: 24, 黑角域: 65 },
  沙漠: { 加玛: 24, 黑角域: 80, 兽域: 110 },
  黑角域: { 加玛: 65, 沙漠: 80, 中州: 120 },
  中州: { 黑角域: 120, 兽域: 45 },
  兽域: { 中州: 45, 沙漠: 110 },
};
const places = {
  云岚山: '加玛',
  青山镇: '加玛',
  乌坦城: '加玛',
  米特尔商会: '加玛',
  迦南学院: '黑角域',
  花宗: '中州',
  厄难毒域: '中州',
  古龙岛: '兽域',
};
export const currentRegion = (s) => s.region || zone(s) || '加玛';
export function localPeople(s) {
  return Object.entries(s.world?.people || {}).filter(([, p]) => places[p.place] === currentRegion(s));
}
export function routeOptions(s) {
  const from = currentRegion(s);
  return Object.entries(routes[from] || {}).map(([to, days]) =>
    o(
      '前往' + to,
      { destination: to, duration: days },
      1,
      `陆路${days}日，途中每到年界检查剧情；抵达后改变驻地`,
    ),
  );
}

// Advance only as far as the next annual boundary before checking story obligations.
export function* spendDays(s, days, parent, label, finish = {}) {
  let remaining = days,
    anchor = parent;
  while (remaining > 0 && !s.ended) {
    const step = Math.min(remaining, 360 - (s.day || 0));
    const year = s.year;
    const last = step === remaining;
    const card = yield qChoice(
      'itineraryDay',
      label,
      [
        o(
          last ? '完成这段行程' : '赶路至年界',
          { days: step, ...(last ? finish : {}) },
          1,
          last ? '按所列耗时完成安排' : '在新年先处理沿途消息和重大剧情，再决定是否继续赶路',
        ),
        o('中止安排，留在当地', { cancelJourney: true }, 1, '已消耗的日期与资源不退还'),
      ],
      anchor,
      `尚需${remaining}日。当前驻地${currentRegion(s)}。`,
    );
    anchor = card.round;
    if (card.f.cancelJourney) return false;
    remaining -= step;
    if (s.year !== year) yield* timeline(s, anchor);
  }
  return !s.ended;
}

export function* itinerary(s, parent) {
  const selected = yield qChoice(
    'routeSelect',
    '远行路线',
    [...routeOptions(s), o('暂缓远行', {}, 1, '保留当前驻地，继续本轮修炼')],
    parent,
    `从${currentRegion(s)}出发。陆路不消耗商金，时间推进可能使故人迁居。`,
  );
  if (!selected.f.destination) return;
  yield* spendDays(s, selected.f.duration, selected.round, '行程 · ' + selected.f.destination, {
    set: { region: selected.f.destination },
  });
}

export function* visit(s, parent) {
  const selected = yield qChoice(
    'visitSelect',
    '寻访当地故人',
    [
      ...localPeople(s).map(([name, p]) =>
        o(
          '拜访' + name,
          { person: name, place: p.place },
          1,
          `${p.place}，当前情分${s.bonds[name] || 0}。寻访7日，敌意过深可能遭拒`,
        ),
      ),
      o('暂不打扰', {}, 1, '继续本轮修炼'),
    ],
    parent,
    `仅列出目前位于${currentRegion(s)}的人物。抵达后重新确认行踪。`,
  );
  const name = selected.f.person;
  if (!name || !(yield* spendDays(s, 7, selected.round, '寻访 · ' + name))) return;
  const person = s.world?.people?.[name];
  if (!person || person.place !== selected.f.place || !localPeople(s).some(([n]) => n === name)) {
    yield q(
      'visitMissed',
      '故人已迁居',
      [
        o('循消息留下口信', {}, 1, '行踪已经变化，未获得会面奖励'),
        o('收起拜帖，改日再来', {}, 1, '保留情分，继续修炼'),
      ],
      selected.round,
    );
    return;
  }
  const affinity = s.bonds[name] || 0;
  const chance = Math.max(10, Math.min(95, 55 + Math.floor(affinity / 2)));
  yield q(
    'visitResult',
    name + ' · 登门相见',
    [
      buff('相谈甚欢，交流修行心得', { exp: 8 }, chance, { ties: { [name]: 6 } }, '交流有所收获'),
      o('闭关谢客，未能见面', {}, 100 - chance, '情分不变，耗时已经结算'),
    ],
    selected.round,
    `会面机会${chance}%，驻地${person.place}。`,
  );
}
