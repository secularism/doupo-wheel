import { WheelLife } from './index.js';
import { WheelLife as v40 } from '../compat/v40.js';
import { WheelLife as v41 } from '../compat/v41.js';
import { WheelLife as v42 } from '../compat/v42.js';
import { WheelLife as v43 } from '../compat/v43.js';
import { WheelLife as v46 } from '../compat/v46.js';
import { WheelLife as v45 } from '../compat/v45.js';
import { WheelLife as v44 } from '../compat/v44.js';
// 只返回可序列化的表现层数据。随机结果到 commit 后才公开。
export class Session {
  #life;
  #rules;
  #revision;
  constructor(pack) {
    this.#revision = pack ? (pack.rulesRevision ?? 40) : 47;
    if (![40, 41, 42, 43, 44, 45, 46, 47].includes(this.#revision)) throw Error('不支持的单局规则版本');
    this.#rules =
      this.#revision === 46
        ? v46
        : this.#revision === 40
          ? v40
          : this.#revision === 41
            ? v41
            : this.#revision === 42
              ? v42
              : this.#revision === 43
                ? v43
                : this.#revision === 44
                  ? v44
                  : this.#revision === 45
                    ? v45
                    : WheelLife;
    this.#life = pack ? this.#rules.Life.restore(pack) : new WheelLife.Life();
  }
  save() {
    return JSON.parse(JSON.stringify({ ...this.#life.pack(), rulesRevision: this.#revision }));
  }
  view() {
    const l = this.#life,
      p = l.peek();
    return {
      round: l.count,
      actor: JSON.parse(JSON.stringify(l.state)),
      event: p
        ? {
            id: p.slot.id,
            title: p.slot.title,
            choice: !!p.slot.choose,
            why: p.slot.why,
            start: p.slot.start ? { ...p.slot.start } : undefined,
            scene: p.slot.scene ? { ...p.slot.scene } : undefined,
            options: p.options.map(({ option, weight }, index) => ({
              index,
              label: option.label,
              weight,
              description: option.desc,
              effect: p.slot.choose ? this.#rules.preview(l.state, option) : undefined,
              destination: option.f.desertTo,
            })),
          }
        : null,
    };
  }
  advance(round, index) {
    const l = this.#life;
    if (round !== l.count) throw Error('过期操作');
    const p = l.peek();
    if (!p) throw Error('本局已结束');
    if (p.slot.choose) {
      if (!Number.isInteger(index) || !p.options[index]) throw Error('选项无效');
      l.choose(index);
    } else if (index !== undefined) throw Error('此轮由转盘决定');
    l.commit();
    return { selected: p.index, effect: p.effect, view: this.view() };
  }
}
