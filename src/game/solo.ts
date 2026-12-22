import { hunterRank, masteryLevel } from './gear.ts';
import { questFailure } from './quests.ts';
import { previewTransaction, settleInventory, type Transaction } from './inventory.ts';
import { createHunterProfile, type HunterProfile, type HuntPlan } from './profile.ts';
import { summarizeDiagnostics, type CombatDiagnostics } from './diagnostics.ts';

type Outcome = keyof HunterProfile['hunts'];
type Run = HuntPlan & { readonly id: number };

interface HuntState {
  encounterId: string;
  elapsed: number;
  faints?: number;
  captured?: boolean;
  stats: Record<string, number>;
  diagnostics?: CombatDiagnostics;
  boss: { hp: number; broken: Record<string, boolean> };
  player: {
    evades: number;
    rides: number;
    potions: number;
    pods: number;
    traps: number;
    items?: Record<string, number>;
  };
}

// Copy only the facts needed after the simulation is discarded.
export function summarizeHunt(
  state: HuntState,
  outcome: Outcome = state.boss.hp <= 0 || state.captured ? 'won' : 'lost',
) {
  return Object.freeze({
    encounterId: state.encounterId,
    outcome,
    captured: !!state.captured,
    elapsed: state.elapsed,
    damage: Object.freeze({ ...state.stats }),
    broken: Object.freeze({ ...state.boss.broken }),
    dodges: state.player.evades,
    mounts: state.player.rides,
    diagnostics: summarizeDiagnostics(state.diagnostics, state.elapsed),
  });
}

function report(profile: HunterProfile, run: Run, state: HuntState, outcome: Outcome) {
  const { provisions, quest } = run;
  const captured = !!state.captured;
  const failure =
    outcome === 'abandoned'
      ? undefined
      : questFailure(quest, state.elapsed, state.faints ?? 0, state.boss.broken, captured);
  if (failure || (quest && outcome === 'won' && state.boss.hp > 0 && !captured)) outcome = 'lost';
  const firstClear = !!quest && outcome === 'won' && !profile.clears[quest.id];
  const rank = hunterRank(profile);
  const type = run.weaponCards[run.weapon].type;
  const mastery = masteryLevel(profile, type);
  if (quest && outcome === 'won') {
    profile.mastery[type] = (profile.mastery[type] ?? 0) + 1;
    const times = profile.bestTimesMs;
    times[quest.id] = Math.min(times[quest.id] ?? Infinity, Math.round(state.elapsed * 1000));
  }
  const used = Object.freeze({
    potions: provisions.potions - state.player.potions,
    flashPods: provisions.flashPods - state.player.pods,
    traps: provisions.traps - state.player.traps,
  });
  const rewards = settleInventory(
    profile,
    run,
    used,
    outcome === 'won',
    state.boss.broken,
    Math.random,
    state.player.items,
    captured,
  );
  return Object.freeze({
    ...summarizeHunt(state, outcome),
    run,
    failure,
    firstClear,
    faints: state.faints ?? 0,
    used,
    rewards,
    newRank: hunterRank(profile) > rank ? hunterRank(profile) : undefined,
    newMastery: masteryLevel(profile, type) > mastery ? masteryLevel(profile, type) : undefined,
  });
}

// One owner per local play session. Never serialize this into a party checkpoint.
export function createSoloGame(profile = createHunterProfile()) {
  let sequence = 0;
  let save: (profile: HunterProfile) => Promise<boolean> = async () => false;
  let active: Run | null = null;
  let lastResult: ReturnType<typeof report> | null = null;
  return {
    profile,
    connect(store: { profile: HunterProfile; save: (p: HunterProfile) => Promise<boolean> }) {
      Object.assign(profile, store.profile);
      save = store.save;
    },
    persist() {
      return save(profile);
    },
    transact(request: Transaction) {
      if (active) return false;
      const changes = previewTransaction(profile, request);
      if (!changes) return false;
      Object.assign(profile, changes);
      save(profile);
      return true;
    },
    get active() {
      return active;
    },
    get lastResult() {
      return lastResult;
    },
    begin(plan: HuntPlan) {
      active = Object.freeze({ ...plan, id: ++sequence });
      return active;
    },
    settle(run: Run | null, state: HuntState, outcome: Outcome) {
      if (!run || run !== active || run.encounterId !== state.encounterId) return null;
      lastResult = report(profile, run, state, outcome);
      profile.hunts[lastResult.outcome]++;
      active = null;
      save(profile);
      return lastResult;
    },
  };
}

export const solo = createSoloGame();
