import { Life } from '../src/engine/life.ts';
export function oldSchool(Engine = Life) {
  const l = new Engine(1);
  while (!l.state.ended) {
    const p = l.peek();
    if (p.slot.choose) {
      const idx = p.options.findIndex(
        (x) => x.option.label === (!l.state.sect ? '创立山门' : '开门收徒'),
      );
      l.choose(p.slot.id === 'mode' ? 1 : Math.max(0, idx));
    }
    l.commit();
    if (l.count > 4000) throw Error('回合越界');
  }
  return l;
}
