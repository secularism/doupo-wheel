import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
export async function mobile(page) {
  const dir = 'dist/mobile';
  await mkdir(dir, { recursive: true });
  const html = page
    .replace(
      '</head>',
      '<link rel="manifest" href="./app.webmanifest"><link rel="apple-touch-icon" href="./icon-192.png"></head>',
    )
    .replace(
      '</body>',
      `<script>if(location.protocol!=='file:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{document.getElementById('saved').textContent='离线缓存失败'})</script></body>`,
    );
  const hash = createHash('sha256').update(html);
  await writeFile(dir + '/index.html', html);
  for (const asset of ['app.webmanifest', 'icon-192.png', 'icon-512.png']) {
    const data = await readFile('src/mobile/' + asset);
    hash.update(data);
    await writeFile(dir + '/' + asset, data);
  }
  const worker = await readFile('src/mobile/sw.js', 'utf8');
  await writeFile(
    dir + '/sw.js',
    worker.replace('BUILD_ID', hash.update(worker).digest('hex').slice(0, 16)),
  );
}
