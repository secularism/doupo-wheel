import test from 'node:test';
import { CURRENT_REVISION } from '../src/engine/revision.ts';
import assert from 'node:assert/strict';
import { initial } from '../src/engine/stats.ts';
import { apply } from '../src/engine/effects.ts';
import { desertSurvey, surveyActions, surveyNotes } from '../src/story/desert-survey.js';
import { desertSurveySpecs, desertSites, desertRoads, desertRoadCells } from '../src/data/desert-atlas.ts';
import { desertChance, lotusRequirements } from '../src/story/desert.js';
import { decode } from '../src/platform/save.ts';
import { readFileSync } from 'node:fs';
import { Session } from '../src/engine/session.ts';
import { Life } from '../src/engine/life.ts';
const state = () => ({
  ...initial(),
  year: 2,
  day: 0,
  age: 20,
  rank: 2,
  region: '沙漠',
  route: '人类',
  element: '火',
  herbs: 2,
  silver: 20,
  desert: { clues: 1, prepared: 0 },
});
function step(g, s, slot, label, round) {
  const o = slot.options.find((x) => x.label.includes(label));
  assert.ok(o, label);
  Object.assign(s, apply(s, o));
  return g.next({ ...o, round });
}
test('survey specs preserve every action in menu order and reference known sites', () => {
  const keys = desertSurveySpecs.map(({ key }) => key);
  assert.equal(new Set(keys).size, keys.length);
  assert.deepEqual(desertSurveySpecs.map(({ node, key }) => [node, key]), [
    ['town', 'promise'],
    ['market', 'map'],
    ['ruins', 'well'],
    ['caravan', 'supplies'],
    ['caravan', 'convoy'],
    ['oasis', 'spring'],
    ['outpost', 'pact'],
    ['gorge', 'wind'],
    ['lava', 'lava'],
    ['shrine', 'medicine'],
    ['shrine', 'pill'],
  ]);
  const nodes = new Set(desertSites.map(({ id }) => id));
  for (const { node } of desertSurveySpecs) assert.ok(nodes.has(node), node);
  for (const { id: node } of desertSites) {
    const s = { ...state(), elixirs: 1, desert: { node, prepared: 2, clues: 0, water: 0 } };
    const actions = surveyActions(s);
    assert.deepEqual(
      actions.map(({ f }) => f.set.desert.claimed[0]),
      desertSurveySpecs.filter((spec) => spec.node === node).map(({ key }) => key),
    );
  }
});
test('all ten desert locations are connected, road grids never jump or leave bounds', () => {
  const reached = new Set(['town']);
  for (let i = 0; i < 10; i++)
    for (const [a, b] of desertRoads) {
      if (reached.has(a)) reached.add(b);
      if (reached.has(b)) reached.add(a);
    }
  assert.equal(reached.size, desertSites.length);
  assert.equal(reached.size, 10);
  for (const [a, b] of desertRoads) {
    const cells = desertRoadCells(a, b);
    for (let i = 1; i < cells.length; i++) {
      assert.equal(Math.abs(cells[i][0] - cells[i - 1][0]) + Math.abs(cells[i][1] - cells[i - 1][1]), 1);
      assert.ok(cells[i][0] >= 0 && cells[i][0] <= 13 && cells[i][1] >= 0 && cells[i][1] <= 10);
    }
  }
});
test('walking consumes dates and water, rewards require investigation and cannot repeat', () => {
  const s = state(),
    g = desertSurvey(s, 1);
  let slot = g.next().value;
  assert.equal(slot.scene.node, 'town');
  assert.ok(!slot.options.some((o) => o.f.desertTo === 'cave'));
  slot = step(g, s, slot, '与青鳞', 2).value;
  assert.equal(s.desert.clues, 2);
  assert.equal(s.bonds.青鳞, 8);
  assert.ok(!slot.options.some((o) => o.label.includes('与青鳞')));
  slot = step(g, s, slot, '行走至古图店', 3).value;
  assert.equal(s.day, 1);
  assert.equal(s.desert.water, 5);
  assert.equal(s.desert.clues, 2);
  slot = step(g, s, slot, '校对', 4).value;
  assert.equal(s.desert.clues, 3);
  slot = step(g, s, slot, '行走至月牙绿洲', 5).value;
  slot = step(g, s, slot, '补满', 6).value;
  assert.equal(s.desert.water, 9);
  s.scars = 2;
  slot = step(g, s, slot, '行走至旧祭坛', 7).value;
  slot = step(g, s, slot, '灵草', 8).value;
  assert.equal(s.herbs, 1);
  assert.equal(s.scars, 1);
  assert.equal(s.desert.prepared, 1);
  assert.ok(!slot.options.some((o) => o.label.includes('灵草')));
  slot = step(g, s, slot, '行走至青莲火穴', 9).value;
  const end = step(g, s, slot, '确认退路', 10);
  assert.equal(end.value, true);
  assert.equal(end.done, true);
  assert.equal(s.desert.stage, 'decision');
});
test('supplies, heat, pact and eligibility have visible matching consequences', () => {
  const s = state();
  s.desert = { ...s.desert, node: 'gorge', water: 0, moves: 0, visited: [], claimed: [] };
  let action = surveyActions(s).find((o) => o.label.includes('峡风'));
  assert.equal(apply(s, action).scars, 1);
  s.desert.prepared = 2;
  action = surveyActions(s).find((o) => o.label.includes('峡风'));
  assert.equal(apply(s, action).scars, 0);
  s.desert.node = 'lava';
  s.desert.prepared = 0;
  assert.equal(surveyActions(s).length, 0);
  assert.match(surveyNotes(s), /护持2点/);
  const base = desertChance(s, 'snake');
  s.desert.pact = true;
  assert.equal(desertChance(s, 'snake'), base + 5);
  assert.deepEqual(lotusRequirements(s), []);
  s.element = '水';
  assert.ok(lotusRequirements(s).includes('需要火属性'));
});
test('depleted water hurts on travel and time window ends investigation without contest', () => {
  const s = state(),
    g = desertSurvey(s, 1);
  let slot = g.next().value;
  let round = 2;
  for (let i = 0; i < 7; i++)
    slot = step(g, s, slot, i % 2 ? '行走至石漠城' : '行走至古图店', round++).value;
  assert.equal(s.scars, 1);
  for (let i = 7; i < 14; i++)
    slot = step(g, s, slot, i % 2 ? '行走至石漠城' : '行走至古图店', round++).value;
  assert.equal(slot.id, 'desertWindow');
  step(g, s, slot, '护送', round);
  assert.equal(s.desert.branch, 'retreat');
  assert.equal(s.desert.expired, true);
});
test('alpha2 saves keep exact frozen desert menus in both web and Session', () => {
  const text = readFileSync('tests/fixtures/v43.json', 'utf8');
  const saved = decode(text);
  assert.equal(saved.run.pack().rulesRevision, 43);
  assert.equal(saved.run.peek().slot.id, 'desertDecision');
  const session = new Session(saved.run.pack());
  assert.equal(session.view().event.id, 'desertDecision');
  assert.deepEqual(session.view().actor, saved.run.state);
  assert.equal(new Session().save().rulesRevision, CURRENT_REVISION);
});
test('current investigation saves restore every action and expose identical client choices', () => {
  const prior = JSON.parse(readFileSync('tests/fixtures/v43.json', 'utf8')).life;
  const l = new Life(prior.seed, prior.mark, prior.past);
  for (const [id, index] of prior.trace) {
    const p = l.peek();
    if (id === 'desertScout') break;
    assert.equal(p.slot.id, id);
    if (p.slot.choose) l.choose(index);
    l.commit();
  }
  assert.equal(l.peek().slot.id, 'desertSurvey');
  for (const label of [
    '与青鳞',
    '行走至古图店',
    '校对',
    '行走至月牙绿洲',
    '补满',
    '行走至旧祭坛',
    '灵草',
    '行走至青莲火穴',
    '确认退路',
  ]) {
    const p = l.peek();
    const index = p.options.findIndex(({ option }) => option.label.includes(label));
    assert.ok(index >= 0, label);
    l.choose(index);
    l.commit();
    const restored = Life.restore(l.pack());
    assert.deepEqual(restored.state, l.state);
    assert.deepEqual(restored.peek(), l.peek());
    const session = new Session(l.pack());
    assert.deepEqual(session.view().actor, l.state);
  }
  assert.equal(l.peek().slot.id, 'desertDecision');
});
test('a road crossing the year boundary checks annual story before ending the survey', () => {
  const s = state();
  s.day = 359;
  s.yanDead = true;
  s.vocation = null;
  const g = desertSurvey(s, 1);
  let slot = g.next().value;
  slot = step(g, s, slot, '行走至古图店', 2).value;
  assert.equal(s.year, 3);
  assert.equal(s.day, 0);
  // 没有当年义务的角色直接收到窗口关闭事件。
  assert.equal(slot.id, 'desertWindow');
  assert.ok(!slot.options.some((o) => o.f.set?.desert?.stage === 'decision'));
});
