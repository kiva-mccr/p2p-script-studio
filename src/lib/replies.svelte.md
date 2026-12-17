# `src/lib/replies.svelte.ts`

The script list's Replies to you (CM-5): the replies waiting for you in every script, newest first, less the ones
opened in this browser (`replies-seen:<folder name>`, the last 500 newest-note ids).

- **Used by:** `screens/List.svelte` (the list, and the Replies tab's count), `screens/ListReplies.svelte`.
  **Tests:** `tests/e2e/list.spec.ts` (CM-5).

## Rules and pitfalls

- One `Replies` per script list, made with the folder's name: the For me list and the Replies tab's count read the
  same `seen`, so opening one updates both.
- A spoilt `replies-seen` reads as none seen: every reply shows again rather than failing.
