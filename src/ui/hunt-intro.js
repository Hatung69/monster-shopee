import { $, c, layer } from '../core/canvas.js';
import { activeEncounter, viewport } from '../game/state.js';
import { stars, targetArt } from './hunter-board.js';
import { canAnimate, stopMenuMotion } from './menu-motion.js';

let finishIntro;

// One transparent strip of cinders drifts across the artwork during the cut.
function cinders() {
  return layer(1600, 460, () => {
    c.shadowBlur = 8;
    c.shadowColor = '#ff5914';
    for (let i = 0; i < 88; i++) {
      const x = (i * 997) % 1600;
      const y = (i * i * 13 + i * 17) % 460;
      const r = 1 + (i % 4);
      c.fillStyle = ['#ffc557', '#ff6c2a', '#fff5ad'][i % 3];
      c.beginPath();
      c.ellipse(x, y, r, r * 0.4, -0.65, 0, Math.PI * 2);
      c.fill();
    }
  });
}

export function skipHuntIntro() {
  finishIntro?.();
}

export function launchHunt(start) {
  if (viewport.huntIntro) return;
  stopMenuMotion();
  if (!canAnimate()) return start();

  const intro = $('huntIntro');
  const pair = activeEncounter();
  const boss = document.createElement('strong');
  const map = document.createElement('span');
  boss.textContent = pair.bossName;
  map.textContent = pair.name;
  $('huntCaption').replaceChildren(stars(pair.profile.stars), boss, map);
  // Sample the roar for the narrow banner regardless of time spent on the board.
  $('huntPortrait').replaceChildren(targetArt(pair, viewport.lowFX ? 5 : 10, 2.18));
  const sparks = cinders();
  $('huntBanner').append(sparks);
  viewport.huntIntro = true;
  $('title').inert = true;
  intro.hidden = false;

  const shutters = Array.from(intro.querySelectorAll('.hunt-shutter'));
  const outside = [{ translate: '0 -105%' }, { translate: '0 105%' }];
  const closed = { translate: '0 0' };
  const animations = [];
  function animate(el, frames, duration, delay = 0, easing = 'linear') {
    const animation = el.animate(frames, {
      duration,
      delay,
      easing,
      fill: started ? 'forwards' : 'both',
    });
    animations.push(animation);
    return animation;
  }

  // Skipping is valid on either side of the cut. Start the hunt exactly once.
  let started = false;
  function enter() {
    if (started) return;
    started = true;
    $('title').inert = false;
    start();
  }
  finishIntro = () => {
    finishIntro = undefined;
    for (const animation of animations) {
      animation.onfinish = null;
      animation.cancel();
    }
    enter();
    intro.hidden = true;
    sparks.remove();
    $('huntPortrait').replaceChildren();
    viewport.huntIntro = false;
    viewport.last = 0;
  };

  const ease = 'cubic-bezier(.19,.78,.24,1)';
  const cover = shutters.map((el, i) => animate(el, [outside[i], closed], 220, 0, 'ease-in'));
  animate($('huntBanner'), [{ scale: '1 0' }, { scale: '1 1' }], 180, 156, ease);
  animate(
    $('huntCaption'),
    [
      { translate: '-18% 0', opacity: 0 },
      { translate: '0 0', opacity: 1 },
    ],
    255,
    180,
    ease,
  );
  animate(
    $('huntPortrait'),
    [
      { translate: '22% 0', scale: 1.14 },
      { translate: '0 0', scale: 1 },
    ],
    720,
    145,
    ease,
  );
  animate(sparks, [{ translate: '-55% 0' }, { translate: '-45% -25%' }], 700, 145);
  cover[1].onfinish = () => {
    enter();
    animate($('huntBanner'), [{ scale: '1 1' }, { scale: '1 0' }], 145, 460, 'ease-in');
    const reveal = shutters.map((el, i) => animate(el, [closed, outside[i]], 265, 590, 'ease-in-out'));
    reveal[1].onfinish = finishIntro;
  };
}
