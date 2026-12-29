import { stepYears } from '../engine/stats.ts';
import { lifespan } from '../engine/longevity.ts';
import { dateLabel } from '../engine/calendar.ts';
import { evaluateEnding } from '../engine/ending.ts';
import { lineageOf } from '../engine/heritage.ts';
import type {
  BookRecord,
  GameState,
  HistoryEntry,
  OptionItem,
  PendingTurn,
  RulesModule,
  WheelLifeLike,
} from '../engine/types.ts';

export interface DashboardData {
  identity: string;
  energy: string;
  progress: string;
  age: string;
  realm: string;
  date: string;
  training: string;
  stats: [string, string][];
  opening: boolean;
  birth: [string, string][];
  effect: string;
  features: string[];
  arc: string;
  period: string;
  plot: string;
}

export interface ActionPromptData {
  heading: string;
  hint: string;
  action: string;
}

export interface WebRules extends RulesModule {
  lines36: string[];
  vocations: Record<string, string[]>;
  fireInfo: Record<string, string>;
  materials(s: GameState): unknown[];
  yanStatus(s: GameState): string;
  need(s: GameState): number;
  realm(s: GameState): string;
  rate(s: GameState): number;
  spirit(s: GameState): string;
  titleAt(s: GameState): [string, string, string, string];
  beast(s: GameState): boolean;
  redline(s: GameState): number;
  yearsLeft(s: GameState): number;
}

export type BadgeDef = [string, string, (s: GameState) => unknown];

export const numZh = (n: number): string => '零一二三四五六七八九'[n] ?? String(n);

const ACTION_STAT_NAMES: Record<string, string> = {
  herbs: '灵草',
  elixirs: '灵丹',
  silver: '商金',
  ward: '免死',
  scars: '暗伤',
  armor: '防御',
  sense: '感知',
  pass: '破境',
  rate: '修炼',
  soul: '灵魂',
  pill: '丹术',
  power: '战力',
};

export function actionMeta(option: OptionItem): string[] {
  const f = option.f || {};
  const meta: string[] = [];
  if (typeof f.days === 'number' && Number.isFinite(f.days) && f.days > 0) meta.push(`耗时${f.days}日`);
  if (typeof f.dt === 'number' && Number.isFinite(f.dt) && f.dt > 0) meta.push(`推进${f.dt}年`);
  for (const [key, value] of Object.entries(f.d || {})) {
    if (typeof value !== 'number' || !Number.isFinite(value) || !value) continue;
    const name = ACTION_STAT_NAMES[key] || key;
    meta.push(`${value < 0 ? '消耗' : '获得'}${name}${Math.abs(value)}`);
  }
  const riskText = [option.label, option.desc, f.death].filter(Boolean).join('');
  if (f.death || /身亡|死亡|致命|风险|反噬|炸鼎|失败|暗伤/.test(riskText)) meta.push('风险见后续判定');
  return meta;
}

export function pathsOf(s: GameState, lines36: string[]): string[] {
  return [
    s.yanDead,
    s.sealedJade,
    s.clanSafe,
    s.ringOwner,
    s.cloudSafe,
    s.nalanWon,
    s.peace,
    s.coKill || s.sealResult,
    s.order === '魂帝统治',
    s.takenPill,
    s.snakePact,
    s.skills.some((x) => x.name === '龙凰血脉'),
  ].flatMap((v, i) => (v ? [lines36[i]] : []));
}

