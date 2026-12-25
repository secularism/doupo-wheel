import { sacred } from './../engine/odds.ts';
import { vocations } from './../data/vocations.js';
import { toxic } from './alchemy.js';
import { flag, snake, J, B, learnt, str, realm, S, cn, H } from './../engine/stats.ts';
import { fire } from './fire.js';
import { q, qChoice, buff, xp, o, die, skill } from './../engine/options.ts';
import { method, treasure, art, soul, pill } from './treasure.js';
function* elite(s, parent) {
  if (s.rank === 1 && !s.method) yield* method(s, parent);
  else if (s.rank === 1 && s.disciple && s.mantra) {
    if (s.element === '火中带木' && s.sense >= 2 && !s.pill)
      yield q(
        'alchemy',
        '药老炼药术',
        [
          buff('一品炼药师', { pill: 1 }, 3),
          buff('二品炼药师', { pill: 2 }, 2),
          xp(s, '炸鼎，改修斗气', 20),
        ],
        parent,
        '药老亲授焚诀，火中带木、感知至少2',
      );
    yield* fire(s, parent);
  }
  if (s.dead) return;
  if (s.rank === 2 && s.lineage >= 2) {
    const pick = yield q(
      'treasury',
      '族库传承',
      [
        xp(s, '先祖斗气灌顶', 60, 4),
        buff('长老护法', { pass: 8 }, 3),
        o('族库秘宝', { next: 'treasure' }, 4, '抽取本阶宝物'),
        buff('血脉护印', { ward: 1 }, 2),
      ],
      parent,
      '长老亲传或少族长，斗师后入族库',
    );
    if (pick.f.next) yield* treasure(s, pick.round);
  }
  if (s.rank === 2 || s.rank === 4 || s.rank === 7 || s.rank === 11) yield* art(s, parent);
  if ([3, 7, 11].includes(s.rank)) yield* soul(s, parent);
  if ([2, 3, 4, 5, 6, 7, 8, 11].includes(s.rank)) yield* pill(s, parent);
  if (s.rank === 3 && flag(s, '外院')) {
    const p = yield q(
      'inner',
      '内院选拔赛',
      [
        xp(s, '落选，闭关苦修', 16, 2),
        buff('进入前五十', { rate: 15 }, 4, { add: '内院' }, '开放火能猎捕赛'),
        buff('进入前五', { pass: 9 }, 2, { add: '内院' }, '开放火能猎捕赛'),
      ],
      parent,
      '外院且达到大斗师',
    );
    if (flag(s, '内院')) {
      const h = yield q(
        'hunt',
        '火能猎捕赛',
        [
          xp(s, '反抢老生火能', 38),
          xp(s, '保住火能', 18),
          buff('火能被抢光', { rate: -8 }),
          buff('抢到黑白双煞队的火能', { rate: 18 }),
        ],
        p.round,
        '内院前五十',
      );
      yield q(
        'tower',
        '天焚炼气塔',
        [
          buff('心火淬体', { rate: 20 }),
          buff('火毒入体', { armor: -10 }),
          xp(s, '潜入下一层', 30),
          xp(s, '炼化心火', 22),
        ],
        h.round,
        '入内院后修炼',
      );
    }
  }
  if (s.rank === 4 && flag(s, '内院')) {
    const k = yield q(
      'contest',
      '强榜大赛',
      [
        xp(s, '止步前五十', 12),
        xp(s, '第十一名', 22),
        buff('强榜前十', { power: 1 }, 3, { add: '强榜前十' }, '加抽心炎锻体'),
        buff('强榜第一', { rate: 22 }, 1, { add: '强榜前十' }, '加抽心炎锻体'),
      ],
      parent,
      '已进内院且达到斗灵',
    );
    if (flag(s, '强榜前十'))
      yield q(
        'heart',
        '本源心炎锻体',
        [xp(s, '淬体成功', 42, 3), buff('心火反噬', { rate: -12 }), buff('经脉扩张', { pass: 12 })],
        k.round,
        '强榜前十',
      );
  }
  if (s.rank === 3 && s.body === '厄难毒体') {
    const p = yield q(
      'poison',
      '厄难毒体爆发',
      [
        buff('封印毒体', { rate: -15 }, 2),
        xp(s, '以毒攻毒', 40, 3, { set: { poisonQuest: true } }, '强行吞毒进阶，开启毒修线'),
        buff('压制毒性，寻毒丹之法', { pass: 4 }, 3, { set: { poisonQuest: true } }, '高阶可借外力凝丹'),
        die(s, '毒体失控'),
      ],
      parent,
      '厄难毒体达到大斗师',
    );
  }
  if (s.rank === 5 && s.body === '厄难毒体' && !s.poisonMid) {
    yield q(
      'poisonSect',
      '出云毒宗',
      [
        buff(
          '接掌出云万蝎门，吞噬万毒',
          { rate: 28, power: 1 },
          4,
          { set: { poisonMid: true, poisonQuest: true } },
          '毒功大成，名震西北',
        ),
        s.friend === '小医仙' &&
          buff(
            '与小医仙同参毒经',
            { sense: 2, pass: 5 },
            4,
            { set: { poisonMid: true, poisonQuest: true } },
            '双毒体共鸣，凝丹把握大增',
          ),
        xp(s, '闯入毒瘴深渊淬体', 36, 3, { set: { poisonMid: true } }),
        buff('毒气反噬心脉', { scars: 1 }, 2, { set: { poisonMid: true } }),
      ],
      parent,
      '厄难毒体晋升斗王，前往出云帝国历练',
    );
  }
  if (s.rank >= 7 && s.body === '厄难毒体') yield* toxic(s, parent);
  if (s.dead) return;
  if (s.rank === 6 && snake(s)) {
    const t = yield q(
      'snakeFire',
      '蛇魂进化',
      [
        xp(s, '吞服蛇髓', 28),
        buff('伴生魂强化', { power: 1 }),
        o(s.fires.length ? '本命异火淬体' : '借异火淬体', { next: 'molt' }, 4, '转蛇魂蜕变'),
      ],
      parent,
      '蛇人族斗皇起',
    );
    if (t.f.next)
      yield q(
        'molt',
        '蛇魂蜕变',
        [
          skill('七彩吞天蟒', { power: 2, rate: 30 }, 3),
          buff('进化失败', { rate: -18 }),
          die(s, '异火焚身'),
        ],
        t.round,
        '已得到异火淬体机会',
      );
  }
  if (s.dead) return;
  if (
    [2, 5, 8].includes(s.rank) &&
    s.element.includes('火') &&
    (!s.fires.length || s.mantra) &&
    s.fires.length < 5
  ) {
    const h = yield q(
      'fireClue',
      '火种机缘',
      [
        o('异火现世', { next: 'fire' }, 5, '加抽异火种类'),
        buff('炼化兽火', { rate: 14 }, 2),
        xp(s, '吸收一缕子火', 26, 2),
      ],
      parent,
      '火属性，可容纳新火种',
    );
    if (h.f.next) yield* fire(s, h.round);
  }
}
function finish(label, w = 1, ending = label, extra = {}) {
  return o(label, { finish: ending, ...extra }, w);
}
const pathEnding = (s) => (s.path === '丹坊' && s.pill < 4 ? '开设连城药行' : J.paths[s.path].end);
function settlements(s) {
  const b = B(s),
    k = s.rank;
  return [
    s.renown36 >= 3 && finish(s.rebel36 ? '弃暗投明，万魂归乡' : vocations[s.vocation][4], 9),
    s.cloudMaster && finish('云岚中兴', 8),
    learnt(s, '毒丹凝成') && finish(s.bonds.小医仙 ? '双毒并世' : '万毒之尊', 8),
    s.path &&
      s.pathRank >= 2 &&
      str(s) >= (J.paths[s.path].levels ? 9 : B(s) ? 6 : 5) &&
      finish(pathEnding(s), s.pathRank >= 3 ? 12 : 7),
    s.path && s.owned && s.pathRank < 2 && finish(J.paths[s.path].retire, 4),
    finish(b ? '回归祖地' : '归隐潜修', 2, (b ? '回归祖地，' : '归隐潜修，') + '止步' + realm(s)),
    b && k < 6 && finish(S.noble(s) ? '回族潜修，传承血脉' : '独居深山，繁衍族群', 3),
    !b && k < 4 && finish('回乡传授斗气', 2),
    k >= (b ? 6 : 4) &&
      finish(b ? '开辟兽域' : '开山立宗', 3, b ? '开辟兽域，成为一方兽王' : '开山立宗，成为一宗之主'),
    s.clan &&
      !S.broken(s) &&
      (S.oldClan(s) ? sacred(s) : k >= 5) &&
      finish('接掌家族', 2, '接掌' + s.clan + '，守护族人'),
    s.pill >= 4 && finish('开设丹堂', 3, cn[s.pill] + '品炼药师，开设丹堂'),
    s.disciple && k >= 5 && finish('重建药尊者一脉', 3),
    s.friend && k >= 3 && finish('与挚友共掌宗门', 3, '与' + s.friend + '共掌宗门'),
    s.heir36 && finish('弟子归来，桃李满天下', 9),
    s.successor && finish(/幼兽|子嗣/.test(s.protege) ? '传位后裔，归隐祖地' : '传功弟子，退隐山林', 6),
    s.lover && finish('与道侣归隐', 4, '与' + s.lover + '归隐'),
    s.yanFriend && s.year >= 23 && H.yan(s) && finish('留守炎盟', 3, '留守炎盟，坐镇加玛'),
    s.bloodAwake && k >= 8 && finish('接掌萧族长老席', 2),
    flag(s, '内院') && k >= 8 && finish('执掌迦南内院', 2),
    b && !S.noble(s) && k >= 7 && finish('登上兽王之位', 2, '统领' + s.family + '，晋为兽王'),
    s.order === '魂帝统治' && s.hall && finish('执掌魂殿', 6),
    s.coalition && s.order && s.order !== '魂帝统治' && finish('接掌中州联军', 5),
    s.yanDead && s.jade === '自持' && s.gate === '封闭' && finish('世代镇守古玉', 5),
    s.ringVengeance && finish('继任星陨阁阁主', 3),
    s.origin === '乌坦城' && k < 4 && finish('坐镇乌坦城坊市', 2),
    k < 4 &&
      (b ? s.path === '兽群' : !S.oldClan(s) && s.path !== '佣兵团') &&
      finish(b ? '脱离兽群独居' : '加入佣兵团', 2),
  ].filter(Boolean);
}
function* parting(s, parent, why, allow = true) {
  const set = settlements(s);
  const w = set.reduce((x, y) => x + y.w, 0);
  if (allow)
    set.unshift(
      buff(
        '闭关再战',
        { pass: 3 },
        Math.ceil(w * (s.fails > 3 ? 0.6 : 2.5)),
        { set: { fails: 0 } },
        '重新冲关',
      ),
    );
  yield qChoice(
    'legacy',
    B(s) ? '兽王归宿' : '修炼去向',
    set,
    parent,
    why + '。归宿由你选择，归隐表示结束本次冒险，当前年龄不是死亡年龄。',
  );
}

export { finish, parting, elite, pathEnding };
