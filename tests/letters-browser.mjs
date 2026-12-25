import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { CURRENT_SAVE_KEY } from '../src/platform/vault.ts';
import { decode } from '../src/platform/save.ts';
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
  await load('letters');
  await shot('letters-phone');
  await page.getByText('青山 · 雨夜借命', { exact: true }).click();
  await page.getByText('先拉向导，让他找路', { exact: true }).waitFor();
  await shot('cliff-phone');
  await page.getByText('先拉向导，让他找路', { exact: true }).click();
  await page.reload();
  assert.equal((await stored()).state.letters.waiting.key, '青山');
  for (let n = 0; n < 50; n++) {
    const run = await stored();
    const p = run.peek();
    if (p.slot.id === 'letterReplySeal') break;
    if (!(await page.locator('#choiceModal').isVisible())) await page.click('#dial');
    if (p.slot.choose) await page.locator('#choiceList .choice-btn').first().click();
  }
  assert.equal((await stored()).peek().slot.id, 'letterReplySeal');
  await page.click('#dial');
  await page.getByText('踏苔回风步', { exact: true }).click();
  await page.reload();
  assert.equal((await stored()).state.letters.ends.青山.art, '踏苔回风步');
  await page.click('#goals');
  await page.getByText('查阅六方丹谱', { exact: true }).click();
  assert.equal(await page.locator('#panelBody section').count(), 6);
  await shot('formulas-phone');
  await page.setViewportSize({ width: 1280, height: 900 });
  await load('letterBrew');
  await shot('letter-brew');
  const expected = await stored();
  expected.peek();
  expected.commit();
  await page.click('.open-furnace');
  await page.reload();
  assert.deepEqual((await stored()).state, expected.state);
  await page.click('#sample');
  await page.getByRole('button', { name: '万里驿书', exact: true }).click();
  await page.getByText('青山 · 雨夜借命', { exact: true }).waitFor();
  await shot('letters-desktop');
  assert.deepEqual((await stored()).trace, expected.trace);
  assert.deepEqual(errors, []);
  console.log(
    'Letters Edge OK: cliff, reply after cultivation, skills, six formulas, furnace, reload and trial isolation',
  );
} finally {
  await browser.close();
}
