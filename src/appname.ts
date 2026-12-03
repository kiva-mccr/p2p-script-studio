// The app's name (AP-70, the user, 2026-12-03). Change it here and everything follows: the tab title, the text that
// names the app, the sealed file's name and its downloads, and the names of this browser's saved data.

/** The name people see. */
export const APP_NAME = 'P2P Script Studio';

/** The same name for files and saved data: "p2p-script-studio". */
export const APP_SLUG = APP_NAME.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Earlier names' slugs: their saved data is removed on start (lib/formernames.ts). Add the old slug when renaming. */
export const FORMER_SLUGS = ['script-studio'];

/** An IndexedDB database's name: "p2p-script-studio", or "p2p-script-studio-history" for `dbName('history')`. */
export const dbName = (word?: string) => (word ? `${APP_SLUG}-${word}` : APP_SLUG);
