# `src/screens/RuleGuide.svelte`

"Improve how rules are written", the folded line at the foot of Update the rulebook (WL-10, lib/ruleguide.md): 1 copy
the instructions and the picks, 2 paste the assistant's answer, tick the changes that are right, Save.

- **Used by:** `screens/AssistantBook.svelte`. **Tests:** `tests/e2e/prescreen.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Folded, and its insides made only when open (Kiva's pick over a third tab): used far less than what is above it.
- Every change starts unticked, as in the rulebook. "None of these are right", or "Nothing to change" when the
  assistant suggests nothing, marks the picks learnt from without
  touching the page, or they would be copied again for ever.
- As in AssistantBook.md: once the page is written nothing may fail the save, and the answer is read against what was
  copied (`copiedAt`), which outlives the window.
