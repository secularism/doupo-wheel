import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { centralNeighbors, centralRoadCells, centralRoads, centralSites, centralSurveySpecs } from '../src/data/central-atlas.ts';
import { centralActions, centralQuest } from '../src/story/central.js';
import { startEncounter, skirmishStep, combatActions } from '../src/engine/skirmish.ts';
import { initial } from '../src/engine/stats.ts';
import { apply } from '../src/engine/effects.ts';
import { decode } from '../src/platform/save.ts';

test('central atlas has 8 connected sites and valid specs', () => {
  assert.equal(centralSites.length, 8);
  const seen = new Set(['outerCity']);
  const q = ['outerCity'];
  while (q.length) {
    const cur = q.shift();
    for (const { site } of centralNeighbors(cur)) {
      if (!seen.has(site.id)) { seen.add(site.id); q.push(site.id); }
    }
  }
  assert.equal(seen.size, 8);
  for (const [a, b] of centralRoads) {
    const cells = centralRoadCells(a, b);
    for (let i = 1; i < cells.length; i++) {
      assert.equal(Math.abs(cells[i][0] - cells[i - 1][0]) + Math.abs(cells[i][1] - cells[i - 1][1]), 1);
    }
  }
  assert.equal(new Set(centralSurveySpecs.map((s) => s.key)).size, centralSurveySpecs.length);
});

test('central starfield boss fight and quest flow complete cleanly', () => {
  let b = startEncounter({ rank: 8, armor: 12, power: 6, difficulty: '闲游' }, 'starfield');
  assert.equal(b.layout, 'starfield');
  assert.equal(b.enemies.length, 3);
  for (let i = 0; i < 48 && !b.outcome; i++) {
    const ids = combatActions(b).map((a) => a.id);
    const pick = ids.includes('flame') ? 'flame' : ids.includes('skill') ? 'skill' : ids.includes('attack') ? 'attack' : ids.includes('right') ? 'right' : 'rest';
    b = skirmishStep(b, pick);
  }
  assert.ok(['won', 'lost', 'escaped'].includes(b.outcome));
  const s = { ...initial(), rank: 5, year: 13, age: 30, herbs: 2 };
  const g = centralQuest(s, 1);
  let slot = g.next().value;
  for (const m of [
    (o) => o.label === '替叶家筹措丹会席位',
    (o) => o.f.centralTo === 'pillGuild',
    (o) => o.label === '与曹颖切磋灵魂秘术',
    (o) => o.f.centralTo === 'starDomain',
    (o) => o.label === '定夺丹塔星域归宿',
    (o) => o.label === '拔除魂殿暗桩保叶家',
  ]) {
    const opt = slot.options.find(m);
    assert.ok(opt, slot.title);
    Object.assign(s, apply(s, opt));
    const step = g.next({ ...opt, round: 2 });
    if (step.done) break;
    slot = step.value;
  }
  assert.equal(s.central.stage, 'complete');
  assert.equal(s.central.yeAlly, true);
  assert.equal(centralActions({ ...s, central: { node: 'outerCity', clues: 0, claimed: ['yeSupport'] } }).length, 0);
});

test('frozen rev50 fixture replays cleanly on v50', () => {
  const saved = decode(readFileSync('tests/fixtures/v50.json', 'utf8'));
  assert.equal(saved.run.pack().rulesRevision, 50);
  assert.equal(saved.run.peek().slot.id, 'beastSurvey');
});
