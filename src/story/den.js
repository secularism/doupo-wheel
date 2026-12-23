import { bloodEcho, grounds } from '../data/den.js';
import { B } from '../engine/stats.js';
import { o, buff, skill, die, q, qChoice } from '../engine/options.js';

const chapters = ['白耳求生', '猎场的界碑', '山火越岭', '故敌叩门', '第二道爪印', '归山之后'];
const years = [0, 1, 3, 10, 20, 40];
function wait(s) {
  return s.den && !s.den.done ? Math.max(0, s.den.start + years[s.den.log.length] - s.age) : 0;
}
export function denAction(s) {
  if (!B(s) || s.den?.done || wait(s) > 0) return;
  return o(
    '重返祖巢 · ' + chapters[s.den?.log.length || 0],
    { next: 'den', days: 8 },
    1,
    '八日 · ' +
      (s.den?.home || grounds[s.family][0]) +
      '，' +
      (s.den ? '探望白耳一族' : '追寻幼兽的求救声'),
  );
}
export function denReport(s) {
  const a = s.den;
  if (!a) return '';
  const left = wait(s);
  return [
    a.home + ' · 口粮 ' + a.food + ' · 族望 ' + a.trust,
    ...a.log,
    a.done
      ? '族谱已续'
      : chapters[a.log.length] + (left ? ' · 还需 ' + left + ' 年' : ' · 可在安排人生时回巢'),
  ].join('\n');
}
function record(s, text, change = {}) {
  const a = s.den || { start: s.age, home: grounds[s.family][0], food: 0, trust: 0, log: [] };
  return { set: { den: { ...a, ...change, log: [...a.log, s.age + '岁 · ' + text] } } };
}
function rescue(s, parent) {
  const [home, scene] = grounds[s.family];
  return qChoice(
    'den',
    '白耳求生 · ' + home,
    [
      buff(
        '带它回巢，把猎物分给它',
        { armor: 4 },
        1,
        record(s, '白耳第一次在你身旁睡着。', { trust: 2 }),
        '族望 2 · 口粮 0',
      ),
      buff(
        '引它找回族群，沿途储粮',
        { herbs: 1 },
        1,
        record(s, '白耳把第一块肉藏在你脚下。', { food: 2 }),
        '族望 0 · 口粮 2',
      ),
      s.herbs >= 2 &&
        buff(
          '敷药止血，带它一起觅食',
          { herbs: -2 },
          1,
          record(s, '白耳认得你的药香。', { food: 2, trust: 2 }),
          '消耗两份灵草 · 族望与口粮各 2',
        ),
    ],
    parent,
    scene + ' 它的耳尖被捕兽夹削去了小小一角。远处，猎犬的铜铃又响了。',
  );
}
function* hunt(s, parent) {
  const a = s.den,
    [, , track, art] = grounds[s.family];
  const risk = { 闲游: 3, 标准: 11, 逆境: 21 }[s.difficulty] ?? 11;
  const huntWin = 75 - risk;
  const choice = yield qChoice(
    'den',
    '猎场的界碑',
    [
      buff(
        track,
        { sense: 1 },
        1,
        record(s, '绕开了猎犬，白耳学会辨认你的记号。', { food: a.food + 2 }),
        '口粮 +2 · 保留界碑',
      ),
      o(
        '拔去界碑，独闯猎犬营地',
        { next: 'raid' },
        1,
        '夺粮 ' +
          huntWin +
          '% · 负伤 25% · 致命 ' +
          risk +
          '% · 免死 ' +
          s.ward +
          ' 次。胜可悟' +
          art +
          '，得四份口粮',
      ),
      (s.beastKing || s.territory36) &&
        buff(
          '以领主身份重划猎场',
          { armor: 5 },
          1,
          record(s, '两群共猎，铜铃从此挂上界碑。', {
            food: a.food + 3,
            trust: a.trust + 1,
            pact: true,
          }),
          '口粮 +3 · 族望 +1 · 与猎犬订盟',
        ),
    ],
    parent,
    '白耳嗅到了血。界碑那边的猎犬也在挨饿，它们的首领正是当年戴铜铃的那一只。',
  );
  if (!choice.f.next) return;
  const fatal = die(s, '猎犬围杀于界碑下', risk);
  yield q(
    'denRaid',
    '铜铃骤响',
    [
      skill(
        art,
        { power: 1, pass: 4 },
        huntWin,
        record(s, '你夺走猎犬的冬粮，铜铃留下一道长疤。', { food: a.food + 4, raid: true }),
      ),
      buff(
        '白耳把你拖出包围',
        { scars: 1 },
        25,
        record(s, '白耳救主，族群开始听它的号令。', { trust: a.trust + 2, raid: true }),
      ),
      { ...fatal, f: { ...fatal.f, ...record(s, '界碑下只剩凌乱的足迹。', { raid: true }) } },
    ],
    choice.round,
    '猎犬封住了退路。',
  );
}
function fire(s, parent) {
  const a = s.den;
  return qChoice(
    'den',
    '山火越岭',
    [
      a.food >= 2 &&
        buff(
          '分粮给老弱，穿过北隘',
          { rate: 5 },
          1,
          record(s, '北隘新巢点起了第一盏松脂灯。', {
            food: a.food - 2,
            trust: a.trust + 3,
            home: '北隘',
          }),
          '耗口粮 2 · 族望 +3',
        ),
      buff(
        '逆火开渠，保住故土',
        { scars: 1, armor: 8 },
        1,
        record(s, '你留下灼伤，白耳守住了祖巢。', { trust: a.trust + 2 }),
        '暗伤 +1 · 族望 +2',
      ),
      buff(
        '沿溪东迁，舍弃粮窖',
        { sense: 1 },
        1,
        record(s, '大家在浅滩安顿下来，旧粮窖没能带走。', { food: 0, home: '东溪' }),
        '清空口粮 · 无伤撤离',
      ),
    ],
    parent,
    '火线从两侧合围。白耳把最后一头跛腿老兽赶到队首，等你定夺。',
  );
}
function reunion(s, parent) {
  const a = s.den;
  const visit = a.pact
    ? '铜铃带来了盟约中许下的冬粮。'
    : a.raid
      ? '铜铃隔着溪水认出了你，却只将奄奄一息的小猎犬推了过来。'
      : '铜铃衔着小猎犬在巢外站了一夜。';
  return qChoice(
    'den',
    '故敌叩门',
    [
      a.pact &&
        skill(
          '同猎合围阵',
          { power: 1 },
          1,
          record(s, '两群在雪地里第一次并肩追猎。', { food: a.food + 2, trust: a.trust + 2 }),
          '盟约兑现 · 口粮与族望各 +2',
        ),
      !a.pact &&
        a.food >= 1 &&
        buff(
          '把最后一排暖窝让给小猎犬',
          { ward: 1 },
          1,
          record(s, '铜铃卸下颈铃，旧怨止于这一夜。', { food: a.food - 1, pact: true }),
          '耗口粮 1 · 结盟',
        ),
      buff(
        '守住边界，指给它们另一条生路',
        { armor: 6 },
        1,
        record(s, '两族隔河而居，互不相犯。', { trust: a.trust + 1 }),
        '族望 +1',
      ),
      buff(
        '让白耳带队护送它们翻山',
        { herbs: 2 },
        1,
        record(s, '白耳带回两株雪药，铜铃在山口目送它离去。'),
      ),
    ],
    parent,
    visit + ' 白耳已经成年，第一次把守夜的差事交给了晚辈。',
  );
}
function legacy(s, parent) {
  const a = s.den,
    [scene, art, d] = bloodEcho[s.species];
  return qChoice(
    'den',
    '第二道爪印 · ' + s.species,
    [
      skill(
        art,
        d,
        1,
        record(s, '借祖痕悟得' + art + '，白耳带幼崽守在洞外。', { art }),
        '血脉返祖 · 由你独修',
      ),
      skill('守巢长息法', { armor: 9, rate: 4 }, 1, record(s, '封存祖痕，教年幼的族人调息度冬。')),
      a.trust >= 3 &&
        skill(
          '薪血共鸣诀',
          { rate: 7, pass: 3 },
          1,
          record(s, '你将祖痕拓给白耳的孩子，取名小满。', { heir: true }),
          '族望达 3 · 培育下一代守巢者',
        ),
      a.pact &&
        skill(
          '双族听铃印',
          { power: 1, armor: 7 },
          1,
          record(s, '白耳和猎犬的孩子在同一面石壁上刻下了名字。', { shared: true }),
          '盟约传给两族后代',
        ),
    ],
    parent,
    scene + ' 白耳的孩子把爪子搭在母亲的旧印旁，恰好小了一圈。',
  );
}
function farewell(s, parent) {
  const a = s.den;
  const keeper = a.heir ? '小满' : a.shared ? '两族新首领' : '白耳的后人';
  const ending = '长守' + a.home + '，与' + keeper + '共护祖巢';
  return qChoice(
    'den',
    '归山之后',
    [
      buff(
        '交出巢印，再赴远方',
        { pass: 4 },
        1,
        record(s, keeper + '接掌祖巢，你从山口回望最后一眼。', { done: true }),
        '继续修炼，族谱留在机缘中',
      ),
      o(
        '留在族中，就此归隐',
        { finish: ending, set: { ...record(s, ending, { done: true }).set, retiredAt: s.age } },
        1,
        '主动结束本世 · 归隐时尚在世',
      ),
    ],
    parent,
    '自初遇已过' +
      (s.age - a.start) +
      '年。' +
      keeper +
      '把一枚旧捕兽夹送给你。铁齿早已磨平，如今它只用来夹住晾晒的药草。',
  );
}
export function* den(s, parent) {
  if (!denAction(s)) return;
  const n = s.den?.log.length || 0;
  if (n === 1) {
    yield* hunt(s, parent);
    return;
  }
  const slot = [rescue, null, fire, reunion, legacy, farewell][n](s, parent);
  if (s.den) slot.why = denReport(s).split('\n')[0] + '。' + slot.why;
  yield slot;
}
