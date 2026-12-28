import type { RealmDef, RecipeDef, UpgradeDef } from './types.ts';

export const REALMS: RealmDef[] = [
  { index: 0, name: '斗之气三段', needExp: 80, maxHp: 120, maxQi: 60, atk: 18, def: 4 },
  { index: 1, name: '斗之气七段', needExp: 140, maxHp: 165, maxQi: 75, atk: 25, def: 7 },
  { index: 2, name: '斗之气九段', needExp: 210, maxHp: 215, maxQi: 90, atk: 32, def: 10 },
  { index: 3, name: '一星斗者', needExp: 300, maxHp: 280, maxQi: 110, atk: 42, def: 14 },
  { index: 4, name: '五星斗者', needExp: 420, maxHp: 350, maxQi: 130, atk: 54, def: 19 },
  { index: 5, name: '九星斗者', needExp: 560, maxHp: 430, maxQi: 150, atk: 68, def: 24 },
  { index: 6, name: '斗师', needExp: 740, maxHp: 530, maxQi: 180, atk: 84, def: 30 },
  { index: 7, name: '大斗师', needExp: 960, maxHp: 660, maxQi: 210, atk: 104, def: 38 },
  { index: 8, name: '斗灵', needExp: 1240, maxHp: 820, maxQi: 240, atk: 128, def: 48 },
  { index: 9, name: '斗王', needExp: 1560, maxHp: 1020, maxQi: 280, atk: 156, def: 60 },
  { index: 10, name: '斗皇', needExp: 1960, maxHp: 1280, maxQi: 320, atk: 192, def: 76 },
  { index: 11, name: '斗宗', needExp: 2450, maxHp: 1620, maxQi: 360, atk: 238, def: 96 },
  { index: 12, name: '斗尊', needExp: 3200, maxHp: 2050, maxQi: 420, atk: 295, def: 120 },
];

export const RECIPES: RecipeDef[] = [
  { id: 'huqi', name: '回气丹', desc: '立即恢复 48% 气血的常备丹药（×2）', herbs: 2, cores: 0, silver: 0 },
  { id: 'juqi', name: '聚气散', desc: '服下直接获得 +120 修为', herbs: 2, cores: 1, silver: 15 },
  { id: 'pozhang', name: '破障丹', desc: '获得 +280 修为并回满气血与斗气', herbs: 3, cores: 2, silver: 40 },
  { id: 'huangji', name: '皇极丹', desc: '获得 +520 修为并回满气血与斗气', herbs: 4, cores: 3, silver: 80 },
];

export const UPGRADES: UpgradeDef[] = [
  { id: 'ruler', name: '玄重尺锻造', desc: '每级永久提升攻击 +10', maxLevel: 5, baseSilver: 35, baseCores: 1 },
  { id: 'armor', name: '青鳞软甲', desc: '每级永久提升防御 +5、气血上限 +35', maxLevel: 5, baseSilver: 30, baseCores: 1 },
  { id: 'flameArt', name: '焚诀心法', desc: '每级提升八极崩与异火莲华伤害 +18%', maxLevel: 5, baseSilver: 45, baseCores: 2 },
];

export const MAX_REALM_INDEX = REALMS.length - 1;

export function realmOf(index: number): RealmDef {
  return REALMS[Math.max(0, Math.min(REALMS.length - 1, index))];
}

export function upgradeCost(def: UpgradeDef, currentLevel: number): { silver: number; cores: number } {
  return {
    silver: def.baseSilver + currentLevel * 25,
    cores: def.baseCores + Math.floor(currentLevel / 2),
  };
}
