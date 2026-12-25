import { samples } from '../src/data/samples.js';
import { Life } from '../src/engine/life.ts';
import { encode, decode } from '../src/platform/save.ts';
import { oldSchool } from './school.js';
import { lineageOf } from '../src/engine/heritage.ts';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
await mkdir('dist/demos', { recursive: true });
const old = oldSchool(),
  ancestry = lineageOf(old.state);
const wanted = new Set(Object.keys(samples));
// 白耳归山和内院天焚塔使用独立种子，不参加通用场景搜索。
wanted.delete('den');
wanted.delete('academySurvey');
wanted.delete('academyCombat');
wanted.delete('jiamaSurvey');
wanted.delete('jiamaCombat');
wanted.delete('beastSurvey');
wanted.delete('beastCombat');
wanted.delete('centralSurvey');
wanted.delete('centralCombat');
wanted.delete('upperSurvey');
wanted.delete('upperCombat');
for (let seed = 0; seed <= 5000 && wanted.size; seed++) {
  const l = seed
    ? new Life(seed, seed % 3 ? '' : '丹心', seed % 2 ? '旧山门' : '')
    : new Life(3, '', old.state.ending, ancestry);
  while (!l.state.ended && wanted.size) {
    const p = l.peek(),
      id = p.slot.id;
    if (wanted.has(id) && (id !== 'council' || p.options.length >= 3)) {
      const book = {
        lives: seed ? 0 : 1,
        points: 0,
        history: seed ? [] : [{ legacy: old.state.ending, text: '商道 · 旧山门', ancestry }],
        marks: [],
        badges: [],
        worlds: [],
      };
      const text = encode(l, book, []);
      assert.deepEqual(decode(text).run.state, l.state);
      await writeFile(`dist/demos/${id}.json`, text);
      console.log(id, seed, l.count, p.slot.title);
      wanted.delete(id);
    }
    if (
      id === 'plan' &&
      seed > 0 &&
      l.state.herbs &&
      l.state.pill &&
      (wanted.has('letters') || wanted.has('letterBrew'))
    ) {
      const copy = Life.restore(l.pack());
      for (const [target, check] of [
        ['plan', (o) => o.f.next === 'letters'],
        ['letters', (o) => o.f.pharmacy],
        ['letterPharmacy', (o) => o.f.recipe],
      ]) {
        const event = copy.peek();
        if (event?.slot.id !== target) break;
        const index = event.options.findIndex((x) => check(x.option));
        if (index < 0) break;
        copy.choose(index);
        copy.commit();
        const name = copy.peek()?.slot.id;
        if (['letters', 'letterBrew'].includes(name) && wanted.has(name)) {
          const text = encode(
            copy,
            { lives: 0, points: 0, history: [], marks: [], badges: [], worlds: [] },
            [],
          );
          assert.deepEqual(decode(text).run.state, copy.state);
          await writeFile('dist/demos/' + name + '.json', text);
          wanted.delete(name);
        }
      }
    }
    if (p.slot.choose)
      l.choose(
        !seed
          ? id === 'mode'
            ? 1
            : 0
          : id === 'mode'
            ? seed % 5
            : id === 'fulfil'
              ? 1
              : id === 'journey'
                ? seed % 2
                : id === 'desertSurvey'
                  ? surveyChoice(l, p)
                  : (seed * 13 + l.count) %
                    p.options.filter((x) => !['letters', 'den', 'academy', 'jiama', 'beastRealm', 'central', 'upperRealm'].includes(x.option.f.next)).length,
      );
    l.commit();
  }
}
assert.equal(wanted.size, 0);
const wild = new Life(2);
while (wild.peek().slot.id !== 'plan') {
  if (wild.peek().slot.choose) wild.choose(0);
  wild.commit();
}
wild.choose(wild.peek().options.findIndex((x) => x.option.f.next === 'den'));
wild.commit();
assert.equal(wild.peek().slot.id, 'den');
const trial = encode(wild, { lives: 0, points: 0, history: [], marks: [], badges: [], worlds: [] }, []);
assert.deepEqual(decode(trial).run.state, wild.state);
await writeFile('dist/demos/den.json', trial);

