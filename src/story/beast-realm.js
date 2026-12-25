// @ts-check
import { beastNeighbors, beastSite, beastSurveySpecs } from '../data/beast-atlas.ts';
import { o, qChoice } from '../engine/options.ts';
import { combatActions, skirmishStep, startEncounter } from '../engine/skirmish.ts';
import { timeline } from './timeline.js';

/** @typedef {import('../engine/types.ts').GameState} GameState */
/** @typedef {import('../engine/types.ts').RegionProgress} RegionProgress */
/** @typedef {import('../engine/types.ts').EventSlot} EventSlot */
/** @typedef {import('../engine/types.ts').OptionEffect} OptionEffect */
/** @typedef {import('../engine/types.ts').OptionItem} OptionItem */

/** @param {GameState} s @param {Partial<RegionProgress>} patch */
const update = (s, patch) => ({ beastRealm: { ...s.beastRealm, clues: s.beastRealm?.clues ?? 0, ...patch } });

/** @param {GameState} s */
export function beastActions(s) {
  const b = s.beastRealm;
  if (!b?.node) return [];
  /** @type {OptionItem[]} */
  const actions = [];
  for (const spec of beastSurveySpecs) {
    if (spec.node !== b.node || b.claimed?.includes(spec.key)) continue;
    if (spec.cost && (Number(s[spec.cost.resource]) || 0) < spec.cost.amount) continue;
    if (spec.minEnergy !== undefined && (b.energy ?? 0) < spec.minEnergy) continue;
    /** @type {Partial<RegionProgress>} */
    const patch = { claimed: [...(b.claimed || []), spec.key] };
    if (spec.clues) patch.clues = b.clues + spec.clues;
    if (spec.energy) patch.energy = (b.energy ?? 0) + spec.energy;
    if (spec.minEnergy) patch.energy = Math.max(0, (b.energy ?? 0) - spec.minEnergy);
    if (spec.ward) patch.ward = (b.ward ?? 0) + spec.ward;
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
export function* beastCombat(s, parent) {
  let anchor = parent;
  s.beastRealm = { ...s.beastRealm, clues: s.beastRealm?.clues ?? 0, battle: startEncounter(s, 'ruins') };
  while (s.beastRealm.battle && !s.beastRealm.battle.outcome) {
    const b = s.beastRealm.battle;
    const options = combatActions(b).map((act) =>
      o(act.label, { combatAction: act.id, set: update(s, { battle: skirmishStep(b, act.id) }) }, 1, act.description),
    );
    const card = qChoice(
      'beastCombat',
      '造化圣殿 · 龙凰争锋',
      options,
      anchor,
      `气血${b.hero.hp}/${b.hero.max}，斗气${b.hero.energy}/3。异火冷却${b.hero.flame ?? 0}拍，护铠冷却${b.hero.guard ?? 0}拍。\n` + b.log.join('。'),
    );
    card.scene = { type: 'combat' };
    const choice = yield card;
    anchor = choice.round;
  }
  const result = s.beastRealm.battle?.outcome || 'escaped';
  const extra = result === 'won' ? { xp: 64, d: { herbs: 3, power: 1 }, ties: { 紫妍: 20 } } : result === 'lost' ? { d: { scars: 1, armor: -2 } } : {};
  const next = {
    ...s.beastRealm,
    clues: (s.beastRealm.clues || 0) + (result === 'won' ? 2 : 0),
    guard: result,
    bossDefeated: result === 'won' || Boolean(s.beastRealm.bossDefeated),
    battle: s.beastRealm.battle ? { ...s.beastRealm.battle, settled: true } : undefined,
  };
  yield qChoice(
    'beastCombatResult',
    result === 'won' ? '圣殿易主 · 妖凰退走' : result === 'lost' ? '负伤退守 · 留待再战' : '避开古兽 · 保全精气',
    [o('清点古宝，继续兽域之行', { ...extra, set: { beastRealm: next } }, 1, result === 'won' ? '修为＋64，灵草＋3，战力＋1，线索＋2' : '保留现有线索与威压')],
    anchor,
  );
}

/**
 * @param {GameState} s
 * @param {number} parent
 * @returns {Generator<EventSlot, boolean, OptionItem & { round: number }>}
 */
export function* beastQuest(s, parent) {
  let anchor = parent;
  s.beastRealm = {
    stage: 'survey',
    node: 'border',
    energy: 8 + (s.dragonFavor ? 2 : 0),
    ward: s.academy?.panmenAlly ? 1 : 0,
    clues: 0,
    moves: 0,
    visited: ['border'],
    claimed: [],
  };
  while (!s.ended && s.beastRealm.stage === 'survey') {
    const b = s.beastRealm;
    if ((b.moves ?? 0) >= 12) {
      yield qChoice('beastWindow', '遗迹空间开始坍缩', [o('退出兽域遗迹', { set: update(s, { stage: 'complete', branch: 'retreat' }) }, 1, '结束探索')], anchor);
      return false;
    }
    const node = /** @type {import('../data/jiama-atlas.ts').RegionSite<import('../data/beast-atlas.ts').BeastNode>} */ (
      beastSite(b.node || 'border')
    );
    const options = [
      b.node === 'sanctum' && !b.bossDefeated && o('迎战妖凰圣子与古兽', { startRegionGuard: true }, 1, '进入造化圣殿多敌人精英战'),
      ...beastActions(s),
      ...beastNeighbors(b.node || 'border').map(({ site, days, cost }) =>
        o('前往' + site.name, {
          days,
          d: (b.energy ?? 0) >= cost ? {} : { scars: 1 },
          beastTo: site.id,
          set: update(s, { node: site.id, energy: Math.max(0, (b.energy ?? 0) - cost), moves: (b.moves ?? 0) + 1, visited: [...new Set([...(b.visited || []), site.id])] }),
        }, 1, `${days}日，${(b.energy ?? 0) >= cost ? `威压－${cost}` : '威压不足，暗伤＋1'}`),
      ),
      (b.node === 'sanctum' || b.node === 'altar') && b.clues >= 2 && o('定夺圣殿造化', { set: update(s, { stage: 'decision' }) }, 1, '结束遗迹探索'),
      o('暂离遗迹，留待日后', { set: update(s, { stage: 'complete', branch: 'retreat' }) }, 1, '保留现有收获'),
    ];
    const card = qChoice(
      'beastSurvey',
      node.name + ' · ' + (node.person ? '会面与探查' : '兽域秘境'),
      options,
      anchor,
      node.text + `\n目标：收集至少2条线索，赴造化圣殿迎战妖凰圣子。当前线索${b.clues}，威压${b.energy ?? 0}，护持${b.ward ?? 0}。`,
    );
    card.scene = { type: 'region', theme: 'beast', node: b.node || 'border' };
    const year = s.year;
    const choice = yield card;
    anchor = choice.round;
    if (choice.f.startRegionGuard) yield* beastCombat(s, anchor);
    if (s.year !== year) yield* timeline(s, anchor);
  }
  if (s.ended || s.beastRealm.stage !== 'decision') return false;
  const beat = Boolean(s.beastRealm.bossDefeated);
  yield qChoice('beastDecision', '龙凰遗迹 · 造化归属', [
    o('护紫妍夺取龙凰本源果', { xp: beat ? 72 : 38, d: { ward: 1, pass: 5 }, ties: { 紫妍: 28 }, set: update(s, { stage: 'complete', branch: 'fruit', dragonPact: true }) }, 1, '免死＋1，破境＋5，强化古龙盟约'),
    o('参悟大天造化掌', { xp: beat ? 68 : 36, d: { power: 3 }, set: update(s, { stage: 'complete', branch: 'palm', palmInsight: true }) }, 1, '战力＋3'),
    o('炼化天魔骨魄淬体', { xp: beat ? 76 : 42, d: { armor: 8, rate: 6 }, set: update(s, { stage: 'complete', branch: 'bone' }) }, 1, '防御＋8，修炼＋6%'),
  ], anchor);
  return true;
}
