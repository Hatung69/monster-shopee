import {fieldPouch} from '../content/items/index.ts';
import { trainingArea } from '../content/training.ts';
import { checkZones, zones } from '../combat/zones.js';
import { createHazards } from '../world/shared/hazards.js';
import { bossActions, checkBehavior } from '../bosses/actions.js';
import { getEncounter } from '../content/encounters.ts';
import { session, createControls, resetMatchState, activeEncounter } from './state.js';
import { createHunter } from './actors.ts';
import { motionState } from '../hunter/motion.js';
import { bossModel, rebuildRig, checkModel } from '../bosses/registry.js';

/** @param {import('./profile.ts').HuntPlan} [plan] */
function resetHunt(roster = null, encounterId = session.encounterId, plan, practice = false) {
  if (plan && (roster || plan.encounterId !== encounterId)) throw new Error('Invalid solo hunt plan');
  const training = practice && !roster;
  const pair = training ? trainingArea : getEncounter(encounterId);
  checkModel(pair, training);
  if (!training) checkBehavior(pair.profile);
  const hazards = createHazards(pair);
  resetMatchState(encounterId, plan?.weapon ?? session.weapon);
  if (training)
    session.training = {
      club: false,
      fire: false,
      move: null,
      clock: 0,
      fireball: null,
      impacts: [],
      damageTotal: 0,
      damageIdle: 0,
      damageFlash: 0,
    };
  const encounter = activeEncounter();
  session.mode = 'play';
  session.finishTime = 0;
  session.stats = Object.fromEntries(Object.keys(encounter.profile.multipliers).map((k) => [k, 0]));
  session.party =
    roster?.map(({ id, weapon }, i) => {
      const hunter = Object.assign(
        createHunter(weapon, encounter.hunterSpawn - i * encounter.partySpacing),
        { id },
      );
      return {
        hunter: Object.assign(hunter, { motion: motionState(hunter) }),
        controls: createControls(),
      };
    }) ?? null;
  session.player =
    session.party?.[0].hunter ?? createHunter(session.weapon, encounter.hunterSpawn, plan?.provisions);
  session.player.items=training ? fieldPouch({},true):{...plan?.packed};
 if (plan) {
    session.player.weaponIds = plan.weaponIds;
    session.player.weaponCards = plan.weaponCards;
  }
  session.boss = bossModel().create(encounter.bossSpawn, encounter.profile);
  session.hazards = hazards;
  if (!training) bossActions().initialize?.(session.boss, encounter);
  if (!session.party) session.player.motion = motionState(session.player);
  rebuildRig();
  checkZones(encounter.profile, zones());
}

export { resetHunt };
