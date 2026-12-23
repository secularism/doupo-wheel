import { sessionRules } from '../engine/session-rules.js';
import { validLineage } from '../engine/heritage.js';
import { WheelLife as previous } from '../compat/v37.js';
import { WheelLife as v38 } from '../compat/v38.js';
import { WheelLife as v39 } from '../compat/v39.js';
import legacy from '../compat/v36.js';
import { WheelLife as current } from '../engine/index.js';
export const store = {
  getItem: (key) => globalThis.localStorage.getItem(key),
  setItem: (key, value) => globalThis.localStorage.setItem(key, value),
};
const webRules = new Map([[36, legacy], [37, previous], [38, v38], [39, v39], ...sessionRules]);
const chapters = new Map([
  [41, '4.1开发版 · 人生安排'],
  [42, '4.1开发版 · 行程与寻访'],
  [43, '4.1开发版 · 沙海抉择'],
  [44, '4.1开发版 · 沙海行旅'],
  [45, '4.1开发版 · 峡口守卫'],
  [46, '4.1开发版 · 万里驿书'],
  [47, '4.1开发版 · 白耳归山'],
]);
export const ruleLabel = (rev) => chapters.get(rev) ?? String(rev / 10);
export function revision(run) {
  for (const [rev, rules] of webRules) if (run instanceof rules.Life) return rev;
  throw Error('未知的单局规则版本');
}
export function encode(life, book, seen) {
  return JSON.stringify({ rev: revision(life), life: life.pack(), book, seen });
}
export function decode(text) {
  if (text.length > 4000000) throw Error('存档过大');
  const data = JSON.parse(text),
    b = data.book,
    rules = webRules.get(data.rev);
  const list = (x) => Array.isArray(x) && x.every((v) => typeof v === 'string' && v.length <= 400);
  if (
    !rules ||
    !b ||
    !list(data.seen) ||
    ![b.marks, b.badges, b.worlds].every(list) ||
    !Array.isArray(b.history) ||
    b.history.length > 8 ||
    !b.history.every(
      (h) => list([h.legacy, h.text]) && h.legacy.length <= 100 && validLineage(h.ancestry),
    ) ||
    ![b.lives, b.points].every((x) => Number.isSafeInteger(x) && x >= 0) ||
    !b.marks.every((x) => Object.hasOwn(current.marks, x))
  )
    throw Error('存档损坏或版本不一致');
  return { rules, run: rules.Life.restore(data.life), book: b, seen: data.seen };
}
