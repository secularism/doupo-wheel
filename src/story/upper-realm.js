// @ts-check
import { upperNeighbors, upperSite, upperSurveySpecs } from '../data/upper-atlas.ts';
import { o, qChoice } from '../engine/options.ts';
import { combatActions, skirmishStep, startEncounter } from '../engine/skirmish.ts';
import { timeline } from './timeline.js';

/** @typedef {import('../engine/types.ts').GameState} GameState */
/** @typedef {import('../engine/types.ts').RegionProgress} RegionProgress */
/** @typedef {import('../engine/types.ts').EventSlot} EventSlot */
/** @typedef {import('../engine/types.ts').OptionEffect} OptionEffect */
/** @typedef {import('../engine/types.ts').OptionItem} OptionItem */

/** @param {GameState} s @param {Partial<RegionProgress>} patch */
const update = (s, patch) => ({ upperRealm: { ...s.upperRealm, clues: s.upperRealm?.clues ?? 0, ...patch } });

/** @param {GameState} s */
export function upperActions(s) {
  const u = s.upperRealm;
  if (!u?.node) return [];
  /** @type {OptionItem[]} */
  const actions = [];
  for (const spec of upperSurveySpecs) {
    if (spec.node !== u.node || u.claimed?.includes(spec.key)) continue;
    if (spec.cost && (Number(s[spec.cost.resource]) || 0) < spec.cost.amount) continue;
    if (spec.minEnergy !== undefined && (u.energy ?? 0) < spec.minEnergy) continue;
    /** @type {Partial<RegionProgress>} */
    const patch = { claimed: [...(u.claimed || []), spec.key] };
    if (spec.clues) patch.clues = u.clues + spec.clues;
    if (spec.energy) patch.energy = (u.energy ?? 0) + spec.energy;
    if (spec.minEnergy) patch.energy = Math.max(0, (u.energy ?? 0) - spec.minEnergy);
    if (spec.ward) patch.ward = (u.ward ?? 0) + spec.ward;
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
export function* upperCombat(s, parent) {
  let anchor = parent;
  s.upperRealm = { ...s.upperRealm, clues: s.upperRealm?.clues ?? 0, battle: startEncounter(s, 'abyss') };
  while (s.upperRealm.battle && !s.upperRealm.battle.outcome) {
    const b = s.upperRealm.battle;
    const options = combatActions(b).map((act) =>
      o(act.label, { combatAction: act.id, set: update(s, { battle: skirmishStep(b, act.id) }) }, 1, act.description),
    );
    const card = qChoice(
      'upperCombat',
      '天邪王座 · 诛魔决战',
      options,
      anchor,
      `气血${b.hero.hp}/${b.hero.max}，斗气${b.hero.energy}/3。异火冷却${b.hero.flame ?? 0}拍，护铠冷却${b.hero.guard ?? 0}拍。\n` + b.log.join('。'),
    );
    card.scene = { type: 'combat' };
    const choice = yield card;
    anchor = choice.round;
  }
  const result = s.upperRealm.battle?.outcome || 'escaped';
  const extra = result === 'won' ? { xp: 92, d: { power: 2, armor: 4 }, merit: 20, ties: { 萧炎: 20, 秦天: 18 } } : result === 'lost' ? { d: { scars: 1, armor: -2 } } : {};
  const next = {
    ...s.upperRealm,
    clues: (s.upperRealm.clues || 0) + (result === 'won' ? 2 : 0),
    guard: result,
    bossDefeated: result === 'won' || Boolean(s.upperRealm.bossDefeated),
    battle: s.upperRealm.battle ? { ...s.upperRealm.battle, settled: true } : undefined,
  };
  yield qChoice(
    'upperCombatResult',
    result === 'won' ? '魔影溃散 · 大千清朗' : result === 'lost' ? '力竭退守 · 重整防线' : '暂避锋芒 · 留待后图',
    [o('收束战果，定夺大千防务', { ...extra, set: { upperRealm: next } }, 1, result === 'won' ? '修为＋92，战力＋2，防御＋4，诛魔点＋20，线索＋2' : '保留现有线索与灵力')],
    anchor,
  );
}

/**
 * @param {GameState} s
 * @param {number} parent
 * @returns {Generator<EventSlot, boolean, OptionItem & { round: number }>}
 */
export function* upperQuest(s, parent) {
  let anchor = parent;
  s.upperRealm = {
    stage: 'survey',
    node: 'portal',
    energy: 8 + (s.central?.soulMap ? 2 : 0),
    ward: s.beastRealm?.dragonPact ? 1 : 0,
    clues: 0,
    moves: 0,
    visited: ['portal'],
    claimed: [],
  };
  while (!s.ended && s.upperRealm.stage === 'survey') {
    const u = s.upperRealm;
    if ((u.moves ?? 0) >= 12) {
      yield qChoice('upperWindow', '域外魔潮逼近前哨', [o('撤出大千天域', { set: update(s, { stage: 'complete', branch: 'retreat' }) }, 1, '结束探索')], anchor);
      return false;
    }
    const node = /** @type {import('../data/jiama-atlas.ts').RegionSite<import('../data/upper-atlas.ts').UpperNode>} */ (
      upperSite(u.node || 'portal')
    );
    const options = [
      u.node === 'evilThrone' && !u.bossDefeated && o('迎战天魔帝影与魔将', { startRegionGuard: true }, 1, '进入天邪王座多敌人精英战'),
      ...upperActions(s),
      ...upperNeighbors(u.node || 'portal').map(({ site, days, cost }) =>
        o('前往' + site.name, {
          days,
          d: (u.energy ?? 0) >= cost ? {} : { scars: 1 },
          upperTo: site.id,
          set: update(s, { node: site.id, energy: Math.max(0, (u.energy ?? 0) - cost), moves: (u.moves ?? 0) + 1, visited: [...new Set([...(u.visited || []), site.id])] }),
        }, 1, `${days}日，${(u.energy ?? 0) >= cost ? `灵力－${cost}` : '灵力不足，暗伤＋1'}`),
      ),
      (u.node === 'evilThrone' || u.node === 'abyssRift') && u.clues >= 2 && o('定夺大千天域终章', { set: update(s, { stage: 'decision' }) }, 1, '结束天域探索'),
      o('暂离位面前线，留待日后', { set: update(s, { stage: 'complete', branch: 'retreat' }) }, 1, '保留现有收获'),
    ];
    const card = qChoice(
      'upperSurvey',
      node.name + ' · ' + (node.person ? '会面与军情' : '大千前线'),
      options,
      anchor,
      node.text + `\n目标：收集至少2条线索，赴天邪王座迎战天魔帝影。当前线索${u.clues}，灵力${u.energy ?? 0}，诛魔印${u.ward ?? 0}。`,
    );
    card.scene = { type: 'region', theme: 'upper', node: u.node || 'portal' };
    const year = s.year;
    const choice = yield card;
    anchor = choice.round;
    if (choice.f.startRegionGuard) yield* upperCombat(s, anchor);
    if (s.year !== year) yield* timeline(s, anchor);
  }
  if (s.ended || s.upperRealm.stage !== 'decision') return false;
  const beat = Boolean(s.upperRealm.bossDefeated);
  yield qChoice('upperDecision', '大千天域 · 终局抉择', [
    o('封锁魔域裂隙留名大千榜', { xp: beat ? 96 : 48, d: { ward: 1, sense: 2 }, merit: 30, ties: { 秦天: 24 }, set: update(s, { stage: 'complete', branch: 'seal', sealArray: true }) }, 1, '免死＋1，感知＋2，诛魔点＋30'),
    o('携炎帝阵印横扫魔军', { xp: beat ? 92 : 46, d: { power: 4 }, merit: 24, ties: { 萧炎: 26 }, set: update(s, { stage: 'complete', branch: 'fire', fireBanner: true }) }, 1, '战力＋4，诛魔点＋24'),
    o('凝练万古法身破境', { xp: beat ? 100 : 50, d: { armor: 10, pass: 6, rate: 6 }, set: update(s, { stage: 'complete', branch: 'avatar' }) }, 1, '防御＋10，破境＋6，修炼＋6%'),
  ], anchor);
  return true;
}
