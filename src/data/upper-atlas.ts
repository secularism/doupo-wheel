import type { RegionSite } from './jiama-atlas.ts';

export type UpperNode =
  | 'portal'
  | 'fireOutpost'
  | 'greatHall'
  | 'spiritSpring'
  | 'northHill'
  | 'sealEye'
  | 'abyssRift'
  | 'evilThrone';

export interface UpperActionSpec {
  key: string;
  node: UpperNode;
  label: string;
  desc: string;
  clues?: number;
  energy?: number;
  ward?: number;
  flag?: 'fireBanner' | 'sealArray';
  cost?: { resource: 'silver' | 'herbs' | 'elixirs'; amount: number };
  ties?: Record<string, number>;
  xp?: number;
  minEnergy?: number;
}

export const upperSites: RegionSite<UpperNode>[] = [
  { id: 'portal', name: '位面通道', x: 2, y: 7, kind: 'town', person: '萧炎', text: '位面壁垒光环流转，无尽火域的旗帜已立在通道两侧，域外邪族气息隐现东方。' },
  { id: 'fireOutpost', name: '火域外哨', x: 2, y: 4, kind: 'hall', text: '炎帝座下精锐驻守外哨，火海灯阵昼夜不息，随时备战天魔反扑。' },
  { id: 'greatHall', name: '大千宫', x: 5, y: 7, kind: 'town', person: '秦天', text: '大千宫诛魔王秦天展开星图，北荒裂隙异动频频，急需强者核查阵眼。' },
  { id: 'spiritSpring', name: '灵力古泉', x: 5, y: 4, kind: 'wild', text: '大千灵力在古泉中凝成碧光涟漪，正好用来调息并补足灵印消耗。' },
  { id: 'northHill', name: '北荒之丘', x: 6, y: 2, kind: 'peak', text: '风雷裂空的北荒山巅曾是上古战场，残碑上刻着诛魔阵的起手符文。' },
  { id: 'sealEye', name: '诛魔阵眼', x: 9, y: 2, kind: 'hall', text: '十道青金阵纹在此交汇，若能补全符印，便可削弱天魔帝影的域外护体雾气。' },
  { id: 'abyssRift', name: '魔域裂隙', x: 9, y: 5, kind: 'wild', text: '紫电撕裂苍穹，黑雾自深渊翻涌而出，魔军先锋已逼近王座外围。' },
  { id: 'evilThrone', name: '天邪王座', x: 11, y: 7, kind: 'fire', text: '天魔帝影携血魔将与骨魔将压境！唯有全力破阵，方能守住大千防线！' },
];

export const upperRoads: [UpperNode, UpperNode, number, number][] = [
  ['portal', 'fireOutpost', 1, 1],
  ['portal', 'greatHall', 1, 1],
  ['fireOutpost', 'spiritSpring', 2, 1],
  ['greatHall', 'spiritSpring', 1, 1],
  ['spiritSpring', 'northHill', 2, 1],
  ['spiritSpring', 'abyssRift', 2, 1],
  ['northHill', 'sealEye', 2, 1],
  ['sealEye', 'abyssRift', 1, 1],
  ['abyssRift', 'evilThrone', 2, 2],
  ['greatHall', 'evilThrone', 3, 2],
];

export const upperSite = (id: string) => upperSites.find((s) => s.id === id);
export const upperNeighbors = (id: string) =>
  upperRoads
    .filter((r) => r[0] === id || r[1] === id)
    .map(([a, b, days, cost]) => ({ site: upperSite(a === id ? b : a)!, days, cost }));

export function upperRoadCells(from: UpperNode, to: UpperNode): [number, number][] {
  let { x, y } = upperSite(from)!;
  const target = upperSite(to)!;
  const cells: [number, number][] = [[x, y]];
  while (x !== target.x) { x += Math.sign(target.x - x); cells.push([x, y]); }
  while (y !== target.y) { y += Math.sign(target.y - y); cells.push([x, y]); }
  return cells;
}

export const upperSurveySpecs: UpperActionSpec[] = [
  { key: 'firePledge', node: 'portal', label: '接下无尽火域战旗', desc: '灵力＋2，线索＋1，与炎帝联军呼应', ties: { 萧炎: 12 }, energy: 2, clues: 1, flag: 'fireBanner' },
  { key: 'outpostDrill', node: 'fireOutpost', label: '校阅火域守阵精锐', desc: '诛魔印＋1，修为＋28', xp: 28, ward: 1 },
  { key: 'hallBrief', node: 'greatHall', label: '向秦天核对魔军星图', desc: '线索＋1，灵力＋2', ties: { 秦天: 10 }, clues: 1, energy: 2 },
  { key: 'springSoak', node: 'spiritSpring', label: '引灵力古泉洗练法身', desc: '消耗1灵草换取灵力＋4，诛魔印＋1', cost: { resource: 'herbs', amount: 1 }, energy: 4, ward: 1 },
  { key: 'hillRubbing', node: 'northHill', label: '拓印北荒诛魔残碑', desc: '线索＋1，修为＋26', clues: 1, xp: 26 },
  { key: 'eyeMend', node: 'sealEye', label: '补全诛魔阵眼符纹', desc: '消耗2灵力，线索＋1，稳固大千封阵', minEnergy: 2, clues: 1, flag: 'sealArray' },
  { key: 'riftScout', node: 'abyssRift', label: '探查魔域裂隙脉络', desc: '线索＋1，诛魔印＋1', clues: 1, ward: 1 },
];
