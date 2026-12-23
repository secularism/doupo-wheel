import { mini } from './mini.mjs';
import { mobile } from './mobile.mjs';
import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
export async function render() {
  const read = (p) => readFile(p, 'utf8');
  const demos = Object.fromEntries(
    await Promise.all(
      [
        'summons',
        'assembly',
        'vote',
        'homecoming',
        'explore',
        'craft',
        'council',
        'plan',
        'letters',
        'den',
        'letterBrew',
        'desertDecision',
        'desertSurvey',
        'desertCombat',
        'expeditionChoice',
      ].map(async (id) => [id, await read(`dist/demos/${id}.json`)]),
    ),
  );
  const [template, css, script] = await Promise.all([
    read('src/web/index.html'),
    read('src/web/style.css'),
    build({
      entryPoints: ['src/web/app.js'],
      write: false,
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
  return template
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
