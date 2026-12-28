import type { SfxName } from './audio.ts';
import { canStand, MAPS, TILE_SIZE } from './maps.ts';
import { buildDialogue, initialQuest, npcHasMarker, questSummary } from './quests.ts';
import { MAX_REALM_INDEX, realmOf, RECIPES, UPGRADES, upgradeCost } from './realms.ts';
import type {
  DialogueChoice,
  DialogueState,
  EnemyEntity,
  EnemyKind,
  EnemySpawn,
  FloatingText,
  HerbEntity,
  HeroState,
  HudSnapshot,
  InputState,
  InteractTarget,
  LootDrop,
  MapData,
  MapId,
  Particle,
  Projectile,
  QuestProgress,
  RpgSaveData,
  SlashArc,
  TelegraphZone,
} from './types.ts';

const ENEMY_TEMPLATES: Record<
  EnemyKind,
  { hp: number; atk: number; def: number; speed: number; radius: number; exp: number; silver: number; coreChance: number; herbChance: number }
> = {
  wolf: { hp: 72, atk: 15, def: 3, speed: 92, radius: 13, exp: 38, silver: 14, coreChance: 0.45, herbChance: 0.3 },
  snake: { hp: 62, atk: 18, def: 2, speed: 68, radius: 12, exp: 42, silver: 16, coreChance: 0.5, herbChance: 0.35 },
  lion: { hp: 380, atk: 34, def: 9, speed: 84, radius: 22, exp: 210, silver: 110, coreChance: 1.0, herbChance: 0.8 },
  disciple: { hp: 165, atk: 28, def: 8, speed: 88, radius: 13, exp: 78, silver: 30, coreChance: 0.55, herbChance: 0.25 },
  yunshan: { hp: 760, atk: 46, def: 13, speed: 80, radius: 22, exp: 520, silver: 260, coreChance: 1.0, herbChance: 1.0 },
  scorpion: { hp: 220, atk: 36, def: 11, speed: 86, radius: 14, exp: 105, silver: 40, coreChance: 0.6, herbChance: 0.35 },
  snakeman: { hp: 205, atk: 40, def: 10, speed: 96, radius: 13, exp: 115, silver: 45, coreChance: 0.65, herbChance: 0.35 },
  medusa: { hp: 1180, atk: 62, def: 18, speed: 88, radius: 24, exp: 860, silver: 420, coreChance: 1.0, herbChance: 1.0 },
  lizard: { hp: 290, atk: 46, def: 14, speed: 90, radius: 15, exp: 145, silver: 55, coreChance: 0.7, herbChance: 0.4 },
  bandit: { hp: 270, atk: 44, def: 13, speed: 104, radius: 13, exp: 140, silver: 60, coreChance: 0.65, herbChance: 0.3 },
  flameboss: { hp: 1680, atk: 78, def: 22, speed: 84, radius: 26, exp: 1300, silver: 640, coreChance: 1.0, herbChance: 1.0 },
};

function spawnEnemy(spec: EnemySpawn): EnemyEntity {
  const t = ENEMY_TEMPLATES[spec.kind];
  return {
    id: spec.id,
    spawnId: spec.id,
    kind: spec.kind,
    name: spec.name,
    x: spec.x,
    y: spec.y,
    homeX: spec.x,
    homeY: spec.y,
    dir: 'down',
    hp: t.hp,
    maxHp: t.hp,
    atk: t.atk,
    def: t.def,
    speed: t.speed,
    radius: t.radius,
    exp: t.exp,
    silver: t.silver,
    coreChance: t.coreChance,
    herbChance: t.herbChance,
    elite: Boolean(spec.elite),
    boss: Boolean(spec.boss),
    phase: 1,
    aiState: 'idle',
    aiTimer: 0.4,
    attackCd: 1.0,
    attackTargetX: spec.x,
    attackTargetY: spec.y,
    hitFlash: 0,
    walkTime: 0,
    vx: 0,
    vy: 0,
    dead: false,
    respawnTimer: 0,
    respawnSec: spec.respawnSec ?? 0,
  };
}

function dist(x1: number, y1: number, x2: number, y2: number): number {
  return Math.hypot(x2 - x1, y2 - y1);
}

function angleOfDir(dir: HeroState['dir']): number {
  if (dir === 'right') return 0;
  if (dir === 'down') return Math.PI / 2;
  if (dir === 'left') return Math.PI;
  return -Math.PI / 2;
}

export class RpgEngine {
  mapId: MapId = 'wutan';
  map: MapData = MAPS.wutan;
  hero: HeroState;
  quest: QuestProgress;
  enemies: EnemyEntity[] = [];
  herbs: HerbEntity[] = [];
  loot: LootDrop[] = [];
  projectiles: Projectile[] = [];
  telegraphs: TelegraphZone[] = [];
  slashes: SlashArc[] = [];
  particles: Particle[] = [];
  texts: FloatingText[] = [];
  dialogue: DialogueState | null = null;
  toast: string | null = null;
  toastTimer = 0;
  time = 0;
  hitStop = 0;
  shakeTimer = 0;
  shakeMag = 0;
  dead = false;
  deadTimer = 0;
  victory = false;
  victoryTitle = '云岚之巅 · 首章大捷！';
  victoryText = '';
  chapterCleared = false;
  onSaveRequest?: () => void;
  onSound?: (sfx: SfxName) => void;
  private nextId = 1;

  constructor(save?: RpgSaveData) {
    this.quest = initialQuest();
    this.hero = this.createDefaultHero();
    if (save) this.importSave(save);
    else this.enterMap('wutan', MAPS.wutan.spawnX, MAPS.wutan.spawnY, false);
  }

  private createDefaultHero(): HeroState {
    const r = realmOf(0);
    return {
      x: MAPS.wutan.spawnX,
      y: MAPS.wutan.spawnY,
      dir: 'down',
      hp: r.maxHp,
      maxHp: r.maxHp,
      qi: r.maxQi,
      maxQi: r.maxQi,
      exp: 0,
      realmIndex: 0,
      silver: 40,
      herbs: 2,
      cores: 0,
      potions: 3,
      weaponLevel: 0,
      armorLevel: 0,
      skillLevel: 0,
      hasFlameSkill: false,
      flameLevel: 0,
      fires: [],
      walkTime: 0,
      moving: false,
      attackTimer: 0,
      attackCd: 0,
      comboStep: 0,
      comboReset: 0,
      skill1Cd: 0,
      skill2Cd: 0,
      shieldCd: 0,
      shieldTimer: 0,
      dodgeCd: 0,
      dodgeTimer: 0,
      dodgeVx: 0,
      dodgeVy: 0,
      invulnTimer: 0,
      hitFlash: 0,
      kills: 0,
    };
  }

  get heroAtk(): number {
    return realmOf(this.hero.realmIndex).atk + this.hero.weaponLevel * 10;
  }

  get heroDef(): number {
    return realmOf(this.hero.realmIndex).def + this.hero.armorLevel * 5;
  }

  get skillMultiplier(): number {
    return 1 + this.hero.skillLevel * 0.18;
  }

