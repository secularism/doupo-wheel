import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Life } from '../src/engine/life.ts';
import { Session } from '../src/engine/session.ts';
import { initial } from '../src/engine/stats.ts';
import { apply, consequence } from '../src/engine/effects.ts';
import { decode, encode } from '../src/platform/save.ts';
import { assessment } from '../src/engine/assessment.ts';
import { trades, roads, formulas } from '../src/data/letters.js';
import { vocations } from '../src/data/vocations.js';
import { letters, deliver, letterReport, medicineReport } from '../src/story/letters.js';
import { expedition } from '../src/story/expedition.js';
import { desertQuest } from '../src/story/desert.js';
function actor(vocation = '商道') {
  return {
    ...initial(),
    route: '人类',
    vocation,
    age: 24,
    year: 0,
    rank: 2,
    pill: 4,
    herbs: 80,
    silver: 400,
  };
}
function play(s, g, ...actions) {
  let p = g.next(),
    round = 2;
  for (const select of actions) {
    const event = p.value;
    assert.ok(event);
    for (const o of event.options) {
      const preview = consequence(s, apply(s, o), o);
      assert.ok(preview && !preview.includes('undefined'), o.label);
    }
    const opt =
      typeof select === 'number'
        ? event.options[select]
        : event.options.find((o) => o.label.includes(select));
    assert.ok(opt, String(select));
    Object.assign(s, apply(s, opt));
    p = g.next({ ...opt, round: round++ });
  }
  return p.value;
}
test('十二志业和六地逐条回信，分支互斥，功法可学，原卷可传抄', () => {
  assert.deepEqual(Object.keys(trades).sort(), Object.keys(vocations).sort());
  const names = new Set();
  for (const [key, story] of Object.entries({ ...trades, ...roads }))
    for (const route of [0, 1]) {
      const s = actor(trades[key] ? key : '商道');
      play(s, letters(s, 1), story[0], route);
      const copy = structuredClone(s);
      play(s, deliver(s, 1), 0);
      assert.equal(s.skills[0].name, story[2 + route][2]);
      names.add(s.skills[0].name);
      assert.equal(s.letters.ends[key].text, story[2 + route][4]);
      assert.ok(
        !letters(s, 1)
          .next()
          .value.options.some((o) => o.f.chapter === key),
      );
      play(copy, deliver(copy, 1), 1);
      assert.equal(copy.skills.length, 0);
      assert.equal(copy.letters.ends[key].art, '传抄留世');
      if (trades[key]) assert.match(assessment(s).basis, /驿书心得/);
    }
  assert.equal(names.size, 36);
});
test('六方自炼失败可再试，成功可服用，委托药品解锁六地第三条路，终章不可重领', () => {
  const s = actor();
  assert.equal(medicineReport(s).length, 6);
  for (const [k, [name, cost, level, d, material, action]] of Object.entries(formulas)) {
    const self = actor();
    play(self, letters(self, 1), '翻开', '自炼' + name, 1);
    assert.equal(self.herbs, 80 - cost);
    play(self, letters(self, 1), '翻开', '自炼' + name, 0);
    assert.equal(self.herbs, 80 - 2 * cost);
    play(self, letters(self, 1), '翻开', '服用' + name);
    assert.equal(self.letters.stock[k], 0);
    assert.ok(!play(self, letters(self, 1), '翻开').options.some((o) => o.label.includes(name)));
    const money = s.silver;
    play(s, letters(s, 1), '翻开', '委托炼制' + name);
    assert.equal(s.silver, money - 8 - level * 4);
    play(s, letters(s, 1), roads[k][0], action);
    assert.equal(s.letters.stock[k], 0);
    play(s, deliver(s, 1), 0);
    assert.equal(s.letters.ends[k].route, 2);
  }
  play(s, letters(s, 1), '循墨迹', '踏过断桥');
  const end = play(s, letters(s, 1), '空信');
  assert.equal(end.options.length, 5);
  for (let i = 0; i < 5; i++) {
    const copy = structuredClone(s);
    play(copy, letters(copy, 1), '空信', i);
    assert.ok(copy.letters.final);
    assert.ok(!copy.ended);
    assert.ok(
      !letters(copy, 1)
        .next()
        .value.options.some((o) => o.f.finale),
    );
    assert.equal(letterReport(copy).length, 8);
  }
});
test('断桥致命分支消耗免死，手无保障会陨落，习得功法影响沙漠与险地', () => {
  for (const ward of [0, 1]) {
    const s = actor();
    s.ward = ward;
    s.letters = { ends: { 青山: {}, 中州: {} } };
    play(s, letters(s, 1), '循墨迹', '沿残索', 2);
    assert.equal(s.dead, !ward);
    assert.equal(s.ward, 0);
    assert.ok(s.letters.post);
  }
  const s = actor();
  s.year = 2;
  s.skills = [{ name: '聚露凝砂法' }, { name: '夜渡安魂曲' }];
  const before = s.herbs;
  play(s, expedition(s, 1), '引开守藏兽');
  assert.equal(s.herbs, before + 2);
  play(s, desertQuest(s, 1), 0, '聚露凝砂法');
  assert.equal(s.desert.prepared, 2);
  assert.equal(s.herbs, before + 2);
});
test('rev45旧局与新局独立，实走接信、修炼、回信，逐步校验客户端回放', () => {
  const old = decode(readFileSync('tests/fixtures/v45.json', 'utf8'));
  assert.equal(old.run.peek().slot.id, 'craft');
  assert.equal(new Session(old.run.pack()).save().rulesRevision, 45);
  assert.equal(JSON.parse(encode(old.run, old.book, [])).rev, 45);
  const run = new Life(1);
  let received = false;
  for (let n = 0; n < 180 && !run.state.ended; n++) {
    const p = run.peek(),
      id = p.slot.id;
    const client = new Session(run.pack());
    assert.equal(client.view().event.id, id);
    const idx =
      id === 'mode'
        ? 1
        : id === 'plan'
          ? p.options.findIndex((x) => x.option.f.next === 'letters')
          : id === 'letters'
            ? p.options.findIndex((x) => x.option.f.chapter === '青山')
            : 0;
    if (p.slot.choose) run.choose(idx);
    client.advance(run.count, p.slot.choose ? idx : undefined);
    run.commit();
    assert.deepEqual(client.save(), run.pack());
    if (id === 'letterReplySeal') {
      received = true;
      break;
    }
  }
  assert.ok(received);
  assert.equal(run.state.letters.ends.青山.art, '踏苔回风步');
  assert.deepEqual(Life.restore(run.pack()).state, run.state);
});
test('进阶门槛生效，低阶转感知，高阶可以提升灵魂', () => {
  for (const rank of [2, 3, 7, 11]) {
    const s = actor();
    s.rank = rank;
    play(s, letters(s, 1), '一车没有影子', 0);
    play(s, deliver(s, 1), 0);
    assert.equal(s.soul, rank >= 3 ? 1 : 0);
    assert.equal(s.sense, rank >= 3 ? 0 : 2);
  }
  const s = actor('丹道');
  s.pill = 0;
  play(s, letters(s, 1), '苦味', 0);
  play(s, deliver(s, 1), 0);
  assert.equal(s.pill, 0);
  assert.equal(s.sense, 2);
});
test('完整人生中三次赴约，凭身法救人，终章后仍能继续修行', () => {
  const r = new Life(0);
  let final = false;
  while (!r.state.ended && r.count < 200) {
    const p = r.peek(),
      id = p.slot.id;
    if (p.slot.choose) {
      const ix = p.options.findIndex(({ option: o }) =>
        id === 'plan'
          ? o.f.next === 'letters'
          : id === 'letters'
            ? o.f.finale || o.f.post || ['青山', '中州', '兽域'].includes(o.f.chapter)
            : id === 'postBridge'
              ? o.label.includes('踏过断桥')
              : false,
      );
      r.choose(ix >= 0 ? ix : id === 'mode' || id === 'difficulty' ? 1 : 0);
    }
    r.commit();
    if (id === 'letterFinal') {
      final = true;
      break;
    }
  }
  assert.ok(final);
  assert.ok(r.state.letters.rescued);
  assert.equal(Object.keys(r.state.letters.ends).length, 3);
  assert.ok(r.state.skills.some((x) => x.name === '归鸿双行步'));
  assert.ok(!r.state.ended);
  assert.deepEqual(Life.restore(r.pack()).peek(), r.peek());
});
