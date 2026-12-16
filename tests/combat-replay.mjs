import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { decode } from '../src/platform/save.js';
import { Life } from '../src/engine/life.js';
import { Session } from '../src/engine/session.js';
const life = decode(await readFile('dist/demos/desertCombat.json', 'utf8')).run;
for (let i = 0; i < 48 && life.peek().slot.id === 'desertCombat'; i++) {
  const p = life.peek(),
    b = life.state.desert.battle,
    ids = p.options.map((o) => o.option.f.combatAction);
  const id =
    b.enemy.phase === 'windup' && ids.includes('dodge')
      ? 'dodge'
      : ids.includes('skill')
        ? 'skill'
        : ids.includes('attack')
          ? 'attack'
          : 'rest';
  life.choose(ids.indexOf(id));
  life.commit();
  assert.deepEqual(Life.restore(life.pack()).state, life.state);
  const session = new Session(life.pack());
  assert.deepEqual(session.view().actor, life.state);
}
assert.equal(life.state.desert.battle.outcome, 'won');
console.log('Combat every-step Life/Session replay OK');
