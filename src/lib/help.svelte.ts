// The ? menu (SB-5, board 77) asks Feedback mode (AP-48) to start: Feedback.svelte watches `asked`.
// tour: what the tour's step shows (issue #202): 'menu' holds the ? menu open, 'feedback' shows Feedback mode in use,
// 'play' plays the script with its sound off (TR-5, lib/playing.svelte.ts).
export const feedback = $state<{ asked: number; tour: 'menu' | 'feedback' | 'play' | null }>({ asked: 0, tour: null });

// "Turn this helper off…" on a helper's intro (HP-8): the open screen's Settings (Header, List) opens at Helpers with
// that helper lit, and clears it when Settings closes. 'all' (the end of Meet the helpers, HP-9) lights none.
export const settingsAsk = $state<{ helper: string | null }>({ helper: null });

// Meet the helpers (HP-9), the tour's last part: `asked` is set by the welcome and taken by the
// tour once its screen is there (Tour.svelte); `dots` is the thing the ⋯ is held on while its card shows (ActMenu);
// `playing` while its cards show, so a script outside the example keeps the tour's screen (Editor.svelte).
export const meet = $state<{ asked: boolean; dots: Element | null; playing: boolean }>({ asked: false, dots: null, playing: false });

// Take the tour and Meet the helpers in the ? menu, and Meet the helpers in Settings › Helpers (TR-4): App.svelte
// watches each count. The tour opens the example; the helpers play on the script that is open, the example's or not
// (the user's pick, 2026-12-19), and open the example only when no script is.
export const tours = $state<{ tour: number; helpers: number }>({ tour: 0, helpers: 0 });

// See the example in the ? menu (issue #239, board 87): App.svelte watches `asked` and opens the example, and sets
// `open` while it is shown, which hides the item.
export const example = $state<{ asked: number; open: boolean }>({ asked: 0, open: false });

// Update… in the sealed app's ? menu (SE-13): App.svelte watches `asked` and opens SealedUpdate.
export const update = $state<{ asked: number }>({ asked: 0 });

// The big example (BX-2), from its Settings section: App.svelte watches each count and opens it, starts it over while
// it is open (closed, Settings does it), or removes it (closing it first when it is open), and sets `open` while shown.
export const big = $state<{ asked: number; restart: number; remove: number; open: boolean }>({ asked: 0, restart: 0, remove: 0, open: false });
