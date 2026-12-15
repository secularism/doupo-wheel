import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
export async function mini() {
  const dir = 'dist/mini';
  await mkdir(dir + '/pages', { recursive: true });
  for (const file of ['app.js', 'app.json', 'project.config.json', 'pages/game.wxml', 'pages/game.wxss'])
    await copyFile('src/mini/' + file, dir + '/' + file);
  await build({
    entryPoints: ['src/mini/pages/game.js'],
    bundle: true,
    format: 'iife',
    target: 'es2018',
    minify: true,
    charset: 'utf8',
    outfile: dir + '/pages/game.js',
  });
}
