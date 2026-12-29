<script lang="ts">
  import Icon from './Icon.svelte';
  import IcArrowDown from '@lucide/svelte/icons/arrow-down';
  import IcArrowUp from '@lucide/svelte/icons/arrow-up';
  import IcX from '@lucide/svelte/icons/x';
  import { helpers } from '../lib/helpers.svelte';
  import { lift, moved, slotTo } from '../lib/lift.svelte';
  import { keys } from '../lib/keys';
  import { shows } from '../lib/opening.svelte';
  import { sense, sensed } from '../lib/sense';
  import { floor } from '../lib/floor';
  import { reveal } from '../lib/reveal';
  import { problem } from '../lib/problems';
  import { tick, untrack } from 'svelte';
  import { shortcuts, type Action } from '../lib/shortcuts.svelte';
  import { dialogueWords, rowWords, sectionWords, speaking } from '../lib/readtime.svelte';
  import { clock } from '../lib/time';
  import { emptyRow, rows, type Block, type Script } from '../lib/script';
  import type { Offer } from '../lib/undo.svelte';
  import type { Board } from './Export.svelte';
  import type { Act, Place } from '../lib/steps';
  import { bring } from '../lib/followrow';
  import { plain } from '../lib/format';
  import { QuoteMarks, quotesOf } from '../lib/quotemarks';
  import { markName } from '../lib/markcolours';
  import { cardIn, noteMarks, wordsIn } from '../lib/notemarks.svelte';
  import { who } from '../lib/who.svelte';
  import { SpokenMark } from '../lib/spoken';
  import type { Marks } from '../lib/visit';
  import type { Words } from '../lib/started';
  import type { Seek } from '../lib/route';
  import type { Field, Flag, Thread } from '../lib/comments';
  import type { Player } from '../lib/play.svelte';
  import { Folds } from '../lib/folds.svelte';
  import { speakers } from '../lib/people';
  import { whoShown } from '../lib/whoshown';
  import { chosenMic } from '../lib/mic';
  import { autoLength, lastsOf, NotSound, TakeKept, type Made, type VoiceOver } from '../lib/voice.svelte';
  import Find from './Find.svelte';
  import { titlePieces, type TitleMark } from '../lib/find';
  import { clearFlagSteps, flagSteps } from '../lib/flagsteps.svelte';
  import WriteRow from './WriteRow.svelte';
  import { draw, writeRows } from '../lib/rowwindow.svelte';
  const { heightOf, isFar, near, rowsAre } = writeRows;
  import { citeKit } from '../lib/sources.svelte';
  import { editedFiles, shareEdited } from '../lib/copyedit';
  import { shareRows } from '../lib/replace.svelte';
  import { citeOrder, rowCites } from '../lib/cite';
  import FoldHeads from './FoldHeads.svelte';
  import Timeline from './Timeline.svelte';
  import TimelineBar from './TimelineBar.svelte';
  import { readLayers, withLayers } from '../lib/layers';
  import { changeChoices, readChoices, shapeOf, withShape, withStill, type After, type Shape } from '../lib/timeline';
  import { withCaption, type Caption } from '../lib/caption';
  import { lock } from '../lib/lock.svelte';
  import Lift from './Lift.svelte';
  import SortBlock from './SortBlock.svelte';
  import { Carry, takenOff, usedToo } from '../lib/carry';

  // onChange: something was edited (the Editor saves). onDeleted: a row or section was deleted, or a paste made rows,
  // said in words, so the Editor can offer Undo (it takes back that Ctrl+Z step). onNotice: a message for the person.
  // voice: the rows' voice-over takes (AU-1), kept by the Editor; `name` signs a new take.
  // player: Play the script (AU-2), kept by the Editor; canPlay: a row's number plays from that row (onPlayFrom).
  // flagged: the flagged rows (AP-9), in row order; onFlag flags a row with a note, or clears it (null).
  // root and folderName: the picked folder and this script's folder name, for "Reuse a file…" (AS-1, #262).
  // talk: the open comments and suggestions (RV-13): a bubble on their rows, their quotes marked; talking is the one
  // read in the Comments tab; onTalk opens the tab at one (from a bubble), or at the next of those whose quote was
  // clicked, all of them lit (RV-29). marked: talk and the card picked, on hold too (KP-123): whose words are marked.
  // finding: the find and replace bar is open (AP-32; Ctrl+F, or ⋯ in the top bar). seek: words to find, from the script
  // list's search (IM-2), started at a row.
  // visit: rows others changed since this person last looked (RV-15), marked; the rows stay editable as ever.
  // came: a file just added to a row from a comment (RV-12), named under its chip.
  // started: each row's words when the script was opened (AP-38), shown under a cell you changed; Put it back.
  let { script = $bindable(), finding = $bindable(), seek = null, onSought, shown = true, room = null, dir, root, folderName, voice, player, canPlay, name, flagged, talk, marked, talking, visit, came = null, started, onChange, onDeleted, onUndo, onStep, onAct, onNotice, onPlayFrom, onFlag, onTalk, onPrintBoard }: {
    script: Script; finding: boolean; seek?: Seek | null; onSought?: () => void; shown?: boolean; room?: number | null; dir: FileSystemDirectoryHandle; root: FileSystemDirectoryHandle; folderName: string; voice: VoiceOver; player: Player; canPlay: boolean; name: string;
    flagged: Map<string, Flag>; onFlag: (row: string, note: string | null) => Promise<boolean>;
    talk: Thread[]; marked: Thread[]; talking: string; onTalk: (id: string | string[]) => void; visit: Marks | null; started: ReadonlyMap<string, Words>;
    came?: { row: string; line: string; from: string } | null;
    onChange: (apart?: boolean) => void; onPlayFrom: (id: string) => void;
    onDeleted: (what: string) => void; onUndo: (offer: Offer) => void; onNotice: (message: string) => void;
    onStep: (back: boolean) => Promise<Place | { row: string } | null>; onAct: (act: Act) => void;
    onPrintBoard?: (board: Board) => void; // the timeline's Storyboard layout's Print… (BD-2)
  } = $props();
  shows('tab: Write', () => shown); // kept while aside (TS-1): each time it is shown again

  const words = $derived(sense('write: words', () => sectionWords(script))); // each section's read time (AP-12)
  const wordCount = $derived(sense('write: wordCount', () => dialogueWords(script))); // the word count by + Add row (#253)
  const citing = $derived(sense('write: citing', () => citeOrder(script).join('\n'))); // the citations' order (AP-8): the kit changes only with it
  const kit = $derived(citeKit(citing, root));
  const numbers = $derived.by(() => {
    const map = new Map<Block, number>();
    let n = 0;
    for (const block of script.blocks) if (block.type === 'row') map.set(block, ++n);
    return map;
  });
  // The script's edited videos, for the Edit window's Copy from (AS-7).
  const edited = $derived(sense('write: edited', () => editedFiles(script.blocks.flatMap((b) => (b.type === 'row' ? [b] : [])))));
  shareEdited(() => edited);
  // Its rows, for Replace on a picture's Edit window (AS-33, lib/replace.md): the other rows using the old file.
  shareRows({ rows: () => rows(script), changed: () => onChange() });

  // Columns folded away to a thin strip (AP-17), remembered in this browser for every script, never in the script.
  const folds = new Folds('write-folded');
  // room: the width left for the table with a side panel open on each side (DK-1), when columns fold for now to fit.
  $effect(() => folds.squeeze(room));
  // Who says each row (#221, board 88): the script's speakers are its credits with a short name, and a row's button goes
  // round them, the narrator first. Since UI-4 the button sits above the dialogue, named only where the speaker changes
  // (lib/whoshown.ts); there is no Speaker column. `hasCast`: once there is a speaker, or a row still names someone.
  const cast = $derived(speakers(script.front));
  const hasCast = $derived(cast.length > 0 || script.blocks.some((b) => b.type === 'row' && b.speaker));
  const named = $derived(whoShown(script.blocks));
  const columns = $derived(folds.grid('40px 28px', [1.25, 1, 0.8]));

  // Find and replace (AP-32, board 44): Ctrl+F opens the bar; with it open, Ctrl+F from elsewhere comes back to it,
  // and from inside it gives the browser's own find.
  let finder = $state<{ focus: () => void }>();
  let findHeight = $state(0);
  let titles = $state(new Map<number, TitleMark[]>());
  // Write's keys (lib/keys.ts), heard only while it is shown: Write put aside
  // while another tab shows (TS-1, lib/aside.ts) is deaf.
  $effect(() => keys.on({ 'Ctrl+f': findKey, 'Ctrl+z': stepKey, 'Ctrl+Shift+z': stepKey, 'Ctrl+y': stepKey }, { within: () => (shown ? table : null) }));
  function findKey(e: KeyboardEvent) {
    if (finding && (e.target as HTMLElement).closest?.('.find')) return;
    e.preventDefault();
    if (finding) finder?.focus();
    else finding = true;
  }
  // Ctrl+Z, and Ctrl+Y or Ctrl+Shift+Z, undo and redo any change to the script (lib/steps.ts), from its boxes, the
  // find bar, a button or nowhere in particular. Other boxes (a flag's note, a comment) keep the browser's own.
  async function stepKey(e: KeyboardEvent) {
    if (e.isComposing || lock.on) return;
    const back = e.key.toLowerCase() === 'z' && !e.shiftKey;
    const at = e.target as HTMLElement;
    const typing = at.matches?.('input, textarea, select, [contenteditable], math-field'); // MathLive's field has its own (EQ-1)
    if (typing && !(table?.contains(at) && at.matches(BOXES)) && !at.closest('.find')) return;
    e.preventDefault();
    const place = await onStep(back);
    if (!place) return;
    await tick();
    await draw('row' in place ? place.row : place.index); // a far row is a box until drawn (CR-10)
    if ('row' in place) return void table?.querySelector(`[data-row="${place.row}"]`)?.scrollIntoView({ block: 'nearest' });
    const block = table?.querySelector<HTMLElement>(`[data-block="${place.index}"]`);
    const box = place.field === 'title' ? block?.querySelector<HTMLInputElement>('.section-title')
      : place.field ? block?.querySelector<HTMLTextAreaElement>(`.${place.field === 'onScreen' ? 'screen' : 'dialogue'} textarea`) : null;
    if (box && !at.closest('.find')) {
      box.focus();
      box.setSelectionRange(place.at, place.at);
    } else block?.scrollIntoView({ block: 'nearest' });
  }
  const unfold = (field: 'dialogue' | 'onScreen' | 'files') => folds.open(field === 'onScreen' ? 'screen' : field);

  // The dialogue of the row with that id, kept with its take.
  const lineOf = (id: string) => {
    const row = script.blocks.find((b) => b.type === 'row' && b.id === id);
    return row?.type === 'row' ? row.dialogue : '';
  };

  // A take recorded again replaces the old one when it stops; Undo writes the old one back (UX-2, board 72). Ctrl+Z
  // undoes a first take too (UX-15): it is deleted, and Ctrl+Y writes it back.
  // A double click on Stop (KP-27): the first click makes the take and its Undo; the second, on the same recording
  // (told by when it started), does nothing; WriteRow drops a double click's second click anyway. A take deleted or
  // put back while it was saving makes no Undo.
  let stopped = 0;
  async function stopTake(id: string) {
    if (stopped === voice.started) return;
    stopped = voice.started;
    voice.willStop();
    await newTake(id, () => voice.stop(dir, name, lineOf(id)));
  }

  // A take made by `make` (recorded, or a sound file), with the same Undo as above. `make` hands back the take it wrote,
  // still in memory: reading it back left a gap after the row showed the take in which Ctrl+Z found no Undo (KP-43).
  // It also hands back the take it replaced, read in its turn after the recorder stopped and the row's earlier saves
  // (KP-45, KP-46): reading it here first kept the mic recording, and skipped a take still being written.
  async function newTake(id: string, make: () => Promise<Made | false>) {
    const got = await make();
    if (!got) return;
    const { made, was } = got;
    const n = numbers.get(script.blocks.find((b) => b.type === 'row' && b.id === id)!);
    const again = () => voice.putBack(dir, id, made);
    if (was) onUndo({ what: `New take for row ${n} saved.`, label: 'Undo, keep the old take', back: () => voice.putBack(dir, id, was), again, row: id });
    else onAct({ back: () => voice.remove(dir, id), again, row: id });
  }

  // A sound file used as a row's take (#228): a recording on that row stops first, as with the mic on another row.
  async function soundFile(id: string, file: File) {
    try {
      if (voice.recording) await stopTake(voice.recording);
      await newTake(id, () => voice.useFile(dir, id, file, name, lineOf(id)));
    } catch (e) {
      onNotice(e instanceof NotSound
        ? `${file.name} couldn't be read as sound. Use a .wav, .mp3, .m4a or .webm file.`
        : notSaved('using a sound file as a take', e));
    }
  }

  async function mic(id: string) {
    try {
      if (voice.recording === id) await stopTake(id);
      else {
        if (voice.recording) await stopTake(voice.recording);
        const fellBack = await voice.start(id);
        if (fellBack) onNotice(`${chosenMic().name || 'The microphone picked in Settings'} isn't plugged in, so this take is recorded with the default microphone.`);
      }
    } catch (e) {
      const blocked = e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'NotFoundError');
      onNotice(blocked
        ? problem('The microphone is blocked or missing. Allow it in the address bar (the camera and mic icon), then try again.', 'recording a take', e)
        : notSaved('recording a take', e));
    }
  }

  // A take the folder refused even after a few tries is kept on the page and tried again every 10 s (TakeKept).
  function notSaved(doing: string, e: unknown) {
    if (!(e instanceof TakeKept)) return problem("The take couldn't be saved in the script's folder. If the shared folder is still syncing, wait a moment and try again.", doing, e);
    return problem("The take couldn't be saved in the script's folder yet, so it's kept here and tried again every 10 seconds. Keep this page open until it says the take is saved.",
      `${doing} (writing voice/${e.file || ''})`, e.error);
  }

  // The page follows the row being played, until you scroll yourself (UX-12).
  let table = $state<HTMLElement>();
  // Long scripts draw only the rows near the screen (CR-10, lib/rowwindow.md): the blocks' ids, fresh on opening.
  const blockIds = () => script.blocks.map((b) => (b.type === 'row' ? b.id : ''));
  rowsAre(untrack(blockIds), true); // before the first drawing, so a long script never draws every row
  $effect(() => {
    const ids = blockIds();
    untrack(() => rowsAre(ids, false));
  });
  // Put aside while another tab is shown (TS-1, the Editor keeps it): its rows keep their state, and coming back
  // marks the quotes again, which the other tab's own marks replaced.
  $effect(() => {
    const now = shown;
    untrack(() => {
      writeRows.pause(!now);
      if (now) tick().then(() => quotes.now());
    });
  });
  $effect(() => {
    const row = shown && player.following && player.row && table?.querySelector(`[data-row="${player.row}"]`);
    if (row) bring(row);
  });

  // Flags (AP-9, mock-up 22). A new flag puts the cursor in its note; ‹ › step through them in row order.
  let current = $state(''); // the flag stepped to
  const flagIds = $derived([...flagged.keys()]);
  const at = $derived(flagIds.indexOf(current));
  // Their count and ‹ › sit in the top bar beside Play (RM-1, lib/flagsteps.svelte.ts), while Write is shown.
  $effect(() => {
    Object.assign(flagSteps, { count: shown ? flagIds.length : 0, at, step });
  });
  $effect(() => clearFlagSteps);

  // A "Needs a source" flag clears itself once its row cites something (AP-8, with AP-9).
  const NEEDS = 'Needs a source';
  const clearing = new Set<string>();
  $effect(() => {
    for (const block of script.blocks) {
      if (block.type !== 'row' || flagged.get(block.id)?.text !== NEEDS || !rowCites(block) || clearing.has(block.id)) continue;
      clearing.add(block.id);
      untrack(() => onFlag(block.id, null)).finally(() => clearing.delete(block.id));
    }
  });

  async function toggleFlag(id: string) {
    if (flagged.has(id)) return void onFlag(id, null);
    if (!(await onFlag(id, ''))) return;
    current = id;
    await tick();
    table?.querySelector<HTMLInputElement>(`[data-row="${id}"] .flag-note input`)?.focus();
  }

  function step(by: number) {
    const count = flagIds.length;
    if (!count) return;
    current = flagIds[at < 0 ? (by > 0 ? 0 : count - 1) : (at + by + count) % count];
    const el = table?.querySelector(`[data-row="${current}"]`);
    if (el) void reveal(el);
  }

  // A flag's own ‹ › (#256, board 81) step from that flag, and the same arrow on the next flag takes the focus.
  async function stepFrom(id: string, by: number) {
    current = id;
    step(by);
    await draw(current);
    table?.querySelector<HTMLElement>(`[data-row="${current}"] .flag-note [data-step="${by}"]`)?.focus({ preventScroll: true });
  }

  // Review comments (RV-13): each row's open ones, for its bubble; their quotes are marked yellow in the fields
  // (CSS highlights on the formatted text, so not inside the box while it is being typed in).
  const talkByRow = $derived.by(() => {
    const map = new Map<string, Thread[]>();
    for (const t of talk) if (t.comment.row) map.set(t.comment.row, [...(map.get(t.comment.row) ?? []), t]);
    return map;
  });
  const talkRow = $derived(marked.find((t) => t.comment.id === talking)?.comment.row ?? '');
  // Typing redoes only the fields that changed, once it pauses (PF-5, `lib/quotemarks.ts`).
  // Put aside (TS-1), it marks nothing: Review's quotes use the same highlights.
  const said = $derived(new Map(marked.map((t) => [t.comment.id, t.comment])));
  const fieldAt = (table: HTMLElement, row: string, field: Field): HTMLElement | null =>
    field === 'files' ? null : table.querySelector(`[data-row="${row}"] .${field === 'on_screen' ? 'screen' : 'dialogue'} .shown`);
  const quotes = new QuoteMarks(() => (shown ? table : undefined), () => quotesOf(marked), {
    cell: fieldAt,
    name: (id) => markName(who.pick(said.get(id)?.who ?? ''), id === talking), // each writer's colour (ME-2)
    names: ['comment', 'comment-on'],
    rank: (id) => (id === talking ? Infinity : Date.parse(said.get(id)?.when ?? '') || 0),
  });
  const rowsById = $derived(sense('write: rowsById', () => new Map(script.blocks.flatMap((b) => (b.type === 'row' ? [[b.id, b] as const] : [])))));
  $effect(() => {
    void [marked, rowsById, folds.folded]; // the comments, the rows' order and which columns are drawn
    tick().then(() => quotes.now());
  });
  $effect(() => {
    for (const t of marked) { // the quoted fields' text
      const row = t.comment.row ? rowsById.get(t.comment.row) : undefined;
      void (t.comment.field === 'on_screen' ? row?.onScreen : row?.dialogue);
    }
    untrack(() => quotes.soon());
  });
  $effect(() => {
    // A quoted row drawn as it comes near the screen (lib/rowwindow.md): its quote is looked for a moment later.
    for (const t of marked) if (t.comment.row) void isFar(t.comment.row);
    untrack(() => quotes.soon(100));
  });
  $effect(() => {
    void [talking, who.people]; // the comment being read, someone's colour read or changed
    if (shown) untrack(() => quotes.paint());
  });
  $effect(() => () => quotes.stop());
  // The words Past lessons' cards are about (WL-2e), under the comments' own marks (lib/notemarks.svelte.md).
  const notes = new QuoteMarks(() => (shown ? table : undefined), () => noteMarks.quotes, {
    cell: fieldAt,
    name: (id) => (cardIn(id) === noteMarks.on ? 'note-on' : 'note'),
    names: ['note', 'note-on'],
    rank: (id) => (cardIn(id) === noteMarks.on ? 1 : 0),
    find: wordsIn,
    priority: -1,
  });
  $effect(() => {
    void [shown, noteMarks.quotes, rowsById, folds.folded];
    for (const q of noteMarks.quotes) void isFar(q.row);
    untrack(() => notes.soon(50)); // the list is made again as a row is typed in: once, not on every key
  });
  $effect(() => {
    void noteMarks.on;
    if (shown) untrack(() => notes.paint());
  });
  $effect(() => () => notes.stop());
  // The word being said lit while the script plays (AU-14, lib/spoken.ts).
  const spoken = new SpokenMark(() => player, () => voice.takes, (id) => rowsById.get(id)?.dialogue ?? '',
    (id) => table?.querySelector<HTMLElement>(`[data-row="${id}"] .dialogue .shown`) ?? null);
  $effect(() => {
    if (player.started && shown) spoken.run();
    else spoken.stop();
  });
  $effect(() => () => spoken.stop());

  function move(i: number, by: number) {
    const j = i + by;
    if (j < 0 || j >= script.blocks.length) return;
    [script.blocks[i], script.blocks[j]] = [script.blocks[j], script.blocks[i]];
    onChange();
  }

  // Carrying (AR-7c, Lift.md). A block's name while it is carried: a row's id, and for a section (or a row not yet
  // given an id) one made up here, kept for as long as the block lives.
  const names = new WeakMap<Block, string>();
  let made = 0;
  function keyOf(block: Block): string {
    if (block.type === 'row' && block.id) return block.id;
    if (!names.has(block)) names.set(block, `block-${++made}`);
    return names.get(block)!;
  }
  // A row carried over another takes its place at once, so the rows make room; the script is told when it is put
  // down. Called off (Esc), it goes back to where it started (lib/carry.md).
  const rowCarry = new Carry<Block>(() => script.blocks, (next) => (script.blocks = next), keyOf);
  function putDown(source: { type?: unknown; data: unknown }, target: { id: string | number } | null, dropped: boolean) {
    if (source.type === 'row') return void (rowCarry.end(dropped) && (helpers.used('row-hold'), onChange()));
    // A file: on another row it is used there too (the same line, never a copy); outside the rows it comes off its
    // own row, with Undo. On its own row it moves to the gap the line showed (lift.slot), changing the order.
    // A section, or called off: nothing.
    const { row, line, i, label } = source.data as { row: string; line: string; i: number; label: string };
    const from = rowsById.get(row);
    const to = target ? rowsById.get(String(target.id)) : from;
    if (!dropped || !from || !to || lock.on) return;
    if (target && to === from) {
      const at = lift.slot === null || from.files[i] !== line ? null : slotTo(i, lift.slot);
      const order = at === null ? null : moved(from.files, i, at);
      if (order) (from.files = order), helpers.used('grip'), onChange();
      return;
    }
    const was = to.files;
    const next = target ? usedToo(was, line) : takenOff(was, i, line);
    if (!next) return;
    to.files = next;
    helpers.used('grip');
    onChange();
    if (!target) onUndo({ name: label, what: ` removed from row ${numbers.get(from)}.`, back: () => { from.files = was; onChange(); } });
  }

  function insertRow(at: number) {
    script.blocks.splice(at, 0, emptyRow(script));
    onChange();
  }

  // Several paragraphs pasted into a row's Dialogue (AP-13): the first goes where the cursor is, each other one gets
  // its own row below, and what followed the cursor ends the last one, as in a word processor. Undo puts it back.
  async function pasteRows(block: Block, lines: string[], head: string, tail: string) {
    if (block.type !== 'row') return;
    const at = script.blocks.indexOf(block);
    block.dialogue = head + lines[0];
    // Two or more lines, so the last one is always a new row. Each id is picked once the row before is in.
    const rest = lines.slice(1);
    let id = '';
    rest.forEach((line, k) => {
      const row = { ...emptyRow(script), dialogue: k === rest.length - 1 ? line + tail : line };
      script.blocks.splice(at + 1 + k, 0, row);
      id = row.id;
    });
    const end = rest[rest.length - 1].length;
    onDeleted(`Pasted as ${lines.length} rows.`);
    onChange();
    // The cursor goes to the end of what was pasted.
    await tick();
    const box = table?.querySelector<HTMLTextAreaElement>(`[data-row="${id}"] .dialogue textarea`);
    box?.focus();
    box?.setSelectionRange(end, end);
  }

  // Put it back (AP-38): a cell's words as they were when the script was opened, through the Undo bar.
  function putBack(block: Block, field: 'dialogue' | 'onScreen') {
    const was = block.type === 'row' && started.get(block.id);
    if (!was) return;
    block[field] = was[field];
    onDeleted(`Row ${numbers.get(block)}: ${field === 'dialogue' ? 'Dialogue' : 'On screen'} put back.`);
    onChange();
  }

  function remove(i: number) {
    const block = script.blocks[i];
    const what = block.type === 'row' ? `Row ${numbers.get(block)} deleted.` : `Section "${block.title}" deleted (its rows stay).`;
    script.blocks.splice(i, 1);
    onDeleted(what);
    onChange();
  }

  // A row becomes a section where it is, and a section a row (AP-30, mock-up 39), through the Undo bar. The title is
  // the dialogue as plain text; On screen and files stay in a row under it. Its take, flag and comments are put away
  // as a delete would; a section turned back gets a fresh row.
  function toSection(i: number) {
    const row = script.blocks[i];
    if (row.type !== 'row') return;
    const what = `Row ${numbers.get(row)} is now a section.`; // before the splice renumbers
    const title = plain(row.dialogue).replace(/\s+/g, ' ').trim();
    const section: Block = { type: 'section', title, note: row.note };
    const rest = row.onScreen || row.files.length ? [{ ...emptyRow(script), onScreen: row.onScreen, files: [...row.files] }] : [];
    script.blocks.splice(i, 1, section, ...rest);
    onDeleted(what);
    onChange();
  }

  function toRow(i: number) {
    const section = script.blocks[i];
    if (section.type !== 'section') return;
    script.blocks.splice(i, 1, { ...emptyRow(script), dialogue: section.title, note: section.note });
    onDeleted(`Section "${section.title}" is now a row.`);
    onChange();
  }

  // A new section goes right after the box the cursor is in (after a section's rows, from its title), or at the
  // end when no box is in use (AP-22). It starts empty, with "New section" as grey stand-in text, and takes the cursor.
  let fresh = $state<Block | null>(null);
  function addSection() {
    const box = document.activeElement?.closest<HTMLElement>('[data-block]');
    let at = script.blocks.length;
    if (box && table?.contains(box)) {
      at = Number(box.dataset.block) + 1;
      if (script.blocks[at - 1].type === 'section') while (at < script.blocks.length && script.blocks[at].type === 'row') at++;
    }
    const section: Block = { type: 'section', title: '', note: '' };
    // Rows already following it belong to it; otherwise it gets an empty row to write in.
    script.blocks.splice(at, 0, ...(script.blocks[at]?.type === 'row' ? [section] : [section, emptyRow(script)]));
    fresh = script.blocks[at];
    onChange();
  }

  // An emptied section goes only once the cursor leaves its title, never while still typing in it (AP-22).
  function left(block: Block) {
    if (block.type !== 'section' || block.title.trim() || block.note) return;
    const i = script.blocks.indexOf(block);
    if (i >= 0) script.blocks.splice(i, 1);
    onChange();
  }

  // Keyboard flow (AP-14) and shortcuts (AP-44, keys in `lib/shortcuts.svelte.ts`): Tab and Shift+Tab go from text box
  // to text box (section titles, Dialogue, On screen), past the buttons in between; Ctrl+Up / Ctrl+Down go to the same
  // column in the row above or below; rows are added, moved and deleted from the keyboard.
  const BOXES = '.section-title, textarea';
  const ROW_KEYS: Action[] = ['rowDown', 'rowUp', 'addBelow', 'addAbove', 'moveDown', 'moveUp', 'deleteRow'];
  // The box to land in on block j: the same column if it is a row, its title if it is a section.
  const boxAt = (j: number, column: string) =>
    table?.querySelector<HTMLTextAreaElement | HTMLInputElement>(`[data-block="${j}"] :is(.${column} textarea, .section-title)`)
    ?? table?.querySelector<HTMLTextAreaElement>(`[data-block="${j}"] textarea`);
  async function tableKeys(e: KeyboardEvent) {
    const box = e.target as HTMLElement;
    const block = box.closest<HTMLElement>('[data-block]');
    if (!table || !block || !box.matches(BOXES)) return;
    const i = Number(block.dataset.block);
    const column = box.closest('.screen') ? 'screen' : 'dialogue';
    if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.metaKey) {
      const all = [...table.querySelectorAll<HTMLElement>(BOXES)];
      const next = all[all.indexOf(box) + (e.shiftKey ? -1 : 1)];
      // From the last box the browser carries on as usual (to + Add row).
      if (!next) return;
      e.preventDefault();
      next.focus();
      return;
    }
    const action = shortcuts.match(e, ROW_KEYS);
    // Published (YT-1c): the keys still go from row to row, none adds, moves or deletes.
    if (!action || (lock.on && action !== 'rowDown' && action !== 'rowUp')) return;
    e.preventDefault();
    helpers.used('row-keys');
    if (action === 'rowDown' || action === 'rowUp') {
      // Section titles are skipped: Tab still reaches them.
      const by = action === 'rowUp' ? -1 : 1;
      let j = i + by;
      while (script.blocks[j]?.type === 'section') j += by;
      const next = script.blocks[j] && boxAt(j, column);
      if (!next) return;
      next.focus();
      next.setSelectionRange(next.value.length, next.value.length);
    } else if (action === 'addBelow' || action === 'addAbove') {
      const at = action === 'addAbove' ? i : i + 1;
      insertRow(at);
      await tick();
      table.querySelector<HTMLElement>(`[data-block="${at}"] textarea`)?.focus();
    } else if (action === 'deleteRow') {
      remove(i);
      await tick();
      // The cursor goes to the block that took its place, or the one before when it was the last.
      const j = Math.min(i, script.blocks.length - 1);
      if (j >= 0) boxAt(j, column)?.focus();
    } else {
      const j = i + (action === 'moveUp' ? -1 : 1);
      if (j < 0 || j >= script.blocks.length) return;
      // Moving takes the box out of the page for a moment, so the cursor is put back where it was.
      const nth = [...block.querySelectorAll(BOXES)].indexOf(box);
      const [start, end] = box instanceof HTMLTextAreaElement || box instanceof HTMLInputElement
        ? [box.selectionStart ?? 0, box.selectionEnd ?? 0] : [0, 0];
      move(i, j - i);
      await tick();
      const again = table.querySelectorAll<HTMLTextAreaElement | HTMLInputElement>(`[data-block="${j}"] :is(${BOXES})`)[nth];
      again?.focus();
      again?.setSelectionRange(start, end);
    }
  }

  // Rows others removed since your last look (RV-15): one grey line each, after the row they followed.
  const removedAfter = $derived.by(() => {
    const map = new Map<string, Block[]>();
    for (const { after, row } of visit?.removed ?? []) map.set(after, [...(map.get(after) ?? []), row]);
    return map;
  });

  // The storyboard timeline (SB-1): the block picked on it (a row id, or "hold:<id>" / "placeholder:<id>"), shared
  // with the hold and placeholder bars between rows. Changes go in the row's Timeline line, like any edit.
  let chosen = $state('');
  let timelineBox = $state<{ showFile: (id: string, path: string) => void }>();
  const rowOf = (id: string) => script.blocks.find((b): b is Extract<Block, { type: 'row' }> => b.type === 'row' && b.id === id);
  function setTimeline(id: string, line: string) {
    const row = rowOf(id);
    if (!row || row.timeline === line) return;
    row.timeline = line;
    onChange();
  }
  // AS-29b: the places as layers, front first, in the front matter.
  function setLayers(keys: string[]) {
    if (lock.on || readLayers(script.front).join('|') === keys.join('|')) return;
    script.front = withLayers(script.front, keys);
    onChange();
  }
  // AS-29b: a place moved on the preview: its clips in every row and its name in the layers, as one Ctrl+Z step.
  function setPlace(lines: [string, string][], keys: string[]) {
    if (lock.on) return;
    for (const [id, line] of lines) { const row = rowOf(id); if (row) row.timeline = line; }
    if (readLayers(script.front).join('|') !== keys.join('|')) script.front = withLayers(script.front, keys);
    onChange();
  }
  function setShape(shape: Shape) {
    if (shapeOf(script.front) === shape) return;
    script.front = withShape(script.front, shape);
    onChange();
  }
  // SB-30: the script's length for every silent row; rows set to that same length by hand go back to it.
  // SB-30: "Use 4 s for every silent row". A row's own length is dropped only where the new default gives it the same
  // length (a silent row of pictures), never on a row a video or On screen words make longer.
  const setStill = sensed('write: setStill', (seconds: number) => {
    if (lock.on) return;
    script.front = withStill(script.front, seconds);
    const auto = autoLength(voice.takes, speaking.wpm, undefined, seconds);
    for (const row of rows(script)) {
      if (lastsOf(row) === seconds && !voice.takes[row.id] && !rowWords(row) && Math.abs(auto(row).seconds - seconds) < 0.05) row.timeline = changeChoices(row, (c) => (c.lasts = null));
    }
    onChange();
  });
  function setCaption(caption: Caption) {
    if (lock.on) return;
    script.front = withCaption(script.front, caption);
    onChange();
  }
  // `line`: the row's Timeline line changed with them, as one change (AS-12: a collage's places).
  function setFiles(id: string, files: string[], line?: string) {
    const row = rowOf(id);
    if (!row) return;
    row.files = files;
    if (line !== undefined) row.timeline = line;
    onChange();
  }
  const setAfter = (id: string, after: After) => {
    const row = rowOf(id);
    if (row) setTimeline(id, changeChoices(row, (c) => (c.after = after)));
  };
  // ✕ on a bar or Remove in the panel: at once, through the Undo bar (no dialogs).
  function removeAfter(id: string) {
    const row = rowOf(id);
    const after = row && readChoices(row.timeline).after;
    if (!row || !after) return;
    row.timeline = changeChoices(row, (c) => (c.after = null));
    if (chosen.endsWith(`:${id}`)) chosen = '';
    onDeleted(`${after.kind === 'hold' ? 'Hold' : 'Placeholder'} after row ${numbers.get(row)} removed.`);
    onChange();
  }
  function showRow(id: string) {
    const el = table?.querySelector(`[data-row="${id}"]`);
    if (!el) return;
    const { top, bottom } = el.getBoundingClientRect();
    if (top < 140 || bottom > floor()) void reveal(el);
  }

  const focusIf = (node: HTMLInputElement, on: boolean) => {
    if (on) { node.focus(); fresh = null; }
  };
