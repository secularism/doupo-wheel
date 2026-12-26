export type MapId = 'wutan' | 'forest' | 'yunlan';
export type Direction = 'down' | 'up' | 'left' | 'right';

export type TileKind =
  | 'grass'
  | 'grass2'
  | 'flower'
  | 'dirt'
  | 'cobble'
  | 'jade'
  | 'water'
  | 'cloud'
  | 'bridge'
  | 'wall'
  | 'redwall'
  | 'roof'
  | 'cliff';

export type PropKind =
  | 'pine'
  | 'lantern'
  | 'cauldron'
  | 'mat'
  | 'stele'
  | 'stall'
  | 'pillar'
  | 'rock';

export interface PropDef {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  solid: boolean;
  interact?: 'cauldron' | 'meditate';
  label?: string;
}

export interface PortalDef {
  id: string;
  x: number;
  y: number;
  toMap: MapId;
  toX: number;
  toY: number;
  label: string;
  requireFlag?: string;
  lockedHint?: string;
}

export type NpcKind = 'yaolao' | 'xuner' | 'yafei' | 'guard' | 'yixian';

export interface NpcDef {
  id: string;
  kind: NpcKind;
  name: string;
  title: string;
  x: number;
  y: number;
}

export interface HerbSpawn {
  id: string;
  x: number;
  y: number;
}

export interface ChestSpawn {
  id: string;
  x: number;
  y: number;
  silver: number;
  herbs: number;
  cores: number;
  potions: number;
  exp: number;
  label: string;
}

export type EnemyKind = 'wolf' | 'snake' | 'lion' | 'disciple' | 'yunshan';

export interface EnemySpawn {
  id: string;
  kind: EnemyKind;
  name: string;
  x: number;
  y: number;
  elite?: boolean;
  boss?: boolean;
  respawnSec?: number;
}

export interface MapData {
  id: MapId;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  tiles: TileKind[];
  solid: boolean[];
  props: PropDef[];
  portals: PortalDef[];
  npcs: NpcDef[];
  herbs: HerbSpawn[];
  chests: ChestSpawn[];
  enemies: EnemySpawn[];
  spawnX: number;
  spawnY: number;
  ambient: 'town' | 'forest' | 'cloud';
}

export interface RealmDef {
  index: number;
  name: string;
  needExp: number;
  maxHp: number;
  maxQi: number;
  atk: number;
  def: number;
}

export interface RecipeDef {
  id: 'huqi' | 'juqi' | 'pozhang';
  name: string;
  desc: string;
  herbs: number;
  cores: number;
  silver: number;
}

export interface UpgradeDef {
  id: 'ruler' | 'armor';
  name: string;
  desc: string;
  maxLevel: number;
  baseSilver: number;
  baseCores: number;
}

export interface HeroState {
  x: number;
  y: number;
  dir: Direction;
  hp: number;
  maxHp: number;
  qi: number;
  maxQi: number;
  exp: number;
  realmIndex: number;
  silver: number;
  herbs: number;
  cores: number;
  potions: number;
  weaponLevel: number;
  armorLevel: number;
  hasFlameSkill: boolean;
  walkTime: number;
  moving: boolean;
  attackTimer: number;
  attackCd: number;
  comboStep: number;
  comboReset: number;
  skill1Cd: number;
  skill2Cd: number;
  dodgeCd: number;
  dodgeTimer: number;
  dodgeVx: number;
  dodgeVy: number;
  invulnTimer: number;
  hitFlash: number;
  kills: number;
}

export interface EnemyEntity {
  id: string;
  spawnId: string;
  kind: EnemyKind;
  name: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  dir: Direction;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  speed: number;
  radius: number;
  exp: number;
  silver: number;
  coreChance: number;
  herbChance: number;
  elite: boolean;
  boss: boolean;
  phase: 1 | 2;
  aiState: 'idle' | 'chase' | 'windup' | 'recover';
  aiTimer: number;
  attackCd: number;
  attackTargetX: number;
  attackTargetY: number;
  hitFlash: number;
  walkTime: number;
  vx: number;
  vy: number;
  dead: boolean;
  respawnTimer: number;
  respawnSec: number;
  summoned?: boolean;
}

export interface HerbEntity {
  id: string;
  x: number;
  y: number;
  ready: boolean;
  respawnTimer: number;
}

export interface Projectile {
  id: number;
  from: 'hero' | 'enemy';
  kind: 'poison' | 'wind' | 'fire';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
}

export interface TelegraphZone {
  id: number;
  kind: 'circle' | 'lotus' | 'ring';
  x: number;
  y: number;
  radius: number;
  timer: number;
  duration: number;
  damage: number;
  from: 'hero' | 'enemy';
  tickTimer?: number;
  ticksLeft?: number;
  triggered?: boolean;
}

export interface SlashArc {
  id: number;
  x: number;
  y: number;
  angle: number;
  radius: number;
  timer: number;
  duration: number;
  color: string;
  heavy?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface QuestProgress {
  stage: 'yaolao' | 'forest_hunt' | 'lion_boss' | 'yunshan' | 'clear';
  forestKills: number;
  herbsPicked: number;
  lionDefeated: boolean;
  yunshanDefeated: boolean;
  yixianStage: 'idle' | 'active' | 'done';
  yixianHerbs: number;
  openedChests: string[];
  flags: string[];
}

export interface DialogueChoice {
  label: string;
  action: 'close' | 'open_alchemy' | 'open_shop' | 'heal_free' | 'accept_yixian' | 'complete_yixian' | 'accept_yaolao' | 'enter_yunlan';
}

export interface DialogueState {
  speaker: string;
  title: string;
  kind: NpcKind;
  lines: string[];
  choices: DialogueChoice[];
}

export interface InteractTarget {
  kind: 'npc' | 'herb' | 'chest' | 'cauldron' | 'meditate' | 'portal';
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface InputState {
  moveX: number;
  moveY: number;
}

export interface RpgSaveData {
  version: 1;
  mapId: MapId;
  hero: Pick<
    HeroState,
    | 'x'
    | 'y'
    | 'dir'
    | 'hp'
    | 'qi'
    | 'exp'
    | 'realmIndex'
    | 'silver'
    | 'herbs'
    | 'cores'
    | 'potions'
    | 'weaponLevel'
    | 'armorLevel'
    | 'hasFlameSkill'
    | 'kills'
  >;
  quest: QuestProgress;
  chapterCleared: boolean;
}

export interface HudSnapshot {
  mapId: MapId;
  mapName: string;
  mapSubtitle: string;
  realmName: string;
  realmIndex: number;
  hp: number;
  maxHp: number;
  qi: number;
  maxQi: number;
  exp: number;
  needExp: number;
  canBreakthrough: boolean;
  atk: number;
  def: number;
  silver: number;
  herbs: number;
  cores: number;
  potions: number;
  weaponLevel: number;
  armorLevel: number;
  hasFlameSkill: boolean;
  kills: number;
  skill1Cd: number;
  skill2Cd: number;
  dodgeCd: number;
  questTitle: string;
  questDetail: string;
  interactLabel: string | null;
  boss: { name: string; title: string; hp: number; maxHp: number; phase: 1 | 2 } | null;
  toast: string | null;
  dead: boolean;
  victory: boolean;
  dialogue: DialogueState | null;
  minimap: {
    width: number;
    height: number;
    heroX: number;
    heroY: number;
    portals: { x: number; y: number }[];
    npcs: { x: number; y: number; marker: boolean }[];
    enemies: { x: number; y: number; boss: boolean }[];
  };
}