  get unlockedMaps(): MapId[] {
    const list: MapId[] = ['wutan', 'forest'];
    if (this.quest.lionDefeated || this.quest.flags.includes('lionDefeated') || this.quest.visitedMaps.includes('yunlan')) {
      list.push('yunlan');
    }
    if (this.quest.yunshanDefeated || this.quest.flags.includes('yunshanDefeated') || this.quest.visitedMaps.includes('desert')) {
      list.push('desert');
    }
    if (this.quest.medusaDefeated || this.quest.flags.includes('medusaDefeated') || this.quest.visitedMaps.includes('academy')) {
      list.push('academy');
    }
    return list;
  }

  private syncHeroCaps() {
    const r = realmOf(this.hero.realmIndex);
    this.hero.maxHp = r.maxHp + this.hero.armorLevel * 35;
    this.hero.maxQi = r.maxQi;
    this.hero.hp = Math.min(this.hero.hp, this.hero.maxHp);
    this.hero.qi = Math.min(this.hero.qi, this.hero.maxQi);
  }

  enterMap(mapId: MapId, x?: number, y?: number, notify = true) {
    this.mapId = mapId;
    this.map = MAPS[mapId];
    this.hero.x = x ?? this.map.spawnX;
    this.hero.y = y ?? this.map.spawnY;
    if (!this.quest.visitedMaps.includes(mapId)) {
      this.quest.visitedMaps.push(mapId);
    }
    this.enemies = this.map.enemies.map(spawnEnemy);
    this.herbs = this.map.herbs.map((h) => ({ id: h.id, x: h.x, y: h.y, ready: true, respawnTimer: 0 }));
    this.loot = [];
    this.projectiles = [];
    this.telegraphs = [];
    this.slashes = [];
    this.particles = [];
    this.texts = [];
    if (notify) this.showToast(`踏入「${this.map.name}」`);
    this.onSaveRequest?.();
  }

  fastTravel(mapId: MapId): boolean {
    if (!this.unlockedMaps.includes(mapId)) {
      this.showToast('尚未解锁该区域，请先击败前置 Boss');
      return false;
    }
    this.dialogue = null;
    this.victory = false;
    this.enterMap(mapId);
    this.onSound?.('dodge');
    return true;
  }

  showToast(msg: string, sec = 2.6) {
    this.toast = msg;
    this.toastTimer = sec;
  }

  private addText(x: number, y: number, text: string, color: string, scale = 1) {
    let ny = y;
    for (const existing of this.texts) {
      if (Math.abs(existing.x - x) < 54 && Math.abs(existing.y - ny) < 18) {
        ny -= 18;
      }
    }
    this.texts.push({ x, y: ny, vy: -36, text, color, life: 0.9, maxLife: 0.9, scale });
  }

