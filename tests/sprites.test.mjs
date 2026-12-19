import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PNG } from 'pngjs';
import { compileSprite } from '../tools/import-sprite.mjs';
import { frameAt } from '../src/effects/sprite-frames.js';
import { atlasUrl, sprite } from '../src/assets/sprites/fire-rain-fireball.sprite.js';

const source = (extension) =>
  new URL('../src/assets/sprite-source/fire-rain-fireball.' + extension, import.meta.url);

test('The fire rain sprite imports reproducibly with ordered frames and timing', async () => {
  const [bytes, recipe, generated] = await Promise.all([
    readFile(source('png')),
    readFile(source('json'), 'utf8').then(JSON.parse),
    readFile(new URL('../src/assets/sprites/fire-rain-fireball.sprite.js', import.meta.url), 'utf8'),
  ]);
  const built = compileSprite(bytes, recipe);
  assert.equal(built.source, generated.replaceAll('\r\n', '\n'));
  assert.deepEqual(
    sprite.frames.map((frame) => frame.x),
    [0, 96, 192, 288],
  );
  assert.equal(frameAt(sprite.frames, -1), sprite.frames[0]);
  assert.equal(frameAt(sprite.frames, 53), sprite.frames[0]);
  assert.equal(frameAt(sprite.frames, 54), sprite.frames[1]);
  assert.equal(frameAt(sprite.frames, 215), sprite.frames[3]);
  assert.equal(frameAt(sprite.frames, 216), sprite.frames[0]);
  const atlas = PNG.sync.read(Buffer.from(atlasUrl.split(',')[1], 'base64'));
  assert.equal(atlas.width, 384);
  assert.equal(atlas.height, 64);
  assert(PNG.sync.read(bytes).data.equals(atlas.data));
  assert.throws(() => compileSprite(bytes, { ...recipe, columns: 3 }), /grid/);
  assert.throws(() => compileSprite(bytes, { ...recipe, durationsMs: [0] }), /duration/);
  assert.throws(() => compileSprite(bytes, { ...recipe, pivot: [96, 0] }), /Pivot/);
});

test('Sprite import rejects blank frames, opaque backgrounds and invalid PNG data', () => {
  const image = new PNG({ width: 4, height: 2 });
  const recipe = {
    id: 'test',
    frameWidth: 2,
    frameHeight: 2,
    columns: 2,
    durationsMs: [50, 50],
    pivot: [0, 1],
  };
  assert.throws(() => compileSprite(Buffer.alloc(33), recipe), /Expected a PNG/);
  image.data[3] = 255;
  assert.throws(() => compileSprite(PNG.sync.write(image), recipe), /Frame 2/);
  assert.doesNotThrow(() => compileSprite(PNG.sync.write(image), { ...recipe, durationsMs: [50] }));
  image.data.fill(255);
  assert.throws(() => compileSprite(PNG.sync.write(image), recipe), /transparent background/);
});
