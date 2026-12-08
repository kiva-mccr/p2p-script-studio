<script lang="ts">
  import { loadCites } from '../lib/sources.svelte';
  import { forgetDrafts } from '../lib/drafts';
  import { problem } from '../lib/problems';
  import { onDestroy, onMount, tick, untrack } from 'svelte';
  import { closing } from '../lib/leaving';
  import { assetList, missingFiles } from '../lib/assets';
  import { bringBack } from '../lib/prune';
  import { Player, plan } from '../lib/play.svelte';
  import { playback } from '../lib/speed.svelte';
  import { readClipLengths } from '../lib/cliplength.svelte';
  import { pictureFiles } from '../lib/timeline';
  import { clock, speaking } from '../lib/readtime.svelte';
  import { keep, recall } from '../lib/remember';
  import { takeLength, takesSpeed, VoiceOver } from '../lib/voice.svelte';
  import { addAsset, assetFile } from '../lib/folder';
  import { warmThumbs } from '../lib/preview';
  import { share } from '../lib/share';
  import { shareLink } from '../lib/route';
  import { frontValue, rows, withLine, type Block } from '../lib/script';
  import { backNote, holdEnds, OUTSIDE, recentVersions, reviewEnd, reviewNote, type Version } from '../lib/history';
  import { Saving } from '../lib/saving.svelte';
  import Assets from './Assets.svelte';
  import Comments from './Comments.svelte';
  import SendBack from './SendBack.svelte';
  import type { SentNote } from '../lib/backnotes';
  import Conflict from './Conflict.svelte';
  import Credits from './Credits.svelte';
  import { shownCredits } from '../lib/people';
  import Export, { type Format, type PrintChoices } from './Export.svelte';
  import Header, { type Loose } from './Header.svelte';
  import History from './History.svelte';
  import Planning from './Planning.svelte';
  import Wiki from './Wiki.svelte';
  import { wikiNav } from '../lib/wikinav.svelte';
  import Print from './Print.svelte';
  import Teleprompter from './Teleprompter.svelte';
  import Review from './Review.svelte';
  import { withCaption, type Caption } from '../lib/caption';
  import Tour from './Tour.svelte';
  import Write from './Write.svelte';
  import VisitBar from './VisitBar.svelte';
  import Toasts from './Toasts.svelte';
  import Loading from './Loading.svelte';
  import { sinceVisit, visitKey, type Marks } from '../lib/visit';
  import { VisitMarks } from '../lib/visitmarks.svelte';
  import { reviewCount, seenKey, stamp, writeCount } from '../lib/tabcounts';
  import { addNote, flags, listNotes, threads, withNote, type Attachment, type Field, type Note } from '../lib/comments';
  import { nextOf } from '../lib/quotehit';
  import { autoResolve } from '../lib/autoresolve';
  import { News } from '../lib/news';
  import { Away } from '../lib/away';
  import { Undo, type Offer } from '../lib/undo.svelte';
  import type { Place } from '../lib/steps';
  import { bring, watchScroll } from '../lib/followrow';
  import { floor } from '../lib/floor';
  import { Places } from '../lib/tabplace';
  import { statusAge } from '../lib/statusage';

  // review: opened from a shared link, so it starts on the Review tab (RV-10). tour: in the example only, the guided
  // tour (AP-34), a count that goes up when Take the tour is clicked.
  let { folder, path, name, review = false, tour }: { folder: FileSystemDirectoryHandle; path: string[]; name: string; review?: boolean; tour?: number } =
    $props();

  // The wiki's sources and pages, for citations (AP-8, lib/sources.svelte.ts).
  $effect(() => void loadCites(folder));

  const CHECK_EVERY = 5000; // ms between looks for someone else's save (in the news folder, PF-15)
  // ms between looks while nobody else has the script open (PF-16): 5 s only matters when someone else is in it.
  // Tests use 5 s (playwright.config.ts) and shorten or lengthen it through `alone-every` in this browser's storage.
  const ALONE_EVERY = (() => {
    try {
      return Number(localStorage.getItem('alone-every')) || 30_000;
    } catch {
      return 30_000;
    }
  })();
  // ms between looks at others' takes (PF-8): a round that looks inside the script lists voice/ at most this often.
  // Tests shorten it through `takes-every` in this browser's storage.
  const TAKES_EVERY = (() => {
    try {
      return Number(localStorage.getItem('takes-every')) || 30_000;
    } catch {
      return 30_000;
    }
  })();
  const HERE_EVERY = 60 * 1000; // the "… is editing" file is refreshed this often (PF-18: was 30 s)

  // The script on disk: reading, saving, History and clashes (lib/saving.svelte.ts).
  const file = new Saving(untrack(() => folder), () => name, (message) => (notice = message), () => (readReview(), readCounts())); // a new status entry: Review's notes, the counts and the pill's age (#230)
  const dir = $derived(file.dir);
  const script = $derived(file.script);
  const status = $derived(file.status);
  const clash = $derived(file.clash);
  // Every edit is a step for Ctrl+Z (lib/steps.ts); typing in one box (the input's box) runs on as one step, but a
  // change of formatting (`apart`, from TextField) is a step of its own.
  const changed = (apart?: unknown) => {
    const e = window.event;
    file.edited(e?.type === 'input' && apart !== true ? e.target : undefined);
  };
  const save = () => file.save();
  let missing = $state(false);
  let openFailed = $state(false); // "Opening the script…" stops (AP-75); the message says why
  let notesRead = $state(false); // the comments read once: till then the panels say "Reading comments…", not "No open comments"
  let filesChecked = $state(false); // missing files looked for once (on opening, AP-75)
  let notice = $state('');
  // The last delete (and other undoable steps, UX-1), offered 5 seconds (or until you carry on) so it can be undone.
  const undo = new Undo();
  let printing = $state<(PrintChoices & { version: string }) | null>(null); // the print version, while printing (EX-1)
  let exporting = $state<{ to: Format; version: string } | null>(null); // the export screen (EX-9), in place of the script
  let checker: ReturnType<typeof setInterval> | undefined;
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let mode = $state<'write' | 'review' | 'history' | 'assets'>(untrack(() => review) ? 'review' : 'write');
  // Each tab keeps where you were in it (UX-3, lib/tabplace.md). A jump to a row (a card, a missing file, Find)
  // comes after this, so it wins.
  const places = new Places();
  let placed = untrack(() => mode);
  $effect(() => {
    const now = mode;
    untrack(() => {
      if (now === placed) return;
      placed = now;
      places.go(now);
    });
  });
  $effect(() => () => places.stop());
  // The Files column's paths that aren't in the folder (EX-6): the Assets tab's count and list. Checked again when
  // the files change, when the tab opens and with the 5 s check, since OneDrive may bring a file in at any time.
  let lostFiles = $state<Set<string>>(new Set());
  const fileLines = $derived(script ? JSON.stringify(script.blocks.flatMap((b) => (b.type === 'row' ? b.files : []))) : '');
  $effect(() => {
    if (fileLines) untrack(checkFiles);
  });
  let prompting = $state(false); // the teleprompter is open (EX-2)
  let crediting = $state(false); // the Credits window is open (AP-31)
  let promptFrom = $state(0); // the block it opens at (AU-7)
  let cursorBlock = -1; // the block the cursor was last in, in Write
  // The teleprompter opens at the block the cursor was last in, or else the first one on screen (AU-7). The cursor's
  // block counts even once scrolled away: ⋯ is at the top of the page, so reaching it scrolls the page back up.
  function whereAmI() {
    if (cursorBlock >= 0) return cursorBlock;
    const first = [...document.querySelectorAll<HTMLElement>('[data-block]')].find((el) => el.getBoundingClientRect().top >= 0);
    return first ? Number(first.dataset.block) : 0;
  }
  let notes = $state<Note[]>([]); // comments, replies and resolves (Review)
  let ends = $state<string[]>([]); // sends for review and official versions: holds made before one are over (RV-19)
  const allThreads = $derived(threads(notes, false, ends));
  const openThreads = $derived(allThreads.filter((t) => !t.resolved && !t.held)); // on hold: not counted (RV-19)
  const heldCount = $derived(allThreads.filter((t) => !t.resolved && t.held).length);
  const openCount = $derived(openThreads.length);
  // The side panel (Planning, and in Write Comments, RV-13): open or closed and its tab are this browser's.
  let sideOpen = $state(recall('planning-open') === '1');
  const tabs = ['comments', 'wiki'] as const;
  let sideTab = $state<'planning' | 'comments' | 'wiki'>(tabs.find((t) => t === recall('side-tab')) ?? 'planning');
  // A citation's card opens the wiki at its page (AP-69), in Write's side panel.
  $effect(() => {
    wikiNav.here = mode === 'write';
    return () => (wikiNav.here = false);
  });
  $effect(() => {
    if (wikiNav.seq) untrack(() => ((sideTab = 'wiki'), (sideOpen = true)));
  });
  let talking = $state(''); // the comment being read in Write's Comments tab
  let goTo = $state(0); // bumped on every bubble or quote click, so the same card is scrolled to again (RV-17)
  let talkLit = $state<string[]>([]); // the cards whose quote was clicked in Write (RV-29): all lit
  // A bubble or a quote in Write: the panel opens on Comments at that card. '' (the bubble of the row already chosen,
  // clicked again) lets go of it (issue #235). A quote gives all the comments on its words: the next one is shown.
  function showComment(to: string | string[]) {
    const id = typeof to === 'string' ? to : nextOf(to, talking);
    talkLit = typeof to === 'string' ? [] : to;
    talking = id;
    if (!id) return;
    goTo++;
    sideTab = 'comments';
    sideOpen = true;
  }
  // A card in the panel: Write scrolls to its row.
  // Only when the row isn't already in view (UX-6): picking a card for a row on screen left the page moving.
  function showRow(id: string) {
    places.stop();
    const row = document.querySelector(`[data-row="${id}"]`);
    if (row) bring(row);
  }
  // Flagged rows (AP-9), in row order; kept with the comments.
  const flagged = $derived(flags(notes, script ? rows(script).map((row) => row.id) : []));
  // What is still open, shown before Approve (RV-5, mock-up 20): flags, open comments and suggestions, then missing files.
  const loose = $derived.by(() => {
    const numbers = new Map(script ? rows(script).map((row, i) => [row.id, i + 1]) : []);
    const items: Loose[] = [...flagged.values()].map((f) => ({ id: `flag:${f.row}`, head: 'Flag', who: f.who, after: ` · row ${numbers.get(f.row)}`, text: f.text || 'No note', own: !!f.text }));
    items.push(...allThreads.filter((t) => !t.resolved).map((t) => {
      const n = numbers.get(t.comment.row ?? '');
      const suggestion = t.comment.kind === 'suggestion';
      return { id: t.comment.id, head: suggestion ? 'Suggestion' : 'Comment', who: t.comment.who, after: ` · ${n ? `row ${n}` : 'a deleted row'}${t.held ? ' · on hold' : ''}`,
        text: suggestion ? `“${t.comment.replace}”` : t.comment.text ?? '', own: true };
    }));
    const lost = lostFiles.size;
    if (lost) items.push({ id: '', head: `${lost} ${lost === 1 ? 'file' : 'files'} missing`, text: [...lostFiles].map((f) => f.split('/').pop()).join(', '), own: true });
    return items;
  });
  // Voice-over takes (AU-1): read with the script and with the 5 s check, so others' takes appear.
  const voice = new VoiceOver();
  voice.onLate = () => (notice = 'The take that was kept on this page is saved in the script’s folder now.');
  // The top bar's length (AP-12), beside Saved: "0:04/13:42", the takes so far and the whole script (takes, plus read
  // time for rows with none, as Play times it). With no take yet, only the whole: "13:42". No "1 of 6" (the user's call).
  const taken = $derived(script ? rows(script).filter((row) => voice.takes[row.id]) : []);
  const planned = $derived(script ? plan(script, voice.takes, speaking.wpm) : []);
  const voiceText = $derived.by(() => {
    if (!script) return '';
    const total = planned.reduce((sum, step) => sum + step.seconds, 0);
    if (!taken.length) return total ? clock(total) : '';
    const seconds = taken.reduce((sum, row) => sum + takeLength(voice.takes[row.id]), 0);
    return `${clock(seconds)}/${clock(total)}`;
  });
  // Play the script (AU-2): the rows in order with their takes. In Write and Review (AU-9), with or without takes
  // (SB-22): rows with none wait in silence for their read time or placeholder length.
  const player = new Player();
  const canPlay = $derived((mode === 'write' || mode === 'review') && !clash && planned.length > 0);
  $effect(() => {
    if (!canPlay || voice.recording || voice.playing) untrack(() => player.stop());
  });
  // A new speed (AU-15) reaches the take playing at once.
  $effect(() => {
    void playback.rate;
    untrack(() => player.retime());
  });
  // Words lit as they're spoken (AU-14): every take is heard once, in Write, as soon as it is there (just recorded, or
  // never heard), so Play only reads the times kept with it. Takes for cuts on a word (SB-8) are among them.
  // A clip longer than its row runs on (SB-20): the script's videos' lengths, read once each while it is open, for
  // the timeline, Play and the exports. Read again only when the script's list of videos changes.
  const videos = $derived(script ? [...new Set(rows(script).flatMap((r) => pictureFiles(r).filter((p) => p.video).map((p) => p.path)))].join('\n') : '');
  $effect(() => {
    if (videos && dir) untrack(() => readClipLengths(dir!, script!));
  });
  const toHear = $derived(mode === 'write' && !clash ? taken.filter((row) => !voice.takes[row.id].words && row.id !== voice.recording).map((row) => row.id).join(' ') : '');
  $effect(() => {
    if (toHear && dir) voice.hearAll(dir, toHear.split(' '));
  });
  // One player for every ▶ (AU-13): it makes its plan from here each time it starts. Rows with no take last their
  // read time at the speaking speed (Settings, shared with the teleprompter).
  player.source = () => {
    if (!script || !dir || !canPlay) return null;
    voice.stopPlaying();
    return { dir, steps: planned, takes: voice.takes };
  };
  // From the top (or pause and carry on), or from a row (its number, the timeline's Play from here).
  function play(from?: string) {
    return from === undefined ? player.playPause() : player.playFrom(from);
  }
  // Playing lets go of the comment being read in Write (#186): its row's highlight and the playing row's lit together.
  $effect(() => {
    if (player.on) untrack(() => (talking = ''));
  });
  // Scrolling yourself while it plays stops the page following the row (UX-12, board 74); a button goes back.
  $effect(() => watchScroll(player));
  let playingAway = $state<'' | 'up' | 'down'>(''); // where the playing row is when it is out of view
  function lookForRow() {
    const id = player.row.replace(/^(hold|placeholder):/, '');
    const el = id && document.querySelector(`[data-row="${id}"], [data-play="${id}"]`);
    if (!el) return void (playingAway = '');
    const { top, bottom } = el.getBoundingClientRect();
    const ceiling = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 0;
    playingAway = bottom < ceiling ? 'up' : top > floor() ? 'down' : ''; // below the drawer's top is out of view (SB-4)
  }
  $effect(() => {
    void player.row;
    if (!player.following) lookForRow();
  });
  const playingNumber = $derived.by(() => {
    const id = player.row.replace(/^(hold|placeholder):/, '');
    const at = script ? rows(script).findIndex((r) => r.id === id) : -1;
    return at + 1;
  });
  function backToPlaying() {
    player.following = true;
    const id = player.row.replace(/^(hold|placeholder):/, '');
    const el = document.querySelector(`[data-row="${id}"], [data-play="${id}"]`);
    if (el) bring(el);
  }

  // Space plays and pauses from the playhead, starting from the top if stopped (AU-13); Esc stops. Not while typing
  // (Space on a button is that button's), and not in a dialog.
  function playKeys(event: KeyboardEvent) {
    const el = event.target as HTMLElement;
    // Esc while the ring fills round the mic throws the new take away (AU-4).
    if (event.key === 'Escape' && voice.cue) return void voice.cancel();
    if (!canPlay || prompting || crediting || exporting || printing || event.ctrlKey || event.metaKey || event.altKey || el.closest?.('input, textarea, select, [contenteditable], dialog, [role="dialog"]')) return;
    if (event.key === 'Escape' && player.started) player.stop();
    else if (event.key === ' ' && !el.closest?.('button, a') && !voice.recording) {
      event.preventDefault();
      player.playPause();
    }
  }
  let finding = $state(false); // the find and replace bar in Write (AP-32)

  // What changed since you last looked (RV-15, board 45, lib/visitmarks.svelte.ts): worked out once on opening.
  const visits = new VisitMarks(() => script);
  const marks = $derived(visits.marks);

  const title = $derived(script ? frontValue(script.front, 'title') || path.at(-1) : path.at(-1));

  onMount(async () => {
    const opened = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    try {
      await news.look(); // before reading, so a note written meanwhile is caught by the first check
      if (!(await file.open(path))) return void (missing = true);
      const key = visitKey(folder.name, path);
      const before = recall(key);
      keep(key, opened);
      // Comments, takes and missing files are read at once; each place shows a spinner till its own is in (AP-75).
      const d = file.dir;
      const reading = d ? listNotes(d).catch(() => []) : Promise.resolve([]);
      const takes = d ? voice.load(d) : Promise.resolve();
      void checkFiles().finally(() => (filesChecked = true));
      if (d && file.script) visits.visit = sinceVisit(await recentVersions(d, before).catch(() => []), file.script, before, name);
      notes = await reading;
      notesRead = true;
      await readCounts();
      await takes;
      if (d) void voice.levelAll(d); // takes from before AU-11 even out too
      takesAt = Date.now();
      // Half a tick of slack: roundAt is set a moment after its tick, so `>= ALONE_EVERY` alone would skip one more tick.
      checker = setInterval(() => (file.editors.length || Date.now() - roundAt >= ALONE_EVERY - CHECK_EVERY / 2) && checkOutside(), CHECK_EVERY);
      heartbeat = setInterval(() => away.away || file.here(), HERE_EVERY);
      unlisten = away.listen();
      if (d && file.script) {
        const paths = assetList(file.script).filter((a) => a.kind === 'path').map((a) => a.target);
        void warmThumbs(d.name, paths, (p) => assetFile(d, p), warming.signal);
      }
    } catch (e) {
      openFailed = true;
      notice = problem("The script couldn't be opened. If the shared folder is still syncing, wait a moment and reload.", 'opening the script', e);
    }
  });

  const warming = new AbortController(); // this script's small picture copies, made after it opens (PF-21)
  onDestroy(() => {
    warming.abort();
    lookAt(mode);
    voice.stopPlaying();
    voice.onLate = undefined; // a kept take is still tried again after leaving, without a message
    player.stop();
    clearInterval(checker);
    clearInterval(heartbeat);
    unlisten();
    const d = file.dir;
    const who = name; // read now: leaving the example takes the props away before leave() is done
    closing(file.leave().finally(() => file.here(true, who, d))); // "Sam was here" for the others (AP-37)
  });

  // The newest mode asked for: Review or History, shown only once what is waiting is saved, never replaces a mode
  // picked meanwhile (History then straight to Write stayed on History).
  let asked = 0;
  let going = $state<'' | 'review' | 'history'>(''); // the tab asked for while that save is written: its spinner (AP-75)
  function switchMode(to: typeof mode) {
    if (to === 'review') return showReview();
    if (to === 'history') return showHistory();
    asked++;
    going = '';
    mode = to;
    if (to === 'assets') checkFiles();
  }

  async function showHistory() {
    const ask = ++asked;
    going = 'history';
    await file.leave();
    if (dir) notes = await listNotes(dir).catch(() => notes);
    if (ask === asked) (mode = 'history'), (going = '');
  }

  // From History (RV-6): a still-open comment, in Review.
  async function openComment(id: string) {
    await showReview();
    await tick();
    showLoose(id);
  }

  // Restore (History) with Undo (UX-11): Undo puts back the script as it was, as an ordinary save.
  async function restore(version: Version) {
    const before = await file.restore(version);
    if (before === null) return;
    const when = new Date(version.when).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    undo.offer({ what: `Restored the version from ${when.replace(' AM', ' am').replace(' PM', ' pm')}. Undo goes back to what you had.`,
      back: () => file.putBack(before) });
    switchMode('write');
  }

  // Flags a row with a note (AP-9), or clears its flag (null). Each is a Ctrl+Z step (UX-15): back to the flag as it was.
  const setFlag = (row: string, text: string | null) => note(text === null ? { kind: 'unflag', row } : { kind: 'flag', row, text });
  async function flag(row: string, text: string | null) {
    const was = flagged.get(row)?.text ?? null;
    const done = await setFlag(row, text);
    if (done && was !== text) file.steps.act({ row, back: () => setFlag(row, was), again: () => setFlag(row, text) });
    return done;
  }

  // A comment, reply, resolve or reopen, in this person's name. Returns false if it couldn't be written.
  // `files` are new files attached to it (RV-11).
  async function note(entry: Omit<Note, 'v' | 'id' | 'when' | 'who'>, files: File[] = []): Promise<boolean> {
    const at = dir;
    if (!at) return false;
    try {
      // Straight onto the screen: the folder isn't listed again (slow on a far drive); the check brings others' notes.
      const added = await addNote(at, { ...entry, who: name }, undefined, files);
      if (dir === at) notes = withNote(notes, added);
      return true;
    } catch (e) {
      notice = problem("That couldn't be saved. If the shared folder is still syncing, wait a moment and try again.", 'saving a comment', e);
      return false;
    }
  }

  // A save that deleted a row or replaced the words a comment is on resolves those comments, keeping what was there;
  // one that brings it back reopens them (RV-24, lib/autoresolve.ts).
  file.saved = (before, after) => {
    const at = dir;
    const entries = at ? autoResolve(allThreads, before, after, name) : [];
    if (!at || !entries.length) return;
    (async () => {
      for (const entry of entries) {
        const added = await addNote(at, entry);
        if (dir === at) notes = withNote(notes, added);
      }
    })().catch((e) => (notice = problem("The comments on what you deleted or replaced couldn't be marked resolved. Resolve them in Comments instead.", 'resolving comments', e)));
  };

  // An accepted suggestion (or its Undo): `from` becomes `to` in the row's field, then saved as usual.
  function apply(row: string, field: Field, from: string, to: string): boolean {
    const block = script?.blocks.find((b) => b.type === 'row' && b.id === row);
    if (!block || block.type !== 'row' || field === 'files') return false;
    const key = field === 'on_screen' ? 'onScreen' : 'dialogue';
    if (!from || !block[key].includes(from)) {
      notice = 'That text has changed since the suggestion was made. Change it in Write instead.';
      return false;
    }
    block[key] = block[key].replace(from, to);
    changed();
    return true;
  }

  // The text over the timeline's preview (SB-23), from Review: kept in the script's front matter, saved as usual.
  function setCaption(caption: Caption) {
    if (!script) return;
    script.front = withCaption(script.front, caption);
    changed();
  }

  // "Use in script" (RV-12, board 49): a file on a comment is copied from .studio/files/ into assets/ (a name already
  // there gets " 2") and added under the row's files, saved as usual. `came` names where it came from, under its chip.
  let came = $state<{ row: string; line: string; from: string } | null>(null);
  async function useFile(row: string, item: Attachment, from: string): Promise<boolean> {
    const block = script?.blocks.find((b) => b.type === 'row' && b.id === row);
    if (!dir || !block || block.type !== 'row') return false;
    const file = await assetFile(dir, item.path);
    if (!file) {
      notice = `${item.name} isn't here yet. If it was just added, the shared folder may still be syncing.`;
      return false;
    }
    try {
      const line = await addAsset(dir, new File([file], item.name, { type: file.type }));
      block.files = withLine(block.files, line);
      came = { row, line, from };
      changed();
      return true;
    } catch (e) {
      notice = problem("The file couldn't be copied into the script's folder.", 'copying a file into the script', e);
      return false;
    }
  }

  // Review status (RV-3): draft → in review → approved, or sent back to draft. Saved at once, with a History entry.
  const reviewStatus = $derived(script ? frontValue(script.front, 'status') || 'draft' : 'draft');
  // Read from History when Review opens, and again after a status change: the note sent with it for review
  // (RV-8, only while it is in review), and the version from when the last review ended (RV-4). In Write, the send
  // back (RV-13) while it is a draft again: its note tops the Comments tab, which opens by itself the first time this
  // browser sees a send back by someone else.
  let sent = $state<Version>();
  let reviewedAt = $state<Version>();
  // RV-15's bar: in Write, and in Review only when that has no "What's changed" round of its own (RV-4).
  const showVisit = $derived(!!marks && (mode === 'write' || (mode === 'review' && !reviewedAt)));
  let back = $state<Version>();
  let reading = 0; // only the newest read counts: an older one can finish later
  function readReview() {
    const n = ++reading;
    const [m, status] = [mode, reviewStatus];
    if ((m !== 'review' && m !== 'write') || !dir) return void ((sent = undefined), (reviewedAt = undefined), (back = undefined));
    recentVersions(dir)
      .then((versions) => {
        if (n !== reading) return;
        ends = holdEnds(versions);
        sent = m === 'review' && status === 'in review' ? reviewNote(versions) : undefined;
        reviewedAt = m === 'review' ? reviewEnd(versions) : undefined;
        back = m === 'write' && status === 'draft' ? backNote(versions) : undefined;
        if (back && back.who !== name && recall('seen-back') !== back.id) {
          keep('seen-back', back.id);
          sideTab = 'comments';
          sideOpen = true;
        }
      })
      .catch(() => {});
  }
  $effect(readReview);

  // Tab counts (RV-21, board 57): what's new for you on Write and Review since you last had each open here. The tab
  // you are on never shows one; leaving it, or the script, marks it seen (kept in this browser only).
  const seen = $state({ write: recall(seenKey('write', untrack(() => folder.name), untrack(() => path))),
    review: recall(seenKey('review', untrack(() => folder.name), untrack(() => path))) });
  let versions = $state<Version[]>([]);
  let reviewNew = $state(0);
  const writeNew = $derived(writeCount(versions, allThreads, reviewStatus, name, seen.write));
  // How long it has been in review or approved (#230): worked out again at each check, which brings a new `seen`.
  const stateAge = $derived.by(() => (void file.seen, statusAge(versions, reviewStatus, Date.now())));
  function lookAt(tab: string) {
    if (tab !== 'write' && tab !== 'review') return;
    seen[tab] = stamp();
    keep(seenKey(tab, folder.name, path), seen[tab]);
  }
  // `listed`: History as the check's own sync just listed it (PF-8), so a round lists it once.
  async function readCounts(listed?: Version[] | null) {
    const [d, s] = [file.dir, file.script];
    if (!d || !s) return;
    versions = listed ?? (await recentVersions(d).catch(() => versions));
    reviewNew = reviewCount(versions, s, reviewStatus, name, seen.review);
  }
  let shown = ''; // the tab last marked seen
  $effect(() => {
    const m = mode;
    void [reviewStatus, dir];
    untrack(() => {
      if (m !== shown) (lookAt(shown), lookAt(m), (shown = m));
      readCounts();
    });
  });
  async function setStatus(to: 'draft' | 'in review' | 'approved', note: string, message = '', sentNotes: SentNote[] = []) {
    await file.setStatus(to, note, message, sentNotes);
    // Sent back or approved: your unsent drafts in Review are over (RV-32, the user's rule).
    if (dir && (to === 'approved' || note === 'Sent back to writer')) await forgetDrafts(dir);
  }
  // Send back (#248): your note, kept while the page is open, and the round's start, after which others' notes count.
  let backDraft = $state('');
  const roundFrom = $derived(versions.findLast((v) => v.kind === 'review' && v.note === 'Sent for review')?.when ?? '');

  async function showReview() {
    const ask = ++asked;
    going = 'review';
    await file.leave();
    if (ask === asked) (mode = 'review'), (going = '');
  }

  async function checkFiles() {
    if (!dir || !script) return;
    let lost = await missingFiles(dir, assetList(script)).catch(() => lostFiles);
    // A file moved out to removed/ (AS-3) that a row names again (a teammate's row saved after, a row brought back)
    // goes back to assets/ on its own.
    if (lost.size && (await bringBack(dir, lost).catch(() => false))) lost = await missingFiles(dir, assetList(script)).catch(() => lost);
    if ([...lost].join('\n') !== [...lostFiles].join('\n')) lostFiles = lost;
  }

  // From the list before Approve (RV-5): to that comment in Review, or to the Assets tab for missing files.
  async function showLoose(id: string) {
    if (!id) return switchMode('assets');
    if (id.startsWith('flag:')) {
      switchMode('write');
      await tick();
      places.stop();
      const row = document.querySelector(`[data-row="${id.slice(5)}"]`);
      row?.scrollIntoView({ block: 'center' });
      return row?.querySelector<HTMLElement>('.flag-note input')?.focus({ preventScroll: true });
    }
    const card = document.querySelector<HTMLElement>(`article[data-id="${id}"]`);
    card?.scrollIntoView({ block: 'center' });
    card?.click(); // marks it, and its quote, as the one being read
  }

  // From the Assets tab: back to Write, at that row.
  async function jump(row: number) {
    switchMode('write');
    await tick();
    places.stop();
    const field = document.querySelector<HTMLElement>(`[aria-label="Dialogue, row ${row}"]`);
    field?.scrollIntoView({ block: 'center' });
    field?.focus({ preventScroll: true });
  }

  // The 5 s check (every 30 s while nobody else has the script open, PF-16): who else is here, then, only when the news folder has a note about this script from someone else
  // (PF-15) or a full look is due (every 2 minutes), missing files, takes, comments, someone else's save and the plan.
  // One at a time: on a slow drive a round can take longer than 5 s, and rounds piling up kept the folder busy.
  const news = new News(untrack(() => folder));
  // Away (PF-14): 2 minutes with no touch and nothing playing stops the check and the "… is editing" file; the first
  // touch rejoins and catches up at once.
  const away = new Away(() => void file.back().then(checkOutside), () => player.on || !!voice.recording || !!voice.playing || prompting);
  let unlisten = () => {};
  let checking = false;
  let again = false; // a note came last round: looked once more, in case the file it names came in after it
  let looks = $state(0); // rounds that looked inside the script, for the planning panel
  let takesAt = 0; // when voice/ was last listed
  let takesDue = false; // a round looked inside since then: voice/ is listed once TAKES_EVERY has passed
  let roundAt = 0; // when the last round started: alone, the next comes ALONE_EVERY after it (PF-16)
  async function checkOutside() {
    if (checking || !file.dir || document.hidden || away.away || !(await file.checkAccess())) return;
    checking = true;
    roundAt = Date.now();
    try {
      await file.readEditors();
      const fresh = await news.look(true);
      const noted = !!fresh?.has(file.dir.name);
      if (fresh && !noted && !again) return void (await takesIfDue(file.dir));
      again = noted;
      looks++;
      takesDue = true;
      const files = checkFiles();
      await takesIfDue(file.dir);
      const next = await listNotes(file.dir).catch(() => notes);
      if (next.length !== notes.length || next.some((n, i) => n.id !== notes[i].id)) notes = next;
      await file.sync();
      await readCounts(file.listed());
      await files;
    } finally {
      checking = false;
    }
  }

  // Others' takes (PF-8): at most every TAKES_EVERY, and only after a round that looked inside (a note, or the full
  // look). Your own take is in `voice.takes` the moment it is saved.
  async function takesIfDue(dir: FileSystemDirectoryHandle) {
    if (!takesDue || voice.recording || Date.now() - takesAt < TAKES_EVERY) return;
    takesDue = false;
    takesAt = Date.now();
    await voice.load(dir);
    void voice.levelAll(dir);
  }

  // A row or section was deleted in Write (or a paste made rows): the blocks as they were, for Undo.
  // Saved at once, so a deleted row's comments are resolved (RV-24) as it goes, and reopened as Undo brings it back.
  // Each delete in a row of them can be undone in turn (the user, 2026-12-04): Undo takes back the newest through the
  // Ctrl+Z steps, then offers the one before it, for as long as each is the next step back (nothing else done between).
  let deletes: { what: string; blocks: Block[]; mark?: object }[] = [];
  function deleted(blocks: Block[], what: string) {
    const was = file.steps.top;
    const entry: (typeof deletes)[number] = { what, blocks };
    deletes = [...deletes.slice(-299), entry];
    offerDelete(entry);
    // Write notes the step (onChange) just after telling us; its mark is the newest step then, if one was made.
    queueMicrotask(() => {
      const top = file.steps.top;
      if (top !== was) entry.mark = top;
      void save();
    });
  }

  function offerDelete(entry: (typeof deletes)[number]) {
    undo.offer({ what: entry.what, back: async () => {
      if (!script) return;
      deletes = deletes.filter((d) => d !== entry);
      if (entry.mark && file.steps.top === entry.mark) {
        await step(true);
        const before = deletes.at(-1);
        if (before?.mark && file.steps.top === before.mark) offerDelete(before);
        else deletes = [];
      } else {
        // Something else was done since (or the step was already undone): the blocks as they were, as before.
        deletes = [];
        script.blocks = entry.blocks;
        changed();
      }
      void save();
    } });
  }

  // Ctrl+Z or Ctrl+Y in Write: the toast's Undo would now put back the wrong thing, so it goes. A take or a flag
  // (an act) is run here; Write is told its row, to scroll to.
  async function step(back: boolean): Promise<Place | { row: string } | null> {
    const got = file.step(back);
    if (got === 'clash') notice = "That can't be undone: someone else has changed the same place since.";
    if (!got || got === 'clash') return null;
    undo.clear();
    if ('index' in got) return got;
    try {
      await (back ? got.back() : got.again());
    } catch (e) {
      notice = problem("That couldn't be undone. If the shared folder is busy, wait a moment and try again.", 'undoing', e);
    }
    return got.row ? { row: got.row } : null;
  }

  // The Undo toast (lib/undo.svelte.ts). An offer that can be done again (a take) is also a Ctrl+Z step; its Undo
  // button then takes that step back, so Ctrl+Y can bring it again.
  function offer(o: Offer) {
    if (!o.again) return undo.offer(o);
    const act = { back: async () => o.back(), again: o.again, row: o.row };
    file.steps.act(act);
    undo.offer({ ...o, back: async () => void (file.steps.isLast(act) ? await step(true) : await o.back()) });
  }

  function undoNow() {
    undo.take().catch((e) => (notice = problem("That couldn't be undone. If the shared folder is busy, wait a moment and try again.", 'undoing', e)));
  }

  // Print (EX-1): saves what is waiting, then shows the print version and opens the browser's print window once its
  // images and equations are in. The version is "v3" only while the script is still that official version.
  async function print(choices: PrintChoices) {
    if (!script || !dir || printing) return;
    printing = { ...choices, version: await file.version() };
  }

  // Export (EX-9): saves what is waiting, then opens the export screen on that format, in place of the script.
  async function openExport(to: Format) {
    if (!script) return;
    player.stop();
    exporting = { to, version: await file.version() };
  }

  // Copy for Teams (EX-10): saves what is waiting, then the script's facts as a short message (lib/share.ts).
  async function shareNow() {
    if (!script) throw new Error('No script');
    const v = await file.version();
    const newest = dir ? (await recentVersions(dir).catch(() => [])).at(-1) : undefined;
    const who = newest && newest.who !== OUTSIDE ? newest.who : '';
    const voiced = script.blocks.filter((b) => b.type === 'row' && voice.takes[b.id]).length;
    return share({ title: title ?? '', link: shareLink(location.href), status: reviewStatus, version: v, who, when: newest ? Date.parse(newest.when) : 0,
      open: openCount, voice: voiced }, script);
  }

  // Ctrl+S saves now (FX-2), never the browser's Save page window.
  function saveKey(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 's') return;
    e.preventDefault();
    if (status === 'waiting' || status === 'failed') save();
  }

  // Ctrl+F in Review: Find and replace is Write's, so go there and open it (UX-13, board 75). Write catches it itself.
  function findKey(e: KeyboardEvent) {
    if (mode !== 'review' || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'f') return;
    e.preventDefault();
    switchMode('write');
    finding = true;
  }

  // Leaving saves what is waiting. Only a failed save or a lost OK, which would lose work, asks the browser to hold the page.
  function beforeUnload(event: BeforeUnloadEvent) {
    if (status === 'failed' || status === 'locked') return void (file.leave(), event.preventDefault());
    file.leave().finally(() => file.here(true)); // best effort: a tab closing may not finish it ("last seen" then)
  }
