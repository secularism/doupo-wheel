export type DesertNode = 'town' | 'market' | 'ruins' | 'caravan' | 'oasis' | 'outpost' | 'gorge' | 'lava' | 'shrine' | 'cave';

export interface DesertSite {
  id: DesertNode;
  name: string;
  x: number;
  y: number;
  kind: 'town' | 'ruin' | 'camp' | 'water' | 'fire';
  person?: string;
  text: string;
}

export interface DesertActionSpec {
  key: string;
  node: DesertNode;
  label: string;
  desc: string;
  clues?: number;
  water?: number;
  prepared?: number;
  flag?: 'promise' | 'pact';
  cost?: { resource: 'silver' | 'herbs' | 'elixirs'; amount: number };
  silver?: number;
  ties?: Record<string, number>;
  xp?: number;
  minPrepared?: number;
  scarBelow?: number;
  heal?: number;
}

// 同人支线地点。x/y为区域道路格坐标，day为行走该段道路所需日数。
export const desertSites: DesertSite[] = [
  {
    id: 'town',
    name: '石漠城',
    x: 2,
    y: 8,
    kind: 'town',
    person: '青鳞',
    text: '少女将半掩的衣袖拉低。她愿意辨认地下热流，却担心蛇人平民再次被卷入争斗。',
  },
  {
    id: 'market',
    name: '古图店',
    x: 2,
    y: 5,
    kind: 'town',
    person: '海波东',
    text: '老人按住残图，不肯将猜测说成定论。他要你先核实出口，别把寻火变成困死地底的赌局。',
  },
  {
    id: 'ruins',
    name: '风蚀古井',
    x: 2,
    y: 2,
    kind: 'ruin',
    text: '井壁留下三层不同颜色的水痕。热气从东侧裂隙上涌，古图中的水路早已改道。',
  },
  {
    id: 'caravan',
    name: '商旅营地',
    x: 5,
    y: 8,
    kind: 'camp',
    person: '行商',
    text: '行商宁愿少做一单，也要等到风小再出发。古河的人在收购地图，蛇人哨兵正在收紧巡线。',
  },
  {
    id: 'oasis',
    name: '月牙绿洲',
    x: 6,
    y: 5,
    kind: 'water',
    text: '泉水尚未干涸。水边既有人类留下的破水囊，也有蛇人族包扎伤口的布条。',
  },
  {
    id: 'outpost',
    name: '蛇人哨站',
    x: 9,
    y: 8,
    kind: 'camp',
    person: '蛇人向导',
    text: '哨兵守着撤退通路。他要求外来者给平民留路，才愿意指出祭坛侧面的旧入口。',
  },
  {
    id: 'gorge',
    name: '赤砂峡谷',
    x: 7,
    y: 2,
    kind: 'ruin',
    text: '峡谷的风吹向地底。顺着气流可以辨明火道的回路，但热砂会消耗护持。',
  },
  {
    id: 'lava',
    name: '岩浆支流',
    x: 11,
    y: 2,
    kind: 'fire',
    text: '岩浆在脚下分成两股。这里能看清主火穴的排热方向，也最容易灼伤经脉。',
  },
  {
    id: 'shrine',
    name: '旧祭坛',
    x: 11,
    y: 5,
    kind: 'ruin',
    text: '石阶背风，适合调整护脉药性。向南的狭道通往火穴，退路一旦被堵便只能原路迎着热浪返回。',
  },
  {
    id: 'cave',
    name: '青莲火穴',
    x: 12,
    y: 9,
    kind: 'fire',
    text: '火焰照亮岩壁。进入争夺前，你仍可以检查护持、清点线索，或放下本源之争转身离开。',
  },
];
export const desertRoads: [DesertNode, DesertNode, number][] = [
  ['town', 'market', 1],
  ['town', 'caravan', 1],
  ['market', 'ruins', 2],
  ['market', 'oasis', 2],
  ['caravan', 'oasis', 2],
  ['caravan', 'outpost', 2],
  ['oasis', 'gorge', 3],
  ['oasis', 'shrine', 3],
  ['outpost', 'shrine', 2],
  ['gorge', 'lava', 2],
  ['lava', 'shrine', 2],
  ['shrine', 'cave', 2],
];
export const desertSite = (id: string) => desertSites.find((s) => s.id === id);
export const desertNeighbors = (id: string) =>
  desertRoads
    .filter((r) => r[0] === id || r[1] === id)
    .map(([a, b, days]) => ({ site: desertSite(a === id ? b : a)!, days }));
// 将道路投影为格点。路径始终沿道路，其他沙丘格不能通行。
export function desertRoadCells(from: DesertNode, to: DesertNode) {
  let { x, y } = desertSite(from)!;
  const target = desertSite(to)!,
    cells = [[x, y]];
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
export const desertSurveySpecs: DesertActionSpec[] = [
  { key: 'promise', node: 'town', label: '与青鳞约定保留撤离通路', desc: '听取地下气流的方向，线索＋1，记下保护平民的承诺', ties: { 青鳞: 8 }, clues: 1, flag: 'promise' },
  { key: 'map', node: 'market', label: '请海波东校对古图', desc: '核对一处变更的水路，线索＋1。老人提醒你先寻找出口', ties: { 海波东: 5 }, clues: 1 },
  { key: 'well', node: 'ruins', label: '调查古井水痕', desc: '辨明岩层走向，线索＋1，取得可供回看的一条调查记录', clues: 1 },
  { key: 'supplies', node: 'caravan', label: '购买备用清水', desc: '消耗6商金，饮水＋4。每次行走消耗1份饮水', cost: { resource: 'silver', amount: 6 }, water: 4 },
  { key: 'convoy', node: 'caravan', label: '护送落单行商进入营地', desc: '取得4商金，确认古河一行人的行踪，线索＋1', silver: 4, clues: 1 },
  { key: 'spring', node: 'oasis', label: '补满清水，辨认两族足迹', desc: '饮水＋5，线索＋1。泉边旧伤痕说明这条路也用于撤离', water: 5, clues: 1 },
  { key: 'pact', node: 'outpost', label: '向哨兵承诺不封锁平民退路', desc: '蛇人向导指出旧入口，线索＋1，蛇人族路线成功率额外＋5个百分点', ties: { 美杜莎: 8 }, clues: 1, flag: 'pact' },
  { key: 'wind', node: 'gorge', label: '循峡风辨认回路', desc: '线索＋2；护持不足时留下1层暗伤。行动前可在祭坛使用药物', clues: 2, scarBelow: 2 },
  { key: 'lava', node: 'lava', label: '观察岩浆排热方向', desc: '线索＋2，修为＋12。需要至少2点护持', clues: 2, xp: 12, minPrepared: 2 },
  { key: 'medicine', node: 'shrine', label: '用灵草重新调配护脉药液', desc: '消耗1灵草，护持＋1，有暗伤时消去1层。与初始准备可以叠加', cost: { resource: 'herbs', amount: 1 }, heal: 1, prepared: 1 },
  { key: 'pill', node: 'shrine', label: '服用灵丹稳定经脉', desc: '消耗1灵丹，护持＋2，有暗伤时消去1层', cost: { resource: 'elixirs', amount: 1 }, heal: 1, prepared: 2 },
];
