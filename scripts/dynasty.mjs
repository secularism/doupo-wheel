import { Life } from '../src/engine/life.js';
import { lineageOf, validLineage } from '../src/engine/heritage.js';
import { oldSchool } from '../tests/school.js';
import assert from 'node:assert/strict';
const original = oldSchool();
let rounds = 0,
  lives = 0;
const hits = {};
for (let i = 0; i < 100; i++) {
  let last = original;
  for (let j = 1; j <= 10; j++) {
    const seed = 10 * i + j;
    const ancestry = lineageOf(last.state);
    assert.ok(validLineage(ancestry) && ancestry);
    const l = new Life(seed, '', last.state.ending, ancestry);
    while (!l.state.ended) {
      const p = l.peek();
      const id = p.slot.id;
      if (p.slot.choose) l.choose(id === 'mode' ? seed % 5 : (seed * 7 + l.count) % p.options.length);
      l.commit();
      rounds++;
      assert.ok(l.count < 4000);
    }
    const key = l.state.oldSect?.verdict || '未会盟';
    hits[key] = (hits[key] || 0) + 1;
    assert.deepEqual(Life.restore(l.pack()).state, l.state);
    last = l;
    lives++;
  }
}
console.log({ rounds, lives, hits });
