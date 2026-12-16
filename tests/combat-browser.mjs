import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { CURRENT_SAVE_KEY } from '../src/platform/vault.js';
import { decode } from '../src/platform/save.js';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(pathToFileURL('dist/index.html').href);
  const demo = await readFile('dist/demos/desertCombat.json', 'utf8');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [CURRENT_SAVE_KEY, demo]);
  await page.reload();
  await page.click('#dial');
  await page.locator('.combat-board').waitFor();
  await page.screenshot({ path: 'test-results/combat-phone.png' });
  const saved = async () =>
    decode(await page.evaluate((k) => localStorage.getItem(k), CURRENT_SAVE_KEY)).run;
  let l = await saved();
  const initialTick = l.state.desert.battle.tick;
  await page.locator('.combat-board').press(' ');
  await page.waitForFunction(() =>
    document.querySelector('.combat-status')?.textContent.includes('第1拍'),
  );
  assert.equal((await saved()).state.desert.battle.tick, initialTick + 1);
  await page.reload();
  await page.click('#dial');
  assert.equal((await saved()).state.desert.battle.tick, 1);
  for (let i = 0; i < 48; i++) {
    l = await saved();
    if (l.peek().slot.id !== 'desertCombat') break;
    const b = l.state.desert.battle,
      ids = l.peek().options.map((o) => o.option.f.combatAction);
    const id =
      b.enemy.phase === 'windup' && ids.includes('dodge')
        ? 'dodge'
        : ids.includes('skill')
          ? 'skill'
          : ids.includes('attack')
            ? 'attack'
            : 'rest';
    const label = { dodge: '闪避 L', skill: '冲击 K', attack: '攻击 J', rest: '调息' }[id];
    const tick = b.tick;
    await page.locator('.combat-controls').getByRole('button', { name: label, exact: true }).click();
    await page.waitForFunction(
      ([k, t]) => {
        const p = JSON.parse(localStorage.getItem(k));
        return p.life.trace.filter((x) => x[0] === 'desertCombat').length > t;
      },
      [CURRENT_SAVE_KEY, tick],
    );
  }
  l = await saved();
  assert.equal(l.peek().slot.id, 'desertCombatResult');
  assert.equal(l.state.desert.battle.outcome, 'won');
  const herbs = l.state.herbs;
  await page.getByRole('button', { name: /清点行囊/ }).click();
  await page.waitForSelector('#dial[aria-disabled=false]');
  assert.equal((await saved()).state.herbs, herbs + 2);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [CURRENT_SAVE_KEY, demo]);
  await page.reload();
  await page.click('#dial');
  await page.screenshot({ path: 'test-results/combat-desktop.png' });
  assert.deepEqual(errors, []);
  console.log(
    'Combat Edge OK: phone/desktop, keyboard, direct scene update, mid-battle reload, tactical victory and reward',
  );
} finally {
  await browser.close();
}
