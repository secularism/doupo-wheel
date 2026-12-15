import { bloodRise } from './lineage.js';
import { fire } from './fire.js';
import { strength } from './../engine/odds.js';
import { str, B, capRank } from './../engine/stats.js';
import { buff, q, die, xp, o } from './../engine/options.js';
import { newGate } from './rival.js';
function* aftermath(s, parent) {
  const t = s.year;
  if (t === 21) {
    yield* newGate(s, parent);
    return;
  }
  if (t === 22) {
    const throne = s.gate === '魂族',
      fate = (title, d, w, order) =>
        buff(title, d, w, { set: { order, warResolved: true } }, '大陆格局改为' + order);
    yield q(
      'fateWar',
      throne ? '魂帝降世' : '中州之主',
      [
        throne && fate('魂天帝称帝', { scars: 2 }, 7, '魂帝统治'),
        throne && s.hall && fate('魂殿封赏', { power: 2 }, 5, '魂帝统治'),
        !throne && fate('古族执掌中州', { pass: 8 }, 5, '古族执掌'),
        !throne && s.coalition && fate('推举联军盟主', { ward: 2 }, 6, '联军共治'),
        !throne && fate('诸族合力封界', { armor: 22 }, throne ? 2 : 4, '诸族封界'),
        !throne && str(s) >= 7 && fate('自立一方', { rate: 25 }, 5, '群雄割据'),
        fate('退守西北', { rate: -7, armor: 9 }, 2, throne ? '魂帝统治' : '群雄割据'),
        die(s, throne ? '血祭中州' : '八族混战', throne ? 3 : 1),
      ],
      parent,
      '萧炎已陨落。洞府归属与联盟实力决定大陆格局',
    );
    return;
  }
  if (t === 37) {
    yield q(
      'fatePass',
      '位面裂缝',
      [
        buff(
          '借天外源气',
          { pass: 5 },
          s.order === '诸族封界' ? 1 : 4,
          { set: { passage: true } },
          '位面通道可取得源气',
        ),
        buff('空间乱流淬体', { armor: 16 }, 3),
        s.order === '魂帝统治' && buff('逃离魂界', { scars: 1 }, 3),
      ],
      parent,
      '无人替你打通位面，须自行寻找通道',
    );
    return;
  }
  if (![1, 2, 3, 4, 5, 8, 9, 11, 13, 14, 16, 17, 18, 19, 20].includes(t)) return;
  const trouble = [1, 3, 5, 9, 13, 16, 19].includes(t);
  const name =
    {
      1: '青山镇夺宝',
      2: '蛇人夺火',
      3: s.ringOwner || s.clanSafe ? '古族追责' : '云岚宗问责',
      5: '天焚炼气塔',
      8: '云山出关',
      9: '加玛霸主',
      11: '天山血潭',
      13: '丹会遗火',
      16: '古界追责',
      17: '菩提古树',
      18: '中州结盟',
      19: '妖火空间',
      20: '药界之变',
    }[t] ||
    (trouble
      ? '薰儿追索'
      : s.yaoDest === '魂殿'
        ? '药尘囚地'
        : s.yaoDest === '封存'
          ? '骨炎戒追索'
          : '八族夺玉');
  const jade = (n, d, w, j) => buff(n, d, w, { set: { jade: j } }, '古玉转至' + j);
  const list = [
    xp(s, trouble ? '炼化战利品' : s.jade === '自持' ? '吸收古玉余力' : '炼化灵药', 18, 3),
    buff('负伤突围', { scars: 1 }, 2),
    s.jade === '自持' && jade('献玉魂殿', { power: 1 }, 3, '魂殿'),
    s.jade === '自持' && jade('交玉古族', { ward: 1 }, 3, '古族'),
    s.jade === '魂殿' && strength(s) >= 6 && jade('夺回萧家古玉', { pass: 6 }, 3, '自持'),
    s.jade === '古族' && s.hall && jade('助魂族夺玉', { rate: 18 }, 3, '魂殿'),
    s.yaoDest === '星陨阁' && t >= 5 && buff('药尘传人追讨', { armor: -8 }, 3),
    s.yaoDest === '封存' &&
      buff(
        '交戒星陨阁',
        { pass: 7 },
        5,
        { set: { yaoDest: '星陨阁', hall: false, ringOwner: false, sealedRing: false } },
        '药尘获救，脱离魂殿',
      ),
    s.yaoDest === '魂殿' &&
      t >= 8 &&
      buff('救出药尘', { ward: 1 }, 4, { set: { yaoDest: '星陨阁', hall: false } }, '药尘重返星陨阁'),
    t >= 9 &&
      !s.coalition &&
      buff(
        '联手丹塔抗魂殿',
        { power: 1 },
        s.flameDest === '丹塔' ? 7 : 2,
        { set: { coalition: true, hall: false } },
        '改投联军，开放封界',
      ),
    t >= 5 &&
      !s.hall &&
      buff(
        '替魂殿夺魂',
        { sense: 1 },
        2,
        { set: { hall: true, coalition: false } },
        '投靠魂殿，失去联军援助',
      ),
    trouble && die(s, t >= 16 ? '古族追讨' : '薰儿追讨', str(s) >= 6 ? 1 : 2),
  ];
  if (t === 1)
    list.push(
      !s.friend && buff('结交小医仙', { ward: 1 }, 4, { set: { friend: '小医仙' } }, '冲关时可护法'),
      xp(s, '争夺伴生紫晶源', 28, 3),
    );
  if (t === 2)
    list.push(
      buff('替蛇人族护法', { pass: 6 }, 4, { set: { serpentAlly: true } }, '加玛争雄时美杜莎可以出手'),
    );
  if (t === 3 && !s.clanSafe && !s.ringOwner)
    list.push(
      buff('获云韵庇护', { armor: 15 }, 4, { set: { yunGuard: true } }, '云山出关时获得云岚宗传承'),
    );
  if (t === 8 && s.yunGuard) list.push(buff('云岚宗秘传', { power: 1, pass: 6 }, 8));
  if (t === 9 && s.serpentAlly)
    list.push(
      buff('美杜莎出手', { ward: 2 }, 8, { set: { desertPact: true } }, '蛇人族愿意加入抗魂联军'),
    );
  if (t === 11) list.push(xp(s, '独占天山血潭', 40, 4));
  if (t === 13)
    list.push(
      buff('曹颖夺冠，分得丹气', { sense: 1 }, 4, { set: { caoWin: true } }, '丹塔争盟时可获曹家相助'),
    );
  if (t === 16 && s.clan) list.push(xp(s, '潜入天墓', 36, 5));
  if (t === 17) list.push(xp(s, '菩提树下悟道', 50, 5), buff('迷失轮回', { scars: 1 }, 3));
  if (t === 18 && (s.caoWin || s.desertPact))
    list.push(
      buff(
        s.caoWin ? '曹家丹师入盟' : '蛇人族入盟',
        { pass: 8 },
        9,
        { set: { coalition: true, hall: false } },
        '联军可阻止魂天帝破封',
      ),
    );
  if (t === 20)
    list.push(
      buff('救出药族长老', { pass: 5 }, 4, { set: { yaoSaved: true } }, '药族长老可在洞府争夺时护阵'),
    );
  const wildFire = { 2: '青莲地心火', 5: '陨落心炎', 13: '三千焱炎火' }[t];
  if (
    wildFire &&
    !B(s) &&
    s.element?.includes('火') &&
    s.rank >= { 2: 1, 5: 3, 13: 6 }[t] &&
    !s.fires.includes(wildFire) &&
    (!s.fires.length || s.mantra) &&
    s.fires.length < 5
  )
    list.push(o('夺取' + wildFire, { next: 'fire', target: wildFire }, 4, '无人先取，转异火炼化'));
  if (
    t === 19 &&
    !B(s) &&
    s.rank >= 9 &&
    s.element.includes('火') &&
    !s.fires.includes('净莲妖火') &&
    (!s.fires.length || s.mantra) &&
    s.fires.length < 5
  )
    list.push(o('争净莲妖火', { next: 'fire' }, 4, '转妖火炼化'));
  const r = yield q(
    'revengeWorld',
    name,
    list,
    parent,
    '萧炎陨落后的因果。古玉在' + s.jade + '，药尘' + s.yaoDest,
  );
  if (r.f.next) yield* fire(s, r.round, r.f.target || '净莲妖火');
}
function* rivalWar(s, parent) {
  const a = yield q(
    'foeWar',
    '双帝之争',
    [
      buff('撤出中州', { armor: 12 }, 4, { set: { warResolved: true } }, '萧炎封印魂天帝，旧怨未消'),
      buff(
        '倒戈护住联军',
        { pass: 7 },
        3,
        { feud: -s.enmity, set: { hall: false, warResolved: true } },
        '萧炎仍须自燃帝身',
      ),
      s.hall &&
        capRank(s) &&
        buff(
          '截断联军退路',
          { power: 2 },
          2,
          { set: { warResolved: true, blockedArmy: true } },
          '联军受创，帝战仍由萧炎收尾',
        ),
      die(s, '双帝余波', 3),
    ],
    parent,
    '敌对状态不能借用炎帝庇护。未至帝境只能在外围出手',
  );
  if (!s.ended) yield* bloodRise(s, a.round);
}
// 个人经历与世界时钟分开。机缘先看出身和已有经历，只有选中外出才会进入相应的原著盘。

export { aftermath, rivalWar };
