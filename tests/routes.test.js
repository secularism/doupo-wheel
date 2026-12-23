import { sites, detours } from '../src/data/exploration.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decode, revision } from '../src/platform/save.js';
import { route, obstacles } from '../src/engine/routes.ts';
test('所有可行走格均可到达，路线不穿山、不跳格', () => {
  for (let i = 0; i < 45; i++)
    for (let j = 0; j < 45; j++) {
      if (obstacles.has(i)) continue;
      const path = route(i, j);
      if (obstacles.has(j)) {
        assert.equal(path.length, 0);
        continue;
      }
      assert.equal(path[0], i);
      assert.equal(path.at(-1), j);
      for (const [k, n] of path.entries()) {
        assert.ok(!obstacles.has(n));
        if (k) {
          const m = path[k - 1];
          assert.equal(Math.abs((n % 9) - (m % 9)) + Math.abs(Math.floor(n / 9) - Math.floor(m / 9)), 1);
        }
      }
    }
});
test('3.9 会盟存档按原版结算', () => {
  const { run } = decode(readFileSync('tests/fixtures/v39.json', 'utf8'));
  assert.equal(revision(run), 39);
  assert.equal(run.peek().slot.id, 'assembly');
  run.choose(0);
  run.commit();
  assert.equal(run.peek().slot.id, 'vote');
});

test('游历配置地点唯一且可达，沿途奇遇有选项与有效奖励', () => {
  const names = new Set(),
    cells = new Set();
  for (const point of [...sites, ...detours]) {
    const { x, y, name } = point;
    assert.ok(Number.isInteger(x) && x >= 0 && x < 9 && Number.isInteger(y) && y >= 0 && y < 5, name);
    assert.ok(route(31, y * 9 + x).length, name);
    assert.ok(!names.has(name) && !cells.has(y * 9 + x), name);
    names.add(name);
    cells.add(y * 9 + x);
  }
  for (const { choices } of detours) {
    assert.ok(choices.length >= 2);
    for (const [label, delta] of choices) {
      assert.ok(label.trim());
      assert.ok(Object.values(delta).length && Object.values(delta).every(Number.isFinite));
    }
  }
});
