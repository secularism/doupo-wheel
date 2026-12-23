import { CanvasRenderer, Container, Graphics } from 'pixi.js';
import { obstacles } from '../engine/routes.js';
import { xy } from './terrain.ts';

// 棋格移动才重绘。静态地图无需常驻的帧循环或独立 WebGL 上下文。
export async function createValley() {
  const canvas = document.createElement('canvas');
  if (!canvas.getContext('2d')) throw new Error('Canvas 2D unavailable');
  const renderer = new CanvasRenderer();
  await renderer.init({
    canvas,
    width: 360,
    height: 260,
    resolution: 2,
    background: 0x233f3e,
    antialias: true,
  });
  const stage = new Container();
  const land = new Graphics();
  for (let i = 0; i < 52; i++)
    land.rect(0, i * 5, 360, 5).fill({ color: 0x729275, alpha: 0.53 - i / 105 });
  for (let i = 0; i < 50; i++) {
    const x = (i * 173) % 361,
      y = (i * 71) % 261;
    land.ellipse(x, y, 10 + (i % 7) * 4, 4 + (i % 8)).fill({ color: 0x97ac79, alpha: 0.07 });
  }
  for (const [width, color] of [
    [25, 0x335451],
    [21, 0x83a792],
    [17, 0x2b6670],
    [11, 0x367783],
  ]) {
    land
      .moveTo(242, -15)
      .quadraticCurveTo(170, 60, 222, 130)
      .quadraticCurveTo(274, 200, 125, 274)
      .stroke({ width, color });
  }
  for (let i = 0; i < 45; i++) {
    const [x, y] = xy(i);
    if (obstacles.has(i)) {
      land.ellipse(x, y + 13, 22, 6).fill({ color: 0x102e31, alpha: 0.42 });
      land
        .poly([x - 21, y + 15, x - 6, y - 22, x + 3, y - 9, x + 8, y - 14, x + 22, y + 15])
        .fill(0x213938);
      land.poly([x - 21, y + 15, x - 6, y - 22, x - 3, y + 5]).fill(0x526b5c);
      land
        .poly([
          x - 14,
          y - 3,
          x - 6,
          y - 22,
          x + 3,
          y - 9,
          x + 8,
          y - 14,
          x + 14,
          y - 2,
          x + 7,
          y - 7,
          x + 2,
          y - 2,
          x - 5,
          y - 12,
        ])
        .fill(0xc2d4bd);
      for (const dx of [9, 15]) {
        const u = x + dx,
          v = y + dx / 2;
        land
          .poly([u, v - 14, u - 6, v, u - 3, v, u - 8, v + 7, u + 8, v + 7, u + 3, v, u + 6, v])
          .fill(0x12312e);
        land.poly([u, v - 14, u - 6, v, u, v - 4]).fill(0x729276);
      }
    } else land.circle(x, y, 1.7).fill({ color: 0xf1e0ad, alpha: 0.5 });
  }
  for (let i = 0; i < 9; i++)
    land
      .moveTo(197 + i * 5, 139 - i * 3)
      .lineTo(204 + i * 5, 151 - i * 3)
      .stroke({ color: 0xc89f68, width: 4 });
  const trail = new Graphics();
  stage.addChild(land, trail);
  function draw(path: number[], current: number, here: boolean) {
    trail.clear();
    for (let i = 1; i < path.length; i++) {
      const [x, y] = xy(path[i - 1]),
        [u, v] = xy(path[i]);
      for (let n = 0; n < 6; n++)
        trail.circle(x + ((u - x) * n) / 6, y + ((v - y) * n) / 6, 1.65).fill(0xf8db90);
    }
    if (!here) {
      const [x, y] = xy(current);
      trail.ellipse(x, y + 10, 10, 4).fill({ color: 0x091c20, alpha: 0.55 });
      trail.circle(x, y, 14).stroke({ color: 0xffdd92, width: 1 });
      trail.poly([x - 4, y - 4, x + 4, y - 4, x + 8, y + 9, x - 8, y + 9]).fill(0xd99042);
      trail.poly([x - 2, y - 3, x + 3, y - 3, x + 1, y + 8, x - 5, y + 8]).fill(0xffedbb);
      trail.circle(x, y - 6, 4).fill(0xffd3a4);
      trail.poly([x - 10, y - 7, x, y - 13, x + 10, y - 7]).fill(0xffda87);
    }
    renderer.render(stage);
  }
  return {
    canvas: renderer.canvas,
    draw,
    dispose() {
      stage.destroy({ children: true });
      renderer.destroy(true);
    },
  };
}
