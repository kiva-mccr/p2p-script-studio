// The published branch is locked (YT-1c): the Editor says so here, and Write, its rows and cells, the timeline and
// the tabs read it, so nothing in them changes the script. Comments, flags, Play and the exports stay.
export const lock = $state({ on: false });
// What a blocked change says, wherever it is still reached (a key, an accepted suggestion, a join).
export const LOCKED = 'Published, so the script is locked. Unpublish to change it.';
// What a blocked change says on an archived script (Kiva, 2026-12-17).
export const ARCHIVED_LOCK = 'This script is archived, so it is read-only. Unarchive it to change it.';
// What a blocked change says while an older save is looked at (the History ring dropped on it, 2026-12-17).
export const OLDER = 'This is an older save, so it is read-only. Split Off from here to work from it.';
