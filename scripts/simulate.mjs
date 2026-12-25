import { Life } from '../src/engine/life.ts';
import { WheelLife } from '../src/engine/index.ts';
import assert from 'node:assert/strict';
const count = Number(process.argv[2] || 500);
const hits = {};
let rounds = 0,
  errors = 0;
for (let seed = 1; seed <= count; seed++) {
  const l = new Life(seed, seed % 3 ? '' : '丹心', seed % 2 ? '旧山门' : '');
  try {
    while (!l.state.ended) {
      const p = l.peek();
      let id = p.slot.id;
      hits[id] = (hits[id] || 0) + 1;
      if (p.slot.choose) {
        for (const { option } of p.options) WheelLife.preview(l.state, option);
        l.choose(
          id === 'mode'
            ? seed % 5
            : id === 'fulfil'
              ? 1
              : id === 'journey'
                ? seed % 2
                : (seed * 13 + l.count) % p.options.length,
        );
      }
      l.commit();
      rounds++;
      assert.ok(l.count < 4000);
      for (const k of ['silver', 'exp', 'ward', 'elixirs', 'herbs', 'pupil'])
        assert.ok(Number.isFinite(l.state[k]) && l.state[k] >= 0, k);
      if (seed % 50 === 0 && l.count % 27 === 0) {
        const copy = Life.restore(JSON.parse(JSON.stringify(l.pack())));
        assert.deepEqual(copy.state, l.state);
        assert.deepEqual(copy.peek(), l.peek());
      }
    }
  } catch (e) {
    errors++;
    if (errors < 6) console.log(seed, l.count, l.step.value?.id, e.stack.slice(0, 380));
  }
}
console.log({
  count,
  rounds,
  errors,
  events: Object.keys(hits).length,
  ...Object.fromEntries(
    [
      'letters',
      'letterChoice',
      'letterReplySeal',
      'letterFinal',
      'postBridge',
      'postFall',
      'letterBrew',
      'letterPharmacy',
      'roadEvent',
      'explore',
      'trailRoll',
      'council',
      'rekindle',
      'journey',
      'soulChoice',
      'rebuild',
      'craft',
      'resolve36',
      'cure',
      'greatHouse',
      'duel36',
      'patron',
    ].map((k) => [k, hits[k]]),
  ),
});
assert.equal(errors, 0);
