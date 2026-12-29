import { randomStep } from '../src/engine/random-step.ts';
import { CURRENT_REVISION } from '../src/engine/revision.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Life } from '../src/engine/life.ts';
import { Session } from '../src/engine/session.ts';
import { WheelLife as frozen40 } from '../src/compat/v40.js';
import { WheelLife as frozen41 } from '../src/compat/v41.js';
import { beastAge, initial, stepYears, yearsLeft } from '../src/engine/stats.ts';
import { assessment } from '../src/engine/assessment.ts';
import { heroStep, heroTier, duelLabel } from '../src/engine/progress.ts';
import { vocations } from '../src/data/vocations.js';
import { travel } from '../src/story/travel.js';
import { camp } from '../src/story/camp.js';
import { apply } from '../src/engine/effects.ts';
import { encode, decode } from '../src/platform/save.ts';
const fixture = readFileSync('tests/fixtures/legacy.json', 'utf8');
test('客户端只允许选择自主轮，拒绝过期请求和伪造结果', () => {
  const s = new Session(new Life(7).pack());
  assert.throws(() => s.advance(0, 9), /无效/);
  for (const i of [0, 0, 0]) s.advance(s.view().round, i);
  assert.deepEqual(s.save().trace.map(([id]) => id), ['mode', 'gift0', 'gift1']);
  assert.equal('difficulty' in s.view().actor, false);
  assert.equal(s.view().actor.ward, 0);
  assert.equal(new Set(s.view().actor.traits).size, 2);
  assert.throws(() => s.advance(0, 0), /过期/);
  assert.throws(() => s.advance(3, 0), /转盘/);
  const copy = new Session(s.save());
  assert.deepEqual(copy.advance(3), s.advance(3));
  const invalid = s.save();
  invalid.trace[3][1]++;
  assert.throws(() => new Session(invalid), /轮次/);
});
test('两代存档各自回放', () => {
  const old = decode(fixture);
  assert.match(old.run.peek().slot.title, /三年之约/);
  assert.equal(JSON.parse(encode(old.run, old.book, old.seen)).rev, 36);
  const l = new Life(13);
  l.peek();
  l.choose(2);
  l.commit();
  const text = encode(l, old.book, []);
  assert.equal(JSON.parse(text).rev, CURRENT_REVISION);
  assert.deepEqual(decode(text).run.peek(), l.peek());
  assert.throws(() => decode('{}'));
});
test('十二志向独立判定，支援有上限', () => {
  const bases = new Set();
  for (const vocation of Object.keys(vocations)) {
    const s = { ...initial(), vocation, pill: 8, silver: 100 };
    const a = assessment(s);
    bases.add(a.basis);
    assert.equal(assessment(s, true).chance, Math.min(95, a.chance + 14));
    if (vocation === '丹道') assert.equal(a.bonus, 32);
    if (vocation === '剑道') assert.equal(a.bonus, 0);
  }
  assert.equal(bases.size, 12);
});
test('戒指归属改变第八年境界与异火，第三年待决', () => {
  const base = initial();
  const at8 = (ringOwner) => ({ hero: heroStep(base, { ...base, year: 8, ringOwner }) });
  assert.ok(heroTier(at8(false)) > heroTier(at8(true)));
  assert.equal(at8(false).hero.owners.陨落心炎, '萧炎');
  assert.equal(at8(true).hero.owners.陨落心炎, undefined);
  assert.equal(duelLabel({ year: 3 }), '待决');
});
test('异地可停留，商金不足时不可乘船', () => {
  const g = travel({ ...initial(), year: 2 }, '加玛', 1);
  const choices = g.next().value.options;
  assert.equal(choices.length, 2);
  assert.equal(g.next(choices[0]).value, false);
  assert.equal(choices[0].f.set.region, '加玛');
});
test('炼丹和弟子护法扣除成本后检查下轮资格', () => {
  const s = { ...initial(), pill: 1, protege: '学徒', pupil: 3 };
  for (const name of ['开炉炼丹', '弟子护法']) {
    const menu = (x) =>
      camp(x, 1)
        .next()
        .value.options.find((o) => o.label === name);
    const after = apply(s, menu(s));
    assert.equal(menu(after), undefined);
    assert.ok(after.herbs >= 0 && after.pupil >= 0);
  }
});
for (const [Engine, label, seeds] of [
  [frozen40.Life, '4.0回归', [1, 513, 1426]],
  [frozen41.Life, '4.1首版回归', [1, 1027, 1426]],
])
  for (const seed of seeds)
    test(label + '完整回放 ' + seed, () => {
      const l = new Engine(seed, seed % 3 ? '' : '丹心', seed % 2 ? '旧山门' : '');
      let checked = false;
      while (!l.state.ended) {
        const p = l.peek(),
          id = p.slot.id;
        if (p.slot.choose)
          l.choose(
            id === 'mode'
              ? seed % 5
              : id === 'fulfil'
                ? 1
                : id === 'journey'
                  ? seed % 2
                  : (seed * 13 + l.count) % p.options.length,
          );
        l.commit();
        assert.ok(l.count < 4000);
        if (seed === 1 && id === 'resolve36') {
          const weights = p.options.map((o) => o.weight);
          assert.equal(weights.length, 4);
          assert.equal(
            weights.reduce((a, b) => a + b),
            100,
          );
          assert.equal(weights[0] + weights[1], Number(p.slot.why.match(/\d+/)[0]));
          checked = true;
        }
        if (seed !== 1 && id === 'rebuild') {
          assert.equal(l.state.reborn, true);
          assert.ok(!l.state.flags.some((k) => ['源气', '可炼化', '雷劫'].includes(k)));
          if (seed === 1426) assert.equal(l.state.path, '');
          checked = true;
        }
      }
      assert.ok(checked);
      assert.ok(l.state.path);
      assert.deepEqual(Engine.restore(l.pack()).state, l.state);
    });

