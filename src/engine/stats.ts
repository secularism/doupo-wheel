import type { GameState, StatDelta } from './types.ts';
import { world36 } from './world-event.ts';
import { History } from './../data/history.js';
import { Encounters } from './../data/encounters.js';
import { Journeys } from './../data/journeys.js';
import { StatusRules } from './../data/status.js';
import { Vault } from './../data/items.js';
import { Wild } from './../data/beasts.js';
import { Library } from './../data/library.js';
const L = Library,
  W = Wild,
  V = Vault,
  S = StatusRules,
  J = Journeys,
  E = Encounters,
  H = History;
const cn = '零一二三四五六七八九十',
  lords: Record<string, string> = { 太虚古龙: '龙兽', 天妖凰: '飞禽', 九幽地冥蟒: '蛇族' },
  B = (s: GameState) => s.route === '魔兽' || !!lords[s.route],
  snake = (s: GameState) => s.route === '蛇人族',
  seq = (n: number) => Array.from({ length: n }, (_, i) => i);
const need = (s: GameState) =>
  s.upper
    ? [1000, 5000, 25000, 80000, 200000, 600000, 1500000, 5000000][s.upperRank!]
    : s.emperor
      ? 0
      : (B(s) ? L.beast : L.human)[s.rank] || 0;
const level = (s: GameState) => (!need(s) ? 0 : Math.min(9, 1 + Math.floor((s.exp * 9) / need(s))));
const large = (s: GameState) =>
  s.upper
    ? H.realms[s.upperRank!]
    : s.emperor
      ? '斗帝'
      : s.rank < 0
        ? ''
        : B(s)
          ? cn[s.rank] + '阶'
          : L.realms[s.rank];
function realm(s: GameState) {
  if (s.rank < 0) return '';
  if (s.upper) return H.realms[s.upperRank!];
  if (s.emperor) return '斗帝';
  if (B(s)) return large(s) + '魔兽' + (s.rank === 9 && s.exp >= need(s) ? '巅峰' : '');
  if (s.rank === 11 && s.exp >= need(s)) return '九星斗圣巅峰';
  const n = level(s);
  if (s.rank === 0) return cn[n] + '段斗之气';
  if (s.rank === 9) return cn[n] + '转斗尊巅峰';
  if (s.rank === 10) return ['初级', '中级', '高级'][Math.floor((n - 1) / 3)] + '半圣';
  return cn[n] + '星' + large(s);
}
const spirit = (s: GameState) => ['凡境', '灵境', '天境', '帝境'][s.soul];
const str = (s: GameState) => (s.rank < 0 ? 0 : B(s) ? s.rank : s.rank <= 8 ? s.rank : s.rank <= 10 ? 8 : 9);
const titleAt = (t: GameState | number) =>
  world36(typeof t === 'object' ? t : null) ||
  H.read(typeof t === 'object' && t ? t : { year: t, flags: [], fires: [] });
const stamp = H.when;
const plus = (n: number) => (n > 0 ? '＋' + n : '－' + Math.abs(n));
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const word = new Uint32Array(1);
function random() {
  return globalThis.crypto?.getRandomValues
    ? globalThis.crypto.getRandomValues(word)[0] / 4294967296
    : Math.random();
}
const statNames: Record<string, string> = {
  herbs: '灵草',
  elixirs: '灵丹',
  silver: '商金',
  renown36: '志业',
  rate: '修炼',
  pass: '破境',
  armor: '防御',
  sense: '感知',
  power: '战力',
  ward: '免死',
  scars: '暗伤',
  pill: '丹药品级',
  soul: '灵魂境界',
};
function statsText(d?: StatDelta) {
  return Object.entries(d || {})
    .map(
      ([k, v]) =>
        statNames[k] + plus(v) + (k === 'rate' ? '%' : k === 'ward' ? '次' : k === 'power' ? '点' : ''),
    )
    .join('，');
}
const initial = (): GameState => ({
  day: 0,
  herbs: 1,
  elixirs: 0,
  pupil: 0,
  sect: 0,
  bonds: {},
  pieces: 0,
  silver: 0,
  renown36: 0,
  chapter36: 0,
  yanDelta: 0,
  nalanDelta: 0,
  lotus: 0,
  route: '',
  year: null,
  age: null,
  rank: -1,
  exp: 0,
  scars: 0,
  fails: 0,
  losses: 0,
  rate: 0,
  pass: 0,
  armor: 0,
  sense: 0,
  power: 0,
  ward: 0,
  soul: 0,
  pill: 0,
  flags: [],
  skills: [],
  fires: [],
  loot: [],
  path: '',
  office: '',
  standing: 0,
  pathRank: 0,
  owned: '',
  past: [],
  contacts: [],
  travels: 0,
  enmity: 0,
  merit: 0,
  method: '',
  grade: -1,
  form: false,
  dead: false,
  emperor: false,
  ended: false,
  ending: '',
  roundsLived: 0,
});
const flag = (s: GameState, x: string) => s.flags.includes(x);
const learnt = (s: GameState, n: string) => s.skills.some((x) => x.name === n);
const rate = (s: GameState) =>
  Math.max(
    25,
    100 + s.rate + 4 * s.pill + 3 * s.sense + 5 * s.soul + (s.rank < 5 ? privilege(s) * 3 : 0),
  );
