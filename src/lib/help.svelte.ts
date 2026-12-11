// The ? menu (SB-5, board 77) asks Feedback mode (AP-48) to start: Feedback.svelte watches `asked`.
// tour: what the tour's step shows (issue #202): 'menu' holds the ? menu open, 'feedback' shows Feedback mode in use.
export const feedback = $state<{ asked: number; tour: 'menu' | 'feedback' | null }>({ asked: 0, tour: null });

// "Turn this helper off…" on a helper's intro (HP-8): the open screen's Settings (Header, List) opens at Helpers with
// that helper lit, and clears it when Settings closes.
export const settingsAsk = $state<{ helper: string | null }>({ helper: null });

// See the example in the ? menu (issue #239, board 87): App.svelte watches `asked` and opens the example, and sets
// `open` while it is shown, which hides the item.
export const example = $state<{ asked: number; open: boolean }>({ asked: 0, open: false });

// Update… in the sealed app's ? menu (SE-13): App.svelte watches `asked` and opens SealedUpdate.
export const update = $state<{ asked: number }>({ asked: 0 });

// The big example (BX-2), from its Settings section: App.svelte watches each count and opens it, starts it over while
// it is open (closed, Settings does it), or removes it (closing it first when it is open), and sets `open` while shown.
export const big = $state<{ asked: number; restart: number; remove: number; open: boolean }>({ asked: 0, restart: 0, remove: 0, open: false });
