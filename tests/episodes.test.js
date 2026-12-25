import assert from 'node:assert/strict';
import test from 'node:test';
import { episodesByYear, episodeSpecs, evaluateCausality } from '../src/data/episodes.ts';
import { initial } from '../src/engine/stats.ts';

test('typed episodes cover all 11 canon years with valid actions', () => {
  assert.equal(episodeSpecs.length, 11);
  assert.deepEqual(
    episodeSpecs.map((e) => e.year),
    [0, 1, 2, 3, 5, 10, 13, 15, 19, 20, 21],
  );
  for (const spec of episodeSpecs) {
    assert.ok(spec.title.trim());
    assert.ok(spec.actions.length >= 2);
    assert.equal(episodesByYear[spec.year], spec);
    for (const act of spec.actions) {
      assert.ok(act.label.trim());
      assert.ok(act.person.trim());
    }
  }
});

test('evaluateCausality combines desert and academy hooks transparently', () => {
  const hooks = episodesByYear[5].actions[0].causality;
  const none = evaluateCausality(initial(), hooks);
  assert.equal(none.bonus, 0);
  assert.deepEqual(none.notes, []);

  const both = evaluateCausality(
    {
      ...initial(),
      desert: { clues: 2, prepared: 1, promise: true },
      academy: { clues: 2, panmenAlly: true },
    },
    hooks,
  );
  assert.equal(both.bonus, 20);
  assert.deepEqual(both.notes, ['沙漠守诺+8%', '磐门盟约+12%']);
});
