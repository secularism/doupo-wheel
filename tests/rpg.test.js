import assert from 'node:assert/strict';
import test from 'node:test';
import { RpgEngine } from '../src/rpg/engine.ts';
import { canStand, MAPS } from '../src/rpg/maps.ts';

test('all five RPG maps have walkable spawns, NPCs, herbs, chests, enemies and portals', () => {
  assert.equal(Object.keys(MAPS).length, 5);
  for (const map of Object.values(MAPS)) {
    assert.ok(canStand(map, map.spawnX, map.spawnY, 8), `${map.id} spawn should be walkable`);
    for (const pt of map.portals) {
      assert.ok(MAPS[pt.toMap], `${map.id} portal target exists`);
      assert.ok(canStand(map, pt.x, pt.y, 8), `${map.id} portal ${pt.id} walkable`);
      assert.ok(canStand(MAPS[pt.toMap], pt.toX, pt.toY, 8), `${pt.toMap} portal dest walkable`);
    }
    for (const npc of map.npcs) assert.ok(canStand(map, npc.x, npc.y, 8), `${map.id} npc ${npc.id} walkable`);
    for (const herb of map.herbs) assert.ok(canStand(map, herb.x, herb.y, 6), `${map.id} herb ${herb.id} walkable`);
    for (const c of map.chests) assert.ok(canStand(map, c.x, c.y, 6), `${map.id} chest ${c.id} walkable`);
    for (const e of map.enemies) assert.ok(canStand(map, e.x, e.y, 8), `${map.id} enemy ${e.id} walkable`);
  }
});

test('5-map progression, shield skill, magnetic loot, flame evolution, fast-travel and v1 save migration', () => {
  const eng = new RpgEngine();
  const sfx = [];
  eng.onSound = (name) => sfx.push(name);

  // Yao Lao quest unlocks flameLevel 1
  const yaolao = MAPS.wutan.npcs.find((n) => n.id === 'yaolao');
  eng.hero.x = yaolao.x;
  eng.hero.y = yaolao.y + 18;
  assert.equal(eng.interact(), 'dialogue');
  eng.chooseDialogue(eng.dialogue.choices[0]);
  assert.equal(eng.hero.hasFlameSkill, true);
  assert.equal(eng.hero.flameLevel, 1);

  // Breakthrough + Alchemy (new huangji) + Flame Art upgrade
  eng.hero.exp = 100;
  assert.equal(eng.tryBreakthrough(), true);
  assert.equal(eng.hero.realmIndex, 1);
  eng.hero.herbs = 8;
  eng.hero.cores = 6;
  eng.hero.silver = 220;
  assert.equal(eng.craft('huangji').ok, true);
  assert.equal(eng.buyUpgrade('flameArt').ok, true);
  assert.equal(eng.hero.skillLevel, 1);

  // Shield skill activation
  eng.hero.qi = eng.hero.maxQi;
  assert.equal(eng.skill3(), true);
  assert.ok(eng.hero.shieldTimer > 0);
  assert.ok(sfx.includes('shield'));

  // Desert vs Medusa -> unlocks 青莲地心火 & flameLevel 2 & academy fast-travel
  eng.hero.realmIndex = 11;
  eng.hero.weaponLevel = 5;
  eng.enterMap('desert');
  const medusa = eng.enemies.find((e) => e.kind === 'medusa');
  assert.ok(medusa);
  eng.hero.x = medusa.x - 24;
  eng.hero.y = medusa.y;
  for (let i = 0; i < 80 && !medusa.dead; i++) {
    eng.hero.attackCd = 0;
    eng.hero.qi = eng.hero.maxQi;
    eng.attack();
    eng.step(0.05, { moveX: 0, moveY: 0 });
  }
  assert.equal(medusa.dead, true);
  assert.equal(eng.hero.flameLevel, 2);
  assert.ok(eng.hero.fires.includes('青莲地心火'));
  assert.ok(eng.loot.length > 0 || eng.hero.silver > 0);
  assert.equal(eng.unlockedMaps.includes('academy'), true);

  // Collect magnetic loot
  for (let i = 0; i < 40; i++) eng.step(0.05, { moveX: 0, moveY: 0 });
  assert.equal(eng.loot.length, 0);

  // Academy vs Flame Boss -> unlocks 陨落心炎 & flameLevel 3 & clear
  assert.equal(eng.fastTravel('academy'), true);
  const fboss = eng.enemies.find((e) => e.kind === 'flameboss');
  assert.ok(fboss);
  eng.hero.x = fboss.x - 24;
  eng.hero.y = fboss.y;
  for (let i = 0; i < 90 && !fboss.dead; i++) {
    eng.hero.attackCd = 0;
    eng.hero.qi = eng.hero.maxQi;
    eng.attack();
    eng.step(0.05, { moveX: 0, moveY: 0 });
  }
  assert.equal(fboss.dead, true);
  assert.equal(eng.hero.flameLevel, 3);
  assert.ok(eng.hero.fires.includes('陨落心炎'));
  assert.equal(eng.quest.stage, 'clear');

  // v2 save roundtrip
  const restored = new RpgEngine(eng.exportSave());
  assert.equal(restored.mapId, 'academy');
  assert.equal(restored.hero.flameLevel, 3);
  assert.equal(restored.quest.flameBossDefeated, true);

  // v1 legacy save migration
  const v1Save = {
    version: 1,
    mapId: 'wutan',
    hero: {
      x: 512, y: 410, dir: 'down', hp: 120, qi: 60, exp: 0, realmIndex: 2,
      silver: 90, herbs: 3, cores: 1, potions: 2, weaponLevel: 1, armorLevel: 1,
      hasFlameSkill: true, kills: 5,
    },
    quest: {
      stage: 'forest_hunt', forestKills: 2, herbsPicked: 1,
      lionDefeated: false, yunshanDefeated: false,
      yixianStage: 'idle', yixianHerbs: 0, openedChests: [], flags: [],
    },
    chapterCleared: false,
  };
  const migrated = new RpgEngine(v1Save);
  assert.equal(migrated.hero.realmIndex, 2);
  assert.equal(migrated.hero.flameLevel, 1);
  assert.deepEqual(migrated.quest.visitedMaps, ['wutan']);
});
