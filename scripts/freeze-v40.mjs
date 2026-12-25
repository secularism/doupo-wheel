import { build } from 'esbuild';
import { access, writeFile, readFile } from 'node:fs/promises';

const destination = 'src/compat/v40.js';
let exists = false;
try {
  await access(destination);
  exists = true;
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
if (exists) throw Error('4.0 compatibility snapshot already exists. It must not be regenerated.');
const result = await build({
  entryPoints: ['src/engine/index.ts'],
  bundle: true,
  write: false,
  format: 'esm',
  target: 'es2020',
  charset: 'utf8',
  legalComments: 'none',
});
await writeFile(
  destination,
  '// Frozen 4.0 rules. Do not edit or regenerate.\n' + result.outputFiles[0].text,
);
await writeFile('tests/fixtures/v40.json', await readFile('dist/demos/craft.json'));
console.log('Frozen 4.0 engine and saved a replay fixture.');
