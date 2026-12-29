<script lang="ts">
  import { focusNow } from '../lib/focusnow';
  import Icon from './Icon.svelte';
  import IcArchive from '@lucide/svelte/icons/archive';
  import IcChevronDown from '@lucide/svelte/icons/chevron-down';
  import IcEye from '@lucide/svelte/icons/eye';
  import IcMessageCircle from '@lucide/svelte/icons/message-circle';
  import IcPlus from '@lucide/svelte/icons/plus';
  import IcSearch from '@lucide/svelte/icons/search';
  import IcSettings from '@lucide/svelte/icons/settings';
  import IcUndo2 from '@lucide/svelte/icons/undo-2';
  import Notice from './Notice.svelte';
  import { example, settingsAsk } from '../lib/help.svelte';
  import { keys } from '../lib/keys';
  import { opens } from '../lib/opening.svelte';
  import { glide } from '../lib/glide';
  import HelpMenu from './HelpMenu.svelte';
  import ExampleTag from './ExampleTag.svelte';
  import { exampleBar } from '../lib/examplebar.svelte';
  import { PARTS } from '../lib/tour';
  import ModelsOffer from './ModelsOffer.svelte';
  import { doubt, drive } from '../lib/drive.svelte';
  import DriveLine from './DriveLine.svelte';
  import { problem } from '../lib/problems';
  import People from './People.svelte';
  import { lazy } from '../lib/lazy';
  import { onMount } from 'svelte';
  import { waiting } from '../lib/forme';
  import { arriveOnReview, chooseBranch } from '../lib/branches';
  import { choices } from '../lib/choices.svelte';
  import FlagIcon from './FlagIcon.svelte';
  import MicRing from './MicRing.svelte';
  import { createScript, findScript } from '../lib/folder';
  import { speaking } from '../lib/readtime.svelte';
  import { clock } from '../lib/time';
  import { length, ScriptList, type Entry } from '../lib/scriptlist.svelte';
  import { readAhead, resting } from '../lib/readahead';
  import { routeHash } from '../lib/route';
  import type { Found } from '../lib/searchall.svelte';
  import FoundRows from './FoundRows.svelte';
  import ListFind from './ListFind.svelte';
  import Marked from './Marked.svelte';
  import ListReplies from './ListReplies.svelte';
  import { Replies } from '../lib/replies.svelte';
  import { ago } from '../lib/when';
  import Loading from './Loading.svelte';
  import { untrack } from 'svelte';
  import { ListVideos } from '../lib/listvideos.svelte';
  import { publishedOn, webLink } from '../lib/published';
  import Thumbnail from './Thumbnail.svelte';
  import WatchVideo from './WatchVideo.svelte';

  let { folder, name, onChangeFolder }: { folder: FileSystemDirectoryHandle; name: string; onChangeFolder: () => void } =
    $props();
  opens('screen: script list', () => !!scripts);

  // Each script's facts, remembered in this browser and checked against its files (AP-40).
  // svelte-ignore state_referenced_locally
  const list = new ScriptList(folder, name);
  // Newest first, templates (AP-15) at the bottom.
  let scripts = $derived(list.ready ? Object.values(list.entries).sort((a, b) => +!!a.template - +!!b.template || b.edited - a.edited) : null);
  let templates = $derived((scripts ?? []).filter((s) => s.template));
  let error = $state('');
  let isOneScript = $state(false); // the picked folder is a single script's folder, not the one above it
  let adding = $state(false);
  let menu = $state(false); // the arrow beside New script: templates and New template (AP-15)
  let from = $state<Entry | null>(null); // the template the new script starts from
  let makingTemplate = $state(false);
  let newName = $state('');
  let addError = $state('');
  // The All · For me · Published switch, kept in this browser ('' all, '1' For me, as before YT-1 added the third;
  // 'replies' the Replies tab, CM-5).
  type View = '' | '1' | 'published' | 'replies';
  // Where Replies to you show (CM-5, Kiva 2026-12-17 "make it configurable"): '' in For me above the scripts, 'tab'
  // their own tab, 'off' nowhere (For me's "N replies" stays). Settings › Script list, or the helper's one-time ask.
  const repliesAt = $derived(((v) => (v === 'tab' || v === 'off' ? v : ''))(choices.get('list-replies')));
  const view = $derived<View>(((v) => (v === '1' || v === 'published' ? v : v === 'replies' ? (repliesAt === 'tab' ? v : '1') : ''))(choices.get('list-for-me')));
  const show = (to: View) => ((shelf = false), choices.set('list-for-me', to));
  // Archived scripts (Kiva, 2026-12-17, the little icon): out of All, For me and Published; the archive-box icon at
  // the switch's right lists them. Not kept: the list always opens on the switch's own view.
  const isArchived = (s: Entry) => s.status === 'archived';
  let shelf = $state(false);
  let kept = $derived((scripts ?? []).filter((s) => !isArchived(s)));
  let archivedList = $derived((scripts ?? []).filter(isArchived));
  $effect(() => void (shelf && !archivedList.length && (shelf = false))); // the last one unarchived elsewhere
  const forMe = (s: Entry) => !s.template && !isArchived(s) && waiting(s.counts?.mine);
  let mineCount = $derived(scripts?.filter(forMe).length ?? 0);
  // svelte-ignore state_referenced_locally
  const replies = new Replies(folder.name);
  const waitingReplies = $derived(repliesAt === 'off' ? [] : replies.waiting(kept));
  let shown = $derived(shelf ? archivedList : view === '1' ? (scripts ?? []).filter(forMe) : kept);

  // Search across every script (IM-2): the box narrows this table to the scripts whose name or rows say the words,
  // with the rows under each (ListFind.svelte). Not in Published or Replies, which aren't this table.
  let query = $state('');
  let found = $state<Map<Entry, Found> | null>(null);
  let said = $state('');
  let looking = $state(false);
  const table = $derived(view !== 'published' && view !== 'replies');
  const listed = $derived(found ? shown.filter((s) => found!.has(s)) : shown);


  // Published videos (YT-1): each published script's video.md, read once the list shows and again with each look.
  // svelte-ignore state_referenced_locally
  const videos = new ListVideos(folder);
  // A script counts as published whichever branch the video was made from (YT-1c): script.md's own status, or a
  // video.md that names an open branch. Only a script with open branches is looked at for the second.
  const isOut = (s: Entry) => !s.template && !isArchived(s) && (s.status === 'published' || !!videos.found[s.path[0]]?.line);
  const outNames = $derived((scripts ?? []).filter((s) => !s.template && (s.status === 'published' || !!s.counts?.lines)).map((s) => s.path[0]));
  $effect(() => {
    const names = outNames;
    untrack(() => void videos.read(names));
  });
  const videoOf = (s: Entry) => (isOut(s) ? videos.found[s.path[0]] : undefined);
  // The Published view: newest video first.
  const out = $derived((scripts ?? []).filter(isOut).map((script) => ({ script, at: videos.found[script.path[0]] }))
    .sort((a, b) => (Date.parse(b.at?.video.published ?? '') || b.script.edited) - (Date.parse(a.at?.video.published ?? '') || a.script.edited)));

  // The script's length as Play times it, at the speaking speed. Recorded once every row has a take.
  function lengthOf(script: Entry): { text: string; recorded: boolean } | null {
    const got = script.counts && length(script.counts, speaking.wpm);
    return got ? { text: clock(got.seconds), recorded: got.recorded } : null;
  }

  async function load() {
    try {
      await list.refresh();
      void videos.read(outNames);
      isOneScript = !Object.keys(list.entries).length && (await findScript(folder, [])) !== null;
      error = '';
    } catch (e) {
      error = problem("The folder couldn't be read. If the shared folder is still syncing, wait a moment and try again.", 'reading the list of scripts', e);
      void doubt();
    }
  }
  onMount(load);

  // Rows on screen are read first.
  const observer = new IntersectionObserver((seen) => {
    for (const one of seen) list.seen((one.target as HTMLElement).dataset.name!, one.isIntersecting);
  });
  function watch(row: HTMLElement) {
    observer.observe(row);
    return { destroy: () => observer.unobserve(row) };
  }
  // Leaving the list stops its reading, so it doesn't slow the script being opened.
  onMount(() => () => {
    observer.disconnect();
    list.stop();
  });

  async function create(event: SubmitEvent) {
    event.preventDefault();
    addError = '';
    try {
      const source = from && (await findScript(folder, from.path));
      if (from && !source) throw new Error(`The template "${from.title}" isn't in the folder any more.`);
      const made = await createScript(folder, newName, name, { from: source || undefined, template: makingTemplate });
      location.hash = routeHash([made]);
    } catch (e) {
      addError = e instanceof Error && !(e instanceof DOMException) ? e.message : problem("The script couldn't be created.", 'creating a script', e);
    }
  }

  // Opens the name box: a blank script, one from a template, or a new template.
  function start(template: Entry | null = null, asTemplate = false) {
    menu = false;
    from = template;
    makingTemplate = asTemplate;
    addError = '';
    adding = true;
  }

  let browsing = $state(false); // Files in every script (AS-1b)
  let reading = $state(false); // the wiki (AP-69)
  let meeting = $state(false); // People in the folder (AP-31)
  let tuning = $state(false); // Settings, from the list as from a script's ⋯
  // Settings and Files are fetched when first opened (PF-23: they kept the start-up download at its ceiling).
  let unfetched = $state(false);
  const settingsScreen = lazy(() => import('./Settings.svelte'), () => ((tuning = false), (settingsAsk.helper = null), (unfetched = true)));
  const filesScreen = lazy(() => import('./SharedFiles.svelte'), () => ((browsing = false), (unfetched = true)));
  $effect(() => void (settingsAsk.helper && (tuning = true))); // or from a helper's intro (HP-8), at that helper
  // A branch waiting for your review (HI-4d): the row opens the script in that branch, on Review.
  function open(script: Entry) {
    const branch = script.counts?.mine.branch;
    if (!branch) return;
    chooseBranch(folder.name, script.path, branch.id);
    arriveOnReview();
  }
  const label: Record<string, string> = { draft: 'Draft', 'in review': 'In review', approved: 'Approved', published: 'Published', archived: 'Archived' };

  // Esc closes the menu (lib/keys.ts: a layer on top while it is open).
  $effect(() => {
    if (menu) return keys.on({ Escape: () => ((menu = false), true) });
  });
