# `src/lib/examplefiles.ts`

The words of the example's scripts, plans, video page and wiki, and the addresses of its files, bundled from
`docs/example/` at build time.

- **Used by:** `example.ts`. **Tests:** `tests/e2e/example.spec.ts`.

## Rules and pitfalls

- Loaded with `import()` only when the example is made (BX-24): in `example.ts` they were part of every start, and the
  second and third scripts took the start-up download over its ceiling (`npm run size`). Import it nowhere else.
- The big example's build reads `raw` from it in Node; the files' addresses (`?url`) are for the browser only.
