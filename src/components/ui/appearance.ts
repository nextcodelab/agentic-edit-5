export type ControlAppearance = 'compact' | 'material';

const storageKey = 'aep.uiAppearance';

export function loadControlAppearance(): ControlAppearance {
  try {
    return localStorage.getItem(storageKey) === 'material' ? 'material' : 'compact';
  } catch {
    return 'compact';
  }
}

export function applyControlAppearance(appearance: ControlAppearance): void {
  document.documentElement.dataset.uiStyle = appearance;
  try {
    localStorage.setItem(storageKey, appearance);
  } catch {
    // The active window still uses the selected appearance.
  }
}
