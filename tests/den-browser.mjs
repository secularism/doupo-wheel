import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { CURRENT_SAVE_KEY } from '../src/platform/vault.js';
import { decode } from '../src/platform/save.js';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(pathToFileURL('dist/index.html').href);
  const stored = async () =>
    decode(await page.evaluate((k) => localStorage.getItem(k), CURRENT_SAVE_KEY)).run;
  const shot = (name) => page.screenshot({ path: 'test-results/' + name + '.png' });
  const load = async (name) => {
    const text = await readFile('dist/demos/' + name + '.json', 'utf8');
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [CURRENT_SAVE_KEY, text]);
    await page.reload();
    await page.click('#dial');
  };
  await load('den');
  await page.getByText('带它回巢，把猎物分给它', { exact: true }).waitFor();
  await shot('den-phone');
  await page.getByText('带它回巢，把猎物分给它', { exact: true }).click();
  await page.reload();
  const original = await stored();
  assert.equal(original.state.den.trust, 2);
  await page.getByRole('button', { name: '机缘', exact: true }).click();
  await page.getByText('白耳族谱', { exact: true }).waitFor();
  await shot('den-log');
  await page.reload();
  await page.click('#sample');
  await page.getByRole('button', { name: '白耳归山', exact: true }).click();
  await page.getByText('带它回巢，把猎物分给它', { exact: true }).waitFor();
  assert.deepEqual((await stored()).trace, original.trace);
  assert.deepEqual(errors, []);
  console.log('Den Edge OK');
} finally {
  await browser.close();
}
