import { CanvasRenderer, Container, Graphics, Sprite, Text } from 'pixi.js';
import type { RpgEngine } from './engine.ts';
import { TILE_SIZE } from './maps.ts';
import { npcHasMarker } from './quests.ts';
import { createSpriteBank, type SpriteBank } from './sprites.ts';
import type { MapId } from './types.ts';

export interface RpgRendererHandle {
  canvas: HTMLCanvasElement;
  resize(w: number, h: number): void;
  render(engine: RpgEngine): void;
  dispose(): void;
}

export async function createRpgRenderer(width: number, height: number): Promise<RpgRendererHandle> {
  const canvas = document.createElement('canvas');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.imageRendering = 'pixelated';

  const renderer = new CanvasRenderer();
  await renderer.init({
    canvas,
    width: Math.max(320, width),
    height: Math.max(240, height),
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    background: 0x0e1522,
    antialias: false,
  });

  const bank: SpriteBank = createSpriteBank();
  const stage = new Container();
  const world = new Container();
  const groundLayer = new Container();
  const telegraphG = new Graphics();
  const entityLayer = new Container();
  const fxG = new Graphics();
  const labelLayer = new Container();
  world.addChild(groundLayer, telegraphG, entityLayer, fxG, labelLayer);
  stage.addChild(world);

  let builtMapId: MapId | null = null;
  const animatedTiles: { sprite: Sprite; kind: 'water' | 'cloud' | 'oasis' | 'lava' }[] = [];
  let vw = Math.max(320, width);
  let vh = Math.max(240, height);
  let camX = 0;
  let camY = 0;

  function buildGround(engine: RpgEngine) {
    groundLayer.removeChildren().forEach((c) => c.destroy());
    animatedTiles.length = 0;
    const m = engine.map;
    for (let y = 0; y < m.height; y++) {
      for (let x = 0; x < m.width; x++) {
        const kind = m.tiles[y * m.width + x];
        const sp = new Sprite(bank.tiles[kind]);
        sp.x = x * TILE_SIZE;
        sp.y = y * TILE_SIZE;
        sp.width = TILE_SIZE;
        sp.height = TILE_SIZE;
        groundLayer.addChild(sp);
        if (kind === 'water' || kind === 'cloud' || kind === 'oasis' || kind === 'lava') {
          animatedTiles.push({ sprite: sp, kind });
        }
      }
    }
    builtMapId = m.id;
  }

  const nameLabels: Text[] = [];
  function getLabel(idx: number, text: string, color: string, size = 11): Text {
    let t = nameLabels[idx];
    if (!t) {
      t = new Text({
        text,
        style: {
          fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
          fontSize: size,
          fontWeight: 'bold',
          fill: color,
          stroke: { color: 0x0b0f18, width: 3 },
        },
      });
      t.anchor.set(0.5, 1);
      nameLabels.push(t);
    } else {
      if (t.text !== text) t.text = text;
      t.style.fill = color;
      t.style.fontSize = size;
    }
    return t;
  }

  const floatLabels: Text[] = [];
  function getFloat(idx: number, text: string, color: string, scale = 1): Text {
    let t = floatLabels[idx];
    if (!t) {
      t = new Text({
        text,
        style: {
          fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
          fontSize: 13,
          fontWeight: 'bold',
          fill: color,
          stroke: { color: 0x090c12, width: 3 },
        },
      });
      t.anchor.set(0.5, 0.5);
      floatLabels.push(t);
    } else {
      if (t.text !== text) t.text = text;
      t.style.fill = color;
    }
    t.scale.set(scale);
    return t;
  }

  function render(engine: RpgEngine) {
    if (builtMapId !== engine.mapId) {
      buildGround(engine);
      camX = engine.hero.x;
      camY = engine.hero.y;
    }

    const altFrame = Math.floor(engine.time * 2) % 2 === 1;
    for (const item of animatedTiles) {
      item.sprite.texture = altFrame ? bank.tileAlt[item.kind] : bank.tiles[item.kind];
    }

    const zoom = vw < 520 ? 1.4 : vw < 900 ? 1.45 : 1.65;
    const mapW = engine.map.width * TILE_SIZE;
    const mapH = engine.map.height * TILE_SIZE;
    camX += (engine.hero.x - camX) * 0.16;
    camY += (engine.hero.y - camY) * 0.16;
    const halfW = vw / (2 * zoom);
    const halfH = vh / (2 * zoom);
    const clampedX = mapW <= halfW * 2 ? mapW / 2 : Math.max(halfW, Math.min(mapW - halfW, camX));
    const clampedY = mapH <= halfH * 2 ? mapH / 2 : Math.max(halfH, Math.min(mapH - halfH, camY));
    const shakeX = engine.shakeTimer > 0 ? (Math.random() - 0.5) * engine.shakeMag * 2 : 0;
    const shakeY = engine.shakeTimer > 0 ? (Math.random() - 0.5) * engine.shakeMag * 2 : 0;

    world.scale.set(zoom);
    world.x = Math.round(vw / 2 - clampedX * zoom + shakeX);
    world.y = Math.round(vh / 2 - clampedY * zoom + shakeY);

    // 1. Telegraphs & portal runes
    telegraphG.clear();
    const pulse = 0.5 + 0.5 * Math.sin(engine.time * 5);
    for (const pt of engine.map.portals) {
      const unlocked = !pt.requireFlag || engine.quest.flags.includes(pt.requireFlag);
      const col = unlocked ? 0x72efdd : 0xff6b6b;
      telegraphG.ellipse(pt.x, pt.y, 20 + pulse * 4, 13 + pulse * 3).fill({ color: col, alpha: 0.22 });
      telegraphG.ellipse(pt.x, pt.y, 17, 10).stroke({ color: col, width: 2, alpha: 0.88 });
      telegraphG.ellipse(pt.x, pt.y, 9 + pulse * 3, 5 + pulse * 2).stroke({ color: 0xffffff, width: 1.2, alpha: 0.72 });
    }
    for (const z of engine.telegraphs) {
      const k = Math.min(1, z.timer / z.duration);
      if (z.kind === 'lotus') {
        const flv = z.flameLevel ?? 1;
        const ringCol = flv === 3 ? 0xc77dff : flv === 2 ? 0xff9f1c : 0x72efdd;
        telegraphG.circle(z.x, z.y, z.radius).fill({ color: ringCol, alpha: 0.14 });
        telegraphG.circle(z.x, z.y, z.radius).stroke({ color: ringCol, width: 2.5, alpha: 0.88 });
        const petalCount = flv === 3 ? 8 : flv === 2 ? 7 : 6;
        for (let i = 0; i < petalCount; i++) {
          const a = engine.time * 2.8 + (i * Math.PI * 2) / petalCount;
          const px = z.x + Math.cos(a) * (z.radius * 0.45);
          const py = z.y + Math.sin(a) * (z.radius * 0.45);
          const pCol =
            flv === 3
              ? i % 3 === 0
                ? 0x72efdd
                : i % 3 === 1
                  ? 0xffd166
                  : 0xc77dff
              : flv === 2
                ? i % 2 === 0
                  ? 0x72efdd
                  : 0xff5c77
                : i % 2 === 0
                  ? 0x72efdd
                  : 0xffd166;
          telegraphG.circle(px, py, 9 + flv).fill({ color: pCol, alpha: 0.5 });
        }
      } else {
        telegraphG.circle(z.x, z.y, z.radius).fill({ color: 0xff3b5c, alpha: 0.16 + k * 0.18 });
        telegraphG.circle(z.x, z.y, z.radius).stroke({ color: 0xff5c77, width: 2.2, alpha: 0.9 });
        telegraphG.circle(z.x, z.y, Math.max(4, z.radius * k)).stroke({ color: 0xffd166, width: 1.8, alpha: 0.8 });
      }
    }

    // 2. Y-sorted entities
    for (const c of entityLayer.removeChildren()) c.destroy();
    labelLayer.removeChildren();
    fxG.clear();
    let labelIdx = 0;

    type Drawable = { y: number; draw: () => void };
    const drawList: Drawable[] = [];
    const drawShadow = (x: number, y: number, rx: number, ry: number) => {
      telegraphG.ellipse(x, y, rx, ry).fill({ color: 0x05080f, alpha: 0.36 });
    };

    for (const p of engine.map.props) {
      drawList.push({
        y: p.y,
        draw: () => {
          const sp = new Sprite(bank.props[p.kind]);
          sp.anchor.set(0.5, 0.92);
          sp.x = p.x;
          sp.y = p.y;
          sp.scale.set(p.kind === 'pine' || p.kind === 'palm' ? 2.1 : p.kind === 'stall' ? 2.0 : 1.75);
          entityLayer.addChild(sp);
          if (p.kind === 'lantern' || p.kind === 'brazier') {
            fxG.circle(p.x, p.y - 22, 22 + pulse * 4).fill({ color: p.kind === 'brazier' ? 0xff7b00 : 0xffb703, alpha: 0.14 });
          } else if (p.kind === 'sealPillar') {
            fxG.circle(p.x, p.y - 28, 16 + pulse * 3).fill({ color: 0xc77dff, alpha: 0.14 });
          } else if (p.kind === 'cauldron') {
            fxG.circle(p.x, p.y - 20, 18 + pulse * 3).fill({ color: 0x72efdd, alpha: 0.14 });
            const lbl = getLabel(labelIdx++, '炼丹', '#72efdd', 10);
            lbl.x = p.x;
            lbl.y = p.y - 42;
            labelLayer.addChild(lbl);
          } else if (p.kind === 'mat') {
            const lbl = getLabel(labelIdx++, '打坐', '#ffe08a', 10);
            lbl.x = p.x;
            lbl.y = p.y - 26;
            labelLayer.addChild(lbl);
          }
        },
      });
    }

    for (const herb of engine.herbs) {
      if (!herb.ready) continue;
      drawList.push({
        y: herb.y,
        draw: () => {
          const bob = Math.sin(engine.time * 4 + herb.x) * 2;
          fxG.circle(herb.x, herb.y - 8, 12).fill({ color: 0x80ed99, alpha: 0.18 });
          const sp = new Sprite(bank.herb);
          sp.anchor.set(0.5, 0.9);
          sp.x = herb.x;
          sp.y = herb.y + bob;
          sp.scale.set(1.7);
          entityLayer.addChild(sp);
        },
      });
    }

    for (const drop of engine.loot) {
      drawList.push({
        y: drop.y,
        draw: () => {
          const bob = Math.sin(engine.time * 6 + drop.id) * 2.5;
          const col =
            drop.kind === 'silver' ? 0xffd166 : drop.kind === 'core' ? 0xc77dff : drop.kind === 'herb' ? 0x80ed99 : 0x52e093;
          fxG.circle(drop.x, drop.y - 6 + bob, 9).fill({ color: col, alpha: 0.28 });
          fxG.circle(drop.x, drop.y - 6 + bob, 4.5).fill(col);
          fxG.circle(drop.x - 1, drop.y - 7 + bob, 1.5).fill(0xffffff);
        },
      });
    }

    for (const c of engine.map.chests) {
      const opened = engine.quest.openedChests.includes(c.id);
      drawList.push({
        y: c.y,
        draw: () => {
          const sp = new Sprite(opened ? bank.chestOpen : bank.chestClosed);
          sp.anchor.set(0.5, 0.85);
          sp.x = c.x;
          sp.y = c.y;
          sp.scale.set(1.9);
          entityLayer.addChild(sp);
          if (!opened) fxG.circle(c.x, c.y - 8, 16 + pulse * 2).fill({ color: 0xffd166, alpha: 0.14 });
        },
      });
    }

    for (const npc of engine.map.npcs) {
      drawList.push({
        y: npc.y,
        draw: () => {
          drawShadow(npc.x, npc.y + 2, 12, 5);
          const bob = npc.kind === 'yaolao' ? Math.sin(engine.time * 3) * 3 : 0;
          const sp = new Sprite(bank.npcs[npc.kind]);
          sp.anchor.set(0.5, 0.92);
          sp.x = npc.x;
          sp.y = npc.y + bob;
          sp.scale.set(2.0);
          entityLayer.addChild(sp);
          const lbl = getLabel(labelIdx++, npc.name, '#ffe8a3', 11);
          lbl.x = npc.x;
          lbl.y = npc.y - 34 + bob;
          labelLayer.addChild(lbl);
          if (npcHasMarker(npc, engine.quest)) {
            const m = getLabel(labelIdx++, '!', '#ffd166', 16);
            m.x = npc.x;
            m.y = npc.y - 48 + Math.sin(engine.time * 6) * 3;
            labelLayer.addChild(m);
          }
        },
      });
    }

    for (const pt of engine.map.portals) {
      const unlocked = !pt.requireFlag || engine.quest.flags.includes(pt.requireFlag);
      const lbl = getLabel(labelIdx++, pt.label + (unlocked ? '' : ' (封印)'), unlocked ? '#72efdd' : '#ff99aa', 10);
      lbl.x = pt.x;
      lbl.y = pt.y - 20;
      labelLayer.addChild(lbl);
    }

    for (const e of engine.enemies) {
      if (e.dead) continue;
      drawList.push({
        y: e.y,
        draw: () => {
          drawShadow(e.x, e.y + 3, e.boss ? 24 : 13, e.boss ? 9 : 5);
          if (e.boss) {
            const auraCol = e.phase === 2 ? 0xff4d88 : e.kind === 'medusa' ? 0xc77dff : e.kind === 'flameboss' ? 0xff7b00 : 0x72efdd;
            telegraphG.ellipse(e.x, e.y + 2, 30 + pulse * 5, 13 + pulse * 2).stroke({ color: auraCol, width: 2, alpha: 0.72 });
          }
          const frame = Math.floor((e.walkTime || engine.time * 0.4) * 5) % 2;
          const sp = new Sprite(bank.enemies[e.kind][frame]);
          sp.anchor.set(0.5, 0.88);
          sp.x = e.x;
          sp.y = e.y;
          const s = e.boss ? 1.85 : e.kind === 'disciple' || e.kind === 'snakeman' || e.kind === 'bandit' ? 2.0 : 1.9;
          sp.scale.set(e.dir === 'left' ? -s : s, s);
          if (e.hitFlash > 0) sp.tint = 0xffb3b3;
          else if (e.aiState === 'windup') sp.tint = 0xff8080;
          entityLayer.addChild(sp);

          if (!e.boss && e.hp < e.maxHp) {
            const bw = 28;
            const by = e.y - 30;
            fxG.rect(e.x - bw / 2 - 1, by - 1, bw + 2, 5).fill(0x0b0e14);
            fxG.rect(e.x - bw / 2, by, Math.max(0, (bw * e.hp) / e.maxHp), 3).fill(0xff5c77);
          }
          if (e.elite) {
            const lbl = getLabel(labelIdx++, `★ ${e.name}`, e.phase === 2 ? '#72efdd' : '#ffd166', 11);
            lbl.x = e.x;
            lbl.y = e.y - (e.boss ? 60 : 36);
            labelLayer.addChild(lbl);
          }
        },
      });
    }

    // Hero + Shield Aura
    const h = engine.hero;
    drawList.push({
      y: h.y,
      draw: () => {
        drawShadow(h.x, h.y + 2, 13, 5);
        if (h.shieldTimer > 0) {
          fxG.circle(h.x, h.y - 12, 24 + pulse * 3).fill({ color: 0xffd166, alpha: 0.14 });
          fxG.circle(h.x, h.y - 12, 24 + pulse * 3).stroke({ color: 0xffe299, width: 2.2, alpha: 0.85 });
        }
        const frame = h.moving ? Math.floor(h.walkTime * 9) % 2 : 0;
        const sp = new Sprite(bank.hero[frame]);
        sp.anchor.set(0.5, 0.92);
        sp.x = h.x;
        sp.y = h.y;
        sp.scale.set(h.dir === 'left' ? -2.05 : 2.05, 2.05);
        sp.alpha = h.invulnTimer > 0 && Math.floor(engine.time * 24) % 2 === 0 ? 0.55 : 1;
        if (h.hitFlash > 0) sp.tint = 0xff8899;
        entityLayer.addChild(sp);
      },
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const d of drawList) d.draw();

    // 3. Ambient biome particles (lightweight deterministic drift)
    const ambColor =
      engine.map.ambient === 'lava'
        ? 0xff9f1c
        : engine.map.ambient === 'desert'
          ? 0xffe299
          : engine.map.ambient === 'forest'
            ? 0x80ed99
            : 0x9bf6ff;
    for (let i = 0; i < 12; i++) {
      const px = ((i * 197 + engine.time * (18 + (i % 5) * 4)) % mapW);
      const py = ((i * 131 + Math.sin(engine.time + i) * 28 - engine.time * (engine.map.ambient === 'lava' ? 22 : -8)) % mapH + mapH) % mapH;
      fxG.rect(px, py, 3, 3).fill({ color: ambColor, alpha: 0.35 + 0.25 * Math.sin(engine.time * 3 + i) });
    }

    // 4. Slash arcs
    for (const s of engine.slashes) {
      const k = s.timer / s.duration;
      const col = Number.parseInt(s.color.slice(1), 16);
      fxG.arc(s.x, s.y - 10, s.radius, s.angle - 1.15, s.angle + 1.15)
        .stroke({ color: col, width: (s.heavy ? 12 : 8) * k, alpha: Math.min(1, k * 1.4), cap: 'round' });
      fxG.arc(s.x, s.y - 10, s.radius * 0.72, s.angle - 0.85, s.angle + 0.85)
        .stroke({ color: 0xffffff, width: 3 * k, alpha: k * 0.9, cap: 'round' });
    }

    // 5. Projectiles
    for (const p of engine.projectiles) {
      const col = p.kind === 'poison' ? 0x80ed99 : p.kind === 'venom' ? 0xc77dff : p.kind === 'fire' ? 0xff6d00 : 0x72efdd;
      fxG.circle(p.x, p.y - 8, p.radius + 3).fill({ color: col, alpha: 0.35 });
      fxG.circle(p.x, p.y - 8, p.radius).fill(col);
      fxG.circle(p.x, p.y - 8, p.radius * 0.45).fill(0xffffff);
    }

    // 6. Particles
    for (const p of engine.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      const col = Number.parseInt(p.color.slice(1), 16);
      fxG.rect(p.x - p.size / 2, p.y - p.size / 2 - 8, p.size, p.size).fill({ color: col, alpha: a });
    }

    // 7. Floating combat texts
    for (let i = 0; i < engine.texts.length; i++) {
      const ft = engine.texts[i];
      const t = getFloat(i, ft.text, ft.color, ft.scale);
      t.x = ft.x;
      t.y = ft.y;
      t.alpha = Math.min(1, (ft.life / ft.maxLife) * 1.6);
      labelLayer.addChild(t);
    }

    renderer.render(stage);
  }

  return {
    canvas: renderer.canvas,
    resize(w: number, h: number) {
      vw = Math.max(320, w);
      vh = Math.max(240, h);
      renderer.resize(vw, vh);
    },
    render,
    dispose() {
      bank.dispose();
      stage.destroy({ children: true });
      renderer.destroy(true);
    },
  };
}