export function createBadges(getBook: () => BookRecord, lines36: string[]): BadgeDef[] {
  return [
    ['莫欺少年穷', '由斗之气修至斗圣', (s) => s.rank >= 11 && s.route === '人类'],
    ['云岚不灭', '赶在云棱下山之前', (s) => s.cloudSafe],
    ['萧家守护神', '救出萧战', (s) => s.fatherSaved],
    ['丹道巅峰', '晋升九品', (s) => s.pill >= 9],
    ['万火朝宗', '凝成帝炎', (s) => s.fires.includes('帝炎')],
    ['前世今生', '开启轮回秘境', (s) => s.remember],
    ['双帝并世', '与萧炎并肩决战', (s) => s.sealResult || s.coKill],
    ['万毒不侵', '凝成毒丹', (s) => s.skills.some((x) => x.name === '毒丹凝成')],
    ['龙凰至尊', '获得龙凰血脉', (s) => pathsOf(s, lines36).includes('龙凰降世')],
    ['化干戈为玉帛', '让两家撤去战帖', (s) => s.peace],
    ['三火归一', '领悟三火或更强火莲', (s) => s.lotus >= 3],
    ['桃李天下', '以薪火之志传道', (s) => (s.vocation === '薪火' && s.renown36 >= 3) || s.heir36],
    ['富甲天下', '同时持有一百商金', (s) => s.silver >= 100],
    ['一诺千金', '积累六十情分', (s) => Object.values(s.bonds).some((n) => n >= 60)],
    ['药老的好徒弟', '拜药尘为师并成为七品丹师', (s) => s.disciple && s.pill >= 7],
    ['一代兽王', '夺得王位', (s) => s.beastKing],
    ['帝路逆转', '萧炎陨落后成帝', (s) => s.yanDead && s.emperor],
    ['大千过客', '跨越位面', (s) => s.upper],
    ['百世轮回', '完整走过百世', () => getBook().lives >= 100],
    ['故人长在', '终局仍有传承', (s) => s.ended && s.successor],
    ['四图合璧', '拼合妖火残图', (s) => s.pieces >= 4],
    ['一世独行', '散修身份修成斗圣', (s) => s.rank === 11 && s.path === '散修' && !s.disciple],
    ['逆天改命', '凡人无帝血成帝', (s) => s.emperor && s.route === '人类' && !s.clan],
    ['云岚新主', '保住宗门后重整山门', (s) => s.cloudMaster],
    ['执掌分殿', '在暗殿完成三次功业', (s) => s.hall && s.vocation === '暗殿' && s.renown36 >= 3],
    ['旧日荣光', '得到中州势力邀请', (s) => s.guest36],
    ['五色莲台', '领悟五色火莲', (s) => s.lotus === 5],
    ['纳兰一剑', '助嫣然胜出', (s) => s.nalanWon],
    ['冰皇故交', '与海波东相识', (s) => s.bonds.海波东 >= 30],
    ['蛇族之盟', '护女王进化', (s) => s.snakePact],
  ];
}

