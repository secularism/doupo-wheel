import { CanvasRenderer, Container, Graphics } from 'pixi.js';

export type RegionTheme = 'jiama' | 'beast' | 'central' | 'upper';

const MAP_W = 336;
const MAP_H = 264;
const xy = ([x, y]: number[]): [number, number] => [x * 24 + 12, y * 24 + 12];

export interface RegionMapHandle {
  canvas: HTMLCanvasElement;
  draw(previewCells: number[][], walkerCell: number[]): void;
  dispose(): void;
}

const THEME_PALETTES: Record<
  RegionTheme,
  {
    bgTop: number;
    bgBot: number;
    bgHex: number;
    road: number;
    preview: number;
    walkerRing: number;
    walkerFill: number;
  }
> = {
  jiama: {
    bgTop: 0x203a43,
    bgBot: 0x2c5364,
    bgHex: 0x203a43,
    road: 0xd9f2ec,
    preview: 0xffe49e,
    walkerRing: 0xaef7e2,
    walkerFill: 0xffffff,
  },
  beast: {
    bgTop: 0x1e2c24,
    bgBot: 0x3b2a22,
    bgHex: 0x1e2c24,
    road: 0xe6c88a,
    preview: 0xffd166,
    walkerRing: 0xffcb77,
    walkerFill: 0xfff5cf,
  },
  central: {
    bgTop: 0x1c1b3a,
    bgBot: 0x3d244d,
    bgHex: 0x1c1b3a,
    road: 0xcbb8ff,
    preview: 0xffe08a,
    walkerRing: 0xbef2ff,
    walkerFill: 0xfff8de,
  },
  upper: {
    bgTop: 0x121226,
    bgBot: 0x36132c,
    bgHex: 0x121226,
    road: 0xff9ec7,
    preview: 0x8ef9f3,
    walkerRing: 0xff6b9d,
    walkerFill: 0xfff0f7,
  },
};

function lerpColor(c1: number, c2: number, t: number): number {
  const r = Math.round(((c1 >> 16) & 255) + (((c2 >> 16) & 255) - ((c1 >> 16) & 255)) * t);
  const g = Math.round(((c1 >> 8) & 255) + (((c2 >> 8) & 255) - ((c1 >> 8) & 255)) * t);
  const b = Math.round((c1 & 255) + ((c2 & 255) - (c1 & 255)) * t);
  return (r << 16) | (g << 8) | b;
}

