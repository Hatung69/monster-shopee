// Catalogs contain plain data only. Never freeze live actors, canvases or handlers.
export function freezeData<T>(value: T): Readonly<T> {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freezeData(child);
    Object.freeze(value);
  }
  return value;
}

export interface Registry<T> {
  has(id: string): boolean;
  get(id: string): T;
  all(): readonly T[];
}

export function assertId(kind: string, id: string) {
  if (typeof id !== 'string' || !/^[a-z][a-zA-Z0-9-]*$/.test(id))
    throw new RangeError('Invalid ' + kind + ' ID: ' + id);
}

export function registry<T extends { id: string }>(kind: string, rows: readonly T[]): Registry<T> {
  const byId = new Map<string, T>();
  for (const row of rows) {
    assertId(kind, row.id);
    if (byId.has(row.id)) throw new RangeError('Duplicate ' + kind + ': ' + row.id);
    byId.set(row.id, freezeData(row));
  }
  const list = Object.freeze([...byId.values()]);
  return Object.freeze({
    has: (id: string) => byId.has(id),
    get(id: string) {
      const row = byId.get(id);
      if (!row) throw new RangeError('Unknown ' + kind + ': ' + id);
      return row;
    },
    all: () => list,
  });
}
