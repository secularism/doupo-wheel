import assert from 'node:assert/strict';
import test from 'node:test';
import {
  actionMeta,
  buildActionPrompt,
  recentEvents,
  pathsOf,
} from '../src/web/view-model.ts';
import { initial } from '../src/engine/stats.ts';

test('actionMeta formats duration, resources and risk hints', () => {
  const meta = actionMeta({
    label: '深入险地',
    desc: '可能反噬',
    w: 1,
    f: { days: 20, d: { herbs: -2, silver: 10 } },
  });
  assert.deepEqual(meta, ['耗时20日', '消耗灵草2', '获得商金10', '风险见后续判定']);
  assert.deepEqual(actionMeta({ label: '闲聊', desc: '静坐片刻', w: 1, f: {} }), []);
});

test('pathsOf maps flags to world line names', () => {
  const lines = Array.from({ length: 12 }, (_, i) => 'line' + i);
  const s = { ...initial(), cloudSafe: true, peace: true, snakePact: true };
  assert.deepEqual(pathsOf(s, lines), ['line4', 'line6', 'line10']);
});

test('buildActionPrompt advances events and reopens inheritance at the ending', () => {
  assert.equal(buildActionPrompt(null, 'finished').action, '选择传承');
  const craftPrompt = buildActionPrompt(
    {
      slot: { id: 'craft', title: '开炉 · 灵丹', options: [], parent: null, why: '' },
      options: [],
      index: 0,
      after: initial(),
      effect: '',
    },
    'ready',
  );
  assert.equal(craftPrompt.action, '下一步');
  const riskPrompt = buildActionPrompt(
    {
      slot: { id: 'danger', title: '险境', options: [], parent: null, why: '注意' },
      options: [
        { option: { label: '安全', f: {}, w: 3, desc: '' }, weight: 3 },
        { option: { label: '陨落', f: { death: '身亡' }, w: 1, desc: '' }, weight: 1 },
      ],
      index: 0,
      after: initial(),
      effect: '',
    },
    'ready',
  );
  assert.match(riskPrompt.hint, /陨落风险 25\.0%/);
});

test('最近纪事展示实际年月与事件，兼容早期日志', () => {
  assert.deepEqual(recentEvents(['旧局', '2. 未知岁 · 命格：丹心 ｜ 感知＋3', '8. 152岁 · 潜修32年：修为＋3 ｜ 152岁']), [
    { time: '152岁', title: '潜修32年', result: '修为＋3' },
    { time: '第2轮', title: '命格', result: '丹心' },
    { time: '', title: '', result: '旧局' },
  ]);
});
