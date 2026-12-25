import { CanvasRenderer, Container, Graphics } from 'pixi.js';
import { academyRoadCells, academyRoads } from '../data/academy-atlas.ts';

const MAP_W = 336;
const MAP_H = 264;
const xy = ([x, y]: number[]): [number, number] => [x * 24 + 12, y * 24 + 12];

export interface AcademyMapHandle {
  canvas: HTMLCanvasElement;
  draw(previewCells: number[][], walkerCell: number[]): void;
  dispose(): void;
}

// 按需重绘迦南学院内院与天焚炼气塔，无常驻帧循环。
export async function createAcademyMap(): Promise<AcademyMapHandle> {
  const canvas = document.createElement('canvas');
  if (!canvas.getContext('2d')) throw new Error('Canvas 2D unavailable');
  const renderer = new CanvasRenderer();
  await renderer.init({
    canvas,
    width: MAP_W,
    height: MAP_H,
    resolution: 2,
    background: 0x16242f,
    antialias: true,
  });
  const stage = new Container();
  const base = new Graphics();

  // 青岚山谷渐变底色
  for (let i = 0; i < 44; i++) {
    const t = i / 43;
    const r = Math.round(0x21 + (0x3c - 0x21) * t);
    const g = Math.round(0x3b + (0x24 - 0x3b) * t);
    const b = Math.round(0x46 + (0x2a - 0x46) * t);
    base.rect(0, i * 6, MAP_W, 7).fill((r << 16) | (g << 8) | b);
  }

  // 远山青雾轮廓
  base.poly([0, 96, 48, 38, 118, 72, 194, 24, 266, 62, 336, 30, 336, 120, 0, 120]).fill({
    color: 0x1a3038,
    alpha: 0.72,
  });

  // 塔底暗红岩浆池（右下角）
  base.ellipse(276, 194, 62, 38).fill({ color: 0x7c221b, alpha: 0.6 });
  base.ellipse(276, 194, 46, 26).fill({ color: 0xc94726, alpha: 0.5 });
  base.ellipse(272, 188, 22, 10).fill({ color: 0xffa64d, alpha: 0.35 });

  // 黑曜天焚炼气塔剪影
  base.poly([202, 152, 212, 34, 228, 24, 244, 34, 254, 152]).fill({ color: 0x181c26, alpha: 0.88 });
  base.poly([212, 34, 228, 24, 228, 152, 202, 152]).fill({ color: 0x2b3242, alpha: 0.85 });
  for (const ty of [52, 76, 100, 124]) {
    base.moveTo(206, ty).lineTo(250, ty).stroke({ color: 0xffa654, width: 1.4, alpha: 0.55 });
  }
  // 封印层青光环
  base.ellipse(228, 132, 30, 10).stroke({ color: 0x6ce8c8, width: 2, alpha: 0.7 });

  // 青石古道（虚线）
  for (const [a, b] of academyRoads) {
    const pts = academyRoadCells(a, b).map(xy);
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i - 1];
      const [x2, y2] = pts[i];
      for (let step = 0; step < 4; step++) {
        const k = step / 4;
        base.circle(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, 1.35).fill({
          color: 0xa7dfd8,
          alpha: 0.58,
        });
      }
    }
  }

  const trail = new Graphics();
  stage.addChild(base, trail);

  function draw(previewCells: number[][], walkerCell: number[]) {
    trail.clear();
    if (previewCells.length > 1) {
      const first = xy(previewCells[0]);
      trail.moveTo(first[0], first[1]);
      for (let i = 1; i < previewCells.length; i++) {
        const p = xy(previewCells[i]);
        trail.lineTo(p[0], p[1]);
      }
      trail.stroke({ color: 0xffdf8c, width: 4, alpha: 0.92, cap: 'round', join: 'round' });
      for (const cell of previewCells) {
        const [px, py] = xy(cell);
        trail.circle(px, py, 2.2).fill({ color: 0xfff5d4, alpha: 0.9 });
      }
    }
    const [wx, wy] = xy(walkerCell);
    trail.ellipse(wx, wy + 7, 8, 3).fill({ color: 0x0a131b, alpha: 0.5 });
    trail.circle(wx, wy, 9).stroke({ color: 0x9ef5df, width: 1.5, alpha: 0.85 });
    trail.poly([wx, wy - 7, wx + 6, wy, wx, wy + 7, wx - 6, wy]).fill(0xe4fff6);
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
