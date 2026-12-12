# `src/screens/PreviewText.svelte`

The timeline bar's Text switches (SB-23, mock-up agreed by the user, 2026-12-07): Dialogue and On screen over the
preview, each on or off, so both can show (SB-26, pick A, 2026-12-08; it was one choice of Off / Dialogue / On screen). Its own file so it can move: since SB-24 it sits in the bar's View panel.

- **Used by:** `screens/TimelineView.svelte` (the bar's View panel), in Write and Review. **Tests:** `tests/e2e/timeline.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The setting is the script's (`preview text:` in its front matter, `lib/caption.ts`), not this browser's: the user
  wanted it shared by everyone in the script. Write saves it with `onChange`, Review through the Editor's `changed`.
- Both Write and Review show it (the user, 2026-12-07, after first asking for Write only).
- A published script (YT-1c, `lock.on`): the buttons are off, as the text over the preview is kept in the script.
