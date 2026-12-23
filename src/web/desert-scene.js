import { desertSites, desertRoads, desertSite, desertRoadCells } from '../data/desert-atlas.js';

export function drawDesertScene(list, entry, actor) {
  const actions = list.querySelectorAll('.choice-btn'),
    d = actor.desert;
  const section = document.createElement('section');
  section.className = 'desert-scene';
  const map = document.createElement('div');
  map.className = 'desert-map';
  map.tabIndex = 0;
  map.setAttribute(
    'aria-label',
    '塔戈尔沙漠，点击相邻地点沿道路行走，再次确认后消耗日期抵达。方向键选择道路，回车确认',
  );
  const xy = ([x, y]) => [x * 24 + 12, y * 24 + 12];
  const point = (id) => xy([desertSite(id).x, desertSite(id).y]).join(',');
  map.innerHTML = `<svg viewBox="0 0 336 264" aria-hidden="true">
    <defs><linearGradient id="sand" x2=".8" y2="1"><stop stop-color="#d7ac69"/><stop offset="1" stop-color="#65412e"/></linearGradient></defs>
    <rect width="336" height="264" fill="url(#sand)"/>
    <path d="M-30 28Q65 80 147 20T390 40M-20 102Q50 45 161 112T390 110M-20 188Q90 134 181 197T380 185" fill="none" stroke="#f5d19755" stroke-width="22"/>
    <path d="M246 0l20 65 48 20-8-63z" fill="#543a31"/>
    ${desertRoads
      .map(
        ([a, b]) =>
          `<polyline points="${desertRoadCells(a, b)
            .map(xy)
            .map((p) => p.join(','))
            .join(' ')}" fill="none" stroke="#fbe2a088" stroke-width="2" stroke-dasharray="3 3"/>`,
      )
      .join('')}
    <ellipse cx="156" cy="133" rx="17" ry="10" fill="#457c7b"/>
    <polyline class="desert-path" fill="none" stroke="#fff2b5" stroke-width="4"/>
  </svg>`;
  const status = document.createElement('p');
  status.className = 'desert-status';
  status.setAttribute('aria-live', 'polite');
  const walker = document.createElement('span');
  walker.className = 'desert-walker';
  walker.textContent = '◆';
  const position = (el, id) => {
    const p = desertSite(id);
    el.style.left = ((p.x * 24 + 12) / 336) * 100 + '%';
    el.style.top = ((p.y * 24 + 12) / 264) * 100 + '%';
  };
  position(walker, d.node);
  map.append(walker);
  let selected = null,
    walking = false;
  const destinationItems = entry.options
    .map(({ option }, i) => ({ to: option.f.desertTo, index: i }))
    .filter((a) => a.to);
  const confirm = document.createElement('button');
  confirm.type = 'button';
  confirm.disabled = true;
  confirm.textContent = '选择相邻地点';
  confirm.onclick = () => {
    if (!walking && selected) actions[destinationItems.find((a) => a.to === selected).index].click();
  };
  const move = async (id) => {
    if (walking) return;
    const item = destinationItems.find((a) => a.to === id);
    if (!item) {
      status.textContent =
        id === d.node ? '你已在此地，可在下方调查或交谈' : '需要沿道路逐段前往这个地点';
      return;
    }
    if (selected === id) {
      confirm.click();
      return;
    }
    selected = id;
    walking = true;
    confirm.disabled = true;
    const cells = desertRoadCells(d.node, id);
    map.querySelector('.desert-path').setAttribute(
      'points',
      cells
        .map(xy)
        .map((p) => p.join(','))
        .join(' '),
    );
    status.textContent = '沿道路查看行程，确认后才推进日期';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const [x, y] of cells) {
      if (!section.isConnected) {
        walking = false;
        return;
      }
      walker.style.left = ((x * 24 + 12) / 336) * 100 + '%';
      walker.style.top = ((y * 24 + 12) / 264) * 100 + '%';
      if (!reduced) await new Promise((r) => setTimeout(r, 45));
    }
    walking = false;
    confirm.disabled = false;
    confirm.textContent = '确认' + entry.options[item.index].option.label;
    status.textContent = entry.options[item.index].option.desc + '。预览尚未抵达，确认后存档。';
  };
  for (const p of desertSites) {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = 'desert-node ' + p.kind;
    node.classList.toggle('visited', d.visited.includes(p.id));
    node.classList.toggle('current', d.node === p.id);
    node.textContent = p.name;
    node.setAttribute(
      'aria-label',
      p.name +
        (p.id === d.node
          ? '，当前位置'
          : destinationItems.some((a) => a.to === p.id)
            ? '，可前往'
            : '，需要绕行'),
    );
    position(node, p.id);
    node.onclick = () => move(p.id);
    map.append(node);
  }
  map.onkeydown = (e) => {
    if (e.target !== map) return;
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (dir) {
      e.preventDefault();
      const origin = desertSite(d.node);
      const candidates = destinationItems
        .map((a) => ({ id: a.to, p: desertSite(a.to) }))
        .filter((a) => (a.p.x - origin.x) * dir[0] + (a.p.y - origin.y) * dir[1] > 0);
      candidates.sort(
        (a, b) =>
          Math.abs(a.p.x - origin.x) +
          Math.abs(a.p.y - origin.y) -
          (Math.abs(b.p.x - origin.x) + Math.abs(b.p.y - origin.y)),
      );
      if (candidates[0]) move(candidates[0].id);
      else status.textContent = '这个方向没有道路，请选择其他方向';
    } else if (e.key === 'Enter') {
      e.preventDefault();
      confirm.click();
    }
  };
  const heading = document.createElement('p');
  heading.className = 'desert-status';
  heading.textContent = `塔戈尔沙漠 · ${desertSite(d.node).name}　饮水${d.water}　护持${d.prepared}　线索${d.clues}　行程${d.moves}/14`;
  status.textContent = '点击相邻地点预览道路，再次点击或按确认行走。下方也可直接选择行程。';
  section.append(heading, map, status, confirm);
  list.prepend(section);
}