</script>

<svelte:window onfocus={load} onclick={(e) => menu && !(e.target as Element).closest('.split') && (menu = false)} />

<header>
  <span class="where"><span class="folder" data-hide>{folder.name}</span><ExampleTag /></span>
  <button class="link" onclick={onChangeFolder}>Change folder</button>
  <button class="outline small" disabled={drive.away} title={drive.away ? 'The wiki is on the drive' : undefined} onclick={() => (reading = true)}>Wiki</button>
  <button class="outline small" onclick={() => ((unfetched = false), (browsing = true))}>Files</button>
  <button class="outline small" onclick={() => (meeting = true)}>People</button>
  <span class="split">
    <button class="primary small" onclick={() => start()}>New script</button>
    <button class="primary small more" aria-label="More ways to start" aria-expanded={menu} onclick={() => (menu = !menu)}>
      <Icon of={IcChevronDown} size={14} />
    </button>
    {#if menu}
      <div class="menu" role="menu">
        {#if templates.length}
          <p>From a template</p>
          {#each templates as t (t.path.join('/'))}
            <button role="menuitem" onclick={() => start(t)}><span data-hide>{t.title}</span></button>
          {/each}
          <hr />
        {/if}
        <button role="menuitem" class="add" onclick={() => start(null, true)}>
          <Icon of={IcPlus} size={14} />New template
        </button>
      </div>
    {/if}
  </span>
  <button class="round" aria-label="Settings" title="Settings" onclick={() => ((unfetched = false), (tuning = true))}>
    <Icon of={IcSettings} size={18} />
  </button>
  <HelpMenu />
</header>
{#if __SEALED__}<ModelsOffer />{/if}
{#if reading}{#await import('./WikiWindow.svelte') then { default: WikiWindow }}<WikiWindow root={folder} me={name} onClose={() => (reading = false)} />{/await}{/if}
{#if browsing}{#await filesScreen() then { default: SharedFiles }}<SharedFiles root={folder} onClose={() => (browsing = false)} />{:catch}{/await}{/if}
{#if meeting}<People root={folder} me={name} onClose={() => (meeting = false)} />{/if}
{#if tuning}{#await settingsScreen() then { default: Settings }}<Settings root={folder} onClose={() => ((tuning = false), (settingsAsk.helper = null))} />{:catch}{/await}{/if}
{#if unfetched}<Notice>That part of the app couldn't be fetched. Check the connection, then try again.</Notice>{/if}

<main>
  <DriveLine />
  {#if adding}
    <form class="new" onsubmit={create}>
      <label for="new-name">{makingTemplate ? 'Name of the new template' : 'Name of the new script'}</label>
      <div class="new-row">
        <input id="new-name" bind:value={newName} placeholder={makingTemplate ? 'Lesson' : 'Episode 05 - Food Chains'} {@attach focusNow} maxlength="120" />
        <button class="primary small" type="submit">Create</button>
        <button class="link" type="button" onclick={() => { adding = false; addError = ''; }}>Cancel</button>
      </div>
      {#if from}<p class="from">From the <span data-hide>{from.title}</span> template</p>{/if}
      {#if addError}<Notice details={addError}>{addError}</Notice>{/if}
    </form>
  {/if}

  {#if error}
    <Notice details={error}>{error}</Notice>
  {:else if !scripts}
    <Loading text="Reading the scripts…" big />
  {:else if scripts && scripts.length === 0}
    <div class="empty">
      {#if isOneScript}
        <h1>This is one script's folder</h1>
        <p class="help">Click Change folder and pick the folder above it, the one that holds all your team's scripts.</p>
      {:else}
        <h1>No scripts here yet</h1>
        <p class="help">Each script is a folder with a script.md file in it. Click New script to start one.</p>
      {/if}
    </div>
  {:else if scripts}
    <div class="bar">
    <div class="switch" role="group" aria-label="Show">
      <button type="button" aria-pressed={!shelf && view === ''} onclick={() => show('')}>All <span class="count">{kept.length}</span></button>
      <button type="button" aria-pressed={!shelf && view === '1'} onclick={() => show('1')}>For me{#if mineCount}<span class="badge">{mineCount}</span>{/if}</button>
      {#if repliesAt === 'tab'}<button type="button" aria-pressed={!shelf && view === 'replies'} onclick={() => show('replies')}>Replies{#if waitingReplies.length}<span class="badge">{waitingReplies.length}</span>{/if}</button>{/if}
      <button type="button" aria-pressed={!shelf && view === 'published'} onclick={() => show('published')}>Published{#if out.length}{' '}<span class="count">{out.length}</span>{/if}</button>
    </div>
    {#if table}
      <ListFind root={folder} scripts={shown} bind:query bind:found bind:said bind:looking />
    {/if}
    {#if archivedList.length}
      {@const many = `Archived scripts · ${archivedList.length}`}
      <button type="button" class="round archived-shelf" aria-pressed={shelf} aria-label={many} title={many} onclick={() => (shelf = !shelf)}><Icon of={IcArchive} size={16} /></button>
    {/if}
    </div>
    {#if table && said && (!found || listed.length || looking)}<p class="searched" role="status">{said}</p>{/if}
    {#if shelf}<p class="shelf-head">Archived scripts. Open one and Unarchive it, in ⋯, to change it.</p>{/if}
    {#if table && found && !listed.length && !looking}
      <div class="empty nothing">
        <h1>No script says “<span data-hide>{query.trim()}</span>”</h1>
        <p>Names, Dialogue, On screen and Images &amp; files were searched. <button type="button" class="link" onclick={() => (query = '')}>Clear the search</button></p>
      </div>
    {:else if !shelf && view === '1' && shown.length === 0}
      <div class="empty nothing">
        <h1>Nothing waiting for you</h1>
        <p>No scripts to review, no unanswered replies and nothing to find. <button type="button" class="link" onclick={() => show('')}>Show all {kept.length}</button></p>
      </div>
    {:else if !shelf && view === 'published' && out.length === 0}
      <div class="empty nothing">
        <h1>No published videos yet</h1>
        <p>A script comes here once it is published, from Export / Share › Published video in the script. <button type="button" class="link" onclick={() => show('')}>Show all {kept.length}</button></p>
      </div>
    {:else if !shelf && view === 'published'}
      <!-- The Published view (YT-1): a grid of the videos, newest first. A card opens its script; the screen icon opens the video. -->
      <div class="grid" aria-busy={list.busy}>
        {#each out as { script, at } (script.path.join('/'))}
          {@const link = webLink(at?.video.link ?? '')}
          <div class="card">
            <a class="open" href={routeHash(script.path)} {@attach resting(() => readAhead(folder, script.path))}>
              <span class="thumb">{#if at?.video.thumbnail}<Thumbnail dir={at.dir} path={at.video.thumbnail} small />{/if}</span>
              <span class="card-title" data-hide>{at?.video.title || script.title}</span>
              {#if at && publishedOn(at.video.published)}<span class="card-date">{publishedOn(at.video.published)}</span>{/if}
            </a>
            {#if link}<WatchVideo {link} big />{/if}
          </div>
        {/each}
      </div>
      {#if list.busy}<Loading text="Checking the scripts for changes…" />{/if}
    {:else if !shelf && view === 'replies'}
      <ListReplies {replies} waiting={waitingReplies} alone />
    {:else}
    {#if !shelf && view === '1' && !repliesAt}<ListReplies {replies} waiting={waitingReplies} />{/if}
    <div {@attach glide} class="scroll">
      <div class="table" aria-busy={list.busy}>
        <div class="head"><span>Script</span><span>Status</span><span>Length</span><span>Last edited</span></div>
        {#each listed as script (script.path.join('/'))}
          {@const long = lengthOf(script)}
          {@const me = script.counts?.mine}
          {@const at = videoOf(script)}
          {@const link = webLink(at?.video.link ?? '')}
          {@const hits = found?.get(script)?.hits ?? []}
          {@const off = drive.away && !!list.here && !list.here.has(script.path[0])}
          <!-- A published row (YT-1) is taller: the thumbnail, and the video's title and date under the script's name. -->
          <div class="line" class:out={isOut(script)} class:found={hits.length}>
          <a class="row" class:off href={off ? undefined : routeHash(script.path)} aria-disabled={off || undefined} data-name={script.path[0]} use:watch onclick={() => off || open(script)} {@attach resting(() => readAhead(folder, script.path))}>
            <span class="title-cell">{#if isOut(script)}<span class="thumb">{#if at?.video.thumbnail}<Thumbnail dir={at.dir} path={at.video.thumbnail} small />{/if}</span>{/if}<span class="names"><span class="title" data-hide>{#if found?.get(script)}<Marked pieces={found.get(script)!.name} />{:else}{script.title}{/if}</span>{#if exampleBar.on && PARTS[script.path[0]]}<span class="part">{PARTS[script.path[0]].what}</span>{/if}{#if at && (at.video.title || at.video.published)}<span class="video">{#if at.video.title}<span class="video-title" data-hide>{at.video.title}</span>{/if}{#if publishedOn(at.video.published)}<span class="video-date">{at.video.title ? ' · ' : ''}{publishedOn(at.video.published)}</span>{/if}</span>{/if}</span>{#if off}<span class="not-here">Not on this computer</span>{/if}{#if hits.length}<span class="mine">{hits.length === 1 ? '1 row' : `${hits.length} rows`}</span>{/if}{#if script.counts?.flagged}<span class="flagged"><FlagIcon size={12} />{script.counts.flagged} flagged</span>{/if}{#if script.counts?.missing}<span class="missing">{script.counts.missing} missing</span>{/if}{#if me?.review}<span class="mine"><Icon of={IcEye} size={12} />Your review</span>{/if}{#if me?.branch}<span class="mine"><Icon of={IcEye} size={12} />Your review{' · '}<span data-hide>{me.branch.name}</span></span>{/if}{#if me?.replies}<span class="mine"><Icon of={IcMessageCircle} size={12} />{me.replies === 1 ? '1 reply' : `${me.replies} replies`}</span>{/if}{#if me?.back}<span class="mine"><Icon of={IcUndo2} size={12} />Sent back to you</span>{/if}{#if me?.finds}<span class="mine"><Icon of={IcSearch} size={12} />{me.finds} to find</span>{/if}</span>
            {#if script.template}
              <span class="status"><span class="dot template" aria-hidden="true"></span>Template</span>
            {:else if isOut(script)}
              <span class="status"><span class="chip">Published{#if at?.line}{' · '}<span data-hide>{at.line}</span>{/if}</span></span>
            {:else}
              <span class="status"><span class="dot {script.status.replace(' ', '-')}" aria-hidden="true"></span>{label[script.status] ?? script.status}</span>
            {/if}
            <span class="length" title={long ? (long.recorded ? 'Recorded voice-over, every row' : `Read time at ${speaking.wpm} words a minute`) : undefined}>
              {long?.text ?? ''}{#if script.counts?.voice}<MicRing voice={script.counts.voice} />{/if}
            </span>
            <span class="when">{#if script.who}<span data-hide>{script.who}</span>{' · '}{/if}{ago(example.open ? (script.saved ?? script.edited) : script.edited)}</span>
          </a>
          {#if link}<WatchVideo {link} />{/if}
          </div>
          {#if hits.length}<FoundRows path={script.path} {hits} />{/if}
        {/each}
      </div>
    </div>
    {#if list.busy}<Loading text="Checking the scripts for changes…" />{/if}
    {/if}
  {/if}
</main>

<style>
  header { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 12px 24px; border-bottom: 1px solid var(--line); }
  .where { flex: 1 1 200px; display: flex; align-items: center; gap: 8px; min-width: 0; }
  .folder { font-size: var(--text-l); font-weight: 600; }
  .small { min-height: 44px; padding: 0 18px; font-size: var(--text-l); }
  main { max-width: 880px; margin: 0 auto; padding: 40px 16px; }
  .scroll { overflow-x: auto; }
  .table { min-width: 600px; }
  .head, .row { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 1.1fr) minmax(0, 0.8fr) minmax(0, 1.5fr); gap: 16px; padding: 0 12px; }
  .head { padding-bottom: 10px; font-size: var(--text-m); color: var(--muted); border-bottom: 1px solid var(--line); }
  .row { align-items: center; min-height: 56px; border-bottom: 1px solid var(--tray); color: var(--ink); text-decoration: none; }
  /* A published row (YT-1): the thumbnail, the video's title and date under the name, and the screen icon in the
     thumbnail's top corner (WatchVideo, beside the row's link, never inside it). */
  .line { position: relative; }
  .line.out .row { min-height: 70px; }
  .line.out .title-cell { flex-wrap: nowrap; }
  .line :global(.watch) { left: 64px; top: calc(50% - 18.5px); }
  .thumb { flex: none; display: block; width: 80px; height: 45px; border-radius: var(--radius-m); background: var(--line); overflow: hidden; }
  .names { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .part { font-size: var(--text-s); color: var(--muted); white-space: nowrap; }
  .video { display: flex; font-size: var(--text-s); color: var(--muted); white-space: nowrap; }
  .video-title { overflow: hidden; text-overflow: ellipsis; }
  .video-date { flex: none; white-space: pre; }
  .chip { padding: 3px 9px; border-radius: var(--pill); background: color-mix(in srgb, var(--accent) 9%, var(--ground)); color: var(--accent-dark); font-size: var(--text-s); font-weight: 500; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 20px 16px; }
  .card { position: relative; min-width: 0; }
  .card :global(.watch) { right: 6px; top: 6px; }
  .open { display: flex; flex-direction: column; gap: 6px; color: var(--ink); text-decoration: none; }
  .open .thumb { width: 100%; height: auto; aspect-ratio: 16 / 9; }
  .open:hover .card-title { color: var(--accent); }
  .card-title { font-size: var(--text-l); font-weight: 500; line-height: 1.35; overflow-wrap: anywhere; }
  .card-date { font-size: var(--text-s); color: var(--muted); }
  .row.off { opacity: 0.55; cursor: default; }
  .row.off:hover .title { color: inherit; }
  .not-here { flex: none; font-size: var(--text-m); }
  .row:hover { background: var(--surface); }
  .row:hover .title { color: var(--accent); }
  .title-cell { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; min-width: 0; padding: 8px 0; }
  .mine { flex: none; display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: var(--pill); background: var(--accent-tint); color: var(--accent-dark); font-size: var(--text-s); font-weight: 500; }
  .searched { margin: -8px 0 12px; text-align: right; font-size: var(--text-m); color: var(--muted); }
  .line.found .row { border-bottom-color: transparent; }
  .bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
  .archived-shelf { color: var(--muted); }
  .archived-shelf[aria-pressed='true'] { border-color: var(--accent); color: var(--accent); }
  .shelf-head { margin: -4px 0 12px; font-size: var(--text-m); color: var(--muted); }
  .switch { display: inline-flex; gap: 2px; padding: 3px; border-radius: var(--radius-xl); background: var(--tray); }
  .switch button { min-height: 38px; padding: 0 16px; border: 0; border-radius: var(--radius-l); background: none; font: inherit; font-size: var(--text-l); font-weight: 500; color: var(--muted); cursor: pointer; }
  .switch button[aria-pressed='true'] { background: var(--white); color: var(--ink); box-shadow: var(--shadow-1); }
  .count { font-weight: 400; color: var(--muted); }
  .badge { display: inline-block; min-width: 18px; margin-left: 6px; padding: 1px 6px; box-sizing: border-box; border-radius: var(--pill); background: var(--accent); color: var(--white); font-size: var(--text-s); text-align: center; }
  .nothing { padding-top: 48px; }
  .nothing .link { font-size: inherit; }
  .flagged { flex: none; display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: var(--pill); background: var(--flag-tint); color: var(--flag); font-size: var(--text-s); font-weight: 500; }
  .missing { flex: none; padding: 2px 8px; border-radius: var(--pill); background: var(--danger-tint); color: var(--danger); font-size: var(--text-s); font-weight: 500; }
  .title { font-size: var(--text-l); font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .length { display: inline-flex; align-items: center; gap: 6px; font-size: var(--text-l); color: var(--ink-2); font-variant-numeric: tabular-nums; }
  .status { display: inline-flex; align-items: center; gap: 8px; font-size: var(--text-l); color: var(--ink-2); }
  .dot { width: 8px; height: 8px; border-radius: var(--round); background: var(--faint); }
  .dot.in-review { background: var(--status-review); }
  .dot.approved { background: var(--status-approved); }
  .dot.archived { border-radius: 0; background: var(--faint); }
  .dot.template { border-radius: var(--radius-s); background: var(--muted); }
  .split { position: relative; display: inline-flex; }
  .split > .small:first-child { border-radius: var(--radius-l) 0 0 var(--radius-l); padding-right: 16px; }
  .split .more { width: 40px; padding: 0; border-left: 1px solid var(--accent); border-radius: 0 var(--radius-l) var(--radius-l) 0; display: inline-flex; align-items: center; justify-content: center; }
  .menu { position: absolute; right: 0; top: 50px; z-index: var(--z-pop); width: 260px; padding: 6px; box-sizing: border-box; border: 1px solid var(--line); border-radius: var(--radius-xl); background: var(--white); box-shadow: var(--pop-shadow); }
  .menu p { margin: 0; padding: 8px 10px 4px; font-size: var(--text-s); color: var(--muted); }
  .menu button { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 40px; padding: 0 10px; border: 0; border-radius: var(--radius-m); background: none; text-align: left; font: inherit; font-size: var(--text-l); color: var(--ink); cursor: pointer; }
  .menu button:hover { background: var(--surface-sunken); }
  .menu .add { color: var(--accent); }
  .menu hr { height: 1px; margin: 6px 4px; border: 0; background: var(--tray); }
  .from { margin: 0; font-size: var(--text-m); color: var(--muted); }
  .when { font-size: var(--text-l); color: var(--muted); }
  .empty { text-align: center; padding-top: 10vh; }
  .empty h1 { margin: 0 0 8px; font-size: var(--text-6xl); font-weight: 600; }
  .empty p { margin: 0 auto; max-width: 420px; color: var(--muted); line-height: 1.5; }
  .new { margin-bottom: 32px; display: flex; flex-direction: column; gap: 8px; }
  .new label { font-size: var(--text-l); font-weight: 500; }
  .new-row { display: flex; flex-wrap: wrap; gap: 8px; }
  .new input { flex: 1 1 280px; font: inherit; font-size: var(--text-2xl); padding: 10px 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); }
  .error { margin: 0; font-size: var(--text-l); color: var(--danger); }
</style>
