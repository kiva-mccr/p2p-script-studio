// An export's settings, remembered in this browser (EX-9): JSON under `key`, merged over the defaults so a setting
// added later gets its default. Called in a component's or a class's setup (it uses $effect).
import { keep, recall } from './remember';

export function kept<T extends object>(key: string, fallback: T): T {
  let saved: Partial<T> = {};
  try {
    saved = JSON.parse(recall(key) || '{}');
  } catch {
    // Not JSON: the defaults.
  }
  const value = $state({ ...fallback, ...saved });
  $effect(() => keep(key, JSON.stringify(value)));
  return value;
}

// The Credits switch (AP-31): one for Print, Fountain and Final Draft, kept as `export-credits` ("off" or nothing).
export function creditsSwitch(): { on: boolean } {
  const value = $state({ on: recall('export-credits') !== 'off' });
  $effect(() => keep('export-credits', value.on ? '' : 'off'));
  return value;
}
