import { finish } from './milestones.js';
import { peak } from './../engine/odds.js';
import { str, flag, H } from './../engine/stats.js';
import { buff, q, xp, die, o } from './../engine/options.js';
import { bloodRise, canDuel, canFlank, bonded } from './lineage.js';
function* war(s, parent) {
  yield* bloodRise(s, parent);
  if (s.ended) return;
  if (canDuel(s)) {
    const save = (label, w, msg, kill = false) =>
      buff(
        label,
        { ward: 2 },
        w,
        { set: { sealResult: msg, warResolved: true, coKill: kill } },
        '保住两尊帝身，开放联手飞升',
      );
    yield q(
      'assist',
      '三帝决战',
      [
        s.flankCut &&
          save('与萧炎合力斩杀魂天帝', s.triad ? 6 : 4, '你与萧炎联手，魂天帝陨落，两尊帝身俱在', true),
        s.arrayKey &&
          save('双帝合阵，封印魂天帝', s.jointArray ? 8 : 4, '两尊斗帝合阵封敌，萧炎保住帝身'),
        save('截断血海，萧炎封敌', 2, '你以帝力截断血海，萧炎封住魂天帝'),
        buff(
          '帝躯重创，萧炎自燃封敌',
          { scars: 3 },
          s.flankCut ? 2 : 5,
          { set: { warResolved: true } },
          '失去结伴飞升机会',
        ),
      ],
      parent,
      '同为斗帝且已结生死之交。先破血祭阵方可合斩，阵印只开放合阵',
    );
    return;
  }
  if (canFlank(s)) {
    yield q(
      'flank',
      '血祭大阵',
      [
        buff(
          '斩断血祭支脉',
          { pass: 7, ward: 1 },
          5,
          { set: { frontSaved: true, warResolved: true } },
          '救下联军，帝战由萧炎收尾',
        ),
        buff(
          '以帝魂护住联军',
          { armor: 16 },
          4,
          { set: { frontSaved: true, warResolved: true } },
          '生还的盟友可助你冲关',
        ),
        buff('血阵反噬，灵魂受创', { scars: 2 }, 3, { set: { warResolved: true } }),
      ],
      parent,
      '九星斗圣巅峰或九阶巅峰、帝境灵魂、萧炎挚友、异火阵印齐备。只打外围',
    );
    return;
  }
  const p = str(s);
  const opts = [
    p >= 7 && xp(s, '炼化战场残火', 18, 4),
    xp(s, '被血海波及', -25),
    flag(s, '炎盟庇护') && buff('炎帝出手护住族人', { ward: 2 }, 8),
    p >= 8 &&
      buff(
        '开辟空间通道，转移联军',
        { pass: 4 },
        4,
        { set: { frontSaved: true } },
        '幸存联军可助你冲关',
      ),
    bonded(s) &&
      s.arrayKey &&
      buff('以阵印护送伤员', { ward: 1 }, 5, { set: { frontSaved: true } }, '获联军护法'),
    p < 6 && !flag(s, '炎盟庇护') && die(s, '双帝余波'),
    buff('退入联军护阵', { armor: 18 }, 3),
    buff('掩护族人撤离', { pass: 3 }, 3),
  ];
  for (const a of opts.filter(Boolean)) a.f.set = { ...a.f.set, warResolved: true };
  yield q(
    'xiao15',
    '帝战余波',
    opts,
    parent,
    '未成斗帝只能应对余波。八阶或斗尊可开空间通道，阵印可救人',
  );
}

