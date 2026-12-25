// A comment saved as a lesson (WL-1, docs/wiki.md#lessons): one wiki page per lesson in `wiki/Lessons/`, the lesson
// line as its title, the row as it was, the comment, its replies and how it ended; the same facts as one-line front
// matter, so a program (later, an assistant giving feedback, WL-2) can read them back without reading the prose.

import type { Thread } from './comments';
import { keyFor } from './cite';
import { listing, readFile } from './read';
import { subpath } from './dirs';
import { frontOf, frontValue, setFrontValue } from './script';
import { writeFile } from './files';
import { shown } from './shown';
import type { Row } from './script';

const LESSONS = 'Lessons'; // the folder in wiki/, and how a page's path starts ("Lessons/one-idea-per-row")
const WIKI = 'wiki'; // as lib/wiki.ts
const FIELD_NAMES = { dialogue: 'Dialogue', on_screen: 'On screen', files: 'Images & files' } as const;

export type Lesson = {
  lesson: string; // the one line typed when saving: the page's title
  script: string; // the script's title
  row: Row | null; // the row as it is now; null when it was deleted
  n: number; // its number as Write shows it (0: deleted)
  t: Thread;
  saver: string;
  when: Date;
};

const line = (s: string) => s.replace(/\s*\n\s*/g, ' ').trim();
// The day in this computer's time zone (an evening save west of UTC is still today).
const day = (d: Date | string) => {
  const at = new Date(d);
  return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;
};

/** How the thread ended, as one word for the front matter and a sentence for the page. */
export function outcome(t: Thread): { word: string; said: string } {
  const by = t.by ?? '';
  const on = t.done ? `, ${day(t.done)}` : '';
  if (t.decision) return { word: t.decision, said: `${t.decision === 'accepted' ? 'Accepted' : 'Rejected'} by ${by}${on}.` };
  if (t.resolved && t.gone) {
    const how = t.gone.why === 'deleted' ? `${by} deleted the row` : 'the words were replaced';
    const change = t.gone.why === 'replaced' && t.gone.was ? `: “${line(t.gone.was)}” → “${line(t.gone.now ?? '')}”` : '';
    return { word: 'resolved', said: `Resolved when ${how}${on}${change}.` };
  }
  if (t.resolved) return { word: 'resolved', said: `Resolved by ${by}${on}.` };
  if (t.held) return { word: 'on hold', said: `On hold (put on hold by ${line(t.held.who)}) when it was saved.` };
  return { word: 'open', said: 'Still open when it was saved.' };
}

/** The lesson's page, as written to `wiki/Lessons/<name>.md`. */
export function lessonPage(x: Lesson): string {
  const c = x.t.comment;
  const field = FIELD_NAMES[c.field ?? 'dialogue'];
  const ended = outcome(x.t);
  const suggestion = c.kind === 'suggestion';
  const front = [
    `lesson: ${line(x.lesson)}`,
    `comment: ${c.id}`,
    `kind: ${c.kind}`,
    `script: ${line(x.script)}`,
    `row: ${x.n || 'deleted'}`,
    `field: ${c.on === 'timeline' ? 'timeline' : field}`,
    `from: ${line(c.who)}`,
    `outcome: ${ended.word}`,
    ...(x.t.by ? [`decided-by: ${line(x.t.by)}`] : []),
    ...(x.t.done ? [`decided: ${day(x.t.done)}`] : []),
    `saved-by: ${line(x.saver)}`,
    `saved: ${day(x.when)}`,
  ];
  const out = ['---', ...front, '---', '', `# ${line(x.lesson)}`, '', '## The row', ''];
  out.push(`From **${line(x.script)}**, ${x.n ? `row ${x.n}` : 'a row since deleted'}.`, '');
  if (x.row) {
    // As shown (CR-2, lib/shown.md): citations out, formatting kept.
    const s = shown(x.row);
    const fields = [['Speaker', x.row.speaker], ['Dialogue', s.saidMarked], ['On screen', s.seenMarked], ['Images & files', s.files.map((f) => f.ref.label || f.ref.target).join(', ')]];
    for (const [name, text] of fields) if (line(text)) out.push(`- **${name}:** ${line(text)}`);
  } else if (x.t.gone?.was) out.push(`- **As it was:** ${line(x.t.gone.was)}`);
  out.push('', '## The comment', '');
  if (suggestion) out.push(`**${c.who}** suggested replacing “${line(c.quote ?? '')}” with “${line(c.replace ?? '')}” (${field}).`);
  else if (c.on === 'timeline') out.push(`**${c.who}** commented on the row's timeline:`);
  else out.push(c.quote ? `**${c.who}** commented on “${line(c.quote)}” (${field}):` : `**${c.who}** commented (${field}):`);
  if (c.text) out.push('', `> ${c.text.trim().replace(/\n/g, '\n> ')}`);
  if (c.files?.length) out.push('', `Files: ${c.files.map((f) => f.name).join(', ')}`);
  const replies = x.t.replies.filter((r) => !r.deleted);
  if (replies.length) {
    out.push('', '## Replies', '');
    for (const r of replies) out.push(`- **${r.who}:** ${line(r.text ?? '')}${r.files?.length ? ` (files: ${r.files.map((f) => f.name).join(', ')})` : ''}`);
  }
  out.push('', '## How it ended', '', ended.said, '');
  return out.join('\n');
}

