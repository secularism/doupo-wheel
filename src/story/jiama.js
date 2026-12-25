// @ts-check
import { jiamaNeighbors, jiamaSite, jiamaSurveySpecs } from '../data/jiama-atlas.ts';
import { o, qChoice } from '../engine/options.ts';
import { combatActions, skirmishStep, startEncounter } from '../engine/skirmish.ts';
import { timeline } from './timeline.js';

/** @typedef {import('../engine/types.ts').GameState} GameState */
/** @typedef {import('../engine/types.ts').RegionProgress} RegionProgress */
/** @typedef {import('../engine/types.ts').EventSlot} EventSlot */
/** @typedef {import('../engine/types.ts').OptionEffect} OptionEffect */
/** @typedef {import('../engine/types.ts').OptionItem} OptionItem */

/** @param {GameState} s @param {Partial<RegionProgress>} patch */
const update = (s, patch) => ({ jiama: { ...s.jiama, clues: s.jiama?.clues ?? 0, ...patch } });

/** @param {GameState} s */
export function jiamaActions(s) {
  const j = s.jiama;
  if (!j?.node) return [];
  /** @type {OptionItem[]} */
  const actions = [];
  for (const spec of jiamaSurveySpecs) {
    if (spec.node !== j.node || j.claimed?.includes(spec.key)) continue;
    if (spec.cost && (Number(s[spec.cost.resource]) || 0) < spec.cost.amount) continue;
    if (spec.minSpirit !== undefined && (j.energy ?? 0) < spec.minSpirit) continue;
    /** @type {Partial<RegionProgress>} */
    const patch = { claimed: [...(j.claimed || []), spec.key] };
    if (spec.clues) patch.clues = j.clues + spec.clues;
    if (spec.spirit) patch.energy = (j.energy ?? 0) + spec.spirit;
    if (spec.minSpirit) patch.energy = Math.max(0, (j.energy ?? 0) - spec.minSpirit);
    if (spec.wardSword) patch.ward = (j.ward ?? 0) + spec.wardSword;
    if (spec.flag) patch[spec.flag] = true;
    /** @type {OptionEffect} */
    const f = { set: update(s, patch) };
    if (spec.cost) f.d = { [spec.cost.resource]: -spec.cost.amount };
    if (spec.ties) f.ties = spec.ties;
    if (spec.xp) f.xp = spec.xp;
    actions.push(o(spec.label, f, 1, spec.desc));
  }
  return actions;
}

/**
 * @param {GameState} s
 * @param {number} parent
 * @returns {Generator<EventSlot, void, OptionItem & { round: number }>}
 */
export function* jiamaCombat(s, parent) {
  let anchor = parent;
  s.jiama = { ...s.jiama, clues: s.jiama?.clues ?? 0, battle: startEncounter(s, 'cloud') };
  while (s.jiama.battle && !s.jiama.battle.outcome) {
    const b = s.jiama.battle;
    const options = combatActions(b).map((act) =>
      o(act.label, { combatAction: act.id, set: update(s, { battle: skirmishStep(b, act.id) }) }, 1, act.description),
    );
    const card = qChoice(
      'jiamaCombat',
      '云岚之巅 · 云山决战',
      options,
      anchor,
      `气血${b.hero.hp}/${b.hero.max}，斗气${b.hero.energy}/3。异火冷却${b.hero.flame ?? 0}拍，护铠冷却${b.hero.guard ?? 0}拍。\n` +
        b.log.join('。'),
    );
    card.scene = { type: 'combat' };
    const choice = yield card;
    anchor = choice.round;
  }
  const result = s.jiama.battle?.outcome || 'escaped';
  const extra =
    result === 'won'
      ? { xp: 48, d: { silver: 16, armor: 4 }, ties: { 云韵: 18, 萧炎: 12 } }
      : result === 'lost'
        ? { d: { scars: 1, armor: -2 } }
        : {};
  const next = {
    ...s.jiama,
    clues: (s.jiama.clues || 0) + (result === 'won' ? 2 : 0),
    guard: result,
    bossDefeated: result === 'won' || Boolean(s.jiama.bossDefeated),
    battle: s.jiama.battle ? { ...s.jiama.battle, settled: true } : undefined,
  };
  yield qChoice(
    'jiamaCombatResult',
    result === 'won' ? '云山败退 · 云岚平息' : result === 'lost' ? '剑阵受阻 · 暂避山道' : '退出云巅 · 保全实力',
    [
      o(
        '收剑整装，继续加玛之行',
        { ...extra, set: { jiama: next } },
        1,
        result === 'won' ? '修为＋48，商金＋16，防御＋4，线索＋2，解锁云岚终局' : '保留已有线索与灵气',
      ),
    ],
    anchor,
  );
}

