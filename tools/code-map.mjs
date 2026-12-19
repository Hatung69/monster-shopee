// Create a deterministic, local index without importing or running the game.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { posix } from 'node:path';
import ts from 'typescript';

const args = process.argv.slice(2);
if (args.length > 1 || !['--write', '--check', undefined].includes(args[0]))
  throw Error('Usage: node tools/code-map.mjs [--write|--check]');
const mapFile = 'docs/code-map.md';
const root = new URL('../', import.meta.url);
const path = (file) => new URL(file.split('/').map(encodeURIComponent).join('/'), root);
const clean = (text) => text.replace(/\r\n?/g, '\n');
const js = /\.[cm]?[jt]sx?$/i;
const allowed = /\.(?:[cm]?[jt]sx?|css|html|jsonc?|svg|woff2?|ttf|png|webp|txt|md|glsl|wgsl)$/i;
const points = [
  'index.html',
  'package.json',
  'package-lock.json',
  'vercel.json',
  '.nvmrc',
  '.gitignore',
  '.prettierrc.json',
];
for (const item of readdirSync(root, { withFileTypes: true })) {
  if (item.isFile() && /^(tsconfig(\.[\w-]+)*\.json|vite\.config\.[cm]?[jt]s)$/.test(item.name))
    points.push(item.name);
}
function scan(folder) {
  for (const f of readdirSync(path(folder), { withFileTypes: true })) {
    if (f.name.startsWith('.') || ['node_modules', 'coverage', 'dist', 'dist-offline'].includes(f.name))
      continue;
    const child = folder + '/' + f.name;
    if (f.isDirectory()) scan(child);
    else if (f.isFile() && allowed.test(f.name)) points.push(child);
  }
}
for (const folder of ['src', 'server', 'api', 'relay', 'tests', 'tools']) scan(folder);

function analyze(file, code) {
  const tree = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
  const exports = new Set(),
    deps = new Set(),
    tests = [];
  const add = (node) => {
    if (!node || !ts.isStringLiteralLike(node)) return;
    const spec = node.text;
    if (spec.startsWith('.')) deps.add(posix.join(posix.dirname(file), spec));
  };
  for (const node of tree.statements) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) add(node.moduleSpecifier);
    if (ts.isExportDeclaration(node)) {
      if (node.exportClause && ts.isNamedExports(node.exportClause)) {
        for (const item of node.exportClause.elements) exports.add(item.name.text);
      } else exports.add(node.exportClause?.name.text ?? '*');
    } else if (ts.isExportAssignment(node)) exports.add('default');
    else if (node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
      if (node.name) exports.add(node.name.text);
      if (ts.isVariableStatement(node))
        for (const v of node.declarationList.declarations) exports.add(v.name.getText(tree));
      if (node.modifiers.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) exports.add('default');
    }
  }
  function visit(n) {
    if (ts.isCallExpression(n)) {
      if (n.expression.kind === ts.SyntaxKind.ImportKeyword) add(n.arguments[0]);
      if (
        ts.isIdentifier(n.expression) &&
        n.expression.text === 'test' &&
        n.arguments[0] &&
        ts.isStringLiteralLike(n.arguments[0])
      )
        tests.push(n.arguments[0].text);
    }
    ts.forEachChild(n, visit);
  }
  visit(tree);
  return { exports: [...exports], deps: [...deps].sort(), tests };
}
const rows = new Map();
for (const file of points.sort()) {
  const bytes = readFileSync(path(file));
  const binary = /\.(woff2?|ttf|png|webp)$/i.test(file);
  const text = binary ? '' : clean(bytes.toString('utf8'));
  const hash = createHash('sha256')
    .update(binary ? bytes : text)
    .digest('hex')
    .slice(0, 12);
  rows.set(file, { hash, text, ...(js.test(file) ? analyze(file, text) : {}) });
}

