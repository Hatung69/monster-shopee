import { c, end, grad, oval, path, save } from '../core/canvas.js';

// Antique gold category silhouettes, keyed by weapon type rather than list order.
function categoryGlyph(type) {
  const ink = '#191614',
    shade = '#78532f',
    edge = '#fff0bc';
  const gold = grad(12, 4, 49, 61, '#fff0ba', '#d8b881', '#f9dba0', '#a07242');
  const metal = (d) => path(d, gold, ink, 2.5);
  c.lineCap = 'round';
  if (type === 'all') {
    for (let n = 0; n < 9; n++) {
      save(5 + (n % 3) * 19, 5 + Math.floor(n / 3) * 19);
      path('M2 0H13L15 2V13L13 15H2L0 13V2Z', gold, ink, 2);
      path('M2 2H13L3 4 2 13Z', edge);
      end();
    }
  } else if (type === 'great') {
    save(31, 32, Math.PI / 4);
    metal('M-2 11H2V24L4 27L0 31L-4 27L-2 24Z');
    metal('M0 -36L8 -28V-17L6 -15L8 -14V7H-8V-28Z');
    path('M0 -34L-6 -27V4H-4V-26Z', edge);
    path('M0 -31L5 -26V4H0Z', shade);
    path('M0 -21V-13L2 -10L-2 -6L2 -2L0 2V5', null, ink, 2);
    metal('M-15 13L-10 5L-5 6L0 2L5 6L10 5L15 13L7 10H-7Z');
    oval(0, 8, 2, 2, ink);
    end();
  } else if (type === 'long') {
    metal('M39 21L54 4 61 8 46 27Z');
    path('M48 13L53 17M52 9L57 13', null, shade, 2);
    metal('M38 18Q25 44 2 55Q24 61 47 25Z');
    path('M7 55Q27 46 40 21L42 24Q26 50 7 55Z', edge);
    path('M10 56Q31 49 43 23', null, shade, 1.7);
    metal('M29 14L34 11 53 27 50 33Z');
    path('M34 17Q27 24 17 14L9 15 15 10Q27 8 34 17ZM28 22Q20 26 13 21L20 18Z', gold, ink, 2);
  } else if (type === 'dual') {
    for (const side of [1, -1]) {
      save(32, 0, 0, side, 1);
      metal('M-13 43Q-27 20 -17 3Q-12 22 -2 34Z');
      path('M-18 9Q-20 27 -10 39L-13 40Q-24 21 -18 9Z', edge);
      path('M-13 22L-5 35 -9 36Z', shade);
      metal('M-12 44L-5 38 14 55 11 61Z');
      path('M-7 47L-1 41M-2 51L3 46M3 55L8 50M8 58L12 54', null, ink, 2);
      metal('M-20 45L-3 31 1 36 -16 50Z');
      end();
    }
  } else if (type === 'hammer') {
    metal('M27 28H37V60H27Z');
    path('M28 39H36M28 45H36M28 51H36M28 57H36', null, ink, 2.3);
    metal('M5 13L10 10H54L59 14V30L54 34H10L5 31Z');
    metal('M13 6H51V38H13Z');
    path('M16 9H48V35H16Z', null, shade, 2);
    path('M18 11H46M18 12V32', null, edge, 2);
    path('M32 10L44 22 32 34 20 22Z', shade, ink, 1.8);
    path('M32 14L40 22 32 30 24 22Z', gold);
    oval(32, 22, 2.8, 2.8, ink);
  } else if (type === 'chargeBlade') {
    metal('M27 23H37V51L32 61 27 51Z');
    path('M32 32V55M25 41H39M25 48H39', null, ink, 2.6);
    for (const side of [1, -1]) {
      save(32, 0, 0, side, 1);
      metal('M-29 3L-17 8V24L-5 34 -13 41 -27 29Z');
      path('M-26 8L-23 27 -11 37 -15 36 -25 28Z', edge);
      end();
    }
    metal('M18 10H46L45 27 32 39 19 27Z');
    path('M24 16H40L39 25 32 32 25 25Z', ink);
    path('M27 19H37L36 24 32 28 28 24Z', gold);
  } else if (type === 'bow') {
    path('M14 7V57', null, ink, 4);
    path('M14 7V57', null, gold, 1.8);
    metal(
      'M9 3L24 7 18 12Q37 11 40 27H32Q29 16 11 16L14 10ZM9 61L24 57 18 52Q37 53 40 37H32Q29 48 11 48L14 54Z',
    );
    metal('M7 26L16 27 20 30H49L47 24 62 32 47 40 49 34H20L16 37 7 38 11 32Z');
    path('M16 29L19 32 16 35M53 30L58 32', null, shade, 1.8);
  }
}

// Decorative seals echo the weapon designs without adding gameplay stats.
function weaponBadge(id, color) {
  const rim = 'M26 2 43 9 50 26 43 43 26 50 9 43 2 26 9 9Z';
  const ink = '#130f19';
  path(rim, grad(0, 3, 0, 48, '#fff4cb', color, '#603a35'), ink, 3);
  save(26, 26, 0, 0.82);
  c.translate(-26, -26);
  path(rim, grad(0, 3, 0, 48, color, ink, ink, color), ink, 2);
  end();
  const light = grad(17, 11, 31, 39, '#fff6dd', color, color);
  if (id === 'great') {
    path('M36 11L31 21 33 27 26 40 18 27 20 21 16 11 26 17Z', light);
    path('M26 18L30 25 26 33 22 25Z', ink);
  } else if (id === 'long') {
    path(
      'M26 42C11 40 10 27 18 20Q17 26 21 27C20 20 28 18 25 9Q35 15 31 27Q36 26 35 20C45 34 34 42 26 42Z',
      light,
    );
    path('M26 41Q18 36 26 24Q26 30 31 32Q33 38 26 41Z', '#ffe186');
  } else if (id === 'dual') {
    path('M24 12H36L28 23H38L17 41 23 29H14Z', light);
  } else if (id === 'hammer') {
    path('M10 26Q26 5 42 26Q26 47 10 26Z', light);
    oval(26, 26, 5, 10, ink, null, 0, 0.38);
    oval(31, 22, 2.2, 2.2, '#fff');
  } else if (id === 'bow') {
    for (let n = 0; n < 6; n++) {
      save(26, 26, (n * Math.PI) / 3);
      path('M0 0V-16M-5 -12L0 -8 5 -12', null, '#91edff', 3);
      end();
    }
  } else {
    path('M26 10L39 16 36 31 26 41 16 31 13 16Z', light);
    path('M26 15L33 25 26 35 19 25Z', ink);
    path('M26 20L29 25 26 30 23 25Z', '#ffdf70');
  }
}

export { categoryGlyph, weaponBadge };
