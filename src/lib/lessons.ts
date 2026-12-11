// A comment saved as a lesson (WL-1, docs/wiki.md#lessons): one wiki page per lesson in `wiki/Lessons/`, the lesson
// line as its title, the row as it was, the comment, its replies and how it ended; the same facts as one-line front
// matter, so a program (later, an assistant giving feedback, WL-2) can read them back without reading the prose.

import type { Thread } from './comments';
import { keyFor } from './cite';
import { listing, readFile } from './read';
import { subpath } from './dirs';
import { frontOf, frontValue } from './script';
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
    return { word: 'resolved', said: `Resolved when ${how}${on}.` };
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

/** Every saved lesson, by the comment it came from: its page's path ("Lessons/one-idea-per-row"). */
export async function savedLessons(root: FileSystemDirectoryHandle): Promise<Map<string, string>> {
  const dir = await lessonsDir(root);
  const saved = new Map<string, string>();
  if (!dir) return saved;
  await Promise.all((await listing(dir)).map(async (e) => {
    if (e.kind !== 'file' || !e.name.endsWith('.md') || e.name.startsWith('.')) return;
    try {
      // Only the head: the front matter is at the top (a cut-off last line is never read, `frontOf`).
      const id = commentOf(await (await readFile(dir, e.name)).slice(0, 4096).text());
      if (id) saved.set(id, `${LESSONS}/${e.name.slice(0, -3)}`);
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
