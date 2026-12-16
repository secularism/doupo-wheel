import test from 'node:test';
import assert from 'node:assert/strict';
import { initial } from '../src/engine/stats.js';
import { advanceCalendar, dateLabel } from '../src/engine/calendar.js';
import { apply } from '../src/engine/effects.js';
import { planning, planningOptions } from '../src/story/planning.js';
import { Life } from '../src/engine/life.js';
import { Session } from '../src/engine/session.js';
import { readFileSync } from 'node:fs';

test('calendar carries days into years without mutating a preview snapshot', () => {
  const before = { ...initial(), year: 2, age: 18, day: 355 };
  const option = planningOptions({ ...before, herbs: 1, pill: 1 }).find((o) => o.f.next === 'brew');
  const after = apply({ ...before, herbs: 1, pill: 1 }, option);
  assert.equal(after.year, 3);
  assert.equal(after.age, 19);
  assert.equal(after.day, 2);
  assert.equal(after.herbs, 0);
  assert.equal(before.day, 355);
  assert.equal(before.year, 2);
  assert.equal(dateLabel(after), '纪年3年 · 1月3日');
  assert.deepEqual(advanceCalendar(after, { dt: 2, days: 30 }), { years: 2, day: 32 });
  assert.throws(() => advanceCalendar(after, { days: -1 }), /耗时/);
});
test('planning gates costs, excludes sect names from letters and deducts materials once', () => {
  const s = {
    ...initial(),
    year: 1,
    age: 20,
    pill: 1,
    herbs: 1,
    silver: 2,
    bonds: { 丹坊: 80, 雅妃: 20 },
    world: { people: { 雅妃: {} } },
  };
  assert.ok(planningOptions(s).some((o) => o.f.next === 'letter'));
  const brew = planningOptions(s).find((o) => o.f.next === 'brew');
  const after = apply(s, brew);
  assert.equal(after.herbs, 0);
  assert.equal(
    planningOptions(after).find((o) => o.f.next === 'brew'),
    undefined,
  );
  const generator = planning(s, 1);
  generator.next();
  Object.assign(s, after);
  assert.equal(generator.next({ ...brew, round: 2 }).value.id, 'craft');
  assert.equal(s.herbs, 0);
  assert.equal(
    planningOptions({ ...s, bonds: { 丹坊: 80 } }).find((o) => o.f.next === 'letter'),
    undefined,
  );
});
test('active exploration is recorded and survives engine and Session restore', () => {
  const l = new Life(1);
  while (!l.state.ended && l.peek().slot.id !== 'plan') {
    const p = l.peek();
    if (p.slot.choose) l.choose(p.slot.id === 'mode' ? 1 : 0);
    l.commit();
    assert.ok(l.count < 500);
  }
  assert.equal(l.peek().slot.id, 'plan');
  const day = l.state.day;
  l.choose(l.peek().options.findIndex((o) => o.option.f.next === 'explore'));
  l.commit();
  assert.equal(l.state.day, day + 20);
  assert.equal(l.peek().slot.id, 'explore');
  assert.deepEqual(Life.restore(l.pack()).peek(), l.peek());
  const session = new Session(l.pack());
  session.advance(l.count, 0);
  assert.equal(session.view().event.id, 'trailRoll');
  assert.deepEqual(new Session(session.save()).view(), session.view());
});
test('five-training arrangement returns to planning after five cultivation ticks', () => {
  const l = new Life(1);
  while (l.peek().slot.id !== 'plan') {
    const p = l.peek();
    if (p.slot.choose) l.choose(p.slot.id === 'mode' ? 1 : 0);
    l.commit();
    assert.ok(l.count < 500);
  }
  const starting = l.state.roundsLived;
  l.choose(0);
  l.commit();
  while (!l.state.ended && l.peek().slot.id !== 'plan') {
    const p = l.peek();
    if (p.slot.choose) l.choose(0);
    l.commit();
    assert.ok(l.count < 500);
  }
  assert.equal(l.peek()?.slot.id, 'plan');
  assert.equal(l.state.roundsLived - starting, 5);
});
test('a timed action crossing into year three yields the appointment before exploration rewards', () => {
  const state = {
    ...initial(),
    year: 2,
    age: 18,
    day: 355,
    route: '人类',
    rank: 2,
    vocation: '丹道',
    region: '沙漠',
    origin: '石漠城',
  };
  const generator = planning(state, 1);
  const menu = generator.next().value;
  const action = menu.options.find((o) => o.f.next === 'explore');
  Object.assign(state, apply(state, action));
  assert.equal(state.year, 3);
  const first = generator.next({ ...action, round: 2 }).value;
  assert.equal(first.id, 'journey');
  assert.match(first.title, /加玛/);
  assert.equal(state.visited, undefined);
});
test('letters at maximum affinity still produce a valid result explanation', async () => {
  const { consequence } = await import('../src/engine/effects.js');
  const state = {
    ...initial(),
    year: 1,
    age: 18,
    silver: 2,
    bonds: { 雅妃: 100 },
    world: { people: { 雅妃: {} } },
  };
  const generator = planning(state, 1);
  const action = generator.next().value.options.find((o) => o.f.next === 'letter');
  Object.assign(state, apply(state, action));
  const targets = generator.next({ ...action, round: 2 }).value;
  const reply = generator.next({ ...targets.options[0], round: 3 }).value;
  const outcome = reply.options[0];
  assert.equal(apply(state, outcome).bonds.雅妃, 100);
  assert.match(consequence(state, apply(state, outcome), outcome), /尺素传情/);
});
test('old mini-program single-life packs retain frozen 4.0 rules', () => {
  const fixture = JSON.parse(readFileSync('tests/fixtures/v40.json', 'utf8'));
  const session = new Session(fixture.life);
  assert.equal(session.view().event.id, 'craft');
  session.advance(session.view().round);
  const pack = session.save();
  assert.equal(pack.rulesRevision, 40);
  assert.deepEqual(new Session(pack).view(), session.view());
  assert.throws(() => Life.restore(pack), /格式/);
});
