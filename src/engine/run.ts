import type { GameState, Story } from './types.ts';
import { summons, reckoning } from '../story/school.js';
import { homecoming } from '../story/homecoming.js';
import { prologue } from '../story/prologue.js';
import { camp, soulReturn } from '../story/camp.js';
import { parting } from './../story/milestones.js';
import { special } from './../story/beasts.js';
import { treasure } from './../story/treasure.js';
import { q, qChoice, o, xp, buff } from './options.ts';
import { deepTrain, ageExit } from './../story/lifespan.js';
import { revenge } from './../story/lineage.js';
import { preEmperor, shelter, meet } from './../story/battle.js';
import { bazaar } from './../story/market.js';
import { toxic, mergeLotus } from './../story/alchemy.js';
import { learnt, need, capRank, yearsLeft, stepYears, redline, B, rate, H } from './stats.ts';
import { advance } from './../story/emperor.js';
import { timeline, nextStop } from './../story/timeline.js';
import { memory, help36 } from './../story/echo.js';
import { vocation, work36 } from './../story/career.js';
import { beginPath, personal } from './../story/paths.js';
import { setup } from './../story/birth.js';
import { planning } from '../story/planning.js';
import { desertAftermath } from '../story/desert.js';
import { drawPeril } from './peril.ts';
import { lifespan } from './longevity.ts';
import { deliver } from '../story/letters.js';
function* run(s: GameState, random: () => number): Story {
  yield* prologue(s);
  yield* journey(s, random);
  if (s.dead && s.endKind !== 'natural' && !s.upper && !s.emperor && !s.retiredAt && s.rank >= 7) {
    s.fallen = s.ending;
    s.dead = false;
    s.ended = false;
    s.ending = '';
    yield* soulReturn(s, 1);
    if (s.reborn && !s.ended) {
      s.flags = s.flags.filter((k) => !['源气', '可炼化', '雷劫'].includes(k));
      if (!s.path) {
        yield* beginPath(s, 1);
        yield* vocation(s, 1);
      }
      yield* cultivate(s, 1, random);
    }
  }
}
function* journey(s: GameState, random: () => number): Story {
  yield* setup(s);
  if (s.ended) return;
  let anchor = 2;
  yield* beginPath(s, 1);
  yield* vocation(s, anchor);
  if (s.ancestry) {
    yield* homecoming(s, anchor);
    yield* summons(s, anchor);
  }
  if (s.echo) yield* memory(s, anchor);
  yield* timeline(s, anchor);
  if (s.ended) return;
  yield* advance(s, anchor);
  if (s.ended) return;
  yield* cultivate(s, anchor, random);
}
function trainingEvent(s: GameState, span: number, dt: number, tempering: boolean) {
  if (tempering)
    return q('bloodTemper', '血脉沉淀 · ' + dt + '年', [
      o('闭关温养魔核', { dt }, 4, '修为已满，静待血脉成熟'),
      buff('淬炼筋骨', { armor: 2 }, 1, { dt }),
    ]);
  const pct = B(s)
    ? [3, 4, 5, 7, 9, 10, 12, 14, 17, 22]
    : s.rank < 3
      ? [24, 29, 34, 40, 48, 54, 61, 67, 75, 86]
      : s.rank < 7
        ? [13, 18, 23, 29, 34, 42, 49, 55, 63, 72]
        : [6, 9, 12, 15, 19, 23, 28, 32, 36, 43];
  const factor = rate(s),
    elapsed = dt / span;
  const vals = [
    ...new Set(pct.map((n) => Math.max(1, Math.round((need(s) * n * factor * elapsed) / 10000)))),
  ];
  return q(
    'grow',
    (B(s) ? '潜修' : '修行') + dt + '年',
    vals.map((n, j) => o('修为＋' + n, { dt, xp: n }, [1, 1, 2, 3, 4, 4, 3, 2, 2, 1][j] || 1)),
  );
}

