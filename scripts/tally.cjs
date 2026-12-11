// node scripts/tally.cjs <commit>... (the core rebuild's tally, CR-0): the app's size at each commit (src/ only, notes and tests apart): files, lines of code
// (not blank, not only a comment), and functions (declarations, arrows, methods), read with TypeScript's own parser.
// Tokens to read: an estimate at 4 characters a token (code reads a little denser than that), for the code, its
// notes beside it (src/**/*.md) and .claude/CLAUDE.md: what Claude reads to work on the app.
// node scripts/tally.cjs --header | --row <commit> "<its message>": tally.csv's lines (the roadmap's charts, Speed's save job).
const REPO = require('path').resolve(__dirname, '..');
const { execFileSync } = require('child_process');
// No shell: git gets its arguments as a list, run in the repo.
const git = (...args) => execFileSync('git', args, { cwd: REPO, maxBuffer: 1 << 28 }).toString();

// A .svelte file's code for counting (not a sanitizer): its <script> parts, and the {… => …} expressions of the rest
// with <script> and <style> parts cut out. Split with indexOf, as the tags in this repo's own files are plain.
function cut(text, tag) {
  const kept = [], inside = [];
  let at = 0;
  for (;;) {
    const open = text.indexOf(`<${tag}`, at);
    if (open < 0) break;
    const body = text.indexOf('>', open) + 1;
    const close = text.indexOf(`</${tag}>`, body);
    if (body <= 0 || close < 0) break;
    kept.push(text.slice(at, open));
    inside.push(text.slice(body, close));
    at = close + tag.length + 3;
  }
  kept.push(text.slice(at));
  return { outside: kept.join(''), inside };
}
function svelteCode(text) {
  const script = cut(text, 'script');
  const markup = cut(script.outside, 'style').outside;
  const exprs = [...markup.matchAll(/\{([^{}]*=>[^{}]*)\}/g)].map((m) => `(${m[1]});`);
  return script.inside.join('\n') + '\n' + exprs.join('\n');
}

function measure(commit) {
  // Loaded here, not at the top: Speed's save job prints --header with no node_modules.
  const ts = require(REPO + '/node_modules/typescript');
  const files = git('ls-tree', '-r', '--name-only', commit, 'src').split('\n').filter((f) => /\.(ts|svelte)$/.test(f) && !f.endsWith('.d.ts'));
  let lines = 0, functions = 0, ts_ = 0, svelte = 0, codeChars = 0, sensors = 0;
  const notes = git('ls-tree', '-r', '--name-only', commit, 'src', '.claude/CLAUDE.md').split('\n').filter((f) => f.endsWith('.md'));
  const noteChars = notes.reduce((n, f) => n + git('show', `${commit}:${f}`).length, 0);
  for (const f of files) {
    const text = git('show', `${commit}:${f}`);
    f.endsWith('.svelte') ? svelte++ : ts_++;
    codeChars += text.length;
    // Sensors (lib/sense.ts): each place a function or action is wrapped, sensed('…') or sense('…'); each screen, tab,
    // panel or window that times its opening, opens(…) or shows(…) (lib/opening.svelte.ts); each read or listing timed
    // in lib/read.ts, timed(…).
    if (!f.endsWith('/sense.ts') && !f.endsWith('/opening.svelte.ts')) sensors += (text.match(/\b(sensed?\('|opens\(|shows\(|timed\(')/g) ?? []).length;
    // Lines of code: not blank, not only a comment (// or a line inside /* */ or <!-- -->).
    let inBlock = false;
    for (const raw of text.split('\n')) {
      const line = raw.trim();
      const ends = line.includes('*/') || line.includes('-->');
      if (inBlock) { if (ends) inBlock = false; continue; }
      if (!line || line.startsWith('//')) continue;
      if (line.startsWith('/*') || line.startsWith('<!--')) { if (!ends) inBlock = true; continue; }
      lines++;
    }
    // Functions: in a .svelte file, only its <script> parts and {…} expressions are code; the parser reads the scripts.
    const code = f.endsWith('.svelte') ? svelteCode(text) : text;
    const src = ts.createSourceFile(f, code, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS);
    const walk = (n) => { if (ts.isFunctionLike(n) && n.body) functions++; ts.forEachChild(n, walk); };
    walk(src);
  }
  const k = (chars) => Math.round(chars / 4 / 1000);
  return { commit: commit.slice(0, 7), files: files.length, ts: ts_, svelte, lines, functions, sensors, tokensK: { code: k(codeChars), notes: k(noteChars), all: k(codeChars + noteChars) } };
}
// tally.csv on the speed-readings branch (the roadmap's charts): its first line, then one line a merge to main, from the
// merge's measure and its commit message. The title is last and quoted, as a PR title can hold commas.
const HEADER = 'date,commit,pr,files,lines,functions,tokens_k,sensors,title';
function csvRow(m, message, date = new Date().toISOString().slice(0, 10)) {
  const first = message.split('\n')[0];
  const pr = first.match(/\(#(\d+)\)\s*$/)?.[1] ?? '';
  const title = first.replace(/\s*\(#\d+\)\s*$/, '');
  return [date, m.commit, pr, m.files, m.lines, m.functions, m.tokensK.all, m.sensors, `"${title.replace(/"/g, '""')}"`].join(',');
}
module.exports = { HEADER, csvRow };

if (require.main === module) {
  const [what, ...args] = process.argv.slice(2);
  if (what === '--header') console.log(HEADER);
  else if (what === '--row') console.log(csvRow(measure(args[0]), args[1] ?? ''));
  else console.log(JSON.stringify(process.argv.slice(2).map(measure), null, 1));
}
