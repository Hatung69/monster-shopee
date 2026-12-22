import { listeners, prepareGame, stack } from './support/setup.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { $, main, paths, setTarget } from '../src/core/canvas.js';
import { resize } from '../src/core/viewport.js';
import { ARMS } from '../src/content/weapons.ts';
import { stations, villageMap } from '../src/content/village.ts';
import { tickBrowser } from '../src/game/browser-step.js';
import { tick } from '../src/game/simulation.js';
import { avatar, currentView, village, walking, highlights, hovered } from '../src/game/village.js';
import { forge, hammerPose, rackSwing } from '../src/world/village/smith.js';
import { legPose, streetLife } from '../src/world/village/life.js';
import { pet } from '../src/world/village/pets.js';
import { controls, session, feedback, viewport } from '../src/game/state.js';
import { solo } from '../src/game/solo.ts';
import { villageScene } from '../src/scenes/village.js';

test('Walking, click-to-walk, inspecting, opening stations and equipping never start a hunt or send combat input', () => {
  prepareGame();
  resize();
  const key = (key, repeat = false) => listeners.keydown({ key, repeat, preventDefault() {} });
  const click = (id) => $(id).handlers.click();
  const byId = (id) => stations.find((s) => s.id === id);

  function checkSignPrompt() {
    const { left, span } = currentView();
    const prompt = $('vInteract');
    const { sign, scale, action } = village.nearby;
    assert.equal(prompt.hidden, false);
    assert.equal($('vAction').textContent, action);
    const x = left + (parseFloat(prompt.style.left) * span) / 100;
    const y = (parseFloat(prompt.style.top) * villageMap.height) / 100;
    assert(Math.abs(x - sign[0]) < 0.01);
    const gap = sign[1] - villageMap.signPeak * scale - y;
    assert(gap > 0 && gap < 12);
  }
  function mouse(x, y) {
    const { left, span } = currentView();
    listeners.mousedown({
      button: 0,
      clientX: (450 * (x - left)) / span,
      clientY: (450 * y) / villageMap.height,
    });
  }

  $('vSpeech').hidden = true;
  click('startGame');
  assert.equal(highlights.get('board'), 1);
  villageScene();
  assert.equal($('vSpeech').hidden, false);
  assert.match($('vSpeech').textContent, /Hunt Board/);
  key('E');
  assert.equal(viewport.titlePage, 'village');
  key('f', true);
  click('start');
  assert.equal(viewport.titlePage, 'village');

  // Hover Smithy from spawn view.
  const smithy = byId('smithy');
  const view = currentView();
  $('scene').handlers.mousemove({
    clientX: (450 * (smithy.sign[0] - view.left)) / view.span,
    clientY: (450 * smithy.sign[1]) / villageMap.height,
  });
  tickBrowser(1 / 60);
  assert.equal(hovered.id, 'smithy');
  assert(highlights.get('smithy') > 0);
  assert.equal(village.nearby.id, 'board');
  checkSignPrompt();
  $('scene').handlers.mouseleave();
  assert.equal(hovered, undefined);

  // Click Shop to trigger click-to-walk, then override with A+Shift.
  const shop = byId('shop');
  mouse(shop.sign[0], shop.sign[1]);
  assert.equal(village.destination.id, 'shop');
  assert.equal(village.autoWalk, true);
  tickBrowser(1 / 60);
  assert(highlights.get('shop') > 0 && highlights.get('shop') < 0.6);

  key('a');
  key('Shift');
  for (let i = 0; i < 60; i++) tickBrowser(1 / 60);
  listeners.keyup({ key: 'a' });
  listeners.keyup({ key: 'Shift' });
  assert.equal(village.nearby.id, 'shop');
  villageScene();
  assert.match($('vSpeech').textContent, /Mega Potions/);
  checkSignPrompt();
  assert(highlights.get('shop') > 0.9);
  assert(highlights.get('board') < 0.1);
  assert.equal(village.destination, undefined);

  // Clicking Shop while nearby opens the dedicated Shop dialog.
  mouse(shop.sign[0], shop.sign[1]);
  assert($('shopDialog').open);
  key('d');
  assert(!walking.a && !walking.d && !walking.shift);
  click('shopCloseEsc');

  // Blur clears held walking state.
  key('d');
  listeners.blur();
  assert(!walking.d);

  // Click Campsite on canvas to auto-walk smoothly all the way to Campsite!
  const camp = byId('camp');
  mouse(camp.sign[0], camp.sign[1]);
  assert.equal(village.destination.id, 'camp');
  assert.equal(village.autoWalk, true);
  for (let i = 0; i < 240; i++) tickBrowser(1 / 60);
  assert.equal(village.nearby.id, 'camp');
  villageScene();
  assert.equal($('vSpeech').hidden, true);
  assert.equal(village.destination, undefined);
  checkSignPrompt();

  const x = village.x;
  key('f');
  assert.equal(viewport.titlePage, 'armory');
  assert.equal($('title').getAttribute('data-backdrop'), 'village');
  key('d');
  tickBrowser(1 / 60);
  key('Escape');
  assert.equal(village.x, x);
  assert.equal(avatar.weapon, 0);
  assert.equal(solo.profile.primary, 'great');

  for (const [slot, arm] of ARMS.entries()) {
    key('f');
    click(arm.id);
    click('equip');
    click('back');
    assert.equal(avatar.weapon, slot);
    assert(avatar.sheathed);
    tickBrowser(1 / 60);
    const state = JSON.stringify([village, session, solo.profile, feedback]);
    for (const low of [true, false]) {
      viewport.lowFX = low;
      villageScene();
      villageScene();
      assert.equal(stack, 0);
    }
    assert.equal(tick(1 / 60), 0);
    assert.equal(JSON.stringify([village, session, solo.profile, feedback]), state);
  }

  click('vBoard');
  click('change');
  key('Escape');
  assert.equal(viewport.titlePage, 'board');
  key('Escape');
  assert.equal(village.x, x);
  assert.equal(solo.active, null);
  assert.equal(session.elapsed, 0);
  assert.equal(session.player, undefined);
  assert.equal(session.boss, undefined);
  assert.equal(session.rig, undefined);
  assert.deepEqual(feedback.fx, []);
  assert.deepEqual(controls.keys, {});

  // Walk straight left to Co-op Gate on the pure 2D street (no W/S depth required!).
  key('a');
  key('Shift');
  for (let i = 0; i < 260; i++) tickBrowser(1 / 60);
  listeners.keyup({ key: 'a' });
  listeners.keyup({ key: 'Shift' });
  assert.equal(village.nearby.id, 'gate');
  checkSignPrompt();
  assert.equal(highlights.get('gate'), 1);
  key('f');
  assert($('vDialog').open);
  assert.match($('vDescription').textContent, /closed/);
  assert.equal(session.party, null);
  click('vClose');
  assert.equal(solo.active, null);
});

