import test from 'node:test';
import assert from 'node:assert/strict';
import { autoDefaults, pauseReason, validateAutoSettings } from '../src/web/auto-policy.js';

const event = (id, effects = [{}], choose = false) => ({
  slot: { id, choose },
  options: effects.map((f) => ({ option: { f } })),
});
test('custom automatic progression always stops for choices and has explicit risk reasons', () => {
  const off = Object.fromEntries(Object.keys(autoDefaults).map((key) => [key, false]));
  assert.equal(pauseReason(event('camp', [{}], true), off), '等待你的抉择');
  assert.equal(pauseReason(event('grow'), autoDefaults), '');
  assert.equal(pauseReason(event('promote'), autoDefaults), '即将突破');
  assert.equal(pauseReason(event('duel36'), autoDefaults), '关键剧情');
  assert.equal(pauseReason(event('exploration', [{ fire: '青莲地心火' }]), autoDefaults), '异火机缘');
  assert.equal(pauseReason(event('encounter', [{ death: '身亡' }]), autoDefaults), '可能身亡');
  assert.equal(pauseReason(event('encounter', [{ d: { ward: -1 } }]), autoDefaults), '即将消耗资源');
  assert.equal(pauseReason(event('encounter', [{ death: '身亡' }]), off), '');
  assert.equal(pauseReason(event('market', [{ d: { silver: -20 } }]), off), '');
});
test('only explicit booleans are accepted in stored automation preferences', () => {
  assert.deepEqual(validateAutoSettings({ ...autoDefaults, ignored: 1 }), autoDefaults);
  assert.throws(() => validateAutoSettings({ ...autoDefaults, danger: 'false' }));
  assert.throws(() => validateAutoSettings(null));
});
