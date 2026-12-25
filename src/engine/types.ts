import type { Battle, CombatAction } from './skirmish.ts';
import type { DesertNode } from '../data/desert-atlas.ts';
import type { AcademyNode } from '../data/academy-atlas.ts';
export type { DesertSite, DesertActionSpec, DesertNode } from '../data/desert-atlas.ts';
export type { AcademySite, AcademyActionSpec, AcademyNode } from '../data/academy-atlas.ts';

export type DesertBattle = Battle & { settled?: boolean };
export type AcademyBattle = Battle & { settled?: boolean };
export type RegionBattle = Battle & { settled?: boolean };
export interface RegionProgress {
  stage?: 'survey' | 'decision' | 'complete';
  node?: string;
  energy?: number;
  ward?: number;
  clues: number;
  moves?: number;
  visited?: string[];
  claimed?: string[];
  bossDefeated?: boolean;
  branch?: string;
  battle?: RegionBattle;
  guard?: Battle['outcome'];
  [flag: string]: unknown;
}
export interface AcademyState {
  stage?: 'survey' | 'decision' | 'complete';
  node?: AcademyNode;
  fireEnergy?: number;
  wardHeat?: number;
  clues: number;
  moves?: number;
  visited?: AcademyNode[];
  claimed?: string[];
  panmenAlly?: boolean;
  sealHeld?: boolean;
  bossDefeated?: boolean;
  branch?: 'seal' | 'temper' | 'retreat';
  battle?: AcademyBattle;
  guard?: Battle['outcome'];
}
export interface DesertState {
  stage?: 'prepare' | 'survey' | 'decision' | 'aftermath' | 'complete';
  clues: number;
  prepared: number;
  source?: string;
  node?: DesertNode;
  water?: number;
  moves?: number;
  visited?: DesertNode[];
  claimed?: string[];
  promise?: boolean;
  pact?: boolean;
  battle?: DesertBattle;
  guard?: Battle['outcome'];
  branch?: 'self' | 'yan' | 'snake' | 'sell' | 'retreat';
  owner?: string;
  success?: boolean;
  expired?: boolean;
  followedAt?: number;
}

export interface LineageRecord {
  sect: number;
  pupil: number;
  heir: string;
  path: string;
  generation?: number;
  trust?: number;
  verdict?: string;
}
export interface HistoryEntry {
  legacy: string;
  text: string;
  ancestry?: LineageRecord;
}
export interface BookRecord {
  lives: number;
  points: number;
  marks: string[];
  badges: string[];
  worlds: string[];
  history: HistoryEntry[];
}
export interface EndingFactor {
  label: string;
  points: number;
  detail: string | boolean;
}
export interface EndingEvaluation {
  score: number;
  grade: string;
  reason: string;
  factors: EndingFactor[];
}

interface Contact {
  name: string;
  place: string;
  year: number;
  age: number;
  step: number;
  repeat: boolean;
}
type Point = { x: number; y: number };

export interface GameState {
  // v36 尚无药材与山门字段，早期规则也没有日历日数。
  day?: number;
  year: number | null;
  age: number | null;
  roundsLived: number;
  route: string;
  rank: number;
  exp: number;
  herbs?: number;
  elixirs?: number;
  pupil?: number;
  sect?: number;
  bonds: Record<string, number>;
  pieces: number;
  silver: number;
  renown36: number;
  chapter36: number;
  yanDelta: number;
  nalanDelta: number;
  lotus: number;
  scars: number;
  fails: number;
  losses: number;
  rate: number;
  pass: number;
  armor: number;
  sense: number;
  power: number;
  ward: number;
  soul: number;
  pill: number;
  flags: string[];
  skills: { name: string; effect: string }[];
  fires: string[];
  loot: string[];
  path: string;
  office: string;
  standing: number;
  pathRank: number;
  owned: string;
  past: string[];
  contacts: Contact[];
  travels: number;
  enmity: number;
  merit: number;
  method: string;
  grade: number;
  form: boolean;
  dead: boolean;
  emperor: boolean;
  ended: boolean;
  ending: string;

  mark?: string;
  echo?: string;
  ancestry?: LineageRecord;
  traits?: string[];
  mode?: string;
  difficulty?: '标准' | '逆境' | '闲游';
  vocation?: string | null;
  body?: string;
  clan?: string;
  family?: string;
  sex?: string;
  origin?: string;
  element?: string;
  talent?: string;
  species?: string;
  minTier?: number;
  blood?: number;
  lineage?: number;
  bloodAwake?: boolean;
  fullBlood?: boolean;
  reverted?: boolean;
  clanRelic?: boolean;
  emperorMark?: boolean;
  upper?: boolean;
  upperRank?: number;
  upperYears?: number;
  since?: number | null;
  extraYears?: number;
  deadlineDelay?: number;
  sealedYears?: number;
  fallen?: string;
  reborn?: boolean;
  endKind?: string;
  endLimit?: number;
  retiredAt?: number;
  deadAt?: number;
  friend?: string;
  lover?: string;
  disciple?: boolean;
  protege?: string;
  successor?: boolean;
  heir36?: boolean;
  hall?: boolean;
  beastKing?: boolean;
  mantra?: boolean;
  herbMap?: boolean;
  poisonMid?: boolean;
  borrowFire?: boolean;
  frontSaved?: boolean;
  fatherSaved?: boolean;
  map36?: boolean;
  region?: string;
  trail?: Point;
  visited?: string[];
  discoveries?: string[];
  lastTrip?: number | null;
  trip?: number | null;
  returned?: string;
  seekAt?: number | null;
  yanFriend?: boolean;
  yanDead?: boolean;
  youngOwned?: boolean;
  ringOwner?: boolean;
  clanSafe?: boolean;
  cloudSafe?: boolean;
  nalanWon?: boolean;
  duelDone?: boolean;
  peace?: boolean;
  flameDest?: string;
  guardXiao?: boolean;
  arrayKey?: boolean;
  oath?: boolean;
  ownEmpire?: boolean;
  otherEmperor?: boolean;
  hermit?: boolean;
  coalition?: boolean;
  rescuedYan?: boolean;

