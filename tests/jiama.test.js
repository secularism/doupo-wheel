import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { jiamaNeighbors, jiamaRoadCells, jiamaRoads, jiamaSites, jiamaSurveySpecs } from '../src/data/jiama-atlas.ts';
import { jiamaActions, jiamaQuest } from '../src/story/jiama.js';
import { startEncounter, skirmishStep, combatActions } from '../src/engine/skirmish.ts';
import { initial } from '../src/engine/stats.ts';
import { apply } from '../src/engine/effects.ts';
import { decode } from '../src/platform/save.ts';

test('jiama atlas has 8 connected sites and unique specs', () => {
  assert.equal(jiamaSites.length, 8);
  const seen = new Set(['wutan']);
  const q = ['wutan'];
  while (q.length) {
    const cur = q.shift();
    for (const { site } of jiamaNeighbors(cur)) {
      if (!seen.has(site.id)) {
        seen.add(site.id);
        q.push(site.id);
      }
    }
  }
  assert.equal(seen.size, 8);
  for (const [a, b] of jiamaRoads) {
    const cells = jiamaRoadCells(a, b);
    for (let i = 1; i < cells.length; i++) {
      assert.equal(Math.abs(cells[i][0] - cells[i - 1][0]) + Math.abs(cells[i][1] - cells[i - 1][1]), 1);
    }
  }
  assert.equal(new Set(jiamaSurveySpecs.map((s) => s.key)).size, jiamaSurveySpecs.length);
});

test('jiama cloud boss fight and quest complete cleanly', () => {
  let b = startEncounter({ rank: 6, armor: 8, power: 4, difficulty: '闲游' }, 'cloud');
  assert.equal(b.layout, 'cloud');
  assert.equal(b.enemies.length, 3);
  for (let i = 0; i < 48 && !b.outcome; i++) {
    const ids = combatActions(b).map((a) => a.id);
    const pick = b.enemies.some((e) => e.phase === 'windup') && ids.includes('guard')
      ? 'guard'
      : ids.includes('flame')
        ? 'flame'
        : ids.includes('skill')
          ? 'skill'
          : ids.includes('attack')
            ? 'attack'
            : ids.includes('right')
              ? 'right'
              : 'rest';
    b = skirmishStep(b, pick);
  }
  assert.ok(['won', 'lost', 'escaped'].includes(b.outcome));

  const s = { ...initial(), rank: 3, year: 1, age: 16, silver: 10, region: '加玛' };
  const g = jiamaQuest(s, 1);
  let slot = g.next().value;
  for (const matcher of [
    (o) => o.label === '听取雅妃拍卖场情报',
    (o) => o.f.jiamaTo === 'forest',
    (o) => o.label === '替云韵遮掩行踪',
    (o) => o.f.jiamaTo === 'summit',
    (o) => o.label === '定夺云岚归宿',
    (o) => o.label === '辅佐云韵重整云岚',
  ]) {
    const opt = slot.options.find(matcher);
    assert.ok(opt, slot.title);
    Object.assign(s, apply(s, opt));
    const step = g.next({ ...opt, round: 2 });
    if (step.done) break;
    slot = step.value;
  }
  assert.equal(s.jiama.stage, 'complete');
  assert.equal(s.jiama.yunAlly, true);
  assert.equal(jiamaActions({ ...s, jiama: { node: 'wutan', clues: 0, claimed: ['yafeiIntel'] } }).length, 0);
});

test('frozen rev48 fixture replays cleanly on v48', () => {
  const saved = decode(readFileSync('tests/fixtures/v48.json', 'utf8'));
  assert.equal(saved.run.pack().rulesRevision, 48);
  assert.equal(saved.run.peek().slot.id, 'academySurvey');
});
