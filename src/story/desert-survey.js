import { qChoice, o } from '../engine/options.js';
import { desertSite, desertNeighbors } from '../data/desert-atlas.js';
import { timeline } from './timeline.js';
import { desertCombat } from './desert-combat.js';

const update = (s, patch) => ({ desert: { ...s.desert, ...patch } });
const used = (s, action, patch = {}) =>
  update(s, { claimed: [...(s.desert.claimed || []), action], ...patch });
export function surveyActions(s) {
  const d = s.desert,
    actions = [];
  const add = (key, label, f, desc, patch = {}) => {
    if (!d.claimed?.includes(key)) actions.push(o(label, { ...f, set: used(s, key, patch) }, 1, desc));
  };
  if (d.node === 'town')
    add(
      'promise',
      '与青鳞约定保留撤离通路',
      { ties: { 青鳞: 8 } },
      '听取地下气流的方向，线索＋1，记下保护平民的承诺',
      { clues: d.clues + 1, promise: true },
    );
  if (d.node === 'market')
    add(
      'map',
      '请海波东校对古图',
      { ties: { 海波东: 5 } },
      '核对一处变更的水路，线索＋1。老人提醒你先寻找出口',
      { clues: d.clues + 1 },
    );
  if (d.node === 'ruins')
    add('well', '调查古井水痕', {}, '辨明岩层走向，线索＋1，取得可供回看的一条调查记录', {
      clues: d.clues + 1,
    });
  if (d.node === 'caravan' && s.silver >= 6)
    add('supplies', '购买备用清水', { d: { silver: -6 } }, '消耗6商金，饮水＋4。每次行走消耗1份饮水', {
      water: d.water + 4,
    });
  if (d.node === 'caravan')
    add(
      'convoy',
      '护送落单行商进入营地',
      { d: { silver: 4 } },
      '取得4商金，确认古河一行人的行踪，线索＋1',
      { clues: d.clues + 1 },
    );
  if (d.node === 'oasis')
    add('spring', '补满清水，辨认两族足迹', {}, '饮水＋5，线索＋1。泉边旧伤痕说明这条路也用于撤离', {
      water: d.water + 5,
      clues: d.clues + 1,
    });
  if (d.node === 'outpost')
    add(
      'pact',
      '向哨兵承诺不封锁平民退路',
      { ties: { 美杜莎: 8 } },
      '蛇人向导指出旧入口，线索＋1，蛇人族路线成功率额外＋5个百分点',
      { clues: d.clues + 1, pact: true },
    );
  if (d.node === 'gorge')
    add('wind', '循峡风辨认回路', {}, '线索＋2；护持不足时留下1层暗伤。行动前可在祭坛使用药物', {
      clues: d.clues + 2,
    });
  // 风口的代价与后面的预览由同一份效果结算。
  if (d.node === 'gorge' && d.prepared < 2) {
    const item = actions.find((a) => a.label === '循峡风辨认回路');
    if (item) item.f.d = { scars: 1 };
  }
  if (d.node === 'lava' && d.prepared >= 2)
    add('lava', '观察岩浆排热方向', { xp: 12 }, '线索＋2，修为＋12。需要至少2点护持', {
      clues: d.clues + 2,
    });
  if (d.node === 'shrine' && s.herbs >= 1)
    add(
      'medicine',
      '用灵草重新调配护脉药液',
      { d: { herbs: -1, ...(s.scars > 0 ? { scars: -1 } : {}) } },
      '消耗1灵草，护持＋1，有暗伤时消去1层。与初始准备可以叠加',
      { prepared: d.prepared + 1 },
    );
  if (d.node === 'shrine' && s.elixirs >= 1)
    add(
      'pill',
      '服用灵丹稳定经脉',
      { d: { elixirs: -1, ...(s.scars > 0 ? { scars: -1 } : {}) } },
      '消耗1灵丹，护持＋2，有暗伤时消去1层',
      { prepared: d.prepared + 2 },
    );
  return actions;
}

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
    const d = s.desert;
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
    const node = desertSite(d.node);
    const options = [
      d.node === 'gorge' &&
        !d.guard &&
        o(
          '清除峡口赤砂蝎，保护撤离通道',
          { startGuard: true },
          1,
          '进入可操作遭遇战，移动、攻击、冲击与闪避逐拍结算。胜利得修为20、灵草2、线索1；败退留暗伤1、防御－2，可从西侧无损退出',
        ),
      ...surveyActions(s),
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
      node.text + '\n' + surveyNotes(s),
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
