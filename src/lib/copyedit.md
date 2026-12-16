# `src/lib/copyedit.ts`

Copy edits from another video (AS-7, mock-up agreed by the user) or picture (AS-7b): the script's edited files (`editedFiles`), the parts
one changed as tick boxes (`partsOf`: all ticked but the cut), the edit with the ticked parts copied (`copyParts`), the
note's words (`copiedText`), and the context Write uses to hand the list to every Edit window (`shareEdited`,
`sharedEdited`).

- **Used by:** `screens/Write.svelte`, `screens/EditClip.svelte`. **Tests:** `tests/unit/copyedit.test.ts`,
  `tests/e2e/copyedit.spec.ts`.

## Rules and pitfalls

- Only this script's videos (the user's pick): no reading of other scripts' files.
- A copied cut is clamped to this file's length; a cut that starts past its end is dropped.
- Crop is kept as fractions of the picture, so it copies between videos of different sizes as the same share.
- `sharedEdited` gives an empty list outside Write (no context), so EditClip still works anywhere.
- Videos and pictures are both listed; the Edit window keeps its own kind (`kindOf`, AS-7b, Kiva's pick 2026-12-16): a
  picture's crop is placed on the picture as turned, so it would land elsewhere on a video. A picture's parts are Turn
  and Crop; copying the crop alone keeps this picture's own turn.