function drawDecor(base: Graphics, theme: RegionTheme) {
  if (theme === 'jiama') {
    // 层峦云海青峰与剑气光环
    base.poly([0, 128, 52, 54, 108, 92, 168, 34, 240, 74, 304, 26, 336, 70, 336, 150, 0, 150]).fill({
      color: 0x1a313a,
      alpha: 0.78,
    });
    base.poly([196, 146, 224, 32, 262, 146]).fill({ color: 0x2f545e, alpha: 0.85 });
    for (const [cx, cy, rx, ry] of [
      [88, 178, 86, 18],
      [252, 198, 92, 22],
      [224, 70, 52, 11],
    ]) {
      base.ellipse(cx, cy, rx, ry).fill({ color: 0xdff6f0, alpha: 0.14 });
    }
    base.circle(264, 185, 36).stroke({ color: 0x9ef5df, width: 1.8, alpha: 0.4 });
  } else if (theme === 'beast') {
    // 远古苍林与龙凰双翼祭坛
    for (let i = 0; i < 8; i++) {
      const tx = 20 + i * 44;
      base.poly([tx, 96, tx + 18, 28 + (i % 3) * 12, tx + 36, 96]).fill({
        color: 0x193126,
        alpha: 0.72,
      });
    }
    base.ellipse(260, 182, 58, 30).fill({ color: 0x6b3a1c, alpha: 0.45 });
    base.ellipse(260, 182, 40, 20).stroke({ color: 0xffc857, width: 2, alpha: 0.65 });
    base.poly([226, 182, 204, 158, 236, 168]).fill({ color: 0xff9f43, alpha: 0.4 });
    base.poly([294, 182, 316, 158, 284, 168]).fill({ color: 0xff9f43, alpha: 0.4 });
  } else if (theme === 'central') {
    // 紫金星河、丹塔高阁与三千星域光轮
    for (let i = 0; i < 54; i++) {
      base.circle((i * 127) % MAP_W, (i * 73) % MAP_H, i % 5 === 0 ? 1.8 : 0.9).fill({
        color: i % 3 === 0 ? 0xffe49e : 0xc4b5ff,
        alpha: 0.52,
      });
    }
    base.poly([202, 168, 214, 48, 228, 30, 242, 48, 254, 168]).fill({ color: 0x261d47, alpha: 0.88 });
    for (const ty of [68, 96, 124, 150]) {
      base.moveTo(208, ty).lineTo(248, ty).stroke({ color: 0xffd166, width: 1.4, alpha: 0.5 });
    }
    base.circle(264, 182, 44).stroke({ color: 0xd0a2ff, width: 2, alpha: 0.65 });
    base.circle(264, 182, 30).stroke({ color: 0xffe08a, width: 1.5, alpha: 0.55 });
  } else {
    // 位面星门、深渊紫电裂隙与天邪王座
    for (let i = 0; i < 48; i++) {
      base.circle((i * 149) % MAP_W, (i * 83) % MAP_H, i % 4 === 0 ? 1.7 : 0.9).fill({
        color: i % 2 ? 0x8ef9f3 : 0xff7eb3,
        alpha: 0.45,
      });
    }
    base.circle(60, 186, 28).stroke({ color: 0xff9e3d, width: 2.5, alpha: 0.55 });
    base.moveTo(220, 24).lineTo(248, 92).lineTo(234, 134).lineTo(276, 206).stroke({
      color: 0xc77dff,
      width: 4,
      alpha: 0.6,
    });
    base.ellipse(270, 190, 52, 26).fill({ color: 0x5f1847, alpha: 0.65 });
    base.ellipse(270, 190, 32, 16).stroke({ color: 0xff4d88, width: 2, alpha: 0.72 });
  }
}

export async function createRegionMap(
  theme: RegionTheme,
  roads: [string, string, ...number[]][],
  roadCells: (from: string, to: string) => [number, number][],
): Promise<RegionMapHandle> {
  const palette = THEME_PALETTES[theme];
  const canvas = document.createElement('canvas');
  if (!canvas.getContext('2d')) throw new Error('Canvas 2D unavailable');
  const renderer = new CanvasRenderer();
  await renderer.init({
    canvas,
    width: MAP_W,
    height: MAP_H,
    resolution: 2,
    background: palette.bgHex,
    antialias: true,
  });
  const stage = new Container();
  const base = new Graphics();

  for (let i = 0; i < 44; i++) {
    base.rect(0, i * 6, MAP_W, 7).fill(lerpColor(palette.bgTop, palette.bgBot, i / 43));
  }
  drawDecor(base, theme);

  for (const [a, b] of roads) {
    const pts = roadCells(a, b).map(xy);
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i - 1];
      const [x2, y2] = pts[i];
      for (let step = 0; step < 4; step++) {
        const k = step / 4;
        base.circle(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, 1.35).fill({
          color: palette.road,
          alpha: 0.56,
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
      trail.stroke({ color: palette.preview, width: 4, alpha: 0.92, cap: 'round', join: 'round' });
      for (const cell of previewCells) {
        const [px, py] = xy(cell);
        trail.circle(px, py, 2.2).fill({ color: 0xffffff, alpha: 0.9 });
      }
    }
    const [wx, wy] = xy(walkerCell);
    trail.ellipse(wx, wy + 7, 8, 3).fill({ color: 0x060a12, alpha: 0.52 });
    trail.circle(wx, wy, 9).stroke({ color: palette.walkerRing, width: 1.6, alpha: 0.88 });
    trail.poly([wx, wy - 7, wx + 6, wy, wx, wy + 7, wx - 6, wy]).fill(palette.walkerFill);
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
