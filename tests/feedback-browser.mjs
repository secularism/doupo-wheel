import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { readFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { CURRENT_SAVE_KEY } from '../src/platform/vault.ts';
import { decode, encode } from '../src/platform/save.ts';
import { oldSchool } from '../scripts/school.js';
await mkdir('test-results', { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(pathToFileURL('dist/index.html').href);
  for (let i = 0; i < 2; i++) {
    await page.click('#dial');
    await page.locator('.choice-btn').first().click();
    await page.waitForSelector('#dial[aria-disabled=false]');
  }
  await page.click('#dial');
  assert.equal(await page.locator('.choice-btn').count(), 8);
  assert.ok((await page.locator('.choice-meta').count()) >= 1);
  await page.screenshot({ path: 'test-results/traits-phone.png' });
  const chosen = await page.locator('.choice-btn').first().textContent();
  await page.locator('.choice-btn').first().click();
  await page.waitForSelector('#dial[aria-disabled=false]');
  await page.click('#dial');
  assert.equal(await page.locator('.choice-btn').count(), 7);
  assert.ok(!(await page.locator('.choice-btn').allTextContents()).includes(chosen));
  async function load(text) {
    await page.evaluate(([key, text]) => localStorage.setItem(key, text), [CURRENT_SAVE_KEY, text]);
    await page.reload();
  }
  const expedition = await readFile('dist/demos/expeditionChoice.json', 'utf8');
  await load(expedition);
  await page.click('#dial');
  await page.getByRole('button', { name: /深入遗迹争夺灵藏/ }).waitFor();
  await page.screenshot({ path: 'test-results/expedition-phone.png' });
  await page.getByRole('button', { name: /只在外围采集/ }).click();
  await page.waitForSelector('#dial[aria-disabled=false]');
  const after = decode(await page.evaluate((key) => localStorage.getItem(key), CURRENT_SAVE_KEY));
  assert.equal(after.run.state.herbs, decode(expedition).run.state.herbs + 1);
  const desert = await readFile('dist/demos/desertDecision.json', 'utf8');
  await load(desert);
  await page.click('#dial');
  await page.getByRole('button', { name: /帮助萧炎护持取火/ }).waitFor();
  await page.screenshot({ path: 'test-results/desert-phone.png' });
  await page.getByRole('button', { name: '暂缓' }).click();
  await page.getByRole('button', { name: '机缘' }).click();
  assert.ok((await page.locator('.goal-progress meter').count()) >= 1);
  await page.screenshot({ path: 'test-results/goals-phone.png' });
  await page.getByRole('button', { name: '关闭' }).click();
  const end = oldSchool();
  const book = JSON.parse(desert).book;
  await load(encode(end, book, []));
  await page.getByText('本次结束依据', { exact: true }).waitFor();
  await page.getByText(/当前年龄为结束冒险时的年龄，仍然在世/).waitFor();
  await page.getByText('这一生如何评判', { exact: true }).waitFor();
  await page.locator('#effect').getByText(/\/100/).waitFor();
  await page.locator('#panelBody').getByText(/\/100/).waitFor();
  const endingText = await page.locator('#panelBody').textContent();
  assert.match(endingText, /修为根基/);
  assert.match(endingText, /因果与传承/);
  assert.match(await page.locator('#panelBody img').getAttribute('alt'), /第 1 世/);
  await page.screenshot({ path: 'test-results/ending-phone.png' });
  assert.deepEqual(errors, []);
  console.log(
    'Feedback Edge OK: 8/7 traits, explicit risk, safe alternative, desert branches, retirement explanation',
  );
} finally {
  await browser.close();
}
