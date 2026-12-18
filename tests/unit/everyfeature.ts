// Everything the app reads out of tests/fixtures/every-feature.md, feature by feature, as plain data. The golden
// copy (every-feature.json) was made with the code as it stood before the core rebuild (2026-12-08, commit b5b5fc5),
// so every stage of the rebuild is held to what the app did before it. See everyfeature.test.ts.
import type * as Script from '../../src/lib/script';
import type * as Clip from '../../src/lib/clipedit';
import type * as Finders from '../../src/lib/finders';
import type * as Cite from '../../src/lib/cite';
import type * as Timeline from '../../src/lib/timeline';
import type * as People from '../../src/lib/people';
import type * as Caption from '../../src/lib/caption';
import type * as Changes from '../../src/lib/changes';
import type * as Merge from '../../src/lib/merge';
import type * as Format from '../../src/lib/format';
import type * as Layers from '../../src/lib/layers';

export type Lib = { script: typeof Script; clip: typeof Clip; finders: typeof Finders; cite: typeof Cite; timeline: typeof Timeline; people: typeof People; caption: typeof Caption; changes: typeof Changes; merge: typeof Merge; format: typeof Format; layers: typeof Layers };

// The same script after an afternoon's work by two people, to compare, save as a change and merge.
const mine = (text: string) => text
  .replace('Every leaf is running', 'Each leaf is running')
  .replace('Speaker: Ana\n', 'Speaker: Sam Okafor\n')
  .replace('- assets/icon-sun.png\n', '- assets/icon-sun.png [@sun-icon]\n- assets/new-photo.jpg\n')
  .replace('Timeline: clip waits', 'Timeline: clip stops')
  .replace('status: in review', 'status: approved')
  .replace('## 4 <!-- id: aa004 -->\nDialogue:\n', '## 4 <!-- id: aa004 -->\nDialogue:\nNow with words.\n');
const theirs = (text: string) => text
  .replace('Slow push-in on a sunlit leaf', 'A slow push-in on a leaf in the sun')
  .replace('Every leaf is running', 'Every single leaf is running')
  .replace('(edit: to 0:08, repeats)', '(edit: to 0:09, muted)')
  .replace(/## 5 <!-- id: aa005 -->[^]*?(?=# Wrap-up)/, '') // row 5 deleted
  .replace('# Wrap-up', '# The end')
  .replace('title: Every Feature at Once', 'title: Every Feature, Twice')
  .replace(/## 3 <!-- id: aa003 -->[^]*?(?=## 4 )/, (row3) => row3.replace('(to find: Ana, Sam)', '(to find: Sam)')) + '\n## 7 <!-- id: aa007 -->\nDialogue:\nA row added at the end.\n\nOn screen:\n\nFiles:\n';

export function readAll(lib: Lib, text: string, mineText = mine(text), theirsText = theirs(text)) {
  const { script, clip, finders, cite, timeline, people, caption, changes, merge, format, layers } = lib;
  const parsed = script.parseScript(text);
  const rows = script.rows(parsed);
  const noMore = (value: unknown) => JSON.parse(JSON.stringify(value, (key, v) => (key === 'more' && v === '' ? undefined : v)));
  const merged = merge.merge(text, mineText, theirsText);
  const [myChange, theirChange] = [changes.diff(text, mineText), changes.diff(text, theirsText)];
  return noMore({
    'the script as read': parsed,
    'the script written back': script.writeScript(script.parseScript(text)),
    'front matter': {
      title: script.frontValue(parsed.front, 'title'), status: script.frontValue(parsed.front, 'status'), authors: script.frontList(parsed.front, 'authors'),
      credits: people.readCredits(parsed.front), speakers: people.speakers(parsed.front), shape: timeline.shapeOf(parsed.front), 'silent rows': timeline.stillOf(parsed.front), 'preview text': caption.captionOf(parsed.front), layers: layers.readLayers(parsed.front),
      'unknown key': script.frontValue(parsed.front, 'a key the app does not know'),
    },
    'each Files line': Object.fromEntries(rows.flatMap((row, r) => row.files.map((line, i) => [`row ${r + 1}, line ${i + 1}: ${line}`, {
      reads: script.readFileRef(line), 'timeline only': script.timelineOnly(line), 'marked timeline only': script.markTimelineOnly(line),
      edit: clip.readEdit(line), 'edit as text': clip.readEdit(line) ? clip.editText(clip.readEdit(line)!) : '',
      'with a new edit': clip.withEdit(line, { ...clip.NO_EDIT, from: 1, to: 2.5, speed: 1.5 }), 'with no edit': clip.withEdit(line, null),
      'edit found by its path': clip.editIn(row.files, script.readFileRef(line).target),
      credit: cite.citedIn(line), finders: finders.finders(line), 'without finders': finders.bare(line), 'with finders': finders.withFinders(line, ['Kiva', 'Ana']),
      'added again to its row': script.withLine(row.files, line).length,
    }]))),
    'each row for the timeline': Object.fromEntries(rows.map((row, r) => [`row ${r + 1}`, {
      choices: timeline.readChoices(row.timeline), 'choices written back': timeline.writeChoices(timeline.readChoices(row.timeline)),
      pictures: timeline.pictureFiles(row), picked: timeline.picks(row), 'cites something': cite.rowCites(row),
      'dialogue words': timeline.dialogueWords(row.dialogue), 'dialogue without marks': format.clearMarks(row.dialogue), 'on screen as shown': caption.partsText(caption.onScreenShown(row.onScreen)),
    }])),
    'citations in order': cite.citeOrder(parsed),
    'a change file (mine)': myChange,
    'a change file (theirs)': theirChange,
    'theirs folded into mine': theirChange ? changes.fold(theirChange, mineText).text({}) : mineText,
    'a merge of both': { clashes: merged.clashes, 'only mine': merged.onlyMine, 'only theirs': merged.onlyTheirs, 'taking mine': merged.text({}), 'taking theirs': merged.text(Object.fromEntries(merged.clashes.map((c) => [c.key, 'theirs' as const]))) },
  });
}
