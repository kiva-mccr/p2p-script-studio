// One small menu at a time (KP-124): every menu drawn by Bits UI says so while it is open. Esc closes only that menu,
// and a right-click anywhere closes it before the menu of what was clicked opens (Bits UI leaves a right-click alone).
import { tick } from 'svelte';
import { keys } from './keys';

/** Closes the menu; a promise when something still has to happen before another may open. */
type Close = () => unknown;
const open = new Set<Close>();

/** From an `$effect` while a menu is open: returns how to end it. Esc goes no further than the menu (lib/keys.md: a
 * capture layer stops the key itself), so not to the player, a recording or the window under it. */
export function menuOpen(close: Close): () => void {
  open.add(close);
  const unkey = keys.on({ Escape: (e) => (e.stopPropagation(), e.preventDefault(), close(), true) }, { capture: true });
  return () => (open.delete(close), unkey());
}

/** Closes whatever menu is open, and waits until it has gone. */
export async function closeMenus(): Promise<void> {
  if (!open.size) return;
  await Promise.all([...open].map((close) => close()));
  await tick();
}