export function buildDashboardData(
  s: GameState,
  rev: number,
  entry: PendingTurn | null,
  rules: WebRules,
  fx = '',
  label = '',
): DashboardData {
  const need = rules.need(s);
  const rn = rules.realm(s);
  const active = s.rank >= 0;
  const boost = rules.rate(s) - 100;
  const baseWho = s.species || s.clan || s.route;
  const who = baseWho + (rules.beast(s) && s.sex ? '（' + s.sex + '）' : '');
  const identity = who || '命格初定';
  const origin: Record<string, string> = {
    自选: '浮世奇缘', 随机: '随机人生', 同期: '原著同期', 远古: '远古八族', 后世: '双帝之后',
  };
  const energy =
    s.emperor && !s.upper
      ? '斗帝'
      : active
        ? (s.upper ? '灵力 ' : '修为 ') + s.exp + ' / ' + need
        : s.origin || s.family || '';
  const progress =
    (s.emperor && !s.upper ? 100 : need ? Math.min(100, (s.exp / need) * 100) : 0) + '%';
  const signed = (n: number) => (n < 0 ? '－' : '＋') + Math.abs(n);
  const line = rules.redline(s);
  const wait = rules.yearsLeft(s);
  const goal = ['斗者', '斗师', '大斗师', '斗灵', '斗王', '斗皇', '斗宗'][s.rank];
  const limit = lifespan(s);
  const training = [];
  if (active && !s.ended && !s.upper && !s.emperor && rev >= 53) {
    training.push('每次修行约 ' + stepYears(s) + ' 年');
  }
  if (line && !s.ended) training.push(goal + '限龄 ' + line + ' 岁');
  else if (wait && !s.ended) training.push('尚需沉淀 ' + wait + ' 年');
  else if (active && Number.isFinite(limit) && rev >= 53) training.push('寿限 ' + limit + ' 岁');
  const stats: [string, string][] = [
    ['修炼', signed(boost) + '%'], ['破境', signed(s.pass)], ['防御', signed(s.armor)],
    [s.upper ? '诛魔点' : '战力', s.upper ? String(s.merit) : signed(s.power)], ['暗伤', s.scars + ' 层'], ['免死', s.ward + ' 次'],
  ];
  const trialText =
    !s.ended && ['promote', 'ascend', 'greatUp'].includes(entry?.slot.id || '') && !fx && entry
      ? '本次突破率 ' + entry.options[0].weight + '%　失败 ' + (100 - entry.options[0].weight) + '%'
      : '';
  const tags = [
    ...(s.traits || []),
    s.reborn && '重塑肉身',
    s.region,
    s.vocation && s.vocation + '·' + s.renown36 + '功',
    s.academy36 && '化形入学',
    s.guest36 && s.guest36 + '客卿',
    s.oath ? '生死之交·萧炎' : '',
    s.triad ? '盟友·紫妍' : '',
    s.coKill ? '共斩魂天帝' : '',
    s.frontSaved ? '保全联军' : '',
    s.hasOrigin ? '封存源气' : '',
    s.beastKing ? '一域兽王' : '',
    s.office ? s.office + '·声望' + s.standing : '',
    s.owned,
    s.successor ? '传承有继' : s.protege,
    s.extraYears && line ? '延寿' + s.extraYears + '年' : '',
    s.position,
    s.blood ? (s.blood === 10 ? '神品血脉' : numZh(s.blood) + '品血脉') : '',
    s.yanDead ? '萧炎陨落' : s.enmity ? '萧炎旧怨×' + s.enmity : '',
    s.hall ? '魂殿' : s.coalition ? '抗魂联军' : '',
    s.jade && s.jade !== '萧家' ? '古玉·' + s.jade : '',
    s.yaoDest ? '药尘·' + s.yaoDest : '',
    s.order,
    s.house,
    s.avatar,
    s.fatherSaved ? '救下萧战' : '',
    s.yaoSaved ? '药族幸存' : '',
    ...s.loot.slice(-2),
  ];
  const feature = [
    s.mark && '前世印记 · ' + s.mark,
    ...tags,
    s.disciple ? '药老弟子' : s.ringOwner ? '骨炎戒' : '',
    s.bloodAwake ? '帝血觉醒' : '',
    s.yanFriend && !s.oath ? '挚友·萧炎' : '',
    s.friend ? '挚友·' + s.friend : '',
    s.lover,
    s.arrayKey ? '异火阵印' : '',
    s.clanSafe ? '萧族存续' : '',
    s.emperorMark ? '古帝传承' : '',
    s.clanRelic ? '祖传源气' : '',
    s.body,
    s.method,
    s.pill ? numZh(s.pill) + '品炼药师' : '',
    s.soul ? rules.spirit(s) + '灵魂' : '',
    s.form ? '已化形' : '',
    ...s.fires,
    ...s.skills.map((x) => x.name),
    ...s.flags.filter((x) => !['雷劫', '可炼化', '续命', '源气'].includes(x)),
  ];
  if (s.rank >= 5 && !rules.beast(s))
    feature.push(s.rank >= 8 ? '空间之力' : s.rank >= 7 ? '踏空' : '斗气化翼');
  const [chapter, plot, track, period] = rules.titleAt(s);
  const pfx = fx.split(' · ').filter((t) => t && !label.includes(t) && !/^\d+岁$/.test(t));
  const xpHint =
    fx && active && label.includes('修为')
      ? s.exp >= need
        ? wait
          ? '尚需沉淀 ' + wait + ' 年'
          : '修为已满，可冲关'
        : '距突破还差 ' + (need - s.exp) + ' 修为'
      : '';
  let effect: string;
  if (s.ended && rev >= 43) {
    const evaluation = evaluateEnding(s);
    effect = `终局评价 ${evaluation.grade} · ${evaluation.score}/100`;
  } else {
    effect = s.ended
      ? s.ending === label
        ? ''
        : s.ending
      : trialText || pfx.join(' · ') || xpHint;
  }
  return {
    identity,
    energy,
    progress,
    age: s.age != null ? s.age + ' 岁' : '',
    realm: rn,
    date: rev >= 41 && s.year != null ? dateLabel(s) : '',
    training: training.join(' · '),
    stats,
    opening: s.year == null,
    birth: [
      ['起点', origin[s.mode || ''] || ''], ['命格一', s.traits?.[0] || ''],
      ['命格二', s.traits?.[1] || ''], ['种族', s.route || ''],
    ],
    effect: effect || (!fx && entry && (!entry.slot.choose || entry.slot.id === 'mode') ? entry.slot.why : ''),
    features: [...new Set(feature.filter((x): x is string => Boolean(x)))].slice(0, 18),
    arc: track + (chapter ? ' · ' + chapter : ''),
    period,
    plot: plot || '时间线未定',
  };
}

