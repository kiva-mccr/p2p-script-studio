// The script as Fountain (EX-3, mock-up 11), the plain-text screenplay format Trelby, Highland and Fade In open.
// By default sections become scene headings; each row's On screen is an action line and its Dialogue is spoken by its
// speaker (#221), or by NARRATOR (the export screen's name) when it has none.
// Files and row numbers are kept as [[notes]], which those apps keep but don't print.
import { oneLine, screenplay, wordsOut, type Screenplay } from './exported';
import type { Credit } from './people';
import { frontList, type Script } from './script';
import { sensed } from './sense';

const SPEAKER = 'NARRATOR';

// The export screen's settings (EX-9, board 27), shared with Final Draft: who speaks the dialogue, sections as scene
// headings (or Fountain sections, which apps hide when printing), and row numbers and files kept as notes.
export const SCREENPLAY: Screenplay = { speaker: SPEAKER, scenes: true, numbers: true, files: true };

// The speaker as a screenplay writes it: one line, in capitals (Fountain reads a name in capitals as a speaker).
export function speakerName(name: string): string {
  return oneLine(name).toUpperCase() || SPEAKER;
}

// `stand`: the version and status for the title page, as print shows them ("ap1 · Approved"). `date`: "Nov 10, 2026".
// `credits` (AP-31) go on the title page as an indented "Credits:" list, one "Name, blurb" a line.
// The file in pieces, joined to make it: the title page (and intro) first, then one piece for each of
// `screenplay(script, how)`'s scenes, in order, '' where a scene writes nothing. The export screen marks where each
// piece starts so its two previews can scroll together, row by row.
function piecesNow(script: Script, title: string, stand: string, date: string, how: Screenplay = SCREENPLAY, credits: Credit[] = []): string[] {
  const out: string[] = [`Title: ${oneLine(title)}`];
  const authors = frontList(script.front, 'authors');
  if (authors.length) out.push('Credit: Written by', `Author: ${authors.join(', ')}`);
  if (credits.length) out.push('Credits:', ...credits.map((c) => `    ${creditLine(c)}`));
  out.push(`Draft date: ${stand} · ${date}`, '');
  if (script.intro.trim()) out.push(action(script.intro), '');
  const pieces = [lines(out)];
  for (const s of screenplay(script, how)) {
    if ('section' in s) {
      pieces.push(lines([how.scenes ? `.${oneLine(s.section.title).toUpperCase()}` : `# ${oneLine(s.section.title)}`, '']));
      continue;
    }
    const piece: string[] = [];
    const head = [s.n && `[[Row ${s.n}]]`, s.note && `[[${oneLine(s.note)}]]`, s.action && action(s.action)];
    const said = [head.filter(Boolean).join(' '), s.files.length && `[[Files: ${s.files.map(oneLine).join(', ')}]]`];
    if (said.some(Boolean)) piece.push(said.filter(Boolean).join('\n'), '');
    if (s.dialogue) piece.push(speakerName(s.speaker), dialogue(s.dialogue), '');
    pieces.push(lines(piece));
  }
  // The file ends with one line break: the blank lines after the last piece that wrote something go.
  let last = pieces.length - 1;
  while (last > 0 && !pieces[last]) last--;
  pieces[last] = pieces[last].replace(/\n+$/, '\n');
  return pieces;
}

// Lines as text, each ending with its line break.
function lines(list: string[]): string {
  return list.map((line) => `${line}\n`).join('');
}

export const fountainPieces = sensed('build: fountain', piecesNow);

/** The whole .fountain file. */
export function toFountain(...args: Parameters<typeof piecesNow>): string {
  return fountainPieces(...args).join('');
}

// The app's marks as Fountain's: bold and italic are the same, underline is _x_; the rest become plain text.
export function marks(text: string): string {
  return wordsOut(text).replace(/<u>(.+?)<\/u>/gs, '_$1_');
}

// Action lines that Fountain would read as something else (a scene heading, a speaker in capitals, a transition,
// a section or note mark) get "!", which forces them to be action.
function action(text: string): string {
  return marks(text.trim())
    .split('\n')
    .map((line) => (forcedAction(line) ? `!${line}` : line))
    .join('\n');
}

function forcedAction(line: string): boolean {
  const t = line.trim();
  if (!t) return false;
  if (/^(INT|EXT|EST|INT\.?\/EXT|I\/E)[ .]/i.test(t)) return true;
  if (/^[.>!@#=~]/.test(t) || /TO:$/.test(t)) return true;
  return /[A-Z]/.test(t) && t === t.toUpperCase(); // all capitals reads as a speaker's name
}

// A blank line would end the dialogue: a line of two spaces keeps the paragraphs together.
function dialogue(text: string): string {
  return marks(text.trim())
    .split('\n')
    .map((line) => (line.trim() ? line : '  '))
    .join('\n');
}

// "Sam, Narrator", or just the name when there is no blurb.
export function creditLine(credit: Credit): string {
  return [oneLine(credit.name), oneLine(credit.role)].filter(Boolean).join(', ');
}