  private burst(x: number, y: number, color: string, count = 8, speed = 85, size = 3) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 12,
        size,
        color,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        gravity: 40,
      });
    }
  }

  private shake(mag: number, duration = 0.14) {
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  private moveWithSlide(x: number, y: number, dx: number, dy: number, radius: number): [number, number] {
    let nx = x;
    let ny = y;
    if (dx !== 0 && canStand(this.map, nx + dx, ny, radius)) nx += dx;
    if (dy !== 0 && canStand(this.map, nx, ny + dy, radius)) ny += dy;
    return [nx, ny];
  }

  private nearestEnemy(maxRange = 200): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestD = maxRange;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = dist(this.hero.x, this.hero.y, e.x, e.y);
      if (d < bestD) {
        best = e;
        bestD = d;
      }
    }
    return best;
  }

  private faceAngle(angle: number) {
    const ax = Math.abs(Math.cos(angle));
    const ay = Math.abs(Math.sin(angle));
    if (ax >= ay) this.hero.dir = Math.cos(angle) >= 0 ? 'right' : 'left';
    else this.hero.dir = Math.sin(angle) >= 0 ? 'down' : 'up';
  }

  attack(): boolean {
    if (this.dead || this.dialogue || this.hero.attackCd > 0) return false;
    const h = this.hero;
    const target = this.nearestEnemy(98);
    const angle = target ? Math.atan2(target.y - h.y, target.x - h.x) : angleOfDir(h.dir);
    this.faceAngle(angle);

    h.comboStep = h.comboReset > 0 ? (h.comboStep + 1) % 3 : 0;
    h.comboReset = 0.85;
    h.attackCd = h.comboStep === 2 ? 0.34 : 0.23;
    h.attackTimer = 0.22;

    const mult = h.comboStep === 2 ? 1.38 : h.comboStep === 1 ? 1.12 : 1.0;
    const radius = h.comboStep === 2 ? 58 : 48;
    const color = h.comboStep === 2 ? '#ffd166' : '#f4f7fb';
    this.slashes.push({
      id: this.nextId++,
      x: h.x + Math.cos(angle) * 16,
      y: h.y + Math.sin(angle) * 16,
      angle,
      radius,
      timer: 0.19,
      duration: 0.19,
      color,
      heavy: h.comboStep === 2,
    });
    this.onSound?.(h.comboStep === 2 ? 'heavySlash' : 'slash');

    const [lx, ly] = this.moveWithSlide(h.x, h.y, Math.cos(angle) * 8, Math.sin(angle) * 8, 10);
    h.x = lx;
    h.y = ly;

    let hitAny = false;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = dist(h.x, h.y, e.x, e.y);
      if (d > radius + e.radius) continue;
      const ea = Math.atan2(e.y - h.y, e.x - h.x);
      let diff = Math.abs(ea - angle);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff <= 1.25 || d < 28) {
        this.damageEnemy(e, this.heroAtk * mult, Math.cos(ea) * (h.comboStep === 2 ? 150 : 90), Math.sin(ea) * (h.comboStep === 2 ? 150 : 90), h.comboStep === 2);
        hitAny = true;
      }
    }
    if (hitAny) {
      this.hitStop = h.comboStep === 2 ? 0.042 : 0.022;
      this.shake(h.comboStep === 2 ? 5 : 2.5, 0.1);
    }
    return true;
  }

  skill1(): boolean {
    const h = this.hero;
    if (this.dead || this.dialogue || h.skill1Cd > 0) return false;
    if (h.qi < 20) {
      this.showToast('斗气不足（需要 20）', 1.4);
      return false;
    }
    h.qi -= 20;
    h.skill1Cd = 4.0;
    const target = this.nearestEnemy(165);
    const angle = target ? Math.atan2(target.y - h.y, target.x - h.x) : angleOfDir(h.dir);
    this.faceAngle(angle);

    for (let i = 0; i < 4; i++) {
      const [nx, ny] = this.moveWithSlide(h.x, h.y, Math.cos(angle) * 14, Math.sin(angle) * 14, 10);
      h.x = nx;
      h.y = ny;
      this.burst(h.x, h.y, '#ffb703', 3, 45, 3);
    }

    this.slashes.push({
      id: this.nextId++,
      x: h.x + Math.cos(angle) * 20,
      y: h.y + Math.sin(angle) * 20,
      angle,
      radius: 78,
      timer: 0.28,
      duration: 0.28,
      color: '#ff9f1c',
      heavy: true,
    });
    this.onSound?.('blast');
    this.shake(7, 0.18);
    this.hitStop = 0.045;
    this.addText(h.x, h.y - 26, '八极崩!', '#ffd166', 1.15);

    const dmg = this.heroAtk * 2.25 * this.skillMultiplier;
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (dist(h.x, h.y, e.x, e.y) <= 86 + e.radius) {
        const ea = Math.atan2(e.y - h.y, e.x - h.x);
        this.damageEnemy(e, dmg, Math.cos(ea) * 200, Math.sin(ea) * 200, true);
      }
    }
    return true;
  }

  skill2(): boolean {
    const h = this.hero;
    if (this.dead || this.dialogue || h.skill2Cd > 0) return false;
    if (!h.hasFlameSkill) {
      this.showToast('先去乌坦城找药老领受【异火莲华】', 2.0);
      return false;
    }
    if (h.qi < 35) {
      this.showToast('斗气不足（需要 35）', 1.4);
      return false;
    }
    h.qi -= 35;
    h.skill2Cd = 7.6;
    const target = this.nearestEnemy(240);
    const angle = target ? Math.atan2(target.y - h.y, target.x - h.x) : angleOfDir(h.dir);
    this.faceAngle(angle);
    const lx = target ? target.x : h.x + Math.cos(angle) * 76;
    const ly = target ? target.y : h.y + Math.sin(angle) * 76;
    const flv = (h.flameLevel || 1) as 1 | 2 | 3;
    const radius = flv === 3 ? 102 : flv === 2 ? 88 : 72;
    const mult = (flv === 3 ? 1.65 : flv === 2 ? 1.35 : 1.15) * this.skillMultiplier;
    const ticks = flv === 3 ? 4 : 3;
    const title = flv === 3 ? '三火帝炎莲华!' : flv === 2 ? '双火佛怒莲华!' : '异火莲华!';
    const color = flv === 3 ? '#e0aaff' : flv === 2 ? '#ff9f1c' : '#72efdd';

    this.telegraphs.push({
      id: this.nextId++,
      kind: 'lotus',
      x: lx,
      y: ly,
      radius,
      timer: 0,
      duration: ticks * 0.55 + 0.35,
      damage: this.heroAtk * mult,
      from: 'hero',
      flameLevel: flv,
      tickTimer: 0.05,
      ticksLeft: ticks,
    });
    this.onSound?.('flame');
    this.burst(lx, ly, color, 14 + flv * 4, 95, 4);
    this.addText(h.x, h.y - 26, title, color, 1.2);
    this.shake(5 + flv, 0.16);
    return true;
  }

  skill3(): boolean {
    // 斗气护铠：4.5秒减伤60%并反震45%伤害
    const h = this.hero;
    if (this.dead || this.dialogue || h.shieldCd > 0) return false;
    if (h.qi < 25) {
      this.showToast('斗气不足（需要 25）', 1.4);
      return false;
    }
    h.qi -= 25;
    h.shieldCd = 9.0;
    h.shieldTimer = 4.5;
    this.onSound?.('shield');
    this.burst(h.x, h.y, '#ffd166', 14, 85, 3);
    this.addText(h.x, h.y - 28, '斗气护铠!', '#ffe299', 1.1);
    return true;
  }

  dodge(input?: InputState): boolean {
    const h = this.hero;
    if (this.dead || this.dialogue || h.dodgeCd > 0) return false;
    if (h.qi < 10) {
      this.showToast('斗气不足（需要 10）', 1.2);
      return false;
    }
    h.qi -= 10;
    h.dodgeCd = 1.7;
    h.dodgeTimer = 0.2;
    h.invulnTimer = 0.32;
    let dx = input?.moveX ?? 0;
    let dy = input?.moveY ?? 0;
    const len = Math.hypot(dx, dy);
    if (len < 0.1) {
      const a = angleOfDir(h.dir);
      dx = Math.cos(a);
      dy = Math.sin(a);
    } else {
      dx /= len;
      dy /= len;
    }
    h.dodgeVx = dx * 430;
    h.dodgeVy = dy * 430;
    this.onSound?.('dodge');
    this.burst(h.x, h.y, '#80ed99', 10, 60, 3);
    return true;
  }

  usePotion(): boolean {
    const h = this.hero;
    if (this.dead || h.potions <= 0 || h.hp >= h.maxHp) return false;
    h.potions -= 1;
    const gain = Math.round(h.maxHp * 0.48);
    h.hp = Math.min(h.maxHp, h.hp + gain);
    this.onSound?.('pickup');
    this.addText(h.x, h.y - 22, `+${gain}`, '#6ef5a4', 1.1);
    this.burst(h.x, h.y, '#52e093', 10, 65, 3);
    this.onSaveRequest?.();
    return true;
  }

  tryBreakthrough(): boolean {
    const r = realmOf(this.hero.realmIndex);
    if (this.hero.realmIndex >= MAX_REALM_INDEX || this.hero.exp < r.needExp) return false;
    this.hero.exp -= r.needExp;
    this.hero.realmIndex += 1;
    this.syncHeroCaps();
    this.hero.hp = this.hero.maxHp;
    this.hero.qi = this.hero.maxQi;
    const nr = realmOf(this.hero.realmIndex);
    this.onSound?.('breakthrough');
    this.burst(this.hero.x, this.hero.y, '#ffd166', 26, 145, 4);
    this.addText(this.hero.x, this.hero.y - 36, `突破 · ${nr.name}!`, '#ffe66d', 1.25);
    this.shake(6, 0.25);
    this.showToast(`成功突破至【${nr.name}】！`, 3.2);
    this.onSaveRequest?.();
    return true;
  }

  craft(recipeId: 'huqi' | 'juqi' | 'pozhang' | 'huangji'): { ok: boolean; msg: string } {
    const rec = RECIPES.find((x) => x.id === recipeId);
    if (!rec) return { ok: false, msg: '丹方不存在' };
    if (this.hero.herbs < rec.herbs || this.hero.cores < rec.cores || this.hero.silver < rec.silver) {
      return { ok: false, msg: '材料不足' };
    }
    this.hero.herbs -= rec.herbs;
    this.hero.cores -= rec.cores;
    this.hero.silver -= rec.silver;
    if (rec.id === 'huqi') {
      this.hero.potions += 2;
      this.showToast('炼成【回气丹】×2！');
    } else if (rec.id === 'juqi') {
      this.grantExp(120);
      this.showToast('服下【聚气散】，修为 +120！');
    } else if (rec.id === 'pozhang') {
      this.grantExp(280);
      this.hero.hp = this.hero.maxHp;
      this.hero.qi = this.hero.maxQi;
      this.showToast('服下【破障丹】，修为 +280 并回满状态！');
    } else {
      this.grantExp(520);
      this.hero.hp = this.hero.maxHp;
      this.hero.qi = this.hero.maxQi;
      this.showToast('服下【皇极丹】，修为 +520 并回满状态！');
    }
    this.onSound?.('craft');
    this.burst(this.hero.x, this.hero.y, '#72efdd', 16, 95, 3);
    this.onSaveRequest?.();
    return { ok: true, msg: '炼丹成功' };
  }

  buyUpgrade(id: 'ruler' | 'armor' | 'flameArt'): { ok: boolean; msg: string } {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return { ok: false, msg: '无此装备' };
    const lv = id === 'ruler' ? this.hero.weaponLevel : id === 'armor' ? this.hero.armorLevel : this.hero.skillLevel;
    if (lv >= def.maxLevel) return { ok: false, msg: '已达最高阶' };
    const cost = upgradeCost(def, lv);
    if (this.hero.silver < cost.silver || this.hero.cores < cost.cores) {
      return { ok: false, msg: '商金或魔核不足' };
    }
    this.hero.silver -= cost.silver;
    this.hero.cores -= cost.cores;
    if (id === 'ruler') this.hero.weaponLevel += 1;
    else if (id === 'armor') {
      this.hero.armorLevel += 1;
      this.syncHeroCaps();
      this.hero.hp = this.hero.maxHp;
    } else {
      this.hero.skillLevel += 1;
    }
    this.onSound?.('craft');
    this.burst(this.hero.x, this.hero.y, '#ffd166', 16, 90, 3);
    this.showToast(`${def.name} 升至 +${lv + 1}！`);
    this.onSaveRequest?.();
    return { ok: true, msg: '升级成功' };
  }

  private grantExp(amount: number) {
    this.hero.exp += amount;
    this.addText(this.hero.x, this.hero.y - 30, `+${amount} 修为`, '#90e0ef', 0.95);
    const r = realmOf(this.hero.realmIndex);
    if (this.hero.realmIndex < MAX_REALM_INDEX && this.hero.exp >= r.needExp) {
      this.showToast('修为已满！点击左上角【突破】晋升境界', 3.0);
    }
  }

  private spawnLoot(x: number, y: number, kind: LootDrop['kind'], amount: number) {
    const a = Math.random() * Math.PI * 2;
    const spd = 48 + Math.random() * 52;
    this.loot.push({
      id: this.nextId++,
      kind,
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      amount,
      life: 30,
    });
  }

  private damageEnemy(e: EnemyEntity, rawDmg: number, kx: number, ky: number, crit: boolean) {
    if (e.dead) return;
    const dmg = Math.max(4, Math.round(rawDmg - e.def * 0.65));
    e.hp = Math.max(0, e.hp - dmg);
    e.hitFlash = 0.14;
    if (!e.boss) {
      const [nx, ny] = this.moveWithSlide(e.x, e.y, kx * 0.08, ky * 0.08, e.radius * 0.7);
      e.x = nx;
      e.y = ny;
    }
    this.onSound?.('hit');
    this.burst(e.x, e.y, crit ? '#ffd166' : '#ffffff', crit ? 10 : 6, 90, crit ? 4 : 3);
    this.addText(e.x + (Math.random() - 0.5) * 14, e.y - e.radius - 6, `${dmg}`, crit ? '#ffd166' : '#ffffff', crit ? 1.2 : 1.0);

    // Boss Phase 2 transitions
    if (e.boss && e.phase === 1 && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
      e.phase = 2;
      this.shake(10, 0.35);
      this.onSound?.('blast');
      if (e.kind === 'yunshan') {
        this.showToast('云山怒喝：风之极 · 陨杀剑阵！', 3.2);
        this.burst(e.x, e.y, '#72efdd', 28, 160, 4);
        this.summonMinions(e, 'disciple', '护宗执事', 2);
      } else if (e.kind === 'medusa') {
        this.showToast('美杜莎女王怒展七彩蛇影！', 3.2);
        this.burst(e.x, e.y, '#ff5c77', 28, 160, 4);
        this.summonMinions(e, 'snakeman', '蛇人近卫', 2);
      } else if (e.kind === 'flameboss') {
        this.showToast('炎蜥统领引爆塔底地火！', 3.2);
        this.burst(e.x, e.y, '#ff9f1c', 32, 175, 4);
        this.summonMinions(e, 'lizard', '岩浆火蜥', 2);
      }
    }

    if (e.hp <= 0) {
      e.dead = true;
      e.respawnTimer = e.respawnSec;
      this.hero.kills += 1;
      this.grantExp(e.exp);
      this.burst(e.x, e.y, e.boss ? '#ffd166' : '#ff6b6b', e.boss ? 28 : 14, e.boss ? 160 : 95, 4);

      // Magnetic loot drops
      this.spawnLoot(e.x, e.y, 'silver', e.silver);
      if (Math.random() < e.coreChance) {
        this.spawnLoot(e.x, e.y, 'core', e.boss ? 2 : 1);
      }
      if (Math.random() < e.herbChance) {
        this.spawnLoot(e.x, e.y, 'herb', 1);
      }
      if (e.boss || Math.random() < 0.14) {
        this.spawnLoot(e.x, e.y, 'potion', e.boss ? 2 : 1);
      }

      if (this.mapId === 'forest' && this.quest.stage === 'forest_hunt') {
        this.quest.forestKills += 1;
        this.checkForestQuest();
      }
      if (this.mapId === 'desert' && this.quest.qinglinStage === 'active') {
        this.quest.qinglinKills += 1;
        if (this.quest.qinglinKills === 3) {
          this.showToast('已击退 3 只沙海魔兽，可回石漠城找青鳞交差');
        }
      }
      if (e.kind === 'lion') {
        this.quest.lionDefeated = true;
        if (!this.quest.flags.includes('lionDefeated')) this.quest.flags.push('lionDefeated');
        if (this.quest.stage === 'lion_boss' || this.quest.stage === 'forest_hunt') {
          this.quest.stage = 'yunshan';
        }
        this.onSound?.('bossVictory');
        this.showToast('击败【紫晶幼狮】！东北云岚山传送阵已开启', 3.6);
        this.onSaveRequest?.();
      } else if (e.kind === 'yunshan') {
        this.quest.yunshanDefeated = true;
        if (!this.quest.flags.includes('yunshanDefeated')) this.quest.flags.push('yunshanDefeated');
        if (!this.quest.medusaDefeated) this.quest.stage = 'desert_medusa';
        this.onSound?.('bossVictory');
        this.victory = true;
        this.victoryTitle = '云岚之巅 · 首章大捷！';
        this.victoryText = '云山已败退！乌坦城南门【塔戈尔沙漠】现已开启，前往寻找第二种异火【青莲地心火】！';
        this.onSaveRequest?.();
      } else if (e.kind === 'medusa') {
        this.quest.medusaDefeated = true;
        if (!this.quest.flags.includes('medusaDefeated')) this.quest.flags.push('medusaDefeated');
        if (!this.hero.fires.includes('青莲地心火')) this.hero.fires.push('青莲地心火');
        this.hero.hasFlameSkill = true;
        if (this.hero.flameLevel < 2) this.hero.flameLevel = 2;
        if (!this.quest.flameBossDefeated) this.quest.stage = 'academy_tower';
        this.onSound?.('bossVictory');
        this.victory = true;
        this.victoryTitle = '青莲火穴 · 收服异火！';
        this.victoryText = '收服【青莲地心火】！异火莲华蜕变为【双火佛怒莲华】，东南方【迦南内院】传送阵已开启！';
        this.onSaveRequest?.();
      } else if (e.kind === 'flameboss') {
        this.quest.flameBossDefeated = true;
        if (!this.quest.flags.includes('flameBossDefeated')) this.quest.flags.push('flameBossDefeated');
        if (!this.hero.fires.includes('陨落心炎')) this.hero.fires.push('陨落心炎');
        this.hero.hasFlameSkill = true;
        this.hero.flameLevel = 3;
        this.quest.stage = 'clear';
        this.chapterCleared = true;
        this.onSound?.('bossVictory');
        this.victory = true;
        this.victoryTitle = '天焚炼气塔 · 三火归一！';
        this.victoryText = '降服【陨落心炎】！异火莲华进化为【三火帝炎莲华】，双章全部通关！';
        this.onSaveRequest?.();
      }
    }
  }

  private summonMinions(boss: EnemyEntity, kind: EnemyKind, name: string, count: number) {
    if (this.enemies.some((x) => x.summoned && !x.dead)) return;
    for (let i = 0; i < count; i++) {
      const offset = i === 0 ? -80 : 80;
      const sum = spawnEnemy({
        id: `${boss.kind}-sum-${this.nextId++}`,
        kind,
        name,
        x: boss.x + offset,
        y: boss.y + 42,
      });
      sum.summoned = true;
      this.enemies.push(sum);
    }
  }

  private damageHero(rawDmg: number, attacker?: EnemyEntity) {
    const h = this.hero;
    if (this.dead || h.invulnTimer > 0) return;
    const base = Math.max(3, Math.round(rawDmg - this.heroDef * 0.55));
    const dmg = h.shieldTimer > 0 ? Math.max(1, Math.round(base * 0.4)) : base;
    h.hp = Math.max(0, h.hp - dmg);
    h.invulnTimer = 0.55;
    h.hitFlash = 0.2;
    this.onSound?.('hurt');
    this.shake(h.shieldTimer > 0 ? 3 : 6, 0.14);
    this.addText(h.x, h.y - 24, h.shieldTimer > 0 ? `护铠 -${dmg}` : `-${dmg}`, h.shieldTimer > 0 ? '#ffe299' : '#ff5c77', 1.05);
    this.burst(h.x, h.y, h.shieldTimer > 0 ? '#ffd166' : '#ff5c77', 8, 70, 3);

    // Shield reflects damage to attacker or nearest enemy
    if (h.shieldTimer > 0) {
      const target = attacker && !attacker.dead ? attacker : this.nearestEnemy(95);
      if (target) {
        this.damageEnemy(target, Math.max(8, Math.round(rawDmg * 0.45)), 0, 0, false);
      }
    }

    if (h.hp <= 0) {
      this.dead = true;
      this.deadTimer = 2.2;
      this.showToast('重伤昏迷，正被送回乌坦城休养…', 2.4);
    }
  }

  private checkForestQuest() {
    if (this.quest.stage === 'forest_hunt' && this.quest.forestKills >= 3 && this.quest.herbsPicked >= 2) {
      this.quest.stage = this.quest.lionDefeated ? 'yunshan' : 'lion_boss';
      this.showToast('山脉历练完成！前往北洞窟挑战【紫晶幼狮】', 3.4);
      this.onSaveRequest?.();
    }
  }

  findInteractTarget(): InteractTarget | null {
    const h = this.hero;
    let best: InteractTarget | null = null;
    let bestD = 58;
    const consider = (t: InteractTarget, range = 58) => {
      const d = dist(h.x, h.y, t.x, t.y);
      if (d < range && d < bestD) {
        best = t;
        bestD = d;
      }
    };
    for (const npc of this.map.npcs) consider({ kind: 'npc', id: npc.id, label: `交谈 · ${npc.name}`, x: npc.x, y: npc.y }, 62);
    for (const herb of this.herbs) if (herb.ready) consider({ kind: 'herb', id: herb.id, label: '采集灵草', x: herb.x, y: herb.y }, 46);
    for (const c of this.map.chests) {
      if (!this.quest.openedChests.includes(c.id)) consider({ kind: 'chest', id: c.id, label: `开启${c.label}`, x: c.x, y: c.y }, 52);
    }
    for (const p of this.map.props) if (p.interact) consider({ kind: p.interact, id: p.id, label: p.label || '交互', x: p.x, y: p.y }, 58);
    for (const pt of this.map.portals) consider({ kind: 'portal', id: pt.id, label: pt.label, x: pt.x, y: pt.y }, 54);
    return best;
  }

  interact(): 'none' | 'dialogue' | 'alchemy' | 'shop' | 'action' {
    if (this.dead) return 'none';
    if (this.dialogue) return 'dialogue';
    const t = this.findInteractTarget();
    if (!t) return 'none';
    if (t.kind === 'npc') {
      const npc = this.map.npcs.find((n) => n.id === t.id)!;
      this.dialogue = buildDialogue(npc, this.quest, this.hero.hasFlameSkill);
      return 'dialogue';
    }
    if (t.kind === 'cauldron') return 'alchemy';
    if (t.kind === 'meditate') {
      this.hero.hp = this.hero.maxHp;
      this.hero.qi = this.hero.maxQi;
      this.onSound?.('pickup');
      this.burst(this.hero.x, this.hero.y, '#72efdd', 18, 80, 3);
      this.addText(this.hero.x, this.hero.y - 28, '气血斗气全满', '#72efdd', 1.0);
      this.showToast('打坐周天运转完毕，状态已恢复全满');
      return 'action';
    }
    if (t.kind === 'herb') {
      const herb = this.herbs.find((x) => x.id === t.id);
      if (herb && herb.ready) {
        herb.ready = false;
        herb.respawnTimer = 35;
        this.hero.herbs += 1;
        this.onSound?.('pickup');
        this.grantExp(24);
        this.addText(herb.x, herb.y - 16, '灵草 +1', '#80ed99', 0.95);
        this.burst(herb.x, herb.y, '#80ed99', 8, 55, 3);
        if (this.quest.stage === 'forest_hunt') {
          this.quest.herbsPicked += 1;
          this.checkForestQuest();
        }
        if (this.quest.yixianStage === 'active') {
          this.quest.yixianHerbs += 1;
          if (this.quest.yixianHerbs === 3) this.showToast('已采齐 3 株灵草！可回青山营地找小医仙交差');
        }
      }
      return 'action';
    }
    if (t.kind === 'chest') {
      const c = this.map.chests.find((x) => x.id === t.id);
      if (c && !this.quest.openedChests.includes(c.id)) {
        this.quest.openedChests.push(c.id);
        this.hero.silver += c.silver;
        this.hero.herbs += c.herbs;
        this.hero.cores += c.cores;
        this.hero.potions += c.potions;
        this.onSound?.('craft');
        this.grantExp(c.exp);
        this.burst(c.x, c.y, '#ffd166', 18, 95, 4);
        this.showToast(`开启${c.label}：商金+${c.silver} 灵草+${c.herbs} 丹药+${c.potions}`);
        this.onSaveRequest?.();
      }
      return 'action';
    }
    if (t.kind === 'portal') {
      const pt = this.map.portals.find((x) => x.id === t.id)!;
      if (pt.requireFlag && !this.quest.flags.includes(pt.requireFlag)) {
        this.showToast(pt.lockedHint || '前方禁制尚未解除', 2.6);
        return 'action';
      }
      this.enterMap(pt.toMap, pt.toX, pt.toY);
      this.onSound?.('dodge');
      return 'action';
    }
    return 'none';
  }

  chooseDialogue(choice: DialogueChoice): 'close' | 'alchemy' | 'shop' {
    this.dialogue = null;
    if (choice.action === 'open_alchemy') return 'alchemy';
    if (choice.action === 'open_shop') return 'shop';
    if (choice.action === 'heal_free') {
      this.hero.hp = this.hero.maxHp;
      this.hero.qi = this.hero.maxQi;
      this.onSound?.('pickup');
      this.burst(this.hero.x, this.hero.y, '#6ef5a4', 16, 80, 3);
      this.showToast('气血与斗气已恢复全满');
    } else if (choice.action === 'accept_yaolao') {
      this.hero.hasFlameSkill = true;
      if (this.hero.flameLevel < 1) this.hero.flameLevel = 1;
      this.quest.stage = 'forest_hunt';
      this.hero.potions += 2;
      this.grantExp(50);
      this.onSound?.('breakthrough');
      this.showToast('习得【异火莲华】！东门外魔兽山脉可前往历练', 3.4);
      this.onSaveRequest?.();
    } else if (choice.action === 'accept_yixian') {
      this.quest.yixianStage = 'active';
      this.quest.yixianHerbs = 0;
      this.showToast('已接下小医仙委托：采集 3 株灵草');
      this.onSaveRequest?.();
    } else if (choice.action === 'complete_yixian') {
      this.quest.yixianStage = 'done';
      this.hero.silver += 80;
      this.hero.potions += 3;
      this.grantExp(100);
      this.onSound?.('craft');
      this.showToast('完成小医仙委托：商金+80 回气丹+3 修为+100');
      this.onSaveRequest?.();
    } else if (choice.action === 'accept_qinglin') {
      this.quest.qinglinStage = 'active';
      this.quest.qinglinKills = 0;
      this.showToast('已接下青鳞委托：击退 3 只沙海魔兽');
      this.onSaveRequest?.();
    } else if (choice.action === 'complete_qinglin') {
      this.quest.qinglinStage = 'done';
      this.hero.silver += 120;
      this.hero.cores += 2;
      this.grantExp(160);
      this.onSound?.('craft');
      this.showToast('完成青鳞委托：商金+120 魔核+2 修为+160');
      this.onSaveRequest?.();
    } else if (choice.action === 'ziyan_trade') {
      if (this.hero.herbs < 3) {
        this.showToast('灵草不足 3 株哦，再采几株吧');
      } else {
        this.hero.herbs -= 3;
        this.hero.potions += 2;
        this.grantExp(180);
        this.onSound?.('pickup');
        this.showToast('紫妍心满意足：修为+180 回气丹+2！');
        this.onSaveRequest?.();
      }
    } else if (choice.action === 'enter_yunlan') {
      this.enterMap('yunlan');
    } else if (choice.action === 'enter_desert') {
      this.enterMap('desert');
    } else if (choice.action === 'enter_academy') {
      this.enterMap('academy');
    }
    return 'close';
  }

  respawnCurrentBoss() {
    this.victory = false;
    this.enterMap(this.mapId);
  }

  step(rawDt: number, input: InputState) {
    const dt = Math.min(0.05, Math.max(0, rawDt));
    this.time += dt;
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast = null;
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      if (this.shakeTimer <= 0) this.shakeMag = 0;
    }
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      return;
    }

    const h = this.hero;
    if (this.dead) {
      this.deadTimer -= dt;
      if (this.deadTimer <= 0) {
        this.dead = false;
        h.hp = h.maxHp;
        h.qi = h.maxQi;
        this.enterMap('wutan', MAPS.wutan.spawnX, MAPS.wutan.spawnY, false);
        this.showToast('已在乌坦城苏醒，整备后再战！');
      }
      this.updateVfx(dt);
      return;
    }

    h.attackCd = Math.max(0, h.attackCd - dt);
    h.attackTimer = Math.max(0, h.attackTimer - dt);
    h.comboReset = Math.max(0, h.comboReset - dt);
    h.skill1Cd = Math.max(0, h.skill1Cd - dt);
    h.skill2Cd = Math.max(0, h.skill2Cd - dt);
    h.shieldCd = Math.max(0, h.shieldCd - dt);
    h.shieldTimer = Math.max(0, h.shieldTimer - dt);
    h.dodgeCd = Math.max(0, h.dodgeCd - dt);
    h.invulnTimer = Math.max(0, h.invulnTimer - dt);
    h.hitFlash = Math.max(0, h.hitFlash - dt);
    const qiRegen = (this.mapId === 'wutan' ? 14 : 8) * (h.flameLevel === 3 ? 1.5 : 1);
    h.qi = Math.min(h.maxQi, h.qi + dt * qiRegen);

    if (!this.dialogue && !this.victory) {
      if (h.dodgeTimer > 0) {
        h.dodgeTimer -= dt;
        const [nx, ny] = this.moveWithSlide(h.x, h.y, h.dodgeVx * dt, h.dodgeVy * dt, 10);
        h.x = nx;
        h.y = ny;
        if (Math.random() < 0.7) {
          this.particles.push({ x: h.x, y: h.y, vx: 0, vy: -5, size: 5, color: '#72efdd', life: 0.16, maxLife: 0.16 });
        }
      } else {
        let mx = input.moveX;
        let my = input.moveY;
        const len = Math.hypot(mx, my);
        if (len > 0.12) {
          const mag = Math.min(1, len);
          mx = (mx / len) * mag;
          my = (my / len) * mag;
          const speed = 156;
          const [nx, ny] = this.moveWithSlide(h.x, h.y, mx * speed * dt, my * speed * dt, 10);
          h.x = nx;
          h.y = ny;
          h.moving = true;
          h.walkTime += dt;
          if (Math.abs(mx) >= Math.abs(my)) h.dir = mx > 0 ? 'right' : 'left';
          else h.dir = my > 0 ? 'down' : 'up';
        } else {
          h.moving = false;
        }
      }

      for (const pt of this.map.portals) {
        if (dist(h.x, h.y, pt.x, pt.y) < 18) {
          if (!pt.requireFlag || this.quest.flags.includes(pt.requireFlag)) {
            this.enterMap(pt.toMap, pt.toX, pt.toY);
            this.onSound?.('dodge');
            return;
          }
        }
      }

      this.updateLoot(dt);
      this.updateEnemies(dt);
      this.updateProjectiles(dt);
      this.updateTelegraphs(dt);
    } else if (this.victory) {
      // Allow Boss loot drops to magnetize smoothly while viewing the victory banner.
      this.updateLoot(dt);
    }

    for (const herb of this.herbs) {
      if (!herb.ready) {
        herb.respawnTimer -= dt;
        if (herb.respawnTimer <= 0) herb.ready = true;
      }
    }

    this.updateVfx(dt);
  }

  private updateLoot(dt: number) {
    const h = this.hero;
    const keep: LootDrop[] = [];
    for (const drop of this.loot) {
      drop.life -= dt;
      if (drop.life <= 0) continue;
      drop.vx *= 0.9;
      drop.vy *= 0.9;
      const d = dist(drop.x, drop.y, h.x, h.y);
      if (d < 105) {
        const pull = 260 * (1 - d / 130 + 0.35);
        drop.vx += ((h.x - drop.x) / Math.max(1, d)) * pull * dt * 8;
        drop.vy += ((h.y - drop.y) / Math.max(1, d)) * pull * dt * 8;
      }
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      if (dist(drop.x, drop.y, h.x, h.y) < 18) {
        this.onSound?.('pickup');
        if (drop.kind === 'silver') {
          h.silver += drop.amount;
          this.addText(h.x, h.y - 16, `商金+${drop.amount}`, '#ffe299', 0.9);
        } else if (drop.kind === 'core') {
          h.cores += drop.amount;
          this.addText(h.x, h.y - 16, `魔核+${drop.amount}`, '#c77dff', 0.95);
        } else if (drop.kind === 'herb') {
          h.herbs += drop.amount;
          this.addText(h.x, h.y - 16, `灵草+${drop.amount}`, '#80ed99', 0.95);
        } else {
          h.potions += drop.amount;
          this.addText(h.x, h.y - 16, `回气丹+${drop.amount}`, '#6ef5a4', 0.95);
        }
        continue;
      }
      keep.push(drop);
    }
    this.loot = keep;
  }

  private updateEnemies(dt: number) {
    const h = this.hero;
    for (const e of this.enemies) {
      if (e.dead) {
        if (e.respawnSec > 0) {
          e.respawnTimer -= dt;
          if (e.respawnTimer <= 0) {
            const reset = spawnEnemy({
              id: e.spawnId,
              kind: e.kind,
              name: e.name,
              x: e.homeX,
              y: e.homeY,
              elite: e.elite,
              boss: e.boss,
              respawnSec: e.respawnSec,
            });
            Object.assign(e, reset);
          }
        }
        continue;
      }
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.attackCd = Math.max(0, e.attackCd - dt);
      const d = dist(e.x, e.y, h.x, h.y);
      const aggro = e.boss ? 270 : 190;

      if (e.aiState === 'windup') {
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) {
          e.aiState = 'recover';
          e.aiTimer = e.boss ? 0.55 : 0.45;
          const a = Math.atan2(e.attackTargetY - e.y, e.attackTargetX - e.x);
          if (e.kind === 'snake' || e.kind === 'disciple' || e.kind === 'snakeman' || e.kind === 'lizard') {
            const kind = e.kind === 'snake' ? 'poison' : e.kind === 'snakeman' ? 'venom' : e.kind === 'lizard' ? 'fire' : 'wind';
            this.projectiles.push({
              id: this.nextId++,
              from: 'enemy',
              kind,
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * (e.kind === 'disciple' ? 215 : 185),
              vy: Math.sin(a) * (e.kind === 'disciple' ? 215 : 185),
              radius: 7,
              damage: e.atk,
              life: 2.0,
            });
          } else if (e.kind === 'yunshan' || e.kind === 'medusa' || e.kind === 'flameboss') {
            const aim = Math.atan2(h.y - e.y, h.x - e.x);
            const shots = e.phase === 2 ? [-0.52, -0.26, 0, 0.26, 0.52] : [-0.28, 0, 0.28];
            const pKind = e.kind === 'medusa' ? 'venom' : e.kind === 'flameboss' ? 'fire' : 'wind';
            for (const off of shots) {
              this.projectiles.push({
                id: this.nextId++,
                from: 'enemy',
                kind: pKind,
                x: e.x,
                y: e.y,
                vx: Math.cos(aim + off) * (e.kind === 'flameboss' ? 245 : 230),
                vy: Math.sin(aim + off) * (e.kind === 'flameboss' ? 245 : 230),
                radius: 8,
                damage: e.atk * 0.85,
                life: 2.2,
              });
            }
          }
        }
        continue;
      }

      if (e.aiState === 'recover') {
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) e.aiState = 'chase';
        continue;
      }

      if (d <= aggro) {
        e.aiState = 'chase';
        const a = Math.atan2(h.y - e.y, h.x - e.x);
        if (Math.abs(Math.cos(a)) >= Math.abs(Math.sin(a))) e.dir = Math.cos(a) >= 0 ? 'right' : 'left';
        else e.dir = Math.sin(a) >= 0 ? 'down' : 'up';

        const keepDist =
          e.kind === 'snake' || e.kind === 'disciple' || e.kind === 'snakeman' || e.kind === 'lizard'
            ? 108
            : e.boss
              ? 96
              : 26;
        if (d > keepDist) {
          const [nx, ny] = this.moveWithSlide(e.x, e.y, Math.cos(a) * e.speed * dt, Math.sin(a) * e.speed * dt, e.radius * 0.7);
          e.x = nx;
          e.y = ny;
          e.walkTime += dt;
        }

        if (e.attackCd <= 0) {
          if ((e.kind === 'wolf' || e.kind === 'scorpion' || e.kind === 'bandit') && d <= 72) {
            e.aiState = 'windup';
            e.aiTimer = 0.44;
            e.attackCd = e.kind === 'bandit' ? 1.55 : 1.8;
            this.telegraphs.push({ id: this.nextId++, kind: 'circle', x: h.x, y: h.y, radius: 36, timer: 0, duration: 0.55, damage: e.atk, from: 'enemy' });
          } else if ((e.kind === 'snake' || e.kind === 'disciple' || e.kind === 'snakeman' || e.kind === 'lizard') && d <= 195) {
            e.aiState = 'windup';
            e.aiTimer = 0.4;
            e.attackCd = 2.15;
            e.attackTargetX = h.x;
            e.attackTargetY = h.y;
          } else if (e.kind === 'lion' && d <= 155) {
            e.aiState = 'windup';
            e.aiTimer = 0.65;
            e.attackCd = 2.35;
            this.telegraphs.push({ id: this.nextId++, kind: 'circle', x: h.x, y: h.y, radius: 56, timer: 0, duration: 0.75, damage: e.atk, from: 'enemy' });
          } else if (e.boss && d <= 250) {
            e.aiState = 'windup';
            e.aiTimer = 0.48;
            e.attackCd = e.phase === 2 ? 1.75 : 2.3;
            this.telegraphs.push({ id: this.nextId++, kind: 'circle', x: h.x, y: h.y, radius: e.phase === 2 ? 70 : 58, timer: 0, duration: 0.85, damage: e.atk * 1.15, from: 'enemy' });
            if (e.kind === 'flameboss' && e.phase === 2) {
              this.telegraphs.push({
                id: this.nextId++,
                kind: 'circle',
                x: h.x + 68,
                y: h.y + 34,
                radius: 52,
                timer: 0,
                duration: 0.95,
                damage: e.atk,
                from: 'enemy',
              });
            }
          }
        }
      } else {
        e.aiState = 'idle';
      }
    }
  }

  private updateProjectiles(dt: number) {
    const alive: Projectile[] = [];
    for (const p of this.projectiles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) continue;
      if (p.from === 'enemy' && dist(p.x, p.y, this.hero.x, this.hero.y) < p.radius + 12) {
        this.damageHero(p.damage);
        continue;
      }
      alive.push(p);
    }
    this.projectiles = alive;
  }

  private updateTelegraphs(dt: number) {
    const keep: TelegraphZone[] = [];
    for (const z of this.telegraphs) {
      z.timer += dt;
      if (z.kind === 'lotus' && z.from === 'hero') {
        z.tickTimer = (z.tickTimer ?? 0) - dt;
        if (z.tickTimer <= 0 && (z.ticksLeft ?? 0) > 0) {
          z.ticksLeft = (z.ticksLeft ?? 1) - 1;
          z.tickTimer = 0.52;
          const burstColor =
            z.ticksLeft === 0 ? '#ffd166' : z.flameLevel === 3 ? '#c77dff' : z.flameLevel === 2 ? '#ff9f1c' : '#2ec4b6';
          this.burst(z.x, z.y, burstColor, z.ticksLeft === 0 ? 20 : 12, 115, 4);
          this.shake(z.ticksLeft === 0 ? 7 : 3, 0.14);
          for (const e of this.enemies) {
            if (e.dead) continue;
            if (dist(z.x, z.y, e.x, e.y) <= z.radius + e.radius) {
              this.damageEnemy(e, z.ticksLeft === 0 ? z.damage * 1.45 : z.damage, 0, 0, z.ticksLeft === 0);
            }
          }
        }
        if (z.timer < z.duration) keep.push(z);
        continue;
      }
      if (z.timer >= z.duration && !z.triggered) {
        z.triggered = true;
        this.burst(z.x, z.y, '#ff5c77', 14, 110, 4);
        this.shake(5, 0.12);
        if (z.from === 'enemy' && dist(z.x, z.y, this.hero.x, this.hero.y) <= z.radius + 8) {
          this.damageHero(z.damage);
        }
        continue;
      }
      if (z.timer < z.duration) keep.push(z);
    }
    this.telegraphs = keep;
  }

  private updateVfx(dt: number) {
    this.slashes = this.slashes.filter((s) => ((s.timer -= dt), s.timer > 0));
    this.particles = this.particles.filter((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gravity) p.vy += p.gravity * dt;
      return p.life > 0;
    });
    this.texts = this.texts.filter((t) => {
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= 0.94;
      return t.life > 0;
    });
  }

  exportSave(): RpgSaveData {
    const h = this.hero;
    return {
      version: 2,
      mapId: this.mapId,
      hero: {
        x: Math.round(h.x),
        y: Math.round(h.y),
        dir: h.dir,
        hp: h.hp,
        qi: h.qi,
        exp: h.exp,
        realmIndex: h.realmIndex,
        silver: h.silver,
        herbs: h.herbs,
        cores: h.cores,
        potions: h.potions,
        weaponLevel: h.weaponLevel,
        armorLevel: h.armorLevel,
        skillLevel: h.skillLevel,
        hasFlameSkill: h.hasFlameSkill,
        flameLevel: h.flameLevel,
        fires: [...h.fires],
        kills: h.kills,
      },
      quest: JSON.parse(JSON.stringify(this.quest)),
      chapterCleared: this.chapterCleared,
    };
  }

  importSave(save: RpgSaveData) {
    if (!save || (save.version !== 1 && save.version !== 2) || !MAPS[save.mapId]) return;
    const baseQ = initialQuest();
    this.quest = {
      ...baseQ,
      ...save.quest,
      visitedMaps: save.quest.visitedMaps?.length
        ? [...new Set(save.quest.visitedMaps)]
        : [...new Set<MapId>(['wutan', save.mapId])],
    };
    if (this.quest.yunshanDefeated && this.quest.stage === 'clear' && !this.quest.medusaDefeated) {
      this.quest.stage = 'desert_medusa';
    }
    this.chapterCleared = Boolean(save.chapterCleared);
    this.hero = {
      ...this.createDefaultHero(),
      ...save.hero,
      skillLevel: save.hero.skillLevel ?? 0,
      flameLevel: save.hero.flameLevel ?? (save.hero.hasFlameSkill ? 1 : 0),
      fires: save.hero.fires ? [...save.hero.fires] : [],
    };
    this.syncHeroCaps();
    this.enterMap(save.mapId, save.hero.x, save.hero.y, false);
  }

  hud(): HudSnapshot {
    const r = realmOf(this.hero.realmIndex);
    const qs = questSummary(this.quest);
    const inter = this.findInteractTarget();
    const activeBoss = this.enemies.find((e) => e.boss && !e.dead && dist(this.hero.x, this.hero.y, e.x, e.y) < 350);
    const bossTitle =
      activeBoss?.kind === 'yunshan'
        ? '云岚宗老宗主'
        : activeBoss?.kind === 'medusa'
          ? '蛇人族女王'
          : activeBoss?.kind === 'flameboss'
            ? '天焚塔底霸主'
            : '魔兽山脉精英';
    return {
      mapId: this.mapId,
      mapName: this.map.name,
      mapSubtitle: this.map.subtitle,
      realmName: r.name,
      realmIndex: this.hero.realmIndex,
      hp: Math.round(this.hero.hp),
      maxHp: this.hero.maxHp,
      qi: Math.round(this.hero.qi),
      maxQi: this.hero.maxQi,
      exp: Math.round(this.hero.exp),
      needExp: r.needExp,
      canBreakthrough: this.hero.realmIndex < MAX_REALM_INDEX && this.hero.exp >= r.needExp,
      atk: this.heroAtk,
      def: this.heroDef,
      silver: this.hero.silver,
      herbs: this.hero.herbs,
      cores: this.hero.cores,
      potions: this.hero.potions,
      weaponLevel: this.hero.weaponLevel,
      armorLevel: this.hero.armorLevel,
      skillLevel: this.hero.skillLevel,
      hasFlameSkill: this.hero.hasFlameSkill,
      flameLevel: this.hero.flameLevel,
      fires: [...this.hero.fires],
      kills: this.hero.kills,
      skill1Cd: Number(this.hero.skill1Cd.toFixed(1)),
      skill2Cd: Number(this.hero.skill2Cd.toFixed(1)),
      shieldCd: Number(this.hero.shieldCd.toFixed(1)),
      shieldActive: this.hero.shieldTimer > 0,
      dodgeCd: Number(this.hero.dodgeCd.toFixed(1)),
      questTitle: qs.title,
      questDetail: qs.detail,
      interactLabel: inter ? inter.label : null,
      boss: activeBoss
        ? { name: activeBoss.name, title: bossTitle, hp: Math.round(activeBoss.hp), maxHp: activeBoss.maxHp, phase: activeBoss.phase }
        : null,
      toast: this.toast,
      dead: this.dead,
      victory: this.victory,
      victoryTitle: this.victoryTitle,
      victoryText: this.victoryText,
      dialogue: this.dialogue,
      unlockedMaps: this.unlockedMaps,
      visitedMaps: [...this.quest.visitedMaps],
      defeatedBosses: {
        lion: this.quest.lionDefeated,
        yunshan: this.quest.yunshanDefeated,
        medusa: this.quest.medusaDefeated,
        flameboss: this.quest.flameBossDefeated,
      },
      minimap: {
        width: this.map.width * TILE_SIZE,
        height: this.map.height * TILE_SIZE,
        heroX: this.hero.x,
        heroY: this.hero.y,
        portals: this.map.portals.map((p) => ({ x: p.x, y: p.y })),
        npcs: this.map.npcs.map((n) => ({ x: n.x, y: n.y, marker: npcHasMarker(n, this.quest) })),
        enemies: this.enemies.filter((e) => !e.dead).map((e) => ({ x: e.x, y: e.y, boss: e.boss })),
      },
    };
  }
}