function* cultivate(s: GameState, anchor: number, random: () => number): Story {
  let lastPeril = -1;
  for (let i = 0; !s.ended; i++) {
    if (s.age! >= lifespan(s)) {
      yield q(
        'naturalEnd',
        '寿元将尽',
        [
          o(
            '留下修行手札，安然长逝',
            { death: '自然寿终', set: { endKind: 'natural', endLimit: lifespan(s) } },
            1,
            '已达到本局自然寿限',
          ),
          o(
            '托付后人，告别故地',
            { death: '自然寿终', set: { endKind: 'natural', endLimit: lifespan(s) } },
            1,
            '传承按已有山门与弟子结算',
          ),
        ],
        anchor,
      );
      return;
    }
    if (i - lastPeril > 1) {
      const peril = drawPeril(s, anchor, random);
      if (peril) {
        lastPeril = i;
        anchor = (yield peril).round;
        if (s.ended) return;
      }
    }
    yield* deliver(s, anchor);
    yield* desertAftermath(s, anchor);
    anchor = yield* planning(s, anchor);
    if (s.ended) return;
    if (s.age! >= lifespan(s)) continue;
    if (s.oldSect && !s.oldSect.verdict && i >= 2) yield* reckoning(s, anchor);
    if (s.vocation && i % 5 === 2) yield* camp(s, anchor);
    if (i % 3 === 1 && s.chapter36 < 4) {
      yield* work36(s, anchor);
      if (s.ended) return;
    }
    if (i % 3 === 2 && s.rank >= 7 && s.body === '厄难毒体' && !learnt(s, '毒丹凝成')) {
      yield* toxic(s, anchor);
      if (s.ended) return;
    }
    if (i % 5 === 3 && s.fires.length >= 2 && s.lotus < s.fires.length) yield* mergeLotus(s, anchor);
    if (i % 6 === 5) yield* help36(s, anchor);
    if (i % 6 === 4 && s.vocation && (s.silver >= 12 || s.vocation === '商道' || s.map36 || s.protege))
      yield* bazaar(s, anchor);
    yield* preEmperor(s, anchor);
    if (s.ended) return;
    yield* revenge(s, anchor);
    if (s.ended) return;
    if (i % 6 === 4) {
      yield* shelter(s, anchor);
      if (s.ended) return;
    }
    if (s.exp >= need(s)) {
      yield* advance(s, anchor);
      if (s.ended) return;
    }
    if (redline(s) && s.age! >= redline(s)) {
      yield* ageExit(s, anchor);
      if (s.ended) return;
    }
    if (s.age! >= lifespan(s)) continue;
    if (capRank(s) && s.exp >= need(s) && yearsLeft(s) > 0) {
      yield* deepTrain(s, anchor);
      if (s.ended) return;
      yield* advance(s, anchor);
      if (s.ended) return;
      continue;
    }
    const span = stepYears(s),
      edge = redline(s);
    const tempering = B(s) && s.exp >= need(s) && yearsLeft(s) > 0;
    const next = nextStop(s);
    const dt = Math.min(
      span,
      tempering ? yearsLeft(s) : span,
      next ? (next[0] as number) - s.year! : span,
      edge ? edge - s.age! : span,
      lifespan(s) - s.age!,
    );
    if (dt < 1) throw Error('修炼时间异常 ' + s.age + ' ' + s.rank);
    const grow = yield trainingEvent(s, span, dt, tempering);
    anchor = grow.round;
    const historic = H.id(s.year) !== undefined;
    const visited = historic ? yield* timeline(s, anchor) : false;
    if (s.ended) return;
    const privateRound = !visited && (i % 3 === 0 || (s.pathRank < 1 && i === 2));
    if (privateRound) {
      yield* personal(s, anchor);
      if (s.ended) return;
    }
    if (s.exp >= need(s)) {
      yield* advance(s, anchor);
      if (s.ended) return;
    } else if (!visited && !privateRound) {
      yield* meet(s, anchor);
      if (s.ended) return;
      yield* advance(s, anchor);
      if (s.ended) return;
    }
    if (redline(s) && s.age! >= redline(s)) {
      yield* ageExit(s, anchor);
      if (s.ended) return;
    }
    if (i % 4 === 0) {
      yield* treasure(s, anchor);
      if (s.ended) return;
      yield* advance(s, anchor);
      if (s.ended) return;
    }
    if ((!B(s) && i === 2) || (B(s) && i % 9 === 4)) {
      const n = yield q(
        'count',
        '特殊机缘次数',
        [1, 2, 3, 4, 5].map((n, j) =>
          o(n + '次', { next: 'special', count: n }, [7, 4, 2, 1, 1][j], '连抽' + n + '次机缘'),
        ),
      );
      for (let k = 0; k < n.f.count! && !s.ended; k++) {
        yield* special(s, n.round);
        if (!s.ended) yield* advance(s, n.round);
      }
    }
    if (s.ended) return;
    if (i >= 9 && i % 7 === 2 && (s.rank >= 4 || s.losses >= 4 || s.scars >= 2)) {
      const hold = H.canon(s) && s.year! < 22 && s.year! >= -50 && (s.yanFriend || s.pathRank >= 2);
      const risk = Math.min(8, Math.floor(s.losses / 4) + s.scars);
      const event = yield qChoice(
        'future',
        '修炼抉择',
        [
          xp(s, '闭关冲境', 30, hold ? 14 : 9),
          buff('寻师指点', { pass: 5 }, 4),
          s.scars > 0 && buff('洗髓祛伤', { scars: -1, armor: 6 }, 3),
          o('另辟门庭', { next: 'legacy' }, hold ? 1 : 1 + risk, '根据境界和各方传承抽取归宿'),
          s.scars >= 2 &&
            buff('停止冒险，专心调养', { scars: -1 }, 1, {}, '先治疗一层旧伤，保留继续修行的机会'),
        ],
        anchor,
        '境界、累积暗伤与冲关经历决定去向',
      );
      if (event.f.next) yield* parting(s, event.round, '根据家族、亲友与修为决定去向', false);
      if (!s.ended) yield* advance(s, event.round);
    }
  }
}

export { run };
