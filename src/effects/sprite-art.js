import { c } from '../core/canvas.js';
import { frameAt } from './sprite-frames.js';

// Node integration tests run the browser adapter without Vite.
const modules =
  /** @type {Record<string, typeof import('../assets/sprites/fire-rain-fireball.sprite.js')>} */ (
    import.meta.env ? import.meta.glob('../assets/sprites/*.sprite.js', { eager: true }) : {}
  );
const library = new Map(Object.values(modules).map((asset) => [asset.sprite.id, asset]));
const images = new Map();

function getSprite(id) {
  return library.get(id)?.sprite;
}

function drawSprite(id, ageMs) {
  const asset = library.get(id);
  if (!asset || typeof Image === 'undefined') return false;
  let atlas = images.get(id);
  if (!atlas) {
    atlas = new Image();
    images.set(id, atlas);
    atlas.src = asset.atlasUrl;
  }
  if (!atlas.complete || !atlas.naturalWidth) return false;
  const { sprite } = asset;
  const frame = frameAt(sprite.frames, ageMs);
  const { frameWidth, frameHeight, pivot, scale } = sprite;
  c.drawImage(
    atlas,
    frame.x,
    frame.y,
    frameWidth,
    frameHeight,
    -pivot[0] * scale,
    -pivot[1] * scale,
    frameWidth * scale,
    frameHeight * scale,
  );
  return true;
}

export { drawSprite, getSprite };
