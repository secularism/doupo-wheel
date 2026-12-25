import type { GameState } from './types.ts';
import { B, capRank, flag, privilege, clamp, plus, need, level, str, S, J } from './stats.ts';
const bases = [
  [87, 81, 74, 64, 54, 44, 35, 30, 25, 21, 17, 10],
  [0, 78, 72, 64, 53, 43, 32, 26, 20, 9],
];
function odds(s: GameState) {
  const k = Math.max(0, s.rank),
    b = +B(s),
    base = bases[b][k],
    peak = capRank(s);
  const bonus = Math.round((26 * s.pass) / (34 + Math.abs(s.pass)));
  const soul = Math.min(6, 2 * s.soul),
    blood = flag(s, '龙凰血脉') && b && k >= 6 ? 7 : 0;
  const med = !peak && flag(s, '破境丹') ? 15 : 0;
  const arts = peak ? Math.min(9, s.fires.length * 2 + Math.floor(s.power / 3)) : s.pill >= 5 ? 2 : 0;
  const help = (s.frontSaved ? 2 : 0) + (s.friend ? 2 : 0) + (s.lover ? 3 : 0) + (s.disciple ? 3 : 0);
  const retry = Math.min(6, (s.fails || 0) * 2),
    scars = Math.min(15, (s.scars || 0) * 3);
  const birth = b
    ? s.minTier! >= 4 && k < 6
      ? 5
      : 0
    : k < 5
      ? Math.round(privilege(s) * (5 - k) * 0.55) +
        (s.talent === '天生斗脉' ? 5 : s.talent === '千年一遇' ? 3 : 0)
      : 0;
  const ceiling = peak
    ? 43
    : k < 5
      ? Math.min(99, 96 - k * 3 + (birth > 0 ? 4 : 0))
      : Math.max(48, 88 - 3 * k);
  const difficulty = ({ 逆境: -8, 闲游: 8 } as Record<string, number>)[s.difficulty!] || 0;
  const chance = clamp(
    base + difficulty + birth + bonus + soul + blood + med + arts + help + retry - scars,
    5,
    ceiling,
  );
  return { difficulty, base, birth, bonus, soul, blood, med, arts, help, retry, scars, ceiling, chance };
}
const trialChance = (s: GameState) => odds(s).chance;
function explainOdds(s: GameState) {
  const v = odds(s);
  return [
    '基础' + v.base + '%',
    ...Object.entries({
      难度: v.difficulty,
      出身: v.birth,
      破境: v.bonus,
      灵魂: v.soul,
      龙凰: v.blood,
      丹药: v.med,
      修为底蕴: v.arts,
      护法: v.help,
      再战: v.retry,
      暗伤: -v.scars,
    })
      .filter(([, x]) => x)
      .map(([k, x]) => k + plus(x)),
    '上限' + v.ceiling + '%',
    '实抽' + v.chance + '%',
  ].join(' · ');
}
const damage = (s: GameState) => 10000 / (100 + Math.max(-35, s.armor));
const prop = (s: GameState, p: number) =>
  Math.max(1, Math.round(((need(s) * Math.abs(p)) / 100) * (p < 0 ? damage(s) / 100 : 1)));
const sacred = (s: GameState) => capRank(s) && level(s) === 9;
const peak = (s: GameState) => sacred(s) && s.exp >= need(s) && !s.emperor && !s.upper;
const force = (s: GameState) =>
  s.emperor ? 12 : sacred(s) ? 11 : capRank(s) ? 10 : !B(s) && s.rank === 10 ? 9 : str(s);
const strength = (s: GameState) =>
  Math.min(
    s.emperor ? 12 : capRank(s) ? 11 : !B(s) && s.rank === 10 ? 9 : 8,
    force(s) + Math.min(str(s) >= 7 ? 1 : 2, Math.floor((Math.max(0, s.power) + 1) / 2)),
  );
const standingFloor = (s: GameState) => S.floor(s, B(s));
function updateOffice(a: GameState) {
  if (!a.path) return;
  const floor = standingFloor(a);
  if (floor > a.pathRank) {
    a.pathRank = floor;
    a.office = J.paths[a.path as keyof typeof J.paths].ranks[floor - 1];
  }
  if (S.broken(a) && ['家族', '族脉'].includes(a.path)) {
    a.path = '散修';
    a.owned = '';
    a.standing = 0;
    a.pathRank = standingFloor(a);
    a.office = a.pathRank ? J.paths.散修.ranks[a.pathRank - 1] : J.paths.散修.start;
    a.past = [...a.past, '散修'];
  }
}
const soulText = (s: GameState) => (s.sense >= 2 ? '强' : '弱');

export { prop, updateOffice, trialChance, strength, sacred, peak, explainOdds, force };
