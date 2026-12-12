# `src/screens/ExportFrame.svelte`

The export screen's middle and right for one format (AR-3): the preview on the left of it, and the Settings card with
the format's settings, "Remembered on this computer for next time." and the one button that prints or saves. Each
format's file fills it in with snippets (`preview`, `settings`, `after` for a line under the button) and gives the
button's words (`action`), whether it can be pressed (`ready`) and what it does (`onSave`).

- **Used by:** `ExportPrint`, `ExportScreenplay`, `ExportVoice`, `ExportEdit`, `ExportVideo`, `ExportSubtitles`.
  **Tests:** `tests/e2e/export.spec.ts` and each format's own spec.
- **Tour:** none.

## Rules and pitfalls

- It draws two siblings (the preview and the card) straight into `Export.svelte`'s `.export` row: no wrapper, or the
  three columns stop being one flex row.
- The shared looks (captions, messages, labels, fieldsets, "kept" lines) are here once and reach the formats' own
  markup with `:global(:where(…))`. `:where` keeps them weaker than any rule a format or a child (FrameChoices,
  Subtitles) has for the same thing, so nothing depends on the order the stylesheets load in.
- A caption after something in the preview gets its 8 px above from the format's own `.caption:not(:first-child)`.
- A new setting that is the same in two formats goes in a shared piece (as `FrameChoices.svelte`), not copied.
- Published video (YT-1) is a page to fill in, not settings: `heading`, `remembered={false}` (nothing is kept in this
  browser), `wide`, and `done` in place of the button once it is published. The other formats pass none of them.
