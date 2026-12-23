<script lang="ts" module>
  import PersonDot from './PersonDot.svelte';
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('history', 10, { target: 'versions', title: 'Every version', text: 'Each save is a version, newest first, with who made it, when, and the note sent with it.' });
  tourStep('history', 20, { target: 'changes', title: 'What changed', text: 'Old words struck through, new ones in green. Restore this version brings back any older one.' });
  tourStep('history', 30, { target: 'publish', title: 'Official versions', text: 'Publish a named version, w1, w2 …, when a draft is signed off. The small saves between them fold away.' });
  tourStep('history', 40, { target: 'split', title: 'Split Off', text: 'Starts a new line from the version the ring is on, under a name you give it: try something there without changing the main one. Join Lines brings the two back together.' });
</script>

<script lang="ts">
  import { duringReview, QUICK } from '../lib/turns';
  import Icon from './Icon.svelte';
  import IcChevronDown from '@lucide/svelte/icons/chevron-down';
  import IcChevronRight from '@lucide/svelte/icons/chevron-right';
  import IcMinus from '@lucide/svelte/icons/minus';
  import IcPlus from '@lucide/svelte/icons/plus';
  import Notice from './Notice.svelte';
  import { lock } from '../lib/lock.svelte';
  import { opens } from '../lib/opening.svelte';
  import { problem } from '../lib/problems';
  import { flatQuotes, linkWords } from '../lib/replyquote';
  import NoteText from './NoteText.svelte';
  import { onMount } from 'svelte';
  import { webLink } from '../lib/published';
  import { changes, holdEnds, isOfficial, isSend, isUnpublish, listVersions, nextName, officialName, outForReview, OUTSIDE, seriesOf, summary, unchanged, versionNames, type Version } from '../lib/history';
  import { isOpen, threads, type Note, type Thread } from '../lib/comments';
  import { math, showLists, toHtml } from '../lib/format';
  import { wordChanges } from '../lib/wordchanges';
  import { cellKey, placeComments, stateParts } from '../lib/historycomments';
  import { parseVersion, rows, writeScript } from '../lib/script';
  import { at } from '../lib/when';
  import { who } from '../lib/who.svelte';
  import Attached from './Attached.svelte';
  import FilePreviews from './FilePreviews.svelte';
  import { filesNotIn, shownFiles } from '../lib/shown';
  import HistoryJoin from './HistoryJoin.svelte';
  import HistoryPlayer from './HistoryPlayer.svelte';
  import PlayIcon from './PlayIcon.svelte';
  import HistoryTree from './HistoryTree.svelte';
  import { joined, moveBase, offers, pickKey, taken, toggleLit, type Offer, type Picks } from '../lib/joining';
  import { knob } from '../lib/knobs';
  import { branchName, listBranches, WORKING, type Branch } from '../lib/branches';
  import Loading from './Loading.svelte';
  import { undo } from '../lib/undo.svelte';

  let {
    dir,
    notes,
    branch,
    onGo,
    onSplit,
    onRename,
    onRestore,
    onJoin,
    onPublish,
    onOpen,
    onRow,
    onDelete,
    me,
    looking,
    splitAsked = false,
    onMove,
    quick = false,
    hush = false,
  }: {
    dir: FileSystemDirectoryHandle;
    notes: Note[];
    branch: string; // the branch this person works in (HI-4c): '' is script.md
    onGo: (branch: string) => void; // work in another branch
    onSplit: (name: string, from: Version) => Promise<void>; // Split Off: a new branch from this version, then work in it
    onRename: (branch: string, typed: string) => Promise<Branch | null>; // a new name for an open branch, or null when none was written
    onRestore: (version: Version) => void;
    // A join (HI-4b, HI-4c): `text` is the base with cells taken from the versions `from`. It lands in the branch
    // `onto`, or in a new one named `fresh` that starts at the version `base`. `close`: branches to close after.
    onJoin: (join: { text: string; from: string[]; close: Branch[] } & ({ onto: string } | { fresh: string; base: Version })) => void;
    onPublish: (name: string) => Promise<Version | null>;
    onOpen: (id: string) => void; // a still-open comment, in Review
    onRow?: (row: string) => void; // a quote's row (KP-100): Write, at that row
    onDelete: (version: Version) => void; // a version with nothing in it of its own (HI-9); a split takes its branch along
    me: string; // this person's name: their dot on the timeline's "You are here"
    looking?: string; // an older save looked at (the ring is you, 2026-12-17): History opens on it, "You are here" on it
    splitAsked?: boolean; // Split Off from here, asked over Write: History opens with the name box open
    onMove: (version: Version | null, newest: boolean) => void; // the ring dropped: you go there (null: your newest)
    hush?: boolean; // HI-7: a window is over the script (the teleprompter, Export, Print): the version playing pauses
    quick?: boolean; // the tabs take turns (RF-1): an edit saved while in review is titled a quick fix (lib/turns.ts)
  } = $props();
  opens('tab: History', () => !!versions);

  // Newest first. Raw (AR-2): versions are never changed, only replaced, and a deep proxy of 2,000 slowed every lookup.
  let versions = $state.raw<Version[] | null>(null);
  let picked = $state(0);
  let error = $state('');
  let open = $state<Record<number, boolean>>({}); // folded groups opened, by the index of their first version
  let publishing = $state(false);
  let typedName = $state('');
  let nameMissing = $state(false);
  let nameInput = $state<HTMLInputElement>();
  let repliesOpen = $state<Record<string, boolean>>({}); // comments whose replies are shown, by id

  onMount(load);

  // HI-3: the newest 50 first. After the first "Show 50 older", the next ones come as the end scrolls near.
  const PAGE = 50;
  let shown = $state(PAGE);
  let auto = $state(false);
  const older = $derived(Math.max((versions?.length ?? 0) - shown, 0));
  function showOlder() {
    shown += PAGE;
    auto = true;
  }
  // Watched again after each load: when older saves fold into one line, the end can still be in sight.
  function nearEnd(node: HTMLElement, _shown: number) {
    const watch = new IntersectionObserver((seen) => seen.some((s) => s.isIntersecting) && showOlder(), { rootMargin: '400px' });
    watch.observe(node);
    return {
      update() {
        watch.unobserve(node);
        watch.observe(node);
      },
      destroy: () => watch.disconnect(),
    };
  }

  async function load() {
    try {
      // Read together, then shown in one go: between the two, the newest save of all showed as picked for a moment,
      // which in another branch read "Starting from …" (seen on the live site, 2026-12-09).
      const [read, branches] = await Promise.all([listVersions(dir), listBranches(dir).catch(() => [])]);
      const list = read.reverse();
      // History opens where you are: the newest save of the branch worked in (#780). It opened on the newest official
      // version, so after a review the timeline's ring sat on the pill, not on your own newest save.
      named = new Map(branches.map((b) => [b.id, b]));
      const looked = looking ? list.findIndex((v) => v.id === looking) : -1; // an older save looked at: you are there
      picked = looked >= 0 ? looked : Math.max(list.findIndex(inBranch), 0);
      versions = list;
      [others, picks, naming] = [[], {}, null]; // naming: a box left open keeps itself showing (HI-4k)
      if (splitAsked) startNaming('split');
      shown = Math.max(PAGE, picked + 1);
    } catch (e) {
      error = problem("History couldn't be read. If the shared folder is still syncing, wait a moment and try again.", 'reading History', e);
    }
  }

  // The newest version of the branch worked in is the script as it is: what a join lands on, and never restored.
  let named = $state(new Map<string, Branch>());
  // The branch out for review (HI-4d), for the timeline; only once the script has named branches.
  const reviewing = $derived.by(() => {
    const out = named.size ? outForReview([...(versions ?? [])].reverse()) : null;
    return out && !named.get(out.branch)?.closed ? out.branch : undefined;
  });
  // A branch renamed on the timeline: one more record, offered back with Undo.
  async function rename(id: string, typed: string) {
    const was = named.get(id)?.name;
    const after = await onRename(id, typed);
    if (!after || !was) return;
    named = new Map(named).set(id, after);
    undo.offer({ name: was, what: ' renamed. Undo puts the old name back.', back: async () => {
      const back = await onRename(id, was);
      if (back) named = new Map(named).set(id, back);
    } });
  }
  const inBranch = (v: Version) => (v.branch ?? '') === branch;
  // lock.on is also on while an older save is looked at (HI-12); History's own steps stop only when published.
  const published = $derived(lock.on && !looking);
  // What can be deleted (HI-9): a version with nothing of its own, nothing built on it, and not a status change; a
  // branch that holds only its split, from the bin on its name. Not while the script is locked (published).
  const deletable = (v: Version) => !published && !!versions && unchanged(versions, v, [...named.values()].map((b) => b.from));
  const emptyLines = $derived(new Set((versions ?? []).filter((v) => v.kind === 'split' && v.branch && named.has(v.branch) && deletable(v)).map((v) => v.branch!)));
  const deleteLine = (id: string) => {
    const split = versions?.find((v) => v.kind === 'split' && v.branch === id);
    if (split) onDelete(split);
  };
  const mineAt = $derived(Math.max((versions ?? []).findIndex(inBranch), 0));
  // Where you are (the ring is you, 2026-12-17): the older save looked at, or the newest of the line worked in.
  const lookedAt = $derived(looking ? (versions ?? []).findIndex((v) => v.id === looking) : -1);
  const hereAt = $derived(lookedAt >= 0 ? lookedAt : mineAt);

  const names = $derived(versionNames([...(versions ?? [])].reverse())); // official versions' names (#240)
  const nextPublished = $derived(nextName(versions ?? [], 'w'));
  // The official versions, newest first.
  const officials = $derived((versions ?? []).filter((v) => names.has(v.id)));
  // Where each version is, and each official one among the officials (AR-2: looked up for every entry shown).
  const placeOf = $derived(new Map((versions ?? []).map((v, i) => [v.id, i] as const).reverse())); // the first of a doubled id
  const officialAt = $derived(new Map(officials.map((v, k) => [v.id, k])));

  // Without official versions: every version. With them: the official ones and the sends for review, and the small
  // saves between them folded into one line until opened.
  type Item = { kind: 'one'; i: number } | { kind: 'group'; first: number; list: number[]; label: string };
  const items = $derived.by((): Item[] => {
    const list = (versions ?? []).slice(0, shown);
    if (!names.size) return list.map((_, i) => ({ kind: 'one', i }));
    const out: Item[] = [];
    let group: number[] = [];
    const flush = (label: string) => {
      if (group.length) out.push({ kind: 'group', first: group[0], list: group, label: `${count(group.length)} ${label}` });
      group = [];
    };
    list.forEach((v, i) => {
      if (!isOfficial(v) && !isSend(v) && !isUnpublish(v)) return void group.push(i);
      flush(isOfficial(v) ? `since ${names.get(v.id)}` : isUnpublish(v) ? 'since unpublished' : 'since sent for review');
      out.push({ kind: 'one', i });
    });
    flush(`before ${names.get(officials.at(-1)!.id)}`);
    return out;
  });

  const count = (n: number) => (n === 1 ? '1 change' : `${n} changes`);

  // A send for review that made no version, because nothing had changed since the newest one (RV-9): its name.
  function still(i: number): string {
    const v = versions![i];
    return isSend(v) && !v.official ? officialName(versions!.slice(i + 1).reverse(), v.text) : '';
  }

  // The version a version is compared with: for an official one, the official one before it; otherwise its first
  // parent, else the one before it in time.
  function before(i: number): Version | undefined {
    const list = versions!;
    const k = officialAt.get(list[i].id) ?? -1;
    if (k >= 0 && officials[k + 1]) return officials[k + 1];
    const parent = placeOf.get(list[i].parents[0] ?? '');
    return (parent === undefined ? undefined : list[parent]) || list[i + 1];
  }

  function title(i: number): string {
    const v = versions![i];
    const name = names.get(v.id);
    if (name) return `${name} · ${v.note}`;
    if (still(i)) return `${v.note} (still ${still(i)})`;
    const words = summary(v, before(i));
    return quick && duringReview(v, before(i)) ? `${QUICK}: ${words.charAt(0).toLowerCase()}${words.slice(1)}` : words;
  }

  // Lit dots (HI-4b, lib/joining.md): `picked` is the base, the first lit; `others` are lit after it, to take from.
  let others = $state<number[]>([]);
  let playing = $state(''); // HI-7: the version whose player is open beside its changes
  let picks = $state<Picks>({});
  const lit = $derived([picked, ...others]);
  // The list reaches as far back as anything lit.
  function light(next: number[]) {
    if (next.join() === lit.join()) return; // the last lit dot clicked: nothing changes
    [picked, ...others] = next;
    playing = ''; // HI-7: another version picked closes the player
    shown = Math.max(shown, ...next.map((i) => i + 1));
  }
  // Back to my newest save (#780, was Back to where I am): the newest save of the line worked in, alone, as History
  // opens; an older save looked at is left (the ring is you).
  const home = () => ((moved = null), light([mineAt]), lookedAt >= 0 && onMove(null, true)); // a Split Off's Cancel then leaves it here
  // The ring dropped on a dot (the ring is you, Kiva 2026-12-17): with nothing else lit you go there, to work on a
  // line's newest save or to look at an older one. With dots lit for a join, it only moves the base, as before.
  function drop(i: number) {
    const joining = others.length > 0;
    light(moveBase(lit, i));
    if (!joining) onMove(versions![i], tips.has(i) && !named.get(branchOf(i))?.closed);
  }

  // What the lit versions offer for each cell of the base's rows, and what has been taken.
  const sources = $derived(lit.map((i) => versions![i]));
  const joinRows = $derived(others.length ? offers(sources.map((v) => parseVersion(v.text))) : []);
  const takes = $derived(taken(joinRows, picks, sources.map((v) => v.id)));
  const short = (i: number) => names.get(versions![i].id) ?? title(i);
  function take(row: string, cell: string, offer: Offer | null) {
    if (offer) picks[pickKey(row, cell)] = { text: offer.text, from: offer.from.map((s) => sources[s].id) };
    else delete picks[pickKey(row, cell)];
  }
  // Where a join lands (HI-4c, the agreed design): with the base at the newest version of an open branch, onto that
  // branch; anywhere else (an older dot, a closed branch) it starts a new branch there.
  const branchOf = (i: number) => versions![i].branch ?? '';
  const tips = $derived(new Set([...new Set((versions ?? []).map((v) => v.branch ?? ''))].map((b) => versions!.findIndex((v) => (v.branch ?? '') === b))));
  const onto = $derived(tips.has(picked) && !named.get(branchOf(picked))?.closed ? branchOf(picked) : null);
  const atNewest = $derived(picked === mineAt);
  const lineName = (b: string) => named.get(b)?.name ?? 'the working line';
  const heading = $derived.by(() => {
    if (!others.length) return naming === 'split' ? 'Starting a new branch' : atNewest ? 'You are at the newest save' : picked === lookedAt ? `You are at ${short(picked)}` : `Looking at ${short(picked)}`;
    return atNewest ? 'Joining into the newest save' : onto !== null ? `Joining into ${lineName(onto)}` : `Joining from ${short(picked)} into a new branch`;
  });
  const status = $derived.by(() => {
    if (!others.length && !naming && picked === lookedAt) return 'An older save: read-only in Write and Review. Split Off to work from it, or drag the ring to a newest save.';
    if (!others.length) return naming === 'split' ? 'Name it below.' : 'The ring is where you are: drag it onto a save to go there. Click a dot to light it; lit dots can be joined into the script.';
    if (!takes.length) return `${others.length === 1 ? '1 dot' : `${others.length} dots`} to take from. Take a cell in the rows below to join.`;
    const into = atNewest ? 'the script' : onto !== null ? lineName(onto) : 'a new branch';
    return `${takes.length === 1 ? '1 cell taken. Join Lines puts it' : `${takes.length} cells taken. Join Lines puts them`} into ${into}.`;
  });
  // The open named branches whose newest version was taken from: a join can close them ("grow together").
  const tookFrom = $derived(new Set(takes.flatMap((t) => picks[pickKey(t.row, t.cell)]?.from ?? [])));
  const closable = $derived([...named.values()].filter((b) => !b.closed && b.id !== onto && [...tips].some((i) => branchOf(i) === b.id && tookFrom.has(versions![i].id))));
  let closing = $state(false);
  // A Join with nothing to join says so and the button shakes.
  let nothing = $state('');
  const say = (why: string) => ((nothing = why), void setTimeout(() => (nothing = ''), knob('join-notice', 3200)));
  const joinText = () => writeScript(joined(parseVersion(versions![picked].text), takes));
  const joining = () => ({ text: joinText(), from: others.map((i) => versions![i].id), close: closing ? closable : [] });
  // Join Lines first plays the join on the timeline (HistoryTree: about 0.75 s, none with less motion), then makes it.
  let landing = $state(false);
  async function land(j: Parameters<typeof onJoin>[0]) {
    if (landing) return;
    landing = true;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await new Promise((done) => setTimeout(done, knob('join-glide', 750)));
    landing = false;
    onJoin(j);
  }
  function join() {
    if (!takes.length) return say(others.length ? 'Nothing to join yet. Take a cell in the rows below first.' : 'Nothing to join yet. Click a dot, then take a cell in the rows below.');
    if (onto !== null) return land({ ...joining(), onto });
    startNaming('join'); // from an older dot: a new branch, named first
  }

  // Split Off (HI-4c): the one lit dot starts a branch there. A new branch asks for a name first (the user's pick),
  // in the bar, whether Split Off or a join starts it; the timeline previews the new line under that name while it
  // is typed. From the newest save of a line it starts a new named pass, the old line kept to go back to (HI-4k,
  // the user, 2026-12-11); there the preview waits for the name box, or every visit to History would show one.
  let naming = $state<'split' | 'join' | null>(null);
  const canSplit = $derived(!others.length);
  const fromOlder = $derived(canSplit && !tips.has(picked));
  const fresh = $derived(fromOlder || (canSplit && naming === 'split') || (others.length > 0 && onto === null)); // what is lit would start a new branch
  let branchTyped = $state('');
  let branchMissing = $state(false);
  let branchInput = $state<HTMLInputElement>();
  let splitting = $state(false);
  $effect(() => void (fresh || (naming = null)));
  // One dot clicked on the timeline, nothing taken: it is the one meant (the user, 2026-12-11, HI-4j), so Split Off
  // makes it the base first; Cancel puts the base back.
  const fromLit = $derived(others.length === 1 && !takes.length);
  let moved: number[] | null = null; // what was lit before Split Off moved the base
  function startNaming(what: 'split' | 'join') {
    [naming, branchTyped, branchMissing, moved] = [what, '', false, null];
    queueMicrotask(() => branchInput?.focus());
  }
  function stopNaming() {
    naming = null;
    if (moved) light(moved);
    moved = null;
  }
  function startSplit() {
    if (canSplit) return startNaming('split');
    if (fromLit) return startNaming('split'), (moved = lit), light([others[0]]);
    say(others.length > 1 ? 'Split Off starts from one version. Turn the other lit dots off first.' : 'Split Off starts from one version, not the cells taken. Turn the other lit dots off first.');
  }
  async function split(e: SubmitEvent) {
    e.preventDefault();
    if (!branchName(branchTyped)) return void ((branchMissing = true), branchInput?.focus());
    if (naming === 'join') return land({ ...joining(), fresh: branchTyped, base: versions![picked] });
    if (splitting) return;
    splitting = true;
    await onSplit(branchTyped, await startOf(picked)).finally(() => (splitting = false));
  }

  // From the newest save of a line (HI-4k), the pass starts from that line's newest save as it is now: someone may
  // have saved on it since History was read (the fresh-eyes review). An older dot is what it is.
  async function startOf(i: number): Promise<Version> {
    const v = versions![i];
    if (!tips.has(i)) return v;
    const now = await listVersions(dir).catch(() => []);
    return now.reverse().find((n) => (n.branch ?? '') === (v.branch ?? '')) ?? v;
  }

  function startPublish() {
    publishing = true;
    typedName = '';
    nameMissing = false;
    queueMicrotask(() => nameInput?.focus());
  }

  async function publish(e: SubmitEvent) {
    e.preventDefault();
    const name = typedName.trim();
    if (!name) return void ((nameMissing = true), nameInput?.focus());
    if (!(await onPublish(name))) return;
    publishing = false;
    await load();
  }


  const selected = $derived(versions?.[picked]);
  const selectedChanges = $derived(versions && selected ? changes(before(picked)?.text, selected.text) : []);
  // An official version is compared with the official one before it, named.
  const comparedWith = $derived(selected && names.has(selected.id) ? names.get(officials[officialAt.get(selected.id)! + 1]?.id ?? '') : undefined);

  // Comments in History (RV-6, board 48): each on the version whose change it led to, or on the one current when it
  // was made. A version shows those of every version since the one it is compared with (an official one gathers
  // the small saves folded under it).
  // PF-4: only the versions shown, and those they are compared with, are looked at (2,000 took over a second).
  const placed = $derived.by(() => {
    const list = versions ?? [];
    const oldest = Math.max(-1, ...list.slice(0, shown).map((_, i) => coveredEnd(i) - 1));
    return placeComments([...list].reverse(), threads(notes, false, holdEnds(list)), list.length - 1 - oldest);
  });
  function coveredEnd(i: number): number {
    const b = before(i);
    return Math.max(b ? placeOf.get(b.id)! : versions!.length, i + 1);
  }
  function covered(i: number): number[] {
    return Array.from({ length: coveredEnd(i) - i }, (_, k) => i + k);
  }
  function commentCount(i: number): number {
    return covered(i).reduce((n, k) => {
      const p = placed.get(versions![k].id);
      return n + (p ? p.open.length + [...p.changed.values()].reduce((m, list) => m + list.length, 0) : 0);
    }, 0);
  }
  const why = $derived.by(() => {
    const under = new Map<number, Thread[]>();
    const rest: Thread[] = [];
    if (!versions || !selected) return { under, rest };
    for (const k of covered(picked)) {
      const p = placed.get(versions[k].id);
      if (!p) continue;
      for (const [key, list] of p.changed) {
        const i = selectedChanges.findIndex((c) => c.row && (c.field ? key === cellKey(c.row, c.field) : key.startsWith(`${c.row}:`)));
        if (i < 0) rest.push(...list);
        else under.set(i, [...(under.get(i) ?? []), ...list]);
      }
      rest.push(...p.open);
    }
    const byTime = (a: Thread, b: Thread) => (a.comment.when < b.comment.when ? -1 : 1);
    for (const list of under.values()) list.sort(byTime);
    return { under, rest: rest.sort(byTime) };
  });
  const rowNumbers = $derived(new Map(selected ? rows(parseVersion(selected.text)).map((r, i) => [r.id, i + 1]) : []));
  const FIELD = { dialogue: 'Dialogue', on_screen: 'On screen', files: 'Images & files' };
  function cell(t: Thread): string {
    const n = rowNumbers.get(t.comment.row ?? '');
    return n ? `row ${n}, ${t.comment.on === 'timeline' ? 'on the timeline' : FIELD[t.comment.field ?? 'dialogue']}` : 'a removed row';
  }
  // A Files change's lines (HI previews, Kiva's pick 2026-12-10: only the files put in or taken out get one).
  const files = (text: string) => shownFiles(['(empty)', '(new file)'].includes(text) ? [] : text.split('\n'));
  // A status change is one quiet line under the changes (UI-6): it is the app's, not the script's words.
  const statusChange = $derived(selectedChanges.find((c) => c.where === 'Status'));
  let restOpen = $state(false); // the comments nothing changed for yet, shown on a click (UI-6)
  // A change's words, unless it is the app's own: a status, or what stands for nothing.
  const theScripts = (change: { where: string }, text: string) => change.where !== 'Status' && !['(empty)', '(none)', '(new file)'].includes(text);
