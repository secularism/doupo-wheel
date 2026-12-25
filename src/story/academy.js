// @ts-check
import {
  academyNeighbors,
  academySite,
  academySurveySpecs,
} from '../data/academy-atlas.ts';
import { o, qChoice } from '../engine/options.ts';
import { combatActions, skirmishStep, startEncounter } from '../engine/skirmish.ts';
import { timeline } from './timeline.js';

/** @typedef {import('../engine/types.ts').GameState} GameState */
/** @typedef {import('../engine/types.ts').AcademyState} AcademyState */
/** @typedef {import('../engine/types.ts').EventSlot} EventSlot */
/** @typedef {import('../engine/types.ts').OptionEffect} OptionEffect */
/** @typedef {import('../engine/types.ts').OptionItem} OptionItem */

/**
 * @param {GameState} s
 * @param {Partial<AcademyState>} patch
 */
const update = (s, patch) => ({ academy: { ...s.academy, clues: s.academy?.clues ?? 0, ...patch } });

/**
 * @param {GameState} s
 * @param {string} key
 * @param {Partial<AcademyState>} [patch]
 */
const claim = (s, key, patch = {}) =>
  update(s, { claimed: [...(s.academy?.claimed || []), key], ...patch });

/** @param {GameState} s */
export function academyActions(s) {
  const a = s.academy;
  if (!a?.node) return [];
  /** @type {OptionItem[]} */
  const actions = [];
  for (const spec of academySurveySpecs) {
    if (spec.node !== a.node || a.claimed?.includes(spec.key)) continue;
    if (spec.cost && ((Number(s[spec.cost.resource]) || 0) < spec.cost.amount)) continue;
    if (spec.minEnergy !== undefined && (a.fireEnergy ?? 0) < spec.minEnergy) continue;
    /** @type {Partial<AcademyState>} */
    const patch = {};
    if (spec.clues) patch.clues = a.clues + spec.clues;
    if (spec.fireEnergy) patch.fireEnergy = (a.fireEnergy ?? 0) + spec.fireEnergy;
    if (spec.minEnergy) patch.fireEnergy = Math.max(0, (a.fireEnergy ?? 0) - spec.minEnergy);
    if (spec.wardHeat) patch.wardHeat = (a.wardHeat ?? 0) + spec.wardHeat;
    if (spec.flag) patch[spec.flag] = true;
    /** @type {OptionEffect} */
    const f = { set: claim(s, spec.key, patch) };
    if (spec.cost) f.d = { [spec.cost.resource]: -spec.cost.amount };
    if (spec.ties) f.ties = spec.ties;
    if (spec.xp) f.xp = spec.xp;
    actions.push(o(spec.label, f, 1, spec.desc));
  }
  return actions;
}

/** @param {GameState} s */
export function academyNotes(s) {
  const a = s.academy;
  if (!a) return '';
  const notes = [
    `目标：收集至少2条线索，前往塔底火海迎战炎狱双卫，再决定封印与淬体立场。当前线索${a.clues}，火能${a.fireEnergy ?? 0}，心炎抗性${a.wardHeat ?? 0}。`,
    '道路行走消耗火能。火能耗尽仍可行走，但心炎余温会带来1层暗伤。最多12段行程。',
  ];
  if (a.node === 'magma' && !a.bossDefeated) {
    notes.push('塔底盘踞精英炎蜥统领与两只火蜥。战斗中可借余烬施展异火莲华（F）与斗气护铠（G）。');
  }
  if (a.bossDefeated && a.stage === 'survey') {
    notes.push('炎狱众兽已退，现在可在塔底火海或封印层作出最终抉择。');
  }
  return notes.join('\n');
}

/**
 * @param {GameState} s
 * @param {number} parent
 * @returns {Generator<EventSlot, void, OptionItem & { round: number }>}
 */
export function* academyCombat(s, parent) {
  let anchor = parent;
  s.academy = {
    ...s.academy,
    clues: s.academy?.clues ?? 0,
    battle: startEncounter(s, 'tower'),
  };
  while (s.academy.battle && !s.academy.battle.outcome) {
    const b = s.academy.battle;
    const options = combatActions(b).map((act) => {
      const next = skirmishStep(b, act.id);
      return o(
        act.label,
        { combatAction: act.id, set: update(s, { battle: next }) },
        1,
        act.description,
      );
    });
    const card = qChoice(
      'academyCombat',
      '天焚塔底 · 炎狱双卫',
      options,
      anchor,
      `气血${b.hero.hp}/${b.hero.max}，斗气${b.hero.energy}/3。异火冷却${b.hero.flame ?? 0}拍，护铠冷却${b.hero.guard ?? 0}拍。\n` +
        b.log.join('。') +
        '\n击败精英炎蜥统领与火蜥可夺得塔底淬体机缘。西侧可撤离。',
    );
    card.scene = { type: 'combat' };
    const choice = yield card;
    anchor = choice.round;
  }
  const result = s.academy.battle?.outcome || 'escaped';
  const extra =
    result === 'won'
      ? { xp: 42, d: { herbs: 2, silver: 12 }, ties: { 苏千: 15, 萧炎: 10 } }
      : result === 'lost'
        ? { d: { scars: 1, armor: -2 } }
        : {};
  const next = {
    ...s.academy,
    clues: (s.academy.clues || 0) + (result === 'won' ? 2 : 0),
    guard: result,
    bossDefeated: result === 'won' || Boolean(s.academy.bossDefeated),
    battle: s.academy.battle ? { ...s.academy.battle, settled: true } : undefined,
  };
  yield qChoice(
    'academyCombatResult',
    result === 'won'
      ? '火海暂平 · 统领已伏'
      : result === 'lost'
        ? '负伤撤退 · 退回封印层'
        : '避开兽群 · 保全火能',
    [
      o(
        '整理收获，继续内院之行',
        { ...extra, set: { academy: next } },
        1,
        result === 'won'
          ? '修为＋42，灵草＋2，商金＋12，线索＋2，解锁塔底淬体与镇火终局'
          : result === 'lost'
            ? '暗伤＋1，防御－2。本次遭遇不致死'
            : '保留已有火能与线索',
      ),
    ],
    anchor,
    '塔底精英战采用多敌人协同AI，胜负结果会影响后续塔底、丹会与帝府支线。',
  );
}

