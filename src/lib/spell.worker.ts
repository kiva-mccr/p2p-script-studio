// The spell check (SP-1), in a worker so a long row never holds up typing: Harper (Automattic, Apache-2.0), on this
// computer, offline. It is handed the text with what isn't words already blanked (lib/spell.ts `blank`) and answers
// with the misspelled words and up to three fixes each. Only Harper's Spelling kind: the user picked spelling only
// (2026-12-14), and `dedup: false` so a word another rule also caught ("teh", a capital) is still a misspelling.
import { Dialect, LocalLinter } from 'harper.js';
import { slimBinary } from 'harper.js/slimBinary';
import type { Answer, Ask, Miss } from './spell';

const DIALECTS: Record<string, Dialect> = { british: Dialect.British, american: Dialect.American, australian: Dialect.Australian, canadian: Dialect.Canadian };
let linter: LocalLinter | null = null;
let dialect = '';
let words = '';

// Harper, made (its costliest step) for the asked dialect, with the script's words in it.
async function ready(ask: Ask): Promise<LocalLinter> {
  if (!linter || ask.dialect !== dialect) {
    const made = new LocalLinter({ binary: slimBinary, dialect: DIALECTS[ask.dialect] ?? Dialect.British });
    await made.setup();
    [linter, dialect, words] = [made, ask.dialect, ''];
  }
  const added = ask.words.join('\n');
  if (added !== words) {
    await linter.clearWords();
    await linter.importWords(ask.words);
    words = added;
  }
  return linter;
}

async function answer(ask: Ask): Promise<Answer> {
  let harper: LocalLinter;
  try {
    harper = await ready(ask);
  } catch {
    linter = null;
    return { id: ask.id, misses: null, broken: true }; // Harper can't run here: the browser's own check stays
  }
  try {
    const misses: Miss[] = [];
    for (const lint of await harper.lint(ask.text, { language: 'plaintext', dedup: false })) {
      if (lint.lint_kind() !== 'Spelling') continue;
      const span = lint.span();
      const word = ask.text.slice(span.start, span.end);
      if (word !== lint.get_problem_text()) continue; // not where we think it is: better no mark than a wrong one
      misses.push({ start: span.start, end: span.end, word, fixes: lint.suggestions().slice(0, 3).map((s) => s.get_replacement_text()) });
    }
    // In order and never overlapping: the field draws them one after another (TextField's `pieces`).
    misses.sort((a, b) => a.start - b.start);
    return { id: ask.id, misses: misses.filter((m, i) => i === 0 || m.start >= misses[i - 1].end) };
  } catch {
    return { id: ask.id, misses: null }; // this text only; the next ask tries again
  }
}

// One ask at a time, in order: an ask that comes while Harper is still being made waits for it, never makes another.
let queue = Promise.resolve();
// Only asks: in the sealed app the page hands every worker it starts the speech runtime (lib/sealedruntime.ts), which
// read as an ask once broke the check for good.
onmessage = (event: MessageEvent<Ask>) => {
  const ask = event.data;
  if (typeof ask?.id !== 'number' || typeof ask.text !== 'string' || !Array.isArray(ask.words)) return;
  queue = queue.then(async () => postMessage(await answer(ask)));
};