test('Animated villagers do not enable expensive image filtering on the frame canvas', () => {
  setTarget(
    new Proxy(main, {
      set(target, property, value) {
        if (property === 'imageSmoothingQuality') assert.equal(value, 'low');
        return Reflect.set(target, property, value);
      },
    }),
  );
  try {
    for (const low of [true, false]) {
      streetLife({ left: 0, span: villageMap.width }, 1, { x: 845 }, false, low);
      forge(1, low, false);
    }
  } finally {
    setTarget(main);
  }
  assert.equal(stack, 0);
});

test('Moving pet tails and faces do not accumulate cached paths per frame', () => {
  const draw = (t) => {
    for (const kind of ['cat', 'dog', 'hen']) pet(kind, t * 5, true, t, 0.9);
  };
  for (let i = 0; i < 120; i++) draw(i / 60);
  const initial = paths.size;
  for (let i = 1; i <= 120; i++) draw(2 + i / 60);
  assert.equal(paths.size, initial);
});

test('The smith strikes the billet and keeps the tongs closed through the full swing', () => {
  const contact = hammerPose(0);
  assert.equal(contact.hand.x - 25, 895);
  assert.equal(contact.hand.y + 8, 500);
  assert(hammerPose(0.75 / 0.78).hand.y < contact.hand.y - 35);
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  for (let i = 0; i < 240; i++) {
    const { shoulder, elbow, hand, swing, tongShoulder, tongElbow, grip, angle } = hammerPose(i / 120);
    // The leftmost rotated hammer corner clears the rack. The striking face never sinks into steel.
    assert(hand.x - 29.8 * Math.cos(swing) - 8.45 * Math.sin(swing) > 872);
    assert(hand.y - 25 * Math.sin(swing) + 8 * Math.cos(swing) <= 500);
    assert(Math.abs(distance(tongShoulder, tongElbow) - 19) < 1e-6);
    assert(Math.abs(distance(tongElbow, grip) - 21) < 1e-6);
    assert(Math.abs(grip.x - 32 * Math.cos(angle) - 915) < 1e-6);
    assert(Math.abs(grip.y - 32 * Math.sin(angle) - 502) < 1e-6);
    assert(Math.abs(distance(shoulder, elbow) - 18) < 1e-6);
    assert(Math.abs(distance(hand, elbow) - 17) < 1e-6);
  }
});

test('Each hanging blade swings after impact and settles before the next strike', () => {
  for (let i = 0; i < 3; i++) {
    assert.equal(rackSwing(0, i), 0);
    assert(rackSwing(0.04, i) > 0.04);
    assert(rackSwing(0.14, i) < 0);
    assert(Math.abs(rackSwing(0.8, i)) < 0.001);
    assert(Math.abs(rackSwing(1, i)) === 0);
  }
});

test('Villagers keep a level planted boot and fixed leg lengths while stepping and breathing', () => {
  const length = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  for (const side of [-1, 1]) {
    for (const walking of [true, false]) {
      for (let i = 0; i < 120; i++) {
        const phase = (i * Math.PI) / 60;
        const bob = walking ? -Math.abs(Math.sin(phase)) * 2.6 : -2.8 + Math.sin(phase) * 0.47;
        const { hip, knee, ankle, pitch } = legPose(
          phase + (side < 0 ? Math.PI : 0),
          side,
          walking,
          bob,
        );
        assert(Math.abs(length(hip, knee) - 12.2) < 1e-6);
        assert(Math.abs(length(knee, ankle) - 11.8) < 1e-6);
        if (!walking || i < 60) {
          assert.equal(ankle.y, -5.8);
          assert.equal(pitch, 0);
          if (walking) assert(Math.abs(ankle.x + (22 * i) / 60 - 11) < 1e-6);
        } else if (i > 60) assert(ankle.y < -5.8);
      }
    }
  }
});
