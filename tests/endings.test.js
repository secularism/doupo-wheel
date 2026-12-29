import { drawPeril } from '../src/engine/peril.ts';
import { endingSummary } from '../src/engine/heritage.ts';
import { Life } from '../src/engine/life.ts';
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
  const s = initial();
  const g = prologue(s);
  const mode = g.next().value.options[0];
  Object.assign(s, apply(s, mode));
  let result = g.next({ ...mode, round: 1 });
  assert.equal(result.value.id, 'gift0');
  assert.equal(result.value.options.length, 8);
  const chosen = result.value.options[0];
  Object.assign(s, apply(s, chosen));
  result = g.next({ ...chosen, round: 2 });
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
test('统一险地概率，魔兽破境更难，免死抵消一次致命事件', () => {
  const human = { ...initial(), route: '人类', rank: 5, age: 30, year: 2 };
  assert.ok(trialChance(human) > trialChance({ ...human, route: '魔兽' }));
  assert.deepEqual(expeditionOdds(), { success: 48, fatal: 22, wounded: 30 });
  const g = expedition(human, 1);
  const decision = g.next().value;
  assert.ok(decision.choose);
  const slot = g.next({ ...decision.options[0], round: 2 }).value;
  const fatal = slot.options[2];
  assert.ok(apply(human, fatal).dead);
  const warded = expedition({ ...human, ward: 1 }, 1);
  const menu = warded.next().value;
  const roll = warded.next({ ...menu.options[0], round: 2 }).value;
  const after = apply({ ...human, ward: 1 }, roll.options[2]);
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

test('终章区分早逝、寿终、残魂和在世归宿，至少提供两种可回放的传承', () => {
  const base = { ...initial(), ended: true, age: 20, route: '人类', rank: 2 };
  const death = { ...base, dead: true, ending: '遗迹坍塌，退路被断，止步三星斗师' };
  const early = endingSummary(death, '三星斗师', false);
  assert.equal(early.cause, '遗迹坍塌，退路被断');
  assert.deepEqual(early.options.map((option) => option.name), ['劫痕', '行囊']);
  const soul = endingSummary({ ...base, fallen: death.ending, ending: '重塑未成，传承留世' }, '斗宗', false);
  assert.equal(soul.kind, '残魂落幕');
  assert.equal(soul.cause, early.cause);
  assert.ok(soul.highlights.includes('重塑未成，传承留世'));
  const natural = endingSummary({ ...death, endKind: 'natural', ending: '自然寿终' }, '斗师', false);
  assert.equal(natural.options[0].name, '长明');
  const retired = endingSummary({ ...base, ending: '归隐', pill: 5, fires: ['青莲地心火'] }, '斗师', false, ['丹心', '商印']);
  assert.equal(retired.died, false);
  assert.deepEqual(retired.options.map((o) => o.name), ['静修', '丹心', '余烬', '商印']);
  assert.match(retired.options[2].source, /青莲地心火/);
  for (const [mark, stat, bonus] of [['长明', 'sense', 1], ['静修', 'rate', 5], ['劫痕', 'armor', 6], ['行囊', 'silver', 15]]) {
    const life = new Life(5, mark);
    assert.equal(life.state[stat], bonus);
    assert.deepEqual(Life.restore(life.pack()).state, life.state);
  }
});

test('血脉暴走按伤势与防御定险，遭劫可损失修为、消耗免死或身亡', () => {
  const beast = { ...initial(), route: '魔兽', rank: 4, exp: 1200, age: 125, year: 12 };
  function draw(actor) {
    const rolls = [0, 0.99];
    return drawPeril(actor, 1, () => rolls.shift());
  }
  const peril = draw(beast);
  assert.match(peril.title, /血脉暴走/);
  assert.equal(peril.options.reduce((sum, o) => sum + o.w, 0), 100);
  const [, wound, fatal] = peril.options;
  assert.ok(draw({ ...beast, armor: 30 }).options[2].w < fatal.w);
  assert.ok(draw({ ...beast, scars: 2 }).options[2].w > fatal.w);
  const hurt = apply(beast, wound);
  assert.equal(hurt.scars, 1);
  assert.ok(hurt.exp < beast.exp && hurt.exp >= 0);
  assert.ok(apply(beast, fatal).dead);
  const guarded = { ...beast, ward: 1 };
  const saved = apply(guarded, draw(guarded).options[2]);
  assert.equal(saved.ward, 0);
  assert.equal(saved.dead, false);
});
