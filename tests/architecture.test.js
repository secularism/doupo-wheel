import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { posix } from 'node:path';
import ts from 'typescript';
import { samples } from '../src/data/samples.js';

test('试玩入口名称唯一，事件 ID 可用作文件名', () => {
  const names = Object.values(samples);
  assert.ok(names.length > 0);
  assert.equal(new Set(names).size, names.length);
  for (const [id, label] of Object.entries(samples)) {
    assert.match(id, /^[a-z][A-Za-z0-9]+$/);
    assert.ok(label.trim());
  }
});

test('数据只依赖数据，剧情与引擎不依赖界面或存储', () => {
  const errors = [];
  for (const layer of ['data', 'engine', 'story', 'render', 'mini']) {
    const root = 'src/' + layer;
    for (const file of readdirSync(root, { recursive: true })) {
      if (!/\.[jt]s$/.test(file)) continue;
      const path = posix.join(root, file.replaceAll('\\', '/'));
      const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest);
      function visit(node) {
        const spec =
          ts.isImportDeclaration(node) || ts.isExportDeclaration(node)
            ? node.moduleSpecifier
            : ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword
              ? node.arguments[0]
              : null;
        if (spec && ts.isStringLiteral(spec)) {
          const target = posix.join(posix.dirname(path), spec.text);
          const allowed = ['src/data/'];
          if (layer !== 'data') allowed.push('src/engine/');
          if (
            layer === 'story' ||
            (layer === 'engine' && ['run.js', 'life.js', 'effects.js', 'index.js'].includes(file))
          )
            allowed.push('src/story/');
          if (layer === 'render') allowed.push('src/render/', 'assets/');
          if (layer === 'mini') allowed.push('src/mini/', 'src/render/', 'src/story/');
          if (path === 'src/engine/session-rules.js') allowed.push('src/compat/');
          if (!spec.text.startsWith('.') || !allowed.some((dir) => target.startsWith(dir)))
            errors.push(path + ' → ' + spec.text);
        }
        ts.forEachChild(node, visit);
      }
      visit(source);
    }
  }
  assert.deepEqual(errors, []);
});
