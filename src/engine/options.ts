import type { GameState, EventSlot, OptionItem, OptionEffect, StatDelta } from './types.ts';
import { plus } from './stats.ts';
import { prop } from './odds.ts';
type Menu = (OptionItem | false | null | undefined)[];
const q = (id: string, title: string, options: Menu, parent = 0, why = ''): EventSlot => ({
  id,
  title,
  options: (options.filter(Boolean) as OptionItem[]).filter((o) => o.w > 0),
  parent: parent || null,
  why,
});
const qChoice = (id: string, title: string, options: Menu, parent = 0, why = ''): EventSlot => ({
  id,
  title,
  options: (options.filter(Boolean) as OptionItem[]).filter((o) => o.w > 0),
  parent: parent || null,
  why,
  choose: true,
});
function o(label: string, f: OptionEffect, w = 1, desc = '') {
  return { label, f, w, desc };
}
function buff(name: string, d: StatDelta, w = 1, extra: OptionEffect = {}, desc = '') {
  return o(name, { d, ...extra }, w, desc);
}
const skill = (name: string, d: StatDelta, w = 1, extra: OptionEffect = {}, desc = '') =>
  buff(name, d, w, { skill: name, ...extra }, desc);
const field = (name: string, key: string, value: unknown, desc: string, w = 1, d?: StatDelta) =>
  o(name, { set: { [key]: value }, ...(d ? { d } : {}) }, w, desc);
const optionsOf = (obj: Record<string, StatDelta>, key: string, extra: (name: string) => OptionEffect = () => ({})) =>
  Object.entries(obj).map(([name, d]) => buff(name, d, 1, { set: { [key]: name }, ...extra(name) }));
function xp(s: GameState, label: string, p: number, w = 1, extras: OptionEffect = {}, desc = '') {
  let v = prop(s, p);
  if (p < 0) {
    if (!s.exp) return null;
    v = -Math.min(v, s.exp);
  }
  return o(label + '，修为' + plus(v), { xp: v, ...extras }, w, desc);
}
function die(s: GameState, reason: string, w = 1) {
  if (s.ward > 0) return o(reason + '，免死一次', { d: { ward: -1 } }, w, '免死次数－1，继续修炼');
  return o(reason + '，身亡', { death: reason }, w, '身亡，停止抽取');
}

export { o, q, buff, field, skill, optionsOf, xp, die, qChoice };
