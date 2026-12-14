// A script's own words (SP-1, the user's pick 2026-12-14: "the script's shared word list"): names and terms someone
// added from the spell check, so they are never underlined for anyone who opens the script.
// `.studio/words/`, one file per word added (docs/studio-folder.md).
import { announce } from './news';
import { randomId } from './files';
import { shelf } from './records';

export type Word = { v: 1; word: string; who: string; when: string };

// `.studio/words/`: <time>_<random>.json, indented.
const shelved = shelf<Word>({ folder: 'words', whole: (w) => w.v === 1 && typeof w.word === 'string' && !!w.word.trim() });

/** Every word added to the script, once each, in the order they were added. */
export async function readWords(dir: FileSystemDirectoryHandle): Promise<string[]> {
  return [...new Set((await shelved.readAll(dir)).map(([, w]) => w.word.trim()))];
}

/** Adds `word` to the script's words. */
export async function addWord(dir: FileSystemDirectoryHandle, word: string, who: string, now = new Date()): Promise<Word> {
  const when = now.toISOString();
  const file: Word = { v: 1, word: word.trim(), who, when };
  await shelved.write(dir, `${when.replace(/[-:.]/g, '')}_${randomId()}.json`, file);
  await announce(dir, 'words');
  return file;
}
