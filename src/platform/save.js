import { validLineage } from '../engine/heritage.js';
import { WheelLife as previous } from '../compat/v37.js';
import { WheelLife as v38 } from '../compat/v38.js';
import { WheelLife as v39 } from '../compat/v39.js';
import { WheelLife as v40 } from '../compat/v40.js';
import { WheelLife as v41 } from '../compat/v41.js';
import { WheelLife as v42 } from '../compat/v42.js';
import { WheelLife as v43 } from '../compat/v43.js';
import { WheelLife as v46 } from '../compat/v46.js';
import { WheelLife as v45 } from '../compat/v45.js';
import { WheelLife as v44 } from '../compat/v44.js';
import legacy from '../compat/v36.js';
import { WheelLife as current } from '../engine/index.js';
export const store = {
  getItem: (key) => globalThis.localStorage.getItem(key),
  setItem: (key, value) => globalThis.localStorage.setItem(key, value),
};
export const ruleLabel = (rev) =>
  rev === 47
    ? '4.1开发版 · 白耳归山'
    : rev === 46
      ? '4.1开发版 · 万里驿书'
      : rev === 45
        ? '4.1开发版 · 峡口守卫'
        : rev === 44
          ? '4.1开发版 · 沙海行旅'
          : rev === 43
            ? '4.1开发版 · 沙海抉择'
            : rev === 42
              ? '4.1开发版 · 行程与寻访'
              : rev === 41
                ? '4.1开发版 · 人生安排'
                : String(rev / 10);
export function revision(run) {
  if (run instanceof v46.Life) return 46;
  return run instanceof legacy.Life
    ? 36
    : run instanceof previous.Life
      ? 37
      : run instanceof v38.Life
        ? 38
        : run instanceof v39.Life
          ? 39
          : run instanceof v40.Life
            ? 40
            : run instanceof v41.Life
              ? 41
              : run instanceof v42.Life
                ? 42
                : run instanceof v43.Life
                  ? 43
                  : run instanceof v44.Life
                    ? 44
                    : run instanceof v45.Life
                      ? 45
                      : 47;
}
export function encode(life, book, seen) {
  return JSON.stringify({ rev: revision(life), life: life.pack(), book, seen });
}
export function decode(text) {
  if (text.length > 4000000) throw Error('存档过大');
  const data = JSON.parse(text),
    b = data.book;
  const list = (x) => Array.isArray(x) && x.every((v) => typeof v === 'string' && v.length <= 400);
  if (
    ![36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47].includes(data.rev) ||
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
  const rules =
    data.rev === 46
      ? v46
      : data.rev === 36
        ? legacy
        : data.rev === 37
          ? previous
          : data.rev === 38
            ? v38
            : data.rev === 39
              ? v39
              : data.rev === 40
                ? v40
                : data.rev === 41
                  ? v41
                  : data.rev === 42
                    ? v42
                    : data.rev === 43
                      ? v43
                      : data.rev === 44
                        ? v44
                        : data.rev === 45
                          ? v45
                          : current;
  return { rules, run: rules.Life.restore(data.life), book: b, seen: data.seen };
}
