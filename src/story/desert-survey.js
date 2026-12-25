// @ts-check
import { qChoice, o } from '../engine/options.ts';
import { desertSurveySpecs, desertSite, desertNeighbors } from '../data/desert-atlas.ts';
import { timeline } from './timeline.js';
import { desertCombat } from './desert-combat.js';

/**
 * @import { GameState, DesertState, OptionEffect, EventSlot, OptionItem } from '../engine/types.ts'
 * @typedef {GameState & { desert: DesertState, herbs: number, elixirs: number }} PreparedState
 * @typedef {PreparedState & { desert: Required<Pick<DesertState, 'node' | 'water' | 'moves' | 'visited'>> }} SurveyState
 */

/** @param {PreparedState} s @param {Partial<DesertState>} patch */
const update = (s, patch) => ({ desert: { ...s.desert, ...patch } });
/** @param {PreparedState} s @param {string} action @param {Partial<DesertState>} patch */
const used = (s, action, patch = {}) =>
  update(s, { claimed: [...(s.desert.claimed || []), action], ...patch });
/** @param {SurveyState} s */
export function surveyActions(s) {
  const d = s.desert,
    actions = [];
  for (const spec of desertSurveySpecs) {
    const { key, node, label, desc, cost } = spec;
    if (node !== d.node || d.claimed?.includes(key)) continue;
    if (cost && !(s[cost.resource] >= cost.amount)) continue;
    if (spec.minPrepared && !(d.prepared >= spec.minPrepared)) continue;

    /** @type {Partial<DesertState>} */
    const patch = {};
    if (spec.water) patch.water = d.water + spec.water;
    if (spec.clues) patch.clues = d.clues + spec.clues;
    if (spec.prepared) patch.prepared = d.prepared + spec.prepared;
    if (spec.flag) patch[spec.flag] = true;

    /** @type {OptionEffect} */
    const f = {};
    if (spec.ties) f.ties = { ...spec.ties };
    if (spec.xp) f.xp = spec.xp;
    if (spec.silver) f.d = { silver: spec.silver };
    if (cost) f.d = { [cost.resource]: -cost.amount };
    if (f.d && spec.heal && s.scars > 0) f.d.scars = -spec.heal;
    f.set = used(s, key, patch);
    if (spec.scarBelow !== undefined && d.prepared < spec.scarBelow) f.d = { scars: 1 };
    actions.push(o(label, f, 1, desc));
  }
  return actions;
}

/** @param {SurveyState} s */
export function surveyNotes(s) {
  const d = s.desert;
  const notes = [
    `目标：调查至少2条线索，从旧祭坛进入青莲火穴，再选择立场。当前${d.clues}条线索，护持${d.prepared}，饮水${d.water}。`,
    '清水耗尽仍可行走，每段路会增加1层暗伤。可在绿洲补水或向商旅购买。探索最多14段路，避免错过火穴争夺。',
  ];
  if (d.node === 'lava' && d.prepared < 2)
    notes.push('岩浆近察需要护持2点，当前不足，可先去旧祭坛用药或返回调查其他地点。');
  if (d.node === 'shrine' && !s.herbs && !s.elixirs)
    notes.push('没有灵草或灵丹，无法在祭坛加强护持，可以保留当前准备进入争夺或撤离。');
  if (d.node === 'cave' && d.clues < 2) notes.push('线索不足2条，火道出口尚未查明，暂不能开始争夺。');
  return notes.join('\n');
}

/**
 * @param {PreparedState} s
 * @param {number} parent
 * @returns {Generator<EventSlot, boolean, OptionItem & { round: number }>}
 */
export function* desertSurvey(s, parent) {
  let anchor = parent;
  s.desert = {
    ...s.desert,
    stage: 'survey',
    node: 'town',
    water: 6,
    moves: 0,
    visited: ['town'],
    claimed: [],
  };
  while (!s.ended && s.desert.stage === 'survey') {
    const current = /** @type {SurveyState} */ (s);
    const d = current.desert;
    if (s.year !== 2 || d.moves >= 14) {
      yield qChoice(
        'desertWindow',
        '沙海风向已变',
        [
          o(
            '护送同伴撤离，结束这次寻火',
            {
              set: update(s, {
                stage: 'aftermath',
                branch: 'retreat',
                owner: '萧炎',
                success: false,
                expired: true,
              }),
            },
            1,
            '探索时间已到，未参与本源争夺。保留调查记录，后续仍会收到消息',
          ),
          o(
            '留下地图，独自退出争夺',
            {
              set: update(s, {
                stage: 'aftermath',
                branch: 'retreat',
                owner: '萧炎',
                success: false,
                expired: true,
              }),
            },
            1,
            '不领取争夺奖励，返回原有人生流程',
          ),
        ],
        anchor,
        '火穴争夺有时间窗口。跨年先处理当年的剧情，不能无限补给或反复探查来刷取收益。',
      );
      return false;
    }
    const node = /** @type {import('../engine/types.ts').DesertSite} */ (desertSite(d.node));
    const options = [
      d.node === 'gorge' &&
        !d.guard &&
        o(
          '清除峡口赤砂蝎，保护撤离通道',
          { startGuard: true },
          1,
          '进入可操作遭遇战，移动、攻击、冲击与闪避逐拍结算。胜利得修为20、灵草2、线索1；败退留暗伤1、防御－2，可从西侧无损退出',
        ),
      ...surveyActions(current),
      ...desertNeighbors(d.node).map(({ site, days }) =>
        o(
          '行走至' + site.name,
          {
            days,
            d: d.water > 0 ? {} : { scars: 1 },
            desertTo: site.id,
            set: update(s, {
              node: site.id,
              water: Math.max(0, d.water - 1),
              moves: d.moves + 1,
              visited: [...new Set([...d.visited, site.id])],
            }),
          },
          1,
          `${days}日，${d.water > 0 ? '饮水－1' : '饮水不足，暗伤＋1'}。抵达后调查或对话，不自动获取奖励`,
        ),
      ),
      d.node === 'cave' &&
        d.clues >= 2 &&
        o(
          '确认退路，进入火穴抉择',
          { set: update(s, { stage: 'decision' }) },
          1,
          '结束区域调查，按当前护持和线索计算争夺机会',
        ),
      o(
        '放弃本源，沿已知退路撤离',
        { set: update(s, { stage: 'aftermath', branch: 'retreat', owner: '萧炎', success: true }) },
        1,
        '保留已经取得的调查记录，放弃本次本源争夺',
      ),
    ];
    const card = qChoice(
      'desertSurvey',
      node.name + ' · ' + (node.person ? '会面与调查' : '实地调查'),
      options,
      anchor,
      node.text + '\n' + surveyNotes(current),
    );
    card.scene = { type: 'desert', node: d.node };
    const year = s.year;
    const choice = yield card;
    anchor = choice.round;
    if (choice.f.startGuard) yield* desertCombat(s, anchor);
    if (s.year !== year) yield* timeline(s, anchor);
  }
  return !s.ended && s.desert.stage === 'decision';
}
