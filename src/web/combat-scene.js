import { arena } from '../engine/skirmish.js';
export function drawCombatScene(list, entry, actor) {
  const actions = [...list.children],
    b = actor.desert.battle;
  const section = document.createElement('section');
  section.className = 'combat-scene';
  const board = document.createElement('div');
  board.className = 'combat-board';
  board.tabIndex = 0;
  board.setAttribute('aria-label', '赤砂峡谷战场，方向键或WASD移动，J攻击，K冲击，L闪避，空格调息');
  const svg = [
    '<svg viewBox="0 0 360 240" aria-hidden="true"><defs><linearGradient id="arenaSand" x2=".8" y2="1"><stop stop-color="#8d6445"/><stop offset="1" stop-color="#39272b"/></linearGradient></defs><rect width="360" height="240" fill="url(#arenaSand)"/>',
  ];
  for (let y = 0; y < arena.height; y++)
    for (let x = 0; x < arena.width; x++) {
      const danger = b.enemy.aim && Math.abs(x - b.enemy.aim.x) + Math.abs(y - b.enemy.aim.y) <= 1;
      svg.push(
        `<rect x="${x * 40 + 1}" y="${y * 40 + 1}" width="38" height="38" rx="3" fill="${danger ? '#ed733977' : '#e6bb8711'}" stroke="${danger ? '#ffb88d' : '#d3ad6b22'}"/>`,
      );
    }
  for (const [x, y] of arena.rocks)
    svg.push(
      `<path d="M${x * 40 + 3} ${y * 40 + 34}l7-22 13-8 13 20-3 10z" fill="#493f3c" stroke="#a58d75"/><path d="M${x * 40 + 10} ${y * 40 + 12}l13-8 2 18z" fill="#877363"/>`,
    );
  svg.push('<path d="M5 125l9-10v6h13v9H14v6z" fill="#9fcdad"/>');
  const hx = b.hero.x * 40 + 20,
    hy = b.hero.y * 40 + 20,
    ex = b.enemy.x * 40 + 20,
    ey = b.enemy.y * 40 + 20;
  svg.push(
    `<g transform="translate(${hx} ${hy})"><ellipse cy="13" rx="13" ry="5" fill="#0005"/><path d="M-7 12l2-16h10l8 16z" fill="#78b9bd"/><circle cy="-9" r="6" fill="#edd8af"/><path d="M-7-10q7-15 14 0" fill="#27272c"/><path d="M8 5l13-15" stroke="#f9e0a0" stroke-width="3"/></g>`,
  );
  svg.push(
    `<g transform="translate(${ex} ${ey})"><ellipse cy="12" rx="16" ry="5" fill="#0005"/><ellipse rx="9" ry="12" fill="#c46b41" stroke="#e9ac69"/><path d="M-7-6l-9-6-3 8M7-6l9-6 3 8M-9 2l-10 5M9 2l10 5M-7 8l-9 10M7 8l9 10M0 10q19 16 16-3q-2-9-7-4" fill="none" stroke="#c98d5d" stroke-width="3"/></g></svg>`,
  );
  board.innerHTML = svg.join('');
  const summary = document.createElement('p');
  summary.className = 'combat-status';
  summary.setAttribute('aria-live', 'polite');
  summary.textContent =
    `你 ${b.hero.hp}/${b.hero.max}　斗气${b.hero.energy}/3　赤砂蝎 ${b.enemy.hp}/${b.enemy.max}　第${b.tick}拍\n` +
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
  for (const [id, label] of Object.entries(labels)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    const index = entry.options.findIndex(({ option }) => option.f.combatAction === id);
    button.disabled = index < 0;
    button.title = index >= 0 ? entry.options[index].option.desc : '距离、斗气、冷却或障碍条件不足';
    button.onclick = () => actions[index]?.click();
    controls.append(button);
  }
  board.onkeydown = (e) => {
    const id = keys[e.key];
    if (!id) return;
    e.preventDefault();
    if (e.repeat) return;
    const i = entry.options.findIndex(({ option }) => option.f.combatAction === id);
    if (i >= 0) actions[i].click();
  };
  const note = document.createElement('p');
  note.className = 'combat-status';
  note.textContent =
    '橙色格是下一拍落钳范围。方向键 / WASD移动，J攻击，K冲击，L闪避。停止操作时战场暂停，关闭面板不会丢失已执行行动。';
  section.append(summary, board, controls, note);
  list.prepend(section);
}
