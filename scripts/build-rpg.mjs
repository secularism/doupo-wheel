import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const [template, css, result] = await Promise.all([
  readFile('src/rpg/index.html', 'utf8'),
  readFile('src/rpg/style.css', 'utf8'),
  build({
    entryPoints: ['src/rpg/main.tsx'],
    write: false,
    bundle: true,
    format: 'iife',
    charset: 'utf8',
    target: 'es2020',
    minify: true,
    legalComments: 'none',
  }),
]);

const html = template
  .replace('/*STYLE*/', () => css)
  .replace('/*GAME*/', () => result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'));

await mkdir('dist/rpg', { recursive: true });
await writeFile('dist/rpg/index.html', html);
console.log('Built dist/rpg/index.html', Buffer.byteLength(html), 'bytes');
