# `src/lib/zip.ts`

A .zip made in the browser for Resolve / Premiere (EX-19) by fflate (MIT, AR-15): `zip(entries)` gives a Blob.

- **Used by:** `lib/editmedia.ts`. **Tests:** `tests/unit/zip.test.ts`, `tests/e2e/editexport.spec.ts`.

## Rules and pitfalls

- Files are stored, not compressed: the media in it is already compressed (or WAV, which barely shrinks).
- fflate is imported only when a zip is made, so it stays out of the first load.
- Names with accents get the UTF-8 flag (bit 11) from fflate, so they unpack right in Windows' Explorer and macOS;
  plain-ASCII names don't need it.
- The speech models' zip is not made here: it must keep its bytes (scripts/storedzip.md).
