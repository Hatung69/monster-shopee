import { villageMap as map } from '../content/village.ts';

export function villageView(center: number, width: number, height: number, hunterX = center) {
  const scale = height / map.height;
  const span = width / scale;
  // A resize can move the old camera many screens away from the Hunter.
  const limit = span * 0.23;
  center = Math.max(hunterX - limit, Math.min(hunterX + limit, center));
  const left =
    span >= map.width
      ? (map.width - span) / 2
      : Math.max(0, Math.min(map.width - span, center - span / 2));
  return { left, span, scale };
}

export function followHunter(center: number, x: number, span: number, dt: number) {
  const half = span * 0.5;
  if (span >= map.width) return map.width / 2;
  const slack = Math.min(span * map.deadZone, 110);
  const target = Math.min(x + slack, Math.max(x - slack, center));
  const next = center + (target - center) * (1 - Math.exp(-map.follow * dt));
  return Math.max(half, Math.min(map.width - half, next));
}

export function pointerInVillage(
  view: ReturnType<typeof villageView>,
  rect: DOMRect,
  x: number,
  y: number,
) {
  return {
    x: view.left + ((x - rect.left) * view.span) / rect.width,
    y: ((y - rect.top) * map.height) / rect.height,
  };
}