</script>

{#if finding}
  <div class="find-wrap" bind:offsetHeight={findHeight}>
    <Find bind:this={finder} {script} {table} {seek} {onSought} bind:titles onUnfold={unfold} {onChange} {onDeleted} findOnly={lock.on} onClose={() => (finding = false)} />
  </div>
{/if}
{#if script.intro}<p class="note" data-hide>{script.intro}</p>{/if}
<Lift onStart={() => rowCarry.begin()} onOver={(source, target) => source.type === 'row' && rowCarry.over(String(source.id), String(target.id))} onEnd={putDown} leaving={(source) => `Take off row ${numbers.get(rowsById.get((source.data as { row: string }).row)!) ?? ''}`}>
{#snippet children()}
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="table" bind:this={table} onkeydown={tableKeys} style:--find-h="{finding ? findHeight : 0}px" style:min-width="{folds.least}px">
  <div class="head grid" data-tour-over style:grid-template-columns={columns}>
    <span>#</span><span></span>
    <FoldHeads {folds} />
  </div>
  {@render removedRows('')}
  {#each script.blocks as block, i (block)}
    <SortBlock id={keyOf(block)} index={i} off={lock.on}>
    {#snippet children(place, carried)}
    {#if block.type === 'section'}
      <div class="section" class:carried data-block={i} {@attach place}>
        <span class="title-box" class:found={titles.has(i)}>
          {#if titles.has(i)}<span class="title-marks" aria-hidden="true" data-hide>{#each titlePieces(block.title, titles.get(i)!) as p, k (k)}{#if p.mark}<mark class:on={p.on}>{p.text}</mark>{:else}{p.text}{/if}{/each}</span>{/if}
          <input class="section-title" bind:value={block.title} readonly={lock.on} oninput={() => onChange()} onblur={() => !lock.on && left(block)}
            use:focusIf={fresh === block} placeholder="New section" aria-label="Section title" />
        </span>
        {#if words.get(block)}<span class="time" title="{words.get(block)} words at {speaking.wpm} words a minute">{clock((words.get(block)! / speaking.wpm) * 60)}</span>{/if}
        {#if !lock.on}
        <span class="tools">
          <button aria-label="Move section up" title={shortcuts.title('Move up', 'moveUp')} onclick={() => move(i, -1)}><Icon of={IcArrowUp} /></button>
          <button aria-label="Move section down" title={shortcuts.title('Move down', 'moveDown')} onclick={() => move(i, 1)}><Icon of={IcArrowDown} /></button>
          <button aria-label="Turn section into a row" title="Turn into a row" onclick={() => toRow(i)}>¶</button>
          <button aria-label="Delete section" title={shortcuts.title('Delete', 'deleteRow')} onclick={() => remove(i)}><Icon of={IcX} /></button>
        </span>
        {/if}
      </div>
    {:else if isFar(block.id)}
      <div class="far-row" data-row={block.id} data-block={i} style:height="{heightOf(block.id)}px" {@attach near} {@attach place}></div>
      {@render removedRows(block.id)}
    {:else}
      <WriteRow bind:block={() => block, (b) => (script.blocks[i] = b)} {i} n={numbers.get(block)} {columns} {place} {carried} cite={kit} folded={folds.folded} cast={hasCast ? cast : null} named={named.has(block)} {dir} {root} {folderName} {voice} {player} {canPlay} onTimelineFile={(id, path) => timelineBox?.showFile(id, path)}
        lit={chosen === block.id && !player.on} flag={flagged.get(block.id)} flagAt={flagIds.indexOf(block.id) + 1} flagCount={flagIds.length}
        onStepFlag={(by) => stepFrom(block.id, by)} stepped={current === block.id} said={talkByRow.get(block.id) ?? []} talking={talkRow === block.id} {visit}
        came={came?.row === block.id ? came : null} start={started.get(block.id)} onPutBack={(field) => putBack(block, field)} {onChange} {onUndo} {onNotice} {onPlayFrom} {onFlag} {onTalk}
        onMove={(by) => move(i, by)} onInsert={() => insertRow(i + 1)} onRemove={() => remove(i)} onToSection={() => toSection(i)}
        onToggleFlag={() => toggleFlag(block.id)} onMic={() => mic(block.id)} onSoundFile={(file) => soundFile(block.id, file)} onPaste={(lines, head, tail) => pasteRows(block, lines, head, tail)} />
      {@const after = readChoices(block.timeline).after}
      {#if after}
        {@const key = `${after.kind}:${block.id}`}
        <TimelineBar {after} n={numbers.get(block) ?? 0} open={chosen === key} lit={player.row === key}
          locked={lock.on} onToggle={() => (chosen = chosen === key ? '' : key)} onSet={(a) => setAfter(block.id, a)} onRemove={() => removeAfter(block.id)} />
      {/if}
      {@render removedRows(block.id)}
    {/if}
    {/snippet}
    </SortBlock>
  {/each}
  <div class="adds">
    {#if !lock.on}
    <button class="link" onclick={() => insertRow(script.blocks.length)}>+ Add row</button>
    <!-- Keeps the cursor in its box on a click, so the section knows where to go. -->
    <button class="link" onmousedown={(e) => e.preventDefault()} onclick={addSection}>+ Add section</button>
    {/if}
    <span class="count" title="The dialogue. Equations aren't counted.">{wordCount.toLocaleString('en')} {wordCount === 1 ? 'word' : 'words'}</span>
  </div>
</div>
{/snippet}
</Lift>
<!-- Put aside (TS-1), Write has no timeline: Review draws its own, and two would both follow the player. -->
{#if shown}
  <Timeline bind:this={timelineBox} {script} {dir} {root} {onUndo} here={folderName} {voice} {player} {canPlay} readOnly={lock.on} bind:selected={chosen} onTimeline={setTimeline} onFiles={setFiles} onRemoveAfter={removeAfter} onShape={setShape} onLayers={setLayers} onPlace={setPlace} onCaption={setCaption} onStill={setStill}
    onShow={showRow} {onPlayFrom} {onNotice} {onPrintBoard} />
{/if}

{#snippet removedRows(after: string)}
  {#each removedAfter.get(after) ?? [] as row (row)}
    {#if row.type === 'row'}
      <p class="removed"><span class="tag">Removed</span><span class="gone"><s>{#if plain(row.dialogue || row.onScreen || row.files.join(', '))}<span data-hide>{plain(row.dialogue || row.onScreen || row.files.join(', '))}</span>{:else}(empty row){/if}</s> · <span data-hide>{visit?.by.get(row.id)?.who}</span></span></p>
    {/if}
  {/each}
{/snippet}

<style>
  /* Its columns are set on the element (`columns`), as a folded column is a thin strip. */
  .grid { display: grid; gap: 0 24px; padding-left: 12px; padding-right: 12px; }
  /* Stays at the top while scrolling. No scrolling box around the table, or it would stick to that instead. */
  .find-wrap { position: sticky; top: var(--bar-h, 0px); z-index: 4; }
  .head { position: sticky; top: calc(var(--bar-h, 0px) + var(--find-h, 0px)); z-index: 2; background: var(--ground); padding-top: 6px; padding-bottom: 6px; font-size: var(--text-m); font-weight: 500; color: var(--muted); border-bottom: 1px solid var(--line); }
  .tools { display: flex; flex-wrap: wrap; gap: 2px; opacity: 0; }
  .section:hover .tools, .section:focus-within .tools { opacity: 1; }
  .tools button { width: 28px; height: 28px; padding: 0; border: 0; border-radius: var(--radius-m); background: none; color: var(--muted); font-size: var(--text-l); }
  .tools button:hover { background: var(--tray); color: var(--ink); }
  .far-row { border-bottom: 1px solid var(--line); }
  /* Column heads about 32 px and section headings about 40 px (RM-1, Kiva's Go 2026-12-23): more rows on screen. */
  .section { display: flex; align-items: center; gap: 12px; padding: 10px 12px 4px; border-bottom: 1px solid var(--line); }
  .title-box { flex: 1; display: flex; position: relative; min-width: 0; }
  .title-box:focus-within { background: var(--accent-tint); }
  .section-title, .title-marks { padding: 2px 0; font: inherit; font-size: var(--text-4xl); font-weight: 600; }
  .section-title { flex: 1; position: relative; min-width: 0; border: 0; background: none; }
  .section-title:focus { outline: none; }
  /* A match in a title (AP-32, #190): highlights can't reach inside a box, so the same letters lie see-through
     behind it, with the matched words tinted as the other columns' are (app.css `find`, `find-on`). */
  .title-marks { position: absolute; inset: 0; overflow: hidden; white-space: pre; color: transparent; pointer-events: none; }
  .title-marks mark { color: transparent; background: var(--comment); border-radius: var(--radius-s); }
  .title-marks mark.on { background: var(--find-on); }
  .section.carried { background: var(--ground); box-shadow: var(--lift-shadow); cursor: grabbing; }
  .section .tools { flex-wrap: nowrap; }
  .time { font-size: var(--text-m); color: var(--muted); font-variant-numeric: tabular-nums; }
  .note { margin: 0 0 8px; font-size: var(--text-m); color: var(--muted); white-space: pre-wrap; }
  .adds { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; }
  /* The word count (#253), at the right of + Add row and + Add section. */
  .count { margin-left: auto; font-size: var(--text-m); color: var(--muted); }
  /* Flags (AP-9): amber, like the page's other "come back to this" marks. */
  .removed { display: flex; align-items: center; gap: 16px; margin: 0; padding: 8px 12px; border-bottom: 1px solid var(--tray);
    box-shadow: inset 4px 0 0 var(--faint); font-size: var(--text-l); color: var(--muted); }
  .removed .tag { flex: none; font-size: var(--text-xs); font-weight: 600; }
  .removed .gone { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
