import {sites,detours} from '../data/exploration.ts';
export {sites,detours};
import { relic } from './homecoming.js';
import { buff, q, qChoice } from '../engine/options.js';
import { localPeople } from './itinerary.js';
export function* explore(s, parent) {
  let turn;
  while (true) {
    const start = s.trail || { x: 4, y: 3 };
    const options = sites.map(({ name, x, y, hint, friend }, i) => {
      const visited = (s.visited || []).includes(name);
      const ties =
        friend && localPeople(s).some(([name]) => name === friend) && s.year <= 48
          ? { [friend]: visited ? 5 : 15 }
          : {};
      return buff(
        name,
        { armor: 1 },
        1,
        { next: i, set: { trail: { x, y }, visited: [...new Set([...(s.visited || []), name])] }, ties },
        [hint, visited ? '重游' : '首访'].join(' · '),
      );
    });
    const remaining = detours.filter((d) => !s.discoveries?.includes(d.name));
    for (const d of remaining)
      options.push(
        buff(
          d.name,
          { armor: 1 },
          1,
          {
            stop: d.name,
            set: { trail: { x: d.x, y: d.y }, discoveries: [...(s.discoveries || []), d.name] },
          },
          d.hint + ' · 本世一次',
        ),
      );
    turn = yield {
      ...qChoice(
        'explore',
        '山河游历',
        options,
        parent,
        '点击地名寻路，或用方向键行走。金色地点可探幽，青色地点有沿途奇遇。',
      ),
      start,
    };
    if (!turn.f.stop) break;
    const stop = remaining.find((d) => d.name === turn.f.stop);
    const reply = yield qChoice(
      'roadEvent',
      stop.title,
      stop.choices.map(([label, d]) => buff(label, d)),
      turn.round,
      '选择后继续游历，保留这次探幽机会。',
    );
    parent = reply.round;
  }
  const i = turn.f.next;
  const rewards = [
    [
      buff('药泉生莲', { herbs: 4, sense: 1 }, 25),
      buff('寻得灵草', { herbs: 2 }, 60),
      buff('避开毒雾', { armor: 3 }, 15),
    ],
    [
      buff('售出古方', { silver: 38 }, 20),
      buff('护送商旅', { silver: 16 }, 65),
      buff('商队绕行', { silver: 5 }, 15),
    ],
    [
      buff('龙鳞入体', { ward: 1 }, 20),
      buff('石壁淬身', { armor: 12 }, 55),
      buff('惊醒守山兽', { armor: -4 }, 25),
    ],
    [
      buff('坐忘云海', { pass: 7 }, 20),
      buff('参悟古碑', { rate: 8 }, 65),
      buff('踏云折返', { pass: 1 }, 15),
    ],
    [
      buff('旧梦回响', { sense: 2 }, 30),
      buff('拾得古玉', { silver: 10 }, 50),
      buff('祠前静修', { rate: 5 }, 20),
    ],
  ][i];
  if (i === 4 && s.ancestry && !s.relic) rewards.push(relic(s));
  if (i === 4 && s.echo && !s.inherited && !s.ancestry)
    rewards.push(
      buff(
        '前世门人归来',
        { ward: 1 },
        100,
        {
          set: {
            inherited: true,
            protege: s.protege || '故人之后',
            pupil: s.pupil + 2,
            successor: true,
          },
        },
        '前世 · ' + s.echo,
      ),
    );
  yield q('trailRoll', sites[i].name + ' · 探幽', rewards, turn.round, '行迹将保留至下次游历。');
}
