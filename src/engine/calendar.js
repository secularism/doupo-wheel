export const DAYS_PER_YEAR = 360;
export const DAYS_PER_MONTH = 30;

/** @param {{day?: number}} state @param {{dt?: number, days?: number}} effect */
export function advanceCalendar(state, effect) {
  const years = effect.dt || 0;
  const days = effect.days || 0;
  if (!Number.isSafeInteger(years) || years < 0 || !Number.isSafeInteger(days) || days < 0)
    throw Error('行动耗时无效');
  const offset = (state.day || 0) + days;
  return { years: years + Math.floor(offset / DAYS_PER_YEAR), day: offset % DAYS_PER_YEAR };
}

/** @param {{year?: number | null, day?: number}} state */
export function dateLabel(state) {
  if (state.year == null) return '尚未降生';
  const day = state.day || 0;
  return `纪年${state.year}年 · ${Math.floor(day / DAYS_PER_MONTH) + 1}月${(day % DAYS_PER_MONTH) + 1}日`;
}
