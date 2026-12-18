# `src/lib/sharpens.ts`

By canvas, how to draw it sharper than it is shown for a copy of its picture (DR-2): the preview's stage puts its
canvas here, and lib/framegrab.ts asks.

- **Used by:** `lib/shotstage.ts` (sets), `lib/framegrab.ts` (asks). **Tests:** `tests/e2e/framedraw.spec.ts` (the
  plugin's picture is 1280 px wide from a 220 px preview).

## Rules and pitfalls

- Its own small file so the copier never fetches lib/shotstage.ts: that would put Pixi in the start-up download
  (`npm run size`).
- A WeakMap: a canvas that goes takes its entry with it.
