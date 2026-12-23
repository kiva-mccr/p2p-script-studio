// Write's flags ‹ › (AP-9), shown in the top bar beside Play (RM-1, Kiva's Go 2026-12-23) instead of on a line of
// their own above the table: Write fills this while it is open, Header draws it in Write.
const none = () => {};
export const flagSteps = $state<{ count: number; at: number; step: (by: number) => void }>({ count: 0, at: -1, step: none });

// Write empties it when it closes. The empty `step` is made here, never in Write: a function made in a component
// keeps the whole component alive (memory.spec caught the script left in memory).
export function clearFlagSteps() {
  Object.assign(flagSteps, { count: 0, at: -1, step: none });
}
