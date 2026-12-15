import { art } from './treasure.js';
import { evolution, beastMilestone, special } from './beasts.js';
import { ordeal } from './trials.js';
import { peak, trialChance, explainOdds } from './../engine/odds.js';
import { upperStory } from './upper.js';
import { finish, parting, elite } from './milestones.js';
import { q, buff, o, qChoice, die, xp } from './../engine/options.js';
import { imperialWar, ancientReturn } from './war.js';
import { H, B, flag, need, yearsLeft, cn, L, large, capRank } from './../engine/stats.js';
import { bonded } from './lineage.js';
function* afterThrone(s, parent) {
  if (s.year === 21 && s.oath && bonded(s) && H.canon(s)) yield* imperialWar(s, parent);
  if (s.clan === '萧族' && s.year < -15) {
    const a = yield q(
      'firstEmperor',
      '萧族帝统',
      [
        buff(
          '重燃萧族血脉',
          { pass: 18 },
          4,
          { set: { clanSafe: true } },
          '萧族保全，跳过血脉枯竭与退婚线',
        ),
        buff(
          '开辟萧族帝界',
          { ward: 2 },
          4,
          { set: { clanSafe: true, jadeHeld: true } },
          '魂族无法集齐古玉',
        ),
      ],
      parent,
      '萧炎出生前萧族先出新帝，改写原定主线',
    );
    const watch = yield q(
      'watch',
      '萧族新纪元',
      [
        o('闭关至萧炎出生', { jump: -15, set: { watchClan: true } }, 6, '改抽萧族帝裔与古玉之争'),
        finish('坐镇萧界，万世传承', 2),
        o('破界飞升', { next: 'convert' }, 2, '进入大千世界'),
      ],
      a.round,
      '帝血已复苏，族中不再需要萧玄献祭',
    );
    if (s.ended) return;
    if (watch.f.next) {
      yield* upperStory(s, watch.round);
      return;
    }
    yield q(
      'heir',
      '萧炎帝裔血脉',
      [
        buff('神品血脉', { ward: 2 }, 5, { set: { heir: true } }, '萧炎有资格守护古玉'),
        buff('八品血脉', { power: 1 }, 3, { set: { heir: false } }, '由你亲守古玉'),
      ],
      watch.round,
      '萧炎在未衰败的萧界出生',
    );
    yield q(
      'jadeEra',
      '古玉之争',
      [
        o(
          '亲守萧族古玉',
          { jump: 21, set: { jadeHeld: true }, d: { ward: 1 } },
          3,
          '魂天帝无法开启古帝洞府',
        ),
        s.heir &&
          o('萧炎守住古玉', { jump: 21, set: { jadeHeld: true }, d: { power: 2 } }, 6, '萧炎保住帝玉'),
        o(
          '联手古元封锁洞府',
          { jump: 21, set: { jadeHeld: false }, d: { armor: 20 } },
          3,
          '魂族夺丹失败',
        ),
      ],
      watch.round,
      '萧界兴盛，双帝决战不再按原著发生',
    );
  }
  if (s.mantra && s.fires.length >= 2) {
    yield q(
      'imperialFlame',
      '万火归一',
      [
        buff('凝成帝炎', { power: 3, pass: 10 }, s.fires.length, { fire: '帝炎' }, '飞升后可传承帝炎'),
        buff('保留异火本源', { ward: 2 }, 4),
        buff('融火反噬', { scars: 1 }, 2),
      ],
      parent,
      '斗帝、焚诀与多种异火，帝境专属融合',
    );
  }
  const d = yield qChoice(
    'throne',
    '斗帝去向',
    [
      o('飞升大千世界', { next: 'convert' }, 6, '转灵力同化'),
      s.sealResult &&
        s.year === 22 &&
        o(
          '与萧炎共开位面通道',
          { jump: 48, set: { travelYan: true }, next: 'convert' },
          7,
          '相约破界，开放炎帝接引',
        ),
      s.coKill && finish('与萧炎并立双帝，重建中州', 5),
      finish('开创斗帝家族', 2),
      finish(B(s) ? '统御万兽' : '创立帝宗', 2),
      finish('镇守斗气大陆', 2),
      s.lover &&
        o('携道侣飞升', { next: 'convert', set: { together: true }, d: { pass: 4 } }, 4, '开放双人同化'),
      s.clan === '萧族' && finish('执掌萧族帝界', 3),
    ],
    parent,
    '成帝后可开宗、留守或飞升',
  );
  if (d.f.next) yield* upperStory(s, d.round);
}
function* emperor(s, parent) {
  if (peak(s) && s.year < -90 && H.canon(s) && s.clan !== '萧族' && !s.hermit) {
    yield* ancientReturn(s, parent);
    if (s.ended) return;
  }
  const ancient = s.year < -10000,
    open = s.year >= 37 && (H.yan(s) || s.passage);
  const keys = [o('放弃冲帝', { next: 'legacy' }, 2, '按已得传承决定归宿')];
  if (s.hasOrigin)
    keys.push(
      o('炼化封存的远古源气', { add: '源气', set: { hasOrigin: false } }, 9, '消耗封存源气，开放冲帝'),
    );
  if (s.riftKey)
    keys.push(o('汲取裂隙中的天外源气', { add: '源气', set: { riftKey: false } }, 7, '开放冲帝'));
  if (ancient) keys.push(o('炼化天地源气', { add: '源气' }, 9, '远古源气尚存，开放冲帝'));
  if (flag(s, '古帝传承') || s.emperorMark)
    keys.push(o('古帝传承', { add: '源气' }, 8, '获得源气，开放斗帝突破'));
  if (flag(s, '帝品雏丹')) keys.push(o('炼化帝品雏丹', { add: '源气' }, 7, '获得源气，开放斗帝突破'));
  if (open) keys.push(o('位面通道源气', { add: '源气' }, 6, '获得源气，开放斗帝突破'));
  if (!ancient && !open && !s.riftKey) keys.push(o('强闯位面裂缝', { next: 'rift' }, 5, '转位面生死劫'));
  if (s.clan === '萧族' && s.year < -15 && s.clanRelic && !s.relicSpent)
    keys.push(o('炼化先祖源气', { add: '源气' }, 6, '萧族祖地传承生效'));
  const a = yield q('source', '帝之源气', keys, parent, '九阶或斗圣满修为，按时代、古玉与传承判断');
  if (a.f.next === 'legacy') {
    yield* parting(s, a.round, '放弃冲帝', false);
    return;
  }
  if (a.f.next === 'rift') {
    const risk = yield q(
      'rift',
      '位面生死劫',
      [
        die(s, '空间崩塌', 3),
        o('退回斗气大陆', { next: 'legacy' }, 3, '按现有实力决定归宿'),
        o('天外源气', { add: '源气' }, 2, '获得源气，开放冲帝'),
      ],
      a.round,
      '本界缺乏源气，冒险闯入位面裂缝',
    );
    if (!s.ended && !flag(s, '源气')) {
      yield* parting(s, risk.round, '未获源气', false);
      return;
    }
  }
  if (s.ended) return;
  const chance = trialChance(s);
  const last = yield q(
    'ascend',
    '突破斗帝',
    [
      o(
        '晋升斗帝',
        {
          emperor: true,
          next:
            s.oath && bonded(s) && s.year === 21 && H.canon(s)
              ? 'warPlan'
              : s.clan === '萧族' && s.year < -15
                ? 'firstEmperor'
                : s.mantra && s.fires.length >= 2
                  ? 'imperialFlame'
                  : 'throne',
        },
        chance,
      ),
      o(
        '源气耗尽',
        { next: 'legacy', remove: '源气' },
        Math.ceil((100 - chance) * 0.65),
        '冲帝失败，改抽归宿',
      ),
      die(s, '冲帝反噬', Math.floor((100 - chance) * 0.35)),
    ],
    a.round,
    '已取得源气。' + explainOdds(s),
  );
  if (s.ended) return;
  if (s.emperor) yield* afterThrone(s, last.round);
  else yield* parting(s, last.round, '冲帝失败', false);
}
function* advance(s, parent) {
  while (!s.ended && s.exp >= need(s) && need(s)) {
    const b = B(s),
      k = s.rank;
    if (k === (b ? 9 : 11)) {
      if (yearsLeft(s) > 0) return;
      yield* emperor(s, parent);
      return;
    }
    const next = b ? cn[k + 1] + '阶' : k === 8 ? '一转斗尊巅峰' : L.realms[k + 1];
    let success = trialChance(s);
    const protectedByPill = flag(s, '破境丹');
    const keep = protectedByPill ? 0.8 : k === 0 ? 0.65 : Math.max(0.28, 0.57 - 0.025 * k);
    const back = s.exp - Math.floor(need(s) * keep);
    const label = b
      ? '突破' + next
      : [
          '凝聚气旋',
          '突破斗师',
          '突破大斗师',
          '突破斗灵',
          '突破斗王',
          '突破斗皇',
          '突破斗宗',
          '突破斗尊',
          '九转凝练',
          '突破半圣',
          '突破斗圣',
        ][k];
    const pass = o(k === 0 ? '凝旋成功，晋升斗者' : '晋升' + next, { up: true }, success);
    const loss = o(
      (protectedByPill ? '丹药护体' : k === 0 ? '凝旋失败' : '突破失败') + '，修为－' + back,
      { xp: -back, failed: true },
      100 - success,
    );
    if (protectedByPill) pass.f.remove = loss.f.remove = '破境丹';
    const out = yield q(
      'promote',
      label,
      [pass, loss],
      parent,
      large(s) + '满' + need(s) + '修为。' + explainOdds(s) + (protectedByPill ? '，消耗破境丹' : ''),
    );
    if (!out.f.up) {
      yield* ordeal(s, out.round);
      return;
    }
    if (b) {
      yield* evolution(s, out.round);
      if (!s.ended) yield* beastMilestone(s, out.round);
    } else yield* elite(s, out.round);
    parent = out.round;
  }
}
function* chance(s, parent) {
  const b = B(s);
  const list = b
    ? [
        xp(s, '吞服同族精血', 24),
        buff('兽魂觉醒', { power: 1 }),
        buff('获得替死兽骨', { ward: 1 }),
        o('额外进化一次', { next: 'evolution' }, 3, '加抽魔兽进化'),
      ]
    : [
        xp(s, '吞服高阶丹药', 26),
        buff('感悟斗技', { power: 1 }),
        buff('获得护身玉简', { ward: 1 }),
        o('获得斗技传承', { next: 'art' }, 2, '加抽斗技'),
      ];
  const t = yield q(
    'luck',
    '修炼机缘',
    [
      ...list,
      !capRank(s) &&
        !flag(s, '破境丹') &&
        o('获得破境丹', { add: '破境丹' }, 2, '下次冲关加15点，失败保留八成修为'),
      o('特殊成长经历', { next: 'special' }, 5, '加抽特殊成长经历'),
    ],
    parent,
    '机缘触发，按种族与持有物筛选',
  );
  const fn = { evolution, art, special }[t.f.next];
  if (fn) yield* fn(s, t.round);
}

export { advance, chance };
