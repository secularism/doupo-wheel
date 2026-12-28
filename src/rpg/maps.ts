import type { MapData, MapId, PropDef, TileKind } from './types.ts';

export const TILE_SIZE = 32;

function createGrid(width: number, height: number, fill: TileKind): { tiles: TileKind[]; solid: boolean[] } {
  return {
    tiles: Array.from({ length: width * height }, () => fill),
    solid: Array.from({ length: width * height }, () => false),
  };
}

function setTile(
  tiles: TileKind[],
  solid: boolean[],
  w: number,
  h: number,
  x: number,
  y: number,
  kind: TileKind,
  isWall = false,
) {
  if (x < 0 || y < 0 || x >= w || y >= h) return;
  const idx = y * w + x;
  tiles[idx] = kind;
  solid[idx] = isWall;
}

function fillRect(
  tiles: TileKind[],
  solid: boolean[],
  w: number,
  h: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  kind: TileKind,
  isWall = false,
) {
  for (let y = y1; y <= y2; y++) {
    for (let x = x1; x <= x2; x++) {
      setTile(tiles, solid, w, h, x, y, kind, isWall);
    }
  }
}

function buildWutan(): MapData {
  const w = 32;
  const h = 24;
  const { tiles, solid } = createGrid(w, h, 'grass');

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hash = (x * 37 + y * 17) % 19;
      if (hash === 0 || hash === 5) setTile(tiles, solid, w, h, x, y, 'grass2');
      else if (hash === 11) setTile(tiles, solid, w, h, x, y, 'flower');
    }
  }

  fillRect(tiles, solid, w, h, 0, 0, w - 1, 1, 'wall', true);
  fillRect(tiles, solid, w, h, 0, h - 1, w - 1, h - 1, 'wall', true);
  fillRect(tiles, solid, w, h, 0, 0, 1, h - 1, 'wall', true);
  fillRect(tiles, solid, w, h, w - 2, 0, w - 1, h - 1, 'wall', true);

  fillRect(tiles, solid, w, h, 10, 8, 21, 15, 'cobble');
  fillRect(tiles, solid, w, h, 14, 5, 17, 23, 'cobble');
  fillRect(tiles, solid, w, h, 6, 11, 31, 13, 'cobble');
  // East gate to forest & South gate to desert
  fillRect(tiles, solid, w, h, 29, 11, 31, 13, 'dirt');
  fillRect(tiles, solid, w, h, 14, 21, 17, 23, 'sand');

  fillRect(tiles, solid, w, h, 11, 2, 20, 4, 'roof', true);
  fillRect(tiles, solid, w, h, 12, 5, 19, 5, 'redwall', true);
  fillRect(tiles, solid, w, h, 14, 5, 17, 5, 'cobble', false);

  fillRect(tiles, solid, w, h, 3, 5, 8, 7, 'roof', true);
  fillRect(tiles, solid, w, h, 3, 8, 8, 8, 'redwall', true);
  fillRect(tiles, solid, w, h, 5, 8, 6, 8, 'cobble', false);
  fillRect(tiles, solid, w, h, 4, 9, 8, 10, 'cobble');

  fillRect(tiles, solid, w, h, 4, 16, 10, 20, 'jade');

  fillRect(tiles, solid, w, h, 22, 16, 28, 21, 'water', true);
  fillRect(tiles, solid, w, h, 23, 18, 27, 19, 'bridge', false);

  fillRect(tiles, solid, w, h, 23, 3, 28, 5, 'roof', true);
  fillRect(tiles, solid, w, h, 23, 6, 28, 6, 'redwall', true);

  const props: PropDef[] = [
    { id: 'wt-lan-1', kind: 'lantern', x: 13.5 * TILE_SIZE, y: 6.2 * TILE_SIZE, solid: false },
    { id: 'wt-lan-2', kind: 'lantern', x: 18.5 * TILE_SIZE, y: 6.2 * TILE_SIZE, solid: false },
    { id: 'wt-lan-3', kind: 'lantern', x: 28.5 * TILE_SIZE, y: 10.6 * TILE_SIZE, solid: false },
    { id: 'wt-lan-4', kind: 'lantern', x: 28.5 * TILE_SIZE, y: 14.3 * TILE_SIZE, solid: false },
    { id: 'wt-lan-5', kind: 'lantern', x: 13.5 * TILE_SIZE, y: 21.5 * TILE_SIZE, solid: false },
    { id: 'wt-lan-6', kind: 'lantern', x: 18.5 * TILE_SIZE, y: 21.5 * TILE_SIZE, solid: false },
    {
      id: 'wt-cauldron',
      kind: 'cauldron',
      x: 19.5 * TILE_SIZE,
      y: 10.0 * TILE_SIZE,
      solid: true,
      interact: 'cauldron',
      label: '炼丹药鼎',
    },
    {
      id: 'wt-mat',
      kind: 'mat',
      x: 7.0 * TILE_SIZE,
      y: 18.0 * TILE_SIZE,
      solid: false,
      interact: 'meditate',
      label: '静心打坐',
    },
    { id: 'wt-stall-1', kind: 'stall', x: 5.5 * TILE_SIZE, y: 9.8 * TILE_SIZE, solid: true },
    { id: 'wt-pine-1', kind: 'pine', x: 3.5 * TILE_SIZE, y: 3.5 * TILE_SIZE, solid: true },
    { id: 'wt-pine-2', kind: 'pine', x: 29.0 * TILE_SIZE, y: 8.5 * TILE_SIZE, solid: true },
    { id: 'wt-pine-3', kind: 'pine', x: 3.2 * TILE_SIZE, y: 14.2 * TILE_SIZE, solid: true },
    { id: 'wt-pine-4', kind: 'pine', x: 11.5 * TILE_SIZE, y: 20.5 * TILE_SIZE, solid: true },
    { id: 'wt-pine-5', kind: 'pine', x: 19.5 * TILE_SIZE, y: 20.5 * TILE_SIZE, solid: true },
    { id: 'wt-stele', kind: 'stele', x: 12.2 * TILE_SIZE, y: 14.4 * TILE_SIZE, solid: true },
  ];

  return {
    id: 'wutan',
    name: '乌坦城',
    subtitle: '萧家坊市 · 安全区',
    width: w,
    height: h,
    tiles,
    solid,
    props,
    portals: [
      {
        id: 'to-forest',
        x: 30.2 * TILE_SIZE,
        y: 12.5 * TILE_SIZE,
        toMap: 'forest',
        toX: 2.8 * TILE_SIZE,
        toY: 14.5 * TILE_SIZE,
        label: '前往魔兽山脉',
      },
      {
        id: 'to-desert',
        x: 16.0 * TILE_SIZE,
        y: 22.3 * TILE_SIZE,
        toMap: 'desert',
        toX: 3.2 * TILE_SIZE,
        toY: 14.5 * TILE_SIZE,
        label: '南下塔戈尔沙漠',
        requireFlag: 'yunshanDefeated',
        lockedHint: '先完成首章击败云山，开启第二章塔戈尔沙漠',
      },
    ],
    npcs: [
      { id: 'yaolao', kind: 'yaolao', name: '药老', title: '药尊者残魂', x: 16.0 * TILE_SIZE, y: 8.8 * TILE_SIZE },
      { id: 'xuner', kind: 'xuner', name: '萧薰儿', title: '古族青梅', x: 13.0 * TILE_SIZE, y: 10.6 * TILE_SIZE },
      { id: 'yafei', kind: 'yafei', name: '雅妃', title: '米特尔拍卖行', x: 7.4 * TILE_SIZE, y: 10.0 * TILE_SIZE },
      { id: 'guard', kind: 'guard', name: '城门守卫', title: '乌坦城防', x: 27.6 * TILE_SIZE, y: 11.4 * TILE_SIZE },
    ],
    herbs: [],
    chests: [
      {
        id: 'wt-chest-1',
        x: 9.0 * TILE_SIZE,
        y: 17.2 * TILE_SIZE,
        silver: 30,
        herbs: 2,
        cores: 0,
        potions: 2,
        exp: 40,
        label: '萧家后院旧箱',
      },
    ],
    enemies: [],
    spawnX: 16.0 * TILE_SIZE,
    spawnY: 12.8 * TILE_SIZE,
    ambient: 'town',
  };
}

