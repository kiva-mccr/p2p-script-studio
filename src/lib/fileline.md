# `src/lib/fileline.ts`

One reader and writer for a row's Files line (CR-1, part 2): the file, link or words, then its options, each in
brackets: `- assets/drone.mp4 (edit: 0:03 to 0:12) [@okafor-leaf] (timeline)`. The options are one list,
`FILE_OPTIONS` (edit, credit, timeline, in the order they are written), and everything loops over it:
`readFileRef` (the line without them), `fileOption` (one's value), `setFileOption` (put one on, change it or take it
off, the rest of the line untouched), `readFileLine` (all of it at once), `timelineOnly`, `markTimelineOnly`,
`withLine`.

- **Used by:** `lib/script.ts` (re-exports the readers, so older imports stand), `lib/clipedit.ts` (the edit),
  `screens/FilesCell.svelte` (the credit). **Tests:** `tests/unit/fileline.test.ts`, the every-feature and variants
  tests.

## Rules and pitfalls

- A new option is one entry in `FILE_OPTIONS`, in its place in the order (before `credit`: ` (timeline)` stays
  last, and copies from before the option read the credit and the timeline mark only at the end).
  Then say what it means where it is used; never a regex for it anywhere else.
- Nobody else takes a Files line apart: a new place that needs the file asks `readFileRef`, one that changes an
  option calls `setFileOption`.
- An option this copy doesn't know, from a newer copy (`(word: anything)` at the end of a file's or link's line), is
  read past, so the file still shows, and is left on the line by every write here. On plain words nothing is read
  past: "a photo of the lab (ask: Dana)" stays as typed.
- The reading order is credits, then ` (timeline)` (only at the very end), then the edit: what every copy has done.
  A hand-typed `(timeline)` in front of another option isn't the mark.
- `setFileOption` leaves odd spacing typed by hand as it is (before CR-1 part 2, changing a credit also closed up
  extra spaces in front of ` (timeline)`).
- Only `http(s)://` is a link (SE-3): anything else that looks like one is words.
- AS-13: `namedWords` gives a placeholder (plain words) new words, keeping its options; empty words change nothing
  (× removes a line), and only a words line is changed.
- AP-23: `namedLink` names a link (`[name](link)`, empty name: the bare link), keeping its options; brackets in a
  name become round ones, or the line would stop reading as a link. A new address that isn't http(s) is ignored.
  `linkSite` and `shortLink` are only how a link is shown, never written.
- Plain TypeScript, no runes: e2e specs import `timeline.ts`, which imports `clipedit.ts`, which imports this.
- `swapOnLine` (WK-1): only a line whose file is exactly `assets/<old>` changes, and only its file; its edit, credit
  and timeline mark stay. Words or a link that mention the name are never touched.
