import { benefactor } from './factions.js';
import { q, o, buff, qChoice, xp } from './../engine/options.ts';
function* memory(s, parent) {
  const a = yield q(
    'memory',
    '轮回秘境',
    [
      o('前世洞府开启', { next: 'open' }, 1, '旧梦 · ' + s.echo),
      buff('石门未开，依稀梦见前世', { armor: 1 }, 7),
    ],
    parent,
    '独立于大陆年代的轮回秘境',
  );
  if (a.f.next)
    yield qChoice(
      'echo',
      '故人归来',
      [
        buff('取回前世感悟', { sense: 2 }, 1, { set: { remember: true } }),
        buff('替前世守护遗愿', { ward: 1 }, 1, { set: { remember: true } }),
        buff('寻回遗落的家传信物', { silver: 25 }, 1, { set: { remember: true } }),
        buff('与前世门人后裔重逢', { pass: 4 }, 1, {
          set: { remember: true, successor: true, protege: '故人之后' },
        }),
      ],
      a.round,
      '石门后传来一声轻叹。你终于回来了。',
    );
}
function* help36(s, parent) {
  if (yield* benefactor(s, parent)) return;
  const names = Object.keys(s.bonds).filter(
    (n) => s.bonds[n] >= 30 && n !== s.path && !(n === '萧炎' && (s.yanDead || s.enmity)),
  );
  if (!names.length && s.silver < 20) return;
  const who = names.sort((a, b) => s.bonds[b] - s.bonds[a])[0];
  yield qChoice(
    'return36',
    '故人来信',
    [
      who && buff(who + '遣人送来护符', { ward: 1 }, 1, { ties: { [who]: -25 } }, '消耗人情'),
      s.silver >= 20 && buff('购入破境灵药', { silver: -20, pass: 4 }),
      xp(s, '留信致谢，潜心修炼', 12),
    ],
    parent,
    '旧日情分可换取一次护持',
  );
}

export { memory, help36 };
