import { mkdir, writeFile } from 'node:fs/promises';
import { mesh, palette } from '../src/render/cauldron.ts';

// OBJ 使用 1 起始索引。合并接缝和极点，避免导出零面积的四边形。
const points = new Map(),
  faces = [];
let material;
for (const face of mesh()) {
  const indices = face.vertices.map((vertex) => {
    const key = vertex.map((n) => Number(n.toFixed(6))).join(' ');
    if (!points.has(key)) points.set(key, points.size + 1);
    return points.get(key);
  });
  const polygon = [...new Set(indices)];
  if (polygon.length < 3) continue;
  if (material !== face.material) {
    material = face.material;
    faces.push('usemtl ' + material);
  }
  faces.push('f ' + polygon.join(' '));
}
const obj = [
  'mtllib cauldron.mtl',
  'o Cauldron',
  ...Array.from(points.keys(), (p) => 'v ' + p),
  ...faces,
];
const mtl = Object.entries(palette(false)).map(
  ([name, rgb]) => 'newmtl ' + name + '\nKd ' + rgb.map((n) => (n / 255).toFixed(5)).join(' '),
);
await mkdir('dist/models', { recursive: true });
for (const [ext, lines] of [
  ['mtl', mtl],
  ['obj', obj],
])
  await writeFile('dist/models/cauldron.' + ext, lines.join('\n') + '\n');
console.log('dist/models/cauldron.obj', points.size, 'vertices');
