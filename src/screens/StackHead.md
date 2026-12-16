# `src/screens/StackHead.svelte`

The open stack of clips on top's header (AS-29, AS-29b; out of InsetStack.svelte): "+ Line placed by hand" and the
chosen line with ↑ ↓ (× when it holds no clips) at the left; Pin, Add (`InsetAdd`) and × Close at the right.

- **Used by:** `screens/InsetStack.svelte`. **Tests:** `tests/e2e/inset.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Pin is remembered on this computer (`inset-stack-pinned`, in lib/localsettings.ts `SETTINGS`) and read once when
  the header is made; it only keeps the stack open when the pointer leaves.
- It stays on the page while the stack is closed, only hidden: Add's menu is drawn on `<body>` and its file comes back
  after the stack may have closed (`adding`, bound by the stack, keeps it open meanwhile).
- The chosen line's buttons are here, not on the line's name: a clip at a line's start covers its name.