</script>

<svelte:window onscroll={() => (places.note(mode, scrollY), player.started && !player.following && lookForRow())} onbeforeunload={beforeUnload} onafterprint={() => (printing = null)} onkeydown={(e) => (saveKey(e), findKey(e), playKeys(e))}
  onkeydowncapture={(e) => undo.carryOn(e)} onclickcapture={(e) => undo.carryOn(e)} />
<svelte:document onfocusin={(e) => { const at = (e.target as HTMLElement).closest?.<HTMLElement>('[data-block]'); if (at) cursorBlock = Number(at.dataset.block); }} onvisibilitychange={() => (document.hidden ? status === 'waiting' && save() : away.away ? away.touch() : checkOutside())} />

{#if prompting && script}
  <Teleprompter {script} from={promptFrom} onClose={() => (prompting = false)} />
{/if}

{#if crediting && script}
  <Credits root={folder} bind:script={() => script!, (s) => (file.script = s)} me={name} onChange={changed} onClose={() => (crediting = false)} />
{/if}

{#if printing && script && dir}
  <Print {script} {dir} title={title ?? ''} version={printing.version} column={printing.column} lines={printing.lines} scale={printing.scale / 100} hidden={printing.hidden} landscape={printing.landscape} credits={printing.credits ? shownCredits(script.front) : []} citeMarks={printing.citeMarks} citeSources={printing.citeSources} onReady={() => window.print()} />
{/if}

{#if player.started && !player.following && playingAway && playingNumber}
  <!-- Under the top bar, clear of the timeline drawer and the messages at the bottom (UX-12, board 74). -->
  <button class="back-to-row" onclick={backToPlaying}>{playingAway === 'up' ? '↑' : '↓'} Back to row {playingNumber}</button>
{/if}
<Toasts undoShown={undo.shown} onUndo={undoNow} bind:notice />

{#if exporting && script && dir}
  <Export {script} {dir} folder={folder.name} title={title ?? ''} version={exporting.version} start={exporting.to} missing={lostFiles} onPrint={print} onBack={() => (exporting = null)} />
{:else}
{#snippet backMenu(close: () => void)}
  {#if dir}
    <SendBack {dir} me={name} since={roundFrom} bind:text={backDraft}
      onSend={(message, sentNotes) => (close(), (backDraft = ''), setStatus('draft', 'Sent back to writer', message, sentNotes))} />
  {/if}
{/snippet}
<Header folder={folder.name} root={folder} title={title ?? ''} ready={!!script} {mode} writeCount={mode === 'write' ? 0 : writeNew} reviewCount={mode === 'review' ? 0 : reviewNew} {loose} missingCount={lostFiles.size} {filesChecked} {going} {voiceText} voiceWpm={takesSpeed(voice.takes)} editors={file.editors} seen={file.seen} folding={file.folding} {reviewStatus} {stateAge} {heldCount} {status} problem={file.problem}
  play={canPlay ? { time: player.started ? `${clock(player.time)} / ${clock(player.total)}` : '', on: player.on, only: player.only ? playingNumber : 0 } : null} onPlay={() => play()} onStop={() => player.stop()}
  onMode={switchMode}
  onAllow={() => file.allow()} onStatus={setStatus} onLoose={showLoose} onExport={openExport} onShare={shareNow} nextVersion={(series) => file.nextVersion(series)} {backMenu} onFind={() => (switchMode('write'), (finding = true))} onCredits={() => (crediting = true)} onPrompt={() => (status === 'waiting' && save(), player.stop(), (promptFrom = whereAmI()), (prompting = true))} />

<div class="page">
<main aria-busy={!!script && (!notesRead || !voice.read)}>
  {#if missing}
    <div class="empty">
      <h1>No script called "<span data-hide>{path.join(' / ')}</span>"</h1>
      <p>It isn't in <span data-hide>{folder.name}</span>. It may have been renamed, or the shared folder may still be bringing it to this computer.</p>
      <p><a href="#/">Back to the list</a></p>
    </div>
  {:else if clash}
    <Conflict clashes={clash.merged.clashes} heading={clash.heading} mineLabel={clash.mineLabel}
      theirsLabel={clash.theirsLabel} combined={clash.combined} name={clash.name} onSave={(picks) => file.resolve(picks)} />
  {:else if script && dir && mode === 'review'}
    {#if showVisit && marks}{@render visitBar(marks)}{/if}
    <Review {dir} root={folder} {script} {notes} {notesRead} {ends} {flagged} me={name} {sent} {reviewedAt} visit={reviewedAt ? null : marks} {voice} {player} {canPlay} onPlayFrom={play} onNotice={(m) => (notice = m)} onAdd={note} onApply={apply} onCaption={setCaption} />
  {:else if script && dir && mode === 'assets'}
    <Assets bind:script={() => script!, (s) => (file.script = s)} {dir} root={folder} missing={lostFiles} checked={filesChecked} onJump={jump} onNotice={(m) => (notice = m)} onChange={changed} onUndo={offer} />
  {:else if script && dir && mode === 'history'}
    <History {dir} {notes} onRestore={restore} onPublish={(official) => file.publish(official)} onOpen={openComment} />
  {:else if script && dir}
    {#if showVisit && marks}{@render visitBar(marks)}{/if}
    <Write bind:script={() => script!, (s) => (file.script = s)} bind:finding {dir} root={folder} folderName={path[0]} {voice} {player} canPlay={canPlay} onPlayFrom={play} {name} {flagged} onFlag={flag} onChange={changed} onDeleted={deleted} onUndo={offer} onStep={step} onAct={(a) => file.steps.act(a)} onNotice={(m) => (notice = m)}
      talk={openThreads} {talking} onTalk={showComment} visit={marks} {came} started={file.started.rows} />
  {:else if !openFailed}
    <Loading text="Opening the script…" big />
  {/if}
</main>
{#snippet visitBar(shown: Marks)}
  <VisitBar visit={shown} left={visits.seen.size > 0} at={visits.ids.indexOf(visits.on)} bind:edits={visits.edits} onStep={(by) => visits.step(by)}
    onDone={() => visits.done()} />
{/snippet}
{#if script && dir && !clash && (mode === 'write' || mode === 'review')}
  <Planning {dir} {looks} review={mode === 'review'} bind:open={sideOpen} bind:tab={sideTab} count={notesRead ? openCount : null} comments={mode === 'write' ? comments : undefined} wiki={mode === 'write' ? wikiPanel : undefined} />
{/if}
{#if tour !== undefined && script && dir && !clash && !printing && !exporting}<Tour tab={mode} again={tour} />{/if}
{#snippet wikiPanel()}<Wiki root={folder} me={name} />{/snippet}
{#snippet comments()}
  {#if script && dir}
    <Comments {dir} {script} {notes} ready={notesRead} {ends} me={name} {back} {looks} bind:active={() => talking, (id) => ((talking = id), (talkLit = []))} lit={talkLit} {goTo} onAdd={note} onApply={apply} onShow={showRow} onUse={useFile} />
  {/if}
{/snippet}
</div>
{/if}
<style>
  .back-to-row { position: fixed; z-index: 6; left: 50%; top: calc(var(--bar-h, 0px) + 12px); transform: translateX(-50%); min-height: 40px;
    padding: 0 16px; border: 1px solid #d6e0f7; border-radius: 999px; background: var(--ground); color: var(--accent); font-size: 14px;
    font-weight: 500; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1); }
  .page { display: flex; }
  main { flex: 1; max-width: 1180px; margin: 0 auto; padding: 32px 16px 64px; }
  /* With the timeline's drawer (Write, Review), the drawer is the end of the page: no room below it, or scrolled to
     the end it rested 64 px above the window's bottom, as if half open (#187). */
  main:has(:global(.timeline)) { padding-bottom: 0; }
  .empty { text-align: center; padding-top: 10vh; }
  .empty h1 { margin: 0 0 8px; font-size: 22px; font-weight: 600; }
  .empty p { margin: 0 auto 12px; max-width: 460px; color: var(--muted); line-height: 1.5; }
</style>
