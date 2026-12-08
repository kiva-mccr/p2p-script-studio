// A wait or size the e2e tests change through this browser's storage, such as `save-every` or `undo-for` (set in
// playwright.config.ts): the number kept under `key`, else `fallback`, the real value. Blocked storage, an empty or
// non-number value give the real value too.
export function knob(key: string, fallback: number): number {
  try {
    const set = localStorage.getItem(key);
    return set !== null && set !== '' && Number.isFinite(Number(set)) ? Number(set) : fallback;
  } catch {
    return fallback;
  }
}
