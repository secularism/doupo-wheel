import { mesh, palette } from '../render/cauldron.ts';
const { cos, sin, PI } = Math;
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
    colors = palette(s.fires.length > 0);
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
