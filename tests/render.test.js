import test from 'node:test';
import assert from 'node:assert/strict';
import { arenaFrame, screenPoint, worldPoint } from '../src/render/arena.ts';
import { mesh, palette } from '../src/render/cauldron.ts';
import { startSkirmish } from '../src/engine/skirmish.ts';
import { Session } from '../src/engine/session.ts';
import { decode, revision } from '../src/platform/save.ts';
import { readFileSync } from 'node:fs';

test('2D 与 3D 投影共用同一战场，预警在地图边缘截断', () => {
  const battle = startSkirmish({ rank: 1, power: 0, armor: 0 });
  assert.ok(!arenaFrame(battle).cells.some((c) => c.danger));
  battle.enemy.aim = { x: 0, y: 0 };
  const frame = arenaFrame(battle);
  assert.equal(frame.cells.length, 54);
  assert.equal(frame.cells.filter((c) => c.danger).length, 3);
  assert.deepEqual(screenPoint(frame.hero), { x: 60, y: 140 });
  assert.deepEqual(worldPoint(frame.hero), { x: -3, y: 0, z: 0.5 });
  frame.hero.x = 7;
  assert.equal(battle.hero.x, 1);
});

test('药鼎网格可脱离浏览器生成，所有面都有材质与有限坐标', () => {
  const faces = mesh(),
    colors = palette(false);
  assert.equal(faces.length, 1684);
  assert.notDeepEqual(palette(true).light, colors.light);
  for (const { vertices, material } of faces) {
    assert.ok(colors[material]);
    assert.equal(vertices.length, 4);
    assert.ok(vertices.flat().every(Number.isFinite));
  }
});

test('网页和单局客户端选择一致的历史引擎，拒绝未知版本', () => {
  for (let rev = 40; rev <= 49; rev++) {
    const { run } = decode(readFileSync('tests/fixtures/v' + rev + '.json', 'utf8'));
    assert.equal(revision(run), rev);
    const session = new Session({ ...run.pack(), rulesRevision: rev });
    assert.equal(session.save().rulesRevision, rev);
    assert.deepEqual(session.view().actor, JSON.parse(JSON.stringify(run.state)));
  }
  for (const rulesRevision of [39, 999, '47'])
    assert.throws(() => new Session({ rulesRevision }), /不支持/);
});
