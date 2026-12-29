# `src/lib/videokept.ts`

What was typed on Export › Published video and couldn't be saved as the drive went (KP-119): kept in this browser
(`unsaved-video:<folder>/<script>`) and sent when the drive is back. `settleVideo` is the rule: a field a teammate
changed since stays theirs, and yours is kept apart (`lost-video:…`) for the page to show, with Copy yours and Dismiss.
`videoPage` holds what the page needs when the drive's going or coming closes the script: which one was open.

- **Used by:** `lib/videopage.svelte.ts`, `lib/driveswap.ts`, `lib/sendback.ts`, `screens/ExportPublished.svelte`,
  `screens/Editor.svelte`. **Tests:** `tests/unit/awayfolder.test.ts`, `tests/e2e/drivedown.spec.ts`.

## Rules and pitfalls

- video.md has no History: what is written over is gone. So the page refuses changes in an outage (Kiva, 2026-12-29:
  "Refuse changes"), and what was typed just before never replaces a teammate's (Kiva: "Keep and save them later").
- With the drive up the last to type still wins (`mergeVideo`); this rule is only for what waited.
- Sent from three places, each safe to repeat: the drive coming back, the app or the script opening, and
  the page opening (or still asking after the drive, once left).
- What waits is let go of only if it is still what was sent: more may have been typed meanwhile.
- Named by the folder's name, as unsaved typing is (`backupKey`): two shared folders of one name with a script of one name
  would share it.
- `published` and `branch` go together, theirs when either changed.
