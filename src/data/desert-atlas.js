// 同人支线地点。x/y为区域道路格坐标，day为行走该段道路所需日数。
export const desertSites = [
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
export const desertRoads = [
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
export const desertSite = (id) => desertSites.find((s) => s.id === id);
export const desertNeighbors = (id) =>
  desertRoads
    .filter((r) => r[0] === id || r[1] === id)
    .map(([a, b, days]) => ({ site: desertSite(a === id ? b : a), days }));
// 将道路投影为格点。路径始终沿道路，其他沙丘格不能通行。
export function desertRoadCells(from, to) {
  let { x, y } = desertSite(from);
  const target = desertSite(to),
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
