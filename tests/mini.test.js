import { mini } from '../scripts/mini.mjs';
import { runInNewContext } from 'node:vm';
import { readFile } from 'node:fs/promises';
import { Life } from '../src/engine/life.ts';
import { randomStep } from '../src/engine/random-step.ts';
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
  const expected = new Life(1);
  while (!expected.state.ended) {
    const turn = randomStep(expected);
    assert.equal(page.data.action, '下一步');
    page.step();
    assert.equal(page.data.title, turn.slot.title);
    assert.deepEqual(data.trace, expected.trace);
    if (expected.count === 30) load();
    assert.ok(expected.count < 6000);
  }
  assert.deepEqual(data, expected.pack());
  assert.equal(page.data.next, '再入轮回');
  assert.ok(page.data.summary.options.length >= 2);
  page.step();
  page.inherit();
  assert.deepEqual(data, expected.pack());
  page.selectMark({ currentTarget: { dataset: { name: '兽魂' } } });
  page.inherit();
  assert.equal(data.mark, '兽魂');
  assert.equal(Life.restore(data).state.armor, 9);
  assert.equal(data.past, expected.state.ending);
  assert.equal(page.data.round, 0);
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
  assert.equal(page.session.view().event.id, 'craft');
  page.step();
  assert.equal(page.data.round, fixture.life.trace.length + 1);
  assert.deepEqual(storage.get('wheel.mini.40'), fixture.life);
  assert.equal(storage.get('wheel.mini.41').rulesRevision, 40);
});