function buildForest(): MapData {
  const w = 38;
  const h = 28;
  const { tiles, solid } = createGrid(w, h, 'grass');

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hash = (x * 41 + y * 23) % 17;
      if (hash === 0 || hash === 6 || hash === 12) setTile(tiles, solid, w, h, x, y, 'grass2');
      else if (hash === 9) setTile(tiles, solid, w, h, x, y, 'flower');
    }
  }

  fillRect(tiles, solid, w, h, 0, 0, w - 1, 1, 'cliff', true);
  fillRect(tiles, solid, w, h, 0, h - 1, w - 1, h - 1, 'cliff', true);
  fillRect(tiles, solid, w, h, 0, 0, 1, h - 1, 'cliff', true);
  fillRect(tiles, solid, w, h, w - 2, 0, w - 1, h - 1, 'cliff', true);

  fillRect(tiles, solid, w, h, 0, 13, 14, 15, 'dirt');
  fillRect(tiles, solid, w, h, 12, 8, 15, 22, 'dirt');
  fillRect(tiles, solid, w, h, 12, 13, 28, 15, 'dirt');
  fillRect(tiles, solid, w, h, 22, 6, 25, 16, 'dirt');
  fillRect(tiles, solid, w, h, 25, 5, 34, 8, 'dirt');
  fillRect(tiles, solid, w, h, 17, 3, 29, 9, 'dirt');

  fillRect(tiles, solid, w, h, 18, 10, 19, 26, 'water', true);
  fillRect(tiles, solid, w, h, 18, 13, 19, 15, 'bridge', false);
  fillRect(tiles, solid, w, h, 18, 22, 19, 23, 'bridge', false);
  fillRect(tiles, solid, w, h, 10, 22, 24, 23, 'dirt');

  const props: PropDef[] = [
    { id: 'fr-p1', kind: 'pine', x: 5.5 * TILE_SIZE, y: 5.0 * TILE_SIZE, solid: true },
    { id: 'fr-p2', kind: 'pine', x: 9.0 * TILE_SIZE, y: 6.5 * TILE_SIZE, solid: true },
    { id: 'fr-p3', kind: 'pine', x: 4.5 * TILE_SIZE, y: 10.5 * TILE_SIZE, solid: true },
    { id: 'fr-p4', kind: 'pine', x: 6.5 * TILE_SIZE, y: 19.5 * TILE_SIZE, solid: true },
    { id: 'fr-p5', kind: 'pine', x: 10.2 * TILE_SIZE, y: 18.0 * TILE_SIZE, solid: true },
    { id: 'fr-p6', kind: 'pine', x: 27.5 * TILE_SIZE, y: 18.5 * TILE_SIZE, solid: true },
    { id: 'fr-p7', kind: 'pine', x: 32.0 * TILE_SIZE, y: 15.0 * TILE_SIZE, solid: true },
    { id: 'fr-p8', kind: 'pine', x: 33.5 * TILE_SIZE, y: 21.5 * TILE_SIZE, solid: true },
    { id: 'fr-p9', kind: 'pine', x: 30.5 * TILE_SIZE, y: 11.5 * TILE_SIZE, solid: true },
    { id: 'fr-r1', kind: 'rock', x: 16.0 * TILE_SIZE, y: 4.5 * TILE_SIZE, solid: true },
    { id: 'fr-r2', kind: 'rock', x: 29.8 * TILE_SIZE, y: 4.5 * TILE_SIZE, solid: true },
    { id: 'fr-r3', kind: 'rock', x: 24.5 * TILE_SIZE, y: 20.5 * TILE_SIZE, solid: true },
    { id: 'fr-r4', kind: 'rock', x: 9.5 * TILE_SIZE, y: 9.5 * TILE_SIZE, solid: true },
    { id: 'fr-camp-l', kind: 'lantern', x: 7.5 * TILE_SIZE, y: 12.2 * TILE_SIZE, solid: false },
    {
      id: 'fr-cauldron',
      kind: 'cauldron',
      x: 8.6 * TILE_SIZE,
      y: 11.5 * TILE_SIZE,
      solid: true,
      interact: 'cauldron',
      label: '野营药鼎',
    },
  ];

  return {
    id: 'forest',
    name: '魔兽山脉',
    subtitle: '青山外围 · 紫晶洞窟',
    width: w,
    height: h,
    tiles,
    solid,
    props,
    portals: [
      {
        id: 'to-wutan',
        x: 1.8 * TILE_SIZE,
        y: 14.5 * TILE_SIZE,
        toMap: 'wutan',
        toX: 28.0 * TILE_SIZE,
        toY: 12.5 * TILE_SIZE,
        label: '返回乌坦城',
      },
      {
        id: 'to-yunlan',
        x: 33.8 * TILE_SIZE,
        y: 6.5 * TILE_SIZE,
        toMap: 'yunlan',
        toX: 17.0 * TILE_SIZE,
        toY: 22.8 * TILE_SIZE,
        label: '登云岚圣山',
        requireFlag: 'lionDefeated',
        lockedHint: '先击败北侧洞窟的紫晶幼狮，夺取通行之证',
      },
    ],
    npcs: [
      { id: 'yixian', kind: 'yixian', name: '小医仙', title: '青山采药师', x: 6.8 * TILE_SIZE, y: 11.8 * TILE_SIZE },
    ],
    herbs: [
      { id: 'h1', x: 10.5 * TILE_SIZE, y: 11.2 * TILE_SIZE },
      { id: 'h2', x: 14.2 * TILE_SIZE, y: 7.2 * TILE_SIZE },
      { id: 'h3', x: 11.5 * TILE_SIZE, y: 20.5 * TILE_SIZE },
      { id: 'h4', x: 22.2 * TILE_SIZE, y: 18.8 * TILE_SIZE },
      { id: 'h5', x: 28.5 * TILE_SIZE, y: 14.2 * TILE_SIZE },
      { id: 'h6', x: 20.8 * TILE_SIZE, y: 4.8 * TILE_SIZE },
    ],
    chests: [
      {
        id: 'fr-chest-1',
        x: 13.5 * TILE_SIZE,
        y: 25.0 * TILE_SIZE,
        silver: 45,
        herbs: 2,
        cores: 1,
        potions: 1,
        exp: 60,
        label: '藤蔓古箱',
      },
      {
        id: 'fr-chest-2',
        x: 31.2 * TILE_SIZE,
        y: 19.5 * TILE_SIZE,
        silver: 60,
        herbs: 3,
        cores: 1,
        potions: 2,
        exp: 80,
        label: '山涧暗箱',
      },
      {
        id: 'fr-chest-3',
        x: 27.5 * TILE_SIZE,
        y: 3.8 * TILE_SIZE,
        silver: 90,
        herbs: 3,
        cores: 2,
        potions: 2,
        exp: 120,
        label: '狮王秘宝',
      },
    ],
    enemies: [
      { id: 'w1', kind: 'wolf', name: '赤炎狼', x: 13.8 * TILE_SIZE, y: 14.5 * TILE_SIZE, respawnSec: 22 },
      { id: 'w2', kind: 'wolf', name: '赤炎狼', x: 14.2 * TILE_SIZE, y: 9.8 * TILE_SIZE, respawnSec: 22 },
      { id: 's1', kind: 'snake', name: '青鳞蟒', x: 15.2 * TILE_SIZE, y: 20.5 * TILE_SIZE, respawnSec: 25 },
      { id: 'w3', kind: 'wolf', name: '赤炎狼', x: 23.0 * TILE_SIZE, y: 14.0 * TILE_SIZE, respawnSec: 22 },
      { id: 's2', kind: 'snake', name: '青鳞蟒', x: 26.5 * TILE_SIZE, y: 16.5 * TILE_SIZE, respawnSec: 25 },
      { id: 's3', kind: 'snake', name: '青鳞蟒', x: 23.8 * TILE_SIZE, y: 9.5 * TILE_SIZE, respawnSec: 25 },
      {
        id: 'lion-boss',
        kind: 'lion',
        name: '紫晶幼狮',
        x: 23.5 * TILE_SIZE,
        y: 6.2 * TILE_SIZE,
        elite: true,
        boss: true,
      },
    ],
    spawnX: 3.0 * TILE_SIZE,
    spawnY: 14.5 * TILE_SIZE,
    ambient: 'forest',
  };
}

