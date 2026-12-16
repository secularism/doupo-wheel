import { q, qChoice, buff, o } from '../engine/options.js';
import { B, flag, clamp } from '../engine/stats.js';
import { finish } from './milestones.js';
// 结算死亡前保留一个明确的场景边界，保留原来的死亡原因。
export function* soulReturn(s, parent) {
  const cause = s.fallen;
  const choice = yield qChoice(
    'soulChoice',
    '残魂未散',
    [
      finish('归入轮回', 1, cause + '，魂归天地'),
      o('藏入古戒', { next: 'teach' }, 1, '把希望寄托在拾戒的少年身上'),
      o('投奔故友', { next: 'friend' }, 1, '故友越多，重塑肉身越有把握'),
    ],
    parent,
    cause + '。此生只有一次重塑机会。',
  );
  if (s.ended) return;
  const teach = choice.f.next === 'teach';
  if (teach) {
    yield qChoice(
      'mentor',
      '拾戒之人',
      [
        buff('倾囊相授', { sense: 1 }, 1, {
          set: { protege: s.protege || '拾戒少年', successor: true, pupil: (s.pupil || 0) + 2 },
        }),
        finish('守护少年一生', 1, '戒中师父，薪火相传'),
      ],
      choice.round,
    );
    if (s.ended) return;
  }
  const chance = clamp(
    35 +
      8 * s.soul +
      5 * s.pill +
      7 * (teach ? s.pupil || 0 : Object.values(s.bonds).filter((v) => v >= 30).length),
    35,
    95,
  );
  yield q(
    'rebuild',
    '重塑肉身',
    [
      buff('丹成，重返人间', { scars: 1, armor: -8 }, chance, { set: { reborn: true, fallen: '' } }),
      finish('灵魂耗尽', 100 - chance, '重塑未成，传承留世'),
    ],
    choice.round,
    '生骨融血 · 成功率 ' + chance + '%',
  );
}
import { explore } from './explore.js';
export function* camp(s, parent) {
  const cards = [
    buff('静修一夜', { rate: 3 }),
    buff('为行商护航', { silver: 15 }),
    buff('采集灵草', { herbs: 2 }),
  ];
  if (s.herbs && s.pill)
    cards.push(
      o('开炉炼丹', { next: 'brew', d: { herbs: -1 } }, 1, '消耗一份灵草，丹术、异火和灵魂影响成功率'),
    );
  if (s.silver >= 15)
    cards.push(
      buff(
        s.protege ? '传授弟子斗技' : '开门收徒',
        { silver: -15 },
        1,
        { set: { protege: s.protege || '山村少年', successor: true, pupil: (s.pupil || 0) + 1 } },
        '弟子成长一级，三阶后可协助护法',
      ),
    );
  if (s.protege && s.pupil >= 3)
    cards.push(buff('弟子护法', { ward: 1 }, 1, { set: { pupil: s.pupil - 2 } }, '消耗两级弟子历练'));
  if (s.silver >= 20)
    cards.push(
      buff(
        s.sect ? '增建藏经楼' : '创立山门',
        { silver: -20, pass: 2 },
        1,
        { set: { sect: (s.sect || 0) + 1 }, renown: 1 },
        '门派每级在下次休整前收入 5 商金',
      ),
    );
  if (s.elixirs) cards.push(buff('服用灵丹', { elixirs: -1, pass: 5 }));
  if (s.elixirs) cards.push(buff('拍卖灵丹', { elixirs: -1, silver: 32 }));
  if (s.elixirs && s.protege)
    cards.push(
      buff('赐丹门下', { elixirs: -1 }, 1, { set: { pupil: (s.pupil || 0) + 2 } }, '弟子成长两级'),
    );
  if (!B(s) && !s.pill && s.element?.includes('火') && s.herbs >= 2)
    cards.push(buff('以草木之气启蒙丹术', { herbs: -2, pill: 1 }));
  cards.push(o('展开山河图', { next: 'explore' }, 1, '游历五处地点，发现机缘与旧识'));
  if (s.oldSect?.verdict === '同盟' && !s.oldSect.aid)
    cards.push(
      buff(
        '请旧门护道',
        { ward: 1 },
        1,
        { set: { oldSect: { ...s.oldSect, aid: true } } },
        '同盟仅可驰援一次',
      ),
    );
  if (s.oldSect?.verdict === '决裂' && s.silver >= 20)
    cards.push(
      buff(
        '送还旧门欠款',
        { silver: -20 },
        1,
        {
          set: {
            oldSect: {
              ...s.oldSect,
              trust: 0,
              verdict: '独立',
              log: [...s.oldSect.log, '送回欠款，两门各自立派'],
            },
          },
        },
        '化解旧怨，下一世不再背负敌意',
      ),
    );
  const turn = yield qChoice(
    'camp',
    '山野休整',
    cards,
    parent,
    `商金 ${s.silver}　灵草 ${s.herbs}　灵丹 ${s.elixirs}　山门 ${s.sect} 阶　弟子 ${s.pupil} 阶`,
  );
  if (turn.f.next === 'explore') return yield* explore(s, turn.round);
  if (turn.f.next !== 'brew') return;
  yield* brew(s, turn.round);
}
export function* brew(s, parent) {
  const chance = clamp(45 + s.pill * 5 + s.soul * 4 + s.fires.length * 3, 45, 96);
  yield q(
    'craft',
    '开炉 · 灵丹',
    [
      buff('一炉双丹', { elixirs: 2 }, 10),
      buff('炼成灵丹', { elixirs: 1 }, chance - 10),
      buff('凝丹失手，领悟药理', { sense: 1 }, 100 - chance),
    ],
    parent,
    '成丹率 ' + chance + '%，下一次休整时可服用、出售或赐给弟子。',
  );
}
