import type { BookRecord, SessionSavePack, RulesModule, StorageLike, WheelLifeLike } from '../engine/types.ts';
import { sessionRules } from '../engine/session-rules.ts';
import { validLineage } from '../engine/heritage.ts';
import { WheelLife as previous } from '../compat/v37.js';
import { WheelLife as v38 } from '../compat/v38.js';
import { WheelLife as v39 } from '../compat/v39.js';
import legacy from '../compat/v36.js';
import { WheelLife as current } from '../engine/index.ts';
export const store: StorageLike = {
  getItem: (key) => globalThis.localStorage.getItem(key),
  setItem: (key, value) => globalThis.localStorage.setItem(key, value),
};
const webRules = new Map<number, RulesModule>([[36, legacy], [37, previous], [38, v38], [39, v39], ...sessionRules]);
const chapters = new Map([
  [41, '4.1开发版 · 人生安排'],
  [42, '4.1开发版 · 行程与寻访'],
  [43, '4.1开发版 · 沙海抉择'],
  [44, '4.1开发版 · 沙海行旅'],
  [45, '4.1开发版 · 峡口守卫'],
  [46, '4.1开发版 · 万里驿书'],
  [47, '4.1开发版 · 白耳归山'],
  [48, '4.2 · 焚天内院'],
  [49, '4.3 · 云岚圣山'],
  [50, '4.4 · 龙凰遗迹'],
  [51, '4.5 · 丹塔星域'],
  [52, '4.6 · 大千天域'],
  [53, '万世轮回 · 岁月与劫数'],
]);
export const ruleLabel = (rev: number) => chapters.get(rev) ?? String(rev / 10);
export function revision(run: WheelLifeLike) {
  for (const [rev, rules] of webRules) if (run instanceof rules.Life) return rev;
  throw Error('未知的单局规则版本');
}
export function encode(life: WheelLifeLike, book: BookRecord, seen: string[]) {
  return JSON.stringify({ rev: revision(life), life: life.pack(), book, seen });
}
export function decode(text: string) {
  if (text.length > 4000000) throw Error('存档过大');
  const data: { rev: number; life: SessionSavePack; book: BookRecord; seen: string[] } = JSON.parse(text),
    b = data.book,
    rules = webRules.get(data.rev);
  const list = (x: unknown) => Array.isArray(x) && x.every((v) => typeof v === 'string' && v.length <= 400);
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
