import { createHunterProfile, type HunterProfile } from '../profile.ts';
import { SaveConflict, type SaveProvider } from './provider.ts';
import { validateProfile } from './validation.ts';
import { decodeSave, FutureSave, saveVersion } from './migrations.ts';

export async function openSave(provider: SaveProvider, notify: (message: string) => void) {
  let expected: string | null = null,
    verified: string | null = null;
  let profile = createHunterProfile(),
    revision = 0,
    locked = false;
  try {
    expected = await provider.load();
    if (expected !== null) {
      try {
        ({ profile, revision } = decodeSave(expected));
        verified = expected;
      } catch (error) {
        if (error instanceof FutureSave) throw error;
        verified = (await provider.backup?.()) ?? null;
        if (verified === null) throw error;
        ({ profile, revision } = decodeSave(verified));
        notify('Recovered previous save.');
      }
    }
  } catch (error) {
    locked = true;
    notify(
      error instanceof FutureSave
        ? 'Newer save detected. Saving disabled.'
        : 'Cannot read save. Session only.',
    );
  }
  let tail = Promise.resolve(true);
  function save(live: HunterProfile) {
    // Copy before queueing so an intervening transaction cannot alter an earlier write.
    let snapshot: HunterProfile;
    try {
      snapshot = validateProfile(live);
    } catch {
      tail = tail.then(() => {
        notify('Invalid profile. Progress not saved.');
        return false;
      });
      return tail;
    }
    tail = tail.then(async () => {
      if (locked) return false;
      try {
        const next = JSON.stringify({ version: saveVersion, revision: revision + 1, profile: snapshot });
        await provider.save(next, expected, verified);
        revision++;
        expected = verified = next;
        notify('');
        return true;
      } catch (error) {
        locked = error instanceof SaveConflict;
        notify(
          locked
            ? 'Save changed in another tab. Reload to continue.'
            : 'Progress could not be saved. Session only.',
        );
        return false;
      }
    });
    return tail;
  }
  return { profile, save, flush: () => tail };
}
