import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { CURRENT_SAVE_KEY } from '../src/platform/vault.ts';
import { decode } from '../src/platform/save.ts';

await mkdir('test-results', { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(pathToFileURL('dist/index.html').href);
  const stored = async () =>
    decode(await page.evaluate((k) => localStorage.getItem(k), CURRENT_SAVE_KEY)).run;

  // 1) 迦南内院可探索地图（PixiJS 672px + 卸载清理 + 键盘选路 + 存档恢复 + SVG 降级）
  const surveyDemo = await readFile('dist/demos/academySurvey.json', 'utf8');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [CURRENT_SAVE_KEY, surveyDemo]);
  await page.reload();
  await page.click('#dial');
  const mapCanvas = page.locator('.academy-map.pixi-ready canvas');
  await mapCanvas.waitFor({ timeout: 5000 });
  assert.equal(await mapCanvas.evaluate((el) => el.width), 672);
  assert.equal(await page.locator('.academy-node').count(), 8);
  await page.screenshot({ path: 'test-results/academy-map-phone.png' });
  await page.click('#closeChoice');
  assert.equal(await mapCanvas.count(), 0);
  await page.click('#dial');
  await mapCanvas.waitFor({ timeout: 5000 });
  await page.locator('.academy-map').focus();
  await page.keyboard.press('ArrowUp');
  await page.getByRole('button', { name: '确认前往磐门驻地' }).waitFor();
  await page.keyboard.press('Enter');
  await page.waitForSelector('#dial[aria-disabled=false]');
  assert.equal((await stored()).state.academy.node, 'panmen');
  await page.reload();
  await page.click('#dial');
  await page.locator('.academy-node.current').filter({ hasText: '磐门驻地' }).waitFor();
  await mapCanvas.waitFor({ timeout: 5000 });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: 'test-results/academy-map-desktop.png' });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.click('#closeChoice');
  await page.evaluate(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.click('#dial');
  await page.locator('.academy-map svg').waitFor();
  assert.equal(await mapCanvas.count(), 0);

  // 2) 天焚塔底多敌人精英战（PixiJS 岩浆战场 + 精英标记 + 护铠/异火技能 + 中途刷新）
  const combatPage = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  combatPage.on('pageerror', (e) => errors.push(e.message));
  await combatPage.goto(pathToFileURL('dist/index.html').href);
  const combatDemo = await readFile('dist/demos/academyCombat.json', 'utf8');
  await combatPage.evaluate(([k, v]) => localStorage.setItem(k, v), [CURRENT_SAVE_KEY, combatDemo]);
  await combatPage.reload();
  await combatPage.click('#dial');
  const combatCanvas = combatPage.locator('.combat-board.pixi-ready canvas');
  await combatCanvas.waitFor({ timeout: 5000 });
  assert.equal(await combatCanvas.evaluate((el) => el.width), 720);
  assert.equal(await combatPage.locator('.combat-gauges meter').count(), 4);
  assert.equal(await combatPage.locator('.combat-elite').count(), 1);
  await combatPage.getByRole('button', { name: '护铠 G', exact: true }).waitFor();
  await combatPage.getByRole('button', { name: '异火 F', exact: true }).waitFor();
  await combatPage.screenshot({ path: 'test-results/academy-combat-phone.png' });
  await combatPage.getByRole('button', { name: '护铠 G', exact: true }).click();
  await combatPage.waitForFunction(() => document.querySelector('.combat-status')?.textContent.includes('第1拍'));
  await combatPage.reload();
  await combatPage.click('#dial');
  await combatCanvas.waitFor({ timeout: 5000 });
  await combatPage.setViewportSize({ width: 1280, height: 900 });
  await combatPage.screenshot({ path: 'test-results/academy-combat-desktop.png' });
  await combatPage.close();

  assert.deepEqual(errors, []);
  console.log(
    'Academy Edge OK: PixiJS inner court 672px, 8 nodes, SVG fallback, magma multi-enemy boss 720px, elite badge, guard/flame controls, reload',
  );
} finally {
  await browser.close();
}
