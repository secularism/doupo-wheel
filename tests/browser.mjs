import { readdir, readFile, mkdir } from 'node:fs/promises';
import { randomStep } from '../src/engine/random-step.ts';
import { offlineTest } from './offline.mjs';
import { CURRENT_REVISION } from '../src/engine/revision.ts';
import { Life } from '../src/engine/life.ts';
import { decode, encode } from '../src/platform/save.ts';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
await mkdir('test-results', { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(6500);
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  page.on('dialog', (d) => d.accept());
  const shot = (name) => page.screenshot({ path: `test-results/${name}.png` });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('doupo.41.save')));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.locator('#landscape').evaluate((img) => img.decode());
  await shot('desktop');
  await page.focus('#dial');
  await page.keyboard.press('Space');
  assert.equal((await saved()).life.trace.length, 1);
  assert.equal(await page.locator('#choiceModal,.choice-btn,canvas').count(), 0);
  await page.keyboard.press('Enter');
  assert.equal((await saved()).life.trace.length, 2);
  const next = page.getByRole('button', { name: '下一步', exact: true });
  for (let i = 3; i <= 5; i++) {
    await next.click();
    assert.equal((await saved()).life.trace.length, i);
  }
  const data = await saved();
  await page.reload();
  assert.deepEqual(await saved(), data);
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('phone');
  for (const id of ['goals', 'profile', 'journal', 'cycle', 'collection', 'ties']) {
    const subPanel = { goals: '机缘', collection: '图鉴', ties: '天下' }[id];
    if (subPanel) {
      await page.click('#cycle');
      await page.getByRole('button', { name: subPanel, exact: true }).click();
    } else await page.click('#' + id);
    await page.waitForSelector('#panel');
    if (id === 'ties') {
      assert.equal(await page.locator('.atlas [aria-current]').count(), 1);
      assert.ok(
        await page
          .locator('.atlas div')
          .evaluateAll(
            (nodes) =>
              nodes.length === 6 && nodes.every((n) => getComputedStyle(n).backgroundImage !== 'none'),
          ),
      );
      await shot('atlas');
    }
    await page.click('#closePanel');
  }
  await page.setViewportSize({ width: 320, height: 568 });
  for (const item of await page.locator('.toolbar button,#dial').all()) {
    const box = await item.boundingBox();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 320 && box.y + box.height <= 568);
  }
  await page.click('#files');
  const chooser = page.waitForEvent('filechooser');
  await page.getByText('导入存档', { exact: true }).click();
  await (await chooser).setFiles('tests/fixtures/legacy.json');
  await page.getByRole('button', { name: '确认载入并备份', exact: true }).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('doupo.41.save')).rev === 36);
  await page.reload();
  assert.match(await page.textContent('#topic'), /三年之约/);
  await next.click();
  assert.equal((await saved()).rev, 36);
  await page.click('#cycle');
  await page.click('#closePanel');
  const legacy = decode(JSON.stringify(await saved()));
  while (!legacy.run.state.ended) {
    const turn = legacy.run.peek();
    if (turn.slot.choose) legacy.run.choose(0);
    legacy.run.commit();
    assert.ok(legacy.run.count < 4000);
  }
  await page.evaluate(
    (text) => localStorage.setItem('doupo.41.save', text),
    encode(legacy.run, legacy.book, legacy.seen),
  );
  await page.reload();
  await page.click('#closePanel');
  await page.click('#cycle');
  await page.getByText('查看此生', { exact: true }).click();
  assert.equal(await page.textContent('#panelTitle'), '此生终章');
  await page.locator('.ending summary').click();
  await page.locator('#panelBody img').evaluate((img) => img.decode());
  await page.click('#closePanel');
  await page.click('#dial');
  const marks = page.locator('.inherit-options button');
  const confirm = page.locator('.inherit-footer button');
  assert.equal(await confirm.isDisabled(), true);
  await marks.first().click();
  await confirm.click();
  assert.equal((await saved()).rev, CURRENT_REVISION);
  assert.deepEqual((await saved()).life.trace, []);
  await page.setViewportSize({ width: 390, height: 844 });
  const group = process.argv[2];
  const prefix = { planning: 'plan', feedback: 'craft' }[group] || group;
  const files = (await readdir('dist/demos')).filter((name) => {
    if (!name.endsWith('.json')) return false;
    if (group === 'combat') return name.endsWith('Combat.json');
    return !prefix || name.startsWith(prefix);
  });
  assert.ok(files.length > 0);
  for (const file of files) {
    const text = await readFile('dist/demos/' + file, 'utf8');
    const { run } = decode(text);
    await page.evaluate((raw) => localStorage.setItem('doupo.41.save', raw), text);
    await page.reload();
    assert.deepEqual((await saved()).life, run.pack());
    const initial = run.peek().slot;
    assert.equal(await page.textContent('#topic'), initial.title);
    const result = randomStep(run);
    await next.click();
    assert.equal(await page.locator('[role=dialog]:visible,canvas').count(), 0, file);
    assert.equal(await page.textContent('#answer'), result.options[result.index].option.label, file);
    assert.deepEqual((await saved()).life, run.pack(), file);
    if (initial.scene?.type === 'combat') assert.equal(result.slot.id, initial.id + 'Result');
    await page.reload();
    assert.deepEqual(decode(JSON.stringify(await saved())).run.state, run.state, file);
  }
  console.log('Random scenes OK', files.length);
  const dragon = new Life(10);
  while (dragon.peek()?.slot.id !== 'peril' && !dragon.state.ended) randomStep(dragon);
  await page.evaluate((raw) => localStorage.setItem('doupo.41.save', raw), encode(dragon, data.book, []));
  await page.setViewportSize({ width: 744, height: 836 });
  await page.reload();
  assert.match(await page.textContent('#upcoming'), /陨落风险 16.0%/);
  assert.match(await page.textContent('.training'), /180 年/);
  assert.ok((await page.locator('#head').boundingBox()).x > (await page.locator('#moment').boundingBox()).x);
  await next.click();
  assert.equal(await page.textContent('.events li:first-child strong'), await page.textContent('#answer'));
  await shot('peril-desktop');
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  await shot('peril-mobile');
  const actor = new Life(1);
  const start = encode(actor, data.book, []);
  await page.evaluate((raw) => localStorage.setItem('doupo.41.save', raw), start);
  await page.reload();
  let steps = 0;
  while (!actor.state.ended) {
    randomStep(actor);
    steps++;
  }
  await next.evaluate((button, count) => {
    for (let i = 0; i < count; i++) button.click();
  }, steps);
  assert.deepEqual((await saved()).life, actor.pack());
  assert.equal((await saved()).book.lives, 1);
  assert.equal(await page.textContent('#sceneTitle'), '再入轮回');
  await shot('ending-phone');
  await marks.getByText('兽魂', { exact: true }).click();
  await confirm.click();
  assert.equal((await saved()).life.mark, '兽魂');
  assert.equal((await saved()).book.lives, 1);
  assert.deepEqual((await saved()).life.trace, []);
  const dead = new Life(169);
  while (!dead.state.ended) randomStep(dead);
  assert.ok(dead.state.dead);
  const beforeDeath = dead.pack();
  beforeDeath.trace.pop();
  const checkpoint = encode(Life.restore(beforeDeath), data.book, []);
  await page.evaluate((raw) => localStorage.setItem('doupo.41.save', raw), checkpoint);
  await page.reload();
  await next.click();
  assert.equal(await page.textContent('.ending-hero h3'), '异火焚身');
  assert.equal(await confirm.isDisabled(), true);
  const completed = await saved();
  await marks.first().click();
  assert.deepEqual(await saved(), completed);
  await page.reload();
  assert.deepEqual(await saved(), completed);
  assert.equal(await confirm.isDisabled(), true);
  await page.click('#closePanel');
  await page.click('#restart');
  assert.deepEqual(await saved(), completed);
  await marks.first().click();
  await marks.getByText('丹心', { exact: true }).click();
  assert.equal(await page.locator('.inherit-options [aria-pressed=true]').count(), 1);
  await shot('inheritance-phone');
  await confirm.click();
  const inherited = await saved();
  assert.equal(inherited.life.mark, '丹心');
  assert.equal(inherited.life.past, dead.state.ending);
  assert.deepEqual(inherited.life.ancestry, completed.book.history[0].ancestry);
  assert.deepEqual(inherited.book, completed.book);
  assert.equal(Life.restore(inherited.life).state.sense, 2);
  assert.equal(Life.restore(inherited.life).state.armor, 0);
  await page.reload();
  assert.deepEqual(await saved(), inherited);
  await next.click();
  assert.equal((await saved()).life.trace.length, 1);
  await offlineTest(browser);
  assert.deepEqual(errors, []);
  console.log('Edge OK: keyboard, random steps, save, panels, mobile, legacy, rebirth');
} finally {
  await browser.close();
}
