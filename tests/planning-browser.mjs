import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { readFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { CURRENT_SAVE_KEY } from '../src/platform/vault.js';
import { decode } from '../src/platform/save.js';

await mkdir('test-results', { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(pathToFileURL('dist/index.html').href);
  const text = await readFile('dist/demos/plan.json', 'utf8');
  await page.evaluate(([key, text]) => localStorage.setItem(key, text), [CURRENT_SAVE_KEY, text]);
  await page.reload();
  const before = decode(text);
  assert.equal(before.run.peek().slot.id, 'plan');
  await page.click('#dial');
  await page.getByRole('button', { name: /^山河游历/ }).waitFor();
  const travel = page.getByRole('button', { name: /^山河游历/ });
  await travel.locator('.choice-meta').waitFor();
  assert.match(await travel.locator('.choice-meta').textContent(), /耗时20日/);
  await page.screenshot({ path: 'test-results/planning-desktop.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/planning-phone.png' });
  await travel.click();
  assert.match(await page.locator('#answer').textContent(), /山河游历/);
  await page.locator('.valley').waitFor();
  await page.waitForSelector('#dial[aria-disabled=false]');
  const saved = await page.evaluate((key) => localStorage.getItem(key), CURRENT_SAVE_KEY);
  const after = decode(saved);
  assert.equal(after.run.state.day, before.run.state.day + 20);
  assert.equal(after.run.peek().slot.id, 'explore');
  await page.reload();
  await page.click('#dial');
  await page.locator('.landmark').first().click();
  await page.locator('.valley').press('Enter');
  await page.waitForSelector('#dial[aria-disabled=false]');
  const explored = decode(await page.evaluate((key) => localStorage.getItem(key), CURRENT_SAVE_KEY));
  assert.deepEqual(explored.run.state.visited, ['药谷']);
  assert.equal(explored.run.peek().slot.id, 'trailRoll');
  assert.deepEqual(errors, []);
  console.log(
    'Planning Edge OK: active action, 20-day cost, reload, keyboard map confirmation, saved exploration',
  );
} finally {
  await browser.close();
}
