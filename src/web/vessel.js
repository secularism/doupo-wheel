import model from '../../assets/models/cauldron.json';
const { cos, sin, PI } = Math;
// 以鼎身截面旋转成网格，足、耳与镶嵌分别在本地坐标中建模。
export function mesh() {
  const faces = [];
  function surface(rows, columns, point, color) {
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < columns; j++)
        faces.push({
          vertices: [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ].map(([r, c]) => point(r, (c * 2 * PI) / columns)),
          material: color(i, j),
        });
  }
  surface(
    model.profile.length - 1,
    48,
    (i, t) => {
      const [r, y] = model.profile[i];
      return [r * cos(t), y, r * sin(t)];
    },
    (i, j) =>
      model.goldBands.includes(i)
        ? 'gold'
        : i === 21
          ? 'gem'
          : i === 4 && j % 4 === 0
            ? 'light'
            : 'jade',
  );
  for (let k = 0; k < model.feet; k++) {
    const a = (k * 2 * PI) / model.feet + PI / 2;
    surface(
      5,
      12,
      (i, t) => {
        const r = [14, 16, 10, 6, 10, 0][i],
          d = 48 + 4 * i;
        return [d * cos(a) + r * cos(t), -38 - 12 * i, d * sin(a) + r * sin(t)];
      },
      (i) => (i === 1 || i === 4 ? 'gold' : 'jade'),
    );
  }
  for (let k = 0; k < model.handles; k++) {
    const sign = k % 2 ? -1 : 1;
    surface(
      28,
      8,
      (i, t) => {
        const a = (i * 2 * PI) / 28;
        return [sign * (84 + (24 + 5 * cos(t)) * cos(a)), 24 + (34 + 5 * cos(t)) * sin(a), 5 * sin(t)];
      },
      () => 'gold',
    );
  }
  return faces;
}
export function showVessel(parent, s) {
  const canvas = document.createElement('canvas');
  canvas.width = 760;
  canvas.height = 540;
  canvas.tabIndex = 0;
  canvas.className = 'vessel';
  canvas.setAttribute('aria-label', '碧落鼎三维模型，拖动或按左右键旋转');
  parent.append(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.replaceWith('碧落鼎 · 青铜三足，双耳鎏金');
    return;
  }
  const faces = mesh(),
    colors = {
      jade: [48, 140, 137],
      gold: [238, 171, 78],
      gem: [82, 242, 213],
      light: s.fires.length ? [255, 103, 34] : [113, 245, 210],
    };
  let yaw = 0.32,
    tilt = 0.24;
  function project([x, y, z]) {
    const u = x * cos(yaw) - z * sin(yaw),
      v = z * cos(yaw) + x * sin(yaw);
    return [u, -y * cos(tilt) + v * sin(tilt), v * cos(tilt) + y * sin(tilt)];
  }
  function draw() {
    ctx.clearRect(0, 0, 760, 540);
    ctx.fillStyle = '#040914aa';
    ctx.beginPath();
    ctx.ellipse(380, 460, 178, 25, 0, 0, 2 * PI);
    ctx.fill();
    const visible = faces
      .map(({ vertices, material }) => {
        const points = vertices.map(project);
        return { points, material, depth: points.reduce((d, p) => d + p[2], 0) };
      })
      .sort((a, b) => a.depth - b.depth);
    for (const { points, material } of visible) {
      const [a, b, , d] = points,
        u = b.map((n, i) => n - a[i]),
        v = d.map((n, i) => n - a[i]);
      const [x, y, z] = [
          u[1] * v[2] - u[2] * v[1],
          u[2] * v[0] - u[0] * v[2],
          u[0] * v[1] - u[1] * v[0],
        ],
        len = (Math.hypot(x, y, z) || 1) * (z < 0 ? -1 : 1);
      const light =
        material === 'light'
          ? 1
          : 0.32 +
            Math.max(0, (-0.46 * x - 0.72 * y + 0.55 * z) / len) * 0.85 +
            Math.pow(Math.max(0, (-0.32 * x - 0.35 * y + 0.88 * z) / len), 24) * 0.65;
      const color = colors[material].map((n) => Math.min(255, Math.round(n * light)));
      ctx.fillStyle = ctx.strokeStyle = `rgb(${color})`;
      ctx.beginPath();
      for (const [px, py, pz] of points) {
        const scale = 1150 / (530 - pz);
        ctx.lineTo(380 + px * scale, 273 + py * scale);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  draw();
  canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      yaw -= e.movementX * 0.016;
      tilt = Math.max(-0.4, Math.min(0.9, tilt + e.movementY * 0.012));
      draw();
    }
  };
  canvas.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      yaw += e.key === 'ArrowRight' ? 0.25 : -0.25;
      draw();
    }
  };
}
