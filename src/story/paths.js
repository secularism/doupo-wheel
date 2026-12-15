import { awake } from './beasts.js';
import { battle } from './battle.js';
import { pool, drop, brew, treasure, art } from './treasure.js';
import { pathEnding } from './milestones.js';
import { zone, localOpportunity } from './timeline.js';
import { buff, qChoice, q, xp, o } from './../engine/options.js';
import { S, B, J, str, learnt, E, H, flag, capRank } from './../engine/stats.js';
function pathsFor(s) {
  return S.choices(s, B(s)).filter((k) => !s.past.includes(k));
}
const pathWeight = (s, n) =>
  n === S.houses[s.species] ||
  n === '族脉' ||
  n === '家族' ||
  n === '蛇人部落' ||
  n === '学院' ||
  (n === '丹坊' && (s.element === '火中带木' || s.pill)) ||
  (n === '远古遗种' && s.minTier >= 4)
    ? 5
    : 3;
function* beginPath(s, parent) {
  const opts = pathsFor(s).map((k) => {
    const a = J.paths[k],
      j = S.floor({ ...s, path: k }, B(s)),
      home =
        k === S.houses[s.species] && ['古龙岛', '冥蛇地脉', '九幽黄泉', '天妖凰族地'].includes(s.origin);
    return buff(
      home
        ? '继承本族道统'
        : k === S.houses[s.species]
          ? a.entry
          : k === '兽域' && ['黑角域', '兽域', '骸骨山脉'].includes(s.origin)
            ? '称雄' + s.origin
            : j
              ? '出任' + a.ranks[j - 1]
              : a.entry,
      a.d,
      pathWeight(s, k),
      { newPath: k },
      '开启' + a.sites[j],
    );
  });
  yield qChoice(
    'pathStart',
    B(s) ? '选择栖身之地' : '选择修炼去处',
    opts,
    parent,
    '【关键抉择】自主决定本世修行路线，声望可换身份与专属传承',
  );
}
function* pathRise(s, parent) {
  const p = J.paths[s.path],
    k = s.pathRank;
  if (!p || k >= 3 || s.standing < [3, 7, 12][k] || str(s) < (p.levels || [1, 3, 5])[k]) return;
  const title = p.ranks[k],
    rise = { pathRank: k + 1, office: title };
  const earn = (label, d, w, more = {}) =>
    buff(label, d, w, { set: rise, ...more }, '晋为' + title + '，开放' + p.sites[k + 1]);
  yield q(
    'pathRise',
    title + '考验',
    [
      earn('晋升' + title, { pass: 3 }, 6),
      !learnt(s, p.art) && earn('获授' + p.art, { power: 1 }, 3, { skill: p.art }),
      s.owned && earn(p.asset + '助阵', { armor: 12 }, 4),
      s.friend && earn('挚友相助', { rate: 8 }, 3),
      xp(s, '落选，闭关再练', 13, 3, { renown: -1 }),
      buff('负伤落败', { armor: -4 }, 1, { renown: -2 }),
    ],
    parent,
    s.office + '，声望' + s.standing + '。身份提高后改变个人经历、可得传承和归宿',
  );
}
// 先从合资格地点中抽出一处，作为个人盘或遭遇盘的一格。主线出行格的扇区不变。
function venues(s) {
  if (
    s.upper ||
    s.emperor ||
    s.ended ||
    s.order === '魂帝统治' ||
    s.year < -1600 ||
    s.year > 120 ||
    (s.year > -1001 && s.year < -240) ||
    s.roundsLived - (s.lastOuting ?? -10) < 2
  )
    return [];
  return E.places(s, { z: zone(s), p: str(s), b: B(s), canon: H.canon(s) });
}
function outing(s, id, random) {
  if (id !== 'pathTrial' && id !== 'meet') return null;
  const bins = venues(s);
  if (!bins.length) return null;
  const total = bins.reduce((n, x) => n + x.weight, 0);
  let r = random() * total;
  const v = bins.find((x) => (r -= x.weight) < 0);
  const extra = { next: 'sideVisit', venue: v.title, onDuty: id === 'pathTrial' };
  if (id === 'pathTrial' && localOpportunity(s, s.year)) extra.set = { window: s.year };
  return o(
    v.title,
    extra,
    1,
    '加抽当地机缘，可能遇见' +
      v.cards
        .slice(0, 2)
        .map((x) => x.name)
        .join('、'),
  );
}
function addOuting(s, opts, card) {
  // 先分出非主线选项的 1/(k+1)，地点个数不会改变出行概率。所有权重仍为整数。
  const k = [2, 4, 8, 16][s.contacts.length] || 30;
  const normal = opts.filter((x) => !x.f.excursion),
    special = opts.filter((x) => x.f.excursion);
  card.w = normal.reduce((n, x) => n + x.w, 0);
  return [
    ...normal.map((x) => ({ ...x, w: x.w * k })),
    card,
    ...special.map((x) => ({ ...x, w: x.w * (k + 1) })),
  ];
}
function* sideVisit(s, r) {
  const site = E.places(s, { z: zone(s), p: str(s), b: B(s), canon: H.canon(s) }).find(
    (x) => x.title === r.f.venue,
  );
  if (!site) throw Error('偶遇地点已失效 ' + r.label);
  const options = [],
    at = { lastOuting: s.roundsLived };
  function add(label, value, weight, f, desc) {
    const z =
      typeof value === 'number'
        ? xp(s, label, value, weight, f, desc)
        : buff(label, value, weight, f, desc);
    if (z) options.push(z);
  }
  for (const c of site.cards) {
    const { name, repeat, action, value, pass } = c;
    const canTake = pass && !flag(s, pass);
    const f = {
      encounter: { name, place: site.title, year: s.year, age: s.age, step: s.roundsLived, repeat },
      set: at,
    };
    if (canTake) f.add = pass;
    if (repeat) f.renown = 2;
    else if (
      r.f.onDuty &&
      (typeof value === 'number' ? value > 0 : Object.values(value).some((n) => n > 0))
    )
      f.renown = 1;
    const note = [
      repeat ? '再遇' + name : '',
      canTake ? '获得' + pass + '，可抽「' + E.passes[pass][0] + '」' : '',
    ]
      .filter(Boolean)
      .join(' · ');
    add(action, value, repeat ? 2 : 4, f, note);
  }
  for (const [label, value] of site.ordinary) add(label, value, 2, { set: at }, '');
  yield q('sideVisit', site.title, options, r.round, site.why + '。抽中人名才算相遇，本次得失直接结算');
}
function vouchers(s) {
  return s.flags
    .filter((x) => Object.prototype.hasOwnProperty.call(E.passes, x))
    .map((pass) => {
      const [label, pct] = E.passes[pass];
      return xp(s, label, pct, 4, { remove: pass, renown: 2 }, '用掉' + pass);
    });
}
function pathEvents(s) {
  const data = J.paths[s.path];
  if (!data || S.paths[s.path] || str(s) < 8) return data;
  const sacred = capRank(s);
  const [place, win, find, loss] =
    {
      佣兵团: ['跨域远征', '击退来犯强族', '收取远古魔核', '空间风暴重伤'],
      丹坊: ['远古丹界', '夺得丹圣遗藏', '炼化万药精华', '远古丹阵反噬'],
      学院: ['学院秘境', '修复传承空间', '参悟前人传承', '空间崩塌受创'],
      宗门: ['宗门开界', '夺回宗门圣物', '参悟祖师残卷', '护宗大阵反噬'],
      散修: ['远古遗府', '夺得圣者传承', '参悟远古壁刻', '遗府禁制反噬'],
      蛇人部落: ['蛇族祖境', '炼化远古蛇魂', '引祖脉洗髓', '远古蛇魂反噬'],
    }[s.path] ||
    (B(s)
      ? ['兽族古墓', '击退同阶兽王', '炼化祖兽精血', '古兽怨魂反噬']
      : ['远古族藏', '唤醒祖灵', '吸收血池精华', '血脉反噬']);
  return {
    ...data,
    sites: Array(4).fill(place),
    win: Array(4).fill(win),
    find,
    loss,
    gain: sacred ? '以灵脉淬炼圣躯' : '吞炼灵脉精华',
  };
}
function* personal(s, parent, trip = '') {
  const k = s.pathRank,
    p = pathEvents(s),
    level = 1 + k;
  const positive = (n, v, w, rep = 1, extra = {}, memo = '') =>
    xp(s, n, v, w, { renown: rep, ...extra }, memo);
  const alt = pathsFor(s);
  const items = [
    positive(p.win[k], 20 + level * 3, 5, 2),
    positive(
      s.rank >= 6 && s.path === '领地' && s.rank < 8
        ? '采炼灵脉精髓'
        : s.rank === 7 && s.path === '学院'
          ? '参悟学院传承'
          : p.find,
      14 + level * 2,
      4,
    ),
    !s.owned &&
      buff(
        '夺得' + p.asset,
        { rate: 6 },
        3,
        { set: { owned: p.asset }, renown: 1 },
        '开放' + p.gain + '，晋升时可借力',
      ),
    s.owned && positive(p.gain, 32, 4, 2),
    s.exp ? xp(s, p.loss, -16, 3, { renown: -1 }) : buff(p.loss, { armor: -8 }, 3, { renown: -1 }),
    !s.friend &&
      s.age >= 18 &&
      buff('结交' + p.friend, { ward: 1 }, 2, { set: { friend: p.friend } }, '开放挚友相助与冲关护法'),
    s.friend && positive('挚友传功', 22, 2),
    s.lover && positive('道侣护关', 25, 3, 2),
    k >= 2 && buff('指点后辈', { pass: 2 }, 2, { renown: 2 }),
    s.scars > 0 && buff('疗伤固本', { scars: -1 }, 2),
    s.path === '丹坊' && o('购入药材', { next: 'herbs' }, 3, '抽取药材或药材市集机缘'),
    s.path === '佣兵团' && o('越级悬赏', { next: 'battle' }, 2, '按境界抽取对手与战果'),
    (s.path === '兽群' || (B(s) && S.paths[s.path])) &&
      o('兽血蜕变', { next: 'awake' }, 2, '加抽本命能力'),
    s.path === '远古遗种' && o('先祖传承', { next: 'awake' }, 2, '加抽返祖能力'),
    ['宗门', '客卿'].includes(s.path) && o('藏经阁选卷', { next: 'art' }, 2, '加抽斗技'),
    s.path === '学院' && o(k >= 2 ? '参悟学院秘卷' : '导师传功', { next: 'art' }, 2, '加抽斗技'),
    (s.path === '家族' || s.path === '族脉') && o('家族赏赐', { next: 'treasure' }, 2, '加抽族库奖励'),
    s.path === '领地' && o('强敌入侵', { next: 'battle' }, 2, '抽领地之战'),
    s.path === '蛇人部落' && o('绿洲寻宝', { next: 'treasure' }, 2, '按境界抽宝物'),
    k >= 1 &&
      !s.protege &&
      s.age >= 20 &&
      str(s) >= 3 &&
      buff(
        B(s) && !s.form ? '抚育幼兽' : '收徒传功',
        { rate: 6 },
        3,
        { set: { protege: B(s) && !s.form ? '幼兽' : '弟子' }, renown: 1 },
        '后续可得回馈与传承结局',
      ),
    s.protege &&
      !s.successor &&
      buff(
        s.protege + '突破',
        { pass: 4 },
        4,
        { set: { successor: true }, renown: 2 },
        '开放传承归宿与护法',
      ),
    s.successor && positive(s.protege + '献上灵药', 33, 3),
    s.path === '散修' && o('探寻遗迹', { next: 'treasure' }, 2, '按境界抽宝物'),
    k >= 1 &&
      s.past.length === 1 &&
      alt.length >= 2 &&
      o(
        B(s) ? '另辟兽域' : '改换门庭',
        { next: 'pathStart' },
        1,
        '保留能力，改走新路线，身份和声望从头开始',
      ),
    ...vouchers(s),
    trip &&
      o(
        trip,
        { excursion: true, set: { window: s.year } },
        s.travels ? 1 : 3,
        '前往' + H.at(s.year)[1] + '相关地点，进入当年事件盘',
      ),
  ].filter(Boolean);
  if (trip) for (const x of items) x.f.set = { ...x.f.set, window: s.year };
  const r = yield q(
    'pathTrial',
    p.sites[k],
    items,
    parent,
    s.office +
      ' · 声望' +
      s.standing +
      (k < 3
        ? '，晋升需要声望' + [3, 7, 12][k] + '、实力' + (p.levels || [1, 3, 5])[k] + '阶'
        : '，已开放' + pathEnding(s)) +
      (trip ? '。抽中「' + trip + '」才会到场' : ''),
  );
  if (r.f.excursion) return r;
  if (r.f.next === 'sideVisit') {
    yield* sideVisit(s, r);
  } else if (r.f.next === 'herbs') {
    const herbs = pool(s)
      .filter((x) => x.kind === '药材')
      .map((x) => drop(s, x));
    const item = yield q(
      'herbs',
      '药材市集',
      [...herbs, xp(s, '捡漏残药', 15), buff('服下养气灵液', { rate: 5 })],
      r.round,
      '丹坊修行，按境界筛选药材',
    );
    if (item.f.next === 'brew') yield* brew(s, item);
  } else {
    const fn = { pathStart: beginPath, battle, treasure, awake, art }[r.f.next];
    if (fn) yield* fn(s, r.round);
  }
  if (!s.ended && r.f.next !== 'pathStart') yield* pathRise(s, r.round);
  return null;
}
// 被动改写、已承诺的回报与人物偶遇分别判断。同年不等于同场。

export { personal, sideVisit, beginPath, outing, addOuting };
