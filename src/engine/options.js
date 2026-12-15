import { plus } from './stats.js';
import { prop } from './odds.js';
const q = (id, title, options, parent = 0, why = '') => ({
  id,
  title,
  options: options.filter(Boolean).filter((o) => o.w > 0),
  parent: parent || null,
  why,
});
const qChoice = (id, title, options, parent = 0, why = '') => ({
  id,
  title,
  options: options.filter(Boolean).filter((o) => o.w > 0),
  parent: parent || null,
  why,
  choose: true,
});
function o(label, f, w = 1, desc = '') {
  return { label, f, w, desc };
}
function buff(name, d, w = 1, extra = {}, desc = '') {
  return o(name, { d, ...extra }, w, desc);
}
const skill = (name, d, w = 1, extra = {}, desc = '') =>
  buff(name, d, w, { skill: name, ...extra }, desc);
const field = (name, key, value, desc, w = 1, d) =>
  o(name, { set: { [key]: value }, ...(d ? { d } : {}) }, w, desc);
const optionsOf = (obj, key, extra = () => ({})) =>
  Object.entries(obj).map(([name, d]) => buff(name, d, 1, { set: { [key]: name }, ...extra(name) }));
function xp(s, label, p, w = 1, extras = {}, desc = '') {
  let v = prop(s, p);
  if (p < 0) {
    if (!s.exp) return null;
    v = -Math.min(v, s.exp);
  }
  return o(label + '，修为' + plus(v), { xp: v, ...extras }, w, desc);
}
function die(s, reason, w = 1) {
  if (s.ward > 0) return o(reason + '，免死一次', { d: { ward: -1 } }, w, '免死次数－1，继续修炼');
  return o(reason + '，身亡', { death: reason }, w, '身亡，停止抽取');
}

export { o, q, buff, field, skill, optionsOf, xp, die, qChoice };
