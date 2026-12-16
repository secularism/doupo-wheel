import test from 'node:test';
import assert from 'node:assert/strict';
import { startSkirmish, skirmishStep, combatActions, arena } from '../src/engine/skirmish.js';
import { desertCombat } from '../src/story/desert-combat.js';
import { initial } from '../src/engine/stats.js';
import { apply } from '../src/engine/effects.js';
import { decode } from '../src/platform/save.js';
import { Life } from '../src/engine/life.js';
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
test('alpha3 saves retain original survey without inserted combat and new Life uses revision45', () => {
  const saved = decode(readFileSync('tests/fixtures/v44.json', 'utf8'));
  assert.equal(saved.run.pack().rulesRevision, 44);
  assert.equal(saved.run.peek().slot.id, 'desertSurvey');
  assert.equal(new Life(1).pack().rulesRevision, 45);
});
