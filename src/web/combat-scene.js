import { mountBattlefield } from './battlefield.ts';
import { arenaFrame, screenPoint, tileSize } from '../render/arena.ts';
import { animateCombat } from './combat-motion.js';
export function drawCombatScene(list, entry, actor, transition, choose) {
  const b = actor.desert.battle;
  const frame = arenaFrame(b);
  const section = document.createElement('section');
  section.className = 'combat-scene';
  const board = document.createElement('div');
  board.className = 'combat-board';
  board.tabIndex = 0;
  board.setAttribute('aria-label', '赤砂峡谷战场，方向键或WASD移动，J攻击，K冲击，L闪避，空格调息');
  const svg = [
    '<svg viewBox="0 0 360 240" aria-hidden="true"><defs><linearGradient id="arenaSand" x2=".8" y2="1"><stop stop-color="#8d6445"/><stop offset="1" stop-color="#39272b"/></linearGradient></defs><rect class="combat-base" width="360" height="240" fill="url(#arenaSand)"/>',
  ];
  for (const { x, y, danger } of frame.cells) {
    svg.push(
      `<rect class="${danger ? 'combat-warning' : 'combat-base'}" x="${x * tileSize + 1}" y="${y * tileSize + 1}" width="38" height="38" rx="3" fill="${danger ? '#ed733977' : '#e6bb8711'}" stroke="${danger ? '#ffb88d' : '#d3ad6b22'}"/>`,
    );
  }
  svg.push('<g class="combat-base">');
  for (const { x, y } of frame.rocks)
    svg.push(
      `<path d="M${x * tileSize + 3} ${y * tileSize + 34}l7-22 13-8 13 20-3 10z" fill="#493f3c" stroke="#a58d75"/><path d="M${x * tileSize + 10} ${y * tileSize + 12}l13-8 2 18z" fill="#877363"/>`,
    );
  svg.push('<path d="M5 125l9-10v6h13v9H14v6z" fill="#9fcdad"/>');
  const { x: hx, y: hy } = screenPoint(frame.hero),
    { x: ex, y: ey } = screenPoint(frame.enemy);
  svg.push(
    `<g transform="translate(${hx} ${hy})"><g class="combat-hero-motion"><g class="combat-hero-body"><ellipse cy="13" rx="13" ry="5" fill="#0005"/><path d="M-7 12l2-16h10l8 16z" fill="#78b9bd"/><circle cy="-9" r="6" fill="#edd8af"/><path d="M-7-10q7-15 14 0" fill="#27272c"/><path d="M8 5l13-15" stroke="#f9e0a0" stroke-width="3"/></g></g></g>`,
  );
  svg.push(
    `<g transform="translate(${ex} ${ey})"><g class="combat-enemy-motion"><g class="combat-enemy-body"><ellipse cy="12" rx="16" ry="5" fill="#0005"/><ellipse rx="9" ry="12" fill="#c46b41" stroke="#e9ac69"/><path d="M-7-6l-9-6-3 8M7-6l9-6 3 8M-9 2l-10 5M9 2l10 5M-7 8l-9 10M7 8l9 10M0 10q19 16 16-3q-2-9-7-4" fill="none" stroke="#c98d5d" stroke-width="3"/></g></g></g></g></svg>`,
  );
  board.innerHTML = svg.join('');
  const gauges = document.createElement('div');
  gauges.className = 'combat-gauges';
  for (const [name, unit] of [
    ['你', b.hero],
    ['赤砂蝎', b.enemy],
  ]) {
    const label = document.createElement('label');
    label.textContent = `${name} ${unit.hp}/${unit.max}`;
    const meter = document.createElement('meter');
    meter.min = 0;
    meter.max = unit.max;
    meter.value = unit.hp;
    meter.setAttribute('aria-label', name + '气血');
    label.append(meter);
    gauges.append(label);
  }
  const summary = document.createElement('p');
  summary.className = 'combat-status';
  summary.setAttribute('aria-live', 'polite');
  summary.textContent =
    `斗气 ${b.hero.energy}/3　击伤 ${b.damage}　冲击 ${b.damage + 7}　第${b.tick}拍\n` +
    b.log.join('。');
  const controls = document.createElement('div');
  controls.className = 'combat-controls';
  const keys = {
    ArrowLeft: 'left',
    a: 'left',
    ArrowRight: 'right',
    d: 'right',
    ArrowUp: 'up',
    w: 'up',
    ArrowDown: 'down',
    s: 'down',
    j: 'attack',
    k: 'skill',
    l: 'dodge',
    ' ': 'rest',
  };
  const labels = {
    left: '← 左',
    right: '右 →',
    up: '↑ 上',
    down: '↓ 下',
    attack: '攻击 J',
    skill: '冲击 K',
    dodge: '闪避 L',
    rest: '调息',
    escape: '撤离',
  };
  const reason = document.createElement('p');
  reason.className = 'combat-status';
  const gap = Math.abs(b.hero.x - b.enemy.x) + Math.abs(b.hero.y - b.enemy.y);
  reason.textContent = `敌人${{ hunt: '正在逼近', windup: '正在蓄力，下一拍落钳', recover: '正在收招，可趁机行动' }[b.enemy.phase]}。冲击${b.hero.skill ? '冷却' + b.hero.skill + '拍' : b.hero.energy < 2 ? '缺少斗气' : gap > 3 ? '距离超过三格' : '可用'}，闪避${b.hero.dodge ? '冷却' + b.hero.dodge + '拍' : b.hero.energy < 1 ? '缺少斗气' : '可用'}。`;
  for (const [id, label] of Object.entries(labels)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    const index = entry.options.findIndex(({ option }) => option.f.combatAction === id);
    button.disabled = index < 0;
    button.title = index >= 0 ? entry.options[index].option.desc : '距离、斗气、冷却或障碍条件不足';
    button.onclick = () => choose(index);
    controls.append(button);
  }
  board.onkeydown = (e) => {
    const id = keys[e.key];
    if (!id) return;
    e.preventDefault();
    if (e.repeat) return;
    const i = entry.options.findIndex(({ option }) => option.f.combatAction === id);
    if (i >= 0) choose(i);
  };
  const note = document.createElement('p');
  note.className = 'combat-status';
  note.textContent =
    '橙色格是下一拍落钳范围。方向键 / WASD移动，J攻击，K冲击，L闪避。调息恢复1斗气。西侧可撤离，48拍后自动退场。';
  section.append(gauges, summary, board, controls, reason, note);
  list.prepend(section);
  if (transition) animateCombat(board, transition.before, b, transition.action);
  return mountBattlefield(board, frame, b, transition);
}
