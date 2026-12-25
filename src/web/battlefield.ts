import { CanvasRenderer, Container, Graphics } from 'pixi.js';
import { screenPoint, tileSize, type arenaFrame } from '../render/arena.ts';
import type { Battle, CombatAction, EnemyKind } from '../engine/skirmish.ts';

type Frame = ReturnType<typeof arenaFrame>;
type Transition = { before: Battle; action: CombatAction | undefined } | null;

function terrain(frame: Frame) {
  const g = new Graphics();
  const themes: Record<
    string,
    { top: number; bot: number; grid: number; line: number; rock: number; rim: number; hi: number; accent: number }
  > = {
    canyon: { top: 0x8d6445, bot: 0x39272b, grid: 0xe6bb87, line: 0xeec687, rock: 0x493137, rim: 0xdda679, hi: 0x986852, accent: 0xdeaa79 },
    magma: { top: 0x6c241f, bot: 0x2c1118, grid: 0xff9457, line: 0xffa06b, rock: 0x2d2428, rim: 0xff8b4d, hi: 0x4b3b3f, accent: 0xffb15c },
    cloud: { top: 0x2d535f, bot: 0x1a2d38, grid: 0xadf2df, line: 0x9de6d5, rock: 0x364d56, rim: 0xaef2e0, hi: 0x5c7c85, accent: 0xe6fff7 },
    ruins: { top: 0x3f4a39, bot: 0x261f1e, grid: 0xf0c975, line: 0xe6bc67, rock: 0x463c33, rim: 0xf3ca72, hi: 0x73624d, accent: 0xffdf99 },
    starfield: { top: 0x2a1f4a, bot: 0x16122c, grid: 0xcab5ff, line: 0xd0a2ff, rock: 0x2f2547, rim: 0xd8a8ff, hi: 0x564180, accent: 0xffe49e },
    abyss: { top: 0x3b1535, bot: 0x120c21, grid: 0xff7eb3, line: 0xc77dff, rock: 0x271936, rim: 0xff6b9d, hi: 0x4d285c, accent: 0x8ef9f3 },
  };
  const pal = themes[frame.layout] || themes.canyon;
  const lerp = (c1: number, c2: number, t: number) => {
    const r = Math.round(((c1 >> 16) & 255) + (((c2 >> 16) & 255) - ((c1 >> 16) & 255)) * t);
    const gr = Math.round(((c1 >> 8) & 255) + (((c2 >> 8) & 255) - ((c1 >> 8) & 255)) * t);
    const b = Math.round((c1 & 255) + ((c2 & 255) - (c1 & 255)) * t);
    return (r << 16) | (gr << 8) | b;
  };
  for (let i = 0; i < 48; i++) {
    g.rect(0, i * 5, 360, 5).fill(lerp(pal.top, pal.bot, i / 47));
  }
  if (frame.layout === 'magma') {
    for (const [x1, y1, cx, cy, x2, y2] of [
      [12, 230, 120, 150, 220, 235],
      [160, 8, 220, 110, 355, 86],
      [250, 240, 290, 170, 360, 185],
    ]) {
      g.moveTo(x1, y1).quadraticCurveTo(cx, cy, x2, y2).stroke({ color: 0xff6e2b, width: 6, alpha: 0.32 });
      g.moveTo(x1, y1).quadraticCurveTo(cx, cy, x2, y2).stroke({ color: 0xffd06e, width: 2, alpha: 0.55 });
    }
  } else if (frame.layout === 'cloud') {
    for (const [cx, cy, rx, ry] of [[80, 60, 72, 18], [260, 185, 88, 22], [180, 120, 64, 16]]) {
      g.ellipse(cx, cy, rx, ry).fill({ color: 0xe6fff7, alpha: 0.12 });
    }
  } else if (frame.layout === 'starfield' || frame.layout === 'abyss') {
    for (let i = 0; i < 70; i++) {
      g.circle((i * 137) % 360, (i * 61) % 240, i % 4 === 0 ? 1.6 : 0.85).fill({
        color: i % 2 ? pal.accent : pal.rim,
        alpha: 0.35,
      });
    }
  } else if (frame.layout === 'ruins') {
    g.circle(180, 120, 64).stroke({ color: 0xffd166, width: 1.8, alpha: 0.28 });
    g.circle(180, 120, 44).stroke({ color: 0x9ef5df, width: 1.2, alpha: 0.22 });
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
      .fill({ color: pal.grid, alpha: 0.055 })
      .stroke({ color: pal.line, width: 1, alpha: 0.24 });
  }
  for (const rock of frame.rocks) {
    const { x, y } = screenPoint(rock);
    g.ellipse(x + 2, y + 11, 18, 7).fill({ color: 0x0f0b12, alpha: 0.56 });
    g.poly([x - 16, y + 12, x - 11, y - 9, x + 1, y - 17, x + 14, y - 6, x + 16, y + 11, x + 6, y + 15])
      .fill(pal.rock)
      .stroke({ color: pal.rim, width: 1.1 });
    g.poly([x - 11, y - 9, x + 1, y - 17, x + 7, y - 2, x - 5, y + 7]).fill(pal.hi);
    g.moveTo(x - 3, y + 9).lineTo(x + 4, y - 2).stroke({ color: pal.accent, width: 1.4, alpha: 0.72 });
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
  if (kind === 'cloudBoss' || kind === 'swordElder') {
    const s = elite ? 1.12 : 0.95;
    g.ellipse(0, 12 * s, 14 * s, 5 * s).fill({ color: 0x0b161d, alpha: 0.55 });
    if (elite) g.circle(0, 0, 19).stroke({ color: 0xaef7e2, width: 1.6, alpha: 0.72 });
    g.poly([-6 * s, -4 * s, 6 * s, -4 * s, 11 * s, 12 * s, -11 * s, 12 * s])
      .fill(elite ? 0xe6fff7 : 0x5c8b99)
      .stroke({ color: elite ? 0x62d4c2 : 0xbdebe2, width: 1.4 });
    g.circle(0, -8 * s, 5.5 * s).fill(0xffdfc4);
    g.moveTo(-8 * s, 6 * s).lineTo(-18 * s, -12 * s).stroke({ color: 0xbefcf0, width: 2.5 });
    return g;
  }
  if (kind === 'phoenixBoss' || kind === 'ancientSnake' || kind === 'boneGolem') {
    const s = elite ? 1.15 : 0.95;
    g.ellipse(0, 12 * s, 15 * s, 5 * s).fill({ color: 0x160f0d, alpha: 0.58 });
    if (elite) g.circle(0, 0, 19).stroke({ color: 0xffd166, width: 1.7, alpha: 0.75 });
    const body = kind === 'phoenixBoss' ? 0x6c2c91 : kind === 'ancientSnake' ? 0x2b6e57 : 0x736c62;
    const trim = kind === 'phoenixBoss' ? 0xffd166 : kind === 'ancientSnake' ? 0x8ef9a9 : 0xe3dac9;
    if (kind === 'phoenixBoss') {
      g.poly([-6, -2, -20, -14, -14, 4]).fill({ color: 0xffae4d, alpha: 0.85 });
      g.poly([6, -2, 20, -14, 14, 4]).fill({ color: 0xffae4d, alpha: 0.85 });
    }
    g.poly([-8 * s, 10 * s, -9 * s, -5 * s, 0, -13 * s, 9 * s, -5 * s, 8 * s, 10 * s])
      .fill(body)
      .stroke({ color: trim, width: 1.6 });
    for (const x of [-3, 3]) g.circle(x * s, -5 * s, 1.8).fill(0xfff1a8);
    return g;
  }
  if (kind === 'soulBoss' || kind === 'soulGuard' || kind === 'starPuppet') {
    const s = elite ? 1.15 : 0.95;
    g.ellipse(0, 12 * s, 15 * s, 5 * s).fill({ color: 0x0e0a1a, alpha: 0.6 });
    if (elite) g.circle(0, 0, 19).stroke({ color: 0xd0a2ff, width: 1.8, alpha: 0.75 });
    const body = kind === 'starPuppet' ? 0x3b407d : 0x1e182e;
    const trim = kind === 'starPuppet' ? 0xffe08a : 0xc77dff;
    g.poly([-8 * s, 12 * s, -10 * s, -6 * s, 0, -14 * s, 10 * s, -6 * s, 8 * s, 12 * s])
      .fill(body)
      .stroke({ color: trim, width: 1.6 });
    for (const x of [-3, 3]) g.circle(x * s, -5 * s, 1.8).fill(kind === 'starPuppet' ? 0x8ef9f3 : 0xe0aaff);
    return g;
  }
  if (kind === 'demonBoss' || kind === 'bloodDemon' || kind === 'boneDemon') {
    const s = elite ? 1.18 : 0.96;
    g.ellipse(0, 12 * s, 16 * s, 5 * s).fill({ color: 0x0a0410, alpha: 0.64 });
    if (elite) g.circle(0, 0, 20).stroke({ color: 0xff4d88, width: 1.8, alpha: 0.8 });
    const body = kind === 'bloodDemon' ? 0x7a1632 : kind === 'boneDemon' ? 0x453b52 : 0x2b0b29;
    const trim = kind === 'boneDemon' ? 0x8ef9f3 : 0xff6b9d;
    g.poly([-8 * s, 11 * s, -10 * s, -5 * s, 0, -13 * s, 10 * s, -5 * s, 8 * s, 11 * s])
      .fill(body)
      .stroke({ color: trim, width: 1.7 });
    // 魔角
    g.moveTo(-4 * s, -10 * s).lineTo(-10 * s, -20 * s).stroke({ color: trim, width: 2.4 });
    g.moveTo(4 * s, -10 * s).lineTo(10 * s, -20 * s).stroke({ color: trim, width: 2.4 });
    for (const x of [-3, 3]) g.circle(x * s, -5 * s, 1.9).fill(0xffd6e7);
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
      background:
        frame.layout === 'magma' ? 0x2d1419 :
        frame.layout === 'cloud' ? 0x1a2d38 :
        frame.layout === 'ruins' ? 0x261f1e :
        frame.layout === 'starfield' ? 0x16122c :
        frame.layout === 'abyss' ? 0x120c21 : 0x39242a,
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
