# `scripts/storedzip.ts`

The speech models' zip for the sealed app (SE-5), written by `scripts/models.ts` at deploy: every file stored, UTF-8
names, a fixed date. `zip(entries, when)` gives a Blob.

- **Used by:** `scripts/models.ts`. **Tests:** `tests/unit/storedzip.test.ts`, `tests/unit/sealedmodels.test.ts`.

## Rules and pitfalls

- Never change a byte it writes: the zip's SHA-256 is published against a release made once per pin, and the test
  holds the hash of a known zip. This is why it stayed our own code when the app's zips moved to fflate (AR-15):
  fflate leaves the UTF-8 flag off plain-ASCII names, which is 4 bytes different per file.
- No ZIP64: each file and the whole zip must stay under 4 GB (the models are far below).
