// The spell check (SP-1), in a worker so a long row never holds up typing: Harper (Automattic, Apache-2.0), on this
// computer, offline. It is handed the text with what isn't words already blanked (lib/spell.ts `blank`) and answers
// with the misspelled words and up to three fixes each. Only Harper's Spelling kind: the user picked spelling only
// (2026-12-14), and `dedup: false` so a word another rule also caught ("teh", a capital) is still a misspelling.
import { Dialect, LocalLinter } from 'harper.js';
import { slimBinary } from 'harper.js/slimBinary';
import type { Ask, Miss } from './spell';

const DIALECTS: Record<string, Dialect> = { british: Dialect.British, american: Dialect.American, australian: Dialect.Australian, canadian: Dialect.Canadian };
let linter: LocalLinter | null = null;
let dialect = '';
let words = '';

onmessage = async (event: MessageEvent<Ask>) => {
  const ask = event.data;
  try {
    if (!linter || ask.dialect !== dialect) {
      linter = new LocalLinter({ binary: slimBinary, dialect: DIALECTS[ask.dialect] ?? Dialect.British });
      await linter.setup();
      [dialect, words] = [ask.dialect, ''];
    }
    const added = ask.words.join('\n');
    if (added !== words) {
      await linter.clearWords();
      await linter.importWords(ask.words);
      words = added;
    }
    const misses: Miss[] = [];
    for (const lint of await linter.lint(ask.text, { language: 'plaintext', dedup: false })) {
      if (lint.lint_kind() !== 'Spelling') continue;
      const span = lint.span();
      const word = ask.text.slice(span.start, span.end);
      if (word !== lint.get_problem_text()) continue; // not where we think it is (never seen): better no mark than a wrong one
      misses.push({ start: span.start, end: span.end, word, fixes: lint.suggestions().slice(0, 3).map((s) => s.get_replacement_text()) });
    }
    postMessage({ id: ask.id, misses });
  } catch {
    linter = null;
    postMessage({ id: ask.id, misses: null });
  }
};
