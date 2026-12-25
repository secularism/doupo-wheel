import type { GameState, LineageRecord } from './types.ts';
export function lineageOf(s: GameState): LineageRecord | undefined {
  if (!s.sect && !s.protege && !s.oldSect) return s.ancestry;
  const h = s.oldSect;
  if (h)
    return {
      sect: Math.min(9, Math.max(s.sect || 0, Math.floor(h.power / 15))),
      pupil: Math.min(9, s.pupil || s.ancestry!.pupil),
      heir: s.protege || s.ancestry!.heir || '守山人',
      path: s.ancestry!.path,
      generation: Math.min(9999, h.generation),
      trust: h.trust,
      verdict: h.verdict || '未决',
    };
  return {
    sect: Math.min(9, s.sect || 0),
    pupil: Math.min(9, s.pupil || 0),
    heir: s.protege || '',
    path: s.vocation || '随缘',
  };
}
export function validLineage(input: unknown): input is LineageRecord | undefined {
  const value = input as LineageRecord | undefined;
  if (value === undefined) return true;
  return (
    !!value &&
    ((value.generation === undefined && value.trust === undefined && value.verdict === undefined) ||
      (Number.isInteger(value.generation) &&
        value.generation! >= 2 &&
        value.generation! <= 9999 &&
        Number.isInteger(value.trust) &&
        Math.abs(value.trust!) <= 100 &&
        ['未决', '同盟', '独立', '决裂', '归隐'].includes(value.verdict!))) &&
    [value.sect, value.pupil].every((n) => Number.isInteger(n) && n >= 0 && n <= 9) &&
    [value.path, value.heir].every(
      (t) => typeof t === 'string' && t.length <= 32 && !/[\r\n<>]/.test(t),
    ) &&
    !!(value.sect || value.heir)
  );
}
export function inscription(h: LineageRecord) {
  return [
    h.generation && `第${h.generation}世 · ${h.verdict}`,
    h.path + '一脉',
    h.sect && `山门 ${h.sect} 阶`,
    h.heir && `${h.heir}守祠 · ${h.pupil} 阶`,
  ]
    .filter(Boolean)
    .join('　');
}
