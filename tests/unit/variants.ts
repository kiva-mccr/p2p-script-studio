// Makes any number of full scripts from tests/fixtures/every-feature.md, each still using every feature, each changed
// in its own named ways (the user, 2026-12-08: all 20,000 test scripts full, "so you can debug every feature").
// The same number always gives the same script. See variants.test.ts.

export type Variant = { n: number; text: string; changes: string[] };

const EDITS = ['', ' (edit: 0:03 to 0:12.5)', ' (edit: from 0:01)', ' (edit: to 1:02.25, 4×)', ' (edit: 0.25×, muted)', ' (edit: reversed, crop 15% 9% 72% 82%)',
  ' (edit: 0:00 to 0:05, 2×, muted, reversed, flatten 10% 5% 90% 8% 95% 92% 4% 88%)', ' (edit: something new, 3×)', ' (edit: )'];
const CREDITS = ['', ' [@okafor-leaf-photo]', ' [@wiki/style-guide]', ' [@a] [@b]'];
const FILES = ['assets/leaf-closeup.jpg', 'assets/drone.mp4', 'assets/river.webm', 'assets/short.mov', 'assets/photo (1).final.jpg', 'storyboard-p4.pdf', 'assets/icon-sun.png', 'assets/deep/er/clip.MP4', 'assets/notes.docx'];
const OTHERS = ['[Chloroplast zoom](https://example.com/zoom.mp4)', 'https://example.com/a-bare-address', '[Never run](javascript:alert(1))', '[](https://example.com/unnamed)', 'Stock shot of a forest (to find)',
  'Drone shot of a river (to find: Ana, Sam)', 'Interview (to film: Ana)', 'Time-lapse (to film)', 'A note with no mark', 'Close-up (to find: sam, Sam, ,Kiva )', 'Aerial (TO FIND: Ana)', 'data:text/html,<b>x</b>'];
const TIMELINES = ['', 'collage', 'cuts at "tiny" "the sea"', 'then hold 2 s', 'then placeholder 3 s "Drone shot"', 'clip waits', 'clip stops, then hold 0.5 s', 'collage, without assets/icon-sun.png, clip waits',
  'a part nobody knows, cuts at "leaf"', 'without assets/drone.mp4, without assets/river.webm, cuts at "a" "b" "c", then placeholder 10 s "Title, with a comma"'];
const SPEAKERS = ['', 'Ana', 'Sam Okafor', 'Kiva'];
const TEXTS = ['', 'Every leaf is running a **tiny** factory [@how-leaves-make-food].', 'It is *quiet*, <u>busy</u> and ~~slow~~ fast.\n\nA second paragraph with a [link](https://example.com/leaf) and $6CO_2 + 6H_2O$ [@wiki/style-guide].',
  'Dialogue: a line that starts with a label.\nOn screen: and another.\nFiles: and another.\nTimeline: and another.\nSpeaker: and another.\n# and a heading.\n### and a smaller one.',
  'Narrator: only text here.\n- a dash line\n* a star line', 'The sea, the sea, the tiny sea [@a] [@b].', 'Ünïcödé — “quotes”, emoji 🌿 and a tab\there.', 'One.\n\n\nTwo, after two blank lines.', '<script>alert(1)</script> & <img src=x onerror=1>'];
const NOTES = ['', 'A note before the first label.', 'TODO: check timing', 'Two lines\nof note.'];
const TITLES = ['Intro', 'Inside the leaf', 'Wrap-up', 'Part 2: the "hard" bit', 'Ünïcödé'];
const FRONTS = [['status: in review', 'status: approved'], ['shape: upright\n', ''], ['preview text: dialogue, on screen', 'preview text: dialogue'], ['title: Every Feature at Once', 'title: "A quoted: title"'],
  ['authors: [Kiva, Sam, Ana]', 'authors: [Kiva]'], ['"as":"Ana"}', '"as":"Ana"},{"id":"p3","name":"Kiva","role":"","as":"Kiva"}']] as const;

function random(seed: number) {
  let s = (seed * 2654435761) % 2147483647 || 1;
  const next = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return { next, pick: <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)], chance: (p: number) => next() < p, upTo: (n: number) => Math.floor(next() * n) };
}

