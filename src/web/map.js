import { sites, detours } from '../story/explore.js';
import { route, cell, obstacles } from '../engine/routes.js';
export function drawMap(list, entry, actor) {
  const map = document.createElement('div');
  map.className = 'valley';
  map.tabIndex = 0;
  map.setAttribute('aria-label', '山河图，方向键移动，回车探访');
  const status = document.createElement('div');
  status.className = 'routeHint';
  status.setAttribute('aria-live', 'polite');
  const items = [...list.children],
    points = [...sites, ...detours.filter((d) => !actor.discoveries?.includes(d.name))];
  const xy = (i) => [(i % 9) * 40 + 20, Math.floor(i / 9) * 52 + 26];
  const position = (el, i) => {
    const [x, y] = xy(i);
    el.style.left = x / 3.6 + '%';
    el.style.top = y / 2.6 + '%';
  };
  map.innerHTML = `<svg viewBox="0 0 360 260" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id="terrain" x2=".25" y2="1"><stop stop-color="#455f55"/><stop offset="1" stop-color="#192d32"/></linearGradient>
 <g id="pine"><path fill="#122e2c" d="M0 -22L-7 -6H-4L-10 5H-2V10H2V5H10L4 -6H7Z"/><path fill="#63816a" d="M0 -22L-7 -6L0 -10Z"/></g></defs>
 <rect width="360" height="260" fill="url(#terrain)"/>
 <path fill="#68857555" d="M0 30Q95 75 137 41T300 64L360 135Q200 65 150 97T0 81Z"/>
 <path d="M242 -15Q170 60 222 130T125 274" stroke="#76a99b" stroke-width="21" fill="none"/>
 <path d="M242 -15Q170 60 222 130T125 274" stroke="#2a6471" stroke-width="16" fill="none"/>
 ${Array.from({ length: 45 }, (_, i) => {
   const [x, y] = xy(i);
   if (obstacles.has(i))
     return `<g transform="translate(${x} ${y})"><path fill="#223838" d="M-21 15L-6 -22L3 -9L8 -14L22 15Z"/><path fill="#afc7b5" d="M-14 -3L-6 -22L3 -9L8 -14L14 -2L7 -7L2 -2L-5 -12Z"/><use href="#pine" x="11" y="12"/></g>`;
   return `<circle cx="${x}" cy="${y}" r="2" fill="#e4d7ab66"/>`;
 }).join('')}
 <path d="M198 144l43 -26" stroke="#b88b55" stroke-width="12" stroke-dasharray="5 1"/>
 <polyline stroke="#ffe297" stroke-dasharray="5 4" stroke-width="3" fill="none"/></svg>`;
  const trace = map.querySelector('polyline'),
    avatar = document.createElement('span');
  avatar.className = 'walker';
  avatar.textContent = '◆';
  map.append(avatar);
  let current = cell(entry.slot.start.x, entry.slot.start.y),
    walking = false;
  const indexAt = (i) => points.findIndex((p) => cell(p.x, p.y) === i);
  const nodes = points.map((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = p.name;
    b.className = 'landmark' + (i >= sites.length ? ' sideQuest' : '');
    position(b, cell(p.x, p.y));
    b.onclick = () => go(p.x, p.y, true);
    map.append(b);
    return b;
  });
  function arrive() {
    const here = indexAt(current);
    nodes.forEach((n, i) => {
      n.classList.toggle('here', i === here);
      items[i].classList.toggle('arrived', i === here);
    });
    status.textContent =
      here < 0
        ? '点击地名自动寻路 · 山峰不可通行'
        : '抵达' + points[here].name + ' · 再点地名或按回车探访';
  }
  async function go(x, y, confirm = false) {
    if (walking || x < 0 || x > 8 || y < 0 || y > 4) return;
    const goal = cell(x, y),
      idx = indexAt(goal);
    if (goal === current && confirm && idx >= 0) return items[idx].click();
    const path = route(current, goal);
    if (!path.length) {
      status.textContent = '前方山势陡峭，请绕行';
      return;
    }
    nodes.forEach((n) => n.classList.remove('here'));
    walking = true;
    trace.setAttribute('points', path.map(xy).join(' '));
    status.textContent = '行进中 · ' + (path.length - 1) + ' 步';
    const fast = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const n of path.slice(1)) {
      if (!map.isConnected) return;
      current = n;
      position(avatar, current);
      if (!fast) await new Promise((resolve) => setTimeout(resolve, 125));
    }
    walking = false;
    arrive();
  }
  map.onclick = (e) => {
    if (e.target !== map) return;
    const r = map.getBoundingClientRect();
    go(
      Math.floor(((e.clientX - r.left) * 9) / r.width),
      Math.floor(((e.clientY - r.top) * 5) / r.height),
    );
  };
  map.onkeydown = (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) {
      e.preventDefault();
      map.focus();
      go((current % 9) + d[0], Math.floor(current / 9) + d[1]);
    } else if (e.key === 'Enter' && e.target === map && !walking) {
      e.preventDefault();
      items[indexAt(current)]?.click();
    }
  };
  position(avatar, current);
  arrive();
  list.prepend(map, status);
}
