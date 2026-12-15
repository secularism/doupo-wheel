import { inscription } from '../engine/heritage.js';
import { qChoice, buff } from '../engine/options.js';
export function* homecoming(s, parent) {
  const old = s.ancestry;
  const rank = Math.min(3, Math.ceil(old.sect / 2));
  const student = Math.min(3, 1 + Math.floor(old.pupil / 3));
  const same = s.vocation === old.path;
  const result = (name, details = {}) => ({ set: { inheritance: name, ...details } });
  yield qChoice(
    'homecoming',
    '旧山门 · 一纸家书',
    [
      old.sect &&
        buff(
          '重开旧山门',
          { silver: 5 * rank },
          1,
          result('复宗', { sect: rank }),
          `修复 ${rank} 阶山门，恢复经营`,
        ),
      old.heir &&
        buff(
          '接回守祠人后裔',
          { pass: 2 },
          1,
          result('接引', {
            protege: s.protege || '守祠人之后',
            successor: true,
            pupil: s.pupil + student,
          }),
          `弟子历练增加 ${student} 阶`,
        ),
      buff(
        '研读旧世手札',
        { sense: same ? 3 : 1, rate: same ? 8 : 4 },
        1,
        result('研读'),
        same ? '志向相同，读懂了批注' : '从前世笔记中另有所悟',
      ),
      buff('封存山门，留待日后', { armor: 3 }, 1, result('封存'), '游历古祠时有机会取回宝匣'),
    ],
    parent,
    `石阶尽头，一盏灯还亮着。碑文记载了你的前世。\n${inscription(old)}\n${s.echo}`,
  );
}
export function relic(s) {
  const h = s.ancestry;
  const sealed = s.inheritance === '封存';
  const gain = sealed ? { ward: 1, silver: 10 + 2 * h.sect } : { pass: 2 + Math.floor(h.pupil / 3) };
  return buff(
    sealed ? '启封前世宝匣' : '寻回门派印信',
    gain,
    sealed ? 150 : 50,
    { set: { relic: true } },
    '前世' + h.path + '一脉的遗物',
  );
}