const fileLine = (r: ReturnType<typeof random>): string => {
  if (r.chance(0.3)) return r.pick(OTHERS) + (r.chance(0.2) ? r.pick(CREDITS) : '') + (r.chance(0.2) ? ' (timeline)' : '');
  return r.pick(FILES) + r.pick(EDITS) + r.pick(CREDITS) + (r.chance(0.3) ? ' (timeline)' : '');
};

// A row as the app writes it; `rough` writes it as a person might type it by hand (the app must still read it).
function row(r: ReturnType<typeof random>, id: string, rough: boolean): string {
  const [note, speaker, dialogue, onScreen, timeline] = [r.pick(NOTES), r.pick(SPEAKERS), r.pick(TEXTS), r.pick(TEXTS), r.pick(TIMELINES)];
  const files = Array.from({ length: r.upTo(5) }, () => fileLine(r));
  const escape = (text: string) => text.replace(/^(Speaker:|Dialogue:|On screen:|Files:|Timeline:|#)/gm, '\\$1');
  if (!rough) {
    return [`## 1 <!-- id: ${id} -->`, ...(note ? [note + '\n'] : []), ...(speaker ? [`Speaker: ${speaker}\n`] : []), `Dialogue:\n${escape(dialogue)}`.trimEnd() + '\n', `On screen:\n${escape(onScreen)}`.trimEnd() + '\n',
      ['Files:', ...files.map((f) => `- ${f}`)].join('\n'), ...(timeline ? [`\nTimeline: ${timeline}`] : [])].join('\n');
  }
  const one = (text: string) => escape(text).split('\n')[0];
  return [`##  ${r.upTo(99)}  <!--id:${id}-->`, note, speaker ? `Speaker:   ${speaker}  ` : '', `Dialogue: ${one(dialogue)}`, r.chance(0.5) ? `On screen:\n\n\n${escape(onScreen)}\n\n` : '',
    r.chance(0.7) ? ['Files:', ...files.map((f, i) => (i % 2 ? `*  ${f}` : `-   ${f}  `))].join('\n') : '', timeline ? `Timeline:\n${timeline}` : ''].filter(Boolean).join('\n');
}

// Variant `n` of `base` (the every-feature script): its rows kept (so every feature stays), in a new order, with
// values changed, rows added between them, and sometimes typed roughly or with Windows line ends.
export function variant(base: string, n: number, salt = 0): Variant {
  const r = random(n * 7 + salt * 1000003 + 1);
  const changes: string[] = [];
  const did = (what: string) => (changes.push(what), true);
  const [head, ...parts] = base.split(/^(?=## )/m);
  let front = head;
  for (const [from, to] of FRONTS) if (r.chance(0.25) && front.includes(from) && did(`front matter: "${from.trim()}" → "${to.trim()}"`)) front = front.replace(from, to);
  // Each part is a row and whatever section heading follows it; the headings stay where they are in the order.
  let rows = parts.map((part) => part.replace(/\n+$/, '\n'));
  rows = rows.map((text, i) => {
    let out = text;
    if (r.chance(0.3) && did(`row ${i + 1}: an edit put on, changed or taken off a file`)) out = out.replace(/^(- assets\/\S+\.(?:mp4|webm|mov))(?: \(edit: [^)\n]*\))?/m, (_, file: string) => file + r.pick(EDITS));
    if (r.chance(0.3) && did(`row ${i + 1}: a credit put on its first file`)) out = out.replace(/^(- assets\/[^\n[]*?)( \(timeline\))?$/m, (_, file: string, mark = '') => `${file}${r.pick(CREDITS)}${mark}`);
    if (r.chance(0.3) && did(`row ${i + 1}: a Files line added`)) out = out.replace(/^Files:$/m, `Files:\n- ${fileLine(r)}`);
    if (r.chance(0.25) && did(`row ${i + 1}: its Timeline line changed`)) out = /^Timeline: .*$/m.test(out) ? out.replace(/^Timeline: .*$/m, () => { const t = r.pick(TIMELINES); return t ? `Timeline: ${t}` : 'Timeline: collage'; }) : out;
    if (r.chance(0.25) && did(`row ${i + 1}: its speaker changed`)) out = out.replace(/^Speaker: .*$/m, `Speaker: ${r.pick(SPEAKERS) || 'Ana'}`);
    if (r.chance(0.3) && did(`row ${i + 1}: words added to its dialogue`)) out = out.replace(/^Dialogue:\n/m, `Dialogue:\n${r.pick(TEXTS.slice(1, 3))}\n\n`);
    return out;
  });
  const extra = 1 + r.upTo(4);
  for (let k = 0; k < extra; k++) {
    const rough = r.chance(0.3);
    const at = r.upTo(rows.length + 1);
    const section = r.chance(0.3) ? `\n# ${r.pick(TITLES)}\n${r.chance(0.3) ? '\nA note under it.\n' : ''}` : '';
    rows.splice(at, 0, `${row(r, `x${String(n % 1000).padStart(3, '0')}${k}`, rough)}\n${section}\n`);
    did(`a ${rough ? 'roughly typed ' : ''}row added at place ${at + 1}${section ? ', with a section after it' : ''}`);
  }
  if (r.chance(0.3) && rows.length > 2) {
    const [a, b] = [r.upTo(rows.length), r.upTo(rows.length)];
    if (a !== b && did(`rows at places ${a + 1} and ${b + 1} swapped`)) [rows[a], rows[b]] = [rows[b], rows[a]];
  }
  let text = front + rows.map((part) => part.replace(/\n*$/, '\n\n')).join('');
  text = text.replace(/\n+$/, '\n');
  if (r.chance(0.1) && did('Windows line ends')) text = text.replace(/\n/g, '\r\n');
  return { n, text, changes };
}

// Two people's later edits of a variant, for change files and merges: the same script changed again, two ways.
export const laterBy = (v: Variant, who: 1 | 2): Variant => {
  const r = random(v.n * 13 + who);
  const changes: string[] = [];
  let text = v.text.replace(/\r\n/g, '\n');
  const rows = [...text.matchAll(/^## .*<!--\s*id:\s*(\w+)\s*-->$/gm)];
  const edit = (what: string, from: RegExp | string, to: string | ((...m: string[]) => string)) => { const next = text.replace(from, to as string); if (next !== text) changes.push(what); text = next; };
  if (r.chance(0.7)) edit('the first dialogue reworded', /^Dialogue:\n(.+)$/m, (_, line: string) => `Dialogue:\n${who === 1 ? 'Mine: ' : 'Theirs: '}${line}`);
  if (r.chance(0.5)) edit('an On screen reworded', /^On screen:\n(.+)$/m, (_, line: string) => `On screen:\n${line} (${who})`);
  if (r.chance(0.4)) edit('a file added to a row', /^Files:$/m, `Files:\n- assets/added-by-${who}.png`);
  if (r.chance(0.3)) edit('a Timeline line changed', /^Timeline: .*$/m, `Timeline: then hold ${who} s`);
  if (r.chance(0.3)) edit('a speaker changed', /^Speaker: .*$/m, `Speaker: ${who === 1 ? 'Kiva' : 'Sam Okafor'}`);
  if (r.chance(0.3)) edit('the status changed', /^status: .*$/m, `status: ${who === 1 ? 'approved' : 'draft'}`);
  if (r.chance(0.25) && rows.length > 3) { const id = r.pick(rows)[1]; edit(`row ${id} deleted`, new RegExp(`^## .*<!--\\s*id:\\s*${id}\\s*-->$[^]*?(?=^#{1,2} |(?![^]))`, 'm'), ''); }
  if (r.chance(0.3)) { text += `\n## 99 <!-- id: new0${who} -->\nDialogue:\nA row added by ${who}.\n\nOn screen:\n\nFiles:\n`; changes.push('a row added at the end'); }
  if (r.chance(0.2)) edit('a section renamed', /^# (.+)$/m, (_, title: string) => `# ${title} (${who})`);
  return { n: v.n, text, changes };
};

// A short mark of any value (12 bits, two letters): 20,000 scripts × 10 features stay a small file.
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function mark(value: unknown): string {
  // Keys in a fixed order: the same value marks the same however its object was put together.
  const text = JSON.stringify(value, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v)) ?? '';
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return LETTERS[(h >>> 6) & 63] + LETTERS[h & 63];
}
