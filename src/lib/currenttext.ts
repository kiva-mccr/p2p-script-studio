// A script's text as everyone has it, read without opening the script (LF-2b, LF-2c).
import { fold } from './changes';
import { isStale, listChanges, readChange, readFolded } from './changefiles';
import { readText } from './read';

/** The text in `dir` as everyone has it: script.md with the changes the keeper hasn't put in it yet, as opening the
 * script folds them (lib/saving.svelte.ts). */
export async function currentText(dir: FileSystemDirectoryHandle): Promise<string> {
  let text = await readText(dir, 'script.md');
  const held = new Set((await readFolded(dir))?.changes);
  for (const name of await listChanges(dir)) {
    const change = held.has(name) ? null : await readChange(dir, name);
    if (!change) continue;
    const merged = fold(change.delta, text);
    const stale = await isStale(dir, name);
    text = merged.text(Object.fromEntries(merged.clashes.map((c) => [c.key, stale ? 'mine' : 'theirs'])));
  }
  return text;
}
