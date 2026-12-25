import { heroTier } from '../engine/progress.ts';
import { fire } from './fire.js';
import { str, capRank, clamp, B } from './../engine/stats.ts';
import { strength, force, peak } from './../engine/odds.ts';
import { qChoice, o, buff, xp, q, die } from './../engine/options.ts';
function* rival(s, parent, provoked = false) {
  const t = s.year;
  if (
    s.ended ||
    s.yanDead ||
    !s.enmity ||
    t < 0 ||
    t > 21 ||
    t === 6 ||
    (!provoked && ![0, 2, 3, 4, 7, 8, 11, 14, 16, 19, 21].includes(t))
  )
    return;
  const w = s.enmity,
    canJoin = t <= 20 && !s.hall;
  const r = yield qChoice(
    'grievance',
    '萧炎旧怨抉择',
    [
      o('争斗升级', { next: 'rival', feud: 1 }, w >= 2 ? 5 : 2, '再结一层仇，交锋才有陨落风险'),
      canJoin &&
        buff(
          '投靠魂殿',
          { power: 1 },
          1,
          { set: { hall: true }, feud: 1, next: 'rival' },
          '魂殿相助，转宿敌交锋',
        ),
      xp(
        s,
        '割让灵药，化解旧怨',
        -12,
        Math.max(1, 5 - w * 2),
        { feud: -w, set: { hall: false } },
        '退出争夺',
      ) || buff('赔礼和解', { rate: -8 }, 2, { feud: -w, set: { hall: false } }),
      buff('闭关避战', { pass: 3 }, 3, {}, '旧怨保留'),
      s.hall &&
        buff(
          '反出魂殿，交还秘宝',
          { power: -1, ward: 1 },
          2,
          { feud: -w, set: { hall: false } },
          '断绝魂殿援助',
        ),
    ],
    parent,
    '积怨' + w + '层。和解清除仇怨，投靠魂殿会卷入后续争夺',
  );
  if (!r.f.next) return;
  const stage = [0, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6, 6, 7, 7, 8, 8, 8, 8, 9, 9, 9, 9][t];
  const enemy = s.clanSafe ? stage + 2 : s.ringOwner ? stage - 1 : heroTier(s);
  const diff = strength(s) + (s.hall && str(s) >= 6 ? 1 : 0) - Math.max(0, enemy);
  const guard =
    s.ringOwner || s.clanSafe || (t >= 8 && t < 14) ? '薰儿接应' : t >= 15 ? '星陨阁驰援' : '药老护送';
  const fatal =
    diff >= 0 && enemy <= force(s) + 1 && (t < 18 || capRank(s)) && (s.enmity >= 2 || s.hall);
  const v = yield q(
    'rival',
    '宿敌交锋',
    [
      fatal &&
        xp(
          s,
          '萧炎陨落',
          42,
          clamp(1 + Math.floor(diff / 2) + Math.min(2, s.enmity - 1), 1, 5),
          {
            set: {
              yanDead: true,
              deadAt: t,
              jade: '萧家',
              yaoDest: s.ringOwner
                ? s.sealedRing
                  ? '封存'
                  : '随行'
                : t < 8
                  ? '黑戒'
                  : t < 14
                    ? '魂殿'
                    : '星陨阁',
              flameDest: '散落',
            },
            next: 'fateJade',
          },
          '终止萧炎主线，转抽古玉与传承归属',
        ),
      xp(s, guard + '，萧炎脱身', 14, 4),
      buff('两败俱伤', { scars: 1 }, 3),
      diff >= -1 && buff('夺丹罢战', { pass: 6 }, 3, { feud: -s.enmity, set: { hall: false } }),
      die(s, '败给萧炎', clamp(2 - diff, 1, 8)),
    ],
    r.round,
    '积怨、实力、支援和萧炎当前境界共同决定战果。实力不足不能令他陨落',
  );
  if (s.ended || !s.yanDead) return;
  yield* inheritance(s, v.round);
}
function* inheritance(s, parent) {
  const t = s.deadAt,
    k = str(s);
  const x = yield q(
    'fateJade',
    '萧家古玉',
    [
      buff('薰儿送回古界', { armor: 12 }, 4, { set: { jade: '古族' } }, '古族封锁古玉'),
      buff('魂殿夺玉', { pass: 5 }, s.hall ? 7 : 3, { set: { jade: '魂殿' } }, '魂族可集齐八玉'),
      buff('私藏古玉', { sense: 1 }, k >= 4 ? 6 : 2, { set: { jade: '自持' } }, '魂殿将追索古玉'),
      s.clan === '萧族' &&
        buff('转移萧家族人', { ward: 1 }, 5, { set: { jade: '萧族秘境' } }, '古玉随族人隐匿'),
    ],
    parent,
    '萧炎陨落，三年之约的未结赌注作废。萧家古玉决定古帝洞府能否开启',
  );
  if (s.yaoDest === '黑戒')
    yield q(
      'fateYao',
      '药尘残魂',
      [
        buff('风闲带回药尘', { rate: 15 }, 4, { set: { yaoDest: '星陨阁' } }, '星陨阁另择传人'),
        buff(
          '魂殿拘走药尘',
          { sense: 1 },
          s.hall ? 6 : 3,
          { set: { yaoDest: '魂殿' } },
          '魂殿可借灵魂本源壮大',
        ),
        buff('封存骨炎戒', { pass: 6 }, 2, { set: { yaoDest: '封存' } }, '药尘拒绝传功，魂殿将追戒'),
      ],
      x.round,
      '药尘仍是灵魂体。仇敌夺戒不能直接拜师',
    );
  const lost = [
    ['青莲地心火', 2],
    ['陨落心炎', 7],
    ['三千焱炎火', 13],
    ['净莲妖火', 19],
  ].filter(([name, y]) => t >= y && s.hero?.owners[name] === '散落' && !s.fires.includes(name));
  if (lost.length) {
    const name = lost[lost.length - 1][0];
    const f = yield q(
      'fateFlame',
      '遗火归属',
      [
        xp(s, '异火重归天地', 24, 4, { set: { flameDest: '天地' } }, '吸收余火'),
        buff('丹塔封存异火', { sense: 1 }, 3, { set: { flameDest: '丹塔' } }, '丹塔可入盟'),
        !B(s) &&
          s.element.includes('火') &&
          s.rank >= 1 &&
          (!s.fires.length || s.mantra) &&
          s.fires.length < 5 &&
          o('争夺' + name, { next: 'fire' }, 4, '转异火炼化条件'),
      ],
      x.round,
      '只追踪生前已收服且未易主的最高位异火，本次为' + name,
    );
    if (f.f.next) yield* fire(s, f.round, name);
  }
  if (!s.ended && t === 21) yield* newGate(s, x.round);
}
function* newGate(s, parent) {
  const held = s.jade === '自持' || s.jade === '萧族秘境',
    opened = s.jade === '魂殿';
  const d = yield q(
    'fateGate',
    '古帝洞府',
    [
      !opened &&
        buff(
          held ? '藏玉封府' : '古族封府',
          { ward: 1 },
          6,
          { set: { gate: '封闭' } },
          '魂族无法取得帝品雏丹',
        ),
      buff(
        opened ? '魂天帝炼化雏丹' : '魂族夺齐八玉',
        { rate: 18 },
        opened ? 8 : 2,
        { set: { jade: '魂殿', gate: '魂族' } },
        '魂天帝争夺帝位',
      ),
      buff(
        '古元夺回古玉',
        { pass: 7 },
        (s.coalition ? 7 : 2) + (s.yaoSaved ? 4 : 0),
        { set: { jade: '古族', gate: '封闭' } },
        '古族封锁入口',
      ),
      peak(s) &&
        s.soul === 3 &&
        (held || s.coalition || s.hall) &&
        buff(
          '截下帝品雏丹',
          { pass: 12 },
          4,
          { add: '帝品雏丹', set: { gate: '独占', takenPill: true } },
          '开放帝之源气，魂天帝失去雏丹',
        ),
      (s.mantra || s.fires.length >= 2) &&
        str(s) >= 7 &&
        buff(
          '继承古帝传承',
          { pass: 12 },
          5,
          { set: { gate: '传承', emperorMark: true } },
          '沉淀缩至12年，可借传承冲帝',
        ),
    ],
    parent,
    '萧家古玉在' + s.jade + '。持玉、盟友、焚诀与境界决定争夺资格',
  );
}

export { rival, newGate };
