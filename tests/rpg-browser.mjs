import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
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
  await page.screenshot({ path: 'test-results/rpg-wutan-phone.png' });

  // Audio mute toggle
  await page.click('.top-btns button:has-text("音")');
  await page.waitForSelector('.top-btns button:has-text("静")');
  await page.click('.top-btns button:has-text("静")');

  // Yao Lao dialogue -> unlock Flame Lotus
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(750);
  await page.keyboard.up('KeyW');
  await page.keyboard.press('KeyE');
  await page.waitForSelector('.dialogue-box', { timeout: 3000 });
  await page.click('.dlg-choices button');
  await page.waitForTimeout(200);

  // Fast-travel modal screenshot
  await page.click('.top-btns button:has-text("地图")');
  await page.waitForSelector('button:has-text("传送")');
  await page.screenshot({ path: 'test-results/rpg-fasttravel-phone.png' });
  await page.click('.modal-close');

  // Forest shield + lotus + blast
  await page.evaluate(() => {
    const dbg = window.__rpgDebug;
    dbg.engine.enterMap('forest', 12.2 * 32, 14.5 * 32, false);
    dbg.engine.hero.qi = dbg.engine.hero.maxQi;
    dbg.engine.quest.yunshanDefeated = true;
    dbg.engine.quest.medusaDefeated = true;
    dbg.engine.quest.flags.push('lionDefeated', 'yunshanDefeated', 'medusaDefeated');
    dbg.engine.hero.fires.push('青莲地心火');
    dbg.engine.hero.flameLevel = 2;
    dbg.saveNow();
  });
  await page.waitForTimeout(200);
  await page.keyboard.press('KeyR'); // Shield
  await page.keyboard.press('KeyF'); // Dual Flame Lotus
  await page.waitForTimeout(220);
  await page.screenshot({ path: 'test-results/rpg-forest-combat-phone.png' });

  // Desert vs Medusa Boss (portrait phone)
  await page.evaluate(() => {
    const dbg = window.__rpgDebug;
    dbg.engine.hero.realmIndex = 9;
    dbg.engine.hero.hp = 1020;
    dbg.engine.hero.maxHp = 1020;
    dbg.engine.hero.qi = 280;
    dbg.engine.hero.maxQi = 280;
    dbg.engine.enterMap('desert', 28.5 * 32, 12.5 * 32, false);
  });
  await page.waitForTimeout(450);
  await page.keyboard.press('KeyR');
  await page.keyboard.press('KeyF');
  await page.waitForTimeout(240);
  await page.waitForSelector('.boss-bar', { timeout: 3000 });
  await page.screenshot({ path: 'test-results/rpg-desert-medusa-phone.png' });

  // Academy vs Flame Lizard Boss (landscape phone)
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => {
    const dbg = window.__rpgDebug;
    dbg.engine.hero.flameLevel = 3;
    dbg.engine.hero.fires.push('陨落心炎');
    dbg.engine.enterMap('academy', 18.0 * 32, 9.8 * 32, false);
  });
  await page.waitForTimeout(450);
  await page.keyboard.press('KeyF');
  await page.waitForTimeout(240);
  await page.screenshot({ path: 'test-results/rpg-academy-boss-landscape.png' });

  // Desktop view
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/rpg-desktop.png' });

  assert.equal(await page.locator('#rpg-boot-err').count(), 0);
  assert.deepEqual(errors, []);

  // Strict Android WebView interception check
  const html = await readFile('dist/rpg/index.html', 'utf8');
  const wvPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const wvErrs = [];
  wvPage.on('pageerror', (e) => wvErrs.push(e.message));
  await wvPage.route('**/*', (route) =>
    route.request().url() === 'https://appassets.androidplatform.net/index.html'
      ? route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html })
      : route.fulfill({ status: 200, contentType: 'text/plain; charset=utf-8', body: '' }),
  );
  await wvPage.goto('https://appassets.androidplatform.net/index.html');
  await wvPage.waitForSelector('button:has-text("开始冒险")', { timeout: 5000 });
  assert.equal(await wvPage.locator('#rpg-boot-err').count(), 0);
  assert.deepEqual(wvErrs, []);
  await wvPage.close();

  console.log('RPG v5.1 Edge OK: 5 maps, audio toggle, fast-travel, shield, dual/tri-flame lotus, Medusa & Flame Boss, WebView mock');
} finally {
  await browser.close();
}
