import assert from 'node:assert/strict';
import test from 'node:test';
import { RpgEngine } from '../src/rpg/engine.ts';
import { canStand, MAPS } from '../src/rpg/maps.ts';

test('all three RPG maps have walkable spawns, NPCs, herbs, chests and portals', () => {
  for (const map of Object.values(MAPS)) {
    assert.ok(canStand(map, map.spawnX, map.spawnY, 8), `${map.id} spawn should be walkable`);
    for (const pt of map.portals) {
      assert.ok(MAPS[pt.toMap], `${map.id} portal target exists`);
      assert.ok(canStand(map, pt.x, pt.y, 8), `${map.id} portal ${pt.id} walkable`);
      assert.ok(canStand(MAPS[pt.toMap], pt.toX, pt.toY, 8), `${pt.toMap} portal dest walkable`);
    }
    for (const npc of map.npcs) {
      assert.ok(canStand(map, npc.x, npc.y, 8), `${map.id} npc ${npc.id} walkable`);
    }
    for (const herb of map.herbs) {
      assert.ok(canStand(map, herb.x, herb.y, 6), `${map.id} herb ${herb.id} walkable`);
    }
    for (const c of map.chests) {
      assert.ok(canStand(map, c.x, c.y, 6), `${map.id} chest ${c.id} walkable`);
    }
    for (const e of map.enemies) {
      assert.ok(canStand(map, e.x, e.y, 8), `${map.id} enemy ${e.id} walkable`);
    }
  }
});

test('dialogue, flame unlock, portal transition, combat, breakthrough, alchemy and save roundtrip', () => {
  const eng = new RpgEngine();
  assert.equal(eng.mapId, 'wutan');
  assert.equal(eng.hero.hasFlameSkill, false);

  // Move to Yao Lao and accept quest
  const yaolao = MAPS.wutan.npcs.find((n) => n.id === 'yaolao');
  eng.hero.x = yaolao.x;
  eng.hero.y = yaolao.y + 18;
  assert.equal(eng.interact(), 'dialogue');
  eng.chooseDialogue(eng.dialogue.choices[0]);
  assert.equal(eng.hero.hasFlameSkill, true);
  assert.equal(eng.quest.stage, 'forest_hunt');

  // Test breakthrough when enough EXP
  eng.hero.exp = 100;
  assert.equal(eng.tryBreakthrough(), true);
  assert.equal(eng.hero.realmIndex, 1);

  // Alchemy & shop upgrades
  eng.hero.herbs = 4;
  eng.hero.cores = 3;
  eng.hero.silver = 120;
  assert.equal(eng.craft('huqi').ok, true);
  assert.equal(eng.buyUpgrade('ruler').ok, true);
  assert.equal(eng.hero.weaponLevel, 1);

  // Walk into forest via east portal
  eng.enterMap('forest');
  assert.equal(eng.mapId, 'forest');
  const wolf = eng.enemies.find((e) => e.kind === 'wolf');
  assert.ok(wolf);
  eng.hero.x = wolf.x - 28;
  eng.hero.y = wolf.y;
  eng.hero.qi = eng.hero.maxQi;
  assert.equal(eng.skill1(), true);
  assert.equal(eng.skill2(), true);
  assert.equal(eng.dodge({ moveX: -1, moveY: 0 }), true);
  assert.ok(eng.hero.invulnTimer > 0);
  for (let i = 0; i < 60; i++) eng.step(0.05, { moveX: 0, moveY: 0 });
  assert.ok(wolf.hp < wolf.maxHp, 'enemy should take damage from skills/lotus');

  // Yun Shan Phase 2 transition & victory
  eng.enterMap('yunlan');
  const boss = eng.enemies.find((e) => e.kind === 'yunshan');
  assert.ok(boss);
  eng.hero.realmIndex = 9;
  eng.hero.weaponLevel = 5;
  eng.hero.x = boss.x - 24;
  eng.hero.y = boss.y;
  for (let i = 0; i < 60 && !boss.dead; i++) {
    eng.hero.attackCd = 0;
    eng.hero.qi = eng.hero.maxQi;
    eng.attack();
    eng.step(0.05, { moveX: 0, moveY: 0 });
    if (boss.hp > 0 && boss.hp <= boss.maxHp * 0.5) {
      assert.equal(boss.phase, 2);
    }
  }
  assert.equal(boss.dead, true);
  assert.equal(eng.victory, true);
  assert.equal(eng.quest.stage, 'clear');

  // Save/load roundtrip
  const saved = eng.exportSave();
  const restored = new RpgEngine(saved);
  assert.equal(restored.mapId, 'yunlan');
  assert.equal(restored.hero.realmIndex, 9);
  assert.equal(restored.quest.yunshanDefeated, true);
  assert.equal(restored.hero.hasFlameSkill, true);
});
