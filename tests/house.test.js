import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { decode, revision } from '../src/platform/save.ts';
import { WheelLife } from '../src/compat/v41.js';
const { Life } = WheelLife;
import { oldSchool } from '../scripts/school.js';
import { lineageOf } from '../src/engine/heritage.ts';
import { ageHouse } from '../src/story/school.js';
function play(l, until, choice = '抄录') {
  while (!l.state.ended) {
    const p = l.peek(),
      id = p.slot.id;
    if (id === until) return p;
    if (p.slot.choose)
      l.choose(
        id === 'mode'
          ? 1
          : id === 'summons'
            ? p.options.findIndex((x) => x.option.label.includes(choice))
            : 0,
      );
    l.commit();
    assert.ok(l.count < 4000);
  }
}
test('3.8 家书原始存档继续运行，旧规则不插入新剧情', () => {
  const l = decode(readFileSync('tests/fixtures/v38.json', 'utf8')).run;
  assert.equal(revision(l), 38);
  assert.equal(l.peek().slot.id, 'homecoming');
  play(l);
  assert.ok(l.state.ended);
  assert.equal(l.state.oldSect, undefined);
});
test('冻结4.1首版同一种子经历三世，旧门抉择改变表决、第三世初始关系和营地选项', () => {
  const old = oldSchool(Life);
  const outcomes = [];
  for (const [choice, odds, verdict, action] of [
    ['抄录', 73, '同盟', '请旧门护道'],
    ['最后一箱', 7, '决裂', '送还旧门欠款'],
  ]) {
    const l = new Life(3, '', old.state.ending, lineageOf(old.state));
    const vote = play(l, 'vote', choice);
    assert.equal(vote.options[0].weight, odds);
    l.commit();
    assert.equal(l.state.oldSect.verdict, verdict);
    const camp = play(l, 'camp');
    assert.ok(camp.options.some((x) => x.option.label === action));
    const copy = Life.restore(l.pack());
    copy.choose(camp.options.findIndex((x) => x.option.label === action));
    copy.commit();
    if (verdict === '同盟') assert.equal(copy.state.ward, l.state.ward + 1);
    else assert.equal(copy.state.oldSect.verdict, '独立');
    play(l);
    assert.deepEqual(Life.restore(l.pack()).state, l.state);
    const third = new Life(3, '', l.state.ending, lineageOf(l.state));
    play(third, 'assembly');
    assert.equal(third.state.oldSect.generation, 3);
    outcomes.push(third.state.oldSect.trust);
  }
  assert.ok(outcomes[0] > outcomes[1]);
});
test('跨年闭关与逐年成长数值相同，前一快照保持不变', () => {
  const h = { power: 44, trust: 35, log: [], remainder: 0 };
  const a = ageHouse(h, 8, 20);
  let b = h;
  for (let i = 13; i <= 20; i++) b = ageHouse(b, 1, i);
  assert.equal(a.power, 54);
  assert.equal(a.power, b.power);
  assert.equal(a.remainder, b.remainder);
  assert.equal(h.power, 44);
  assert.equal(ageHouse({ ...h, trust: -1 }, 6, 18).power, 38);
});
