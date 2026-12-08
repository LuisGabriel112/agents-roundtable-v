const KEY = 'mesa-preferences';
const DEFAULTS = { effects: true, collapsed: false, rightHidden: false, leftWidth: 260, rightWidth: 340 };

export function loadPreferences(storage) {
  try { return { ...DEFAULTS, ...JSON.parse(storage.getItem(KEY)) }; }
  catch { return { ...DEFAULTS }; }
}

export const savePreferences = (storage, preferences) => storage.setItem(KEY, JSON.stringify(preferences));
