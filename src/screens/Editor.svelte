<script lang="ts">
  import Icon from './Icon.svelte';
  import IcArrowDown from '@lucide/svelte/icons/arrow-down';
  import IcArrowUp from '@lucide/svelte/icons/arrow-up';
  import { meet } from '../lib/help.svelte';
  import { asking } from '../lib/lessons.svelte';
  import LessonSave from './LessonSave.svelte';
  import { opens } from '../lib/opening.svelte';
  import { keys } from '../lib/keys';
  import { sense, sensors } from '../lib/sense';
  import { loadCites } from '../lib/sources.svelte';
  import { forgetDrafts } from '../lib/drafts';
  import { problem } from '../lib/problems';
  import { onDestroy, onMount, tick, untrack } from 'svelte';
  import { typing } from '../lib/typingcell.svelte';
  import { assetList, missingFiles } from '../lib/assets';
  import { drive } from '../lib/drive.svelte';
  import { bringBack } from '../lib/prune';
  import { Playing } from '../lib/playing.svelte';
  import { takePlayer } from '../lib/takesound';
  import { playback } from '../lib/speed.svelte';
  import MediaPlayer from './MediaPlayer.svelte';
  import OlderSave from './OlderSave.svelte';
  import { forgetVideos } from '../lib/videokeep.svelte';
  import { clock } from '../lib/time';
  import { keep, recall } from '../lib/remember';
  import { takesSpeed } from '../lib/voice.svelte';
  import { addAsset, assetFile, newestAsset } from '../lib/folder';
  import { forgetMade } from '../lib/madepics';
  import { warmThumbs } from '../lib/preview';
  import { share } from '../lib/share';
  import { shareLink, type Seek } from '../lib/route';
  import { frontValue, parseVersion, rows, withLine, type Script } from '../lib/script';
  import { renameInRows } from '../lib/naming';
  import { carryOnSplit, comeAlong } from '../lib/comealong';
  import { backNote, holdEnds, isSend, listVersions, officialName, ofBranch, OUTSIDE, putVersionBack, recentVersions, reviewEnd, reviewNote, takeVersion, unchanged, type Version } from '../lib/history';
  import { Session } from '../lib/session.svelte';
  import { arrivedOnHistory, arriveOnHistory, arrivedOnReview, arriveOnReview, chooseBranch, chosenBranch, closeBranch, land, landed, leaveRemoved, listBranches, removeBranch, removedLeft, renameBranch, reviewed, splitOff, stillEmpty, wasRemoved, WORKING, type Branch, type Removed, type Reviewed } from '../lib/branches';
  import Assets from './Assets.svelte';
  import Comments from './Comments.svelte';
  import SendBack from './SendBack.svelte';
  import type { SentNote } from '../lib/backnotes';
  import Conflict from './Conflict.svelte';
  import { shownCredits } from '../lib/people';
  import type { Board, Format, PrintChoices } from './Export.svelte';
  import Header, { type Loose } from './Header.svelte';
  import Planning from './Planning.svelte';
  import { Docks } from '../lib/docks.svelte';
  import { Plugged, plugging } from '../lib/plugged.svelte';
  import { checkSuggestion } from '../lib/plugins';
  import { plain } from '../lib/format';
  import PluginTab from './PluginTab.svelte';
  import PluginWindow from './PluginWindow.svelte';
  import { innerWidth } from 'svelte/reactivity/window';
  import { wikiNav } from '../lib/wikinav.svelte';
  import ReviewElsewhere from './ReviewElsewhere.svelte';
  import { withCaption, type Caption } from '../lib/caption';
  import Write from './Write.svelte';
  import VisitBar from './VisitBar.svelte';
  import Toasts from './Toasts.svelte';
  import Loading from './Loading.svelte';
  import { sinceVisit, visitKey, type Marks } from '../lib/visit';
  import { choices } from '../lib/choices.svelte';
  import { VisitMarks } from '../lib/visitmarks.svelte';
  import { TabNew } from '../lib/tabnew.svelte';
  import type { Attachment, Field } from '../lib/comments';
  import { Notes } from '../lib/notes.svelte';
  import { nextOf } from '../lib/quotehit';
  import { undo, type Offer } from '../lib/undo.svelte';
  import { Deletes } from '../lib/deletes';
  import type { Place } from '../lib/steps';
  import { bring } from '../lib/followrow';
  import { reveal } from '../lib/reveal';
  import { drawnRow, linkFrom } from '../lib/rowlink.svelte';
  import { draw } from '../lib/rowwindow.svelte';
  import { aside } from '../lib/aside';
  import { drawCard } from '../lib/cardwindow.svelte';
  import { Places } from '../lib/tabplace';
  import { ARCHIVED_LOCK, lock, LOCKED, OLDER } from '../lib/lock.svelte';
  import { closedTab, QUICK, turnsOn } from '../lib/turns';
  import { publishedOn, readVideo, saveVideo, type Video } from '../lib/published';
  import { sendTyped, videoPage } from '../lib/videokept';
  import { spell } from '../lib/spell.svelte';
  import { lazy } from '../lib/lazy';

  // review: opened from a shared link, so it starts on the Review tab (RV-10). tour: in the example only, the guided
  // tour (AP-34), a count that goes up when Take the tour is clicked.
  // comment: a reply picked on the script list (CM-5): Write opens with that comment open in Comments.
  // row: a link to one row (IM-3): Review, at that row. searched: a row found by the list's search (IM-2): Write at that
  // row, with Find holding the words.
  let { folder, path, name, review = false, comment = '', row = null, searched = null, tour, onBranch = () => {} }: { folder: FileSystemDirectoryHandle; path: string[]; name: string; review?: boolean; comment?: string; row?: { id: string; branch: string } | null; searched?: Seek | null; tour?: number; onBranch?: (keep?: boolean) => void } =
    $props();
  opens('screen: script', () => !!script && !!dir);

  // The wiki's sources and pages, for citations (AP-8, lib/sources.svelte.ts).
  $effect(() => void loadCites(folder));

  // The script on disk: reading, saving, History and clashes (lib/saving.svelte.ts).
  // Its life is the session's (lib/session.svelte.ts): opening, the background checks on one clock, away, closing.
  const session = new Session(untrack(() => folder), () => name, (message) => (notice = message), () => (readReview(), readCounts())); // a new status entry: Review's notes, the counts and the pill's age (#230)
  const file = session.file;
  const dir = $derived(file.dir);
  // The spell check's words are this script's own (SP-1, lib/words.ts), in every tab of it.
  $effect(() => {
    void spell.open(dir ?? null);
    return () => void spell.open(null);
  });
  // An older save looked at (the History ring is you, 2026-12-17): shown read-only (`frozen`); `file.script` stays.
  let viewing = $state.raw<Version | null>(null);
  const past = $derived(viewing ? parseVersion(viewing.text) : null);
  const script = $derived(past ?? file.script);
  const keepScript = (s: Script) => void (viewing || (file.script = s)); // never an older save over the line's own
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
  let filesChecked = $state(false); // missing files looked for once (on opening, AP-75)
  let notice = $state('');
  // The last delete (and other undoable steps, UX-1), offered 5 seconds (or until you carry on) so it can be undone.
  $effect(() => undo.listen());
  let printing = $state<(PrintChoices & { version: string }) | null>(null); // the print version, while printing (EX-1)
  let boarding = $state<(Board & { version: string }) | null>(null); // the storyboard, while printing (BD-1)
  let exporting = $state<{ to: Format; version: string } | null>(null); // the export screen (EX-9), in place of the script
  // A branch deleted while it was open (HI-9): this opening is on the line it came from, on History, with Undo.
  const removed = removedLeft();
  const toHistory = arrivedOnHistory(); // the History ring dropped on another line's newest save
  let mode = $state<'write' | 'review' | 'history' | 'assets'>(arrivedOnReview() || untrack(() => review) ? 'review' : removed || toHistory ? 'history' : 'write');
  // What every sensor's reading says about the moment (lib/sense.md): numbers and names, never the script's words.
  $effect(() => sensors.conditions(() => untrack(() => ({ blocks: script?.blocks.length ?? 0, tab: mode }))));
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
  const fileLines = $derived(sense('editor: fileLines', () => script ? JSON.stringify(script.blocks.flatMap((b) => (b.type === 'row' ? b.files : []))) : ''));
  $effect(() => {
    if (fileLines) untrack(checkFiles);
  });
  let prompting = $state(false); // the teleprompter is open (EX-2)
  let crediting = $state(false); // the Credits window is open (AP-31)
  let assisting = $state(false); // Screen with an assistant is open (WL-2f)
  let promptFrom = $state(0); // the block it opens at (AU-7)
  let cursorBlock = -1; // the block the cursor was last in, in Write
  // The teleprompter opens at the block the cursor was last in, or else the first one on screen (AU-7). The cursor's
  // block counts even once scrolled away: ⋯ is at the top of the page, so reaching it scrolls the page back up.
  function whereAmI() {
    if (cursorBlock >= 0) return cursorBlock;
    const first = [...document.querySelectorAll<HTMLElement>('[data-block]')].find((el) => el.getBoundingClientRect().top >= 0);
    return first ? Number(first.dataset.block) : 0;
  }
  // Comments and flags (lib/notes.svelte.ts): read on opening and with the check; a save resolves the comments on
  // what it deleted or replaced (RV-24).
  const noted = new Notes({ get script() { return script; }, get dir() { return dir; }, get branch() { return file.branch; }, get name() { return name; }, notice: (message) => (notice = message) });
  file.saved = noted.saved;
  onDestroy(typing.onLeave(noted.left)); // a cell left resolves what lost its words there (CM-2)
  const notes = $derived(noted.list);
  const flagged = $derived(noted.flagged);
  // Comments and flags go on the line worked in, so none on an older save looked at (HI-12): its rows may not be there.
  const flag = (row: string, text: string | null) => (viewing ? ((notice = OLDER), Promise.resolve(false)) : noted.flag(row, text, (act) => file.steps.act(act)));
  const noteHere: typeof noted.add = async (...a) => (viewing ? ((notice = OLDER), false) : noted.add(...a));
  // The side panels (Planning, and in Write Comments, RV-13, and the Wiki): which side each is docked on, open or
  // closed and its tab are this browser's (DK-1, lib/docks.svelte.md).
  const side = new Docks();
  $effect(() => (void choices.told, untrack(side.read))); // Settings moved a panel or opened a side (AR-8b)
  // With a side panel open, Write folds columns to fit the room left beside it (KP-111, lib/docks.svelte.md).
  const room = $derived(side.room(innerWidth.current ? document.documentElement.clientWidth : 0));
  // Plugins (PL-1a, lib/plugins.md): what this browser agreed to run for this folder. A plugin that shows as a tab
  // opens the side panel's Plugins tab, in Write.
  const plugs = new Plugged(untrack(() => folder), () => mode);
  const openPlugin = (id: string) => plugs.open(id) === 'tab' && (switchMode('write'), side.show('plugins'));
  plugs.shower = openPlugin;
  plugs.keeper = (row, made, from) => keepFile(row, made, from, true);
  plugs.newest = async (name) => (dir ? newestAsset(dir, name) : '');
  plugs.swapper = (old, made) => swapFile(old, made);
  // DR-2: a drawing made on a frame of the preview goes to Review, into a new comment's box on its row (Review takes
  // it once it is there: `onDrawn`).
  let drawn = $state.raw<{ row: string; text: string; file: File } | null>(null);
  plugs.commenter = (row, made, at) => ((drawn = { row, text: `At ${clock(at)}: `, file: made }), void switchMode('review'));
  // A plugin that asked for them (PL-1c) reads the words as they read on the page, and its suggestion is one more
  // in Comments, in its name: nothing of the script changes until a person accepts it there.
  const rowWords = () => sense('editor: rowWords', () => (script ? rows(script).map((r, i) => ({ id: r.id, n: i + 1, dialogue: plain(r.dialogue), onScreen: plain(r.onScreen) })) : []));
  plugs.reader = rowWords;
  plugs.suggester = async (from, change) => {
    if (!script) return 'No script is open.';
    if (frozen) return viewing ? 'An older save is shown, so it takes no suggestions.' : `This script is ${archived ? 'archived' : 'published'}, so it takes no suggestions.`;
    const s = checkSuggestion(change, rowWords());
    if (typeof s === 'string') return s;
    // Accept changes the words as written (`apply`): a quote that runs across formatting or a citation could never
    // be accepted, so it is not taken.
    const row = rows(script).find((r) => r.id === s.row);
    if (!row?.[s.field === 'on_screen' ? 'onScreen' : 'dialogue'].includes(s.quote)) return 'Those words run across formatting or a citation: quote the words inside it, or beside it.';
    const { why, ...said } = s;
    const sent = await noted.add({ kind: 'suggestion', ...said, ...(why ? { text: why } : {}) }, [], `${from} (plugin)`);
    return sent ? '' : "The suggestion couldn't be saved.";
  };
  $effect(() => {
    plugging.at = plugs;
    return () => (plugging.at = null);
  });
  // A citation's card opens the wiki at its page (AP-69), in Write's side panel.
  $effect(() => {
    wikiNav.here = mode === 'write';
    return () => (wikiNav.here = false);
  });
  // A lesson's window left open goes with the script (WL-1).
  $effect(() => () => void (asking.kit = null));
  $effect(() => {
    if (wikiNav.seq) untrack(() => side.show('wiki'));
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
    side.show('comments');
  }
  // Opened from a reply on the script list (CM-5): once the comments are read, its card, and its row in Write.
  let wanted = untrack(() => comment);
  $effect(() => {
    if (!wanted || !noted.read || !script) return;
    const id = wanted;
    wanted = '';
    const row = untrack(() => noted.threads.find((t) => t.comment.id === id)?.comment.row);
    untrack(() => showComment(id));
    if (row) tick().then(() => showRow(row));
  });
  // A link to one row (IM-3): Review rings that row, found by its id wherever it is now; a row gone gets a notice.
  let ringed = $state('');
  let linked: { id: string } | null = null;
  $effect(() => void (linkFrom.branch = file.branch)); // Copy link to this row names it
  const openedAt = untrack(() => row); // the link this opening already chose the branch for (onMount)
  $effect(() => {
    if (!row || row === linked || !script) return;
    linked = row;
    // A link followed with the script open in another branch opens it again in the link's (one gone: script.md, once).
    if (row !== openedAt && row.branch !== untrack(() => file.branch)) return void (chooseBranch(folder.name, path, row.branch), onBranch(true));
    const id = row.id;
    untrack(async () => {
      if (!rows(script!).some((r) => r.id === id)) return void (notice = 'That row is no longer in this script.');
      ringed = id;
      const [got] = await Promise.allSettled([reviewScreen(), mode === 'review' ? undefined : showReview()]);
      if (got.status === 'rejected') return;
      const el = await drawnRow(id, () => ringed === id && mode === 'review');
      if (el) places.stop(), void reveal(el, 'center', false);
    });
  });
  // A row found by the script list's search (IM-2): Write opens Find holding the words, on that row's first match. The
  // list searched script.md, so the script opens there (onMount).
  let seek = $state<Seek | null>(null); // until Find takes it (onSought): once, not again at the next Ctrl+F
  let sought: Seek | null = null;
  $effect(() => {
    if (!searched || !script) return;
    const to = searched;
    untrack(() => {
      if (sought === to) return;
      sought = to;
      places.stop();
      seek = to;
      finding = true;
      if (mode !== 'write') switchMode('write');
    });
  });
  // A card in the panel: Write scrolls to its row.
  // Only when the row isn't already in view (UX-6): picking a card for a row on screen left the page moving.
  function showRow(id: string) {
    places.stop();
    const row = document.querySelector(`[data-row="${id}"]`);
    if (row) bring(row);
  }
  // What is still open, shown before Approve (RV-5, mock-up 20): flags, open comments and suggestions, then missing files.
  const loose = $derived.by(() => {
    const numbers = new Map(script ? rows(script).map((row, i) => [row.id, i + 1]) : []);
    const items: Loose[] = [...flagged.values()].map((f) => ({ id: `flag:${f.row}`, head: 'Flag', who: f.who, after: ` · row ${numbers.get(f.row)}`, text: f.text || 'No note', own: !!f.text }));
    items.push(...noted.threads.filter((t) => !t.resolved && !t.aside).map((t) => { // set aside (#780): not counted
      const n = numbers.get(t.comment.row ?? '');
      const suggestion = t.comment.kind === 'suggestion';
      return { id: t.comment.id, head: suggestion ? 'Suggestion' : 'Comment', who: t.comment.who, after: ` · ${n ? `row ${n}` : 'a deleted row'}${t.held ? ' · on hold' : ''}`,
        text: suggestion ? `“${t.comment.replace}”` : t.comment.text ?? '', own: true };
    }));
    const lost = lostFiles.size;
    if (lost) items.push({ id: '', head: `${lost} ${lost === 1 ? 'file' : 'files'} missing`, text: [...lostFiles].map((f) => f.split('/').pop()).join(', '), own: true });
    return items;
  });
  // The script's sound (lib/playing.svelte.ts): its takes, the one player, the top bar's length and "Back to row N".
  const playing = new Playing({ get script() { return script; }, get dir() { return dir; }, get tab() { return mode; }, get clash() { return !!clash; },
    get busy() { return prompting || crediting || assisting || !!exporting || !!printing || !!boarding; } });
  const { voice, player, play } = playing;
  voice.onLate = () => (notice = 'The take that was kept on this page is saved in the script’s folder now.');
  // PB-27: the browser paused the take itself (headphones or speakers disconnected): the script paused with it, and
  // the notice says why until OK or Play. One line to move when notices get their own place (AR-8).
  const STOPPED = 'Paused: the sound stopped, most likely because your headphones or speakers were disconnected. Press Play to carry on.';
  player.onstopped = () => (notice = STOPPED);
  const canPlay = $derived(playing.can);
  // Playing lets go of the comment being read in Write (#186): its row's highlight and the playing row's lit together.
  $effect(() => {
    if (player.on) untrack(() => ((talking = ''), notice === STOPPED && (notice = '')));
  });
  let finding = $state(false); // the find and replace bar in Write (AP-32)

  // What changed since you last looked (RV-15, board 45, lib/visitmarks.svelte.ts): worked out once on opening.
  const visits = new VisitMarks(() => script);
  const marks = $derived(visits.marks);

  const title = $derived(script ? frontValue(script.front, 'title') || path.at(-1) : path.at(-1));

  let gone = false; // the screen was left, maybe while still opening (KP-32)
  onMount(async () => {
    const opened = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    try {
      const parts = { takes: voice, notes: noted, files: checkFiles, counts: readCounts, busy: () => playing.sounding || !!voice.saving || prompting };
      if (row) chooseBranch(folder.name, path, row.branch); // a row link opens in the branch it was copied in
      else if (searched) chooseBranch(folder.name, path, ''); // the list's search read script.md (IM-2)
      const wanted = chosenBranch(folder.name, path);
      const found = await session.open(path, parts, wanted);
      if (gone) return; // left while it opened (KP-32): its props may be gone too
      if (!found) return void (missing = true);
      if (file.branch !== wanted) chooseBranch(folder.name, path, ''); // a branch that is gone: script.md from now on
      if (file.branch && file.dir) {
        const branches = await listBranches(file.dir).catch(() => null);
        if (gone) return;
        const mine = branches?.find((b) => b.id === file.branch);
        // A branch closed meanwhile (its lines were joined into another), or deleted (HI-9): back to script.md.
        // One merely missing from the list (its record still syncing) is kept.
        const deleted = !mine && branches !== null && (await wasRemoved(file.dir, file.branch).catch(() => false));
        if (gone) return;
        if (mine?.closed || deleted) return void (chooseBranch(folder.name, path, ''), onBranch());
        branchNamed = mine?.name ?? 'Branch';
      }
      // KP-119: that page was closed as the drive went or came back; or what was typed on it then still waits.
      if (videoPage.again === file.dir?.name && !clash) void openExport('published');
      else if (file.dir && !drive.away) void sendTyped(file.dir, folder.name, file.dir.name).catch(() => {});
      videoPage.again = '';
      const key = visitKey(folder.name, path);
      const before = recall(key);
      keep(key, opened);
      // Comments, takes and missing files are read at once; each place shows a spinner till its own is in (AP-75).
      const d = file.dir;
      const reading = noted.load(d);
      const takes = d ? voice.load(d) : Promise.resolve();
      void checkFiles().finally(() => (filesChecked = true));
      if (d && file.script) visits.visit = sinceVisit(ofBranch(await recentVersions(d, before, file.branch).catch(() => []), file.branch), file.script, before, name);
      await reading;
      await readCounts();
      await takes;
      if (gone) return; // left meanwhile: no clock, no waiting join (KP-32)
      if (d) void voice.levelAll(d); // takes from before AU-11 even out too
      session.start();
      if (removed && d) offerBack(d, removed, true);
      const waiting = landed(file.branch); // a join made from another branch lands here, now that this one is open
      if (waiting) void joinHere(waiting.text, waiting.from, waiting.close);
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
    gone = true;
    warming.abort();
    forgetMade(); // the script's shared pictures (lib/madepics.ts)
    forgetVideos();
    lookAt(mode);
    voice.onLate = undefined; // a kept take is still tried again after leaving, without a message
    player.stop();
    takePlayer(null);
    session.close(name);
  });

  // Write is kept once shown (TS-1, lib/aside.md): another tab puts it aside instead of ending it.
  const writeShown = $derived(!!script && !!dir && !clash && mode === 'write');
  let writeKept = $state(false);
  $effect(() => {
    if (writeShown) writeKept = true;
  });

  // The newest mode asked for: Review or History, shown only once what is waiting is saved, never replaces a mode
  // picked meanwhile (History then straight to Write stayed on History).
  let asked = 0;
  let going = $state<'' | 'review' | 'history'>(''); // the tab asked for while that save is written: its spinner (AP-75)
  function switchMode(to: typeof mode) {
    places.note(mode, scrollY); // where you were as you leave: rows drawn since the last scroll moved it (TS-1)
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
    if (dir) await noted.refresh(dir);
    if (ask === asked) (mode = 'history'), (going = '');
  }

  // The rarer screens and windows are their own files (IM-1), fetched when first opened (lib/lazy.ts). One that
  // can't be fetched closes what was opening and says so; opening it again tries again.
  const UNFETCHED = "That part of the app couldn't be fetched. Check the connection, then try again.";
  const unfetched = (close = () => {}) => () => (close(), (notice = UNFETCHED));
  const reviewScreen = lazy(() => import('./Review.svelte'), unfetched());
  const historyScreen = lazy(() => import('./History.svelte'), unfetched());
  const exportScreen = lazy(() => import('./Export.svelte'), unfetched(() => (exporting = null)));
  const printScreen = lazy(() => import('./Print.svelte'), unfetched(() => (printing = null)));
  const boardScreen = lazy(() => import('./Storyboard.svelte'), unfetched(() => (boarding = null)));
  const promptScreen = lazy(() => import('./Teleprompter.svelte'), unfetched(() => (prompting = false)));
  const creditsScreen = lazy(() => import('./Credits.svelte'), unfetched(() => (crediting = false)));
  const assistScreen = lazy(() => import('./Assistant.svelte'), unfetched(() => (assisting = false)));
  const tourScreen = lazy(() => import('./Tour.svelte'), unfetched());
  const wikiScreen = lazy(() => import('./Wiki.svelte'), unfetched());
  const pluginsScreen = lazy(() => import('./Plugins.svelte'), unfetched(() => (plugs.managing = false)));

  // From History (RV-6): a still-open comment, in Review. Open in Review waits for Review's file, then for its block
  // to draw, before looking for the card.
  async function openComment(id: string) {
    const [got] = await Promise.allSettled([reviewScreen(), showReview()]);
    if (got.status === 'rejected') return;
    await tick();
    await tick();
    showLoose(id);
  }

  // A quote's row in History (KP-100): Write, at that row; a row no longer in the script gets a notice.
  async function writeRow(id: string) {
    if (!script || !rows(script).some((r) => r.id === id)) return void (notice = 'That row is no longer in this script.');
    switchMode('write');
    const el = await drawnRow(id, () => mode === 'write');
    if (el) places.stop(), void reveal(el, 'center', false);
  }

  // Restore (History) with Undo (UX-11): Undo puts back the script as it was, as an ordinary save.
  async function restore(version: Version) {
    if (held) return void (notice = heldWhy);
    viewing = null; // History's own steps work on the line worked in, wherever the ring is
    const before = await file.restore(version);
    if (before === null) return;
    const when = new Date(version.when).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    undo.offer({ what: `Restored the version from ${when.replace(' AM', ' am').replace(' PM', ' pm')}. Undo goes back to what you had.`,
      back: () => file.putBack(before) });
    switchMode('write');
  }

  // Join Lines (HI-4b), with Undo as a restore has.
  let branchNamed = $state(''); // the name of the branch worked in, for the top bar; '' in script.md
  // Working in another branch (HI-4c): what is waiting is saved here first, then the script opens again in it.
  async function goInto(branch: string, onHistory = false) {
    await file.leave();
    if (onHistory) arriveOnHistory(); // set once what waits is saved, or a failed save would leave it for the next opening
    chooseBranch(folder.name, path, branch);
    onBranch();
  }

  // The History ring is you (Kiva, 2026-12-17): dropped on an open line's newest save you work there (another line:
  // it opens again there, on History, what waits saved first); on any other save, it is looked at. Null: your newest.
  function moveTo(v: Version | null, newest: boolean) {
    viewing = v && !newest ? v : null;
    if (v && newest && (v.branch ?? '') !== file.branch) void goInto(v.branch ?? '', true);
  }
  // Split Off from here: History, its ring on the older save, with the name box open.
  let splitAsked = $state(false);
  $effect(() => void (mode !== 'history' && untrack(() => (splitAsked = false))));
  const splitHere = () => ((splitAsked = true), switchMode('history'));
  // Split Off: a new branch from a version, then straight into it.
  async function splitFrom(typed: string, from: Version) {
    try {
      const made = await splitOff(dir!, typed, name, from);
      // Its open comments and flags come along (#780); if that fails the branch stands, with none.
      await carryOnSplit(dir!, from.branch ?? '', made.id, name).catch(() => {});
      await goInto(made.id);
    } catch (e) {
      notice = problem("The branch couldn't be made. If the shared folder is busy, wait a moment and try again.", 'splitting off a branch', e);
    }
  }

  // Deleting a version with nothing in it of its own (HI-9): read fresh first, so one something was built on
  // meanwhile stays. A split deletes its branch (its record first, so it is never listed without its first version);
  // deleted while open here, the script opens on the line it came from. History is drawn again (`historyAt`).
  let historyAt = $state(0);
  const STAYS = 'Something has been saved on it since, so it stays.';
  async function deleteVersion(v: Version) {
    if (held) return void (notice = heldWhy); // also with the ring on an older save (KP-68)
    if (!dir) return;
    const d = dir;
    try {
      await file.leave();
      const [versions, branches] = await Promise.all([listVersions(d), listBranches(d)]);
      const now = versions.find((x) => x.id === v.id);
      const line = now?.kind === 'split' ? branches.find((b) => b.id === now.branch) : undefined;
      if (!now || !unchanged(versions, now, branches.map((b) => b.from)) || (now.kind === 'split' && (!line || !(await stillEmpty(d, line, now, name))))) return void (notice = STAYS);
      if (line) await removeBranch(d, line, true);
      const putBack = async () => void (line && (await removeBranch(d, line, false).catch(() => {})));
      const split = await takeVersion(d, now.id).catch(async (e) => {
        await putBack();
        throw e;
      });
      if (!split) return void (await putBack(), (notice = STAYS));
      if (line && line.id === file.branch) {
        leaveRemoved({ branch: line, split });
        // Back to the line it came from; one closed meanwhile is no place to work, so script.md.
        const back = versions.find((x) => x.id === line.from)?.branch ?? '';
        return void (await goInto(branches.some((b) => b.id === back && !b.closed) ? back : ''));
      }
      historyAt++;
      offerBack(d, line ? { branch: line, split } : { split }, false);
    } catch (e) {
      notice = problem("That couldn't be deleted. If the shared folder is busy, wait a moment and try again.", 'deleting a version', e);
    }
  }
  // Undo: the version's file back, then its branch's record; a branch that was open here is gone into again. A version
  // someone saved after meanwhile (on the one it was made from) stays deleted: back, it would be a second newest.
  function offerBack(d: FileSystemDirectoryHandle, gone: Removed | Pick<Removed, 'split'>, wasOpen: boolean) {
    const line = 'branch' in gone ? gone.branch : undefined;
    const { version } = gone.split;
    undo.offer({ ...(line ? { name: line.name, what: ' deleted. Undo brings it back.' } : { what: 'Version deleted. Undo brings it back.' }), back: async () => {
      if (!line && (await listVersions(d)).some((o) => o.parents.includes(version.parents[0]))) return void (notice = 'Someone has saved since, so it stays deleted.');
      await putVersionBack(d, gone.split);
      if (line) await removeBranch(d, line, false);
      if (line && wasOpen) await goInto(line.id);
      else historyAt++;
    } });
  }

  // Renaming a branch from History's timeline: read fresh first, so a branch closed meanwhile isn't opened again.
  async function renameLine(id: string, typed: string): Promise<Branch | null> {
    try {
      const now = (await listBranches(dir!)).find((b) => b.id === id);
      const after = now ? await renameBranch(dir!, now, typed, name) : null;
      if (after && id === file.branch) branchNamed = after.name;
      return after;
    } catch (e) {
      notice = problem("The branch couldn't be renamed. If the shared folder is busy, wait a moment and try again.", 'renaming a branch', e);
      return null;
    }
  }

  // Join Lines (HI-4b, HI-4c): into the branch open here at once; into another, or a new one that starts at `base`,
  // by opening the script in that branch with the join waiting (`land`), where `joinHere` makes it.
  type Joining = { text: string; from: string[]; close: Branch[] } & ({ onto: string } | { fresh: string; base: Version });
  async function join(j: Joining) {
    if (drive.away) return void (notice = "The drive can't be reached. Joining branches waits until it is back.");
    const close = j.close.map((b) => b.id);
    // A join into the published branch is an edit of it: it waits for Unpublish (YT-1c).
    if ('onto' in j && (j.onto === file.branch ? locked : outThere?.branch === j.onto)) return void (notice = 'That branch is published, so it is locked. Unpublish to join lines into it.');
    if ('onto' in j && j.onto === file.branch) return joinHere(j.text, j.from, close);
    try {
      const onto = 'onto' in j ? j.onto : (await splitOff(dir!, j.fresh, name, j.base)).id;
      land({ branch: onto, text: j.text, from: j.from, close });
      await goInto(onto);
    } catch (e) {
      notice = problem("The lines couldn't be joined. If the shared folder is busy, wait a moment and try again.", 'joining lines into another branch', e);
    }
  }

  // The join itself, in the branch open here; then the branches it closes. Undo puts the text back and opens them again.
  async function joinHere(text: string, from: string[], close: string[]) {
    if (held) return void (notice = heldWhy);
    viewing = null; // History's own steps work on the line worked in, wherever the ring is
    const before = await file.join(text, from);
    if (before === null || !dir) return;
    const d = dir;
    const closed = (await listBranches(d).catch(() => [])).filter((b) => close.includes(b.id) && !b.closed);
    for (const b of closed) await closeBranch(d, b, true).catch(() => {});
    // The comments on the cells taken from another branch come along (HI-4d), and a closed branch's others come along
    // set aside (#780); all go back with Undo.
    const leave = await comeAlong(d, before, text, from, file.branch, name, closed.map((b) => b.id)).catch(() => async () => {});
    await noted.refresh(d);
    undo.offer({ what: 'Joined lines. Undo goes back to what you had.', back: async () => {
      // First the comments that came along go back: the save below would otherwise see their words go.
      await leave().catch(() => {});
      await noted.refresh(d);
      await file.putBack(before);
      for (const b of closed) await closeBranch(d, b, false).catch(() => {});
    } });
    switchMode('write');
  }

  // An accepted suggestion (or its Undo): `from` becomes `to` in the row's field, then saved as usual.
  function apply(row: string, field: Field, from: string, to: string): boolean {
    const block = script?.blocks.find((b) => b.type === 'row' && b.id === row);
    if (!block || block.type !== 'row' || field === 'files') return false;
    if (frozen) return void (notice = why), false;
    const key = field === 'on_screen' ? 'onScreen' : 'dialogue';
    if (!from || !block[key].includes(from)) {
      notice = 'That text has changed since the suggestion was made. Change it in Write instead.';
      return false;
    }
    block[key] = block[key].replace(from, () => to); // as written: a `$&` in the new words is no pattern
    changed();
    return true;
  }

  // The text over the timeline's preview (SB-23), from Review: kept in the script's front matter, saved as usual.
  function setCaption(caption: Caption) {
    if (!script || frozen) return;
    script.front = withCaption(script.front, caption);
    changed();
  }

  // "Use in script" (RV-12, board 49): a file on a comment is copied from .studio/files/ into assets/ (a name already
  // there gets " 2") and added under the row's files, saved as usual. `came` names where it came from, under its chip.
  let came = $state<{ row: string; line: string; from: string } | null>(null);
  async function useFile(row: string, item: Attachment, from: string): Promise<boolean> {
    const block = script?.blocks.find((b) => b.type === 'row' && b.id === row);
    if (!dir || !block || block.type !== 'row') return false;
    if (frozen) return void (notice = why), false;
    const file = await assetFile(dir, item.path);
    if (!file) {
      notice = `${item.name} isn't here yet. If it was just added, the shared folder may still be syncing.`;
      return false;
    }
    return !!(await keepFile(row, new File([file], item.name, { type: file.type }), from));
  }

  // A file made elsewhere (a comment's, RV-12; one a plugin made, PL-1b) kept as a new file in the script's folder
  // (`addAsset` never writes over one there) and, with a row, added under that row's files and saved as any edit.
  // Returns its Files line, or '' when nothing was kept. `fresh`: never an older file that is the same in its place.
  // A row that has gone since (deleted, undone) keeps the file on no row, and says so.
  async function keepFile(row: string, made: File, from: string, fresh = false): Promise<string> {
    const block = script?.blocks.find((b) => b.type === 'row' && b.id === row);
    if (!dir) return '';
    if (frozen) return void (notice = why), '';
    try {
      const line = await addAsset(dir, made, { fresh });
      if (block?.type === 'row') {
        block.files = withLine(block.files, line);
        came = { row, line, from };
        changed();
      } else notice = `Saved as ${line} in the script's folder. It is in Assets, with the files no row uses.`;
      return line;
    } catch (e) {
      notice = problem("The file couldn't be copied into the script's folder.", 'copying a file into the script', e);
      return '';
    }
  }

  // Replace by swapping (WK-1, a wiki calculator's picture made again): the new picture is kept as a new file and
  // every row that showed `old` shows it instead, its edit, credit and place on the timeline kept. `old` stays in the folder, so History
  // still shows what a version showed. Its Files line and those rows' numbers, or null when nothing was kept.
  async function swapFile(old: string, made: File): Promise<{ line: string; rows: number[] } | null> {
    if (!dir || !script) return null;
    if (frozen) return void (notice = why), null;
    try {
      const line = await addAsset(dir, made, { fresh: true });
      // Files lines and Timeline lines both (a picture left out of the timeline stays left out): lib/naming.md.
      const was = rows(script).map((row) => `${row.files.join('\n')}\n${row.timeline}`);
      renameInRows(script, `assets/${old}`, line);
      const shown = rows(script).flatMap((row, i) => (`${row.files.join('\n')}\n${row.timeline}` === was[i] ? [] : [i + 1]));
      if (shown.length) changed();
      return { line, rows: shown };
    } catch (e) {
      notice = problem("The file couldn't be copied into the script's folder.", 'copying a file into the script', e);
      return null;
    }
  }

  // Review status (RV-3): draft → in review → approved, or sent back to draft. Saved at once, with a History entry.
  // The line's own status, never the older save's the History ring is on (code audit 2026-12-17, KP-68).
  const reviewStatus = $derived(file.script ? frontValue(file.script.front, 'status') || 'draft' : 'draft');
  // The lock (YT-1c, lib/lock.svelte.ts): the published branch stays as the video was made, everywhere but on the
  // Published video page. Comments, flags, Play, Find, History and the exports stay open.
  const locked = $derived(reviewStatus === 'published');
  const sided = $derived(!!script && !!dir && !clash && (mode === 'write' || (mode === 'review' && !locked))); // panels shown
  // Archived (Kiva, 2026-12-17): read-only until Unarchive, which puts back the status it had.
  const archived = $derived(reviewStatus === 'archived');
  // Nothing changes the script while it is published, archived or an older save is looked at; `why` says which.
  const held = $derived(locked || archived); // the line's own lock, wherever the History ring is
  const heldWhy = $derived(archived ? ARCHIVED_LOCK : LOCKED);
  const frozen = $derived(held || !!viewing);
  const why = $derived(viewing ? OLDER : heldWhy);
  // Write and Review take turns (RF-1, lib/turns.ts): the tab the step closes, nothing until the script is read (its
  // status is unknown till then) and nothing in the examples. Never left open on it: a send or a send back, yours or
  // another's, moves you to the other one.
  // Quick fix (RF-1b): Write opened from the cue for a typo while in review. Done, another tab or a change of
  // status ends it, and Write closes again.
  let quick = $state(false);
  const closed = $derived(script && !quick ? closedTab(reviewStatus, tour !== undefined) : '');
  $effect(() => {
    if (quick && (mode !== 'write' || reviewStatus !== 'in review')) quick = false;
  });
  function quickFix() {
    quick = true;
    switchMode('write');
  }
  $effect(() => {
    const c = closed;
    if (c && mode === c) untrack(() => switchMode(c === 'write' ? 'review' : 'write'));
  });
  $effect(() => {
    lock.on = frozen;
    return () => (lock.on = false);
  });
  // video.md says which branch the video was made from: read on opening, after the Published video page and with
  // each change of status. From another branch, the top bar's pill names it.
  let video = $state<Video | null>(null);
  $effect(() => {
    void [reviewStatus, exporting];
    const d = dir;
    if (d) readVideo(d).then((v) => (video = v), () => {});
  });
  const outThere = $derived(!locked && video?.published && video.branch !== file.branch ? video : null);
  let outName = $state('');
  $effect(() => {
    const [there, d] = [outThere, dir];
    if (!there || !d) return void (outName = '');
    if (!there.branch) return void (outName = WORKING);
    listBranches(d).then((all) => (outName = all.find((b) => b.id === there.branch)?.name ?? 'Branch'), () => {});
  });
  async function unpublish() {
    const d = dir;
    if (!d) return;
    if (drive.away) return void (notice = "The drive can't be reached. Unpublishing waits until it is back.");
    try {
      if (!(await file.unpublishVideo())) throw new Error('not saved');
      const now = await readVideo(d);
      video = await saveVideo(d, now, { ...now, published: '', branch: '' });
    } catch (e) {
      notice = problem("It couldn't be unpublished. If the shared folder is busy, wait a moment and try again.", 'unpublishing the script', e);
    }
  }
  // Archive and Unarchive (⋯ menu, the archived bar): the status, with History's entry; a failed save says so itself.
  async function archive(on: boolean) {
    viewing = null;
    try {
      if (!(await file.shelve(on))) throw new Error('not saved');
    } catch (e) {
      notice = problem(`It couldn't be ${on ? 'archived' : 'unarchived'}. If the shared folder is busy, wait a moment and try again.`, on ? 'archiving the script' : 'unarchiving the script', e);
    }
  }
  // Read from History when Review opens, and again after a status change: the note sent with it for review
  // (RV-8, only while it is in review), and the version from when the last review ended (RV-4). In Write, the send
  // back (RV-13) while it is a draft again: its note tops the Comments tab, which opens by itself the first time this
  // browser sees a send back by someone else.
  // The branch out for review (HI-4d), named: read again only when another send is the newest.
  let out = $state<Reviewed | null>(null);
  let outFor = '';
  $effect(() => {
    const [found, d] = [fresh.out, dir];
    const key = found?.sent.id ?? '';
    if (!d || key === outFor) return;
    outFor = key;
    reviewed(d, found).then((named) => key === outFor && (out = named), () => (outFor = ''));
  });
  // It is another branch than the one open here: the top bar says so, Review offers to go there, and sending waits.
  const elsewhere = $derived(out && out.branch !== file.branch ? out : null);
  // The script has open named branches: the top bar names the working line too (#780). Read again as lines change.
  let branched = $state(false);
  let branchReads = 0; // only the newest read is kept: an older, slower one would undo it
  $effect(() => {
    const d = dir;
    void [file.branch, historyAt, fresh.out?.sent.id, mode]; // the send's id: `fresh.out` is new on every check
    const read = ++branchReads;
    if (d) listBranches(d).then((all) => read === branchReads && (branched = all.some((b) => !b.closed)), () => {});
  });
  async function reviewThere() {
    if (!elsewhere) return;
    arriveOnReview();
    await goInto(elsewhere.branch);
  }

  let sent = $state<Version>();
  let reviewedAt = $state<Version>();
  let sentAt = $state<Version>(); // this round's send, while in review with the tabs taking turns (RF-1b)
  // RV-15's bar: in Write, and in Review only when that has no "What's changed" round of its own (RV-4).
  const showVisit = $derived(!!marks && (mode === 'write' || (mode === 'review' && !reviewedAt)));
  let back = $state<Version>();
  let reading = 0; // only the newest read counts: an older one can finish later
  function readReview() {
    const n = ++reading;
    const [m, status] = [mode, reviewStatus];
    if ((m !== 'review' && m !== 'write') || !dir) return void ((sent = undefined), (sentAt = undefined), (reviewedAt = undefined), (back = undefined));
    recentVersions(dir, '', file.branch)
      .then((all) => {
        if (n !== reading) return;
        noted.ends = holdEnds(all);
        const versions = ofBranch(all, file.branch); // the round is this branch's own (HI-4d)
        sent = m === 'review' && status === 'in review' ? reviewNote(versions) : undefined;
        reviewedAt = m === 'review' ? reviewEnd(versions) : undefined;
        // Quick fixes (RF-1b): Review marks the rows changed since this round's send.
        sentAt = m === 'review' && status === 'in review' && turnsOn(tour !== undefined) ? versions.findLast(isSend) : undefined;
        back = m === 'write' && status === 'draft' ? backNote(versions) : undefined;
        if (back && back.who !== name && recall('seen-back') !== back.id) {
          keep('seen-back', back.id);
          side.show('comments');
        }
      })
      .catch(() => {});
  }
  $effect(readReview);

  // Tab counts (RV-21, board 57): what's new for you on Write and Review since you last had each open here. The tab
  // you are on never shows one; leaving it, or the script, marks it seen (kept in this browser only).
  const fresh = new TabNew(untrack(() => folder.name), untrack(() => path), { get script() { return file.script; }, get dir() { return file.dir; }, get branch() { return file.branch; }, get name() { return name; },
    get status() { return reviewStatus; }, get threads() { return noted.threads; }, get seen() { return file.seen; } });
  const lookAt = (tab: string) => fresh.look(tab);
  const readCounts = fresh.read;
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
    // One branch is reviewed at a time (HI-4d, the user's pick): the button is off, and this holds if it is reached anyway.
    if (frozen) return void (notice = why);
    if (to === 'in review' && elsewhere) return void (notice = `${elsewhere.name} is in review. One branch is reviewed at a time.`);
    await file.setStatus(to, note, message, sentNotes);
    // Sent back or approved: your unsent drafts in Review are over (RV-32, the user's rule).
    if (dir && (to === 'approved' || note === 'Sent back to writer')) await forgetDrafts(dir);
  }
  // Send back (#248): your note, kept while the page is open, and the round's start, after which others' notes count.
  let backDraft = $state('');
  const roundFrom = $derived(fresh.versions.findLast((v) => v.kind === 'review' && v.note === 'Sent for review')?.when ?? '');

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
      await draw(id.slice(5)); // a far row is a box until drawn (CR-10)
      const row = document.querySelector(`[data-row="${id.slice(5)}"]`);
      if (row) void reveal(row, 'center', false);
      return row?.querySelector<HTMLElement>('.flag-note input')?.focus({ preventScroll: true });
    }
    await drawCard(id); // a far card is a box until drawn (AR-1b)
    const card = document.querySelector<HTMLElement>(`article[data-id="${id}"]`);
    card?.scrollIntoView({ block: 'center' });
    card?.click(); // marks it, and its quote, as the one being read
  }

  // From the Assets tab: back to Write, at that row.
  async function jump(row: number) {
    switchMode('write');
    await tick();
    places.stop();
    const id = script && rows(script)[row - 1]?.id;
    if (id) await draw(id); // a far row is a box until drawn (CR-10)
    const field = document.querySelector<HTMLElement>(`[aria-label="Dialogue, row ${row}"]`);
    if (field) void reveal(field, 'center', false);
    field?.focus({ preventScroll: true });
  }

  // A row or section was deleted in Write (or a paste made rows, or Replace all): offered with Undo, which takes its
  // Ctrl+Z step back. Saved at once, so a deleted row's comments are resolved (RV-24) as it goes, and reopened as Undo
  // brings it back. Each delete in a row of them can be undone in turn (lib/deletes.ts).
  const CLASH = "That can't be undone: someone else has changed the same place since.";
  const deletes = new Deletes(undo, {
    top: () => file.steps.top,
    stepBack: () => step(true),
    takeBack: (mark) => {
      if (file.takeBack(mark) === 'clash') notice = CLASH;
    },
    save: () => void save(),
    ready: () => !!script,
  });
  const deleted = (what: string) => deletes.deleted(what);

  // Ctrl+Z or Ctrl+Y in Write: the toast's Undo would now put back the wrong thing, so it goes. A take or a flag
  // (an act) is run here; Write is told its row, to scroll to.
  async function step(back: boolean): Promise<Place | { row: string } | null> {
    if (frozen) return null;
    const got = file.step(back);
    if (got === 'clash') notice = CLASH;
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

  // An older save looked at (HI-12) is named only if it is the newest official version, as the script is otherwise.
  const versionNow = async () => (viewing ? officialName(await listVersions(dir!).catch(() => []), viewing.text) : file.version());
  // Print (EX-1): saves what is waiting, then shows the print version and opens the browser's print window once its
  // images and equations are in. The version is "v3" only while the script is still that official version.
  async function print(choices: PrintChoices) {
    if (!script || !dir || printing) return;
    printing = { ...choices, version: await versionNow() };
  }

  // The storyboard (BD-1): printed as Print is, from the frames the export screen worked out.
  async function printBoard(board: Board) {
    if (!script || !dir || boarding) return;
    boarding = { ...board, version: await versionNow() };
  }

  // Export (EX-9): saves what is waiting, then opens the export screen on that format, in place of the script.
  async function openExport(to: Format) {
    if (!script) return;
    player.stop();
    exporting = { to, version: await versionNow() };
  }

  // Copy for Teams (EX-10): saves what is waiting, then the script's facts as a short message (lib/share.ts).
  async function shareNow() {
    if (!script) throw new Error('No script');
    const v = await versionNow();
    const newest = viewing ?? (dir ? ofBranch(await recentVersions(dir, '', file.branch).catch(() => []), file.branch).at(-1) : undefined);
    const who = newest && newest.who !== OUTSIDE ? newest.who : '';
    const voiced = script.blocks.filter((b) => b.type === 'row' && voice.takes[b.id]).length;
    return share({ title: title ?? '', link: shareLink(location.href), status: reviewStatus, version: v, who, when: newest ? Date.parse(newest.when) : 0,
      open: noted.open.length, voice: voiced }, script);
  }

  // Ctrl+S saves now (FX-2), never the browser's Save page window.
  function saveKey(e: KeyboardEvent) {
    e.preventDefault();
    if (status === 'waiting' || status === 'failed') save();
    return true;
  }

  // Ctrl+F in Review: Find and replace is Write's, so go there and open it (UX-13, board 75). Write catches it itself.
  function findKey(e: KeyboardEvent) {
    if (mode !== 'review') return;
    e.preventDefault();
    switchMode('write');
    finding = true;
    return true;
  }
  // The script's keys (lib/keys.ts), under any window or menu opened over it.
  $effect(() => keys.on({ 'Ctrl+s': saveKey, 'Ctrl+f': findKey, '*': playing.keys }));

</script>

<svelte:window onscroll={() => (places.note(mode, scrollY), player.started && !player.following && playing.look())} onbeforeunload={(e) => session.unload(e)} onafterprint={() => ((printing = null), (boarding = null))} />
<svelte:document onfocusin={(e) => { const at = (e.target as HTMLElement).closest?.<HTMLElement>('[data-block]'); if (at) cursorBlock = Number(at.dataset.block); }} onvisibilitychange={() => (document.hidden ? status === 'waiting' && save() : session.shown())} />

{#if prompting && script}
  {#await promptScreen() then { default: Teleprompter }}<Teleprompter {script} from={promptFrom} onClose={() => (prompting = false)} />{:catch}{/await}
{/if}

{#if assisting && script && dir}{#await assistScreen() then { default: Assistant }}<Assistant root={folder} {dir} title={title ?? ''} rows={rows(script)} me={name} onClose={() => (assisting = false)} />{:catch}{/await}{/if}
{#if crediting && script}
  {#await creditsScreen() then { default: Credits }}<Credits root={folder} bind:script={() => script!, keepScript} me={name} onChange={changed} onClose={() => (crediting = false)} />{:catch}{/await}
{/if}
<!-- Save as a lesson (WL-1): asked for by a comment card in Write or Review. -->
{#if asking.kit}<LessonSave kit={asking.kit} onClose={() => (asking.kit = null)} />{/if}

{#if printing && script && dir}
  {#await printScreen() then { default: Print }}<Print {script} {dir} title={title ?? ''} version={printing.version} column={printing.column} lines={printing.lines} scale={printing.scale / 100} hidden={printing.hidden} landscape={printing.landscape} credits={printing.credits ? shownCredits(script.front) : []} citeMarks={printing.citeMarks} citeSources={printing.citeSources} names={printing.names} onReady={() => window.print()} />{:catch}{/await}
{/if}

{#if boarding && dir}
  {#await boardScreen() then { default: Storyboard }}<Storyboard frames={boarding.frames} {dir} title={title ?? ''} version={boarding.version} show={boarding.show} per={boarding.per} onReady={() => window.print()} />{:catch}{/await}
{/if}

{#if player.started && !player.following && playing.away && playing.number}
  <!-- Under the top bar, clear of the timeline drawer and the messages at the bottom (UX-12, board 74). -->
  <button class="back-to-row" onclick={playing.back}><Icon of={playing.away === 'up' ? IcArrowUp : IcArrowDown} /> Back to row {playing.number}</button>
{/if}
<Toasts undoShown={undo.shown} onUndo={undoNow} bind:notice left={sided ? side.taken('left') : 0} right={sided ? side.taken('right') : 0} />

{#if exporting && script && dir}
  {#await exportScreen() then { default: Export }}<Export {script} {dir} folder={folder.name} title={title ?? ''} version={exporting.version} start={exporting.to} missing={lostFiles} published={locked} branch={viewing ? (viewing.branch ?? '') : file.branch} elsewhere={outThere ? outName : ''}
    onPrint={print} onStoryboard={printBoard} onBack={() => (exporting = null)} onPublish={(link) => (archived ? ((notice = ARCHIVED_LOCK), Promise.resolve(false)) : file.publishVideo(link))} onUnpublish={() => file.unpublishVideo()} />{:catch}{/await}
{:else}
{#snippet backMenu(close: () => void)}
  {#if dir}
    <SendBack {dir} me={name} since={roundFrom} bind:text={backDraft}
      onSend={(message, sentNotes) => (close(), (backDraft = ''), setStatus('draft', 'Sent back to writer', message, sentNotes))} />
  {/if}
{/snippet}
{#snippet older()}<OlderSave dir={dir!} version={viewing!} worked={file.branch} onSplit={splitHere} onBack={() => (viewing = null)} onGo={goInto} />{/snippet}
<Header {closed} onQuick={quickFix} folder={folder.name} root={folder} title={title ?? ''} branch={branchNamed} branched={branched && !file.branch} reviewed={out} elsewhere={!!elsewhere} onElsewhere={reviewThere} ready={!!script} locked={frozen} archive={viewing || file.branch ? '' : archived ? 'unarchive' : 'archive'} onArchive={archive} outThere={outThere && outName ? { on: publishedOn(outThere.published), name: outName, named: !!outThere.branch } : null} {mode} writeCount={mode === 'write' ? 0 : fresh.write} reviewCount={mode === 'review' ? 0 : fresh.review} {loose} missingCount={lostFiles.size} {filesChecked} {going} voiceText={playing.length} voiceWpm={takesSpeed(voice.takes)} editors={file.editors} seen={file.seen} folding={file.folding} {reviewStatus} stateAge={fresh.age} heldCount={noted.held} {status} problem={file.problem}
  play={canPlay ? { time: player.started ? `${clock(player.time)} / ${clock(player.total)}` : '', on: player.on, only: player.only ? playing.number : 0 } : null} onPlay={() => play()}
  onMode={switchMode} under={viewing && dir && !missing && !clash && mode !== 'history' ? older : undefined}
  onAllow={() => file.allow()} onStatus={setStatus} onLoose={showLoose} onExport={openExport} onShare={shareNow} nextVersion={(series) => file.nextVersion(series)} {backMenu} onFind={() => (switchMode('write'), (finding = true))} onCredits={() => (crediting = true)} onAssist={() => (viewing ? void (notice = OLDER) : (status === 'waiting' && save(), (assisting = true)))} onPlugins={() => (plugs.managing = true)} onPrompt={() => (status === 'waiting' && save(), player.stop(), (promptFrom = whereAmI()), (prompting = true))} />

<div class="page">
<!-- Every take plays in these two (AR-5, PB-2, lib/takesound.md), taking turns: the next row's take is made ready in
     one while a take plays in the other. The script's player leads them. -->
<MediaPlayer kind="audio" led muted={playback.muted} onMedia={takePlayer} />
<MediaPlayer kind="audio" led muted={playback.muted} onMedia={takePlayer} />
<main class:writing={mode === 'write'} aria-busy={!!script && (!noted.read || !voice.read)}>
  {#if missing}
    <div class="empty">
      <h1>No script called "<span data-hide>{path.join(' / ')}</span>"</h1>
      <p>{#if drive.away}The drive can't be reached, and this script hasn't been open on this computer.{:else}It isn't in <span data-hide>{folder.name}</span>. It may have been renamed, or the shared folder may still be bringing it to this computer.{/if}</p>
      <p><a href="#/">Back to the list</a></p>
    </div>
  {:else if clash}
    <Conflict clashes={clash.merged.clashes} heading={clash.heading} mineLabel={clash.mineLabel}
      theirsLabel={clash.theirsLabel} combined={clash.combined} name={clash.name} onSave={(picks) => file.resolve(picks)} />
  {:else if script && dir && mode === 'review'}
    {#if elsewhere}<ReviewElsewhere out={elsewhere} here={branchNamed} onGo={reviewThere} />{/if}
    {#if showVisit && marks}{@render visitBar(marks)}{/if}
    {#await reviewScreen() then { default: Review }}<Review {dir} root={folder} {drawn} onDrawn={() => (drawn = null)} {ringed} onUnring={() => (ringed = '')} title={title ?? ''} {script} {notes} notesRead={noted.read} ends={noted.ends} {flagged} me={name} {sent} {sentAt} {reviewedAt} visit={reviewedAt ? null : marks} {voice} {player} {canPlay} onPlayFrom={play} onNotice={(m) => (notice = m)} onAdd={noteHere} onApply={apply} onCaption={setCaption} onPrintBoard={printBoard} past={() => listVersions(dir!).then((v) => ofBranch(v, file.branch))} />{:catch}{/await}
  {:else if script && dir && mode === 'assets'}
    <Assets bind:script={() => script!, keepScript} {dir} root={folder} folderName={path[0]} missing={lostFiles} onFiles={checkFiles} checked={filesChecked} onJump={jump} onNotice={(m) => (notice = m)} onChange={changed} onApart={() => file.apart()} onUndo={offer} />
  {:else if script && dir && mode === 'history'}
    {#key historyAt}
      {#await historyScreen() then { default: History }}<History {dir} {notes} branch={file.branch} looking={viewing?.id} {splitAsked} onMove={moveTo} onGo={goInto} onSplit={splitFrom} onRename={renameLine} onRestore={restore} onJoin={join} onPublish={(official) => file.publish(official)} onOpen={openComment} onRow={writeRow} onDelete={deleteVersion} me={name} quick={turnsOn(tour !== undefined)} hush={prompting || crediting || assisting || !!exporting || !!printing || !!boarding} />{:catch}{/await}
    {/key}
  {:else if script && dir}
    {#if locked}
      <div class="locked" role="note">
        <span><b>Published, so the script is locked.</b> It stays as the video was made. The Published video page can still be changed.</span>
        <span class="acts">
          <button class="link" onclick={() => openExport('published')}>Open the Published video page</button>
          <button class="link" onclick={unpublish}>Unpublish to edit</button>
        </span>
      </div>
    {/if}
    {#if archived}
      <div class="archived" role="note">
        <span>This script is archived, so it can be read but not changed.</span>
        <button class="outline" onclick={() => archive(false)}>Unarchive</button>
      </div>
    {/if}
    {#if quick}
      <div class="quick" role="note">
        <span><b>{QUICK}.</b> What you change is saved as usual, and the reviewers see the rows marked as changed during review.</span>
        <button class="outline" onclick={() => (quick = false)}>Done</button>
      </div>
    {/if}
    {#if showVisit && marks}{@render visitBar(marks)}{/if}
  {:else if !openFailed}
    <Loading text="Opening the script…" big />
  {/if}
  <!-- Write stays alive once shown (TS-1): put aside out of the page while another tab is shown, so coming back is
       instant and lands where you were, with no rows drawn again. -->
  {#if script && dir && !missing && (writeKept || writeShown)}
    <div class="write" {@attach aside(writeShown)}>
      <Write {room} bind:script={() => script!, keepScript} bind:finding {seek} onSought={() => (seek = null)} shown={writeShown} {dir} root={folder} folderName={path[0]} {voice} {player} canPlay={canPlay} onPlayFrom={play} {name} {flagged} onFlag={flag} onChange={changed} onDeleted={deleted} onUndo={offer} onStep={step} onAct={(a) => file.steps.act(a)} onNotice={(m) => (notice = m)} onPrintBoard={printBoard}
        talk={noted.open} {talking} onTalk={showComment} visit={marks} {came} started={file.started.rows} />
    </div>
  {/if}
</main>
{#snippet visitBar(shown: Marks)}
  <VisitBar visit={shown} left={visits.seen.size > 0} at={visits.ids.indexOf(visits.on)} bind:edits={visits.edits} onStep={(by) => visits.step(by)}
    onDone={() => visits.done()} />
{/snippet}
{#if script && dir && !clash && (mode === 'write' || (mode === 'review' && !locked))}
  <Planning {dir} locked={held} looks={session.looks} docks={side} count={noted.read ? noted.open.length : null} comments={mode === 'write' ? comments : undefined} wiki={mode === 'write' ? wikiPanel : undefined} plugins={mode === 'write' && plugs.tabs.length ? pluginsPanel : undefined} />
{/if}
{#if (tour !== undefined || meet.asked || meet.playing) && script && dir && !clash && !printing && !exporting}{#await tourScreen() then { default: Tour }}<Tour tab={mode} again={tour} onTab={switchMode} />{:catch}{/await}{/if}
{#snippet wikiPanel()}{#await wikiScreen() then { default: Wiki }}<Wiki root={folder} me={name} />{:catch}{/await}{/snippet}
{#snippet pluginsPanel()}<PluginTab plugged={plugs} />{/snippet}
{#if plugs.managing}{#await pluginsScreen() then { default: Plugins }}<Plugins plugged={plugs} onOpen={openPlugin} onClose={() => (plugs.managing = false)} />{:catch}{/await}{/if}
{#if plugs.win}<PluginWindow plugged={plugs} />{/if}
{#snippet comments()}
  {#if script && dir}
    <Comments {dir} root={folder} title={title ?? ''} {script} {notes} ready={noted.read} ends={noted.ends} me={name} {back} since={roundFrom} looks={session.looks} older={!!viewing} bind:active={() => talking, (id) => ((talking = id), (talkLit = []))} lit={talkLit} {goTo} onAdd={noteHere} onApply={apply} onShow={showRow} onUse={useFile} />
  {/if}
{/snippet}
</div>
{/if}
<style>
  .back-to-row { position: fixed; z-index: 6; left: 50%; top: calc(var(--bar-h, 0px) + 12px); transform: translateX(-50%); min-height: 40px;
    padding: 0 16px; border: 1px solid var(--accent-tint-strong); border-radius: var(--pill); background: var(--ground); color: var(--accent); font-size: var(--text-l);
    font-weight: 500; box-shadow: var(--pop-shadow); }
  .page { display: flex; }
  .locked { display: flex; align-items: center; gap: 12px 24px; flex-wrap: wrap; margin-bottom: 16px; padding: 10px 16px; border-radius: var(--radius-l);
    background: color-mix(in srgb, var(--accent) 8%, var(--ground)); color: var(--accent); font-size: var(--text-l); line-height: 1.5; }
  .locked > span:first-child, .quick > span:first-child, .archived > span:first-child { flex: 1; min-width: 280px; }
  /* Archived (the mock-up): grey, quiet, the one way out beside it. */
  .archived { display: flex; align-items: center; gap: 12px 24px; flex-wrap: wrap; margin-bottom: 16px; padding: 8px 16px; border-radius: var(--radius-l);
    border: 1px solid var(--line); background: var(--surface-sunken); color: var(--ink-2); font-size: var(--text-l); line-height: 1.5; }
  /* Quick fix during review (RF-1b): amber like a flag, as the mock-up. */
  .quick { display: flex; align-items: center; gap: 12px 24px; flex-wrap: wrap; margin-bottom: 16px; padding: 10px 16px; border-radius: var(--radius-l);
    border: 1px solid var(--flag-line); background: var(--flag-tint); color: var(--flag); font-size: var(--text-l); line-height: 1.5; }
  .locked .acts { display: flex; gap: 20px; }
  .locked .link { border: 0; padding: 0; background: none; color: var(--accent); font-weight: 500; text-decoration: underline; }
  main { flex: 1; max-width: 1180px; margin: 0 auto; padding: 32px 16px 64px; }
  /* With the timeline's drawer (Write, Review), the drawer is the end of the page: no room below it, or scrolled to
     the end it rested 64 px above the window's bottom, as if half open (#187). */
  main:has(:global(.timeline)) { padding-bottom: 0; }
  /* Write starts close under the top bar (RM-1, Kiva's Go 2026-12-23): more rows on screen. */
  main.writing { padding-top: 12px; }
  .empty { text-align: center; padding-top: 10vh; }
  .empty h1 { margin: 0 0 8px; font-size: var(--text-6xl); font-weight: 600; }
  .empty p { margin: 0 auto 12px; max-width: 460px; color: var(--muted); line-height: 1.5; }
</style>
