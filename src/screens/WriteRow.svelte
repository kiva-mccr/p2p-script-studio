<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('write', 10, { target: 'row', title: 'A row is one moment', text: 'What is said, what is on screen, and its pictures and files, side by side. Click any cell to type; hover for its tools: move, flag, add, delete, or § to make a section.' });
  tourStep('write', 20, { target: 'take', title: 'Record the voice-over', text: 'The microphone records a take of this line. This example has takes already: Play in the top bar plays the whole script with them.' });
  tourStep('helpers', 40, { helper: 'row-hold', sign: '[data-row] .grip', demo: 'hold', title: 'Hold a row to move it', text: 'Press and hold a row until the ring fills, then move it. The faint grip drags it at once.' });
  tourStep('helpers', 70, { helper: 'speaker-list', sign: '.speaker .opens', title: 'Pick the speaker from a list', text: 'The ▾ on a row\'s speaker opens a list of who can say it. Click it, or select the speaker and type a first letter.' });
</script>

<script lang="ts">
  import IcSquare from '@lucide/svelte/icons/square';
  import IcCircle from '@lucide/svelte/icons/circle';
  import IcFileVolume from '@lucide/svelte/icons/file-volume';
  import IcMessageSquare from '@lucide/svelte/icons/message-square';
  import IcMic from '@lucide/svelte/icons/mic';
  import Icon from './Icon.svelte';
  import IcArrowDown from '@lucide/svelte/icons/arrow-down';
  import IcArrowUp from '@lucide/svelte/icons/arrow-up';
  import IcCheck from '@lucide/svelte/icons/check';
  import IcChevronDown from '@lucide/svelte/icons/chevron-down';
  import IcChevronLeft from '@lucide/svelte/icons/chevron-left';
  import IcChevronRight from '@lucide/svelte/icons/chevron-right';
  import IcGripVertical from '@lucide/svelte/icons/grip-vertical';
  import IcPlus from '@lucide/svelte/icons/plus';
  import IcX from '@lucide/svelte/icons/x';
  import { writeRows } from '../lib/rowwindow.svelte';
  const { near } = writeRows;
  import { problem } from '../lib/problems';
  import { clock } from '../lib/time';
  import LevelMeter from './LevelMeter.svelte';
  import type { Row } from '../lib/script';
  import { rangeOf, toHtml } from '../lib/format';
  import { onWords } from '../lib/quotehit';
  import { typing } from '../lib/typingcell.svelte';
  import { onDestroy } from 'svelte';
  import type { Marks } from '../lib/visit';
  import type { Words } from '../lib/started';
  import { at as when } from '../lib/when';
  import type { Flag, Thread } from '../lib/comments';
  import type { Player } from '../lib/play.svelte';
  import { fitTurns, type VoiceOver } from '../lib/voice.svelte';
  import { speaking } from '../lib/readtime.svelte';
  import type { Offer } from '../lib/undo.svelte';
  import FilesCell from './FilesCell.svelte';
  import FlagIcon from './FlagIcon.svelte';
  import PlayIcon from './PlayIcon.svelte';
  import Take from './Take.svelte';
  import { timingNote } from '../lib/spoken';
  import TextField from './TextField.svelte';
  import type { CiteKit } from '../lib/cite';
  import { shortcuts } from '../lib/shortcuts.svelte';
  import RowKeys from './RowKeys.svelte';
  import Loading from './Loading.svelte';
  import { lock } from '../lib/lock.svelte';
  import { helpers } from '../lib/helpers.svelte';
  import { acts } from '../lib/acts';
  import { copyRowLink } from '../lib/rowlink.svelte';
  import RowCopied from './RowCopied.svelte';
  import { byLetter, speakerList } from '../lib/speakerlist.svelte';
  import { tintOf } from '../lib/whoshown';
  import { noteMarks } from '../lib/notemarks.svelte';

  // One row of Write (mock-up 3): its number and tools, mic, the three columns, and its flag's note.
  // block: the row, edited in place (onChange). i: its index in the script's blocks (data-block); n: its number.
  // columns: the grid's columns; folded: the columns folded away (AP-17). cast: the script's speakers once there is one
  // (#221), else null; named: the speaker is named above the dialogue here (UI-4, lib/whoshown.ts). stepped: the flag stepped to (AP-9).
  // flagAt, flagCount: where its flag is among them ("2 of 4"); onStepFlag: its ‹ › (#256), Write's.
  // said: its open comments (RV-13); talking: its card is being read. visit: RV-15's marks. came: RV-12's file.
  // start: its words when the script was opened (AP-38); onPutBack puts a cell's back (Write's, for the Undo bar).
  // onMove, onInsert, onRemove, onToSection and onToggleFlag are Write's (they change the blocks round it);
  // onMic: the mic (Write stops a take on another row first). onSoundFile: a sound file picked as the take (#228).
  // onPaste: two or more paragraphs pasted into Dialogue (AP-13).
  // place: makes the row a thing that can be carried to another place (AR-7c, Lift.md); carried: it is, now.
  let { block = $bindable(), i, n, columns, cite, folded, cast = null, named = false, dir, root, folderName, voice, player, canPlay, lit = false, place, carried = false, flag, flagAt, flagCount, onStepFlag, stepped, said, talking, visit, came, start,
    onChange, onPutBack, onUndo, onNotice, onPlayFrom, onFlag, onTalk, onMove, onInsert, onRemove, onToSection, onToggleFlag, onMic, onSoundFile, onPaste, onTimelineFile = () => {} }: {
    block: Row; i: number; n: number | undefined; columns: string; cite: CiteKit; folded: Set<string>; cast?: string[] | null; named?: boolean; dir: FileSystemDirectoryHandle; root: FileSystemDirectoryHandle;
    folderName: string; voice: VoiceOver; player: Player; canPlay: boolean; lit?: boolean; place?: (node: HTMLElement) => void | (() => void); carried?: boolean; flag: Flag | undefined; flagAt: number; flagCount: number;
    onStepFlag: (by: number) => void; stepped: boolean;
    said: Thread[]; talking: boolean; visit: Marks | null; came: { row: string; line: string; from: string } | null;
    start: Words | undefined; onPutBack: (field: 'dialogue' | 'onScreen') => void;
    onChange: (apart?: boolean) => void; onUndo: (offer: Offer) => void; onNotice: (message: string) => void; onPlayFrom: (id: string) => void;
    onFlag: (row: string, note: string | null) => Promise<boolean>; onTalk: (id: string | string[]) => void;
    onMove: (by: number) => void; onInsert: () => void; onRemove: () => void; onToSection: () => void; onToggleFlag: () => void; onMic: () => void;
    onSoundFile: (file: File) => void;
    onPaste: (lines: string[], head: string, tail: string) => void;
    onTimelineFile?: (id: string, path: string) => void; // a file only for the timeline clicked: Full opens on it (TL-4)
  } = $props();

  const take = $derived(voice.takes[block.id]);
  const fitTo = $derived(fitTurns(voice.takes, speaking.wpm, block)); // a clip fitted to its row (AS-20)

  // What the row can do (AR-7b, lib/acts.md): its right-click menu, each the same call as its button.
  const rowActs = () => [
    canPlay && (here && player.on ? { name: 'Pause', run: () => player.toggle() } : { name: here ? 'Carry on' : 'Play from here', run: () => onPlayFrom(block.id) }),
    '-' as const,
    !lock.on && { name: 'Add a row below', key: shortcuts.key('addBelow'), run: onInsert },
    !lock.on && { name: 'Move up', key: shortcuts.key('moveUp'), run: () => onMove(-1) },
    !lock.on && { name: 'Move down', key: shortcuts.key('moveDown'), run: () => onMove(1) },
    '-' as const,
    !!block.id && { name: 'Copy link to this row', run: () => copyRowLink(block.id) },
    !!block.id && { name: flag ? 'Clear the flag' : 'Flag this row', run: onToggleFlag },
    !lock.on && { name: 'Turn into a section', run: onToSection },
    '-' as const,
    !lock.on && { name: 'Delete row', key: shortcuts.key('deleteRow'), run: onRemove, danger: true },
  ];

  // Who says the row (#221, board 88; AR-7d, the user's pick 5C): a click opens the cast as a list (SpeakerList.svelte,
  // the narrator ('') first), and with the speaker focused a first letter picks without opening it. A name no longer
  // in the credits shows grey. Until the list has loaded, a click steps to the next speaker, as it did before.
  const who = $derived(block.speaker || 'Narrator');
  // The equation helpers (EQ-1, Settings › Help and helpers).
  const equations = $derived({ visual: helpers.on('visual-equations') });
  const tint = $derived(tintOf(block.speaker, cast));
  const round = $derived(['', ...(cast ?? [])]);
  function setSpeaker(name: string) {
    if (name === block.speaker) return;
    block.speaker = name;
    onChange(true);
  }
  function chooseSpeaker(e: MouseEvent) {
    const chip = e.currentTarget as HTMLElement;
    if (!speakerList.open({ chip, names: round, tints: round.map((name) => tintOf(name, cast)), current: block.speaker, pick: setSpeaker }))
      setSpeaker(round[(round.indexOf(block.speaker) + 1) % round.length]);
  }
  function speakerKey(e: KeyboardEvent) {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || e.key === ' ') return;
    const name = byLetter(round, block.speaker, e.key);
    if (name === null) return;
    e.preventDefault();
    e.stopPropagation();
    helpers.used('speaker-list');
    setSpeaker(name);
  }
  let picker = $state<HTMLInputElement>();

  // Delete the take with Undo (UX-1, board 72): its sound is read first, so Undo writes the same recording back.
  async function dropTake() {
    try {
      const held = await voice.hold(dir, block.id);
      await voice.remove(dir, block.id);
      if (held) onUndo({ what: `Take of row ${n} deleted.`, back: () => voice.putBack(dir, block.id, held), again: () => voice.remove(dir, block.id), row: block.id });
    } catch (e) {
      onNotice(problem("The take couldn't be deleted.", 'deleting a take', e));
    }
  }
  const recording = $derived(voice.recording === block.id);
  const here = $derived(player.row === block.id);
  const sounding = $derived(here && player.on);
  const was = $derived(visit?.changed.get(block.id));
  const by = $derived(was !== undefined ? visit?.by.get(block.id) : undefined);

  // Before you started (AP-38): which cells show their old words. Closed at first; open while you keep typing.
  let opened = $state({ dialogue: false, onScreen: false });

  // The running clock while recording.
  let now = $state(Date.now());
  $effect(() => {
    if (!recording) return;
    now = Date.now();
    const tick = setInterval(() => (now = Date.now()), 250);
    return () => clearInterval(tick);
  });

  // A take's own ▶ (AU-13): that take alone, through the script's player (Space pauses it, the top bar shows it);
  // on the row the player is at, it pauses and carries on.
  const play = () => player.playOnly(block.id);

  // A click on the row, not in its fields or on a button, puts the playhead on it (AU-13): playing plays on from its
  // start; paused or stopped, ▶ and Space play from there. Clicking into the text to type never moves it.
  function pickLine(e: MouseEvent) {
    if (!canPlay || e.button !== 0 || getSelection()?.toString()) return;
    if ((e.target as HTMLElement).closest('button, a, input, textarea, select, label, [contenteditable], [role="menu"], [role="dialog"]')) return;
    player.pick(block.id);
  }

  // A note is written when the box is left or Enter is pressed, not on every key.
  function saveNote(box: HTMLInputElement) {
    if (flag && box.value.trim() !== flag.text) onFlag(block.id, box.value.trim());
  }

  // The open comments' quoted words in a field, kept faint on their words while it is typed in (CM-4).
  const quotesIn = (field: 'dialogue' | 'on_screen') => said.flatMap((t) => (t.comment.field === field && t.comment.quote ? [t.comment.quote] : []));

  // The cell being typed in (CM-2, lib/typingcell.md): a comment whose words are typed over there resolves on leaving it.
  function enter(e: FocusEvent & { currentTarget: HTMLElement }, field: 'dialogue' | 'on_screen', text: string) {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) typing.start(block.id, field, text);
  }
  function leave(e: FocusEvent & { currentTarget: HTMLElement }, text: string) {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) typing.stop(text);
  }
  // A row going from the page while typed in (deleted, folded away) leaves its cell too.
  onDestroy(() => {
    if (typing.cell?.row === block.id) typing.stop(typing.cell.field === 'on_screen' ? block.onScreen : block.dialogue);
  });

  // A click in a field, on a quote's words, opens the Comments tab at it: all the comments on those words (RV-29).
  function clickQuote(field: 'dialogue' | 'on_screen', box: HTMLTextAreaElement) {
    const at = box.selectionStart;
    if (box.selectionEnd !== at) return;
    const hits = said.filter((t) => {
      const start = t.comment.field === field && t.comment.quote ? box.value.indexOf(t.comment.quote) : -1;
      return start >= 0 && at >= start && at <= start + t.comment.quote!.length;
    });
    if (hits.length) onTalk(hits.map((t) => t.comment.id));
  }

  // A hand over a quote's marked words, while the field isn't being typed in (RV-29).
  function hover(field: 'dialogue' | 'on_screen', e: MouseEvent & { currentTarget: HTMLElement }) {
    const box = e.currentTarget.querySelector('textarea');
    const shown = e.currentTarget.querySelector<HTMLElement>('.shown');
    if (!box || !shown) return;
    const on = document.activeElement !== box && said.some((t) => {
      const range = t.comment.field === field && t.comment.quote ? rangeOf(shown, t.comment.quote) : null;
      return range && onWords(range, e.clientX, e.clientY);
    });
    box.style.cursor = on ? 'pointer' : '';
    box.title = on ? 'Go to the comment' : '';
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="row grid" onclick={pickLine} style:grid-template-columns={columns} class:here class:lit class:carried class:stepped={flag && stepped} class:talking class:noted={noteMarks.rows.has(block.id)}
  class:visited={by} class:visit-on={by && visit?.on === block.id} style:--down="{(said.length ? 34 : 0) + (by ? 58 : 0)}px" style:--notes-from={3}
  {@attach near} {@attach acts(rowActs)} {@attach place} data-row={block.id} data-block={i} data-visit={by ? block.id : undefined} data-tour="row">
  <div class="num">
    <RowCopied id={block.id} />
    <!-- AR-7c (the user's pick 3B): it drags the row at once; a held press elsewhere on the row lifts it too. Faint on every row and
      full on hover (the `row-hold` helper, HP-4); with the helper off, seen on hover only. -->
    {#if !lock.on}<span class="grip" title="Drag to move the row"><Icon of={IcGripVertical} /></span>{/if}
    {#if canPlay}
      {#if here && player.on}
        <button class="from" aria-label="Pause at row {n}" title="Pause" onclick={() => player.toggle()}><PlayIcon pause /></button>
      {:else}
        <!-- Paused on this row, ▶ carries on (AU-13); on any other row it plays from there. -->
        <button class="from" class:paused={here} aria-label={here ? `Carry on at row ${n}` : `Play from row ${n}`} title={here ? 'Carry on' : 'Play from here'}
          onclick={() => onPlayFrom(block.id)}><span class="n">{n}</span><span class="go"><PlayIcon /></span></button>
      {/if}
    {:else}
      <span>{n}</span>
    {/if}
    {#if said.length}
      {@const kinds = said.every((t) => t.comment.kind === 'suggestion') ? 'suggestion' : said.some((t) => t.comment.kind === 'suggestion') ? 'comment or suggestion' : 'comment'}
      <button class="bubble" aria-label="{said.length} open {kinds}{said.length === 1 ? '' : 's'} on row {n}" title={talking ? 'Unselect the comment' : 'Open in Comments'}
        aria-pressed={talking} onclick={() => onTalk(talking ? '' : said[0].comment.id)}>
        <Icon of={IcMessageSquare} size={12} />{said.length}
      </button>
    {/if}
    {#if by}
      <span class="mark" title="{by.who} · {when(Date.parse(by.when))}"><b>{was ? 'Changed' : 'New'}</b><span data-hide>{by.who}</span></span>
      <button class="seen" aria-label="Seen, row {n}" title="Seen: clear this mark" onclick={() => visit?.onSeen(block.id)}><Icon of={IcCheck} /></button>
    {/if}
    {#if !lock.on}
    <span class="tools" data-tour="row-tools">
      <button aria-label="Move row {n} up" title={shortcuts.title('Move up', 'moveUp')} onclick={() => onMove(-1)}><Icon of={IcArrowUp} /></button>
      <button aria-label="Move row {n} down" title={shortcuts.title('Move down', 'moveDown')} onclick={() => onMove(1)}><Icon of={IcArrowDown} /></button>
      <button aria-label="Add a row below row {n}" title={shortcuts.title('Add a row below', 'addBelow')} onclick={onInsert}><Icon of={IcPlus} /></button>
      <button aria-label="Delete row {n}" title={shortcuts.title('Delete', 'deleteRow')} onclick={onRemove}><Icon of={IcX} /></button>
    </span>
    {/if}
    <button class="flag" data-tour-with="row-tools" class:on={flag} disabled={!block.id} onclick={onToggleFlag}
      aria-label={flag ? `Clear the flag on row ${n}` : `Flag row ${n}`} aria-pressed={!!flag} title={flag ? 'Clear the flag' : 'Flag this row'}>
      <FlagIcon filled={!!flag} size={15} />
    </button>
    {#if !lock.on}<button class="promote" data-tour-with="row-tools" aria-label="Turn row {n} into a section" title="Turn into a section" onclick={onToSection}>§</button>{/if}
  </div>
  <div class="mic-cell">
    {#if !lock.on}
    <button data-tour="take" title={block.speaker ? `${block.speaker} reads this row` : undefined} class="mic" class:has={take} class:on={recording && !voice.cue} class:cue={recording && voice.cue} disabled={!block.id}
      onclick={(e) => e.detail < 2 && onMic()} aria-label={recording ? `Stop recording row ${n}` : take ? `Record row ${n} again` : `Record row ${n}`}>
      {#if recording && voice.cue}
        <svg class="ring" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" /></svg>{@render micIcon()}
      {:else if recording}■{:else}{@render micIcon()}{/if}
    </button>
    {#if !recording}
      <!-- #228 (board 85): a sound file as the take, under the mic, seen on hover like the row tools. -->
      <button class="use-file" disabled={!block.id} aria-label="Use a sound file for row {n}" title="Use a sound file"
        onclick={() => picker?.click()}>
        <Icon of={IcFileVolume} size={14} />
      </button>
      <input bind:this={picker} type="file" hidden accept=".wav,.mp3,.m4a,.webm,audio/*" aria-label="Sound file for row {n}"
        onchange={(e) => {
          const box = e.currentTarget;
          const file = box.files?.[0];
          box.value = '';
          if (file) onSoundFile(file);
        }} />
    {/if}
    {/if}
  </div>
  {#if folded.has('dialogue')}{@render dot(block.dialogue !== '', 'Dialogue')}{:else}
  <div class="said">
    <!-- Who says the row (UI-4, Kiva's go 2026-12-13): named above the dialogue where the speaker changes (`named`), as
         Review does; elsewhere the same button waits unseen in the row's top padding, there on hover or with the keyboard. -->
    {#if cast}
      <button class="speaker" class:named class:narrator={!block.speaker} class:gone={block.speaker && !cast.includes(block.speaker)}
        title="Who says this row: click to pick, or type a first letter" aria-label="Speaker, row {n}: {who}. Click to change" aria-haspopup="menu"
        disabled={lock.on} onclick={chooseSpeaker} onkeydown={speakerKey}>
        <span class="tint" aria-hidden="true" style:background={tint}></span><span class="name" data-hide={block.speaker ? true : undefined}>{who}</span>{#if helpers.on('speaker-list')}<span class="opens"><Icon of={IcChevronDown} /></span>{/if}
      </button>
    {/if}
    {#if block.note}<p class="note" data-hide>{block.note}</p>{/if}
    {#if visit?.edits && was && was.dialogue !== block.dialogue}{@render before(was.dialogue, 'Dialogue', n)}{/if}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="dialogue" onfocusin={(e) => enter(e, 'dialogue', block.dialogue)} onfocusout={(e) => leave(e, block.dialogue)} onclick={(e) => e.target instanceof HTMLTextAreaElement && clickQuote('dialogue', e.target)} onmousemove={(e) => said.length && hover('dialogue', e)}><TextField bind:value={block.dialogue} oninput={onChange} {cite} label="Dialogue, row {n}" placeholder="What is said" {equations} quotes={quotesIn('dialogue')}
      locked={lock.on} onparagraphs={onPaste} /></div>
    {@render started('dialogue', 'Dialogue')}
    {#if recording}
      {#if voice.cue}<p class="take" role="status">Getting ready…</p>
      {:else}<p class="take rec"><span role="status"><Icon of={IcCircle} on /> Recording {block.speaker ? `${block.speaker}, ` : ''}{clock((now - voice.started) / 1000)} · <Icon of={IcSquare} on size={10} /> stops</span>
        <LevelMeter level={() => voice.level()} /></p>{/if}
    {:else if take}
      <Take {take} dialogue={block.dialogue} n={n ?? 0} {sounding} note={timingNote(take, block.id, voice)} at={here ? player.at : 0}
        onPlay={play}
        onCurrent={lock.on ? undefined : () => voice.current(dir, block.id, block.dialogue).catch((e) => onNotice(problem("Outdated couldn't be hidden.", 'hiding Outdated on a take', e)))}
        onDrop={lock.on ? undefined : dropTake} />
    {:else if !voice.read && block.dialogue.trim()}
      <Loading text="Reading the take…" />
    {:else if here}
      <p class="take" role="status">
        <span class="bar"><span style:width="{player.at * 100}%"></span></span>
        No take yet · waiting its read time, {clock(player.steps[player.i].seconds)}
      </p>
    {/if}
  </div>
  {/if}
  {#if folded.has('screen')}{@render dot(block.onScreen !== '', 'On screen')}{:else}
    <div>
      {#if visit?.edits && was && was.onScreen !== block.onScreen}{@render before(was.onScreen, 'On screen', n)}{/if}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="screen" onfocusin={(e) => enter(e, 'on_screen', block.onScreen)} onfocusout={(e) => leave(e, block.onScreen)} onclick={(e) => e.target instanceof HTMLTextAreaElement && clickQuote('on_screen', e.target)} onmousemove={(e) => said.length && hover('on_screen', e)}><TextField bind:value={block.onScreen} oninput={onChange} {cite} label="On screen, row {n}" placeholder="What the viewer sees" {equations} quotes={quotesIn('on_screen')} locked={lock.on} /></div>
      {@render started('onScreen', 'On screen')}
    </div>
  {/if}
  {#if folded.has('files')}{@render dot(block.files.length > 0, 'Images & files')}{:else}
    <FilesCell {cite} files={block.files} whole={block} {dir} {root} here={folderName} row={n ?? 0} id={block.id} {onNotice} {came} locked={lock.on} {fitTo} onTimelineFile={(path) => onTimelineFile(block.id, path)}
      onChange={(files, line) => { if (lock.on) return; block.files = files; if (line !== undefined) block.timeline = line; onChange(); }}
      onRemoved={(label, before) => onUndo({ name: label, what: ` removed from row ${n}.`, back: () => { block.files = before; onChange(); } })} />
  {/if}
  {#if flag}
    <div class="flag-note">
      <label>
        <FlagIcon size={13} />
        <input value={flag.text} aria-label="Flag note, row {n}" placeholder="Add a note (optional), e.g. check this fact"
          onchange={(e) => saveNote(e.currentTarget)} onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </label>
      {#if !flag.text}
        <button class="chip" onclick={() => onFlag(block.id, 'Needs a source')}>Needs a source</button>
      {/if}
      <span class="by" data-hide>{flag.who}</span>
      {#if flagCount > 1}
        <span class="steps" role="group" aria-label="Flag {flagAt} of {flagCount}">
          <button data-step="-1" aria-label="Previous flag" title="Previous flag" onclick={() => onStepFlag(-1)}><Icon of={IcChevronLeft} /></button>
          <span>{flagAt} of {flagCount}</span>
          <button data-step="1" aria-label="Next flag" title="Next flag" onclick={() => onStepFlag(1)}><Icon of={IcChevronRight} /></button>
        </span>
      {/if}
      <button class="clear" onclick={() => onFlag(block.id, null)}>Clear</button>
    </div>
  {/if}
  <!-- HP-2: the keys of the row being typed in, in the space the row already has under its words (no row moves). -->
  {#if !lock.on}<div class="keys" style:grid-column="3 / -1"><RowKeys /></div>{/if}
</div>

<!-- A folded column's cell: a grey dot when the row has something in that column, so nothing is hidden silently. -->
{#snippet dot(has: boolean, name: string)}
  <span class="dot">{#if has}<span title="{name} has something here">•</span>{/if}</span>
{/snippet}

<!-- Show the edits (RV-15): the old words in their own line above the box, never inside it, so typing is as ever. -->
{#snippet before(text: string, name: string, n: number | undefined)}
  <p class="was" aria-label="{name} before, row {n}">{#if text}<span data-hide>{@html toHtml(text)}</span>{:else}(empty){/if}</p>
{/snippet}

<!-- Before you started (AP-38, board 54): under a cell you changed, its words as they were when the script was opened,
     plain, in a grey box under the box you type in, with Put it back. None when the cell was empty: nothing to go back to. -->
{#snippet started(field: 'dialogue' | 'onScreen', name: string)}
  {#if !lock.on && start?.[field].trim() && start[field] !== block[field]}
    <div class="start">
      <button class="open" aria-expanded={opened[field]} aria-label="Before you started: row {n} {name}" onclick={() => (opened[field] = !opened[field])}>
        <Icon of={opened[field] ? IcChevronDown : IcChevronRight} /> Before you started
      </button>
      {#if opened[field]}
        <button class="back" aria-label="Put back row {n} {name}" onclick={() => onPutBack(field)}>Put it back</button>
        <p class="old" class:big={field === 'dialogue'} aria-label="Row {n} {name} as it was">{@html toHtml(start[field])}</p>
      {/if}
    </div>
  {/if}
{/snippet}

{#snippet micIcon()}
  <!-- The user's mic, drawn as a shape so it takes the text's colour: a capsule in a cradle on a stand. -->
  <Icon of={IcMic} size={15} />
{/snippet}

<style>
  /* Its columns are set on the element (`columns`), as a folded column is a thin strip. */
  .grid { display: grid; gap: 0 24px; padding-left: 12px; padding-right: 12px; }
  .row { align-items: start; min-height: calc(64px + var(--down, 0px)); padding-top: 20px; padding-bottom: 20px; border-bottom: 1px solid var(--tray); }
  /* The row being played (AU-2). */
  .row.here, .row.lit { border-radius: var(--radius-l); background: var(--accent-tint); }
  .from { margin: -4px -8px; padding: 4px 8px; border: 0; border-radius: var(--radius-m); background: none; color: inherit; font: inherit; }
  .from:hover { background: var(--tray); color: var(--accent); }
  /* The number turns into ▶ while the mouse is anywhere on the row (AU-7), so playing from here can be found. */
  .from .go, .row:hover .from .n { display: none; }
  .row:hover .from .go, .from.paused .go { display: inline-flex; color: var(--accent); }
  .from.paused .n { display: none; }
  .row.here .from { color: var(--accent); }
  .grip { position: absolute; top: 2px; left: -13px; padding: 2px 1px; border-radius: var(--radius-s); color: var(--muted); font-size: var(--text-l); line-height: 1; cursor: grab; opacity: 0.3; touch-action: none; user-select: none; }
  /* Lucide's grip is a square: as narrow as the ⠿ it replaced, so it never covers the number's Play (UI-7). */
  .grip :global(svg) { margin-inline: -4px; pointer-events: none; }
  .row:hover .grip { opacity: 1; }
  /* Faint on every row is the `row-hold` helper (HP-4): off, the grip shows only on the row under the pointer. */
  :global(:root.no-row-hold) .row:not(:hover) .grip { opacity: 0; }
  /* No height of its own: the line sits in the row's bottom padding, and shows only while a text box of the row has the cursor. */
  .keys { height: 0; }
  .row:has(:global(textarea:focus)) .keys :global(.row-keys) { display: flex; transform: translateY(2px); }
  .row.noted { box-shadow: inset 3px 0 0 var(--accent); } /* a Past lessons note on the whole row (WL-2e) */
  .row.carried { background: var(--ground); box-shadow: var(--lift-shadow); cursor: grabbing; }
  .num { position: relative; font-size: var(--text-m); color: var(--muted); padding-top: 3px; }
  /* Row tools sit over the gutter below the number, so they never make a row taller. */
  .num .tools { position: absolute; top: calc(24px + var(--down, 0px)); left: -6px; display: grid; grid-template-columns: 28px 28px; }
  .tools { display: flex; flex-wrap: wrap; gap: 2px; opacity: 0; }
  .row:hover .tools, .row:focus-within .tools { opacity: 1; }
  .tools button { width: 28px; height: 28px; padding: 0; border: 0; border-radius: var(--radius-m); background: none; color: var(--muted); font-size: var(--text-l); }
  .tools button:hover { background: var(--tray); color: var(--ink); }
  .dialogue { font-size: var(--text-3xl); }
  .dot { text-align: center; color: var(--faint); }
  /* The mic sits between the number and the dialogue: grey with no take, blue with one, red while recording. */
  /* Pulled into the gap, so it reads as part of the line it records. */
  .mic-cell { position: relative; justify-self: end; transform: translateX(16px); margin-top: -3px; }
  /* #228: under the mic, placed over the gap so the row is no taller; seen on hover and focus like the row tools. */
  .use-file { position: absolute; top: 30px; left: 2px; display: inline-flex; align-items: center; justify-content: center; width: 24px;
    height: 24px; padding: 0; border: 1px solid var(--line); border-radius: var(--radius-m); background: var(--white); color: var(--muted); opacity: 0; }
  .row:hover .use-file, .row:focus-within .use-file { opacity: 1; }
  .use-file:hover { border-color: var(--line-strong); color: var(--ink); }
  .mic { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0;
    border: 0; border-radius: var(--round); background: none; color: var(--faint); font-size: var(--text-xs); }
  .mic:hover { background: var(--tray); color: var(--muted); }
  .mic.has { color: var(--accent); }
  .mic.on { background: var(--danger); color: var(--white); }
  /* AU-4: recording from the click; a red ring fills round the mic for a second, then ■ is the cue to read. */
  .mic.cue { position: relative; color: var(--danger); }
  .ring { position: absolute; inset: -3px; width: 34px; height: 34px; transform: rotate(-90deg); fill: none;
    stroke: var(--danger); stroke-width: 2.5; stroke-linecap: round; stroke-dasharray: 88; animation: fill-ring 1s linear forwards; }
  @keyframes fill-ring { from { stroke-dashoffset: 88; } to { stroke-dashoffset: 0; } }
  .take { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 6px 0 0; font-size: var(--text-m); color: var(--muted); }
  .take.rec { color: var(--danger); }
  /* A row with no take while the script plays over it; the take's own bar is in Take.svelte. */
  .bar { flex: 0 1 72px; height: 4px; border-radius: var(--radius-s); background: var(--line); overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--faint); }
  .screen { font-size: var(--text-l); color: var(--ink-2); }
  .note { margin: 0 0 8px; font-size: var(--text-m); color: var(--muted); white-space: pre-wrap; }
  /* In the third slot of the tools' top line, clear of the mic; seen on hover and focus, always once flagged. */
  .flag { position: absolute; top: calc(24px + var(--down, 0px)); left: 50px; display: inline-flex; align-items: center; justify-content: center;
    width: 28px; height: 28px; padding: 0; border: 0; border-radius: var(--radius-m); background: none; color: var(--faint); opacity: 0; }
  .row:hover .flag, .flag:focus-visible, .flag.on { opacity: 1; }
  .flag:hover { background: var(--tray); color: var(--ink); }
  .flag.on { color: var(--flag-mark); }
  /* Turn into a section (AP-30): under the flag, seen like the other row tools. */
  .promote { position: absolute; top: calc(54px + var(--down, 0px)); left: 50px; width: 28px; height: 28px; padding: 0; border: 0; border-radius: var(--radius-m);
    background: none; color: var(--muted); font-size: var(--text-l); opacity: 0; }
  .row:hover .promote, .row:focus-within .promote { opacity: 1; }
  .promote:hover { background: var(--tray); color: var(--ink); }
  .row.stepped { border-radius: var(--radius-l); background: var(--flag-tint); }
  /* Review comments (RV-13, board 37): a blue bubble with the count under the number; the tools move down to clear it. */
  .bubble { display: flex; width: fit-content; align-items: center; gap: 3px; min-height: 28px; margin: 4px 0 0 -6px; padding: 0 6px; border: 1px solid var(--accent-line);
    border-radius: var(--radius-m); background: var(--accent-tint); color: var(--accent); font-size: var(--text-s); font-weight: 600; }
  .bubble:hover { border-color: var(--accent); }
  .row.talking { border-radius: var(--radius-l); background: var(--accent-tint); box-shadow: inset 3px 0 0 var(--accent); }
  /* Changed since you last looked (RV-15, board 45): RV-4's blue bar, "Changed" or "New" and who, ✓ Seen under it. */
  .row.visited { box-shadow: inset 4px 0 0 var(--accent); }
  .row.visit-on { background: var(--accent-tint); }
  .mark { display: flex; flex-direction: column; margin-top: 4px; font-size: var(--text-xs); line-height: 1.3; color: var(--muted); }
  .mark b { font-weight: 600; color: var(--accent-dark); }
  .mark span { max-width: 64px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .seen { display: flex; align-items: center; justify-content: center; width: 26px; height: 24px; margin: 2px 0 0 -4px; padding: 0;
    border: 1px solid var(--accent-line); border-radius: var(--radius-m); background: var(--white); color: var(--accent); font-size: var(--text-m); }
  .seen:hover { border-color: var(--accent); }
  .was { margin: 0 0 4px; font-size: var(--text-l); line-height: 1.5; white-space: pre-wrap; color: var(--removed); text-decoration: line-through; }
  /* Before you started (AP-38): small and grey under the cell; the old words read as plainly as the new. */
  .start { display: flex; flex-wrap: wrap; align-items: center; gap: 0 4px; margin-top: 4px; }
  .start button { min-height: 28px; padding: 0 8px; border: 0; border-radius: var(--radius-m); background: none; font-size: var(--text-m); font-weight: 500; }
  .start .open { margin-left: -8px; color: var(--muted); }
  .start .back { color: var(--accent-dark); }
  .start button:hover { background: var(--tray); }
  .old { flex: 1 0 100%; margin: 2px 0 0 -8px; padding: 6px 8px; border-radius: var(--radius-m); background: var(--surface-sunken); color: var(--muted);
    font-size: var(--text-l); line-height: 1.55; white-space: pre-wrap; }
  .old.big { font-size: var(--text-3xl); }
  /* Who says the row (#221; UI-4): a small uppercase name with the speaker's dot above the dialogue, like Review's. */
  .said { position: relative; }
  .speaker { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; min-height: 18px; margin: 0 0 4px; padding: 0;
    border: 0; border-radius: var(--radius-s); background: none; color: var(--muted); font-size: var(--text-s); font-weight: 600;
    letter-spacing: 0.04em; text-transform: uppercase; }
  .speaker:hover:not(:disabled) { color: var(--accent); }
  /* Not named here: in the row's top padding, seen on hover or with the keyboard, so rows never move. */
  .speaker:not(.named) { position: absolute; top: -19px; left: 0; margin: 0; opacity: 0; }
  .row:hover .speaker:not(.named), .speaker:not(.named):focus-visible { opacity: 1; }
  .tint { flex: none; width: 7px; height: 7px; border-radius: var(--round); }
  .speaker .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .speaker .opens { flex: none; font-size: var(--text-xs); }
  .flag-note { grid-column: var(--notes-from) / -1; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 10px;
    padding: 2px 4px 2px 12px; border-radius: var(--radius-l); background: var(--flag-tint); color: var(--flag); font-size: var(--text-m); }
  .flag-note label { display: flex; flex: 1 1 280px; align-items: center; gap: 8px; min-width: 0; }
  .flag-note input { flex: 1; min-width: 0; min-height: 32px; border: 0; background: none; color: var(--ink); font: inherit; font-size: var(--text-l); }
  .flag-note input::placeholder { color: var(--flag); }
  .chip { min-height: 30px; padding: 0 10px; border: 1px solid var(--flag-line); border-radius: var(--pill); background: var(--white); color: var(--flag); font-size: var(--text-m); font-weight: 500; }
  .by { font-size: var(--text-s); }
  .clear { min-height: 30px; padding: 0 10px; border: 0; border-radius: var(--radius-m); background: none; color: var(--flag); font-size: var(--text-m); font-weight: 500; }
  .steps { display: inline-flex; align-items: center; gap: 2px; font-size: var(--text-s); }
  .steps span { min-width: 44px; text-align: center; }
  .steps button { width: 30px; height: 30px; border: 0; border-radius: var(--radius-m); background: none; color: var(--flag); font-size: var(--text-l); }
  .clear:hover, .chip:hover, .steps button:hover { background: var(--flag-tint-strong); }
</style>
