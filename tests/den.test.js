import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Life } from '../src/engine/life.ts';
import { Session } from '../src/engine/session.ts';
import { initial, W } from '../src/engine/stats.ts';
import { apply } from '../src/engine/effects.ts';
import { decode, revision } from '../src/platform/save.ts';
import { den, denAction, denReport } from '../src/story/den.js';
import { bloodEcho } from '../src/data/den.js';
import { endingReason } from '../src/engine/longevity.ts';
function actor() {
  return {
    ...initial(),
    route: '魔兽',
    family: '飞禽',
    species: '蓝鹰',
    age: 5,
    rank: 1,
    herbs: 3,
    year: 0,
  };
}
function visit(s, ...actions) {
  const g = den(s, 1);
  let next = g.next();
  for (const i of actions) {
    const o = next.value.options[i];
    Object.assign(s, apply(s, o));
    next = g.next({ ...o, round: 2 });
  }
  return next.value;
}
test('十七种魔兽返祖互异，化形后仍可回巢，闭关百年不跳章', () => {
  assert.equal(denAction({ ...actor(), route: '人类' }), undefined);
  const arts = new Set();
  for (const [family, list] of Object.entries(W.species))
    for (const [species] of list) {
      const s = { ...actor(), family, species, form: true };
      visit(s, 0);
      assert.equal(denAction(s), undefined);
      s.age += 100;
      for (let n = 1; n <= 4; n++) visit(s, 0);
      assert.equal(s.den.art, bloodEcho[species][1]);
      arts.add(s.den.art);
      assert.match(denAction(s).desc, /北隘/);
      visit(s, 0);
      assert.ok(!s.ended);
      assert.equal(denAction(s), undefined);
      assert.match(denReport(s), /族谱已续/);
    }
  assert.equal(arts.size, 17);
});
test('三档猎场概率与免死、陨落分开结算', () => {
  for (const [difficulty, risk] of Object.entries({ 闲游: 3, 标准: 11, 逆境: 21 }))
    for (const ward of [0, 1]) {
      const s = { ...actor(), difficulty, ward };
      visit(s, 0);
      s.age++;
      assert.deepEqual(
        visit(s, 1).options.map((o) => o.w),
        [75 - risk, 25, risk],
      );
      visit(s, 1, 2);
      assert.equal(!!s.dead, !ward);
      assert.equal(s.ward, 0);
      assert.equal(s.den.log.length, 2);
    }
});
test('各条守巢、盟约与分粮路径都可完成，不透支口粮', () => {
  function walk(s) {
    if (s.den?.done) {
      assert.equal(s.den.log.length, 6);
      return 1;
    }
    const event = visit(s);
    assert.ok(event.options.length >= 2);
    let paths = 0;
    for (const [i, o] of event.options.entries()) {
      const copy = structuredClone(s);
      visit(copy, i, ...(o.f.next ? [0] : []));
      assert.ok(copy.den.food >= 0);
      copy.age += 40;
      paths += walk(copy);
    }
    return paths;
  }
  assert.ok(walk({ ...actor(), beastKing: true }) > 100);
});
test('旧局驿书独立回放，新局种子2在世归隐，逐章恢复', () => {
  const old = decode(readFileSync('tests/fixtures/v46.json', 'utf8')).run;
  assert.equal(revision(old), 46);
  assert.equal(old.peek().slot.id, 'letters');
  assert.equal(new Session(old.pack()).save().rulesRevision, 46);
  const r = new Life(2);
  while (!r.state.ended && r.count < 250) {
    const p = r.peek();
    if (p.slot.id === 'den') assert.deepEqual(Life.restore(r.pack()).state, r.state);
    if (p.slot.choose)
      r.choose(
        p.slot.id === 'den' && r.state.den?.log.length === 5
          ? 1
          : Math.max(
              0,
              p.options.findIndex((x) => x.option.f.next === 'den'),
            ),
      );
    r.commit();
  }
  assert.equal(r.state.retiredAt, 144);
  assert.equal(r.state.den.log.length, 6);
  assert.match(endingReason(r.state), /仍然在世/);
  assert.deepEqual(Life.restore(r.pack()).state, r.state);
});
