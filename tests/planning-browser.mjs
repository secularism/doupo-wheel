import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { readFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { CURRENT_SAVE_KEY } from '../src/platform/vault.ts';
import { decode } from '../src/platform/save.ts';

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
  await page.locator('.valley canvas').waitFor();
  assert.match(await page.locator('.travel-info').innerText(), /防御.*灵草.*商金/);
  await page.screenshot({ path: 'test-results/react-map-phone.png' });
  await page.click('#closeChoice');
  assert.equal(await page.locator('.valley canvas').count(), 0);
  await page.click('#dial');
  await page.locator('.valley canvas').waitFor();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: 'test-results/react-map-desktop.png' });
  await page.setViewportSize({ width: 390, height: 844 });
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
  await page.click('#odds');
  assert.deepEqual(await page.locator('#panelBody .craft-chance strong').allTextContents(), [
    '25%',
    '60%',
    '15%',
  ]);
  await page.click('#closePanel');
  assert.deepEqual(
    decode(await page.evaluate((k) => localStorage.getItem(k), CURRENT_SAVE_KEY)).run.trace,
    explored.run.trace,
  );
  const restore = async (data) => {
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [CURRENT_SAVE_KEY, data]);
    await page.reload();
    await page.click('#dial');
  };
  const run = async () =>
    decode(await page.evaluate((k) => localStorage.getItem(k), CURRENT_SAVE_KEY)).run;
  await restore(text);
  await page.getByText('前往坊市', { exact: true }).click();
  const market = await run();
  assert.equal(market.state.day, before.run.state.day + 3);
  assert.equal(market.peek().slot.id, 'bazaar');
  const buy = page.getByRole('button', { name: /拍下护心古玉/ });
  assert.match(await buy.textContent(), /交易后余 50 商金/);
  await page.screenshot({ path: 'test-results/market-phone.png' });
  await buy.click();
  await page.reload();
  assert.equal((await run()).state.silver, 50);
  assert.equal((await run()).state.ward, market.state.ward + 1);
  const craft = await readFile('dist/demos/craft.json', 'utf8');
  const camp = JSON.parse(craft);
  camp.life.trace.pop();
  await restore(JSON.stringify(camp));
  const pupil = (await run()).state.pupil;
  await page.getByText('传授弟子斗技', { exact: true }).click();
  assert.equal((await run()).state.pupil, pupil + 1);
  assert.equal((await run()).state.silver, 27);
  await restore(JSON.stringify(camp));
  const herbs = (await run()).state.herbs;
  await page.getByText('开炉炼丹', { exact: true }).click();
  assert.equal((await run()).state.herbs, herbs - 1);
  assert.deepEqual((await run()).trace, JSON.parse(craft).life.trace);
  await page.locator('.open-furnace').waitFor();
  await page.screenshot({ path: 'test-results/furnace-phone.png' });
  await page.click('#closeChoice');
  await page.reload();
  await page.click('#dial');
  assert.deepEqual(await page.locator('.craft-chance strong').allTextContents(), ['10%', '45%', '45%']);
  assert.equal(await page.locator('#choiceList .choice-btn').count(), 0);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: 'test-results/furnace-desktop.png' });
  const expected = decode(craft).run;
  expected.peek();
  expected.commit();
  await page.locator('.open-furnace').evaluate((b) => {
    b.click();
    b.click();
  });
  await page.reload();
  assert.deepEqual((await run()).trace, expected.trace);
  assert.equal((await run()).state.herbs, herbs - 1);
  assert.equal((await run()).state.elixirs, expected.state.elixirs);
  await restore(saved);
  await page.locator('.valley canvas').waitFor();
  await page.click('#closeChoice');
  await page.evaluate(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.click('#dial');
  await page.locator('.valley svg').waitFor();
  await page.locator('.landmark').first().click();
  await page.locator('.valley').press('Enter');
  assert.deepEqual((await run()).trace, explored.run.trace);
  assert.deepEqual(errors, []);
  console.log(
    'Planning Edge OK: active action, 20-day cost, reload, keyboard map confirmation, saved exploration, market, pupil, craft replay',
  );
} finally {
  await browser.close();
}
