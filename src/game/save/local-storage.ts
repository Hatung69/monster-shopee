import { SaveConflict, type SaveProvider } from './provider.ts';
export const saveKey = 'monster-shopee.solo';
const backupKey = saveKey + '.backup';

export class LocalStorageProvider implements SaveProvider {
  private storage: Pick<Storage, 'getItem' | 'setItem'>;
  constructor(storage: Pick<Storage, 'getItem' | 'setItem'>) {
    this.storage = storage;
  }
  async load() {
    return this.storage.getItem(saveKey);
  }
  async backup() {
    return this.storage.getItem(backupKey);
  }
  async save(snapshot: string, expected: string | null, verified: string | null) {
    if (this.storage.getItem(saveKey) !== expected) throw new SaveConflict();
    if (verified !== null) this.storage.setItem(backupKey, verified);
    this.storage.setItem(saveKey, snapshot);
  }
}
