import { learnt } from '../engine/stats.ts';
import { qChoice, q, o, buff } from '../engine/options.ts';
import { desertSurvey } from './desert-survey.js';

const fireName = '青莲地心火';
export function canClaimLotus(s) {
  return lotusRequirements(s).length === 0;
}
export function lotusRequirements(s) {
  const reasons = [];
  if (s.rank < 1) reasons.push('需要斗者或一阶魔兽以上');
  if (!(s.element || '').includes('火')) reasons.push('需要火属性');
  if (s.fires.length && !s.mantra) reasons.push('已有异火时需要焚诀容纳本源');
  if (s.fires.length >= 5) reasons.push('异火容量已达上限');
  if (s.fires.includes(fireName)) reasons.push('已经持有青莲地心火');
  const owner = s.hero?.owners?.[fireName];
  if (owner && owner !== '萧炎') reasons.push('本源已有其他持有者');
  return reasons;
}
export function desertChance(s, branch) {
  const d = s.desert || {};
  const relation = branch === 'snake' ? s.bonds.美杜莎 || 0 : branch === 'yan' ? s.bonds.萧炎 || 0 : 0;
  return Math.max(
    10,
    Math.min(
      95,
      28 +
        s.rank * 5 +
        (d.prepared || 0) * 10 +
        (d.clues || 0) * 7 +
        Math.floor(Math.max(0, relation) / 10) +
        (branch === 'snake' && d.pact ? 5 : 0) -
        (branch === 'self' ? 15 : 0),
    ),
  );
}
const record = (s, fields) => ({ desert: { ...s.desert, ...fields } });
const outcome = (s, branch, owner, success) => record(s, { stage: 'aftermath', branch, owner, success });

export function* desertQuest(s, parent) {
  if (s.desert || s.year !== 2 || s.fires.includes(fireName)) return;
  const news = yield qChoice(
    'desertNews',
    '石漠城 · 风沙中的消息',
    [
      o(
        '听青鳞说明地下热流',
        { set: { desert: { stage: 'prepare', clues: 1, prepared: 0, source: '青鳞' } } },
        1,
        '漠铁佣兵团保护的少女认得地底气息，她希望你不要伤害城里的蛇人',
      ),
      o(
        '核对海波东的残图',
        { set: { desert: { stage: 'prepare', clues: 1, prepared: 0, source: '海波东' } } },
        1,
        '残图指向岩浆支流，海波东提醒你，古河与蛇人族也在寻找异火',
      ),
      o(
        '只记下消息，退出争夺',
        {
          set: {
            desert: {
              stage: 'aftermath',
              branch: 'retreat',
              owner: '萧炎',
              success: true,
              clues: 0,
              prepared: 0,
            },
          },
        },
        1,
        '不领取争夺奖励。数年后仍能得知这次选择的影响',
      ),
    ],
    parent,
    '同人分支。异火牵动蛇人族迁徙与萧炎成长，夺取本源会改变后续帝路积累。',
  );
  if (s.desert.stage === 'aftermath') return;
  const shield = ['聚露凝砂法', '鸣沙震甲掌', '寒炉锻骨诀', '寸心藏焰法'].find((n) => learnt(s, n));
  const prep = yield qChoice(
    'desertPrepare',
    '入沙之前 · 准备护持',
    [
      shield &&
        o(
          '以' + shield + '护住经脉',
          { set: record(s, { prepared: 2 }) },
          1,
          '不耗物资，护持增加20个百分点',
        ),
      s.herbs >= 2 &&
        o(
          '配制避火药液',
          { d: { herbs: -2 }, set: record(s, { prepared: 2 }) },
          1,
          '消耗2灵草，护持增加20个百分点',
        ),
      s.elixirs >= 1 &&
        o(
          '留一枚灵丹护脉',
          { d: { elixirs: -1 }, set: record(s, { prepared: 3 }) },
          1,
          '消耗1灵丹，护持增加30个百分点',
        ),
      s.silver >= 12 &&
        o(
          '购买水囊与护火披风',
          { d: { silver: -12 }, set: record(s, { prepared: 2 }) },
          1,
          '消耗12商金，护持增加20个百分点',
        ),
      o('轻装前行', { set: record(s, { prepared: 0 }) }, 1, '保留物资，深处的热浪更难抵挡'),
      o(
        '放弃争夺，护送伤者出沙',
        { d: { armor: 3 }, ties: { 青鳞: 6 }, set: outcome(s, 'retreat', '萧炎', true) },
        1,
        '帮助伤者撤离，得到护身经验与青鳞情分，结束本次争夺',
      ),
    ],
    news.round,
    '准备只可选择一次，消耗立即结算。成功率在决定路线时公开，最高95%。',
  );
  if (s.desert.stage === 'aftermath') return;
  if (!(yield* desertSurvey(s, prep.round))) return;
  const self = desertChance(s, 'self'),
    yan = desertChance(s, 'yan'),
    snake = desertChance(s, 'snake');
  const choice = yield qChoice(
    'desertDecision',
    '青莲火穴 · 各有所求',
    [
      canClaimLotus(s) &&
        o(
          '自行争夺本源',
          { branch: 'self' },
          1,
          `成功${self}%。需火属性斗者及异火容量，失败受伤；成功改变萧炎机缘`,
        ),
      o('帮助萧炎护持取火', { branch: 'yan' }, 1, `成功${yan}%。帮助药尘布置护持，争取莲子与后续互助`),
      o(
        '帮助蛇人族保住火种',
        { branch: 'snake' },
        1,
        `成功${snake}%。护住撤退通道，火种归蛇人族，影响萧炎成长`,
      ),
      o(
        '将火道情报卖给古河',
        { branch: 'sell' },
        1,
        '等概率取得30商金并交出核心图，或只得12商金且不改变本源归属；萧炎与蛇人族可能因此疏远',
      ),
      o(
        '撤离火穴，救助迷途者',
        { branch: 'retreat' },
        1,
        '获得护身经验，放弃异火本源，后续收到获救者消息',
      ),
    ],
    prep.round,
    `${s.desert.source}的消息已核实。护持${s.desert.prepared}，线索${s.desert.clues}。` +
      (canClaimLotus(s)
        ? ''
        : '自行取火尚缺条件：' + lotusRequirements(s).join('，') + '。可选择协助其他人。'),
  );
  const branch = choice.f.branch;
  if (branch === 'sell' || branch === 'retreat') {
    yield q(
      'desertResolution',
      '沙海抉择 · 交代去向',
      [
        branch === 'sell'
          ? buff(
              '交出火道图，收下订金',
              { silver: 30 },
              1,
              { ties: { 萧炎: -12, 美杜莎: -12 }, set: outcome(s, branch, '古河', true) },
              '古河先占火道，火种的去向已经改变',
            )
          : buff(
              '带迷途者离开热砂',
              { armor: 6 },
              1,
              { ties: { 青鳞: 8 }, set: outcome(s, branch, '萧炎', true) },
              '伤者得到救治，你没有进入争夺',
            ),
        branch === 'sell'
          ? buff(
              '只出售外围消息',
              { silver: 12 },
              1,
              { ties: { 萧炎: -4 }, set: outcome(s, branch, '萧炎', false) },
              '核心火道仍未泄露，订金减少',
            )
          : buff(
              '替商队守住退路',
              { silver: 8 },
              1,
              { set: outcome(s, branch, '萧炎', true) },
              '商队支付酬金，你安全返回城内',
            ),
      ],
      choice.round,
      branch === 'sell'
        ? '情报交易有两种随机结果，核心消息可能未被买家采信。'
        : '救援的回报来自被你帮助的人。',
    );
    return;
  }
  const chance = desertChance(s, branch);
  const owner = branch === 'self' ? '你' : branch === 'snake' ? '美杜莎' : '萧炎';
  const success =
    branch === 'self'
      ? buff(
          '护脉完成，青莲本源入体',
          { power: 2, rate: 10 },
          chance,
          { fire: fireName, ties: { 萧炎: -8, 美杜莎: -8 }, set: outcome(s, branch, owner, true) },
          '本源只可持有一份，之后可参与焚诀与火莲成长。两方失去机缘，萧炎与美杜莎情分各－8',
        )
      : buff(
          branch === 'yan' ? '护持阵稳，萧炎取火成功' : '守住归路，蛇人族护走火种',
          { herbs: 2, exp: 16 },
          chance,
          { ties: { [branch === 'yan' ? '萧炎' : '美杜莎']: 20 }, set: outcome(s, branch, owner, true) },
          branch === 'yan' ? '受赠莲子，之后可请求一次护道' : '蛇人族记下援手，之后偿还护持之情',
        );
  yield q(
    'desertContest',
    '火穴争夺 · 护持与退路',
    [
      success,
      buff(
        '热浪冲垮护持，带伤撤回',
        { scars: 1, armor: -3 },
        100 - chance,
        { set: outcome(s, branch, '萧炎', false) },
        '失去本次争夺机会，保留人生与后续疗伤路径',
      ),
    ],
    choice.round,
    `成功${chance}%，失败${100 - chance}%。护持、线索与相关人物情分共同影响判定。`,
  );
}