/**
 * @param {GameState} s
 * @param {number} parent
 * @returns {Generator<EventSlot, boolean, OptionItem & { round: number }>}
 */
export function* academyQuest(s, parent) {
  let anchor = parent;
  const desertBonus = s.desert?.promise || s.desert?.pact || s.desert?.owner === '你' ? 2 : 0;
  s.academy = {
    stage: 'survey',
    node: 'gate',
    fireEnergy: 8 + desertBonus,
    wardHeat: (s.dragonFavor ? 1 : 0) + (s.desert?.owner === '你' ? 1 : 0),
    clues: 0,
    moves: 0,
    visited: ['gate'],
    claimed: [],
  };
  while (!s.ended && s.academy.stage === 'survey') {
    const a = s.academy;
    if ((a.moves ?? 0) >= 12) {
      yield qChoice(
        'academyWindow',
        '心炎暴动临近',
        [
          o(
            '随苏千撤至山门外',
            { set: update(s, { stage: 'complete', branch: 'retreat' }) },
            1,
            '结束本次内院探索，保留已获得的资源与线索',
          ),
        ],
        anchor,
        '火能补给窗口已过，本次内院之行告一段落。',
      );
      return false;
    }
    const node = /** @type {import('../data/academy-atlas.ts').AcademySite} */ (academySite(a.node || 'gate'));
    const options = [
      a.node === 'magma' &&
        !a.bossDefeated &&
        o(
          '迎战炎蜥统领与火蜥群',
          { startTowerGuard: true },
          1,
          '进入多敌人精英战（天焚塔底岩浆战场），可使用异火莲华（F）与斗气护铠（G）',
        ),
      ...academyActions(s),
      ...academyNeighbors(a.node || 'gate').map(({ site, days, cost }) =>
        o(
          '前往' + site.name,
          {
            days,
            d: (a.fireEnergy ?? 0) >= cost ? {} : { scars: 1 },
            academyTo: site.id,
            set: update(s, {
              node: site.id,
              fireEnergy: Math.max(0, (a.fireEnergy ?? 0) - cost),
              moves: (a.moves ?? 0) + 1,
              visited: [...new Set([...(a.visited || []), site.id])],
            }),
          },
          1,
          `${days}日，${(a.fireEnergy ?? 0) >= cost ? `火能－${cost}` : '火能不足，暗伤＋1'}。抵达后可交谈或参悟`,
        ),
      ),
      (a.node === 'seal' || a.node === 'magma') &&
        a.clues >= 2 &&
        o(
          '定夺心炎去向',
          { set: update(s, { stage: 'decision' }) },
          1,
          '结束区域探索，选择加固封印、淬体炼心或携众撤离',
        ),
      o(
        '暂离内院，留待日后',
        { set: update(s, { stage: 'complete', branch: 'retreat' }) },
        1,
        '保留当前收获与情分',
      ),
    ];
    const card = qChoice(
      'academySurvey',
      node.name + ' · ' + (node.person ? '会面与探查' : '内院秘境'),
      options,
      anchor,
      node.text + '\n' + academyNotes(s),
    );
    card.scene = { type: 'academy', node: a.node || 'gate' };
    const year = s.year;
    const choice = yield card;
    anchor = choice.round;
    if (choice.f.startTowerGuard) yield* academyCombat(s, anchor);
    if (s.year !== year) yield* timeline(s, anchor);
  }
  if (s.ended || s.academy.stage !== 'decision') return false;
  const beatBoss = Boolean(s.academy.bossDefeated);
  const decision = yield qChoice(
    'academyDecision',
    '天焚塔下 · 各有所求',
    [
      o(
        '协助苏千重铸封印',
        {
          xp: beatBoss ? 55 : 30,
          d: { armor: 6, pass: 4 },
          ties: { 苏千: 25, 萧炎: 12 },
          set: update(s, { stage: 'complete', branch: 'seal', sealHeld: true }),
        },
        1,
        `防御＋6，破境＋4，苏千情分＋25，巩固封印因果（${beatBoss ? '已击败统领，额外获修为' : '未清剿兽群'}）`,
      ),
      o(
        '借心炎余烬淬体炼心',
        {
          xp: beatBoss ? 70 : 40,
          d: { rate: 8, sense: 2, ...(s.academy.wardHeat ? {} : { scars: 1 }) },
          ties: { 紫妍: 12 },
          set: update(s, { stage: 'complete', branch: 'temper', sealHeld: beatBoss }),
        },
        1,
        `修炼＋8%，感知＋2${s.academy.wardHeat ? '（心炎抗性免除暗伤）' : '（缺乏抗性，暗伤＋1）'}`,
      ),
      o(
        '护送磐门弟子稳妥撤离',
        {
          xp: 25,
          d: { ward: 1, silver: 10 },
          ties: { 萧炎: 18, 紫妍: 10 },
          set: update(s, { stage: 'complete', branch: 'retreat', panmenAlly: true }),
        },
        1,
        '免死＋1，商金＋10，强化磐门盟约',
      ),
    ],
    anchor,
    '你的决定将写入内院因果，后续塔底、丹会与古帝洞府支线均可受益。',
  );
  void decision;
  return true;
}
