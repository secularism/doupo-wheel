import type { GameState } from './types.ts';
import { H } from './stats.ts';
// 推演在年界发生，使用已经结算的情分。卷入决战后不因战后获得资源而改写胜负。
const profiles: [string, number, number, number, string, string][] = [
  ['纳兰嫣然', 0, 7, 4, '云岚山', '花宗'],
  ['紫妍', 5, 27, 4, '迦南学院', '古龙岛'],
  ['小医仙', 1, 6, 5, '青山镇', '厄难毒域'],
  ['雅妃', 0, 4, 2, '乌坦城', '米特尔商会'],
];
export function worldStep(before: GameState, s: GameState) {
  if (s.year == null || s.year < 0) return;
  const previous = before.world;
  const people = { ...previous?.people };
  const news = [...(previous?.news || [])];
  const report = (t: number, text: string) => news.push(`第${t}年 · ${text}`);
  for (let t = Math.max(0, (before.year ?? -1) + 1); t <= Math.min(s.year, 48); t++) {
    for (const [name, start, base, gain, home, away] of profiles) {
      if (t < start) continue;
      const old = people[name];
      const close = (before.bonds[name] || 0) >= 30;
      const support = close ? 1 : 0;
      let progress = (old ? old.progress + gain : base) + support;
      if (name === '纳兰嫣然' && t === 4 && before.nalanWon) progress += 10;
      if (name === '紫妍' && t === 16 && before.hermit) progress += 12;
      if (name === '小医仙' && t === 12 && !close) progress -= 8;
      const place = name === '纳兰嫣然' && before.cloudSafe ? home : t >= start + 8 ? away : home;
      const rank = Math.min(9, Math.floor(progress / 10));
      if (old && place !== old.place) report(t, `${name}离开${old.place}，前往${place}`);
      if (old && rank > old.rank && rank >= 7)
        report(t, `${name}晋入${['斗宗', '斗尊', '斗圣'][rank - 7]}${close ? '，书信致谢' : ''}`);
      people[name] = { progress, place, rank };
    }
  }
  const allies = Object.entries(people)
    .filter(([name, p]) => p.rank >= 7 && (s.bonds[name] || 0) >= 30)
    .map(([name]) => name);
  const strength =
    before.year! >= 22 && previous
      ? previous.strength
      : s.hero!.progress + allies.length * 3 + (s.oath ? 5 : 0) + (s.coalition ? 2 : 0);
  const eligible = s.year >= 22 && H.canon(s);
  const ascended =
    eligible && (s.rescuedYan || previous?.ascended || (!previous?.standoff && strength >= 100));
  const standoff = eligible && !ascended;
  if (ascended && !previous?.ascended)
    report(22, s.rescuedYan ? '群雄护道，萧炎重续帝路' : '异火聚首，萧炎踏入帝境');
  if (standoff && !previous?.standoff) report(22, '古帝传承中断，天府急召援军');
  if (s.yanDead && !before.yanDead) report(s.year, '萧炎陨落，各方争夺遗火');
  for (const n of s.fires) if (!before.fires.includes(n)) report(s.year, `你收服了${n}`);
  return { people, news: news.slice(-12), allies, strength, ascended, standoff };
}
export function worldReport(s: GameState) {
  const { people, allies, strength, news } = s.world!;
  const ranks = ['斗之气', '斗者', '斗师', '大斗师', '斗灵', '斗王', '斗皇', '斗宗', '斗尊', '斗圣'];
  return [
    Object.entries(people)
      .map(
        ([name, p]) =>
          `${name}　${ranks[p.rank]} · ${p.place}${allies.includes(name) ? ' · 可驰援' : ''}`,
      )
      .join('\n'),
    H.canon(s)
      ? `帝路积累 ${strength} / 100　驰援 ${allies.length} 人\n斗宗以上、情分满 30 的故人各助 3 点。第 22 年不足 100 时可争取补救。`
      : '大陆局势已改写，原定决战不再适用。',
    ...news.slice(-5).reverse(),
  ]
    .filter(Boolean)
    .join('\n');
}
