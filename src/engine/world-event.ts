import type { GameState } from './types.ts';
import { History } from '../data/history.js';

export function world36(s: GameState | null) {
  if (!s || s.upper || s.year == null || !History.canon(s)) return null;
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
