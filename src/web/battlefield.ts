import { CanvasRenderer, Container, Graphics } from 'pixi.js';
import { screenPoint, tileSize, type arenaFrame } from '../render/arena.ts';
import type { Battle, CombatAction } from '../engine/skirmish.ts';
type Frame = ReturnType<typeof arenaFrame>;
type Transition = { before: Battle; action: CombatAction } | null;
function canyon(frame: Frame) {
  const g = new Graphics();
  for (let i = 0; i < 48; i++) g.rect(0, i * 5, 360, 5).fill({ color: 0xd09558, alpha: 0.62 - i / 95 });
  for (let i = 0; i < 140; i++)
    g.ellipse((i * 173) % 363, (i * 59) % 241, 1 + (i % 5), 0.8).fill({
      color: i % 2 ? 0xffda99 : 0x431a19,
      alpha: 0.22,
    });
  for (const { x, y } of frame.cells)
    g.roundRect(x * tileSize + 1, y * tileSize + 1, 38, 38, 4)
      .fill({ color: 0xe6bb87, alpha: 0.055 })
      .stroke({ color: 0xeec687, width: 1, alpha: 0.25 });
  for (const rock of frame.rocks) {
    const { x, y } = screenPoint(rock);
    g.ellipse(x + 2, y + 11, 18, 7).fill({ color: 0x231921, alpha: 0.55 });
    g.poly([x - 17, y + 12, x - 11, y - 8, x + 2, y - 17, x + 15, y - 4, x + 17, y + 11, x + 7, y + 15])
      .fill(0x493137)
      .stroke({ color: 0xdda679, width: 1 });
    g.poly([x - 17, y + 12, x - 11, y - 8, x + 2, y - 17, x + 6, y - 1, x - 5, y + 8]).fill(0x986852);
    g.poly([x - 11, y - 8, x + 2, y - 17, x + 6, y - 1]).fill(0xdeaa79);
    g.poly([x + 6, y - 1, x + 15, y - 4, x + 17, y + 11, x + 7, y + 15]).fill(0x684341);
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
function scorpion() {
  const g = new Graphics();
  g.ellipse(0, 11, 17, 6).fill({ color: 0x170f1b, alpha: 0.5 });
  for (const d of [-1, 1]) {
    for (const y of [0, 5, 10])
      g.moveTo(5 * d, y - 3)
        .lineTo(12 * d, y)
        .lineTo(16 * d, y + 5)
        .stroke({ color: 0xf7ab60, width: 2 });
    g.moveTo(5 * d, -4)
      .lineTo(14 * d, -9)
      .stroke({ color: 0xe67b39, width: 4 });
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
  let active = true,
    ready = false,
    raf = 0;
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
      background: 0x39242a,
      antialias: true,
    });
    ready = true;
    if (!active) {
      release();
      return;
    }
    const hero = fighter(),
      enemy = scorpion();
    stage.addChild(canyon(frame), hero, enemy);
    const previous =
      transition &&
      transition.before.tick + 1 === battle.tick &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
        ? transition.before
        : null;
    const start = performance.now();
    function draw(now: number) {
      if (!active) return;
      const t = previous ? Math.min(1, Math.max(0, (now - start) / 280)) : 1;
      const pulse = Math.sin(t * Math.PI);
      for (const key of ['hero', 'enemy'] as const) {
        const unit = key === 'hero' ? hero : enemy;
        const to = screenPoint(frame[key]),
          from = previous ? screenPoint(previous[key]) : to;
        unit.position.set(to.x + (from.x - to.x) * (1 - t) ** 2, to.y + (from.y - to.y) * (1 - t) ** 2);
        if (previous && previous[key].hp > battle[key].hp) unit.alpha = 1 - 0.6 * pulse;
      }
      if (transition?.action === 'attack') hero.rotation = -0.4 * pulse;
      if (transition?.action === 'dodge') {
        hero.x -= 10 * pulse;
        hero.alpha = 1 - 0.8 * pulse;
      }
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
