import { mesh, palette } from '../render/cauldron.ts';
import type { GameState } from '../engine/types.ts';

const { cos, sin, PI } = Math;

export function mountVessel(canvas: HTMLCanvasElement, state: Pick<GameState, 'fires'>): boolean {
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const faces = mesh();
  const colors = palette(state.fires.length > 0);
  let yaw = 0.32;
  let tilt = 0.24;

  function project([x, y, z]: number[]): [number, number, number] {
    const u = x * cos(yaw) - z * sin(yaw);
    const v = z * cos(yaw) + x * sin(yaw);
    return [u, -y * cos(tilt) + v * sin(tilt), v * cos(tilt) + y * sin(tilt)];
  }

  function draw() {
    ctx!.clearRect(0, 0, 760, 540);
    ctx!.fillStyle = '#040914aa';
    ctx!.beginPath();
    ctx!.ellipse(380, 460, 178, 25, 0, 0, 2 * PI);
    ctx!.fill();
    const visible = faces
      .map(({ vertices, material }) => {
        const points = vertices.map(project);
        return { points, material, depth: points.reduce((d, p) => d + p[2], 0) };
      })
      .sort((a, b) => a.depth - b.depth);
    for (const { points, material } of visible) {
      const [a, b, , d] = points;
      const u = b.map((n, i) => n - a[i]);
      const v = d.map((n, i) => n - a[i]);
      const [x, y, z] = [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
      ];
      const len = (Math.hypot(x, y, z) || 1) * (z < 0 ? -1 : 1);
      const light =
        material === 'light'
          ? 1
          : 0.32 +
            Math.max(0, (-0.46 * x - 0.72 * y + 0.55 * z) / len) * 0.85 +
            Math.pow(Math.max(0, (-0.32 * x - 0.35 * y + 0.88 * z) / len), 24) * 0.65;
      const color = colors[material].map((n) => Math.min(255, Math.round(n * light)));
      ctx!.fillStyle = ctx!.strokeStyle = `rgb(${color})`;
      ctx!.beginPath();
      for (const [px, py, pz] of points) {
        const scale = 1150 / (530 - pz);
        ctx!.lineTo(380 + px * scale, 273 + py * scale);
      }
      ctx!.closePath();
      ctx!.fill();
      ctx!.stroke();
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
  return true;
}
