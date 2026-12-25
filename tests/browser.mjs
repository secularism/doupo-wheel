import { oldSchool } from '../scripts/school.js';
import { offlineTest } from './offline.mjs';
import { CURRENT_REVISION } from '../src/engine/revision.ts';
import { Life } from '../src/engine/life.ts';
import { decode, encode } from '../src/platform/save.ts';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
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
  assert.equal(await page.locator('.choice-btn').count(), 5);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Enter');
  for (let i = 0; i < 4; i++) {
    if (i) await page.click('#dial');
    await page.locator('.choice-btn').first().click();
    await page.waitForFunction(
      (n) => JSON.parse(localStorage.getItem('doupo.41.save'))?.life.trace.length === n,
      i + 1,
    );
  }
  await page.click('#dial');
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem('doupo.41.save')).life.trace.length === 5,
  );
  const data = await saved();
  await page.reload();
  assert.deepEqual(await saved(), data);
  await page.click('#speed');
  await page.click('#speed');
  await page.click('#auto');
  await page.getByText('到终局，仅停在自主选择').click();
  await page.waitForSelector('#choiceModal');
  assert.equal(await page.textContent('#auto'), '自动');
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('phone');
  for (const id of ['goals', 'profile', 'journal', 'cycle', 'collection', 'ties']) {
    await page.click('#' + id);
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
  await page.click('#ties');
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
  assert.equal(await page.textContent('#panelTitle'), '此生终章');
  await page.locator('#panelBody img').evaluate((img) => img.decode());
  await page.click('#closePanel');
  await page.click('#restart');
  assert.equal((await saved()).rev, CURRENT_REVISION);
  assert.deepEqual((await saved()).life.trace, []);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('#collection');
  await page.getByText('碧落鼎', { exact: true }).click();
  const vessel = page.locator('.vessel');
  const first = await vessel.evaluate((c) => c.toDataURL());
  await vessel.press('ArrowRight');
  assert.notEqual(first, await vessel.evaluate((c) => c.toDataURL()));
  await shot('vessel');
  const run = new Life(1);
  while (!run.state.ended && run.peek().slot.id !== 'camp') {
    const p = run.peek();
    if (p.slot.choose) run.choose(p.slot.id === 'mode' ? 1 : 0);
    run.commit();
  }
  assert.equal(run.peek().slot.id, 'camp');
  const campSave = encode(run, (await saved()).book, []);
  await page.evaluate((text) => localStorage.setItem('doupo.41.save', text), campSave);
  await page.reload();
  await page.click('#dial');
  const campBefore = Life.restore((await saved()).life).state.herbs;
  await page.getByText('采集灵草', { exact: true }).click();
  assert.equal(Life.restore((await saved()).life).state.herbs, campBefore + 2);
  assert.equal(await page.locator('#choiceModal:not([hidden])').count(), 0);
  await page.evaluate((text) => localStorage.setItem('doupo.41.save', text), campSave);
  await page.reload();
  await page.click('#dial');
  await page.getByText('展开山河图', { exact: true }).click();
  await page.locator('.valley').waitFor();
  await page.locator('.valley').press('ArrowRight');
  await page.getByText('前方山势陡峭，请绕行').waitFor();
  const mapState = async () => Life.restore((await saved()).life);
  assert.equal(await page.locator('.sideQuest').count(), 3);
  const start = await mapState();
  await page.locator('.sideQuest').first().click();
  await page.locator('.valley').press('Enter');
  await page.getByText('帮忙捞起药箱', { exact: true }).waitFor();
  assert.equal((await mapState()).count, start.count + 1);
  assert.equal((await mapState()).peek().slot.id, 'roadEvent');
  await page.reload();
  await page.click('#dial');
  await page.getByText('帮忙捞起药箱', { exact: true }).click();
  await page.locator('.valley').waitFor();
  assert.equal((await mapState()).count, start.count + 2);
  assert.equal((await mapState()).state.herbs, start.state.herbs + 2);
  await page.reload();
  await page.click('#dial');
  assert.equal(await page.locator('.sideQuest').count(), 2);
  await page.locator('.landmark').first().click();
  await shot('map');
  await page.locator('.valley').press('Enter');
  const mapRun = await mapState();
  assert.deepEqual(mapRun.state.visited, ['药谷']);
  assert.equal(mapRun.peek().slot.id, 'trailRoll');
  mapRun.commit();
  await page.click('#dial');
  assert.deepEqual((await mapState()).trace, mapRun.trace);
  await page.click('#ties');
  await page.getByText('故人行迹 · 年度推演').waitFor();
  await shot('world');
  const complete = oldSchool();
  const beforeEnd = complete.pack();
  const last = beforeEnd.trace.pop();
  const prior = Life.restore(beforeEnd);
  await page.evaluate(
    (text) => localStorage.setItem('doupo.41.save', text),
    encode(prior, (await saved()).book, []),
  );
  await page.reload();
  await page.click('#dial');
  await page.locator('.choice-btn').nth(last[1]).click();
  await page.getByText('留给下一世').waitFor();
  await page.click('#closePanel');
  await page.click('#restart');
  const next = await saved();
  assert.equal(next.life.ancestry.heir, '山村少年');
  const child = new Life(1, '', next.life.past, next.life.ancestry);
  while (!child.state.ended && child.peek().slot.id !== 'homecoming') {
    const p = child.peek();
    if (p.slot.choose) child.choose(p.slot.id === 'mode' ? 1 : 0);
    child.commit();
  }
  await page.evaluate(
    (text) => localStorage.setItem('doupo.41.save', text),
    encode(child, next.book, []),
  );
  await page.reload();
  await page.click('#dial');
  await page.getByText('重开旧山门').waitFor();
  await shot('heritage');
  await page.getByText('重开旧山门').click();
  await page.waitForSelector('#dial[aria-disabled=false]');
  assert.equal(Life.restore((await saved()).life).state.sect, 1);
  for (const name of ['summons', 'assembly', 'vote', 'homecoming', 'explore', 'craft', 'council']) {
    await page.reload();
    await page.click('#files');
    const file = page.waitForEvent('filechooser');
    await page.getByText('导入存档', { exact: true }).click();
    await (await file).setFiles(`dist/demos/${name}.json`);
    await page.getByRole('button', { name: '确认载入并备份', exact: true }).click();
    const expected = JSON.parse(
      await (await import('node:fs/promises')).readFile(`dist/demos/${name}.json`, 'utf8'),
    );
    await page.waitForFunction(
      (count) => JSON.parse(localStorage.getItem('doupo.41.save')).life.trace.length === count,
      expected.life.trace.length,
    );
    assert.deepEqual((await saved()).life, expected.life);
    await page.reload();
    assert.ok(
      (await page.textContent('#topic')).includes(Life.restore(expected.life).peek().slot.title),
    );
    console.log('import OK', name);
  }
  const storage = () =>
    page.evaluate(() => [
      localStorage.getItem('doupo.41.save'),
      localStorage.getItem('doupo3.collection'),
    ]);
  const before = await storage();
  await page.click('#sample');
  await shot('samples');
  await page.locator('.samples button').first().click();
  await page.getByText('留下抄录散卷').waitFor();
  await shot('snow');
  await page.getByText('留下抄录散卷').click();
  await page.waitForSelector('#dial[aria-disabled=false]');
  await page.click('#ties');
  await page.getByText('旧门宗谱').waitFor();
  await shot('house');
  await page.click('#closePanel');
  await page.click('#sample');
  await page.getByRole('button', { name: '返回原进度' }).click();
  assert.deepEqual(await storage(), before);
  assert.match(await page.textContent('#topic'), /天府急令/);
  await offlineTest(browser);
  assert.deepEqual(errors, []);
  console.log('Edge OK: keyboard, direct actions, save, auto, panels, mobile, legacy, restart');
} finally {
  await browser.close();
}