const capRank = (s: GameState) => s.rank === (B(s) ? 9 : 11);
// 低阶按年修习。触及年龄门槛时先结算当年的突破，禁用低阶跨世沉眠。
const human = (s: GameState) => ['人类', '萧族', '远古族裔'].includes(s.route);
const deadlines = [21, 26, 32, 40, 50, 65, 85];
const redline = (s: GameState) =>
  human(s) && s.rank >= 0 && !s.upper && !s.emperor
    ? deadlines[s.rank]
      ? deadlines[s.rank] + (s.extraYears || 0) + (s.deadlineDelay || 0)
      : 0
    : 0;
const privilege = (s: GameState) =>
  Math.min(
    10,
    (s.clan === '萧族' ? (s.fullBlood ? 8 : s.reverted ? 4 : 0) : s.blood || 0) + (s.lineage || 0),
  );
// 一次完整闭关的年数。史事、限龄与寿限仍可提前打断闭关。
const spans: Record<string, number[]> = {
  人类: [1, 1, 1, 2, 3, 5, 8, 12, 18, 26, 38, 60],
  萧族: [1, 1, 1, 2, 3, 5, 8, 14, 22, 30, 45, 70],
  远古族裔: [1, 1, 2, 2, 3, 5, 8, 16, 26, 36, 54, 85],
  蛇人族: [2, 3, 4, 6, 9, 13, 20, 30, 44, 64, 90, 130],
  魔兽: [1, 8, 14, 22, 32, 48, 70, 105, 155, 220],
  九幽地冥蟒: [1, 10, 16, 26, 40, 60, 88, 130, 190, 270],
  天妖凰: [1, 12, 20, 30, 46, 68, 100, 150, 220, 320],
  太虚古龙: [1, 15, 25, 38, 56, 82, 120, 180, 265, 380],
};
function stepYears(s: GameState) {
  return (spans[s.route] || spans.人类)[s.rank];
}
export function beastAge(route: string, rank: number) {
  const years = spans[route];
  return years[1] + 2 * years.slice(1, rank).reduce((total, n) => total + n, 0);
}
const saintWait = (s: GameState) =>
  s.emperorMark || flag(s, '古帝传承') || flag(s, '帝品雏丹') || s.clanRelic ? 12 : B(s) ? 110 : 90;
function yearsLeft(s: GameState) {
  if (s.emperor || s.upper || s.since == null || s.age == null) return 0;
  const wait = capRank(s) ? saintWait(s) : B(s) ? stepYears(s) * 2 : 0;
  return Math.max(0, wait - (s.age - s.since));
}
const limitsName = ['斗者', '斗师', '大斗师', '斗灵', '斗王', '斗皇', '斗宗'];

export {
  initial,
  redline,
  limitsName,
  J,
  cn,
  flag,
  yearsLeft,
  H,
  B,
  capRank,
  privilege,
  clamp,
  plus,
  need,
  level,
  str,
  S,
  learnt,
  statsText,
  realm,
  large,
  L,
  seq,
  snake,
  lords,
  W,
  V,
  E,
  stamp,
  stepYears,
  rate,
  random,
  spirit,
  titleAt,
};
