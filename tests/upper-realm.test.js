import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { upperNeighbors, upperRoadCells, upperRoads, upperSites, upperSurveySpecs } from '../src/data/upper-atlas.ts';
import { upperActions, upperQuest } from '../src/story/upper-realm.js';
import { startEncounter, skirmishStep, combatActions } from '../src/engine/skirmish.ts';
import { initial } from '../src/engine/stats.ts';
import { apply } from '../src/engine/effects.ts';
import { decode } from '../src/platform/save.ts';

test('upper atlas has 8 connected sites and valid specs', () => {
  assert.equal(upperSites.length, 8);
  const seen = new Set(['portal']);
  const q = ['portal'];
  while (q.length) {
    const cur = q.shift();
    for (const { site } of upperNeighbors(cur)) {
      if (!seen.has(site.id)) { seen.add(site.id); q.push(site.id); }
    }
  }
  assert.equal(seen.size, 8);
  for (const [a, b] of upperRoads) {
    const cells = upperRoadCells(a, b);
    for (let i = 1; i < cells.length; i++) {
      assert.equal(Math.abs(cells[i][0] - cells[i - 1][0]) + Math.abs(cells[i][1] - cells[i - 1][1]), 1);
    }
  }
  assert.equal(new Set(upperSurveySpecs.map((s) => s.key)).size, upperSurveySpecs.length);
});

test('upper abyss boss fight and quest flow complete cleanly', () => {
  let b = startEncounter({ rank: 9, armor: 14, power: 8, difficulty: '闲游' }, 'abyss');
  assert.equal(b.layout, 'abyss');
  assert.equal(b.enemies.length, 3);
  for (let i = 0; i < 48 && !b.outcome; i++) {
    const ids = combatActions(b).map((a) => a.id);
    const pick = ids.includes('flame') ? 'flame' : ids.includes('skill') ? 'skill' : ids.includes('attack') ? 'attack' : ids.includes('right') ? 'right' : 'rest';
    b = skirmishStep(b, pick);
  }
  assert.ok(['won', 'lost', 'escaped'].includes(b.outcome));
  const s = { ...initial(), rank: 6, year: 18, age: 36, herbs: 2, upper: true };
  const g = upperQuest(s, 1);
  let slot = g.next().value;
  for (const m of [
    (o) => o.label === '接下无尽火域战旗',
    (o) => o.f.upperTo === 'greatHall',
    (o) => o.label === '向秦天核对魔军星图',
    (o) => o.f.upperTo === 'evilThrone',
    (o) => o.label === '定夺大千天域终章',
    (o) => o.label === '封锁魔域裂隙留名大千榜',
  ]) {
    const opt = slot.options.find(m);
    assert.ok(opt, slot.title);
    Object.assign(s, apply(s, opt));
    const step = g.next({ ...opt, round: 2 });
    if (step.done) break;
    slot = step.value;
  }
  assert.equal(s.upperRealm.stage, 'complete');
  assert.equal(s.upperRealm.sealArray, true);
  assert.equal(upperActions({ ...s, upperRealm: { node: 'portal', clues: 0, claimed: ['firePledge'] } }).length, 0);
});

test('frozen rev51 fixture replays cleanly on v51', () => {
  const saved = decode(readFileSync('tests/fixtures/v51.json', 'utf8'));
  assert.equal(saved.run.pack().rulesRevision, 51);
  assert.equal(saved.run.peek().slot.id, 'centralSurvey');
});
