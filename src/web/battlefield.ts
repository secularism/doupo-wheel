import { CanvasRenderer, Container, Graphics } from 'pixi.js';
import { screenPoint, tileSize, type arenaFrame } from '../render/arena.ts';
import type { Battle, CombatAction, EnemyKind } from '../engine/skirmish.ts';

type Frame = ReturnType<typeof arenaFrame>;
type Transition = { before: Battle; action: CombatAction | undefined } | null;

function terrain(frame: Frame) {
  const g = new Graphics();
  const magma = frame.layout === 'magma';
  for (let i = 0; i < 48; i++) {
    g.rect(0, i * 5, 360, 5).fill({
      color: magma ? (i % 4 === 0 ? 0x6c241f : 0x42181d) : 0xd09558,
      alpha: magma ? 0.85 - i / 140 : 0.62 - i / 95,
    });
  }
  if (magma) {
    // 岩浆裂缝与地底火星
    for (const [x1, y1, cx, cy, x2, y2] of [
      [12, 230, 120, 150, 220, 235],
      [160, 8, 220, 110, 355, 86],
      [250, 240, 290, 170, 360, 185],
    ]) {
      g.moveTo(x1, y1).quadraticCurveTo(cx, cy, x2, y2).stroke({ color: 0xff6e2b, width: 6, alpha: 0.32 });
      g.moveTo(x1, y1).quadraticCurveTo(cx, cy, x2, y2).stroke({ color: 0xffd06e, width: 2, alpha: 0.55 });
    }
    for (let i = 0; i < 60; i++) {
      g.circle((i * 137) % 360, (i * 61) % 240, 0.8 + (i % 3) * 0.5).fill({
        color: i % 2 ? 0xffae4d : 0xff5a2b,
        alpha: 0.25,
      });
    }
  } else {
    for (let i = 0; i < 140; i++) {
      g.ellipse((i * 173) % 363, (i * 59) % 241, 1 + (i % 5), 0.8).fill({
        color: i % 2 ? 0xffda99 : 0x431a19,
        alpha: 0.22,
      });
    }
  }
  for (const { x, y } of frame.cells) {
    g.roundRect(x * tileSize + 1, y * tileSize + 1, 38, 38, 4)
      .fill({ color: magma ? 0xff9457 : 0xe6bb87, alpha: magma ? 0.05 : 0.055 })
      .stroke({ color: magma ? 0xffa06b : 0xeec687, width: 1, alpha: 0.24 });
  }
  for (const rock of frame.rocks) {
    const { x, y } = screenPoint(rock);
    g.ellipse(x + 2, y + 11, 18, 7).fill({ color: 0x160c11, alpha: 0.62 });
    if (magma) {
      g.poly([x - 16, y + 12, x - 11, y - 10, x, y - 17, x + 13, y - 8, x + 16, y + 11, x + 6, y + 15])
        .fill(0x2d2428)
        .stroke({ color: 0xff8b4d, width: 1.1 });
      g.poly([x - 10, y - 9, x, y - 17, x + 7, y - 3, x - 4, y + 6]).fill(0x4b3b3f);
      g.moveTo(x - 3, y + 9).lineTo(x + 4, y - 2).stroke({ color: 0xffb15c, width: 1.5, alpha: 0.8 });
    } else {
      g.poly([x - 17, y + 12, x - 11, y - 8, x + 2, y - 17, x + 15, y - 4, x + 17, y + 11, x + 7, y + 15])
        .fill(0x493137)
        .stroke({ color: 0xdda679, width: 1 });
      g.poly([x - 17, y + 12, x - 11, y - 8, x + 2, y - 17, x + 6, y - 1, x - 5, y + 8]).fill(0x986852);
      g.poly([x - 11, y - 8, x + 2, y - 17, x + 6, y - 1]).fill(0xdeaa79);
      g.poly([x + 6, y - 1, x + 15, y - 4, x + 17, y + 11, x + 7, y + 15]).fill(0x684341);
    }
  }
  g.poly([4, 125, 15, 114, 15, 121, 29, 121, 29, 129, 15, 129, 15, 136]).fill(0xb9efd2);
  return g;
}

