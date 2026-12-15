import { q, qChoice, buff } from '../engine/options.js';
import { clamp } from '../engine/stats.js';
const bounded = (n) => clamp(n, 0, 100);
function change(h, power, trust, text, patch = {}) {
  return {
    ...h,
    power: bounded(h.power + power),
    trust: clamp(h.trust + trust, -100, 100),
    log: [...h.log, text].slice(-6),
    ...patch,
  };
}
export function ageHouse(h, years, age) {
  const time = h.remainder + years,
    seasons = Math.floor(time / 3);
  const result = { ...h, remainder: time % 3 };
  if (!seasons || h.verdict === '归隐') return result;
  const delta = seasons * (h.trust < 0 ? -3 : h.trust >= 25 ? 5 : 2);
  const power = bounded(h.power + delta);
  if (power === h.power) return result;
  const text = `${age}岁 · ${delta > 0 ? '门人招收新徒' : '门人离散'}，门势 ${h.power} → ${power}`;
  return change(result, delta, 0, text);
}
export function houseReport(h) {
  return [
    `第 ${h.generation} 世　${h.path}一脉 · ${h.verdict || '待会盟'}`,
    `执事　${h.caretaker}`,
    `门势 ${h.power} / 100　信任 ${h.trust}`,
    ...h.log,
    h.verdict === '同盟' && !h.aid
      ? '山野休整时可请旧门护道一次。'
      : h.verdict === '决裂'
        ? '备齐 20 商金，休整时可偿还旧债。'
        : !h.verdict
          ? '门势和信任影响会盟。每过三年，信任为负时门人离散。'
          : '',
  ]
    .filter(Boolean)
    .join('\n');
}
export function* summons(s, parent) {
  const a = s.ancestry,
    generation = (a.generation || 1) + 1;
  const h = {
    generation,
    path: a.path,
    caretaker: a.heir ? `${a.heir}一脉` : '藏经阁执事',
    power: bounded(12 + 6 * a.sect + 4 * a.pupil),
    trust:
      Math.trunc((a.trust || 0) / 2) + ({ 复宗: 12, 接引: 20, 研读: 5, 封存: -8 }[s.inheritance] || 0),
    remainder: 0,
    log: [`${s.age}岁 · ${s.inheritance}，${a.verdict ? '前世两门' + a.verdict : '故人重聚'}`],
  };
  const option = (title, d, p, t, story) =>
    buff(
      title,
      d,
      1,
      { set: { oldSect: change(h, p, t, story) } },
      `门势 ${p > 0 ? '+' : ''}${p} · 信任 ${t > 0 ? '+' : ''}${t}`,
    );
  yield qChoice(
    'summons',
    '故人归山 · 雪夜叩门',
    [
      option('留下抄录散卷', { sense: 1 }, 6, 12, '你与执事对坐到天亮，补齐了散卷。'),
      s.silver >= 15 &&
        option('赎回寄卖的门匾', { silver: -15 }, 18, 25, '铜匾重新挂上山门，旧徒循名归来。'),
      s.herbs >= 2 && option('为病徒送药', { herbs: -2 }, 10, 30, '病徒痊愈，自请守山。'),
      option('拿走最后一箱商金', { silver: 25 }, -12, -45, '你带走窖银，守山人只好典当冬衣。'),
      option('劝门人迁居山下', { armor: 5 }, -6, 5, '旧徒迁入山下村落，替乡人守夜。'),
    ],
    parent,
    `雪里站着${h.caretaker}的传人。他把一册浸湿的账本递给你。\n“山上还有十七户人家。天亮前，得有人拿个主意。”\n门势 ${h.power} · 信任 ${h.trust}，两项都会影响稍后的会盟。`,
  );
}
export function* reckoning(s, parent) {
  const h = s.oldSect;
  const chance = clamp(Math.round(25 + h.power / 2 + h.trust + (s.vocation === h.path ? 10 : 0)), 5, 95);
  const verdict = (v, t, story) => ({ set: { oldSect: change(h, 0, t, story, { verdict: v }) } });
  const turn = yield qChoice(
    'assembly',
    '山门大会 · 半枚旧印',
    [
      buff('合印，请众人表决', {}, 1, { next: 'vote' }, `同盟机会 ${chance}%，失败将决裂`),
      buff(
        '交还账册，各立门户',
        { pass: 2 },
        1,
        verdict('独立', 10, '两门各自立派，约定互通书信。'),
        '两门独立，信任 +10',
      ),
      buff(
        '封印归山，不问世事',
        { sense: 2 },
        1,
        verdict('归隐', 0, '旧印埋入松下，门人不再招徒。'),
        '归隐后门势不再变化',
      ),
    ],
    parent,
    `执事将半枚旧印摆在案上。“师祖留下的另一半，可还在你手里？”\n${h.log.at(-1)}\n门势 ${h.power} · 信任 ${h.trust} · 同志向额外增加 10 个百分点。`,
  );
  if (turn.f.next !== 'vote') return;
  yield q(
    'vote',
    '旧印重合 · 门人表决',
    [
      buff(
        '百灯齐明，订立同盟',
        { pass: 4 },
        chance,
        verdict('同盟', 20, '一盏盏灯亮了起来，守山人结为同盟。'),
        '休整时可请旧门护道一次',
      ),
      buff(
        '众人离席，两门决裂',
        { armor: -3 },
        100 - chance,
        verdict('决裂', -40, '执事熄了灯，留下二十商金的旧账。'),
        '休整时可用 20 商金化解旧怨',
      ),
    ],
    turn.round,
    `同盟机会 ${chance}%`,
  );
}
