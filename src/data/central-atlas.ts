import type { RegionSite } from './jiama-atlas.ts';

export type CentralNode =
  | 'outerCity'
  | 'yeManor'
  | 'pillGuild'
  | 'towerSquare'
  | 'starRing'
  | 'coldPool'
  | 'soulPost'
  | 'starDomain';

export interface CentralActionSpec {
  key: string;
  node: CentralNode;
  label: string;
  desc: string;
  clues?: number;
  energy?: number;
  ward?: number;
  flag?: 'yeAlly' | 'soulMap';
  cost?: { resource: 'silver' | 'herbs' | 'elixirs'; amount: number };
  ties?: Record<string, number>;
  xp?: number;
  minEnergy?: number;
}

export const centralSites: RegionSite<CentralNode>[] = [
  { id: 'outerCity', name: '圣丹外城', x: 2, y: 7, kind: 'town', person: '叶欣蓝', text: '丹会前夕圣丹城万商云集，叶欣蓝急寻信得过的炼药同道守住长老席位。' },
  { id: 'yeManor', name: '叶家别院', x: 2, y: 4, kind: 'hall', text: '昔年盛极一时的炼药世家略显清冷，庭院暗角仍留着魂殿窥探的印记。' },
  { id: 'pillGuild', name: '炼药公会', x: 5, y: 7, kind: 'hall', person: '曹颖', text: '圣丹城妖女曹颖正在推演魂技，眉梢微动，邀你印证灵魂力量。' },
  { id: 'towerSquare', name: '丹塔广场', x: 5, y: 4, kind: 'town', text: '高耸入云的丹塔矗立广场中央，三巨头已开启进入三千星域的禁制。' },
  { id: 'starRing', name: '星域外环', x: 6, y: 2, kind: 'peak', text: '银紫星屑沿阵法缓缓流转，远处传来三千焱炎火的低沉龙吟。' },
  { id: 'coldPool', name: '星陨寒潭', x: 9, y: 2, kind: 'wild', person: '风尊者', text: '风尊者在此静观星象，指点你避开魂殿设下的伏击阵眼。' },
  { id: 'soulPost', name: '魂殿暗桩', x: 9, y: 5, kind: 'wild', text: '铁链封锁的暗室中残留魂锁余韵，可见慕骨老人早已潜入星域。' },
  { id: 'starDomain', name: '三千星域', x: 11, y: 7, kind: 'fire', text: '三千星域紫焰翻涌！慕骨老人驱使魂殿铁护法与星炎傀儡设伏，胜者方可镇压三千焱炎火。' },
];

export const centralRoads: [CentralNode, CentralNode, number, number][] = [
  ['outerCity', 'yeManor', 1, 1],
  ['outerCity', 'pillGuild', 1, 1],
  ['yeManor', 'towerSquare', 2, 1],
  ['pillGuild', 'towerSquare', 1, 1],
  ['towerSquare', 'starRing', 2, 1],
  ['towerSquare', 'soulPost', 2, 1],
  ['starRing', 'coldPool', 2, 1],
  ['coldPool', 'soulPost', 1, 1],
  ['soulPost', 'starDomain', 2, 2],
  ['pillGuild', 'starDomain', 3, 2],
];

export const centralSite = (id: string) => centralSites.find((s) => s.id === id);
export const centralNeighbors = (id: string) =>
  centralRoads
    .filter((r) => r[0] === id || r[1] === id)
    .map(([a, b, days, cost]) => ({ site: centralSite(a === id ? b : a)!, days, cost }));

export function centralRoadCells(from: CentralNode, to: CentralNode): [number, number][] {
  let { x, y } = centralSite(from)!;
  const target = centralSite(to)!;
  const cells: [number, number][] = [[x, y]];
  while (x !== target.x) { x += Math.sign(target.x - x); cells.push([x, y]); }
  while (y !== target.y) { y += Math.sign(target.y - y); cells.push([x, y]); }
  return cells;
}

export const centralSurveySpecs: CentralActionSpec[] = [
  { key: 'yeSupport', node: 'outerCity', label: '替叶家筹措丹会席位', desc: '魂力＋2，线索＋1，结下叶家盟约', ties: { 叶欣蓝: 12 }, energy: 2, clues: 1, flag: 'yeAlly' },
  { key: 'yeGuard', node: 'yeManor', label: '肃清别院暗探印记', desc: '控火＋1，修为＋24', xp: 24, ward: 1 },
  { key: 'caoSpar', node: 'pillGuild', label: '与曹颖切磋灵魂秘术', desc: '线索＋1，魂力＋2', ties: { 曹颖: 10 }, clues: 1, energy: 2 },
  { key: 'towerBrew', node: 'towerSquare', label: '献灵草稳固星域禁制', desc: '消耗1灵草换取魂力＋4，控火＋1', cost: { resource: 'herbs', amount: 1 }, energy: 4, ward: 1 },
  { key: 'starTune', node: 'starRing', label: '引星屑淬炼灵魂波动', desc: '线索＋1，修为＋24', clues: 1, xp: 24 },
  { key: 'windHint', node: 'coldPool', label: '向风尊者核对星象伏兵', desc: '消耗2魂力，线索＋1，绘成魂殿暗图', ties: { 风尊者: 10 }, minEnergy: 2, clues: 1, flag: 'soulMap' },
  { key: 'soulBreak', node: 'soulPost', label: '破译暗桩魂锁残纹', desc: '线索＋1，控火＋1，掌握敌阵虚实', clues: 1, ward: 1, flag: 'soulMap' },
];
