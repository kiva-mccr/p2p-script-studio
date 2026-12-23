# `src/lib/zip.ts`

A .zip made in the browser for Resolve / Premiere (EX-19) by fflate (MIT, AR-15): `zip(entries)` gives a Blob. And a
zip read in place: `zipList` (its central directory), `zipDataAt` (where a file's bytes start), `zipPart` (the first of some
names found, stored or deflated, KP-99).

- **Used by:** `lib/editmedia.ts`; `lib/sealedmodels.ts` and `lib/boxpicture.ts` (reading). **Tests:** `tests/unit/zip.test.ts`, `tests/e2e/editexport.spec.ts`.

## Rules and pitfalls

- Files are stored, not compressed: the media in it is already compressed (or WAV, which barely shrinks).
- fflate is imported only when a zip is made, so it stays out of the first load.
- Names with accents get the UTF-8 flag (bit 11) from fflate, so they unpack right in Windows' Explorer and macOS;
  plain-ASCII names don't need it.
- The speech models' zip is not made here: it must keep its bytes (scripts/storedzip.md).
- Reading reads only the zip's last bytes (its list) and the part wanted, as slices of the Blob: a Keynote or
  PowerPoint deck with videos in it can be hundreds of MB (KP-99), the sealed models zip ~330 MB. No zip64 (4 GB).
