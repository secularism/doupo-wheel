import type { GameState } from './types.ts';
// 按经过的年份累计修行，限于退婚至决战的活跃期。结算只使用快照，预览不会修改本局。
const gains = [0, 10, 10, 10, 3, 5, 4, 8, 10, 3, 3, 4, 3, 3, 3, 4, 2, 2, 2, 4, 1, 1, 8];
export function heroStep(before: GameState, after: GameState) {
  if (after.year == null) return before.hero;

  let progress = before.hero?.progress ?? 0;
  let owners = { ...before.hero?.owners };
  const events: Record<number, string> = { 2: '青莲地心火', 7: '陨落心炎', 13: '三千焱炎火', 19: '净莲妖火' };
  for (let t = Math.max(0, (before.year ?? -1) + 1); t <= Math.min(22, after.year); t++) {
    if (before.yanDead) break;
    progress += gains[t];
    if (events[t] && after.fires.includes(events[t]) && !(t === 7 && after.youngOwned)) progress -= 5;
    if (t > 0 && after.ringOwner) progress -= 2;
    if (t > 3 && after.nalanWon) progress -= t < 8 ? 1 : 0;
    if (
      events[t] &&
      !after.yanDead &&
      !after.ringOwner &&
      !after.clanSafe &&
      (!after.fires.includes(events[t]) || (after.youngOwned && t === 7))
    )
      owners[events[t]] = '萧炎';
  }
  progress += ((after.yanDelta || 0) - (before.yanDelta || 0)) * 3;
  if (!before.nalanWon && after.nalanWon) progress -= 5;
  for (const n of after.fires) {
    if (n === '陨落心炎' && after.youngOwned) {
      owners['幼生陨落心炎'] = '你';
      continue;
    }
    if (owners[n] === '萧炎') progress -= 5;
    owners[n] = '你';
  }
  if (after.ringOwner) owners['骨灵冷火'] = after.fires.includes('骨灵冷火') ? '你' : '药尘';

  if (after.desert?.owner && !after.yanDead) {
    const owner = after.desert.owner;
    if (
      owner !== '萧炎' &&
      owner !== '你' &&
      before.hero?.owners?.青莲地心火 === '萧炎' &&
      before.desert?.owner !== owner
    )
      progress -= 5;
    owners.青莲地心火 = owner;
  }

  if (after.yanDead)
    for (const name of Object.keys(owners))
      if (owners[name] === '萧炎' || (owners[name] === '散落' && after.flameDest))
        owners[name] = after.flameDest === '自持' ? '散落' : after.flameDest || '散落';
  return { progress: Math.max(-15, progress), owners };
}
export function heroTier(s: GameState) {
  const progress = s.hero?.progress || 0;
  return [10, 20, 30, 42, 50, 60, 70, 80, 90].filter((limit) => progress >= limit).length;
}
export function duelLabel(s: GameState) {
  if (s.peace) return '两家和解';
  if (s.nalanWon) return '嫣然胜';
  if (s.duelDone || s.year! > 3) return '萧炎胜';
  return s.year === 3 ? '待决' : `尚余 ${3 - s.year!} 年`;
}
