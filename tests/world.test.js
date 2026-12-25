import test from 'node:test';
import assert from 'node:assert/strict';
import { WheelLife as v37 } from '../src/compat/v37.js';
import { Life } from '../src/engine/life.ts';
import { Session } from '../src/engine/session.ts';
import { apply } from '../src/engine/effects.ts';
import { initial, H } from '../src/engine/stats.ts';
import { timeline } from '../src/story/timeline.js';
import { encode, decode } from '../src/platform/save.ts';
const step = (s, set) => apply(s, { f: { set } });
test('第22年按异火与盟友判定，延迟几年也不能自动翻盘', () => {
  const normal = step(initial(), { year: 22 });
  assert.equal(normal.world.strength, 103);
  assert.ok(H.yan(normal));
  const lost = step(initial(), { year: 22, fires: ['净莲妖火'] });
  assert.equal(lost.world.strength, 98);
  assert.equal(lost.hero.owners.净莲妖火, '你');
  assert.equal(H.yan(lost), false);
  assert.equal(H.yan(step(lost, { year: 37 })), false);
  const ally = step(initial(), { year: 22, fires: ['净莲妖火'], bonds: { 紫妍: 30 } });
  assert.ok(H.yan(ally));
  assert.deepEqual(ally.world.allies, ['紫妍']);
  const g = timeline(lost, 2);
  const event = g.next().value;
  assert.equal(event.id, 'council');
  const aid = event.options.find((o) => o.f.next === 'aid');
  const roll = g.next({ ...aid, round: 3 }).value;
  assert.equal(roll.id, 'rekindle');
  const win = apply(lost, roll.options[0]),
    lose = apply(lost, roll.options[1]);
  assert.ok(H.yan(win));
  assert.equal(lose.order, '魂帝统治');
  assert.ok(!H.yan(lose));
});
test('故人随年份迁移，预览不改变旧快照，死亡后火种归属可继续结算', () => {
  const s = step(initial(), { year: 7 });
  const snap = structuredClone(s);
  const later = step(s, { year: 9 });
  assert.deepEqual(s, snap);
  assert.equal(later.world.people.雅妃.place, '米特尔商会');
  assert.ok(later.world.people.雅妃.progress > s.world.people.雅妃.progress);
  const dead = step(later, { yanDead: true, deadAt: 9, flameDest: '散落' });
  const sealed = step(dead, { flameDest: '丹塔' });
  assert.equal(sealed.hero.owners.陨落心炎, '丹塔');
  assert.equal(step(sealed, { year: 19 }).hero.owners.净莲妖火, undefined);
});
test('3.7历史规则独立恢复至山野休整', () => {
  const l = new v37.Life(1);
  while (!l.state.ended && l.peek().slot.id !== 'camp') {
    const p = l.peek();
    if (p.slot.choose) l.choose(p.slot.id === 'mode' ? 1 : 0);
    l.commit();
  }
  const raw = encode(l, { marks: [], badges: [], worlds: [], history: [], lives: 0, points: 0 }, []);
  assert.equal(JSON.parse(raw).rev, 37);
  const old = decode(raw);
  assert.equal(old.rules, v37);
  assert.equal(old.run.peek().slot.id, 'camp');
  assert.ok(!old.run.peek().options.some((p) => p.option.f.next === 'explore'));
  assert.deepEqual(old.run.state, l.state);
});
test('单局客户端与网页地图选择进入相同结算，五条路线可回放', () => {
  const l = new Life(1);
  while (!l.state.ended && l.peek().slot.id !== 'camp') {
    const p = l.peek();
    if (p.slot.choose) l.choose(p.slot.id === 'mode' ? 1 : 0);
    l.commit();
  }
  l.choose(l.peek().options.findIndex((p) => p.option.f.next === 'explore'));
  l.commit();
  assert.equal(l.peek().slot.id, 'explore');
  for (let i = 0; i < 5; i++) {
    const s = new Session(l.pack()),
      copy = Life.restore(l.pack());
    s.advance(l.count, i);
    copy.choose(i);
    copy.commit();
    assert.equal(s.view().event.id, 'trailRoll');
    s.advance(copy.count);
    copy.peek();
    copy.commit();
    assert.deepEqual(s.save(), copy.pack());
    assert.deepEqual(new Session(s.save()).view(), s.view());
    assert.equal(copy.state.visited.length, 1);
  }
});
import { oldSchool } from '../scripts/school.js';
import { lineageOf } from '../src/engine/heritage.ts';
import { explore } from '../src/story/explore.js';
test('两世传承与古祠奖励只可领取一次', () => {
  const old = oldSchool();
  const h = lineageOf(old.state);
  assert.deepEqual(h, { sect: 1, pupil: 1, heir: '山村少年', path: '商道' });
  const l = new Life(1, '', old.state.ending, h);
  while (!l.state.ended && l.peek().slot.id !== 'homecoming') {
    const p = l.peek();
    if (p.slot.choose) l.choose(p.slot.id === 'mode' ? 1 : 0);
    l.commit();
  }
  assert.equal(l.peek().slot.id, 'homecoming');
  assert.equal(l.peek().options.length, 4);
  for (let i = 0; i < 4; i++) {
    const child = Life.restore(l.pack());
    child.choose(i);
    child.commit();
    const s = child.state;
    assert.deepEqual(Life.restore(child.pack()).state, s);
    if (i === 0) assert.equal(s.sect, 1);
    if (i === 1) assert.equal(s.pupil, 1);
    const temple = (actor) => {
      const g = explore(actor, 1);
      const site = g.next().value.options[4];
      return g.next({ ...site, round: 2 }).value.options.find((o) => o.f.set?.relic);
    };
    const reward = temple(s);
    assert.equal(reward.w, i === 3 ? 150 : 50);
    assert.equal(temple(apply(s, reward)), undefined);
  }
  assert.throws(() => Life.restore({ ...l.pack(), ancestry: { ...h, sect: 100 } }), /传承/);
});
