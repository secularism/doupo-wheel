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
  'letters',
  'letterBrew',
  'desertDecision',
  'desertSurvey',
  'desertCombat',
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
    if (
      id === 'plan' &&
      seed > 0 &&
      l.state.herbs &&
      l.state.pill &&
      (wanted.has('letters') || wanted.has('letterBrew'))
    ) {
      const copy = Life.restore(l.pack());
      for (const [target, check] of [
        ['plan', (o) => o.f.next === 'letters'],
        ['letters', (o) => o.f.pharmacy],
        ['letterPharmacy', (o) => o.f.recipe],
      ]) {
        const event = copy.peek();
        if (event?.slot.id !== target) break;
        const index = event.options.findIndex((x) => check(x.option));
        if (index < 0) break;
        copy.choose(index);
        copy.commit();
        const name = copy.peek()?.slot.id;
        if (['letters', 'letterBrew'].includes(name) && wanted.has(name)) {
          const text = encode(
            copy,
            { lives: 0, points: 0, history: [], marks: [], badges: [], worlds: [] },
            [],
          );
          assert.deepEqual(decode(text).run.state, copy.state);
          await writeFile('dist/demos/' + name + '.json', text);
          wanted.delete(name);
        }
      }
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
                : id === 'desertSurvey'
                  ? surveyChoice(l, p)
                  : (seed * 13 + l.count) %
                    p.options.filter((x) => !['letters', 'den'].includes(x.option.f.next)).length,
      );
    l.commit();
  }
}
assert.equal(wanted.size, 0);
const wild = new Life(2);
while (wild.peek().slot.id !== 'plan') {
  if (wild.peek().slot.choose) wild.choose(0);
  wild.commit();
}
wild.choose(wild.peek().options.findIndex((x) => x.option.f.next === 'den'));
wild.commit();
assert.equal(wild.peek().slot.id, 'den');
const trial = encode(wild, { lives: 0, points: 0, history: [], marks: [], badges: [], worlds: [] }, []);
assert.deepEqual(decode(trial).run.state, wild.state);
await writeFile('dist/demos/den.json', trial);

function surveyChoice(l, p) {
  const d = l.state.desert;
  const actions = p.options.map((x) => x.option);
  const target = {
    town: 'market',
    market: 'oasis',
    oasis: d.guard ? 'shrine' : 'gorge',
    gorge: 'oasis',
    shrine: 'cave',
  }[d.node];
  const guard = actions.findIndex((o) => o.f.startGuard);
  if (guard >= 0) return guard;
  const local = actions.findIndex(
    (o) => !o.f.desertTo && o.f.set?.desert?.claimed?.length > d.claimed.length,
  );
  if (local >= 0) return local;
  const enter = actions.findIndex((o) => o.f.set?.desert?.stage === 'decision');
  if (enter >= 0) return enter;
  return Math.max(
    0,
    actions.findIndex((o) => o.f.desertTo === target),
  );
}
