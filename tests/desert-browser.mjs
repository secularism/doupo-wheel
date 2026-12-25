import { chromium } from 'playwright-core';
import { readFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { CURRENT_SAVE_KEY } from '../src/platform/vault.ts';
import { decode } from '../src/platform/save.ts';
await mkdir('test-results', { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(pathToFileURL('dist/index.html').href);
  const demo = await readFile('dist/demos/desertSurvey.json', 'utf8');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [CURRENT_SAVE_KEY, demo]);
  await page.reload();
  const stored = async () =>
    decode(await page.evaluate((k) => localStorage.getItem(k), CURRENT_SAVE_KEY)).run;
  await page.click('#dial');
  await page.locator('.desert-map').waitFor();
  const canvas = page.locator('.desert-map.pixi-ready canvas');
  await canvas.waitFor({ timeout: 5000 });
  assert.equal(await canvas.evaluate((el) => el.width), 672);
  await page.click('#closeChoice');
  assert.equal(await canvas.count(), 0);
  await page.click('#dial');
  await canvas.waitFor({ timeout: 5000 });
  assert.equal(await page.locator('.desert-node').count(), 10);
  const before = (await stored()).state;
  await page.getByRole('button', { name: '岩浆支流，需要绕行' }).click();
  await page.locator('.desert-status').filter({ hasText: '需要沿道路' }).waitFor();
  assert.equal((await stored()).state.day, before.day);
  await page.screenshot({ path: 'test-results/desert-scene-phone.png' });
  // 键盘只预览道路，回车后提交，同一真实存档可恢复抵达状态。
  await page.locator('.desert-map').focus();
  await page.keyboard.press('ArrowUp');
  await page.getByRole('button', { name: '确认行走至古图店' }).waitFor();
  assert.equal((await stored()).state.desert.node, 'town');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#dial[aria-disabled=false]');
  const moved = await stored();
  assert.equal(moved.state.desert.node, 'market');
  assert.equal(moved.state.day, before.day + 1);
  assert.equal(moved.state.desert.water, before.desert.water - 1);
  await page.reload();
  await page.click('#dial');
  await page.locator('.desert-node.current').filter({ hasText: '古图店' }).waitFor();
  await canvas.waitFor({ timeout: 5000 });
  const clues = (await stored()).state.desert.clues;
  await page.getByRole('button', { name: /请海波东校对古图/ }).click();
  await page.waitForSelector('#dial[aria-disabled=false]');
  assert.equal((await stored()).state.desert.clues, clues + 1);
  await page.click('#dial');
  await canvas.waitFor({ timeout: 5000 });
  assert.equal(await page.getByRole('button', { name: /请海波东校对古图/ }).count(), 0);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: 'test-results/desert-scene-desktop.png' });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  // 验证无 Canvas 2D 时平滑降级为 SVG 地图且键盘操作仍正常。
  await page.click('#closeChoice');
  await page.evaluate(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.click('#dial');
  await page.locator('.desert-map svg').waitFor();
  assert.equal(await canvas.count(), 0);
  await page.locator('.desert-map').focus();
  await page.keyboard.press('ArrowUp');
  await page.getByRole('button', { name: '确认行走至风蚀古井' }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    'Desert Edge OK: PixiJS 672px, unmount cleanup, SVG fallback, 10 sites, keyboard preview, date/water commit, reload, unique reward, phone and desktop',
  );
} finally {
  await browser.close();
}
