// World-space aim is independent of the viewport and the Hunter's movement.
function aimRay(hunter, point, originHeight) {
  const x = hunter.x;
  const y = hunter.y - originHeight;
  const dx = point.x - x;
  const dy = point.y - y;
  const facing = Math.sign(dx) || hunter.f;
  const angle = dx || dy ? Math.atan2(dy, dx) : facing > 0 ? 0 : Math.PI;
  return { x, y, angle, facing, pitch: Math.atan2(dy, Math.abs(dx)) };
}

function rayInterval(x, y, dx, dy, zone, radius) {
  const rx = zone.x - x;
  const ry = zone.y - y;
  const along = rx * dx + ry * dy;
  const chord = radius * radius - (rx * dy - ry * dx) ** 2;
  if (chord < 0) return null;
  const half = Math.sqrt(chord);
  return along + half < 0
    ? null
    : { entry: along - half, distance: Math.max(0, along - half), exit: along + half };
}

function rayEntry(x, y, dx, dy, zone, radius) {
  return rayInterval(x, y, dx, dy, zone, radius)?.distance ?? Infinity;
}

// Sorted entry/exit spans may overlap. Count only new distance inside the target
// and carry the remaining distance to the next cut across gaps and simulation steps.
function pierceCuts(spans, length, remaining, spacing) {
  const cuts = [];
  let covered = 0;
  for (const span of spans) {
    const start = Math.max(covered, span.distance);
    const end = Math.min(length, span.exit);
    if (end <= start) continue;
    while (remaining < end - start) {
      cuts.push({ ...span, distance: start + remaining });
      remaining += spacing;
    }
    remaining -= end - start;
    covered = end;
  }
  return { cuts, remaining };
}

export { aimRay, rayEntry, rayInterval, pierceCuts };
