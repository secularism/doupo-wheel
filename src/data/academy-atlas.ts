export type AcademyNode =
  | 'gate'
  | 'panmen'
  | 'arena'
  | 'pavilion'
  | 'pillhall'
  | 'towerTop'
  | 'seal'
  | 'magma';

export interface AcademySite {
  id: AcademyNode;
  name: string;
  x: number;
  y: number;
  kind: 'gate' | 'hall' | 'arena' | 'tower' | 'fire';
  person?: string;
  text: string;
}

export interface AcademyActionSpec {
  key: string;
  node: AcademyNode;
  label: string;
  desc: string;
  clues?: number;
  fireEnergy?: number;
  wardHeat?: number;
  flag?: 'panmenAlly' | 'sealHeld';
  cost?: { resource: 'silver' | 'herbs' | 'elixirs'; amount: number };
  silver?: number;
  ties?: Record<string, number>;
  xp?: number;
  minEnergy?: number;
}

// 迦南学院内院 · 天焚炼气塔（12×9 道路格坐标）
export const academySites: AcademySite[] = [
  {
    id: 'gate',
    name: '内院山门',
    x: 2,
    y: 7,
    kind: 'gate',
    person: '苏千',
    text: '大长老负手立于石阶之上，眉心隐带焦灼。塔底心炎躁动愈烈，他需要可靠的援手稳住封印。',
  },
  {
    id: 'panmen',
    name: '磐门驻地',
    x: 2,
    y: 4,
    kind: 'hall',
    person: '萧炎',
    text: '门前火晶灯火通明。磐门弟子轮值守夜，萧炎正整理备战所需的回气丹药与路线图。',
  },
  {
    id: 'arena',
    name: '强榜竞技场',
    x: 5,
    y: 7,
    kind: 'arena',
    person: '紫妍',
    text: '少女嚼着药材坐在石栏上，一眼便嗅出你身上带着药草或火种的气息，笑称打赢才肯引路。',
  },
  {
    id: 'pavilion',
    name: '藏书阁',
    x: 5,
    y: 2,
    kind: 'hall',
    text: '古木阁楼藏有历代镇火手札。泛黄卷页上写明：以异火对冲心炎，须先护住心脉。',
  },
  {
    id: 'pillhall',
    name: '内院药坊',
    x: 6,
    y: 4,
    kind: 'hall',
    person: '长老药师',
    text: '丹香混着地火余温扑面而来。药坊愿以冰清丹药换取火能或灵草，替弟子抵御心炎侵蚀。',
  },
  {
    id: 'towerTop',
    name: '炼气塔顶',
    x: 9,
    y: 2,
    kind: 'tower',
    text: '黑曜塔身直插云霄，四周空气因高温扭曲。透过阵纹能听见塔底岩浆轰鸣。',
  },
  {
    id: 'seal',
    name: '封印层',
    x: 9,
    y: 5,
    kind: 'tower',
    text: '古老的青色光阵悬于深渊之上，数道裂缝正不断溢出赤红热流。再往下便是塔底火海。',
  },
  {
    id: 'magma',
    name: '塔底火海',
    x: 11,
    y: 7,
    kind: 'fire',
    text: '无尽岩浆海在脚下翻涌，炎蜥统领率火蜥盘踞暗道。击败守卫后，便可直面陨落心炎余烬。',
  },
];

export const academyRoads: [AcademyNode, AcademyNode, number, number][] = [
  ['gate', 'panmen', 1, 1],
  ['gate', 'arena', 1, 1],
  ['panmen', 'pavilion', 2, 1],
  ['panmen', 'pillhall', 1, 1],
  ['arena', 'pillhall', 2, 1],
  ['arena', 'seal', 2, 2],
  ['pavilion', 'towerTop', 2, 1],
  ['pillhall', 'seal', 2, 1],
  ['towerTop', 'seal', 1, 1],
  ['seal', 'magma', 2, 2],
];

export const academySite = (id: string) => academySites.find((s) => s.id === id);

export const academyNeighbors = (id: string) =>
  academyRoads
    .filter((r) => r[0] === id || r[1] === id)
    .map(([a, b, days, cost]) => ({
      site: academySite(a === id ? b : a)!,
      days,
      cost,
    }));

export function academyRoadCells(from: AcademyNode, to: AcademyNode): [number, number][] {
  let { x, y } = academySite(from)!;
  const target = academySite(to)!;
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

// 同一地点的配置顺序决定回放中的选项索引。
export const academySurveySpecs: AcademyActionSpec[] = [
  {
    key: 'elderBrief',
    node: 'gate',
    label: '领受苏千镇火令',
    desc: '了解封印裂缝位置，线索＋1，火能＋2',
    ties: { 苏千: 8 },
    clues: 1,
    fireEnergy: 2,
  },
  {
    key: 'panmenHelp',
    node: 'panmen',
    label: '与磐门互通布防消息',
    desc: '结成内院盟约，线索＋1，心炎抗性＋1，后续中州与帝府事件获得助力',
    ties: { 萧炎: 6 },
    clues: 1,
    wardHeat: 1,
    flag: 'panmenAlly',
  },
  {
    key: 'sparZiyan',
    node: 'arena',
    label: '与紫妍切磋辨别火脉',
    desc: '修为＋18，线索＋1，紫妍情分＋8',
    ties: { 紫妍: 8 },
    xp: 18,
    clues: 1,
  },
  {
    key: 'readManual',
    node: 'pavilion',
    label: '参悟镇火手札',
    desc: '心炎抗性＋2，线索＋1。下塔迎战时更从容',
    wardHeat: 2,
    clues: 1,
  },
  {
    key: 'buyCoolPill',
    node: 'pillhall',
    label: '购置清心冰露',
    desc: '消耗6商金，火能＋4，心炎抗性＋1',
    cost: { resource: 'silver', amount: 6 },
    fireEnergy: 4,
    wardHeat: 1,
  },
  {
    key: 'donateHerb',
    node: 'pillhall',
    label: '以灵草换取回气丹',
    desc: '消耗1灵草，火能＋3，修为＋10',
    cost: { resource: 'herbs', amount: 1 },
    fireEnergy: 3,
    xp: 10,
  },
  {
    key: 'observeTower',
    node: 'towerTop',
    label: '于塔顶观摩心炎阵纹',
    desc: '修为＋20，线索＋1，火能＋2',
    xp: 20,
    clues: 1,
    fireEnergy: 2,
  },
  {
    key: 'reinforceSeal',
    node: 'seal',
    label: '注入力量稳固青色封印',
    desc: '消耗2火能，线索＋1，记录守护封印的因果',
    minEnergy: 2,
    clues: 1,
    ties: { 苏千: 10 },
    flag: 'sealHeld',
  },
];