export function buildActionPrompt(next: PendingTurn | null, mode: string): ActionPromptData & { ariaLabel: string } {
  const action = next ? '下一步' : '选择传承';
  let heading = next?.slot.title || '再入轮回';
  if (next && mode === 'ready') heading = next.slot.id === 'mode' ? '揭晓时代' : '继续此生';
  let hint = '';
  if (next && next.slot.id !== 'naturalEnd') {
    const total = next.options.reduce((n, x) => n + x.weight, 0);
    const risk = next.options.filter((x) => x.option.f.death || x.option.f.d?.ward === -1)
      .reduce((n, x) => n + x.weight, 0);
    if (risk) {
      const ward = next.options.some((x) => x.option.f.d?.ward === -1);
      hint = (ward ? '遇险概率 ' : '陨落风险 ') + ((100 * risk) / total).toFixed(1) + '%' + (ward ? ' · 可免死' : '');
    }
  }
  return { heading, hint, action, ariaLabel: action };
}

export function recentEvents(lines: string[]) {
  return lines.slice(-4).reverse().map((line) => {
    const [event] = line.split(' ｜ ');
    const match = /^(\d+)\. (.+?)岁 · (.+?)：(.+)$/.exec(event);
    if (!match) return { time: '', title: '', result: event };
    const [, round, age, title, result] = match;
    return { time: age === '未知' ? '第' + round + '轮' : age + '岁', title, result };
  });
}

export function buildLifeReport(s: GameState, rules: WebRules): HistoryEntry {
  const name = s.species || s.clan || s.route;
  const world = pathsOf(s, rules.lines36);
  const friend = Object.entries(s.bonds)
    .filter(([n, v]) => v >= 25 && n !== s.path)
    .sort((a, b) => b[1] - a[1])[0]?.[0];
  const grade = s.upper
    ? '破界而行'
    : s.emperor
      ? '万古流芳'
      : s.rank >= 8
        ? '名震中州'
        : s.renown36 >= 3
          ? '初心不负'
          : s.rank >= 5
            ? '名动一方'
            : '浮生一梦';
  const regret =
    s.poisonQuest && !s.skills.some((x) => x.name === '毒丹凝成')
      ? '毒丹未成'
      : s.yanDead
        ? '乌坦故人已逝'
        : s.vocation && s.renown36 < 3
          ? '未竟' + s.vocation + '之志'
          : s.fires.length >= 2 && !s.lotus
            ? '异火未能相融'
            : '此心无憾';
  return {
    legacy: s.ending,
    ancestry: lineageOf(s),
    text: [
      grade + ' · ' + name + ' · ' + (s.age ?? '未知') + '岁',
      rules.realm(s) + '　' + (s.office || s.origin || '漂泊四方'),
      '志向　' + (s.vocation || '随缘') + '　丹术　' + (s.pill ? s.pill + '品' : '未入门'),
      '异火　' + (s.fires.join('、') || '无'),
      '故人　' + (friend || s.friend || '独行') + '　传承　' + (s.protege || '无'),
      '因果　' + (world.join('、') || '随世浮沉'),
      ...(s.oldSect
        ? [
            '旧门　' +
              (s.oldSect.verdict || '未决') +
              ' · 门势 ' +
              s.oldSect.power +
              ' · 信任 ' +
              s.oldSect.trust,
          ]
        : []),
      '回望　' + regret,
      '归宿　' + s.ending,
    ].join('\n'),
  };
}

export function saveSummary(
  data: { run: WheelLifeLike; rules: RulesModule },
  rev: number,
  labelText: string,
): string {
  const s = data.run.state;
  const webRules = data.rules as WebRules;
  void rev;
  return [
    '规则 ' + labelText,
    '第 ' + data.run.count + ' 轮',
    s.age == null ? '尚未降生' : s.age + ' 岁',
    webRules.realm(s),
    s.region || '',
    s.ended ? '此生已结束' : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