</script>

{#if error}
  <Notice details={error}>{error}</Notice>
{:else if !versions}
  <Loading text="Reading History…" big />
{:else if versions && versions.length === 0}
  <p class="empty">No history yet.<span class="help"> It starts with the next save.</span></p>
{:else if versions && selected}
  {#snippet entry(i: number)}
    {@const version = versions![i]}
    {@const n = names.get(version.id)}
    {@const c = commentCount(i)}
    <button class="entry" class:official={n} class:picked={i === picked} aria-current={i === picked ? 'true' : undefined}
      onclick={() => light([i])}>
      <span class="note">{#if n}<span class="tag version-tag {seriesOf(n)}">{n}</span>{@render note(version)}{:else}{title(i)}{/if}</span>
      <span class="meta">{version.kind === 'official' ? 'Published by ' : ''}{#if !version.who.includes(' and ') && version.who !== OUTSIDE}<PersonDot name={version.who} size="s" />{' '}{/if}<span data-hide>{version.who}</span>{` · `}{at(Date.parse(version.when))}{c ? ` · ${c === 1 ? '1 comment' : `${c} comments`}` : ''}</span>
      <!-- KP-33: notes drawn with their formatting, as Write's Comments tab draws them (escaped, marks shown). A version
           file is untrusted: a note that isn't words is skipped or shown as text, never stops the list. -->
      {#if typeof version.message === 'string' && version.message}<span class="message" data-hide use:math={version.message}>{@html toHtml(showLists(version.message))}</span>{/if}
      {#if version.link}<span class="message" data-hide>{version.link}</span>{/if}
      {#each version.notes ?? [] as n (n.id)}<span class="message"><b><span data-hide>{n.by}</span>:</b> <span data-hide use:math={n.text}>{@html toHtml(showLists(String(n.text ?? '')))}</span></span>{/each}
    </button>
  {/snippet}
  {#snippet bar()}
    <div class="bar">
      <div>
        <!-- Looking round, the headline also says where this person is (#780): looking is not moving. -->
        <h2>{heading}{#if !atNewest && !others.length && !naming}<span class="in-line">{' · you are in '}<span data-hide={branch ? '' : undefined}>{branch ? lineName(branch) : WORKING}</span></span>{/if}</h2>
        <p class="meta help">{status}</p>
      </div>
      <div class="actions">
        {#if nothing}<Notice kind="note" small>{nothing}</Notice>{/if}
        <button class="outline" disabled={atNewest && !others.length && lookedAt < 0} onclick={home}>Back to my newest save</button>
        <button class="primary" class:shake={nothing} class:off={!takes.length} onclick={join}>Join Lines</button>
        <button class="outline" class:off={!canSplit && !fromLit} data-tour="split" onclick={startSplit}>Split Off</button>
      </div>
    </div>
    {#if naming}
      {@const does = naming === 'join' ? 'Join Lines' : 'Split Off'}
      <form class="split" aria-label={does} novalidate onsubmit={split}>
        <label>Name the new branch
          <input bind:this={branchInput} bind:value={branchTyped} maxlength="40" oninput={() => (branchMissing = false)} onkeydown={(e) => e.key === 'Escape' && stopNaming()} placeholder="Shorter cut" />
        </label>
        <button class="primary" type="submit" disabled={splitting}>{does}</button>
        <button class="link" type="button" onclick={stopNaming}>Cancel</button>
        {#if branchMissing}<Notice small>Give it a name first.</Notice>{/if}
        <p class="meta help">It starts as {short(picked)}{naming === 'join' ? ', with the cells you took,' : ''} and keeps its own text. You go straight into it; the other lines stay as they are.</p>
      </form>
    {/if}
    {#if closable.length && takes.length}
      <label class="closing"><input type="checkbox" bind:checked={closing} /><span>Close the {closable.length === 1 ? 'branch' : 'branches'} I took from ({#each closable as b, i (b.id)}{i ? ', ' : ''}<span data-hide>{b.name}</span>{/each})<span class="help">: {closable.length === 1 ? 'its line ends' : 'their lines end'} at this join.</span></span></label>
    {/if}
  {/snippet}
  <HistoryTree {versions} {lit} joining={onto !== null} {landing} apart={fresh ? branchName(branchTyped) || 'New branch' : undefined} {named} {branch} {reviewing} current={hereAt} {me} {onGo} onRename={rename} removable={emptyLines} onRemove={deleteLine} {title} {bar} onLight={(i) => light(toggleLit(lit, i))} onBase={drop} />
  <div class="history">
    <div class="versions">
      <div class="nav-top">
        <h2>Versions</h2>
        <button class="primary small" data-tour="publish" onclick={startPublish}>Publish official version</button>
      </div>
      <nav aria-label="Versions" data-tour="versions">
        {#each items as item (item.kind === 'one' ? versions[item.i].id : `g${item.first}`)}
          {#if item.kind === 'one'}
            {@render entry(item.i)}
          {:else}
            <div class="group">
              <button class="fold" aria-expanded={!!open[item.first]} onclick={() => (open[item.first] = !open[item.first])}>
                <Icon of={open[item.first] ? IcChevronDown : IcChevronRight} /> {item.label}
              </button>
              {#if open[item.first]}
                {#each item.list as i (versions[i].id)}{@render entry(i)}{/each}
              {/if}
            </div>
          {/if}
        {/each}
      </nav>
      {#if older}
        <div class="more">
          <p class="meta">Showing the newest {shown.toLocaleString('en-US')} of {versions.length.toLocaleString('en-US')} versions.{auto ? ' Older ones load as you scroll.' : ''}</p>
          {#if auto}
            <div use:nearEnd={shown} aria-hidden="true"></div>
          {:else}
            <button class="outline" onclick={showOlder}>Show {Math.min(PAGE, older)} older</button>
          {/if}
        </div>
      {/if}
    </div>
    {#if others.length}
    <HistoryJoin rows={joinRows} labels={lit.map((i) => ({ who: versions![i].who, what: short(i) }))} chosen={(row, cell) => takes.find((t) => t.row === row && t.cell === cell)?.text} onTake={take} />
    {:else}
    <section class="detail" aria-label="Changes">
      {#if publishing}
        <form class="publish" aria-label="Publish official version" novalidate onsubmit={publish}>
          <h2>Publish official version</h2>
          <label>Name it
            <input bind:this={nameInput} bind:value={typedName} oninput={() => (nameMissing = false)} placeholder="Final for recording" />
          </label>
          {#if nameMissing}<Notice small>Give it a name first.</Notice>{/if}
          <p class="meta">It becomes {nextPublished}: the script as it is now, kept and shown in History. Everyone sees it.</p>
          <div class="actions">
            <button class="primary" type="submit">Publish {nextPublished}</button>
            <button class="link" type="button" onclick={() => (publishing = false)}>Cancel</button>
          </div>
        </form>
      {/if}
      <div class="top">
        <h2>{#if names.get(selected.id)}{names.get(selected.id)} · {@render note(selected)}{:else}{title(picked)}{/if}</h2>
        <span class="acts">
          {#if rowNumbers.size}
            <button class="outline play" aria-pressed={playing === selected.id} onclick={() => (playing = playing === selected.id ? '' : selected.id)}><PlayIcon />Play this version</button>
          {/if}
          {#if deletable(selected)}
            <button class="outline bad" onclick={() => onDelete(selected)}>{selected.kind === 'split' ? 'Delete this branch' : 'Delete this version'}</button>
          {/if}
          {#if picked !== mineAt && !published}
            <button class="outline" onclick={() => onRestore(selected)}>Restore this version</button>
          {/if}
        </span>
      </div>
      <p class="meta">
        {selected.kind === 'official' ? 'Published by ' : ''}<span data-hide>{selected.who}</span>{` · `}{at(Date.parse(selected.when))}{before(picked)
          ? ` · changes compared with ${comparedWith ?? 'the version before'}`
          : ''}
        {#if picked === mineAt}<br />This is the current version.{/if}
      </p>
      {#if webLink(selected.link ?? '')}<p class="meta"><a href={webLink(selected.link ?? '')} target="_blank" rel="noopener" data-hide>{selected.link}</a></p>{/if}
      {#snippet thread(t: Thread, inRest: boolean)}
        {@const suggestion = t.comment.kind === 'suggestion'}
        <div class="comment" role="group" aria-label="{suggestion ? 'Suggestion' : 'Comment'} by {t.comment.who}">
          <div class="who"><span class="head"><PersonDot name={t.comment.who} size="s" /> <strong data-hide>{t.comment.who}</strong>{inRest ? ` · ${cell(t)}` : ''} · {at(Date.parse(t.comment.when))}{t.comment.edited ? ' · edited' : ''}</span><span class="state">{@render state(t)}</span></div>
          {#if suggestion}
            <p class="text">Replace “<span class="was" data-hide>{t.comment.quote}</span>” with “<span class="is" data-hide>{t.comment.replace}</span>”.</p>
            {#if t.comment.text}<p class="text why"><b>Why:</b> <span data-hide>{linkWords(t.comment.text)}</span></p>{/if}
          {:else}
            {#if t.comment.quote}<blockquote data-hide style:border-left-color={who.line(t.comment.who) || null}>{t.comment.quote}</blockquote>{/if}
            {#if t.comment.text}<div class="text" data-hide><NoteText text={t.comment.text} onrow={onRow} /></div>{/if}
            {#if t.comment.files?.length}<Attached {dir} files={t.comment.files} />{/if}
          {/if}
          {#if t.replies.length}
            {@const shown = !!repliesOpen[t.comment.id]}
            <button class="link replies" aria-expanded={shown} onclick={() => (repliesOpen[t.comment.id] = !shown)}>
              {shown ? 'Hide ' : ''}{t.replies.length === 1 ? '1 reply' : `${t.replies.length} replies`}
            </button>
            {#if shown}{@render replies(t)}{/if}
          {/if}
          {#if inRest && isOpen(t)}<button class="link" onclick={() => onOpen(t.comment.id)}>Open in Review</button>{/if}
        </div>
      {/snippet}
      <!-- A comment's replies, opened under it (the whole card and the one-line one alike). -->
      {#snippet replies(t: Thread)}
        {#each t.replies as r (r.id)}
          <div class="reply">
            <div class="who"><span><PersonDot name={r.who} size="s" /> <strong data-hide>{r.who}</strong> · {at(Date.parse(r.when))}{r.edited ? ' · edited' : ''}</span></div>
            {#if r.text}<div class="text" data-hide><NoteText text={r.text} onrow={onRow} /></div>{/if}
            {#if r.files?.length}<Attached {dir} files={r.files} />{/if}
          </div>
        {/each}
      {/snippet}
      <!-- A comment under the change it led to (UI-6): one line, the change itself shows the words. -->
      {#snippet brief(t: Thread)}
        {@const suggestion = t.comment.kind === 'suggestion'}
        {@const said = suggestion ? t.comment.text : t.comment.text || t.comment.quote}
        {@const outcome = t.decision || t.resolved || t.held ? stateParts(t) : null}
        <div class="comment brief" role="group" aria-label="{suggestion ? 'Suggestion' : 'Comment'} by {t.comment.who}">
          <p><PersonDot name={t.comment.who} size="s" /> <strong data-hide>{t.comment.who}</strong>{suggestion ? '’s suggestion' : ' commented'}{#if outcome}, {outcome.what.toLowerCase()}{#if outcome.by}{' by '}<span data-hide>{outcome.by}</span>{/if}{/if}{#if said}: <span data-hide>{linkWords(flatQuotes(said))}</span>{/if}
            {#if t.replies.length}
              {@const shown = !!repliesOpen[t.comment.id]}
              {' · '}<button class="link replies" aria-expanded={shown} onclick={() => (repliesOpen[t.comment.id] = !shown)}>{shown ? 'Hide ' : ''}{t.replies.length === 1 ? '1 reply' : `${t.replies.length} replies`}</button>
            {/if}
          </p>
          {#if repliesOpen[t.comment.id]}{@render replies(t)}{/if}
        </div>
      {/snippet}
      <div class="dock">
      <div class="list">
      {#each selectedChanges as change, i (i)}
        {#if change !== statusChange}
        {@const marked = change.field === 'dialogue' || change.field === 'on_screen' ? wordChanges(change.old, change.new) : null}
        <div class="change" data-tour="changes">
          <div class="where">{change.where}</div>
          <div class="body">
            {#if marked}<p class="marked" data-hide use:math={marked}>{@html marked}</p>
            {:else}
            {#if change.old}<p class="old"><span class="sign"><Icon of={IcMinus} label="Removed" /></span><span class="struck" data-hide={theScripts(change, change.old) || undefined} use:math={change.old}>{@html toHtml(change.old)}</span></p>{/if}
            {#if change.field === 'files' && filesNotIn(files(change.old), files(change.new)).length}
              <div class="moved"><FilePreviews {dir} files={filesNotIn(files(change.old), files(change.new))} gone /></div>
            {/if}
            {#if change.new}<p class="new"><span class="sign"><Icon of={IcPlus} label="Added" /></span><span data-hide={theScripts(change, change.new) || undefined} use:math={change.new}>{@html toHtml(change.new)}</span></p>{/if}
            {#if change.field === 'files' && filesNotIn(files(change.new), files(change.old)).length}
              <div class="moved"><FilePreviews {dir} files={filesNotIn(files(change.new), files(change.old))} /></div>
            {/if}
            {/if}
          </div>
          {#if why.under.get(i)?.length}
            <div class="why">{#each why.under.get(i)! as t (t.comment.id)}{@render brief(t)}{/each}</div>
          {/if}
        </div>
        {/if}
      {:else}
        <p class="meta">Nothing in the rows changed.</p>
      {/each}
      {#if statusChange || why.rest.length}
        <div class="foot">
          {#if statusChange}
            <p class="status" data-tour={selectedChanges.length === 1 ? 'changes' : undefined}>Status <del>{statusChange.old}</del> <ins>{statusChange.new}</ins></p>
          {/if}
          {#if why.rest.length}
            <button class="link" aria-expanded={restOpen} onclick={() => (restOpen = !restOpen)}>
              {why.rest.length === 1 ? '1 comment' : `${why.rest.length} comments`} not acted on yet
            </button>
          {/if}
        </div>
        {#if restOpen && why.rest.length}
          <section class="rest" aria-label="Comments with no change yet">
            {#each why.rest as t (t.comment.id)}<div class="card">{@render thread(t, true)}</div>{/each}
          </section>
        {/if}
      {/if}
      </div>
      {#if playing === selected.id}
        {#key selected.id}
          <HistoryPlayer {dir} then={selected.text} now={picked === mineAt ? undefined : versions[mineAt].text} name={names.get(selected.id) ?? 'Then'}
            from={selectedChanges.flatMap((c) => (c.row ? [c.row] : []))} {hush} onClose={() => (playing = '')} />
        {/key}
      {/if}
      </div>
    </section>
    {/if}
  </div>
{/if}


<!-- A published version's name is the person's own ("Final for recording"); other notes are the app's ("Sent for review"). -->
{#snippet note(v: Version)}{#if v.kind === 'official'}<span data-hide>{v.note}</span>{:else}{v.note}{/if}{/snippet}

{#snippet state(t: Thread)}{@const p = stateParts(t)}{p.what}{#if p.by}{' by '}<span data-hide>{p.by}</span>{/if}{/snippet}

<style>
  .bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; margin-bottom: 10px; }
  .bar h2 { font-size: var(--text-2xl); }
  .bar h2 .in-line { font-weight: 400; color: var(--muted); }
  .bar .actions { align-items: center; }
  .bar .off { opacity: 0.4; }
  .split { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px 12px; margin-bottom: 12px; padding: 12px 16px; border: 1px solid var(--line); border-radius: var(--radius-xl); background: var(--ground); }
  .split label { display: flex; flex-direction: column; gap: 6px; font-size: var(--text-l); font-weight: 500; }
  .split input { font: inherit; font-size: var(--text-2xl); font-weight: 400; width: 260px; max-width: 100%; padding: 8px 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); background: var(--ground); }
  .split p { flex-basis: 100%; }
  .closing { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; font-size: var(--text-l); }
  .closing .help { color: var(--muted); }
  .nothing { padding: 6px 12px; border-radius: var(--radius-l); background: var(--ink); color: var(--white); font-size: var(--text-m); }
  .shake { animation: shake 0.4s; }
  @keyframes shake { 25% { transform: translateX(-5px); } 50% { transform: translateX(5px); } 75% { transform: translateX(-3px); } }
  .history { display: flex; flex-wrap: wrap; gap: 40px; align-items: flex-start; }
  .versions { flex: 1 1 280px; }
  nav { display: flex; flex-direction: column; gap: 4px; }
  h2 { margin: 0; font-size: var(--text-l); font-weight: 600; }
  .nav-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 8px; }
  .versions .nav-top h2 { margin: 0; }
  .group { display: flex; flex-direction: column; gap: 2px; padding: 6px 8px; border: 1px dashed var(--line-strong); border-radius: var(--radius-l); }
  .more { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; margin-top: 8px; padding: 14px 14px 0; border-top: 1px solid var(--line); }
  .fold { min-height: 32px; padding: 0 6px; border: 0; background: none; color: var(--muted); font-size: var(--text-m); font-weight: 500; text-align: left; }
  .tag { margin-right: 8px; }
  .entry.official { min-height: 64px; }
  .entry.official .note { font-weight: 600; }
  .publish { display: flex; flex-direction: column; gap: 10px; padding: 16px 20px; border: 1px solid var(--line); border-radius: var(--radius-xl); background: var(--surface); }
  .publish h2 { font-size: var(--text-2xl); }
  .publish label { display: flex; flex-direction: column; gap: 6px; font-size: var(--text-l); font-weight: 500; }
  .publish input { font: inherit; font-size: var(--text-2xl); font-weight: 400; padding: 10px 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); background: var(--white); }
  .missing { margin: 0; font-size: var(--text-m); color: var(--danger); }
  .actions { display: flex; gap: 8px; }
  .versions button.entry { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; min-height: 56px; padding: 10px 14px;
    border: 0; border-radius: var(--radius-l); background: none; text-align: left; }
  .versions button.entry:hover { background: var(--surface-sunken); }
  .versions button.entry.picked { background: var(--accent-tint); }
  .note { font-size: var(--text-l); font-weight: 500; color: var(--ink); }
  .message { margin-top: 4px; padding-left: 10px; border-left: 2px solid var(--line-strong); font-size: var(--text-m); line-height: 1.5;
    color: var(--ink); white-space: pre-wrap; overflow-wrap: anywhere; }
  .meta { margin: 0; font-size: var(--text-m); color: var(--muted); line-height: 1.5; }
  .meta a { color: var(--accent); overflow-wrap: anywhere; }
  .detail { flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 16px; }
  .top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
  .top h2 { font-size: var(--text-4xl); }
  .top .acts { display: flex; flex-wrap: wrap; gap: 8px; }
  .play { display: inline-flex; align-items: center; gap: 6px; }
  .play[aria-pressed='true'] { border-color: var(--accent); color: var(--accent); }
  /* HI-7: the changes, and the player to their right while it is open (under them in a narrow window). */
  .dock { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 16px 24px; }
  .list { flex: 1 1 320px; min-width: 0; display: flex; flex-direction: column; gap: 16px; }
  .bad { color: var(--danger); }
  /* UI-6: changes as a list, no boxes; the changed words marked inside one line. */
  .change { padding-top: 12px; border-top: 1px solid var(--line); }
  .where { margin-bottom: 4px; font-size: var(--text-s); font-weight: 600; color: var(--muted); }
  .body { display: flex; flex-direction: column; gap: 6px; }
  .body p { margin: 0; font-size: var(--text-l); line-height: 1.55; white-space: pre-wrap; }
  .old { color: var(--removed); }
  .struck { text-decoration: line-through; }
  .new { color: var(--added); }
  .moved { padding-left: 18px; }
  .moved :global(.previews) { margin-bottom: 0; }
  .sign { display: inline-block; width: 18px; font-weight: 600; }
  .marked :global(del), .status del { padding: 0 2px; border-radius: var(--radius-s); color: var(--removed);
    background: color-mix(in srgb, var(--removed) 10%, transparent); }
  .marked :global(ins), .status ins { padding: 0 2px; border-radius: var(--radius-s); color: var(--added); background: var(--added-bg);
    text-decoration: none; }
  .why { display: flex; flex-direction: column; gap: 4px; margin-top: 6px; }
  .brief p { margin: 0; font-size: var(--text-m); line-height: 1.5; color: var(--muted); overflow-wrap: anywhere; }
  .brief strong { color: var(--ink); font-weight: 600; }
  .brief .link { min-height: 32px; padding: 0 4px; color: var(--accent); font-size: var(--text-m); }
  .brief .reply { margin: 4px 0 0 8px; }
  .foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding-top: 12px;
    border-top: 1px solid var(--line); }
  .status { margin: 0; font-size: var(--text-m); color: var(--muted); }
  .foot .link { min-height: 32px; padding: 0 4px; color: var(--accent); font-size: var(--text-m); }
  .rest { display: flex; flex-direction: column; gap: 12px; }
  .card { padding: 14px 16px; border: 1px solid var(--line); border-radius: var(--radius-xl); }
  .comment { display: flex; flex-direction: column; gap: 6px; }
  .comment .who .head { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } /* one line (Kiva 12-22) */
  .comment .who { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 8px; font-size: var(--text-m); color: var(--muted); }
  .comment strong { color: var(--ink); font-weight: 600; }
  .state { padding: 1px 8px; border-radius: var(--pill); background: var(--tray); color: var(--ink-2); font-size: var(--text-s); font-weight: 500; }
  .comment blockquote { margin: 0; padding-left: 10px; border-left: 3px solid var(--comment-line); font-size: var(--text-m); color: var(--ink-2); }
  .comment .text { margin: 0; font-size: var(--text-l); line-height: 1.5; overflow-wrap: anywhere; }
  .comment p.text { white-space: pre-wrap; }
  .was { color: var(--removed); text-decoration: line-through; }
  .is { color: var(--accent); }
  .comment .why { font-size: var(--text-m); color: var(--ink-2); }
  .why b { font-weight: 600; }
  .comment .link { align-self: flex-start; min-height: 32px; padding: 0 4px; color: var(--accent); font-size: var(--text-m); }
  .reply { display: flex; flex-direction: column; gap: 2px; padding-left: 12px; border-left: 2px solid var(--line); }
  .empty, .error { color: var(--muted); }
  .error { color: var(--danger); }
</style>
