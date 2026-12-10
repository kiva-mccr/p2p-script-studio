// The big example's files beside the website (BX-2): the list the deploy writes (scripts/bigexample/serve.ts) and
// Settings reads (lib/bigexample.ts). Plain TypeScript, no browser or Node imports: both sides use it.

/** On the files site (BX-9, lib/filesite.md): which release is served, and each file's path in the folder with its size. File n is at
 * `big-example/<tag>/<n>`. */
export const BIG_FILES = 'big-example/files.json';

export type BigFiles = { tag: string; files: { path: string; bytes: number }[] };