// 尚有源气的远古可以封存一缕天地源气。跨世不赠境界，不夺萧炎的石像传承或魂天帝的雏丹。
function* ancientReturn(s, parent) {
  const stored = s.year < -10000 && peak(s);
  const travel = (name, year, w) =>
    o(
      name,
      { jump: year, stasis: true, set: { hasOrigin: stored, hermit: true } },
      w,
      (stored ? '封存一缕源气，' : '') + '出关于' + H.at(year)[1],
    );
  const seal = yield q(
    'reclusion',
    '冲帝时机',
    [
      buff('当世冲帝', { pass: 4 }, 6),
      travel('封入远古遗迹', 15, 4),
      travel('入菩提树下沉眠', 17, 3),
      finish('留传承，开辟圣境', 1),
    ],
    parent,
    '巅峰修为已满，沉淀期已过。跨世失去当世机缘，只有源气未尽时可封存源气',
  );
  if (!s.hermit || s.ended) return;
  const ruins = s.year === 15;
  const a = yield q(
    'returnMeet',
    ruins ? '遗迹破封' : '菩提幻境',
    [
      buff(
        ruins ? '助萧炎救下紫妍' : '与萧炎共破百世幻境',
        { ward: 1 },
        5,
        { set: { yanFriend: true, triad: ruins } },
        ruins ? '结交萧炎、紫妍，开放龙族援手' : '结为挚友，开放天府盟约',
      ),
      buff(ruins ? '独取斗圣遗骨' : '独取菩提心', { pass: 9 }, 3),
      buff(
        ruins ? '指点紫妍炼化龙凰果' : '助古族破除幻境',
        { armor: 22 },
        2,
        { set: { triad: ruins } },
        ruins ? '古龙族可助你破阵' : '灵魂防护强化',
      ),
      buff('破封反噬', { scars: 2 }, 2),
    ],
    seal.round,
    '隐世至遗迹或菩提现世。能否结交故人由此次落点决定',
  );
  if (!s.yanFriend) return;
  const b = yield q(
    'alliance',
    '天府盟约',
    [
      buff(
        '萧炎以异火助你炼化残印',
        { pass: 8 },
        5,
        { jump: 18, set: { oath: true, arrayKey: true } },
        '结为生死之交，掌握异火阵印',
      ),
      s.triad &&
        buff(
          '与萧炎、紫妍共立血誓',
          { pass: 6, ward: 1 },
          5,
          { jump: 18, set: { oath: true } },
          '三人结盟，紫妍可突袭血阵',
        ),
      buff('独闯魂殿，夺回灵魂本源', { sense: 2 }, 3, { jump: 18 }),
      buff('闭关养伤，谢绝入盟', { armor: 22 }, 2, { jump: 18 }),
    ],
    a.round,
    '曾联手救人或共破幻境。第二次互助才能结成生死之交',
  );
  if (!s.oath) return;
  yield q(
    'pact',
    '冲帝护法',
    [
      s.triad &&
        buff(
          '紫妍寻到位面裂隙',
          { pass: 4 },
          3,
          { jump: 21, set: { riftKey: true } },
          '可从天外引入源气',
        ),
      !s.arrayKey &&
        buff(
          '萧炎留下异火阵印',
          { pass: 6 },
          4,
          { jump: 21, set: { arrayKey: true } },
          '成帝后可双帝合阵',
        ),
      buff('古元护法，稳固帝基', { pass: 10 }, 4, { jump: 21 }),
      buff('魂族偷袭，暗伤加重', { scars: 2 }, 2, { jump: 21 }),
    ],
    b.round,
    '萧炎进古帝洞府接受传承，你须另寻源气，单独冲帝',
  );
}
function* imperialWar(s, parent) {
  const prep = yield q(
    'warPlan',
    '中州血祭',
    [
      buff(
        '以帝威震碎血祭阵眼',
        { power: 2 },
        4,
        { jump: 22, set: { flankCut: true } },
        '血海失去补充，开放合斩',
      ),
      s.triad &&
        buff(
          '紫妍定位阵眼，你以帝力破阵',
          { ward: 1 },
          5,
          { jump: 22, set: { flankCut: true } },
          '龙族断后，开放合斩',
        ),
      s.arrayKey &&
        buff(
          '与萧炎共布异火大阵',
          { armor: 22 },
          4,
          { jump: 22, set: { jointArray: true } },
          '合阵成功权重提高',
        ),
      buff(
        '护住中州，错失破阵时机',
        { ward: 1 },
        3,
        { jump: 22, set: { frontSaved: true } },
        '血海尚在，无法合斩',
      ),
    ],
    parent,
    '你已另取源气成帝。魂天帝血祭中州，萧炎接受古帝传承',
  );
  yield* war(s, prep.round);
}

// 所有敌意均来自具体利益冲突，出生和血统本身不计仇怨。
const conflicts = {
  [-4]: '夺萧家聚气散',
  [-3]: '夺萧炎温养灵液',
  0: '替云岚宗索回聘礼',
  1: '独占狮王洞紫晶源',
  2: '劫走地火莲子',
  3: '协助云岚宗围捕萧炎',
  4: '洗劫萧家丹库',
  5: '夺磐门火能',
  7: '助韩枫夺火',
  8: '助魂殿拘药尘',
  9: '截走炎盟丹药',
  10: '独占岩浆火珠',
  11: '抢占血潭名额',
  12: '夺叶家阳火古坛',
  13: '截走星域龙印',
  14: '向魂殿泄露救援路线',
  15: '争夺远古斗技',
  16: '争夺天墓能量核',
  17: '独占菩提子',
  18: '替魂殿截下援军',
  19: '夺妖火本源碎片',
  20: '夺药族丹方',
  21: '替魂族夺玉',
};
function grievance(s, label) {
  if (!label) return null;
  const betray = !!s.yanFriend;
  return xp(
    s,
    (betray ? '背盟，' : '') + label,
    26,
    betRarity(s),
    { feud: betray ? 2 : 1 },
    '结怨后可触发追索、和解或死战',
  );
}
const betRarity = (s) => (s.enmity ? 2 : 1);

export { imperialWar, ancientReturn, grievance, war, conflicts };
