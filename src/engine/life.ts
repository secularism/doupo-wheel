import type { GameState, LineageRecord, PendingTurn, SessionSavePack, StatKey, Story, WheelLifeLike } from './types.ts';
import { CURRENT_REVISION } from './revision.ts';
import { validLineage } from './heritage.ts';
import { apply, consequence } from './effects.ts';
import { outing, addOuting } from './../story/paths.js';
import { run } from './run.ts';
import { marks } from './../story/alchemy.js';
import { random, initial } from './stats.ts';
class Life implements WheelLifeLike {
  declare seed: number;
  declare cursor: number;
  declare mark: string;
  declare past: string;
  declare trace: SessionSavePack['trace'];
  declare lines: string[];
  declare state: GameState;
  declare count: number;
  declare gen: Story;
  declare step: ReturnType<Story['next']>;
  declare pending: PendingTurn | null;

  constructor(seed = Math.floor(random() * 4294967296), mark = '', past = '', ancestry?: LineageRecord) {
    if (!validLineage(ancestry)) throw Error('前世传承格式不符');
    this.seed = this.cursor = seed;
    this.mark = mark;
    this.past = past;
    this.trace = [];
    this.lines = [];
    this.state = initial();
    this.state.mark = mark;
    this.state.echo = past;
    if (ancestry) this.state.ancestry = { ...ancestry };
    if (mark) for (const [k, v] of Object.entries(marks[mark as keyof typeof marks])) this.state[k as StatKey]! += v;
    this.count = 0;
    this.gen = run(this.state, () => this.roll());
    this.step = this.gen.next();
    this.pending = null;
  }
  roll() {
    let t = (this.cursor = (this.cursor + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  pack(): SessionSavePack {
    return {
      rulesRevision: CURRENT_REVISION,
      seed: this.seed,
      mark: this.mark,
      past: this.past,
      ...(this.state.ancestry ? { ancestry: { ...this.state.ancestry } } : {}),
      trace: this.trace,
    };
  }
  static restore(data: SessionSavePack) {
    if (
      (data.rulesRevision !== undefined && data.rulesRevision !== CURRENT_REVISION) ||
      !Number.isInteger(data.seed) ||
      data.seed < 0 ||
      data.seed > 4294967295 ||
      !Array.isArray(data.trace) ||
      data.trace.length > 6000 ||
      ![...Object.keys(marks), ''].includes(data.mark) ||
      typeof data.past !== 'string' ||
      data.past.length > 100
    )
      throw Error('存档格式不符');
    const l = new Life(data.seed, data.mark, data.past, data.ancestry);
    for (const row of data.trace) {
      const p = l.peek();
      if (
        !p ||
        !Array.isArray(row) ||
        p.slot.id !== row[0] ||
        !Number.isInteger(row[1]) ||
        !p.options[row[1]] ||
        (!p.slot.choose && p.index !== row[1])
      )
        throw Error('轮次不符');
      if (p.slot.choose) l.choose(row[1]);
      l.commit();
    }
    return l;
  }
  peek(): PendingTurn | null {
    if (this.pending) return this.pending;
    if (this.step.done) return null;
    const slot = this.step.value,
      s = this.state;
    const all = slot.options;
    let menu = [...all];
    const random = () => this.roll();
    const visit = outing(s, slot.id, random);
    const limit =
      slot.id === 'era'
        ? 48
        : slot.id === 'meet'
          ? visit
            ? 11
            : 12
          : slot.id === 'art' || slot.id === 'awake'
            ? 14
            : 22;
    if (menu.length > limit) {
      const pinned = menu.filter((x) => x.f.next),
        others = menu.filter((x) => !x.f.next);
      for (let j = others.length - 1; j > 0; j--) {
        let k = Math.floor(random() * (j + 1));
        [others[j], others[k]] = [others[k], others[j]];
      }
      menu = others.slice(0, limit - pinned.length).concat(pinned);
    }
    if (visit) menu = addOuting(s, menu, visit);
    if (
      menu.length < (slot.choose ? 1 : 2) ||
      new Set(menu.map((x) => x.label)).size !== menu.length ||
      menu.some((x) => !(x.w > 0) || !x.label)
    )
      throw Error('无效轮面 ' + slot.id);
    const total = menu.reduce((a, x) => a + x.w, 0),
      roll = random() * total;
    let acc = 0;
    const index = menu.findIndex((x) => (acc += x.w) > roll);
    const options = menu.map((x) => ({ option: x, weight: x.w }));
    const item = menu[index],
      after = apply(s, item),
      effect = consequence(s, after, item);
    if (!effect) throw Error('未标明效果 ' + slot.id + ' ' + item.label);
    return (this.pending = { slot, options, index, after, effect });
  }
  choose(idx: number) {
    if (!this.pending) this.peek();
    const p = this.pending;
    if (!p?.slot.choose || !Number.isInteger(idx) || idx < 0 || idx >= p.options.length)
      throw Error('无法选择此项');
    const item = p.options[idx].option,
      after = apply(this.state, item),
      effect = consequence(this.state, after, item);
    p.index = idx;
    p.after = after;
    p.effect = effect;
  }
  commit() {
    const p = this.pending;
    if (!p) return;
    const item = p.options[p.index].option,
      round = ++this.count;
    if (p.slot.parent && (p.slot.parent < 1 || p.slot.parent >= round))
      throw Error('前置无效 ' + p.slot.id);
    this.trace.push([p.slot.id, p.index]);
    this.lines.push(
      `${round}. ${p.after.age ?? '未知'}岁 · ${p.slot.title}：${item.label} ｜ ${p.effect}`,
    );
    Object.assign(this.state, p.after);
    this.step = this.gen.next({ ...item, round });
    if (this.step.done !== this.state.ended) throw Error('终止条件不符 ' + p.slot.id);
    this.pending = null;
  }
}

export { Life };
