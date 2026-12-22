import { prepareArena } from './arena.js';
import { resetHunt } from './hunt.js';
import { drawHUD } from '../ui/hud.js';
import { panels } from '../ui/panels.js';
import { syncWheel } from '../ui/wheel.js';
import { ARMS } from '../content/weapons.ts';
import { resetMatchState, session, viewport } from './state.js';
import { equippedWeapon, prepareHunt } from './profile.ts';
import { solo } from './solo.ts';

// Direct launches also support the numeric slot used by simulation fixtures.
function start(encounterId = session.encounterId) {
  const primary = ARMS[session.weapon]?.id;
  if (!primary) throw new RangeError('Unknown weapon slot');
  startPrepared(prepareHunt({ ...solo.profile, primary }, encounterId));
}

function startPrepared(plan) {
  resetHunt(null, plan.encounterId, plan);
  session.soloRun = solo.begin(plan);
  presentArena();
}

export function startTraining() {
  const plan = prepareHunt({ ...solo.profile, pouch: {} }, session.encounterId);
  resetHunt(null, plan.encounterId, plan, true);
  presentArena();
}

function presentArena() {
  viewport.dirty = true;
  prepareArena();
  syncWheel();
  panels();
  drawHUD();
}

function clearEncounter() {
  if (!session.party && session.soloRun && session.soloRun === solo.active) {
    solo.settle(session.soloRun, session, session.outcome ?? 'abandoned');
  }
  resetMatchState(session.encounterId, equippedWeapon(solo.profile).slot);
  viewport.dirty = true;
}

export { start, startPrepared, clearEncounter };
