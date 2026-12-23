# `src/screens/FilePreviews.svelte`

Read-only previews of a row's files (Kiva, 2026-12-10, mock-up https://claude.ai/artifact/6yzerV1QrSQcoaTFnJ55bK):
Review's Images & files column shows them above the file names, as big as in Write (120 px, `Preview.svelte`); History
shows them under a Files change, only for files put in (in colour) or taken out (`gone`: grey), from `filesNotIn`
(lib/shown.ts). A click opens the file; a video plays in place, with its edit (AS-5).

- **Used by:** `screens/ReviewRow.svelte`, `History.svelte`. **Tests:** `tests/e2e/previews.spec.ts` (Review and
  History), `tests/unit/shown.test.ts` (`filesNotIn`).
- **Tour:** none.

## Rules and pitfalls

- Takes `ShownFile`s (lib/shown.md), never Files lines: only the editors read those (`shown.test.ts`).
- A path listed twice previews once (KP-90): pictures are keyed by path, and a second copy threw each_key_duplicate.
- The names stay as text in Review's cell (laid over their pictures since RV-34), so a reviewer can still select one to comment on or suggest a
  change; nothing here takes the place of the cell.
- Only files with a preview show; a sound is left out (its slim player would sit apart from its name), as is a file
  not in the folder (a file taken out may be gone from assets/) or a video that won't play.
- Previews are made once it is within two screens (`near`, AP-39), kept by path while their file is listed (as
  FilesCell's `made`), and revoked when it closes. A file that wasn't there isn't looked for again until it is drawn
  again.
- Review lays each name over its own picture (RV-34, Kiva 2026-12-14): `anchor` gives each picture's box a CSS
  `anchor-name`, `pictured` says which files show as a picture (a video's name goes over its top), and `onPoint` the
  one under the mouse. A named box is at least 120 × 48 px, as Write's, so a tiny picture's name can be read and selected.
  Without `anchor` (History) a box is only its picture.
- Review leaves timeline-only files out (Write shows them as small thumbnails in one line, TL-4); History shows them.
- Feedback's Cover greys every picture already (lib/feedback.md): nothing to add here.
- The fill loop stops once the component is gone (`stopped`): after the Editor's `forgetMade` a late `makePreview`
  would put new shared pictures in lib/madepics' store that nothing frees until the next script is left (code audit 12-23).
