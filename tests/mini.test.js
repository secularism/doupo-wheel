import { mini } from '../scripts/mini.mjs';
import { runInNewContext } from 'node:vm';
import { readFile } from 'node:fs/promises';
import { Life } from '../src/engine/life.js';
import { oldSchool } from '../scripts/school.js';
import test from 'node:test';
import assert from 'node:assert/strict';
test('微信页面打包后模拟接口，完整逐轮核对与 Web 同一局的结算', async () => {
  await mini();
  const game = await readFile('dist/mini/pages/game.js', 'utf8');
  let data = new Life(1).pack(),
    page;
  const ctx = new Proxy(
    { measureText: (x) => ({ width: x.length * 22 }) },
    { get: (o, k) => o[k] || (() => {}) },
  );
  const node = { getContext: () => ctx };
  const wx = {
    getStorageSync: () => data,
    setStorageSync: (k, v) => {
      data = JSON.parse(JSON.stringify(v));
    },
    showModal: (opts) => opts.success?.({ confirm: true }),
  };
  function load() {
    runInNewContext(game, {
      wx,
      Page: (p) => {
        page = p;
      },
      setTimeout: (cb) => cb(),
      clearTimeout: () => {},
    });
    page.setData = (patch) => Object.assign(page.data, patch);
    page.createSelectorQuery = () => ({
      select() {
        return this;
      },
      node(cb) {
        cb({ node });
        return this;
      },
      exec() {},
    });
    page.onReady();
  }
  load();
  const expected = oldSchool();
  for (const [round, [id, index]] of expected.trace.entries()) {
    assert.equal(page.turn.id, id);
    if (page.turn.choice) page.pick({ currentTarget: { dataset: { round, index } } });
    else page.spin();
    assert.deepEqual(data.trace[round], [id, index]);
    if (round === 30) load();
    else page.spin();
  }
  assert.equal(page.turn, null);
  assert.deepEqual(data, expected.pack());
  page.restart();
  assert.equal(data.ancestry.heir, '山村少年');
  assert.equal(page.turn.id, 'mode');
});
test('小程序升级迁移4.0原记录，新键保存旧规则，原键保留', async () => {
  await mini();
  const fixture = JSON.parse(await readFile('tests/fixtures/v40.json', 'utf8'));
  const storage = new Map([['wheel.mini.40', fixture.life]]);
  let page;
  const ctx = new Proxy(
    { measureText: (x) => ({ width: x.length * 22 }) },
    { get: (o, k) => o[k] || (() => {}) },
  );
  runInNewContext(await readFile('dist/mini/pages/game.js', 'utf8'), {
    Page: (value) => {
      page = value;
    },
    wx: {
      getStorageSync: (key) => storage.get(key),
      setStorageSync: (key, value) => storage.set(key, JSON.parse(JSON.stringify(value))),
    },
    setTimeout: (cb) => cb(),
    clearTimeout: () => {},
  });
  page.setData = (patch) => Object.assign(page.data, patch);
  page.createSelectorQuery = () => ({
    select() {
      return this;
    },
    node(cb) {
      cb({ node: { getContext: () => ctx } });
      return this;
    },
    exec() {},
  });
  page.onReady();
  assert.equal(page.turn.id, 'craft');
  assert.deepEqual(storage.get('wheel.mini.40'), fixture.life);
  assert.equal(storage.get('wheel.mini.41').rulesRevision, 40);
});
