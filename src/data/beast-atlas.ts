import type { RegionSite } from './jiama-atlas.ts';

export type BeastNode =
  | 'border'
  | 'tianmu'
  | 'bone'
  | 'herbwood'
  | 'beastHall'
  | 'phoenixTomb'
  | 'altar'
  | 'sanctum';

export interface BeastActionSpec {
  key: string;
  node: BeastNode;
  label: string;
  desc: string;
  clues?: number;
  energy?: number;
  ward?: number;
  flag?: 'dragonPact' | 'palmInsight';
  cost?: { resource: 'silver' | 'herbs' | 'elixirs'; amount: number };
  ties?: Record<string, number>;
  xp?: number;
  minEnergy?: number;
}

export const beastSites: RegionSite<BeastNode>[] = [
  { id: 'border', name: '兽域边关', x: 2, y: 7, kind: 'town', person: '紫妍', text: '古龙小公主拍手迎上，远古遗迹的空间裂缝刚刚开启，龙凰气息正引动四方魔兽。' },
  { id: 'tianmu', name: '天目山脉', x: 2, y: 4, kind: 'wild', text: '山顶天山血潭翻涌灵雾，噬金鼠一族正守着潭口。' },
  { id: 'bone', name: '白骨荒原', x: 5, y: 7, kind: 'wild', text: '遍地远古强骸森然耸立，天魔蟒游走于雾霭之中。' },
  { id: 'herbwood', name: '药灵古林', x: 5, y: 4, kind: 'wild', text: '千年灵药成片绽放，古树深处隐有丹兽吐纳之声。' },
  { id: 'beastHall', name: '丹兽石殿', x: 6, y: 2, kind: 'hall', text: '远古炼药殿宇残破庄严，石台尚余一缕化形魂印。' },
  { id: 'phoenixTomb', name: '妖凰祖冢', x: 9, y: 2, kind: 'peak', text: '金羽残影掠过祭台，天妖凰族的血脉威压扑面而来。' },
  { id: 'altar', name: '龙凰祭坛', x: 9, y: 5, kind: 'hall', text: '龙鳞与凰羽铭刻双翼石柱，指引着造化圣殿深处的核心禁制。' },
  { id: 'sanctum', name: '造化圣殿', x: 11, y: 7, kind: 'fire', text: '天妖凰圣子驱使远古天魔蟒与骸骨傀儡镇守大殿，胜者方得龙凰本源果！' },
];

export const beastRoads: [BeastNode, BeastNode, number, number][] = [
  ['border', 'tianmu', 1, 1],
  ['border', 'bone', 1, 1],
  ['tianmu', 'herbwood', 2, 1],
  ['bone', 'herbwood', 1, 1],
  ['herbwood', 'beastHall', 2, 1],
  ['herbwood', 'altar', 2, 1],
  ['beastHall', 'phoenixTomb', 2, 1],
  ['phoenixTomb', 'altar', 1, 1],
  ['altar', 'sanctum', 2, 2],
  ['bone', 'sanctum', 3, 2],
];

export const beastSite = (id: string) => beastSites.find((s) => s.id === id);
export const beastNeighbors = (id: string) =>
  beastRoads
    .filter((r) => r[0] === id || r[1] === id)
    .map(([a, b, days, cost]) => ({ site: beastSite(a === id ? b : a)!, days, cost }));

export function beastRoadCells(from: BeastNode, to: BeastNode): [number, number][] {
  let { x, y } = beastSite(from)!;
  const target = beastSite(to)!;
  const cells: [number, number][] = [[x, y]];
  while (x !== target.x) { x += Math.sign(target.x - x); cells.push([x, y]); }
  while (y !== target.y) { y += Math.sign(target.y - y); cells.push([x, y]); }
  return cells;
}

export const beastSurveySpecs: BeastActionSpec[] = [
  { key: 'ziyanGuide', node: 'border', label: '与紫妍结伴探查古迹', desc: '血脉威压＋2，线索＋1，紫妍情分＋10', ties: { 紫妍: 10 }, energy: 2, clues: 1, flag: 'dragonPact' },
  { key: 'bloodPool', node: 'tianmu', label: '借天山血潭洗炼筋骨', desc: '修为＋22，血脉护持＋1', xp: 22, ward: 1 },
  { key: 'boneScout', node: 'bone', label: '勘破骸骨傀儡阵眼', desc: '线索＋1，血脉威压＋2', clues: 1, energy: 2 },
  { key: 'pickHerb', node: 'herbwood', label: '采集古林灵萃调息', desc: '消耗1灵草换取威压＋4，抗性＋1', cost: { resource: 'herbs', amount: 1 }, energy: 4, ward: 1 },
  { key: 'soulSeal', node: 'beastHall', label: '解读丹兽石殿铭文', desc: '线索＋1，修为＋20，悟得造化印记', clues: 1, xp: 20, flag: 'palmInsight' },
  { key: 'phoenixTrace', node: 'phoenixTomb', label: '追索妖凰祖羽轨迹', desc: '消耗2威压，线索＋1', minEnergy: 2, clues: 1 },
  { key: 'altarCheck', node: 'altar', label: '核对龙凰双翼祭纹', desc: '线索＋1，护持＋1，为圣殿决战蓄势', clues: 1, ward: 1 },
];
