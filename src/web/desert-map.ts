import { CanvasRenderer, Container, Graphics } from 'pixi.js';
import { desertRoadCells, desertRoads } from '../data/desert-atlas.ts';

const MAP_W = 336;
const MAP_H = 264;
const xy = ([x, y]: number[]): [number, number] => [x * 24 + 12, y * 24 + 12];

export interface DesertMapHandle {
  canvas: HTMLCanvasElement;
  draw(previewCells: number[][], walkerCell: number[]): void;
  dispose(): void;
}

// 按需重绘沙漠地形与道路预览，无常驻帧循环。
export async function createDesertMap(): Promise<DesertMapHandle> {
  const canvas = document.createElement('canvas');
  if (!canvas.getContext('2d')) throw new Error('Canvas 2D unavailable');
  const renderer = new CanvasRenderer();
  await renderer.init({
    canvas,
    width: MAP_W,
    height: MAP_H,
    resolution: 2,
    background: 0x65412e,
    antialias: true,
  });
  const stage = new Container();
  const base = new Graphics();

  // 沙漠渐变底色
  for (let i = 0; i < 44; i++) {
    const t = i / 43;
    const r = Math.round(0xd7 + (0x65 - 0xd7) * t);
    const g = Math.round(0xac + (0x41 - 0xac) * t);
    const b = Math.round(0x69 + (0x2e - 0x69) * t);
    base.rect(0, i * 6, MAP_W, 7).fill((r << 16) | (g << 8) | b);
  }

  // 多层沙丘弧线
  base
    .moveTo(-30, 28)
    .quadraticCurveTo(65, 80, 147, 20)
    .quadraticCurveTo(250, -30, 390, 40)
    .stroke({ color: 0xf5d197, width: 22, alpha: 0.3 });
  base
    .moveTo(-20, 102)
    .quadraticCurveTo(50, 45, 161, 112)
    .quadraticCurveTo(275, 175, 390, 110)
    .stroke({ color: 0xf5d197, width: 22, alpha: 0.25 });
  base
    .moveTo(-20, 188)
    .quadraticCurveTo(90, 134, 181, 197)
    .quadraticCurveTo(285, 250, 380, 185)
    .stroke({ color: 0xe6be83, width: 22, alpha: 0.22 });

  // 东北岩壁阴影
  base.poly([246, 0, 266, 65, 314, 85, 336, 70, 336, 0]).fill({ color: 0x543a31, alpha: 0.92 });
  base.poly([252, 0, 272, 54, 304, 68, 336, 52, 336, 0]).fill({ color: 0x725245, alpha: 0.48 });

  // 虚线道路网
  for (const [a, b] of desertRoads) {
    const pts = desertRoadCells(a, b).map(xy);
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i - 1];
      const [x2, y2] = pts[i];
      for (let step = 0; step < 4; step++) {
        const k = step / 4;
        base.circle(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, 1.3).fill({ color: 0xfbe2a0, alpha: 0.55 });
      }
    }
  }

  // 月牙绿洲水域
  base.ellipse(156, 133, 30, 18).fill({ color: 0x2e5b5c, alpha: 0.62 });
  base.ellipse(156, 133, 25, 14).fill(0x457c7b);
  base.ellipse(150, 129, 12, 4.5).fill({ color: 0x8bc9c4, alpha: 0.5 });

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
      trail.stroke({ color: 0xfff2b5, width: 4, alpha: 0.92, cap: 'round', join: 'round' });
      for (const cell of previewCells) {
        const [px, py] = xy(cell);
        trail.circle(px, py, 2.2).fill({ color: 0xfff9db, alpha: 0.9 });
      }
    }
    const [wx, wy] = xy(walkerCell);
    trail.ellipse(wx, wy + 7, 8, 3).fill({ color: 0x23140e, alpha: 0.45 });
    trail.circle(wx, wy, 9).stroke({ color: 0xfff0b2, width: 1.5, alpha: 0.8 });
    trail.poly([wx, wy - 7, wx + 6, wy, wx, wy + 7, wx - 6, wy]).fill(0xfffac8);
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
