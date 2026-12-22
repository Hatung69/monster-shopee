// Providers treat snapshots as opaque, and must reject stale writes.
export interface SaveProvider {
  load(): Promise<string | null>;
  backup?(): Promise<string | null>;
  save(snapshot: string, expected: string | null, previousVerified: string | null): Promise<void>;
}
export class SaveConflict extends Error {}