// 生成迦南内院可探索地图与塔底多敌人精英战试玩存档。
let academyDemo = null;
for (let seed = 1; seed <= 300 && !academyDemo; seed++) {
  const l = new Life(seed);
  while (!l.state.ended && l.count < 160) {
    const p = l.peek();
    if (p.slot.id === 'plan' && p.options.some((o) => o.option.f.next === 'academy')) {
      const idx = p.options.findIndex((o) => o.option.f.next === 'academy');
      l.choose(idx);
      l.commit();
      if (l.peek()?.slot.id === 'academySurvey') {
        academyDemo = l;
        break;
      }
    }
    if (p.slot.choose) {
      const modeIdx = p.options.findIndex((o) => o.option.label.includes('原著同期'));
      l.choose(p.slot.id === 'mode' && modeIdx >= 0 ? modeIdx : 0);
    }
    l.commit();
  }
}
if (!academyDemo) throw new Error('Could not generate academySurvey demo');
const academyText = encode(academyDemo, { lives: 0, points: 0, history: [], marks: [], badges: [], worlds: [] }, []);
assert.deepEqual(decode(academyText).run.state, academyDemo.state);
await writeFile('dist/demos/academySurvey.json', academyText);
console.log('academySurvey', academyDemo.seed, academyDemo.count, academyDemo.peek().slot.title);

const academyFight = Life.restore(academyDemo.pack());
for (const target of ['arena', 'seal', 'magma']) {
  const p = academyFight.peek();
  if (p?.slot.id !== 'academySurvey') break;
  const moveIdx = p.options.findIndex((o) => o.option.f.academyTo === target);
  if (moveIdx < 0) throw new Error('Missing academy route to ' + target);
  academyFight.choose(moveIdx);
  academyFight.commit();
}
const fightPrompt = academyFight.peek();
const startFightIdx = fightPrompt.options.findIndex((o) => o.option.f.startTowerGuard);
if (startFightIdx < 0) throw new Error('Missing startTowerGuard option');
academyFight.choose(startFightIdx);
academyFight.commit();
assert.equal(academyFight.peek().slot.id, 'academyCombat');
const academyCombatText = encode(academyFight, { lives: 0, points: 0, history: [], marks: [], badges: [], worlds: [] }, []);
assert.deepEqual(decode(academyCombatText).run.state, academyFight.state);
await writeFile('dist/demos/academyCombat.json', academyCombatText);
console.log('academyCombat', academyFight.seed, academyFight.count, academyFight.peek().slot.title);

// 生成加玛·云岚圣山地图与云山决战试玩存档。
let jiamaDemo = null;
for (let seed = 1; seed <= 300 && !jiamaDemo; seed++) {
  const l = new Life(seed);
  while (!l.state.ended && l.count < 160) {
    const p = l.peek();
    if (p.slot.id === 'plan' && p.options.some((o) => o.option.f.next === 'jiama')) {
      l.choose(p.options.findIndex((o) => o.option.f.next === 'jiama'));
      l.commit();
      if (l.peek()?.slot.id === 'jiamaSurvey') { jiamaDemo = l; break; }
    }
    if (p.slot.choose) {
      const m = p.options.findIndex((o) => o.option.label.includes('原著同期'));
      l.choose(p.slot.id === 'mode' && m >= 0 ? m : 0);
    }
    l.commit();
  }
}
if (!jiamaDemo) throw new Error('Could not generate jiamaSurvey demo');
const jiamaText = encode(jiamaDemo, { lives: 0, points: 0, history: [], marks: [], badges: [], worlds: [] }, []);
assert.deepEqual(decode(jiamaText).run.state, jiamaDemo.state);
await writeFile('dist/demos/jiamaSurvey.json', jiamaText);
console.log('jiamaSurvey', jiamaDemo.seed, jiamaDemo.count, jiamaDemo.peek().slot.title);