const short = (s) => s.replace(/^src\//, '');
const link = (file) =>
  '[' +
  short(file).replaceAll('|', '\\|') +
  '](../' +
  file.split('/').map(encodeURIComponent).join('/') +
  ')';
const cell = (items) =>
  items.map((s) => '`' + s.replaceAll('|', '\\|').replaceAll('\n', ' ') + '`').join(', ') || '—';
const modules = [...rows].filter(([, row]) => row.deps);
const tests = modules.filter(([file]) => file.startsWith('tests/'));
const game = modules.filter(([file]) => file.startsWith('src/'));
const backend = modules.filter(([file]) => /^(api|server|relay)\//.test(file));
const out = [
  '# Chỉ mục mã nguồn Monster Shopee',
  '',
  'Tạo bằng `npm run context:update`. Dùng `npm run context:check` để phát hiện tệp đã đổi. Xem [kiến trúc](architecture.md) để hiểu luồng chạy.',
  '',
  'Các đường dẫn rút gọn trong bảng game tính từ `src/`. Bảng liệt kê import nội bộ trực tiếp, kể cả kiểu và re-export. Tìm tên đường dẫn để xem nơi dùng. Chỉ mục không suy luận hành vi hoặc thứ tự gọi hàm.',
  '',
  '## Game',
  '',
  '| Tệp | Tên export | Import nội bộ |',
  '| --- | --- | --- |',
];
for (const [file, row] of game)
  out.push('| ' + link(file) + ' | ' + cell(row.exports) + ' | ' + cell(row.deps.map(short)) + ' |');
out.push('', '## Máy chủ co-op', '', '| Tệp | Tên export | Import nội bộ |', '| --- | --- | --- |');
for (const [file, row] of backend)
  out.push('| ' + link(file) + ' | ' + cell(row.exports) + ' | ' + cell(row.deps) + ' |');
out.push('', '## Kiểm thử', '');
for (const [file, row] of tests) {
  out.push('- ' + link(file) + (row.exports.length ? ' · ' + cell(row.exports) : ''));
  for (const test of row.tests) out.push('  - ' + cell([test]));
}
out.push('', '## Giao diện', '', 'Thứ tự import trực tiếp trong ' + link('src/styles/main.css'), '');
for (const match of rows.get('src/styles/main.css').text.matchAll(/@import\s+['"]([^'"]+)['"]/g)) {
  const file = posix.join('src/styles', match[1]);
  out.push('1. ' + (rows.has(file) ? link(file) : cell([match[1]])));
}
const ids = [...rows.get('index.html').text.matchAll(/\sid=["']([\w-]+)["']/g)].map((m) => m[1]);
out.push('', 'ID trong ' + link('index.html') + ' theo thứ tự xuất hiện', '', cell(ids));
out.push(
  '',
  '## Tệp đầu vào',
  '',
  'Mỗi dòng dùng 12 ký tự đầu của SHA-256 để dò thay đổi, có chuẩn hóa xuống dòng cho tệp văn bản. Chỉ quét định dạng đã khai báo ở `src/`, `server/`, `api/`, `relay/`, `tests/`, `tools/` và tệp cấu hình gốc đã chọn. Bỏ qua `docs/`, `node_modules/`, `dist/` và `dist-offline/`. Không đặt dữ liệu riêng tư trong các tệp nguồn được quét.',
  '',
  '<details>',
  '<summary>' + rows.size + ' tệp được theo dõi</summary>',
  '',
  '```text',
);
for (const [file, row] of rows) out.push(row.hash + '  ' + file);
out.push('```', '', '</details>', '');
const doc = out.join('\n');
const summary =
  rows.size +
  ' files · ' +
  game.length +
  ' game JS/TS files · ' +
  tests.flatMap(([, r]) => r.tests).length +
  ' named tests';
if (args[0] === '--write') {
  mkdirSync(path('docs'), { recursive: true });
  writeFileSync(path(mapFile), doc);
  console.log('Updated ' + mapFile + ' · ' + summary);
} else {
  let old = '';
  try {
    old = clean(readFileSync(path(mapFile), 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (old !== doc) {
    const previous = new Map(
      [...old.matchAll(/^([a-f0-9]{12})  (.+)$/gm)].map(([, hash, name]) => [name, hash]),
    );
    for (const [name, row] of rows) {
      if (row.hash !== previous.get(name))
        console.error((previous.has(name) ? 'Changed ' : 'Added ') + name);
      previous.delete(name);
    }
    for (const name of previous.keys()) console.error('Removed ' + name);
    console.error('Index missing or stale. Review changes and run npm run context:update.');
    process.exitCode = 1;
  } else console.log('Index up to date · ' + summary);
}