test('随机人生在丹塔封闭时自动退出，随后可读档直至终局', () => {
  const life = new Life(53);
  while (!life.state.ended) {
    const turn = randomStep(life);
    if (turn.slot.id === 'centralWindow') {
      assert.equal(turn.options.length, 1);
      assert.equal(life.state.central.stage, 'complete');
    }
    assert.ok(life.count < 6000);
  }
  assert.ok(life.trace.some(([id]) => id === 'centralWindow'));
  assert.deepEqual(Life.restore(life.pack()).state, life.state);
});

test('4.6 原存档继续按 52 号规则结算，网页和小程序一致', () => {
  const { run } = decode(readFileSync('tests/fixtures/v52.json', 'utf8'));
  const session = new Session(run.pack());
  while (run.peek()) {
    randomStep(run);
    session.advanceRandom(session.view().round);
  }
  assert.equal(run.count, 51);
  assert.equal(run.state.ending, '异火焚身，止步一星大斗师');
  assert.deepEqual(session.save(), run.pack());
});

test('种族影响闭关跨度，魔兽修为足够仍要沉淀血脉', () => {
  const actor = { ...initial(), rank: 4, age: 120, since: 120 };
  const span = (route) => stepYears({ ...actor, route });
  assert.ok(span('人类') < span('蛇人族'));
  assert.ok(span('蛇人族') < span('魔兽'));
  assert.ok(span('魔兽') < span('太虚古龙'));
  assert.equal(beastAge('九幽地冥蟒', 4), 114);
  const beast = { ...actor, route: '九幽地冥蟒' };
  assert.ok(yearsLeft(beast) >= 50);
  assert.equal(yearsLeft({ ...beast, age: 120 + yearsLeft(beast) }), 0);
});

test('血脉沉淀遇史事时分段推进，修满年限后才能破境', () => {
  const run = new Life(7);
  let tempered = false;
  while (run.peek()) {
    const turn = run.peek();
    if (turn.slot.id === 'bloodTemper') {
      tempered = true;
      const years = turn.after.age - run.state.age;
      assert.ok(years > 0 && years <= yearsLeft(run.state));
      assert.equal(years, turn.after.year - run.state.year);
    }
    if (turn.slot.id === 'promote') assert.equal(yearsLeft(run.state), 0);
    randomStep(run);
    assert.ok(run.count < 6000);
  }
  assert.ok(tempered);
  assert.deepEqual(Life.restore(run.pack()).state, run.state);
});