function buildYunlan(): MapData {
  const w = 34;
  const h = 26;
  const { tiles, solid } = createGrid(w, h, 'cloud');

  for (let i = 0; i < solid.length; i++) solid[i] = true;

  fillRect(tiles, solid, w, h, 11, 19, 22, 24, 'jade', false);
  fillRect(tiles, solid, w, h, 14, 14, 19, 19, 'jade', false);
  fillRect(tiles, solid, w, h, 7, 11, 26, 15, 'jade', false);
  fillRect(tiles, solid, w, h, 8, 2, 25, 11, 'jade', false);

  for (let x = 8; x <= 25; x++) {
    setTile(tiles, solid, w, h, x, 2, 'cobble', false);
    setTile(tiles, solid, w, h, x, 11, 'cobble', false);
  }
  fillRect(tiles, solid, w, h, 14, 3, 19, 10, 'cobble', false);

  const props: PropDef[] = [
    { id: 'yl-st-1', kind: 'stele', x: 10.5 * TILE_SIZE, y: 12.2 * TILE_SIZE, solid: true },
    { id: 'yl-st-2', kind: 'stele', x: 23.5 * TILE_SIZE, y: 12.2 * TILE_SIZE, solid: true },
    { id: 'yl-pi-1', kind: 'pillar', x: 9.5 * TILE_SIZE, y: 4.5 * TILE_SIZE, solid: true },
    { id: 'yl-pi-2', kind: 'pillar', x: 24.5 * TILE_SIZE, y: 4.5 * TILE_SIZE, solid: true },
    { id: 'yl-pi-3', kind: 'pillar', x: 9.5 * TILE_SIZE, y: 9.5 * TILE_SIZE, solid: true },
    { id: 'yl-pi-4', kind: 'pillar', x: 24.5 * TILE_SIZE, y: 9.5 * TILE_SIZE, solid: true },
    { id: 'yl-lan-1', kind: 'lantern', x: 13.5 * TILE_SIZE, y: 19.5 * TILE_SIZE, solid: false },
    { id: 'yl-lan-2', kind: 'lantern', x: 20.5 * TILE_SIZE, y: 19.5 * TILE_SIZE, solid: false },
    {
      id: 'yl-mat',
      kind: 'mat',
      x: 12.5 * TILE_SIZE,
      y: 22.0 * TILE_SIZE,
      solid: false,
      interact: 'meditate',
      label: '云海吐纳',
    },
    { id: 'yl-pine-1', kind: 'pine', x: 8.5 * TILE_SIZE, y: 14.2 * TILE_SIZE, solid: true },
    { id: 'yl-pine-2', kind: 'pine', x: 25.5 * TILE_SIZE, y: 14.2 * TILE_SIZE, solid: true },
  ];

  return {
    id: 'yunlan',
    name: '云岚圣山',
    subtitle: '云海绝顶 · 首章决战',
    width: w,
    height: h,
    tiles,
    solid,
    props,
    portals: [
      {
        id: 'to-forest',
        x: 17.0 * TILE_SIZE,
        y: 23.6 * TILE_SIZE,
        toMap: 'forest',
        toX: 31.8 * TILE_SIZE,
        toY: 6.5 * TILE_SIZE,
        label: '返回魔兽山脉',
      },
    ],
    npcs: [],
    herbs: [
      { id: 'yh1', x: 11.2 * TILE_SIZE, y: 14.0 * TILE_SIZE },
      { id: 'yh2', x: 22.8 * TILE_SIZE, y: 14.0 * TILE_SIZE },
    ],
    chests: [
      {
        id: 'yl-chest-1',
        x: 20.8 * TILE_SIZE,
        y: 22.2 * TILE_SIZE,
        silver: 80,
        herbs: 3,
        cores: 2,
        potions: 3,
        exp: 100,
        label: '护宗备药匣',
      },
    ],
    enemies: [
      { id: 'yd1', kind: 'disciple', name: '云岚左执事', x: 13.0 * TILE_SIZE, y: 13.2 * TILE_SIZE, respawnSec: 30 },
      { id: 'yd2', kind: 'disciple', name: '云岚右执事', x: 21.0 * TILE_SIZE, y: 13.2 * TILE_SIZE, respawnSec: 30 },
      {
        id: 'yunshan-boss',
        kind: 'yunshan',
        name: '云山',
        x: 17.0 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        elite: true,
        boss: true,
      },
    ],
    spawnX: 17.0 * TILE_SIZE,
    spawnY: 22.0 * TILE_SIZE,
    ambient: 'cloud',
  };
}

