const roomAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const roomPattern = /^[A-HJ-NP-Z2-9]{12}$/;
const heldKeys = ['w', 's', 'shift', 'primary', 'secondary'];
const tapKeys = [...heldKeys, ' ', 'q', 'e', 'g', 't', 'r', 'f'];
const inputIdleMs = 300;
const maxGuestWaitMs = 300;

function heldBits(keys) {
  return heldKeys.reduce((mask, key, bit) => mask | (keys[key] ? 1 << bit : 0), 0);
}

function validControls({ seq, frame, move, held, action, waited }, weaponCount) {
  return (
    Number.isSafeInteger(seq) &&
    seq > 0 &&
    Number.isSafeInteger(frame) &&
    frame >= 0 &&
    (waited === undefined || (Number.isInteger(waited) && waited >= 0 && waited <= maxGuestWaitMs)) &&
    [-1, 0, 1].includes(move) &&
    Number.isInteger(held) &&
    held >= 0 &&
    held < 1 << heldKeys.length &&
    (action === undefined ||
      action?.kind === 'clear' ||
      (action?.kind === 'down' && tapKeys.includes(action.key)) ||
      (action?.kind === 'wheel' &&
        ['tab', 'x'].includes(action.key) &&
        Number.isInteger(action.slot) &&
        action.slot >= 0 &&
        action.slot < (action.key === 'x' ? weaponCount : 4)))
  );
}

export { heldBits, heldKeys, inputIdleMs, maxGuestWaitMs, roomAlphabet, roomPattern, validControls };
