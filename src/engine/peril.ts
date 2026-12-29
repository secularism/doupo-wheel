import type { GameState } from './types.ts';
import { B, clamp, snake } from './stats.ts';
import { buff, die, q } from './options.ts';
import { prop } from './odds.ts';

type Peril = [title: string, escape: string, wound: string, death: string];

export function drawPeril(s: GameState, parent: number, random: () => number) {
  const threat = Math.min(12, s.scars * 2 + Math.max(0, s.rank - 3));
  if (random() * 100 >= 30 + threat) return null;
  const pool: Peril[] = [
    ['灵脉崩塌', '循地气寻得生门', '落石震伤肺腑', '山腹塌陷，葬身灵脉'],
    ['心魔入定', '识破幻境，斩断执念', '心神失守，经脉逆行', '心魔夺舍，神魂俱灭'],
    ['毒瘴封山', '借风势脱出瘴林', '瘴毒入体，强行散功', '毒瘴攻心，倒在山道'],
  ];
  if (B(s)) {
    pool.push(
      ['猎兽围剿', '撕开猎网，遁入深林', '破阵时被锁链贯骨', '遭猎兽团围杀，魔核被夺'],
      ['血脉暴走', '驯服兽性，稳住魔核', '血脉相冲，魔核开裂', '魔核破碎，血脉枯竭'],
    );
  } else if (snake(s)) {
    pool.push(['蜕鳞之劫', '借月华重塑鳞甲', '蜕鳞受阻，蛇魂受创', '蜕鳞失败，蛇魂消散']);
  } else {
    pool.push(['夜袭夺宝', '反破伏阵，遁入山门', '身中暗箭，负伤突围', '遭伏击，殒命荒郊']);
  }
  if (s.rank >= 5)
    pool.push(['天雷锁境', '引雷淬体，破劫而出', '护体斗气被雷霆击穿', '天雷贯顶，肉身尽毁']);
  if (s.fires.length)
    pool.push(['异火噬主', '重封火种，守住心脉', '异火灼伤经脉', '异火反噬，化为灰烬']);
  if (s.silver >= 40)
    pool.push(['商路截杀', '识破埋伏，绕过劫匪', '护送商队时身受重伤', '劫匪截道，命丧商途']);
  const [title, escape, wound, death] = pool[Math.floor(random() * pool.length)];
  const defense = clamp(Math.floor(s.armor / 5) + s.power + s.sense, 0, 18);
  const fatal = 26 + threat - defense;
  const injury = 42 - Math.floor(defense / 2);
  return q(
    'peril',
    '险劫 · ' + title,
    [
      buff(escape, { pass: 2 }, 100 - fatal - injury),
      buff(wound, { scars: 1 }, injury, { xp: -Math.min(s.exp, prop(s, -18)) }),
      die(s, death, fatal),
    ],
    parent,
    '暗伤与境界加重劫数，防御、战力和感知可助脱险。',
  );
}
