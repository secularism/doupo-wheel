import type { GameState } from './types.ts';
// 每次检查都以当前状态计算，预览与抽取共用这里的整数权重。
const specializations: Record<string, [string, (s: GameState) => number]> = {
  商道: [
    '本金与商会人脉',
    (s) =>
      Math.min(17, Math.floor(s.silver / 4)) +
      (s.bonds.雅妃 >= 25 ? 9 : 0) +
      (s.fires.includes('海心焰') ? 8 : 0),
  ],
  丹道: ['丹术、灵魂与火种', (s) => s.pill * 4 + s.soul * 3 + s.fires.length * 2 + Math.min(6, s.sense)],
  剑道: ['战力与所学斗技', (s) => s.power * 3 + s.skills.length * 2],
  薪火: ['弟子与传承', (s) => (s.protege ? 12 : 0) + (s.heir36 ? 10 : 0) + s.sense],
  宗师: ['门派地位与声望', (s) => s.standing * 2 + s.pathRank * 4],
  暗殿: ['阵营与灵魂', (s) => (s.hall ? 12 : 0) + s.soul * 4 + s.power],
  游侠: ['游历与藏品', (s) => s.travels * 3 + s.loot.length * 2 + Object.keys(s.bonds).length],
  护道: [
    '防御与善缘',
    (s) => Math.floor(s.armor / 4) + Object.values(s.bonds).filter((x) => x >= 25).length * 4,
  ],
  帝裔: ['族脉与觉醒', (s) => (s.blood || 0) * 2 + (s.lineage || 0) * 3 + (s.bloodAwake ? 14 : 0)],
  万兽: ['阶位与族群', (s) => s.rank * 3 + (s.beastKing ? 10 : 0) + (s.form ? 4 : 0)],
  火道: ['异火与火莲', (s) => s.fires.length * 6 + s.lotus * 3 + (s.mantra ? 7 : 0)],
  毒道: [
    '毒经与药材',
    (s) =>
      (s.herbMap ? 6 : 0) +
      (s.poisonMid ? 10 : 0) +
      (s.borrowFire ? 4 : 0) +
      s.loot.filter((n) => /毒|涎/.test(n)).length * 5 +
      s.sense,
  ],
};
export function assessment(s: GameState, paid = false) {
  const [basis, score] = specializations[s.vocation!];
  const letter = s.letters?.ends?.[s.vocation!];
  const insight = letter ? (letter.art === '传抄留世' ? 3 : 6) : 0;
  const bonus = Math.min(32, Math.max(0, score(s) + insight));
  const chance = Math.min(
    95,
    Math.max(20, 60 + bonus + 4 * s.renown36 - 7 * s.chapter36 + (paid ? 14 : 0)),
  );
  return { basis: insight ? basis + ' · 驿书心得+' + insight + '（合计上限32）' : basis, bonus, chance };
}