function buildDesert(): MapData {
  const w = 38;
  const h = 28;
  const { tiles, solid } = createGrid(w, h, 'sand');

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if ((x * 29 + y * 13) % 7 === 0) setTile(tiles, solid, w, h, x, y, 'sand2');
    }
  }

  // Sandstone border walls
  fillRect(tiles, solid, w, h, 0, 0, w - 1, 1, 'sandwall', true);
  fillRect(tiles, solid, w, h, 0, h - 1, w - 1, h - 1, 'sandwall', true);
  fillRect(tiles, solid, w, h, 0, 0, 1, h - 1, 'sandwall', true);
  fillRect(tiles, solid, w, h, w - 2, 0, w - 1, h - 1, 'sandwall', true);

  // Shimo city outpost (west)
  fillRect(tiles, solid, w, h, 2, 11, 10, 17, 'cobble');
  fillRect(tiles, solid, w, h, 3, 6, 8, 8, 'roof', true);
  fillRect(tiles, solid, w, h, 3, 9, 8, 9, 'sandwall', true);
  fillRect(tiles, solid, w, h, 5, 9, 6, 9, 'cobble', false);

  // Central Oasis with bridge
  fillRect(tiles, solid, w, h, 14, 11, 21, 17, 'oasis', true);
  fillRect(tiles, solid, w, h, 13, 13, 22, 15, 'bridge', false);
  fillRect(tiles, solid, w, h, 16, 10, 19, 18, 'bridge', false);

  // Road to eastern Medusa / Lotus Sanctum
  fillRect(tiles, solid, w, h, 10, 13, 30, 15, 'dirt');
  fillRect(tiles, solid, w, h, 24, 5, 34, 19, 'sand2');
  fillRect(tiles, solid, w, h, 26, 7, 33, 12, 'obsidian', false);
  fillRect(tiles, solid, w, h, 25, 19, 34, 24, 'dirt');

  // Decorative lava rim behind Lotus arena
  fillRect(tiles, solid, w, h, 27, 3, 32, 4, 'lava', true);

  const props: PropDef[] = [
    { id: 'ds-palm-1', kind: 'palm', x: 13.0 * TILE_SIZE, y: 10.5 * TILE_SIZE, solid: true },
    { id: 'ds-palm-2', kind: 'palm', x: 22.0 * TILE_SIZE, y: 10.5 * TILE_SIZE, solid: true },
    { id: 'ds-palm-3', kind: 'palm', x: 13.0 * TILE_SIZE, y: 18.2 * TILE_SIZE, solid: true },
    { id: 'ds-palm-4', kind: 'palm', x: 22.0 * TILE_SIZE, y: 18.2 * TILE_SIZE, solid: true },
    { id: 'ds-cac-1', kind: 'cactus', x: 11.2 * TILE_SIZE, y: 21.5 * TILE_SIZE, solid: true },
    { id: 'ds-cac-2', kind: 'cactus', x: 17.5 * TILE_SIZE, y: 23.0 * TILE_SIZE, solid: true },
    { id: 'ds-cac-3', kind: 'cactus', x: 24.0 * TILE_SIZE, y: 22.5 * TILE_SIZE, solid: true },
    { id: 'ds-cac-4', kind: 'cactus', x: 15.0 * TILE_SIZE, y: 5.5 * TILE_SIZE, solid: true },
    { id: 'ds-brz-1', kind: 'brazier', x: 25.5 * TILE_SIZE, y: 7.5 * TILE_SIZE, solid: false },
    { id: 'ds-brz-2', kind: 'brazier', x: 33.8 * TILE_SIZE, y: 7.5 * TILE_SIZE, solid: false },
    { id: 'ds-brz-3', kind: 'brazier', x: 25.5 * TILE_SIZE, y: 12.2 * TILE_SIZE, solid: false },
    {
      id: 'ds-cauldron',
      kind: 'cauldron',
      x: 9.2 * TILE_SIZE,
      y: 12.2 * TILE_SIZE,
      solid: true,
      interact: 'cauldron',
      label: '石漠药鼎',
    },
  ];

  return {
    id: 'desert',
    name: '塔戈尔沙漠',
    subtitle: '石漠绿洲 · 青莲火穴',
    width: w,
    height: h,
    tiles,
    solid,
    props,
    portals: [
      {
        id: 'to-wutan',
        x: 2.6 * TILE_SIZE,
        y: 14.5 * TILE_SIZE,
        toMap: 'wutan',
        toX: 16.0 * TILE_SIZE,
        toY: 20.5 * TILE_SIZE,
        label: '返回乌坦城',
      },
      {
        id: 'to-academy',
        x: 33.5 * TILE_SIZE,
        y: 22.0 * TILE_SIZE,
        toMap: 'academy',
        toX: 18.0 * TILE_SIZE,
        toY: 22.8 * TILE_SIZE,
        label: '前往迦南内院',
        requireFlag: 'medusaDefeated',
        lockedHint: '先击败青莲火穴的美杜莎女王，收服青莲地心火',
      },
    ],
    npcs: [
      { id: 'haibodong', kind: 'haibodong', name: '海波东', title: '冰皇', x: 6.2 * TILE_SIZE, y: 12.0 * TILE_SIZE },
      { id: 'qinglin', kind: 'qinglin', name: '青鳞', title: '碧蛇三花瞳', x: 7.4 * TILE_SIZE, y: 15.8 * TILE_SIZE },
    ],
    herbs: [
      { id: 'dh1', x: 11.5 * TILE_SIZE, y: 7.0 * TILE_SIZE },
      { id: 'dh2', x: 18.2 * TILE_SIZE, y: 7.2 * TILE_SIZE },
      { id: 'dh3', x: 9.2 * TILE_SIZE, y: 22.2 * TILE_SIZE },
      { id: 'dh4', x: 20.2 * TILE_SIZE, y: 22.5 * TILE_SIZE },
      { id: 'dh5', x: 28.0 * TILE_SIZE, y: 21.5 * TILE_SIZE },
      { id: 'dh6', x: 34.5 * TILE_SIZE, y: 15.2 * TILE_SIZE },
    ],
    chests: [
      {
        id: 'ds-chest-1',
        x: 19.5 * TILE_SIZE,
        y: 4.5 * TILE_SIZE,
        silver: 90,
        herbs: 3,
        cores: 2,
        potions: 2,
        exp: 140,
        label: '沙海残图箱',
      },
      {
        id: 'ds-chest-2',
        x: 6.5 * TILE_SIZE,
        y: 24.0 * TILE_SIZE,
        silver: 80,
        herbs: 2,
        cores: 1,
        potions: 3,
        exp: 120,
        label: '商队遗箱',
      },
      {
        id: 'ds-chest-3',
        x: 34.5 * TILE_SIZE,
        y: 5.5 * TILE_SIZE,
        silver: 140,
        herbs: 4,
        cores: 3,
        potions: 3,
        exp: 220,
        label: '蛇人王室宝匣',
      },
    ],
    enemies: [
      { id: 'sc1', kind: 'scorpion', name: '赤砂蝎', x: 12.2 * TILE_SIZE, y: 14.5 * TILE_SIZE, respawnSec: 22 },
      { id: 'sc2', kind: 'scorpion', name: '赤砂蝎', x: 16.5 * TILE_SIZE, y: 21.2 * TILE_SIZE, respawnSec: 22 },
      { id: 'sm1', kind: 'snakeman', name: '蛇人卫兵', x: 23.8 * TILE_SIZE, y: 14.5 * TILE_SIZE, respawnSec: 24 },
      { id: 'sc3', kind: 'scorpion', name: '赤砂蝎', x: 26.8 * TILE_SIZE, y: 17.5 * TILE_SIZE, respawnSec: 22 },
      { id: 'sm2', kind: 'snakeman', name: '蛇人卫兵', x: 29.8 * TILE_SIZE, y: 18.0 * TILE_SIZE, respawnSec: 24 },
      { id: 'sm3', kind: 'snakeman', name: '蛇人卫兵', x: 24.2 * TILE_SIZE, y: 8.5 * TILE_SIZE, respawnSec: 24 },
      {
        id: 'medusa-boss',
        kind: 'medusa',
        name: '美杜莎女王',
        x: 29.5 * TILE_SIZE,
        y: 9.2 * TILE_SIZE,
        elite: true,
        boss: true,
      },
    ],
    spawnX: 4.5 * TILE_SIZE,
    spawnY: 14.5 * TILE_SIZE,
    ambient: 'desert',
  };
}

