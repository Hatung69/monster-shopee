const maxHeldAgeFrames = 24;
const maxActionAgeFrames = 18;
const heldTimeoutMs = 300;

function collectControls(inbox, id, packet, frame) {
  const age = frame - packet.frame;
  if (age < 0 || age > maxHeldAgeFrames) return false;
  const batch = inbox.get(id) ?? { actions: new Map(), clear: false };
  batch.held = packet.held;
  const action = packet.action;
  if (action?.kind === 'clear') {
    batch.clear = true;
    batch.actions.clear();
  } else if (action && age <= maxActionAgeFrames) {
    const key = action.kind + ':' + action.key;
    batch.actions.delete(key);
    batch.actions.set(key, action);
  }
  inbox.set(id, batch);
  return true;
}

export { collectControls, heldTimeoutMs };
