import realm from '../../assets/scenes/realm.svg';
import desert from '../../assets/scenes/desert.svg';
import dark from '../../assets/scenes/dark.svg';
import wild from '../../assets/scenes/wild.svg';
import upper from '../../assets/scenes/upper.svg';
import central from '../../assets/scenes/central.svg';
const svg = (data) => `data:image/svg+xml;base64,${data}`;
export const landscapes = {
  realm: svg(realm),
  desert: svg(desert),
  dark: svg(dark),
  wild: svg(wild),
  upper: svg(upper),
  central: svg(central),
};
export function atlas(parent, current) {
  const grid = document.createElement('div');
  grid.className = 'atlas';
  for (const [name, scene] of Object.entries({
    加玛: realm,
    沙漠: desert,
    黑角域: dark,
    兽域: wild,
    中州: central,
    大千世界: upper,
  })) {
    const tile = document.createElement('div');
    tile.style.backgroundImage = `url("${svg(scene)}")`;
    if (current === name) tile.setAttribute('aria-current', 'location');
    tile.textContent = (current === name ? '◆ ' : '') + name;
    grid.append(tile);
  }
  parent.append(grid);
}
