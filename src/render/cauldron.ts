import model from '../../assets/models/cauldron.json' with { type: 'json' };

type Vertex = [number, number, number];
type Material = 'gold' | 'jade' | 'gem' | 'light';
type Face = { vertices: Vertex[]; material: Material };
const { cos, sin, PI } = Math;
// 以鼎身截面旋转成网格，足、耳与镶嵌分别在本地坐标中建模。
export function mesh() {
  const faces: Face[] = [];
  function surface(
    rows: number,
    columns: number,
    point: (row: number, angle: number) => Vertex,
    color: (row: number, column: number) => Material,
    reverse = false,
  ) {
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < columns; j++)
        faces.push({
          vertices: (reverse
            ? [
                [i, j],
                [i, j + 1],
                [i + 1, j + 1],
                [i + 1, j],
              ]
            : [
                [i, j],
                [i + 1, j],
                [i + 1, j + 1],
                [i, j + 1],
              ]
          ).map(([r, c]) => point(r, (c * 2 * PI) / columns)),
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
      true,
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
      sign < 0,
    );
  }
  return faces;
}

export function palette(lit: boolean) {
  return {
    jade: [48, 140, 137],
    gold: [238, 171, 78],
    gem: [82, 242, 213],
    light: lit ? [255, 103, 34] : [113, 245, 210],
  };
}
