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

export const MARK_LABELS: Record<string, string> = {
  丹心: '感知＋2',
  余烬: '修炼＋7%',
  兽魂: '防御＋9',
  道心: '破境＋4',
  故人: '免死一次',
  商印: '商金＋30',
  劫痕: '防御＋6',
  长明: '感知＋1',
  静修: '修炼＋5%',
  行囊: '商金＋15',
};

export function earnedMarks(s: GameState, beast: boolean) {
  const earned: Record<string, string> = {};
  if (s.pill >= 3) earned.丹心 = '炼药术达到' + s.pill + '品';
  if (s.fires.length) earned.余烬 = '收服' + s.fires[0];
  if (beast) earned.兽魂 = (s.species || s.route) + '出身';
  if (s.rank >= 7) earned.道心 = beast ? '修至七阶以上' : '修至斗宗以上';
  if (s.friend || s.yanFriend || s.successor) {
    earned.故人 = s.friend || s.yanFriend ? '结识挚友' + (s.friend || '萧炎') : '传承有继';
  }
  if (s.silver >= 40) earned.商印 = '留下' + s.silver + '商金';
  return earned;
}

export function endingSummary(s: GameState, realm: string, beast: boolean, unlocked: string[] = []) {
  const natural = s.endKind === 'natural';
  const fallen = !!s.fallen && !s.reborn;
  const died = s.dead || fallen || natural;
  const kind = natural ? '寿终正寝' : fallen ? '残魂落幕' : died ? '遇险陨落' : '此生归宿';
  const cause = (fallen ? s.fallen! : s.ending).replace(/，止步.*$/, '');
  const identity = s.species || s.clan || s.route || '身世未明';
  const highlights = [
    fallen && !s.ending.startsWith(s.fallen!) && s.ending,
    s.fires.length && '收服异火 · ' + s.fires.join('、'),
    s.protege && '传人 · ' + s.protege,
    s.pill > 0 && '炼药术 · ' + s.pill + '品',
    s.friend && '挚友 · ' + s.friend,
    s.method && '主修 · ' + s.method,
    s.traits?.length && '命格 · ' + s.traits.join('、'),
    s.path && '修行 · ' + s.path,
  ].filter((line): line is string => !!line).slice(0, 3);

  const options: { name: string; source: string; effect: string }[] = [];
  function offer(name: string, source: string) {
    if (Object.hasOwn(MARK_LABELS, name) && !options.some((option) => option.name === name)) {
      options.push({ name, source, effect: MARK_LABELS[name] });
    }
  }
  if (natural) offer('长明', '寿终留下的感悟');
  else if (died) offer('劫痕', '从陨落中汲取教训');
  else offer('静修', '此生修行心得');
  for (const [name, source] of Object.entries(earnedMarks(s, beast))) offer(name, source);
  if (options.length === 1) offer('行囊', '前世留下的盘缠');
  for (const name of unlocked) offer(name, '历世已解锁');
  return { kind, cause, died, identity, realm: realm || '未入阶', highlights, options };
}
