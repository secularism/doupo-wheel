import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initial } from '../src/engine/stats.ts';
import { apply } from '../src/engine/effects.ts';
import { itinerary, visit, localPeople, routeOptions } from '../src/story/itinerary.js';
import { decode, encode } from '../src/platform/save.ts';
import { Session } from '../src/engine/session.ts';
import { explore } from '../src/story/explore.js';

const state = (extra = {}) => ({ ...initial(), year: 0, age: 18, region: '加玛', rank: 1, ...extra });
function select(generator, s, slot, index, round) {
  const option = slot.options[index];
  Object.assign(s, apply(s, option));
  return generator.next({ ...option, round });
}
test('adjacent routes have distinct costs, cancellation consumes no additional days', () => {
  const s = state();
  assert.deepEqual(
    routeOptions(s).map((o) => o.f.duration),
    [24, 65],
  );
  const g = itinerary(s, 1);
  const menu = g.next().value;
  const stage = select(g, s, menu, 0, 2).value;
  assert.equal(stage.options[0].f.days, 24);
  assert.equal(select(g, s, stage, 0, 3).done, true);
  assert.equal(s.day, 24);
  assert.equal(s.region, '沙漠');
  const h = itinerary(s, 3);
  const next = select(h, s, h.next().value, 0, 4).value;
  select(h, s, next, 1, 5);
  assert.equal(s.day, 24);
  assert.equal(s.region, '沙漠');
});
test('cross-year travel checks an obligation before completing the remainder', () => {
  const s = state({ year: 2, day: 350, vocation: '丹道' });
  const g = itinerary(s, 1);
  const menu = g.next().value;
  let stage = select(g, s, menu, 0, 2).value;
  assert.equal(stage.options[0].f.days, 10);
  const obligation = select(g, s, stage, 0, 3).value;
  assert.equal(s.year, 3);
  assert.equal(s.region, '加玛');
  assert.notEqual(obligation.id, 'itineraryDay');
  assert.equal(s.day, 0);
});
test('visits use actual locations and grant rewards only after successful meeting', () => {
  const s = state({
    bonds: { 雅妃: 40 },
    world: { people: { 雅妃: { place: '乌坦城', rank: 0 }, 紫妍: { place: '迦南学院', rank: 2 } } },
  });
  assert.deepEqual(
    localPeople(s).map(([n]) => n),
    ['雅妃'],
  );
  const g = visit(s, 1);
  const menu = g.next().value;
  const day = select(g, s, menu, 0, 2).value;
  const result = select(g, s, day, 0, 3).value;
  assert.equal(result.id, 'visitResult');
  assert.equal(s.day, 7);
  assert.equal(s.bonds.雅妃, 40);
  assert.equal(result.options[0].w, 75);
  select(g, s, result, 0, 4);
  assert.equal(s.bonds.雅妃, 46);
  assert.equal(s.exp, 8);
});
test('moving during a visit yields no teleport or relationship reward', () => {
  const s = state({ world: { people: { 雅妃: { place: '乌坦城', rank: 0 } } } });
  const g = visit(s, 1);
  const day = select(g, s, g.next().value, 0, 2).value;
  s.world.people.雅妃.place = '米特尔商会';
  const result = select(g, s, day, 0, 3).value;
  assert.equal(result.id, 'visitMissed');
  select(g, s, result, 0, 4);
  assert.equal(s.bonds.雅妃, undefined);
  assert.equal(s.exp, 0);
});
test('delivered alpha.1 saves retain frozen planning options in both clients', () => {
  const source = readFileSync('tests/fixtures/v41.json', 'utf8');
  const { run, book, seen } = decode(source);
  assert.equal(JSON.parse(encode(run, book, seen)).rev, 41);
  assert.equal(run.peek().slot.id, 'plan');
  assert.ok(!run.peek().options.some((o) => o.option.f.next === 'visit'));
  const session = new Session(run.pack());
  assert.equal(session.save().rulesRevision, 41);
  assert.deepEqual(new Session(session.save()).view(), session.view());
});
test('exploration cannot increase affinity with people living in another region', () => {
  const s = state({
    year: 8,
    world: { people: { 紫妍: { place: '古龙岛', rank: 7 }, 小医仙: { place: '青山镇', rank: 4 } } },
  });
  const options = explore(s, 1).next().value.options;
  assert.deepEqual(options.find((o) => o.label === '龙窟').f.ties, {});
  assert.equal(options.find((o) => o.label === '药谷').f.ties.小医仙, 15);
});
