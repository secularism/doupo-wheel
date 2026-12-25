import { qChoice, buff } from '../engine/options.ts';
const regions = {
  加玛: [0, 1, 3, 4, 8, 9],
  沙漠: [2],
  黑角域: [5, 6, 7, 10],
  中州: [11, 12, 13, 14, 16, 17, 18, 19, 20, 21],
  兽域: [15],
};
export function destination(year) {
  return Object.keys(regions).find((k) => regions[k].includes(year));
}
export function* travel(s, home, parent) {
  const to = destination(s.year),
    from = s.region || home;
  if (!to || from === to) return true;
  const pass = s.silver >= 12;
  const r = yield qChoice(
    'journey',
    '行程 · ' + to,
    [
      buff(
        '留在' + from + '听取消息',
        { rate: 2 },
        1,
        { set: { region: from, newsYear: s.year } },
        '错过本地机缘，仍会结算赌约',
      ),
      buff('随行商赶赴' + to, { armor: -3 }, 1, { set: { region: to } }, '舟车劳顿，本年参与当地剧情'),
      pass &&
        buff('乘空间船前往' + to, { silver: -12 }, 1, { set: { region: to } }, '直接抵达，保留防御'),
    ],
    parent,
    `${from} → ${to}　商金 ${s.silver}。行程会改变之后的驻地。`,
  );
  return r.f.set.region === to;
}
