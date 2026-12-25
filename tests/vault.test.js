import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Life } from '../src/engine/life.ts';
import { encode, decode } from '../src/platform/save.ts';
import { WheelLife as frozen } from '../src/compat/v40.js';
import { SaveVault, CURRENT_SAVE_KEY, RECOVERY_KEY } from '../src/platform/vault.ts';

const book = { lives: 0, points: 0, marks: [], badges: [], worlds: [], history: [] };
const save = (seed) => encode(new Life(seed), book, []);
function memory() {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
}
test('six independent slots preserve full replay and reject invalid slot numbers', () => {
  const vault = new SaveVault(memory());
  for (let i = 0; i < 6; i++) vault.saveSlot(i, save(i), '人生' + i);
  assert.deepEqual(
    vault.read().manual.map((entry) => decode(entry.text).run.seed),
    [0, 1, 2, 3, 4, 5],
  );
  vault.removeSlot(2);
  assert.equal(vault.read().manual[2], null);
  assert.equal(decode(vault.read().manual[3].text).run.seed, 3);
  assert.throws(() => vault.saveSlot(6, save(7), '越界'), /档位/);
  assert.throws(() => vault.saveSlot(1, '{}', '损坏'));
  assert.equal(decode(vault.read().manual[1].text).run.seed, 1);
});
test('backup ring keeps newest three distinct checkpoints', () => {
  const vault = new SaveVault(memory());
  for (let i = 0; i < 5; i++) vault.backup(save(i));
  vault.backup(save(4));
  assert.deepEqual(
    vault.read().backups.map((entry) => decode(entry.text).run.seed),
    [4, 3, 2],
  );
});
test('invalid import and failed backup cannot replace current save', () => {
  const storage = memory();
  storage.setItem(CURRENT_SAVE_KEY, save(1));
  const vault = new SaveVault(storage);
  assert.throws(() => vault.replaceCurrent('{}', save(1)));
  assert.equal(storage.getItem(CURRENT_SAVE_KEY), save(1));
  const failing = new SaveVault({
    ...storage,
    setItem: () => {
      throw Error('quota');
    },
  });
  assert.throws(() => failing.replaceCurrent(save(2), save(1)), /quota/);
  assert.equal(storage.getItem(CURRENT_SAVE_KEY), save(1));
});
test('legacy import retains old rules and creates recoverable current backup', () => {
  const storage = memory();
  const vault = new SaveVault(storage);
  const old = readFileSync('tests/fixtures/legacy.json', 'utf8');
  const parsed = vault.replaceCurrent(old, save(3));
  assert.match(parsed.run.peek().slot.title, /三年之约/);
  assert.equal(JSON.parse(storage.getItem(CURRENT_SAVE_KEY)).rev, 36);
  assert.equal(vault.read().backups[0].text, save(3));
});
test('recovery from corrupt current file retains original bytes', () => {
  const storage = memory();
  const vault = new SaveVault(storage);
  vault.replaceCurrent(save(5), '{broken');
  assert.equal(storage.getItem(RECOVERY_KEY), '{broken');
  assert.equal(storage.getItem(CURRENT_SAVE_KEY), save(5));
});
test('4.0 fixture completes with the frozen baseline after current rules change', () => {
  const text = readFileSync('tests/fixtures/v40.json', 'utf8');
  const parsed = decode(text);
  assert.equal(parsed.rules, frozen);
  assert.equal(parsed.run.peek().slot.id, 'craft');
  while (!parsed.run.state.ended) {
    const p = parsed.run.peek();
    if (p.slot.choose) parsed.run.choose(0);
    parsed.run.commit();
    assert.ok(parsed.run.count < 4000);
  }
  const digest = createHash('sha256')
    .update(JSON.stringify({ state: parsed.run.state, trace: parsed.run.trace }))
    .digest('hex');
  assert.equal(parsed.run.count, 207);
  assert.equal(digest, '50cec55ed182b2028d274f82c004eb643b31680267ea1567a586d76494757859');
});