function fighter() {
  const g = new Graphics();
  g.ellipse(0, 13, 15, 5).fill({ color: 0x170f1b, alpha: 0.5 });
  g.poly([-5, -5, 5, -5, 12, 13, -10, 13]).fill(0x28616c).stroke({ color: 0xa8efda, width: 1.3 });
  g.poly([-4, -4, 4, -4, 0, 11, -7, 12]).fill(0x98eddb);
  g.circle(0, -8, 6).fill(0xffdab1);
  g.circle(-2, -16, 3).fill(0x1a2331);
  g.moveTo(-7, -7).quadraticCurveTo(-5, -22, 7, -11).lineTo(-7, -7).fill(0x1a2331);
  g.moveTo(5, 8).lineTo(17, -10).stroke({ color: 0xffedbc, width: 2.5 });
  g.moveTo(4, 2).lineTo(12, 7).stroke({ color: 0xffb04c, width: 3 });
  return g;
}

function enemySprite(kind: EnemyKind, elite: boolean) {
  const g = new Graphics();
  if (kind === 'scorpion') {
    g.ellipse(0, 11, 17, 6).fill({ color: 0x170f1b, alpha: 0.5 });
    for (const d of [-1, 1]) {
      for (const y of [0, 5, 10])
        g.moveTo(5 * d, y - 3)
          .lineTo(12 * d, y)
          .lineTo(16 * d, y + 5)
          .stroke({ color: 0xf7ab60, width: 2 });
      g.moveTo(5 * d, -4).lineTo(14 * d, -9).stroke({ color: 0xe67b39, width: 4 });
      g.poly([d * 9, -14, d * 14, -9, d * 18, -17, d * 19, -7, d * 13, -4])
        .fill(0xed6734)
        .stroke({ color: 0xffcb77, width: 1 });
    }
    g.moveTo(0, 9).bezierCurveTo(20, 29, 23, 5, 12, 4).stroke({ color: 0xfb963e, width: 3 });
    g.ellipse(0, 0, 8, 12).fill(0x9e3727).stroke({ color: 0xffb764, width: 2 });
    for (const y of [0, 4, 8]) g.moveTo(-5, y).lineTo(5, y).stroke({ color: 0xe67838, width: 2 });
    for (const x of [-3, 3]) g.circle(x, -6, 1.8).fill(0xffed99);
    return g;
  }
  const scale = kind === 'flameBeast' || elite ? 1.15 : 0.92;
  g.ellipse(0, 12 * scale, 15 * scale, 5 * scale).fill({ color: 0x12090e, alpha: 0.58 });
  if (elite) {
    g.circle(0, 0, 19).stroke({ color: 0xffd166, width: 1.5, alpha: 0.65 });
  }
  // 尾巴与双臂
  g.moveTo(4 * scale, 8 * scale)
    .quadraticCurveTo(18 * scale, 14 * scale, 17 * scale, -2 * scale)
    .stroke({ color: elite ? 0xff7b29 : 0xd94b2b, width: 3.5 });
  for (const d of [-1, 1]) {
    g.moveTo(6 * d * scale, -2 * scale)
      .lineTo(13 * d * scale, 5 * scale)
      .stroke({ color: elite ? 0xffb85c : 0xe97043, width: 3 });
  }
  // 身躯与鳞甲
  g.poly([
    -7 * scale, 10 * scale,
    -9 * scale, -4 * scale,
    0, -13 * scale,
    9 * scale, -4 * scale,
    7 * scale, 10 * scale,
  ])
    .fill(elite ? 0x8f1d21 : 0xb33827)
    .stroke({ color: elite ? 0xffd580 : 0xff9b54, width: 1.6 });
  // 火焰冠饰
  g.poly([-5 * scale, -10 * scale, -2 * scale, -19 * scale, 1 * scale, -12 * scale, 4 * scale, -18 * scale, 6 * scale, -10 * scale]).fill(
    elite ? 0xffc857 : 0xff7b36,
  );
  // 双眼
  for (const x of [-3.2, 3.2]) g.circle(x * scale, -5 * scale, 1.8).fill(0xfff1a8);
  return g;
}

