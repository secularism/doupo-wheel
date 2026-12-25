import { rival } from './rival.js';
import { grievance } from './war.js';
import { method, art } from './treasure.js';
import { strength, peak } from './../engine/odds.ts';
import { fire } from './fire.js';
import { B, L, H, need, realm, S, str } from './../engine/stats.ts';
import { q, xp, buff, o, die } from './../engine/options.ts';
function* ring(s, parent) {
  const v = yield q(
    'ringWake',
    '温养药老',
    [
      s.exp
        ? xp(s, '供养残魂', -22, 4, { set: { awakeYao: true } }, '唤醒药老')
        : buff('以斗气温养', { rate: -10 }, 4, { set: { awakeYao: true } }, '唤醒药老'),
      buff('献出灵魂药材', { sense: 1 }, 4, { set: { awakeYao: true } }, '药老提前苏醒'),
      buff('封存残魂', { armor: 15 }, 2, { set: { sealedRing: true } }, '获得残魂护持，关闭拜师线'),
    ],
    parent,
    '药尘遇害后、萧炎出生前得到黑戒。此后萧炎不会再因它倒退',
  );
  if (!s.awakeYao) return;
  const firePath = !B(s) && s.element.includes('火');
  const d = yield q(
    'yaoTeach',
    '药老传承',
    [
      firePath &&
        !s.mantra &&
        o(
          '药老亲授焚诀',
          {
            set: {
              disciple: true,
              mantra: true,
              grade: Math.max(0, s.grade),
              method: s.grade > 0 ? '焚诀·' + L.methods[s.grade][0] : '焚诀',
            },
            d: { rate: 18 },
          },
          8,
          '可吞噬多种异火，开放韩枫清算',
        ),
      !B(s) &&
        s.element === '火中带木' &&
        s.sense >= 2 &&
        s.pill < 8 &&
        buff('拜师修炼丹术', { pill: 1, pass: 6 }, 5, { set: { disciple: true } }, '开放炼药与韩枫清算'),
      B(s) &&
        buff(
          '药老炼化兽火',
          { rate: 25, power: 1 },
          6,
          { set: { disciple: true } },
          '获得药老护法与清算资格',
        ),
      buff(
        '拜师修炼魂诀',
        { sense: 2, rate: 12 },
        4,
        { set: { disciple: true } },
        '药老护法，开放韩枫清算',
      ),
      buff('只换一枚护命丹', { ward: 1 }, 2),
    ],
    v.round,
    '依据属性、感知和本体选择传承，保留已经修成的功法品级',
  );
  if (s.disciple && s.mantra && s.rank >= 1 && s.fires.length < 5) yield* fire(s, d.round);
}
function* revenge(s, parent) {
  if (!s.disciple || s.confronted || s.rank < 5 || s.year >= 7) return;
  yield q(
    'han',
    '清算韩枫',
    [
      strength(s) >= 6 &&
        buff(
          '夺回焚诀残卷',
          { rate: 30, ward: 1 },
          5,
          { set: { ringVengeance: true, confronted: true } },
          '韩枫伏诛，开放星陨阁传承',
        ),
      buff('药老护住灵魂', { power: 1 }, 3, { set: { confronted: true } }),
      xp(s, '炼化海心焰余火', 36, 2, { set: { confronted: true } }),
      { ...die(s, '遭韩枫反噬', 2), f: { ...die(s, '遭韩枫反噬').f, set: { confronted: true } } },
    ],
    parent,
    '药老弟子达到斗王或五阶，韩枫仍在世。战力六阶起能夺回残卷',
  );
}
function* bloodRise(s, parent) {
  if (s.clan !== '萧族' || s.bloodAwake || !H.yan(s) || s.emperor) return;
  const base = s.kin === 3 ? 7 : s.kin === 2 ? 5 : 3;
  const opts = [0, 1, 2].map((i) => {
    const target = Math.min(11, Math.max(s.rank, base + i));
    const xpTo =
      target === s.rank
        ? s.exp + Math.round(need(s) * [0.35, 0.65, 0.95][i])
        : Math.round(L.human[target] * [0.2, 0.45, 0.7][i]);
    const a = { ...s, rank: target, exp: xpTo };
    return o(
      ['帝血复苏', '血脉返祖', '族纹大成'][i] + '，' + realm(a),
      { bloodJump: { rank: target, exp: xpTo }, d: { pass: 5 + i * 3, rate: 12 + 6 * i } },
      [5, 3, 1][i],
      '血缘决定觉醒层次',
    );
  });
  const r = yield q(
    'bloodRise',
    '萧族帝血觉醒',
    opts,
    parent,
    '萧炎已成帝。近支、旁支、远支分别从斗宗、斗王、大斗师计算。高于该境界时增加当前修为',
  );
  if (!s.method) yield* method(s, r.round);
  if (s.rank >= 4) yield* art(s, r.round);
}
function* ancient(s, parent) {
  const t = s.year,
    k = s.rank,
    b = B(s);
  if (t < -10000) {
    yield q(
      'prime',
      t === -100000 ? '斗帝遗藏' : '陀舍古帝传承',
      [
        buff(
          '吸纳远古源气',
          { pass: 10, rate: 22 },
          5,
          { set: { emperorMark: true } },
          '保留一缕源气，冲帝时可炼化',
        ),
        xp(s, '帝丹淬体', 62, 3),
        buff('帝境残魂灌顶', { sense: 3 }, 3),
        buff('遭帝威震伤', { scars: 1 }, 2),
      ],
      parent,
      '远古斗帝尚在，冲帝可直接争夺天地源气',
    );
  } else if (t === -10000) {
    yield q(
      'last',
      '末帝遗府',
      [
        buff('封印一缕源气', { pass: 6 }, 3, { set: { emperorMark: true } }, '后世可凭印记冲帝'),
        xp(s, '炼化帝炎余烬', 56, 4),
        buff('被洞府禁制重伤', { scars: 1 }, 2),
      ],
      parent,
      '陀舍古帝离去，天地源气耗尽',
    );
  } else if (t === -1600 || t === -1100) {
    yield q(
      'houses',
      '八族争雄',
      [
        s.clan === '萧族' &&
          buff('萧族祖地洗髓', { rate: 26 }, 6, { set: { clanRelic: true } }, '可炼化先祖源气'),
        s.clan && buff('族长赐下族纹', { pass: 10 }, 4),
        b && !S.high(s) && buff('古族契约兽', { armor: 22 }, 4),
        xp(s, '炼化古族精血', 36, 4),
        buff('魂族夺脉', { scars: 1, rate: -10 }, 2),
        xp(s, '进入雷池淬体', 24, 3),
      ],
      parent,
      '远古八族势力鼎盛，按血统筛选',
    );
  } else if (t === -1000) {
    if (s.clanSafe || s.ownEmpire) return;
    yield q(
      'xuan',
      '萧玄冲帝',
      [
        s.clan === '萧族' &&
          buff('护送族人突围', { ward: 1 }, 4, { set: { clanRelic: true } }, '保住先祖留下的源气'),
        s.clan === '萧族' && buff('血脉被抽离', { rate: -20, scars: 1 }, 4),
        ((peak(s) && s.soul === 3) || (s.clan === '萧族' && s.clanRelic && str(s) >= 7)) &&
          buff(
            s.clanRelic ? '献出祖传源气，保全族脉' : '截断献祭，保全族脉',
            { power: 2, pass: 8 },
            7,
            { set: { clanSafe: true, relicSpent: !!s.clanRelic, clanRelic: false } },
            '改写萧家未来，萧炎改在萧界修炼',
          ),
        xp(s, '吸收帝境残魂', 38, 4),
        buff('古元出手相救', { ward: 1 }, 3),
        die(s, '魂族围杀', 1),
      ],
      parent,
      '萧玄仍在。巅峰圣境与帝境灵魂可截阵，萧族斗宗以上可献出祖传源气',
    );
  } else if (t === -999 && !s.clanSafe) {
    yield q(
      'fall',
      '萧族余脉',
      [buff('古族庇护', { armor: 18 }), xp(s, '继承萧族秘法', 40), buff('魂族追杀', { scars: 1 })],
      parent,
      '萧玄冲帝失败，萧族败退',
    );
  } else if (t === -90) {
    yield q(
      'yaoPast',
      '星陨阁初立',
      [buff('风闲传授身法', { armor: 18 }), xp(s, '药尘赐丹', 35), buff('误食废丹', { rate: -8 })],
      parent,
      '韩枫弑师之前，药尘仍有肉身',
    );
  } else if (t >= -50 && t < -15 && !s.ringTried && (!s.clanSafe || !s.ownEmpire)) {
    const can = !b || s.form,
      options = [
        can &&
          o(
            '捡到药老的黑戒',
            { next: 'ringWake', set: { ringTried: true, ringOwner: true } },
            5,
            '药老归你，改写萧炎的修炼路线',
          ),
        xp(s, '捡到药尊者遗丹', 38, 4, { set: { ringTried: true } }),
        buff('韩枫的兽火残卷', { power: 1 }, 3, { set: { ringTried: true } }),
        b && xp(s, '吞下药鼎残丹', 44, 4, { set: { ringTried: true } }),
        buff('被魂殿震伤', { scars: 1 }, 2, { set: { ringTried: true } }),
      ];
    const r = yield q(
      'ringFind',
      t === -50 ? '韩枫弑师' : '骨炎戒下落',
      options,
      parent,
      '韩枫弑师至萧炎出生前。能佩戒的人身或化形魔兽才可能获得黑戒',
    );
    if (r.f.next) yield* ring(s, r.round);
  }
}
function* forked(s, parent) {
  const t = s.year,
    x = s.ownEmpire || s.clanSafe;
  if (t === -15) {
    yield q(
      'changedBirth',
      '萧炎降生',
      x
        ? [buff('萧族血脉共鸣', { pass: 8 }), xp(s, '祖祠洗髓', 32), buff('护族大阵认主', { ward: 1 })]
        : [
            xp(s, '炼化萧家贺礼灵药', 28),
            buff('留下护身玉简', { pass: 7 }, 3, { set: { birthFavor: true } }, '萧炎长大后可回赠灵丹'),
            buff('炼化温魂药液', { rate: 18 }),
          ],
      parent,
      '萧炎刚刚出生，尚未开始修炼',
    );
  } else if (t === -4 || t === 0 || t === 3) {
    let own = x
      ? [buff('萧族族纹共鸣', { pass: 9 }), xp(s, '萧界血池淬体', 44), buff('古族护道', { ward: 1 })]
      : [
          xp(s, '指点萧炎，参悟斗技', 28),
          !s.yanFriend
            ? buff(
                '传授萧炎斗技',
                { pass: 7 },
                3,
                { set: { yanFriend: true } },
                '萧炎成为挚友，开启合击',
              )
            : buff('与萧炎共创斗技', { power: 1 }, 3),
          buff('炼化异兽精血', { rate: 18 }),
          s.birthFavor && xp(s, '萧炎回赠灵丹', 40, 5, { set: { birthFavor: false } }),
        ];
    if (s.enmity) own = own.filter((a) => a && !/传授萧炎|指点萧炎|回赠/.test(a.label));
    own.push(grievance(s, x ? '私夺帝裔族纹' : '独占萧家灵药'));
    const clash = yield q(
      'changedYouth',
      x ? '萧族帝裔' : '萧炎修炼',
      own,
      parent,
      '萧炎修为未倒退，取消退婚押注与原拜师线',
    );
    yield* rival(s, clash.round, !!clash.f.feud);
  } else if ([5, 9, 14, 16, 19].includes(t)) {
    const clash = yield q(
      'changedClash',
      x ? '魂族夺玉' : '魂殿追戒',
      [
        xp(s, x ? '夺回萧族秘藏' : '炼化护法残魂', 35),
        buff(x ? '萧族大阵护身' : '药老灵魂护体', { ward: 1 }),
        buff('重伤脱身', { scars: 1 }),
        s.yanFriend && buff('萧炎联手御敌', { power: 2 }),
        grievance(s, '争夺萧家秘藏'),
      ],
      parent,
      '世界线已改变，原时点的萧炎专属剧情停用',
    );
    yield* rival(s, clash.round, !!clash.f.feud);
  } else if (t === 21) {
    yield q(
      'changedGate',
      x ? '萧界守玉' : '古帝择主',
      [
        x && buff('守住古玉', { ward: 1 }, 5, { set: { jadeHeld: true } }),
        s.rank >= 7 &&
          buff('获得古帝认可', { pass: 12 }, 5, { set: { emperorMark: true } }, '源气盘增加古帝传承'),
        xp(s, '炼化古帝余火', 45),
        buff('空间乱流重伤', { scars: 1 }),
      ],
      parent,
      '原本的古帝传承已改写',
    );
  } else if (t === 22) {
    yield q(
      'changedEnd',
      x ? '八族决战' : '帝路争夺',
      [
        buff('守住位面裂缝', { pass: 10 }, 3, { set: { emperorMark: true } }, '从裂缝获得一缕源气'),
        xp(s, '炼化魂族精血', 42),
        die(s, '魂族反扑', 1),
        s.yanFriend && buff('与萧炎合击', { ward: 2 }, 4),
      ],
      parent,
      '缺少原著的成帝条件，不结算原双帝之战或萧炎帝血',
    );
  }
}
// 战局按真境界分层。帝境灵魂不等于斗帝，阵印不能替代帝之源气。
const bonded = (s) => s.yanFriend && !s.enmity && !s.yanDead && !s.hall;
const canDuel = (s) =>
  s.year === 22 &&
  s.emperor &&
  !s.upper &&
  s.oath &&
  bonded(s) &&
  s.flags.includes('源气') &&
  H.canon(s) &&
  !s.warResolved;
const canFlank = (s) =>
  s.year === 22 && peak(s) && s.soul === 3 && bonded(s) && s.arrayKey && H.canon(s);

export { bonded, bloodRise, canDuel, canFlank, ancient, forked, revenge };
