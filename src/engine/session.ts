import { randomStep } from './random-step.ts';
import type { SessionSavePack, SessionView, RulesModule, WheelLifeLike } from './types.ts';
import { sessionRules } from './session-rules.ts';
import { CURRENT_REVISION } from './revision.ts';
// 只返回可序列化的表现层数据。随机结果到 commit 后才公开。
export class Session {
  #life: WheelLifeLike;
  #rules: RulesModule;
  #revision: number;
  constructor(pack?: SessionSavePack) {
    this.#revision = pack ? (pack.rulesRevision ?? 40) : CURRENT_REVISION;
    this.#rules = sessionRules.get(this.#revision)!;
    if (!this.#rules) throw Error('不支持的单局规则版本');
    this.#life = pack ? this.#rules.Life.restore(pack) : new this.#rules.Life();
  }
  save(): SessionSavePack & { rulesRevision: number } {
    return JSON.parse(JSON.stringify({ ...this.#life.pack(), rulesRevision: this.#revision }));
  }
  view(): SessionView {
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
              destination:
                option.f.desertTo ||
                option.f.academyTo ||
                option.f.jiamaTo ||
                option.f.beastTo ||
                option.f.centralTo ||
                option.f.upperTo,
              ...(p.slot.choose && option.f.combatAction ? { combatAction: option.f.combatAction } : {}),
            })),
          }
        : null,
    };
  }
  advanceRandom(round: number) {
    if (round !== this.#life.count) throw Error('过期操作');
    const turn = randomStep(this.#life);
    return { title: turn.slot.title, label: turn.options[turn.index].option.label, effect: turn.effect };
  }
  advance(round: number, index?: number) {
    const l = this.#life;
    if (round !== l.count) throw Error('过期操作');
    const p = l.peek();
    if (!p) throw Error('本局已结束');
    if (p.slot.choose) {
      if (!Number.isInteger(index) || !p.options[index!]) throw Error('选项无效');
      l.choose(index!);
    } else if (index !== undefined) throw Error('此轮由转盘决定');
    l.commit();
    return { selected: p.index, effect: p.effect, view: this.view() };
  }
}
