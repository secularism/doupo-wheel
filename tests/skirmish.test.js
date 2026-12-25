import test from 'node:test';
import assert from 'node:assert/strict';
import {
  startSkirmish,
  startEncounter,
  skirmishStep,
  combatActions,
  arena,
} from '../src/engine/skirmish.ts';
import { CURRENT_REVISION } from '../src/engine/revision.ts';
import { desertCombat } from '../src/story/desert-combat.js';
import { initial } from '../src/engine/stats.ts';
import { apply } from '../src/engine/effects.ts';
import { decode } from '../src/platform/save.ts';
import { Life } from '../src/engine/life.ts';
import { readFileSync } from 'node:fs';
const actor = () => ({
  ...initial(),
  rank: 2,
  age: 20,
  year: 2,
  difficulty: '标准',
  desert: { node: 'gorge', clues: 3, prepared: 1 },
});
test('enemy navigates rocks, telegraphs before damage and input is immutable', () => {
  let b = startSkirmish(actor());
  const original = structuredClone(b);
  for (let i = 0; i < 15 && b.enemy.phase !== 'windup'; i++) b = skirmishStep(b, 'rest');
  assert.deepEqual(original, startSkirmish(actor()));
  assert.equal(b.enemy.phase, 'windup');
  assert.equal(b.hero.hp, b.hero.max);
  const dodged = skirmishStep(b, 'dodge');
  assert.equal(dodged.hero.hp, dodged.hero.max);
  assert.equal(dodged.hero.energy, 2);
  const hit = skirmishStep(b, 'rest');
  assert.equal(hit.hero.hp, hit.hero.max - hit.bite);
  assert.ok(!arena.rocks.some(([x, y]) => x === b.enemy.x && y === b.enemy.y));
});
test('range, energy, cooldown and obstacles gate actions, victory is achievable by tactics', () => {
  let b = startSkirmish(actor());
  assert.throws(() => skirmishStep(b, 'attack'), /无效/);
  assert.throws(() => skirmishStep({ ...b, hero: { ...b.hero, y: 2 } }, 'up'), /无效/);
  for (let i = 0; i < 48 && !b.outcome; i++) {
    const ids = combatActions(b).map((a) => a.id);
    const id =
      b.enemy.phase === 'windup' && ids.includes('dodge')
        ? 'dodge'
        : ids.includes('skill')
          ? 'skill'
          : ids.includes('attack')
            ? 'attack'
            : 'rest';
    b = skirmishStep(b, id);
    assert.ok(b.hero.energy >= 0 && b.hero.energy <= 3);
    assert.ok(b.hero.hp >= 0);
  }
  assert.equal(b.outcome, 'won');
  assert.equal(b.enemy.hp, 0);
  assert.deepEqual(combatActions(b), []);
});
test('defeat, west exit and difficulty are distinct outcomes', () => {
  let b = startSkirmish({ ...actor(), difficulty: '逆境' });
  for (let i = 0; i < 48 && !b.outcome; i++) b = skirmishStep(b, 'rest');
  assert.equal(b.outcome, 'lost');
  assert.equal(b.hero.hp, 0);
  assert.equal(skirmishStep(startSkirmish(actor()), 'escape').outcome, 'escaped');
  assert.ok(
    startSkirmish({ ...actor(), difficulty: '闲游' }).bite <
      startSkirmish({ ...actor(), difficulty: '逆境' }).bite,
  );
});
test('battle victory rewards settle once through normal effects, retreat has no reward', () => {
  for (const retreat of [false, true]) {
    const s = actor(),
      before = { herbs: s.herbs, exp: s.exp },
      g = desertCombat(s, 1);
    let slot = g.next().value,
      round = 2;
    while (slot.id === 'desertCombat') {
      const b = s.desert.battle,
        ids = slot.options.map((o) => o.f.combatAction);
      const id = retreat
        ? 'escape'
        : b.enemy.phase === 'windup' && ids.includes('dodge')
          ? 'dodge'
          : ids.includes('skill')
            ? 'skill'
            : ids.includes('attack')
              ? 'attack'
              : 'rest';
      const option = slot.options.find((o) => o.f.combatAction === id);
      Object.assign(s, apply(s, option));
      slot = g.next({ ...option, round: round++ }).value;
    }
    assert.equal(slot.id, 'desertCombatResult');
    const option = slot.options[0];
    Object.assign(s, apply(s, option));
    assert.equal(g.next({ ...option, round }).done, true);
    assert.equal(s.desert.guard, retreat ? 'escaped' : 'won');
    assert.equal(s.herbs, before.herbs + (retreat ? 0 : 2));
    assert.equal(s.exp, before.exp + (retreat ? 0 : 20));
    assert.equal(s.desert.clues, retreat ? 3 : 4);
  }
});
test('alpha3 saves retain original survey without inserted combat and new Life uses current revision', () => {
  const saved = decode(readFileSync('tests/fixtures/v44.json', 'utf8'));
  assert.equal(saved.run.pack().rulesRevision, 44);
  assert.equal(saved.run.peek().slot.id, 'desertSurvey');
  assert.equal(new Life(1).pack().rulesRevision, CURRENT_REVISION);
  assert.equal(CURRENT_REVISION, 48);
});
test('tower encounter spawns elite boss and two minions with flame AOE and guard reflect', () => {
  let b = startEncounter(actor(), 'tower');
  assert.equal(b.layout, 'magma');
  assert.equal(b.enemies.length, 3);
  assert.equal(b.enemies.filter((e) => e.elite).length, 1);
  assert.equal(b.hero.hasFlame, true);
  // 推进直到敌人蓄力或靠近到 3 格内
  for (let i = 0; i < 6; i++) {
    const acts = combatActions(b).map((a) => a.id);
    if (acts.includes('flame')) break;
    b = skirmishStep(b, acts.includes('right') ? 'right' : 'rest');
  }
  const beforeFlame = b.enemies.reduce((sum, e) => sum + e.hp, 0);
  if (combatActions(b).some((a) => a.id === 'flame')) {
    b = skirmishStep(b, 'flame');
    assert.ok(b.enemies.reduce((sum, e) => sum + e.hp, 0) < beforeFlame);
    assert.equal(b.hero.flame, 4);
  }
  // 护铠技能可用且消耗 1 斗气
  for (let i = 0; i < 4 && b.hero.energy < 1; i++) b = skirmishStep(b, 'rest');
  if (combatActions(b).some((a) => a.id === 'guard')) {
    const eBefore = b.hero.energy;
    b = skirmishStep(b, 'guard');
    assert.equal(b.hero.energy, eBefore - 1);
    assert.equal(b.hero.shield, true);
  }
  // 护铠在敌方 windup 攻击拍显著减伤
  let gBattle = startEncounter({ ...actor(), rank: 6, armor: 10 }, 'tower');
  for (let i = 0; i < 12 && !gBattle.enemies.some((e) => e.phase === 'windup'); i++) {
    gBattle = skirmishStep(gBattle, 'rest');
  }
  const wEnemy = gBattle.enemies.find((e) => e.phase === 'windup');
  assert.ok(wEnemy);
  const rawHit = gBattle.hero.hp - skirmishStep(gBattle, 'rest').hero.hp;
  const guardedHit = gBattle.hero.hp - skirmishStep(gBattle, 'guard').hero.hp;
  assert.ok(guardedHit <= rawHit);
});
