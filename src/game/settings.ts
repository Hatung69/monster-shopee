export type GraphicsQuality = 'auto' | 'full' | 'reduced';

export const graphicsKey = 'monster-shopee.graphics';

export function isGraphicsQuality(value: unknown): value is GraphicsQuality {
  return value === 'auto' || value === 'full' || value === 'reduced';
}

function browserStorage(): Storage | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function loadGraphicsQuality(
  storage: Pick<Storage, 'getItem'> | undefined = browserStorage(),
): GraphicsQuality {
  try {
    const raw = storage?.getItem(graphicsKey);
    return isGraphicsQuality(raw) ? raw : 'auto';
  } catch {
    return 'auto';
  }
}

export function saveGraphicsQuality(
  mode: GraphicsQuality,
  storage: Pick<Storage, 'setItem'> | undefined = browserStorage(),
): void {
  try {
    storage?.setItem(graphicsKey, mode);
  } catch {
    // Ignore storage quota or private-mode restrictions; session state still applies.
  }
}
