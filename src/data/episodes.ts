export type CausalityState = {
  dragonFavor?: unknown;
  snakePact?: unknown;
  hanTrail?: unknown;
  desert?: { promise?: boolean; pact?: boolean; owner?: string };
  academy?: { bossDefeated?: boolean; sealHeld?: boolean; panmenAlly?: boolean };
  jiama?: { yunAlly?: unknown; xiaoGuard?: unknown; bossDefeated?: boolean };
  beastRealm?: { dragonPact?: unknown; bossDefeated?: boolean };
  central?: { yeAlly?: unknown; soulMap?: unknown; bossDefeated?: boolean };
  upperRealm?: { fireBanner?: unknown; sealArray?: unknown; bossDefeated?: boolean };
};

export type CausalityHook = {
  flag:
    | 'dragonFavor'
    | 'snakePact'
    | 'hanTrail'
    | 'desertPromise'
    | 'desertFlameOwner'
    | 'academyBoss'
    | 'academySeal'
    | 'academyPanmen'
    | 'jiamaYunAlly'
    | 'jiamaXiaoGuard'
    | 'beastDragonPact'
    | 'centralYeAlly'
    | 'centralSoulMap'
    | 'upperSeal';
  bonus: number;
  note: string;
};

export type EpisodeActionSpec = {
  label: string;
  person: string;
  reward: Record<string, number>;
  change?: Record<string, boolean | number>;
  causality?: CausalityHook[];
};

export type EpisodeSpec = {
  year: number;
  title: string;
  actions: EpisodeActionSpec[];
};

export const episodeSpecs: EpisodeSpec[] = [
  {
    year: 0,
    title: '乌坦城 · 暗流',
    actions: [
      { label: '替雅妃鉴定筑基灵液', person: '雅妃', reward: { silver: 22 } },
      { label: '在成人礼前陪萧炎练拳', person: '萧炎', reward: { power: 1 }, change: { yanDelta: 1 } },
      { label: '转交纳兰家的密信', person: '纳兰嫣然', reward: { pass: 3 }, change: { nalanDelta: 2 } },
    ],
  },
  {
    year: 1,
    title: '青山镇 · 狮王洞',
    actions: [
      { label: '与小医仙寻找山洞毒经', person: '小医仙', reward: { sense: 1 }, change: { herbMap: true } },
      { label: '救治负伤的云韵', person: '云韵', reward: { armor: 6 }, change: { yunProof: true } },
      { label: '替狮王守护幼兽', person: '紫晶翼狮王', reward: { power: 1 } },
    ],
  },
  {
    year: 2,
    title: '蛇人圣城 · 雷云',
    actions: [
      {
        label: '护女王进化',
        person: '美杜莎',
        reward: { pass: 5 },
        change: { snakePact: true },
        causality: [{ flag: 'snakePact', bonus: 10, note: '蛇族盟约' }],
      },
      { label: '护送青鳞回石漠城', person: '青鳞', reward: { ward: 1 } },
      { label: '为嫣然寻地阶风诀', person: '纳兰嫣然', reward: { silver: 16 }, change: { nalanDelta: 3 } },
      { label: '与海波东拼合残图', person: '海波东', reward: { sense: 1 }, change: { map36: true } },
    ],
  },
  {
    year: 3,
    title: '云岚山 · 风声',
    actions: [
      {
        label: '追查云棱与魂殿的往来',
        person: '云韵',
        reward: { sense: 1 },
        change: { yunProof: true },
        causality: [{ flag: 'jiamaYunAlly', bonus: 12, note: '云岚善缘' }],
      },
      {
        label: '调停两家，提议止战',
        person: '纳兰嫣然',
        reward: { armor: 5 },
        change: { peace: true },
        causality: [{ flag: 'jiamaXiaoGuard', bonus: 10, note: '护佑萧家' }],
      },
      { label: '陪岩枭试炼药鼎', person: '萧炎', reward: { pass: 3 }, change: { yanDelta: 1 } },
    ],
  },
  {
    year: 5,
    title: '迦南 · 火能猎捕',
    actions: [
      {
        label: '联手磐门反猎老生',
        person: '萧炎',
        reward: { power: 1 },
        causality: [
          { flag: 'desertPromise', bonus: 8, note: '沙漠守诺' },
          { flag: 'academyPanmen', bonus: 12, note: '磐门盟约' },
        ],
      },
      {
        label: '为紫妍搜寻药材',
        person: '紫妍',
        reward: { rate: 9 },
        change: { dragonFavor: true },
        causality: [{ flag: 'dragonFavor', bonus: 15, note: '紫妍好感' }],
      },
      {
        label: '追查黑盟动向',
        person: '苏千',
        reward: { sense: 1 },
        change: { hanTrail: true },
        causality: [{ flag: 'academySeal', bonus: 10, note: '天焚封印' }],
      },
    ],
  },
  {
    year: 10,
    title: '塔底 · 岩浆暗河',
    actions: [
      {
        label: '寻找天火尊者残魂',
        person: '天火尊者',
        reward: { sense: 2 },
        causality: [
          { flag: 'hanTrail', bonus: 10, note: '黑盟线索' },
          { flag: 'academyBoss', bonus: 14, note: '统领伏诛' },
        ],
      },
      {
        label: '引走蜥蜴人，探寻幼火',
        person: '苏千',
        reward: { armor: 5 },
        change: { youngFlame: true },
        causality: [
          { flag: 'academySeal', bonus: 12, note: '重铸封印' },
          { flag: 'academyBoss', bonus: 10, note: '熟悉火海' },
        ],
      },
    ],
  },
  {
    year: 13,
    title: '中州 · 丹会前夜',
    actions: [
      {
        label: '为叶家守住席位',
        person: '叶欣蓝',
        reward: { silver: 28 },
        causality: [
          { flag: 'academyPanmen', bonus: 8, note: '内院声望' },
          { flag: 'centralYeAlly', bonus: 14, note: '叶家盟约' },
        ],
      },
      {
        label: '请曹颖指点灵魂修炼',
        person: '曹颖',
        reward: { sense: 2 },
        causality: [{ flag: 'desertFlameOwner', bonus: 10, note: '异火声名' }],
      },
      {
        label: '追查魂殿暗桩',
        person: '风尊者',
        reward: { power: 1 },
        change: { hallMap: true },
        causality: [{ flag: 'centralSoulMap', bonus: 12, note: '魂殿暗图' }],
      },
    ],
  },
  {
    year: 15,
    title: '遗迹 · 龙凰之争',
    actions: [
      {
        label: '替紫妍守护本源果',
        person: '紫妍',
        reward: { ward: 1 },
        change: { dragonFavor: true },
        causality: [
          { flag: 'dragonFavor', bonus: 15, note: '龙族旧交' },
          { flag: 'beastDragonPact', bonus: 14, note: '古龙盟约' },
        ],
      },
      { label: '赴妖凰祖冢探秘', person: '天妖凰族', reward: { power: 1 } },
    ],
  },
  {
    year: 19,
    title: '妖火空间 · 迷障',
    actions: [
      {
        label: '循残图破除幻阵',
        person: '古薰儿',
        reward: { sense: 2 },
        change: { map36: true },
        causality: [{ flag: 'desertFlameOwner', bonus: 10, note: '御火心得' }],
      },
      {
        label: '救出受困火奴',
        person: '萧晨',
        reward: { armor: 9 },
        causality: [{ flag: 'desertPromise', bonus: 8, note: '守诺声誉' }],
      },
    ],
  },
  {
    year: 20,
    title: '药界 · 最后一炉',
    actions: [
      {
        label: '留存药典残篇',
        person: '药丹',
        reward: { rate: 8 },
        change: { recipe36: true },
        causality: [{ flag: 'centralSoulMap', bonus: 10, note: '星域炼丹' }],
      },
      { label: '护送晚辈穿过空间裂隙', person: '药族', reward: { ward: 1 } },
    ],
  },
  {
    year: 21,
    title: '帝府 · 石门之外',
    actions: [
      {
        label: '请龙皇护住联军',
        person: '紫妍',
        reward: { ward: 1 },
        causality: [
          { flag: 'dragonFavor', bonus: 15, note: '龙皇信义' },
          { flag: 'academyPanmen', bonus: 10, note: '内院援手' },
        ],
      },
      {
        label: '修补封印阵法',
        person: '古元',
        reward: { pass: 5 },
        causality: [
          { flag: 'academySeal', bonus: 12, note: '塔下阵纹' },
          { flag: 'upperSeal', bonus: 16, note: '诛魔阵眼' },
        ],
      },
    ],
  },
];