export function* desertAftermath(s, parent) {
  const d = s.desert;
  if (!d || d.stage !== 'aftermath' || s.year < 3) return;
  const set = record(s, { stage: 'complete', followedAt: s.year });
  if (d.success && d.branch === 'yan') {
    yield qChoice(
      'desertAftermath',
      '故人来信 · 一颗莲子的回报',
      [
        buff('请萧炎帮忙护道', { ward: 1 }, 1, { set }, '获得一次免死护持，本次人情结清'),
        buff('请药尘指点药性', { herbs: 3 }, 1, { ties: { 药尘: 5 }, set }, '取得三份灵草与药尘情分'),
      ],
      parent,
    );
  } else if (d.success && d.branch === 'snake') {
    yield qChoice(
      'desertAftermath',
      '蛇人使者 · 沙海的承诺',
      [
        buff('接受护火灵药', { elixirs: 1 }, 1, { set }, '获得一枚灵丹，可用于后续炼化准备'),
        buff('请使者传授护身法', { armor: 10 }, 1, { ties: { 美杜莎: 5 }, set }, '获得防御与情分'),
      ],
      parent,
    );
  } else if (d.branch === 'sell') {
    yield qChoice(
      'desertAftermath',
      '旧图再现 · 情报的代价',
      [
        s.silver >= 12 &&
          buff(
            '退还部分酬金，公开旧图',
            { silver: -12 },
            1,
            { ties: { 萧炎: 8, 美杜莎: 8 }, set },
            '修复部分情分，已经发生的火种归属保持不变',
          ),
        o('承担买卖的后果', { set }, 1, '保留商金与当前人物关系'),
        buff('帮助受困商旅', { armor: 3 }, 1, { set }, '以实际救援积累护身经验，旧怨尚未化解'),
      ],
      parent,
    );
  } else {
    yield qChoice(
      'desertAftermath',
      d.branch === 'self' && d.success ? '青莲余焰 · 得失之间' : '石漠来信 · 风沙之后',
      [
        buff('整理这次经历', { pass: 3 }, 1, { set }, '参悟破境，沙漠主线完成'),
        buff('为后来者留下避险记录', { silver: 6 }, 1, { set }, '商旅支付抄录费用，沙漠主线完成'),
      ],
      parent,
    );
  }
}
