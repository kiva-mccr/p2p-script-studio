# `src/screens/ListReplies.svelte`

"Replies to you · newest first" above the scripts in the script list's For me (CM-5, issue #777, the user's pick A;
mock-up https://claude.ai/artifact/9RtenBBZd5iJ8i8pap52cb). Each line says who replied, on which script, the row and
column, the first words and when; a click opens the script in Write at that comment (`?comment=<id>`,
`lib/route.ts`, Editor's `comment`).

- **Used by:** `List.svelte`. Uses `lib/forme.ts` (`said`), `lib/route.ts`, `lib/replyquote.ts` (a reply's row links as plain words, RL-1). **Tests:** `tests/e2e/list.spec.ts`
  (CM-5), `tests/unit/forme.test.ts`, `tests/unit/route.test.ts`.
- **Tour:** none.

Where it shows is the `list-replies` choice (Kiva 2026-12-17, "make it configurable"): '' in For me above the
scripts, 'tab' alone in the list's own Replies tab (`alone`, which says when there are none), 'off' nowhere. Settings ›
Script list sets it, and so does the `replies-ask` helper's one-time card (lib/intros.ts `choose`).

## Rules and pitfalls

- The replies come with each script's For me counts (`said`, worked out with `replies` in lib/forme.ts), so nothing
  more is read from the drive. Counts kept before CM-5 with replies waiting and no `said` are read again once
  (`stale` in lib/scriptlist.svelte.ts), and so are shared summaries left before it.
- Opened replies are kept in this browser (`replies-seen:<folder name>`, lib/replies.svelte.ts) by the newest note's
  id, the last 500: a newer reply on the same comment shows again. Answering or resolving it ends it everywhere, as For me does.
- A reply's row is its number in script.md when the list read it; 0 says the row was deleted since.
