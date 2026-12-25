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
  const stored = async () => decode(await page.evaluate((k) => localStorage.getItem(k), CURRENT_SAVE_KEY)).run;

  const surveyDemo = await readFile('dist/demos/centralSurvey.json', 'utf8');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [CURRENT_SAVE_KEY, surveyDemo]);
  await page.reload();
  await page.click('#dial');
  const mapCanvas = page.locator('.region-map.pixi-ready canvas');
  await mapCanvas.waitFor({ timeout: 5000 });
  assert.equal(await mapCanvas.evaluate((el) => el.width), 672);
  assert.equal(await page.locator('.region-node').count(), 8);
  await page.screenshot({ path: 'test-results/central-map-phone.png' });
  await page.getByRole('button', { name: /替叶家筹措丹会席位/ }).click();
  await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).life.trace.length > 0, CURRENT_SAVE_KEY);
  await mapCanvas.waitFor({ timeout: 5000 });
  assert.equal((await stored()).state.central.clues, 1);
  await page.locator('.region-map').focus();
  await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: '确认前往炼药公会' }).waitFor();
  await page.keyboard.press('Enter');
  await page.waitForSelector('#dial[aria-disabled=false]');
  assert.equal((await stored()).state.central.node, 'pillGuild');
  await page.reload();
  await page.click('#dial');
  await mapCanvas.waitFor({ timeout: 5000 });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: 'test-results/central-map-desktop.png' });
  await page.click('#closeChoice');
  await page.evaluate(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.click('#dial');
  await page.locator('.region-map svg').waitFor();

  const combatPage = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  combatPage.on('pageerror', (e) => errors.push(e.message));
  await combatPage.goto(pathToFileURL('dist/index.html').href);
  const combatDemo = await readFile('dist/demos/centralCombat.json', 'utf8');
  await combatPage.evaluate(([k, v]) => localStorage.setItem(k, v), [CURRENT_SAVE_KEY, combatDemo]);
  await combatPage.reload();
  await combatPage.click('#dial');
  const combatCanvas = combatPage.locator('.combat-board.pixi-ready canvas');
  await combatCanvas.waitFor({ timeout: 5000 });
  assert.equal(await combatCanvas.evaluate((el) => el.width), 720);
  await combatPage.screenshot({ path: 'test-results/central-combat-phone.png' });
  for (let step = 0; step < 5; step++) {
    const cur = decode(await combatPage.evaluate((k) => localStorage.getItem(k), CURRENT_SAVE_KEY)).run;
    if (cur.peek().slot.id !== 'centralCombat') break;
    const ids = cur.peek().options.map((o) => o.option.f.combatAction);
    const act = ids.includes('flame') ? '异火 F' : ids.includes('skill') ? '冲击 K' : ids.includes('attack') ? '攻击 J' : ids.includes('right') ? '右 →' : '调息';
    const tick = cur.state.central.battle.tick;
    await combatPage.locator('.combat-controls').getByRole('button', { name: act, exact: true }).click();
    await combatPage.waitForFunction(([k, t]) => JSON.parse(localStorage.getItem(k)).life.trace.filter((x) => x[0] === 'centralCombat').length > t, [CURRENT_SAVE_KEY, tick]);
  }
  await combatPage.reload();
  await combatPage.click('#dial');
  await combatCanvas.waitFor({ timeout: 5000 });
  await combatPage.setViewportSize({ width: 1280, height: 900 });
  await combatPage.screenshot({ path: 'test-results/central-combat-desktop.png' });
  await combatPage.close();

  assert.deepEqual(errors, []);
  console.log('Central Edge OK: PixiJS 672px, 8 nodes, survey/walk/reload, SVG fallback, starfield boss 720px, multi-turn playtest');
} finally {
  await browser.close();
}
