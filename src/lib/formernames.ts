// Saved data under the app's earlier names (AP-70): removed on start, so a renamed app doesn't leave a copy of
// History, comments or the speech models behind in the browser. People pick their folder again once.
import { FORMER_SLUGS } from '../appname';

/** Whether an IndexedDB database belongs to an earlier name: "script-studio" or "script-studio-<word>". */
export function isFormer(name: string, former: string[] = FORMER_SLUGS): boolean {
  return former.some((slug) => name === slug || new RegExp(`^${slug}-[a-z]+$`).test(name));
}

export async function dropFormerNames(): Promise<void> {
  try {
    for (const { name } of await indexedDB.databases()) if (name && isFormer(name)) indexedDB.deleteDatabase(name);
  } catch {
    // Storage blocked or no databases(): nothing to clean up.
  }
}
