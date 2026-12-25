import { samples } from '../src/data/samples.js';
import { mini } from './mini.mjs';
import { mobile } from './mobile.mjs';
import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
export async function render() {
  const read = (p) => readFile(p, 'utf8');
  const demos = Object.fromEntries(
    await Promise.all(Object.keys(samples).map(async (id) => [id, await read(`dist/demos/${id}.json`)])),
  );
  const [template, css, script] = await Promise.all([
    read('src/web/index.html'),
    read('src/web/style.css'),
    build({
      entryPoints: ['src/web/app.ts'],
      write: false,
      metafile: true,
      define: { SAMPLE_DATA: JSON.stringify(demos) },
      bundle: true,
      format: 'iife',
      charset: 'utf8',
      target: 'es2020',
      loader: { '.svg': 'base64' },
      minify: true,
      legalComments: 'none',
    }),
  ]);
  // 离线单文件也保留实际打包依赖的许可文本。
  const packages = new Set(
    Object.keys(script.metafile.inputs)
      .map((file) => file.match(/^node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0])
      .filter(Boolean),
  );
  const notices = await Promise.all(
    [...packages].sort().map(async (dir) => {
      const license = await read(dir + '/LICENSE').catch(() => read(dir + '/LICENSE.md'));
      return dir.slice('node_modules/'.length) + '\n' + license;
    }),
  );
  return template
    .replace(
      '</body>',
      () =>
        '<script type="text/plain" id="third-party-licenses">' +
        notices.join('\n\n').replace(/<\/script/gi, '<\\/script') +
        '</script></body>',
    )
    .replace('/*STYLE*/', () => css)
    .replace('/*GAME*/', () => script.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'));
}
if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const page = await render();
  await mkdir('dist', { recursive: true });
  await writeFile('dist/index.html', page);
  await mobile(page);
  await mini();
  console.log('Built dist/index.html', Buffer.byteLength(page), 'bytes');
}
