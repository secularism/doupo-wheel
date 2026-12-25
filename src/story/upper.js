import { finish } from './milestones.js';
import { q, o, skill, buff, qChoice, die } from './../engine/options.ts';
import { H, B, need, learnt, realm, clamp } from './../engine/stats.ts';
function* upperStory(s, parent) {
  const known = H.yan(s) && s.year >= 48 && !s.enmity;
  const step = yield q(
    'convert',
    '灵力同化',
    [
      o(
        '至尊海成形',
        { set: { upper: true, upperRank: 1, exp: 850, north: '斗气化为灵力，至尊海成形' } },
        3,
        '至尊，初始灵力850',
      ),
      o(
        '斗气转灵力',
        { set: { upper: true, upperRank: 0, exp: 600, north: '初入大千，斗气转化为灵力' } },
        5,
        '初始灵力600',
      ),
      known &&
        s.yanFriend &&
        s.sealResult &&
        o(
          '炎帝接引',
          { set: { upper: true, upperRank: 2, exp: 5500, north: '炎帝在无尽火域为你重塑至尊海' } },
          6,
          '进入无尽火域，下位地至尊起步',
        ),
      s.lover &&
        s.together &&
        o(
          '道侣合力开海',
          { set: { upper: true, upperRank: 1, exp: 2000, north: '道侣合力化去斗气，至尊海稳固' } },
          4,
          '至尊，初始灵力2000',
        ),
      finish('同化失败，返回下界', 1),
    ],
    parent,
    '突破斗帝并选择破界，原有能力影响同化与突破',
  );
  if (s.ended) return;
  const vein = yield q(
    'vein',
    '大千灵脉',
    [
      skill('地级灵脉', { rate: 18 }, 5, { set: { vein: 1, north: '灵脉初醒，至尊海吸收灵力加快' } }),
      skill('天级灵脉', { pass: 7 }, 3, { set: { vein: 2, north: '天脉觉醒，灵力冲关更稳' } }),
      skill('神脉', { sense: 2, pass: 9 }, 1, { set: { vein: 3, north: '神脉现世，开放原始法身传承' } }),
      B(s) && skill('神兽祖脉', { power: 2 }, 5, { set: { vein: 2, north: '兽血蜕变，神兽一族接引' } }),
    ],
    step.round,
    '斗气转化后重新测脉，神脉可争原始法身',
  );
  const join = (n, d, w, north) => buff(n, d, w, { set: { house: n, north } }, '开放专属机缘');
  const school = yield qChoice(
    'greatHouse',
    '选择大千势力',
    [
      join('大千宫', { power: 1 }, 4, '大千宫发出诛魔令，战功可兑换神通'),
      join('浮屠古族', { armor: 22 }, s.vein >= 2 ? 5 : 1, '浮屠塔开启，族中传授灵阵'),
      join('太灵古族', { pass: 7 }, 3, '太灵古阵开启，族人争夺灵脉'),
      join('自立宗门', { ward: 1 }, s.pathRank >= 2 ? 6 : 3, '你开辟一座大陆，麾下修士争夺灵矿'),
      s.year >= 37 && join('武境', { power: 2 }, 3, '武境镇守边域，征召下位面飞升者'),
      known &&
        join(
          '无尽火域',
          { rate: 25 },
          s.pill || s.fires.length ? 6 : 2,
          '炎帝统辖火域，药师争夺炼丹传承',
        ),
      B(s) && join('神兽之原', { power: 1, armor: 14 }, 5, '神兽之原开启，远古精血重现'),
      s.order === '魂帝统治' && join('下位面遗族', { pass: 9 }, 5, '旧部逃入大千，散落的族人向你求援'),
    ],
    vein.round,
    '势力影响法身、修炼去向、功勋与终局。炎帝未出现时没有无尽火域',
  );
  let last = school.round;
  for (let i = 0; !s.ended && s.upperRank < 7; i++) {
    const k = s.upperRank,
      near = need(s),
      high = k >= 4;
    if (k >= 1 && !s.avatar) {
      const body = (name, d, w = 2) =>
        skill(
          name,
          d,
          w,
          { set: { avatar: name, north: name + '凝成，法身可抵御域外邪气' } },
          '开放法身修炼',
        );
      const a = yield q(
        'avatar',
        '至尊法身',
        [
          body('大日不灭身', { power: 2, pass: 5 }),
          body('九幽炎雀身', { armor: 24 }),
          body('天雷体', { rate: 16, pass: 4 }),
          s.house === '浮屠古族' && body('大浮屠法身', { ward: 1, pass: 6 }, 6),
          s.vein === 3 && body('太灵圣体', { power: 2, pass: 8 }, 5),
          s.fires.length > 0 && body('大炎魔法身', { power: 2, rate: 16 }, 5),
        ],
        last,
        '至尊以上凝聚法身，神脉、族属与异火分别开放传承',
      );
      last = a.round;
    }
    const expedition = k >= 2 && s.frontier !== k;
    if (expedition) {
      const award = (n, points, w, north) => o(n, { merit: points, set: { frontier: k, north } }, w);
      const x = yield q(
        'border',
        '域外战场',
        [
          award('收复下位面', 1000, 4, '位面通道重开，失地重归大千'),
          award('驰援诛魔师', 500, 4, '诛魔师脱困，战功记入大千宫'),
          s.house === '大千宫' && award('完成诛魔令', 2000, 6, '大千宫核验诛魔令，开放宝库'),
          k >= 4 && award('击退幽魔帝', 3000, s.power >= 5 ? 5 : 2, '魔帝退去，大千宫送来战功'),
          buff('邪气侵体', { scars: 1 }, 3, {
            set: { frontier: k, north: '域外邪气侵入灵脉，冲关受阻' },
          }),
          s.house === '自立宗门' &&
            buff('宗门护界', { ward: 1 }, 5, {
              set: { frontier: k, north: '门人镇守裂缝，保下宗门祖地' },
            }),
        ],
        last,
        '地至尊起，每个境界仅结算一次战功',
      );
      last = x.round;
      if (s.merit >= 500) {
        const exchange = (n, price, d) =>
          s.merit >= price &&
          !learnt(s, n) &&
          skill(n, d, 3, { merit: -price, set: { north: '大千宫以战功授予' + n } });
        const m = yield q(
          'greatStore',
          '诛魔点兑换',
          [
            o(
              '保留战功',
              { set: { north: '战功存入大千宫，留待下次兑换' }, upperGain: Math.round(near * 0.12) },
              3,
            ),
            o(
              '至尊灵液',
              { merit: -500, upperGain: Math.round(near * 0.45), set: { north: '至尊灵液注入至尊海' } },
              3,
            ),
            exchange('金刚破灵浆', 1000, { power: 1, pass: 4 }),
            exchange('一气化三清', 3000, { power: 3, pass: 7 }),
            exchange('八部浮屠', 3000, { armor: 30, ward: 1 }),
            exchange('不朽金身', 2000, { pass: 8, armor: 16 }),
            exchange('大千宫诛魔王印', 5000, { ward: 2, pass: 10 }),
          ],
          last,
          '当前诛魔点' + s.merit + '。花费从余额扣除，已得秘术不再出现',
        );
        last = m.round;
      }
    }
    const time = [1, 3, 8, 15, 25, 45, 80][k];
    const u = (n, p, north, w = 2, d) => {
      const value = Math.round((near * p * (1 + Math.min(35, s.rate / 12) / 100)) / 100);
      return o(
        n + '，灵力＋' + value,
        { upperGain: value, upperTime: time, set: { north }, ...(d ? { d } : {}) },
        w,
      );
    };
    const own = {
      大千宫: '诛魔台淬体',
      自立宗门: '开辟灵脉',
      浮屠古族: '浮屠塔灌顶',
      太灵古族: '太灵古阵淬灵',
      神兽之原: '祖血洗髓',
      无尽火域: '火域炼丹',
      武境: '祖符洗礼',
      下位面遗族: '重聚帝族血脉',
    }[s.house];
    const luck = yield q(
      'greatLuck',
      ['灵力淬体', '至尊秘境', '上古天宫', '西天战场', '天尊灵劫', '天尊遗迹', '圣品之争'][k],
      [
        u('炼化至尊灵液', 62, '至尊灵液汇入灵脉，修为攀升'),
        u('闭关潜修', 82, '大千灵力逐渐融入帝躯', 3),
        u(own, 105, s.house + '传承生效，灵力境界提升', 4),
        s.fires.length &&
          u(s.fires.includes('帝炎') ? '帝炎化灵' : '异火化灵', 126, '异火适应大千灵力，火域扩张', 3, {
            power: 1,
          }),
        B(s) &&
          s.house === '神兽之原' &&
          u(
            s.sex === '雌' ? '神兽祖池孕灵蜕变' : '登临神兽霸主榜',
            130,
            s.sex === '雌' ? '神兽之原凤栖龙巢共鸣，血脉返祖' : '横扫神兽之原天骄，威震大千',
            4,
            { power: 2 },
          ),
        s.together && u('道侣合修', 118, '两座至尊海共鸣，灵力相生', 3, { pass: 3 }),
        s.avatar && u('淬炼至尊法身', 105, s.avatar + '突破瓶颈，至尊海扩张', 3, { armor: 8 }),
        k >= 3 && u('大千楼拍卖竞宝', 112, '拍得上古圣物，至尊海暴涨', 2, { sense: 1 }),
        high && s.merit >= 2000 && u('大千宫灌顶', 133, '以战功获准进入大千宫祖地', 4, { pass: 4 }),
        k > 2 &&
          buff('灵劫重创', { scars: 1 }, 2, {
            upperTime: time,
            set: { north: '灵劫损伤至尊海，冲关难度上升' },
          }),
      ],
      last,
      '修炼耗时' + time + '年，受下界功法、势力与法身影响',
    );
    last = luck.round;
    if (s.exp < near) {
      const gap = near - s.exp,
        m = yield q(
          'greatSupply',
          '灵力瓶颈',
          [
            o(
              '闭关补足灵力',
              { upperGain: gap, upperTime: time, set: { north: '灵力圆满，准备冲击下一境界' } },
              6,
            ),
            o(
              '燃烧灵脉',
              { upperGain: gap, d: { scars: 1 }, set: { north: '灵力补足，灵脉留下暗伤' } },
              2,
            ),
            s.merit >= 500 &&
              o(
                '换取灵液',
                { upperGain: gap, merit: -500, set: { north: '灵液补足缺口，免去闭关' } },
                5,
              ),
            finish('坐镇一方大陆', 1, '止步' + realm(s) + '，坐镇一方大陆'),
          ],
          last,
          '还差' + gap + '灵力，战功可抵消闭关耗时',
        );
      last = m.round;
      if (s.ended) return;
    }
    const boost = Math.min(
      16,
      Math.floor(s.pass / 7) + s.vein * 2 + (s.avatar ? 2 : 0) + Math.min(4, Math.floor(s.merit / 1000)),
    );
    const chance = clamp(
      [88, 80, 72, 65, 56, 45, 30][k] + boost - 3 * s.scars + 5 * (s.greatFails || 0),
      12,
      97,
    );
    const ok = o(
      '晋升' + H.realms[k + 1],
      { upperUp: true, set: { greatFails: 0, north: '突破' + H.realms[k + 1] + '，新的传承开启' } },
      chance,
    );
    const no = 100 - chance,
      again = s.greatFails ? 0 : Math.floor(no * 0.58);
    const up = yield q(
      'greatUp',
      '突破' + H.realms[k + 1],
      [
        ok,
        again &&
          o(
            '散功重修',
            {
              set: {
                exp: Math.floor(near * 0.38),
                greatFails: 1,
                north: '灵力跌落，保留所属势力与战功',
              },
            },
            again,
            '保留38%灵力，本境界可再冲关一次',
          ),
        finish(
          s.house === '自立宗门' ? '开宗传道' : '镇守' + s.house,
          no - again,
          realm(s) + '，' + (s.house === '自立宗门' ? '开宗立派' : '镇守' + s.house),
        ),
      ],
      last,
      '灵脉、法身、功勋、下界根基和暗伤共同决定，突破率' + chance + '%',
    );
    last = up.round;
  }
  if (s.ended) return;
  const battle = yield q(
    'greatWar',
    '大千盟约',
    [
      o('守住位面裂缝', { set: { north: '域外邪族退去，苍穹榜现世' }, next: 'board' }, 5, '开放苍穹榜'),
      known &&
        o(
          '与炎帝武祖并肩',
          { set: { north: '三方联手护界，苍穹榜显现' }, next: 'board' },
          5,
          '开放苍穹榜',
        ),
      s.merit >= 3000 &&
        o(
          '统领诛魔军',
          { set: { north: '诛魔军守住边界，万族共鸣' }, next: 'board' },
          5,
          '战功提高留名权重',
        ),
      finish('执掌大千宫', 3),
      die(s, '守界陨落', 1),
    ],
    last,
    '圣品天至尊，战功与炎帝去向改变守界选项',
  );
  if (!s.ended && battle.f.next)
    yield q(
      'board',
      '苍穹榜留名',
      [
        finish('留下姓氏', 4, '苍穹榜留姓，半步主宰'),
        finish('留下完整真名', s.merit >= 3000 ? 3 : 1, '苍穹榜留名，踏入主宰境'),
        finish('止步圣品天至尊', 6),
      ],
      battle.round,
      '守界成功才可留名',
    );
  else if (!s.ended)
    yield q(
      'greatRetire',
      '守界重伤',
      [finish('返回斗气大陆'), finish('留守大千世界')],
      battle.round,
      '消耗免死保住性命',
    );
}

export { upperStory };