  desert?: DesertState;
  academy?: AcademyState;
  jiama?: RegionProgress;
  beastRealm?: RegionProgress;
  central?: RegionProgress;
  upperRealm?: RegionProgress;
  den?: {
    start: number; home: string; food: number; trust: number; log: string[];
    pact?: boolean; raid?: boolean; art?: string; heir?: boolean; shared?: boolean; done?: boolean;
  };
  letters?: {
    waiting?: { key: string; route: number } | null;
    stock?: Record<string, number>;
    brewed?: string[];
    ends?: Record<string, { art: string; route: number; text: string }>;
    final?: string;
    post?: string;
    rescued?: boolean;
  };
  oldSect?: {
    generation: number; path: string; caretaker: string; power: number; trust: number;
    remainder: number; log: string[]; aid?: boolean; verdict?: string;
  };
  hero?: { progress: number; owners: Record<string, string> };
  world?: {
    people: Record<string, { progress: number; place: string; rank: number }>;
    news: string[];
    allies: string[];
    strength: number;
    ascended: boolean;
    standoff: boolean;
  };
  [storyField: string]: unknown;
}

export type StatKey = keyof { [K in keyof GameState as Required<GameState>[K] extends number ? K : never]: number };
export type StatDelta = Partial<Record<StatKey, number>>;
export interface OptionEffect {
  d?: StatDelta;
  set?: Partial<GameState>;
  ties?: Record<string, number>;
  xp?: number;
  dt?: number;
  days?: number;
  jump?: number;
  stasis?: boolean;
  next?: string | number;
  count?: number;
  encounter?: Contact;
  excursion?: boolean;
  feud?: number;
  renown?: number;
  merit?: number;
  add?: string;
  remove?: string;
  newPath?: string;
  loot?: string;
  fire?: string;
  skill?: string;
  failed?: boolean;
  bloodJump?: { rank: number; exp: number };
  upperGain?: number;
  upperTime?: number;
  upperUp?: boolean;
  up?: boolean;
  oldAge?: boolean;
  death?: string;
  emperor?: boolean;
  finish?: string;
  desertTo?: DesertNode;
  academyTo?: AcademyNode;
  jiamaTo?: string;
  beastTo?: string;
  centralTo?: string;
  upperTo?: string;
  startGuard?: boolean;
  startTowerGuard?: boolean;
  startRegionGuard?: boolean;
  combatAction?: CombatAction;
  [storyField: string]: unknown;
}
export interface OptionItem {
  label: string;
  f: OptionEffect;
  w: number;
  desc: string;
}
export interface EventSlot {
  id: string;
  title: string;
  options: OptionItem[];
  parent: number | null;
  why: string;
  choose?: boolean;
  start?: Point;
  scene?:
    | { type: 'desert'; node: DesertNode }
    | { type: 'academy'; node: AcademyNode }
    | { type: 'region'; theme: 'jiama' | 'beast' | 'central' | 'upper'; node: string }
    | { type: 'combat' };
}
export type Story = Generator<EventSlot, void, OptionItem & { round: number }>;
export interface PendingTurn {
  slot: EventSlot;
  options: { option: OptionItem; weight: number }[];
  index: number;
  after: GameState;
  effect: string;
}
export interface SessionOptionView {
  index: number;
  label: string;
  weight: number;
  description: string;
  effect?: string;
  destination?: string;
  combatAction?: CombatAction;
}
export interface SessionEventView {
  id: string;
  title: string;
  choice: boolean;
  why: string;
  start?: Point;
  scene?: EventSlot['scene'];
  options: SessionOptionView[];
}
export interface SessionView {
  round: number;
  actor: GameState;
  event: SessionEventView | null;
}
export interface SessionSavePack {
  rulesRevision?: number;
  seed: number;
  mark: string;
  past: string;
  ancestry?: LineageRecord;
  trace: [string, number][];
}
export interface WheelLifeLike {
  state: GameState;
  count: number;
  lines: string[];
  pack(): SessionSavePack;
  peek(): PendingTurn | null;
  choose(index: number): void;
  commit(): void;
}
export interface RulesModule {
  Life: {
    new (seed?: number, mark?: string, past?: string, ancestry?: LineageRecord): WheelLifeLike;
    restore(pack: SessionSavePack): WheelLifeLike;
  };
  preview(state: GameState, option: OptionItem): string;
}
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
