// The files site (BX-9): the speech models and the big example are published on a GitHub Pages site of their own,
// from the repo kiva-mccr/p2p-script-studio-files, only when a new pin or big-example release asks for it. The app's
// own deploy then carries only the app, a few MB, where it had carried 420 MB and timed out (2026-12-10).
// Shared by the app, the deploy's scripts and the live check: no Node or browser imports.
import { modelsTag, type ModelsLock } from './modelfiles.ts';

/** Where the files site is. The app's policy (csp.ts) allows the page to reach it and nothing else beyond itself. */
export const FILES_SITE = 'https://p2p-files.kivamccr.xyz/';

/** On the files site: what it holds, so a check can tell whether it is up to date. */
export const FILES_STATE = 'state.json';
export type FilesState = { models: string; bigExample: string };

/** What the files site must hold for this app: its pinned models, and the newest big example (if known). */
export function wanted(lock: ModelsLock, bigExample: string): FilesState {
  return { models: modelsTag(lock), bigExample };
}