/**
 * @param {GameState} s
 * @param {number} parent
 * @returns {Generator<EventSlot, boolean, OptionItem & { round: number }>}
 */
export function* jiamaQuest(s, parent) {
  let anchor = parent;
  s.jiama = {
    stage: 'survey',
    node: 'wutan',
    energy: 8 + (s.yunProof ? 2 : 0),
    ward: s.cloudSafe ? 1 : 0,
    clues: 0,
    moves: 0,
    visited: ['wutan'],
    claimed: [],
  };
  while (!s.ended && s.jiama.stage === 'survey') {
    const j = s.jiama;
    if ((j.moves ?? 0) >= 12) {
      yield qChoice(
        'jiamaWindow',
        '云岚封山已毕',
        [o('暂离圣山，静待时局', { set: update(s, { stage: 'complete', branch: 'retreat' }) }, 1, '结束本次探索')],
        anchor,
      );
      return false;
    }
    const node = /** @type {import('../data/jiama-atlas.ts').RegionSite<import('../data/jiama-atlas.ts').JiamaNode>} */ (
      jiamaSite(j.node || 'wutan')
    );
    const options = [
      j.node === 'summit' &&
        !j.bossDefeated &&
        o('迎战云山与护宗执事', { startRegionGuard: true }, 1, '进入云海剑阵多敌人精英战'),
      ...jiamaActions(s),
      ...jiamaNeighbors(j.node || 'wutan').map(({ site, days, cost }) =>
        o(
          '前往' + site.name,
          {
            days,
            d: (j.energy ?? 0) >= cost ? {} : { scars: 1 },
            jiamaTo: site.id,
            set: update(s, {
              node: site.id,
              energy: Math.max(0, (j.energy ?? 0) - cost),
              moves: (j.moves ?? 0) + 1,
              visited: [...new Set([...(j.visited || []), site.id])],
            }),
          },
          1,
          `${days}日，${(j.energy ?? 0) >= cost ? `灵气－${cost}` : '灵气不足，暗伤＋1'}`,
        ),
      ),
      (j.node === 'summit' || j.node === 'scripture') &&
        j.clues >= 2 &&
        o('定夺云岚归宿', { set: update(s, { stage: 'decision' }) }, 1, '结束加玛探索并作出终局抉择'),
      o('暂离圣山，留待日后', { set: update(s, { stage: 'complete', branch: 'retreat' }) }, 1, '保留现有收获'),
    ];
    const card = qChoice(
      'jiamaSurvey',
      node.name + ' · ' + (node.person ? '会面与探查' : '加玛秘境'),
      options,
      anchor,
      node.text + `\n目标：收集至少2条线索，登云岚之巅迎战云山，再定夺归宿。当前线索${j.clues}，灵气${j.energy ?? 0}，剑意${j.ward ?? 0}。`,
    );
    card.scene = { type: 'region', theme: 'jiama', node: j.node || 'wutan' };
    const year = s.year;
    const choice = yield card;
    anchor = choice.round;
    if (choice.f.startRegionGuard) yield* jiamaCombat(s, anchor);
    if (s.year !== year) yield* timeline(s, anchor);
  }
  if (s.ended || s.jiama.stage !== 'decision') return false;
  const beat = Boolean(s.jiama.bossDefeated);
  yield qChoice(
    'jiamaDecision',
    '云岚圣山 · 尘埃落定',
    [
      o(
        '辅佐云韵重整云岚',
        { xp: beat ? 60 : 32, d: { pass: 5, armor: 5 }, ties: { 云韵: 25 }, set: update(s, { stage: 'complete', branch: 'reform', yunAlly: true }) },
        1,
        '破境＋5，防御＋5，云韵情分＋25，写入云岚因果',
      ),
      o(
        '护佑萧家威震加玛',
        { xp: beat ? 55 : 30, d: { power: 2, silver: 15 }, ties: { 萧炎: 20 }, set: update(s, { stage: 'complete', branch: 'guard', xiaoGuard: true }) },
        1,
        '战力＋2，商金＋15，萧炎情分＋20',
      ),
      o(
        '闭关参悟风之极陨杀',
        { xp: beat ? 72 : 40, d: { sense: 2, rate: 6 }, set: update(s, { stage: 'complete', branch: 'sword' }) },
        1,
        '感知＋2，修炼＋6%',
      ),
    ],
    anchor,
  );
  return true;
}
