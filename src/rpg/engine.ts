import { canStand, MAPS, TILE_SIZE } from './maps.ts';
import { buildDialogue, initialQuest, npcHasMarker, questSummary } from './quests.ts';
import { realmOf, RECIPES, UPGRADES, upgradeCost } from './realms.ts';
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
  wolf: { hp: 72, atk: 15, def: 3, speed: 92, radius: 13, exp: 38, silver: 14, coreChance: 0.4, herbChance: 0.25 },
  snake: { hp: 62, atk: 18, def: 2, speed: 68, radius: 12, exp: 42, silver: 16, coreChance: 0.45, herbChance: 0.35 },
  lion: { hp: 380, atk: 34, def: 9, speed: 84, radius: 22, exp: 210, silver: 110, coreChance: 1.0, herbChance: 0.8 },
  disciple: { hp: 165, atk: 28, def: 8, speed: 88, radius: 13, exp: 78, silver: 30, coreChance: 0.55, herbChance: 0.2 },
  yunshan: { hp: 760, atk: 46, def: 13, speed: 80, radius: 22, exp: 520, silver: 260, coreChance: 1.0, herbChance: 1.0 },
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
  chapterCleared = false;
  onSaveRequest?: () => void;
  private nextId = 1;

  constructor(save?: RpgSaveData) {
    this.quest = initialQuest();
    this.hero = this.createDefaultHero();
    if (save) {
      this.importSave(save);
    } else {
      this.enterMap('wutan', MAPS.wutan.spawnX, MAPS.wutan.spawnY, false);
    }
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
      hasFlameSkill: false,
      walkTime: 0,
      moving: false,
      attackTimer: 0,
      attackCd: 0,
      comboStep: 0,
      comboReset: 0,
      skill1Cd: 0,
      skill2Cd: 0,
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
    this.enemies = this.map.enemies.map(spawnEnemy);
    this.herbs = this.map.herbs.map((h) => ({ id: h.id, x: h.x, y: h.y, ready: true, respawnTimer: 0 }));
    this.projectiles = [];
    this.telegraphs = [];
    this.slashes = [];
    this.particles = [];
    this.texts = [];
    if (notify) this.showToast(`踏入「${this.map.name}」`);
    this.onSaveRequest?.();
  }

  showToast(msg: string, sec = 2.6) {
    this.toast = msg;
    this.toastTimer = sec;
  }

  private addText(x: number, y: number, text: string, color: string, scale = 1) {
    let ny = y;
    for (const existing of this.texts) {
      if (Math.abs(existing.x - x) < 52 && Math.abs(existing.y - ny) < 18) {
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
    if (dx !== 0 && canStand(this.map, nx + dx, ny, radius)) {
      nx += dx;
    }
    if (dy !== 0 && canStand(this.map, nx, ny + dy, radius)) {
      ny += dy;
    }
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
    const target = this.nearestEnemy(96);
    const angle = target ? Math.atan2(target.y - h.y, target.x - h.x) : angleOfDir(h.dir);
    this.faceAngle(angle);

    h.comboStep = h.comboReset > 0 ? (h.comboStep + 1) % 3 : 0;
    h.comboReset = 0.85;
    h.attackCd = h.comboStep === 2 ? 0.36 : 0.24;
    h.attackTimer = 0.22;

    const mult = h.comboStep === 2 ? 1.35 : h.comboStep === 1 ? 1.12 : 1.0;
    const radius = h.comboStep === 2 ? 56 : 46;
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

    // Small forward lunge for crisp ARPG feel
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
      this.hitStop = h.comboStep === 2 ? 0.045 : 0.025;
      this.shake(h.comboStep === 2 ? 5 : 2.5, 0.1);
    }
    return true;
  }

  skill1(): boolean {
    // 八极崩：突进重击 + 气浪冲击
    const h = this.hero;
    if (this.dead || this.dialogue || h.skill1Cd > 0) return false;
    if (h.qi < 20) {
      this.showToast('斗气不足（需要 20）', 1.4);
      return false;
    }
    h.qi -= 20;
    h.skill1Cd = 4.2;
    const target = this.nearestEnemy(160);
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
      radius: 76,
      timer: 0.28,
      duration: 0.28,
      color: '#ff9f1c',
      heavy: true,
    });
    this.shake(7, 0.18);
    this.hitStop = 0.05;
    this.addText(h.x, h.y - 26, '八极崩!', '#ffd166', 1.15);

    for (const e of this.enemies) {
      if (e.dead) continue;
      if (dist(h.x, h.y, e.x, e.y) <= 84 + e.radius) {
        const ea = Math.atan2(e.y - h.y, e.x - h.x);
        this.damageEnemy(e, this.heroAtk * 2.25, Math.cos(ea) * 200, Math.sin(ea) * 200, true);
      }
    }
    return true;
  }

  skill2(): boolean {
    // 异火莲华：青莲火莲三段灼烧爆炸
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
    h.skill2Cd = 8.0;
    const target = this.nearestEnemy(220);
    const angle = target ? Math.atan2(target.y - h.y, target.x - h.x) : angleOfDir(h.dir);
    this.faceAngle(angle);
    const lx = target ? target.x : h.x + Math.cos(angle) * 76;
    const ly = target ? target.y : h.y + Math.sin(angle) * 76;

    this.telegraphs.push({
      id: this.nextId++,
      kind: 'lotus',
      x: lx,
      y: ly,
      radius: 72,
      timer: 0,
      duration: 2.0,
      damage: this.heroAtk * 1.15,
      from: 'hero',
      tickTimer: 0.05,
      ticksLeft: 3,
    });
    this.burst(lx, ly, '#2ec4b6', 14, 90, 4);
    this.addText(h.x, h.y - 26, '异火莲华!', '#72efdd', 1.2);
    this.shake(5, 0.16);
    return true;
  }

  dodge(input?: InputState): boolean {
    // 雷弧三段舞：无敌闪避位移
    const h = this.hero;
    if (this.dead || this.dialogue || h.dodgeCd > 0) return false;
    if (h.qi < 10) {
      this.showToast('斗气不足（需要 10）', 1.2);
      return false;
    }
    h.qi -= 10;
    h.dodgeCd = 1.8;
    h.dodgeTimer = 0.2;
    h.invulnTimer = 0.3;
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
    h.dodgeVx = dx * 420;
    h.dodgeVy = dy * 420;
    this.burst(h.x, h.y, '#80ed99', 10, 60, 3);
    return true;
  }

  usePotion(): boolean {
    const h = this.hero;
    if (this.dead || h.potions <= 0 || h.hp >= h.maxHp) return false;
    h.potions -= 1;
    const gain = Math.round(h.maxHp * 0.48);
    h.hp = Math.min(h.maxHp, h.hp + gain);
    this.addText(h.x, h.y - 22, `+${gain}`, '#6ef5a4', 1.1);
    this.burst(h.x, h.y, '#52e093', 10, 65, 3);
    this.onSaveRequest?.();
    return true;
  }

  tryBreakthrough(): boolean {
    const r = realmOf(this.hero.realmIndex);
    if (this.hero.realmIndex >= 9 || this.hero.exp < r.needExp) return false;
    this.hero.exp -= r.needExp;
    this.hero.realmIndex += 1;
    this.syncHeroCaps();
    this.hero.hp = this.hero.maxHp;
    this.hero.qi = this.hero.maxQi;
    const nr = realmOf(this.hero.realmIndex);
    this.burst(this.hero.x, this.hero.y, '#ffd166', 24, 140, 4);
    this.addText(this.hero.x, this.hero.y - 36, `突破 · ${nr.name}!`, '#ffe66d', 1.25);
    this.shake(6, 0.25);
    this.showToast(`成功突破至【${nr.name}】！`, 3.2);
    this.onSaveRequest?.();
    return true;
  }

  craft(recipeId: 'huqi' | 'juqi' | 'pozhang'): { ok: boolean; msg: string } {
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
    } else {
      this.grantExp(280);
      this.hero.hp = this.hero.maxHp;
      this.hero.qi = this.hero.maxQi;
      this.showToast('服下【破障丹】，修为 +280 并恢复满状态！');
    }
    this.burst(this.hero.x, this.hero.y, '#72efdd', 16, 95, 3);
    this.onSaveRequest?.();
    return { ok: true, msg: '炼丹成功' };
  }

  buyUpgrade(id: 'ruler' | 'armor'): { ok: boolean; msg: string } {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return { ok: false, msg: '无此装备' };
    const lv = id === 'ruler' ? this.hero.weaponLevel : this.hero.armorLevel;
    if (lv >= def.maxLevel) return { ok: false, msg: '已达最高阶' };
    const cost = upgradeCost(def, lv);
    if (this.hero.silver < cost.silver || this.hero.cores < cost.cores) {
      return { ok: false, msg: '商金或魔核不足' };
    }
    this.hero.silver -= cost.silver;
    this.hero.cores -= cost.cores;
    if (id === 'ruler') this.hero.weaponLevel += 1;
    else {
      this.hero.armorLevel += 1;
      this.syncHeroCaps();
      this.hero.hp = this.hero.maxHp;
    }
    this.burst(this.hero.x, this.hero.y, '#ffd166', 16, 90, 3);
    this.showToast(`${def.name} 升至 +${lv + 1}！`);
    this.onSaveRequest?.();
    return { ok: true, msg: '升级成功' };
  }

  private grantExp(amount: number) {
    this.hero.exp += amount;
    this.addText(this.hero.x, this.hero.y - 30, `+${amount} 修为`, '#90e0ef', 0.95);
    const r = realmOf(this.hero.realmIndex);
    if (this.hero.realmIndex < 9 && this.hero.exp >= r.needExp) {
      this.showToast('修为已满！点击左上角【突破】晋升境界', 3.0);
    }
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
    this.burst(e.x, e.y, crit ? '#ffd166' : '#ffffff', crit ? 10 : 6, 90, crit ? 4 : 3);
    this.addText(e.x + (Math.random() - 0.5) * 14, e.y - e.radius - 6, `${dmg}`, crit ? '#ffd166' : '#ffffff', crit ? 1.2 : 1.0);

    // Yun Shan Phase 2 transition
    if (e.kind === 'yunshan' && e.phase === 1 && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
      e.phase = 2;
      this.showToast('云山怒喝：风之极 · 陨杀剑阵！', 3.2);
      this.shake(10, 0.35);
      this.burst(e.x, e.y, '#72efdd', 28, 160, 4);
      // Summon 2 disciples if not yet summoned
      const hasSummon = this.enemies.some((x) => x.summoned && !x.dead);
      if (!hasSummon) {
        for (const offset of [-82, 82]) {
          const sum = spawnEnemy({
            id: `yl-sum-${this.nextId++}`,
            kind: 'disciple',
            name: '护宗执事',
            x: e.x + offset,
            y: e.y + 42,
          });
          sum.summoned = true;
          this.enemies.push(sum);
        }
      }
    }

    if (e.hp <= 0) {
      e.dead = true;
      e.respawnTimer = e.respawnSec;
      this.hero.kills += 1;
      this.hero.silver += e.silver;
      this.grantExp(e.exp);
      this.burst(e.x, e.y, e.boss ? '#ffd166' : '#ff6b6b', e.boss ? 28 : 14, e.boss ? 160 : 95, 4);

      if (Math.random() < e.coreChance) {
        this.hero.cores += e.boss ? 2 : 1;
        this.addText(e.x, e.y - 12, `魔核+${e.boss ? 2 : 1}`, '#c77dff', 0.9);
      }
      if (Math.random() < e.herbChance) {
        this.hero.herbs += 1;
      }

      if (this.mapId === 'forest' && this.quest.stage === 'forest_hunt') {
        this.quest.forestKills += 1;
        this.checkForestQuest();
      }
      if (e.kind === 'lion') {
        this.quest.lionDefeated = true;
        if (!this.quest.flags.includes('lionDefeated')) this.quest.flags.push('lionDefeated');
        if (this.quest.stage === 'lion_boss' || this.quest.stage === 'forest_hunt') {
          this.quest.stage = 'yunshan';
        }
        this.showToast('击败【紫晶幼狮】！东北云岚山传送阵已开启', 3.6);
        this.onSaveRequest?.();
      }
      if (e.kind === 'yunshan') {
        this.quest.yunshanDefeated = true;
        this.quest.stage = 'clear';
        this.chapterCleared = true;
        this.victory = true;
        this.showToast('首章大捷！云山败退！', 4.0);
        this.onSaveRequest?.();
      }
    }
  }

  private damageHero(rawDmg: number) {
    const h = this.hero;
    if (this.dead || h.invulnTimer > 0) return;
    const dmg = Math.max(3, Math.round(rawDmg - this.heroDef * 0.55));
    h.hp = Math.max(0, h.hp - dmg);
    h.invulnTimer = 0.55;
    h.hitFlash = 0.2;
    this.shake(6, 0.16);
    this.addText(h.x, h.y - 24, `-${dmg}`, '#ff5c77', 1.1);
    this.burst(h.x, h.y, '#ff5c77', 8, 70, 3);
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
    for (const npc of this.map.npcs) {
      consider({ kind: 'npc', id: npc.id, label: `交谈 · ${npc.name}`, x: npc.x, y: npc.y }, 62);
    }
    for (const herb of this.herbs) {
      if (herb.ready) consider({ kind: 'herb', id: herb.id, label: '采集灵草', x: herb.x, y: herb.y }, 46);
    }
    for (const c of this.map.chests) {
      if (!this.quest.openedChests.includes(c.id)) {
        consider({ kind: 'chest', id: c.id, label: `开启${c.label}`, x: c.x, y: c.y }, 52);
      }
    }
    for (const p of this.map.props) {
      if (p.interact) {
        consider({ kind: p.interact, id: p.id, label: p.label || '交互', x: p.x, y: p.y }, 58);
      }
    }
    for (const pt of this.map.portals) {
      consider({ kind: 'portal', id: pt.id, label: pt.label, x: pt.x, y: pt.y }, 54);
    }
    return best;
  }

  interact(): 'none' | 'dialogue' | 'alchemy' | 'shop' | 'action' {
    if (this.dead) return 'none';
    if (this.dialogue) {
      return 'dialogue';
    }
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
        this.grantExp(20);
        this.addText(herb.x, herb.y - 16, '灵草 +1', '#80ed99', 0.95);
        this.burst(herb.x, herb.y, '#80ed99', 8, 55, 3);
        if (this.quest.stage === 'forest_hunt') {
          this.quest.herbsPicked += 1;
          this.checkForestQuest();
        }
        if (this.quest.yixianStage === 'active') {
          this.quest.yixianHerbs += 1;
          if (this.quest.yixianHerbs === 3) {
            this.showToast('已采齐 3 株灵草！可回青山营地找小医仙交差');
          }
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
      this.burst(this.hero.x, this.hero.y, '#6ef5a4', 16, 80, 3);
      this.showToast('气血与斗气已恢复全满');
    } else if (choice.action === 'accept_yaolao') {
      this.hero.hasFlameSkill = true;
      this.quest.stage = 'forest_hunt';
      this.hero.potions += 2;
      this.grantExp(50);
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
      this.showToast('完成小医仙委托：商金+80 回气丹+3 修为+100');
      this.onSaveRequest?.();
    } else if (choice.action === 'enter_yunlan') {
      this.enterMap('yunlan');
    }
    return 'close';
  }

  respawnYunshan() {
    this.victory = false;
    this.enterMap('yunlan');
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

    // Cooldowns & natural Qi regen
    h.attackCd = Math.max(0, h.attackCd - dt);
    h.attackTimer = Math.max(0, h.attackTimer - dt);
    h.comboReset = Math.max(0, h.comboReset - dt);
    h.skill1Cd = Math.max(0, h.skill1Cd - dt);
    h.skill2Cd = Math.max(0, h.skill2Cd - dt);
    h.dodgeCd = Math.max(0, h.dodgeCd - dt);
    h.invulnTimer = Math.max(0, h.invulnTimer - dt);
    h.hitFlash = Math.max(0, h.hitFlash - dt);
    h.qi = Math.min(h.maxQi, h.qi + dt * (this.mapId === 'wutan' ? 14 : 7.5));

    // Pause movement during dialogue or victory modal
    if (!this.dialogue && !this.victory) {
      if (h.dodgeTimer > 0) {
        h.dodgeTimer -= dt;
        const [nx, ny] = this.moveWithSlide(h.x, h.y, h.dodgeVx * dt, h.dodgeVy * dt, 10);
        h.x = nx;
        h.y = ny;
        if (Math.random() < 0.7) {
          this.particles.push({
            x: h.x,
            y: h.y,
            vx: 0,
            vy: -5,
            size: 5,
            color: '#72efdd',
            life: 0.16,
            maxLife: 0.16,
          });
        }
      } else {
        let mx = input.moveX;
        let my = input.moveY;
        const len = Math.hypot(mx, my);
        if (len > 0.12) {
          const mag = Math.min(1, len);
          mx = (mx / len) * mag;
          my = (my / len) * mag;
          const speed = 152;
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

      // Auto-enter unlocked portal if player walks directly into its center
      for (const pt of this.map.portals) {
        if (dist(h.x, h.y, pt.x, pt.y) < 18) {
          if (!pt.requireFlag || this.quest.flags.includes(pt.requireFlag)) {
            this.enterMap(pt.toMap, pt.toX, pt.toY);
            return;
          }
        }
      }

      this.updateEnemies(dt);
      this.updateProjectiles(dt);
      this.updateTelegraphs(dt);
    }

    // Herb respawn timers
    for (const herb of this.herbs) {
      if (!herb.ready) {
        herb.respawnTimer -= dt;
        if (herb.respawnTimer <= 0) herb.ready = true;
      }
    }

    this.updateVfx(dt);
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
      const aggro = e.boss ? 260 : 185;

      if (e.aiState === 'windup') {
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) {
          e.aiState = 'recover';
          e.aiTimer = e.boss ? 0.55 : 0.45;
          if (e.kind === 'snake' || e.kind === 'disciple') {
            const a = Math.atan2(e.attackTargetY - e.y, e.attackTargetX - e.x);
            this.projectiles.push({
              id: this.nextId++,
              from: 'enemy',
              kind: e.kind === 'snake' ? 'poison' : 'wind',
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * (e.kind === 'disciple' ? 210 : 175),
              vy: Math.sin(a) * (e.kind === 'disciple' ? 210 : 175),
              radius: 7,
              damage: e.atk,
              life: 2.0,
            });
          } else if (e.kind === 'yunshan') {
            const a = Math.atan2(h.y - e.y, h.x - e.x);
            const shots = e.phase === 2 ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.28, 0, 0.28];
            for (const off of shots) {
              this.projectiles.push({
                id: this.nextId++,
                from: 'enemy',
                kind: 'wind',
                x: e.x,
                y: e.y,
                vx: Math.cos(a + off) * 230,
                vy: Math.sin(a + off) * 230,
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

        const keepDist = e.kind === 'snake' ? 110 : e.kind === 'disciple' ? 105 : e.kind === 'yunshan' ? 95 : 26;
        if (d > keepDist) {
          const [nx, ny] = this.moveWithSlide(e.x, e.y, Math.cos(a) * e.speed * dt, Math.sin(a) * e.speed * dt, e.radius * 0.7);
          e.x = nx;
          e.y = ny;
          e.walkTime += dt;
        }

        if (e.attackCd <= 0) {
          if (e.kind === 'wolf' && d <= 68) {
            e.aiState = 'windup';
            e.aiTimer = 0.45;
            e.attackCd = 1.8;
            this.telegraphs.push({
              id: this.nextId++,
              kind: 'circle',
              x: h.x,
              y: h.y,
              radius: 34,
              timer: 0,
              duration: 0.55,
              damage: e.atk,
              from: 'enemy',
            });
          } else if ((e.kind === 'snake' || e.kind === 'disciple') && d <= 190) {
            e.aiState = 'windup';
            e.aiTimer = 0.4;
            e.attackCd = 2.2;
            e.attackTargetX = h.x;
            e.attackTargetY = h.y;
          } else if (e.kind === 'lion' && d <= 155) {
            e.aiState = 'windup';
            e.aiTimer = 0.65;
            e.attackCd = 2.4;
            this.telegraphs.push({
              id: this.nextId++,
              kind: 'circle',
              x: h.x,
              y: h.y,
              radius: 56,
              timer: 0,
              duration: 0.75,
              damage: e.atk,
              from: 'enemy',
            });
          } else if (e.kind === 'yunshan' && d <= 240) {
            e.aiState = 'windup';
            e.aiTimer = 0.5;
            e.attackCd = e.phase === 2 ? 1.85 : 2.35;
            this.telegraphs.push({
              id: this.nextId++,
              kind: 'circle',
              x: h.x,
              y: h.y,
              radius: e.phase === 2 ? 68 : 56,
              timer: 0,
              duration: 0.85,
              damage: e.atk * 1.15,
              from: 'enemy',
            });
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
      if (p.from === 'enemy') {
        if (dist(p.x, p.y, this.hero.x, this.hero.y) < p.radius + 12) {
          this.damageHero(p.damage);
          continue;
        }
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
          z.tickTimer = 0.55;
          this.burst(z.x, z.y, z.ticksLeft === 0 ? '#ffd166' : '#2ec4b6', z.ticksLeft === 0 ? 18 : 10, 110, 4);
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
    this.slashes = this.slashes.filter((s) => {
      s.timer -= dt;
      return s.timer > 0;
    });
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
      version: 1,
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
        hasFlameSkill: h.hasFlameSkill,
        kills: h.kills,
      },
      quest: JSON.parse(JSON.stringify(this.quest)),
      chapterCleared: this.chapterCleared,
    };
  }

  importSave(save: RpgSaveData) {
    if (!save || save.version !== 1 || !MAPS[save.mapId]) return;
    this.quest = { ...initialQuest(), ...save.quest };
    this.chapterCleared = Boolean(save.chapterCleared);
    this.hero = { ...this.createDefaultHero(), ...save.hero };
    this.syncHeroCaps();
    this.enterMap(save.mapId, save.hero.x, save.hero.y, false);
  }

  hud(): HudSnapshot {
    const r = realmOf(this.hero.realmIndex);
    const qs = questSummary(this.quest);
    const inter = this.findInteractTarget();
    const activeBoss = this.enemies.find((e) => e.boss && !e.dead && dist(this.hero.x, this.hero.y, e.x, e.y) < 340);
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
      canBreakthrough: this.hero.realmIndex < 9 && this.hero.exp >= r.needExp,
      atk: this.heroAtk,
      def: this.heroDef,
      silver: this.hero.silver,
      herbs: this.hero.herbs,
      cores: this.hero.cores,
      potions: this.hero.potions,
      weaponLevel: this.hero.weaponLevel,
      armorLevel: this.hero.armorLevel,
      hasFlameSkill: this.hero.hasFlameSkill,
      kills: this.hero.kills,
      skill1Cd: Number(this.hero.skill1Cd.toFixed(1)),
      skill2Cd: Number(this.hero.skill2Cd.toFixed(1)),
      dodgeCd: Number(this.hero.dodgeCd.toFixed(1)),
      questTitle: qs.title,
      questDetail: qs.detail,
      interactLabel: inter ? inter.label : null,
      boss: activeBoss
        ? {
            name: activeBoss.name,
            title: activeBoss.kind === 'yunshan' ? '云岚宗老宗主' : '魔兽山脉精英',
            hp: Math.round(activeBoss.hp),
            maxHp: activeBoss.maxHp,
            phase: activeBoss.phase,
          }
        : null,
      toast: this.toast,
      dead: this.dead,
      victory: this.victory,
      dialogue: this.dialogue,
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
