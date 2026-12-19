import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, relative, resolve } from 'node:path';
import { preProcessFile } from 'typescript';
import test from 'node:test';

// Reject cycles even when a bundler could hide them behind live bindings.
test('The runtime module graph is acyclic and ships without external modules', () => {
  const root = fileURLToPath(new URL('../src/', import.meta.url));
  const done = new Set();
  function visit(file, chain) {
    if (done.has(file)) return;
    const key = relative(root, file);
    assert(!chain.includes(key), [...chain, key].join(' -> '));
    const source = readFileSync(file, 'utf8');
    for (const { fileName } of preProcessFile(source, true, true).importedFiles) {
      assert(fileName.startsWith('.'), 'External runtime dependency in ' + key);
      visit(resolve(dirname(file), fileName), [...chain, key]);
    }
    done.add(file);
  }
  visit(resolve(root, 'main.ts'), []);
});
