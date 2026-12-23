// Frozen alpha.5 rules. Do not edit or regenerate.
// src/engine/odds.js
var bases = [
  [87, 81, 74, 64, 54, 44, 35, 30, 25, 21, 17, 10],
  [0, 78, 72, 64, 53, 43, 32, 26, 20, 9]
];
function odds(s) {
  const k = Math.max(0, s.rank), b = +B(s), base = bases[b][k], peak2 = capRank(s);
  const bonus = Math.round(26 * s.pass / (34 + Math.abs(s.pass)));
  const soul2 = Math.min(6, 2 * s.soul), blood = flag(s, "龙凰血脉") && b && k >= 6 ? 7 : 0;
  const med = !peak2 && flag(s, "破境丹") ? 15 : 0;
  const arts = peak2 ? Math.min(9, s.fires.length * 2 + Math.floor(s.power / 3)) : s.pill >= 5 ? 2 : 0;
  const help = (s.frontSaved ? 2 : 0) + (s.friend ? 2 : 0) + (s.lover ? 3 : 0) + (s.disciple ? 3 : 0);
  const retry = Math.min(6, (s.fails || 0) * 2), scars = Math.min(15, (s.scars || 0) * 3);
  const birth = b ? s.minTier >= 4 && k < 6 ? 5 : 0 : k < 5 ? Math.round(privilege(s) * (5 - k) * 0.55) + (s.talent === "天生斗脉" ? 5 : s.talent === "千年一遇" ? 3 : 0) : 0;
  const ceiling = peak2 ? 43 : k < 5 ? Math.min(99, 96 - k * 3 + (birth > 0 ? 4 : 0)) : Math.max(48, 88 - 3 * k);
  const difficulty = { 逆境: -8, 闲游: 8 }[s.difficulty] || 0;
  const chance2 = clamp(
    base + difficulty + birth + bonus + soul2 + blood + med + arts + help + retry - scars,
    5,
    ceiling
  );
  return { difficulty, base, birth, bonus, soul: soul2, blood, med, arts, help, retry, scars, ceiling, chance: chance2 };
}
var trialChance = (s) => odds(s).chance;
function explainOdds(s) {
  const v = odds(s);
  return [
    "基础" + v.base + "%",
    ...Object.entries({
      难度: v.difficulty,
      出身: v.birth,
      破境: v.bonus,
      灵魂: v.soul,
      龙凰: v.blood,
      丹药: v.med,
      修为底蕴: v.arts,
      护法: v.help,
      再战: v.retry,
      暗伤: -v.scars
    }).filter(([, x]) => x).map(([k, x]) => k + plus(x)),
    "上限" + v.ceiling + "%",
    "实抽" + v.chance + "%"
  ].join(" · ");
}
var damage = (s) => 1e4 / (100 + Math.max(-35, s.armor));
var prop = (s, p) => Math.max(1, Math.round(need(s) * Math.abs(p) / 100 * (p < 0 ? damage(s) / 100 : 1)));
var sacred = (s) => capRank(s) && level(s) === 9;
var peak = (s) => sacred(s) && s.exp >= need(s) && !s.emperor && !s.upper;
var force = (s) => s.emperor ? 12 : sacred(s) ? 11 : capRank(s) ? 10 : !B(s) && s.rank === 10 ? 9 : str(s);
var strength = (s) => Math.min(
  s.emperor ? 12 : capRank(s) ? 11 : !B(s) && s.rank === 10 ? 9 : 8,
  force(s) + Math.min(str(s) >= 7 ? 1 : 2, Math.floor((Math.max(0, s.power) + 1) / 2))
);
var standingFloor = (s) => S.floor(s, B(s));
function updateOffice(a) {
  if (!a.path) return;
  const floor = standingFloor(a);
  if (floor > a.pathRank) {
    a.pathRank = floor;
    a.office = J.paths[a.path].ranks[floor - 1];
  }
  if (S.broken(a) && ["家族", "族脉"].includes(a.path)) {
    a.path = "散修";
    a.owned = "";
    a.standing = 0;
    a.pathRank = standingFloor(a);
    a.office = a.pathRank ? J.paths.散修.ranks[a.pathRank - 1] : J.paths.散修.start;
    a.past = [...a.past, "散修"];
  }
}

// src/story/treasure.js
function* art(s, parent) {
  const choices = artList(s);
  if (choices.length >= 2)
    yield q("art", "斗技", choices, parent, "按属性、兵器、境界与血脉筛选，排除已掌握的斗技");
  else
    yield q(
      "trainArt",
      "斗技修炼",
      [buff("小成", { power: 1 }), buff("大成", { pass: 8 }), buff("圆满", { rate: 20 })],
      parent,
      "本阶新斗技不足两门，改修已有斗技"
    );
}
function pool(s) {
  const b = B(s);
  return V.items.filter(
    (x) => s.rank >= x.lo && s.rank <= x.hi && !s.loot.includes(x.name) && (!x.reserve || s.clan === "药族" || s.pill >= 1 || s.disciple) && (x.tag !== "延寿" || !!redline(s)) && (x.tag !== "化形" || b && !s.form && !flag(s, "化形丹")) && (!b || s.form || !["兵器", "灵宝"].includes(x.kind)) && (s.year >= -90 || !/(萧炎|云韵|纳兰|萧厉|美杜莎|薰儿|林修崖|柳擎|吴昊|韩枫|唐震|迦南|米特尔|药尘|魂天帝)/.test(
      x.source
    )) && (x.source !== "萧炎" || s.year >= 0 && !s.ringOwner && !s.clanSafe && (!s.yanDead || s.deadAt >= 1)) && (x.source !== "魂天帝" || s.year >= 22 && !s.yanDead && !s.sealedJade) && (x.tag !== "魂殿" || s.hall || s.clan === "魂族" || s.rank >= 7)
  );
}
function drop(s, x) {
  const d = { ...x.d }, f = { loot: x.name, d }, notes = [];
  if (x.pct) f.xp = prop(s, x.pct);
  if (x.tag === "延寿") {
    f.set = { extraYears: (s.extraYears || 0) + 10 };
    notes.push("斗宗前各道年龄门槛推迟10年");
  }
  if (x.tag === "蛇族" && (snake(s) || s.family === "蛇族")) {
    d.rate = 25;
    d.power = 1;
    notes.push("蛇族血脉蜕变");
  }
  if (x.tag === "疗伤" && s.scars) d.scars = -1;
  if (x.tag === "化形") {
    f.add = "化形丹";
    f.next = "morph";
    notes.push("提前开放化形");
  }
  if (x.tag === "破境" && !flag(s, "破境丹") && !capRank(s)) {
    f.add = "破境丹";
    notes.push("下次冲关加15点");
  }
  if (x.tag === "龙吟" && !learnt(s, "龙吟九天")) {
    f.skill = "龙吟九天";
    d.power = 1;
    notes.push("领悟龙吟九天");
  }
  if (x.tag === "护火") notes.push("可护持异火炼化");
  if (x.tag === "残图") notes.push("妖火炼化时提高成功率");
  if (x.tag === "丹鼎") notes.push("炼丹可额外开炉");
  if (x.tag === "残卷") {
    f.next = "art";
    notes.push("另抽斗技");
  }
  if (x.tag === "药材" && s.pill > 0) {
    f.next = "brew";
    notes.push("开放炼丹");
  }
  if (x.tag === "尺") notes.push("尺法权重提高");
  if (x.tag === "雷" || x.tag === "风") notes.push("开放" + x.tag + "属性斗技");
  return o(x.name, f, 1, notes.join("，"));
}
function* treasure(s, parent) {
  const groups = /* @__PURE__ */ new Map();
  for (const x of pool(s)) {
    if (!groups.has(x.kind)) groups.set(x.kind, []);
    groups.get(x.kind).push(x);
  }
  const types = [...groups].filter(([, xs]) => xs.length >= 2).map(
    ([k]) => o(
      k,
      { next: "loot" },
      k === "药材" && (s.pill || have(s, "丹鼎")) ? 5 : 3,
      "抽取本境界可得的" + k
    )
  );
  types.push(
    o(
      B(s) && !s.form ? "血脉觉醒" : "斗技秘卷",
      { next: B(s) && !s.form ? "awake" : "art" },
      3,
      "获得本阶传承"
    )
  );
  if (types.length < 2) {
    yield* (B(s) && !s.form ? awake : art)(s, parent);
    return;
  }
  const type = yield q(
    "cache",
    "机缘种类",
    types,
    parent,
    "按境界与化形状态筛选。相同宝物一生只抽取一次"
  );
  if (type.f.next === "art") {
    yield* art(s, type.round);
    return;
  }
  if (type.f.next === "awake") {
    yield* awake(s, type.round);
    return;
  }
  const item = yield q(
    "loot",
    type.label,
    groups.get(type.label).map((x) => drop(s, x)),
    type.round,
    "本境界可得，获得即结算。药材、秘卷与化形丹可能触发隐藏盘"
  );
  if (item.f.next === "morph") yield* morph(s, item.round);
  if (item.f.next === "art") yield* art(s, item.round);
  if (item.f.next === "brew") yield* brew(s, item);
}
function* brew(s, item) {
  const ds = pool(s).filter((x) => x.kind === "丹药" && x.tag !== "化形" && x.recipe <= s.pill).map((x) => drop(s, x));
  const quality = (have(s, "丹鼎") ? 2 : 0) + (s.clan === "药族" ? 2 : 0) + (s.pill || 0) + (s.disciple ? 3 : 0);
  const bonus = ds.map((x) => ({ ...x, w: 1 + Math.floor(quality / 3) }));
  yield q(
    "brew",
    "开炉炼丹",
    [
      ...bonus,
      buff("提炼药液", { rate: 4 }, 2),
      xp(s, "药渣回收", 12, 2),
      buff("炸鼎受伤", { scars: 1 }, Math.max(1, 5 - quality))
    ],
    item.round,
    "取得" + item.label + "。仅开" + cn[s.pill] + "品及以下丹方，丹鼎和师承降低炸鼎风险"
  );
}
function* method(s, parent) {
  const set = L.methods.slice(0, s.clan ? 9 : 7).map(([name, p], i) => buff(name, { rate: p }, 2, { set: { method: name + "功法", grade: i } }));
  if (s.element.includes("火"))
    set.push(
      buff(
        "焚诀",
        { rate: 5 },
        5,
        { set: { method: "焚诀", grade: 0, mantra: true } },
        "吞噬异火可进化"
      )
    );
  const m = yield q("method", "功法", set, parent, "凝聚气旋后；火属性开放焚诀");
  if (s.element === "火中带木" && s.sense >= 2 && !s.pill) {
    yield q(
      "alchemy",
      "炼药师入门",
      [
        buff("一品炼药师", { pill: 1 }, 4, {}, "炼丹修炼＋4%"),
        buff("二品炼药师", { pill: 2 }, 2, {}, "炼丹修炼＋8%"),
        xp(s, "炸鼎，改修斗气", 24, 1)
      ],
      m.round,
      "火中带木、感知至少2，已凝旋"
    );
  }
}
var soulLimit = (s) => s.rank >= 11 ? 3 : s.rank >= 7 ? 2 : s.rank >= 3 ? 1 : 0;
var pillLimit = (s) => Math.min(s.rank + 2, [7, 8, 9, 9][s.soul]);
function* soul(s, parent) {
  const cap = soulLimit(s);
  if (cap > s.soul) {
    yield q(
      "soul",
      "灵魂突破",
      [
        buff(["灵境", "天境", "帝境"][s.soul], { soul: 1 }, 4, {}, "修炼＋5%，提高炼药上限"),
        xp(s, "灵魂反噬", -15, 2) || buff("识海受损", { rate: -5 }),
        buff("感知增强", { sense: 1 }, 2, {}, "修炼＋3%")
      ],
      parent,
      "达到灵魂进阶门槛"
    );
  }
}
function* pill(s, parent) {
  if (!s.pill) return;
  const cap = pillLimit(s);
  if (cap > s.pill) {
    const p = yield q(
      "exam",
      "炼药师考核",
      [
        ...seq(Math.min(2, cap - s.pill)).map(
          (i) => buff(
            cn[s.pill + i + 1] + "品炼药师",
            { pill: i + 1 },
            s.fires.includes("骨灵冷火") || s.recipe36 ? 7 : 4,
            {},
            "修炼＋" + 4 * (i + 1) + "%"
          )
        ),
        xp(s, "炼废一炉，回收药力", 8, 2),
        xp(s, "炸鼎反噬", -12, 1)
      ],
      parent,
      "灵境可升八品，天境可升九品"
    );
    if (p.f.d?.pill && s.pill >= 8)
      yield q(
        "thunderPill",
        s.pill === 8 ? "八品丹雷" : "九品丹药",
        s.pill === 8 ? [
          xp(s, "两色丹雷淬体", 15),
          xp(s, "五色丹雷淬体", 30),
          buff("九色丹雷淬体", { pass: 9 }, s.fires.includes("九龙雷罡火") ? 4 : 1),
          buff("丹毁重伤", { armor: -10 })
        ] : [xp(s, "九品宝丹", 30), xp(s, "九品玄丹", 45), buff("九品金丹", { ward: 2 })],
        p.round,
        "刚晋升高品炼药师"
      );
  }
}

// src/story/beasts.js
function* morph(s, parent) {
  if (s.form || s.rank < 7 && !flag(s, "化形丹")) return;
  const f = yield qChoice(
    "morph",
    "魔兽化形",
    [
      s.rank >= 7 && buff(
        "归族争夺领地",
        { power: 1 },
        1,
        { set: { territory36: true } },
        "保留本体，争夺兽王之位时更有优势"
      ),
      s.rank >= 7 && s.year >= -90 && o("化形后潜入学院", { add: "雷劫", set: { college36: true } }, 1, "先渡雷劫，成功后可入外院"),
      flag(s, "化形丹") && o(
        "服用化形丹",
        { set: { form: true }, remove: "化形丹", d: { rate: 15 } },
        4,
        "开放人类城镇遭遇"
      ),
      s.rank >= 7 && o("渡化形雷劫", { add: "雷劫" }, 5, "转化形雷劫"),
      buff("保留本体", { armor: 10 }, 2),
      xp(s, "压制化形，炼化兽血", 18, 2)
    ],
    parent,
    "化形丹可提前化形，七阶以上可选渡劫"
  );
  if (flag(s, "雷劫")) {
    const items = [
      buff("渡劫成功", { rate: 22 }, 6, { set: { form: true } }, "开放人类城镇遭遇"),
      buff("渡劫失败，兽体重创", { armor: -12 }, 2),
      die(s, "雷劫轰杀")
    ];
    for (const x of items) x.f.remove = "雷劫";
    yield q("lightning", "化形雷劫", items, f.round, "七阶以上主动渡劫");
    if (!s.ended && s.form && f.f.set?.college36)
      yield q(
        "infiltrate",
        "隐姓埋名",
        [
          buff("通过导师考核", { sense: 2 }, 5, {
            set: { academy36: true },
            add: flag(s, "外院") ? void 0 : "外院"
          }),
          buff("身份暴露，退回兽域", { armor: 6 })
        ],
        f.round
      );
  }
}
function* awake(s, parent) {
  const choices = W.awaken.filter(([n]) => !learnt(s, n)).map(([n, d]) => skill(n, d));
  if (s.species === "太虚古龙" && !learnt(s, "太虚龙威"))
    choices.push(skill("太虚龙威", { power: 2, armor: 12 }));
  if (s.species === "天妖凰") {
    for (const [n, d, min, , src] of V.arts)
      if (src === "天妖凰族" && s.rank >= min && !learnt(s, n)) choices.push(skill(n, d, 2));
  }
  if (s.species === "九幽地冥蟒" && !learnt(s, "黄泉妖圣血脉"))
    choices.push(skill("黄泉妖圣血脉", { rate: 35 }));
  if (choices.length >= 2) yield q("awake", "觉醒能力", choices, parent, "只转尚未觉醒的能力");
  else
    yield q(
      "bloodBoost",
      "血脉强化",
      [buff("肉身强化", { armor: 12 }), buff("血脉提纯", { pass: 6 }), buff("灵智提升", { rate: 20 })],
      parent,
      "已掌握本阶觉醒能力"
    );
}
function* special(s, parent) {
  const b = B(s);
  const choices = [
    xp(s, b ? "误食万年灵果" : "得到强者灌顶", 36, 3),
    xp(s, "炼化地心淬体乳", 24, 3),
    buff("捡到护身玉简", { ward: 1 }, 3),
    buff("顿悟", { rate: 18 }, 2),
    buff("经脉重塑", { pass: 8 }, 2),
    buff("淬体成功", { armor: 20 }, 2),
    o(
      b ? "血脉觉醒" : "获得斗技卷轴",
      { next: b ? "awake" : "art" },
      4,
      b ? "加抽觉醒能力" : "加抽斗技"
    ),
    !b && s.rank > 0 && s.element.includes("火") && (!s.fires.length || s.mantra) && s.fires.length < 5 && o("发现异火", { next: "fire" }, 4, "转异火种类"),
    !b && s.rank >= 3 && s.soul < (s.rank >= 11 ? 3 : s.rank >= 7 ? 2 : 1) && o("获得魂技", { next: "soul" }, 3, "转灵魂突破"),
    !b && s.pill && xp(s, "炼成同品极品丹药", 45, 3),
    b && !s.form && !flag(s, "化形丹") && o("抢到七品化形丹", { add: "化形丹", next: "morph" }, 3, "提前获得化形资格"),
    b && buff("返祖变异", { pass: 6, rate: 12 }, 2),
    xp(s, "误服废丹", -12, 1),
    xp(s, "夺宝负伤", -18, 1)
  ];
  const pick = yield q(
    "special",
    "特殊成长经历",
    choices,
    parent,
    "机缘或进化触发，按血脉、功法与境界筛选"
  );
  const fn = { awake, art, fire, soul, morph }[pick.f.next];
  if (fn) yield* fn(s, pick.round);
}
function* evolution(s, parent) {
  const e = yield q(
    "evolution",
    "魔兽进化",
    [
      o("觉醒天赋", { next: "awake" }, 4, "加抽觉醒能力"),
      o("特殊机遇", { next: "special" }, 3, "加抽特殊成长经历"),
      buff("血脉提纯", { pass: 7 }, 2),
      buff("二次发育", { armor: 15 }, 2),
      buff("变异魔核", { rate: 20 }, 2),
      xp(s, "吞噬同族精血", 26, 2)
    ],
    parent,
    "每次升阶成功触发一次"
  );
  if (e.f.next === "awake") yield* awake(s, e.round);
  if (e.f.next === "special") yield* special(s, e.round);
  if (!s.dead && !s.form && s.rank >= 7) yield* morph(s, e.round);
}
function* beastMilestone(s, parent) {
  if (!B(s) || s.age < 18 || s.rank < 5 || s.beastLineageDone) return;
  const male = s.sex === "雄";
  const opts = male ? [
    buff(
      "击败同族兽王，独霸祖巢",
      { power: 2, pass: 5 },
      4,
      { set: { beastLineageDone: true, beastKing: true } },
      "雄兽争王胜出，神兽之原声望大增"
    ),
    s.form && buff(
      "化形结识人族道侣，生下混血灵胎",
      { rate: 18, ward: 1 },
      3,
      { set: { beastLineageDone: true, lover: "人族道侣", protege: "半兽子嗣", successor: true } },
      "化形后代继承双系天赋"
    ),
    buff(
      "与同族神兽结伴，血脉共鸣",
      { rate: 22 },
      3,
      { set: { beastLineageDone: true, lover: "同族伴侣" } },
      "双兽共修，突破更稳"
    ),
    buff("争王负伤，独闯兽域", { scars: 1, power: 1 }, 2, { set: { beastLineageDone: true } })
  ] : [
    buff(
      "孕育变异灵胎，血脉反哺",
      { pass: 8, rate: 20 },
      4,
      { set: { beastLineageDone: true, protege: "变异幼兽", successor: true } },
      "雌兽产下神兽幼崽，反哺本源"
    ),
    s.form && buff(
      "化形结缘，诞下灵体后裔",
      { sense: 2, ward: 1 },
      3,
      { set: { beastLineageDone: true, lover: "人族道侣", protege: "灵体子嗣", successor: true } },
      "子嗣继承灵智与血脉"
    ),
    buff(
      "涅槃蜕鳞，血脉提纯",
      { armor: 20, pass: 6 },
      3,
      { set: { beastLineageDone: true } },
      "雌兽本源蜕变，冲关更稳"
    ),
    buff("产崽元气大伤，闭关调息", { scars: 1, armor: 10 }, 2, {
      set: { beastLineageDone: true, protege: "幼兽" }
    })
  ];
  const way = yield qChoice(
    "beastWay",
    "成年之志",
    [
      o("争夺族长之位", { next: "king" }, 1, "以实力争王"),
      o("追寻远古血脉", { next: "blood" }, 1, "淬炼本源"),
      o("回归族群", { next: "old" }, 1, "结伴、传承与族群生活")
    ],
    parent
  );
  if (way.f.next !== "old") {
    const king = way.f.next === "king";
    yield q(
      "totem",
      "祖地试炼",
      [
        buff(
          king ? "群兽俯首" : "祖血复苏",
          king ? { power: 2, pass: 5 } : { armor: 12, rate: 20 },
          strength(s) + (s.territory36 ? 4 : 0),
          { set: { beastLineageDone: true, beastKing: king } }
        ),
        buff("试炼受挫，磨炼筋骨", { scars: 1, armor: 8 }, 2, { set: { beastLineageDone: true } })
      ],
      way.round
    );
    return;
  }
  yield q(
    "beastBlood",
    male ? "兽王争锋" : "神兽孕灵",
    opts,
    parent,
    "五阶成年魔兽触发，雌雄分化出不同族群与子嗣线"
  );
}

// src/data/vocations.js
var vocations = {
  商道: [
    "在坊市辨认假药",
    "带商队穿过黑角域",
    "竞拍地阶残卷",
    "联通中州各大商行",
    "富甲中州",
    "商金可购买机缘，资助弟子"
  ],
  剑道: [
    "瀑下磨剑",
    "登崖寻古剑痕",
    "以一剑破七重阵",
    "与隐世剑圣论道",
    "一剑破天",
    "磨砺战力，剑意可破关"
  ],
  丹道: [
    "为药铺分辨药性",
    "修补残缺丹方",
    "替商会炼丹",
    "开坛传授炼药术",
    "丹道宗师",
    "开启丹术考核与丹雷试炼"
  ],
  薪火: [
    "收留失孤幼童",
    "散尽积蓄修学堂",
    "为弟子寻求名师",
    "护弟子独渡天劫",
    "桃李满天下",
    "普通人也能传道，培育后辈"
  ],
  宗师: [
    "设馆授徒",
    "定下宗门戒律",
    "修复护山大阵",
    "召集百宗会盟",
    "一代开山祖师",
    "发展门徒，获取宗门声望"
  ],
  暗殿: [
    "辨认魂使信物",
    "潜入分殿取密卷",
    "争夺尊老席位",
    "决定分殿存亡",
    "暗殿之主",
    "与魂殿交易，也能倒戈救人"
  ],
  游侠: [
    "为村民寻药",
    "探访水下古府",
    "替故人守关",
    "归还失落的传承",
    "逍遥散圣",
    "探索秘境，结交各方人物"
  ],
  护道: [
    "守夜护镖",
    "护送丹师出关",
    "救援遇险的同门",
    "独守山门一昼夜",
    "一域守护者",
    "广结善缘，获取护身机会"
  ],
  帝裔: [
    "参悟族纹",
    "争取族内席位",
    "重开祖地",
    "召回离散的族人",
    "帝族中兴",
    "以族印和祖地提升破境能力"
  ],
  万兽: ["寻找族群", "守护幼兽", "开辟领地", "争夺兽皇之位", "万兽之皇", "根据种族进入血脉试炼"],
  火道: [
    "辨认火种",
    "寻访异火遗迹",
    "修复聚火台",
    "再寻天地灵焰",
    "御火宗师",
    "两次额外寻火，焚诀可容五火"
  ],
  毒道: ["辨识百毒", "以毒炼身", "修订毒经", "开辟万毒谷", "万毒谷主", "寻找毒丹材料，控制毒体"]
};
var beastNames = {
  太虚古龙: "平息龙岛分裂",
  天妖凰: "叩拜天凰祖冢",
  九幽地冥蟒: "潜入九幽黄泉",
  紫晶翼狮王: "争夺伴生紫晶源",
  七彩吞天蟒: "唤醒九彩祖血",
  噬金鼠: "统率天山鼠潮"
};

// src/engine/progress.js
var gains = [0, 10, 10, 10, 3, 5, 4, 8, 10, 3, 3, 4, 3, 3, 3, 4, 2, 2, 2, 4, 1, 1, 8];
function heroStep(before, after) {
  if (after.year == null) return before.hero;
  let progress = before.hero?.progress ?? 0;
  let owners = { ...before.hero?.owners };
  const events = { 2: "青莲地心火", 7: "陨落心炎", 13: "三千焱炎火", 19: "净莲妖火" };
  for (let t = Math.max(0, (before.year ?? -1) + 1); t <= Math.min(22, after.year); t++) {
    if (before.yanDead) break;
    progress += gains[t];
    if (events[t] && after.fires.includes(events[t]) && !(t === 7 && after.youngOwned)) progress -= 5;
    if (t > 0 && after.ringOwner) progress -= 2;
    if (t > 3 && after.nalanWon) progress -= t < 8 ? 1 : 0;
    if (events[t] && !after.yanDead && !after.ringOwner && !after.clanSafe && (!after.fires.includes(events[t]) || after.youngOwned && t === 7))
      owners[events[t]] = "萧炎";
  }
  progress += ((after.yanDelta || 0) - (before.yanDelta || 0)) * 3;
  if (!before.nalanWon && after.nalanWon) progress -= 5;
  for (const n of after.fires) {
    if (n === "陨落心炎" && after.youngOwned) {
      owners["幼生陨落心炎"] = "你";
      continue;
    }
    if (owners[n] === "萧炎") progress -= 5;
    owners[n] = "你";
  }
  if (after.ringOwner) owners["骨灵冷火"] = after.fires.includes("骨灵冷火") ? "你" : "药尘";
  if (after.desert?.owner && !after.yanDead) {
    const owner = after.desert.owner;
    if (owner !== "萧炎" && owner !== "你" && before.hero?.owners?.青莲地心火 === "萧炎" && before.desert?.owner !== owner)
      progress -= 5;
    owners.青莲地心火 = owner;
  }
  if (after.yanDead) {
    for (const name of Object.keys(owners))
      if (owners[name] === "萧炎" || owners[name] === "散落" && after.flameDest)
        owners[name] = after.flameDest === "自持" ? "散落" : after.flameDest || "散落";
  }
  return { progress: Math.max(-15, progress), owners };
}
function heroTier(s) {
  const progress = s.hero?.progress || 0;
  return [10, 20, 30, 42, 50, 60, 70, 80, 90].filter((limit) => progress >= limit).length;
}
function duelLabel(s) {
  if (s.peace) return "两家和解";
  if (s.nalanWon) return "嫣然胜";
  if (s.duelDone || s.year > 3) return "萧炎胜";
  return s.year === 3 ? "待决" : `尚余 ${3 - s.year} 年`;
}

// src/story/rival.js
function* rival(s, parent, provoked = false) {
  const t = s.year;
  if (s.ended || s.yanDead || !s.enmity || t < 0 || t > 21 || t === 6 || !provoked && ![0, 2, 3, 4, 7, 8, 11, 14, 16, 19, 21].includes(t))
    return;
  const w = s.enmity, canJoin = t <= 20 && !s.hall;
  const r = yield qChoice(
    "grievance",
    "萧炎旧怨抉择",
    [
      o("争斗升级", { next: "rival", feud: 1 }, w >= 2 ? 5 : 2, "再结一层仇，交锋才有陨落风险"),
      canJoin && buff(
        "投靠魂殿",
        { power: 1 },
        1,
        { set: { hall: true }, feud: 1, next: "rival" },
        "魂殿相助，转宿敌交锋"
      ),
      xp(
        s,
        "割让灵药，化解旧怨",
        -12,
        Math.max(1, 5 - w * 2),
        { feud: -w, set: { hall: false } },
        "退出争夺"
      ) || buff("赔礼和解", { rate: -8 }, 2, { feud: -w, set: { hall: false } }),
      buff("闭关避战", { pass: 3 }, 3, {}, "旧怨保留"),
      s.hall && buff(
        "反出魂殿，交还秘宝",
        { power: -1, ward: 1 },
        2,
        { feud: -w, set: { hall: false } },
        "断绝魂殿援助"
      )
    ],
    parent,
    "积怨" + w + "层。和解清除仇怨，投靠魂殿会卷入后续争夺"
  );
  if (!r.f.next) return;
  const stage = [0, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6, 7, 7, 8, 8, 8, 8, 9, 9, 9, 9][t];
  const enemy = s.clanSafe ? stage + 2 : s.ringOwner ? stage - 1 : heroTier(s);
  const diff = strength(s) + (s.hall && str(s) >= 6 ? 1 : 0) - Math.max(0, enemy);
  const guard = s.ringOwner || s.clanSafe || t >= 8 && t < 14 ? "薰儿接应" : t >= 15 ? "星陨阁驰援" : "药老护送";
  const fatal = diff >= 0 && enemy <= force(s) + 1 && (t < 18 || capRank(s)) && (s.enmity >= 2 || s.hall);
  const v = yield q(
    "rival",
    "宿敌交锋",
    [
      fatal && xp(
        s,
        "萧炎陨落",
        42,
        clamp(1 + Math.floor(diff / 2) + Math.min(2, s.enmity - 1), 1, 5),
        {
          set: {
            yanDead: true,
            deadAt: t,
            jade: "萧家",
            yaoDest: s.ringOwner ? s.sealedRing ? "封存" : "随行" : t < 8 ? "黑戒" : t < 14 ? "魂殿" : "星陨阁",
            flameDest: "散落"
          },
          next: "fateJade"
        },
        "终止萧炎主线，转抽古玉与传承归属"
      ),
      xp(s, guard + "，萧炎脱身", 14, 4),
      buff("两败俱伤", { scars: 1 }, 3),
      diff >= -1 && buff("夺丹罢战", { pass: 6 }, 3, { feud: -s.enmity, set: { hall: false } }),
      die(s, "败给萧炎", clamp(2 - diff, 1, 8))
    ],
    r.round,
    "积怨、实力、支援和萧炎当前境界共同决定战果。实力不足不能令他陨落"
  );
  if (s.ended || !s.yanDead) return;
  yield* inheritance(s, v.round);
}
function* inheritance(s, parent) {
  const t = s.deadAt, k = str(s);
  const x = yield q(
    "fateJade",
    "萧家古玉",
    [
      buff("薰儿送回古界", { armor: 12 }, 4, { set: { jade: "古族" } }, "古族封锁古玉"),
      buff("魂殿夺玉", { pass: 5 }, s.hall ? 7 : 3, { set: { jade: "魂殿" } }, "魂族可集齐八玉"),
      buff("私藏古玉", { sense: 1 }, k >= 4 ? 6 : 2, { set: { jade: "自持" } }, "魂殿将追索古玉"),
      s.clan === "萧族" && buff("转移萧家族人", { ward: 1 }, 5, { set: { jade: "萧族秘境" } }, "古玉随族人隐匿")
    ],
    parent,
    "萧炎陨落，三年之约的未结赌注作废。萧家古玉决定古帝洞府能否开启"
  );
  if (s.yaoDest === "黑戒")
    yield q(
      "fateYao",
      "药尘残魂",
      [
        buff("风闲带回药尘", { rate: 15 }, 4, { set: { yaoDest: "星陨阁" } }, "星陨阁另择传人"),
        buff(
          "魂殿拘走药尘",
          { sense: 1 },
          s.hall ? 6 : 3,
          { set: { yaoDest: "魂殿" } },
          "魂殿可借灵魂本源壮大"
        ),
        buff("封存骨炎戒", { pass: 6 }, 2, { set: { yaoDest: "封存" } }, "药尘拒绝传功，魂殿将追戒")
      ],
      x.round,
      "药尘仍是灵魂体。仇敌夺戒不能直接拜师"
    );
  const lost = [
    ["青莲地心火", 2],
    ["陨落心炎", 7],
    ["三千焱炎火", 13],
    ["净莲妖火", 19]
  ].filter(([name, y]) => t >= y && s.hero?.owners[name] === "散落" && !s.fires.includes(name));
  if (lost.length) {
    const name = lost[lost.length - 1][0];
    const f = yield q(
      "fateFlame",
      "遗火归属",
      [
        xp(s, "异火重归天地", 24, 4, { set: { flameDest: "天地" } }, "吸收余火"),
        buff("丹塔封存异火", { sense: 1 }, 3, { set: { flameDest: "丹塔" } }, "丹塔可入盟"),
        !B(s) && s.element.includes("火") && s.rank >= 1 && (!s.fires.length || s.mantra) && s.fires.length < 5 && o("争夺" + name, { next: "fire" }, 4, "转异火炼化条件")
      ],
      x.round,
      "只追踪生前已收服且未易主的最高位异火，本次为" + name
    );
    if (f.f.next) yield* fire(s, f.round, name);
  }
  if (!s.ended && t === 21) yield* newGate(s, x.round);
}
function* newGate(s, parent) {
  const held = s.jade === "自持" || s.jade === "萧族秘境", opened = s.jade === "魂殿";
  const d = yield q(
    "fateGate",
    "古帝洞府",
    [
      !opened && buff(
        held ? "藏玉封府" : "古族封府",
        { ward: 1 },
        6,
        { set: { gate: "封闭" } },
        "魂族无法取得帝品雏丹"
      ),
      buff(
        opened ? "魂天帝炼化雏丹" : "魂族夺齐八玉",
        { rate: 18 },
        opened ? 8 : 2,
        { set: { jade: "魂殿", gate: "魂族" } },
        "魂天帝争夺帝位"
      ),
      buff(
        "古元夺回古玉",
        { pass: 7 },
        (s.coalition ? 7 : 2) + (s.yaoSaved ? 4 : 0),
        { set: { jade: "古族", gate: "封闭" } },
        "古族封锁入口"
      ),
      peak(s) && s.soul === 3 && (held || s.coalition || s.hall) && buff(
        "截下帝品雏丹",
        { pass: 12 },
        4,
        { add: "帝品雏丹", set: { gate: "独占", takenPill: true } },
        "开放帝之源气，魂天帝失去雏丹"
      ),
      (s.mantra || s.fires.length >= 2) && str(s) >= 7 && buff(
        "继承古帝传承",
        { pass: 12 },
        5,
        { set: { gate: "传承", emperorMark: true } },
        "沉淀缩至12年，可借传承冲帝"
      )
    ],
    parent,
    "萧家古玉在" + s.jade + "。持玉、盟友、焚诀与境界决定争夺资格"
  );
}

// src/story/war.js
function* war(s, parent) {
  yield* bloodRise(s, parent);
  if (s.ended) return;
  if (canDuel(s)) {
    const save = (label, w, msg, kill = false) => buff(
      label,
      { ward: 2 },
      w,
      { set: { sealResult: msg, warResolved: true, coKill: kill } },
      "保住两尊帝身，开放联手飞升"
    );
    yield q(
      "assist",
      "三帝决战",
      [
        s.flankCut && save("与萧炎合力斩杀魂天帝", s.triad ? 6 : 4, "你与萧炎联手，魂天帝陨落，两尊帝身俱在", true),
        s.arrayKey && save("双帝合阵，封印魂天帝", s.jointArray ? 8 : 4, "两尊斗帝合阵封敌，萧炎保住帝身"),
        save("截断血海，萧炎封敌", 2, "你以帝力截断血海，萧炎封住魂天帝"),
        buff(
          "帝躯重创，萧炎自燃封敌",
          { scars: 3 },
          s.flankCut ? 2 : 5,
          { set: { warResolved: true } },
          "失去结伴飞升机会"
        )
      ],
      parent,
      "同为斗帝且已结生死之交。先破血祭阵方可合斩，阵印只开放合阵"
    );
    return;
  }
  if (canFlank(s)) {
    yield q(
      "flank",
      "血祭大阵",
      [
        buff(
          "斩断血祭支脉",
          { pass: 7, ward: 1 },
          5,
          { set: { frontSaved: true, warResolved: true } },
          "救下联军，帝战由萧炎收尾"
        ),
        buff(
          "以帝魂护住联军",
          { armor: 16 },
          4,
          { set: { frontSaved: true, warResolved: true } },
          "生还的盟友可助你冲关"
        ),
        buff("血阵反噬，灵魂受创", { scars: 2 }, 3, { set: { warResolved: true } })
      ],
      parent,
      "九星斗圣巅峰或九阶巅峰、帝境灵魂、萧炎挚友、异火阵印齐备。只打外围"
    );
    return;
  }
  const p = str(s);
  const opts = [
    p >= 7 && xp(s, "炼化战场残火", 18, 4),
    xp(s, "被血海波及", -25),
    flag(s, "炎盟庇护") && buff("炎帝出手护住族人", { ward: 2 }, 8),
    p >= 8 && buff(
      "开辟空间通道，转移联军",
      { pass: 4 },
      4,
      { set: { frontSaved: true } },
      "幸存联军可助你冲关"
    ),
    bonded(s) && s.arrayKey && buff("以阵印护送伤员", { ward: 1 }, 5, { set: { frontSaved: true } }, "获联军护法"),
    p < 6 && !flag(s, "炎盟庇护") && die(s, "双帝余波"),
    buff("退入联军护阵", { armor: 18 }, 3),
    buff("掩护族人撤离", { pass: 3 }, 3)
  ];
  for (const a of opts.filter(Boolean)) a.f.set = { ...a.f.set, warResolved: true };
  yield q(
    "xiao15",
    "帝战余波",
    opts,
    parent,
    "未成斗帝只能应对余波。八阶或斗尊可开空间通道，阵印可救人"
  );
}
function* ancientReturn(s, parent) {
  const stored = s.year < -1e4 && peak(s);
  const travel2 = (name, year, w) => o(
    name,
    { jump: year, stasis: true, set: { hasOrigin: stored, hermit: true } },
    w,
    (stored ? "封存一缕源气，" : "") + "出关于" + H.at(year)[1]
  );
  const seal = yield q(
    "reclusion",
    "冲帝时机",
    [
      buff("当世冲帝", { pass: 4 }, 6),
      travel2("封入远古遗迹", 15, 4),
      travel2("入菩提树下沉眠", 17, 3),
      finish("留传承，开辟圣境", 1)
    ],
    parent,
    "巅峰修为已满，沉淀期已过。跨世失去当世机缘，只有源气未尽时可封存源气"
  );
  if (!s.hermit || s.ended) return;
  const ruins = s.year === 15;
  const a = yield q(
    "returnMeet",
    ruins ? "遗迹破封" : "菩提幻境",
    [
      buff(
        ruins ? "助萧炎救下紫妍" : "与萧炎共破百世幻境",
        { ward: 1 },
        5,
        { set: { yanFriend: true, triad: ruins } },
        ruins ? "结交萧炎、紫妍，开放龙族援手" : "结为挚友，开放天府盟约"
      ),
      buff(ruins ? "独取斗圣遗骨" : "独取菩提心", { pass: 9 }, 3),
      buff(
        ruins ? "指点紫妍炼化龙凰果" : "助古族破除幻境",
        { armor: 22 },
        2,
        { set: { triad: ruins } },
        ruins ? "古龙族可助你破阵" : "灵魂防护强化"
      ),
      buff("破封反噬", { scars: 2 }, 2)
    ],
    seal.round,
    "隐世至遗迹或菩提现世。能否结交故人由此次落点决定"
  );
  if (!s.yanFriend) return;
  const b = yield q(
    "alliance",
    "天府盟约",
    [
      buff(
        "萧炎以异火助你炼化残印",
        { pass: 8 },
        5,
        { jump: 18, set: { oath: true, arrayKey: true } },
        "结为生死之交，掌握异火阵印"
      ),
      s.triad && buff(
        "与萧炎、紫妍共立血誓",
        { pass: 6, ward: 1 },
        5,
        { jump: 18, set: { oath: true } },
        "三人结盟，紫妍可突袭血阵"
      ),
      buff("独闯魂殿，夺回灵魂本源", { sense: 2 }, 3, { jump: 18 }),
      buff("闭关养伤，谢绝入盟", { armor: 22 }, 2, { jump: 18 })
    ],
    a.round,
    "曾联手救人或共破幻境。第二次互助才能结成生死之交"
  );
  if (!s.oath) return;
  yield q(
    "pact",
    "冲帝护法",
    [
      s.triad && buff(
        "紫妍寻到位面裂隙",
        { pass: 4 },
        3,
        { jump: 21, set: { riftKey: true } },
        "可从天外引入源气"
      ),
      !s.arrayKey && buff(
        "萧炎留下异火阵印",
        { pass: 6 },
        4,
        { jump: 21, set: { arrayKey: true } },
        "成帝后可双帝合阵"
      ),
      buff("古元护法，稳固帝基", { pass: 10 }, 4, { jump: 21 }),
      buff("魂族偷袭，暗伤加重", { scars: 2 }, 2, { jump: 21 })
    ],
    b.round,
    "萧炎进古帝洞府接受传承，你须另寻源气，单独冲帝"
  );
}
function* imperialWar(s, parent) {
  const prep = yield q(
    "warPlan",
    "中州血祭",
    [
      buff(
        "以帝威震碎血祭阵眼",
        { power: 2 },
        4,
        { jump: 22, set: { flankCut: true } },
        "血海失去补充，开放合斩"
      ),
      s.triad && buff(
        "紫妍定位阵眼，你以帝力破阵",
        { ward: 1 },
        5,
        { jump: 22, set: { flankCut: true } },
        "龙族断后，开放合斩"
      ),
      s.arrayKey && buff(
        "与萧炎共布异火大阵",
        { armor: 22 },
        4,
        { jump: 22, set: { jointArray: true } },
        "合阵成功权重提高"
      ),
      buff(
        "护住中州，错失破阵时机",
        { ward: 1 },
        3,
        { jump: 22, set: { frontSaved: true } },
        "血海尚在，无法合斩"
      )
    ],
    parent,
    "你已另取源气成帝。魂天帝血祭中州，萧炎接受古帝传承"
  );
  yield* war(s, prep.round);
}
var conflicts = {
  [-4]: "夺萧家聚气散",
  [-3]: "夺萧炎温养灵液",
  0: "替云岚宗索回聘礼",
  1: "独占狮王洞紫晶源",
  2: "劫走地火莲子",
  3: "协助云岚宗围捕萧炎",
  4: "洗劫萧家丹库",
  5: "夺磐门火能",
  7: "助韩枫夺火",
  8: "助魂殿拘药尘",
  9: "截走炎盟丹药",
  10: "独占岩浆火珠",
  11: "抢占血潭名额",
  12: "夺叶家阳火古坛",
  13: "截走星域龙印",
  14: "向魂殿泄露救援路线",
  15: "争夺远古斗技",
  16: "争夺天墓能量核",
  17: "独占菩提子",
  18: "替魂殿截下援军",
  19: "夺妖火本源碎片",
  20: "夺药族丹方",
  21: "替魂族夺玉"
};
function grievance(s, label) {
  if (!label) return null;
  const betray = !!s.yanFriend;
  return xp(
    s,
    (betray ? "背盟，" : "") + label,
    26,
    betRarity(s),
    { feud: betray ? 2 : 1 },
    "结怨后可触发追索、和解或死战"
  );
}
var betRarity = (s) => s.enmity ? 2 : 1;

// src/story/lineage.js
function* ring(s, parent) {
  const v = yield q(
    "ringWake",
    "温养药老",
    [
      s.exp ? xp(s, "供养残魂", -22, 4, { set: { awakeYao: true } }, "唤醒药老") : buff("以斗气温养", { rate: -10 }, 4, { set: { awakeYao: true } }, "唤醒药老"),
      buff("献出灵魂药材", { sense: 1 }, 4, { set: { awakeYao: true } }, "药老提前苏醒"),
      buff("封存残魂", { armor: 15 }, 2, { set: { sealedRing: true } }, "获得残魂护持，关闭拜师线")
    ],
    parent,
    "药尘遇害后、萧炎出生前得到黑戒。此后萧炎不会再因它倒退"
  );
  if (!s.awakeYao) return;
  const firePath = !B(s) && s.element.includes("火");
  const d = yield q(
    "yaoTeach",
    "药老传承",
    [
      firePath && !s.mantra && o(
        "药老亲授焚诀",
        {
          set: {
            disciple: true,
            mantra: true,
            grade: Math.max(0, s.grade),
            method: s.grade > 0 ? "焚诀·" + L.methods[s.grade][0] : "焚诀"
          },
          d: { rate: 18 }
        },
        8,
        "可吞噬多种异火，开放韩枫清算"
      ),
      !B(s) && s.element === "火中带木" && s.sense >= 2 && s.pill < 8 && buff("拜师修炼丹术", { pill: 1, pass: 6 }, 5, { set: { disciple: true } }, "开放炼药与韩枫清算"),
      B(s) && buff(
        "药老炼化兽火",
        { rate: 25, power: 1 },
        6,
        { set: { disciple: true } },
        "获得药老护法与清算资格"
      ),
      buff(
        "拜师修炼魂诀",
        { sense: 2, rate: 12 },
        4,
        { set: { disciple: true } },
        "药老护法，开放韩枫清算"
      ),
      buff("只换一枚护命丹", { ward: 1 }, 2)
    ],
    v.round,
    "依据属性、感知和本体选择传承，保留已经修成的功法品级"
  );
  if (s.disciple && s.mantra && s.rank >= 1 && s.fires.length < 5) yield* fire(s, d.round);
}
function* revenge(s, parent) {
  if (!s.disciple || s.confronted || s.rank < 5 || s.year >= 7) return;
  yield q(
    "han",
    "清算韩枫",
    [
      strength(s) >= 6 && buff(
        "夺回焚诀残卷",
        { rate: 30, ward: 1 },
        5,
        { set: { ringVengeance: true, confronted: true } },
        "韩枫伏诛，开放星陨阁传承"
      ),
      buff("药老护住灵魂", { power: 1 }, 3, { set: { confronted: true } }),
      xp(s, "炼化海心焰余火", 36, 2, { set: { confronted: true } }),
      { ...die(s, "遭韩枫反噬", 2), f: { ...die(s, "遭韩枫反噬").f, set: { confronted: true } } }
    ],
    parent,
    "药老弟子达到斗王或五阶，韩枫仍在世。战力六阶起能夺回残卷"
  );
}
function* bloodRise(s, parent) {
  if (s.clan !== "萧族" || s.bloodAwake || !H.yan(s) || s.emperor) return;
  const base = s.kin === 3 ? 7 : s.kin === 2 ? 5 : 3;
  const opts = [0, 1, 2].map((i) => {
    const target = Math.min(11, Math.max(s.rank, base + i));
    const xpTo = target === s.rank ? s.exp + Math.round(need(s) * [0.35, 0.65, 0.95][i]) : Math.round(L.human[target] * [0.2, 0.45, 0.7][i]);
    const a = { ...s, rank: target, exp: xpTo };
    return o(
      ["帝血复苏", "血脉返祖", "族纹大成"][i] + "，" + realm(a),
      { bloodJump: { rank: target, exp: xpTo }, d: { pass: 5 + i * 3, rate: 12 + 6 * i } },
      [5, 3, 1][i],
      "血缘决定觉醒层次"
    );
  });
  const r = yield q(
    "bloodRise",
    "萧族帝血觉醒",
    opts,
    parent,
    "萧炎已成帝。近支、旁支、远支分别从斗宗、斗王、大斗师计算。高于该境界时增加当前修为"
  );
  if (!s.method) yield* method(s, r.round);
  if (s.rank >= 4) yield* art(s, r.round);
}
function* ancient(s, parent) {
  const t = s.year, k = s.rank, b = B(s);
  if (t < -1e4) {
    yield q(
      "prime",
      t === -1e5 ? "斗帝遗藏" : "陀舍古帝传承",
      [
        buff(
          "吸纳远古源气",
          { pass: 10, rate: 22 },
          5,
          { set: { emperorMark: true } },
          "保留一缕源气，冲帝时可炼化"
        ),
        xp(s, "帝丹淬体", 62, 3),
        buff("帝境残魂灌顶", { sense: 3 }, 3),
        buff("遭帝威震伤", { scars: 1 }, 2)
      ],
      parent,
      "远古斗帝尚在，冲帝可直接争夺天地源气"
    );
  } else if (t === -1e4) {
    yield q(
      "last",
      "末帝遗府",
      [
        buff("封印一缕源气", { pass: 6 }, 3, { set: { emperorMark: true } }, "后世可凭印记冲帝"),
        xp(s, "炼化帝炎余烬", 56, 4),
        buff("被洞府禁制重伤", { scars: 1 }, 2)
      ],
      parent,
      "陀舍古帝离去，天地源气耗尽"
    );
  } else if (t === -1600 || t === -1100) {
    yield q(
      "houses",
      "八族争雄",
      [
        s.clan === "萧族" && buff("萧族祖地洗髓", { rate: 26 }, 6, { set: { clanRelic: true } }, "可炼化先祖源气"),
        s.clan && buff("族长赐下族纹", { pass: 10 }, 4),
        b && !S.high(s) && buff("古族契约兽", { armor: 22 }, 4),
        xp(s, "炼化古族精血", 36, 4),
        buff("魂族夺脉", { scars: 1, rate: -10 }, 2),
        xp(s, "进入雷池淬体", 24, 3)
      ],
      parent,
      "远古八族势力鼎盛，按血统筛选"
    );
  } else if (t === -1e3) {
    if (s.clanSafe || s.ownEmpire) return;
    yield q(
      "xuan",
      "萧玄冲帝",
      [
        s.clan === "萧族" && buff("护送族人突围", { ward: 1 }, 4, { set: { clanRelic: true } }, "保住先祖留下的源气"),
        s.clan === "萧族" && buff("血脉被抽离", { rate: -20, scars: 1 }, 4),
        (peak(s) && s.soul === 3 || s.clan === "萧族" && s.clanRelic && str(s) >= 7) && buff(
          s.clanRelic ? "献出祖传源气，保全族脉" : "截断献祭，保全族脉",
          { power: 2, pass: 8 },
          7,
          { set: { clanSafe: true, relicSpent: !!s.clanRelic, clanRelic: false } },
          "改写萧家未来，萧炎改在萧界修炼"
        ),
        xp(s, "吸收帝境残魂", 38, 4),
        buff("古元出手相救", { ward: 1 }, 3),
        die(s, "魂族围杀", 1)
      ],
      parent,
      "萧玄仍在。巅峰圣境与帝境灵魂可截阵，萧族斗宗以上可献出祖传源气"
    );
  } else if (t === -999 && !s.clanSafe) {
    yield q(
      "fall",
      "萧族余脉",
      [buff("古族庇护", { armor: 18 }), xp(s, "继承萧族秘法", 40), buff("魂族追杀", { scars: 1 })],
      parent,
      "萧玄冲帝失败，萧族败退"
    );
  } else if (t === -90) {
    yield q(
      "yaoPast",
      "星陨阁初立",
      [buff("风闲传授身法", { armor: 18 }), xp(s, "药尘赐丹", 35), buff("误食废丹", { rate: -8 })],
      parent,
      "韩枫弑师之前，药尘仍有肉身"
    );
  } else if (t >= -50 && t < -15 && !s.ringTried && (!s.clanSafe || !s.ownEmpire)) {
    const can = !b || s.form, options = [
      can && o(
        "捡到药老的黑戒",
        { next: "ringWake", set: { ringTried: true, ringOwner: true } },
        5,
        "药老归你，改写萧炎的修炼路线"
      ),
      xp(s, "捡到药尊者遗丹", 38, 4, { set: { ringTried: true } }),
      buff("韩枫的兽火残卷", { power: 1 }, 3, { set: { ringTried: true } }),
      b && xp(s, "吞下药鼎残丹", 44, 4, { set: { ringTried: true } }),
      buff("被魂殿震伤", { scars: 1 }, 2, { set: { ringTried: true } })
    ];
    const r = yield q(
      "ringFind",
      t === -50 ? "韩枫弑师" : "骨炎戒下落",
      options,
      parent,
      "韩枫弑师至萧炎出生前。能佩戒的人身或化形魔兽才可能获得黑戒"
    );
    if (r.f.next) yield* ring(s, r.round);
  }
}
function* forked(s, parent) {
  const t = s.year, x = s.ownEmpire || s.clanSafe;
  if (t === -15) {
    yield q(
      "changedBirth",
      "萧炎降生",
      x ? [buff("萧族血脉共鸣", { pass: 8 }), xp(s, "祖祠洗髓", 32), buff("护族大阵认主", { ward: 1 })] : [
        xp(s, "炼化萧家贺礼灵药", 28),
        buff("留下护身玉简", { pass: 7 }, 3, { set: { birthFavor: true } }, "萧炎长大后可回赠灵丹"),
        buff("炼化温魂药液", { rate: 18 })
      ],
      parent,
      "萧炎刚刚出生，尚未开始修炼"
    );
  } else if (t === -4 || t === 0 || t === 3) {
    let own = x ? [buff("萧族族纹共鸣", { pass: 9 }), xp(s, "萧界血池淬体", 44), buff("古族护道", { ward: 1 })] : [
      xp(s, "指点萧炎，参悟斗技", 28),
      !s.yanFriend ? buff(
        "传授萧炎斗技",
        { pass: 7 },
        3,
        { set: { yanFriend: true } },
        "萧炎成为挚友，开启合击"
      ) : buff("与萧炎共创斗技", { power: 1 }, 3),
      buff("炼化异兽精血", { rate: 18 }),
      s.birthFavor && xp(s, "萧炎回赠灵丹", 40, 5, { set: { birthFavor: false } })
    ];
    if (s.enmity) own = own.filter((a) => a && !/传授萧炎|指点萧炎|回赠/.test(a.label));
    own.push(grievance(s, x ? "私夺帝裔族纹" : "独占萧家灵药"));
    const clash = yield q(
      "changedYouth",
      x ? "萧族帝裔" : "萧炎修炼",
      own,
      parent,
      "萧炎修为未倒退，取消退婚押注与原拜师线"
    );
    yield* rival(s, clash.round, !!clash.f.feud);
  } else if ([5, 9, 14, 16, 19].includes(t)) {
    const clash = yield q(
      "changedClash",
      x ? "魂族夺玉" : "魂殿追戒",
      [
        xp(s, x ? "夺回萧族秘藏" : "炼化护法残魂", 35),
        buff(x ? "萧族大阵护身" : "药老灵魂护体", { ward: 1 }),
        buff("重伤脱身", { scars: 1 }),
        s.yanFriend && buff("萧炎联手御敌", { power: 2 }),
        grievance(s, "争夺萧家秘藏")
      ],
      parent,
      "世界线已改变，原时点的萧炎专属剧情停用"
    );
    yield* rival(s, clash.round, !!clash.f.feud);
  } else if (t === 21) {
    yield q(
      "changedGate",
      x ? "萧界守玉" : "古帝择主",
      [
        x && buff("守住古玉", { ward: 1 }, 5, { set: { jadeHeld: true } }),
        s.rank >= 7 && buff("获得古帝认可", { pass: 12 }, 5, { set: { emperorMark: true } }, "源气盘增加古帝传承"),
        xp(s, "炼化古帝余火", 45),
        buff("空间乱流重伤", { scars: 1 })
      ],
      parent,
      "原本的古帝传承已改写"
    );
  } else if (t === 22) {
    yield q(
      "changedEnd",
      x ? "八族决战" : "帝路争夺",
      [
        buff("守住位面裂缝", { pass: 10 }, 3, { set: { emperorMark: true } }, "从裂缝获得一缕源气"),
        xp(s, "炼化魂族精血", 42),
        die(s, "魂族反扑", 1),
        s.yanFriend && buff("与萧炎合击", { ward: 2 }, 4)
      ],
      parent,
      "缺少原著的成帝条件，不结算原双帝之战或萧炎帝血"
    );
  }
}
var bonded = (s) => s.yanFriend && !s.enmity && !s.yanDead && !s.hall;
var canDuel = (s) => s.year === 22 && s.emperor && !s.upper && s.oath && bonded(s) && s.flags.includes("源气") && H.canon(s) && !s.warResolved;
var canFlank = (s) => s.year === 22 && peak(s) && s.soul === 3 && bonded(s) && s.arrayKey && H.canon(s);

// src/story/alchemy.js
var marks = {
  丹心: { sense: 2 },
  余烬: { rate: 7 },
  兽魂: { armor: 9 },
  道心: { pass: 4 },
  故人: { ward: 1 },
  商印: { silver: 30 }
};
var lines36 = [
  "萧炎陨落",
  "古玉封存",
  "萧族存续",
  "药老易主",
  "云岚长存",
  "纳兰胜约",
  "化干戈为玉帛",
  "双帝并肩",
  "魂帝统治",
  "雏丹易主",
  "蛇族新盟",
  "龙凰降世"
];
var fireInfo = {
  青莲地心火: "沙漠寻火 · 莲座护持后续炼化",
  陨落心炎: "天焚炼气塔／岩浆幼火 · 每次修行额外获得本境4%修为",
  骨灵冷火: "药尘传承 · 炼药考核加权",
  海心焰: "清算韩枫 · 护持交易行船",
  三千焱炎火: "丹会星域 · 免死两次",
  九龙雷罡火: "焚炎谷 · 丹雷淬体加权",
  生灵之焱: "药园 · 低阶限龄延后八年，免死两次",
  金帝焚天炎: "古族 · 破境加成",
  净莲妖火: "妖火空间 · 净化已有暗伤",
  虚无吞炎: "远古与魂族机缘 · 每次修行额外获得本境6%修为"
};
function availableFire(s, n) {
  if (n === "青莲地心火" && s.desert?.owner && s.desert.owner !== "散落") return false;
  if (!H.canon(s)) return true;
  const y = s.year;
  if (n === "青莲地心火") return y <= 2;
  if (n === "陨落心炎") return y <= 5 || y === 10;
  if (n === "三千焱炎火") return y <= 13;
  if (n === "净莲妖火") return y <= 19;
  if (n === "骨灵冷火") return y < -90 || s.disciple;
  return true;
}
function* mergeLotus(s, parent) {
  const n = s.fires.length;
  if (n < 2 || s.lotus >= n) return;
  const name = [
    "",
    "",
    s.year >= 3 && H.canon(s) ? "佛怒火莲" : "异火莲台",
    "毁灭火莲·三火归一",
    "四色火莲",
    "五色火莲"
  ][n];
  const w = Math.max(2, 6 + s.soul + Math.floor(s.pill / 3) - n);
  yield q(
    "merge",
    "异火融合",
    [
      skill(
        name,
        { power: s.lotus ? 1 : n + 1, pass: s.lotus ? 1 : 4 },
        w,
        { set: { lotus: n } },
        "保留旧招，领悟更高阶火莲"
      ),
      xp(s, "收拢余焰，暂缓融合", 38, 2),
      buff("灵魂震荡，来日再试", { armor: -6 }, Math.max(1, n - s.soul))
    ],
    parent,
    "灵魂境界与丹术可提高融合机会，失败后可再试"
  );
}
var materials = (s) => [
  s.fires.length >= 3 || s.borrowFire,
  s.loot.includes("七阶天毒蝎龙兽魔核"),
  s.loot.includes("菩提化体涎")
];
function* toxic(s, parent) {
  const [flame, core, dew] = materials(s);
  if (learnt(s, "毒丹凝成")) return;
  const ally = s.disciple || bonded(s) || s.pill >= 6 || s.bonds.小医仙 >= 30;
  if (flame && core && dew) {
    const act = yield qChoice(
      "antidote",
      "毒丹之法",
      [
        o("开炉凝丹", { next: "cure" }, 1, "失手将受伤，可能身亡"),
        buff("温养经脉，择日再试", { armor: 3 })
      ],
      parent
    );
    if (act.f.next)
      yield q(
        "cure",
        "凝聚毒丹",
        [
          skill("毒丹凝成", { rate: 30, armor: 12 }, ally ? 9 : 5),
          buff("凝丹失败，封存材料", { armor: -15 }),
          die(s, "毒力反噬")
        ],
        act.round,
        "三火、魔核与菩提化体涎齐备。好友或丹术可助力"
      );
    return;
  }
  const offers = [
    !flame && o("请人借火", { next: 1 }, 1, "三火之力，师承与挚友可助力"),
    !core && o("深入落神涧", { next: 2 }, 1, "追寻天毒蝎龙兽"),
    !dew && o("赴黑角域拍卖会", { next: 3 }, 1, "寻找菩提化体涎"),
    buff("暂封毒体，保留进度", { armor: 2 }),
    s.silver >= 30 && (!dew || !core) && o(
      "商会代购",
      { loot: !dew ? "菩提化体涎" : "七阶天毒蝎龙兽魔核", d: { silver: -30 } },
      1,
      "直接补足一份材料"
    )
  ];
  const a = yield qChoice(
    "antidote",
    "寻访毒丹材料",
    offers,
    parent,
    "每三次修行可再访，已有材料计入进度"
  );
  const k = a.f.next;
  if (!k) return;
  const name = ["", "三火之约", "七阶天毒蝎龙兽魔核", "菩提化体涎"][k];
  yield q(
    "material",
    "毒丹机缘",
    [
      o(
        "取得" + name,
        k === 1 ? { set: { borrowFire: true } } : { loot: name },
        ally || s.fires.length >= 2 || s.herbMap ? 9 : 5,
        "材料入手"
      ),
      buff("空手而归，记下路径", { sense: 1 }, 2)
    ],
    a.round
  );
}

// src/story/milestones.js
function* elite(s, parent) {
  if (s.rank === 1 && !s.method) yield* method(s, parent);
  else if (s.rank === 1 && s.disciple && s.mantra) {
    if (s.element === "火中带木" && s.sense >= 2 && !s.pill)
      yield q(
        "alchemy",
        "药老炼药术",
        [
          buff("一品炼药师", { pill: 1 }, 3),
          buff("二品炼药师", { pill: 2 }, 2),
          xp(s, "炸鼎，改修斗气", 20)
        ],
        parent,
        "药老亲授焚诀，火中带木、感知至少2"
      );
    yield* fire(s, parent);
  }
  if (s.dead) return;
  if (s.rank === 2 && s.lineage >= 2) {
    const pick = yield q(
      "treasury",
      "族库传承",
      [
        xp(s, "先祖斗气灌顶", 60, 4),
        buff("长老护法", { pass: 8 }, 3),
        o("族库秘宝", { next: "treasure" }, 4, "抽取本阶宝物"),
        buff("血脉护印", { ward: 1 }, 2)
      ],
      parent,
      "长老亲传或少族长，斗师后入族库"
    );
    if (pick.f.next) yield* treasure(s, pick.round);
  }
  if (s.rank === 2 || s.rank === 4 || s.rank === 7 || s.rank === 11) yield* art(s, parent);
  if ([3, 7, 11].includes(s.rank)) yield* soul(s, parent);
  if ([2, 3, 4, 5, 6, 7, 8, 11].includes(s.rank)) yield* pill(s, parent);
  if (s.rank === 3 && flag(s, "外院")) {
    const p = yield q(
      "inner",
      "内院选拔赛",
      [
        xp(s, "落选，闭关苦修", 16, 2),
        buff("进入前五十", { rate: 15 }, 4, { add: "内院" }, "开放火能猎捕赛"),
        buff("进入前五", { pass: 9 }, 2, { add: "内院" }, "开放火能猎捕赛")
      ],
      parent,
      "外院且达到大斗师"
    );
    if (flag(s, "内院")) {
      const h = yield q(
        "hunt",
        "火能猎捕赛",
        [
          xp(s, "反抢老生火能", 38),
          xp(s, "保住火能", 18),
          buff("火能被抢光", { rate: -8 }),
          buff("抢到黑白双煞队的火能", { rate: 18 })
        ],
        p.round,
        "内院前五十"
      );
      yield q(
        "tower",
        "天焚炼气塔",
        [
          buff("心火淬体", { rate: 20 }),
          buff("火毒入体", { armor: -10 }),
          xp(s, "潜入下一层", 30),
          xp(s, "炼化心火", 22)
        ],
        h.round,
        "入内院后修炼"
      );
    }
  }
  if (s.rank === 4 && flag(s, "内院")) {
    const k = yield q(
      "contest",
      "强榜大赛",
      [
        xp(s, "止步前五十", 12),
        xp(s, "第十一名", 22),
        buff("强榜前十", { power: 1 }, 3, { add: "强榜前十" }, "加抽心炎锻体"),
        buff("强榜第一", { rate: 22 }, 1, { add: "强榜前十" }, "加抽心炎锻体")
      ],
      parent,
      "已进内院且达到斗灵"
    );
    if (flag(s, "强榜前十"))
      yield q(
        "heart",
        "本源心炎锻体",
        [xp(s, "淬体成功", 42, 3), buff("心火反噬", { rate: -12 }), buff("经脉扩张", { pass: 12 })],
        k.round,
        "强榜前十"
      );
  }
  if (s.rank === 3 && s.body === "厄难毒体") {
    const p = yield q(
      "poison",
      "厄难毒体爆发",
      [
        buff("封印毒体", { rate: -15 }, 2),
        xp(s, "以毒攻毒", 40, 3, { set: { poisonQuest: true } }, "强行吞毒进阶，开启毒修线"),
        buff("压制毒性，寻毒丹之法", { pass: 4 }, 3, { set: { poisonQuest: true } }, "高阶可借外力凝丹"),
        die(s, "毒体失控")
      ],
      parent,
      "厄难毒体达到大斗师"
    );
  }
  if (s.rank === 5 && s.body === "厄难毒体" && !s.poisonMid) {
    yield q(
      "poisonSect",
      "出云毒宗",
      [
        buff(
          "接掌出云万蝎门，吞噬万毒",
          { rate: 28, power: 1 },
          4,
          { set: { poisonMid: true, poisonQuest: true } },
          "毒功大成，名震西北"
        ),
        s.friend === "小医仙" && buff(
          "与小医仙同参毒经",
          { sense: 2, pass: 5 },
          4,
          { set: { poisonMid: true, poisonQuest: true } },
          "双毒体共鸣，凝丹把握大增"
        ),
        xp(s, "闯入毒瘴深渊淬体", 36, 3, { set: { poisonMid: true } }),
        buff("毒气反噬心脉", { scars: 1 }, 2, { set: { poisonMid: true } })
      ],
      parent,
      "厄难毒体晋升斗王，前往出云帝国历练"
    );
  }
  if (s.rank >= 7 && s.body === "厄难毒体") yield* toxic(s, parent);
  if (s.dead) return;
  if (s.rank === 6 && snake(s)) {
    const t = yield q(
      "snakeFire",
      "蛇魂进化",
      [
        xp(s, "吞服蛇髓", 28),
        buff("伴生魂强化", { power: 1 }),
        o(s.fires.length ? "本命异火淬体" : "借异火淬体", { next: "molt" }, 4, "转蛇魂蜕变")
      ],
      parent,
      "蛇人族斗皇起"
    );
    if (t.f.next)
      yield q(
        "molt",
        "蛇魂蜕变",
        [
          skill("七彩吞天蟒", { power: 2, rate: 30 }, 3),
          buff("进化失败", { rate: -18 }),
          die(s, "异火焚身")
        ],
        t.round,
        "已得到异火淬体机会"
      );
  }
  if (s.dead) return;
  if ([2, 5, 8].includes(s.rank) && s.element.includes("火") && (!s.fires.length || s.mantra) && s.fires.length < 5) {
    const h = yield q(
      "fireClue",
      "火种机缘",
      [
        o("异火现世", { next: "fire" }, 5, "加抽异火种类"),
        buff("炼化兽火", { rate: 14 }, 2),
        xp(s, "吸收一缕子火", 26, 2)
      ],
      parent,
      "火属性，可容纳新火种"
    );
    if (h.f.next) yield* fire(s, h.round);
  }
}
function finish(label, w = 1, ending = label, extra = {}) {
  return o(label, { finish: ending, ...extra }, w);
}
var pathEnding = (s) => s.path === "丹坊" && s.pill < 4 ? "开设连城药行" : J.paths[s.path].end;
function settlements(s) {
  const b = B(s), k = s.rank;
  return [
    s.renown36 >= 3 && finish(s.rebel36 ? "弃暗投明，万魂归乡" : vocations[s.vocation][4], 9),
    s.cloudMaster && finish("云岚中兴", 8),
    learnt(s, "毒丹凝成") && finish(s.bonds.小医仙 ? "双毒并世" : "万毒之尊", 8),
    s.path && s.pathRank >= 2 && str(s) >= (J.paths[s.path].levels ? 9 : B(s) ? 6 : 5) && finish(pathEnding(s), s.pathRank >= 3 ? 12 : 7),
    s.path && s.owned && s.pathRank < 2 && finish(J.paths[s.path].retire, 4),
    finish(b ? "回归祖地" : "归隐潜修", 2, (b ? "回归祖地，" : "归隐潜修，") + "止步" + realm(s)),
    b && k < 6 && finish(S.noble(s) ? "回族潜修，传承血脉" : "独居深山，繁衍族群", 3),
    !b && k < 4 && finish("回乡传授斗气", 2),
    k >= (b ? 6 : 4) && finish(b ? "开辟兽域" : "开山立宗", 3, b ? "开辟兽域，成为一方兽王" : "开山立宗，成为一宗之主"),
    s.clan && !S.broken(s) && (S.oldClan(s) ? sacred(s) : k >= 5) && finish("接掌家族", 2, "接掌" + s.clan + "，守护族人"),
    s.pill >= 4 && finish("开设丹堂", 3, cn[s.pill] + "品炼药师，开设丹堂"),
    s.disciple && k >= 5 && finish("重建药尊者一脉", 3),
    s.friend && k >= 3 && finish("与挚友共掌宗门", 3, "与" + s.friend + "共掌宗门"),
    s.heir36 && finish("弟子归来，桃李满天下", 9),
    s.successor && finish(/幼兽|子嗣/.test(s.protege) ? "传位后裔，归隐祖地" : "传功弟子，退隐山林", 6),
    s.lover && finish("与道侣归隐", 4, "与" + s.lover + "归隐"),
    s.yanFriend && s.year >= 23 && H.yan(s) && finish("留守炎盟", 3, "留守炎盟，坐镇加玛"),
    s.bloodAwake && k >= 8 && finish("接掌萧族长老席", 2),
    flag(s, "内院") && k >= 8 && finish("执掌迦南内院", 2),
    b && !S.noble(s) && k >= 7 && finish("登上兽王之位", 2, "统领" + s.family + "，晋为兽王"),
    s.order === "魂帝统治" && s.hall && finish("执掌魂殿", 6),
    s.coalition && s.order && s.order !== "魂帝统治" && finish("接掌中州联军", 5),
    s.yanDead && s.jade === "自持" && s.gate === "封闭" && finish("世代镇守古玉", 5),
    s.ringVengeance && finish("继任星陨阁阁主", 3),
    s.origin === "乌坦城" && k < 4 && finish("坐镇乌坦城坊市", 2),
    k < 4 && (b ? s.path === "兽群" : !S.oldClan(s) && s.path !== "佣兵团") && finish(b ? "脱离兽群独居" : "加入佣兵团", 2)
  ].filter(Boolean);
}
function* parting(s, parent, why, allow = true) {
  const set = settlements(s);
  const w = set.reduce((x, y) => x + y.w, 0);
  if (allow)
    set.unshift(
      buff(
        "闭关再战",
        { pass: 3 },
        Math.ceil(w * (s.fails > 3 ? 0.6 : 2.5)),
        { set: { fails: 0 } },
        "重新冲关"
      )
    );
  yield qChoice(
    "legacy",
    B(s) ? "兽王归宿" : "修炼去向",
    set,
    parent,
    why + "。归宿由你选择，归隐表示结束本次冒险，当前年龄不是死亡年龄。"
  );
}

// src/story/trials.js
function* ordeal(s, parent) {
  const high = s.rank >= (B(s) ? 6 : 7);
  if (s.fails < 2 && !high) return;
  const k = s.rank, opts = [
    s.owned && buff(
      "舍弃" + s.owned + "换灵药",
      { pass: 4, ward: 1 },
      3,
      { set: { owned: "" } },
      "失去原有供奉，可重新争夺"
    ),
    s.pathRank >= 2 && s.standing >= 4 && buff("动用门下供奉", { pass: 5 }, 3, { renown: -4 }, "消耗四点声望"),
    buff("重塑经脉", { pass: 4 }, 5),
    buff("根基受损", { scars: 1, rate: -7 }, 4),
    !flag(s, "破境丹") && o("求得破境丹", { add: "破境丹" }, 3, "下次冲关加15点，失败保留八成修为"),
    s.scars > 0 && buff("灵药疗伤", { scars: -1 }, 3),
    s.successor && buff(s.protege + "护法", { ward: 1 }, 4),
    s.friend && buff(s.friend + "护法", { ward: 1 }, 3),
    s.lover && buff("道侣渡气", { rate: 18 }, 3),
    o("另择出路", { next: "legacy" }, s.fails >= 4 ? 10 : high ? 5 : 3, "转归宿盘"),
    k >= 3 && die(s, "心魔反噬", s.fails >= 4 ? 4 : high ? 2 : 1),
    high && finish(
      B(s) ? {
        太虚古龙: "开辟虚空龙岛",
        天妖凰: "执掌妖凰祖地",
        九幽地冥蟒: "潜修九幽黄泉",
        七彩吞天蟒: "重开吞天蟒祖地"
      }[s.species] || "独占一域，开辟洞府" : s.pill >= 5 ? "封鼎收徒，传承丹术" : s.clan && !S.broken(s) ? S.oldClan(s) && k < 9 ? "分脉授徒" : "退居族老，传承族学" : s.lover ? "与道侣共建洞府" : s.fires.length ? "以异火开辟炼火宗" : "经脉受损，开宗授徒",
      s.fails >= 2 ? 4 : 2
    )
  ];
  const d = yield q(
    "setback",
    "破境反噬",
    opts,
    parent,
    high ? "高阶冲关失败，可能根基受损或退出修炼" : "同阶连续冲关失败，暗伤降低成功率，护法可救命"
  );
  if (d.f.next) yield* parting(s, d.round, "破境受挫，可开宗或闭关再战");
}

// src/story/upper.js
function* upperStory(s, parent) {
  const known = H.yan(s) && s.year >= 48 && !s.enmity;
  const step = yield q(
    "convert",
    "灵力同化",
    [
      o(
        "至尊海成形",
        { set: { upper: true, upperRank: 1, exp: 850, north: "斗气化为灵力，至尊海成形" } },
        3,
        "至尊，初始灵力850"
      ),
      o(
        "斗气转灵力",
        { set: { upper: true, upperRank: 0, exp: 600, north: "初入大千，斗气转化为灵力" } },
        5,
        "初始灵力600"
      ),
      known && s.yanFriend && s.sealResult && o(
        "炎帝接引",
        { set: { upper: true, upperRank: 2, exp: 5500, north: "炎帝在无尽火域为你重塑至尊海" } },
        6,
        "进入无尽火域，下位地至尊起步"
      ),
      s.lover && s.together && o(
        "道侣合力开海",
        { set: { upper: true, upperRank: 1, exp: 2e3, north: "道侣合力化去斗气，至尊海稳固" } },
        4,
        "至尊，初始灵力2000"
      ),
      finish("同化失败，返回下界", 1)
    ],
    parent,
    "突破斗帝并选择破界，原有能力影响同化与突破"
  );
  if (s.ended) return;
  const vein = yield q(
    "vein",
    "大千灵脉",
    [
      skill("地级灵脉", { rate: 18 }, 5, { set: { vein: 1, north: "灵脉初醒，至尊海吸收灵力加快" } }),
      skill("天级灵脉", { pass: 7 }, 3, { set: { vein: 2, north: "天脉觉醒，灵力冲关更稳" } }),
      skill("神脉", { sense: 2, pass: 9 }, 1, { set: { vein: 3, north: "神脉现世，开放原始法身传承" } }),
      B(s) && skill("神兽祖脉", { power: 2 }, 5, { set: { vein: 2, north: "兽血蜕变，神兽一族接引" } })
    ],
    step.round,
    "斗气转化后重新测脉，神脉可争原始法身"
  );
  const join = (n, d, w, north) => buff(n, d, w, { set: { house: n, north } }, "开放专属机缘");
  const school = yield qChoice(
    "greatHouse",
    "选择大千势力",
    [
      join("大千宫", { power: 1 }, 4, "大千宫发出诛魔令，战功可兑换神通"),
      join("浮屠古族", { armor: 22 }, s.vein >= 2 ? 5 : 1, "浮屠塔开启，族中传授灵阵"),
      join("太灵古族", { pass: 7 }, 3, "太灵古阵开启，族人争夺灵脉"),
      join("自立宗门", { ward: 1 }, s.pathRank >= 2 ? 6 : 3, "你开辟一座大陆，麾下修士争夺灵矿"),
      s.year >= 37 && join("武境", { power: 2 }, 3, "武境镇守边域，征召下位面飞升者"),
      known && join(
        "无尽火域",
        { rate: 25 },
        s.pill || s.fires.length ? 6 : 2,
        "炎帝统辖火域，药师争夺炼丹传承"
      ),
      B(s) && join("神兽之原", { power: 1, armor: 14 }, 5, "神兽之原开启，远古精血重现"),
      s.order === "魂帝统治" && join("下位面遗族", { pass: 9 }, 5, "旧部逃入大千，散落的族人向你求援")
    ],
    vein.round,
    "势力影响法身、修炼去向、功勋与终局。炎帝未出现时没有无尽火域"
  );
  let last = school.round;
  for (let i = 0; !s.ended && s.upperRank < 7; i++) {
    const k = s.upperRank, near = need(s), high = k >= 4;
    if (k >= 1 && !s.avatar) {
      const body = (name, d, w = 2) => skill(
        name,
        d,
        w,
        { set: { avatar: name, north: name + "凝成，法身可抵御域外邪气" } },
        "开放法身修炼"
      );
      const a = yield q(
        "avatar",
        "至尊法身",
        [
          body("大日不灭身", { power: 2, pass: 5 }),
          body("九幽炎雀身", { armor: 24 }),
          body("天雷体", { rate: 16, pass: 4 }),
          s.house === "浮屠古族" && body("大浮屠法身", { ward: 1, pass: 6 }, 6),
          s.vein === 3 && body("太灵圣体", { power: 2, pass: 8 }, 5),
          s.fires.length > 0 && body("大炎魔法身", { power: 2, rate: 16 }, 5)
        ],
        last,
        "至尊以上凝聚法身，神脉、族属与异火分别开放传承"
      );
      last = a.round;
    }
    const expedition2 = k >= 2 && s.frontier !== k;
    if (expedition2) {
      const award = (n, points, w, north) => o(n, { merit: points, set: { frontier: k, north } }, w);
      const x = yield q(
        "border",
        "域外战场",
        [
          award("收复下位面", 1e3, 4, "位面通道重开，失地重归大千"),
          award("驰援诛魔师", 500, 4, "诛魔师脱困，战功记入大千宫"),
          s.house === "大千宫" && award("完成诛魔令", 2e3, 6, "大千宫核验诛魔令，开放宝库"),
          k >= 4 && award("击退幽魔帝", 3e3, s.power >= 5 ? 5 : 2, "魔帝退去，大千宫送来战功"),
          buff("邪气侵体", { scars: 1 }, 3, {
            set: { frontier: k, north: "域外邪气侵入灵脉，冲关受阻" }
          }),
          s.house === "自立宗门" && buff("宗门护界", { ward: 1 }, 5, {
            set: { frontier: k, north: "门人镇守裂缝，保下宗门祖地" }
          })
        ],
        last,
        "地至尊起，每个境界仅结算一次战功"
      );
      last = x.round;
      if (s.merit >= 500) {
        const exchange = (n, price, d) => s.merit >= price && !learnt(s, n) && skill(n, d, 3, { merit: -price, set: { north: "大千宫以战功授予" + n } });
        const m = yield q(
          "greatStore",
          "诛魔点兑换",
          [
            o(
              "保留战功",
              { set: { north: "战功存入大千宫，留待下次兑换" }, upperGain: Math.round(near * 0.12) },
              3
            ),
            o(
              "至尊灵液",
              { merit: -500, upperGain: Math.round(near * 0.45), set: { north: "至尊灵液注入至尊海" } },
              3
            ),
            exchange("金刚破灵浆", 1e3, { power: 1, pass: 4 }),
            exchange("一气化三清", 3e3, { power: 3, pass: 7 }),
            exchange("八部浮屠", 3e3, { armor: 30, ward: 1 }),
            exchange("不朽金身", 2e3, { pass: 8, armor: 16 }),
            exchange("大千宫诛魔王印", 5e3, { ward: 2, pass: 10 })
          ],
          last,
          "当前诛魔点" + s.merit + "。花费从余额扣除，已得秘术不再出现"
        );
        last = m.round;
      }
    }
    const time = [1, 3, 8, 15, 25, 45, 80][k];
    const u = (n, p, north, w = 2, d) => {
      const value = Math.round(near * p * (1 + Math.min(35, s.rate / 12) / 100) / 100);
      return o(
        n + "，灵力＋" + value,
        { upperGain: value, upperTime: time, set: { north }, ...d ? { d } : {} },
        w
      );
    };
    const own = {
      大千宫: "诛魔台淬体",
      自立宗门: "开辟灵脉",
      浮屠古族: "浮屠塔灌顶",
      太灵古族: "太灵古阵淬灵",
      神兽之原: "祖血洗髓",
      无尽火域: "火域炼丹",
      武境: "祖符洗礼",
      下位面遗族: "重聚帝族血脉"
    }[s.house];
    const luck = yield q(
      "greatLuck",
      ["灵力淬体", "至尊秘境", "上古天宫", "西天战场", "天尊灵劫", "天尊遗迹", "圣品之争"][k],
      [
        u("炼化至尊灵液", 62, "至尊灵液汇入灵脉，修为攀升"),
        u("闭关潜修", 82, "大千灵力逐渐融入帝躯", 3),
        u(own, 105, s.house + "传承生效，灵力境界提升", 4),
        s.fires.length && u(s.fires.includes("帝炎") ? "帝炎化灵" : "异火化灵", 126, "异火适应大千灵力，火域扩张", 3, {
          power: 1
        }),
        B(s) && s.house === "神兽之原" && u(
          s.sex === "雌" ? "神兽祖池孕灵蜕变" : "登临神兽霸主榜",
          130,
          s.sex === "雌" ? "神兽之原凤栖龙巢共鸣，血脉返祖" : "横扫神兽之原天骄，威震大千",
          4,
          { power: 2 }
        ),
        s.together && u("道侣合修", 118, "两座至尊海共鸣，灵力相生", 3, { pass: 3 }),
        s.avatar && u("淬炼至尊法身", 105, s.avatar + "突破瓶颈，至尊海扩张", 3, { armor: 8 }),
        k >= 3 && u("大千楼拍卖竞宝", 112, "拍得上古圣物，至尊海暴涨", 2, { sense: 1 }),
        high && s.merit >= 2e3 && u("大千宫灌顶", 133, "以战功获准进入大千宫祖地", 4, { pass: 4 }),
        k > 2 && buff("灵劫重创", { scars: 1 }, 2, {
          upperTime: time,
          set: { north: "灵劫损伤至尊海，冲关难度上升" }
        })
      ],
      last,
      "修炼耗时" + time + "年，受下界功法、势力与法身影响"
    );
    last = luck.round;
    if (s.exp < near) {
      const gap = near - s.exp, m = yield q(
        "greatSupply",
        "灵力瓶颈",
        [
          o(
            "闭关补足灵力",
            { upperGain: gap, upperTime: time, set: { north: "灵力圆满，准备冲击下一境界" } },
            6
          ),
          o(
            "燃烧灵脉",
            { upperGain: gap, d: { scars: 1 }, set: { north: "灵力补足，灵脉留下暗伤" } },
            2
          ),
          s.merit >= 500 && o(
            "换取灵液",
            { upperGain: gap, merit: -500, set: { north: "灵液补足缺口，免去闭关" } },
            5
          ),
          finish("坐镇一方大陆", 1, "止步" + realm(s) + "，坐镇一方大陆")
        ],
        last,
        "还差" + gap + "灵力，战功可抵消闭关耗时"
      );
      last = m.round;
      if (s.ended) return;
    }
    const boost = Math.min(
      16,
      Math.floor(s.pass / 7) + s.vein * 2 + (s.avatar ? 2 : 0) + Math.min(4, Math.floor(s.merit / 1e3))
    );
    const chance2 = clamp(
      [88, 80, 72, 65, 56, 45, 30][k] + boost - 3 * s.scars + 5 * (s.greatFails || 0),
      12,
      97
    );
    const ok = o(
      "晋升" + H.realms[k + 1],
      { upperUp: true, set: { greatFails: 0, north: "突破" + H.realms[k + 1] + "，新的传承开启" } },
      chance2
    );
    const no = 100 - chance2, again = s.greatFails ? 0 : Math.floor(no * 0.58);
    const up = yield q(
      "greatUp",
      "突破" + H.realms[k + 1],
      [
        ok,
        again && o(
          "散功重修",
          {
            set: {
              exp: Math.floor(near * 0.38),
              greatFails: 1,
              north: "灵力跌落，保留所属势力与战功"
            }
          },
          again,
          "保留38%灵力，本境界可再冲关一次"
        ),
        finish(
          s.house === "自立宗门" ? "开宗传道" : "镇守" + s.house,
          no - again,
          realm(s) + "，" + (s.house === "自立宗门" ? "开宗立派" : "镇守" + s.house)
        )
      ],
      last,
      "灵脉、法身、功勋、下界根基和暗伤共同决定，突破率" + chance2 + "%"
    );
    last = up.round;
  }
  if (s.ended) return;
  const battle2 = yield q(
    "greatWar",
    "大千盟约",
    [
      o("守住位面裂缝", { set: { north: "域外邪族退去，苍穹榜现世" }, next: "board" }, 5, "开放苍穹榜"),
      known && o(
        "与炎帝武祖并肩",
        { set: { north: "三方联手护界，苍穹榜显现" }, next: "board" },
        5,
        "开放苍穹榜"
      ),
      s.merit >= 3e3 && o(
        "统领诛魔军",
        { set: { north: "诛魔军守住边界，万族共鸣" }, next: "board" },
        5,
        "战功提高留名权重"
      ),
      finish("执掌大千宫", 3),
      die(s, "守界陨落", 1)
    ],
    last,
    "圣品天至尊，战功与炎帝去向改变守界选项"
  );
  if (!s.ended && battle2.f.next)
    yield q(
      "board",
      "苍穹榜留名",
      [
        finish("留下姓氏", 4, "苍穹榜留姓，半步主宰"),
        finish("留下完整真名", s.merit >= 3e3 ? 3 : 1, "苍穹榜留名，踏入主宰境"),
        finish("止步圣品天至尊", 6)
      ],
      battle2.round,
      "守界成功才可留名"
    );
  else if (!s.ended)
    yield q(
      "greatRetire",
      "守界重伤",
      [finish("返回斗气大陆"), finish("留守大千世界")],
      battle2.round,
      "消耗免死保住性命"
    );
}

// src/story/emperor.js
function* afterThrone(s, parent) {
  if (s.year === 21 && s.oath && bonded(s) && H.canon(s)) yield* imperialWar(s, parent);
  if (s.clan === "萧族" && s.year < -15) {
    const a = yield q(
      "firstEmperor",
      "萧族帝统",
      [
        buff(
          "重燃萧族血脉",
          { pass: 18 },
          4,
          { set: { clanSafe: true } },
          "萧族保全，跳过血脉枯竭与退婚线"
        ),
        buff(
          "开辟萧族帝界",
          { ward: 2 },
          4,
          { set: { clanSafe: true, jadeHeld: true } },
          "魂族无法集齐古玉"
        )
      ],
      parent,
      "萧炎出生前萧族先出新帝，改写原定主线"
    );
    const watch = yield q(
      "watch",
      "萧族新纪元",
      [
        o("闭关至萧炎出生", { jump: -15, set: { watchClan: true } }, 6, "改抽萧族帝裔与古玉之争"),
        finish("坐镇萧界，万世传承", 2),
        o("破界飞升", { next: "convert" }, 2, "进入大千世界")
      ],
      a.round,
      "帝血已复苏，族中不再需要萧玄献祭"
    );
    if (s.ended) return;
    if (watch.f.next) {
      yield* upperStory(s, watch.round);
      return;
    }
    yield q(
      "heir",
      "萧炎帝裔血脉",
      [
        buff("神品血脉", { ward: 2 }, 5, { set: { heir: true } }, "萧炎有资格守护古玉"),
        buff("八品血脉", { power: 1 }, 3, { set: { heir: false } }, "由你亲守古玉")
      ],
      watch.round,
      "萧炎在未衰败的萧界出生"
    );
    yield q(
      "jadeEra",
      "古玉之争",
      [
        o(
          "亲守萧族古玉",
          { jump: 21, set: { jadeHeld: true }, d: { ward: 1 } },
          3,
          "魂天帝无法开启古帝洞府"
        ),
        s.heir && o("萧炎守住古玉", { jump: 21, set: { jadeHeld: true }, d: { power: 2 } }, 6, "萧炎保住帝玉"),
        o(
          "联手古元封锁洞府",
          { jump: 21, set: { jadeHeld: false }, d: { armor: 20 } },
          3,
          "魂族夺丹失败"
        )
      ],
      watch.round,
      "萧界兴盛，双帝决战不再按原著发生"
    );
  }
  if (s.mantra && s.fires.length >= 2) {
    yield q(
      "imperialFlame",
      "万火归一",
      [
        buff("凝成帝炎", { power: 3, pass: 10 }, s.fires.length, { fire: "帝炎" }, "飞升后可传承帝炎"),
        buff("保留异火本源", { ward: 2 }, 4),
        buff("融火反噬", { scars: 1 }, 2)
      ],
      parent,
      "斗帝、焚诀与多种异火，帝境专属融合"
    );
  }
  const d = yield qChoice(
    "throne",
    "斗帝去向",
    [
      o("飞升大千世界", { next: "convert" }, 6, "转灵力同化"),
      s.sealResult && s.year === 22 && o(
        "与萧炎共开位面通道",
        { jump: 48, set: { travelYan: true }, next: "convert" },
        7,
        "相约破界，开放炎帝接引"
      ),
      s.coKill && finish("与萧炎并立双帝，重建中州", 5),
      finish("开创斗帝家族", 2),
      finish(B(s) ? "统御万兽" : "创立帝宗", 2),
      finish("镇守斗气大陆", 2),
      s.lover && o("携道侣飞升", { next: "convert", set: { together: true }, d: { pass: 4 } }, 4, "开放双人同化"),
      s.clan === "萧族" && finish("执掌萧族帝界", 3)
    ],
    parent,
    "成帝后可开宗、留守或飞升"
  );
  if (d.f.next) yield* upperStory(s, d.round);
}
function* emperor(s, parent) {
  if (peak(s) && s.year < -90 && H.canon(s) && s.clan !== "萧族" && !s.hermit) {
    yield* ancientReturn(s, parent);
    if (s.ended) return;
  }
  const ancient2 = s.year < -1e4, open = s.year >= 37 && (H.yan(s) || s.passage);
  const keys2 = [o("放弃冲帝", { next: "legacy" }, 2, "按已得传承决定归宿")];
  if (s.hasOrigin)
    keys2.push(
      o("炼化封存的远古源气", { add: "源气", set: { hasOrigin: false } }, 9, "消耗封存源气，开放冲帝")
    );
  if (s.riftKey)
    keys2.push(o("汲取裂隙中的天外源气", { add: "源气", set: { riftKey: false } }, 7, "开放冲帝"));
  if (ancient2) keys2.push(o("炼化天地源气", { add: "源气" }, 9, "远古源气尚存，开放冲帝"));
  if (flag(s, "古帝传承") || s.emperorMark)
    keys2.push(o("古帝传承", { add: "源气" }, 8, "获得源气，开放斗帝突破"));
  if (flag(s, "帝品雏丹")) keys2.push(o("炼化帝品雏丹", { add: "源气" }, 7, "获得源气，开放斗帝突破"));
  if (open) keys2.push(o("位面通道源气", { add: "源气" }, 6, "获得源气，开放斗帝突破"));
  if (!ancient2 && !open && !s.riftKey) keys2.push(o("强闯位面裂缝", { next: "rift" }, 5, "转位面生死劫"));
  if (s.clan === "萧族" && s.year < -15 && s.clanRelic && !s.relicSpent)
    keys2.push(o("炼化先祖源气", { add: "源气" }, 6, "萧族祖地传承生效"));
  const a = yield q("source", "帝之源气", keys2, parent, "九阶或斗圣满修为，按时代、古玉与传承判断");
  if (a.f.next === "legacy") {
    yield* parting(s, a.round, "放弃冲帝", false);
    return;
  }
  if (a.f.next === "rift") {
    const risk = yield q(
      "rift",
      "位面生死劫",
      [
        die(s, "空间崩塌", 3),
        o("退回斗气大陆", { next: "legacy" }, 3, "按现有实力决定归宿"),
        o("天外源气", { add: "源气" }, 2, "获得源气，开放冲帝")
      ],
      a.round,
      "本界缺乏源气，冒险闯入位面裂缝"
    );
    if (!s.ended && !flag(s, "源气")) {
      yield* parting(s, risk.round, "未获源气", false);
      return;
    }
  }
  if (s.ended) return;
  const chance2 = trialChance(s);
  const last = yield q(
    "ascend",
    "突破斗帝",
    [
      o(
        "晋升斗帝",
        {
          emperor: true,
          next: s.oath && bonded(s) && s.year === 21 && H.canon(s) ? "warPlan" : s.clan === "萧族" && s.year < -15 ? "firstEmperor" : s.mantra && s.fires.length >= 2 ? "imperialFlame" : "throne"
        },
        chance2
      ),
      o(
        "源气耗尽",
        { next: "legacy", remove: "源气" },
        Math.ceil((100 - chance2) * 0.65),
        "冲帝失败，改抽归宿"
      ),
      die(s, "冲帝反噬", Math.floor((100 - chance2) * 0.35))
    ],
    a.round,
    "已取得源气。" + explainOdds(s)
  );
  if (s.ended) return;
  if (s.emperor) yield* afterThrone(s, last.round);
  else yield* parting(s, last.round, "冲帝失败", false);
}
function* advance(s, parent) {
  while (!s.ended && s.exp >= need(s) && need(s)) {
    const b = B(s), k = s.rank;
    if (k === (b ? 9 : 11)) {
      if (yearsLeft(s) > 0) return;
      yield* emperor(s, parent);
      return;
    }
    const next = b ? cn[k + 1] + "阶" : k === 8 ? "一转斗尊巅峰" : L.realms[k + 1];
    let success = trialChance(s);
    const protectedByPill = flag(s, "破境丹");
    const keep = protectedByPill ? 0.8 : k === 0 ? 0.65 : Math.max(0.28, 0.57 - 0.025 * k);
    const back = s.exp - Math.floor(need(s) * keep);
    const label = b ? "突破" + next : [
      "凝聚气旋",
      "突破斗师",
      "突破大斗师",
      "突破斗灵",
      "突破斗王",
      "突破斗皇",
      "突破斗宗",
      "突破斗尊",
      "九转凝练",
      "突破半圣",
      "突破斗圣"
    ][k];
    const pass = o(k === 0 ? "凝旋成功，晋升斗者" : "晋升" + next, { up: true }, success);
    const loss = o(
      (protectedByPill ? "丹药护体" : k === 0 ? "凝旋失败" : "突破失败") + "，修为－" + back,
      { xp: -back, failed: true },
      100 - success
    );
    if (protectedByPill) pass.f.remove = loss.f.remove = "破境丹";
    const out = yield q(
      "promote",
      label,
      [pass, loss],
      parent,
      large(s) + "满" + need(s) + "修为。" + explainOdds(s) + (protectedByPill ? "，消耗破境丹" : "")
    );
    if (!out.f.up) {
      yield* ordeal(s, out.round);
      return;
    }
    if (b) {
      yield* evolution(s, out.round);
      if (!s.ended) yield* beastMilestone(s, out.round);
    } else yield* elite(s, out.round);
    parent = out.round;
  }
}
function* chance(s, parent) {
  const b = B(s);
  const list = b ? [
    xp(s, "吞服同族精血", 24),
    buff("兽魂觉醒", { power: 1 }),
    buff("获得替死兽骨", { ward: 1 }),
    o("额外进化一次", { next: "evolution" }, 3, "加抽魔兽进化")
  ] : [
    xp(s, "吞服高阶丹药", 26),
    buff("感悟斗技", { power: 1 }),
    buff("获得护身玉简", { ward: 1 }),
    o("获得斗技传承", { next: "art" }, 2, "加抽斗技")
  ];
  const t = yield q(
    "luck",
    "修炼机缘",
    [
      ...list,
      !capRank(s) && !flag(s, "破境丹") && o("获得破境丹", { add: "破境丹" }, 2, "下次冲关加15点，失败保留八成修为"),
      o("特殊成长经历", { next: "special" }, 5, "加抽特殊成长经历")
    ],
    parent,
    "机缘触发，按种族与持有物筛选"
  );
  const fn = { evolution, art, special }[t.f.next];
  if (fn) yield* fn(s, t.round);
}

// src/story/birth.js
function* setup(s) {
  const start = yield (["同期", "自选"].includes(s.mode) ? qChoice : q)("route", "种族", [
    field("人类", "route", "人类", "开放出生地、学院与炼药传承", 7),
    field("萧族", "route", "萧族", "抽萧族亲缘，开放帝血觉醒", 5),
    field("远古族裔", "route", "远古族裔", "萧族以外的远古家族，开放天墓", 4),
    field("蛇人族", "route", "蛇人族", "开放伴生蛇魂与异火进化", 3),
    field("魔兽", "route", "魔兽", "按族群抽本体，开放进化与化形", 5),
    field("太虚古龙", "route", "太虚古龙", "开放古龙岛、虚空雷池与龙凰本源果", 2),
    field("天妖凰", "route", "天妖凰", "开放妖凰祖冢与龙凰本源果", 2),
    field("九幽地冥蟒", "route", "九幽地冥蟒", "开放九幽黄泉与黄泉石碑", 2)
  ]);
  const eraNodes = H.nodes.filter(
    ([t]) => s.mode === "远古" ? t <= -1e3 : s.mode === "后世" ? t >= 23 : ![-999, -11, -5, 6, 7, 10, 12, 15, 17, 18, 20, 21, 48].includes(t)
  );
  if (s.mode === "同期")
    yield qChoice(
      "era",
      "退婚当年",
      [
        o("赴乌坦城观礼", { set: { year: 0, era: "萧家退婚", region: "加玛" } }, 1, "从加玛启程"),
        o("留在故乡修行", { set: { year: 0, era: "萧家退婚" }, d: { rate: 3 } }, 1, "从故乡启程")
      ],
      start.round
    );
  else
    yield (s.mode === "自选" ? qChoice : q)(
      "era",
      "所处时间线",
      eraNodes.map(
        ([t, n]) => o(
          n,
          { set: { year: t, era: n } },
          t <= -1e3 ? 3 : t < -15 ? 4 : t <= 3 ? 3 : 1,
          "进入" + n + "时期"
        )
      )
    );
  if (B(s)) yield* beastSetup(s, start.round);
  else yield* personSetup(s, start.round);
}
function* personSetup(s, parent) {
  if (s.route === "萧族") {
    const kin = yield q(
      "kin",
      "萧族血缘",
      [
        ["萧家近支", 3, 12],
        ["萧家旁支", 2, 8],
        ["萧族远支", 1, 5]
      ].map(
        ([n, k, v]) => buff(
          n,
          { rate: v },
          4 - k,
          { set: { clan: "萧族", kin: k, fullBlood: s.year <= -1e3 || s.year >= 22 } },
          "亲缘决定帝血觉醒幅度"
        )
      ),
      parent,
      "萧族专属，保留到新帝出现"
    );
    if (s.year > -1e3 && s.year < 22)
      yield q(
        "xiao",
        "萧家血脉",
        [
          buff("血脉枯竭", { pass: -4, rate: 12 }),
          buff("残留血脉", { pass: 5 }),
          buff("血脉返祖", { rate: 20, pass: 3 }, 1, { set: { reverted: true } })
        ],
        kin.round,
        "萧玄冲帝失败后，帝血衰竭"
      );
    else
      yield q(
        "xiaoFull",
        "萧族族纹",
        [
          skill("青色族纹", { pass: 6 }),
          skill("金色族纹", { power: 1 }),
          skill("紫金族纹", { rate: 22 }),
          skill("护族印记", { ward: 1 })
        ],
        kin.round,
        "萧族仍有血脉传承"
      );
  } else if (s.route === "远古族裔") {
    const active = Object.fromEntries(
      Object.entries(L.clans).filter(
        ([k]) => k !== "萧族" && s.year < ({ 灵族: 16, 石族: 19, 药族: 20, 魂族: 23 }[k] ?? Infinity)
      )
    );
    const c = yield q("clan", "远古八族", optionsOf(active, "clan"), parent, "所处时代仍有族人传承");
    {
      const g = yield q(
        "blood",
        "血脉品级",
        seq(10).map(
          (i) => buff(i === 9 ? "神品" : cn[i + 1] + "品", { rate: (i + 1) * 4 }, i > 7 ? 1 : 3, {
            set: { blood: i + 1 }
          })
        ),
        c.round,
        "远古血脉"
      );
      if (s.clan === "古族" && s.blood >= 4)
        yield q(
          "tattoo",
          "古族族纹",
          [
            skill("银色族纹", { pass: 6 }),
            skill("金色族纹", { power: 1 }),
            s.blood >= 7 && skill("紫金族纹", { power: 2 }),
            s.blood === 10 && skill("七彩金族纹", { ward: 2 })
          ],
          g.round,
          "古族血脉四品起，神品可抽七彩金"
        );
    }
  } else if (snake(s)) {
    yield q("tribe", "蛇人部落", optionsOf(L.snake, "origin"), parent, "蛇人血统");
    yield q(
      "serpent",
      "伴生蛇魂",
      [
        skill("双头火灵蛇", { rate: 14 }),
        skill("赤冰蛇", { armor: 15 }),
        skill("岩蛇", { pass: 6 }),
        skill("紫幽炎蛇", { rate: 20 })
      ],
      parent,
      "蛇人伴生魂"
    );
  } else
    yield (s.mode === "自选" ? qChoice : q)(
      "home",
      "出生地",
      optionsOf(
        s.year < -90 ? {
          中州北域: { armor: 16 },
          兽域边境: { rate: 15 },
          莽荒古域: { power: 1 },
          远古遗迹: { pass: 6 },
          西北荒原: { rate: 12, armor: 8 }
        } : L.homes,
        "origin"
      )
    );
  if (s.clan && (s.clan !== "萧族" || s.fullBlood)) {
    const high = s.fullBlood || s.blood >= 7;
    const pos = (name, lineage, d, w) => buff(
      name,
      d,
      w,
      { set: { lineage, position: name } },
      lineage >= 2 ? "家族直供，前五境额外加速，斗师可入族库" : "按血脉与身份核算初始修为"
    );
    yield q(
      "position",
      "族中身份",
      [
        pos("支脉子弟", 0, { armor: 8 }, 5),
        pos("嫡系子弟", 1, { rate: 12 }, 4),
        pos("长老亲传", 2, { pass: 4, rate: 14 }, high ? 5 : 2),
        high && pos("少族长", 3, { pass: 6, rate: 18 }, 2)
      ],
      parent,
      "七品以上或萧族全盛时可抽少族长。任何身份都不会预设阵营"
    );
  }
  yield q(
    "element",
    "斗气属性",
    optionsOf(L.affinities, "element").map((x) => ({
      ...x,
      w: x.label === "火中带木" ? 4 : x.label === "火属性" ? 3 : 1
    }))
  );
  yield q("sense", "灵魂感知力", [
    buff("寻常", { sense: 1 }),
    buff("出众", { sense: 2 }),
    buff("天生强横", { sense: 3 }),
    buff("灵魂变异", { sense: 4 })
  ]);
  yield q("talent", "修炼天赋", optionsOf(L.talent, "talent"));
  yield q(
    "body",
    "特殊体质",
    optionsOf(L.body, "body").filter((x) => x.label !== "碧蛇三花瞳" || s.route === "人类")
  );
  const age = yield q(
    "age",
    "开局年龄",
    [10, 12, 14, 15, 16, 17, 18, 19].map(
      (v) => o(v + "岁", { set: { age: v, rank: 0 } }, 1, "从斗之气开始，未满二十可参加招生")
    )
  );
  const startXP = privilege(s) >= 7 ? [70, 80, 90, 110, 135, 165, 200] : privilege(s) >= 4 ? [40, 50, 60, 70, 80, 90, 105, 130] : [5, 10, 15, 20, 30, 40, 50, 60, 70, 80, 90];
  const init = yield q(
    "initial",
    "初始修为",
    startXP.map(
      (v) => o(
        cn[Math.min(9, Math.floor(v / 10) + 1)] + "段斗之气（" + v + "）",
        { xp: v },
        v >= 90 && privilege(s) >= 7 ? 4 : v >= 90 ? 1 : 2
      )
    ),
    age.round,
    "高品血脉可直接凝聚气旋，溢出修为计入斗者"
  );
  yield* advance(s, init.round);
  if (s.dead || s.ended) return;
  yield* art(s, age.round);
  if (s.age < 20 && (s.rank > 0 || s.exp >= 70) && !snake(s) && s.year >= -50) {
    const entry = yield q(
      "school",
      "迦南学院招生",
      [
        buff("录取", { rate: 15 }, 4, { add: "外院" }, "开放内院选拔"),
        xp(s, "落选，闭关苦修", 18, 2),
        buff("导师亲传", { pass: 7 }, 2, { add: "外院" }, "开放内院选拔")
      ],
      init.round,
      "未满二十，斗之气八段以上"
    );
  }
}
function* beastSetup(s, parent) {
  let fam = { round: parent }, sp = fam;
  if (lords[s.route]) {
    const family = lords[s.route], species = s.route, [, minTier] = W.species[family].find((a) => a[0] === species);
    const heritage = {
      太虚古龙: [
        ["龙皇一脉", { power: 2 }],
        ["虚空龙印", { pass: 9 }],
        ["太虚龙体", { armor: 24 }]
      ],
      天妖凰: [
        ["妖凰圣翼", { armor: 22 }],
        ["远古凰血", { rate: 25 }],
        ["妖凰钟", { power: 1, pass: 5 }]
      ],
      九幽地冥蟒: [
        ["黄泉寒体", { armor: 24 }],
        ["冥蛇王血", { rate: 24 }],
        ["九幽蛇魂", { pass: 10 }]
      ]
    };
    sp = yield q(
      "royalBlood",
      species + "传承",
      heritage[species].map(
        ([n, d]) => skill(n, d, 1, { set: { family, species, minTier } }, "起步" + cn[minTier] + "阶")
      ),
      parent,
      "三大魔兽族群专属传承"
    );
  } else {
    fam = yield q(
      "family",
      "魔兽种类",
      Object.keys(W.species).map(
        (k) => field(
          k,
          "family",
          k,
          "可抽" + W.species[k].filter(([n]) => !lords[n]).map(([n]) => n).join("、")
        )
      ),
      parent,
      "魔兽出身"
    );
    sp = yield q(
      "species",
      "魔兽本体",
      W.species[s.family].filter(([n]) => !lords[n]).map(([n, r, d]) => buff(n, d, 1, { set: { species: n, minTier: r } }, "起步" + cn[r] + "阶")),
      fam.round,
      "按种类选择本体"
    );
  }
  const regions2 = W.habitats[s.species];
  if (!regions2 || regions2.length < 2 || regions2.some((n) => !W.regions[n]))
    throw Error("栖息地未配置 " + s.species);
  yield q(
    "habitat",
    "栖息地",
    regions2.map((n) => buff(n, W.regions[n], 1, { set: { origin: n } })),
    sp.round,
    "按本体筛选栖息地"
  );
  yield q("sex", "雌雄", [
    field("雄性", "sex", "雄", S.noble(s) ? "统御本族，成年可争兽王之位" : "成年开放争偶与族群统御", 1, {
      power: 1
    }),
    field(
      "雌性",
      "sex",
      "雌",
      S.noble(s) ? "血脉纯化，成年可孕育神兽后裔" : "成年开放孕育灵胎与血脉反哺",
      1,
      { rate: 8 }
    )
  ]);
  const base = s.minTier;
  const purity = yield q("purity", "血脉纯度", [
    buff("驳杂", { rate: -15 }, 2),
    buff("普通", { rate: 5 }, 5),
    buff("纯血", { rate: 18 }, 3),
    buff("上古血脉", { rate: 30 }, 1),
    buff("返祖", { pass: 10 }, 1)
  ]);
  const weights = {
    驳杂: [12, 2, 0],
    普通: [7, 4, 1],
    纯血: [3, 6, 2],
    上古血脉: [2, 5, 5],
    返祖: [1, 3, 8]
  }[purity.label];
  const init = yield q(
    "tier",
    "初始阶位",
    seq(base === 1 ? 2 : 3).map(
      (i) => o(
        cn[i + base] + "阶魔兽",
        { set: { rank: i + base, age: 5 + 10 * i, since: 5 + 10 * i } },
        weights[i],
        "突破需要" + L.beast[i + base] + "修为"
      )
    ),
    purity.round,
    s.species + "最低" + cn[base] + "阶，" + purity.label + "血脉决定各阶权重"
  );
  yield q(
    "innate",
    "本命天赋",
    (W.innate[s.species] || W.innate[s.family]).map(
      (n, i) => skill(n, i === 0 ? { power: 1 } : i === 1 ? { ward: 1 } : { rate: 20 })
    ),
    fam.round,
    "按本体选择天赋"
  );
  if (lords[s.route]) {
    const home = {
      太虚古龙: ["虚空雷池", "吸收黑魔雷", "虚空穿梭术"],
      天妖凰: ["妖凰祖冢", "炼化凰骨", "妖凰翼"],
      九幽地冥蟒: ["九幽黄泉", "冥水淬骨", "黄泉指"]
    }[s.route];
    yield q(
      "ancestry",
      home[0],
      [
        xp(s, home[1], 30, 4),
        skill(home[2], { power: 1, pass: 5 }, 3),
        buff("血脉反噬", { scars: 1 }, 1)
      ],
      sp.round,
      "本族祖地专属机缘"
    );
  }
  if (s.rank >= 7) yield* morph(s, init.round);
}
function have(s, tag) {
  return V.items.some((x) => x.tag === tag && s.loot.includes(x.name));
}
function canStudy(s, c) {
  return !c || c === "天妖凰" && s.species === "天妖凰" || c === "火" && s.element?.includes("火") || c === "双火" && s.fires.length >= 2 && s.year >= 3 && H.canon(s) || c === "蛇瞳" && s.body === "碧蛇三花瞳" || c === s.clan || ["冰", "风", "雷"].includes(c) && (s.element === c + "属性" || have(s, c)) || c === "灵魂" && s.sense >= 2 || c === "魂殿" && (s.hall || s.clan === "魂族");
}
function artList(s) {
  const table = [...L.arts, ...V.arts];
  return table.filter(
    ([name, , min = 0, c, src]) => !learnt(s, name) && s.rank >= min && canStudy(s, c) && (!["炎玄爆", "焰分噬浪尺"].includes(name) || s.element?.includes("火") || s.fires.length) && (name !== "铁山拳" || s.rank > 0 || s.exp >= 60) && (!src || s.year >= -90 || !/(迦南|黑角|海波东|乌坦|萧厉|云岚|曹颖|天冥|风雷|慕兰|冰河谷|血宗|青鳞)/.test(src)) && (name !== "佛怒火莲" || !s.yanDead)
  ).map(
    ([n, d, , c, src]) => skill(n, d, (c ? 3 : 1) + (n.includes("尺") && have(s, "尺") ? 5 : 0), {}, src || "")
  );
}

// src/story/fire.js
function* fire(s, parent, specific = "") {
  if (B(s) || !s.element.includes("火") || s.rank < 1 || s.fires.length && !s.mantra || s.fires.length >= 5 || s.fires.includes(specific))
    return;
  if (specific && !availableFire(s, specific)) {
    yield q(
      "owner",
      "异火有主",
      [xp(s, "参悟残火", 18), buff("拜访持火者", { sense: 1 })],
      parent,
      "本源已被收服"
    );
    return;
  }
  let fireName2 = specific, ref = parent;
  if (!specific) {
    const names = Object.keys(L.fires).slice(0, 8).filter((n) => n !== "青莲地心火" || s.year < 2);
    if ((s.year < -90 || s.ringVengeance) && s.rank >= 4) names.push("海心焰");
    if (s.rank >= 5) names.push("九龙雷罡火", "生灵之焱");
    if ((s.disciple || s.year < -90) && s.rank >= 6) names.push("骨灵冷火");
    if (s.rank >= 8 && (s.year < -1e3 || s.hall || s.yanDead || s.clan === "魂族"))
      names.push("虚无吞炎");
    if (s.rank >= 7 && (s.year < -90 || s.yanDead)) {
      if (!s.yanDead || s.deadAt <= 13 || s.flameDest === "天地") names.push("三千焱炎火");
      if (!s.yanDead || s.deadAt <= 7 || s.flameDest === "天地") names.push("陨落心炎");
    }
    if (s.rank >= 9 && (s.year < -90 || s.yanDead && (s.deadAt <= 19 || s.flameDest === "天地")))
      names.push("净莲妖火");
    if (s.clan === "药族" || s.rank >= 6 && s.year < -90) names.push("龟灵地火", "九幽风炎");
    if (s.clan === "炎族" || s.rank >= 7 && s.year < -1e3)
      names.push("八荒破灭焱", "九幽金祖火", "红莲业火");
    if ((s.clan === "古族" || s.rank >= 8 && s.year < -1e3) && s.year < -15) names.push("金帝焚天炎");
    const free = [...new Set(names)].filter((n) => !s.fires.includes(n) && availableFire(s, n));
    if (!free.length) {
      yield q("ember", "异火已易主", [xp(s, "温养余焰", 16), buff("参悟火纹", { sense: 1 })], parent);
      return;
    }
    if (free.length === 1) return yield* fire(s, parent, free[0]);
    const f = yield q(
      "fireName",
      "异火种类",
      free.map((n) => o(n, { next: "firePrep", target: n }, 1, "炼化成功后" + statsText(L.fires[n]))),
      parent,
      "火属性斗者，按时代及血脉筛选，焚诀允许多火"
    );
    fireName2 = f.label;
    ref = f.round;
  }
  const prep = yield q(
    "firePrep",
    "异火炼化条件",
    [
      have(s, "护火") && o("旧藏护火", { add: "可炼化" }, 9, "以已得护火灵物抵消反噬风险"),
      o("血莲丹、冰灵寒泉、纳灵", { add: "可炼化" }, 5, "可炼化" + fireName2),
      s.rank >= 8 && o("斗尊强行护体", { add: "可炼化" }, 4, "可炼化" + fireName2),
      !s.loot.includes("纳灵") && xp(s, "缺纳灵，只吸收余火", 14, 2),
      buff("寒泉失效，经脉灼伤", { rate: -6 }, 1)
    ],
    ref,
    "目标为" + fireName2 + "，护持不足会中断炼化"
  );
  if (!flag(s, "可炼化")) return;
  const item = yield q(
    "refine",
    "炼化异火",
    [
      buff(
        "收服" + fireName2,
        L.fires[fireName2],
        5 + (s.mantra ? 3 : 0) + (s.fires.includes("青莲地心火") ? 2 : 0) + (have(s, "护火") ? 3 : 0) + (fireName2 === "净莲妖火" && (have(s, "残图") || s.map36 || s.pieces) ? s.pieces === 4 ? 12 : 6 : 0),
        { fire: fireName2, remove: "可炼化" }
      ),
      xp(s, "火焰反噬", -25, 2, { remove: "可炼化" }) || buff("火焰反噬", { armor: -14 }, 2, { remove: "可炼化" }),
      { ...die(s, "异火焚身", 1), f: { ...die(s, "异火焚身").f, remove: "可炼化" } }
    ],
    prep.round,
    "已具备炼化条件，目标为" + fireName2
  );
  if (s.dead || !item.f.fire) return;
  if (s.mantra && s.grade < 11) {
    const grades = seq(Math.min(5, 11 - s.grade)).map((k) => k + 1 + s.grade);
    yield q(
      "mantra",
      "焚诀进化",
      [
        ...grades.map(
          (i) => buff(L.methods[i][0], { rate: L.methods[i][1] - L.methods[s.grade][1] }, 1, {
            set: { grade: i, method: "焚诀·" + L.methods[i][0] }
          })
        ),
        ...grades.length === 1 ? [xp(s, "未进阶，吸收火能", 34)] : []
      ],
      item.round,
      "焚诀每次收服不同异火后进化"
    );
  }
  if (s.fires.length >= 2) yield* mergeLotus(s, item.round);
}

// src/data/episodes.js
var episodes = {
  0: [
    "乌坦城 · 暗流",
    ["替雅妃鉴定筑基灵液", "雅妃", { silver: 22 }],
    ["在成人礼前陪萧炎练拳", "萧炎", { power: 1 }, { yanDelta: 1 }],
    ["转交纳兰家的密信", "纳兰嫣然", { pass: 3 }, { nalanDelta: 2 }]
  ],
  1: [
    "青山镇 · 狮王洞",
    ["与小医仙寻找山洞毒经", "小医仙", { sense: 1 }, { herbMap: true }],
    ["救治负伤的云韵", "云韵", { armor: 6 }, { yunProof: true }],
    ["替狮王守护幼兽", "紫晶翼狮王", { power: 1 }]
  ],
  2: [
    "蛇人圣城 · 雷云",
    ["护女王进化", "美杜莎", { pass: 5 }, { snakePact: true }],
    ["护送青鳞回石漠城", "青鳞", { ward: 1 }],
    ["为嫣然寻地阶风诀", "纳兰嫣然", { silver: 16 }, { nalanDelta: 3 }],
    ["与海波东拼合残图", "海波东", { sense: 1 }, { map36: true }]
  ],
  3: [
    "云岚山 · 风声",
    ["追查云棱与魂殿的往来", "云韵", { sense: 1 }, { yunProof: true }],
    ["调停两家，提议止战", "纳兰嫣然", { armor: 5 }, { peace: true }],
    ["陪岩枭试炼药鼎", "萧炎", { pass: 3 }, { yanDelta: 1 }]
  ],
  5: [
    "迦南 · 火能猎捕",
    ["联手磐门反猎老生", "萧炎", { power: 1 }],
    ["为紫妍搜寻药材", "紫妍", { rate: 9 }, { dragonFavor: true }],
    ["追查黑盟动向", "苏千", { sense: 1 }, { hanTrail: true }]
  ],
  10: [
    "塔底 · 岩浆暗河",
    ["寻找天火尊者残魂", "天火尊者", { sense: 2 }],
    ["引走蜥蜴人，探寻幼火", "苏千", { armor: 5 }, { youngFlame: true }]
  ],
  13: [
    "中州 · 丹会前夜",
    ["为叶家守住席位", "叶欣蓝", { silver: 28 }],
    ["请曹颖指点灵魂修炼", "曹颖", { sense: 2 }],
    ["追查魂殿暗桩", "风尊者", { power: 1 }, { hallMap: true }]
  ],
  15: [
    "遗迹 · 龙凰之争",
    ["替紫妍守护本源果", "紫妍", { ward: 1 }, { dragonFavor: true }],
    ["赴妖凰祖冢探秘", "天妖凰族", { power: 1 }]
  ],
  19: [
    "妖火空间 · 迷障",
    ["循残图破除幻阵", "古薰儿", { sense: 2 }, { map36: true }],
    ["救出受困火奴", "萧晨", { armor: 9 }]
  ],
  20: [
    "药界 · 最后一炉",
    ["留存药典残篇", "药丹", { rate: 8 }, { recipe36: true }],
    ["护送晚辈穿过空间裂隙", "药族", { ward: 1 }]
  ],
  21: [
    "帝府 · 石门之外",
    ["请龙皇护住联军", "紫妍", { ward: 1 }],
    ["修补封印阵法", "古元", { pass: 5 }]
  ]
};

// src/story/choices.js
function* extraScene(s, parent, t) {
  const [title, ...acts] = episodes[t], cards = [];
  for (const [label, n, d, set2] of acts) {
    if (n === "萧炎" && s.enmity || set2?.peace && s.enmity || set2?.yunProof && s.yunProof)
      continue;
    const chance3 = clamp(
      62 + strength(s) * 3 + (s.bonds[n] || 0) / 3 + (s.dragonFavor && n === "紫妍" ? 15 : 0) + (s.snakePact && n === "美杜莎" ? 10 : 0) + (s.hanTrail && t === 10 ? 10 : 0),
      45,
      96
    );
    cards.push(
      o(
        label,
        { next: "test", person: n, reward: d, change: set2, chance: Math.round(chance3) },
        1,
        "约" + Math.round(chance3) + "% 成事 · " + n + "情分＋30" + (set2?.peace ? " · 成功则退还赌注" : "")
      )
    );
  }
  if (!cards.length) return;
  cards.push(buff("留在原地，静观其变", { armor: 1 }));
  const pick = yield qChoice("side36" + t, title, cards, parent, "支线抉择 · 境界与交情影响成功率");
  if (!pick.f.next) return;
  const { person, reward, change: change2, chance: chance2 } = pick.f;
  const set = { ...change2 };
  for (const key of ["yanDelta", "nalanDelta"]) if (set[key]) set[key] += s[key];
  yield q(
    "sideRoll",
    "因果 · " + person,
    [
      buff(person + "记下这份情", reward, chance2, { set, ties: { [person]: 30 } }),
      buff("机缘错过，留下一面之缘", { armor: -3 }, 100 - chance2, { ties: { [person]: 5 } })
    ],
    pick.round
  );
  if (t === 10 && s.youngFlame && !B(s) && s.element.includes("火") && !s.fires.includes("陨落心炎") && (!s.fires.length || s.mantra))
    yield* fire(s, pick.round, "陨落心炎");
}
function* duel(s, parent) {
  const bet = ["押萧炎", "押纳兰"].find((k) => flag(s, k));
  if (s.peace) {
    yield q(
      "peace",
      "两家止战",
      [
        buff("撤下战帖，言归于好", { armor: 6 }, 1, { remove: bet }),
        buff("共饮和解酒", { rate: 6 }, 1, { remove: bet })
      ],
      parent
    );
    return;
  }
  const diff = s.nalanDelta - s.yanDelta;
  if (diff <= 0) s.duelDone = true;
  if (diff > 0)
    yield q(
      "duel36",
      "三年之约 · 胜负",
      [
        buff("萧炎险胜", { armor: 3 }, Math.max(1, 9 - diff), { set: { duelDone: true } }),
        buff("嫣然剑破火莲", { sense: 1 }, diff + 1, { set: { nalanWon: true, duelDone: true } })
      ],
      parent,
      "你的干预改变了两人的实力差"
    );
  if (!bet) return;
  const win = bet === "押纳兰" === !!s.nalanWon;
  yield q(
    win ? "betWin" : "betLoss",
    (s.nalanWon ? "嫣然" : "萧炎") + "胜 · 赌注",
    [
      win ? xp(s, "赢得五品丹药", 48, 1, { remove: bet }) : buff("赔光丹药", { rate: -12 }, 1, { remove: bet }),
      win ? buff("赢得地阶功法", { rate: 32 }, 1, { remove: bet }) : buff("偿付赌债", { armor: -12 }, 1, { remove: bet })
    ],
    parent
  );
}
function* cloudTrial(s, parent) {
  const a = yield qChoice(
    "cloud36",
    "云棱即将下山",
    [
      o("向云韵出示密信", { next: "stop" }, 1, "阻止云棱袭击萧家，改变云岚宗命运"),
      buff("保留密信，暗中追踪", { sense: 1 })
    ],
    parent
  );
  if (a.f.next)
    yield q(
      "cloudRoll",
      "宗门问心",
      [
        buff("云韵扣下云棱，萧家脱险", { pass: 6 }, s.bonds.云韵 >= 30 ? 8 : 4, {
          set: { fatherSaved: true, cloudSafe: true },
          ties: { 云韵: 35, 萧炎: 20 }
        }),
        buff("魂殿毁证，云棱出逃", { armor: -5 }, 2)
      ],
      a.round
    );
}
function* decide(s, id, title, opts, parent, t) {
  const safe = [], actions = [];
  if (t === 3 && strength(s) < 5)
    actions.push(
      o(
        "尝试感悟佛怒火莲",
        { attempt: buff("领悟火莲凝形", { sense: 2 }), chance: 45 },
        1,
        "45% · 感知＋2，失败可能受伤"
      )
    );
  if (t === 6 && s.yunProof)
    actions.push(
      o(
        "护送云韵撤离",
        { attempt: buff("云韵记下恩情", { ward: 1 }, 1, { ties: { 云韵: 35 } }), chance: 70 },
        1,
        "70% · 换取云韵的援助"
      )
    );
  for (const item of opts) {
    if (/^(被|遭|陷入|火毒|毒气)|重伤|震伤|修为－/.test(item.label) || item.f.death) {
      safe.push(item);
      continue;
    }
    const label = item.label.replace(/，修为[＋－]\d+$/, "").replace(/成功$/, "").replace("与萧炎联手脱险", "寻求萧炎援手").replace("救下萧炎，结为挚友", "赶去救援萧炎").replace("萧炎传授异火阵印", "向萧炎请教阵印");
    const tier = { 0: 1, 3: 4, 4: 5, 6: 6, 9: 7, 13: 8, 14: 9 }[t];
    const basic = /^押|^报名|^观战|^参悟|^萧战封存|^药族赠/.test(label);
    const chance3 = basic ? 100 : clamp(
      68 + (strength(s) - tier) * 6 + Math.floor(s.armor / 8) + (s.hallMap && t === 13 ? 8 : 0),
      28,
      96
    );
    actions.push(
      o(
        label,
        { attempt: item, chance: chance3 },
        1,
        (basic ? "直接执行" : "成功 " + chance3 + "% · 失手可能受伤") + " ｜ " + (item.desc || statsText(item.f.d || {}) || "获得修为")
      )
    );
  }
  if (t === 3) {
    actions.push(
      o(
        "替云韵疏散弟子",
        { attempt: buff("宗门赏赐", { pass: 6 }, 1, { renown: 2, ties: { 云韵: 12 } }), chance: 65 },
        1,
        "65% · 宗门声望与云韵情分提升"
      ),
      o(
        "潜入藏经阁",
        { attempt: buff("悟得云岚剑意", { power: 2 }), chance: 45 },
        1,
        "45% · 高风险，战力＋2"
      )
    );
  }
  actions.push(
    o("远观局势，保全自身", { attempt: buff("平安离场", { armor: 2 }), chance: 100 }, 1, "安全离开")
  );
  for (const x of actions) if (x.f.chance === 100) x.f = { ...x.f.attempt.f, ...x.f };
  const a = yield qChoice(id, title, actions, parent, "先决定行动，再转动轮盘判定结果");
  const { attempt, chance: chance2 } = a.f;
  if (chance2 === 100) {
    return { ...attempt, round: a.round };
  }
  const failure = strength(s) >= 8 ? buff("机缘旁落", { armor: -1 }) : safe[0] || buff("行动失利，负伤撤离", { armor: -6 });
  const bonus = Math.floor(chance2 / 4), escape = Math.max(1, Math.floor((100 - chance2) / 3));
  const lucky = {
    ...attempt,
    label: "意外收获 · " + attempt.label,
    w: bonus,
    f: { ...attempt.f, d: { ...attempt.f.d, silver: (attempt.f.d?.silver || 0) + 8 } }
  };
  return yield q(
    "resolve36",
    title + " · 结果",
    [
      { ...attempt, w: chance2 - bonus },
      lucky,
      buff("察觉不妙，撤回山道", { armor: 1 }, escape),
      { ...failure, w: 100 - chance2 - escape }
    ],
    a.round,
    "成功合计 " + chance2 + "% · 意外收获额外获得8商金"
  );
}
function world36(s) {
  if (!s || s.upper || s.year == null || !H.canon(s)) return null;
  if (s.year === 3 && !s.peace && !s.duelDone)
    return ["三年之约", "两人登上云岚山，胜负尚未揭晓", "西北大陆", "约战当年"];
  if (s.year === 3 && (s.nalanWon || s.peace))
    return [
      "三年之约",
      s.peace ? "两家撤去战帖，山门前再无决斗" : "嫣然胜出，萧炎负伤远走迦南",
      "改写主线",
      "云岚山"
    ];
  if (s.cloudSafe && [4, 8, 9].includes(s.year))
    return [
      "云岚长存",
      s.year === 4 ? "云棱被扣，萧战携玉转移族人" : "云韵重整宗门，魂殿在山门外伏击药老",
      "改写主线",
      "西北新盟"
    ];
  if (s.fires.includes("陨落心炎") && s.year >= 5 && s.year <= 7)
    return ["塔下异变", "心炎另择其主，萧炎在塔底借余火淬体", "改写主线", "迦南学院"];
  if (s.year === 13 && s.fires.includes("三千焱炎火") || s.year === 19 && s.fires.includes("净莲妖火") || s.year === 2 && s.fires.includes("青莲地心火"))
    return ["异火易主", "萧炎错失火种，转寻其他机缘", "改写主线", "焚诀之路"];
  return null;
}

// src/data/history.js
var History = /* @__PURE__ */ (() => {
  const nodes = [
    [-1e5, "远古斗帝", "远古斗帝并世，天地间尚有源气", -100],
    [-3e4, "陀舍古帝", "异火吞噬诸火，陀舍古帝崛起", -90],
    [-1e4, "末帝离世", "古帝洞府封闭，大陆源气日渐枯竭", -80],
    [-1600, "远古八族", "八族各立一界，萧族与魂族争雄", -70],
    [-1100, "萧玄执掌萧族", "萧玄察觉族中斗帝血脉日渐衰竭", -60],
    [-1e3, "萧玄冲击斗帝", "萧玄汇聚族中血脉，魂族伺机而动", -50],
    [-999, "萧族败落", "萧玄冲帝失败，萧族余裔避世", -49],
    [-90, "星陨阁初立", "药尘与风闲创建星陨阁，药尊者名动中州", -40],
    [-50, "韩枫弑师", "韩枫勾结魂殿暗害药尘，药老残魂藏入纳戒", -30],
    [-35, "骨炎戒流落", "药老沉睡于黑戒，萧炎尚未出生", -29],
    [-16, "萧炎出生前夕", "药老仍在戒中，萧家偏居乌坦城", -28],
    [-15, "萧炎出生", "萧炎出生于乌坦城萧家", -15],
    [-11, "斗气启蒙", "萧炎四岁，开始修炼斗之气", -11],
    [-5, "萧家天才", "萧炎十岁，斗之气达到九段", -5],
    [-4, "十一岁斗者", "萧炎凝聚斗之气旋，成为斗者", -4],
    [-3, "斗气倒退", "药老在戒中吸收斗气，萧炎修为倒退", -3],
    [0, "萧家退婚", "纳兰嫣然退婚，萧炎立下三年之约并拜师药老", 0],
    [1, "魔兽山脉", "萧炎离开乌坦城，结识小医仙、云韵", 1],
    [2, "沙漠寻火", "萧炎深入塔戈尔沙漠，收服青莲地心火", 2],
    [3, "三年之约", "萧炎以岩枭之名夺冠，赴云岚宗应约", 3],
    [4, "萧家遇袭", "萧战失踪，萧炎离开加玛，转赴迦南学院", 4],
    [5, "陨落心炎", "萧炎在内院创建磐门，陨落心炎爆发", 5],
    [6, "塔底潜修", "萧炎被困岩浆世界，炼化陨落心炎", 51],
    [7, "破塔而出", "历经两年，萧炎破塔而出，清算韩枫", 52],
    [8, "再上云岚宗", "萧炎击败云山，药老被魂殿带走", 6],
    [9, "炎盟成立", "萧炎组建炎盟，迎战出云帝国", 7],
    [10, "重返迦南", "萧炎重入塔底，在岩浆世界遇到天火尊者", 71],
    [11, "初入中州", "萧炎闯天山血潭，参加四方阁大会", 8],
    [12, "叶家之约", "萧炎为小医仙凝毒丹，准备参加丹会", 81],
    [13, "丹塔丹会", "萧炎夺得丹会冠军，进入星域收服三千焱炎火", 9],
    [14, "营救药老", "萧炎闯亡魂山脉，救出药老", 10],
    [15, "远古遗迹", "紫妍取得龙凰本源果，药老重塑肉身", 101],
    [16, "古界天墓", "萧炎参加古族成人礼，在天墓接受萧玄传承", 102],
    [17, "菩提古树", "萧炎在树下历经百世，闭关冲击斗圣", 11],
    [18, "天府联盟", "星陨阁等势力结盟，共抗魂殿", 111],
    [19, "净莲妖火", "萧炎与薰儿联手炼化净莲妖火", 12],
    [20, "药族之劫", "萧炎参加药典，魂族突袭药界", 13],
    [21, "古帝洞府", "魂天帝争夺帝品雏丹，萧炎接受古帝传承", 14],
    [22, "双帝之战", "萧炎晋升斗帝，与魂天帝决战", 15],
    [23, "双帝战后", "萧炎自燃斗帝之体封印魂天帝，萧族血脉复苏", 16],
    [37, "位面通道", "双帝之战十数年后，萧炎开启位面通道", 35],
    [48, "大千世界", "炎帝在大千世界创立无尽火域", 36]
  ];
  const at = (t) => {
    if (t == null) return null;
    for (let i = nodes.length - 1; i >= 0; i--) if (nodes[i][0] <= t) return nodes[i];
    return nodes[0];
  };
  const id = (t) => nodes.find((x) => x[0] === t)?.[3];
  const when = (t) => t == null ? "" : t < -1100 ? "远古纪元" : t <= -999 ? "千年前后" : t < -15 ? "萧炎出生前" : t < -4 ? "少年时期" : t === -4 ? "十一岁" : t < 0 ? "退婚前" : t === 0 ? "退婚当年" : t <= 3 ? "三年之约期间" : t < 8 ? "迦南时期" : t < 11 ? "西北大陆" : t < 20 ? "中州时期" : t < 22 ? "古帝之争" : t === 22 ? "决战当世" : t < 37 ? "双帝战后" : "通道重开后";
  const branch = (s) => s.yanDead ? "萧炎陨落" : s.order || (s.sealedJade ? "古玉封存" : "") || (s.ownEmpire ? "萧族先帝" : s.clanSafe ? "萧族存续" : s.ringOwner ? "药老易主" : s.takenPill ? "雏丹易主" : s.otherEmperor ? "帝路改写" : "");
  const canon = (s) => !branch(s);
  const yan = (s) => s.year >= 22 && canon(s) && !!s.world?.ascended;
  const upper = [
    "灵力同化",
    "至尊海",
    "下位战场",
    "上位战场",
    "地至尊大圆满",
    "灵品天至尊",
    "仙品天至尊",
    "苍穹榜"
  ];
  const realms = [
    "灵力初成",
    "至尊",
    "下位地至尊",
    "上位地至尊",
    "地至尊大圆满",
    "灵品天至尊",
    "仙品天至尊",
    "圣品天至尊"
  ];
  function read(s) {
    const t = s.year, n = at(t), b = branch(s);
    if (!n) return ["", "时间线未定", "斗气大陆", ""];
    if (s.upper) {
      const recent = s.north || "飞升者正在将斗气转化为灵力";
      return [
        upper[s.upperRank],
        recent,
        "大千世界",
        s.upperYears ? "飞升后第" + s.upperYears + "年" : "初入大千"
      ];
    }
    if (s.world?.standoff && canon(s))
      return ["中州对峙", "萧炎未能破境，诸族退守天府。位面通道仍被封锁。", "改写主线", "炎帝未出"];
    if (s.yanDead) {
      let c = "萧炎陨落", line = "萧炎陨落，萧家古玉下落未明";
      const who = {
        黑戒: "药尘仍在戒中",
        随行: "药尘仍随你修炼",
        封存: "药尘被封在戒中",
        星陨阁: "药尘另择传人",
        魂殿: "魂殿囚禁药尘"
      }[s.yaoDest] || "药尘去向未明";
      const jade = s.jade === "自持" ? "古玉在你手中" : "古玉在" + s.jade;
      if (s.jade && s.jade !== "萧家") line = "萧炎陨落，" + who + "，" + jade;
      if (t > s.deadAt && t < 3) {
        c = "乌坦城旧怨";
        line = "薰儿追查萧炎死因，" + who;
      }
      if (t === 3 && s.deadAt < 3 && (s.clanSafe || s.ringOwner)) {
        c = "古族追责";
        line = "古族介入萧家旧怨，" + jade;
      }
      if (t === 3 && s.deadAt < 3 && !s.clanSafe && !s.ringOwner) {
        c = "三年之约作废";
        line = "萧炎已故，纳兰嫣然无须赴约，" + jade;
      }
      if (t > s.deadAt && t >= 4 && t < 9) {
        c = "西北易主";
        line = (s.deadAt < 4 ? "云岚宗独霸加玛" : "云山重整云岚宗") + "，" + who;
      }
      if (t > s.deadAt && t >= 9 && t < 14) {
        c = "古玉争夺";
        line = (s.deadAt < 9 ? "炎盟未立" : "炎盟失去盟主") + "，" + jade + "，" + who;
      }
      if (t > s.deadAt && t >= 14 && t < 21) {
        c = "中州争雄";
        line = (s.hall ? "魂殿拉拢你夺玉" : s.coalition ? "丹塔与你结盟" : who) + "，" + jade;
      }
      if (t === 13 && s.caoWin) {
        c = "丹会易主";
        line = "曹颖夺得丹会冠军，丹塔介入中州之争";
      }
      if (t === 18 && s.coalition) {
        c = "中州结盟";
        line = "联军重组，丹塔与盟友合力阻拦魂族夺玉";
      }
      if (t === 20 && s.yaoSaved) {
        c = "药族突围";
        line = "药族幸存的长老出手，古族封府胜算上升";
      }
      if (t >= 21) {
        c = "古帝洞府";
        line = {
          封闭: "古玉未齐，魂天帝无缘帝品雏丹",
          魂族: "魂族集齐八玉，魂天帝夺得帝品雏丹",
          独占: "帝品雏丹在你手中，魂族成帝受阻",
          传承: "古帝选中你，魂天帝失去先机"
        }[s.gate] || jade + "，各族争夺洞府入口";
      }
      if (s.order) {
        c = s.order;
        line = {
          魂帝统治: "魂天帝血祭中州，诸族退守残界",
          古族执掌: "古元掌管中州，古族镇守帝府",
          联军共治: "丹塔与各族重建中州，联军分守八域",
          诸族封界: "各族封闭界门，魂族无力入侵",
          群雄割据: "中州群雄割据，西北诸宗自立"
        }[s.order];
      }
      if (t >= 37 && s.order) {
        c = "位面裂缝";
        line = s.passage ? "你打通位面裂缝，天外源气重返大陆" : s.order + "，大陆仍未与大千世界连通";
      }
      return [c, line, "改写主线", "萧炎陨落"];
    }
    if (["诸族封界", "群雄割据"].includes(s.order))
      return [s.order, "联军撤离中州，位面通道关闭。", "改写主线", "天府余部"];
    if (s.rescuedYan && t >= 22 && t < 37)
      return [
        "重燃帝火",
        "天府众人护住最后一缕火种，萧炎重续传承，联军守住中州。",
        "改写主线",
        "天府驰援"
      ];
    if (s.order === "魂帝统治")
      return ["魂帝统治", "联军败退，魂天帝夺取中州，炎帝下落不明", "改写主线", "魂族胜出"];
    if (s.sealedJade)
      return ["八族封府", "萧战守住最后一块古玉，魂天帝未能开启帝府", "改写主线", "古玉封存"];
    if (s.fatherSaved && t === 21 && !s.takenPill && !s.flags.includes("古帝传承"))
      return ["八玉之争", "萧战带回最后一块古玉，古帝洞府尚未开启", "改写主线", "萧战获救"];
    if (s.fatherSaved && t === 4)
      return ["萧家脱险", "萧战脱险，携古玉转移族人，萧炎前往迦南学院", "改写主线", "萧战获救"];
    if (s.yaoSaved && t === 20)
      return ["药族遗脉", "药界沦陷，幸存的炼药师随你撤离", "改写主线", "药族幸存"];
    if (s.sealResult && t >= 22)
      return [
        t === 22 ? "三帝决战" : t < 37 ? "战后重建" : "位面通道",
        s.travelYan ? "你与萧炎打通位面通道，携手前往大千世界" : s.sealResult,
        "改写主线",
        s.coKill ? "魂天帝陨落" : "双帝联手"
      ];
    if (s.emperor && s.oath && t === 21)
      return ["双帝并立", "你另得源气成帝，萧炎仍在炼化古帝传承", "改写主线", "魂族血祭"];
    if (s.emperor && s.oath && t === 22 && !s.warResolved)
      return [
        "三帝决战",
        s.flankCut ? "你破去血祭阵眼，萧炎出关，两帝合击魂天帝" : "萧炎出关，你与炎帝一同迎战魂天帝",
        "改写主线",
        "两帝联手"
      ];
    if (s.oath && t === 18)
      return [
        "天府盟约",
        s.triad ? "你与萧炎、紫妍结盟，共御魂殿" : "你与萧炎结为生死之交，天府联盟成立",
        "改写主线",
        "中州时期"
      ];
    if (s.hermit && s.yanFriend && t === 15)
      return ["远古遗迹", "你与萧炎救下紫妍，紫妍取得龙凰本源果", "改写主线", "中州时期"];
    if (s.hermit && s.yanFriend && t === 17)
      return ["菩提古树", "你与萧炎共破幻境，萧炎闭关冲击斗圣", "改写主线", "中州时期"];
    if (s.frontSaved && s.warResolved && t >= 22 && t < 37)
      return ["联军突围", "你救下联军，萧炎仍自燃帝身封印魂天帝", "改写主线", "战后重建"];
    if (s.ownEmpire || s.clanSafe) {
      const lead = s.ownEmpire ? "萧族新帝坐镇" : s.protectedClan ? "萧族重开祖地" : "萧玄保住族脉";
      let line = t < -15 ? lead + "，萧族保有古界与传承" : t < 0 ? "萧炎在萧族古界修炼，血脉未曾断绝" : t < 11 ? "萧炎提前接受族纹洗礼，未赴云岚宗之约" : t < 21 ? "萧族与古族联手守玉，魂族转攻萧界" : s.jadeHeld ? "古玉未失，魂天帝未能集齐八玉" : "萧族守住古帝洞府，魂族夺丹失败";
      if (t === -15) line = "萧炎在萧界降生，族中仍有斗帝血脉";
      if (s.ringOwner && t >= -50 && t < 0) line = "萧族传承仍在，药老留在你的戒中";
      return [
        t < -15 ? "萧族未灭" : t < 11 ? "古界萧炎" : t < 21 ? "八族之争" : "古玉之战",
        line,
        "改写主线",
        s.ownEmpire ? "萧族先帝" : "萧族存续"
      ];
    }
    if (s.ringOwner) {
      let line = t < -15 ? "黑戒认主，药老残魂不再流入萧家" : t < 0 ? "萧炎未得黑戒，修为没有倒退" : t < 8 ? "萧炎依靠家族修炼，药老的传承落到你手中" : t < 21 ? "药老未随萧炎上云岚宗，魂殿转而追查戒主" : "萧炎未走原来的成帝之路，古帝传承另择其主";
      if (s.ringVengeance && t < 21 && t !== -15 && t !== -4 && t !== 0)
        line = "韩枫伏诛，药老重返星陨阁，魂殿追查戒主";
      if (t === -15) line = "萧炎在乌坦城降生，黑戒仍在你手中";
      if (!s.disciple && t >= 0 && t < 21) line = "萧炎未获黑戒，按萧家功法修炼";
      return [t < 0 ? "骨炎戒易主" : t < 21 ? "药老传人" : "古帝择主", line, "改写主线", "戒主易位"];
    }
    if (s.takenPill || s.otherEmperor)
      return [
        "帝路改写",
        s.takenPill ? "帝品雏丹易主，魂天帝未能凭丹成帝" : "你打通帝路，大陆提前迎来新帝",
        "改写主线",
        "帝路分歧"
      ];
    if (t === 22 && s.warResolved)
      return ["双帝之战", "萧炎自燃斗帝之体，以异火封印魂天帝", "萧炎主线", "决战落幕"];
    if (t === 2 && s.fires.includes("青莲地心火"))
      return ["沙漠寻火", "青莲地心火已归你，萧炎另觅异火", "改写主线", "沙漠"];
    if (t === 13 && s.fires.includes("三千焱炎火"))
      return ["丹塔星域", "三千焱炎火归你，萧炎未得星域异火", "改写主线", "丹会"];
    if (t === 15 && s.flags.includes("龙凰血脉"))
      return ["远古遗迹", "龙凰本源果易主，紫妍另寻族中传承", "改写主线", "兽域"];
    if (t === 5 && s.fires.includes("陨落心炎"))
      return ["陨落心炎", "你先得心炎，萧炎留在内院修炼", "改写主线", "内院"];
    if (t === 6 && s.fires.includes("陨落心炎"))
      return ["后山潜修", "萧炎改在后山淬炼斗气", "改写主线", "内院"];
    if (t === 7 && s.fires.includes("陨落心炎"))
      return ["清算韩枫", "萧炎与药老联手对付韩枫", "改写主线", "内院"];
    if (t === 19 && s.fires.includes("净莲妖火"))
      return ["妖火易主", "萧炎与薰儿脱离幻境，妖火归你", "改写主线", "妖火空间"];
    return [
      n[1],
      n[2],
      t < -15 ? "大陆纪事" : t >= 48 ? "大千纪事" : s.trip === t || s.yanFriend || s.enmity ? "萧炎主线" : "大陆纪事",
      when(t)
    ];
  }
  return { nodes, at, id, when, read, canon, yan, branch, realms };
})();

// src/data/encounters.js
var Encounters = /* @__PURE__ */ (() => {
  const passes = {
    紫金卡: ["金卡换淬体丹", 33],
    药材图谱: ["按图采到灵草", 28],
    佣兵委托: ["接下双倍悬赏", 30],
    火能卡: ["耗尽火能闭关", 36],
    丹方残页: ["补全丹方换灵药", 29],
    蛇纹令: ["进蛇池淬体", 32],
    血潭令: ["引血潭之力淬体", 34],
    龙岛雷珠: ["吸收雷珠", 37],
    星陨石: ["炼化星力", 32],
    兽血玉: ["炼化兽血", 30],
    族纹拓片: ["参悟族纹", 35],
    一缕寒气: ["寒气锻骨", 28],
    藏经令: ["入阁参悟", 31]
  };
  function places2(s, { z, p, b, canon }) {
    const t = s.year, person = !b || s.form, home = s.origin, path = s.path, clan = s.clan, sp = s.species, mobile = person && ["佣兵团", "散修"].includes(path) && s.pathRank >= 1, merchant = person && ["佣兵团", "丹坊"].includes(path), alchemy = person && (path === "丹坊" || s.pill || clan === "药族"), western = z === "加玛" || z === "沙漠", north = z === "中州", west = person && (western || mobile && p >= 3), school = person && (path === "学院" || s.flags.includes("外院") || z === "黑角域"), inner = person && s.flags.includes("内院"), oasis = z === "沙漠" || s.route === "蛇人族", border = z === "兽域" || b, local = person && (north || mobile && p >= 5 || p >= 7 && merchant), known = s.contacts || [];
    const bins = [];
    function site(title, from, to, access, why, ordinary, people, weight = 3) {
      if (!access || t < from || t > to) return;
      const royal = b && ["太虚古龙", "天妖凰", "九幽地冥蟒", "七彩吞天蟒"].includes(sp);
      if ((royal || p >= 6) && ["魔兽山脉觅食", "兽域争食"].includes(title)) return;
      if ((royal || p >= 7 || s.lineage >= 2) && [
        "青山镇采药",
        "漠铁佣兵团",
        "蛇人族巡边",
        "沙漠商队",
        "乌坦城坊市",
        "加玛皇室悬赏",
        "迦南外院切磋",
        "内院赚火能",
        "天北城护送"
      ].includes(title))
        return;
      if (p >= 8 && ["云岚山试剑", "魔兽山脉寻宝", "四方阁擂台", "天目山血潭"].includes(title)) return;
      const cards = [];
      for (const [name, action, value, pass, again, can = true] of people) {
        if (p > ({ 穆蛇: 2, 云棱: 5, 范痨: 6, 凤清儿: 7, 九凤: 8, 魂风: 8, 妖啸天: 8 }[name] ?? 9) && /被|抢走|征走/.test(action))
          continue;
        if (!can || name === s.friend || typeof value === "number" && value < 0 && !s.exp) continue;
        const past = known.filter((c) => c.name === name);
        if (past.length) {
          if (!again || past.length !== 1 || s.returned || t - past[0].year < 2 || t - past[0].year > 24 || s.roundsLived - past[0].step < 2)
            continue;
          cards.push({ name, action: again[0], value: again[1], pass: again[2], repeat: true });
        } else cards.push({ name, action, value, pass, repeat: false });
      }
      if (cards.length) bins.push({ title, why, ordinary, cards, weight });
    }
    site(
      "米特尔拍卖场",
      -9,
      42,
      west,
      "加玛商路或跨城行商",
      [
        ["捡漏回气散", 14],
        ["抬价砸在手里", { rate: -3 }]
      ],
      [
        ["雅妃", "雅妃免了拍卖费", 18, "紫金卡", ["与雅妃合办拍卖会", { rate: 9 }, "紫金卡"], t >= -3],
        ["谷尼", "谷尼挑出假丹药", { sense: 1 }, "药材图谱", ["替谷尼鉴药", 26, "丹方残页"], t <= 18],
        ["海波东", "海波东封住药气", 21, "一缕寒气", null, t >= 3 && canon],
        ["米特尔·腾山", "米特尔·腾山买下魔核", 25, "紫金卡", null, merchant || p >= 3]
      ],
      merchant ? 6 : 3
    );
    site(
      "青山镇采药",
      -4,
      2,
      person && (z === "加玛" || mobile && p >= 1),
      "青山镇周边或外出护送",
      [
        ["挖到黄莲精", 16],
        ["误踩毒草", { armor: -4 }]
      ],
      [
        ["小医仙", "小医仙分你解毒散", { armor: 9 }, "药材图谱", null, t >= 0 && t <= 1],
        ["穆力", "穆力抢走药材", -13, null, null, t <= 1],
        ["赫蒙", "被赫蒙打下山坡", { armor: -6 }, null, null, t <= 1],
        ["姚先生", "姚先生高价收药", 22, "紫金卡", null, t <= 1]
      ]
    );
    site(
      "加玛炼药公会",
      -28,
      38,
      west && (alchemy || p >= 1 || merchant),
      "西北药市、丹坊或佣兵商队",
      [
        ["蹭到一炉丹气", 15],
        ["隔壁炸炉", { armor: -5 }]
      ],
      [
        ["法犸", "法犸指点控火", { pass: 3 }, "丹方残页", null, !!s.pill],
        ["奥托", "奥托教你辨药", { sense: 1 }, "药材图谱", ["帮奥托守住丹炉", 25, "丹方残页"]],
        ["弗兰克", "弗兰克评出上品药材", 22, "紫金卡"],
        ["雪魅", "雪魅借出药鼎", { rate: 6 }, "丹方残页", null, t >= 0 && alchemy],
        ["琳菲", "琳菲炸炉，殃及你", { armor: -6 }, null, ["琳菲赔你一瓶丹药", 34], t >= 0],
        ["夭月", "夭月拿糖丸换灵草", -8, null, ["夭月补送真丹药", 32], t >= 2 && t <= 14],
        ["柳翎", "与柳翎比试提纯", 23, "丹方残页", null, t >= 0 && !!s.pill]
      ],
      alchemy ? 7 : 2
    );
    site(
      "云岚山试剑",
      -12,
      7,
      west && ["宗门", "家族", "散修"].includes(path) && !s.hall,
      "云岚宗解散前，西北修士",
      [
        ["观剑阵悟道", 15],
        ["试剑负伤", { armor: -4 }]
      ],
      [
        ["云韵", "云韵指点御风", { rate: 7 }, "藏经令", ["随云韵练剑", { pass: 4 }], t >= -5],
        ["纳兰嫣然", "与纳兰嫣然过招", 22, "藏经令", null, t >= -2 && t <= 3],
        ["古河", "古河赏你一枚回气丹", 20, "丹方残页"],
        ["云棱", "被云棱逐下山", { armor: -6 }, null, null, t < 4]
      ]
    );
    site(
      "魔兽山脉觅食",
      -28,
      25,
      b && (home === "魔兽山脉" || z === "加玛"),
      "栖息在魔兽山脉的魔兽",
      [
        ["偷喝紫晶源", 17],
        ["踩中捕兽夹", { armor: -4 }]
      ],
      [
        ["紫晶翼狮王", "紫晶翼狮王分你紫晶源", 26, "兽血玉"],
        ["云韵", "被云韵一剑削秃", { armor: -7 }, null, null, t === 1],
        ["小医仙", "偷吃小医仙的药粉", -12, null, null, t === 1],
        ["小岚", "跟小岚找到山洞", 22, "药材图谱", null, t === 1]
      ]
    );
    site(
      "漠铁佣兵团",
      -3,
      4,
      west && s.route !== "蛇人族" && (oasis || merchant || mobile) && !s.yanDead && !s.clanSafe,
      "石漠城一带的商队、佣兵与游历者",
      [
        ["分到一枚魔核", 16],
        ["流沙埋了补给", { rate: -3 }]
      ],
      [
        ["萧鼎", "萧鼎加付护送赏金", 21, "佣兵委托", ["与萧鼎合开商路", { rate: 9 }, "佣兵委托"]],
        ["萧厉", "与萧厉对练雷斗气", { armor: 9 }, "佣兵委托", ["和萧厉联手夺旗", 27, "藏经令"]],
        ["雪岚", "雪岚带队反抢劫匪", 22, "佣兵委托"],
        ["青鳞", "青鳞领你绕过蛇巢", 19, "蛇纹令", null, t >= 0 && t <= 2]
      ],
      6
    );
    site(
      "沙漠商队",
      -24,
      32,
      oasis || west && merchant,
      "塔戈尔沙漠、石漠城或西北商线",
      [
        ["挖到沙中灵根", 17],
        ["吞了一嘴沙", { rate: -2 }]
      ],
      [
        ["海波东", "海波东卖你绿洲地图", 21, "一缕寒气", null, t < 2 && person],
        ["月媚", "月媚放行，带走灵果", 20, "蛇纹令", ["替月媚护住绿洲", 28, "蛇纹令"], t >= -12],
        [
          "墨巴斯",
          "闯进墨巴斯的哨岗",
          { armor: -6 },
          null,
          ["替墨巴斯夺回蛇卵", 33, "蛇纹令"],
          t >= -12
        ],
        ["古河", "古河拿丹药换水", 19, null, null, t === 2 && canon],
        ["白牙", "白牙抢走半袋魔核", -10, null, null, t >= 1 && t <= 3],
        ["绿蛮", "绿蛮出手拦下蛇群", { armor: 8 }, "药材图谱", null, t === 2]
      ]
    );
    site(
      "蛇人族巡边",
      -42,
      48,
      s.route === "蛇人族" || oasis && s.family === "蛇族",
      "蛇人族或沙漠蛇兽",
      [
        ["炼化蛇蜕", 16],
        ["蛇毒反噬", { armor: -5 }]
      ],
      [
        ["月媚", "随月媚夜巡绿洲", 23, "蛇纹令", ["月媚传授隐匿术", { rate: 10 }, "蛇纹令"], t >= -16],
        ["墨巴斯", "墨巴斯教你以鳞卸力", { armor: 10 }, "兽血玉", null, t >= -20],
        ["炎刺", "炎刺指点蛇魂修炼", { pass: 3 }, "蛇纹令", null, t >= -18],
        ["美杜莎", "美杜莎赐下蛇涎果", 29, "蛇纹令", null, t >= -24 && t < 2]
      ],
      6
    );
    site(
      "乌坦城坊市",
      -8,
      3,
      person && z === "加玛" && !s.clanSafe && !s.yanDead,
      "乌坦城迁族前，能到加玛坊市",
      [
        ["帮忙摆摊换灵液", 16],
        ["买到假魔核", { rate: -3 }]
      ],
      [
        ["萧媚", "与萧媚合买筑基灵液", 20, null, null, t >= -3],
        ["萧宁", "跟萧宁比试拳脚", { armor: 8 }, null, null, t >= -3 && p <= 2],
        ["奥巴帕", "奥巴帕雇你护送药材", 19, "佣兵委托", null, t <= 3],
        ["加列奥", "加列奥强收摊位费", -11, null, null, t >= -4 && t <= 0],
        ["加列毕", "加列毕高价收药", 21, "紫金卡", null, t <= 0],
        ["薰儿", "薰儿点破假功法", { sense: 1 }, null, null, t >= -3 && t <= 3]
      ],
      home === "乌坦城" ? 11 : 5
    );
    site(
      "加玛皇室悬赏",
      -26,
      38,
      person && z === "加玛" && p >= 1,
      "在加玛接榜，斗者以上",
      [
        ["护送药箱领赏", 16],
        ["追赶魔兽负伤", { armor: -5 }]
      ],
      [
        ["加刑天", "加刑天指点斗气护体", { armor: 10 }, "藏经令"],
        ["夭夜", "夭夜加付护送赏金", 21, "佣兵委托", ["夭夜邀你再护商队", 29, "佣兵委托"], t >= 0],
        ["木辰", "替木辰押送魔核", 19, "佣兵委托"],
        ["纳兰桀", "纳兰桀赏你一瓶灵液", 21, "紫金卡", null, t < 0 || t >= 4 && canon],
        ["幽海蛟兽", "帮幽海蛟兽敷药", 24, "兽血玉", null, t >= 0 && t <= 7 && alchemy]
      ],
      merchant ? 6 : 3
    );
    site(
      "花宗采药",
      12,
      48,
      canon && person && local && !s.hall && ["宗门", "散修", "丹坊", "佣兵团"].includes(path),
      "云韵师徒前往中州后，花宗外围历练",
      [
        ["采得一株雪莲", 17],
        ["花粉入眼", { armor: -4 }]
      ],
      [
        ["纳兰嫣然", "与纳兰嫣然平分灵药", 22, "药材图谱", ["纳兰嫣然陪你练剑", { pass: 4 }, "藏经令"]],
        [
          "云韵",
          "云韵替你挡下花雨",
          { armor: 10 },
          "藏经令",
          ["云韵点拨风系身法", { rate: 10 }, "藏经令"]
        ],
        ["花锦", "花锦没收整篓灵药", -13, null, null, t <= 14]
      ],
      5
    );
    site(
      "天蛇府寻蛇",
      -12,
      36,
      s.family === "蛇族" || s.route === "蛇人族" || s.body === "碧蛇三花瞳" || oasis && merchant,
      "蛇族、碧蛇三花瞳或往来沙漠的商队",
      [
        ["蛇涎草淬体", 16],
        ["误入毒蛇窝", { armor: -4 }]
      ],
      [
        ["绿蛮", "绿蛮教你辨认蛇毒", { sense: 1 }, "蛇纹令", ["帮绿蛮采回蛇涎草", 26, "药材图谱"]],
        ["白牙", "被白牙一尾巴扫飞", { armor: -6 }, null, ["跟白牙平分一窝蛇果", 32, "蛇纹令"]],
        ["青鳞", "青鳞放出蛇兽替你开路", 21, "蛇纹令", null, t >= 3 && t <= 11 && canon]
      ],
      5
    );
    site(
      "魔兽山脉寻宝",
      -16,
      21,
      person && (z === "加玛" || home === "魔兽山脉" || mobile && p >= 2),
      "魔兽山脉周边或接下远行委托",
      [
        ["采到紫灵晶", 17],
        ["误入狮穴", { armor: -5 }]
      ],
      [
        ["紫晶翼狮王", "紫晶翼狮王一吼震伤你", -11],
        ["云韵", "云韵出手逼退兽群", { armor: 10 }, "藏经令", null, t === 1],
        ["小医仙", "小医仙教你辨毒", { sense: 1 }, "药材图谱", null, t === 1],
        ["小岚", "跟小岚抢到一株灵药", 22, null, null, t === 1],
        ["穆蛇", "被穆蛇夺走药材", -12, null, null, t >= -3 && t <= 1]
      ],
      3
    );
    site(
      "迦南外院切磋",
      -24,
      48,
      school,
      "在迦南就学，或行经黑角域",
      [
        ["旁听斗技课", 15],
        ["擂台上摔伤", { armor: -4 }]
      ],
      [
        [
          "若琳",
          "若琳纠正斗气运转",
          { rate: 7 },
          "藏经令",
          ["若琳带你实战", { pass: 4 }],
          t >= -5 && t <= 21
        ],
        ["琥乾", "琥乾指点身法", { armor: 10 }, "藏经令"],
        ["琥嘉", "被琥嘉打下擂台", -11, null, ["扳回一局，赢过琥嘉", 30, "藏经令"], t >= 2 && t <= 5],
        ["吴昊", "陪吴昊练到脱力", 20, "藏经令", ["和吴昊搭档守擂", { pass: 4 }], t >= 2 && t <= 7],
        ["萧玉", "萧玉带你拆招", 21, null, null, t >= -2 && t <= 8 && !s.clanSafe && !s.yanDead],
        ["雪妮", "和雪妮组队夺旗", 21, "藏经令", null, t >= 0 && t <= 7]
      ],
      path === "学院" ? 7 : 3
    );
    site(
      "内院赚火能",
      -32,
      60,
      inner,
      "已通过迦南内院选拔",
      [
        ["替人占座赚火能", 14],
        ["被老生抢了火能", -9]
      ],
      [
        ["苏千", "苏千教你压制火毒", { pass: 3 }, "火能卡", ["苏千亲自替你淬体", 33, "火能卡"]],
        ["郝长老", "替郝长老清点药库", 18, "药材图谱"],
        [
          "紫妍",
          "紫妍把药材当零嘴吃",
          -11,
          null,
          ["拿糖丸跟紫妍换药材", 34, "药材图谱"],
          t >= 1 && t <= 7
        ],
        ["林焱", "帮林焱驱火毒", 24, "火能卡", null, t >= 3 && t <= 5 && (s.pill || s.fires.length)],
        ["韩月", "与韩月合力采灵药", 23, "一缕寒气", null, t >= 2 && t <= 7],
        ["柳擎", "接下柳擎一爪", { armor: 11 }, "火能卡", null, t >= 3 && t <= 7 && p >= 3],
        ["林修崖", "跟林修崖抢到修炼室", 26, "火能卡", null, t >= 3 && t <= 7],
        ["白程", "白程收走保护费", -13, null, null, t >= 4 && t <= 5]
      ],
      9
    );
    site(
      "黑角域竞拍",
      -18,
      18,
      person && (z === "黑角域" || mobile && p >= 3 || school && p >= 2),
      "黑角域行商、学院历练或跨城游历",
      [
        ["捡漏残卷", 17],
        ["拍到一瓶假丹", { rate: -4 }]
      ],
      [
        ["袁衣", "袁衣退回一半佣金", 20, "紫金卡", null, t <= 5],
        ["苏媚", "与苏媚合拍地阶残卷", { rate: 6 }, "藏经令", ["苏媚邀你共探遗迹", 29, "紫金卡"]],
        ["范痨", "被范痨夺走灵药", -13, null, null, t <= 5],
        ["鹰山老人", "鹰山老人识破赝品", { sense: 1 }, null, null, t >= 7 && t <= 10],
        ["斑老", "被斑老截了拍品", -10, null, null, t <= 6]
      ]
    );
    site(
      "圣丹城药市",
      -90,
      80,
      person && !s.hall && (home === "圣丹城" || alchemy && (north || p >= 3) || local && p >= 4 && !s.hall),
      "圣丹城本地、丹坊行商或中州历练",
      [
        ["买下变异药苗", 17],
        ["误服过期灵液", { armor: -5 }]
      ],
      [
        [
          "玄衣",
          "玄衣辨出药中暗毒",
          { sense: 1 },
          "药材图谱",
          ["玄衣教你温养药种", { rate: 8 }, "丹方残页"]
        ],
        ["玄空子", "玄空子指点灵魂修炼", { pass: 3 }, "丹方残页", null, alchemy],
        ["天雷子", "天雷子替你挡下丹雷", { armor: 10 }, null, null, p >= 4],
        ["叶重", "帮叶重挑出一株真药", 19, "药材图谱", null, t >= -20 && t <= 35],
        [
          "曹颖",
          "跟曹颖辨出灵魂印记",
          { sense: 1 },
          "丹方残页",
          ["与曹颖比试魂力", { pass: 4 }, "丹方残页"],
          t >= 8 && t <= 42 && s.sense >= 2
        ],
        ["丹晨", "和丹晨分一株灵药", 23, "药材图谱", ["丹晨回赠养魂丹", 35], t >= 9 && t <= 42],
        ["宋清", "宋清抢先买走药引", -9, null, null, t >= 8 && t <= 30],
        ["叶欣蓝", "替叶欣蓝运送药材", 20, "佣兵委托", null, t >= 11 && t <= 38]
      ],
      alchemy ? 8 : 3
    );
    site(
      "焚炎谷试火",
      -30,
      52,
      person && (local || alchemy && p >= 4) && (s.element?.includes("火") || s.fires.length || alchemy),
      "火属性、异火持有者或丹师途经中州",
      [
        ["吸收火山余热", 17],
        ["火毒灼伤经脉", { armor: -4 }]
      ],
      [
        ["唐震", "唐震指点控火", { pass: 3 }, "藏经令", ["唐震借你火池修炼", 34]],
        [
          "唐火儿",
          "与唐火儿比试控火",
          22,
          "丹方残页",
          ["替唐火儿稳住火候", { rate: 9 }, "丹方残页"],
          t >= 8 && t <= 45
        ],
        ["赤火长老", "赤火长老带路过火涧", 21, null, null, t >= -8 && t < 28]
      ]
    );
    site(
      "天北城护送",
      6,
      42,
      person && (home === "中州北域" || local && ["佣兵团", "散修"].includes(path)),
      "中州北域或能跨城接镖",
      [
        ["捡到商队遗落的魔核", 15],
        ["兽群冲散车队", { armor: -4 }]
      ],
      [
        ["韩雪", "护送韩雪，领双份酬金", 22, "佣兵委托", ["韩雪邀你领队押镖", 28, "佣兵委托"]],
        ["韩月", "韩月替你冻住伤口", { armor: 9 }, "一缕寒气", null, t >= 10],
        ["韩池", "韩池赠你一车药材", 24, "药材图谱"],
        ["洪辰", "洪辰出手震散车队", -12, null, null, t <= 10]
      ],
      path === "佣兵团" ? 7 : 3
    );
    site(
      "四方阁擂台",
      7,
      30,
      person && local && p >= 3,
      "在中州历练，至少大斗师实力",
      [
        ["观战悟招", 17],
        ["挑战落败", { armor: -5 }]
      ],
      [
        [
          "慕青鸾",
          "与慕青鸾比试身法",
          { rate: 7 },
          "星陨石",
          ["跟慕青鸾闯过星陨大阵", 31, "星陨石"],
          !s.hall
        ],
        ["凤清儿", "被凤清儿一翅扇下台", -12, null, null, t < 18],
        ["王尘", "扛住王尘一击", { armor: 11 }, null, null, t <= 14],
        ["唐鹰", "和唐鹰拆了十招", 23, "藏经令", null, t <= 18],
        ["雷尊者", "雷尊者示范雷步", { rate: 6 }, null, null, t <= 16]
      ]
    );
    site(
      "星陨阁寻药",
      -90,
      48,
      person && !s.hall && (local && (p >= 2 || path === "宗门") || alchemy && p >= 3 || s.disciple),
      "星陨阁开宗后，非魂殿一方",
      [
        ["采到星岩草", 16],
        ["困在星陨大阵", { rate: -3 }]
      ],
      [
        ["风闲", "风闲带你穿过星陨大阵", { rate: 7 }, "星陨石", ["替风闲守住阵眼", 32, "星陨石"]],
        [
          "慕青鸾",
          "慕青鸾分你一颗灵果",
          22,
          "星陨石",
          ["跟慕青鸾巡山", 30, "藏经令"],
          t >= 3 && t <= 45
        ],
        ["药尘", "药尘当场挑出错药", { sense: 1 }, "丹方残页", null, t < -50 && alchemy],
        [
          "天火尊者",
          "天火尊者教你凝火",
          { pass: 3 },
          "藏经令",
          null,
          t >= 15 && t <= 25 && canon && s.element?.includes("火")
        ]
      ]
    );
    site(
      "天目山血潭",
      -55,
      52,
      home === "天目山脉" || sp === "噬金鼠" || (north || border) && p >= 4 && p <= 7,
      "噬金鼠族地，或四阶以上在中州、兽域游历",
      [
        ["借血潭余热淬体", 17],
        ["火毒入体", { armor: -5 }]
      ],
      [
        ["金石", "金石指出避毒水道", 23, "血潭令", ["替金石镇守血潭", 30, "血潭令"]],
        ["金谷", "金谷指点音波防御", { armor: 10 }, "血潭令", ["替金谷守住潭口", { pass: 4 }, "血潭令"]],
        ["纳兰嫣然", "与纳兰嫣然合闯鼠潮", 25, null, null, t === 11 && canon]
      ],
      home === "天目山脉" || sp === "噬金鼠" ? 8 : 2
    );
    site(
      "兽域争食",
      -90,
      94,
      z === "兽域" && p >= 2 || b && p >= 5 && [
        "兽域",
        "天目山脉",
        "古龙岛",
        "天妖凰族地",
        "九幽黄泉",
        "冥蛇地脉",
        "骸骨山脉",
        "莽荒古域"
      ].includes(home),
      "魔兽觅食，或四阶以上修士进入兽域",
      [
        ["抢到一颗朱果", 16],
        ["误吞未熟的灵果", { armor: -4 }]
      ],
      [
        [
          "熊战",
          "跟熊战分食灵果",
          22,
          "兽血玉",
          ["替熊战守灵果林", 28, "兽血玉"],
          t >= 14 && t <= 45 && canon
        ],
        ["黑擎", "黑擎震落一树灵果", 20, null, null, sp !== "天妖凰" && p >= 3],
        ["九凤", "被九凤截走兽血", -10, null, null, t >= 5 && t < 19],
        [
          "金谷",
          "金谷带你挖到灵根",
          19,
          "药材图谱",
          ["替金谷守药田", 31, "血潭令"],
          sp === "噬金鼠" || home === "天目山脉"
        ],
        [
          "紫妍",
          "紫妍抢先吃光灵果",
          -11,
          null,
          ["跟紫妍平分一株灵药", 32],
          t >= 15 && t <= 21 && canon && sp !== "天妖凰"
        ],
        ["鹰凰", "被鹰凰的威压震伤", { armor: -5 }, null, null, p >= 4 && t < 18]
      ],
      2
    );
    site(
      "古龙岛雷池",
      -240,
      120,
      sp === "太虚古龙" || s.friend === "紫妍" && p >= 7 && canon && t >= 16,
      "太虚古龙，或与紫妍结交的高阶修士",
      [
        ["引雷锻体", 19],
        ["挨了一记黑魔雷", { armor: -5 }]
      ],
      [
        ["黑擎", "黑擎带你飞入雷池", 24, "龙岛雷珠", ["随黑擎横渡虚空", { pass: 4 }, "龙岛雷珠"]],
        ["烛离", "烛离指点龙体淬炼", { armor: 12 }, "龙岛雷珠", ["与烛离共炼黑魔雷", 35, "族纹拓片"]],
        [
          "紫妍",
          "紫妍分你龙血果",
          27,
          "兽血玉",
          null,
          t >= 16 && t < 37 && canon && !s.flags.includes("龙凰血脉")
        ],
        ["烛坤", "烛坤助你炼化雷力", { pass: 4 }, "龙岛雷珠", null, t >= 23 && t < 37 && canon]
      ],
      8
    );
    site(
      "妖凰族试翼",
      -180,
      92,
      sp === "天妖凰",
      "天妖凰本族",
      [
        ["吞服凰血", 18],
        ["逆风折翼", { armor: -5 }]
      ],
      [
        [
          "凤清儿",
          "与凤清儿争夺风眼",
          22,
          "兽血玉",
          ["与凤清儿合练风雷之力", { rate: 9 }, "藏经令"],
          t >= 5 && t < 18
        ],
        ["九凤", "九凤抢走你的凰血", -13, null, ["从九凤手里赢回凰血", 36, "兽血玉"], t >= 3 && t <= 18],
        ["凰天", "凰天指点妖凰翼", { rate: 6 }, "族纹拓片"],
        ["鲲凰", "鲲凰带你冲出乱流", { armor: 11 }, "兽血玉", null, t < 18],
        ["鹰凰", "替鹰凰巡视祖冢", 20, "族纹拓片", null, t < 18]
      ],
      8
    );
    site(
      "九幽黄泉潜修",
      -140,
      90,
      sp === "九幽地冥蟒" || home === "九幽黄泉",
      "地冥蟒一族或栖息在九幽黄泉",
      [
        ["寒泉淬骨", 17],
        ["寒毒侵体", { rate: -3 }]
      ],
      [
        ["妖啸天", "妖啸天征走一成精血", -10, null, null, t < 18],
        [
          "妖暝",
          "替妖暝引开寒流",
          24,
          "兽血玉",
          ["妖暝教你化解寒毒", { armor: 14 }, "一缕寒气"],
          t >= 19 && canon
        ],
        ["美杜莎", "美杜莎分你一滴蛇血", 25, "蛇纹令", null, t >= 19 && t <= 21 && canon],
        ["青鳞", "与青鳞合力驱蛇", 22, "蛇纹令", null, t >= 18 && t <= 19 && canon]
      ],
      8
    );
    site(
      "八族会武",
      -1600,
      -1001,
      !!clan || p >= 5,
      "千年前，八族弟子或斗王以上观战",
      [
        ["参悟残留斗气", 17],
        ["斗气余波震伤", { armor: -6 }]
      ],
      [
        ["古元", "古元指点族纹运转", { pass: 3 }, "族纹拓片", null, !!clan && clan !== "魂族"],
        ["萧玄", "萧玄演示三火合一", 25, "藏经令", null, t >= -1100 && clan !== "魂族" && !s.clanSafe],
        ["魂天帝", "被魂天帝的灵魂威压震伤", { armor: -7 }, null, null, clan !== "魂族" && p >= 4],
        ["虚无吞炎", "虚无吞炎吞掉丹火", { rate: -5 }, null, null, clan === "魂族"]
      ],
      6
    );
    site(
      "古界演武",
      -90,
      90,
      !s.hall && (clan === "古族" || person && !!clan && clan !== "魂族" && p >= 4),
      "古族子弟，或有资格观礼的其他古族后裔",
      [
        ["参悟族纹", 16],
        ["演武失手", { armor: -4 }]
      ],
      [
        ["古道", "古道指点族纹修炼", { pass: 3 }, "族纹拓片"],
        ["古元", "古元演示空间封锁", 24, "藏经令", null, p >= 6 && t < 37],
        [
          "古青阳",
          "跟古青阳练合击",
          { armor: 10 },
          "藏经令",
          ["随古青阳守界", 30, "族纹拓片"],
          t >= 4 && t <= 37
        ],
        ["古真", "古真传授卸力技巧", { armor: 10 }, "藏经令", null, t >= 7 && t <= 36],
        [
          "翎泉",
          "被翎泉拦在门外",
          { rate: -3 },
          null,
          ["和翎泉擂台再战", 31, "族纹拓片"],
          t >= 5 && t <= 20
        ],
        ["古妖", "与古妖切磋落败", -12, null, null, t >= 7 && t <= 22 && p >= 4]
      ],
      7
    );
    site(
      "药界辨药",
      -96,
      19,
      clan === "药族" || person && !!clan && s.pill >= 3 && clan !== "魂族",
      "药界尚在，药族子弟或受邀的古族丹师",
      [
        ["认出百年药根", 17],
        ["误采毒药", { armor: -4 }]
      ],
      [
        ["药丹", "药丹点破药性冲突", { sense: 1 }, "药材图谱"],
        ["万火长老", "万火长老示范分火", { pass: 3 }, "丹方残页"],
        ["药万归", "药万归扣下灵药", -12],
        ["药灵", "与药灵辨别残魂", { sense: 1 }, "丹方残页", null, t >= 9],
        ["药天", "与药天争得一株药王", 24, "药材图谱", null, t >= 8]
      ],
      9
    );
    site(
      "雷炎两族会武",
      -98,
      72,
      !s.hall && (["炎族", "雷族"].includes(clan) || person && !!clan && clan !== "魂族" && p >= 4),
      "雷族、炎族或受邀的古族后裔",
      [
        ["借雷火淬体", 17],
        ["雷火灼伤", { armor: -4 }]
      ],
      [
        ["雷赢", "雷赢指点雷体修炼", { armor: 11 }, "族纹拓片"],
        ["炎烬", "炎烬演示火焰融合", 22, "藏经令"],
        ["邙天尺", "邙天尺带你引雷淬体", 25, "藏经令", ["随邙天尺闯雷池", { pass: 4 }, "龙岛雷珠"]],
        ["火炫", "与火炫比试控火", 22, "藏经令", null, t >= 7 && t <= 25 && s.element?.includes("火")],
        ["火稚", "观摩火稚操控红莲业火", 23, null, null, t >= 9 && t <= 25]
      ],
      7
    );
    site(
      "魂族魂试",
      -80,
      19,
      clan === "魂族" || s.hall,
      "魂族子弟或已加入魂殿",
      [
        ["炼化无主残魂", 16],
        ["残魂反噬", { armor: -5 }]
      ],
      [
        ["魂虚子", "魂虚子指点炼魂", { sense: 1 }, "丹方残页"],
        ["魂灭生", "魂灭生收走半数魂珠", -12],
        ["魂玉", "跟魂玉争到一枚魂珠", 22, "族纹拓片", null, t >= 8 && t <= 17],
        ["魂风", "被魂风夺走魂核", -12, null, null, t >= 10 && t <= 18]
      ],
      8
    );
    return bins;
  }
  return { passes, places: places2 };
})();

// src/data/status.js
var StatusRules = (() => {
  const line = (entry, start, ranks, sites2, win, find, loss, asset, gain, friend, end, retire, art2, d, levels) => ({
    entry,
    start,
    ranks,
    sites: sites2,
    win,
    find,
    loss,
    asset,
    gain,
    friend,
    end,
    retire,
    art: art2,
    d,
    levels
  });
  const paths = {
    古龙岛: line(
      "返回古龙岛",
      "古龙族人",
      ["龙卫统领", "龙族长老", "太上长老"],
      ["虚空雷池淬体", "龙岛会武", "古龙传承", "龙族议事"],
      ["吞噬虚空雷霆", "击退来犯妖凰", "炼化龙皇精血", "开辟虚空龙界"],
      "吞炼雷髓",
      "黑魔雷反噬",
      "龙族雷池",
      "雷髓灌体",
      "古龙同族",
      "开辟古龙分岛",
      "隐入虚空雷池",
      "古龙秘印",
      { armor: 16 },
      [7, 8, 9]
    ),
    妖凰族: line(
      "回归天妖凰族",
      "妖凰族人",
      ["凰卫统领", "妖凰长老", "太上长老"],
      ["凰翼淬炼", "妖凰族比", "祖凰遗迹", "凰族会盟"],
      ["炼化天凰翎", "夺得族比首席", "唤醒祖凰虚影", "重开天凰秘境"],
      "凰血淬体",
      "祖火灼伤",
      "妖凰祖池",
      "吸收祖池凰血",
      "妖凰同族",
      "重建远古天凰一脉",
      "闭关妖凰祖地",
      "天凰振翼",
      { rate: 12 },
      [6, 8, 9]
    ),
    冥蛇族: line(
      "返回冥蛇地脉",
      "冥蛇族人",
      ["蛇卫统领", "冥蛇长老", "太上长老"],
      ["冥泉淬骨", "蛇族大比", "黄泉石碑", "冥蛇血祭"],
      ["汲取地脉寒气", "压服各脉强者", "悟出黄泉掌印", "唤醒远古蛇魂"],
      "炼化冥泉精血",
      "黄泉寒气入体",
      "冥泉支脉",
      "汲取九幽寒气",
      "冥蛇同族",
      "另立冥蛇王脉",
      "潜修九幽黄泉",
      "冥蛇吞灵",
      { pass: 5 },
      [6, 8, 9]
    ),
    吞天蟒: line(
      "追寻吞天蟒祖脉",
      "吞天蟒后裔",
      ["守巢护卫", "古蟒传人", "吞天蟒族老"],
      ["七彩蛇鳞", "蟒族古墓", "吞天蟒传承", "九彩血池"],
      ["炼化七彩鳞片", "吞噬古蟒精血", "引动先祖残魂", "九彩之力洗髓"],
      "吸收蛇祖精血",
      "异血反噬",
      "七彩石窟",
      "吸取七彩石灵气",
      "蛇族同伴",
      "重振吞天蟒一族",
      "沉眠于九幽黄泉",
      "吞天秘术",
      { rate: 14 },
      [6, 8, 9]
    ),
    兽域: line(
      "自立一方兽域",
      "一方兽王",
      ["兽域霸主", "万兽盟主", "兽域尊主"],
      ["兽王会战", "血脉威压", "万兽结盟", "远古兽藏"],
      ["降服邻域兽王", "震退兽潮", "统合三大兽群", "炼化圣兽遗骨"],
      "吞噬同阶魔核",
      "兽王围攻负伤",
      "兽域灵脉",
      "炼化兽域灵气",
      "兽王盟友",
      "建立万兽王庭",
      "开辟兽族秘境",
      "兽王领域",
      { power: 1 },
      [6, 8, 9]
    ),
    虚空: line(
      "独闯虚空乱流",
      "虚空行者",
      ["虚空领主", "空间尊者", "虚空圣者"],
      ["空间风暴", "虚空古迹", "远古空间锁", "虚空开界"],
      ["撕开风暴核心", "炼化古兽遗骸", "破开上古封印", "辟出独立空间"],
      "虚空雷霆炼体",
      "空间乱流重伤",
      "空间虫洞",
      "借空间潮汐淬体",
      "虚空同伴",
      "自立虚空一界",
      "归隐虚空深处",
      "空间绞杀",
      { pass: 5 },
      [7, 8, 9]
    ),
    客卿: line(
      "受邀出任客卿",
      "宗门客卿",
      ["首席客卿", "护宗尊者", "护宗圣者"],
      ["宗门论道", "宗门大阵", "空间遗迹", "开宗立派"],
      ["论道压服诸老", "修复护宗大阵", "夺下遗迹传承", "开辟宗门秘境"],
      "参悟天阶残卷",
      "强敌围攻负伤",
      "宗门秘境",
      "秘境闭关",
      "宗门供奉",
      "开创中州大宗",
      "闭关宗门秘境",
      "虚空封锁",
      { armor: 12 },
      [7, 8, 9]
    ),
    族脉: line(
      "修炼本族秘法",
      "嫡系传人",
      ["族中执事", "族中长老", "太上长老"],
      ["族纹淬炼", "祖地争锋", "血脉觉醒", "古界争夺"],
      ["炼化族纹", "独得祖地灵泉", "先祖血脉共鸣", "守住古界入口"],
      "族中强者传功",
      "族纹反噬",
      "祖地灵泉",
      "灵泉洗髓",
      "同族挚友",
      "开辟家族新界",
      "闭关祖地",
      "血脉秘印",
      { pass: 4 },
      [4, 8, 9]
    )
  };
  const houses = { 太虚古龙: "古龙岛", 天妖凰: "妖凰族", 九幽地冥蟒: "冥蛇族", 七彩吞天蟒: "吞天蟒" };
  const noble = (s) => !!houses[s.species] || s.minTier >= 4;
  const high = (s) => noble(s) || s.rank >= 6;
  const oldClan = (s) => !!s.clan && (s.clan !== "萧族" || s.fullBlood || s.clanSafe || s.bloodAwake);
  const broken = (s) => !!s.clan && s.year >= ({ 灵族: 16, 石族: 19, 药族: 20, 魂族: 23 }[s.clan] ?? Infinity) && !s.yanDead && !s.clanSafe && !s.ringOwner && !s.takenPill && !s.sealedJade && !s.otherEmperor && s.order !== "魂帝统治";
  const beastPaths = (s) => {
    const clan = houses[s.species];
    const a = clan ? [clan] : noble(s) ? ["远古遗种"] : s.rank >= 6 ? ["远古遗种"] : ["兽群", "领地", "远古遗种"];
    if (s.rank >= 5 || noble(s)) a.push("兽域");
    if (s.species === "太虚古龙" || s.rank >= 8) a.push("虚空");
    if (s.form && s.rank >= 6) a.push("客卿");
    if (s.form && s.rank < 6 && !noble(s)) a.push("散修");
    if (s.species === "七彩吞天蟒") a.push("远古遗种");
    return [...new Set(a)];
  };
  const home = (s) => ({ 古龙岛: "返回古龙岛", 妖凰族: "回归天妖凰族", 冥蛇族: "返回冥蛇地脉", 吞天蟒: "追寻吞天蟒祖脉" })[houses[s.species]];
  function choices(s, b) {
    if (b) return beastPaths(s);
    const elite2 = oldClan(s) && !broken(s) && (s.lineage >= 2 || s.blood >= 7);
    const a = elite2 || s.rank >= 6 ? ["散修"] : ["宗门", "佣兵团", "丹坊", "散修"];
    if (s.rank >= 6) a.push("客卿");
    if (s.clan && !broken(s)) a.push(oldClan(s) ? "族脉" : "家族");
    if (s.route === "蛇人族") a.push("蛇人部落");
    if (s.rank < 5 && s.flags.includes("外院")) a.push("学院");
    return a;
  }
  function floor(s, b) {
    if (paths[s.path]) return s.rank >= (b ? 9 : 11) ? 2 : s.rank >= 8 ? 1 : 0;
    if (b && ["领地", "兽群", "远古遗种"].includes(s.path))
      return s.rank >= 6 ? 3 : s.rank >= 4 ? 2 : s.rank >= 3 ? 1 : 0;
    return s.rank >= 7 ? 3 : s.rank >= 5 ? 2 : s.rank >= 3 ? 1 : 0;
  }
  const allowed = (s, name, b) => {
    if (!b)
      return !(s.rank >= 7 && /吃了.*假丹|坊市|拍卖场买到真货|药浴放成|练功时被雷/.test(name) || s.rank >= 9 && /被高阶魔兽|被魂殿抽|被偷袭/.test(name) || /同门/.test(name) && !["学院", "宗门", "家族", "族脉", "蛇人部落"].includes(s.path) || /帝品雏丹/.test(name) && s.year !== 21);
    if (high(s) && /配种|种兽|圈养|诱饵|宠物|坐骑|药桶|咬了口|舔空|当成|抓去|放血|误闯古龙|生了八只|低阶魔兽|偷吃|偷喝|争配偶|撑塌|混进|偷药|吃撑/.test(
      name
    ))
      return false;
    if (s.rank >= 8 && /被同族抽走精血|七品|六品|药铺|废丹|紫火|地心淬体乳|抢到一池|拍卖会/.test(name))
      return false;
    if (/龙凰精血/.test(name) && !["天妖凰", "太虚古龙"].includes(s.species)) return false;
    return true;
  };
  return { paths, houses, choices, high, noble, oldClan, broken, allowed, floor, home };
})();

// src/data/journeys.js
var Journeys = (() => {
  const paths = {
    ...StatusRules.paths,
    宗门: {
      entry: "拜入山门",
      start: "外门弟子",
      ranks: ["内门弟子", "真传弟子", "宗门长老"],
      sites: ["外门大比", "真传争夺", "长老试炼", "宗门传承"],
      win: ["夺得外门魁首", "夺下真传席位", "守住护山大阵", "开辟宗门分脉"],
      find: "藏经阁悟道",
      loss: "擂台落败",
      asset: "剑池",
      gain: "引剑气淬体",
      friend: "同门挚友",
      end: "接任掌门",
      retire: "退守藏经阁",
      art: "护山阵诀",
      d: { pass: 3 }
    },
    佣兵团: {
      entry: "加入佣兵团",
      start: "佣兵",
      ranks: ["领队", "副团长", "团长"],
      sites: ["护送商队", "魔核悬赏", "佣兵争榜", "开拓商路"],
      win: ["护送整队突围", "独得悬赏魔核", "击败敌团首领", "打通跨城商路"],
      find: "分得高阶魔核",
      loss: "兽潮重伤",
      asset: "佣兵驻地",
      gain: "佣兵团供奉魔核",
      friend: "佣兵搭档",
      end: "统领佣兵公会",
      retire: "经营佣兵客栈",
      art: "合击阵法",
      d: { armor: 8 }
    },
    丹坊: {
      entry: "入丹坊学艺",
      start: "药童",
      ranks: ["药材执事", "丹坊掌柜", "丹阁阁主"],
      sites: ["采药试炼", "鉴药大会", "丹坊争魁", "丹阁传承"],
      win: ["采回百年灵芝", "辨出变异药材", "夺得镇坊灵丹", "独得丹阁古方"],
      find: "药池洗髓",
      loss: "药气反噬",
      asset: "灵药园",
      gain: "药园灵果成熟",
      friend: "丹师挚友",
      end: "开创丹道世家",
      retire: "归乡开药铺",
      art: "辨药术",
      d: { sense: 1 }
    },
    家族: {
      entry: "回族修炼",
      start: "族中子弟",
      ranks: ["族卫统领", "家族供奉", "家族长老"],
      sites: ["族内大比", "族地守卫", "祖祠试炼", "分族立业"],
      win: ["夺得族比首席", "守住家族矿脉", "唤醒先祖印记", "独立开辟族地"],
      find: "祖祠传功",
      loss: "血池反噬",
      asset: "家族灵矿",
      gain: "独享灵矿供奉",
      friend: "同族挚友",
      end: "开创家族新脉",
      retire: "执掌家族坊市",
      art: "祖祠护印",
      d: { rate: 7 }
    },
    散修: {
      entry: "独自潜修",
      start: "散修",
      ranks: ["洞府主人", "散修盟主", "山主"],
      sites: ["荒山寻宝", "洞府争夺", "散修论道", "开辟福地"],
      win: ["破开洞府禁制", "夺得灵泉", "论道夺魁", "炼化山脉灵气"],
      find: "石壁参悟",
      loss: "闭关走火入魔",
      asset: "地心灵泉",
      gain: "灵泉洗髓",
      friend: "论道挚友",
      end: "自创功法，开坛授徒",
      retire: "隐居洞府",
      art: "敛息诀",
      d: { rate: 8 }
    },
    学院: {
      entry: "留院修行",
      start: "学院学员",
      ranks: ["强榜学员", "学院导师", "传功长老"],
      sites: ["同级擂台", "强榜挑战", "导师考核", "学院守卫"],
      win: ["擂台连胜", "越级夺榜", "获得传功资格", "守住学院秘境"],
      find: "导师灌顶",
      loss: "挑战失败负伤",
      asset: "修炼室",
      gain: "独占修炼室",
      friend: "同窗挚友",
      end: "另立修炼学院",
      retire: "回乡开设学堂",
      art: "斗气凝甲术",
      d: { pass: 3 }
    },
    蛇人部落: {
      entry: "加入部落卫队",
      start: "部落族卫",
      ranks: ["蛇卫统领", "部落首领", "蛇族长老"],
      sites: ["沙漠试炼", "争夺绿洲", "蛇魂祭典", "部落会盟"],
      win: ["带回沙漠灵果", "占领绿洲", "唤醒先祖蛇魂", "收服敌对部落"],
      find: "蛇池淬体",
      loss: "蛇魂反噬",
      asset: "蛇灵池",
      gain: "引池水蜕鳞",
      friend: "蛇卫挚友",
      end: "统合蛇人部落",
      retire: "退守绿洲",
      art: "蛇魂护体",
      d: { armor: 9 }
    },
    兽群: {
      entry: "加入同族兽群",
      start: "族群成员",
      ranks: ["巡山首领", "兽群首领", "一域兽王"],
      sites: ["兽群争食", "族群排位", "兽王之争", "万兽朝拜"],
      win: ["独吞首领口粮", "争得头领之位", "击败老兽王", "收服异族兽群"],
      find: "吞噬同阶魔核",
      loss: "争夺血食重伤",
      asset: "祖兽血池",
      gain: "兽群献祭精血",
      friend: "同族挚友",
      end: "建立万兽王庭",
      retire: "回归祖巢",
      art: "兽王威压",
      d: { armor: 9 }
    },
    领地: {
      entry: "独占山头",
      start: "独行魔兽",
      ranks: ["洞穴领主", "山脉霸主", "禁地之主"],
      sites: ["抢占巢穴", "领地扩张", "灵脉争夺", "兽域争霸"],
      win: ["击退闯巢魔兽", "夺回灵果林", "独占山脉灵脉", "吞并相邻兽域"],
      find: "偷吃守护灵果",
      loss: "领地失守负伤",
      asset: "兽骨洞",
      gain: "吸收兽骨精华",
      friend: "同族挚友",
      end: "划地立禁，独霸一域",
      retire: "守巢隐居",
      art: "领地感知",
      d: { rate: 9 }
    },
    远古遗种: {
      entry: "追寻祖兽血脉",
      start: "寻血魔兽",
      ranks: ["寻脉者", "祖兽传人", "始祖血裔"],
      sites: ["祖巢寻血", "祖兽试炼", "血脉争夺", "返祖大劫"],
      win: ["找到先祖遗蜕", "获得祖兽认可", "吞服祖兽精血", "熬过返祖雷劫"],
      find: "吸收祖巢灵气",
      loss: "异血反噬",
      asset: "化血池",
      gain: "血池洗练魔核",
      friend: "同族挚友",
      end: "重建远古兽族",
      retire: "重开祖兽秘境",
      art: "返祖秘术",
      d: { pass: 3 }
    }
  };
  const visits = {
    "-1000": "萧界求援",
    "-999": "寻访萧族余脉",
    "-90": "星陨阁求丹",
    "-50": "寻访药尊者",
    "-35": "追查黑戒",
    "-16": "搜寻遗戒",
    "-15": "萧家观礼",
    "-4": "乌坦城观礼",
    "-3": "萧家坊市寻宝",
    0: "萧家赴宴",
    1: "狮王洞寻宝",
    2: "沙漠夺火",
    3: "云岚宗观战",
    4: "驰援萧家",
    5: "内院寻火",
    6: "内院潜修",
    7: "黑角域争火",
    8: "云岚宗争宝",
    9: "加玛助阵",
    10: "探查岩浆世界",
    11: "争夺血潭名额",
    12: "叶家求药",
    13: "丹塔观赛",
    14: "闯亡魂山脉",
    15: "骸骨山脉夺宝",
    16: "古界观礼",
    17: "寻菩提古树",
    18: "支援天府联盟",
    19: "闯妖火空间",
    20: "药界救援",
    21: "古帝洞府夺宝",
    22: "驰援中州"
  };
  return { paths, visits };
})();

// src/data/items.js
var Vault = (() => {
  const arts = [], items = [];
  function school(origin, min, cond, group) {
    for (const [names, d] of group)
      for (const n of names.split("|")) arts.push([n, d, min, cond, origin]);
  }
  school("乌坦城", 0, "", [
    ["碎石掌|劈山掌", { power: 1 }],
    ["铁山拳", { rate: 10 }],
    ["爆步", { armor: 12 }]
  ]);
  school("云岚宗", 1, "风", [
    ["风推势|风灵分形剑", { armor: 16 }],
    ["风之极·落日耀", { power: 1, rate: 8 }],
    ["裂风旋舞", { pass: 5 }]
  ]);
  school("云岚宗护宗阵", 4, "", [["云烟覆日阵", { armor: 25, pass: 4 }]]);
  school("冰皇海波东", 2, "冰", [
    ["玄冰盾", { armor: 22 }],
    ["玄冰旋杀", { power: 1, pass: 4 }],
    ["玄冰龙翔", { power: 2 }],
    ["万花冰镜", { armor: 18, sense: 1 }]
  ]);
  school("兽域", 2, "", [
    ["紫晶封印", { pass: 6 }],
    ["狮王咆哮", { power: 1 }],
    ["紫晶翼", { armor: 15 }]
  ]);
  school("萧家", 2, "", [
    ["狂狮吟", { power: 1, rate: 6 }],
    ["怒狮狂罡", { armor: 18 }]
  ]);
  school("黑角域", 3, "", [
    ["雷蝠天翼", { armor: 24 }],
    ["血邪功", { rate: 18 }],
    ["大悲撕风手", { power: 2 }]
  ]);
  school("迦南学院", 3, "", [
    ["大裂岩", { power: 1, pass: 5 }],
    ["大裂劈棺爪", { armor: 16, pass: 4 }]
  ]);
  school("风雷阁", 4, "雷", [["雷神降临|雷神之怒", { power: 2 }]]);
  school("漠铁佣兵团·萧厉", 1, "雷", [["雷弧三段舞", { power: 1, armor: 8 }]]);
  school("风雷阁·凤清儿", 4, "风", [["风杀指", { power: 2, pass: 3 }]]);
  school("血宗·范痨", 3, "", [["血手印", { power: 1, pass: 4 }]]);
  school("冰河谷", 4, "冰", [
    ["冰尊劲", { armor: 20, rate: 8 }],
    ["冻天掌", { power: 2, pass: 3 }]
  ]);
  school("青鳞", 4, "蛇瞳", [["远古天蛇虚影", { power: 2, sense: 1 }]]);
  school("慕兰谷", 4, "", [["三兽蛮荒诀", { power: 2, rate: 6 }]]);
  school("地魔老鬼", 5, "冰", [["血寒极冻天", { pass: 8, power: 1 }]]);
  school("天冥宗", 6, "", [["天冥修罗手", { power: 2, rate: 12 }]]);
  school("丹塔·曹颖", 4, "灵魂", [["魂手印", { sense: 2, pass: 4 }]]);
  school("古族帝印诀", 5, "古族", [["翻海印", { power: 2, pass: 3 }]]);
  school("古族帝印诀", 6, "古族", [["覆地印", { armor: 20, power: 1 }]]);
  school("古族帝印诀", 7, "古族", [["湮天印", { power: 2, pass: 5 }]]);
  school("古族帝印诀", 8, "古族", [["古帝印", { power: 3, pass: 6 }]]);
  school("萧族", 6, "萧族", [["萧族族纹", { pass: 8, power: 1 }]]);
  school("魂殿", 5, "魂殿", [
    ["九森百噬魂", { rate: 18, sense: 1 }],
    ["万魂噬灵阵", { armor: 20, power: 1 }]
  ]);
  school("天妖凰族", 5, "天妖凰", [
    ["妖凰钟", { armor: 26 }],
    ["妖凰圣像", { ward: 1, power: 1 }]
  ]);
  school("黄泉妖圣", 6, "", [
    ["黄泉指", { power: 2 }],
    ["黄泉掌", { pass: 8, power: 1 }]
  ]);
  school("天妖凰族", 6, "天妖凰", [["妖凰翼", { armor: 26 }]]);
  school("中州秘藏", 6, "", [
    ["天雁九行翼", { armor: 24, rate: 10 }],
    ["炎玄爆", { power: 1, rate: 15 }]
  ]);
  function put(kind, source, lo, hi, names, d = {}, pct = 0, tag = "") {
    for (const name of names.split("|")) items.push({ name, kind, source, lo, hi, d, pct, tag });
  }
  const pill2 = (lo, hi, names, d, pct, tag) => put("丹药", "药铺与丹会", lo, hi, names, d, pct, tag);
  pill2(0, 0, "聚气散", { pass: 7 }, 36);
  pill2(0, 1, "筑基灵液", { rate: 12 }, 24);
  pill2(0, 2, "回春散|凝血散", { armor: 9 }, 9, "疗伤");
  pill2(0, 3, "回气丹|复气丹|蓄力丸", {}, 22);
  pill2(1, 3, "冰心丹|护脉丹", { pass: 4 }, 15);
  pill2(1, 5, "血莲丹", { armor: 12 }, 12, "护火");
  pill2(1, 5, "风行丹|速灵风丹", { armor: 13 }, 12);
  pill2(1, 5, "清心丹|醒神丹", { sense: 1 }, 10);
  pill2(2, 3, "三纹青灵丹", { pass: 6 }, 55);
  pill2(3, 3, "紫心破障丹", { pass: 7 }, 48);
  pill2(2, 5, "紫火丹|龙力丹", { power: 1 }, 14);
  pill2(2, 6, "复伤丹|生骨丹", { armor: 12 }, 14, "疗伤");
  pill2(3, 6, "复灵紫丹|破厄丹", { pass: 5 }, 18, "疗伤");
  pill2(4, 7, "地灵丹", { armor: 18 }, 26, "护火");
  pill2(4, 7, "阴阳玄龙丹", { ward: 1 }, 0, "龙吟");
  pill2(4, 7, "噬生丹", { scars: 1, power: 2 }, 42);
  pill2(5, 5, "斗灵丹", { pass: 7 }, 48);
  pill2(5, 7, "混元塑骨丹", { pass: 6 }, 34);
  pill2(6, 6, "皇极丹", { pass: 8 }, 42);
  pill2(6, 6, "破宗丹", { pass: 12 }, 22, "破境");
  pill2(6, 9, "化形丹", { rate: 12 }, 22, "化形");
  pill2(6, 8, "天魂融血丹|魂婴丹", { sense: 2 }, 20);
  pill2(6, 9, "清魂丹", { pass: 5 }, 24, "疗伤");
  pill2(7, 9, "阴阳命魂丹|茯苓青丹", { sense: 2 }, 18);
  pill2(7, 10, "生骨融血丹", { ward: 1 }, 18);
  pill2(8, 10, "一始丹|菩提丹", { pass: 9 }, 26, "破境");
  pill2(8, 11, "九色丹雷丹药|九品宝丹", { pass: 8 }, 30);
  pill2(9, 11, "九品玄丹|菩提大还丹", { ward: 1 }, 38);
  pill2(10, 11, "九品金丹", { pass: 12 }, 50);
  const herb = (lo, hi, names, d, pct = 12, tag = "药材") => put("药材", "万药斋与丹界", lo, hi, names, d, pct, tag);
  herb(0, 2, "紫叶兰草|洗骨花|凝血草|活气果|生骨花", { rate: 5 });
  herb(0, 3, "墨叶莲|蛇涎果|聚灵草|血莲精|冰灵焰草", { pass: 3 });
  herb(1, 4, "黄莲精|血精草|白兰果|紫蓝叶|厚土芝", { armor: 8 });
  herb(2, 6, "清体草|阴神花|沙之曼陀罗|六阶水属性魔核|地火莲子|冰火融魂果", { sense: 1 }, 16);
  herb(3, 7, "青焰草|佛心果|吸灵树脂|天麻翡石精|清心三叶草", { rate: 9 }, 16);
  herb(4, 8, "龙血芝|骨灵果|玄天青藤|血蟒枝|天翡果", { pass: 4 }, 20);
  herb(5, 9, "火灵根|火灵穗|万年青灵藤|雪骨参|灵魂婴果", { sense: 1 }, 23);
  herb(6, 11, "火阳灵叶|玉髓芝|天毒蝎龙兽魔核|菩提子|地心魂髓", { pass: 5 }, 25);
  herb(8, 11, "妖凰精血|远古龙凰精血|斗圣精血|九阶魔核", { power: 1 }, 32);
  const land = (lo, hi, names, d, pct, tag) => put("天材地宝", "山脉与古迹", lo, hi, names, d, pct, tag);
  land(0, 4, "伴生紫晶源|紫灵晶", { rate: 12 }, 25);
  land(0, 5, "魔兽晶核|青木仙藤", { armor: 10 }, 20);
  land(1, 8, "冰灵寒泉", { armor: 14 }, 20, "护火");
  land(1, 6, "青莲座", { rate: 16 }, 24);
  land(2, 6, "地心淬体乳|地心玉母", { pass: 6 }, 28);
  land(3, 7, "化形草", { sense: 1 }, 24);
  land(4, 8, "菩提化体涎|天山血潭精华", { pass: 7 }, 26, "疗伤");
  land(5, 9, "七彩原石|八彩原石|九彩原石", { pass: 6 }, 20, "蛇族");
  land(5, 9, "孕灵尘|魂婴果", { sense: 2 }, 25);
  land(6, 11, "黄泉妖圣精血|远古天凰精血|古龙精血", { power: 2 }, 26);
  land(7, 11, "天墓能量核|远古斗圣骨骸|灵魂本源", { pass: 8 }, 32);
  land(8, 11, "菩提心|九玄金雷|净莲妖圣残像", { pass: 10 }, 42);
  const gear = (kind, src, lo, hi, name, d, tag = "") => put(kind, src, lo, hi, name, d, 0, tag);
  gear("兵器", "萧炎", 1, 8, "玄重尺", { power: 1, rate: 8 }, "尺");
  gear("兵器", "云韵", 3, 9, "云韵的奇异长剑", { armor: 16, pass: 4 }, "风");
  gear("兵器", "纳兰嫣然", 1, 6, "纳兰嫣然的长剑", { armor: 12, rate: 8 }, "风");
  gear("兵器", "萧厉", 1, 6, "萧厉的长枪", { power: 1, pass: 3 }, "雷");
  gear("兵器", "美杜莎", 3, 9, "美杜莎的蛇形长剑", { rate: 14, power: 1 });
  gear("兵器", "薰儿", 2, 9, "薰儿的金色长鞭", { armor: 18, sense: 1 });
  gear("兵器", "林修崖", 2, 7, "林修崖的长剑", { armor: 16, power: 1 }, "风");
  gear("兵器", "柳擎", 3, 7, "裂山枪", { power: 2 });
  gear("兵器", "吴昊", 1, 7, "血色重剑", { power: 1, armor: 12 });
  gear("兵器", "魂殿", 5, 11, "魂殿锁链", { power: 1, sense: 2 }, "魂殿");
  gear("兵器", "魂天帝", 9, 11, "斩帝鬼血刃", { power: 3, scars: 1 }, "魂殿");
  gear("兵器", "拍卖场", 0, 5, "魔核长剑|魔核重剑", { power: 1 });
  gear("兵器", "黑角域", 2, 8, "寒铁重尺", { armor: 16 }, "尺");
  gear("兵器", "远古遗迹", 6, 11, "斗圣骨刃|远古巨斧", { power: 2, armor: 12 });
  gear("灵宝", "炼药师公会", 0, 5, "赤红药鼎|青铜药鼎", { rate: 10 }, "丹鼎");
  gear("灵宝", "药尘", 5, 11, "黑魔鼎", { pass: 6, sense: 1 }, "丹鼎");
  gear("灵宝", "韩枫", 4, 11, "万兽鼎", { rate: 18, pass: 4 }, "丹鼎");
  gear("灵宝", "唐震", 5, 11, "山熔鼎", { armor: 22, pass: 4 }, "丹鼎");
  gear("灵宝", "乌坦城", 0, 5, "低级纳戒|中级纳戒", { rate: 8 });
  gear("灵宝", "米特尔拍卖场", 1, 8, "高级纳戒|寒冰戒", { armor: 12, rate: 6 });
  gear("灵宝", "异火炼化", 1, 9, "纳灵", { sense: 1 }, "护火");
  gear("灵宝", "迦南学院", 1, 6, "青火晶卡|黑火晶卡", { rate: 15 });
  gear("灵宝", "魔兽山脉", 0, 5, "海之心甲", { armor: 22 });
  gear("灵宝", "黑角域", 3, 8, "残破古图", { sense: 1, pass: 4 }, "残图");
  gear("灵宝", "天妖傀秘法", 4, 8, "人妖傀|地妖傀", { armor: 20, power: 1 });
  gear("灵宝", "天妖傀秘法", 7, 11, "天妖傀", { ward: 1, power: 1 });
  gear("灵宝", "魂族", 7, 11, "死寂之门", { ward: 1, sense: 1 }, "魂殿");
  gear("灵宝", "中州遗迹", 5, 11, "空间玉简|空间卷轴", { ward: 1 });
  gear("灵宝", "远古遗迹", 7, 11, "天阶斗技光团|斗圣骨片", { pass: 7, rate: 9 }, "残卷");
  const start = items.length;
  pill2(0, 2, "增气散|气修丹", { rate: 8 }, 18);
  pill2(1, 4, "青芝火灵膏", { armor: 12 }, 22);
  pill2(1, 5, "清灵丹|复容丹", { sense: 1 }, 16, "疗伤");
  pill2(2, 4, "青灵丹", { pass: 4 }, 28);
  pill2(3, 6, "融灵丹|复魂丹", { sense: 1 }, 25, "疗伤");
  pill2(4, 6, "青冥寿丹", { rate: 10 }, 12, "延寿");
  pill2(4, 8, "蛇髓蜕骨丹|妖化丹", { power: 1 }, 25, "蛇族");
  pill2(5, 8, "火菩丹", { pass: 7 }, 32, "护火");
  pill2(7, 10, "炎魔清玄丹", { pass: 8 }, 28, "疗伤");
  pill2(8, 11, "菩提神丹", { pass: 10 }, 38, "破境");
  pill2(9, 11, "九阴黄泉丹", { sense: 2, pass: 6 }, 36);
  pill2(10, 11, "雷劫丹", { power: 2, pass: 9 }, 48);
  herb(0, 3, "三叶青芝|火莲果|千灵草|夜灵叶", { rate: 7 }, 14);
  herb(1, 4, "刺魂叶|紫轩草|修魔果|魔灵谷草", { sense: 1 }, 16);
  herb(2, 6, "青冥果|速龙涎|地心火芝|龙须冰火果", { pass: 5 }, 19);
  herb(4, 8, "养魂涎|玉骨果|血精妖果|蟒魂灵叶", { armor: 12 }, 23);
  herb(6, 10, "邪魂妖果|轮回草|绝魂草", { pass: 6 }, 28);
  for (const x of items.slice(start)) {
    x.reserve = true;
    x.source = "药族与炼药师秘藏";
  }
  const formulas2 = [
    "",
    "回春散 凝血散 回气丹 增气散",
    "筑基灵液 复气丹 蓄力丸 冰心丹 护脉丹 气修丹",
    "清心丹 醒神丹 复伤丹 生骨丹 青芝火灵膏",
    "聚气散 风行丹 三纹青灵丹 紫心破障丹 紫火丹 清灵丹 复容丹 青灵丹",
    "血莲丹 速灵风丹 复灵紫丹 融灵丹 复魂丹",
    "龙力丹 破厄丹 地灵丹 斗灵丹 混元塑骨丹 皇极丹 破宗丹 青冥寿丹 蛇髓蜕骨丹",
    "阴阳玄龙丹 噬生丹 化形丹 天魂融血丹 清魂丹 阴阳命魂丹 茯苓青丹 妖化丹 火菩丹",
    "生骨融血丹 魂婴丹 一始丹 菩提丹 九色丹雷丹药 炎魔清玄丹",
    "九品宝丹 九品玄丹 菩提大还丹 九品金丹 菩提神丹 九阴黄泉丹 雷劫丹"
  ];
  for (const x of items)
    if (x.kind === "丹药") {
      x.recipe = formulas2.findIndex((v) => v.split(" ").includes(x.name));
      if (x.recipe < 1) throw Error("缺少丹方品阶 " + x.name);
    }
  return { arts, items };
})();

// src/data/beasts.js
var Wild = {
  // 分类供轮盘分流，起步阶位按幼兽成长折算。龙兽是外形分组，不等同于古龙族籍。
  species: {
    走兽: [
      ["紫晶翼狮", 2, { rate: 20 }],
      ["雪魔天猿", 3, { power: 2 }],
      ["噬金鼠", 1, { rate: 18 }],
      ["远古龙熊", 4, { power: 2 }]
    ],
    飞禽: [
      ["蓝鹰", 1, { armor: 18 }],
      ["狮鹫兽", 2, { pass: 7 }],
      ["黑焰紫云雕", 3, { power: 1, armor: 10 }],
      ["天妖凰", 5, { rate: 22, power: 1 }]
    ],
    蛇族: [
      ["岩蛇", 1, { armor: 14 }],
      ["赤冰蛇", 1, { rate: 12 }],
      ["双头火灵蛇", 2, { power: 1, rate: 8 }],
      ["紫幽炎蛇", 4, { rate: 20 }],
      ["七彩吞天蟒", 5, { rate: 25 }],
      ["九幽地冥蟒", 4, { pass: 12 }]
    ],
    龙兽: [
      ["幽海蛟兽", 3, { armor: 22 }],
      ["天毒蝎龙兽", 4, { power: 2 }],
      ["太虚古龙", 6, { power: 2, armor: 15 }]
    ]
  },
  regions: {
    魔兽山脉: { rate: 12 },
    塔戈尔沙漠: { power: 1 },
    黑角域: { rate: 20, armor: -10 },
    兽域: { pass: 9 },
    天目山脉: { rate: 15 },
    骸骨山脉: { armor: 16 },
    莽荒古域: { rate: 23, armor: -12 },
    落神涧: { armor: 12 },
    古龙岛: { pass: 13 },
    冥蛇地脉: { rate: 24 },
    天妖凰族地: { power: 2 },
    地底岩浆: { rate: 22 },
    九幽黄泉: { pass: 12 },
    寒潭: { armor: 20 },
    地下暗河: { rate: 15 },
    丹界: { rate: 20 },
    加玛皇宫: { armor: 18 }
  },
  habitats: {
    紫晶翼狮: ["魔兽山脉", "兽域"],
    雪魔天猿: ["黑角域", "魔兽山脉"],
    噬金鼠: ["天目山脉", "兽域"],
    远古龙熊: ["丹界", "兽域", "莽荒古域"],
    蓝鹰: ["魔兽山脉", "黑角域"],
    狮鹫兽: ["黑角域", "魔兽山脉", "兽域"],
    黑焰紫云雕: ["魔兽山脉", "兽域"],
    天妖凰: ["天妖凰族地", "兽域", "骸骨山脉"],
    岩蛇: ["魔兽山脉", "黑角域"],
    赤冰蛇: ["魔兽山脉", "寒潭"],
    双头火灵蛇: ["地底岩浆", "塔戈尔沙漠"],
    紫幽炎蛇: ["塔戈尔沙漠", "地底岩浆"],
    七彩吞天蟒: ["塔戈尔沙漠", "九幽黄泉", "兽域"],
    九幽地冥蟒: ["冥蛇地脉", "九幽黄泉", "兽域"],
    幽海蛟兽: ["加玛皇宫", "寒潭", "地下暗河"],
    天毒蝎龙兽: ["落神涧", "兽域"],
    太虚古龙: ["古龙岛", "兽域", "黑角域"]
  },
  innate: {
    走兽: ["兽吼", "铜皮铁骨", "兽血沸腾"],
    飞禽: ["极速俯冲", "振翼避险", "御风"],
    蛇族: ["绞杀", "蜕皮脱险", "吞噬血脉"],
    太虚古龙: ["龙威", "虚空穿梭", "龙鳞护体"],
    天妖凰: ["凰鸣", "振翼避险", "御风"],
    九幽地冥蟒: ["阴寒吐息", "蜕皮脱险", "吞噬血脉"],
    幽海蛟兽: ["水柱冲击", "潜入深水", "水下吐纳"],
    天毒蝎龙兽: ["蝎尾剧毒", "鳞甲护体", "吞纳毒气"],
    噬金鼠: ["鼠潮音波", "钻地脱险", "吞金炼体"],
    雪魔天猿: ["狂暴", "铜皮铁骨", "吞纳寒气"],
    紫晶翼狮: ["紫火", "紫晶护体", "吸收紫晶源"],
    双头火灵蛇: ["喷吐岩浆", "钻入岩浆", "吞纳地火"],
    赤冰蛇: ["寒毒", "蜕皮脱险", "吞纳寒气"],
    岩蛇: ["岩缝伏击", "贴岩隐蔽", "吞吐地气"]
  },
  awaken: [
    ["兽火", { power: 1 }],
    ["嗅灵", { rate: 15 }],
    ["血脉威压", { power: 2 }],
    ["狂化", { power: 2, armor: -8 }],
    ["伤势再生", { armor: 20 }],
    ["吞噬魔核", { rate: 25 }],
    ["魔核淬体", { armor: 26 }],
    ["灵魂冲击", { power: 1, pass: 4 }],
    ["装死", { ward: 1 }],
    ["血脉返祖", { pass: 12 }],
    ["吞纳天地能量", { rate: 22 }],
    ["雷劫淬体", { pass: 10 }],
    ["虚空遁术", { armor: 22 }],
    ["古兽传承", { pass: 7, rate: 12 }]
  ],
  meet: [
    ["偷喝伴生紫晶源", 24, 1, 5],
    ["被佣兵当宠物抓走", -16, 1, 3],
    ["吃掉诱饵，没踩中陷阱", 12, 1, 4],
    ["被佣兵追着挖魔核", -12, 1, 4],
    ["抢到半颗活气果", 10, 1, 4],
    ["咬了口药鼎，崩掉两颗牙", -8, 1, 4],
    ["偷吃化形草的根", 19, 1, 5],
    ["掉进炼药师的药桶", 17, 1, 4],
    ["吞了枚同阶魔核", 16, 1, 9],
    ["吞了枚高阶魔核", 30, 1, 8],
    ["被低阶魔兽偷袭", -9, 1, 8],
    ["强吞异种精血", -15, 1, 8],
    ["抢到一整株地黄精", 14, 1, 5],
    ["捡到六阶魔兽的残骸", 26, 1, 5],
    ["被斗皇抓去当坐骑", -22, 2, 5],
    ["偷吃六品丹药", 28, 2, 6],
    ["吃了枚炸炉的废丹", -12, 1, 7],
    ["被炼药师放血炼丹", -22, 1, 7],
    ["被圈养，顿顿喂灵药", 19, 1, 6],
    ["舔空了炼药师的纳戒", 25, 1, 7],
    ["吞下化形雷劫的余雷", 23, 4, 8],
    ["同族争王，打断三根骨头", -14, 3, 8],
    ["抢下地心淬体乳", 30, 3, 8],
    ["偷吃一炉七品丹药", 27, 4, 8],
    ["被当成炼丹药材拍卖", -18, 2, 6],
    ["吞噬远古魔兽精血", 25, 4, 9],
    ["误闯古龙族禁地", -19, 4, 9],
    ["炼化斗圣遗骸", 35, 7, 9],
    ["被斗尊抓去看洞府", -20, 5, 7],
    ["被同族抽走精血", -17, 3, 9],
    ["越阶抢夺兽王之位", -16, 4, 9],
    ["吞噬八阶魔核", 28, 6, 8],
    ["炼化龙凰精血", 32, 7, 9],
    ["误闯空间裂缝", -20, 5, 9],
    ["硬接九色丹雷", 23, 7, 9],
    ["吞食菩提子", 25, 6, 9],
    ["争夺祖地失败", -15, 4, 9],
    ["血脉反噬", -12, 1, 9],
    ["抢到一池灵泉", 14, 1, 9],
    ["睡醒就突破了瓶颈", 18, 1, 9],
    ["吞噬同族残魂", 16, 1, 9],
    ["吃撑了，魔核开裂", -13, 1, 9],
    ["闯进一座上古兽墓", 27, 2, 9],
    ["误食剧毒灵果", -11, 1, 9],
    ["吃光一山灵药", 22, 1, 9],
    ["吞了颗变异魔核", 20, 1, 9],
    ["修炼时遭雷劈", -14, 1, 9],
    ["被同族拉去配种", 18, 1, 9, "成年"],
    ["配种三天，虚脱了", -12, 1, 9, "成年"],
    ["配种成功，血脉提纯", 28, 1, 9, "成年"],
    ["配种没轮上，灵果倒吃了三筐", 16, 1, 9, "成年"],
    ["争配偶，打输了", -18, 1, 9, "雄"],
    ["当上族里唯一的种兽", 26, 1, 9, "雄"],
    ["产下变异幼崽，血脉反哺", 32, 1, 9, "雌"],
    ["一窝生了八只，元气大伤", -20, 1, 9, "雌"],
    ["化形混进丹塔偷药", 23, 1, 9, "化形"],
    ["化形参加人类拍卖会，买下同族魔核", 19, 1, 9, "化形"],
    ["变回本体，撑塌了药铺", -12, 1, 9, "化形"],
    ["吞下一团紫火", 25, 1, 8, "魔兽山脉"],
    ["岩浆湖底吞食地火莲子", 27, 1, 9, "地底岩浆"],
    ["九幽黄泉淬体", 28, 1, 9, "冥蛇地脉"],
    ["虚空雷池淬体", 26, 1, 9, "古龙岛"],
    ["吸收兽冢残魂", 22, 1, 9, "兽域"]
  ]
};

// src/data/library.js
var Library = {
  realms: [
    "斗之气",
    "斗者",
    "斗师",
    "大斗师",
    "斗灵",
    "斗王",
    "斗皇",
    "斗宗",
    "斗尊",
    "斗尊巅峰",
    "半圣",
    "斗圣",
    "斗帝"
  ],
  human: [90, 360, 1080, 3600, 10800, 36e3, 108e3, 36e4, 108e4, 36e5, 108e5, 36e6],
  beast: [0, 100, 500, 2e3, 1e4, 5e4, 2e5, 1e6, 5e6, 2e7],
  // 名称、立即生效的属性、可选的权重。没有纯人物设定项。
  clans: {
    萧族: { rate: 15 },
    古族: { pass: 9 },
    魂族: { armor: 18 },
    炎族: { rate: 25 },
    雷族: { power: 2 },
    药族: { sense: 2, rate: 10 },
    灵族: { sense: 1, armor: 12 },
    石族: { armor: 25 }
  },
  homes: {
    乌坦城: { rate: 10 },
    青山镇: { armor: 12 },
    加玛圣城: { pass: 6 },
    石漠城: { power: 1 },
    黑角域: { rate: 20, armor: -10 },
    迦南城: { pass: 8 },
    圣丹城: { sense: 1 },
    中州北域: { armor: 16 },
    落神涧: { rate: 18 },
    天目山脉: { pass: 7 }
  },
  snake: {
    魅蛇部落: { rate: 18 },
    墨蛇部落: { armor: 20 },
    蛇人神殿: { pass: 9 },
    王族血脉: { power: 2 },
    沙漠散族: { rate: 25, armor: -8 }
  },
  affinities: {
    火属性: { rate: 15 },
    火中带木: { sense: 1 },
    木属性: { armor: 14 },
    风属性: { armor: 20 },
    雷属性: { power: 1, pass: 3 },
    土属性: { armor: 24 },
    冰属性: { pass: 7 },
    水属性: { rate: 12, armor: 8 },
    毒属性: { rate: 22, armor: -8 }
  },
  talent: {
    经脉堵塞: { rate: -22 },
    资质平平: { rate: 5 },
    上等根骨: { rate: 18 },
    百年一遇: { rate: 35 },
    千年一遇: { rate: 50 },
    天生斗脉: { rate: 65 }
  },
  body: {
    厄难毒体: { rate: 35, armor: -15 },
    碧蛇三花瞳: { power: 1, armor: 12 },
    天生寒脉: { pass: 6 },
    天生神力: { power: 2 },
    铜皮铁骨: { armor: 20 },
    灵魂变异: { sense: 2 },
    经脉宽阔: { rate: 18 },
    涅槃之体: { ward: 1 }
  },
  // 斗技、秘法与觉醒能力。power 是越阶时可抵消的境界差。
  arts: [
    ["吸掌", { rate: 10 }],
    ["吹火掌", { power: 1 }],
    ["八极崩", { power: 1, pass: 3 }],
    ["紫云翼", { armor: 18 }],
    ["三千雷动", { armor: 22 }, 3],
    ["焰分噬浪尺", { power: 2 }, 3],
    ["六合游身尺", { armor: 12, power: 1 }, 4],
    ["天火三玄变", { power: 2, pass: 4 }, 4, "火"],
    ["佛怒火莲", { power: 3 }, 3, "双火"],
    ["开山印", { power: 2 }, 4, "古族"],
    ["风之极·陨杀", { power: 2 }, 3, "风"],
    ["大天造化掌", { power: 3 }, 8],
    ["黄泉天怒", { power: 2, sense: 1 }, 8],
    ["大寂灭指", { pass: 12 }, 8],
    ["金刚琉璃身", { armor: 25 }, 6],
    ["三千雷幻身", { ward: 1 }, 5],
    ["弄焰诀", { rate: 25 }, 1, "火"],
    ["狮虎碎金吟", { power: 1 }, 2],
    ["玄阶身法", { armor: 15 }],
    ["地阶炼体术", { rate: 20, armor: 8 }, 3],
    ["五轮离火法", { power: 2, rate: 12 }, 5, "火"]
  ],
  methods: [
    ["黄阶低级", 5],
    ["黄阶中级", 8],
    ["黄阶高级", 12],
    ["玄阶低级", 16],
    ["玄阶中级", 20],
    ["玄阶高级", 25],
    ["地阶低级", 32],
    ["地阶中级", 40],
    ["地阶高级", 48],
    ["天阶低级", 60],
    ["天阶中级", 72],
    ["天阶高级", 90]
  ],
  // 仅列有实际来源或专属开盘条件的异火。不同火种给出不同效果。
  fires: {
    玄黄炎: { rate: 16 },
    万兽灵火: { power: 1, rate: 12 },
    阴阳双炎: { ward: 1 },
    幽冥毒火: { armor: 20 },
    青莲地心火: { rate: 25 },
    风怒龙炎: { pass: 9 },
    火山石焰: { power: 2 },
    火云水炎: { armor: 15, rate: 10 },
    海心焰: { power: 1, pass: 6 },
    陨落心炎: { rate: 35 },
    龟灵地火: { armor: 28 },
    九龙雷罡火: { power: 2, pass: 5 },
    骨灵冷火: { sense: 2, rate: 20 },
    九幽风炎: { pass: 12 },
    三千焱炎火: { ward: 2 },
    红莲业火: { power: 2, rate: 16 },
    九幽金祖火: { armor: 22, power: 1 },
    八荒破灭焱: { power: 3 },
    生灵之焱: { ward: 2 },
    金帝焚天炎: { pass: 15 },
    净莲妖火: { rate: 55, power: 2 },
    虚无吞炎: { rate: 60, pass: 10 }
  },
  // 第三个值为按境界折算的修为占比，正负均取真实数额。
  encounters: [
    ["捡漏聚气散", 16, 0, 0],
    ["偷吃筑基灵液", 22, 0, 0],
    ["测验垫底，罚练三个月", 14, 0, 2],
    ["药浴放成了辣椒汤", -8, 0, 3],
    ["服下回气丹", 9, 0, 3],
    ["借高阶魔核修炼", 15, 0, 5],
    ["误食伴生紫晶源", 26, 1, 6],
    ["被佣兵团当成探路的", -12, 0, 4],
    ["闭关被隔壁炸炉打断", -9, 0, 8],
    ["吞了颗假丹药", -10, 0, 5],
    ["炼化冰灵寒泉", 19, 1, 6],
    ["黑吃黑，抢到魔核", 23, 1, 7],
    ["拍卖场买到真货", 18, 0, 7],
    ["地心淬体乳泡澡", 28, 1, 8],
    ["被高阶魔兽拍进山里", -18, 1, 7],
    ["捡到斗王遗骨", 15, 1, 5],
    ["被偷袭，根基受损", -21, 0, 10],
    ["蹭到一次心火淬体", 21, 2, 7],
    ["替炼药师扛丹雷", -16, 3, 9],
    ["破宗丹当糖豆吃", 25, 6, 6],
    ["闯入斗尊洞府", 27, 4, 8],
    ["被空间风暴卷走", -23, 4, 11],
    ["吸收远古精血", 30, 4, 11],
    ["菩提子淬体", 24, 6, 11],
    ["吞下九色丹雷", 34, 7, 11],
    ["被魂殿抽走部分灵魂", -25, 3, 10, "魂殿"],
    ["吸收天墓能量核", 32, 8, 11, "天墓"],
    ["斗圣骨骸淬体", 38, 7, 11],
    ["强行炼化半圣精血", -18, 5, 8],
    ["虚空乱流淬体", 19, 7, 11],
    ["炼化菩提心", 44, 8, 11],
    ["九转凝练失败", -14, 9, 9],
    ["服下九品宝丹", 30, 8, 11],
    ["误吞帝品雏丹的丹气", 28, 10, 11],
    ["炼化妖火余烬", 23, 7, 11, "妖火"],
    ["修炼时走火入魔", -14, 0, 11],
    ["捡到前人修炼手札", 12, 0, 11],
    ["强者传功", 25, 0, 11],
    ["强行冲关，经脉受损", -19, 0, 11],
    ["引天地能量入体", 11, 0, 11],
    ["越级吞丹，差点撑死", -15, 0, 11],
    ["同门切磋，临场顿悟", 16, 0, 11],
    ["练功时被雷劈中", -11, 0, 11]
  ]
};

// src/engine/stats.js
var L = Library;
var W = Wild;
var V = Vault;
var S = StatusRules;
var J = Journeys;
var E = Encounters;
var H = History;
var cn = "零一二三四五六七八九十";
var lords = { 太虚古龙: "龙兽", 天妖凰: "飞禽", 九幽地冥蟒: "蛇族" };
var B = (s) => s.route === "魔兽" || !!lords[s.route];
var snake = (s) => s.route === "蛇人族";
var seq = (n) => Array.from({ length: n }, (_, i) => i);
var need = (s) => s.upper ? [1e3, 5e3, 25e3, 8e4, 2e5, 6e5, 15e5, 5e6][s.upperRank] : s.emperor ? 0 : (B(s) ? L.beast : L.human)[s.rank] || 0;
var level = (s) => !need(s) ? 0 : Math.min(9, 1 + Math.floor(s.exp * 9 / need(s)));
var large = (s) => s.upper ? H.realms[s.upperRank] : s.emperor ? "斗帝" : s.rank < 0 ? "" : B(s) ? cn[s.rank] + "阶" : L.realms[s.rank];
function realm(s) {
  if (s.rank < 0) return "";
  if (s.upper) return H.realms[s.upperRank];
  if (s.emperor) return "斗帝";
  if (B(s)) return large(s) + "魔兽" + (s.rank === 9 && s.exp >= need(s) ? "巅峰" : "");
  if (s.rank === 11 && s.exp >= need(s)) return "九星斗圣巅峰";
  const n = level(s);
  if (s.rank === 0) return cn[n] + "段斗之气";
  if (s.rank === 9) return cn[n] + "转斗尊巅峰";
  if (s.rank === 10) return ["初级", "中级", "高级"][Math.floor((n - 1) / 3)] + "半圣";
  return cn[n] + "星" + large(s);
}
var spirit = (s) => ["凡境", "灵境", "天境", "帝境"][s.soul];
var str = (s) => s.rank < 0 ? 0 : B(s) ? s.rank : s.rank <= 8 ? s.rank : s.rank <= 10 ? 8 : 9;
var titleAt = (t) => world36(typeof t === "object" ? t : null) || H.read(typeof t === "object" && t ? t : { year: t, flags: [], fires: [] });
var stamp = H.when;
var plus = (n) => n > 0 ? "＋" + n : "－" + Math.abs(n);
var clamp = (n, a, b) => Math.min(b, Math.max(a, n));
var word = new Uint32Array(1);
function random() {
  return globalThis.crypto?.getRandomValues ? globalThis.crypto.getRandomValues(word)[0] / 4294967296 : Math.random();
}
var statNames = {
  herbs: "灵草",
  elixirs: "灵丹",
  silver: "商金",
  renown36: "志业",
  rate: "修炼",
  pass: "破境",
  armor: "防御",
  sense: "感知",
  power: "战力",
  ward: "免死",
  scars: "暗伤",
  pill: "丹药品级",
  soul: "灵魂境界"
};
function statsText(d) {
  return Object.entries(d || {}).map(
    ([k, v]) => statNames[k] + plus(v) + (k === "rate" ? "%" : k === "ward" ? "次" : k === "power" ? "点" : "")
  ).join("，");
}
var initial = () => ({
  day: 0,
  herbs: 1,
  elixirs: 0,
  pupil: 0,
  sect: 0,
  bonds: {},
  pieces: 0,
  silver: 0,
  renown36: 0,
  chapter36: 0,
  yanDelta: 0,
  nalanDelta: 0,
  lotus: 0,
  route: "",
  year: null,
  age: null,
  rank: -1,
  exp: 0,
  scars: 0,
  fails: 0,
  losses: 0,
  rate: 0,
  pass: 0,
  armor: 0,
  sense: 0,
  power: 0,
  ward: 0,
  soul: 0,
  pill: 0,
  flags: [],
  skills: [],
  fires: [],
  loot: [],
  path: "",
  office: "",
  standing: 0,
  pathRank: 0,
  owned: "",
  past: [],
  contacts: [],
  travels: 0,
  enmity: 0,
  merit: 0,
  method: "",
  grade: -1,
  form: false,
  dead: false,
  emperor: false,
  ended: false,
  ending: "",
  roundsLived: 0
});
var flag = (s, x) => s.flags.includes(x);
var learnt = (s, n) => s.skills.some((x) => x.name === n);
var rate = (s) => Math.max(
  25,
  100 + s.rate + 4 * s.pill + 3 * s.sense + 5 * s.soul + (s.rank < 5 ? privilege(s) * 3 : 0)
);
var capRank = (s) => s.rank === (B(s) ? 9 : 11);
var human = (s) => ["人类", "萧族", "远古族裔"].includes(s.route);
var deadlines = [21, 26, 32, 40, 50, 65, 85];
var redline = (s) => human(s) && s.rank >= 0 && !s.upper && !s.emperor ? deadlines[s.rank] ? deadlines[s.rank] + (s.extraYears || 0) + (s.deadlineDelay || 0) : 0 : 0;
var privilege = (s) => Math.min(
  10,
  (s.clan === "萧族" ? s.fullBlood ? 8 : s.reverted ? 4 : 0 : s.blood || 0) + (s.lineage || 0)
);
function stepYears(s) {
  if (B(s)) return [0, 2, 3, 4, 6, 9, 14, 23, 38, 60][s.rank];
  return [1, 1, 1, 2, 3, 5, 8, 12, 18, 26, 38, 60][s.rank];
}
var saintWait = (s) => s.emperorMark || flag(s, "古帝传承") || flag(s, "帝品雏丹") || s.clanRelic ? 12 : B(s) ? 110 : 90;
var yearsLeft = (s) => !capRank(s) || s.emperor ? 0 : Math.max(0, saintWait(s) - (s.age - (s.since ?? s.age)));
var limitsName = ["斗者", "斗师", "大斗师", "斗灵", "斗王", "斗皇", "斗宗"];

// src/engine/options.js
var q = (id, title, options, parent = 0, why = "") => ({
  id,
  title,
  options: options.filter(Boolean).filter((o2) => o2.w > 0),
  parent: parent || null,
  why
});
var qChoice = (id, title, options, parent = 0, why = "") => ({
  id,
  title,
  options: options.filter(Boolean).filter((o2) => o2.w > 0),
  parent: parent || null,
  why,
  choose: true
});
function o(label, f, w = 1, desc = "") {
  return { label, f, w, desc };
}
function buff(name, d, w = 1, extra = {}, desc = "") {
  return o(name, { d, ...extra }, w, desc);
}
var skill = (name, d, w = 1, extra = {}, desc = "") => buff(name, d, w, { skill: name, ...extra }, desc);
var field = (name, key, value, desc, w = 1, d) => o(name, { set: { [key]: value }, ...d ? { d } : {} }, w, desc);
var optionsOf = (obj, key, extra = () => ({})) => Object.entries(obj).map(([name, d]) => buff(name, d, 1, { set: { [key]: name }, ...extra(name) }));
function xp(s, label, p, w = 1, extras = {}, desc = "") {
  let v = prop(s, p);
  if (p < 0) {
    if (!s.exp) return null;
    v = -Math.min(v, s.exp);
  }
  return o(label + "，修为" + plus(v), { xp: v, ...extras }, w, desc);
}
function die(s, reason, w = 1) {
  if (s.ward > 0) return o(reason + "，免死一次", { d: { ward: -1 } }, w, "免死次数－1，继续修炼");
  return o(reason + "，身亡", { death: reason }, w, "身亡，停止抽取");
}

// src/story/school.js
var bounded = (n) => clamp(n, 0, 100);
function change(h, power, trust, text, patch = {}) {
  return {
    ...h,
    power: bounded(h.power + power),
    trust: clamp(h.trust + trust, -100, 100),
    log: [...h.log, text].slice(-6),
    ...patch
  };
}
function ageHouse(h, years, age) {
  const time = h.remainder + years, seasons = Math.floor(time / 3);
  const result = { ...h, remainder: time % 3 };
  if (!seasons || h.verdict === "归隐") return result;
  const delta = seasons * (h.trust < 0 ? -3 : h.trust >= 25 ? 5 : 2);
  const power = bounded(h.power + delta);
  if (power === h.power) return result;
  const text = `${age}岁 · ${delta > 0 ? "门人招收新徒" : "门人离散"}，门势 ${h.power} → ${power}`;
  return change(result, delta, 0, text);
}
function* summons(s, parent) {
  const a = s.ancestry, generation = (a.generation || 1) + 1;
  const h = {
    generation,
    path: a.path,
    caretaker: a.heir ? `${a.heir}一脉` : "藏经阁执事",
    power: bounded(12 + 6 * a.sect + 4 * a.pupil),
    trust: Math.trunc((a.trust || 0) / 2) + ({ 复宗: 12, 接引: 20, 研读: 5, 封存: -8 }[s.inheritance] || 0),
    remainder: 0,
    log: [`${s.age}岁 · ${s.inheritance}，${a.verdict ? "前世两门" + a.verdict : "故人重聚"}`]
  };
  const option = (title, d, p, t, story) => buff(
    title,
    d,
    1,
    { set: { oldSect: change(h, p, t, story) } },
    `门势 ${p > 0 ? "+" : ""}${p} · 信任 ${t > 0 ? "+" : ""}${t}`
  );
  yield qChoice(
    "summons",
    "故人归山 · 雪夜叩门",
    [
      option("留下抄录散卷", { sense: 1 }, 6, 12, "你与执事对坐到天亮，补齐了散卷。"),
      s.silver >= 15 && option("赎回寄卖的门匾", { silver: -15 }, 18, 25, "铜匾重新挂上山门，旧徒循名归来。"),
      s.herbs >= 2 && option("为病徒送药", { herbs: -2 }, 10, 30, "病徒痊愈，自请守山。"),
      option("拿走最后一箱商金", { silver: 25 }, -12, -45, "你带走窖银，守山人只好典当冬衣。"),
      option("劝门人迁居山下", { armor: 5 }, -6, 5, "旧徒迁入山下村落，替乡人守夜。")
    ],
    parent,
    `雪里站着${h.caretaker}的传人。他把一册浸湿的账本递给你。
“山上还有十七户人家。天亮前，得有人拿个主意。”
门势 ${h.power} · 信任 ${h.trust}，两项都会影响稍后的会盟。`
  );
}
function* reckoning(s, parent) {
  const h = s.oldSect;
  const chance2 = clamp(Math.round(25 + h.power / 2 + h.trust + (s.vocation === h.path ? 10 : 0)), 5, 95);
  const verdict = (v, t, story) => ({ set: { oldSect: change(h, 0, t, story, { verdict: v }) } });
  const turn = yield qChoice(
    "assembly",
    "山门大会 · 半枚旧印",
    [
      buff("合印，请众人表决", {}, 1, { next: "vote" }, `同盟机会 ${chance2}%，失败将决裂`),
      buff(
        "交还账册，各立门户",
        { pass: 2 },
        1,
        verdict("独立", 10, "两门各自立派，约定互通书信。"),
        "两门独立，信任 +10"
      ),
      buff(
        "封印归山，不问世事",
        { sense: 2 },
        1,
        verdict("归隐", 0, "旧印埋入松下，门人不再招徒。"),
        "归隐后门势不再变化"
      )
    ],
    parent,
    `执事将半枚旧印摆在案上。“师祖留下的另一半，可还在你手里？”
${h.log.at(-1)}
门势 ${h.power} · 信任 ${h.trust} · 同志向额外增加 10 个百分点。`
  );
  if (turn.f.next !== "vote") return;
  yield q(
    "vote",
    "旧印重合 · 门人表决",
    [
      buff(
        "百灯齐明，订立同盟",
        { pass: 4 },
        chance2,
        verdict("同盟", 20, "一盏盏灯亮了起来，守山人结为同盟。"),
        "休整时可请旧门护道一次"
      ),
      buff(
        "众人离席，两门决裂",
        { armor: -3 },
        100 - chance2,
        verdict("决裂", -40, "执事熄了灯，留下二十商金的旧账。"),
        "休整时可用 20 商金化解旧怨"
      )
    ],
    turn.round,
    `同盟机会 ${chance2}%`
  );
}

// src/engine/calendar.js
var DAYS_PER_YEAR = 360;
var DAYS_PER_MONTH = 30;
function advanceCalendar(state, effect) {
  const years = effect.dt || 0;
  const days = effect.days || 0;
  if (!Number.isSafeInteger(years) || years < 0 || !Number.isSafeInteger(days) || days < 0)
    throw Error("行动耗时无效");
  const offset = (state.day || 0) + days;
  return { years: years + Math.floor(offset / DAYS_PER_YEAR), day: offset % DAYS_PER_YEAR };
}
function dateLabel(state) {
  if (state.year == null) return "尚未降生";
  const day = state.day || 0;
  return `纪年${state.year}年 · ${Math.floor(day / DAYS_PER_MONTH) + 1}月${day % DAYS_PER_MONTH + 1}日`;
}

// src/engine/world.js
var profiles = [
  ["纳兰嫣然", 0, 7, 4, "云岚山", "花宗"],
  ["紫妍", 5, 27, 4, "迦南学院", "古龙岛"],
  ["小医仙", 1, 6, 5, "青山镇", "厄难毒域"],
  ["雅妃", 0, 4, 2, "乌坦城", "米特尔商会"]
];
function worldStep(before, s) {
  if (s.year == null || s.year < 0) return;
  const previous = before.world;
  const people = { ...previous?.people };
  const news = [...previous?.news || []];
  const report = (t, text) => news.push(`第${t}年 · ${text}`);
  for (let t = Math.max(0, (before.year ?? -1) + 1); t <= Math.min(s.year, 48); t++) {
    for (const [name, start, base, gain, home, away] of profiles) {
      if (t < start) continue;
      const old = people[name];
      const close = (before.bonds[name] || 0) >= 30;
      const support = close ? 1 : 0;
      let progress = (old ? old.progress + gain : base) + support;
      if (name === "纳兰嫣然" && t === 4 && before.nalanWon) progress += 10;
      if (name === "紫妍" && t === 16 && before.hermit) progress += 12;
      if (name === "小医仙" && t === 12 && !close) progress -= 8;
      const place = name === "纳兰嫣然" && before.cloudSafe ? home : t >= start + 8 ? away : home;
      const rank = Math.min(9, Math.floor(progress / 10));
      if (old && place !== old.place) report(t, `${name}离开${old.place}，前往${place}`);
      if (old && rank > old.rank && rank >= 7)
        report(t, `${name}晋入${["斗宗", "斗尊", "斗圣"][rank - 7]}${close ? "，书信致谢" : ""}`);
      people[name] = { progress, place, rank };
    }
  }
  const allies = Object.entries(people).filter(([name, p]) => p.rank >= 7 && (s.bonds[name] || 0) >= 30).map(([name]) => name);
  const strength2 = before.year >= 22 && previous ? previous.strength : s.hero.progress + allies.length * 3 + (s.oath ? 5 : 0) + (s.coalition ? 2 : 0);
  const eligible = s.year >= 22 && H.canon(s);
  const ascended = eligible && (s.rescuedYan || previous?.ascended || !previous?.standoff && strength2 >= 100);
  const standoff = eligible && !ascended;
  if (ascended && !previous?.ascended)
    report(22, s.rescuedYan ? "群雄护道，萧炎重续帝路" : "异火聚首，萧炎踏入帝境");
  if (standoff && !previous?.standoff) report(22, "古帝传承中断，天府急召援军");
  if (s.yanDead && !before.yanDead) report(s.year, "萧炎陨落，各方争夺遗火");
  for (const n of s.fires) if (!before.fires.includes(n)) report(s.year, `你收服了${n}`);
  return { people, news: news.slice(-12), allies, strength: strength2, ascended, standoff };
}

// src/engine/effects.js
function apply(s, o2) {
  const f = o2.f;
  const a = { ...s, flags: [...s.flags], skills: [...s.skills], fires: [...s.fires] };
  const calendar = advanceCalendar(s, f);
  if (f.dt || f.days) a.day = calendar.day;
  const elapsedYears = calendar.years;
  if (elapsedYears) {
    a.year += elapsedYears;
    a.age += elapsedYears;
    a.roundsLived++;
    const until = {
      药老认可: 1,
      萧炎旧识: 2,
      云岚宗通缉: 8,
      萧家恩人: 9,
      萧家仇敌: 8,
      磐门援手: 8,
      救援药老: 14,
      天府援军: 18,
      菩提心印: 19,
      药族引荐: 20,
      古帝玉线索: 21,
      炎盟庇护: 22
    };
    a.flags = a.flags.filter((x) => !(x in until) || a.year <= until[x]);
  }
  if (f.jump) {
    if (f.jump <= s.year) throw Error("逆行");
    const elapsed = f.jump - s.year;
    a.age += f.stasis ? Math.min(1, elapsed) : elapsed;
    if (f.stasis) a.sealedYears = (s.sealedYears || 0) + Math.max(0, elapsed - 1);
    a.year = f.jump;
    a.day = 0;
  }
  if (f.set) Object.assign(a, f.set);
  if (elapsedYears && s.sect && a.roundsLived % 5 === 2) a.silver += 5 * s.sect;
  const ties = { ...f.ties };
  if (f.encounter) ties[f.encounter.name] = f.encounter.repeat ? 20 : 12;
  if (a.friend && a.friend !== s.friend) ties[a.friend] = 45;
  if (a.yanFriend && !s.yanFriend) ties.萧炎 = 45;
  if (a.disciple && !s.disciple) ties.药尘 = 60;
  if (f.feud) ties.萧炎 = -30 * f.feud;
  if (f.renown && s.path) ties[s.path] = Math.sign(f.renown) * 5;
  if (f.add === "萧家恩人") ties.萧炎 = 25;
  if (f.set?.fatherSaved && !s.fatherSaved) ties.萧炎 = 35;
  if (Object.keys(ties).length) {
    a.bonds = { ...s.bonds };
    for (const [name, v] of Object.entries(ties))
      a.bonds[name] = clamp((s.bonds[name] || 0) + v, -100, 100);
  }
  if (f.loot === "残破古图" || f.set?.map36 && !s.map36) a.pieces = Math.min(4, s.pieces + 1);
  if (f.fire === "青莲地心火" && s.year <= 2) a.yanDelta -= 3;
  if (f.fire === "陨落心炎" && s.year === 10) a.youngOwned = true;
  if (f.fire === "净莲妖火") a.scars = 0;
  if (f.fire === "生灵之焱") a.extraYears = (s.extraYears || 0) + 8;
  if (elapsedYears && s.fires.includes("陨落心炎")) a.exp += prop(s, 4);
  if (elapsedYears && s.fires.includes("虚无吞炎")) a.exp += prop(s, 6);
  if (f.renown) a.standing = Math.max(0, s.standing + f.renown);
  if (f.newPath) {
    a.path = f.newPath;
    a.office = J.paths[a.path].start;
    a.pathRank = 0;
    a.standing = 0;
    a.owned = "";
    a.past = [...s.past, a.path];
  }
  if (f.encounter) {
    a.contacts = [...s.contacts, f.encounter];
    if (f.encounter.repeat) a.returned = f.encounter.name;
  }
  if (f.excursion) {
    a.lastTrip = s.year;
    a.travels++;
    a.trip = s.year;
  }
  if (f.loot) a.loot = [...s.loot, f.loot];
  if (f.merit) {
    a.merit += f.merit;
    if (a.merit < 0) throw Error("诛魔点透支");
  }
  if (f.feud) {
    a.enmity = Math.max(0, s.enmity + f.feud);
    if (a.enmity || a.yanDead) {
      a.yanFriend = false;
      a.arrayKey = false;
      a.guardXiao = false;
      a.flags = a.flags.filter(
        (k) => ![
          "药老认可",
          "萧炎旧识",
          "炎盟庇护",
          "磐门援手",
          "萧家恩人",
          "救援药老",
          "天府援军",
          "菩提心印",
          "古帝玉线索"
        ].includes(k)
      );
    }
  }
  if (f.feud > 0 && !s.enmity) a.seekAt = [0, 2, 4, 8, 13, 18, 21].find((y) => y > s.year + 1) ?? null;
  if (f.feud < 0 && !a.enmity) a.seekAt = null;
  if (f.feud < 0 && !a.enmity) a.flags = a.flags.filter((k) => k !== "萧家仇敌" && k !== "云岚宗通缉");
  if (a.yanDead) {
    a.enmity = 0;
    a.yanFriend = false;
    a.arrayKey = false;
    a.flags = a.flags.filter((k) => !["押萧炎", "押纳兰", "萧家仇敌", "云岚宗通缉"].includes(k));
  }
  if (f.failed) {
    a.fails++;
    a.losses++;
  }
  if (f.bloodJump) {
    if (f.bloodJump.rank !== s.rank) a.since = a.age;
    a.bloodAwake = true;
    a.rank = f.bloodJump.rank;
    a.exp = f.bloodJump.exp;
    a.fails = 0;
  }
  if (f.upperGain) a.exp += f.upperGain;
  if (f.upperTime) {
    a.age += f.upperTime;
    a.upperYears = (s.upperYears || 0) + f.upperTime;
  }
  if (f.upperUp) {
    a.exp -= need(s);
    a.upperRank++;
  }
  if (f.add) {
    if (a.flags.includes(f.add)) throw Error("重复资格 " + f.add);
    a.flags.push(f.add);
  }
  if (f.remove) {
    if (!a.flags.includes(f.remove)) throw Error("资格不足 " + f.remove);
    a.flags = a.flags.filter((x) => x !== f.remove);
  }
  if (f.d) for (const [k, v] of Object.entries(f.d)) a[k] += v;
  if (f.skill === "佛怒火莲") a.lotus = Math.max(2, a.lotus);
  if (f.skill) {
    if (learnt(a, f.skill)) throw Error("重复能力 " + f.skill);
    a.skills.push({ name: f.skill, effect: statsText(f.d) || o2.desc });
  }
  if (f.fire && a.yanDead && a.flameDest === "散落" && a.year === a.deadAt) a.flameDest = "自持";
  if (f.fire) {
    if (a.fires.includes(f.fire)) throw Error("重复异火");
    a.fires.push(f.fire);
  }
  if (f.xp) a.exp += f.xp;
  if (f.up) {
    a.since = a.age;
    a.fails = 0;
    a.exp -= need(s);
    a.rank++;
    if (!B(s) && a.rank === 5) a.armor += 10;
    if (!B(s) && a.rank === 7) a.armor += 12;
    if (!B(s) && a.rank === 8) a.power++;
  }
  if (f.newPath || f.up || f.bloodJump || elapsedYears || f.jump) updateOffice(a);
  if (f.oldAge) {
    const elapsed = Math.max(8, Math.floor(78 + a.rank * 20 - a.age));
    a.age += elapsed;
    a.year += elapsed;
    a.day = 0;
  }
  if (f.death) {
    a.dead = true;
    a.ending = f.death + "，止步" + realm(a);
  }
  if (f.emperor) {
    a.emperor = true;
    a.exp = 0;
    if (a.year < 22 && !(a.year === 21 && a.oath && bonded(a) && H.canon(a))) {
      if (a.clan === "萧族") a.ownEmpire = true;
      else if (!a.ringOwner) a.otherEmperor = true;
    }
  }
  if (f.finish) a.ending = f.finish;
  if (a.ending) a.ended = true;
  if (a.exp < 0 || a.ward < 0 || !Number.isFinite(a.exp)) throw Error("结算越界 " + o2.label);
  a.hero = heroStep(s, a);
  if (s.oldSect && a.age > s.age) a.oldSect = ageHouse(s.oldSect, a.age - s.age, a.age);
  a.world = worldStep(s, a);
  return a;
}
function consequence(s, a, o2) {
  const f = o2.f, parts = [];
  if (f.days) parts.push("耗时" + f.days + "日 · " + dateLabel(a));
  if (f.up) {
    parts.push("突破" + large(a) + "，余下修为" + a.exp);
    if (!B(s) && a.rank === 5) parts.push("斗气化翼，防御＋10");
    if (!B(s) && a.rank === 7) parts.push("踏空，防御＋12");
    if (!B(s) && a.rank === 8) parts.push("空间之力，战力＋1");
  }
  if (f.dt && a.silver > s.silver) parts.push("山门商金＋" + (a.silver - s.silver));
  if (f.dt && a.exp !== s.exp + (f.xp || 0)) parts.push("异火温养" + plus(a.exp - s.exp - (f.xp || 0)));
  for (const [n, v] of Object.entries(a.bonds))
    if (v !== s.bonds[n]) parts.push(n + "情分" + plus(v - (s.bonds[n] || 0)));
  if (f.dt) parts.push(a.age + "岁");
  if (f.renown && s.standing !== a.standing) parts.push("声望" + plus(a.standing - s.standing));
  if (f.newPath || a.office && a.office !== s.office && (f.up || f.bloodJump || a.path !== s.path))
    parts.push("成为" + a.office);
  if (f.merit) parts.push("诛魔点" + plus(f.merit));
  if (f.feud)
    parts.push(
      a.enmity ? "与萧炎结怨" + a.enmity + "层" + (s.yanFriend ? "，挚友决裂" : "") : "与萧炎和解"
    );
  if (f.xp) parts.push("修为" + plus(f.xp));
  if (f.d && !(o2.desc && o2.desc.includes("免死次数"))) parts.push(statsText(f.d));
  if (f.d?.sense && !o2.desc) parts.push("修炼" + plus(3 * f.d.sense) + "%");
  if (f.d?.pass && s.rank >= 0 && !f.bloodJump && !s.emperor) {
    const before = trialChance(s), after = trialChance(a);
    if (before !== after) parts.push((capRank(s) ? "冲帝" : "冲关") + before + "%→" + after + "%");
  }
  if (f.jump) parts.push("出关时" + a.age + "岁");
  if (f.stasis) parts.push("封存期间寿元停滞，历法跨过" + (f.jump - s.year) + "年");
  if (f.bloodJump) {
    parts.unshift(realm(s) + "→" + realm(a));
    parts.push((capRank(a) ? "冲帝" : "下次冲关") + trialChance(a) + "%");
  }
  if (f.upperTime) parts.push("潜修" + f.upperTime + "年");
  if (f.upperGain) parts.push("灵力＋" + f.upperGain);
  if (f.upperUp) parts.push("晋升" + realm(a));
  if (o2.desc && !f.bloodJump) parts.push(o2.desc);
  if (f.death && !o2.desc) parts.push("身亡");
  if (f.emperor) parts.push("突破斗帝");
  if (f.finish) parts.push(f.finish);
  return parts.filter(Boolean).join(" · ");
}

// src/engine/hero.js
function yanStatus(s) {
  if (s.year == null || s.year < -15) return "萧炎尚未降生";
  if (s.yanDead) return "萧炎已陨落 · " + H.read(s)[1];
  if (!H.canon(s)) return "原著命运已改写 · " + H.read(s)[1];
  const y = s.year, rank = H.yan(s) ? "斗帝" : ["斗之气", "斗者", "斗师", "大斗师", "斗灵", "斗王", "斗皇", "斗宗", "斗尊", "斗圣"][heroTier(s)];
  const flames = Object.keys(s.hero?.owners || {}).filter((n) => s.hero.owners[n] === "萧炎");
  return `萧炎 · ${y + 15} 岁 · 估计${rank}
${y >= 0 ? "药尘门下 · 焚诀" : "乌坦城萧家"}
主要异火　${flames.join("、") || "尚无"}
三年之约　${duelLabel(s)}`;
}

// src/engine/heritage.js
function validLineage(value) {
  if (value === void 0) return true;
  return !!value && (value.generation === void 0 && value.trust === void 0 && value.verdict === void 0 || Number.isInteger(value.generation) && value.generation >= 2 && value.generation <= 9999 && Number.isInteger(value.trust) && Math.abs(value.trust) <= 100 && ["未决", "同盟", "独立", "决裂", "归隐"].includes(value.verdict)) && [value.sect, value.pupil].every((n) => Number.isInteger(n) && n >= 0 && n <= 9) && [value.path, value.heir].every(
    (t) => typeof t === "string" && t.length <= 32 && !/[\r\n<>]/.test(t)
  ) && !!(value.sect || value.heir);
}
function inscription(h) {
  return [
    h.generation && `第${h.generation}世 · ${h.verdict}`,
    h.path + "一脉",
    h.sect && `山门 ${h.sect} 阶`,
    h.heir && `${h.heir}守祠 · ${h.pupil} 阶`
  ].filter(Boolean).join("　");
}

// src/story/travel.js
var regions = {
  加玛: [0, 1, 3, 4, 8, 9],
  沙漠: [2],
  黑角域: [5, 6, 7, 10],
  中州: [11, 12, 13, 14, 16, 17, 18, 19, 20, 21],
  兽域: [15]
};
function destination(year) {
  return Object.keys(regions).find((k) => regions[k].includes(year));
}
function* travel(s, home, parent) {
  const to = destination(s.year), from = s.region || home;
  if (!to || from === to) return true;
  const pass = s.silver >= 12;
  const r = yield qChoice(
    "journey",
    "行程 · " + to,
    [
      buff(
        "留在" + from + "听取消息",
        { rate: 2 },
        1,
        { set: { region: from, newsYear: s.year } },
        "错过本地机缘，仍会结算赌约"
      ),
      buff("随行商赶赴" + to, { armor: -3 }, 1, { set: { region: to } }, "舟车劳顿，本年参与当地剧情"),
      pass && buff("乘空间船前往" + to, { silver: -12 }, 1, { set: { region: to } }, "直接抵达，保留防御")
    ],
    parent,
    `${from} → ${to}　商金 ${s.silver}。行程会改变之后的驻地。`
  );
  return r.f.set.region === to;
}

// src/data/desert-atlas.js
var desertSites = [
  {
    id: "town",
    name: "石漠城",
    x: 2,
    y: 8,
    kind: "town",
    person: "青鳞",
    text: "少女将半掩的衣袖拉低。她愿意辨认地下热流，却担心蛇人平民再次被卷入争斗。"
  },
  {
    id: "market",
    name: "古图店",
    x: 2,
    y: 5,
    kind: "town",
    person: "海波东",
    text: "老人按住残图，不肯将猜测说成定论。他要你先核实出口，别把寻火变成困死地底的赌局。"
  },
  {
    id: "ruins",
    name: "风蚀古井",
    x: 2,
    y: 2,
    kind: "ruin",
    text: "井壁留下三层不同颜色的水痕。热气从东侧裂隙上涌，古图中的水路早已改道。"
  },
  {
    id: "caravan",
    name: "商旅营地",
    x: 5,
    y: 8,
    kind: "camp",
    person: "行商",
    text: "行商宁愿少做一单，也要等到风小再出发。古河的人在收购地图，蛇人哨兵正在收紧巡线。"
  },
  {
    id: "oasis",
    name: "月牙绿洲",
    x: 6,
    y: 5,
    kind: "water",
    text: "泉水尚未干涸。水边既有人类留下的破水囊，也有蛇人族包扎伤口的布条。"
  },
  {
    id: "outpost",
    name: "蛇人哨站",
    x: 9,
    y: 8,
    kind: "camp",
    person: "蛇人向导",
    text: "哨兵守着撤退通路。他要求外来者给平民留路，才愿意指出祭坛侧面的旧入口。"
  },
  {
    id: "gorge",
    name: "赤砂峡谷",
    x: 7,
    y: 2,
    kind: "ruin",
    text: "峡谷的风吹向地底。顺着气流可以辨明火道的回路，但热砂会消耗护持。"
  },
  {
    id: "lava",
    name: "岩浆支流",
    x: 11,
    y: 2,
    kind: "fire",
    text: "岩浆在脚下分成两股。这里能看清主火穴的排热方向，也最容易灼伤经脉。"
  },
  {
    id: "shrine",
    name: "旧祭坛",
    x: 11,
    y: 5,
    kind: "ruin",
    text: "石阶背风，适合调整护脉药性。向南的狭道通往火穴，退路一旦被堵便只能原路迎着热浪返回。"
  },
  {
    id: "cave",
    name: "青莲火穴",
    x: 12,
    y: 9,
    kind: "fire",
    text: "火焰照亮岩壁。进入争夺前，你仍可以检查护持、清点线索，或放下本源之争转身离开。"
  }
];
var desertRoads = [
  ["town", "market", 1],
  ["town", "caravan", 1],
  ["market", "ruins", 2],
  ["market", "oasis", 2],
  ["caravan", "oasis", 2],
  ["caravan", "outpost", 2],
  ["oasis", "gorge", 3],
  ["oasis", "shrine", 3],
  ["outpost", "shrine", 2],
  ["gorge", "lava", 2],
  ["lava", "shrine", 2],
  ["shrine", "cave", 2]
];
var desertSite = (id) => desertSites.find((s) => s.id === id);
var desertNeighbors = (id) => desertRoads.filter((r) => r[0] === id || r[1] === id).map(([a, b, days]) => ({ site: desertSite(a === id ? b : a), days }));

// src/engine/skirmish.js
var arena = {
  width: 9,
  height: 6,
  rocks: [
    [4, 1],
    [4, 2],
    [4, 4],
    [1, 1],
    [7, 4]
  ]
};
var blocked = (x, y) => x < 0 || y < 0 || x >= arena.width || y >= arena.height || arena.rocks.some((p) => p[0] === x && p[1] === y);
var distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
function pursue(e, h) {
  const queue = [{ x: e.x, y: e.y, path: [] }], seen = /* @__PURE__ */ new Set([`${e.x},${e.y}`]);
  while (queue.length) {
    const p = queue.shift();
    if (distance(p, h) === 1) return p.path[0];
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1]
    ]) {
      const x = p.x + dx, y = p.y + dy, k = `${x},${y}`;
      if (blocked(x, y) || seen.has(k) || x === h.x && y === h.y) continue;
      seen.add(k);
      queue.push({ x, y, path: [...p.path, [x, y]] });
    }
  }
}
function startSkirmish(s) {
  return {
    tick: 0,
    hero: {
      x: 1,
      y: 3,
      hp: 32 + Math.min(30, Math.max(0, s.rank) * 4) + Math.min(12, Math.max(0, s.armor)),
      max: 32 + Math.min(30, Math.max(0, s.rank) * 4) + Math.min(12, Math.max(0, s.armor)),
      energy: 3,
      skill: 0,
      dodge: 0
    },
    enemy: { x: 7, y: 2, hp: 28, max: 28, phase: "hunt", aim: null },
    damage: 6 + Math.min(8, Math.max(0, s.rank)) + Math.min(5, Math.max(0, s.power)),
    bite: s.difficulty === "逆境" ? 13 : s.difficulty === "闲游" ? 7 : 10,
    outcome: null,
    log: ["赤砂蝎挡在峡口。它会先蓄力标记攻击位置，下一拍才落钳。西侧出口可以撤离。"]
  };
}
function combatActions(b) {
  if (b.outcome) return [];
  const h = b.hero, e = b.enemy;
  const moves = [
    ["left", "向左", -1, 0],
    ["right", "向右", 1, 0],
    ["up", "向上", 0, -1],
    ["down", "向下", 0, 1]
  ];
  const list = moves.filter(([, , dx, dy]) => !blocked(h.x + dx, h.y + dy) && !(h.x + dx === e.x && h.y + dy === e.y)).map(([id, label, dx, dy]) => ({
    id,
    label,
    dx,
    dy,
    description: "移动一格。岩石不可穿越，敌人同时行动"
  }));
  if (distance(h, e) <= 1)
    list.push({ id: "attack", label: "近身攻击", description: `造成${b.damage}伤害，不消耗斗气` });
  if (distance(h, e) <= 3 && h.energy >= 2 && h.skill === 0)
    list.push({
      id: "skill",
      label: "斗气冲击",
      description: `三格内命中，造成${b.damage + 7}伤害，消耗2斗气，冷却3拍`
    });
  if (h.energy >= 1 && h.dodge === 0)
    list.push({ id: "dodge", label: "闪避防守", description: "消耗1斗气，本拍免疫落钳攻击，冷却2拍" });
  list.push({ id: "rest", label: "调整气息", description: "恢复1斗气，上限3。敌人仍会行动" });
  if (h.x <= 1)
    list.push({
      id: "escape",
      label: "从西侧撤离",
      description: "放弃守卫奖励，返回调查，可继续其他道路"
    });
  return list;
}
function skirmishStep(previous, id) {
  const action = combatActions(previous).find((a) => a.id === id);
  if (!action) throw Error("无效战斗行动");
  const b = structuredClone(previous), h = b.hero, e = b.enemy;
  b.tick++;
  h.skill = Math.max(0, h.skill - 1);
  h.dodge = Math.max(0, h.dodge - 1);
  const log = [];
  if (action.dx || action.dy) {
    h.x += action.dx;
    h.y += action.dy;
    log.push(action.label + "一格");
  }
  if (id === "escape") {
    b.outcome = "escaped";
    b.log = ["沿西侧退路离开，未获得守卫奖励"];
    return b;
  }
  if (id === "attack" || id === "skill") {
    const damage2 = b.damage + (id === "skill" ? 7 : 0);
    e.hp = Math.max(0, e.hp - damage2);
    log.push(`命中赤砂蝎，伤害${damage2}`);
    if (id === "skill") {
      h.energy -= 2;
      h.skill = 3;
    }
  }
  if (id === "dodge") {
    h.energy--;
    h.dodge = 2;
    log.push("收身闪避，本拍免疫落钳");
  }
  if (id === "rest") {
    h.energy = Math.min(3, h.energy + 1);
    log.push("恢复1斗气");
  }
  if (e.hp === 0) {
    b.outcome = "won";
    b.log = [...log, "赤砂蝎倒下，峡口退路畅通"];
    return b;
  }
  if (e.phase === "windup") {
    const hit = distance(h, e.aim) <= 1;
    if (hit && id !== "dodge") {
      h.hp = Math.max(0, h.hp - b.bite);
      log.push(`落钳命中，气血－${b.bite}`);
    } else log.push(hit ? "闪避落钳成功" : "离开预警区域，落钳扑空");
    e.phase = "recover";
    e.aim = null;
  } else if (e.phase === "recover") {
    e.phase = "hunt";
    log.push("赤砂蝎回收双钳，露出破绽");
  } else if (distance(h, e) <= 2) {
    e.phase = "windup";
    e.aim = { x: h.x, y: h.y };
    log.push("赤砂蝎蓄力，标记你当前的位置及相邻四格，下一拍攻击");
  } else {
    const next = pursue(e, h);
    if (next) {
      [e.x, e.y] = next;
      log.push("赤砂蝎绕过岩石逼近");
    }
  }
  if (h.hp === 0) {
    b.outcome = "lost";
    log.push("经脉受创，借岩壁掩护退回峡口");
  }
  if (!b.outcome && b.tick >= 48) {
    b.outcome = "escaped";
    log.push("鏖战过久，趁风沙退出峡口");
  }
  b.log = log;
  return b;
}

// src/story/desert-combat.js
function* desertCombat(s, parent) {
  let anchor = parent;
  s.desert = { ...s.desert, battle: startSkirmish(s) };
  while (!s.desert.battle.outcome) {
    const b = s.desert.battle;
    const options = combatActions(b).map((a) => {
      const next2 = skirmishStep(b, a.id);
      return o(
        a.label,
        { combatAction: a.id, set: { desert: { ...s.desert, battle: next2 } } },
        1,
        a.description
      );
    });
    const card = qChoice(
      "desertCombat",
      "赤砂峡谷 · 守住退路",
      options,
      anchor,
      `气血${b.hero.hp}/${b.hero.max}，斗气${b.hero.energy}/3。冲击冷却${b.hero.skill}拍，闪避冷却${b.hero.dodge}拍。
` + b.log.join("。") + "\n每次行动推进一拍，敌人随后行动。没有操作时暂停。可从西侧撤离。"
    );
    card.scene = { type: "combat" };
    const choice = yield card;
    anchor = choice.round;
  }
  const result = s.desert.battle.outcome;
  const extra = result === "won" ? { xp: 20, d: { herbs: 2 } } : result === "lost" ? { d: { scars: 1, armor: -2 } } : {};
  const next = {
    ...s.desert,
    guard: result,
    ...result === "won" ? { clues: s.desert.clues + 1 } : {},
    battle: { ...s.desert.battle, settled: true }
  };
  yield qChoice(
    "desertCombatResult",
    result === "won" ? "峡口清静 · 守卫已退" : result === "lost" ? "负伤撤回 · 仍有退路" : "避开守卫 · 保全行程",
    [
      o(
        "清点行囊，继续调查",
        { ...extra, set: { desert: next } },
        1,
        result === "won" ? "修为＋20，灵草＋2，线索＋1，只结算一次" : result === "lost" ? "暗伤＋1，防御－2。本次遭遇不致死，可用祭坛药物疗伤" : "没有守卫奖励，保留已经取得的线索"
      ),
      o(
        "结束调查，护送同伴撤离",
        {
          ...extra,
          set: {
            desert: {
              ...next,
              stage: "aftermath",
              branch: "retreat",
              owner: "萧炎",
              success: result === "won"
            }
          }
        },
        1,
        "先按战斗结果结算，再放弃本源争夺"
      )
    ],
    anchor,
    "这是可操作的同人遭遇战。其他危险剧情与险地探宝仍保留原有致命风险。"
  );
}

// src/story/desert-survey.js
var update = (s, patch) => ({ desert: { ...s.desert, ...patch } });
var used = (s, action, patch = {}) => update(s, { claimed: [...s.desert.claimed || [], action], ...patch });
function surveyActions(s) {
  const d = s.desert, actions = [];
  const add = (key, label, f, desc, patch = {}) => {
    if (!d.claimed?.includes(key)) actions.push(o(label, { ...f, set: used(s, key, patch) }, 1, desc));
  };
  if (d.node === "town")
    add(
      "promise",
      "与青鳞约定保留撤离通路",
      { ties: { 青鳞: 8 } },
      "听取地下气流的方向，线索＋1，记下保护平民的承诺",
      { clues: d.clues + 1, promise: true }
    );
  if (d.node === "market")
    add(
      "map",
      "请海波东校对古图",
      { ties: { 海波东: 5 } },
      "核对一处变更的水路，线索＋1。老人提醒你先寻找出口",
      { clues: d.clues + 1 }
    );
  if (d.node === "ruins")
    add("well", "调查古井水痕", {}, "辨明岩层走向，线索＋1，取得可供回看的一条调查记录", {
      clues: d.clues + 1
    });
  if (d.node === "caravan" && s.silver >= 6)
    add("supplies", "购买备用清水", { d: { silver: -6 } }, "消耗6商金，饮水＋4。每次行走消耗1份饮水", {
      water: d.water + 4
    });
  if (d.node === "caravan")
    add(
      "convoy",
      "护送落单行商进入营地",
      { d: { silver: 4 } },
      "取得4商金，确认古河一行人的行踪，线索＋1",
      { clues: d.clues + 1 }
    );
  if (d.node === "oasis")
    add("spring", "补满清水，辨认两族足迹", {}, "饮水＋5，线索＋1。泉边旧伤痕说明这条路也用于撤离", {
      water: d.water + 5,
      clues: d.clues + 1
    });
  if (d.node === "outpost")
    add(
      "pact",
      "向哨兵承诺不封锁平民退路",
      { ties: { 美杜莎: 8 } },
      "蛇人向导指出旧入口，线索＋1，蛇人族路线成功率额外＋5个百分点",
      { clues: d.clues + 1, pact: true }
    );
  if (d.node === "gorge")
    add("wind", "循峡风辨认回路", {}, "线索＋2；护持不足时留下1层暗伤。行动前可在祭坛使用药物", {
      clues: d.clues + 2
    });
  if (d.node === "gorge" && d.prepared < 2) {
    const item = actions.find((a) => a.label === "循峡风辨认回路");
    if (item) item.f.d = { scars: 1 };
  }
  if (d.node === "lava" && d.prepared >= 2)
    add("lava", "观察岩浆排热方向", { xp: 12 }, "线索＋2，修为＋12。需要至少2点护持", {
      clues: d.clues + 2
    });
  if (d.node === "shrine" && s.herbs >= 1)
    add(
      "medicine",
      "用灵草重新调配护脉药液",
      { d: { herbs: -1, ...s.scars > 0 ? { scars: -1 } : {} } },
      "消耗1灵草，护持＋1，有暗伤时消去1层。与初始准备可以叠加",
      { prepared: d.prepared + 1 }
    );
  if (d.node === "shrine" && s.elixirs >= 1)
    add(
      "pill",
      "服用灵丹稳定经脉",
      { d: { elixirs: -1, ...s.scars > 0 ? { scars: -1 } : {} } },
      "消耗1灵丹，护持＋2，有暗伤时消去1层",
      { prepared: d.prepared + 2 }
    );
  return actions;
}
function surveyNotes(s) {
  const d = s.desert;
  const notes = [
    `目标：调查至少2条线索，从旧祭坛进入青莲火穴，再选择立场。当前${d.clues}条线索，护持${d.prepared}，饮水${d.water}。`,
    "清水耗尽仍可行走，每段路会增加1层暗伤。可在绿洲补水或向商旅购买。探索最多14段路，避免错过火穴争夺。"
  ];
  if (d.node === "lava" && d.prepared < 2)
    notes.push("岩浆近察需要护持2点，当前不足，可先去旧祭坛用药或返回调查其他地点。");
  if (d.node === "shrine" && !s.herbs && !s.elixirs)
    notes.push("没有灵草或灵丹，无法在祭坛加强护持，可以保留当前准备进入争夺或撤离。");
  if (d.node === "cave" && d.clues < 2) notes.push("线索不足2条，火道出口尚未查明，暂不能开始争夺。");
  return notes.join("\n");
}
function* desertSurvey(s, parent) {
  let anchor = parent;
  s.desert = {
    ...s.desert,
    stage: "survey",
    node: "town",
    water: 6,
    moves: 0,
    visited: ["town"],
    claimed: []
  };
  while (!s.ended && s.desert.stage === "survey") {
    const d = s.desert;
    if (s.year !== 2 || d.moves >= 14) {
      yield qChoice(
        "desertWindow",
        "沙海风向已变",
        [
          o(
            "护送同伴撤离，结束这次寻火",
            {
              set: update(s, {
                stage: "aftermath",
                branch: "retreat",
                owner: "萧炎",
                success: false,
                expired: true
              })
            },
            1,
            "探索时间已到，未参与本源争夺。保留调查记录，后续仍会收到消息"
          ),
          o(
            "留下地图，独自退出争夺",
            {
              set: update(s, {
                stage: "aftermath",
                branch: "retreat",
                owner: "萧炎",
                success: false,
                expired: true
              })
            },
            1,
            "不领取争夺奖励，返回原有人生流程"
          )
        ],
        anchor,
        "火穴争夺有时间窗口。跨年先处理当年的剧情，不能无限补给或反复探查来刷取收益。"
      );
      return false;
    }
    const node = desertSite(d.node);
    const options = [
      d.node === "gorge" && !d.guard && o(
        "清除峡口赤砂蝎，保护撤离通道",
        { startGuard: true },
        1,
        "进入可操作遭遇战，移动、攻击、冲击与闪避逐拍结算。胜利得修为20、灵草2、线索1；败退留暗伤1、防御－2，可从西侧无损退出"
      ),
      ...surveyActions(s),
      ...desertNeighbors(d.node).map(
        ({ site, days }) => o(
          "行走至" + site.name,
          {
            days,
            d: d.water > 0 ? {} : { scars: 1 },
            desertTo: site.id,
            set: update(s, {
              node: site.id,
              water: Math.max(0, d.water - 1),
              moves: d.moves + 1,
              visited: [.../* @__PURE__ */ new Set([...d.visited, site.id])]
            })
          },
          1,
          `${days}日，${d.water > 0 ? "饮水－1" : "饮水不足，暗伤＋1"}。抵达后调查或对话，不自动获取奖励`
        )
      ),
      d.node === "cave" && d.clues >= 2 && o(
        "确认退路，进入火穴抉择",
        { set: update(s, { stage: "decision" }) },
        1,
        "结束区域调查，按当前护持和线索计算争夺机会"
      ),
      o(
        "放弃本源，沿已知退路撤离",
        { set: update(s, { stage: "aftermath", branch: "retreat", owner: "萧炎", success: true }) },
        1,
        "保留已经取得的调查记录，放弃本次本源争夺"
      )
    ];
    const card = qChoice(
      "desertSurvey",
      node.name + " · " + (node.person ? "会面与调查" : "实地调查"),
      options,
      anchor,
      node.text + "\n" + surveyNotes(s)
    );
    card.scene = { type: "desert", node: d.node };
    const year = s.year;
    const choice = yield card;
    anchor = choice.round;
    if (choice.f.startGuard) yield* desertCombat(s, anchor);
    if (s.year !== year) yield* timeline(s, anchor);
  }
  return !s.ended && s.desert.stage === "decision";
}

// src/story/desert.js
var fireName = "青莲地心火";
function canClaimLotus(s) {
  return lotusRequirements(s).length === 0;
}
function lotusRequirements(s) {
  const reasons = [];
  if (s.rank < 1) reasons.push("需要斗者或一阶魔兽以上");
  if (!(s.element || "").includes("火")) reasons.push("需要火属性");
  if (s.fires.length && !s.mantra) reasons.push("已有异火时需要焚诀容纳本源");
  if (s.fires.length >= 5) reasons.push("异火容量已达上限");
  if (s.fires.includes(fireName)) reasons.push("已经持有青莲地心火");
  const owner = s.hero?.owners?.[fireName];
  if (owner && owner !== "萧炎") reasons.push("本源已有其他持有者");
  return reasons;
}
function desertChance(s, branch) {
  const d = s.desert || {};
  const relation = branch === "snake" ? s.bonds.美杜莎 || 0 : branch === "yan" ? s.bonds.萧炎 || 0 : 0;
  return Math.max(
    10,
    Math.min(
      95,
      28 + s.rank * 5 + (d.prepared || 0) * 10 + (d.clues || 0) * 7 + Math.floor(Math.max(0, relation) / 10) + (branch === "snake" && d.pact ? 5 : 0) - (branch === "self" ? 15 : 0)
    )
  );
}
var record = (s, fields) => ({ desert: { ...s.desert, ...fields } });
var outcome = (s, branch, owner, success) => record(s, { stage: "aftermath", branch, owner, success });
function* desertQuest(s, parent) {
  if (s.desert || s.year !== 2 || s.fires.includes(fireName)) return;
  const news = yield qChoice(
    "desertNews",
    "石漠城 · 风沙中的消息",
    [
      o(
        "听青鳞说明地下热流",
        { set: { desert: { stage: "prepare", clues: 1, prepared: 0, source: "青鳞" } } },
        1,
        "漠铁佣兵团保护的少女认得地底气息，她希望你不要伤害城里的蛇人"
      ),
      o(
        "核对海波东的残图",
        { set: { desert: { stage: "prepare", clues: 1, prepared: 0, source: "海波东" } } },
        1,
        "残图指向岩浆支流，海波东提醒你，古河与蛇人族也在寻找异火"
      ),
      o(
        "只记下消息，退出争夺",
        {
          set: {
            desert: {
              stage: "aftermath",
              branch: "retreat",
              owner: "萧炎",
              success: true,
              clues: 0,
              prepared: 0
            }
          }
        },
        1,
        "不领取争夺奖励。数年后仍能得知这次选择的影响"
      )
    ],
    parent,
    "同人分支。异火牵动蛇人族迁徙与萧炎成长，夺取本源会改变后续帝路积累。"
  );
  if (s.desert.stage === "aftermath") return;
  const shield = ["聚露凝砂法", "鸣沙震甲掌", "寒炉锻骨诀", "寸心藏焰法"].find((n) => learnt(s, n));
  const prep = yield qChoice(
    "desertPrepare",
    "入沙之前 · 准备护持",
    [
      shield && o(
        "以" + shield + "护住经脉",
        { set: record(s, { prepared: 2 }) },
        1,
        "不耗物资，护持增加20个百分点"
      ),
      s.herbs >= 2 && o(
        "配制避火药液",
        { d: { herbs: -2 }, set: record(s, { prepared: 2 }) },
        1,
        "消耗2灵草，护持增加20个百分点"
      ),
      s.elixirs >= 1 && o(
        "留一枚灵丹护脉",
        { d: { elixirs: -1 }, set: record(s, { prepared: 3 }) },
        1,
        "消耗1灵丹，护持增加30个百分点"
      ),
      s.silver >= 12 && o(
        "购买水囊与护火披风",
        { d: { silver: -12 }, set: record(s, { prepared: 2 }) },
        1,
        "消耗12商金，护持增加20个百分点"
      ),
      o("轻装前行", { set: record(s, { prepared: 0 }) }, 1, "保留物资，深处的热浪更难抵挡"),
      o(
        "放弃争夺，护送伤者出沙",
        { d: { armor: 3 }, ties: { 青鳞: 6 }, set: outcome(s, "retreat", "萧炎", true) },
        1,
        "帮助伤者撤离，得到护身经验与青鳞情分，结束本次争夺"
      )
    ],
    news.round,
    "准备只可选择一次，消耗立即结算。成功率在决定路线时公开，最高95%。"
  );
  if (s.desert.stage === "aftermath") return;
  if (!(yield* desertSurvey(s, prep.round))) return;
  const self = desertChance(s, "self"), yan = desertChance(s, "yan"), snake2 = desertChance(s, "snake");
  const choice = yield qChoice(
    "desertDecision",
    "青莲火穴 · 各有所求",
    [
      canClaimLotus(s) && o(
        "自行争夺本源",
        { branch: "self" },
        1,
        `成功${self}%。需火属性斗者及异火容量，失败受伤；成功改变萧炎机缘`
      ),
      o("帮助萧炎护持取火", { branch: "yan" }, 1, `成功${yan}%。帮助药尘布置护持，争取莲子与后续互助`),
      o(
        "帮助蛇人族保住火种",
        { branch: "snake" },
        1,
        `成功${snake2}%。护住撤退通道，火种归蛇人族，影响萧炎成长`
      ),
      o(
        "将火道情报卖给古河",
        { branch: "sell" },
        1,
        "等概率取得30商金并交出核心图，或只得12商金且不改变本源归属；萧炎与蛇人族可能因此疏远"
      ),
      o(
        "撤离火穴，救助迷途者",
        { branch: "retreat" },
        1,
        "获得护身经验，放弃异火本源，后续收到获救者消息"
      )
    ],
    prep.round,
    `${s.desert.source}的消息已核实。护持${s.desert.prepared}，线索${s.desert.clues}。` + (canClaimLotus(s) ? "" : "自行取火尚缺条件：" + lotusRequirements(s).join("，") + "。可选择协助其他人。")
  );
  const branch = choice.f.branch;
  if (branch === "sell" || branch === "retreat") {
    yield q(
      "desertResolution",
      "沙海抉择 · 交代去向",
      [
        branch === "sell" ? buff(
          "交出火道图，收下订金",
          { silver: 30 },
          1,
          { ties: { 萧炎: -12, 美杜莎: -12 }, set: outcome(s, branch, "古河", true) },
          "古河先占火道，火种的去向已经改变"
        ) : buff(
          "带迷途者离开热砂",
          { armor: 6 },
          1,
          { ties: { 青鳞: 8 }, set: outcome(s, branch, "萧炎", true) },
          "伤者得到救治，你没有进入争夺"
        ),
        branch === "sell" ? buff(
          "只出售外围消息",
          { silver: 12 },
          1,
          { ties: { 萧炎: -4 }, set: outcome(s, branch, "萧炎", false) },
          "核心火道仍未泄露，订金减少"
        ) : buff(
          "替商队守住退路",
          { silver: 8 },
          1,
          { set: outcome(s, branch, "萧炎", true) },
          "商队支付酬金，你安全返回城内"
        )
      ],
      choice.round,
      branch === "sell" ? "情报交易有两种随机结果，核心消息可能未被买家采信。" : "救援的回报来自被你帮助的人。"
    );
    return;
  }
  const chance2 = desertChance(s, branch);
  const owner = branch === "self" ? "你" : branch === "snake" ? "美杜莎" : "萧炎";
  const success = branch === "self" ? buff(
    "护脉完成，青莲本源入体",
    { power: 2, rate: 10 },
    chance2,
    { fire: fireName, ties: { 萧炎: -8, 美杜莎: -8 }, set: outcome(s, branch, owner, true) },
    "本源只可持有一份，之后可参与焚诀与火莲成长。两方失去机缘，萧炎与美杜莎情分各－8"
  ) : buff(
    branch === "yan" ? "护持阵稳，萧炎取火成功" : "守住归路，蛇人族护走火种",
    { herbs: 2, exp: 16 },
    chance2,
    { ties: { [branch === "yan" ? "萧炎" : "美杜莎"]: 20 }, set: outcome(s, branch, owner, true) },
    branch === "yan" ? "受赠莲子，之后可请求一次护道" : "蛇人族记下援手，之后偿还护持之情"
  );
  yield q(
    "desertContest",
    "火穴争夺 · 护持与退路",
    [
      success,
      buff(
        "热浪冲垮护持，带伤撤回",
        { scars: 1, armor: -3 },
        100 - chance2,
        { set: outcome(s, branch, "萧炎", false) },
        "失去本次争夺机会，保留人生与后续疗伤路径"
      )
    ],
    choice.round,
    `成功${chance2}%，失败${100 - chance2}%。护持、线索与相关人物情分共同影响判定。`
  );
}
function* desertAftermath(s, parent) {
  const d = s.desert;
  if (!d || d.stage !== "aftermath" || s.year < 3) return;
  const set = record(s, { stage: "complete", followedAt: s.year });
  if (d.success && d.branch === "yan") {
    yield qChoice(
      "desertAftermath",
      "故人来信 · 一颗莲子的回报",
      [
        buff("请萧炎帮忙护道", { ward: 1 }, 1, { set }, "获得一次免死护持，本次人情结清"),
        buff("请药尘指点药性", { herbs: 3 }, 1, { ties: { 药尘: 5 }, set }, "取得三份灵草与药尘情分")
      ],
      parent
    );
  } else if (d.success && d.branch === "snake") {
    yield qChoice(
      "desertAftermath",
      "蛇人使者 · 沙海的承诺",
      [
        buff("接受护火灵药", { elixirs: 1 }, 1, { set }, "获得一枚灵丹，可用于后续炼化准备"),
        buff("请使者传授护身法", { armor: 10 }, 1, { ties: { 美杜莎: 5 }, set }, "获得防御与情分")
      ],
      parent
    );
  } else if (d.branch === "sell") {
    yield qChoice(
      "desertAftermath",
      "旧图再现 · 情报的代价",
      [
        s.silver >= 12 && buff(
          "退还部分酬金，公开旧图",
          { silver: -12 },
          1,
          { ties: { 萧炎: 8, 美杜莎: 8 }, set },
          "修复部分情分，已经发生的火种归属保持不变"
        ),
        o("承担买卖的后果", { set }, 1, "保留商金与当前人物关系"),
        buff("帮助受困商旅", { armor: 3 }, 1, { set }, "以实际救援积累护身经验，旧怨尚未化解")
      ],
      parent
    );
  } else {
    yield qChoice(
      "desertAftermath",
      d.branch === "self" && d.success ? "青莲余焰 · 得失之间" : "石漠来信 · 风沙之后",
      [
        buff("整理这次经历", { pass: 3 }, 1, { set }, "参悟破境，沙漠主线完成"),
        buff("为后来者留下避险记录", { silver: 6 }, 1, { set }, "商旅支付抄录费用，沙漠主线完成")
      ],
      parent
    );
  }
}

// src/story/aftermath.js
function* aftermath(s, parent) {
  const t = s.year;
  if (t === 21) {
    yield* newGate(s, parent);
    return;
  }
  if (t === 22) {
    const throne = s.gate === "魂族", fate = (title, d, w, order) => buff(title, d, w, { set: { order, warResolved: true } }, "大陆格局改为" + order);
    yield q(
      "fateWar",
      throne ? "魂帝降世" : "中州之主",
      [
        throne && fate("魂天帝称帝", { scars: 2 }, 7, "魂帝统治"),
        throne && s.hall && fate("魂殿封赏", { power: 2 }, 5, "魂帝统治"),
        !throne && fate("古族执掌中州", { pass: 8 }, 5, "古族执掌"),
        !throne && s.coalition && fate("推举联军盟主", { ward: 2 }, 6, "联军共治"),
        !throne && fate("诸族合力封界", { armor: 22 }, throne ? 2 : 4, "诸族封界"),
        !throne && str(s) >= 7 && fate("自立一方", { rate: 25 }, 5, "群雄割据"),
        fate("退守西北", { rate: -7, armor: 9 }, 2, throne ? "魂帝统治" : "群雄割据"),
        die(s, throne ? "血祭中州" : "八族混战", throne ? 3 : 1)
      ],
      parent,
      "萧炎已陨落。洞府归属与联盟实力决定大陆格局"
    );
    return;
  }
  if (t === 37) {
    yield q(
      "fatePass",
      "位面裂缝",
      [
        buff(
          "借天外源气",
          { pass: 5 },
          s.order === "诸族封界" ? 1 : 4,
          { set: { passage: true } },
          "位面通道可取得源气"
        ),
        buff("空间乱流淬体", { armor: 16 }, 3),
        s.order === "魂帝统治" && buff("逃离魂界", { scars: 1 }, 3)
      ],
      parent,
      "无人替你打通位面，须自行寻找通道"
    );
    return;
  }
  if (![1, 2, 3, 4, 5, 8, 9, 11, 13, 14, 16, 17, 18, 19, 20].includes(t)) return;
  const trouble = [1, 3, 5, 9, 13, 16, 19].includes(t);
  const name = {
    1: "青山镇夺宝",
    2: "蛇人夺火",
    3: s.ringOwner || s.clanSafe ? "古族追责" : "云岚宗问责",
    5: "天焚炼气塔",
    8: "云山出关",
    9: "加玛霸主",
    11: "天山血潭",
    13: "丹会遗火",
    16: "古界追责",
    17: "菩提古树",
    18: "中州结盟",
    19: "妖火空间",
    20: "药界之变"
  }[t] || (trouble ? "薰儿追索" : s.yaoDest === "魂殿" ? "药尘囚地" : s.yaoDest === "封存" ? "骨炎戒追索" : "八族夺玉");
  const jade = (n, d, w, j) => buff(n, d, w, { set: { jade: j } }, "古玉转至" + j);
  const list = [
    xp(s, trouble ? "炼化战利品" : s.jade === "自持" ? "吸收古玉余力" : "炼化灵药", 18, 3),
    buff("负伤突围", { scars: 1 }, 2),
    s.jade === "自持" && jade("献玉魂殿", { power: 1 }, 3, "魂殿"),
    s.jade === "自持" && jade("交玉古族", { ward: 1 }, 3, "古族"),
    s.jade === "魂殿" && strength(s) >= 6 && jade("夺回萧家古玉", { pass: 6 }, 3, "自持"),
    s.jade === "古族" && s.hall && jade("助魂族夺玉", { rate: 18 }, 3, "魂殿"),
    s.yaoDest === "星陨阁" && t >= 5 && buff("药尘传人追讨", { armor: -8 }, 3),
    s.yaoDest === "封存" && buff(
      "交戒星陨阁",
      { pass: 7 },
      5,
      { set: { yaoDest: "星陨阁", hall: false, ringOwner: false, sealedRing: false } },
      "药尘获救，脱离魂殿"
    ),
    s.yaoDest === "魂殿" && t >= 8 && buff("救出药尘", { ward: 1 }, 4, { set: { yaoDest: "星陨阁", hall: false } }, "药尘重返星陨阁"),
    t >= 9 && !s.coalition && buff(
      "联手丹塔抗魂殿",
      { power: 1 },
      s.flameDest === "丹塔" ? 7 : 2,
      { set: { coalition: true, hall: false } },
      "改投联军，开放封界"
    ),
    t >= 5 && !s.hall && buff(
      "替魂殿夺魂",
      { sense: 1 },
      2,
      { set: { hall: true, coalition: false } },
      "投靠魂殿，失去联军援助"
    ),
    trouble && die(s, t >= 16 ? "古族追讨" : "薰儿追讨", str(s) >= 6 ? 1 : 2)
  ];
  if (t === 1)
    list.push(
      !s.friend && buff("结交小医仙", { ward: 1 }, 4, { set: { friend: "小医仙" } }, "冲关时可护法"),
      xp(s, "争夺伴生紫晶源", 28, 3)
    );
  if (t === 2)
    list.push(
      buff("替蛇人族护法", { pass: 6 }, 4, { set: { serpentAlly: true } }, "加玛争雄时美杜莎可以出手")
    );
  if (t === 3 && !s.clanSafe && !s.ringOwner)
    list.push(
      buff("获云韵庇护", { armor: 15 }, 4, { set: { yunGuard: true } }, "云山出关时获得云岚宗传承")
    );
  if (t === 8 && s.yunGuard) list.push(buff("云岚宗秘传", { power: 1, pass: 6 }, 8));
  if (t === 9 && s.serpentAlly)
    list.push(
      buff("美杜莎出手", { ward: 2 }, 8, { set: { desertPact: true } }, "蛇人族愿意加入抗魂联军")
    );
  if (t === 11) list.push(xp(s, "独占天山血潭", 40, 4));
  if (t === 13)
    list.push(
      buff("曹颖夺冠，分得丹气", { sense: 1 }, 4, { set: { caoWin: true } }, "丹塔争盟时可获曹家相助")
    );
  if (t === 16 && s.clan) list.push(xp(s, "潜入天墓", 36, 5));
  if (t === 17) list.push(xp(s, "菩提树下悟道", 50, 5), buff("迷失轮回", { scars: 1 }, 3));
  if (t === 18 && (s.caoWin || s.desertPact))
    list.push(
      buff(
        s.caoWin ? "曹家丹师入盟" : "蛇人族入盟",
        { pass: 8 },
        9,
        { set: { coalition: true, hall: false } },
        "联军可阻止魂天帝破封"
      )
    );
  if (t === 20)
    list.push(
      buff("救出药族长老", { pass: 5 }, 4, { set: { yaoSaved: true } }, "药族长老可在洞府争夺时护阵")
    );
  const wildFire = { 2: "青莲地心火", 5: "陨落心炎", 13: "三千焱炎火" }[t];
  if (wildFire && !B(s) && s.element?.includes("火") && s.rank >= { 2: 1, 5: 3, 13: 6 }[t] && !s.fires.includes(wildFire) && (!s.fires.length || s.mantra) && s.fires.length < 5)
    list.push(o("夺取" + wildFire, { next: "fire", target: wildFire }, 4, "无人先取，转异火炼化"));
  if (t === 19 && !B(s) && s.rank >= 9 && s.element.includes("火") && !s.fires.includes("净莲妖火") && (!s.fires.length || s.mantra) && s.fires.length < 5)
    list.push(o("争净莲妖火", { next: "fire" }, 4, "转妖火炼化"));
  const r = yield q(
    "revengeWorld",
    name,
    list,
    parent,
    "萧炎陨落后的因果。古玉在" + s.jade + "，药尘" + s.yaoDest
  );
  if (r.f.next) yield* fire(s, r.round, r.f.target || "净莲妖火");
}
function* rivalWar(s, parent) {
  const a = yield q(
    "foeWar",
    "双帝之争",
    [
      buff("撤出中州", { armor: 12 }, 4, { set: { warResolved: true } }, "萧炎封印魂天帝，旧怨未消"),
      buff(
        "倒戈护住联军",
        { pass: 7 },
        3,
        { feud: -s.enmity, set: { hall: false, warResolved: true } },
        "萧炎仍须自燃帝身"
      ),
      s.hall && capRank(s) && buff(
        "截断联军退路",
        { power: 2 },
        2,
        { set: { warResolved: true, blockedArmy: true } },
        "联军受创，帝战仍由萧炎收尾"
      ),
      die(s, "双帝余波", 3)
    ],
    parent,
    "敌对状态不能借用炎帝庇护。未至帝境只能在外围出手"
  );
  if (!s.ended) yield* bloodRise(s, a.round);
}

// src/story/mainland.js
function* storyScene(s, parent) {
  const t = H.id(s.year), b = B(s), p = str(s), flame = !b && s.rank >= 1 && s.element.includes("火") && (!s.fires.length || s.mantra) && s.fires.length < 5;
  if (s.year < -15) {
    if (t !== void 0) yield* ancient(s, parent);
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
  const gain = (l, n, w = 2, fx = {}, memo = "") => xp(s, l, n, w, fx, memo);
  const aid = (l, n, key, memo, w = 3) => gain(l, n, w, { add: key }, memo);
  const risk = (l, min) => strength(s) >= min ? gain(l + "成功", 28) : s.exp ? gain(l + "重伤", -24) : buff(l + "重伤", { armor: -12 });
  const target = (name, minimum) => flame && p >= minimum && !s.fires.includes(name) && o("争夺" + name, { next: "fire", target: name }, 2, "转异火炼化条件");
  let title, list;
  if (t === -15) {
    title = "萧炎出生";
    list = [
      gain("萧家满月宴，吞服灵果", 16),
      buff("萧家供奉传功", { rate: 12 }),
      b && !S.high(s) && buff("成为萧家守护兽", { armor: 15 }, 4, { set: { guardXiao: true } }, "少年萧炎可与你结契")
    ];
  } else if (t === -4) {
    title = "萧炎凝旋";
    list = [gain("观摩萧炎凝旋", 14), buff("领悟聚气诀", { pass: 6 }), gain("吞服萧家聚气散", 22)];
  } else if (t === -3) {
    title = "斗气倒退";
    list = [
      gain("靠近骨炎戒，斗气被吸走", -15),
      gain("吸收残余药力", 12),
      aid("为药老补充灵魂力", 10, "药老认可", "萧炎拜师时可得功法")
    ];
  } else if (t === 0) {
    title = "萧家退婚";
    list = [
      aid("押萧炎赢（莫欺少年穷）", 10, "押萧炎", "押中可获丹药或功法，失手受罚", 4),
      aid("押纳兰嫣然赢", 22, "押纳兰", "扶持嫣然可改变胜负，押中有奖", 3),
      gain("趁乱顺走葛叶的聚气散", 26, 3),
      !s.yanFriend && !s.enmity && buff("当众声援萧炎", { pass: 5 }, 4, { set: { yanFriend: true } }, "直接与少年萧炎结下善缘")
    ];
  } else if (t === 1) {
    title = "魔兽山脉";
    list = [
      aid("给萧炎带路", 16, "萧炎旧识", "沙漠寻火时加开莲子"),
      gain("偷喝伴生紫晶源", 28),
      risk("硬闯狮王洞", 5),
      gain("被紫晶翼狮王拍飞", -18),
      b && gain("吞下紫火", 24),
      flag(s, "药老认可") && buff("药老传授玄阶功法", { rate: 28 }, 6)
    ];
  } else if (t === 2) {
    if (!s.desert && !s.fires.includes("青莲地心火")) {
      yield* desertQuest(s, parent);
      return;
    }
    title = "沙漠寻火";
    list = [
      gain("吸收青莲地火余温", 14),
      flag(s, "萧炎旧识") && gain("萧炎分你一颗地火莲子", 50, 6),
      aid("给青鳞解围", 12, "青鳞相助", "蛇类追杀可免死一次"),
      gain("抢了古河的冰灵寒泉", 22),
      snake(s) && buff("美杜莎赐血", { rate: 22 }),
      risk("抢夺蛇族灵药", 4)
    ];
  } else if (t === 3) {
    yield* duel(s, parent);
    if (s.peace) return;
    if (s.nalanWon) {
      yield qChoice(
        "nalanVictory",
        "败者下山",
        [
          buff("护送萧炎离开", { armor: 6 }, 1, { ties: { 萧炎: 25 } }),
          buff("留在山上庆功", { pass: 4 }, 1, { ties: { 纳兰嫣然: 25 } })
        ],
        parent
      );
      return;
    }
    title = "三年之约";
    list = [
      gain("观战顿悟", 16),
      risk("近观火莲，参悟余焰", 5),
      gain("被云岚宗长老震伤", -20),
      aid("替萧炎拦下追兵", 20, "云岚宗通缉", "再上云岚宗时触发追杀")
    ];
  } else if (t === 4) {
    if (s.yunProof) {
      yield* cloudTrial(s, parent);
      if (s.cloudSafe) return;
    }
    title = "萧家遇袭";
    list = [
      aid("救下萧家族人", 16, "萧家恩人", "炎盟成立时可领破宗丹", 5),
      aid("趁火打劫萧家", 38, "萧家仇敌", "萧炎归来时遭到清算"),
      risk("阻拦魂殿护法", 7),
      gain("吞服萧家库存丹药", 18)
    ];
  } else if (t === 5) {
    title = "陨落心炎";
    list = [
      gain("蹭萧炎的心火淬体", 20),
      gain("火毒入体", -20),
      risk("拦截韩枫", 6),
      flag(s, "内院") && buff("苏千传授控火术", { rate: 28 }, 5),
      target("陨落心炎", 3),
      aid("救下磐门学员", 15, "磐门援手", "再上云岚宗时有人接应")
    ];
  } else if (t === 51) {
    title = "内院修炼";
    list = [gain("炼化心火余烬", 21), buff("苏千指点斗技", { power: 1 }), gain("火毒攻心", -14)];
  } else if (t === 52) {
    title = "黑角域清算";
    list = [gain("炼化海心焰余火", 23), risk("阻拦韩枫", 6), buff("内院长老护法", { ward: 1 })];
  } else if (t === 71) {
    title = "岩浆世界";
    list = [
      target("陨落心炎", 4),
      gain("炼化火珠", 20),
      buff("天火尊者传授控火诀", { rate: 15 }),
      risk("闯入蜥蜴人领地", 7)
    ];
  } else if (t === 81) {
    title = "叶家救援";
    list = [gain("炼化阳火古坛余热", 18), buff("小医仙赠解毒丹", { ward: 1 }), risk("拦截冰河谷", 7)];
  } else if (t === 6) {
    if (flag(s, "萧家仇敌") && s.enmity) {
      yield* rival(s, parent, true);
      return;
    }
    if (flag(s, "云岚宗通缉")) {
      yield* battle(s, parent, "云岚宗追杀", 5, "旧怨");
      if (s.ended) return;
    }
    if (s.cloudSafe) {
      yield qChoice(
        "newCloud",
        "云岚与炎盟",
        [
          buff("护送药老突围", { ward: 1 }, 1, { add: "救援药老" }),
          buff("辅佐云韵重整宗门", { pass: 7 }, 1, { set: { cloudMaster: true } })
        ],
        parent
      );
      return;
    }
    title = "云岚宗覆灭";
    list = [
      gain("捡漏云岚宗丹库", 18),
      gain("被魂殿锁链抽中", -18),
      aid("帮萧炎抢救药老", 20, "救援药老", "亡魂山脉开放星陨阁支援"),
      flag(s, "磐门援手") && buff("磐门接应", { ward: 1 }, 6)
    ];
  } else if (t === 7) {
    title = "炎盟成立";
    list = [
      gain("领取炎盟丹药", 16),
      flag(s, "萧家恩人") && buff("萧炎赠破宗丹", { pass: 18 }, 7, { add: "炎盟庇护" }, "双帝之战多一道庇护"),
      snake(s) && gain("蛇人迁徙，吞服蛇髓", 30),
      risk("迎战出云毒师", 5),
      buff("中毒失去部分修为加成", { rate: -10 })
    ];
  } else if (t === 8) {
    title = "天山血潭";
    list = [
      gain("吸收血潭余能", 14),
      p >= 6 && gain("随萧炎潜入潭底", 45, 5),
      gain("被噬金鼠群震伤", -18),
      buff("借鼠潮锤炼灵魂", { sense: 2 }),
      s.species === "噬金鼠" && buff("族长亲授秘法", { pass: 18 }, 6)
    ];
  } else if (t === 9) {
    title = "丹塔丹会";
    list = [
      gain("吞了萧炎的废丹", 15),
      gain("被丹雷劈中", -14),
      risk("抢夺丹界药材", 6),
      s.pill >= 5 && o("报名丹会", { next: "contest" }, 8, "五品以上开放丹会考核"),
      b && gain("混进丹界吃药材", 28)
    ];
  } else if (t === 10) {
    title = "营救药老";
    list = [
      gain("吸收魂殿残魂", 16),
      risk("拦截魂殿尊老", 8),
      flag(s, "救援药老") && buff("星陨阁长老护法", { ward: 2 }, 6),
      aid("接应萧炎", 18, "天府援军", "天府联盟开放额外传承")
    ];
  } else if (t === 101) {
    title = "远古遗迹";
    list = [
      gain("熔炼远古骸骨", 18),
      gain("收取天阶斗技", 24),
      ["太虚古龙", "天妖凰"].includes(s.species) && o("争夺龙凰本源果", { next: "fruit" }, 9, "开放龙凰血脉"),
      !s.friend && buff("救下紫妍", { ward: 1 }, 3, { set: { friend: "紫妍" } }, "紫妍结为挚友，开放龙族护法")
    ];
  } else if (t === 102) {
    title = "古界天墓";
    list = [
      gain("吸收天墓余能", 15),
      buff("抵御灵魂威压", { sense: 1 }),
      p >= 8 && s.clan && s.clan !== "灵族" && o("随萧炎入天墓", { next: "tomb" }, 9, "开放天墓传承")
    ];
  } else if (t === 11) {
    title = "菩提古树";
    list = [
      gain("捡到一枚菩提子", 20),
      gain("被困菩提幻境", -21),
      p >= 8 && buff("树下参悟百世", { pass: 16, rate: 22 }, 4),
      aid("替萧炎守阵", 16, "菩提心印", "妖火幻境中开放免死")
    ];
  } else if (t === 12) {
    title = "净莲妖火";
    list = [
      gain("吸收妖火余烬", 20),
      s.pieces >= 4 ? buff("四图合一，破除幻境", { ward: 1 }) : gain("陷入幻境", -22),
      flag(s, "菩提心印") && buff("识破幻境，获得净莲印", { ward: 1 }, 6),
      p >= 8 && risk("解救火奴", 9),
      target("净莲妖火", 9),
      aid("带出残存药族长老", 14, "药族引荐", "药典开放高阶丹方")
    ];
  } else if (t === 13) {
    title = "药族之劫";
    list = [
      gain("吞服药族遗丹", 24),
      gain("被虚无吞炎灼伤", -23),
      flag(s, "药族引荐") && buff("药丹传授九品丹方", { rate: 35 }, 6),
      aid("护送萧炎撤离药界", 16, "古帝玉线索", "古帝洞府开放雏丹争夺"),
      risk("拦截魂族长老", 8)
    ];
  } else if (t === 14) {
    title = "古帝洞府";
    list = [
      gain("吸收异火广场余火", 18),
      gain("被老龙皇震伤", -20),
      p >= 8 && s.mantra && aid("参悟古帝石像", 38, "古帝传承", "巅峰时可抽古帝源气", 6),
      peak(s) && s.soul === 3 && flag(s, "古帝玉线索") && gain(
        "夺得帝品雏丹",
        40,
        8,
        { add: "帝品雏丹", set: { takenPill: true } },
        "魂天帝失去雏丹，改抽帝路争夺"
      ),
      p >= 7 && gain("随萧炎进入洞府", 27)
    ];
  } else if (t === 111) {
    title = "天府联盟";
    list = [
      gain("分得丹塔灵药", 20),
      flag(s, "天府援军") && buff("星陨阁传功", { power: 2, pass: 8 }, 6),
      buff("联军护法", { ward: 1 }),
      risk("拦截魂殿尊老", 8)
    ];
  } else return;
  if (!s.yanFriend && !s.enmity && p >= ([11, 12, 13, 14, 111].includes(t) ? 8 : [9, 10, 101, 102].includes(t) ? 7 : t >= 5 ? 5 : b ? 2 : 0) && [-4, 0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 101, 102, 111].includes(t))
    list.push(
      buff(
        b ? "救下萧炎，结为挚友" : "与萧炎联手脱险",
        { ward: 1 },
        s.guardXiao ? 10 : b ? 4 : 3,
        { set: { yanFriend: true } },
        "结为挚友，战时可获联军接应"
      )
    );
  if (s.yanFriend && !s.arrayKey && p >= 6 && [10, 11, 12, 13, 14, 111].includes(t))
    list.push(
      buff(
        "萧炎传授异火阵印",
        { pass: 5 },
        5,
        { set: { arrayKey: true } },
        "可护送伤员，圣境巅峰可破血祭支脉"
      )
    );
  if (t === 1 && !s.friend)
    list.push(
      buff("救下小医仙", { armor: 14 }, 3, { set: { friend: "小医仙" } }, "结为挚友，冲关失败可护法")
    );
  if (t === 2 && !s.friend)
    list.push(
      buff("替海波东解封", { power: 1 }, 2, { set: { friend: "海波东" } }, "冰皇护法，冲关获得加成")
    );
  if (p >= 7 || b && S.noble(s) || s.lineage >= 2)
    list = list.filter(
      (a) => a && !/偷喝|偷吃|被葛叶|被紫晶翼狮王|被云岚宗长老|被噬金鼠|混进丹界|吞了萧炎|捡漏云岚|蹭萧炎/.test(
        a.label
      )
    );
  if (list.filter(Boolean).length < 2)
    list.push(gain("炼化残余斗气", 16), buff("感悟空间波动", { sense: 1 }));
  if (s.enmity)
    list = list.filter(
      (a) => a && !/随萧炎|萧炎赠|给萧炎|接应萧炎|替萧炎|给药老|救下萧家|救下磐门|护送萧炎|押萧炎|帮萧炎|萧炎分你|蹭萧炎|为药老/.test(
        a.label
      )
    );
  const robbery = list.find((a) => a?.f?.add === "萧家仇敌");
  if (robbery) robbery.f.feud = 2;
  if (conflicts[s.year] && [-4, -3, 0, 1, 2, 3, 5, 7, 8, 13, 14, 19, 21].includes(s.year))
    list.push(grievance(s, conflicts[s.year]));
  if (t === 4 && p >= 4 && !s.enmity)
    list.push(
      buff("救出萧战", { pass: 6 }, 3, { set: { fatherSaved: true } }, "萧家保有古玉，魂族须另行夺玉")
    );
  if (t === 13 && p >= 6)
    list.push(
      buff("护住药族丹师", { sense: 1 }, 3, { set: { yaoSaved: true } }, "古帝洞府可获九品丹药")
    );
  if (t === 14 && s.yaoSaved) list.push(gain("药族赠九品丹", 65, 6));
  if (t === 14 && s.fatherSaved)
    list.push(
      buff("萧战封存古玉", { ward: 2 }, 6, { set: { sealedJade: true } }, "洞府未开，双帝大战取消")
    );
  if (list.filter(Boolean).length < 2)
    list.push(buff("经脉震伤", { armor: -10 }), gain("炼化残余斗气", 8));
  const id = "xiao" + (t < 0 ? "m" + -t : t);
  const pick = [0, 3, 4, 6, 9, 13, 14].includes(t) ? yield* decide(s, id, title, list.filter(Boolean), parent, t) : yield q(id, title, list, parent, stamp(s.year));
  if (s.ended) return;
  switch (pick.f.next) {
    case "fire":
      yield* fire(s, pick.round, pick.f.target);
      break;
    case "contest": {
      const d = yield q(
        "danRound",
        "丹会考核",
        [
          s.exp ? gain("止步幻境，灵魂受损", -16) : buff("止步幻境，灵魂受损", { rate: -10 }),
          gain("通过丹界考核", 26),
          s.pill >= 7 && o("跻身前十", { next: "star" }, 4, "进入星域"),
          s.pill >= 8 && buff("夺冠，获得魂诀", { sense: 2 }, 2, { next: "star" }, "进入星域")
        ],
        pick.round,
        "五品参赛，七品以上可争前十"
      );
      if (d.f.next) {
        const m = yield q(
          "star",
          "星域机缘",
          [gain("炼化星辰之力", 34), buff("获得龙印", { pass: 10 }), target("三千焱炎火", 1)],
          d.round,
          "丹会前十可进星域"
        );
        if (m.f.next) yield* fire(s, m.round, m.f.target);
      }
      break;
    }
    case "tomb":
      yield q(
        "tomb",
        "天墓传承",
        [
          gain("吞服九星能量核", 40),
          buff("先祖灌顶", { rate: 32 }),
          buff("获得天墓印记", { power: 2 }, 2, { add: "天墓" }),
          s.clan === "萧族" && buff("萧玄换血", { rate: 50, pass: 10 }, 4)
        ],
        pick.round,
        "远古族裔、斗尊以上，天墓开启当年"
      );
      break;
    case "fruit":
      yield q(
        "fruit",
        "龙凰本源果",
        [
          skill("龙凰血脉", { rate: 38, power: 2 }, 4, { add: "龙凰血脉" }, "六阶起突破率加7个百分点"),
          gain("果实反噬", -26),
          gain("让给紫妍，获古龙精血", 40)
        ],
        pick.round,
        "古龙或天妖凰亲自夺果"
      );
      break;
  }
  if (!s.ended && H.canon(s) && pick.f.feud) yield* rival(s, pick.round, true);
}

// src/story/market.js
function* bazaar(s, parent) {
  const price = s.bonds.雅妃 >= 25 ? 12 : 18;
  const options = [
    buff("寄售沿途所得", { silver: 12 }),
    xp(s, "参悟古物上的斗气", 14),
    s.silver >= price && buff("拍下护心古玉", { silver: -price, ward: 1 }),
    s.silver >= price && s.pieces < 4 && buff(
      "拍下妖火残片",
      { silver: -price },
      1,
      { set: { pieces: s.pieces + 1 } },
      "集齐四角可破妖火幻境"
    ),
    s.silver >= 30 && s.protege && buff(
      "资助弟子远游",
      { silver: -30, pass: 4 },
      1,
      { set: { heir36: true } },
      "弟子游历归来，可传位归隐"
    )
  ];
  if (!B(s) && s.silver >= 35 && s.element?.includes("火") && !s.mantra && s.rank > 0)
    options.push(
      buff(
        "换取焚诀残本",
        { silver: -35 },
        1,
        { set: { mantra: true, grade: Math.max(0, s.grade), method: "焚诀·残卷" } },
        "保留原有功法加成，开启多火融合"
      )
    );
  if (s.body === "厄难毒体" && s.silver >= 25 && !materials(s)[2])
    options.push(o("竞得菩提化体涎", { loot: "菩提化体涎", d: { silver: -25 } }, 1, "毒丹材料"));
  yield qChoice(
    "bazaar",
    "行商 · 竞宝",
    options,
    parent,
    "商金 " + s.silver + " · " + (price === 12 ? "雅妃为你留了折扣" : "可先寄售，再等下次开市")
  );
}
function* fireThief(s, parent) {
  const allowed = !B(s) && s.element?.includes("火") && s.rank >= 1 && (!s.fires.length || s.mantra) && s.fires.length < 5;
  if (!allowed) return;
  const name = s.year === 2 ? "青莲地心火" : s.year === 7 ? "海心焰" : s.year === 19 ? "净莲妖火" : "";
  if (!name || s.fires.includes(name)) return;
  const conditions = s.year === 7 ? s.hanTrail || s.rank >= 5 : s.year === 19 ? s.pieces >= 4 || s.rank >= 8 : true;
  if (!conditions) return;
  const a = yield qChoice(
    "seek36",
    name + " · 归属",
    [
      o("抢先寻找本源", { next: "find" }, 1, "通过试炼后仍须自行炼化"),
      buff("留下火种，换取人情", { pass: 2 }, 1, { ties: { 萧炎: 15 } }),
      xp(s, "收取余火，安全离开", 15)
    ],
    parent,
    s.year === 7 ? "韩枫败走，海心焰失去庇护" : "若先行收服，原有持火者将失去机缘"
  );
  if (!a.f.next) return;
  const weight = 3 + strength(s) + (s.snakePact && s.year === 2 || s.pieces >= 4 && s.year === 19 || s.hanTrail && s.year === 7 ? 5 : 0);
  const r = yield q(
    "seekTrial",
    "寻火试炼",
    [
      o("锁定本源", { next: "refine" }, weight, "开启炼化"),
      buff("火浪逼退，错失先机", { armor: -5 }, 4)
    ],
    a.round
  );
  if (r.f.next) yield* fire(s, r.round, name);
}

// src/story/factions.js
function* faction36(s, parent) {
  const guilds = [
    ["星陨阁", "风尊者", "护送药尘旧部", "星陨令", { ward: 1 }],
    ["风雷阁", "雷尊者", "闯过九天雷狱", "风雷真意", { power: 2 }],
    ["焚炎谷", "唐震", "替唐火儿稳住丹火", "九龙火印", { rate: 13 }],
    ["冰河谷", "冰尊者", "镇压寒潭毒雾", "玄冰护体", { armor: 18 }],
    ["花宗", "云韵", "护持花宗继位大典", "花宗信物", { pass: 6 }],
    ["丹塔", "曹颖", "为丹塔修复灵魂古阵", "丹塔客卿", { sense: 2 }],
    ["天冥宗", "天冥宗长老", "潜入九幽秘境", "幽冥古卷", { power: 1, armor: 8 }],
    ["古族", "古薰儿", "为古界守门", "古界令", { pass: 5 }],
    ["魂殿", "魂殿护法", "护送分殿密函", "分殿令", { power: 1, rate: 7 }]
  ];
  const opts = guilds.filter(
    ([n2]) => !(n2 === "花宗" && s.year < 11) && !(n2 === "星陨阁" && s.hall) && !(n2 === "魂殿" && s.coalition)
  ).map(
    ([n2, who2, task, gift2, d]) => o(
      n2 + " · " + task,
      { next: "job", n: n2, who: who2, gift: gift2, duty: d },
      1,
      "完成可获" + gift2 + "，留下客卿身份。" + (n2 === "魂殿" ? "将投靠魂殿。" : "")
    )
  );
  const act = yield qChoice(
    "guild36",
    "中州 · 九方请帖",
    [...opts, buff("独行，不受征召", { pass: 2 })],
    parent,
    "选一方势力结交，原修行门派保留。声望、境界与故人情分可提高成功率。"
  );
  if (!act.f.next) return;
  const { n, who, gift, duty } = act.f, chance2 = clamp(42 + strength(s) * 4 + (s.bonds[who] || 0) / 3 + Math.min(10, s.standing), 30, 95);
  yield q(
    "guildTrial",
    n + " · 试炼",
    [
      buff("受赐" + gift, duty, Math.round(chance2), {
        ties: { [who]: 35 },
        set: { guest36: n, ...n === "魂殿" ? { hall: true, coalition: false } : {} }
      }),
      buff("错失客卿之位", { sense: 1 }, 100 - Math.round(chance2))
    ],
    act.round,
    "结交成功率 " + Math.round(chance2) + "%"
  );
  if (s.guest36 === "焚炎谷" && !B(s) && s.element?.includes("火") && (!s.fires.length || s.mantra) && !s.fires.includes("九龙雷罡火"))
    yield* fire(s, act.round, "九龙雷罡火");
  if (s.guest36 === "丹塔" && s.pill) yield* pill(s, act.round);
}
function* benefactor(s, parent) {
  const cards = [];
  const offer = (n, l, d, desc) => {
    if (s.bonds[n] >= 30)
      cards.push(buff(n + " · " + l, d, 1, { ties: { [n]: -20 } }, desc + "，消耗20情分"));
  };
  if (!s.yanDead && !s.enmity) offer("萧炎", "赠丹", { pass: 5 }, "请故友炼制破境灵丹");
  offer("雅妃", "商会分红", { silver: 32 }, "取回寄售所得");
  offer("海波东", "冰皇护法", { ward: 1 }, "获得一次免死");
  offer("紫妍", "古龙精血", { power: 1 }, "淬炼肉身");
  offer("云韵", "风之极", { rate: 12 }, "参悟风系传承");
  offer("药尘", "灵魂指点", { sense: 2 }, "修行灵魂力量");
  offer("小医仙", "疗毒", { armor: 8, ...s.scars ? { scars: -1 } : {} }, "缓解伤势");
  offer("美杜莎", "蛇族接应", { ward: 1 }, "免死一次");
  if (!cards.length) return false;
  yield qChoice(
    "favor36",
    "故人之约",
    [...cards, xp(s, "保留情分，闭关自修", 12)],
    parent,
    "不同故人提供不同的援助"
  );
  return true;
}

// src/story/council.js
function* lastStand(s, parent) {
  const chance2 = Math.min(
    90,
    Math.max(15, s.world.strength - 42 + 5 * s.pill + 6 * s.world.allies.length)
  );
  const action = yield qChoice(
    "council",
    "天府急令",
    [
      buff(
        "护送伤员退入西北",
        { armor: 12 },
        1,
        { set: { order: "群雄割据", warResolved: true } },
        "保存宗门，放弃帝路"
      ),
      !s.hall && !s.enmity && buff("借魂力续接传承", { armor: -6 }, 1, { next: "aid" }, `破境机会 ${chance2}%`),
      buff(
        "随诸族封界",
        { pass: 5 },
        1,
        { set: { order: "诸族封界", warResolved: true } },
        "封闭位面，庇护族人"
      ),
      s.silver >= 30 && !s.hall && !s.enmity && buff(
        "请丹塔合炼天丹",
        { silver: -30 },
        1,
        { next: "pill" },
        `破境机会 ${Math.min(95, chance2 + 15)}%`
      )
    ],
    parent,
    `帝路积累 ${s.world.strength}/100。联军大阵将破，药鼎内只剩最后一缕火光。`
  );
  if (!action.f.next) return;
  const win = action.f.next === "pill" ? Math.min(95, chance2 + 15) : chance2;
  yield q(
    "rekindle",
    "重燃帝火",
    [
      buff("万火归一，炎帝出关", { ward: 1 }, win, {
        set: { rescuedYan: true, warResolved: true, frontSaved: true }
      }),
      buff("古阵崩解，魂族夺势", { scars: 1 }, 100 - win, {
        set: { warResolved: true, order: "魂帝统治" }
      })
    ],
    action.round,
    `联军破境 ${win}%`
  );
}

// src/story/timeline.js
function zone(s) {
  if (s.region) return s.region;
  if (s.origin === "丹界") return "中州";
  const home = s.origin;
  if (["乌坦城", "青山镇", "加玛圣城", "魔兽山脉", "加玛皇宫"].includes(home) || s.clan === "萧族" && !s.clanSafe && s.kin >= 2)
    return "加玛";
  if (snake(s) || ["石漠城", "塔戈尔沙漠", "地底岩浆"].includes(home)) return "沙漠";
  if (["黑角域", "迦南城"].includes(home) || s.path === "学院" || flag(s, "内院")) return "黑角域";
  if (B(s) && !s.form || [
    "兽域",
    "天目山脉",
    "骸骨山脉",
    "莽荒古域",
    "兽域边境",
    "古龙岛",
    "天妖凰族地",
    "冥蛇地脉",
    "九幽黄泉"
  ].includes(home))
    return "兽域";
  return "中州";
}
function promised(s, t) {
  if (H.canon(s) && s.vocation && [0, 1, 2, 3, 4, 5, 7, 8, 10, 11, 13, 15, 19, 20, 21].includes(t))
    return true;
  if (s.yanDead)
    return [21, 22, 37].includes(t) || t === 3 && s.deadAt < 3 || t === 8 && s.yunGuard || t === 9 && s.serpentAlly || t === 14 && ["魂殿", "封存"].includes(s.yaoDest) || t === 18 && (s.caoWin || s.hall || s.desertPact || s.coalition || s.jade === "自持");
  if (t < -15) return t <= -1100 || s.clan === "萧族" && !s.clanSafe && (t === -1e3 || t === -999);
  if (s.enmity && s.seekAt === t) return true;
  if (!H.canon(s))
    return !s.order && (t === -15 && s.clanSafe && s.clan === "萧族" || t === 0 && s.birthFavor || t === 14 && s.ringOwner && s.disciple || [21, 22].includes(t) && (s.takenPill || s.sealedJade || s.clanSafe && s.clan === "萧族" || s.ringOwner && s.rank >= 7));
  if (t === 22 && s.vocation && H.canon(s) && s.hero?.progress < 100) return true;
  if (t === 22) return !!(s.enmity && s.hall || bonded(s) && str(s) >= 7 || flag(s, "炎盟庇护"));
  if (t === -4 && s.guardXiao || t === 1 && flag(s, "药老认可") || t === 2 && flag(s, "萧炎旧识") || t === 3 && (flag(s, "押萧炎") || flag(s, "押纳兰")))
    return true;
  if (t === 8 && ["磐门援手", "云岚宗通缉", "萧家仇敌"].some((x) => flag(s, x)) || t === 9 && flag(s, "萧家恩人") || t === 14 && flag(s, "救援药老"))
    return true;
  return !!(t === 18 && (flag(s, "天府援军") || s.yanFriend && str(s) >= 6) || t === 19 && flag(s, "菩提心印") || t === 20 && flag(s, "药族引荐") || t === 21 && (flag(s, "古帝玉线索") || s.fatherSaved || s.yaoSaved));
}
function localOpportunity(s, t) {
  if (!J.visits[t] || s.order || t - (s.window ?? -Infinity) < 3 || t - (s.lastTrip ?? -Infinity) < 6)
    return false;
  const z = zone(s), p = str(s), traveller = ["佣兵团", "散修"].includes(s.path) && s.pathRank >= 1;
  if (t < -15) {
    if (t <= -999) return !s.clanSafe && (!!s.clan || p >= 6 || s.path === "远古遗种");
    if (t === -90) return z === "中州" || s.path === "丹坊" || s.pill;
    return !s.ringTried && (!B(s) || s.form) && (z === "加玛" || z === "中州" || s.path === "丹坊" || s.pill || traveller);
  }
  if (s.yanDead)
    return [1, 2, 4, 5, 8, 9, 11, 13, 14, 16, 17, 18, 19, 20].includes(t) && (s.hall || s.coalition || s.jade === "自持" || p >= 5);
  if (!H.canon(s))
    return [-15, -4, 0, 3, 5, 9, 14, 16, 19, 21, 22].includes(t) && (s.clanSafe || s.ringOwner || p >= 7);
  if (t === -15 || t === -4 || t === -3 || t === 0) return z === "加玛" || s.guardXiao;
  if (t === 1) return z === "加玛" || traveller || s.origin === "魔兽山脉";
  if (t === 2) return z === "沙漠" || traveller || s.fires.length > 0;
  if (t === 3 || t === 4) return z === "加玛" || s.clan === "萧族" || s.path === "佣兵团" && p >= 3;
  if ([5, 6, 7, 10].includes(t)) return z === "黑角域" || flag(s, "外院") || p >= 5 && traveller;
  if (t === 8 || t === 9) return z === "加玛" || z === "沙漠" || s.yanFriend;
  if (t === 11)
    return s.origin === "天目山脉" || s.species === "噬金鼠" || p >= 5 && (z === "中州" || traveller);
  if (t === 12 || t === 13)
    return s.path === "丹坊" || s.pill >= 2 || s.clan === "药族" || s.origin === "圣丹城";
  if (t === 14 || t === 18)
    return p >= 6 && (z === "中州" || s.clan === "魂族" || s.yanFriend || s.hall);
  if (t === 15)
    return p >= 5 && (z === "兽域" || s.species === "太虚古龙" || s.species === "天妖凰" || traveller);
  if (t === 16) return p >= 6 && s.clan && s.clan !== "灵族";
  if (t === 17) return p >= 6 && (traveller || s.origin === "莽荒古域" || z === "兽域");
  if (t === 19)
    return p >= 7 && (s.fires.length || s.clan === "炎族" || s.clan === "魂族" || have(s, "残图"));
  if (t === 20) return s.clan === "药族" || p >= 6 && (s.pill >= 4 || s.clan === "魂族");
  if (t === 21) return p >= 8 && (s.clan || s.mantra || s.emperorMark);
  return t === 22 && p >= 8 && z === "中州" && !s.enmity;
}
var bloodDue = (s, t) => t === 22 && H.canon(s) && s.clan === "萧族" && !s.bloodAwake;
var nextStop = (s) => H.nodes.find(([t]) => t > s.year && (bloodDue(s, t) || promised(s, t) || localOpportunity(s, t)));
function* timeline(s, parent) {
  const t = s.year;
  if (H.id(t) === void 0) return false;
  if (t === 22 && s.world?.standoff && H.canon(s) && !s.warResolved) {
    yield* lastStand(s, parent);
    return true;
  }
  if (t >= 22 && s.clan === "萧族" && !s.bloodAwake && H.yan(s)) {
    yield* bloodRise(s, parent);
    if (s.ended) return true;
  }
  if (s.enmity && t === s.seekAt && t < 22 && !s.yanDead && !(t === 3 && (flag(s, "押萧炎") || flag(s, "押纳兰"))) && !(t === 8 && flag(s, "萧家仇敌"))) {
    yield* rival(s, parent, true);
    return true;
  }
  if (!promised(s, t)) {
    if (!localOpportunity(s, t)) return false;
    const offer = s.yanDead ? "追查古玉下落" : t >= -15 && !H.canon(s) ? s.clanSafe ? "萧界历练" : "追寻药尘传承" : J.visits[t];
    const card = yield* personal(s, parent, offer);
    if (!card || s.ended) return true;
    parent = card.round;
  }
  if (s.vocation && H.canon(s) && destination(t)) {
    const attend = yield* travel(s, zone(s), parent);
    if (!attend) {
      if (t === 3) yield* duel(s, parent);
      return true;
    }
    s.region = destination(t);
  }
  if (s.vocation && H.canon(s) && t === 11) yield* faction36(s, parent);
  if (s.vocation && !s.ended && H.canon(s) && episodes[t]) yield* extraScene(s, parent, t);
  if (!s.ended && s.vocation && H.canon(s) && [2, 7, 19].includes(t)) yield* fireThief(s, parent);
  if (!s.ended) yield* storyScene(s, parent);
  return true;
}

// src/story/battle.js
function* battle(s, parent, who = "", tier = 0, origin = "") {
  if (!who) {
    const base = force(s), enemies = [
      ["佣兵团", 1],
      ["狼头佣兵团", 2],
      ["二阶魔兽", 2],
      ["大斗师", 3],
      ["三阶魔兽", 3],
      ["四阶魔兽", 4],
      ["斗灵", 4],
      ["斗王", 5],
      ["五阶魔兽", 5],
      ["斗皇", 6],
      ["紫晶翼狮王", 6],
      ["天毒蝎龙兽", 7],
      ["七阶魔兽", 7],
      ["斗宗", 7],
      ["八阶魔兽", 8],
      ["斗尊", 8],
      ["半圣", 9],
      ["九阶魔兽", 9],
      ["斗圣", 10],
      ["九星斗圣", 11]
    ].filter(
      ([n, k]) => k >= Math.max(1, base - 1) && k <= Math.min(11, base + 2) && (n !== "天毒蝎龙兽" || s.species !== n && ["兽域", "中州"].includes(zone(s))) && (n !== "狼头佣兵团" || zone(s) === "加玛" && s.year >= -15 && s.year <= 1) && (n !== "紫晶翼狮王" || zone(s) === "加玛" && s.year >= -30 && s.year <= 20)
    );
    if (s.year >= -50 && s.year < 22 && base >= 5 && base <= 8) enemies.push(["魂殿护法", 7]);
    if (zone(s) === "黑角域" && s.year >= 1 && s.year < 7 && !s.ringVengeance && base >= 4 && base <= 7)
      enemies.push(["药皇韩枫", 6]);
    if (zone(s) === "中州" && s.pill && s.year >= 9 && s.year <= 19 && base >= 6 && base <= 9)
      enemies.push(["慕骨老人", 8]);
    if ((s.hall || s.coalition) && s.year >= 14 && s.year < 22 && base >= 7)
      enemies.push(["魂灭生", 10]);
    if (flag(s, "青鳞相助") && base <= 7) enemies.push(["蛇类魔兽", base + 2]);
    const e = yield q(
      "enemy",
      B(s) ? "猎杀者" : "遭遇强敌",
      enemies.map(
        ([name, n]) => o(name, { next: "fight", enemy: n }, 2, "对手战力" + n + "阶，己方" + strength(s) + "阶")
      ),
      parent,
      "按境界与时代选择对手"
    );
    who = e.label;
    tier = e.f.enemy;
    parent = e.round;
  }
  const diff = tier - strength(s), win = diff <= 0 && tier <= force(s) + 1;
  const options = [
    xp(s, "重伤逃脱", -18, 3),
    xp(s, "断臂求生", -28, 1),
    buff("燃烧精血脱身", { rate: -8 }, 3),
    win && xp(s, "反杀，夺得修炼资源", 32, 5),
    win && xp(s, "击败对手，炼化战利品", 18, 4),
    diff <= 1 && xp(s, "临阵突破", 26, 3),
    diff >= 1 && die(s, "不敌" + who, diff > 1 ? 2 : 1),
    flag(s, "青鳞相助") && who === "蛇类魔兽" && xp(s, "青鳞控蛇，吞噬蛇魂", 28, 8, { remove: "青鳞相助" }, "消耗青鳞援助"),
    origin && flag(s, "磐门援手") && xp(s, "磐门接应", 20, 7, { remove: "磐门援手" }),
    !B(s) && s.rank >= 5 && xp(s, "斗气化翼，脱身疗伤", 7, 2),
    s.form && xp(s, "化形混入人群，回城养伤", 9, 2),
    s.body === "碧蛇三花瞳" && who.includes("蛇") && xp(s, "碧蛇三花瞳收服蛇兽", 44, 8)
  ];
  if (who === "蛇类魔兽" && flag(s, "青鳞相助")) {
    for (let i = options.length - 1; i >= 0; i--)
      if (options[i] && (options[i].f.death || options[i].f.d?.ward < 0))
        options[i] = o("青鳞出手，免死", { remove: "青鳞相助" }, 4, "消耗青鳞援助");
  }
  yield q(
    "fight",
    origin ? who : "对战" + who,
    options,
    parent,
    "对手" + tier + "阶，己方" + strength(s) + "阶。差两阶不可反杀，危险时先扣免死"
  );
}
function* meet(s, parent) {
  const b = B(s), lib = b ? W.meet : L.encounters;
  const opts = lib.filter(([name, p, lo, hi, cond]) => {
    if (!S.allowed(s, name, b) || s.rank < lo || s.rank > hi || s.exp === 0 && p < 0) return false;
    if (!cond) return true;
    if (cond === "魂殿") return s.year >= -50 && s.year < 22;
    if (cond === "妖火") return s.year >= 19;
    if (cond === "成年" || cond === "雄" || cond === "雌")
      return s.age >= 18 && (cond === "成年" || s.sex === cond);
    if (cond === "化形") return s.form;
    return cond === s.origin || flag(s, cond);
  }).map(([n, p, , , cond]) => xp(s, n, p, cond ? 3 : 1));
  opts.push(
    o("遭遇强敌", { next: "battle" }, 3, "加抽对手和战果"),
    o("触发机缘", { next: "luck" }, 4, "加抽修炼机缘"),
    o("特殊成长经历", { next: "special" }, 3, "加抽特殊成长经历")
  );
  if (b) opts.push(o("血脉变异", { next: "awake" }, 2, "加抽觉醒能力"));
  opts.push(o("洞府寻宝", { next: "treasure" }, 4, "抽取本阶宝物"));
  if (!b && H.canon(s) && s.origin === "乌坦城" && s.year >= -4 && s.year <= 5)
    opts.push(xp(s, "萧家坊市捡漏", 32, 3));
  if (s.body === "厄难毒体") opts.push(xp(s, "吞毒修炼", 35, 4));
  if (s.body === "碧蛇三花瞳") opts.push(xp(s, "吸收蛇兽斗气", 32, 4));
  if (s.fires.length) opts.push(xp(s, "异火淬体", 35, 3));
  if (!s.friend && s.age >= 18)
    opts.push(
      buff(
        b ? "同族替你挡下雷劫" : "与散修联手夺丹",
        { ward: 1 },
        2,
        { set: { friend: b ? "同族挚友" : "散修挚友" } },
        "结为挚友，冲关加2点"
      )
    );
  if (s.age >= 18 && !s.lover && s.friend && (!b || s.friend === "同族挚友" || s.friend === J.paths[s.path]?.friend))
    opts.push(
      buff(
        b ? "同族合修，结为伴侣" : "结识道侣，合修斗气",
        { rate: 18 },
        3,
        { set: { lover: b ? "同族伴侣" : "同门道侣" } },
        "冲关加3点，开放携侣飞升和合修"
      )
    );
  if (s.lover) opts.push(xp(s, "道侣合修", 44, 4));
  if (s.friend === "小医仙" && s.year <= 36) opts.push(xp(s, "小医仙解毒疗伤", 38, 4));
  if (s.friend === "紫妍" && s.year <= 48) opts.push(xp(s, "紫妍赠龙血果", 38, 4));
  if (s.friend === "海波东" && s.year <= 55) opts.push(xp(s, "冰皇传授寒气淬体", 38, 4));
  if (s.pill) opts.push(xp(s, "自炼丹药", 24, 3));
  const x = yield q("meet", large(s) + "遭遇", opts, parent, "按境界、时代、物种、栖息地和能力筛选");
  if (x.f.next === "sideVisit") {
    yield* sideVisit(s, x);
    return;
  }
  const fn = { battle, luck: chance, special, awake, treasure }[x.f.next];
  if (fn) yield* fn(s, x.round);
}
function* preEmperor(s, parent) {
  if (s.clan !== "萧族" || s.year >= -15 || s.rank < 10 || s.clanSafe || s.protectedClan) return;
  const r = yield q(
    "riseClan",
    "萧族复兴",
    [
      buff(
        "半圣归族，重开祖地",
        { pass: 10 },
        5,
        { set: { protectedClan: true, clanSafe: true, clanRelic: true } },
        "家族守住传承，改写萧炎出身"
      ),
      buff(
        "独自炼化先祖源气",
        { rate: 20 },
        3,
        { set: { protectedClan: true, clanRelic: true } },
        "冲帝时开放先祖源气"
      ),
      buff("遭魂族伏击", { scars: 1 }, 2, { set: { protectedClan: true } })
    ],
    parent,
    "萧炎尚未出生，萧族已有半圣。保全族脉可改写退婚线"
  );
}
function* shelter(s, parent) {
  const t = s.year;
  if (redline(s) || t >= -90 || s.stasisAt === H.at(t)[0] || s.clanSafe && t < -1e3 && s.rank < 5)
    return;
  const dest = t < -3e4 ? -3e4 : t < -1e4 ? -1e4 : t < -1600 ? -1600 : t < -1100 ? -1100 : t < -1e3 ? -1e3 : t < -90 ? -90 : -50;
  if (dest - t < 10) return;
  const safe = H.at(t)[0];
  const options = [
    buff("留在当世修炼", { rate: 12 }, 6, { set: { stasisAt: safe } }),
    o(
      B(s) ? "血脉沉眠" : "封入远古遗迹",
      { jump: dest, stasis: true, set: { stasisAt: safe }, d: { armor: 12 } },
      3,
      "苏醒于" + H.at(dest)[1]
    ),
    s.rank >= 4 && o(
      "进入时空秘境",
      { jump: dest, stasis: true, set: { stasisAt: safe }, d: { pass: 6 } },
      2,
      "出关时进入" + H.at(dest)[1]
    )
  ];
  if (B(s) && t <= -999)
    options.push(
      o(
        "沉眠至药老时代",
        { jump: -50, stasis: true, set: { stasisAt: safe }, d: { rate: 10 } },
        3,
        "从韩枫弑师继续修炼"
      )
    );
  if (s.clan === "萧族" && s.rank >= 8 && s.clanSafe)
    options.push(
      o(
        "封印至萧炎出生",
        { jump: -15, stasis: true, set: { stasisAt: safe }, d: { pass: 7 } },
        6,
        "萧族保留传承，改抽帝裔线"
      )
    );
  const h = yield qChoice(
    "stasis",
    "跨世机缘",
    options,
    parent,
    "封存可跨时代，保留修为与能力，生理年龄只增加1岁，其余历法时间记入封存年数。"
  );
  if (h.f.jump) yield* timeline(s, h.round);
}

// src/story/paths.js
function pathsFor(s) {
  return S.choices(s, B(s)).filter((k) => !s.past.includes(k));
}
var pathWeight = (s, n) => n === S.houses[s.species] || n === "族脉" || n === "家族" || n === "蛇人部落" || n === "学院" || n === "丹坊" && (s.element === "火中带木" || s.pill) || n === "远古遗种" && s.minTier >= 4 ? 5 : 3;
function* beginPath(s, parent) {
  const opts = pathsFor(s).map((k) => {
    const a = J.paths[k], j = S.floor({ ...s, path: k }, B(s)), home = k === S.houses[s.species] && ["古龙岛", "冥蛇地脉", "九幽黄泉", "天妖凰族地"].includes(s.origin);
    return buff(
      home ? "继承本族道统" : k === S.houses[s.species] ? a.entry : k === "兽域" && ["黑角域", "兽域", "骸骨山脉"].includes(s.origin) ? "称雄" + s.origin : j ? "出任" + a.ranks[j - 1] : a.entry,
      a.d,
      pathWeight(s, k),
      { newPath: k },
      "开启" + a.sites[j]
    );
  });
  yield qChoice(
    "pathStart",
    B(s) ? "选择栖身之地" : "选择修炼去处",
    opts,
    parent,
    "【关键抉择】自主决定本世修行路线，声望可换身份与专属传承"
  );
}
function* pathRise(s, parent) {
  const p = J.paths[s.path], k = s.pathRank;
  if (!p || k >= 3 || s.standing < [3, 7, 12][k] || str(s) < (p.levels || [1, 3, 5])[k]) return;
  const title = p.ranks[k], rise = { pathRank: k + 1, office: title };
  const earn = (label, d, w, more = {}) => buff(label, d, w, { set: rise, ...more }, "晋为" + title + "，开放" + p.sites[k + 1]);
  yield q(
    "pathRise",
    title + "考验",
    [
      earn("晋升" + title, { pass: 3 }, 6),
      !learnt(s, p.art) && earn("获授" + p.art, { power: 1 }, 3, { skill: p.art }),
      s.owned && earn(p.asset + "助阵", { armor: 12 }, 4),
      s.friend && earn("挚友相助", { rate: 8 }, 3),
      xp(s, "落选，闭关再练", 13, 3, { renown: -1 }),
      buff("负伤落败", { armor: -4 }, 1, { renown: -2 })
    ],
    parent,
    s.office + "，声望" + s.standing + "。身份提高后改变个人经历、可得传承和归宿"
  );
}
function venues(s) {
  if (s.upper || s.emperor || s.ended || s.order === "魂帝统治" || s.year < -1600 || s.year > 120 || s.year > -1001 && s.year < -240 || s.roundsLived - (s.lastOuting ?? -10) < 2)
    return [];
  return E.places(s, { z: zone(s), p: str(s), b: B(s), canon: H.canon(s) });
}
function outing(s, id, random2) {
  if (id !== "pathTrial" && id !== "meet") return null;
  const bins = venues(s);
  if (!bins.length) return null;
  const total = bins.reduce((n, x) => n + x.weight, 0);
  let r = random2() * total;
  const v = bins.find((x) => (r -= x.weight) < 0);
  const extra = { next: "sideVisit", venue: v.title, onDuty: id === "pathTrial" };
  if (id === "pathTrial" && localOpportunity(s, s.year)) extra.set = { window: s.year };
  return o(
    v.title,
    extra,
    1,
    "加抽当地机缘，可能遇见" + v.cards.slice(0, 2).map((x) => x.name).join("、")
  );
}
function addOuting(s, opts, card) {
  const k = [2, 4, 8, 16][s.contacts.length] || 30;
  const normal = opts.filter((x) => !x.f.excursion), special2 = opts.filter((x) => x.f.excursion);
  card.w = normal.reduce((n, x) => n + x.w, 0);
  return [
    ...normal.map((x) => ({ ...x, w: x.w * k })),
    card,
    ...special2.map((x) => ({ ...x, w: x.w * (k + 1) }))
  ];
}
function* sideVisit(s, r) {
  const site = E.places(s, { z: zone(s), p: str(s), b: B(s), canon: H.canon(s) }).find(
    (x) => x.title === r.f.venue
  );
  if (!site) throw Error("偶遇地点已失效 " + r.label);
  const options = [], at = { lastOuting: s.roundsLived };
  function add(label, value, weight, f, desc) {
    const z = typeof value === "number" ? xp(s, label, value, weight, f, desc) : buff(label, value, weight, f, desc);
    if (z) options.push(z);
  }
  for (const c of site.cards) {
    const { name, repeat, action, value, pass } = c;
    const canTake = pass && !flag(s, pass);
    const f = {
      encounter: { name, place: site.title, year: s.year, age: s.age, step: s.roundsLived, repeat },
      set: at
    };
    if (canTake) f.add = pass;
    if (repeat) f.renown = 2;
    else if (r.f.onDuty && (typeof value === "number" ? value > 0 : Object.values(value).some((n) => n > 0)))
      f.renown = 1;
    const note = [
      repeat ? "再遇" + name : "",
      canTake ? "获得" + pass + "，可抽「" + E.passes[pass][0] + "」" : ""
    ].filter(Boolean).join(" · ");
    add(action, value, repeat ? 2 : 4, f, note);
  }
  for (const [label, value] of site.ordinary) add(label, value, 2, { set: at }, "");
  yield q("sideVisit", site.title, options, r.round, site.why + "。抽中人名才算相遇，本次得失直接结算");
}
function vouchers(s) {
  return s.flags.filter((x) => Object.prototype.hasOwnProperty.call(E.passes, x)).map((pass) => {
    const [label, pct] = E.passes[pass];
    return xp(s, label, pct, 4, { remove: pass, renown: 2 }, "用掉" + pass);
  });
}
function pathEvents(s) {
  const data = J.paths[s.path];
  if (!data || S.paths[s.path] || str(s) < 8) return data;
  const sacred2 = capRank(s);
  const [place, win, find, loss] = {
    佣兵团: ["跨域远征", "击退来犯强族", "收取远古魔核", "空间风暴重伤"],
    丹坊: ["远古丹界", "夺得丹圣遗藏", "炼化万药精华", "远古丹阵反噬"],
    学院: ["学院秘境", "修复传承空间", "参悟前人传承", "空间崩塌受创"],
    宗门: ["宗门开界", "夺回宗门圣物", "参悟祖师残卷", "护宗大阵反噬"],
    散修: ["远古遗府", "夺得圣者传承", "参悟远古壁刻", "遗府禁制反噬"],
    蛇人部落: ["蛇族祖境", "炼化远古蛇魂", "引祖脉洗髓", "远古蛇魂反噬"]
  }[s.path] || (B(s) ? ["兽族古墓", "击退同阶兽王", "炼化祖兽精血", "古兽怨魂反噬"] : ["远古族藏", "唤醒祖灵", "吸收血池精华", "血脉反噬"]);
  return {
    ...data,
    sites: Array(4).fill(place),
    win: Array(4).fill(win),
    find,
    loss,
    gain: sacred2 ? "以灵脉淬炼圣躯" : "吞炼灵脉精华"
  };
}
function* personal(s, parent, trip = "") {
  const k = s.pathRank, p = pathEvents(s), level2 = 1 + k;
  const positive = (n, v, w, rep = 1, extra = {}, memo = "") => xp(s, n, v, w, { renown: rep, ...extra }, memo);
  const alt = pathsFor(s);
  const items = [
    positive(p.win[k], 20 + level2 * 3, 5, 2),
    positive(
      s.rank >= 6 && s.path === "领地" && s.rank < 8 ? "采炼灵脉精髓" : s.rank === 7 && s.path === "学院" ? "参悟学院传承" : p.find,
      14 + level2 * 2,
      4
    ),
    !s.owned && buff(
      "夺得" + p.asset,
      { rate: 6 },
      3,
      { set: { owned: p.asset }, renown: 1 },
      "开放" + p.gain + "，晋升时可借力"
    ),
    s.owned && positive(p.gain, 32, 4, 2),
    s.exp ? xp(s, p.loss, -16, 3, { renown: -1 }) : buff(p.loss, { armor: -8 }, 3, { renown: -1 }),
    !s.friend && s.age >= 18 && buff("结交" + p.friend, { ward: 1 }, 2, { set: { friend: p.friend } }, "开放挚友相助与冲关护法"),
    s.friend && positive("挚友传功", 22, 2),
    s.lover && positive("道侣护关", 25, 3, 2),
    k >= 2 && buff("指点后辈", { pass: 2 }, 2, { renown: 2 }),
    s.scars > 0 && buff("疗伤固本", { scars: -1 }, 2),
    s.path === "丹坊" && o("购入药材", { next: "herbs" }, 3, "抽取药材或药材市集机缘"),
    s.path === "佣兵团" && o("越级悬赏", { next: "battle" }, 2, "按境界抽取对手与战果"),
    (s.path === "兽群" || B(s) && S.paths[s.path]) && o("兽血蜕变", { next: "awake" }, 2, "加抽本命能力"),
    s.path === "远古遗种" && o("先祖传承", { next: "awake" }, 2, "加抽返祖能力"),
    ["宗门", "客卿"].includes(s.path) && o("藏经阁选卷", { next: "art" }, 2, "加抽斗技"),
    s.path === "学院" && o(k >= 2 ? "参悟学院秘卷" : "导师传功", { next: "art" }, 2, "加抽斗技"),
    (s.path === "家族" || s.path === "族脉") && o("家族赏赐", { next: "treasure" }, 2, "加抽族库奖励"),
    s.path === "领地" && o("强敌入侵", { next: "battle" }, 2, "抽领地之战"),
    s.path === "蛇人部落" && o("绿洲寻宝", { next: "treasure" }, 2, "按境界抽宝物"),
    k >= 1 && !s.protege && s.age >= 20 && str(s) >= 3 && buff(
      B(s) && !s.form ? "抚育幼兽" : "收徒传功",
      { rate: 6 },
      3,
      { set: { protege: B(s) && !s.form ? "幼兽" : "弟子" }, renown: 1 },
      "后续可得回馈与传承结局"
    ),
    s.protege && !s.successor && buff(
      s.protege + "突破",
      { pass: 4 },
      4,
      { set: { successor: true }, renown: 2 },
      "开放传承归宿与护法"
    ),
    s.successor && positive(s.protege + "献上灵药", 33, 3),
    s.path === "散修" && o("探寻遗迹", { next: "treasure" }, 2, "按境界抽宝物"),
    k >= 1 && s.past.length === 1 && alt.length >= 2 && o(
      B(s) ? "另辟兽域" : "改换门庭",
      { next: "pathStart" },
      1,
      "保留能力，改走新路线，身份和声望从头开始"
    ),
    ...vouchers(s),
    trip && o(
      trip,
      { excursion: true, set: { window: s.year } },
      s.travels ? 1 : 3,
      "前往" + H.at(s.year)[1] + "相关地点，进入当年事件盘"
    )
  ].filter(Boolean);
  if (trip) for (const x of items) x.f.set = { ...x.f.set, window: s.year };
  const r = yield q(
    "pathTrial",
    p.sites[k],
    items,
    parent,
    s.office + " · 声望" + s.standing + (k < 3 ? "，晋升需要声望" + [3, 7, 12][k] + "、实力" + (p.levels || [1, 3, 5])[k] + "阶" : "，已开放" + pathEnding(s)) + (trip ? "。抽中「" + trip + "」才会到场" : "")
  );
  if (r.f.excursion) return r;
  if (r.f.next === "sideVisit") {
    yield* sideVisit(s, r);
  } else if (r.f.next === "herbs") {
    const herbs = pool(s).filter((x) => x.kind === "药材").map((x) => drop(s, x));
    const item = yield q(
      "herbs",
      "药材市集",
      [...herbs, xp(s, "捡漏残药", 15), buff("服下养气灵液", { rate: 5 })],
      r.round,
      "丹坊修行，按境界筛选药材"
    );
    if (item.f.next === "brew") yield* brew(s, item);
  } else {
    const fn = { pathStart: beginPath, battle, treasure, awake, art }[r.f.next];
    if (fn) yield* fn(s, r.round);
  }
  if (!s.ended && r.f.next !== "pathStart") yield* pathRise(s, r.round);
  return null;
}

// src/story/homecoming.js
function* homecoming(s, parent) {
  const old = s.ancestry;
  const rank = Math.min(3, Math.ceil(old.sect / 2));
  const student = Math.min(3, 1 + Math.floor(old.pupil / 3));
  const same = s.vocation === old.path;
  const result = (name, details = {}) => ({ set: { inheritance: name, ...details } });
  yield qChoice(
    "homecoming",
    "旧山门 · 一纸家书",
    [
      old.sect && buff(
        "重开旧山门",
        { silver: 5 * rank },
        1,
        result("复宗", { sect: rank }),
        `修复 ${rank} 阶山门，恢复经营`
      ),
      old.heir && buff(
        "接回守祠人后裔",
        { pass: 2 },
        1,
        result("接引", {
          protege: s.protege || "守祠人之后",
          successor: true,
          pupil: s.pupil + student
        }),
        `弟子历练增加 ${student} 阶`
      ),
      buff(
        "研读旧世手札",
        { sense: same ? 3 : 1, rate: same ? 8 : 4 },
        1,
        result("研读"),
        same ? "志向相同，读懂了批注" : "从前世笔记中另有所悟"
      ),
      buff("封存山门，留待日后", { armor: 3 }, 1, result("封存"), "游历古祠时有机会取回宝匣")
    ],
    parent,
    `石阶尽头，一盏灯还亮着。碑文记载了你的前世。
${inscription(old)}
${s.echo}`
  );
}
function relic(s) {
  const h = s.ancestry;
  const sealed = s.inheritance === "封存";
  const gain = sealed ? { ward: 1, silver: 10 + 2 * h.sect } : { pass: 2 + Math.floor(h.pupil / 3) };
  return buff(
    sealed ? "启封前世宝匣" : "寻回门派印信",
    gain,
    sealed ? 150 : 50,
    { set: { relic: true } },
    "前世" + h.path + "一脉的遗物"
  );
}

// src/story/prologue.js
function* prologue(s, random2) {
  const start = yield qChoice(
    "mode",
    "此生起点",
    [
      field("随机人生", "mode", "随机", "由轮盘决定种族与时代"),
      field("原著同期", "mode", "同期", "从退婚当年开始，可自选种族"),
      field("自选人生", "mode", "自选", "自选种族、时代与人类出生地"),
      field("远古八族", "mode", "远古", "回到千年前，见证萧族盛衰"),
      field("双帝之后", "mode", "后世", "从战后或位面通道重开时启程")
    ],
    0,
    "时代影响可遇见的人物和机缘。"
  );
  yield qChoice(
    "difficulty",
    "修行难度",
    [
      field("标准", "difficulty", "标准", "保留基础突破规则"),
      field("闲游", "difficulty", "闲游", "开局两次免死，突破加8个百分点，主动险地成功70%、致命5%", 1, {
        ward: 2
      }),
      field("逆境", "difficulty", "逆境", "突破减8个百分点，多20商金；主动险地成功45%、致命25%", 1, {
        silver: 20
      })
    ],
    start.round
  );
  const traits = [
    ["丹心通明", { sense: 3 }],
    ["经商奇才", { silver: 35 }],
    ["厚积薄发", { rate: 12 }],
    ["不灭灵魂", { ward: 1 }],
    ["铜筋铁骨", { armor: 15 }],
    ["剑心初成", { power: 1, pass: 2 }],
    ["背水一战", { scars: 1, rate: 25 }],
    ["福缘深厚", { pass: 6 }]
  ];
  const offers = [...traits];
  for (let i = 0; i < 2; i++) {
    const chosen = yield qChoice(
      "gift" + i,
      "先天命格 · " + (i + 1),
      offers.map(([name, d]) => buff(name, d, 1, { set: { traits: [...s.traits || [], name] } })),
      start.round,
      "八选二，自主搭配。第一枚选定后从其余七枚选择第二枚，每枚命格只生效一次。"
    );
    offers.splice(
      offers.findIndex(([n]) => n === chosen.label),
      1
    );
  }
}

// src/story/itinerary.js
var routes = {
  加玛: { 沙漠: 24, 黑角域: 65 },
  沙漠: { 加玛: 24, 黑角域: 80, 兽域: 110 },
  黑角域: { 加玛: 65, 沙漠: 80, 中州: 120 },
  中州: { 黑角域: 120, 兽域: 45 },
  兽域: { 中州: 45, 沙漠: 110 }
};
var places = {
  云岚山: "加玛",
  青山镇: "加玛",
  乌坦城: "加玛",
  米特尔商会: "加玛",
  迦南学院: "黑角域",
  花宗: "中州",
  厄难毒域: "中州",
  古龙岛: "兽域"
};
var currentRegion = (s) => s.region || zone(s) || "加玛";
function localPeople(s) {
  return Object.entries(s.world?.people || {}).filter(([, p]) => places[p.place] === currentRegion(s));
}
function routeOptions(s) {
  const from = currentRegion(s);
  return Object.entries(routes[from] || {}).map(
    ([to, days]) => o(
      "前往" + to,
      { destination: to, duration: days },
      1,
      `陆路${days}日，途中每到年界检查剧情；抵达后改变驻地`
    )
  );
}
function* spendDays(s, days, parent, label, finish2 = {}) {
  let remaining = days, anchor = parent;
  while (remaining > 0 && !s.ended) {
    const step = Math.min(remaining, 360 - (s.day || 0));
    const year = s.year;
    const last = step === remaining;
    const card = yield qChoice(
      "itineraryDay",
      label,
      [
        o(
          last ? "完成这段行程" : "赶路至年界",
          { days: step, ...last ? finish2 : {} },
          1,
          last ? "按所列耗时完成安排" : "在新年先处理沿途消息和重大剧情，再决定是否继续赶路"
        ),
        o("中止安排，留在当地", { cancelJourney: true }, 1, "已消耗的日期与资源不退还")
      ],
      anchor,
      `尚需${remaining}日。当前驻地${currentRegion(s)}。`
    );
    anchor = card.round;
    if (card.f.cancelJourney) return false;
    remaining -= step;
    if (s.year !== year) yield* timeline(s, anchor);
  }
  return !s.ended;
}
function* itinerary(s, parent) {
  const selected = yield qChoice(
    "routeSelect",
    "选择行程",
    [...routeOptions(s), o("暂缓远行", {}, 1, "保留当前驻地，继续本轮修炼")],
    parent,
    `从${currentRegion(s)}出发。陆路不消耗商金，时间推进可能使故人迁居。`
  );
  if (!selected.f.destination) return;
  yield* spendDays(s, selected.f.duration, selected.round, "行程 · " + selected.f.destination, {
    set: { region: selected.f.destination }
  });
}
function* visit(s, parent) {
  const selected = yield qChoice(
    "visitSelect",
    "寻访当地故人",
    [
      ...localPeople(s).map(
        ([name2, p]) => o(
          "拜访" + name2,
          { person: name2, place: p.place },
          1,
          `${p.place}，当前情分${s.bonds[name2] || 0}。寻访7日，敌意过深可能遭拒`
        )
      ),
      o("暂不打扰", {}, 1, "继续本轮修炼")
    ],
    parent,
    `仅列出目前位于${currentRegion(s)}的人物。抵达后重新确认行踪。`
  );
  const name = selected.f.person;
  if (!name || !(yield* spendDays(s, 7, selected.round, "寻访 · " + name))) return;
  const person = s.world?.people?.[name];
  if (!person || person.place !== selected.f.place || !localPeople(s).some(([n]) => n === name)) {
    yield q(
      "visitMissed",
      "故人已迁居",
      [
        o("循消息留下口信", {}, 1, "行踪已经变化，未获得会面奖励"),
        o("收起拜帖，改日再来", {}, 1, "保留情分，继续修炼")
      ],
      selected.round
    );
    return;
  }
  const affinity = s.bonds[name] || 0;
  const chance2 = Math.max(10, Math.min(95, 55 + Math.floor(affinity / 2)));
  yield q(
    "visitResult",
    name + " · 登门相见",
    [
      buff("相谈甚欢，交流修行心得", { exp: 8 }, chance2, { ties: { [name]: 6 } }, "交流有所收获"),
      o("闭关谢客，未能见面", {}, 100 - chance2, "情分不变，耗时已经结算")
    ],
    selected.round,
    `会面机会${chance2}%，驻地${person.place}。`
  );
}

// src/story/explore.js
var sites = [
  { name: "药谷", x: 1, y: 1, hint: "采药 · 感知", friend: "小医仙" },
  { name: "商埠", x: 7, y: 3, hint: "经商 · 商金", friend: "雅妃" },
  { name: "龙窟", x: 7, y: 0, hint: "寻宝 · 防御", friend: "紫妍" },
  { name: "云台", x: 2, y: 4, hint: "悟道 · 破境", friend: "纳兰嫣然" },
  { name: "古祠", x: 4, y: 0, hint: "寻访 · 前世" }
];
var detours = [
  {
    name: "渡口",
    x: 5,
    y: 2,
    hint: "摆渡人求助",
    title: "急流中的药箱",
    choices: [
      ["帮忙捞起药箱", { herbs: 2 }],
      ["替船夫撑篙", { silver: 12 }]
    ]
  },
  {
    name: "松林",
    x: 2,
    y: 2,
    hint: "林间传来笛声",
    title: "松下听风",
    choices: [
      ["循声寻访隐士", { sense: 1 }],
      ["静坐调息", { rate: 6 }]
    ]
  },
  {
    name: "石碑",
    x: 6,
    y: 4,
    hint: "残缺的古篆",
    title: "石上旧文",
    choices: [
      ["拓下残篇", { pass: 3 }],
      ["参悟护身诀", { armor: 8 }]
    ]
  }
];
function* explore(s, parent) {
  let turn;
  while (true) {
    const start = s.trail || { x: 4, y: 3 };
    const options = sites.map(({ name, x, y, hint, friend }, i2) => {
      const visited = (s.visited || []).includes(name);
      const ties = friend && localPeople(s).some(([name2]) => name2 === friend) && s.year <= 48 ? { [friend]: visited ? 5 : 15 } : {};
      return buff(
        name,
        { armor: 1 },
        1,
        { next: i2, set: { trail: { x, y }, visited: [.../* @__PURE__ */ new Set([...s.visited || [], name])] }, ties },
        [hint, visited ? "重游" : "首访"].join(" · ")
      );
    });
    const remaining = detours.filter((d) => !s.discoveries?.includes(d.name));
    for (const d of remaining)
      options.push(
        buff(
          d.name,
          { armor: 1 },
          1,
          {
            stop: d.name,
            set: { trail: { x: d.x, y: d.y }, discoveries: [...s.discoveries || [], d.name] }
          },
          d.hint + " · 本世一次"
        )
      );
    turn = yield {
      ...qChoice(
        "explore",
        "山河游历",
        options,
        parent,
        "点击地名寻路，或用方向键行走。金色地点可探幽，青色地点有沿途奇遇。"
      ),
      start
    };
    if (!turn.f.stop) break;
    const stop = remaining.find((d) => d.name === turn.f.stop);
    const reply = yield qChoice(
      "roadEvent",
      stop.title,
      stop.choices.map(([label, d]) => buff(label, d)),
      turn.round,
      "选择后继续游历，保留这次探幽机会。"
    );
    parent = reply.round;
  }
  const i = turn.f.next;
  const rewards = [
    [
      buff("药泉生莲", { herbs: 4, sense: 1 }, 25),
      buff("寻得灵草", { herbs: 2 }, 60),
      buff("避开毒雾", { armor: 3 }, 15)
    ],
    [
      buff("售出古方", { silver: 38 }, 20),
      buff("护送商旅", { silver: 16 }, 65),
      buff("商队绕行", { silver: 5 }, 15)
    ],
    [
      buff("龙鳞入体", { ward: 1 }, 20),
      buff("石壁淬身", { armor: 12 }, 55),
      buff("惊醒守山兽", { armor: -4 }, 25)
    ],
    [
      buff("坐忘云海", { pass: 7 }, 20),
      buff("参悟古碑", { rate: 8 }, 65),
      buff("踏云折返", { pass: 1 }, 15)
    ],
    [
      buff("旧梦回响", { sense: 2 }, 30),
      buff("拾得古玉", { silver: 10 }, 50),
      buff("祠前静修", { rate: 5 }, 20)
    ]
  ][i];
  if (i === 4 && s.ancestry && !s.relic) rewards.push(relic(s));
  if (i === 4 && s.echo && !s.inherited && !s.ancestry)
    rewards.push(
      buff(
        "前世门人归来",
        { ward: 1 },
        100,
        {
          set: {
            inherited: true,
            protege: s.protege || "故人之后",
            pupil: s.pupil + 2,
            successor: true
          }
        },
        "前世 · " + s.echo
      )
    );
  yield q("trailRoll", sites[i].name + " · 探幽", rewards, turn.round, "行迹将保留至下次游历。");
}

// src/story/camp.js
function* soulReturn(s, parent) {
  const cause = s.fallen;
  const choice = yield qChoice(
    "soulChoice",
    "残魂未散",
    [
      finish("归入轮回", 1, cause + "，魂归天地"),
      o("藏入古戒", { next: "teach" }, 1, "把希望寄托在拾戒的少年身上"),
      o("投奔故友", { next: "friend" }, 1, "故友越多，重塑肉身越有把握")
    ],
    parent,
    cause + "。此生只有一次重塑机会。"
  );
  if (s.ended) return;
  const teach = choice.f.next === "teach";
  if (teach) {
    yield qChoice(
      "mentor",
      "拾戒之人",
      [
        buff("倾囊相授", { sense: 1 }, 1, {
          set: { protege: s.protege || "拾戒少年", successor: true, pupil: (s.pupil || 0) + 2 }
        }),
        finish("守护少年一生", 1, "戒中师父，薪火相传")
      ],
      choice.round
    );
    if (s.ended) return;
  }
  const chance2 = clamp(
    35 + 8 * s.soul + 5 * s.pill + 7 * (teach ? s.pupil || 0 : Object.values(s.bonds).filter((v) => v >= 30).length),
    35,
    95
  );
  yield q(
    "rebuild",
    "重塑肉身",
    [
      buff("丹成，重返人间", { scars: 1, armor: -8 }, chance2, { set: { reborn: true, fallen: "" } }),
      finish("灵魂耗尽", 100 - chance2, "重塑未成，传承留世")
    ],
    choice.round,
    "生骨融血 · 成功率 " + chance2 + "%"
  );
}
function* camp(s, parent) {
  const cards = [
    buff("静修一夜", { rate: 3 }),
    buff("为行商护航", { silver: 15 }),
    buff("采集灵草", { herbs: 2 })
  ];
  if (s.herbs && s.pill)
    cards.push(
      o("开炉炼丹", { next: "brew", d: { herbs: -1 } }, 1, "消耗一份灵草，丹术、异火和灵魂影响成功率")
    );
  if (s.silver >= 15)
    cards.push(
      buff(
        s.protege ? "传授弟子斗技" : "开门收徒",
        { silver: -15 },
        1,
        { set: { protege: s.protege || "山村少年", successor: true, pupil: (s.pupil || 0) + 1 } },
        "弟子成长一级，三阶后可协助护法"
      )
    );
  if (s.protege && s.pupil >= 3)
    cards.push(buff("弟子护法", { ward: 1 }, 1, { set: { pupil: s.pupil - 2 } }, "消耗两级弟子历练"));
  if (s.silver >= 20)
    cards.push(
      buff(
        s.sect ? "增建藏经楼" : "创立山门",
        { silver: -20, pass: 2 },
        1,
        { set: { sect: (s.sect || 0) + 1 }, renown: 1 },
        "门派每级在下次休整前收入 5 商金"
      )
    );
  if (s.elixirs) cards.push(buff("服用灵丹", { elixirs: -1, pass: 5 }));
  if (s.elixirs) cards.push(buff("拍卖灵丹", { elixirs: -1, silver: 32 }));
  if (s.elixirs && s.protege)
    cards.push(
      buff("赐丹门下", { elixirs: -1 }, 1, { set: { pupil: (s.pupil || 0) + 2 } }, "弟子成长两级")
    );
  if (!B(s) && !s.pill && s.element?.includes("火") && s.herbs >= 2)
    cards.push(buff("以草木之气启蒙丹术", { herbs: -2, pill: 1 }));
  cards.push(o("展开山河图", { next: "explore" }, 1, "游历五处地点，发现机缘与旧识"));
  if (s.oldSect?.verdict === "同盟" && !s.oldSect.aid)
    cards.push(
      buff(
        "请旧门护道",
        { ward: 1 },
        1,
        { set: { oldSect: { ...s.oldSect, aid: true } } },
        "同盟仅可驰援一次"
      )
    );
  if (s.oldSect?.verdict === "决裂" && s.silver >= 20)
    cards.push(
      buff(
        "送还旧门欠款",
        { silver: -20 },
        1,
        {
          set: {
            oldSect: {
              ...s.oldSect,
              trust: 0,
              verdict: "独立",
              log: [...s.oldSect.log, "送回欠款，两门各自立派"]
            }
          }
        },
        "化解旧怨，下一世不再背负敌意"
      )
    );
  const turn = yield qChoice(
    "camp",
    "山野休整",
    cards,
    parent,
    `商金 ${s.silver}　灵草 ${s.herbs}　灵丹 ${s.elixirs}　山门 ${s.sect} 阶　弟子 ${s.pupil} 阶`
  );
  if (turn.f.next === "explore") return yield* explore(s, turn.round);
  if (turn.f.next !== "brew") return;
  yield* brew2(s, turn.round);
}
function* brew2(s, parent) {
  const chance2 = clamp(45 + s.pill * 5 + s.soul * 4 + s.fires.length * 3, 45, 96);
  yield q(
    "craft",
    "开炉 · 灵丹",
    [
      buff("一炉双丹", { elixirs: 2 }, 10),
      buff("炼成灵丹", { elixirs: 1 }, chance2 - 10),
      buff("凝丹失手，领悟药理", { sense: 1 }, 100 - chance2)
    ],
    parent,
    "成丹率 " + chance2 + "%，下一次休整时可服用、出售或赐给弟子。"
  );
}

// src/story/lifespan.js
function* ageExit(s, parent) {
  const edge = redline(s);
  if (!edge || s.age < edge || s.ended) return;
  const goal = limitsName[s.rank], why = edge + "岁尚未达到" + goal + "，这是修炼进度提醒。可继续十年，或自主选择归宿；不是自然寿限";
  const end = (title, w, desc = title) => finish(title, w, desc, { set: { retiredAt: s.age, missed: goal } });
  const list = [
    buff(
      "继续十年，重整根基",
      { rate: -3 },
      1,
      { set: { deadlineDelay: (s.deadlineDelay || 0) + 10 } },
      "本次修炼节奏放缓3点，延后进度提醒，仍可修炼与寻找机缘；不会延长自然寿限"
    ),
    s.path && end(J.paths[s.path].retire, 4),
    end("放弃冲关，经营坊市", 3),
    end("回乡收徒", 2),
    s.rank >= 2 && end("坐镇一城", 3),
    s.pill && end("开设丹堂", 5, cn[s.pill] + "品炼药师，退居丹堂"),
    s.clan && end("回族执掌藏经阁", 4),
    s.lover && end("与道侣归隐", 5),
    flag(s, "内院") && end("留任迦南导师", 4),
    s.friend && end("与挚友开办商会", 4)
  ];
  yield qChoice("ageExit", "修炼进度 · 是否继续", list, parent, why);
}
function* deepTrain(s, parent) {
  const left = yearsLeft(s), next = nextStop(s);
  const dt = Math.min(left, next ? next[0] - s.year : left);
  const med = yield q(
    "temper",
    "帝境沉淀",
    [
      buff("闭关" + dt + "年", { pass: 3 }, 5, { dt }, "锤炼帝境根基"),
      buff("参悟天地" + dt + "年", { sense: 1 }, 3, { dt }, "稳固灵魂境界"),
      buff("闭关受阻" + dt + "年", { scars: 1 }, 2, { dt }),
      !s.emperorMark && !s.clanRelic && !flag(s, "古帝传承") && !flag(s, "帝品雏丹") && buff("得古帝残印", { pass: 4 }, 1, { set: { emperorMark: true } }, "帝境沉淀缩至12年")
    ],
    parent,
    "巅峰修为已满，尚需沉淀" + left + "年。古帝机缘可缩短，跨过主线时优先结算事件"
  );
  if (med.f.dt && H.id(s.year) !== void 0) yield* timeline(s, med.round);
}

// src/story/echo.js
function* memory(s, parent) {
  const a = yield q(
    "memory",
    "轮回秘境",
    [
      o("前世洞府开启", { next: "open" }, 1, "旧梦 · " + s.echo),
      buff("石门未开，依稀梦见前世", { armor: 1 }, 7)
    ],
    parent,
    "独立于大陆年代的轮回秘境"
  );
  if (a.f.next)
    yield qChoice(
      "echo",
      "故人归来",
      [
        buff("取回前世感悟", { sense: 2 }, 1, { set: { remember: true } }),
        buff("替前世守护遗愿", { ward: 1 }, 1, { set: { remember: true } }),
        buff("寻回遗落的家传信物", { silver: 25 }, 1, { set: { remember: true } }),
        buff("与前世门人后裔重逢", { pass: 4 }, 1, {
          set: { remember: true, successor: true, protege: "故人之后" }
        })
      ],
      a.round,
      "石门后传来一声轻叹。你终于回来了。"
    );
}
function* help36(s, parent) {
  if (yield* benefactor(s, parent)) return;
  const names = Object.keys(s.bonds).filter(
    (n) => s.bonds[n] >= 30 && n !== s.path && !(n === "萧炎" && (s.yanDead || s.enmity))
  );
  if (!names.length && s.silver < 20) return;
  const who = names.sort((a, b) => s.bonds[b] - s.bonds[a])[0];
  yield qChoice(
    "return36",
    "故人来信",
    [
      who && buff(who + "遣人送来护符", { ward: 1 }, 1, { ties: { [who]: -25 } }, "消耗人情"),
      s.silver >= 20 && buff("购入破境灵药", { silver: -20, pass: 4 }),
      xp(s, "留信致谢，潜心修炼", 12)
    ],
    parent,
    "旧日情分可换取一次护持"
  );
}

// src/engine/assessment.js
var specializations = {
  商道: [
    "本金与商会人脉",
    (s) => Math.min(17, Math.floor(s.silver / 4)) + (s.bonds.雅妃 >= 25 ? 9 : 0) + (s.fires.includes("海心焰") ? 8 : 0)
  ],
  丹道: ["丹术、灵魂与火种", (s) => s.pill * 4 + s.soul * 3 + s.fires.length * 2 + Math.min(6, s.sense)],
  剑道: ["战力与所学斗技", (s) => s.power * 3 + s.skills.length * 2],
  薪火: ["弟子与传承", (s) => (s.protege ? 12 : 0) + (s.heir36 ? 10 : 0) + s.sense],
  宗师: ["门派地位与声望", (s) => s.standing * 2 + s.pathRank * 4],
  暗殿: ["阵营与灵魂", (s) => (s.hall ? 12 : 0) + s.soul * 4 + s.power],
  游侠: ["游历与藏品", (s) => s.travels * 3 + s.loot.length * 2 + Object.keys(s.bonds).length],
  护道: [
    "防御与善缘",
    (s) => Math.floor(s.armor / 4) + Object.values(s.bonds).filter((x) => x >= 25).length * 4
  ],
  帝裔: ["族脉与觉醒", (s) => (s.blood || 0) * 2 + (s.lineage || 0) * 3 + (s.bloodAwake ? 14 : 0)],
  万兽: ["阶位与族群", (s) => s.rank * 3 + (s.beastKing ? 10 : 0) + (s.form ? 4 : 0)],
  火道: ["异火与火莲", (s) => s.fires.length * 6 + s.lotus * 3 + (s.mantra ? 7 : 0)],
  毒道: [
    "毒经与药材",
    (s) => (s.herbMap ? 6 : 0) + (s.poisonMid ? 10 : 0) + (s.borrowFire ? 4 : 0) + s.loot.filter((n) => /毒|涎/.test(n)).length * 5 + s.sense
  ]
};
function assessment(s, paid = false) {
  const [basis, score] = specializations[s.vocation];
  const letter = s.letters?.ends?.[s.vocation];
  const insight = letter ? letter.art === "传抄留世" ? 3 : 6 : 0;
  const bonus = Math.min(32, Math.max(0, score(s) + insight));
  const chance2 = Math.min(
    95,
    Math.max(20, 60 + bonus + 4 * s.renown36 - 7 * s.chapter36 + (paid ? 14 : 0))
  );
  return { basis: insight ? basis + " · 驿书心得+" + insight + "（合计上限32）" : basis, bonus, chance: chance2 };
}

// src/story/career.js
function* vocation(s, parent) {
  const names = Object.keys(vocations).filter(
    (k) => ({
      万兽: B(s),
      帝裔: !!s.clan,
      火道: !B(s) && s.element?.includes("火"),
      毒道: s.body === "厄难毒体",
      丹道: !B(s) && !!(s.pill || s.element?.includes("火")),
      暗殿: s.year >= -1e3 && s.year < 22
    })[k] ?? true
  );
  yield qChoice(
    "vow",
    "此生志向",
    [
      ...names.map((k) => field(k, "vocation", k, vocations[k][5])),
      field("随缘 · 精简支线", "chapter36", 4, "沿用原版地域与年代触发，跳过志业和额外支线")
    ],
    parent,
    "志向与门派并行。每三次修行推进一章，四章中立功三次可选择专属归宿。"
  );
}
function* work36(s, parent) {
  const k = s.vocation, i = s.chapter36, v = vocations[k], name = k === "万兽" && i === 2 ? beastNames[s.species] || beastNames[s.route] || v[i] : v[i];
  const { chance: challenge, basis } = assessment(s), assisted = assessment(s, true).chance;
  const step = { chapter36: i + 1 };
  const choice = yield qChoice(
    "calling",
    k + " · " + cn[i + 1],
    [
      o(name, { next: "try", set: step }, 1, "成功率 " + challenge + "% · 成功获志业与专属奖励"),
      s.silver >= 25 && o(
        "请商队相助",
        { next: "paid", set: step, d: { silver: -25 } },
        1,
        "物资支援 · 成功率 " + assisted + "%，仍需考核"
      ),
      o("另谋生计", { set: step, d: { silver: 18 } }, 1, "放弃本章志业，赚取商金"),
      k === "暗殿" && i === 3 && buff("放走囚徒，脱离分殿", { ward: 1, renown36: 1 }, 1, {
        set: { ...step, hall: false, rebel36: true }
      })
    ],
    parent,
    basis + " · 志业 " + s.renown36 + " / 3　商金 " + s.silver
  );
  if (choice.f.next) {
    const paid = choice.f.next === "paid";
    const bonus = {
      商道: { silver: 35 },
      剑道: i % 2 ? { power: 1 } : { pass: 3 },
      丹道: { sense: 1 },
      薪火: { rate: 6 },
      宗师: { pass: 3 },
      暗殿: { power: 1 },
      游侠: { silver: 12, armor: 5 },
      护道: i % 2 ? { ward: 1 } : { armor: 6 },
      帝裔: { pass: 4 },
      万兽: { armor: 6, rate: 6 },
      火道: { rate: 7 },
      毒道: { armor: 8 }
    }[k];
    const effect = {
      renown: k === "宗师" ? 2 : 0,
      set: k === "薪火" ? { protege: s.protege || "山村弟子", successor: true } : k === "暗殿" ? { hall: true } : {}
    };
    const win = buff(name + "有成", { ...bonus, renown36: 1 }, challenge, effect);
    const rate2 = paid ? assisted : challenge;
    const result = yield q(
      paid ? "patron" : "venture",
      paid ? "商队助力" : "志业考验",
      [{ ...win, w: rate2 }, buff("功亏一篑，吸取教训", { sense: 1 }, 100 - rate2)],
      choice.round
    );
    if (result.f.d.renown36) {
      if (k === "丹道") {
        if (!s.pill)
          yield q(
            "study",
            "药铺入门",
            [buff("拜师学丹", { pill: 1 }, 4), buff("从辨药学起", { sense: 1 })],
            result.round
          );
        else yield* pill(s, result.round);
      }
      if (k === "火道" && i % 2) yield* fire(s, result.round);
      if (k === "毒道" && s.rank >= 5) yield* toxic(s, result.round);
      if (k === "游侠") yield* treasure(s, result.round);
      if (k === "万兽" && i === 2 && !s.ended) yield* evolution(s, result.round);
    }
  }
  if (s.ended || i !== 3 || s.renown36 < 3) return;
  const end = s.rebel36 ? "弃暗投明，万魂归乡" : v[4];
  yield qChoice(
    "fulfil",
    "志业已成",
    [finish(end, 1, end), buff("心愿已了，继续修行", { pass: 3 })],
    choice.round,
    "选择归隐将结束本局，继续可追求斗帝与大千世界"
  );
}

// src/story/expedition.js
function expeditionOdds(s) {
  const success = s.difficulty === "闲游" ? 70 : s.difficulty === "逆境" ? 45 : 55;
  const fatal = s.difficulty === "闲游" ? 5 : s.difficulty === "逆境" ? 25 : 15;
  return { success, fatal, wounded: 100 - success - fatal };
}
function* expedition(s, parent) {
  const odds2 = expeditionOdds(s);
  const scout = ["百兽和鸣谱", "裂齿破罡劲", "夜渡安魂曲", "照魄剪影术", "星炬连心阵"].find(
    (n) => learnt(s, n)
  );
  const decision = yield qChoice(
    "expeditionChoice",
    "险地 · 是否深入",
    [
      o(
        "深入遗迹争夺灵藏",
        { next: "risk" },
        1,
        `成功${odds2.success}%，受伤${odds2.wounded}%，致命险情${odds2.fatal}%。免死剩余${s.ward}次；成功获40商金、3灵草及本境20%修为`
      ),
      scout && buff(
        "以" + scout + "引开守藏兽",
        { silver: 12, herbs: 2 },
        1,
        {},
        "取走外围药匣，不触发坍塌，也不取核心灵藏"
      ),
      o("只在外围采集", { d: { herbs: 1 } }, 1, "获得1灵草，避开核心争夺与致命险情"),
      o("观察退路后返回", {}, 1, "保留资源，继续本轮修炼")
    ],
    parent,
    "高风险高回报。进入前明确选择，免死可以抵消一次致命险情，失去后仍可遇险身亡。"
  );
  if (decision.f.next !== "risk") return;
  yield q(
    "expeditionRoll",
    "遗迹深处 · 灵藏争夺",
    [
      buff(
        "夺得灵藏，循原路返回",
        { silver: 40, herbs: 3 },
        odds2.success,
        { xp: Math.max(1, Math.floor(need(s) * 0.2)) },
        "物资与修为均已带回"
      ),
      buff(
        "守藏兽苏醒，带伤逃离",
        { scars: 1, armor: -6 },
        odds2.wounded,
        {},
        "没有取得灵藏，可用灵草调养暗伤"
      ),
      die(s, "遗迹坍塌，退路被断", odds2.fatal)
    ],
    decision.round,
    `成功${odds2.success}%，受伤${odds2.wounded}%，致命险情${odds2.fatal}%。`
  );
}

// src/data/letters.js
var trades = {
  商道: [
    "一文钱的假药",
    "巡铺时，裴掌柜把柜上最后一包假止血散递给你。抄掉铺子，明早矿上就连纱布都领不到了。",
    [
      "封柜，把账本送到矿上",
      "矿工按指印凑出一间公药棚。第一笔买卖是请你给新来的掌柜讲假药的来路。",
      "照微金瞳诀",
      { sense: 2 },
      "药棚每月把进价刻在门前那块旧柜板上。"
    ],
    [
      "让掌柜用宅契担保换药",
      "那间宅子果然卖了。裴掌柜睡在柜台底下，按当年的承诺给伤者送足三年份的药。",
      "百川纳息法",
      { rate: 6 },
      "新商队出关时，车上总留一格不收运费的药箱。"
    ]
  ],
  剑道: [
    "失手的一剑",
    "沈照用左手递来战书。右腕的旧伤还没好，明日就是剑馆重选馆主的日子。",
    [
      "当众接下左手剑",
      "剑至中途，她故意放出一个破绽。你这才看清，那一式原本是为断臂的同门所创。",
      "逆腕分光剑",
      { power: 1 },
      "残肢弟子也能登台，剑馆第一次开了双榜。"
    ],
    [
      "关门陪她练到天亮",
      "她没有赴选。后来你收到一把木剑，剑尖钝圆，剑脊上全是挡下重击的凹痕。",
      "听雨守拙式",
      { armor: 10 },
      "她带着落选的弟子做了护镖人，十年没丢过一辆车。"
    ]
  ],
  丹道: [
    "苦味的第三炉",
    "小学徒阿芷尝出回气散里有苦味。师父说前两炉已经售罄，第三炉照旧。",
    [
      "当街召回前两炉",
      "退药的人排到桥头，竟有一人拿着尚未开封的原料。霉斑只长在封蜡下面。",
      "隔蜡闻香术",
      { pill: 1 },
      "阿芷成了验药师，第一条规矩是学徒有权叫停药炉。"
    ],
    [
      "跟阿芷连夜追查药田",
      "你们截住运往城外的药车。田水没有毒，苦味来自洗鼎的回水。",
      "净水分焰诀",
      { soul: 1 },
      "旧水渠被封，村民每年送来头一捧晒干的新药。"
    ]
  ],
  薪火: [
    "最后一张抄纸",
    "避难的孩子围着残灯，只剩一张纸。先生问你，要抄下心法，还是失散者的姓名？",
    [
      "把心法编成童谣，纸上写人名",
      "有人循着那张纸找到妹妹。她已记不得父亲的脸，却还会唱你教的第三句。",
      "灯下九息歌",
      { rate: 6 },
      "每逢年节，孩子们仍按曲调念一遍失散者的名字。"
    ],
    [
      "抄下心法，名字刻进门框",
      "书塾烧过一次，门框被人卸下带走。来信里夹着一份从木纹上拓下的名单。",
      "刻骨定神篇",
      { soul: 1 },
      "新学堂的大门上多了一排矮矮的刻痕，等着孩子长高。"
    ]
  ],
  宗师: [
    "山门以下",
    "杂役洛庭偷学入门拳，被罚挑水。他把两桶水放得纹丝不动，说师兄们教的发力法有错。",
    [
      "让他在讲堂演示",
      "长老输给了挑水人，次日却扛着扁担来找你，要把错了三代的拳谱重写。",
      "负岳移劲功",
      { armor: 10 },
      "弟子入门第一课改成了挑水过桥。"
    ],
    [
      "陪他去山脚另开夜课",
      "白天的杂役夜里成了先生。你从他们彼此纠正的口令中听出一套新的吐纳法。",
      "长阶吐纳篇",
      { rate: 6 },
      "夜课搬进正殿，第一排永远留给迟下工的人。"
    ]
  ],
  暗殿: [
    "空白的悬赏",
    "纸上只有一枚红印。领赏人说目标已经死了两回，第三回要带回他的影子。",
    [
      "顺着领赏人的影子追查",
      "密室里有三盏灯，养着同一人的三缕魂。你剪断灯桥，真正的委托人才现身。",
      "照魄剪影术",
      { soul: 1 },
      "买凶者的名字第一次出现在悬赏榜上。"
    ],
    [
      "接下悬赏，送去自己的假影",
      "来收影的人认得你的步子。旧友隔着门缝塞来一页禁术，劝你从此换一种走法。",
      "无灯潜行步",
      { pass: 5 },
      "城中多了一间替亡命人改换行迹的鞋铺。"
    ]
  ],
  游侠: [
    "两头收钱的渡船",
    "船家收了追兵的钱，又要收逃犯的船钱。逃犯怀里的孩子紧紧抱着一本官仓出粮簿。",
    [
      "买下整条船，送孩子过江",
      "粮簿晒干后，最后一页现出渡船的编号。船家原是替饥民运粮的最后一人。",
      "一苇截江身",
      { pass: 5 },
      "旧船改成义渡，船头挂着那一页粮簿。"
    ],
    [
      "扮作逃犯引走追兵",
      "破晓时你跑断了一双鞋。等在山口的船家递过一双崭新的草履。",
      "踏露追风诀",
      { rate: 6 },
      "山里多了条夜路，每隔十里便有人备鞋。"
    ]
  ],
  护道: [
    "哑钟",
    "瞭望台的钟舌被人拆了。守钟老人说，山下的人已经听过太多次假警。",
    [
      "把钟舌装回，亲自守夜",
      "真正的兽潮来时，老人拉住你的手，只让你敲了两短一长。整座村子立刻熄灯。",
      "伏雷镇岳印",
      { armor: 10 },
      "此后钟声分了七种，最后一种是报平安。"
    ],
    [
      "逐户传授无声的火号",
      "风雪遮住山顶，接力的火光却沿着山腰绕了一整圈。老人第一次放心睡去。",
      "星炬连心阵",
      { sense: 2 },
      "守望者不再孤身值夜，远处总有人回应。"
    ]
  ],
  帝裔: [
    "被刮去的姓氏",
    "族谱边缘被刮得透光。看守祠堂的人说，那一支族人的血脉测不出品阶。",
    [
      "以旁支名义重开族谱",
      "失名者送来几十册行医笔记。族中秘法缺失的一段，原来被他们改成了救人的针法。",
      "归元续脉经",
      { pass: 5 },
      "祭典上第一次有人念出凡人的功绩。"
    ],
    [
      "把验血石送去重新校准",
      "验血石裂开，露出一枚压制旁支气息的铜钉。老匠人请你亲手拔出它。",
      "破封引血诀",
      { power: 1 },
      "封印拆除，昔日废脉成了传功长老。"
    ]
  ],
  万兽: [
    "无主的幼崽",
    "兽群迁徙后，一只幼崽循着猎人留下的哨声不肯离开。那是它学会的第一种呼唤。",
    [
      "模仿母兽的低鸣",
      "山谷另一头传来迟疑的和声。三头失去孩子的母兽都赶来了。",
      "百兽和鸣谱",
      { sense: 2 },
      "幼崽长成引路兽，专门寻找掉队的同伴。"
    ],
    [
      "拆开哨子，教它分辨陷阱",
      "下一季迁徙时，整群幼兽都在咬断捕兽夹的引线。它把一块咬扁的铜片送给你。",
      "裂齿破罡劲",
      { power: 1 },
      "山道上再无人敢用幼兽的叫声设伏。"
    ]
  ],
  火道: [
    "雪里的炭行",
    "火种一到雪地就熄。卖炭人掰开最后一块黑炭，里面有一粒冰蓝的火星。",
    [
      "以掌心温养火星",
      "火星融进掌纹，直到你替冻伤的人搓手才重新亮起。它只肯随活人的脉搏跳动。",
      "寸心藏焰法",
      { pill: 1 },
      "雪夜里，医馆的灯再也没有熄灭。"
    ],
    [
      "引火入窑，试炼寒铁",
      "窑口结霜，铁坯却化成亮白的水。铁匠用它铸了一柄不烫手的火钳。",
      "寒炉锻骨诀",
      { armor: 10 },
      "寒铁火钳成了每个小铸工的入门礼。"
    ]
  ],
  毒道: [
    "百花宴上的空碗",
    "满席宾客腹痛，只有捧着空碗的采花女安然无恙。她把碗翻过来，碗底一片青黑。",
    [
      "刮下碗釉，逐味试毒",
      "两种无毒的花蜜碰上旧釉才会生毒。采花女带你挨家敲碎了同窑的碗。",
      "分芳辨厄经",
      { pill: 1 },
      "酒楼添了验釉的规矩，再没人叫她毒女。"
    ],
    [
      "用空碗收拢席间毒气",
      "青痕游入掌心，你顺着气息找到藏毒的窑灰。采花女教你把它封进一粒蜡丸。",
      "青蚀锁息功",
      { pass: 5 },
      "废窑改种药花，第一批解毒丸送到了旧日仇家手里。"
    ]
  ]
};
var roads = {
  青山: [
    "雨夜借命",
    "青山镇封了山。采药队的绳子只够再拉一个人，崖下一个是断腿的向导，一个是抱着木箱的陌生人。",
    [
      "先拉向导，让他找路",
      "向导认出崖壁的旧栈孔。你们绕到下方，木箱已空，陌生人正在给伤者分药。",
      "踏苔回风步",
      { pass: 4 },
      "向导把救命的栈孔连成了一条药道。"
    ],
    [
      "先拉木箱，放下夹板",
      "木箱里只有一叠写着人名的药方。你拆下箱盖固定伤腿，陌生人这才说自己是个送信的。",
      "折木续筋诀",
      { armor: 8 },
      "青山驿此后兼送药方，穷人只需付一张白纸。"
    ]
  ],
  塔戈尔: [
    "盐井的第七桶水",
    "井边立着一块蛇纹石。商队按契约每天只能打六桶水，今晚却多来了一辆载着伤员的车。",
    [
      "把自己的水袋交给伤员",
      "守井人认出水袋上的补丁，领你走进盐洞。洞顶悬着数百只旧水袋，正一滴滴接住夜露。",
      "聚露凝砂法",
      { rate: 5 },
      "石碑下多了一桶水，留给契约之外的人。"
    ],
    [
      "循井壁的凉风另凿支井",
      "新井引来沙下的伏兽。你和守井人背靠背守了一夜，天亮时两族的人都赶来帮忙。",
      "鸣沙震甲掌",
      { power: 1 },
      "两口井共用一根绞索，两支队伍开始轮流守夜。"
    ]
  ],
  黑角域: [
    "一车没有影子的人",
    "黑角域的夜市上，押车人拍卖一车无主魂灯。灯火投在地上，恰好拼成一张求救的脸。",
    [
      "砸碎锁魂的车轴",
      "散魂追着故乡的气味而去，最小的一盏却绕着你转。灯座下刻着一段送魂的调子。",
      "夜渡安魂曲",
      { soul: 1 },
      "夜市每逢月末，便有人为无名者点灯。"
    ],
    [
      "装作买家，查拍卖行的底账",
      "账房先生故意把墨打翻，水印显出下一批猎魂地点。你赶在猎手之前敲响了寨门。",
      "泼墨藏锋篇",
      { sense: 2 },
      "那位账房失踪了，往后的每张假账上都多了一滴墨。"
    ]
  ],
  中州: [
    "丹塔外的冷炉",
    "丹会散场，一名落选者蹲在冷炉旁拾灰。他说师父的遗方里，最后一味药就藏在灰里。",
    [
      "帮他筛出未烧尽的种子",
      "种子没有发芽，却在雨中蜕下一层药衣。师父把最后一步留给了不肯丢掉药渣的人。",
      "灰中取生篇",
      { pill: 1 },
      "落选者开了间只收废药的医馆。"
    ],
    [
      "借他一缕斗气，倒推火候",
      "炉壁还记得每一次调火。你们发现最后一道火本该熄灭整整一夜。",
      "无焰养神诀",
      { rate: 5 },
      "下一届丹会，有人第一次用冷炉成丹。"
    ]
  ],
  兽域: [
    "替山换骨",
    "一具巨兽遗骸撑住了山谷。商队要抽走兽骨，住在骨缝里的翼兽已经开始衔草迁巢。",
    [
      "引翼兽去对岸筑巢",
      "最后一窝幼兽刚刚离开，骨山便塌成白沙。领头的翼兽捎回一片刻满风纹的翎羽。",
      "借翎御风法",
      { pass: 4 },
      "翼兽每年沿新路迁徙，护送山民过峡。"
    ],
    [
      "让商队先立石梁，再取骨",
      "换下第一根兽骨，山腹里传来心跳。沉睡的幼兽把新石梁当成了母亲的肋骨。",
      "石梁负天功",
      { armor: 9 },
      "石梁下立起界碑，活着的兽骨从此不许议价。"
    ]
  ],
  古界: [
    "空席上的请柬",
    "古界边缘，一场血脉大典留了把空椅子。请柬背面写着一个早在百年前就已死去的驿卒。",
    [
      "把驿卒生前送过的信放上去",
      "信封里的砂砾拼成一幅旧战图。那人最后一次送信，带回了困在界外的三千户平民。",
      "折界寸行诀",
      { rate: 6 },
      "大典改在旧驿道举行，第一杯酒敬给送信人。"
    ],
    [
      "循请柬上的气息寻找后人",
      "你在界门外找到了替人缝鞋的姑娘。她把一缕祖传的斗气缝进鞋底，迈过拒绝她多年的门槛。",
      "穿云一线劲",
      { power: 1 },
      "姑娘没有留下。她带走了旧驿站的钥匙。"
    ]
  ]
};
var formulas = {
  青山: [
    "续脉青露丹",
    1,
    1,
    { armor: 6 },
    "石隙青苔",
    "以药雾托住伤腿，二人一同攀绳",
    "崖下的两人结为搭档，合开了第一支救援队。"
  ],
  塔戈尔: [
    "寒砂避火丹",
    2,
    1,
    { pass: 4 },
    "井底盐晶",
    "化丹凝露，试着让沙丘也能集水",
    "商队把集水法刻在车辙旁，后来者不必再争那口井。"
  ],
  黑角域: [
    "引魂归灯丹",
    2,
    2,
    { soul: 1 },
    "白灯芯",
    "让魂火自己指认拘魂者",
    "灯影一齐指向拍卖席。围观者第一次看清幕后买家的脸。"
  ],
  中州: [
    "返春栖木丹",
    3,
    2,
    { rate: 6 },
    "灰衣子",
    "催发灰中药种，还原师门药圃",
    "那夜炉里长出一棵树。老师留下的十二味药全开在同一枝上。"
  ],
  兽域: [
    "玄骨化生丹",
    3,
    3,
    { power: 1 },
    "换骨髓",
    "以丹气唤醒骨山里的幼兽",
    "幼兽驮起自己的家，商队护着它走过了最后一段险路。"
  ],
  古界: [
    "太虚补天丹",
    4,
    3,
    { ward: 1 },
    "界门残玉",
    "修复界门，接来当年失散的人家",
    "空椅子坐不下三千户人。主家索性撤掉门槛，把宴席摆到了界外。"
  ]
};

// src/story/letters.js
var stories = { ...trades, ...roads };
var record2 = (s, patch) => ({ set: { letters: { ...s.letters, ...patch } } });
var keys = Object.keys(roads);
var done = (s) => Object.keys(s.letters?.ends || {});
var chapters = (s) => [...trades[s.vocation] ? [s.vocation] : [], ...keys].filter((k) => !done(s).includes(k));
var stock = (s, key, n) => ({ ...s.letters?.stock, [key]: (s.letters?.stock?.[key] || 0) + n });
function capped(s, d) {
  if (d.soul && s.soul >= soulLimit(s) || d.pill && (B(s) || !s.pill || s.pill >= Math.min(7, pillLimit(s))))
    return { sense: 2 };
  return d;
}
function formulaOptions(s) {
  const list = [];
  for (const key of keys) {
    const [name, cost, level2, d, material, action] = formulas[key];
    const a = s.letters || {};
    const use = capped(s, d);
    if (a.stock?.[key]) {
      list.push(
        buff(
          "服用" + name,
          use,
          1,
          record2(s, { stock: stock(s, key, -1) }),
          a.ends?.[key] ? "丹药入体，药力自行散开" : "将消耗唯一一枚，失去本卷的用丹机会"
        )
      );
      continue;
    }
    if (a.brewed?.includes(key)) continue;
    const fee = 8 + level2 * 4, can = s.pill >= level2 && !B(s);
    const chance2 = Math.min(
      98,
      72 + 6 * (s.pill - level2) + s.soul * 4 + s.fires.length * 5 + (s.vocation === "丹道" ? 8 : 0)
    );
    const tip = key + " · " + material + "由驿站备好。" + (a.ends?.[key] ? "可自服" : action) + "。自服" + statsText(use);
    if (s.herbs >= cost && can)
      list.push(
        buff(
          "自炼" + name,
          { herbs: -cost },
          1,
          { recipe: key, chance: chance2 },
          "成丹率" + chance2 + "%，失手损失药材，可再试。" + tip
        )
      );
    if (s.herbs >= cost && s.silver >= fee)
      list.push(
        buff(
          "委托炼制" + name,
          { herbs: -cost, silver: -fee },
          1,
          { ...record2(s, { stock: stock(s, key, 1), brewed: [...a.brewed || [], key] }) },
          "驿站包成丹。" + tip
        )
      );
  }
  return list;
}
function letterAction(s) {
  if (s.letters?.waiting) return false;
  const n = done(s).length;
  return o(
    "万里驿书 · " + (n >= 3 && !s.letters?.final ? "旧信重逢" : n + " 卷已结"),
    { next: "letters", days: 6 },
    1,
    "借驿印远赴旧事，驻地不变。另可按方炼丹、托人代炼或服丹"
  );
}
function* letters(s, parent) {
  const a = s.letters || {}, finished = done(s);
  const list = chapters(s).map(
    (key2) => o(
      key2 + " · " + stories[key2][0],
      { chapter: key2 },
      1,
      formulas[key2] ? a.stock?.[key2] ? "已备" + formulas[key2][0] + "，可另寻出路" : a.brewed?.includes(key2) ? "本世已服用" + formulas[key2][0] + "，仍有两种选择" : "携" + formulas[key2][0] + "可多一种选择" : "你的志业专属来信"
    )
  );
  if (finished.length >= 3 && !a.final)
    list.unshift(
      o(
        "签收第七封空信",
        { finale: true },
        1,
        "三卷可赴约，寻回驿卒、六地齐聚或三次以丹济人另有出路。终章只能选一次，不会结束人生"
      )
    );
  if (finished.length >= 2 && !a.post && !a.final)
    list.unshift(
      o("循墨迹寻找老驿卒", { post: true }, 1, "驿桥已断，可求援或冒险。寻回驿卒将改变终章。")
    );
  const pick = yield qChoice(
    "letters",
    "万里驿书 · 见字如面",
    [
      ...list,
      o(
        "翻开驿站丹谱",
        { pharmacy: true },
        1,
        "每方本世仅可成丹一次，药引由驿站提供。丹术或灵魂未达进阶条件时改增感知"
      ),
      o("放回信匣，继续修炼", {}, 1, "保留未读信件")
    ],
    parent,
    (finished.length === 0 ? "老驿卒把铜印放进你手心，指节上绕着半截红绳。“替我跑一趟吧。盖下这枚印，你就能回到寄信的那一刻。”" : finished.length === 1 ? "老驿卒把干粮塞进你的信囊。他吹了两短一长的哨音，说过断桥时，听到这声就知道是自己人。" : a.post || a.final || "驿站的门虚掩着，桌上只剩一段沾了泥的红绳。") + " 每次接一封，下一轮修炼后收回信。"
  );
  if (pick.f.post) {
    yield* rescue(s, pick.round);
    return;
  }
  if (pick.f.pharmacy) {
    const options = formulaOptions(s);
    const item = yield qChoice(
      "letterPharmacy",
      "驿站丹谱 · 一方一炉",
      [
        ...options,
        o("帮药师晒药", { d: { herbs: 1 } }, 1, "换一份灵草，下次再来"),
        o("替驿站誊写药方", { d: { silver: 6 } }, 1, "领取六商金工钱")
      ],
      pick.round,
      "灵草" + s.herbs + " · 商金" + s.silver + " · 丹术" + s.pill + "品。只列出可支付的委托、可自炼或持有的丹药。完整丹谱见机缘。"
    );
    const k = item.f.recipe;
    if (!k) return;
    yield q(
      "letterBrew",
      formulas[k][0] + " · 封炉",
      [
        o(
          "丹成入匣",
          record2(s, { stock: stock(s, k, 1), brewed: [...a.brewed || [], k] }),
          item.f.chance,
          "留给驿书或回丹谱服用"
        ),
        o("药性相冲，炉中只余残灰", {}, 100 - item.f.chance, "药材已耗尽，本方仍可再炼")
      ],
      item.round,
      "成丹率" + item.f.chance + "%，药材已经投入"
    );
    return;
  }
  if (pick.f.finale) {
    yield* finale(s, pick.round);
    return;
  }
  const key = pick.f.chapter;
  if (!key) return;
  const [title, body, left, right] = stories[key];
  const answer = (route, label, d, tip, extra = {}) => buff(label, d, 1, record2(s, { waiting: { key, route }, ...extra }), tip);
  yield qChoice(
    "letterChoice",
    title,
    [
      answer(
        0,
        left[0],
        { herbs: 1 },
        "回信可悟" + left[2] + "（当前可得" + statsText(capped(s, left[3])) + "）"
      ),
      answer(
        1,
        right[0],
        { silver: 6 },
        "回信可悟" + right[2] + "（当前可得" + statsText(capped(s, right[3])) + "）"
      ),
      a.stock?.[key] && answer(2, formulas[key][5], {}, "用去" + formulas[key][0] + "，两门心得任选其一", {
        stock: stock(s, key, -1)
      })
    ],
    pick.round,
    body
  );
}
function* deliver(s, parent) {
  const a = s.letters;
  if (!a?.waiting) return;
  const { key, route } = a.waiting;
  const [title, , left, right] = stories[key];
  const text = route === 2 ? formulas[key][6] : [left, right][route][4];
  const finish2 = (art2) => record2(s, { waiting: null, ends: { ...a.ends, [key]: { art: art2, route, text } } });
  const learn = ([, , art2, d]) => skill(
    art2,
    capped(s, d),
    1,
    finish2(art2),
    capped(s, d) !== d ? "未达进阶条件或已至上限，转为感知心得" : "参悟此法，收入人物能力"
  );
  yield qChoice(
    "letterReplySeal",
    key + " · " + title + " · 回信",
    [
      ...route === 2 ? [learn(left), learn(right)] : [learn([left, right][route])],
      buff("把原卷交给驿站传抄", { silver: 14 }, 1, finish2("传抄留世"), "放弃本人修习，换取润笔费")
    ],
    parent,
    (route === 2 ? "药匣随信归来，里面有两份谢礼。" : [left, right][route][1]) + " " + text
  );
}
function* finale(s, parent) {
  const a = s.letters, all = done(s), saved = all.filter((k) => a.ends[k].route === 2).length;
  const ending = (name, d, final) => skill(name, d, 1, record2(s, { final }), final);
  yield qChoice(
    "letterFinal",
    "第七封空信 · 谁来送最后一程",
    [
      a.rescued && ending(
        "归鸿双行步",
        { rate: 5, pass: 5 },
        "老驿卒拄着拐杖推开门。你们约好一人去程，一人回程，从此无人独走夜路。"
      ),
      ending("雁回千里诀", { rate: 8 }, "你将铜印交给下一位送信人。多年后，陌生的笔迹又写下你的地址。"),
      ending(
        "断简归藏印",
        { armor: 12 },
        "你封存驿印，把来信一本本誊好。来借书的人里，有几张信中提过的面孔。"
      ),
      saved >= 3 && ending("万家灯火阵", { ward: 1 }, "三只空药匣盛满灯油，夜里赶路的人从此能看见下一座驿站。"),
      keys.every((k) => all.includes(k)) && ending(
        "六合渡虚经",
        { power: 2, pass: 5 },
        "六地的信纸在桌上拼成一张路图。最后一道折痕指向你自己家门。"
      )
    ],
    parent,
    (a.post || "老驿卒没有回来。") + "空信背面只写着你的名字。已结" + all.length + "卷，以丹济人" + saved + "次。" + all.map((k) => a.ends[k].text).join("")
  );
}
function* rescue(s, parent) {
  const danger = s.difficulty === "闲游" ? 4 : s.difficulty === "逆境" ? 22 : 12;
  const odds2 = 100 - danger - 25;
  const help = ["一苇截江身", "借翎御风法", "踏苔回风步", "折界寸行诀", "无灯潜行步", "踏露追风诀"].find(
    (n) => learnt(s, n)
  );
  const found = (post) => record2(s, { post, rescued: true });
  const decision = yield qChoice(
    "postBridge",
    "断桥下的第三声哨响",
    [
      o(
        "放下信囊，沿残索下崖",
        { next: "risk" },
        1,
        "救人并取回遗失的原卷" + odds2 + "%，受伤25%，致命险情" + danger + "%。免死剩余" + s.ward + "次。"
      ),
      help && buff(
        "施展" + help + "，踏过断桥",
        { herbs: 2 },
        1,
        found("你飞身落在桥桩上，背回了驿卒和他护了一夜的药囊。"),
        "凭身法直接救人，不必涉险"
      ),
      s.silver >= 24 && buff(
        "雇山民在下游张网",
        { silver: -24 },
        1,
        found("山民用三张渔网接住了驿卒。他醒来第一句话是问有没有误了送信。"),
        "花费24商金，确保救回驿卒"
      ),
      o(
        "守住上游的孩子们，点烽火求援",
        record2(s, { post: "救援队到得太迟，桥下只剩一只破哨。孩子们把哨子系在新桥上。" }),
        1,
        "没有生命危险，驿卒从此失踪"
      )
    ],
    parent,
    "断桥下传来两短一长的哨音。孩子们说，最后一趟送信的老人还在下面。会轻身功法的人能越过这道裂谷。"
  );
  if (!decision.f.next) return;
  const fatal = die(s, "山洪卷走索桥", danger);
  yield q(
    "postFall",
    "山洪撞上断桥",
    [
      skill(
        "悬丝渡厄经",
        { power: 1, pass: 6 },
        odds2,
        found("老驿卒把你拽上岸，笑着说这一趟总算两清。"),
        "救回驿卒，从遗失的原卷中悟得悬丝渡厄经"
      ),
      buff(
        "绳断坠水，孤身获救",
        { scars: 1 },
        25,
        record2(s, { post: "救援队只找到了你。半截红绳被系在了驿站门口。" }),
        "旧伤留身，驿卒下落不明"
      ),
      { ...fatal, f: { ...fatal.f, ...record2(s, { post: "山洪抹平了山道，驿卒的哨声从此消失。" }) } }
    ],
    decision.round,
    "崖壁在脚下碎裂，只有一次机会。"
  );
}

// src/story/planning.js
function recipients(s) {
  const known = /* @__PURE__ */ new Set([
    ...Object.keys(s.world?.people || {}),
    ...s.contacts.map((contact) => contact.name),
    s.friend,
    ...s.yanFriend ? ["萧炎"] : [],
    ...s.disciple ? ["药尘"] : []
  ]);
  return [...known].filter((name) => s.bonds[name] > 0 && !(name === "萧炎" && s.yanDead));
}
function planningOptions(s) {
  return [
    o(
      "连续修炼五次",
      { set: { planUntil: s.roundsLived + 5 } },
      1,
      "沿用修炼与机缘流程，五次修炼后再安排；途中仍可处理重大抉择"
    ),
    o("本轮专心修炼", { next: "train" }, 1, "直接进入本轮修炼，下轮可重新安排"),
    o("山河游历", { next: "explore", days: 20 }, 1, "主动进入山河图，探幽后继续修炼"),
    s.herbs >= 1 && s.pill >= 1 && o("开炉炼丹", { next: "brew", days: 7, d: { herbs: -1 } }, 1, "按丹术判定成丹，灵草在开炉前扣除"),
    o("前往坊市", { next: "market", days: 3 }, 1, "可寄售、竞宝或参悟古物"),
    s.rank >= 1 && o(
      "险地探宝",
      { next: "expedition", days: 15 },
      1,
      "先查看本难度的收益与致命风险，再决定是否深入；可选外围采集"
    ),
    s.year === 2 && s.region === "沙漠" && !s.desert && !s.fires.includes("青莲地心火") && o(
      "追查沙漠火道",
      { next: "desert" },
      1,
      "参与石漠城异火主线，准备、调查与立场影响异火归属和后来的人情"
    ),
    routeOptions(s).length > 0 && o("跨域远行", { next: "itinerary" }, 1, "选择相邻区域，按路程耗时，年界可处理剧情或中止行程"),
    localPeople(s).length > 0 && o("寻访当地故人", { next: "visit" }, 1, "先选人物再启程，七日后核对行踪，按情分判定会面"),
    recipients(s).length > 0 && s.silver >= 2 && o(
      "寄信故人",
      { next: "letter", days: 10, d: { silver: -2 } },
      1,
      "托人送信，回信机会取决于现有情分"
    ),
    s.scars > 0 && s.herbs >= 1 && buff("草药调养", { herbs: -1, scars: -1 }, 1, { days: 10 }, "以灵草调理一层暗伤"),
    letterAction(s)
  ].filter(Boolean);
}
function* planning(s, parent) {
  if (s.roundsLived < (s.planUntil || 0)) return parent;
  const beforeYear = s.year;
  const action = yield qChoice(
    "plan",
    "安排这段人生",
    planningOptions(s),
    parent,
    `${dateLabel(s)}。本轮可安排一次事务，随后继续修炼。炼丹需要丹术与灵草，寄信需要正向情分及2商金。`
  );
  let anchor = action.round;
  if (s.year !== beforeYear) yield* timeline(s, anchor);
  if (s.ended) return anchor;
  if (action.f.next === "letters") yield* letters(s, anchor);
  if (action.f.next === "explore") yield* explore(s, anchor);
  if (action.f.next === "brew") yield* brew2(s, anchor);
  if (action.f.next === "market") yield* bazaar(s, anchor);
  if (action.f.next === "expedition") yield* expedition(s, anchor);
  if (action.f.next === "desert") yield* desertQuest(s, anchor);
  if (action.f.next === "itinerary") yield* itinerary(s, anchor);
  if (action.f.next === "visit") yield* visit(s, anchor);
  if (action.f.next === "letter") {
    const names = recipients(s);
    const target = yield qChoice(
      "letterTarget",
      "尺素寄故人",
      [
        ...names.map((name) => o("寄给" + name, { target: name }, 1, "当前情分 " + s.bonds[name])),
        o("暂不寄出", {}, 1, "准备耗时与邮资已经消耗，保留信笺等待下次"),
        o("将近况留入纪事", {}, 1, "暂不寄送，不增加情分")
      ],
      anchor
    );
    if (target.f.target) {
      const name = target.f.target;
      const chance2 = Math.min(95, 45 + Math.floor(s.bonds[name] / 2));
      yield q(
        "letterReply",
        name + " · 回音",
        [
          buff("故人回信，互道珍重", {}, chance2, { ties: { [name]: 7 } }, "尺素传情，情分最高为100"),
          buff("行踪未定，暂未收到回信", {}, 100 - chance2, {}, "情分不变，等待以后重逢")
        ],
        target.round,
        `回信机会${chance2}%，不会召回故人或改变其所在地。`
      );
    }
  }
  return anchor;
}

// src/engine/longevity.js
function lifespan(s) {
  if (s.emperor || s.upper) return Infinity;
  const rank = Math.max(0, s.rank);
  const years = B(s) ? [120, 180, 300, 500, 800, 1200, 1800, 3e3, 5e3, 1e4][Math.min(9, rank)] : [90, 110, 140, 180, 240, 320, 450, 700, 1200, 2200, 4e3, 6e3][Math.min(11, rank)];
  return years + (s.extraYears || 0);
}

// src/engine/run.js
function* run(s, random2) {
  yield* prologue(s, random2);
  yield* journey(s);
  if (s.dead && s.endKind !== "natural" && !s.upper && !s.emperor && !s.retiredAt && s.rank >= 7) {
    s.fallen = s.ending;
    s.dead = false;
    s.ended = false;
    s.ending = "";
    yield* soulReturn(s, 1);
    if (s.reborn && !s.ended) {
      s.flags = s.flags.filter((k) => !["源气", "可炼化", "雷劫"].includes(k));
      if (!s.path) {
        yield* beginPath(s, 1);
        yield* vocation(s, 1);
      }
      yield* cultivate(s, 1);
    }
  }
}
function* journey(s) {
  yield* setup(s);
  if (s.ended) return;
  let anchor = 2;
  yield* beginPath(s, 1);
  yield* vocation(s, anchor);
  if (s.ancestry) {
    yield* homecoming(s, anchor);
    yield* summons(s, anchor);
  }
  if (s.echo) yield* memory(s, anchor);
  yield* timeline(s, anchor);
  if (s.ended) return;
  yield* advance(s, anchor);
  if (s.ended) return;
  yield* cultivate(s, anchor);
}
function* cultivate(s, anchor) {
  for (let i = 0; !s.ended; i++) {
    if (s.age >= lifespan(s)) {
      yield q(
        "naturalEnd",
        "寿元将尽",
        [
          o(
            "留下修行手札，安然长逝",
            { death: "自然寿终", set: { endKind: "natural", endLimit: lifespan(s) } },
            1,
            "已达到本局自然寿限"
          ),
          o(
            "托付后人，告别故地",
            { death: "自然寿终", set: { endKind: "natural", endLimit: lifespan(s) } },
            1,
            "传承按已有山门与弟子结算"
          )
        ],
        anchor
      );
      return;
    }
    yield* deliver(s, anchor);
    yield* desertAftermath(s, anchor);
    anchor = yield* planning(s, anchor);
    if (s.ended) return;
    if (s.age >= lifespan(s)) continue;
    if (s.oldSect && !s.oldSect.verdict && i >= 2) yield* reckoning(s, anchor);
    if (s.vocation && i % 5 === 2) yield* camp(s, anchor);
    if (i % 3 === 1 && s.chapter36 < 4) {
      yield* work36(s, anchor);
      if (s.ended) return;
    }
    if (i % 3 === 2 && s.rank >= 7 && s.body === "厄难毒体" && !learnt(s, "毒丹凝成")) {
      yield* toxic(s, anchor);
      if (s.ended) return;
    }
    if (i % 5 === 3 && s.fires.length >= 2 && s.lotus < s.fires.length) yield* mergeLotus(s, anchor);
    if (i % 6 === 5) yield* help36(s, anchor);
    if (i % 6 === 4 && s.vocation && (s.silver >= 12 || s.vocation === "商道" || s.map36 || s.protege))
      yield* bazaar(s, anchor);
    yield* preEmperor(s, anchor);
    if (s.ended) return;
    yield* revenge(s, anchor);
    if (s.ended) return;
    if (i % 6 === 4) {
      yield* shelter(s, anchor);
      if (s.ended) return;
    }
    if (s.exp >= need(s)) {
      yield* advance(s, anchor);
      if (s.ended) return;
    }
    if (redline(s) && s.age >= redline(s)) {
      yield* ageExit(s, anchor);
      if (s.ended) return;
    }
    if (capRank(s) && s.exp >= need(s) && yearsLeft(s) > 0) {
      yield* deepTrain(s, anchor);
      if (s.ended) return;
      yield* advance(s, anchor);
      if (s.ended) return;
      continue;
    }
    const span = stepYears(s), edge = redline(s);
    if (s.age >= lifespan(s)) continue;
    const next = nextStop(s);
    const dt = Math.min(
      span,
      next ? next[0] - s.year : span,
      edge ? edge - s.age : span,
      lifespan(s) - s.age
    );
    if (dt < 1) throw Error("修炼时间异常 " + s.age + " " + s.rank);
    const pct = B(s) ? [4, 6, 8, 10, 12, 14, 16, 19, 23, 29] : s.rank < 3 ? [24, 29, 34, 40, 48, 54, 61, 67, 75, 86] : s.rank < 7 ? [13, 18, 23, 29, 34, 42, 49, 55, 63, 72] : [6, 9, 12, 15, 19, 23, 28, 32, 36, 43];
    const factor = rate(s), elapsed = dt / span;
    const vals = [
      ...new Set(pct.map((n) => Math.max(1, Math.round(need(s) * n * factor * elapsed / 1e4))))
    ];
    const grow = yield q(
      "grow",
      dt + "年后修为",
      vals.map((n, j) => o("修为＋" + n, { dt, xp: n }, [1, 1, 2, 3, 4, 4, 3, 2, 2, 1][j] || 1))
    );
    anchor = grow.round;
    const historic = H.id(s.year) !== void 0;
    const visited = historic ? yield* timeline(s, anchor) : false;
    if (s.ended) return;
    const privateRound = !visited && (i % 3 === 0 || s.pathRank < 1 && i === 2);
    if (privateRound) {
      yield* personal(s, anchor);
      if (s.ended) return;
    }
    if (s.exp >= need(s)) {
      yield* advance(s, anchor);
      if (s.ended) return;
    } else if (!visited && !privateRound) {
      yield* meet(s, anchor);
      if (s.ended) return;
      yield* advance(s, anchor);
      if (s.ended) return;
    }
    if (redline(s) && s.age >= redline(s)) {
      yield* ageExit(s, anchor);
      if (s.ended) return;
    }
    if (i % 4 === 0) {
      yield* treasure(s, anchor);
      if (s.ended) return;
      yield* advance(s, anchor);
      if (s.ended) return;
    }
    if (!B(s) && i === 2 || B(s) && i % 9 === 4) {
      const n = yield q(
        "count",
        "特殊机缘次数",
        [1, 2, 3, 4, 5].map(
          (n2, j) => o(n2 + "次", { next: "special", count: n2 }, [7, 4, 2, 1, 1][j], "连抽" + n2 + "次机缘")
        )
      );
      for (let k = 0; k < n.f.count && !s.ended; k++) {
        yield* special(s, n.round);
        if (!s.ended) yield* advance(s, n.round);
      }
    }
    if (s.ended) return;
    if (i >= 9 && i % 7 === 2 && (s.rank >= 4 || s.losses >= 4 || s.scars >= 2)) {
      const hold = H.canon(s) && s.year < 22 && s.year >= -50 && (s.yanFriend || s.pathRank >= 2);
      const risk = Math.min(8, Math.floor(s.losses / 4) + s.scars);
      const event = yield qChoice(
        "future",
        "修炼抉择",
        [
          xp(s, "闭关冲境", 30, hold ? 14 : 9),
          buff("寻师指点", { pass: 5 }, 4),
          s.scars > 0 && buff("洗髓祛伤", { scars: -1, armor: 6 }, 3),
          o("另辟门庭", { next: "legacy" }, hold ? 1 : 1 + risk, "根据境界和各方传承抽取归宿"),
          s.scars >= 2 && buff("停止冒险，专心调养", { scars: -1 }, 1, {}, "先治疗一层旧伤，保留继续修行的机会")
        ],
        anchor,
        "境界、累积暗伤与冲关经历决定去向"
      );
      if (event.f.next) yield* parting(s, event.round, "根据家族、亲友与修为决定去向", false);
      if (!s.ended) yield* advance(s, event.round);
    }
  }
}

// src/engine/life.js
var Life = class _Life {
  constructor(seed = Math.floor(random() * 4294967296), mark = "", past = "", ancestry) {
    if (!validLineage(ancestry)) throw Error("前世传承格式不符");
    this.seed = this.cursor = seed;
    this.mark = mark;
    this.past = past;
    this.trace = [];
    this.lines = [];
    this.state = initial();
    this.state.mark = mark;
    this.state.echo = past;
    if (ancestry) this.state.ancestry = { ...ancestry };
    if (mark) for (const [k, v] of Object.entries(marks[mark])) this.state[k] += v;
    this.count = 0;
    this.gen = run(this.state, () => this.roll());
    this.step = this.gen.next();
    this.pending = null;
  }
  roll() {
    let t = this.cursor = this.cursor + 1831565813 >>> 0;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  pack() {
    return {
      rulesRevision: 46,
      seed: this.seed,
      mark: this.mark,
      past: this.past,
      ...this.state.ancestry ? { ancestry: { ...this.state.ancestry } } : {},
      trace: this.trace
    };
  }
  static restore(data) {
    if (data.rulesRevision !== void 0 && data.rulesRevision !== 46 || !Number.isInteger(data.seed) || data.seed < 0 || data.seed > 4294967295 || !Array.isArray(data.trace) || data.trace.length > 6e3 || ![...Object.keys(marks), ""].includes(data.mark) || typeof data.past !== "string" || data.past.length > 100)
      throw Error("存档格式不符");
    const l = new _Life(data.seed, data.mark, data.past, data.ancestry);
    for (const row of data.trace) {
      const p = l.peek();
      if (!p || !Array.isArray(row) || p.slot.id !== row[0] || !Number.isInteger(row[1]) || !p.options[row[1]] || !p.slot.choose && p.index !== row[1])
        throw Error("轮次不符");
      if (p.slot.choose) l.choose(row[1]);
      l.commit();
    }
    return l;
  }
  peek() {
    if (this.pending) return this.pending;
    if (this.step.done) return null;
    const slot = this.step.value, s = this.state;
    const all = slot.options;
    let menu = [...all];
    const random2 = () => this.roll();
    const visit2 = outing(s, slot.id, random2);
    const limit = slot.id === "era" ? 48 : slot.id === "meet" ? visit2 ? 11 : 12 : slot.id === "art" || slot.id === "awake" ? 14 : 22;
    if (menu.length > limit) {
      const pinned = menu.filter((x) => x.f.next), others = menu.filter((x) => !x.f.next);
      for (let j = others.length - 1; j > 0; j--) {
        let k = Math.floor(random2() * (j + 1));
        [others[j], others[k]] = [others[k], others[j]];
      }
      menu = others.slice(0, limit - pinned.length).concat(pinned);
    }
    if (visit2) menu = addOuting(s, menu, visit2);
    if (menu.length < 2 || new Set(menu.map((x) => x.label)).size !== menu.length || menu.some((x) => !(x.w > 0) || !x.label))
      throw Error("无效轮面 " + slot.id);
    const total = menu.reduce((a, x) => a + x.w, 0), roll = random2() * total;
    let acc = 0;
    const index = menu.findIndex((x) => (acc += x.w) > roll);
    const options = menu.map((x) => ({ option: x, weight: x.w }));
    const item = menu[index], after = apply(s, item), effect = consequence(s, after, item);
    if (!effect) throw Error("未标明效果 " + slot.id + " " + item.label);
    return this.pending = { slot, options, index, after, effect };
  }
  choose(idx) {
    if (!this.pending) this.peek();
    const p = this.pending;
    if (!p?.slot.choose || !Number.isInteger(idx) || idx < 0 || idx >= p.options.length)
      throw Error("无法选择此项");
    const item = p.options[idx].option, after = apply(this.state, item), effect = consequence(this.state, after, item);
    p.index = idx;
    p.after = after;
    p.effect = effect;
  }
  commit() {
    const p = this.pending;
    if (!p) return;
    const item = p.options[p.index].option, round = ++this.count;
    if (p.slot.parent && (p.slot.parent < 1 || p.slot.parent >= round))
      throw Error("前置无效 " + p.slot.id);
    this.trace.push([p.slot.id, p.index]);
    this.lines.push(
      `${round}. ${p.after.age ?? "未知"}岁 · ${p.slot.title}：${item.label} ｜ ${p.effect}`
    );
    Object.assign(this.state, p.after);
    this.step = this.gen.next({ ...item, round });
    if (this.step.done !== this.state.ended) throw Error("终止条件不符 " + p.slot.id);
    this.pending = null;
  }
};

// src/engine/index.js
var WheelLife = {
  Life,
  marks,
  lines36,
  fireInfo,
  materials,
  vocations,
  yanStatus,
  world36,
  random,
  need,
  realm,
  rate,
  spirit,
  titleAt,
  beast: B,
  redline,
  yearsLeft,
  preview: (st, opt) => consequence(st, apply(st, opt), opt)
};
export {
  WheelLife
};
