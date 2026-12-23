import { screenPoint, tileSize } from '../render/arena.ts';
// 表现层只读取前后快照。动画中断不改变已提交的战斗结果。
export function animateCombat(board, before, after, action) {
  if (
    !before ||
    after.tick !== before.tick + 1 ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return;
  const svg = board.querySelector('svg');
  const move = (selector, a, b) => {
    const node = board.querySelector(selector);
    if (a.x !== b.x || a.y !== b.y)
      node.animate(
        [
          { transform: `translate(${(a.x - b.x) * tileSize}px, ${(a.y - b.y) * tileSize}px)` },
          { transform: 'translate(0,0)' },
        ],
        { duration: 220, easing: 'ease-out' },
      );
  };
  move('.combat-hero-motion', before.hero, after.hero);
  move('.combat-enemy-motion', before.enemy, after.enemy);
  const pulse = (selector, frames) =>
    board.querySelector(selector)?.animate(frames, { duration: 280, easing: 'ease-out' });
  if (action === 'attack')
    pulse('.combat-hero-body', [
      { transform: 'rotate(0deg)' },
      { transform: 'rotate(-22deg) translate(7px,0)' },
      { transform: 'rotate(0deg)' },
    ]);
  if (action === 'dodge')
    pulse('.combat-hero-body', [
      { opacity: 1 },
      { opacity: 0.2, transform: 'translate(-10px,0)' },
      { opacity: 1 },
    ]);
  if (after.hero.hp < before.hero.hp)
    pulse('.combat-hero-body', [{ filter: 'brightness(3)' }, { filter: 'brightness(1)' }]);
  if (after.enemy.hp < before.enemy.hp)
    pulse('.combat-enemy-body', [{ filter: 'brightness(3)' }, { filter: 'brightness(1)' }]);
  const effect = (tag, attrs, frames, duration = 330) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    svg.append(el);
    const animation = el.animate(frames, { duration, easing: 'ease-out', fill: 'forwards' });
    animation.finished.then(() => el.remove()).catch(() => el.remove());
  };
  if (action === 'skill')
    effect(
      'line',
      {
        x1: screenPoint(after.hero).x,
        y1: screenPoint(after.hero).y,
        x2: screenPoint(after.enemy).x,
        y2: screenPoint(after.enemy).y,
        stroke: '#9be5f0',
        'stroke-width': 8,
        'stroke-linecap': 'round',
      },
      [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }],
    );
  if (before.enemy.phase === 'windup')
    effect(
      'circle',
      {
        cx: screenPoint(before.enemy.aim).x,
        cy: screenPoint(before.enemy.aim).y,
        r: 46,
        fill: '#ff9b4a44',
        stroke: '#ffb47a',
        'stroke-width': 3,
      },
      [{ opacity: 1 }, { opacity: 0 }],
      400,
    );
  for (const [key, color] of [
    ['hero', '#ffa98a'],
    ['enemy', '#fff0b4'],
  ]) {
    const damage = before[key].hp - after[key].hp;
    if (damage <= 0) continue;
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', screenPoint(after[key]).x);
    text.setAttribute('y', after[key].y * tileSize);
    text.setAttribute('fill', color);
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('font-size', '18');
    text.textContent = '−' + damage;
    svg.append(text);
    text
      .animate(
        [
          { transform: 'translateY(0)', opacity: 1 },
          { transform: 'translateY(-18px)', opacity: 0 },
        ],
        { duration: 650, fill: 'forwards' },
      )
      .finished.then(() => text.remove())
      .catch(() => text.remove());
  }
}
