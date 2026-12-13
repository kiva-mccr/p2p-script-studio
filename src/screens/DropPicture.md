# `src/screens/DropPicture.svelte`

The working picture of the `drop-cells` helper in Settings › Help and helpers (HP-3): a made-up file to drag onto one of three
made-up rows. While it is dragged every cell is outlined and says "Drop here" (`on`), or only the cell under the
pointer shows.

- **Used by:** `screens/HelperSettings.svelte`. **Tests:** `tests/e2e/settings.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Nothing here touches a script or the folder: a dropped file leaves only its name in the picture.
- The made-up file is dragged as text, never as a file, so `fileDrag` and the rows of the script behind stay still.
- A real file dragged over Settings lights the On picture too (`fileDrag.on`), and a cell takes it with
  `preventDefault`, so the window's own refusal (lib/filedrag.md) doesn't apply. Only its name is shown, under
  `data-hide` for Feedback's Cover.
- The file's tile has class `tile`, which `HelperSettings`' double-click leaves alone.
- A row holding three names empties before it takes another, so the picture never grows.
- The made-up file's name must not be a word of the example script (see KeysPicture.md).
