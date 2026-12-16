import test from 'node:test';
import assert from 'node:assert/strict';
import { initial } from '../src/engine/stats.js';
import { apply } from '../src/engine/effects.js';
import { desertQuest, desertAftermath, desertChance } from '../src/story/desert.js';
import { availableFire } from '../src/story/alchemy.js';
import { Life } from '../src/engine/life.js';
import { decode } from '../src/platform/save.js';
import { readFileSync } from 'node:fs';
import { planningOptions } from '../src/story/planning.js';

test('active desert investigation requires actually staying in the desert', () => {
  const s = { ...initial(), year: 2, rank: 1 };
  assert.ok(!planningOptions({ ...s, region: '加玛' }).some((o) => o.f.next === 'desert'));
  assert.ok(planningOptions({ ...s, region: '沙漠' }).some((o) => o.f.next === 'desert'));
});

function choose(g, s, slot, needle, round) {
  const option =
    typeof needle === 'number'
      ? slot.options[needle]
      : slot.options.find((o) => o.label.includes(needle));
  assert.ok(option, needle);
  const after = apply(s, option);
  Object.assign(s, after);
  return g.next({ ...option, round });
}
function prepare(branch, win = true) {
  const s = apply(initial(), {
    f: {
      set: {
        year: 2,
        age: 25,
        route: '人类',
        rank: 3,
        element: '火中带木',
        herbs: 5,
        elixirs: 2,
        silver: 50,
      },
    },
  });
  const g = desertQuest(s, 1);
  let slot = g.next().value;
  slot = choose(g, s, slot, 0, 2).value;
  slot = choose(g, s, slot, '灵丹', 3).value;
  let round = 4;
  for (const action of [
    '与青鳞',
    '行走至古图店',
    '校对',
    '行走至月牙绿洲',
    '补满',
    '行走至旧祭坛',
    '行走至青莲火穴',
    '确认退路',
  ]) {
    slot = choose(g, s, slot, action, round++).value;
  }
  const option = slot.options.find((o) => o.f.branch === branch);
  assert.ok(option);
  Object.assign(s, apply(s, option));
  slot = g.next({ ...option, round: round++ }).value;
  const chance = slot.options.reduce((n, o) => n + o.w, 0);
  assert.equal(chance, branch === 'sell' || branch === 'retreat' ? 2 : 100);
  choose(g, s, slot, win ? 0 : 1, round++);
  return s;
}
test('five desert routes change ownership, resources and follow-up rewards', () => {
  const owners = { self: '你', yan: '萧炎', snake: '美杜莎', sell: '古河', retreat: '萧炎' };
  for (const branch of Object.keys(owners)) {
    const s = prepare(branch);
    assert.equal(s.desert.stage, 'aftermath');
    assert.equal(s.hero.owners.青莲地心火, owners[branch]);
    assert.equal(s.fires.includes('青莲地心火'), branch === 'self');
    assert.equal(s.elixirs, 1);
    assert.equal(availableFire(s, '青莲地心火'), false);
    s.year = 3;
    const g = desertAftermath(s, 6),
      slot = g.next().value;
    assert.equal(slot.id, 'desertAftermath');
    choose(g, s, slot, 0, 7);
    assert.equal(s.desert.stage, 'complete');
    assert.equal(desertAftermath(s, 7).next().done, true);
  }
});
test('failed contest preserves retreat and does not duplicate an existing source', () => {
  const s = prepare('self', false);
  assert.equal(s.desert.success, false);
  assert.equal(s.fires.length, 0);
  assert.equal(s.scars, 1);
  assert.equal(s.hero.owners.青莲地心火, '萧炎');
  assert.equal(desertQuest(s, 8).next().done, true);
  const base = { ...s, desert: { clues: 0, prepared: 0 } };
  assert.ok(
    desertChance({ ...base, desert: { clues: 3, prepared: 3 } }, 'self') > desertChance(base, 'self'),
  );
});
test('each preparation consumes only its stated resource and refusal avoids contest', () => {
  const s = { ...initial(), year: 2, age: 18, rank: 1, herbs: 2, element: '火' };
  const g = desertQuest(s, 1);
  const prep = choose(g, s, g.next().value, 0, 2).value;
  choose(g, s, prep, '药液', 3);
  assert.equal(s.herbs, 0);
  assert.equal(s.desert.prepared, 2);
  const no = { ...initial(), year: 2, age: 18 };
  const h = desertQuest(no, 1);
  choose(h, no, h.next().value, 2, 2);
  assert.equal(no.desert.branch, 'retreat');
  assert.equal(no.exp, 0);
});
test('current full lives replay all choice consequences and frozen travel saves remain loadable', () => {
  const legacy = decode(readFileSync('tests/fixtures/v42.json', 'utf8'));
  assert.equal(legacy.run.pack().rulesRevision, 42);
  for (const seed of [1, 513, 1027, 1426]) {
    const l = new Life(seed);
    while (!l.state.ended) {
      const p = l.peek();
      if (p.slot.choose) l.choose(p.slot.id === 'mode' ? 1 : p.slot.id === 'fulfil' ? 1 : 0);
      l.commit();
      assert.ok(l.count < 4000);
    }
    assert.deepEqual(Life.restore(l.pack()).state, l.state);
  }
});
