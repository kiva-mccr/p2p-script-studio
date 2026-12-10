// The script as Final Draft (EX-4): the .fdx XML that Final Draft, Fade In, WriterDuet and Highland open.
// Laid out as Fountain is (EX-3): sections become scene headings, each row's On screen is action and its Dialogue
// is spoken by its speaker (#221), or NARRATOR. The row number, its note and its files go in a General paragraph above the row, since
// Final Draft's own notes are pinned to character positions and easy to get wrong.
import { oneLine, screenplay, wordsOut, type Screenplay } from './exported';
import { creditLine, SCREENPLAY, speakerName } from './fountain';
import type { Credit } from './people';
import { frontList, type Script } from './script';
import { escapeHtml } from './escape';
import { sensed } from './sense';

// `stand`: the version and status ("ap1 · Approved"). `date`: "Nov 10, 2026". Both go on the title page.
// `how`: the export screen's settings (EX-9). With `scenes` off a section is a General paragraph.
// `credits` (AP-31) go on the title page, "Credits" and then one "Name, blurb" a line.
function toFdxNow(script: Script, title: string, stand: string, date: string, how: Screenplay = SCREENPLAY, credits: Credit[] = []): string {
  const body: string[] = [];
  if (script.intro.trim()) body.push(...paragraphs('Action', script.intro));
  for (const s of screenplay(script, how)) {
    if ('section' in s) {
      body.push(how.scenes ? paragraph('Scene Heading', runs(oneLine(s.section.title).toUpperCase())) : paragraph('General', runs(oneLine(s.section.title))));
      continue;
    }
    const about = [s.n && `Row ${s.n}`, s.note && oneLine(s.note), s.files.length && `Files: ${s.files.map(oneLine).join(', ')}`];
    if (about.some(Boolean)) body.push(paragraph('General', runs(about.filter(Boolean).join(' · '))));
    if (s.action) body.push(...paragraphs('Action', s.action));
    if (s.dialogue) body.push(paragraph('Character', runs(speakerName(s.speaker))), ...paragraphs('Dialogue', s.dialogue));
  }
  const authors = frontList(script.front, 'authors');
  const front = [title.trim() && oneLine(title), authors.length && 'Written by', authors.length && authors.join(', '),
    ...(credits.length ? ['', 'Credits', ...credits.map(creditLine)] : []), '', `${stand} · ${date}`];
  const titlePage = front.map((line) => `<Paragraph Alignment="Center" Type="General">${runs(line || '')}</Paragraph>`);
  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="no" ?>',
    '<FinalDraft DocumentType="Script" Template="No" Version="5">',
    '<Content>', ...body, '</Content>',
    '<TitlePage><Content>', ...titlePage, '</Content></TitlePage>',
    '</FinalDraft>', '',
  ].join('\n');
}
export const toFdx = sensed('build: fdx', toFdxNow);

// One paragraph per line of text; blank lines are dropped (Final Draft spaces paragraphs itself).
function paragraphs(type: string, text: string): string[] {
  return text.trim().split('\n').filter((line) => line.trim()).map((line) => paragraph(type, runs(line.trim())));
}

function paragraph(type: string, inner: string): string {
  return `<Paragraph Type="${type}">${inner}</Paragraph>`;
}

// The app's marks as Final Draft's styled runs: **bold**, *italic*, <u>underline</u>. Strike becomes plain text,
// a link "words (address)", and $tex$ its TeX.
export function runs(text: string): string {
  const plain = wordsOut(text);
  const style = { Bold: false, Italic: false, Underline: false };
  const out: string[] = [];
  for (const part of plain.split(/(\*\*|\*|<u>|<\/u>)/)) {
    if (part === '**') style.Bold = !style.Bold;
    else if (part === '*') style.Italic = !style.Italic;
    else if (part === '<u>' || part === '</u>') style.Underline = part === '<u>';
    else if (part) {
      const on = Object.entries(style).filter(([, v]) => v).map(([k]) => k).join('+');
      out.push(`<Text${on ? ` Style="${on}"` : ''}>${escapeHtml(part)}</Text>`);
    }
  }
  return out.join('') || '<Text></Text>';
}

