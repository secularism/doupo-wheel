import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import assert from 'node:assert/strict';
export async function offlineTest(browser) {
  const server = createServer(async (req, res) => {
    const path = req.url.slice(1) || 'index.html';
    const type = {
      'index.html': 'text/html; charset=utf-8',
      'sw.js': 'application/javascript',
      'icon-192.png': 'image/png',
      'icon-512.png': 'image/png',
      'app.webmanifest': 'application/manifest+json',
    }[path];
    if (typeof type !== 'string') return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': type }).end(await readFile('dist/mobile/' + path));
  });
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await page.tap('#dial');
    assert.equal(await page.locator('.choice-btn').count(), 0);
    await page.waitForFunction(() => localStorage.getItem('doupo.41.save'));
    await context.setOffline(true);
    await page.reload();
    assert.match(await page.textContent('#topic'), /先天命格/);
    await page.tap('#dial');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('doupo.41.save')).life.trace.length), 2);
    console.log('Mobile offline OK');
  } finally {
    await context.close();
    server.close();
  }
}
