// Pack the Vite build for file:// demos. Fail explicitly if it gains lazy
// chunks or external assets. Normal hosting should always serve dist/.
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { Script } from 'node:vm';
import { join } from 'node:path';

const dir = 'dist';
const html = await readFile(join(dir, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="(\.\/assets\/[^"]+\.js)"[^>]*><\/script>/g)];
const styles = [...html.matchAll(/<link\b[^>]*\bhref="(\.\/assets\/[^"]+\.css)"[^>]*>/g)];
const favicon = html.match(/<link\b[^>]*\brel="icon"[^>]*\bhref="(\.\/assets\/[^"/]+\.png)"[^>]*>/);
const files = await readdir(join(dir, 'assets'));
if (scripts.length !== 1 || styles.length !== 1 || files.length !== (favicon ? 3 : 2))
  throw Error('Offline export requires one JS file, one CSS file and at most one PNG favicon.');
const read = (path) => readFile(join(dir, path), 'utf8');
const script = await read(scripts[0][1]),
  css = await read(styles[0][1]);
const externalCss = [...css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)].some(
  ([, url]) => !url.startsWith('data:') && !url.startsWith('#'),
);
if (externalCss || /@import\b/i.test(css) || /\bimport\s*\(/.test(script))
  throw Error('Offline export would still load external files.');
// Verify the same program also parses as a classic, strict-mode script.
const bundle = '"use strict";\n' + script.replace(/<\/script/gi, '<\\/script');
new Script(bundle);
const licenses = ['OFL-ADLaM-Display.txt', 'OFL-Google-Sans.txt'];
const notices = await Promise.all(
  licenses.map(async (name) => {
    const notice = await readFile(join('src/assets/fonts', name), 'utf8');
    await writeFile(join(dir, name), notice);
    return notice;
  }),
);
let standalone = html
  .replace(scripts[0][0], '')
  .replace(styles[0][0], () => '<style>/*\n' + notices.join('\n\n') + '\n*/\n' + css + '</style>')
  .replace('</body>', () => '<script>\n' + bundle + '\n</script>\n</body>');
if (favicon) {
  const png = await readFile(join(dir, favicon[1]));
  standalone = standalone.replace(
    favicon[0],
    favicon[0].replace(favicon[1], 'data:image/png;base64,' + png.toString('base64')),
  );
}
const externalLinks = [...standalone.matchAll(/<link\b[^>]*\bhref="([^"]+)"/g)].some(
  ([, url]) => !url.startsWith('data:image/png;base64,'),
);
if (externalLinks || /<script[^>]+\bsrc=|<audio|AudioContext|HTMLAudioElement/.test(standalone))
  throw Error('Unexpected dependency or audio in offline output');
await mkdir('dist-offline', { recursive: true });
await writeFile('dist-offline/index.html', standalone);
console.log('Offline game ready in dist-offline/index.html');
