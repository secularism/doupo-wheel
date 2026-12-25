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

  const surveyDemo = await readFile('dist/demos/jiamaSurvey.json', 'utf8');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [CURRENT_SAVE_KEY, surveyDemo]);
  await page.reload();
  await page.click('#dial');
  const mapCanvas = page.locator('.region-map.pixi-ready canvas');
  await mapCanvas.waitFor({ timeout: 5000 });
  assert.equal(await mapCanvas.evaluate((el) => el.width), 672);
  assert.equal(await page.locator('.region-node').count(), 8);
  await page.screenshot({ path: 'test-results/jiama-map-phone.png' });
  await page.click('#closeChoice');
  assert.equal(await mapCanvas.count(), 0);
  await page.click('#dial');
  await mapCanvas.waitFor({ timeout: 5000 });
  // 真实调查 + 键盘移动 + 刷新恢复
  await page.getByRole('button', { name: /听取雅妃拍卖场情报/ }).click();
  await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).life.trace.length > 0, CURRENT_SAVE_KEY);
  await page.locator('.region-map.pixi-ready canvas').waitFor({ timeout: 5000 });
  assert.equal((await stored()).state.jiama.clues, 1);
  await page.locator('.region-map').focus();
  await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: '确认前往魔兽山脉' }).waitFor();
  await page.keyboard.press('Enter');
  await page.waitForSelector('#dial[aria-disabled=false]');
  assert.equal((await stored()).state.jiama.node, 'forest');
  await page.reload();
  await page.click('#dial');
  await page.locator('.region-node.current').filter({ hasText: '魔兽山脉' }).waitFor();
  await mapCanvas.waitFor({ timeout: 5000 });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: 'test-results/jiama-map-desktop.png' });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.click('#closeChoice');
  await page.evaluate(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.click('#dial');
  await page.locator('.region-map svg').waitFor();
  assert.equal(await mapCanvas.count(), 0);

  // 真实试玩多敌人精英 Boss 战（打满 4 拍交互 + 刷新恢复 + 截图）
  const combatPage = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  combatPage.on('pageerror', (e) => errors.push(e.message));
  await combatPage.goto(pathToFileURL('dist/index.html').href);
  const combatDemo = await readFile('dist/demos/jiamaCombat.json', 'utf8');
  await combatPage.evaluate(([k, v]) => localStorage.setItem(k, v), [CURRENT_SAVE_KEY, combatDemo]);
  await combatPage.reload();
  await combatPage.click('#dial');
  const combatCanvas = combatPage.locator('.combat-board.pixi-ready canvas');
  await combatCanvas.waitFor({ timeout: 5000 });
  assert.equal(await combatCanvas.evaluate((el) => el.width), 720);
  assert.equal(await combatPage.locator('.combat-elite').count(), 1);
  await combatPage.screenshot({ path: 'test-results/jiama-combat-phone.png' });
  for (let step = 0; step < 6; step++) {
    const cur = decode(await combatPage.evaluate((k) => localStorage.getItem(k), CURRENT_SAVE_KEY)).run;
    if (cur.peek().slot.id !== 'jiamaCombat') break;
    const ids = cur.peek().options.map((o) => o.option.f.combatAction);
    const act = ids.includes('flame') ? '异火 F' : ids.includes('guard') && step === 2 ? '护铠 G' : ids.includes('skill') ? '冲击 K' : ids.includes('attack') ? '攻击 J' : ids.includes('right') ? '右 →' : '调息';
    const beforeTick = cur.state.jiama.battle.tick;
    await combatPage.locator('.combat-controls').getByRole('button', { name: act, exact: true }).click();
    await combatPage.waitForFunction(
      ([k, t]) => {
        const s = JSON.parse(localStorage.getItem(k));
        return s.life.trace.filter((x) => x[0] === 'jiamaCombat').length > t;
      },
      [CURRENT_SAVE_KEY, beforeTick],
    );
  }
  await combatPage.reload();
  await combatPage.click('#dial');
  await combatCanvas.waitFor({ timeout: 5000 });
  await combatPage.setViewportSize({ width: 1280, height: 900 });
  await combatPage.screenshot({ path: 'test-results/jiama-combat-desktop.png' });
  await combatPage.close();

  assert.deepEqual(errors, []);
  console.log('Jiama Edge OK: PixiJS 672px, 8 nodes, survey/walk/reload, SVG fallback, cloud boss 720px, multi-turn playtest');
} finally {
  await browser.close();
}
