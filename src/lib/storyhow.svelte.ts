// The storyboard's settings (BD-1, BD-2): the details under each frame and the frame size, one set remembered in this
// browser for Export / Share's Storyboard and the timeline's Storyboard layout alike. See storyhow.svelte.md.
import { kept } from './exportkept.svelte';

// Kiva's defaults: Time and row, Length and Words ticked, File names and On screen not (2026-12-17: "hide the
// filenames"); four frames to a line (M). `file` was one tick for both (BD-1); a kept `file` is no longer read.
const DEFAULTS = { time: true, names: false, length: true, words: true, screen: false, size: 'm' as 's' | 'm' | 'l' };
export type BoardHow = typeof DEFAULTS;
export const SIZES = [{ id: 's', name: 'S', per: 5 }, { id: 'm', name: 'M', per: 4 }, { id: 'l', name: 'L', per: 3 }] as const;
export const DETAILS = [{ id: 'time', name: 'Time and row' }, { id: 'names', name: 'File names' }, { id: 'length', name: 'Length' }, { id: 'words', name: 'Words' }, { id: 'screen', name: 'On screen' }] as const;

/** The settings, kept as they change. Called in a component's setup (it uses $effect). */
export const boardHow = (): BoardHow => kept('export-storyboard', DEFAULTS);
export const perOf = (how: BoardHow) => SIZES.find((s) => s.id === how.size)?.per ?? 4;
export const showOf = (how: BoardHow) => ({ time: how.time, names: how.names, length: how.length, words: how.words, screen: how.screen });
