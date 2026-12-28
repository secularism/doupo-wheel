import { CanvasSource, Texture } from 'pixi.js';
import type { EnemyKind, NpcKind, PropKind, TileKind } from './types.ts';

export type Palette = Record<string, string>;

export function makePixelCanvas(grid: string[], palette: Palette): HTMLCanvasElement {
  const h = grid.length;
  const w = grid[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++) {
    const row = grid[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (!ch || ch === '.') continue;
      const color = palette[ch];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  return canvas;
}

export function canvasToNearestTexture(canvas: HTMLCanvasElement): Texture {
  const source = new CanvasSource({ resource: canvas, scaleMode: 'nearest' });
  return new Texture({ source });
}

export interface SpriteBank {
  tiles: Record<TileKind, Texture>;
  tileAlt: { water: Texture; cloud: Texture; oasis: Texture; lava: Texture };
  props: Record<PropKind, Texture>;
  herb: Texture;
  chestClosed: Texture;
  chestOpen: Texture;
  hero: [Texture, Texture];
  npcs: Record<NpcKind, Texture>;
  enemies: Record<EnemyKind, [Texture, Texture]>;
  dispose(): void;
}

function makeTileCanvas(kind: TileKind, alt = false): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  const px = (x: number, y: number, w: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };

  if (kind === 'grass' || kind === 'grass2' || kind === 'flower') {
    px(0, 0, 16, 16, '#2d5a3b');
    px(0, 0, 16, 1, '#346644');
    px(2, 3, 2, 1, '#3f784c');
    px(9, 6, 1, 2, '#244b30');
    px(12, 11, 2, 1, '#3f784c');
    px(4, 13, 2, 1, '#244b30');
    if (kind === 'grass2') {
      px(6, 4, 2, 2, '#3d7448');
      px(11, 2, 1, 2, '#4c8c58');
      px(2, 10, 1, 2, '#4c8c58');
    } else if (kind === 'flower') {
      px(5, 6, 3, 3, '#3b7349');
      px(6, 5, 1, 1, '#ffd166');
      px(5, 6, 1, 1, '#fff3b0');
      px(7, 6, 1, 1, '#fff3b0');
      px(6, 7, 1, 1, '#fff3b0');
      px(6, 6, 1, 1, '#ff7b54');
      px(12, 11, 1, 1, '#9bf6ff');
      px(11, 12, 1, 1, '#e0fbfc');
    }
  } else if (kind === 'dirt') {
    px(0, 0, 16, 16, '#8b6844');
    px(2, 2, 3, 2, '#9c7852');
    px(10, 5, 4, 2, '#785738');
    px(4, 11, 3, 2, '#785738');
    px(11, 12, 2, 2, '#a8845c');
    px(1, 7, 2, 1, '#6a4c30');
  } else if (kind === 'cobble') {
    px(0, 0, 16, 16, '#5c6670');
    px(1, 1, 6, 6, '#7a848e');
    px(1, 1, 6, 1, '#919ba6');
    px(8, 1, 7, 6, '#6e7882');
    px(8, 1, 7, 1, '#86909a');
    px(1, 8, 9, 7, '#6f7984');
    px(1, 8, 9, 1, '#87919c');
    px(11, 8, 4, 7, '#7c8690');
    px(11, 8, 4, 1, '#959faa');
  } else if (kind === 'jade') {
    px(0, 0, 16, 16, '#9cb9be');
    px(1, 1, 14, 14, '#c4dcdf');
    px(1, 1, 14, 1, '#dff0f2');
    px(1, 1, 1, 14, '#d3e8eb');
    px(14, 2, 1, 13, '#8ca9ae');
    px(2, 14, 13, 1, '#8ca9ae');
    px(7, 7, 2, 2, '#b0cbd0');
  } else if (kind === 'water') {
    px(0, 0, 16, 16, '#1f5e85');
    if (!alt) {
      px(1, 3, 6, 1, '#4ea8de');
      px(9, 8, 5, 1, '#72efdd');
      px(2, 13, 7, 1, '#4ea8de');
    } else {
      px(4, 5, 6, 1, '#72efdd');
      px(1, 10, 5, 1, '#4ea8de');
      px(10, 13, 5, 1, '#4ea8de');
    }
  } else if (kind === 'cloud') {
    px(0, 0, 16, 16, '#283d59');
    if (!alt) {
      px(0, 2, 16, 7, '#355072');
      px(2, 4, 12, 5, '#46688f');
      px(4, 10, 12, 5, '#304969');
      px(1, 6, 6, 2, '#5c83ad');
    } else {
      px(0, 3, 16, 7, '#375375');
      px(3, 5, 11, 4, '#4a6e96');
      px(0, 11, 13, 4, '#2f4766');
      px(8, 6, 6, 2, '#628bb5');
    }
  } else if (kind === 'bridge') {
    px(0, 0, 16, 16, '#6f4a2e');
    for (let y = 0; y < 16; y += 4) {
      px(0, y, 16, 3, '#9d6b43');
      px(0, y, 16, 1, '#b88254');
      px(3, y + 1, 1, 1, '#583820');
      px(12, y + 1, 1, 1, '#583820');
    }
  } else if (kind === 'wall') {
    px(0, 0, 16, 16, '#39404b');
    px(0, 0, 16, 5, '#596373');
    px(0, 0, 16, 2, '#737f91');
    px(0, 5, 16, 1, '#262b33');
    px(2, 7, 5, 3, '#4c5563');
    px(9, 7, 6, 3, '#454e5c');
    px(0, 11, 8, 4, '#464f5d');
    px(9, 11, 7, 4, '#4f5866');
  } else if (kind === 'redwall') {
    px(0, 0, 16, 16, '#7a2525');
    px(0, 0, 16, 2, '#a33636');
    px(0, 13, 16, 3, '#4c4f57');
    px(7, 2, 2, 11, '#5e1a1a');
    px(0, 7, 16, 1, '#631d1d');
  } else if (kind === 'roof') {
    px(0, 0, 16, 16, '#223142');
    for (let x = 0; x < 16; x += 4) {
      px(x, 0, 3, 16, '#31495e');
      px(x, 0, 1, 16, '#486680');
    }
    px(0, 14, 16, 2, '#d9a441');
    px(0, 12, 16, 2, '#1b2633');
  } else if (kind === 'cliff') {
    px(0, 0, 16, 16, '#363b42');
    px(0, 0, 16, 4, '#565d68');
    px(2, 1, 6, 2, '#6d7582');
    px(0, 4, 16, 1, '#24272c');
    px(1, 6, 5, 8, '#464c56');
    px(7, 7, 8, 7, '#3f454f');
    px(9, 8, 4, 2, '#545b66');
  } else if (kind === 'sand' || kind === 'sand2') {
    px(0, 0, 16, 16, '#d4a66a');
    px(0, 2, 16, 1, '#e0b87d');
    px(2, 7, 5, 1, '#c29055');
    px(9, 11, 5, 1, '#e0b87d');
    if (kind === 'sand2') {
      px(3, 4, 3, 2, '#be8c50');
      px(10, 6, 2, 2, '#e6c38d');
      px(6, 13, 3, 1, '#b5834a');
    }
  } else if (kind === 'oasis') {
    px(0, 0, 16, 16, '#1a7f8a');
    if (!alt) {
      px(2, 4, 5, 1, '#49c5b6');
      px(8, 10, 6, 1, '#80ed99');
    } else {
      px(5, 6, 6, 1, '#80ed99');
      px(1, 12, 5, 1, '#49c5b6');
    }
  } else if (kind === 'sandwall') {
    px(0, 0, 16, 16, '#8f6239');
    px(0, 0, 16, 4, '#b8834d');
    px(0, 4, 16, 1, '#5e3d21');
    px(2, 6, 5, 4, '#a67442');
    px(9, 6, 6, 4, '#9a6a3c');
    px(0, 11, 7, 4, '#99693b');
    px(9, 11, 6, 4, '#a87644');
  } else if (kind === 'obsidian') {
    px(0, 0, 16, 16, '#231e2c');
    px(1, 1, 14, 14, '#322b3d');
    px(1, 1, 14, 1, '#453b54');
    px(1, 1, 1, 14, '#3e354d');
    px(13, 13, 2, 2, '#221c2a');
    px(7, 7, 2, 2, '#4a3d5e');
  } else if (kind === 'lava') {
    px(0, 0, 16, 16, '#8f2414');
    if (!alt) {
      px(1, 3, 7, 3, '#e85d04');
      px(2, 4, 4, 1, '#ffba08');
      px(9, 9, 6, 4, '#f48c06');
      px(10, 10, 3, 2, '#ffd166');
    } else {
      px(4, 2, 6, 3, '#f48c06');
      px(5, 3, 3, 1, '#ffd166');
      px(1, 10, 7, 3, '#e85d04');
      px(2, 11, 4, 1, '#ffba08');
    }
  }
  return c;
}

const HUMAN_BASE_PAL: Palette = {
  o: '#151522',
  s: '#f6d2b0',
  e: '#181828',
  h: '#232336',
  r: '#d94848',
  b: '#1f2838',
  c: '#35495e',
  g: '#ffd166',
  w: '#e8f1f5',
  t: '#49c5b6',
  p: '#9b5de5',
  m: '#6d5440',
  l: '#9fb3c8',
  y: '#f4a261',
};

function makeCharacter(robe: string, trim: string, hair: string, frame: 0 | 1, weapon?: 'ruler' | 'staff' | 'sword' | 'fan' | 'spear'): HTMLCanvasElement {
  const pal: Palette = { ...HUMAN_BASE_PAL, b: robe, c: trim, h: hair };
  const feet0 = ['...oo..oo...', '............'];
  const feet1 = ['..oo....oo..', '............'];
  const grid = [
    '....oooo....',
    '...ohhhho...',
    '..ohhhhhho..',
    '..ohssssh' + (weapon === 'ruler' ? 'r' : 'o'),
    '..osesseso..',
    '...osssso...',
    '..oobccboo..',
    '.obbcggcbbo.',
    '.obbccccbbo.',
    '..obbbbbbo..',
    '..ob.bb.bo..',
    ...(frame === 0 ? feet0 : feet1),
  ];
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(makePixelCanvas(grid, pal), 2, 2);

  if (weapon === 'ruler') {
    ctx.fillStyle = '#14141c';
    ctx.fillRect(11, 2, 3, 10);
    ctx.fillStyle = '#3f4b5c';
    ctx.fillRect(12, 3, 1, 8);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(11, 10, 3, 1);
    ctx.fillStyle = '#e63946';
    ctx.fillRect(frame === 0 ? 1 : 0, 5, 2, 1);
    ctx.fillRect(0, 6, 2, 1);
  } else if (weapon === 'staff') {
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(13, 3, 1, 11);
    ctx.fillStyle = '#72efdd';
    ctx.fillRect(12, 2, 3, 2);
  } else if (weapon === 'sword') {
    ctx.fillStyle = '#e0fbfc';
    ctx.fillRect(13, 3, 1, 9);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(12, 11, 3, 1);
  } else if (weapon === 'fan') {
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(12, 7, 3, 2);
    ctx.fillStyle = '#e63946';
    ctx.fillRect(12, 6, 3, 1);
  } else if (weapon === 'spear') {
    ctx.fillStyle = '#785738';
    ctx.fillRect(13, 3, 1, 11);
    ctx.fillStyle = '#80ed99';
    ctx.fillRect(12, 1, 3, 3);
  }
  return canvas;
}

function makeEnemySprite(kind: EnemyKind, frame: 0 | 1): HTMLCanvasElement {
  if (kind === 'wolf') {
    return makePixelCanvas(
      [
        '................',
        '..o....o........',
        '.oro..oro.......',
        '.orrrrrro..ooo..',
        '.oreooero.orwro.',
        '.orrrrrrrorrrro.',
        '..orrwwwrrrrro..',
        '...orrrrrrrro...',
        frame === 0 ? '...oo.oo.oo.oo..' : '..oo..oo..oo.oo.',
        '................',
        '................',
        '................',
      ],
      { o: '#1e1014', r: '#b23a48', e: '#ffd166', w: '#f4a261' },
    );
  }
  if (kind === 'snake') {
    const sway = frame === 0 ? '' : '.';
    return makePixelCanvas(
      [
        '......oooo......',
        '.....oggggo.....',
        '....ogegggeo....',
        '.....ogrrgo.....',
        '......oggo......',
        (sway + '.....oggggo.....').slice(0, 16),
        '....oggggggo....',
        '...ogggllgggo...',
        '....ogggggggo...',
        '.....oooggggo...',
        '........oooo....',
        '................',
      ],
      { o: '#0e241b', g: '#2d936c', l: '#80ed99', e: '#ffd166', r: '#ff595e' },
    );
  }
  if (kind === 'scorpion') {
    const snap = frame === 0 ? 0 : 1;
    return makePixelCanvas(
      [
        '...........ooo..',
        '..........orrro.',
        '...oo.....o..yo.',
        '..orro...oo..oo.',
        '.orrrr..orrrro..',
        snap ? '..oorrrorrrroo..' : '.oorrrorrrrooo..',
        '...orrrrrrrro...',
        '..oo.oo.oo.oo...',
        '................',
      ],
      { o: '#21100e', r: '#d64531', y: '#ffd166' },
    );
  }
  if (kind === 'snakeman') {
    return makeCharacter('#3f7d58', '#80ed99', '#1b4332', frame, 'spear');
  }
  if (kind === 'lizard') {
    return makePixelCanvas(
      [
        '.....oooo.......',
        '....ofrrfo......',
        '...ofeffefo..o..',
        '..ofrrrrrrrofo..',
        '.ofrrryyrrrro...',
        '..ofrrrrrrro....',
        frame === 0 ? '..oo..oo..oo....' : '...oo..oo..oo...',
        '................',
      ],
      { o: '#220b09', r: '#d00000', f: '#ff6d00', y: '#ffd166', e: '#72efdd' },
    );
  }
  if (kind === 'bandit') {
    return makeCharacter('#2d2238', '#9b5de5', '#15121d', frame, 'sword');
  }
  if (kind === 'disciple') {
    return makeCharacter('#e8f1f5', '#4ea8de', '#263242', frame, 'sword');
  }
  if (kind === 'lion') {
    const c = document.createElement('canvas');
    c.width = 28;
    c.height = 24;
    const ctx = c.getContext('2d')!;
    const px = (x: number, y: number, w: number, h: number, col: string) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    const flap = frame === 0 ? 0 : -2;
    px(1, 5 + flap, 7, 7, '#7b2cbf');
    px(2, 6 + flap, 5, 4, '#c77dff');
    px(20, 5 + flap, 7, 7, '#7b2cbf');
    px(21, 6 + flap, 5, 4, '#c77dff');
    px(6, 7, 16, 12, '#1d1128');
    px(7, 8, 14, 10, '#5a189a');
    px(8, 9, 12, 8, '#9d4edd');
    px(8, 3, 12, 7, '#240046');
    px(9, 4, 10, 5, '#e0aaff');
    px(11, 2, 2, 3, '#ffd166');
    px(15, 2, 2, 3, '#ffd166');
    px(10, 7, 2, 2, '#ffd166');
    px(16, 7, 2, 2, '#ffd166');
    px(13, 5, 2, 2, '#72efdd');
    px(8, 18, 3, frame === 0 ? 5 : 4, '#3c096c');
    px(17, 18, 3, frame === 0 ? 4 : 5, '#3c096c');
    px(12, 18, 4, 3, '#7b2cbf');
    return c;
  }
  if (kind === 'medusa') {
    const c = document.createElement('canvas');
    c.width = 30;
    c.height = 34;
    const ctx = c.getContext('2d')!;
    const px = (x: number, y: number, w: number, h: number, col: string) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    const bob = frame === 0 ? 0 : -1;
    // Coiled crimson-gold serpent tail
    px(5, 23 + bob, 20, 8, '#3b0920');
    px(6, 24 + bob, 18, 6, '#b5179e');
    px(8, 25 + bob, 14, 3, '#ff4d88');
    px(10, 29 + bob, 10, 3, '#7209b7');
    // Royal robe
    px(8, 13 + bob, 14, 12, '#1f0815');
    px(9, 14 + bob, 12, 10, '#c9184a');
    px(12, 14 + bob, 6, 10, '#ffd166');
    // Head + dark crown hair + gold tiara
    px(9, 3 + bob, 12, 10, '#181020');
    px(11, 5 + bob, 8, 7, '#f6d2b0');
    px(12, 7 + bob, 2, 1, '#b5179e');
    px(16, 7 + bob, 2, 1, '#b5179e');
    px(10, 1 + bob, 10, 3, '#ffd166');
    px(14, 0 + bob, 2, 2, '#72efdd');
    // Twin golden-purple energy aura
    px(2, 12 + bob, 5, 6, '#c77dff');
    px(23, 12 + bob, 5, 6, '#c77dff');
    return c;
  }
  if (kind === 'flameboss') {
    const c = document.createElement('canvas');
    c.width = 34;
    c.height = 34;
    const ctx = c.getContext('2d')!;
    const px = (x: number, y: number, w: number, h: number, col: string) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    const flap = frame === 0 ? 0 : -2;
    // Molten flame wings
    px(0, 7 + flap, 9, 11, '#9d0208');
    px(1, 8 + flap, 7, 7, '#ff6d00');
    px(2, 9 + flap, 4, 4, '#ffd166');
    px(25, 7 + flap, 9, 11, '#9d0208');
    px(26, 8 + flap, 7, 7, '#ff6d00');
    px(28, 9 + flap, 4, 4, '#ffd166');
    // Armored body
    px(8, 8, 18, 20, '#240606');
    px(9, 9, 16, 18, '#6a040f');
    px(10, 10, 14, 15, '#d00000');
    px(13, 13, 8, 10, '#ffba08');
    // Horns & fiery eyes
    px(10, 2, 3, 7, '#ffd166');
    px(21, 2, 3, 7, '#ffd166');
    px(12, 11, 3, 2, '#72efdd');
    px(19, 11, 3, 2, '#72efdd');
    // Heavy legs
    px(9, 27, 5, frame === 0 ? 6 : 5, '#370617');
    px(20, 27, 5, frame === 0 ? 5 : 6, '#370617');
    return c;
  }
  // Yun Shan Boss
  const c = document.createElement('canvas');
  c.width = 28;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  const px = (x: number, y: number, w: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };
  const bob = frame === 0 ? 0 : -1;
  px(0, 8 + bob, 8, 9, '#2b9387');
  px(1, 9 + bob, 6, 5, '#72efdd');
  px(20, 8 + bob, 8, 9, '#2b9387');
  px(21, 9 + bob, 6, 5, '#72efdd');
  px(8, 25, 12, 3, '#48cae4');
  px(7, 11 + bob, 14, 15, '#12202b');
  px(8, 12 + bob, 12, 13, '#d9f0f5');
  px(11, 12 + bob, 6, 13, '#3c9fa8');
  px(12, 13 + bob, 4, 2, '#ffd166');
  px(9, 2 + bob, 10, 10, '#12202b');
  px(10, 3 + bob, 8, 8, '#cbd5e1');
  px(10, 6 + bob, 8, 5, '#f6d2b0');
  px(11, 7 + bob, 2, 1, '#12202b');
  px(15, 7 + bob, 2, 1, '#12202b');
  px(11, 1 + bob, 6, 2, '#ffd166');
  px(23, 12 + bob, 2, 13, '#72efdd');
  px(22, 20 + bob, 4, 2, '#ffd166');
  return c;
}

function makePropSprite(kind: PropKind): HTMLCanvasElement {
  const c = document.createElement('canvas');
  let ctx: CanvasRenderingContext2D;
  const px = (x: number, y: number, w: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };
  if (kind === 'pine') {
    c.width = 24;
    c.height = 30;
    ctx = c.getContext('2d')!;
    px(10, 22, 4, 8, '#5a3a22');
    px(11, 22, 2, 7, '#7c5232');
    px(2, 16, 20, 7, '#193b2a');
    px(4, 15, 16, 6, '#24583c');
    px(5, 10, 14, 7, '#1d4731');
    px(6, 9, 12, 5, '#2f6e49');
    px(8, 4, 8, 7, '#225238');
    px(9, 2, 6, 5, '#3e8958');
    px(10, 1, 4, 2, '#57a86f');
    return c;
  }
  if (kind === 'palm') {
    c.width = 24;
    c.height = 30;
    ctx = c.getContext('2d')!;
    px(10, 10, 4, 20, '#8d5b32');
    px(11, 12, 2, 16, '#b37a45');
    px(2, 7, 10, 4, '#2d7d46');
    px(12, 7, 10, 4, '#2d7d46');
    px(4, 4, 16, 5, '#40916c');
    px(7, 2, 10, 4, '#52b788');
    px(9, 9, 2, 2, '#d4a373');
    px(13, 9, 2, 2, '#d4a373');
    return c;
  }
  if (kind === 'cactus') {
    c.width = 16;
    c.height = 22;
    ctx = c.getContext('2d')!;
    px(6, 3, 4, 18, '#2d6a4f');
    px(7, 4, 2, 16, '#52b788');
    px(2, 9, 4, 3, '#2d6a4f');
    px(2, 6, 3, 4, '#40916c');
    px(10, 11, 4, 3, '#2d6a4f');
    px(11, 7, 3, 5, '#40916c');
    px(7, 2, 2, 1, '#ff7b54');
    return c;
  }
  if (kind === 'brazier') {
    c.width = 16;
    c.height = 22;
    ctx = c.getContext('2d')!;
    px(5, 16, 6, 5, '#3b2f2f');
    px(3, 12, 10, 5, '#6c4d3c');
    px(4, 10, 8, 3, '#d9a441');
    px(5, 6, 6, 5, '#ff6d00');
    px(6, 4, 4, 5, '#ffba08');
    px(7, 2, 2, 3, '#fff3b0');
    return c;
  }
  if (kind === 'sealPillar') {
    c.width = 20;
    c.height = 32;
    ctx = c.getContext('2d')!;
    px(2, 26, 16, 6, '#392838');
    px(4, 4, 12, 24, '#563c52');
    px(5, 5, 4, 22, '#7c5675');
    px(8, 8, 4, 14, '#ff6d00');
    px(9, 10, 2, 10, '#ffd166');
    px(3, 2, 14, 4, '#c77dff');
    return c;
  }
  if (kind === 'lantern') {
    c.width = 12;
    c.height = 24;
    ctx = c.getContext('2d')!;
    px(5, 4, 2, 20, '#3a322c');
    px(3, 5, 6, 2, '#3a322c');
    px(2, 7, 8, 7, '#d62828');
    px(3, 8, 6, 5, '#f77f00');
    px(4, 9, 4, 3, '#fcbf49');
    px(4, 14, 4, 1, '#ffd166');
    px(5, 15, 2, 2, '#e63946');
    return c;
  }
  if (kind === 'cauldron') {
    c.width = 24;
    c.height = 24;
    ctx = c.getContext('2d')!;
    px(4, 18, 3, 5, '#242b33');
    px(17, 18, 3, 5, '#242b33');
    px(3, 8, 18, 12, '#1a2026');
    px(4, 9, 16, 10, '#2e6f68');
    px(5, 10, 14, 3, '#49c5b6');
    px(6, 13, 12, 4, '#245752');
    px(5, 6, 14, 3, '#d9a441');
    px(7, 5, 10, 2, '#2ec4b6');
    px(9, 3, 6, 3, '#72efdd');
    px(11, 2, 2, 2, '#ffd166');
    return c;
  }
  if (kind === 'mat') {
    c.width = 24;
    c.height = 18;
    ctx = c.getContext('2d')!;
    px(2, 4, 20, 12, '#6b2737');
    px(3, 5, 18, 10, '#9e384f');
    px(5, 7, 14, 6, '#d9a441');
    px(7, 8, 10, 4, '#b8425c');
    return c;
  }
  if (kind === 'stele') {
    c.width = 18;
    c.height = 26;
    ctx = c.getContext('2d')!;
    px(2, 21, 14, 5, '#3b424c');
    px(4, 4, 10, 18, '#626d7a');
    px(5, 3, 8, 2, '#8b97a6');
    px(5, 5, 8, 15, '#7c8896');
    px(8, 7, 2, 10, '#72efdd');
    px(6, 10, 6, 1, '#ffd166');
    return c;
  }
  if (kind === 'stall') {
    c.width = 28;
    c.height = 22;
    ctx = c.getContext('2d')!;
    px(2, 10, 24, 12, '#5e3c24');
    px(3, 11, 22, 8, '#8a5836');
    px(1, 2, 26, 8, '#9e2a2b');
    px(1, 4, 26, 2, '#e09f3e');
    px(5, 12, 4, 4, '#72efdd');
    px(11, 12, 4, 4, '#ffd166');
    px(17, 12, 4, 4, '#c77dff');
    return c;
  }
  if (kind === 'pillar') {
    c.width = 20;
    c.height = 30;
    ctx = c.getContext('2d')!;
    px(2, 24, 16, 6, '#768d96');
    px(4, 4, 12, 22, '#9eb5bd');
    px(5, 5, 4, 20, '#d5e6eb');
    px(3, 2, 14, 4, '#ffd166');
    px(8, 10, 4, 4, '#4ea8de');
    return c;
  }
  c.width = 20;
  c.height = 18;
  ctx = c.getContext('2d')!;
  px(2, 6, 16, 10, '#2e333a');
  px(3, 4, 14, 11, '#58606b');
  px(5, 5, 8, 5, '#7a8391');
  px(4, 12, 12, 2, '#3d434c');
  return c;
}

function makeHerbSprite(): HTMLCanvasElement {
  return makePixelCanvas(
    [
      '.....gg.....',
      '....glgg....',
      '..gg.gg.gg..',
      '.gllgllgllg.',
      '..gg.gg.gg..',
      '....gttg....',
      '.....gg.....',
      '.....bb.....',
      '....bppb....',
      '.....bb.....',
    ],
    { g: '#2d936c', l: '#80ed99', t: '#ffd166', b: '#4ea8de', p: '#72efdd' },
  );
}

function makeChestSprite(open: boolean): HTMLCanvasElement {
  if (!open) {
    return makePixelCanvas(
      [
        '..oooooooooo..',
        '.obbbbbbbbbbo.',
        'obggggggggggbo',
        'obbbbyyybbbbo.',
        'obbbbyyybbbbo.',
        'obggggggggggbo',
        'obbbbbbbbbbbbo',
        '.oooooooooooo.',
      ],
      { o: '#1f140d', b: '#8d5524', g: '#ffd166', y: '#72efdd' },
    );
  }
  return makePixelCanvas(
    [
      '.oooooooooooo.',
      'obbbbbbbbbbbbo',
      'oddddddddddddo',
      'obggggggggggbo',
      'obbbbbbbbbbbbo',
      '.oooooooooooo.',
    ],
    { o: '#1f140d', b: '#6b4226', g: '#c99738', d: '#241812' },
  );
}

export function createSpriteBank(): SpriteBank {
  const created: Texture[] = [];
  const wrap = (c: HTMLCanvasElement) => {
    const tex = canvasToNearestTexture(c);
    created.push(tex);
    return tex;
  };
  const tileKinds: TileKind[] = [
    'grass', 'grass2', 'flower', 'dirt', 'cobble', 'jade', 'water', 'cloud',
    'bridge', 'wall', 'redwall', 'roof', 'cliff',
    'sand', 'sand2', 'oasis', 'sandwall', 'obsidian', 'lava',
  ];
  const tiles = {} as Record<TileKind, Texture>;
  for (const k of tileKinds) tiles[k] = wrap(makeTileCanvas(k, false));

  const propKinds: PropKind[] = [
    'pine', 'lantern', 'cauldron', 'mat', 'stele', 'stall', 'pillar', 'rock',
    'palm', 'cactus', 'brazier', 'sealPillar',
  ];
  const props = {} as Record<PropKind, Texture>;
  for (const k of propKinds) props[k] = wrap(makePropSprite(k));

  return {
    tiles,
    tileAlt: {
      water: wrap(makeTileCanvas('water', true)),
      cloud: wrap(makeTileCanvas('cloud', true)),
      oasis: wrap(makeTileCanvas('oasis', true)),
      lava: wrap(makeTileCanvas('lava', true)),
    },
    props,
    herb: wrap(makeHerbSprite()),
    chestClosed: wrap(makeChestSprite(false)),
    chestOpen: wrap(makeChestSprite(true)),
    hero: [
      wrap(makeCharacter('#1b263b', '#415a77', '#1a1a2e', 0, 'ruler')),
      wrap(makeCharacter('#1b263b', '#415a77', '#1a1a2e', 1, 'ruler')),
    ],
    npcs: {
      yaolao: wrap(makeCharacter('#e0fbfc', '#49c5b6', '#cbd5e1', 0, 'staff')),
      xuner: wrap(makeCharacter('#a8dadc', '#457b9d', '#2b2d42', 0)),
      yafei: wrap(makeCharacter('#c1121f', '#ffd166', '#231942', 0, 'fan')),
      guard: wrap(makeCharacter('#4a5759', '#d9a441', '#22223b', 0, 'sword')),
      yixian: wrap(makeCharacter('#f4f1de', '#52b788', '#2d3142', 0)),
      haibodong: wrap(makeCharacter('#48cae4', '#e0fbfc', '#edf2f4', 0, 'staff')),
      qinglin: wrap(makeCharacter('#52b788', '#ffd166', '#2d3142', 0)),
      suqian: wrap(makeCharacter('#6c757d', '#ffd166', '#dee2e6', 0, 'staff')),
      ziyan: wrap(makeCharacter('#9b5de5', '#ffd166', '#3c096c', 0)),
    },
    enemies: {
      wolf: [wrap(makeEnemySprite('wolf', 0)), wrap(makeEnemySprite('wolf', 1))],
      snake: [wrap(makeEnemySprite('snake', 0)), wrap(makeEnemySprite('snake', 1))],
      lion: [wrap(makeEnemySprite('lion', 0)), wrap(makeEnemySprite('lion', 1))],
      disciple: [wrap(makeEnemySprite('disciple', 0)), wrap(makeEnemySprite('disciple', 1))],
      yunshan: [wrap(makeEnemySprite('yunshan', 0)), wrap(makeEnemySprite('yunshan', 1))],
      scorpion: [wrap(makeEnemySprite('scorpion', 0)), wrap(makeEnemySprite('scorpion', 1))],
      snakeman: [wrap(makeEnemySprite('snakeman', 0)), wrap(makeEnemySprite('snakeman', 1))],
      medusa: [wrap(makeEnemySprite('medusa', 0)), wrap(makeEnemySprite('medusa', 1))],
      lizard: [wrap(makeEnemySprite('lizard', 0)), wrap(makeEnemySprite('lizard', 1))],
      bandit: [wrap(makeEnemySprite('bandit', 0)), wrap(makeEnemySprite('bandit', 1))],
      flameboss: [wrap(makeEnemySprite('flameboss', 0)), wrap(makeEnemySprite('flameboss', 1))],
    },
    dispose() {
      for (const t of created) t.destroy(true);
    },
  };
}
