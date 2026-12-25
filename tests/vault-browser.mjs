import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { CURRENT_SAVE_KEY, PREVIOUS_SAVE_KEY } from '../src/platform/vault.ts';
import { CURRENT_REVISION } from '../src/engine/revision.ts';
import { Life } from '../src/engine/life.ts';
import { encode } from '../src/platform/save.ts';

await mkdir('test-results', { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('dialog', (dialog) => dialog.accept(dialog.type() === 'prompt' ? '沙漠出发前' : undefined));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.click('#dial');
  await page.locator('.choice-btn').first().click();
  await page.waitForFunction((key) => localStorage.getItem(key) !== null, CURRENT_SAVE_KEY);
  const current = () => page.evaluate((key) => localStorage.getItem(key), CURRENT_SAVE_KEY);
  const original = await current();
  assert.ok(original);
  await page.click('#files');
  assert.equal(await page.locator('.save-slot').count(), 6);
  await page
    .locator('.save-slot')
    .first()
    .getByRole('button', { name: '保存到此档', exact: true })
    .click();
  await page.getByRole('heading', { name: '档位 1 · 沙漠出发前', exact: true }).waitFor();
  await page.screenshot({ path: 'test-results/vault-desktop.png' });
  await page.click('#closePanel');
  await page.reload();
  await page.click('#files');
  await page.getByRole('heading', { name: '档位 1 · 沙漠出发前', exact: true }).waitFor();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: '导入存档', exact: true }).click();
  await (await chooser).setFiles('tests/fixtures/legacy.json');
  await page.getByRole('button', { name: '确认载入并备份', exact: true }).waitFor();
  assert.equal(await current(), original, 'preview must not change progress');
  await page.getByRole('button', { name: '取消返回', exact: true }).click();
  assert.equal(await current(), original);
  const file = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: '导入存档', exact: true }).click();
  await (await file).setFiles('tests/fixtures/legacy.json');
  await page.getByRole('button', { name: '确认载入并备份', exact: true }).click();
  assert.deepEqual(
    JSON.parse(await current()).life,
    JSON.parse(await readFile('tests/fixtures/legacy.json', 'utf8')).life,
  );
  await page.click('#files');
  await page.getByRole('button', { name: '预览恢复', exact: true }).first().click();
  await page.getByRole('button', { name: '确认载入并备份', exact: true }).click();
  assert.deepEqual(JSON.parse(await current()), JSON.parse(original));
  await page.click('#files');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/vault-phone.png' });
  assert.ok(await page.locator('#panel').evaluate((panel) => panel.scrollWidth <= innerWidth));
  await page.locator('.save-slot').first().getByRole('button', { name: '删除', exact: true }).click();
  assert.equal(await current(), original, 'deleting a slot must not change current progress');
  const actor = new Life(9);
  while (!actor.state.ended && actor.peek().slot.id !== 'promote') {
    const p = actor.peek();
    if (p.slot.choose) actor.choose(0);
    actor.commit();
    assert.ok(actor.count < 300);
  }
  assert.equal(actor.peek().slot.id, 'promote');
  const checkpoint = encode(actor, JSON.parse(original).book, []);
  await page.evaluate(([key, text]) => localStorage.setItem(key, text), [CURRENT_SAVE_KEY, checkpoint]);
  await page.reload();
  const beforeAuto = await current();
  await page.click('#auto');
  assert.equal(await page.locator('.auto-setting input:checked').count(), 5);
  await page.getByRole('button', { name: '按自定义条件开始', exact: true }).click();
  assert.equal(await page.textContent('#auto'), '自动');
  assert.match(await page.textContent('#answer'), /已暂停.*即将突破/);
  assert.equal(await current(), beforeAuto, 'pausing before breakthrough cannot execute a round');
  await page.click('#auto');
  await page.getByLabel('异火机缘前暂停', { exact: true }).uncheck();
  await page.screenshot({ path: 'test-results/automation-phone.png' });
  await page.getByRole('button', { name: '按自定义条件开始', exact: true }).click();
  await page.click('#auto');
  assert.equal(await page.getByLabel('异火机缘前暂停', { exact: true }).isChecked(), false);
  const oldText = await readFile('tests/fixtures/v40.json', 'utf8');
  await page.evaluate(
    ([key, previousKey, text]) => {
      localStorage.removeItem(key);
      localStorage.setItem(previousKey, text);
    },
    [CURRENT_SAVE_KEY, PREVIOUS_SAVE_KEY, oldText],
  );
  await page.reload();
  assert.equal(JSON.parse(await current()).rev, 40);
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), PREVIOUS_SAVE_KEY), oldText);
  await page.click('#restart');
  assert.equal(JSON.parse(await current()).rev, CURRENT_REVISION);
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), PREVIOUS_SAVE_KEY), oldText);
  assert.deepEqual(errors, []);
  console.log(
    'Vault browser OK: six slots, refresh, preview cancel, legacy import, backup restore, deletion, mobile layout',
  );
} finally {
  await browser.close();
}