function drawMiniBar(vfx: Graphics, x: number, y: number, hp: number, max: number, elite: boolean) {
  const w = elite ? 32 : 26;
  const h = 4;
  const left = x - w / 2;
  const top = y - (elite ? 24 : 20);
  const ratio = Math.max(0, Math.min(1, hp / Math.max(1, max)));
  vfx.rect(left, top, w, h).fill({ color: 0x110b10, alpha: 0.78 });
  vfx.rect(left + 0.5, top + 0.5, (w - 1) * ratio, h - 1).fill(elite ? 0xffcb5c : 0xff6b4a);
}

function drawVfx(
  vfx: Graphics,
  frame: Frame,
  battle: Battle,
  previous: Battle | null,
  action: CombatAction | undefined,
  heroPos: { x: number; y: number },
  enemyPositions: { id: string; x: number; y: number; hp: number; max: number; elite: boolean; phase: string }[],
  t: number,
  pulse: number,
) {
  vfx.clear();
  for (const e of enemyPositions) {
    if (frame.enemies.length > 1) drawMiniBar(vfx, e.x, e.y, e.hp, e.max, e.elite);
    if (e.phase === 'windup') {
      vfx
        .circle(e.x, e.y, 18 + pulse * 4)
        .stroke({ color: 0xff9b4a, width: 2, alpha: 0.45 + 0.35 * pulse });
    }
  }
  if (battle.hero.shield) {
    vfx
      .circle(heroPos.x, heroPos.y, 20)
      .fill({ color: 0xffd166, alpha: 0.14 })
      .stroke({ color: 0xffe48f, width: 2, alpha: 0.75 });
  }
  if (!previous || t >= 1) return;
  const target = enemyPositions[0];
  if (action === 'attack' && target) {
    const angle = Math.atan2(target.y - heroPos.y, target.x - heroPos.x);
    vfx
      .arc(heroPos.x, heroPos.y, 26 + t * 8, angle - 0.9, angle + 0.9)
      .stroke({ color: 0xffe9a6, width: 4 * (1 - t) + 1, alpha: pulse });
  } else if (action === 'skill' && target) {
    vfx
      .moveTo(heroPos.x, heroPos.y)
      .lineTo(target.x, target.y)
      .stroke({ color: 0x7be9f5, width: 8 * pulse, alpha: pulse * 0.9 });
    vfx
      .circle(target.x, target.y, 12 + t * 22)
      .stroke({ color: 0xffdfa0, width: 2.5 * (1 - t), alpha: pulse });
  } else if (action === 'flame' && target) {
    vfx
      .circle(target.x, target.y, 14 + t * 38)
      .fill({ color: 0x52e5c7, alpha: 0.28 * pulse })
      .stroke({ color: 0xff9e3d, width: 3.5 * (1 - t), alpha: pulse });
    vfx
      .circle(target.x, target.y, 8 + t * 24)
      .stroke({ color: 0xd07aff, width: 3 * (1 - t), alpha: pulse });
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      vfx
        .circle(target.x + dx * tileSize, target.y + dy * tileSize, 10 + t * 14)
        .fill({ color: 0xff7b29, alpha: 0.26 * pulse });
    }
  } else if (action === 'guard') {
    vfx
      .circle(heroPos.x, heroPos.y, 16 + t * 16)
      .stroke({ color: 0xffe28a, width: 3 * (1 - t), alpha: pulse });
  } else if (action === 'dodge') {
    const from = screenPoint(previous.hero);
    for (let i = 1; i <= 2; i++) {
      const k = i / 3;
      vfx
        .circle(heroPos.x + (from.x - heroPos.x) * k, heroPos.y + (from.y - heroPos.y) * k, 10 - i * 2)
        .fill({ color: 0x98eddb, alpha: 0.35 * pulse * (1 - k) });
    }
  } else if (action === 'rest') {
    vfx
      .circle(heroPos.x, heroPos.y, 12 + t * 18)
      .stroke({ color: 0xffdf99, width: 2.5 * (1 - t), alpha: pulse * 0.85 });
  }
  if (previous.hero.hp > battle.hero.hp) {
    vfx.circle(heroPos.x, heroPos.y, 16 + t * 12).fill({ color: 0xff7854, alpha: 0.35 * pulse });
  }
}