function buildAcademy(): MapData {
  const w = 36;
  const h = 26;
  const { tiles, solid } = createGrid(w, h, 'lava');

  for (let i = 0; i < solid.length; i++) solid[i] = true;

  // Entry terrace (south)
  fillRect(tiles, solid, w, h, 10, 19, 25, 24, 'obsidian', false);
  // Central lava-crossing bridges
  fillRect(tiles, solid, w, h, 16, 15, 19, 19, 'bridge', false);
  fillRect(tiles, solid, w, h, 10, 12, 25, 16, 'obsidian', false);
  // Side causeways
  fillRect(tiles, solid, w, h, 5, 12, 10, 15, 'obsidian', false);
  fillRect(tiles, solid, w, h, 25, 12, 30, 15, 'obsidian', false);
  // Northern Flame Tower Boss arena
  fillRect(tiles, solid, w, h, 8, 3, 27, 12, 'obsidian', false);
  fillRect(tiles, solid, w, h, 14, 4, 21, 11, 'cobble', false);

  const props: PropDef[] = [
    { id: 'ac-sp-1', kind: 'sealPillar', x: 9.5 * TILE_SIZE, y: 4.5 * TILE_SIZE, solid: true },
    { id: 'ac-sp-2', kind: 'sealPillar', x: 26.5 * TILE_SIZE, y: 4.5 * TILE_SIZE, solid: true },
    { id: 'ac-sp-3', kind: 'sealPillar', x: 9.5 * TILE_SIZE, y: 10.5 * TILE_SIZE, solid: true },
    { id: 'ac-sp-4', kind: 'sealPillar', x: 26.5 * TILE_SIZE, y: 10.5 * TILE_SIZE, solid: true },
    { id: 'ac-brz-1', kind: 'brazier', x: 14.5 * TILE_SIZE, y: 19.5 * TILE_SIZE, solid: false },
    { id: 'ac-brz-2', kind: 'brazier', x: 21.5 * TILE_SIZE, y: 19.5 * TILE_SIZE, solid: false },
    { id: 'ac-brz-3', kind: 'brazier', x: 14.5 * TILE_SIZE, y: 12.2 * TILE_SIZE, solid: false },
    { id: 'ac-brz-4', kind: 'brazier', x: 21.5 * TILE_SIZE, y: 12.2 * TILE_SIZE, solid: false },
    {
      id: 'ac-cauldron',
      kind: 'cauldron',
      x: 12.0 * TILE_SIZE,
      y: 21.5 * TILE_SIZE,
      solid: true,
      interact: 'cauldron',
      label: '内院药鼎',
    },
    {
      id: 'ac-mat',
      kind: 'mat',
      x: 23.5 * TILE_SIZE,
      y: 22.0 * TILE_SIZE,
      solid: false,
      interact: 'meditate',
      label: '火能炼体',
    },
  ];

  return {
    id: 'academy',
    name: '迦南内院',
    subtitle: '天焚炼气塔 · 陨落心炎',
    width: w,
    height: h,
    tiles,
    solid,
    props,
    portals: [
      {
        id: 'to-desert',
        x: 18.0 * TILE_SIZE,
        y: 23.6 * TILE_SIZE,
        toMap: 'desert',
        toX: 31.5 * TILE_SIZE,
        toY: 22.0 * TILE_SIZE,
        label: '返回塔戈尔沙漠',
      },
    ],
    npcs: [
      { id: 'suqian', kind: 'suqian', name: '苏千', title: '内院大长老', x: 15.0 * TILE_SIZE, y: 21.2 * TILE_SIZE },
      { id: 'ziyan', kind: 'ziyan', name: '紫妍', title: '太虚古龙幼皇', x: 21.2 * TILE_SIZE, y: 21.2 * TILE_SIZE },
    ],
    herbs: [
      { id: 'ah1', x: 6.2 * TILE_SIZE, y: 13.5 * TILE_SIZE },
      { id: 'ah2', x: 29.5 * TILE_SIZE, y: 13.5 * TILE_SIZE },
      { id: 'ah3', x: 11.2 * TILE_SIZE, y: 7.5 * TILE_SIZE },
      { id: 'ah4', x: 24.8 * TILE_SIZE, y: 7.5 * TILE_SIZE },
      { id: 'ah5', x: 18.0 * TILE_SIZE, y: 13.8 * TILE_SIZE },
    ],
    chests: [
      {
        id: 'ac-chest-1',
        x: 5.5 * TILE_SIZE,
        y: 14.5 * TILE_SIZE,
        silver: 120,
        herbs: 3,
        cores: 2,
        potions: 3,
        exp: 200,
        label: '磐门补给箱',
      },
      {
        id: 'ac-chest-2',
        x: 30.2 * TILE_SIZE,
        y: 14.5 * TILE_SIZE,
        silver: 120,
        herbs: 3,
        cores: 2,
        potions: 3,
        exp: 200,
        label: '强榜秘匣',
      },
      {
        id: 'ac-chest-3',
        x: 18.0 * TILE_SIZE,
        y: 4.0 * TILE_SIZE,
        silver: 200,
        herbs: 4,
        cores: 4,
        potions: 4,
        exp: 350,
        label: '天焚塔心宝藏',
      },
    ],
    enemies: [
      { id: 'bd1', kind: 'bandit', name: '黑角劫匪', x: 12.2 * TILE_SIZE, y: 14.0 * TILE_SIZE, respawnSec: 25 },
      { id: 'lz1', kind: 'lizard', name: '岩浆火蜥', x: 23.5 * TILE_SIZE, y: 14.0 * TILE_SIZE, respawnSec: 25 },
      { id: 'bd2', kind: 'bandit', name: '黑角劫匪', x: 13.5 * TILE_SIZE, y: 10.0 * TILE_SIZE, respawnSec: 25 },
      { id: 'lz2', kind: 'lizard', name: '岩浆火蜥', x: 22.5 * TILE_SIZE, y: 10.0 * TILE_SIZE, respawnSec: 25 },
      {
        id: 'flame-boss',
        kind: 'flameboss',
        name: '炎蜥统领',
        x: 18.0 * TILE_SIZE,
        y: 6.8 * TILE_SIZE,
        elite: true,
        boss: true,
      },
    ],
    spawnX: 18.0 * TILE_SIZE,
    spawnY: 22.0 * TILE_SIZE,
    ambient: 'lava',
  };
}

export const MAPS: Record<MapId, MapData> = {
  wutan: buildWutan(),
  forest: buildForest(),
  yunlan: buildYunlan(),
  desert: buildDesert(),
  academy: buildAcademy(),
};

export function isSolidAt(map: MapData, worldX: number, worldY: number): boolean {
  const tx = Math.floor(worldX / TILE_SIZE);
  const ty = Math.floor(worldY / TILE_SIZE);
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
  if (map.solid[ty * map.width + tx]) return true;
  for (const p of map.props) {
    if (!p.solid) continue;
    const dx = Math.abs(worldX - p.x);
    const dy = Math.abs(worldY - p.y);
    if (dx < 14 && dy < 12) return true;
  }
  return false;
}

export function canStand(map: MapData, x: number, y: number, radius = 10): boolean {
  return (
    !isSolidAt(map, x - radius, y - radius * 0.6) &&
    !isSolidAt(map, x + radius, y - radius * 0.6) &&
    !isSolidAt(map, x - radius, y + radius * 0.8) &&
    !isSolidAt(map, x + radius, y + radius * 0.8)
  );
}
