import { WheelLife } from './index.js';
// 只返回可序列化的表现层数据。随机结果到 commit 后才公开。
export class Session {
  #life;
  constructor(pack) {
    this.#life = pack ? WheelLife.Life.restore(pack) : new WheelLife.Life();
  }
  save() {
    return JSON.parse(JSON.stringify(this.#life.pack()));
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
            options: p.options.map(({ option, weight }, index) => ({
              index,
              label: option.label,
              weight,
              description: option.desc,
              effect: p.slot.choose ? WheelLife.preview(l.state, option) : undefined,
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