const jiamaFight = Life.restore(jiamaDemo.pack());
for (const target of ['forest', 'summit']) {
  const p = jiamaFight.peek();
  if (p?.slot.id !== 'jiamaSurvey') break;
  const idx = p.options.findIndex((o) => o.option.f.jiamaTo === target);
  if (idx < 0) throw new Error('Missing jiama route to ' + target);
  jiamaFight.choose(idx);
  jiamaFight.commit();
}
jiamaFight.choose(jiamaFight.peek().options.findIndex((o) => o.option.f.startRegionGuard));
jiamaFight.commit();
assert.equal(jiamaFight.peek().slot.id, 'jiamaCombat');
const jiamaCombatText = encode(jiamaFight, { lives: 0, points: 0, history: [], marks: [], badges: [], worlds: [] }, []);
assert.deepEqual(decode(jiamaCombatText).run.state, jiamaFight.state);
await writeFile('dist/demos/jiamaCombat.json', jiamaCombatText);
console.log('jiamaCombat', jiamaFight.seed, jiamaFight.count, jiamaFight.peek().slot.title);

// 生成兽域·龙凰遗迹地图与造化圣殿战试玩存档。
let beastDemo = null;
for (let seed = 1; seed <= 300 && !beastDemo; seed++) {
  const l = new Life(seed);
  while (!l.state.ended && l.count < 160) {
    const p = l.peek();
    if (p.slot.id === 'plan' && p.options.some((o) => o.option.f.next === 'beastRealm')) {
      l.choose(p.options.findIndex((o) => o.option.f.next === 'beastRealm'));
      l.commit();
      if (l.peek()?.slot.id === 'beastSurvey') { beastDemo = l; break; }
    }
    if (p.slot.choose) {
      const m = p.options.findIndex((o) => o.option.label.includes('原著同期'));
      l.choose(p.slot.id === 'mode' && m >= 0 ? m : 0);
    }
    l.commit();
  }
}
if (!beastDemo) throw new Error('Could not generate beastSurvey demo');
const beastText = encode(beastDemo, { lives: 0, points: 0, history: [], marks: [], badges: [], worlds: [] }, []);
assert.deepEqual(decode(beastText).run.state, beastDemo.state);
await writeFile('dist/demos/beastSurvey.json', beastText);
console.log('beastSurvey', beastDemo.seed, beastDemo.count, beastDemo.peek().slot.title);

const beastFight = Life.restore(beastDemo.pack());
for (const target of ['bone', 'sanctum']) {
  const p = beastFight.peek();
  if (p?.slot.id !== 'beastSurvey') break;
  const idx = p.options.findIndex((o) => o.option.f.beastTo === target);
  if (idx < 0) throw new Error('Missing beast route to ' + target);
  beastFight.choose(idx);
  beastFight.commit();
}
beastFight.choose(beastFight.peek().options.findIndex((o) => o.option.f.startRegionGuard));
beastFight.commit();
assert.equal(beastFight.peek().slot.id, 'beastCombat');
const beastCombatText = encode(beastFight, { lives: 0, points: 0, history: [], marks: [], badges: [], worlds: [] }, []);
assert.deepEqual(decode(beastCombatText).run.state, beastFight.state);
await writeFile('dist/demos/beastCombat.json', beastCombatText);
console.log('beastCombat', beastFight.seed, beastFight.count, beastFight.peek().slot.title);

// 生成中州·丹塔星域地图与三千星域伏魔战试玩存档。
let centralDemo = null;
for (let seed = 1; seed <= 300 && !centralDemo; seed++) {
  const l = new Life(seed);
  while (!l.state.ended && l.count < 200) {
    const p = l.peek();
    if (p.slot.id === 'plan' && p.options.some((o) => o.option.f.next === 'central')) {
      l.choose(p.options.findIndex((o) => o.option.f.next === 'central'));
      l.commit();
      if (l.peek()?.slot.id === 'centralSurvey') { centralDemo = l; break; }
    }
    if (p.slot.choose) {
      const m = p.options.findIndex((o) => o.option.label.includes('原著同期'));
      l.choose(p.slot.id === 'mode' && m >= 0 ? m : 0);
    }
    l.commit();
  }
}
if (!centralDemo) throw new Error('Could not generate centralSurvey demo');
const centralText = encode(centralDemo, { lives: 0, points: 0, history: [], marks: [], badges: [], worlds: [] }, []);
assert.deepEqual(decode(centralText).run.state, centralDemo.state);
await writeFile('dist/demos/centralSurvey.json', centralText);
console.log('centralSurvey', centralDemo.seed, centralDemo.count, centralDemo.peek().slot.title);

