import { fire } from './fire.js';
import { o, buff, qChoice, q, xp } from './../engine/options.js';
import { strength } from './../engine/odds.js';
import { clamp, B, flag, statsText, H } from './../engine/stats.js';
import { episodes } from './../data/episodes.js';
function* extraScene(s, parent, t) {
  const [title, ...acts] = episodes[t],
    cards = [];
  for (const [label, n, d, set] of acts) {
    if ((n === '萧炎' && s.enmity) || (set?.peace && s.enmity) || (set?.yunProof && s.yunProof))
      continue;
    const chance = clamp(
      62 +
        strength(s) * 3 +
        (s.bonds[n] || 0) / 3 +
        (s.dragonFavor && n === '紫妍' ? 15 : 0) +
        (s.snakePact && n === '美杜莎' ? 10 : 0) +
        (s.hanTrail && t === 10 ? 10 : 0),
      45,
      96,
    );
    cards.push(
      o(
        label,
        { next: 'test', person: n, reward: d, change: set, chance: Math.round(chance) },
        1,
        '约' +
          Math.round(chance) +
          '% 成事 · ' +
          n +
          '情分＋30' +
          (set?.peace ? ' · 成功则退还赌注' : ''),
      ),
    );
  }
  if (!cards.length) return;
  cards.push(buff('留在原地，静观其变', { armor: 1 }));
  const pick = yield qChoice('side36' + t, title, cards, parent, '支线抉择 · 境界与交情影响成功率');
  if (!pick.f.next) return;
  const { person, reward, change, chance } = pick.f;
  const set = { ...change };
  for (const key of ['yanDelta', 'nalanDelta']) if (set[key]) set[key] += s[key];
  yield q(
    'sideRoll',
    '因果 · ' + person,
    [
      buff(person + '记下这份情', reward, chance, { set, ties: { [person]: 30 } }),
      buff('机缘错过，留下一面之缘', { armor: -3 }, 100 - chance, { ties: { [person]: 5 } }),
    ],
    pick.round,
  );
  if (
    t === 10 &&
    s.youngFlame &&
    !B(s) &&
    s.element.includes('火') &&
    !s.fires.includes('陨落心炎') &&
    (!s.fires.length || s.mantra)
  )
    yield* fire(s, pick.round, '陨落心炎');
}
function* duel(s, parent) {
  const bet = ['押萧炎', '押纳兰'].find((k) => flag(s, k));
  if (s.peace) {
    yield q(
      'peace',
      '两家止战',
      [
        buff('撤下战帖，言归于好', { armor: 6 }, 1, { remove: bet }),
        buff('共饮和解酒', { rate: 6 }, 1, { remove: bet }),
      ],
      parent,
    );
    return;
  }
  const diff = s.nalanDelta - s.yanDelta;
  if (diff <= 0) s.duelDone = true;
  if (diff > 0)
    yield q(
      'duel36',
      '三年之约 · 胜负',
      [
        buff('萧炎险胜', { armor: 3 }, Math.max(1, 9 - diff), { set: { duelDone: true } }),
        buff('嫣然剑破火莲', { sense: 1 }, diff + 1, { set: { nalanWon: true, duelDone: true } }),
      ],
      parent,
      '你的干预改变了两人的实力差',
    );
  if (!bet) return;
  const win = (bet === '押纳兰') === !!s.nalanWon;
  yield q(
    win ? 'betWin' : 'betLoss',
    (s.nalanWon ? '嫣然' : '萧炎') + '胜 · 赌注',
    [
      win
        ? xp(s, '赢得五品丹药', 48, 1, { remove: bet })
        : buff('赔光丹药', { rate: -12 }, 1, { remove: bet }),
      win
        ? buff('赢得地阶功法', { rate: 32 }, 1, { remove: bet })
        : buff('偿付赌债', { armor: -12 }, 1, { remove: bet }),
    ],
    parent,
  );
}
function* cloudTrial(s, parent) {
  const a = yield qChoice(
    'cloud36',
    '云棱即将下山',
    [
      o('向云韵出示密信', { next: 'stop' }, 1, '阻止云棱袭击萧家，改变云岚宗命运'),
      buff('保留密信，暗中追踪', { sense: 1 }),
    ],
    parent,
  );
  if (a.f.next)
    yield q(
      'cloudRoll',
      '宗门问心',
      [
        buff('云韵扣下云棱，萧家脱险', { pass: 6 }, s.bonds.云韵 >= 30 ? 8 : 4, {
          set: { fatherSaved: true, cloudSafe: true },
          ties: { 云韵: 35, 萧炎: 20 },
        }),
        buff('魂殿毁证，云棱出逃', { armor: -5 }, 2),
      ],
      a.round,
    );
}
function* decide(s, id, title, opts, parent, t) {
  const safe = [],
    actions = [];
  if (t === 3 && strength(s) < 5)
    actions.push(
      o(
        '尝试感悟佛怒火莲',
        { attempt: buff('领悟火莲凝形', { sense: 2 }), chance: 45 },
        1,
        '45% · 感知＋2，失败可能受伤',
      ),
    );
  if (t === 6 && s.yunProof)
    actions.push(
      o(
        '护送云韵撤离',
        { attempt: buff('云韵记下恩情', { ward: 1 }, 1, { ties: { 云韵: 35 } }), chance: 70 },
        1,
        '70% · 换取云韵的援助',
      ),
    );
  for (const item of opts) {
    if (/^(被|遭|陷入|火毒|毒气)|重伤|震伤|修为－/.test(item.label) || item.f.death) {
      safe.push(item);
      continue;
    }
    const label = item.label
      .replace(/，修为[＋－]\d+$/, '')
      .replace(/成功$/, '')
      .replace('与萧炎联手脱险', '寻求萧炎援手')
      .replace('救下萧炎，结为挚友', '赶去救援萧炎')
      .replace('萧炎传授异火阵印', '向萧炎请教阵印');
    const tier = { 0: 1, 3: 4, 4: 5, 6: 6, 9: 7, 13: 8, 14: 9 }[t];
    const basic = /^押|^报名|^观战|^参悟|^萧战封存|^药族赠/.test(label);
    const chance = basic
      ? 100
      : clamp(
          68 + (strength(s) - tier) * 6 + Math.floor(s.armor / 8) + (s.hallMap && t === 13 ? 8 : 0),
          28,
          96,
        );
    actions.push(
      o(
        label,
        { attempt: item, chance },
        1,
        (basic ? '直接执行' : '成功 ' + chance + '% · 失手可能受伤') +
          ' ｜ ' +
          (item.desc || statsText(item.f.d || {}) || '获得修为'),
      ),
    );
  }
  if (t === 3) {
    actions.push(
      o(
        '替云韵疏散弟子',
        { attempt: buff('宗门赏赐', { pass: 6 }, 1, { renown: 2, ties: { 云韵: 12 } }), chance: 65 },
        1,
        '65% · 宗门声望与云韵情分提升',
      ),
      o(
        '潜入藏经阁',
        { attempt: buff('悟得云岚剑意', { power: 2 }), chance: 45 },
        1,
        '45% · 高风险，战力＋2',
      ),
    );
  }
  actions.push(
    o('远观局势，保全自身', { attempt: buff('平安离场', { armor: 2 }), chance: 100 }, 1, '安全离开'),
  );
  for (const x of actions) if (x.f.chance === 100) x.f = { ...x.f.attempt.f, ...x.f };
  const a = yield qChoice(id, title, actions, parent, '先决定行动，再转动轮盘判定结果');
  const { attempt, chance } = a.f;
  if (chance === 100) {
    return { ...attempt, round: a.round };
  }
  const failure =
    strength(s) >= 8
      ? buff('机缘旁落', { armor: -1 })
      : safe[0] || buff('行动失利，负伤撤离', { armor: -6 });
  const bonus = Math.floor(chance / 4),
    escape = Math.max(1, Math.floor((100 - chance) / 3));
  const lucky = {
    ...attempt,
    label: '意外收获 · ' + attempt.label,
    w: bonus,
    f: { ...attempt.f, d: { ...attempt.f.d, silver: (attempt.f.d?.silver || 0) + 8 } },
  };
  return yield q(
    'resolve36',
    title + ' · 结果',
    [
      { ...attempt, w: chance - bonus },
      lucky,
      buff('察觉不妙，撤回山道', { armor: 1 }, escape),
      { ...failure, w: 100 - chance - escape },
    ],
    a.round,
    '成功合计 ' + chance + '% · 意外收获额外获得8商金',
  );
}
function world36(s) {
  if (!s || s.upper || s.year == null || !H.canon(s)) return null;
  if (s.year === 3 && !s.peace && !s.duelDone)
    return ['三年之约', '两人登上云岚山，胜负尚未揭晓', '西北大陆', '约战当年'];
  if (s.year === 3 && (s.nalanWon || s.peace))
    return [
      '三年之约',
      s.peace ? '两家撤去战帖，山门前再无决斗' : '嫣然胜出，萧炎负伤远走迦南',
      '改写主线',
      '云岚山',
    ];
  if (s.cloudSafe && [4, 8, 9].includes(s.year))
    return [
      '云岚长存',
      s.year === 4 ? '云棱被扣，萧战携玉转移族人' : '云韵重整宗门，魂殿在山门外伏击药老',
      '改写主线',
      '西北新盟',
    ];
  if (s.fires.includes('陨落心炎') && s.year >= 5 && s.year <= 7)
    return ['塔下异变', '心炎另择其主，萧炎在塔底借余火淬体', '改写主线', '迦南学院'];
  if (
    (s.year === 13 && s.fires.includes('三千焱炎火')) ||
    (s.year === 19 && s.fires.includes('净莲妖火')) ||
    (s.year === 2 && s.fires.includes('青莲地心火'))
  )
    return ['异火易主', '萧炎错失火种，转寻其他机缘', '改写主线', '焚诀之路'];
  return null;
}

export { world36, extraScene, duel, cloudTrial, decide };
