# `src/lib/filekinds.ts`

The one list of file kinds (FT-1, Kiva's Go 2026-12-18): each extension's preview kind, its type, whether it opens in
a tab, its chip name, whether its picture can be turned and cropped, and whether the timeline plays it as a clip.
Every screen asks it (`fileKind`, `isPicture`, `isVideo`, `turns`, `opensAs`, `kindName`, `extFor`, `typeOf`) in
place of the seven lists it had (preview, Attached, Print, timeline, video, editxml, editmedia, plus the pasted
picture's types). A name with no extension, or one not in the list, is looked at inside (`inside`, file-type 22),
and lib/preview.ts then goes by the extension found: a JPEG called `photo` gets its picture, a GIF so found still
moves. `inside` is also what lib/usable.ts asks to find a HEIC.

- **Used by:** lib/preview.ts and every screen that shows, plays, opens, prints or exports a folder file.
  **Tests:** `tests/unit/filekinds.test.ts`, `tests/e2e/previews.spec.ts` (the .jfif test).

## Rules and pitfalls

- A new kind or extension is one line in `LIST`; never a regex of extensions elsewhere. `filekinds.test.ts` fails on
  one (a regex naming two known extensions) outside this file, apart from lib/people.ts's profile picture types.
- Only a name the list doesn't know is looked inside (`unnamed`): a known one (a .pptx, a .txt) is never read for it,
  so a folder of named files costs nothing more. A name that is wrong but known (a PNG called .jpg) is left to the
  browser, which draws a picture by its bytes anyway.
- A file found to be a picture or video only from inside is previewed, nothing more: no Edit (FilesCell `editable`),
  not on the timeline, no thumbnail in Assets or the asset browser, which all go by the name.
- `.ogv` previews but isn't a clip (`clip` unset): the timeline and exports never took it.
- `opens` is a security rule (SE-3, lib/openfile.md): SVG, TIFF and anything that can run as a page never open in a
  tab. Text opens as plain text whatever its own type.
- file-type is fetched only when a file is first looked inside, never on the app's first load (`npm run size`).
- Gaussian splats (GS-1: .spz, .sog, .ply, .splat, .ksplat) are kind `splat` (`isSplat`): never opened in a tab; the
  timeline shows one as its kept view draws it (lib/splat.md). A .ply that is a mesh, not a splat, can't be drawn: its chip.
- AS-38b: `.pptx` is `slides` (slide 1 drawn) and `.html`/`.htm` a `page` (drawn with its scripts taken out), both in
  the locked box (lib/boxpicture.md); an old `.ppt` stays a chip. A web page never opens in a tab (it would run).
- AS-38c: HEIC/HEIF and Photoshop are `tif` ("a picture the browser can't show itself", lib/madecopy.ts), an
  Illustrator file is a `pdf` (its PDF part), a Keynote file `slides` (only the picture it saves of slide 1).
