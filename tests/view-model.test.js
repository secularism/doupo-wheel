import assert from 'node:assert/strict';
import test from 'node:test';
import {
  actionMeta,
  buildActionPrompt,
  computeAnswerFontSize,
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

test('buildActionPrompt distinguishes choice, furnace, risk roll and ending', () => {
  assert.equal(buildActionPrompt(null, 'finished').action, '查看人生卡');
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
  assert.equal(craftPrompt.action, '查看药鼎');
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
  assert.match(riskPrompt.hint, /致命事件权重 25\.0%/);
});

test('computeAnswerFontSize shrinks cleanly for long strings', () => {
  assert.equal(computeAnswerFontSize('由你定夺'), '6.4cqw');
  assert.ok(parseFloat(computeAnswerFontSize('这是一段非常非常非常非常长的结果描述文本用来测试自动缩放逻辑是否正常工作')) < 5.6);
});
