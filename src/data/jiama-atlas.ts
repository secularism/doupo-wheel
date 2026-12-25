export type JiamaNode =
  | 'wutan'
  | 'forest'
  | 'qingshan'
  | 'capital'
  | 'stair'
  | 'gate'
  | 'scripture'
  | 'summit';

export interface RegionSite<N extends string = string> {
  id: N;
  name: string;
  x: number;
  y: number;
  kind: 'town' | 'wild' | 'hall' | 'peak' | 'fire';
  person?: string;
  text: string;
}

export interface JiamaActionSpec {
  key: string;
  node: JiamaNode;
  label: string;
  desc: string;
  clues?: number;
  spirit?: number;
  wardSword?: number;
  flag?: 'yunAlly' | 'xiaoGuard';
  cost?: { resource: 'silver' | 'herbs' | 'elixirs'; amount: number };
  silver?: number;
  ties?: Record<string, number>;
  xp?: number;
  minSpirit?: number;
}

export const jiamaSites: RegionSite<JiamaNode>[] = [
  {
    id: 'wutan',
    name: '乌坦城',
    x: 2,
    y: 7,
    kind: 'town',
    person: '雅妃',
    text: '米特尔拍卖场灯火如昼。雅妃轻抚玉笺，提醒你云岚山风声骤紧，早作防备。',
  },
  {
    id: 'qingshan',
    name: '青山镇',
    x: 2,
    y: 4,
    kind: 'town',
    person: '小医仙',
    text: '药香混着山岚飘来。小医仙整理着解毒草药，愿意帮你辨识风系暗伤与毒脉。',
  },
  {
    id: 'forest',
    name: '魔兽山脉',
    x: 5,
    y: 7,
    kind: 'wild',
    person: '云韵',
    text: '林间微风低鸣。负伤的女子按剑而立，目光投向北方云雾笼罩的云岚圣山。',
  },
  {
    id: 'capital',
    name: '加玛圣城',
    x: 5,
    y: 4,
    kind: 'town',
    person: '海波东',
    text: '帝国皇城高墙耸立。海波东摊开加玛舆图，指向云岚山麓暗藏的密道与退路。',
  },
  {
    id: 'stair',
    name: '云岚山道',
    x: 6,
    y: 2,
    kind: 'hall',
    text: '青石千阶直入云霄，松风裹挟着凌厉剑意。山门戒备明显比往年森严数倍。',
  },
  {
    id: 'gate',
    name: '生死门',
    x: 9,
    y: 2,
    kind: 'hall',
    person: '云棱',
    text: '云棱负手拦路，言语间隐隐透着魂殿寒气。此处正是云岚宗布防核心。',
  },
  {
    id: 'scripture',
    name: '藏经阁',
    x: 9,
    y: 5,
    kind: 'hall',
    text: '风鸣声回荡在飞檐斗拱之间。泛黄剑谱记载着云岚风系斗技的换气破绽。',
  },
  {
    id: 'summit',
    name: '云岚之巅',
    x: 11,
    y: 7,
    kind: 'fire',
    text: '苍穹之下云海翻涌，云山周身青风激荡，两名护宗执事分立左右。一战定云岚！',
  },
];

export const jiamaRoads: [JiamaNode, JiamaNode, number, number][] = [
  ['wutan', 'qingshan', 1, 1],
  ['wutan', 'forest', 1, 1],
  ['qingshan', 'capital', 2, 1],
  ['forest', 'capital', 1, 1],
  ['capital', 'stair', 2, 1],
  ['capital', 'scripture', 2, 1],
  ['stair', 'gate', 2, 1],
  ['gate', 'scripture', 1, 1],
  ['scripture', 'summit', 2, 2],
  ['forest', 'summit', 3, 2],
];

export const jiamaSite = (id: string) => jiamaSites.find((s) => s.id === id);

export const jiamaNeighbors = (id: string) =>
  jiamaRoads
    .filter((r) => r[0] === id || r[1] === id)
    .map(([a, b, days, cost]) => ({ site: jiamaSite(a === id ? b : a)!, days, cost }));

export function jiamaRoadCells(from: JiamaNode, to: JiamaNode): [number, number][] {
  let { x, y } = jiamaSite(from)!;
  const target = jiamaSite(to)!;
  const cells: [number, number][] = [[x, y]];
  while (x !== target.x) {
    x += Math.sign(target.x - x);
    cells.push([x, y]);
  }
  while (y !== target.y) {
    y += Math.sign(target.y - y);
    cells.push([x, y]);
  }
  return cells;
}

export const jiamaSurveySpecs: JiamaActionSpec[] = [
  {
    key: 'yafeiIntel',
    node: 'wutan',
    label: '听取雅妃拍卖场情报',
    desc: '获得山门布防消息，线索＋1，灵气＋2',
    ties: { 雅妃: 8 },
    clues: 1,
    spirit: 2,
  },
  {
    key: 'doctorHerb',
    node: 'qingshan',
    label: '向小医仙求取宁风散',
    desc: '剑意护持＋1，灵气＋2，修为＋10',
    ties: { 小医仙: 6 },
    wardSword: 1,
    spirit: 2,
    xp: 10,
  },
  {
    key: 'aidYun',
    node: 'forest',
    label: '替云韵遮掩行踪',
    desc: '结下宗主善缘，线索＋1，剑意护持＋1，联动云岚主线',
    ties: { 云韵: 12 },
    clues: 1,
    wardSword: 1,
    flag: 'yunAlly',
  },
  {
    key: 'haiMap',
    node: 'capital',
    label: '向海波东购置山麓密图',
    desc: '消耗6商金，灵气＋4，线索＋1',
    cost: { resource: 'silver', amount: 6 },
    ties: { 海波东: 6 },
    spirit: 4,
    clues: 1,
  },
  {
    key: 'protectXiao',
    node: 'capital',
    label: '暗中传讯提醒萧家',
    desc: '线索＋1，记录护佑萧家因果，助力三年之约与后续主线',
    ties: { 萧炎: 8 },
    clues: 1,
    flag: 'xiaoGuard',
  },
  {
    key: 'climbStair',
    node: 'stair',
    label: '逆风登阶锤炼身法',
    desc: '修为＋18，剑意护持＋1',
    xp: 18,
    wardSword: 1,
  },
  {
    key: 'probeGate',
    node: 'gate',
    label: '查探生死门魂殿暗纹',
    desc: '消耗2灵气，线索＋1，灵气折损换取关键情报',
    minSpirit: 2,
    clues: 1,
  },
  {
    key: 'readSword',
    node: 'scripture',
    label: '参悟风之极残篇',
    desc: '修为＋20，线索＋1，剑意护持＋1',
    xp: 20,
    clues: 1,
    wardSword: 1,
  },
];
