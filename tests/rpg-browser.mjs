import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

await mkdir('test-results', { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });

  await page.goto(pathToFileURL('dist/rpg/index.html').href);
  await page.waitForSelector('button:has-text("开始冒险")');
  await page.click('button:has-text("开始冒险")');
  const canvas = page.locator('.rpg-canvas-host canvas');
  await canvas.waitFor({ timeout: 5000 });
  await page.waitForTimeout(350);
  const box = await canvas.boundingBox();
  assert.ok(box && box.width >= 380 && box.height >= 800, 'canvas should fill portrait viewport');
  await page.screenshot({ path: 'test-results/rpg-wutan-phone.png' });

  // Move up to Yao Lao and trigger dialogue
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(750);
  await page.keyboard.up('KeyW');
  await page.waitForTimeout(200);
  await page.keyboard.press('KeyE');
  await page.waitForSelector('.dialogue-box', { timeout: 3000 });
  await page.screenshot({ path: 'test-results/rpg-dialogue-phone.png' });
  await page.click('.dlg-choices button');
  await page.waitForTimeout(250);

  // Verify Flame skill unlocked & save persists across reload
  const savedAfter = await page.evaluate(() => JSON.parse(localStorage.getItem('doupo_rpg_v1_save')));
  assert.equal(savedAfter.hero.hasFlameSkill, true);
  await page.reload();
  await page.waitForSelector('button:has-text("继续修行")');
  await page.click('button:has-text("继续修行")');
  await canvas.waitFor({ timeout: 5000 });

  // Enter forest right next to monsters & fire skills for live combat screenshot
  await page.evaluate(() => {
    const dbg = window.__rpgDebug;
    dbg.engine.enterMap('forest', 12.2 * 32, 14.5 * 32, false);
    dbg.engine.hero.exp = 100;
    dbg.engine.hero.qi = dbg.engine.hero.maxQi;
    dbg.saveNow();
  });
  await page.waitForTimeout(250);
  await page.keyboard.press('KeyF'); // Flame Lotus
  await page.waitForTimeout(140);
  await page.keyboard.press('KeyK'); // Octane Blast
  await page.waitForTimeout(180);
  await page.screenshot({ path: 'test-results/rpg-forest-combat-phone.png' });

  // Landscape phone Yun Lan Boss fight
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => {
    const dbg = window.__rpgDebug;
    dbg.engine.hero.realmIndex = 5;
    dbg.engine.hero.hp = 430;
    dbg.engine.hero.maxHp = 430;
    dbg.engine.hero.qi = 150;
    dbg.engine.hero.maxQi = 150;
    dbg.engine.enterMap('yunlan', 17.0 * 32, 8.8 * 32, false);
    dbg.saveNow();
  });
  await page.waitForTimeout(450);
  await page.keyboard.press('KeyF');
  await page.waitForTimeout(220);
  await page.screenshot({ path: 'test-results/rpg-boss-landscape.png' });
  await page.waitForSelector('.boss-bar', { timeout: 3000 });

  // Desktop viewport
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/rpg-desktop.png' });

  assert.deepEqual(errors, []);
  console.log('RPG Edge OK: portrait wutan, Yao Lao dialogue, reload persistence, forest skills, Yun Shan boss bar (landscape & desktop)');
} finally {
  await browser.close();
}
