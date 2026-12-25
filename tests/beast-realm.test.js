import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { beastNeighbors, beastRoadCells, beastRoads, beastSites, beastSurveySpecs } from '../src/data/beast-atlas.ts';
import { beastActions, beastQuest } from '../src/story/beast-realm.js';
import { startEncounter, skirmishStep, combatActions } from '../src/engine/skirmish.ts';
import { initial } from '../src/engine/stats.ts';
import { apply } from '../src/engine/effects.ts';
import { decode } from '../src/platform/save.ts';

test('beast atlas has 8 connected sites and valid specs', () => {
  assert.equal(beastSites.length, 8);
  const seen = new Set(['border']);
  const q = ['border'];
  while (q.length) {
    const cur = q.shift();
    for (const { site } of beastNeighbors(cur)) {
      if (!seen.has(site.id)) { seen.add(site.id); q.push(site.id); }
    }
  }
  assert.equal(seen.size, 8);
  for (const [a, b] of beastRoads) {
    const cells = beastRoadCells(a, b);
    for (let i = 1; i < cells.length; i++) {
      assert.equal(Math.abs(cells[i][0] - cells[i - 1][0]) + Math.abs(cells[i][1] - cells[i - 1][1]), 1);
    }
  }
  assert.equal(new Set(beastSurveySpecs.map((s) => s.key)).size, beastSurveySpecs.length);
});

test('beast ruins boss fight and quest flow complete cleanly', () => {
  let b = startEncounter({ rank: 7, armor: 10, power: 5, difficulty: '闲游' }, 'ruins');
  assert.equal(b.layout, 'ruins');
  assert.equal(b.enemies.length, 3);
  for (let i = 0; i < 48 && !b.outcome; i++) {
    const ids = combatActions(b).map((a) => a.id);
    const pick = ids.includes('flame') ? 'flame' : ids.includes('skill') ? 'skill' : ids.includes('attack') ? 'attack' : ids.includes('right') ? 'right' : 'rest';
    b = skirmishStep(b, pick);
  }
  assert.ok(['won', 'lost', 'escaped'].includes(b.outcome));
  const s = { ...initial(), rank: 4, year: 12, age: 28, herbs: 2, dragonFavor: true };
  const g = beastQuest(s, 1);
  let slot = g.next().value;
  for (const m of [(o) => o.label === '与紫妍结伴探查古迹', (o) => o.f.beastTo === 'bone', (o) => o.label === '勘破骸骨傀儡阵眼', (o) => o.f.beastTo === 'sanctum', (o) => o.label === '定夺圣殿造化', (o) => o.label === '护紫妍夺取龙凰本源果']) {
    const opt = slot.options.find(m);
    assert.ok(opt, slot.title);
    Object.assign(s, apply(s, opt));
    const step = g.next({ ...opt, round: 2 });
    if (step.done) break;
    slot = step.value;
  }
  assert.equal(s.beastRealm.stage, 'complete');
  assert.equal(s.beastRealm.dragonPact, true);
  assert.equal(beastActions({ ...s, beastRealm: { node: 'border', clues: 0, claimed: ['ziyanGuide'] } }).length, 0);
});

test('frozen rev49 fixture replays cleanly on v49', () => {
  const saved = decode(readFileSync('tests/fixtures/v49.json', 'utf8'));
  assert.equal(saved.run.pack().rulesRevision, 49);
  assert.equal(saved.run.peek().slot.id, 'jiamaSurvey');
});
