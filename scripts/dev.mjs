import { createServer } from 'node:http';
import { render } from './build.mjs';
const server = createServer(async (req, res) => {
  if (req.url !== '/' && req.url !== '/index.html') {
    res.writeHead(404).end();
    return;
  }
  try {
    const page = await render();
    res
      .writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      .end(page);
  } catch (err) {
    console.error(err);
    res.writeHead(500).end('Build failed. See terminal.');
  }
});
server.listen(3737, '127.0.0.1', () => console.log('http://127.0.0.1:3737/'));