const centralFight = Life.restore(centralDemo.pack());
for (const target of ['pillGuild', 'starDomain']) {
  const p = centralFight.peek();
  if (p?.slot.id !== 'centralSurvey') break;
  const idx = p.options.findIndex((o) => o.option.f.centralTo === target);
  if (idx < 0) throw new Error('Missing central route to ' + target);
  centralFight.choose(idx);
  centralFight.commit();
}
centralFight.choose(centralFight.peek().options.findIndex((o) => o.option.f.startRegionGuard));
centralFight.commit();
assert.equal(centralFight.peek().slot.id, 'centralCombat');
const centralCombatText = encode(centralFight, { lives: 0, points: 0, history: [], marks: [], badges: [], worlds: [] }, []);
assert.deepEqual(decode(centralCombatText).run.state, centralFight.state);
await writeFile('dist/demos/centralCombat.json', centralCombatText);
console.log('centralCombat', centralFight.seed, centralFight.count, centralFight.peek().slot.title);

// 生成大千世界·大千天域地图与天邪王座决战试玩存档。
let upperDemo = null;
for (let seed = 1; seed <= 400 && !upperDemo; seed++) {
  const l = new Life(seed);
  while (!l.state.ended && l.count < 240) {
    const p = l.peek();
    if (p.slot.id === 'plan' && p.options.some((o) => o.option.f.next === 'upperRealm')) {
      l.choose(p.options.findIndex((o) => o.option.f.next === 'upperRealm'));
      l.commit();
      if (l.peek()?.slot.id === 'upperSurvey') { upperDemo = l; break; }
    }
    if (p.slot.choose) {
      const m = p.options.findIndex((o) => o.option.label.includes('原著同期'));
      l.choose(p.slot.id === 'mode' && m >= 0 ? m : 0);
    }
    l.commit();
  }
}
if (!upperDemo) throw new Error('Could not generate upperSurvey demo');
const upperText = encode(upperDemo, { lives: 0, points: 0, history: [], marks: [], badges: [], worlds: [] }, []);
assert.deepEqual(decode(upperText).run.state, upperDemo.state);
await writeFile('dist/demos/upperSurvey.json', upperText);
console.log('upperSurvey', upperDemo.seed, upperDemo.count, upperDemo.peek().slot.title);

const upperFight = Life.restore(upperDemo.pack());
for (const target of ['greatHall', 'evilThrone']) {
  const p = upperFight.peek();
  if (p?.slot.id !== 'upperSurvey') break;
  const idx = p.options.findIndex((o) => o.option.f.upperTo === target);
  if (idx < 0) throw new Error('Missing upper route to ' + target);
  upperFight.choose(idx);
  upperFight.commit();
}
upperFight.choose(upperFight.peek().options.findIndex((o) => o.option.f.startRegionGuard));
upperFight.commit();
assert.equal(upperFight.peek().slot.id, 'upperCombat');
const upperCombatText = encode(upperFight, { lives: 0, points: 0, history: [], marks: [], badges: [], worlds: [] }, []);
assert.deepEqual(decode(upperCombatText).run.state, upperFight.state);
await writeFile('dist/demos/upperCombat.json', upperCombatText);
console.log('upperCombat', upperFight.seed, upperFight.count, upperFight.peek().slot.title);

function surveyChoice(l, p) {
  const d = l.state.desert;
  const actions = p.options.map((x) => x.option);
  const target = {
    town: 'market',
    market: 'oasis',
    oasis: d.guard ? 'shrine' : 'gorge',
    gorge: 'oasis',
    shrine: 'cave',
  }[d.node];
  const guard = actions.findIndex((o) => o.f.startGuard);
  if (guard >= 0) return guard;
  const local = actions.findIndex(
    (o) => !o.f.desertTo && o.f.set?.desert?.claimed?.length > d.claimed.length,
  );
  if (local >= 0) return local;
  const enter = actions.findIndex((o) => o.f.set?.desert?.stage === 'decision');
  if (enter >= 0) return enter;
  return Math.max(
    0,
    actions.findIndex((o) => o.f.desertTo === target),
  );
}
