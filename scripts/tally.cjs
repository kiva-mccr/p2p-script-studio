// node scripts/tally.cjs <commit>... (the core rebuild's tally, CR-0): the app's size at each commit (src/ only, notes and tests apart): files, lines of code
// (not blank, not only a comment), and functions (declarations, arrows, methods), read with TypeScript's own parser.
// Tokens to read: an estimate at 4 characters a token (code reads a little denser than that), for the code, its
// notes beside it (src/**/*.md) and .claude/CLAUDE.md: what Claude reads to work on the app.
const REPO = require('path').resolve(__dirname, '..');
const ts = require(REPO + '/node_modules/typescript');
const { execSync } = require('child_process');
const git = (args) => execSync(`git -C ${REPO} ${args}`, { maxBuffer: 1 << 28 }).toString();

function measure(commit) {
  const files = git(`ls-tree -r --name-only ${commit} src`).split('\n').filter((f) => /\.(ts|svelte)$/.test(f) && !f.endsWith('.d.ts'));
  let lines = 0, functions = 0, ts_ = 0, svelte = 0, codeChars = 0, sensors = 0;
  const notes = git(`ls-tree -r --name-only ${commit} src .claude/CLAUDE.md`).split('\n').filter((f) => f.endsWith('.md'));
  const noteChars = notes.reduce((n, f) => n + git(`show ${commit}:${f}`).length, 0);
  for (const f of files) {
    const text = git(`show ${commit}:${f}`);
    f.endsWith('.svelte') ? svelte++ : ts_++;
    codeChars += text.length;
    // Sensors (lib/sense.ts): each place a function or action is wrapped, sensed('…') or sense('…').
    if (!f.endsWith('/sense.ts')) sensors += (text.match(/\bsensed?\('/g) ?? []).length;
    // Lines of code: not blank, not only a comment (// or a line inside /* */ or <!-- -->).
    let inBlock = false;
    for (const raw of text.split('\n')) {
      const line = raw.trim();
      if (inBlock) { if (/\*\/|-->/.test(line)) inBlock = false; continue; }
      if (!line || line.startsWith('//')) continue;
      if (/^(\/\*|<!--)/.test(line)) { if (!/\*\/|-->/.test(line)) inBlock = true; continue; }
      lines++;
    }
    // Functions: in a .svelte file, only its <script> parts and {…} expressions are code; the parser reads the scripts.
    const code = f.endsWith('.svelte') ? [...text.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n') + '\n' + [...text.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').matchAll(/\{([^{}]*=>[^{}]*)\}/g)].map((m) => `(${m[1]});`).join('\n') : text;
    const src = ts.createSourceFile(f, code, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS);
    const walk = (n) => { if (ts.isFunctionLike(n) && n.body) functions++; ts.forEachChild(n, walk); };
    walk(src);
  }
  const k = (chars) => Math.round(chars / 4 / 1000);
  return { commit: commit.slice(0, 7), files: files.length, ts: ts_, svelte, lines, functions, sensors, tokensK: { code: k(codeChars), notes: k(noteChars), all: k(codeChars + noteChars) } };
}
console.log(JSON.stringify(process.argv.slice(2).map(measure), null, 1));