/** The comment a lesson page was saved from ('' for any other page). */
export const commentOf = (text: string): string => frontValue(frontOf(text.replace(/\r\n?/g, '\n')), 'comment');

async function lessonsDir(root: FileSystemDirectoryHandle, create = false): Promise<FileSystemDirectoryHandle | null> {
  try {
    return await subpath(root, [WIKI, LESSONS], create);
  } catch {
    return null;
  }
}

// A lesson saved before its comment ended (CM-6): its front matter's outcome, which `ended` fills in later.
const STILL = ['open', 'on hold'];

/** A lesson page with "How it ended" filled in, once the thread it was saved from has ended (CM-6, the user's pick A):
 *  the front matter's outcome, who and when, and the section's words. Null when there is nothing to fill in: the
 *  page already says how it ended, or the thread is still open. Anything else on the page, edits too, is kept. */
export function ended(page: string, t: Thread): string | null {
  const text = page.replace(/\r\n?/g, '\n');
  const front = frontOf(text);
  const now = outcome(t);
  if (front === null || !STILL.includes(frontValue(front, 'outcome')) || STILL.includes(now.word)) return null;
  let next = setFrontValue(front, 'outcome', now.word);
  if (t.by) next = setFrontValue(next, 'decided-by', line(t.by));
  if (t.done) next = setFrontValue(next, 'decided', day(t.done));
  const body = text.slice(text.indexOf('\n---', 4) + 4);
  const at = body.indexOf('\n## How it ended\n');
  const after = at < 0 ? -1 : body.indexOf('\n## ', at + 1);
  const section = `\n## How it ended\n\n${now.said}\n`;
  const kept = at < 0 ? `${body.trimEnd()}\n${section}` : `${body.slice(0, at)}${section}${after < 0 ? '' : body.slice(after)}`;
  return `---\n${next}\n---${kept}`;
}

/** Fills in "How it ended" on a saved lesson's page (`ended`); false when there was nothing to write. */
export async function endLesson(root: FileSystemDirectoryHandle, path: string, t: Thread): Promise<boolean> {
  const dir = await lessonsDir(root);
  const name = `${path.slice(LESSONS.length + 1)}.md`;
  if (!dir || !path.startsWith(`${LESSONS}/`)) return false;
  const next = ended(await (await readFile(dir, name)).text(), t);
  if (next === null) return false;
  await writeFile(dir, name, next);
  return true;
}

/** Every saved lesson, by the comment it came from: its page's path ("Lessons/one-idea-per-row"). `open` gets the
 *  comments whose lesson still says it was open or on hold (CM-6); `heads` each page's start by its path, for the
 *  pre-screen (WL-2a, lib/prescreen.ts), so the folder is read once for both. */
export async function savedLessons(root: FileSystemDirectoryHandle, open?: Set<string>, heads?: Map<string, string>): Promise<Map<string, string>> {
  const dir = await lessonsDir(root);
  const saved = new Map<string, string>();
  if (!dir) return saved;
  await Promise.all((await listing(dir)).map(async (e) => {
    if (e.kind !== 'file' || !e.name.endsWith('.md') || e.name.startsWith('.')) return;
    try {
      // Only the head: the front matter is at the top (a cut-off last line is never read, `frontOf`).
      const head = (await (await readFile(dir, e.name)).slice(0, 4096).text()).replace(/\r\n?/g, '\n');
      const id = commentOf(head);
      if (id) saved.set(id, `${LESSONS}/${e.name.slice(0, -3)}`);
      if (id) heads?.set(`${LESSONS}/${e.name.slice(0, -3)}`, head);
      if (id && STILL.includes(frontValue(frontOf(head), 'outcome'))) open?.add(id);
    } catch {
      // still being brought in by the shared folder: read next time
    }
  }));
  return saved;
}

/** Writes the lesson as a new page, never over another, and gives its path. */
export async function saveLesson(root: FileSystemDirectoryHandle, x: Lesson): Promise<string> {
  const dir = (await lessonsDir(root, true))!;
  const taken = new Set((await listing(dir)).map((e) => e.name.replace(/\.md$/, '').toLowerCase()));
  const name = keyFor(x.lesson, taken, 'lesson');
  await writeFile(dir, `${name}.md`, lessonPage(x));
  return `${LESSONS}/${name}`;
}
