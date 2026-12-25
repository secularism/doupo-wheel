import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  academyNeighbors,
  academyRoadCells,
  academyRoads,
  academySites,
  academySurveySpecs,
} from '../src/data/academy-atlas.ts';
import { academyActions, academyQuest } from '../src/story/academy.js';
import { initial } from '../src/engine/stats.ts';
import { apply } from '../src/engine/effects.ts';
import { decode } from '../src/platform/save.ts';

test('academy atlas has 8 connected sites and valid survey specs', () => {
  assert.equal(academySites.length, 8);
  const ids = new Set(academySites.map((s) => s.id));
  assert.equal(ids.size, 8);
  const seen = new Set(['gate']);
  const queue = ['gate'];
  while (queue.length) {
    const cur = queue.shift();
    for (const { site } of academyNeighbors(cur)) {
      if (!seen.has(site.id)) {
        seen.add(site.id);
        queue.push(site.id);
      }
    }
  }
  assert.equal(seen.size, 8);
  for (const [a, b] of academyRoads) {
    const cells = academyRoadCells(a, b);
    assert.ok(cells.length >= 2);
    for (let i = 1; i < cells.length; i++) {
      assert.equal(
        Math.abs(cells[i][0] - cells[i - 1][0]) + Math.abs(cells[i][1] - cells[i - 1][1]),
        1,
      );
    }
  }
  const keys = academySurveySpecs.map((s) => s.key);
  assert.equal(new Set(keys).size, keys.length);
  for (const spec of academySurveySpecs) assert.ok(ids.has(spec.node));
});

test('academy actions consume resources once and enforce prerequisites', () => {
  const s = {
    ...initial(),
    silver: 10,
    herbs: 2,
    academy: { stage: 'survey', node: 'pillhall', fireEnergy: 4, wardHeat: 0, clues: 0, claimed: [] },
  };
  const acts = academyActions(s);
  assert.equal(acts.length, 2);
  const buy = acts.find((a) => a.label === '购置清心冰露');
  Object.assign(s, apply(s, buy));
  assert.equal(s.silver, 4);
  assert.equal(s.academy.fireEnergy, 8);
  assert.equal(s.academy.wardHeat, 1);
  assert.equal(academyActions(s).length, 1);
});

test('academy quest supports desert causality bonus and magma exit decision', () => {
  const s = {
    ...initial(),
    rank: 4,
    year: 6,
    age: 21,
    desert: { clues: 2, prepared: 2, promise: true, owner: '你' },
  };
  const g = academyQuest(s, 1);
  let slot = g.next().value;
  assert.equal(slot.id, 'academySurvey');
  assert.equal(s.academy.fireEnergy, 10);
  assert.equal(s.academy.wardHeat, 1);
  // 领受苏千镇火令 -> 前往arena -> seal -> 定夺心炎去向 -> 重铸封印
  for (const pick of [
    (o) => o.label === '领受苏千镇火令',
    (o) => o.f.academyTo === 'arena',
    (o) => o.label === '与紫妍切磋辨别火脉',
    (o) => o.f.academyTo === 'seal',
    (o) => o.label === '定夺心炎去向',
    (o) => o.label === '协助苏千重铸封印',
  ]) {
    const opt = slot.options.find(pick);
    assert.ok(opt, slot.title);
    Object.assign(s, apply(s, opt));
    const step = g.next({ ...opt, round: 2 });
    if (step.done) break;
    slot = step.value;
  }
  assert.equal(s.academy.stage, 'complete');
  assert.equal(s.academy.sealHeld, true);
});

test('frozen rev47 fixture replays on v47 rules without changing version', () => {
  const saved = decode(readFileSync('tests/fixtures/v47.json', 'utf8'));
  assert.equal(saved.run.pack().rulesRevision, 47);
  assert.equal(saved.run.peek().slot.id, 'den');
});