export const episodesByYear: Record<number, EpisodeSpec> = Object.fromEntries(
  episodeSpecs.map((spec) => [spec.year, spec]),
);

export function evaluateCausality(
  s: CausalityState,
  hooks: CausalityHook[] = [],
): { bonus: number; notes: string[] } {
  let bonus = 0;
  const notes: string[] = [];
  for (const hook of hooks) {
    const matched =
      hook.flag === 'dragonFavor'
        ? Boolean(s.dragonFavor)
        : hook.flag === 'snakePact'
          ? Boolean(s.snakePact)
          : hook.flag === 'hanTrail'
            ? Boolean(s.hanTrail)
            : hook.flag === 'desertPromise'
              ? Boolean(s.desert?.promise || s.desert?.pact)
              : hook.flag === 'desertFlameOwner'
                ? s.desert?.owner === '你'
                : hook.flag === 'academyBoss'
                  ? Boolean(s.academy?.bossDefeated)
                  : hook.flag === 'academySeal'
                    ? Boolean(s.academy?.sealHeld)
                    : hook.flag === 'academyPanmen'
                      ? Boolean(s.academy?.panmenAlly)
                      : hook.flag === 'jiamaYunAlly'
                        ? Boolean(s.jiama?.yunAlly)
                        : hook.flag === 'jiamaXiaoGuard'
                          ? Boolean(s.jiama?.xiaoGuard)
                          : hook.flag === 'beastDragonPact'
                            ? Boolean(s.beastRealm?.dragonPact)
                            : hook.flag === 'centralYeAlly'
                              ? Boolean(s.central?.yeAlly)
                              : hook.flag === 'centralSoulMap'
                                ? Boolean(s.central?.soulMap)
                                : Boolean(s.upperRealm?.sealArray);
    if (matched) {
      bonus += hook.bonus;
      notes.push(`${hook.note}+${hook.bonus}%`);
    }
  }
  return { bonus, notes };
}
