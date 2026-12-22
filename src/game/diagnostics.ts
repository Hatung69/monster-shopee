export interface DamageRecord {
  amount: number;
  part: string;
  kind: string;
  physical?: number;
  element?: number;
  blast?: number;
  critical?: number;
  elapsed?: number;
  isDot?: boolean;
}

export interface CombatDiagnostics {
  totalDamage: number;
  hits: number;
  crits: number;
  negativeCrits: number;
  maxHit: number;
  lastHit: number;
  damageTaken: number;
  hitsTaken: number;
  firstHitAt: number | null;
  lastHitAt: number | null;
  byPart: Record<string, number>;
  byCategory: {
    physical: number;
    element: number;
    status: number;
    item: number;
  };
  byKind: Record<string, number>;
  windowDamage: number;
  windowHits: number;
  windowIdle: number;
  windowFirstAt: number | null;
  windowLastAt: number | null;
}

const ITEM_KINDS = new Set(['bomb', 'trap']);

export function createDiagnostics(): CombatDiagnostics {
  return {
    totalDamage: 0,
    hits: 0,
    crits: 0,
    negativeCrits: 0,
    maxHit: 0,
    lastHit: 0,
    damageTaken: 0,
    hitsTaken: 0,
    firstHitAt: null,
    lastHitAt: null,
    byPart: {},
    byCategory: {
      physical: 0,
      element: 0,
      status: 0,
      item: 0,
    },
    byKind: {},
    windowDamage: 0,
    windowHits: 0,
    windowIdle: 0,
    windowFirstAt: null,
    windowLastAt: null,
  };
}

export function recordDamage(diag: CombatDiagnostics | null | undefined, entry: DamageRecord) {
  if (!diag || entry.amount <= 0) return;
  const amount = entry.amount;
  const time = entry.elapsed ?? 0;

  diag.totalDamage += amount;
  diag.hits += 1;
  diag.lastHit = amount;
  if (amount > diag.maxHit) diag.maxHit = amount;
  if (entry.critical && entry.critical > 1) diag.crits += 1;
  else if (entry.critical && entry.critical < 1) diag.negativeCrits += 1;

  if (diag.firstHitAt === null) diag.firstHitAt = time;
  diag.lastHitAt = time;

  diag.byPart[entry.part] = (diag.byPart[entry.part] ?? 0) + amount;
  diag.byKind[entry.kind] = (diag.byKind[entry.kind] ?? 0) + amount;

  // Attribute exact capped amount across categories so the breakdown always sums to totalDamage.
  if (entry.isDot) {
    diag.byCategory.status += amount;
  } else if (ITEM_KINDS.has(entry.kind)) {
    diag.byCategory.item += amount;
  } else {
    const rawBlast = Math.max(0, entry.blast ?? 0);
    const rawElem = Math.max(0, entry.element ?? 0);
    const rawPhys = Math.max(0, entry.physical ?? 0);
    const rawSum = rawPhys + rawElem + rawBlast;
    if (rawSum <= 0) {
      diag.byCategory.physical += amount;
    } else {
      const statusPart = Math.min(amount, Math.round((amount * rawBlast) / rawSum));
      const elemPart = Math.min(amount - statusPart, Math.round((amount * rawElem) / rawSum));
      const physPart = amount - statusPart - elemPart;
      diag.byCategory.physical += physPart;
      diag.byCategory.element += elemPart;
      diag.byCategory.status += statusPart;
    }
  }

  // Rolling training window.
  if (diag.windowFirstAt === null) diag.windowFirstAt = time;
  diag.windowLastAt = time;
  diag.windowDamage += amount;
  diag.windowHits += 1;
  diag.windowIdle = 0;
}

export function recordDamageTaken(diag: CombatDiagnostics | null | undefined, amount: number) {
  if (!diag || amount <= 0) return;
  diag.damageTaken += amount;
  diag.hitsTaken += 1;
}

export function tickDiagnostics(diag: CombatDiagnostics | null | undefined, dt: number, isTraining = false) {
  if (!diag || !isTraining) return;
  if (diag.windowDamage > 0) {
    diag.windowIdle += dt;
    if (diag.windowIdle >= 4) {
      diag.windowDamage = 0;
      diag.windowHits = 0;
      diag.windowIdle = 0;
      diag.windowFirstAt = null;
      diag.windowLastAt = null;
    }
  }
}

export function combatDps(diag: CombatDiagnostics | null | undefined, elapsed: number) {
  if (!diag || diag.totalDamage <= 0) return 0;
  const span = Math.max(0.5, elapsed);
  return Math.round(diag.totalDamage / span);
}

export function trainingDps(diag: CombatDiagnostics | null | undefined) {
  if (!diag || diag.windowDamage <= 0) return 0;
  const span =
    diag.windowFirstAt !== null && diag.windowLastAt !== null
      ? Math.max(1, diag.windowLastAt - diag.windowFirstAt)
      : 1;
  return Math.round(diag.windowDamage / span);
}

export function summarizeDiagnostics(diag: CombatDiagnostics | null | undefined, elapsed: number) {
  if (!diag) return undefined;
  return Object.freeze({
    totalDamage: diag.totalDamage,
    dps: combatDps(diag, elapsed),
    hits: diag.hits,
    crits: diag.crits,
    critRate: diag.hits > 0 ? Math.round((diag.crits / diag.hits) * 100) : 0,
    maxHit: diag.maxHit,
    damageTaken: diag.damageTaken,
    hitsTaken: diag.hitsTaken,
    byCategory: Object.freeze({ ...diag.byCategory }),
    byKind: Object.freeze({ ...diag.byKind }),
  });
}