// SVG 负责预警和飘字。只有首帧成功才替换后备图。
export function mountBattlefield(
  board: HTMLElement,
  frame: Frame,
  battle: Battle,
  transition: Transition,
) {
  const canvas = document.createElement('canvas');
  if (!canvas.getContext('2d')) return () => {};
  const renderer = new CanvasRenderer();
  const stage = new Container();
  let active = true;
  let ready = false;
  let raf = 0;
  const release = () => {
    cancelAnimationFrame(raf);
    canvas.remove();
    board.classList.remove('pixi-ready');
    stage.destroy({ children: true });
    if (ready) renderer.destroy(true);
  };
  async function init() {
    await renderer.init({
      canvas,
      width: 360,
      height: 240,
      resolution: 2,
      background: frame.layout === 'magma' ? 0x2d1419 : 0x39242a,
      antialias: true,
    });
    ready = true;
    if (!active) {
      release();
      return;
    }
    const hero = fighter();
    const sprites = frame.enemies.map((e) => ({
      data: e,
      sprite: enemySprite(e.kind, e.elite),
    }));
    const vfx = new Graphics();
    stage.addChild(terrain(frame), hero, ...sprites.map((s) => s.sprite), vfx);
    const previous =
      transition &&
      transition.before.tick + 1 === battle.tick &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
        ? transition.before
        : null;
    const prevEnemyMap = new Map(
      (previous?.enemies || (previous ? [{ ...previous.enemy, id: 'primary' }] : [])).map((e) => [e.id, e]),
    );
    const start = performance.now();
    function draw(now: number) {
      if (!active) return;
      const t = previous ? Math.min(1, Math.max(0, (now - start) / 280)) : 1;
      const pulse = Math.sin(t * Math.PI);
      const heroTo = screenPoint(frame.hero);
      const heroFrom = previous ? screenPoint(previous.hero) : heroTo;
      const hx = heroTo.x + (heroFrom.x - heroTo.x) * (1 - t) ** 2;
      const hy = heroTo.y + (heroFrom.y - heroTo.y) * (1 - t) ** 2;
      hero.position.set(hx, hy);
      hero.alpha = previous && previous.hero.hp > battle.hero.hp ? 1 - 0.55 * pulse : 1;
      hero.rotation = transition?.action === 'attack' ? -0.4 * pulse : 0;
      if (transition?.action === 'dodge') {
        hero.x -= 10 * pulse;
        hero.alpha = 1 - 0.8 * pulse;
      }
      const enemyPositions = sprites.map(({ data, sprite }) => {
        const to = screenPoint(data);
        const prevUnit = prevEnemyMap.get(data.id);
        const from = prevUnit ? screenPoint(prevUnit) : to;
        const hurt = Boolean(prevUnit && prevUnit.hp > data.hp);
        const shake = hurt ? Math.sin(t * 28) * 3 * (1 - t) : 0;
        const ex = to.x + (from.x - to.x) * (1 - t) ** 2 + shake;
        const ey = to.y + (from.y - to.y) * (1 - t) ** 2;
        sprite.position.set(ex, ey);
        sprite.alpha = hurt ? 1 - 0.55 * pulse : 1;
        return {
          id: data.id,
          x: ex,
          y: ey,
          hp: data.hp,
          max: data.max,
          elite: data.elite,
          phase: data.phase,
        };
      });
      drawVfx(vfx, frame, battle, previous, transition?.action, { x: hero.x, y: hero.y }, enemyPositions, t, pulse);
      renderer.render(stage);
      if (t < 1) raf = requestAnimationFrame(draw);
    }
    draw(start);
    canvas.setAttribute('aria-hidden', 'true');
    board.prepend(canvas);
    board.classList.add('pixi-ready');
  }
  init().catch(() => {
    if (active) {
      active = false;
      release();
    }
  });
  return () => {
    if (!active) return;
    active = false;
    if (ready) release();
  };
}
