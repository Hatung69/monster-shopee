import { validateProfile } from './validation.ts';
export const saveVersion = 2;
export class FutureSave extends Error {}
export function decodeSave(raw: string) {
  const data = JSON.parse(raw);
  if (data.version > saveVersion) throw new FutureSave();
  // Phase 2B stored only the profile. Its first successful rewrite starts revision 1.
  if (data.version === 1) {
    data.version = 2;
    data.revision = 0;
  }
  if (data.version !== saveVersion || !Number.isSafeInteger(data.revision) || data.revision < 0)
    throw new Error('Invalid save header');
  return { profile: validateProfile(data.profile), revision: data.revision as number };
}
export function decodeProfile(raw: string) {
  return decodeSave(raw).profile;
}
