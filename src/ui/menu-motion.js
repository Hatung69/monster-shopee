import { $, canvas } from '../core/canvas.js';

const easing = 'cubic-bezier(.2,.75,.22,1)';
const glide = 'cubic-bezier(.35,.05,.18,1)';
const visible = { opacity: 1, transform: 'none' };
const motion = globalThis.matchMedia?.('(prefers-reduced-motion: no-preference)');
export function canAnimate() {
  return motion?.matches && typeof $('title').animate === 'function';
}

// Finish or interrupt all parts of one navigation together. Nothing from an old
// page should still be clickable or able to hide a newer page on completion.
let cleanup = [];
export function stopMenuMotion() {
  for (const dispose of cleanup) dispose();
  cleanup = [];
}

function tween(el, frames, duration, delay = 0, curve = easing) {
  const animation = el.animate(frames, { duration, delay, easing: curve, fill: 'both' });
  cleanup.push(() => {
    animation.onfinish = null;
    animation.cancel();
  });
  return animation;
}

function outgoing(el) {
  el.inert = true;
  el.hidden = false;
  cleanup.push(() => {
    el.hidden = true;
    el.inert = false;
  });
}

function moveLogo(brand, from) {
  const to = brand.getBoundingClientRect();
  if (!from.width || !to.width) {
    if (to.width) tween(brand, [{ opacity: 0 }, { opacity: 1 }], 240, 95);
    return;
  }
  const dx = from.left - to.left + (from.width - to.width) / 2;
  const dy = from.top - to.top + (from.height - to.height) / 2;
  tween(
    brand,
    [
      { transform: `translate(calc(-50% + ${dx}px), ${dy}px) scale(${from.width / to.width})` },
      { transform: 'translate(-50%, 0) scale(1)' },
    ],
    460,
    0,
    glide,
  );
}

function crossHome(back, page) {
  const home = $('home');
  const lobby = $('lobby');
  const header = lobby.querySelector('header');
  // Only one scene is rendered live. The outgoing canvas fades over it.
  const still = document.createElement('canvas');
  still.className = 'menu-snapshot';
  still.width = canvas.width;
  still.height = canvas.height;
  still.setAttribute('aria-hidden', 'true');
  still.getContext('2d').drawImage(canvas, 0, 0);
  $('title').prepend(still);
  cleanup.push(() => still.remove());
  tween(
    still,
    [visible, { opacity: 0, transform: back ? 'scale(1.04)' : 'scale(1.09)' }],
    255,
    back ? 55 : 0,
    'ease-in-out',
  );
  const panels = Array.from($(page).children);
  const lowered = { opacity: 0, transform: 'translateY(10%) scale(.96)' };
  const raised = { opacity: 0, translate: '0 -65%' };
  const buttons = { opacity: 0, translate: '0 30%' };
  if (back) {
    outgoing(lobby);
    outgoing($(page));
    tween(header, [{ opacity: 1 }, raised], 175);
    panels.reverse().forEach((panel, i) => tween(panel, [visible, lowered], 195, i * 32));
    return tween(
      home,
      [buttons, { opacity: 1, translate: '0 -3%', offset: 0.8 }, { opacity: 1, translate: '0 0' }],
      325,
      205,
    );
  }
  outgoing(home);
  tween(home, [{ opacity: 1 }, buttons], 190);
  tween(header, [raised, { opacity: 1 }], 310, 185);
  return panels.map((panel, i) => tween(panel, [lowered, visible], 365, 155 + 55 * i)).at(-1);
}

function switchTab(previous, next, from, labels) {
  const tab = $(next + 'Tab');
  const to = tab.getBoundingClientRect();
  const dx = from.left - to.left + (from.width - to.width) / 2;
  const direction = dx < 0 ? 1 : -1;
  // The active tab has wider end caps. Ease its neighbours into their new slots.
  for (const [label, left] of labels) {
    const shift = left - label.getBoundingClientRect().left;
    if (Math.abs(shift) > 1)
      tween(label, [{ translate: shift + 'px' }, { translate: '0' }], 245, 0, glide);
  }
  const frame = document.createElement('i');
  frame.className = 'tab-glide game-button game-button--primary';
  frame.style.left = tab.offsetLeft + 'px';
  frame.style.width = tab.offsetWidth + 'px';
  tab.parentElement.append(frame);
  cleanup.push(() => frame.remove());
  tween(
    frame,
    [{ transform: `translateX(${dx}px) scaleX(${from.width / to.width})` }, { transform: 'none' }],
    245,
    0,
    glide,
  );
  const distance = direction * 42;
  // Stacked portrait panels share normal document flow, so only animate the new one.
  if (innerWidth > innerHeight) {
    outgoing($(previous));
    tween(
      $(previous),
      [visible, { opacity: 0, transform: `translateX(${-distance}px)` }],
      155,
      0,
      'ease-in-out',
    );
  }
  const panels = Array.from($(next).children);
  if (direction < 0) panels.reverse();
  return panels
    .map((panel, i) =>
      tween(
        panel,
        [{ opacity: 0, transform: `translateX(${distance}px) scale(.98)` }, visible],
        235,
        55 + 16 * i,
      ),
    )
    .at(-1);
}

export function changeMenu(previous, next, apply) {
  const home = previous === 'home' || next === 'home';
  if ($('title').hidden || !canAnimate()) {
    stopMenuMotion();
    return apply();
  }
  const source = home
    ? $('crest').parentElement
    : ($('lobby').querySelector('.tab-glide') ?? $(previous + 'Tab'));
  const from = source.getBoundingClientRect();
  const labels =
    !home &&
    Array.from($('lobby').querySelectorAll('[role="tab"] span'), (label) => [
      label,
      label.getBoundingClientRect().left,
    ]);
  stopMenuMotion();
  apply();
  if (home) moveLogo(source, from);
  const last = home
    ? crossHome(next === 'home', next === 'home' ? previous : next)
    : switchTab(previous, next, from, labels);
  last.onfinish = stopMenuMotion;
}
