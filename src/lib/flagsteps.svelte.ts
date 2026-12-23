// Write's flags ‹ › (AP-9), shown in the top bar beside Play (RM-1, Kiva's Go 2026-12-23) instead of on a line of
// their own above the table: Write fills this while it is open, Header draws it in Write.
export const flagSteps = $state<{ count: number; at: number; step: (by: number) => void }>({ count: 0, at: -1, step: () => {} });
