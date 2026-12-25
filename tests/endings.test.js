import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, redline } from '../src/engine/stats.ts';
import { lifespan, endingReason } from '../src/engine/longevity.ts';
import { apply } from '../src/engine/effects.ts';
import { prologue } from '../src/story/prologue.js';
import { ageExit } from '../src/story/lifespan.js';
import { parting } from '../src/story/milestones.js';
import { expedition, expeditionOdds } from '../src/story/expedition.js';
import { trialChance } from '../src/engine/odds.ts';
import { evaluateEnding } from '../src/engine/ending.ts';

test('all eight traits are offered, chosen traits are removed from the second choice', () => {
  const s = initial(),
    g = prologue(s, () => 0);
  let result = g.next();
  for (let round = 1; round <= 2; round++) {
    const o = result.value.options[0];
    Object.assign(s, apply(s, o));
    result = g.next({ ...o, round });
  }
  assert.equal(result.value.options.length, 8);
  const chosen = result.value.options[0];
  Object.assign(s, apply(s, chosen));
  result = g.next({ ...chosen, round: 3 });
  assert.equal(result.value.options.length, 7);
  assert.ok(!result.value.options.some((o) => o.label === chosen.label));
});
test('progress deadline is a voluntary choice, extension does not inflate lifespan', () => {
  const s = { ...initial(), route: '人类', rank: 2, age: 32, year: 14, path: '宗门' };
  const slot = ageExit(s, 1).next().value;
  assert.ok(slot.choose);
  const after = apply(s, slot.options[0]);
  assert.equal(after.ended, false);
  assert.equal(redline(after), 42);
  assert.equal(lifespan(after), lifespan(s));
  assert.equal(s.age, 32);
  assert.ok(parting({ ...s, route: '魔兽' }, 1, '测试').next().value.choose);
});
test('beasts have longer game lifespans and retirement is distinguished from death', () => {
  const human = { ...initial(), route: '人类', rank: 4, age: 46 };
  const beast = { ...human, route: '魔兽' };
  assert.ok(lifespan(beast) > lifespan(human));
  assert.ok(lifespan(beast) > 46);
  assert.match(endingReason({ ...beast, ended: true }), /仍然在世/);
  assert.match(endingReason({ ...beast, ended: true, dead: true }), /遇险身亡/);
});
test('difficulty affects actual breakthrough and explicit expedition outcomes, wards prevent one death', () => {
  const base = { ...initial(), route: '人类', rank: 5, age: 30, year: 2 };
  const easy = { ...base, difficulty: '闲游' },
    hard = { ...base, difficulty: '逆境' };
  assert.ok(trialChance(easy) > trialChance(hard));
  assert.equal(expeditionOdds(hard).fatal, 25);
  assert.equal(expeditionOdds(easy).fatal, 5);
  const g = expedition(hard, 1);
  const decision = g.next().value;
  assert.ok(decision.choose);
  const slot = g.next({ ...decision.options[0], round: 2 }).value;
  const fatal = slot.options[2];
  assert.ok(apply(hard, fatal).dead);
  const warded = expedition({ ...hard, ward: 1 }, 1);
  const menu = warded.next().value;
  const roll = warded.next({ ...menu.options[0], round: 2 }).value;
  const after = apply({ ...hard, ward: 1 }, roll.options[2]);
  assert.equal(after.dead, false);
  assert.equal(after.ward, 0);
});
test('sealed travel preserves biological lifespan while ordinary travel ages normally', () => {
  const before = { ...initial(), route: '魔兽', rank: 4, age: 46, year: -20000 };
  const after = apply(before, { f: { jump: -10000, stasis: true } });
  assert.equal(after.age, 47);
  assert.equal(after.year, -10000);
  assert.equal(after.sealedYears, 9999);
  assert.equal(before.age, 46);
  const ordinary = apply({ ...before, year: 0 }, { f: { jump: 10 } });
  assert.equal(ordinary.age, 56);
});

test('ending evaluation explains score without changing ending state', () => {
  const base = {
    ...initial(),
    rank: 5,
    vocation: '丹道',
    renown36: 3,
    pathRank: 2,
    fires: ['青莲地心火'],
    friend: '小医仙',
    protege: '弟子',
    ended: true,
    ending: '开创丹道世家',
  };
  const result = evaluateEnding(base);
  assert.equal(base.ended, true);
  assert.equal(result.grade, '不负此生');
  assert.ok(result.score >= 50 && result.score < 70);
  assert.ok(result.factors.some((item) => item.label === '志业完成'));
  const fallen = evaluateEnding({ ...base, dead: true, endKind: 'battle' });
  assert.ok(fallen.score < result.score);
  assert.match(fallen.reason, /提前终止/);
});

test('帝境可达百分，残魂终章与在世归隐分开判定', () => {
  const s = {
    ...initial(),
    rank: 9,
    emperor: true,
    vocation: '丹道',
    renown36: 4,
    fires: ['一', '二', '三', '四'],
    friend: '故人',
    protege: '弟子',
    merit: 10,
    ended: true,
  };
  assert.equal(evaluateEnding(s).score, 100);
  const fallen = { ...s, emperor: false, fallen: '绝境', ending: '戒中师父，薪火相传' };
  assert.match(endingReason(fallen), /残魂/);
  assert.match(evaluateEnding(fallen).reason, /肉身陨落/);
  assert.equal(evaluateEnding(fallen).score, 87);
});
