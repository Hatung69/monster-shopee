// A minimal test surface for logic tests. Pixels are checked separately in a browser.
import assert from 'node:assert/strict';
export const listeners = {};
export let count = 0,
  stack = 0;
const checked = new Set([
  'translate',
  'rotate',
  'scale',
  'drawImage',
  'ellipse',
  'moveTo',
  'lineTo',
  'quadraticCurveTo',
  'bezierCurveTo',
]);
const ctx = new Proxy(
  {},
  {
    get(target, key) {
      if (key === 'save') return () => stack++;
      if (key === 'restore')
        return () => {
          stack--;
          assert(stack >= 0);
        };
      if (checked.has(key))
        return (...args) => {
          count++;
          assert(
            args.slice(key === 'drawImage' ? 1 : 0).every(Number.isFinite),
            key + ' has a non-finite argument',
          );
        };
      if (key in target) return target[key];
      return () => ctx;
    },
  },
);
function element(id) {
  return {
    id,
    width: 204,
    height: 204,
    handlers: {},
    style: { setProperty() {} },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 450, height: 450 }),
    attributes: {},
    getAttribute(key) {
      return this.attributes[key] ?? null;
    },
    setAttribute(key, value) {
      this.attributes[key] = value;
    },
    children: [],
    append(...children) {
      this.children.push(...children);
      for (const child of children) if (child.id) elements.set(child.id, child);
    },
    replaceChildren(...children) {
      this.children = [];
      this.append(...children);
    },
    blur() {},
    showModal() {
      this.open = true;
    },
    close() {
      this.open = false;
    },
    addEventListener(k, f) {
      this.handlers[k] = f;
      if (id === 'scene') listeners[k] = f;
    },
    querySelectorAll: () => [],
    getContext: () => ctx,
    firstElementChild: { getContext: () => ctx },
    lastElementChild: {},
  };
}
const elements = new Map();
const listen = (type, handler) => {
  listeners[type] = handler;
};
Object.assign(globalThis, {
  document: {
    addEventListener: listen,
    querySelectorAll: () => [],
    createElement: () => element(''),
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, element(id));
      return elements.get(id);
    },
    documentElement: element('root'),
  },
  addEventListener: listen,
  innerWidth: 1366,
  innerHeight: 768,
  devicePixelRatio: 1,
  Path2D: class {
    moveTo() {}
    lineTo() {}
    bezierCurveTo() {}
    quadraticCurveTo() {}
    closePath() {}
  },
});
