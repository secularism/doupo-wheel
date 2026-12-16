import { Life } from '../src/engine/life.js';
import { encode, decode } from '../src/platform/save.js';
import { oldSchool } from '../tests/school.js';
import { lineageOf } from '../src/engine/heritage.js';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
await mkdir('dist/demos', { recursive: true });
const old = oldSchool(),
  ancestry = lineageOf(old.state);
const wanted = new Set([
  'summons',
  'assembly',
  'vote',
  'homecoming',
  'explore',
  'council',
  'craft',
  'plan',
  'desertDecision',
  'expeditionChoice',
]);
for (let seed = 0; seed <= 5000 && wanted.size; seed++) {
  const l = seed
    ? new Life(seed, seed % 3 ? '' : '丹心', seed % 2 ? '旧山门' : '')
    : new Life(3, '', old.state.ending, ancestry);
  while (!l.state.ended && wanted.size) {
    const p = l.peek(),
      id = p.slot.id;
    if (wanted.has(id) && (id !== 'council' || p.options.length >= 3)) {
      const book = {
        lives: seed ? 0 : 1,
        points: 0,
        history: seed ? [] : [{ legacy: old.state.ending, text: '商道 · 旧山门', ancestry }],
        marks: [],
        badges: [],
        worlds: [],
      };
      const text = encode(l, book, []);
      assert.deepEqual(decode(text).run.state, l.state);
      await writeFile(`dist/demos/${id}.json`, text);
      console.log(id, seed, l.count, p.slot.title);
      wanted.delete(id);
    }
    if (p.slot.choose)
      l.choose(
        !seed
          ? id === 'mode'
            ? 1
            : 0
          : id === 'mode'
            ? seed % 5
            : id === 'fulfil'
              ? 1
              : id === 'journey'
                ? seed % 2
                : (seed * 13 + l.count) % p.options.length,
      );
    l.commit();
  }
}
assert.equal(wanted.size, 0);
