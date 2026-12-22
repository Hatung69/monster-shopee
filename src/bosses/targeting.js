// A mounted hunter takes priority over the nearest living hunter.
export function chooseTarget(party, boss) {
  return party?.reduce((best, member) => {
    const h = member.hunter;
    if (h.hp <= 0 || best?.hunter.action === 'mount') return best;
    return h.action === 'mount' || !best || Math.abs(h.x - boss.x) < Math.abs(best.hunter.x - boss.x)
      ? member
      : best;
  }, null);
}
