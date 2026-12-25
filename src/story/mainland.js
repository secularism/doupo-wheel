import { fire } from './fire.js';
import { desertQuest } from './desert.js';
import { battle } from './battle.js';
import { rival } from './rival.js';
import { duel, cloudTrial, decide } from './choices.js';
import { strength, peak } from './../engine/odds.ts';
import { xp, buff, o, qChoice, q, skill } from './../engine/options.ts';
import { war, conflicts, grievance } from './war.js';
import { aftermath, rivalWar } from './aftermath.js';
import { ancient, forked, bloodRise } from './lineage.js';
import { H, B, str, S, flag, snake, stamp } from './../engine/stats.ts';
function* storyScene(s, parent) {
  const t = H.id(s.year),
    b = B(s),
    p = str(s),
    flame =
      !b &&
      s.rank >= 1 &&
      s.element.includes('火') &&
      (!s.fires.length || s.mantra) &&
      s.fires.length < 5;
  if (s.year < -15) {
    if (t !== undefined) yield* ancient(s, parent);
    return;
  }
  if (s.yanDead) {
    yield* aftermath(s, parent);
    return;
  }
  if (!H.canon(s)) {
    if (!s.order) yield* forked(s, parent);
    return;
  }
  if (s.year === 22 && s.enmity) {
    yield* rivalWar(s, parent);
    return;
  }
  if (s.year === 22) {
    yield* war(s, parent);
    return;
  }
  if (s.year >= 23) {
    yield* bloodRise(s, parent);
    return;
  }
  const gain = (l, n, w = 2, fx = {}, memo = '') => xp(s, l, n, w, fx, memo);
  const aid = (l, n, key, memo, w = 3) => gain(l, n, w, { add: key }, memo);
  const risk = (l, min) =>
    strength(s) >= min
      ? gain(l + '成功', 28)
      : s.exp
        ? gain(l + '重伤', -24)
        : buff(l + '重伤', { armor: -12 });
  const target = (name, minimum) =>
    flame &&
    p >= minimum &&
    !s.fires.includes(name) &&
    o('争夺' + name, { next: 'fire', target: name }, 2, '转异火炼化条件');
  let title, list;
  if (t === -15) {
    title = '萧炎出生';
    list = [
      gain('萧家满月宴，吞服灵果', 16),
      buff('萧家供奉传功', { rate: 12 }),
      b &&
        !S.high(s) &&
        buff('成为萧家守护兽', { armor: 15 }, 4, { set: { guardXiao: true } }, '少年萧炎可与你结契'),
    ];
  } else if (t === -4) {
    title = '萧炎凝旋';
    list = [gain('观摩萧炎凝旋', 14), buff('领悟聚气诀', { pass: 6 }), gain('吞服萧家聚气散', 22)];
  } else if (t === -3) {
    title = '斗气倒退';
    list = [
      gain('靠近骨炎戒，斗气被吸走', -15),
      gain('吸收残余药力', 12),
      aid('为药老补充灵魂力', 10, '药老认可', '萧炎拜师时可得功法'),
    ];
  } else if (t === 0) {
    title = '萧家退婚';
    list = [
      aid('押萧炎赢（莫欺少年穷）', 10, '押萧炎', '押中可获丹药或功法，失手受罚', 4),
      aid('押纳兰嫣然赢', 22, '押纳兰', '扶持嫣然可改变胜负，押中有奖', 3),
      gain('趁乱顺走葛叶的聚气散', 26, 3),
      !s.yanFriend &&
        !s.enmity &&
        buff('当众声援萧炎', { pass: 5 }, 4, { set: { yanFriend: true } }, '直接与少年萧炎结下善缘'),
    ];
  } else if (t === 1) {
    title = '魔兽山脉';
    list = [
      aid('给萧炎带路', 16, '萧炎旧识', '沙漠寻火时加开莲子'),
      gain('偷喝伴生紫晶源', 28),
      risk('硬闯狮王洞', 5),
      gain('被紫晶翼狮王拍飞', -18),
      b && gain('吞下紫火', 24),
      flag(s, '药老认可') && buff('药老传授玄阶功法', { rate: 28 }, 6),
    ];
  } else if (t === 2) {
    if (!s.desert && !s.fires.includes('青莲地心火')) {
      yield* desertQuest(s, parent);
      return;
    }
    title = '沙漠寻火';
    list = [
      gain('吸收青莲地火余温', 14),
      flag(s, '萧炎旧识') && gain('萧炎分你一颗地火莲子', 50, 6),
      aid('给青鳞解围', 12, '青鳞相助', '蛇类追杀可免死一次'),
      gain('抢了古河的冰灵寒泉', 22),
      snake(s) && buff('美杜莎赐血', { rate: 22 }),
      risk('抢夺蛇族灵药', 4),
    ];
  } else if (t === 3) {
    yield* duel(s, parent);
    if (s.peace) return;
    if (s.nalanWon) {
      yield qChoice(
        'nalanVictory',
        '败者下山',
        [
          buff('护送萧炎离开', { armor: 6 }, 1, { ties: { 萧炎: 25 } }),
          buff('留在山上庆功', { pass: 4 }, 1, { ties: { 纳兰嫣然: 25 } }),
        ],
        parent,
      );
      return;
    }
    title = '三年之约';
    list = [
      gain('观战顿悟', 16),
      risk('近观火莲，参悟余焰', 5),
      gain('被云岚宗长老震伤', -20),
      aid('替萧炎拦下追兵', 20, '云岚宗通缉', '再上云岚宗时触发追杀'),
    ];
  } else if (t === 4) {
    if (s.yunProof) {
      yield* cloudTrial(s, parent);
      if (s.cloudSafe) return;
    }
    title = '萧家遇袭';
    list = [
      aid('救下萧家族人', 16, '萧家恩人', '炎盟成立时可领破宗丹', 5),
      aid('趁火打劫萧家', 38, '萧家仇敌', '萧炎归来时遭到清算'),
      risk('阻拦魂殿护法', 7),
      gain('吞服萧家库存丹药', 18),
    ];
  } else if (t === 5) {
    title = '陨落心炎';
    list = [
      gain('蹭萧炎的心火淬体', 20),
      gain('火毒入体', -20),
      risk('拦截韩枫', 6),
      flag(s, '内院') && buff('苏千传授控火术', { rate: 28 }, 5),
      target('陨落心炎', 3),
      aid('救下磐门学员', 15, '磐门援手', '再上云岚宗时有人接应'),
    ];
  } else if (t === 51) {
    title = '内院修炼';
    list = [gain('炼化心火余烬', 21), buff('苏千指点斗技', { power: 1 }), gain('火毒攻心', -14)];
  } else if (t === 52) {
    title = '黑角域清算';
    list = [gain('炼化海心焰余火', 23), risk('阻拦韩枫', 6), buff('内院长老护法', { ward: 1 })];
  } else if (t === 71) {
    title = '岩浆世界';
    list = [
      target('陨落心炎', 4),
      gain('炼化火珠', 20),
      buff('天火尊者传授控火诀', { rate: 15 }),
      risk('闯入蜥蜴人领地', 7),
    ];
  } else if (t === 81) {
    title = '叶家救援';
    list = [gain('炼化阳火古坛余热', 18), buff('小医仙赠解毒丹', { ward: 1 }), risk('拦截冰河谷', 7)];
  } else if (t === 6) {
    if (flag(s, '萧家仇敌') && s.enmity) {
      yield* rival(s, parent, true);
      return;
    }
    if (flag(s, '云岚宗通缉')) {
      yield* battle(s, parent, '云岚宗追杀', 5, '旧怨');
      if (s.ended) return;
    }
    if (s.cloudSafe) {
      yield qChoice(
        'newCloud',
        '云岚与炎盟',
        [
          buff('护送药老突围', { ward: 1 }, 1, { add: '救援药老' }),
          buff('辅佐云韵重整宗门', { pass: 7 }, 1, { set: { cloudMaster: true } }),
        ],
        parent,
      );
      return;
    }
    title = '云岚宗覆灭';
    list = [
      gain('捡漏云岚宗丹库', 18),
      gain('被魂殿锁链抽中', -18),
      aid('帮萧炎抢救药老', 20, '救援药老', '亡魂山脉开放星陨阁支援'),
      flag(s, '磐门援手') && buff('磐门接应', { ward: 1 }, 6),
    ];
  } else if (t === 7) {
    title = '炎盟成立';
    list = [
      gain('领取炎盟丹药', 16),
      flag(s, '萧家恩人') &&
        buff('萧炎赠破宗丹', { pass: 18 }, 7, { add: '炎盟庇护' }, '双帝之战多一道庇护'),
      snake(s) && gain('蛇人迁徙，吞服蛇髓', 30),
      risk('迎战出云毒师', 5),
      buff('中毒失去部分修为加成', { rate: -10 }),
    ];
  } else if (t === 8) {
    title = '天山血潭';
    list = [
      gain('吸收血潭余能', 14),
      p >= 6 && gain('随萧炎潜入潭底', 45, 5),
      gain('被噬金鼠群震伤', -18),
      buff('借鼠潮锤炼灵魂', { sense: 2 }),
      s.species === '噬金鼠' && buff('族长亲授秘法', { pass: 18 }, 6),
    ];
  } else if (t === 9) {
    title = '丹塔丹会';
    list = [
      gain('吞了萧炎的废丹', 15),
      gain('被丹雷劈中', -14),
      risk('抢夺丹界药材', 6),
      s.pill >= 5 && o('报名丹会', { next: 'contest' }, 8, '五品以上开放丹会考核'),
      b && gain('混进丹界吃药材', 28),
    ];
  } else if (t === 10) {
    title = '营救药老';
    list = [
      gain('吸收魂殿残魂', 16),
      risk('拦截魂殿尊老', 8),
      flag(s, '救援药老') && buff('星陨阁长老护法', { ward: 2 }, 6),
      aid('接应萧炎', 18, '天府援军', '天府联盟开放额外传承'),
    ];
  } else if (t === 101) {
    title = '远古遗迹';
    list = [
      gain('熔炼远古骸骨', 18),
      gain('收取天阶斗技', 24),
      ['太虚古龙', '天妖凰'].includes(s.species) &&
        o('争夺龙凰本源果', { next: 'fruit' }, 9, '开放龙凰血脉'),
      !s.friend &&
        buff('救下紫妍', { ward: 1 }, 3, { set: { friend: '紫妍' } }, '紫妍结为挚友，开放龙族护法'),
    ];
  } else if (t === 102) {
    title = '古界天墓';
    list = [
      gain('吸收天墓余能', 15),
      buff('抵御灵魂威压', { sense: 1 }),
      p >= 8 && s.clan && s.clan !== '灵族' && o('随萧炎入天墓', { next: 'tomb' }, 9, '开放天墓传承'),
    ];
  } else if (t === 11) {
    title = '菩提古树';
    list = [
      gain('捡到一枚菩提子', 20),
      gain('被困菩提幻境', -21),
      p >= 8 && buff('树下参悟百世', { pass: 16, rate: 22 }, 4),
      aid('替萧炎守阵', 16, '菩提心印', '妖火幻境中开放免死'),
    ];
  } else if (t === 12) {
    title = '净莲妖火';
    list = [
      gain('吸收妖火余烬', 20),
      s.pieces >= 4 ? buff('四图合一，破除幻境', { ward: 1 }) : gain('陷入幻境', -22),
      flag(s, '菩提心印') && buff('识破幻境，获得净莲印', { ward: 1 }, 6),
      p >= 8 && risk('解救火奴', 9),
      target('净莲妖火', 9),
      aid('带出残存药族长老', 14, '药族引荐', '药典开放高阶丹方'),
    ];
  } else if (t === 13) {
    title = '药族之劫';
    list = [
      gain('吞服药族遗丹', 24),
      gain('被虚无吞炎灼伤', -23),
      flag(s, '药族引荐') && buff('药丹传授九品丹方', { rate: 35 }, 6),
      aid('护送萧炎撤离药界', 16, '古帝玉线索', '古帝洞府开放雏丹争夺'),
      risk('拦截魂族长老', 8),
    ];
  } else if (t === 14) {
    title = '古帝洞府';
    list = [
      gain('吸收异火广场余火', 18),
      gain('被老龙皇震伤', -20),
      p >= 8 && s.mantra && aid('参悟古帝石像', 38, '古帝传承', '巅峰时可抽古帝源气', 6),
      peak(s) &&
        s.soul === 3 &&
        flag(s, '古帝玉线索') &&
        gain(
          '夺得帝品雏丹',
          40,
          8,
          { add: '帝品雏丹', set: { takenPill: true } },
          '魂天帝失去雏丹，改抽帝路争夺',
        ),
      p >= 7 && gain('随萧炎进入洞府', 27),
    ];
  } else if (t === 111) {
    title = '天府联盟';
    list = [
      gain('分得丹塔灵药', 20),
      flag(s, '天府援军') && buff('星陨阁传功', { power: 2, pass: 8 }, 6),
      buff('联军护法', { ward: 1 }),
      risk('拦截魂殿尊老', 8),
    ];
  } else return;
  if (
    !s.yanFriend &&
    !s.enmity &&
    p >=
      ([11, 12, 13, 14, 111].includes(t)
        ? 8
        : [9, 10, 101, 102].includes(t)
          ? 7
          : t >= 5
            ? 5
            : b
              ? 2
              : 0) &&
    [-4, 0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 101, 102, 111].includes(t)
  )
    list.push(
      buff(
        b ? '救下萧炎，结为挚友' : '与萧炎联手脱险',
        { ward: 1 },
        s.guardXiao ? 10 : b ? 4 : 3,
        { set: { yanFriend: true } },
        '结为挚友，战时可获联军接应',
      ),
    );
  if (s.yanFriend && !s.arrayKey && p >= 6 && [10, 11, 12, 13, 14, 111].includes(t))
    list.push(
      buff(
        '萧炎传授异火阵印',
        { pass: 5 },
        5,
        { set: { arrayKey: true } },
        '可护送伤员，圣境巅峰可破血祭支脉',
      ),
    );
  if (t === 1 && !s.friend)
    list.push(
      buff('救下小医仙', { armor: 14 }, 3, { set: { friend: '小医仙' } }, '结为挚友，冲关失败可护法'),
    );
  if (t === 2 && !s.friend)
    list.push(
      buff('替海波东解封', { power: 1 }, 2, { set: { friend: '海波东' } }, '冰皇护法，冲关获得加成'),
    );
  if (p >= 7 || (b && S.noble(s)) || s.lineage >= 2)
    list = list.filter(
      (a) =>
        a &&
        !/偷喝|偷吃|被葛叶|被紫晶翼狮王|被云岚宗长老|被噬金鼠|混进丹界|吞了萧炎|捡漏云岚|蹭萧炎/.test(
          a.label,
        ),
    );
  if (list.filter(Boolean).length < 2)
    list.push(gain('炼化残余斗气', 16), buff('感悟空间波动', { sense: 1 }));
  if (s.enmity)
    list = list.filter(
      (a) =>
        a &&
        !/随萧炎|萧炎赠|给萧炎|接应萧炎|替萧炎|给药老|救下萧家|救下磐门|护送萧炎|押萧炎|帮萧炎|萧炎分你|蹭萧炎|为药老/.test(
          a.label,
        ),
    );
  const robbery = list.find((a) => a?.f?.add === '萧家仇敌');
  if (robbery) robbery.f.feud = 2;
  if (conflicts[s.year] && [-4, -3, 0, 1, 2, 3, 5, 7, 8, 13, 14, 19, 21].includes(s.year))
    list.push(grievance(s, conflicts[s.year]));
  if (t === 4 && p >= 4 && !s.enmity)
    list.push(
      buff('救出萧战', { pass: 6 }, 3, { set: { fatherSaved: true } }, '萧家保有古玉，魂族须另行夺玉'),
    );
  if (t === 13 && p >= 6)
    list.push(
      buff('护住药族丹师', { sense: 1 }, 3, { set: { yaoSaved: true } }, '古帝洞府可获九品丹药'),
    );
  if (t === 14 && s.yaoSaved) list.push(gain('药族赠九品丹', 65, 6));
  if (t === 14 && s.fatherSaved)
    list.push(
      buff('萧战封存古玉', { ward: 2 }, 6, { set: { sealedJade: true } }, '洞府未开，双帝大战取消'),
    );
  if (list.filter(Boolean).length < 2)
    list.push(buff('经脉震伤', { armor: -10 }), gain('炼化残余斗气', 8));
  const id = 'xiao' + (t < 0 ? 'm' + -t : t);
  const pick = [0, 3, 4, 6, 9, 13, 14].includes(t)
    ? yield* decide(s, id, title, list.filter(Boolean), parent, t)
    : yield q(id, title, list, parent, stamp(s.year));
  if (s.ended) return;
  switch (pick.f.next) {
    case 'fire':
      yield* fire(s, pick.round, pick.f.target);
      break;
    case 'contest': {
      const d = yield q(
        'danRound',
        '丹会考核',
        [
          s.exp ? gain('止步幻境，灵魂受损', -16) : buff('止步幻境，灵魂受损', { rate: -10 }),
          gain('通过丹界考核', 26),
          s.pill >= 7 && o('跻身前十', { next: 'star' }, 4, '进入星域'),
          s.pill >= 8 && buff('夺冠，获得魂诀', { sense: 2 }, 2, { next: 'star' }, '进入星域'),
        ],
        pick.round,
        '五品参赛，七品以上可争前十',
      );
      if (d.f.next) {
        const m = yield q(
          'star',
          '星域机缘',
          [gain('炼化星辰之力', 34), buff('获得龙印', { pass: 10 }), target('三千焱炎火', 1)],
          d.round,
          '丹会前十可进星域',
        );
        if (m.f.next) yield* fire(s, m.round, m.f.target);
      }
      break;
    }
    case 'tomb':
      yield q(
        'tomb',
        '天墓传承',
        [
          gain('吞服九星能量核', 40),
          buff('先祖灌顶', { rate: 32 }),
          buff('获得天墓印记', { power: 2 }, 2, { add: '天墓' }),
          s.clan === '萧族' && buff('萧玄换血', { rate: 50, pass: 10 }, 4),
        ],
        pick.round,
        '远古族裔、斗尊以上，天墓开启当年',
      );
      break;
    case 'fruit':
      yield q(
        'fruit',
        '龙凰本源果',
        [
          skill('龙凰血脉', { rate: 38, power: 2 }, 4, { add: '龙凰血脉' }, '六阶起突破率加7个百分点'),
          gain('果实反噬', -26),
          gain('让给紫妍，获古龙精血', 40),
        ],
        pick.round,
        '古龙或天妖凰亲自夺果',
      );
      break;
  }
  if (!s.ended && H.canon(s) && pick.f.feud) yield* rival(s, pick.round, true);
}

export { storyScene };
