<script lang="ts">
  import { opens } from '../lib/opening.svelte';
  import { glide } from '../lib/glide';
  import { subdir } from '../lib/dirs';
  import { problem } from '../lib/problems';
  import CopyDetails from './CopyDetails.svelte';
  // Reuse a file (AS-1, mock-up 29; #262, board 81): a window in the page, opened from a row's + Add. Lists this
  // script's own files first, then the files and links of every other script, newest edited first; kind chips and Find
  // (AS-16a: typos forgiven, the rows' words too) narrow it; one or more are ticked (numbered in the order picked) and added to the row in that order.
  // Without onAdd it only browses (the script list's Files, AS-1b): every script, a file opens, a script's name opens it.
  import { IMAGE } from './Attached.svelte';
  import { assetFile } from '../lib/folder';
  import { openFile } from '../lib/openfile';
  import { routeHash } from '../lib/route';
  import { copyShared, scriptFiles, sharedFiles, wikiGroup, type SharedFile, type SharedScript } from '../lib/shared';
  import { addWikiFile } from '../lib/wiki';
  import { makePreview, previewKind } from '../lib/preview';
  import { nearest, skimOf, type Skim } from '../lib/skims';
  import { clock } from '../lib/time';
  import { thumbKey } from '../lib/thumbs';
  import Spin from './Spin.svelte';
  import KindChips from './KindChips.svelte';
  import LookBig from './LookBig.svelte';
  import IconButton from './IconButton.svelte';
  import Maximize2 from '@lucide/svelte/icons/maximize-2';
  import LayoutGrid from '@lucide/svelte/icons/layout-grid';
  import List from '@lucide/svelte/icons/list';
  import { tabGrid } from '../lib/tabgrid';
  import SoundWave from './SoundWave.svelte';
  import FileList, { type Line } from './FileList.svelte';
  import { factsOf, type Facts } from '../lib/fileinfo';
  import { eachAtOnce } from '../lib/atonce';
  import { acts } from '../lib/acts';
  import { kindName } from '../lib/preview';
  import { CHIPS, findIn, fits, type Chip, type Kinded } from '../lib/browse';
  import { helpers } from '../lib/helpers.svelte';
  import Window from './Window.svelte';
  import AddMenu from './AddMenu.svelte';
  import Film from '@lucide/svelte/icons/film';
  import Layers from '@lucide/svelte/icons/layers';
  import { ADD_AS, type AddAs } from '../lib/addas';

  // The wiki's files come first (AP-69). `wiki`: adding to a wiki page, so a picked file goes into wiki/assets and
  // onAdd gets its name (links are left out: a page links with Markdown).
  // `addAs` (Kiva 2026-12-16): what files added to a row become, given the lines they'd get; with it the footer has "Add as", which
  // starts on it and can be changed (Sequence, Collage, On top), and onAdd gets the choice.
  let { root, here = '', dir, row = 0, where = '', one = false, wiki = false, addAs, onAdd, onClose }: {
    root: FileSystemDirectoryHandle; here?: string; dir?: FileSystemDirectoryHandle; row?: number; where?: string; one?: boolean; wiki?: boolean;
    addAs?: (lines: string[]) => AddAs; onAdd?: (added: { line: string; from: string }[], as?: AddAs) => void; onClose: () => void;
  } = $props();
  opens('window: Shared files', () => !!groups);
  // Where the files go, on the Add button: the page, a row, or `where` (AS-18: the rows a note in Assets is in).
  const addTo = $derived(wiki ? 'the page' : where || `row ${row}`);

  let groups = $state<SharedScript[] | null>(null);
  let failed = $state(''); // what went wrong, shown in place of the list or at the foot
  let query = $state('');
  let chip = $state<Chip>('all'); // the kind chip picked (AS-16a)
  // The files ticked, in the order picked (the order they go into the row); a click ticks or unticks one.
  type Pick = { group: SharedScript; file: SharedFile };
  let picked = $state<Pick[]>([]);
  let asSet = $state<AddAs | null>(null); // picked in Add as; till then what the row is
  // Each ticked file as the line it would get (another script's: its name in assets/), links left out.
  const as = $derived(asSet ?? addAs?.(picked.filter((p) => p.file.kind !== 'link').map((p) => (p.group.here ? p.file.target : `assets/${p.file.name}`))) ?? 'sequence');
  const AS_ICON = { sequence: Film, collage: LayoutGrid, top: Layers };
  const same = (p: Pick, g: SharedScript, f: SharedFile) => p.group.folder === g.folder && p.file.kind === f.kind && p.file.target === f.target;
  const placeOf = (g: SharedScript, f: SharedFile) => picked.findIndex((p) => same(p, g, f));
  // Ctrl+click does the same as a click; Shift+click ticks every file shown from the last one clicked to this one
  // (Kiva, 2026-12-11: "tick to pick and ctrl and shift as helper"). The `pick-keys` helper says so in the footer.
  let anchor: Pick | null = null;
  function toggle(g: SharedScript, f: SharedFile, e: MouseEvent) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) helpers.used('pick-keys');
    const all = inOrder();
    const from = anchor ? all.findIndex((p) => same(p, anchor!.group, anchor!.file)) : -1;
    const to = all.findIndex((p) => same(p, g, f));
    anchor = { group: g, file: f };
    if (e.shiftKey && from >= 0 && to >= 0) {
      const run = from < to ? all.slice(from, to + 1) : all.slice(to, from + 1).reverse();
      picked = [...picked, ...run.filter((p) => placeOf(p.group, p.file) < 0)];
      return;
    }
    tick(g, f);
  }
  function tick(g: SharedScript, f: SharedFile) {
    const at = placeOf(g, f);
    // `one` (AS-18, a missing file found again): a tick takes the place of the last, and a link can't be ticked.
    if (one) return void (picked = at < 0 && f.kind !== 'link' ? [{ group: g, file: f }] : []);
    picked = at < 0 ? [...picked, { group: g, file: f }] : picked.filter((_, k) => k !== at);
  }

  // AS-16b (Kiva's picks, 2026-12-13): Space or Look opens a file big over the window (LookBig), ← → go through the
  // files shown; arrows move across the tiles (lib/tabgrid.ts); Enter ticks (the tile's own click); Ctrl+A ticks all.
  let look = $state<Pick | null>(null);
  let body = $state<HTMLElement>();
  // The list's lines as shown (sorted by a heading, AS-16c), else the grid's order.
  const listRows = () => [...(body?.querySelectorAll<HTMLElement>('tbody tr') ?? [])];
  // The files as the person sees them: Shift+click's run, Ctrl+A's numbering and ← → in the look all follow it.
  const inOrder = (): Pick[] => (view === 'list' ? listRows().flatMap((tr) => byKey.get(tr.dataset.key ?? '') ?? []) : flat);
  function step(by: number) {
    if (!look) return;
    const order = inOrder();
    const at = order.findIndex((p) => same(p, look!.group, look!.file));
    const next = order[at + by];
    if (next) look = next;
  }
  function unlook() {
    const was = look;
    look = null;
    if (!was) return;
    if (view === 'list') return void listRows().find((tr) => tr.dataset.key === keyOf(was))?.querySelector<HTMLElement>('.tile')?.focus();
    body?.querySelectorAll<HTMLElement>('.tile')[flat.findIndex((p) => same(p, was.group, was.file))]?.focus();
  }
  function tileKey(e: KeyboardEvent, g: SharedScript, f: SharedFile) {
    if (e.key !== ' ' || e.repeat) return;
    e.preventDefault(); // else the button's click: a tick
    look = { group: g, file: f };
  }
  function bodyKey(e: KeyboardEvent) {
    if (!onAdd || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'a' || e.target instanceof HTMLInputElement) return;
    e.preventDefault();
    picked = [...picked, ...inOrder().filter((p) => placeOf(p.group, p.file) < 0)];
  }
  // AS-16c (Kiva's picks, 2026-12-13): a List view beside the grid, each file's details as columns (FileList.svelte),
  // read from the files only while the list is shown; and a right-click menu on a file (lib/acts.ts).
  let view = $state<'grid' | 'list'>('grid');
  let facts = $state<Record<string, Facts>>({});
  const factsAsked = new Set<string>();
  $effect(() => {
    if (view !== 'list') return;
    const todo = flat.filter((p) => p.file.kind === 'path' && !factsAsked.has(keyOf(p)));
    todo.forEach((p) => factsAsked.add(keyOf(p)));
    void eachAtOnce(todo, async (p) => {
      if (closed) return;
      const file = await folderOf(p.group).then((d) => assetFile(d, p.file.target)).catch(() => null);
      const got = file && (await factsOf(file, p.file.name));
      if (got && !closed) facts = { ...facts, [keyOf(p)]: got };
    }, 4);
  });
  const keyOf = (p: Pick) => `${p.group.folder}\n${p.file.kind}\n${p.file.target}`;
  function fileActs(p: Pick) {
    return () => [
      { name: 'See it big', key: 'Space', run: () => (look = p) },
      !!onAdd && { name: placeOf(p.group, p.file) >= 0 ? 'Untick' : 'Tick', run: () => tick(p.group, p.file) },
      { name: p.file.kind === 'link' ? 'Open the link' : 'Open', run: () => void open(p.group, p.file) },
    ];
  }
  const withKey = (k: string, run: (p: Pick) => void) => { const p = byKey.get(k); if (p) run(p); };
  let adding = $state(false);
  let previews = $state<Record<string, string>>({});
  let find = $state<HTMLInputElement>();

  let others = $state<SharedScript[]>([]); // the other scripts read so far, shown as they come (PF-21)
  let looking = $state(true); // still reading the other scripts
  $effect(() => {
    let gone = false;
    find?.focus();
    // Adding to a row, this script's own files come first (#262), shown without waiting for the other scripts.
    const mine = onAdd && dir ? scriptFiles(dir).catch(() => []) : Promise.resolve([]);
    const theWiki = wikiGroup(root).catch(() => null);
    const show = async () => {
      const own = await mine, wikiFiles = await theWiki;
      if (gone) return;
      let found: SharedScript[] = own.length ? [{ folder: here, title: 'In this script', status: '', files: own, here: true }, ...others] : [...others];
      if (wikiFiles) found = [wikiFiles, ...found];
      if (wiki) found = found.map((g) => ({ ...g, files: g.files.filter((f) => f.kind === 'path') })).filter((g) => g.files.length);
      groups = found;
    };
    void show();
    sharedFiles(root, here, (some) => !gone && ((others = some), void show())).then(
      (all) => { if (gone) return; others = all; looking = false; void show(); },
      (e) => { looking = false; failed = problem("The scripts couldn't be read. If the shared folder is still syncing, wait a moment and try again.", 'looking through the other scripts', e); },
    );
    return () => {
      gone = true;
      made.forEach((url) => URL.revokeObjectURL(url));
      made.clear();
      asked.clear();
      files.clear(); // the stills themselves stay kept (lib/skims.ts); only this window's drawing of them stops
      lastSkim.clear();
      heard.clear();
      closed = true;
      unhear.forEach((stop) => stop());
      unhear.length = 0;
    };
  });

  // Thumbnails (PF-21): made only when a tile comes into view, from the picture's small copy kept in this browser
  // (lib/thumbs.ts), never the full photo drawn small. Blob URLs revoked when the window closes.
  const made = new Map<string, string>();
  const asked = new Set<string>();
  function seen(g: SharedScript, f: SharedFile) {
    return (tile: HTMLElement) => {
      if (f.kind !== 'path' || !(IMAGE.test(f.name) || previewKind(f.name) === 'video')) return;
      const key = `${g.folder}/${f.target}`;
      const watch = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting || asked.has(key)) return;
        asked.add(key);
        watch.disconnect();
        void (async () => {
          const file = await assetFile(await folderOf(g), f.target).catch(() => null);
          const preview = file && (await makePreview(file, f.target, thumbKey(g.wiki ? 'wiki' : g.here && dir ? dir.name : g.folder, f.target)));
          if (!preview || !('url' in preview)) return;
          // A video shows its still (kept like a picture's copy, PB-9) and its length; its own URL isn't needed.
          const url = preview.kind === 'video' ? (URL.revokeObjectURL(preview.url), preview.still) : preview.url;
          if (!asked.has(key)) return URL.revokeObjectURL(url); // closed meanwhile
          made.set(key, url);
          previews = { ...previews, [key]: url };
          if (preview.kind === 'video' && Number.isFinite(preview.duration)) lengths = { ...lengths, [key]: preview.duration };
        })();
      });
      watch.observe(tile);
      return () => watch.disconnect();
    };
  }

  // Skimming a video (Kiva's pick B, 2026-12-11): the pointer across its picture shows the moment at that point,
  // from SKIM small stills made in a worker (lib/skims.ts: the one under the pointer first, kept while the app is open,
  // AS-14b), with a thin bar for where it is. Until the moment itself comes, the nearest one that has. Pointer off:
  // the still again. Without WebCodecs it only shows the still.
  const SKIM = 10;
  let lengths = $state<Record<string, number>>({});
  // This window's look-up of each video's file, and the skim it last drew. The skim itself is asked of `skimOf` at each
  // move (KP-28): one kept here outlived its stills once 24 newer videos were skimmed, and drew closed pictures.
  const files = new Map<string, Promise<File | null>>();
  const lastSkim = new Map<string, Skim>();
  const heard = new Set<Skim>(); // the skims this window hears `changed` from
  const unhear: (() => void)[] = [];
  let closed = false;
  let skimming = $state<{ key: string; at: number; drawn: boolean } | null>(null);
  function skim(g: SharedScript, f: SharedFile, e: PointerEvent) {
    const key = `${g.folder}/${f.target}`, seconds = lengths[key];
    if (!seconds) return;
    const pic = e.currentTarget as HTMLElement, box = pic.getBoundingClientRect();
    const at = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    skimming = { key, at, drawn: skimming?.key === key && skimming.drawn };
    const canvas = pic.querySelector('canvas');
    const draw = (s: Skim) => {
      if (skimming?.key !== key || !canvas) return;
      const still = nearest(s, Math.min(SKIM - 1, Math.floor(skimming.at * SKIM)));
      if (!still) return;
      canvas.width = Math.round(box.width * devicePixelRatio);
      canvas.height = Math.round(box.height * devicePixelRatio);
      // Cropped to fill, as the still's object-fit: cover.
      const scale = Math.max(canvas.width / still.width, canvas.height / still.height), w = still.width * scale, h = still.height * scale;
      canvas.getContext('2d')?.drawImage(still, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      skimming.drawn = true;
    };
    if (lastSkim.get(key)?.failed) return; // no stills from this video: the still alone, until the window opens again
    let file = files.get(key);
    if (!file) files.set(key, (file = folderOf(g).then((d) => assetFile(d, f.target)).catch(() => null)));
    const width = Math.min(480, Math.round(box.width * devicePixelRatio)), first = Math.min(SKIM - 1, Math.floor(at * SKIM));
    void file.then((file) => {
      if (!file || closed) return;
      const s = skimOf(`${key}:${file.size}:${file.lastModified}`, file, seconds, SKIM, width, first);
      lastSkim.set(key, s);
      if (!heard.has(s)) {
        // Each still as it comes is drawn if the pointer is still on this video, until the window closes.
        heard.add(s);
        const redraw = () => draw(s);
        s.changed.add(redraw);
        unhear.push(() => s.changed.delete(redraw));
      }
      draw(s);
    });
  }

  // A file as the chips see it: the wiki's files are in no row, but not "Not in any row" either (no row could use them).
  const kinded = (g: SharedScript, f: SharedFile): Kinded => ({ kind: f.kind, name: f.name, uses: g.wiki ? undefined : f.uses });
  const everyFile = $derived((groups ?? []).flatMap((g) => g.files.map((f) => ({ g, f }))));
  // AS-16a: the chip, then Find (lib/browse.ts: typos forgiven), over a file's name and the words of the rows using it.
  const shown = $derived.by(() => {
    const kept = new Set(findIn(everyFile.filter(({ g, f }) => fits(chip, kinded(g, f))), query, ({ f }) => `${f.name} ${f.words}`).map(({ f }) => f));
    return (groups ?? []).map((g) => ({ ...g, files: g.files.filter((f) => kept.has(f)) })).filter((g) => g.files.length);
  });
  const flat = $derived(shown.flatMap((g) => g.files.map((f) => ({ group: g, file: f })))); // in the order shown
  const byKey = $derived(new Map(flat.map((p) => [keyOf(p), p])));
  const lines = $derived(flat.map((p): Line => {
    const k = keyOf(p), place = onAdd ? placeOf(p.group, p.file) + 1 : -1;
    const seconds = lengths[`${p.group.folder}/${p.file.target}`];
    const got = facts[k] ?? (seconds ? { seconds } : undefined); // the grid's length till the file is read, no size
    return { key: k, name: p.file.name, from: p.group.title, own: !!(p.group.here || p.group.wiki), uses: usesOf(p.group, p.file), kind: p.file.kind === 'link' ? 'Link' : kindName(p.file.name), facts: got, place };
  }));
  const chipName = $derived(CHIPS.find(([c]) => c === chip)?.[1].toLowerCase() ?? '');
  const count = $derived((groups ?? []).reduce((n, g) => n + g.files.length, 0));

  // This script's folder is the one open (it may be the example's, not under root).
  const folderOf = (g: SharedScript) => (g.here && dir ? Promise.resolve(dir) : subdir(root, g.folder)); // the wiki's is wiki/

  // Under a tile: the rows using it in this script ("Rows 3, 5"), how many in another.
  function usesOf(g: SharedScript, f: SharedFile): string {
    if (g.wiki) return 'In the wiki';
    if (!f.uses) return 'Not in any row';
    if (g.here) return `${f.rows.length === 1 ? 'Row' : 'Rows'} ${f.rows.join(', ')}`;
    return `In ${f.uses} ${f.uses === 1 ? 'row' : 'rows'}`;
  }

  function thumb(g: SharedScript, f: SharedFile): string {
    if (f.kind === 'link') return ''; // never a picture on another site (SE-1)
    return previews[`${g.folder}/${f.target}`] ?? '';
  }

  function kindOf(f: SharedFile): string {
    if (f.kind === 'link') return 'Link ↗';
    const dot = f.name.lastIndexOf('.');
    return dot > 0 ? f.name.slice(dot + 1).toUpperCase() : 'File';
  }

  // Browsing: opens a file (as Write does) or a link in a new tab.
  async function open(g: SharedScript, f: SharedFile) {
    if (f.kind === 'link') return void window.open(f.target, '_blank', 'noopener');
    const file = await assetFile(await folderOf(g), f.target).catch(() => null);
    if (!file) return void (failed = problem("That file couldn't be opened. If the shared folder is still syncing, wait a moment and try again.", 'opening a file from another script'));
    openFile(file, f.target);
  }

  // One file (a double-click), or every ticked one, in the order picked. Each is copied in turn. All added: the
  // window closes. One fails (KP-13): the row gets only the ones copied, and the window stays open with the failed
  // one and the rest still ticked and the message shown (onAdd never closes it, so a partial add can't hide them).
  async function add(only?: Pick) {
    const list = (only ? [only] : picked).filter((p) => !one || p.file.kind !== 'link').slice(0, one ? 1 : undefined);
    if (!list.length || adding || !onAdd || (!dir && !wiki)) return;
    adding = true;
    const done: { line: string; from: string }[] = [];
    try {
      for (const p of list) done.push(await addOne(p));
      onAdd(done, addAs && as);
      onClose();
    } catch (e) {
      if (done.length) onAdd(done, addAs && as); // the ones copied so far are in the row
      picked = list.slice(done.length);
      failed = problem(`${picked[0].file.name} couldn't be copied. If the shared folder is still syncing, wait a moment and try again.`, 'copying a file from another script', e);
      adding = false;
    }
  }

  async function addOne(p: Pick): Promise<{ line: string; from: string }> {
    if (wiki) {
      // Into a wiki page: the wiki's own file as it is, another script's copied into wiki/assets first.
      if (p.group.wiki) return { line: p.file.name, from: '' };
      const file = await assetFile(await folderOf(p.group), p.file.target);
      if (!file) throw new Error('gone');
      return { line: await addWikiFile(root, file), from: p.group.title };
    }
    // This script's own file or link is used as it is; another script's file is copied in first.
    if (p.group.here) return { line: p.file.line, from: '' };
    return { line: await copyShared(root, p.group.folder, p.file, dir!), from: p.group.title };
  }

  // The footer's words for what is ticked.
  function saying(): string {
    if (picked.length === 1) {
      const { group, file } = picked[0];
      if (wiki) return group.wiki ? `${file.name} is already in the wiki.` : `${file.name} will be copied into the wiki's assets folder.`;
      return group.wiki ? `${file.name} will be copied from the wiki into this script's assets folder.` : group.here ? `${file.name} is already in this script: the row uses the same ${file.kind === 'link' ? 'link' : 'file'}.` : file.kind === 'link' ? `${file.name} is a link: it is added as the same link.` : `${file.name} will be copied into this script's assets folder.`;
    }
    const kept = picked.filter((p) => (wiki ? p.group.wiki : p.group.here || p.file.kind === 'link')).length;
    const copies = picked.length - kept;
    const parts = [];
    if (copies) parts.push(`${copies} will be copied into ${wiki ? "the wiki's" : "this script's"} assets folder`);
    if (kept) parts.push(`${kept} ${kept === 1 ? 'is' : 'are'} used as ${kept === 1 ? 'it is' : 'they are'}`);
    return `${picked.length} files picked: ${parts.join(', ')}.`;
  }
</script>

<Window labelledby="shared-title" width={860} {onClose}>
  {#snippet top()}
      <h2 id="shared-title">{onAdd ? 'Reuse a file' : 'Files in every script and the wiki'}</h2>
      <span class="sum">{#if groups && !looking}{count} {count === 1 ? 'file' : 'files'} in {groups.length} {groups.length === 1 ? 'script' : 'scripts'}{/if}</span>
      <label class="find">Find <input bind:this={find} bind:value={query} placeholder="name or words in its rows" /></label>
  {/snippet}
    {#if groups?.length}<div class="kinds"><KindChips items={everyFile.map(({ g, f }) => kinded(g, f))} bind:value={chip} unused />
      <span class="views" role="group" aria-label="View">{#each [['grid', 'Grid', LayoutGrid], ['list', 'List', List]] as const as [v, name, icon] (v)}<IconButton {icon} label={name} aria-pressed={view === v} onclick={() => (view = v)} />{/each}</span></div>{/if}
    <!-- svelte-ignore a11y_no_static_element_interactions (Ctrl+A ticks every file shown; the tiles are the buttons) -->
    <div {@attach glide} {@attach tabGrid} bind:this={body} class="body" data-dots="off" onkeydown={bodyKey}>
      {#if !groups}
        <p class="empty">{failed || 'Looking through the scripts…'}<CopyDetails message={failed} /></p>
      {:else if !groups.length && !looking}
        <p class="empty">No script has files yet.</p>
      {:else if !shown.length && !looking}
        <p class="empty">{#if query.trim()}Nothing{chip === 'all' ? '' : ` in ${chipName}`} matches "<span data-hide>{query.trim()}</span>".{:else}Nothing in {chipName}.{/if}</p>
      {/if}
      {#if view === 'list' && shown.length}
        <FileList {lines} onClick={(k, e) => withKey(k, (p) => (onAdd ? toggle(p.group, p.file, e) : (look = p)))}
          onDouble={(k) => withKey(k, (p) => (look = p))} onKey={(k, e) => withKey(k, (p) => tileKey(e, p.group, p.file))}
          actsOf={(k) => { const p = byKey.get(k); return acts(p ? fileActs(p) : () => []); }} />
      {/if}
      {#each view === 'grid' ? shown : [] as g (g.folder)}
        <section aria-label={g.title}>
          <h3>{#if onAdd || g.wiki}{@render title(g)}{:else}<a href={routeHash([g.folder])} onclick={onClose}>{@render title(g)}</a>{/if}{#if !g.here && !g.wiki}{' '}<span>· {g.status === 'in review' ? 'In review' : g.status[0].toUpperCase() + g.status.slice(1)}</span>{/if}</h3>
          <div class="grid">
            {#each g.files as f (f.kind + f.target)}
              {@const src = thumb(g, f)}
              {@const key = `${g.folder}/${f.target}`}
              {@const seconds = lengths[key]}
              {@const sound = f.kind === 'path' && previewKind(f.name) === 'audio'}
              {@const place = onAdd ? placeOf(g, f) : -1}
              <div class="cell" {@attach acts(fileActs({ group: g, file: f }))}>
              <button {@attach seen(g, f)} class="tile" class:on={place >= 0} aria-pressed={onAdd ? place >= 0 : undefined}
                onclick={(e) => (onAdd ? toggle(g, f, e) : (look = { group: g, file: f }))} ondblclick={() => (look = { group: g, file: f })}
                onkeydown={(e) => tileKey(e, g, f)}>
                {#if onAdd}<span class="tick" aria-hidden="true">{place >= 0 ? place + 1 : ''}</span>{/if}
                <!-- svelte-ignore a11y_no_static_element_interactions (skimming is a look, the tile itself is the button) -->
                <span class="pic" onpointermove={seconds && !sound ? (e) => skim(g, f, e) : undefined} onpointerleave={() => skimming?.key === key && (skimming = null)}>
                  {#if sound}<SoundWave read={() => folderOf(g).then((d) => assetFile(d, f.target))} onLength={(s) => (lengths = { ...lengths, [key]: s })} />
                  {:else if src}<img {src} alt="" onerror={(e) => ((e.currentTarget as HTMLElement).hidden = true)} />{:else}{kindOf(f)}{/if}
                  {#if seconds && sound}<span class="length">{clock(seconds)}</span>
                  {:else if seconds}
                    <canvas class="skim" class:on={skimming?.key === key && skimming.drawn} aria-hidden="true"></canvas>
                    {#if skimming?.key === key}<span class="bar" style:width="{skimming.at * 100}%"></span>{/if}
                    <span class="length">{clock(seconds)}</span>
                  {/if}
                </span>
                <span class="name" title={f.name} data-hide>{f.name}</span>
                <span class="uses">{usesOf(g, f)}</span>
              </button>
              {#if onAdd}<IconButton class="see" icon={Maximize2} label="See it big" keyName="Space" tabindex={-1} data-tabster={'{"focusable":{"excludeFromMover":true}}'} onclick={() => (look = { group: g, file: f })} />{/if}
              </div>
            {/each}
          </div>
        </section>
      {/each}
      {#if groups && looking && !failed}<p class="empty more"><Spin after={300} /> Looking through the other scripts…</p>{/if}
    </div>
    <div class="foot">
      <span>
        {#if failed && groups}{failed}<CopyDetails message={failed} />
        {:else if !onAdd}Click a file to see it big, or a script's name to open the script.
        {:else if picked.length}{saying()}{#if picked.length > 1}<button class="clear" onclick={() => (picked = [])}>Clear</button>{/if}
        {:else}Pick one or more files.{' '}<span class="help">Double-click shows one big.</span>{/if}{#if onAdd && helpers.on('pick-keys') && picked.length < 2}{' '}<span class="keys help">Shift+click ticks a run.</span>{/if}
      </span>
      {#if onAdd && addAs}<span class="as"><AddMenu label="Add as: {ADD_AS.find((a) => a.as === as)?.name}" icon={AS_ICON[as]} what="(what the files become)"
        head="What the files become in {addTo}" ways={ADD_AS.map((a) => ({ name: a.name, icon: AS_ICON[a.as], run: () => (asSet = a.as) }))} /></span>{/if}
      {#if onAdd}<button class="dark" disabled={!picked.length || adding} onclick={() => add()}>{picked.length > 1 ? `Add ${picked.length} to ${addTo}` : `Add to ${addTo}`}</button>{/if}
    </div>
    {#if look}
      {@const { group: lg, file: lf } = look}
      <LookBig name={lf.name} about={[usesOf(lg, lf), lengths[`${lg.folder}/${lf.target}`] ? clock(lengths[`${lg.folder}/${lf.target}`]) : ''].filter(Boolean).join(' · ')}
        read={() => (lf.kind === 'link' ? Promise.resolve(null) : folderOf(lg).then((d) => assetFile(d, lf.target)))}
        canStep={(by) => !!inOrder()[inOrder().findIndex((p) => same(p, lg, lf)) + by]} onOpen={() => open(lg, lf)} onStep={step} onClose={unlook} />
    {/if}
</Window>


<!-- A script's title is covered in Feedback's picture; "In this script" is the app's. -->
{#snippet title(g: SharedScript)}{#if g.here || g.wiki}{g.title}{:else}<span data-hide>{g.title}</span>{/if}{/snippet}

<style>
  .sum { flex: 1; font-size: var(--text-m); color: var(--muted); }
  .find { display: flex; align-items: center; gap: 6px; font-size: var(--text-m); color: var(--muted); }
  .kinds { display: flex; align-items: center; gap: 12px; padding: 10px 20px; border-bottom: 1px solid var(--tray); }
  .kinds > :global(:first-child) { flex: 1; }
  .views { display: flex; border: 1px solid var(--line-strong); border-radius: var(--radius-m); overflow: hidden; }
  .views :global(button) { min-width: 36px; min-height: 30px; border: 0; background: none; color: var(--muted); }
  .views :global(button[aria-pressed='true']) { background: var(--tray); color: var(--ink); }
  .find input { width: 230px; min-height: 36px; box-sizing: border-box; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-m);
    font: inherit; font-size: var(--text-m); color: var(--ink); }
  .body { max-height: 60vh; overflow: auto; padding: 4px 20px 16px; }
  .more { display: flex; align-items: center; gap: 8px; }
  .empty { margin: 16px 0; font-size: var(--text-l); color: var(--muted); }
  h3 { margin: 16px 0 8px; font-size: var(--text-s); font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  h3 a { color: inherit; }
  h3 a:hover { color: var(--accent); }
  h3 span { font-weight: 400; text-transform: none; letter-spacing: 0; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 10px; }
  .tile { position: relative; display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 8px; border: 1px solid var(--line); border-radius: var(--radius-l);
    background: var(--white); text-align: left; font-size: var(--text-m); color: var(--ink); }
  .tile:hover { border-color: var(--line-strong); }
  .cell { position: relative; display: flex; min-width: 0; }
  .cell .tile { flex: 1; }
  /* See it big (AS-16b, an icon since AS-17): over the picture's top left, shown on the pointer or the keyboard's tile. */
  .cell :global(.see) { position: absolute; top: 12px; left: 12px; z-index: 1; width: 28px; height: 28px; border: 0; border-radius: var(--radius-m);
    background: var(--badge); color: var(--ground); opacity: 0; }
  .cell:hover :global(.see), .cell:focus-within :global(.see) { opacity: 1; }
  .tile.on { border: 2px solid var(--accent); padding: 7px; background: var(--accent-tint); }
  /* The tick (the user's pick A, 2026-12-11): an empty ring on every tile, filled and numbered once picked. */
  .tick { position: absolute; top: 12px; right: 12px; z-index: 1; display: flex; align-items: center; justify-content: center;
    width: 22px; height: 22px; box-sizing: border-box; border: 2px solid var(--ground); border-radius: var(--round); background: var(--ground);
    box-shadow: 0 0 0 1px var(--line-strong); font-size: var(--text-s); font-weight: 600; color: var(--ground); }
  .tile.on .tick { top: 11px; right: 11px; background: var(--accent); box-shadow: none; }
  .clear { margin-left: 8px; padding: 0; border: 0; background: none; font: inherit; color: var(--accent); cursor: pointer; }
  .pic { position: relative; display: flex; align-items: center; justify-content: center; height: 72px; border-radius: var(--radius-s); background: var(--tray);
    overflow: hidden; font-size: var(--text-s); font-weight: 600; color: var(--ink-2); }
  .pic img { width: 100%; height: 100%; object-fit: cover; }
  .skim { position: absolute; inset: 0; width: 100%; height: 100%; visibility: hidden; }
  .skim.on { visibility: visible; }
  .bar { position: absolute; left: 0; bottom: 0; height: 3px; background: var(--accent); }
  .length { position: absolute; z-index: 1; right: 4px; bottom: 4px; pointer-events: none; padding: 1px 5px; border-radius: var(--radius-s); background: var(--badge);
    font-size: var(--text-xs); font-weight: 600; color: var(--ground); font-variant-numeric: tabular-nums; }
  .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
  .uses { font-size: var(--text-s); color: var(--muted); }
  .foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 20px; border-top: 1px solid var(--tray);
    font-size: var(--text-m); color: var(--muted); }
  .foot > span:first-child { flex: 1; }
</style>
