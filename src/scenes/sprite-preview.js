import { $, c, canvas, end, save, UI_FONT } from '../core/canvas.js';
import { resize } from '../core/viewport.js';
import { drawSprite, getSprite } from '../effects/sprite-art.js';
import { viewport } from '../game/state.js';

function startSpritePreview(id) {
  for (const panel of ['title', 'place', 'help', 'edges']) $(panel).hidden = true;
  const sprite = getSprite(id);
  const label = sprite ? id : 'Sprite not found: ' + id;
  canvas.setAttribute('aria-label', sprite ? 'Sprite preview: ' + id : label);
  addEventListener('resize', resize);
  resize();
  const started = performance.now();

  function render(now) {
    const x = viewport.W / 2;
    const y = viewport.H / 2;
    const ratio = viewport.dpr * viewport.unit;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.fillStyle = '#101a24';
    c.fillRect(0, 0, viewport.W, viewport.H);
    c.textAlign = 'center';
    c.font = '600 22px ' + UI_FONT;
    c.fillStyle = '#fff9df';
    c.fillText(label, x, y * 1.65);
    if (sprite) {
      const { frameWidth, frameHeight, pivot, scale } = sprite;
      const halfWidth = Math.max(pivot[0], frameWidth - pivot[0]) * scale;
      const halfHeight = Math.max(pivot[1], frameHeight - pivot[1]) * scale;
      const zoom = Math.min(3, x * 0.85 / halfWidth, y * 0.55 / halfHeight);
      save(x, y, 0, zoom);
      drawSprite(id, now - started);
      end();
    }
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}

export { startSpritePreview };
