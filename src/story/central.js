// @ts-check
import { centralNeighbors, centralSite, centralSurveySpecs } from '../data/central-atlas.ts';
import { o, qChoice } from '../engine/options.ts';
import { combatActions, skirmishStep, startEncounter } from '../engine/skirmish.ts';
import { timeline } from './timeline.js';

/** @typedef {import('../engine/types.ts').GameState} GameState */
/** @typedef {import('../engine/types.ts').RegionProgress} RegionProgress */
/** @typedef {import('../engine/types.ts').EventSlot} EventSlot */
/** @typedef {import('../engine/types.ts').OptionEffect} OptionEffect */
/** @typedef {import('../engine/types.ts').OptionItem} OptionItem */

/** @param {GameState} s @param {Partial<RegionProgress>} patch */
const update = (s, patch) => ({ central: { ...s.central, clues: s.central?.clues ?? 0, ...patch } });

/** @param {GameState} s */
export function centralActions(s) {
  const c = s.central;
  if (!c?.node) return [];
  /** @type {OptionItem[]} */
  const actions = [];
  for (const spec of centralSurveySpecs) {
    if (spec.node !== c.node || c.claimed?.includes(spec.key)) continue;
    if (spec.cost && (Number(s[spec.cost.resource]) || 0) < spec.cost.amount) continue;
    if (spec.minEnergy !== undefined && (c.energy ?? 0) < spec.minEnergy) continue;
    /** @type {Partial<RegionProgress>} */
    const patch = { claimed: [...(c.claimed || []), spec.key] };
    if (spec.clues) patch.clues = c.clues + spec.clues;
    if (spec.energy) patch.energy = (c.energy ?? 0) + spec.energy;
    if (spec.minEnergy) patch.energy = Math.max(0, (c.energy ?? 0) - spec.minEnergy);
    if (spec.ward) patch.ward = (c.ward ?? 0) + spec.ward;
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
export function* centralCombat(s, parent) {
  let anchor = parent;
  s.central = { ...s.central, clues: s.central?.clues ?? 0, battle: startEncounter(s, 'starfield') };
  while (s.central.battle && !s.central.battle.outcome) {
    const b = s.central.battle;
    const options = combatActions(b).map((act) =>
      o(act.label, { combatAction: act.id, set: update(s, { battle: skirmishStep(b, act.id) }) }, 1, act.description),
    );
    const card = qChoice(
      'centralCombat',
      '三千星域 · 星域伏魔',
      options,
      anchor,
      `气血${b.hero.hp}/${b.hero.max}，斗气${b.hero.energy}/3。异火冷却${b.hero.flame ?? 0}拍，护铠冷却${b.hero.guard ?? 0}拍。\n` + b.log.join('。'),
    );
    card.scene = { type: 'combat' };
    const choice = yield card;
    anchor = choice.round;
  }
  const result = s.central.battle?.outcome || 'escaped';
  const extra = result === 'won' ? { xp: 76, d: { sense: 1, power: 1 }, ties: { 叶欣蓝: 15, 风尊者: 15 } } : result === 'lost' ? { d: { scars: 1, armor: -2 } } : {};
  const next = {
    ...s.central,
    clues: (s.central.clues || 0) + (result === 'won' ? 2 : 0),
    guard: result,
    bossDefeated: result === 'won' || Boolean(s.central.bossDefeated),
    battle: s.central.battle ? { ...s.central.battle, settled: true } : undefined,
  };
  yield qChoice(
    'centralCombatResult',
    result === 'won' ? '魂锁尽断 · 星域归位' : result === 'lost' ? '灵魂受创 · 暂避锋芒' : '借星遁走 · 另寻良机',
    [o('收敛星火，定夺丹塔后事', { ...extra, set: { central: next } }, 1, result === 'won' ? '修为＋76，感知＋1，战力＋1，线索＋2' : '保留现有线索与魂力')],
    anchor,
  );
}

/**
 * @param {GameState} s
 * @param {number} parent
 * @returns {Generator<EventSlot, boolean, OptionItem & { round: number }>}
 */
export function* centralQuest(s, parent) {
  let anchor = parent;
  s.central = {
    stage: 'survey',
    node: 'outerCity',
    energy: 8 + (s.academy?.panmenAlly ? 2 : 0),
    ward: s.desert?.owner === '你' ? 1 : 0,
    clues: 0,
    moves: 0,
    visited: ['outerCity'],
    claimed: [],
  };
  while (!s.ended && s.central.stage === 'survey') {
    const c = s.central;
    if ((c.moves ?? 0) >= 12) {
      yield qChoice('centralWindow', '丹会星域封禁闭拢', [o('退出丹塔星域', { set: update(s, { stage: 'complete', branch: 'retreat' }) }, 1, '结束探索')], anchor);
      return false;
    }
    const node = /** @type {import('../data/jiama-atlas.ts').RegionSite<import('../data/central-atlas.ts').CentralNode>} */ (
      centralSite(c.node || 'outerCity')
    );
    const options = [
      c.node === 'starDomain' && !c.bossDefeated && o('迎战慕骨老人与魂殿护法', { startRegionGuard: true }, 1, '进入三千星域多敌人精英战'),
      ...centralActions(s),
      ...centralNeighbors(c.node || 'outerCity').map(({ site, days, cost }) =>
        o('前往' + site.name, {
          days,
          d: (c.energy ?? 0) >= cost ? {} : { scars: 1 },
          centralTo: site.id,
          set: update(s, { node: site.id, energy: Math.max(0, (c.energy ?? 0) - cost), moves: (c.moves ?? 0) + 1, visited: [...new Set([...(c.visited || []), site.id])] }),
        }, 1, `${days}日，${(c.energy ?? 0) >= cost ? `魂力－${cost}` : '魂力不足，暗伤＋1'}`),
      ),
      (c.node === 'starDomain' || c.node === 'soulPost') && c.clues >= 2 && o('定夺丹塔星域归宿', { set: update(s, { stage: 'decision' }) }, 1, '结束星域探索'),
      o('暂离中州星域，留待日后', { set: update(s, { stage: 'complete', branch: 'retreat' }) }, 1, '保留现有收获'),
    ];
    const card = qChoice(
      'centralSurvey',
      node.name + ' · ' + (node.person ? '会面与探查' : '丹塔秘境'),
      options,
      anchor,
      node.text + `\n目标：收集至少2条线索，赴三千星域迎战慕骨老人。当前线索${c.clues}，魂力${c.energy ?? 0}，控火${c.ward ?? 0}。`,
    );
    card.scene = { type: 'region', theme: 'central', node: c.node || 'outerCity' };
    const year = s.year;
    const choice = yield card;
    anchor = choice.round;
    if (choice.f.startRegionGuard) yield* centralCombat(s, anchor);
    if (s.year !== year) yield* timeline(s, anchor);
  }
  if (s.ended || s.central.stage !== 'decision') return false;
  const beat = Boolean(s.central.bossDefeated);
  yield qChoice('centralDecision', '丹塔星域 · 终局定夺', [
    o('镇压三千焱炎火', { xp: beat ? 84 : 44, d: { power: 3, rate: 5 }, set: update(s, { stage: 'complete', branch: 'flame', soulMap: true }) }, 1, '战力＋3，修炼＋5%'),
    o('拔除魂殿暗桩保叶家', { xp: beat ? 78 : 40, d: { silver: 30, ward: 1 }, ties: { 叶欣蓝: 26, 风尊者: 14 }, set: update(s, { stage: 'complete', branch: 'yeClan', yeAlly: true }) }, 1, '商金＋30，免死＋1，巩固叶家同盟'),
    o('借星辰之力淬炼灵魂', { xp: beat ? 80 : 42, d: { sense: 3, pass: 5 }, set: update(s, { stage: 'complete', branch: 'soul' }) }, 1, '感知＋3，破境＋5'),
  ], anchor);
  return true;
}
