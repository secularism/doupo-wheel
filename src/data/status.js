const StatusRules = (() => {
  const line = (
    entry,
    start,
    ranks,
    sites,
    win,
    find,
    loss,
    asset,
    gain,
    friend,
    end,
    retire,
    art,
    d,
    levels,
  ) => ({
    entry,
    start,
    ranks,
    sites,
    win,
    find,
    loss,
    asset,
    gain,
    friend,
    end,
    retire,
    art,
    d,
    levels,
  });
  const paths = {
    古龙岛: line(
      '返回古龙岛',
      '古龙族人',
      ['龙卫统领', '龙族长老', '太上长老'],
      ['虚空雷池淬体', '龙岛会武', '古龙传承', '龙族议事'],
      ['吞噬虚空雷霆', '击退来犯妖凰', '炼化龙皇精血', '开辟虚空龙界'],
      '吞炼雷髓',
      '黑魔雷反噬',
      '龙族雷池',
      '雷髓灌体',
      '古龙同族',
      '开辟古龙分岛',
      '隐入虚空雷池',
      '古龙秘印',
      { armor: 16 },
      [7, 8, 9],
    ),
    妖凰族: line(
      '回归天妖凰族',
      '妖凰族人',
      ['凰卫统领', '妖凰长老', '太上长老'],
      ['凰翼淬炼', '妖凰族比', '祖凰遗迹', '凰族会盟'],
      ['炼化天凰翎', '夺得族比首席', '唤醒祖凰虚影', '重开天凰秘境'],
      '凰血淬体',
      '祖火灼伤',
      '妖凰祖池',
      '吸收祖池凰血',
      '妖凰同族',
      '重建远古天凰一脉',
      '闭关妖凰祖地',
      '天凰振翼',
      { rate: 12 },
      [6, 8, 9],
    ),
    冥蛇族: line(
      '返回冥蛇地脉',
      '冥蛇族人',
      ['蛇卫统领', '冥蛇长老', '太上长老'],
      ['冥泉淬骨', '蛇族大比', '黄泉石碑', '冥蛇血祭'],
      ['汲取地脉寒气', '压服各脉强者', '悟出黄泉掌印', '唤醒远古蛇魂'],
      '炼化冥泉精血',
      '黄泉寒气入体',
      '冥泉支脉',
      '汲取九幽寒气',
      '冥蛇同族',
      '另立冥蛇王脉',
      '潜修九幽黄泉',
      '冥蛇吞灵',
      { pass: 5 },
      [6, 8, 9],
    ),
    吞天蟒: line(
      '追寻吞天蟒祖脉',
      '吞天蟒后裔',
      ['守巢护卫', '古蟒传人', '吞天蟒族老'],
      ['七彩蛇鳞', '蟒族古墓', '吞天蟒传承', '九彩血池'],
      ['炼化七彩鳞片', '吞噬古蟒精血', '引动先祖残魂', '九彩之力洗髓'],
      '吸收蛇祖精血',
      '异血反噬',
      '七彩石窟',
      '吸取七彩石灵气',
      '蛇族同伴',
      '重振吞天蟒一族',
      '沉眠于九幽黄泉',
      '吞天秘术',
      { rate: 14 },
      [6, 8, 9],
    ),
    兽域: line(
      '自立一方兽域',
      '一方兽王',
      ['兽域霸主', '万兽盟主', '兽域尊主'],
      ['兽王会战', '血脉威压', '万兽结盟', '远古兽藏'],
      ['降服邻域兽王', '震退兽潮', '统合三大兽群', '炼化圣兽遗骨'],
      '吞噬同阶魔核',
      '兽王围攻负伤',
      '兽域灵脉',
      '炼化兽域灵气',
      '兽王盟友',
      '建立万兽王庭',
      '开辟兽族秘境',
      '兽王领域',
      { power: 1 },
      [6, 8, 9],
    ),
    虚空: line(
      '独闯虚空乱流',
      '虚空行者',
      ['虚空领主', '空间尊者', '虚空圣者'],
      ['空间风暴', '虚空古迹', '远古空间锁', '虚空开界'],
      ['撕开风暴核心', '炼化古兽遗骸', '破开上古封印', '辟出独立空间'],
      '虚空雷霆炼体',
      '空间乱流重伤',
      '空间虫洞',
      '借空间潮汐淬体',
      '虚空同伴',
      '自立虚空一界',
      '归隐虚空深处',
      '空间绞杀',
      { pass: 5 },
      [7, 8, 9],
    ),
    客卿: line(
      '受邀出任客卿',
      '宗门客卿',
      ['首席客卿', '护宗尊者', '护宗圣者'],
      ['宗门论道', '宗门大阵', '空间遗迹', '开宗立派'],
      ['论道压服诸老', '修复护宗大阵', '夺下遗迹传承', '开辟宗门秘境'],
      '参悟天阶残卷',
      '强敌围攻负伤',
      '宗门秘境',
      '秘境闭关',
      '宗门供奉',
      '开创中州大宗',
      '闭关宗门秘境',
      '虚空封锁',
      { armor: 12 },
      [7, 8, 9],
    ),
    族脉: line(
      '修炼本族秘法',
      '嫡系传人',
      ['族中执事', '族中长老', '太上长老'],
      ['族纹淬炼', '祖地争锋', '血脉觉醒', '古界争夺'],
      ['炼化族纹', '独得祖地灵泉', '先祖血脉共鸣', '守住古界入口'],
      '族中强者传功',
      '族纹反噬',
      '祖地灵泉',
      '灵泉洗髓',
      '同族挚友',
      '开辟家族新界',
      '闭关祖地',
      '血脉秘印',
      { pass: 4 },
      [4, 8, 9],
    ),
  };
  const houses = { 太虚古龙: '古龙岛', 天妖凰: '妖凰族', 九幽地冥蟒: '冥蛇族', 七彩吞天蟒: '吞天蟒' };
  const noble = (s) => !!houses[s.species] || s.minTier >= 4;
  const high = (s) => noble(s) || s.rank >= 6;
  const oldClan = (s) => !!s.clan && (s.clan !== '萧族' || s.fullBlood || s.clanSafe || s.bloodAwake);
  const broken = (s) =>
    !!s.clan &&
    s.year >= ({ 灵族: 16, 石族: 19, 药族: 20, 魂族: 23 }[s.clan] ?? Infinity) &&
    !s.yanDead &&
    !s.clanSafe &&
    !s.ringOwner &&
    !s.takenPill &&
    !s.sealedJade &&
    !s.otherEmperor &&
    s.order !== '魂帝统治';
  const beastPaths = (s) => {
    const clan = houses[s.species];
    const a = clan
      ? [clan]
      : noble(s)
        ? ['远古遗种']
        : s.rank >= 6
          ? ['远古遗种']
          : ['兽群', '领地', '远古遗种'];
    if (s.rank >= 5 || noble(s)) a.push('兽域');
    if (s.species === '太虚古龙' || s.rank >= 8) a.push('虚空');
    if (s.form && s.rank >= 6) a.push('客卿');
    if (s.form && s.rank < 6 && !noble(s)) a.push('散修');
    if (s.species === '七彩吞天蟒') a.push('远古遗种');
    return [...new Set(a)];
  };
  const home = (s) =>
    ({ 古龙岛: '返回古龙岛', 妖凰族: '回归天妖凰族', 冥蛇族: '返回冥蛇地脉', 吞天蟒: '追寻吞天蟒祖脉' })[
      houses[s.species]
    ];
  function choices(s, b) {
    if (b) return beastPaths(s);
    const elite = oldClan(s) && !broken(s) && (s.lineage >= 2 || s.blood >= 7);
    const a = elite || s.rank >= 6 ? ['散修'] : ['宗门', '佣兵团', '丹坊', '散修'];
    if (s.rank >= 6) a.push('客卿');
    if (s.clan && !broken(s)) a.push(oldClan(s) ? '族脉' : '家族');
    if (s.route === '蛇人族') a.push('蛇人部落');
    if (s.rank < 5 && s.flags.includes('外院')) a.push('学院');
    return a;
  }
  function floor(s, b) {
    if (paths[s.path]) return s.rank >= (b ? 9 : 11) ? 2 : s.rank >= 8 ? 1 : 0;
    if (b && ['领地', '兽群', '远古遗种'].includes(s.path))
      return s.rank >= 6 ? 3 : s.rank >= 4 ? 2 : s.rank >= 3 ? 1 : 0;
    return s.rank >= 7 ? 3 : s.rank >= 5 ? 2 : s.rank >= 3 ? 1 : 0;
  }
  const allowed = (s, name, b) => {
    if (!b)
      return !(
        (s.rank >= 7 && /吃了.*假丹|坊市|拍卖场买到真货|药浴放成|练功时被雷/.test(name)) ||
        (s.rank >= 9 && /被高阶魔兽|被魂殿抽|被偷袭/.test(name)) ||
        (/同门/.test(name) && !['学院', '宗门', '家族', '族脉', '蛇人部落'].includes(s.path)) ||
        (/帝品雏丹/.test(name) && s.year !== 21)
      );
    if (
      high(s) &&
      /配种|种兽|圈养|诱饵|宠物|坐骑|药桶|咬了口|舔空|当成|抓去|放血|误闯古龙|生了八只|低阶魔兽|偷吃|偷喝|争配偶|撑塌|混进|偷药|吃撑/.test(
        name,
      )
    )
      return false;
    if (s.rank >= 8 && /被同族抽走精血|七品|六品|药铺|废丹|紫火|地心淬体乳|抢到一池|拍卖会/.test(name))
      return false;
    if (/龙凰精血/.test(name) && !['天妖凰', '太虚古龙'].includes(s.species)) return false;
    return true;
  };
  return { paths, houses, choices, high, noble, oldClan, broken, allowed, floor, home };
})();

// 开局抽到的是本次修行去处。后续可以因转投、离群、化形等经历改变去处。
// 各条记录依次写明入门、三段身份、办成的事、机缘、挫折和留在当地的结局。

export { StatusRules };
