<script lang="ts">
  import { settingsAsk } from '../lib/help.svelte';
  import { keys } from '../lib/keys';
  import { opens } from '../lib/opening.svelte';
  import { glide } from '../lib/glide';
  import HelpMenu from './HelpMenu.svelte';
  import ModelsOffer from './ModelsOffer.svelte';
  import { problem } from '../lib/problems';
  import CopyDetails from './CopyDetails.svelte';
  import People from './People.svelte';
  import Settings from './Settings.svelte';
  import SharedFiles from './SharedFiles.svelte';
  import WikiWindow from './WikiWindow.svelte';
  import { onMount } from 'svelte';
  import { waiting } from '../lib/forme';
  import { arriveOnReview, chooseBranch } from '../lib/branches';
  import { keep, recall } from '../lib/remember';
  import FlagIcon from './FlagIcon.svelte';
  import MicRing from './MicRing.svelte';
  import { createScript, findScript } from '../lib/folder';
  import { speaking } from '../lib/readtime.svelte';
  import { clock } from '../lib/time';
  import { length, ScriptList, type Entry } from '../lib/scriptlist.svelte';
  import { readAhead, resting } from '../lib/readahead';
  import { routeHash } from '../lib/route';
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
  // The All · For me · Published switch, kept in this browser ('' all, '1' For me, as before YT-1 added the third).
  type View = '' | '1' | 'published';
  let view = $state<View>(((v) => (v === '1' || v === 'published' ? v : ''))(recall('list-for-me')));
  const show = (to: View) => keep('list-for-me', (view = to));
  const forMe = (s: Entry) => !s.template && waiting(s.counts?.mine);
  let mineCount = $derived(scripts?.filter(forMe).length ?? 0);
  let shown = $derived(view === '1' ? (scripts ?? []).filter(forMe) : (scripts ?? []));

  // Published videos (YT-1): each published script's video.md, read once the list shows and again with each look.
  // svelte-ignore state_referenced_locally
  const videos = new ListVideos(folder);
  // A script counts as published whichever branch the video was made from (YT-1c): script.md's own status, or a
  // video.md that names an open branch. Only a script with open branches is looked at for the second.
  const isOut = (s: Entry) => !s.template && (s.status === 'published' || !!videos.found[s.path[0]]?.line);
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
  $effect(() => void (settingsAsk.helper && (tuning = true))); // or from a helper's intro (HP-8), at that helper
  // A branch waiting for your review (HI-4d): the row opens the script in that branch, on Review.
  function open(script: Entry) {
    const branch = script.counts?.mine.branch;
    if (!branch) return;
    chooseBranch(folder.name, script.path, branch.id);
    arriveOnReview();
  }
  const label: Record<string, string> = { draft: 'Draft', 'in review': 'In review', approved: 'Approved', published: 'Published' };

  // Esc closes the menu (lib/keys.ts: a layer on top while it is open).
  $effect(() => {
    if (menu) return keys.on({ Escape: () => ((menu = false), true) });
  });
</script>

<svelte:window onfocus={load} onclick={(e) => menu && !(e.target as Element).closest('.split') && (menu = false)} />

<header>
  <span class="folder" data-hide>{folder.name}</span>
  <button class="link" onclick={onChangeFolder}>Change folder</button>
  <button class="outline small" onclick={() => (reading = true)}>Wiki</button>
  <button class="outline small" onclick={() => (browsing = true)}>Files</button>
  <button class="outline small" onclick={() => (meeting = true)}>People</button>
  <span class="split">
    <button class="primary small" onclick={() => start()}>New script</button>
    <button class="primary small more" aria-label="More ways to start" aria-expanded={menu} onclick={() => (menu = !menu)}>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"></path></svg>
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
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"></path></svg>New template
        </button>
      </div>
    {/if}
  </span>
  <button class="round" aria-label="Settings" title="Settings" onclick={() => (tuning = true)}>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
  </button>
  <HelpMenu />
</header>
{#if __SEALED__}<ModelsOffer />{/if}
{#if reading}<WikiWindow root={folder} me={name} onClose={() => (reading = false)} />{/if}
{#if browsing}<SharedFiles root={folder} onClose={() => (browsing = false)} />{/if}
{#if meeting}<People root={folder} me={name} onClose={() => (meeting = false)} />{/if}
{#if tuning}<Settings root={folder} onClose={() => ((tuning = false), (settingsAsk.helper = null))} />{/if}

<main>
  {#if adding}
    <form class="new" onsubmit={create}>
      <label for="new-name">{makingTemplate ? 'Name of the new template' : 'Name of the new script'}</label>
      <div class="new-row">
        <!-- svelte-ignore a11y_autofocus -->
        <input id="new-name" bind:value={newName} placeholder={makingTemplate ? 'Lesson' : 'Episode 05 - Food Chains'} autofocus maxlength="120" />
        <button class="primary small" type="submit">Create</button>
        <button class="link" type="button" onclick={() => { adding = false; addError = ''; }}>Cancel</button>
      </div>
      {#if from}<p class="from">From the <span data-hide>{from.title}</span> template</p>{/if}
      {#if addError}<p class="error" role="alert">{addError}<CopyDetails message={addError} /></p>{/if}
    </form>
  {/if}

  {#if error}
    <p class="error" role="alert">{error}<CopyDetails message={error} /></p>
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
    <div class="switch" role="group" aria-label="Show">
      <button type="button" aria-pressed={view === ''} onclick={() => show('')}>All <span class="count">{scripts.length}</span></button>
      <button type="button" aria-pressed={view === '1'} onclick={() => show('1')}>For me{#if mineCount}<span class="badge">{mineCount}</span>{/if}</button>
      <button type="button" aria-pressed={view === 'published'} onclick={() => show('published')}>Published{#if out.length}{' '}<span class="count">{out.length}</span>{/if}</button>
    </div>
    {#if view === '1' && shown.length === 0}
      <div class="empty nothing">
        <h1>Nothing waiting for you</h1>
        <p>No scripts to review, no unanswered replies and nothing to find. <button type="button" class="link" onclick={() => show('')}>Show all {scripts.length}</button></p>
      </div>
    {:else if view === 'published' && out.length === 0}
      <div class="empty nothing">
        <h1>No published videos yet</h1>
        <p>A script comes here once it is published, from Export / Share › Published video in the script. <button type="button" class="link" onclick={() => show('')}>Show all {scripts.length}</button></p>
      </div>
    {:else if view === 'published'}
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
    {:else}
    <div {@attach glide} class="scroll">
      <div class="table" aria-busy={list.busy}>
        <div class="head"><span>Script</span><span>Status</span><span>Length</span><span>Last edited</span></div>
        {#each shown as script (script.path.join('/'))}
          {@const long = lengthOf(script)}
          {@const me = script.counts?.mine}
          {@const at = videoOf(script)}
          {@const link = webLink(at?.video.link ?? '')}
          <!-- A published row (YT-1) is taller: the thumbnail, and the video's title and date under the script's name. -->
          <div class="line" class:out={isOut(script)}>
          <a class="row" href={routeHash(script.path)} data-name={script.path[0]} use:watch onclick={() => open(script)} {@attach resting(() => readAhead(folder, script.path))}>
            <span class="title-cell">{#if isOut(script)}<span class="thumb">{#if at?.video.thumbnail}<Thumbnail dir={at.dir} path={at.video.thumbnail} small />{/if}</span>{/if}<span class="names"><span class="title" data-hide>{script.title}</span>{#if at && (at.video.title || at.video.published)}<span class="video">{#if at.video.title}<span class="video-title" data-hide>{at.video.title}</span>{/if}{#if publishedOn(at.video.published)}<span class="video-date">{at.video.title ? ' · ' : ''}{publishedOn(at.video.published)}</span>{/if}</span>{/if}</span>{#if script.counts?.flagged}<span class="flagged"><FlagIcon size={12} />{script.counts.flagged} flagged</span>{/if}{#if script.counts?.missing}<span class="missing">{script.counts.missing} missing</span>{/if}{#if me?.review}<span class="mine"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"></path><circle cx="12" cy="12" r="3"></circle></svg>Your review</span>{/if}{#if me?.branch}<span class="mine"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"></path><circle cx="12" cy="12" r="3"></circle></svg>Your review{' · '}<span data-hide>{me.branch.name}</span></span>{/if}{#if me?.replies}<span class="mine"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.8 7L3 21l2-6.2A8 8 0 1 1 21 12z"></path></svg>{me.replies === 1 ? '1 reply' : `${me.replies} replies`}</span>{/if}{#if me?.back}<span class="mine"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3"></path></svg>Sent back to you</span>{/if}{#if me?.finds}<span class="mine"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"></circle><path d="M21 21l-4.3-4.3"></path></svg>{me.finds} to find</span>{/if}</span>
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
            <span class="when">{#if script.who}<span data-hide>{script.who}</span>{' · '}{/if}{ago(script.edited)}</span>
          </a>
          {#if link}<WatchVideo {link} />{/if}
          </div>
        {/each}
      </div>
    </div>
    {#if list.busy}<Loading text="Checking the scripts for changes…" />{/if}
    {/if}
  {/if}
</main>

<style>
  header { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 12px 24px; border-bottom: 1px solid var(--line); }
  .folder { flex: 1 1 200px; font-size: var(--text-xl); font-weight: 600; }
  .small { min-height: 44px; padding: 0 18px; font-size: var(--text-l); }
  main { max-width: 880px; margin: 0 auto; padding: 40px 16px; }
  .scroll { overflow-x: auto; }
  .table { min-width: 600px; }
  .head, .row { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 1.1fr) minmax(0, 0.8fr) minmax(0, 1.5fr); gap: 16px; padding: 0 12px; }
  .head { padding-bottom: 10px; font-size: var(--text-m); color: var(--muted); border-bottom: 1px solid var(--line); }
  .row { align-items: center; min-height: 56px; border-bottom: 1px solid var(--grey-09); color: var(--ink); text-decoration: none; }
  /* A published row (YT-1): the thumbnail, the video's title and date under the name, and the screen icon in the
     thumbnail's top corner (WatchVideo, beside the row's link, never inside it). */
  .line { position: relative; }
  .line.out .row { min-height: 70px; }
  .line.out .title-cell { flex-wrap: nowrap; }
  .line :global(.watch) { left: 64px; top: calc(50% - 18.5px); }
  .thumb { flex: none; display: block; width: 80px; height: 45px; border-radius: var(--radius-m); background: var(--line); overflow: hidden; }
  .names { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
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
  .row:hover { background: var(--grey-02); }
  .row:hover .title { color: var(--accent); }
  .title-cell { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; min-width: 0; padding: 8px 0; }
  .mine { flex: none; display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: var(--pill); background: var(--blue-13); color: var(--blue-39); font-size: var(--text-s); font-weight: 500; }
  .switch { display: inline-flex; gap: 2px; margin-bottom: 16px; padding: 3px; border-radius: var(--radius-xl); background: var(--grey-08); }
  .switch button { min-height: 38px; padding: 0 16px; border: 0; border-radius: var(--radius-l); background: none; font: inherit; font-size: var(--text-l); font-weight: 500; color: var(--muted); cursor: pointer; }
  .switch button[aria-pressed='true'] { background: var(--white); color: var(--ink); box-shadow: var(--shadow-1); }
  .count { font-weight: 400; color: var(--muted); }
  .badge { display: inline-block; min-width: 18px; margin-left: 6px; padding: 1px 6px; box-sizing: border-box; border-radius: var(--pill); background: var(--accent); color: var(--white); font-size: var(--text-s); text-align: center; }
  .nothing { padding-top: 48px; }
  .nothing .link { font-size: inherit; }
  .flagged { flex: none; display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: var(--pill); background: var(--orange-02); color: var(--flag); font-size: var(--text-s); font-weight: 500; }
  .missing { flex: none; padding: 2px 8px; border-radius: var(--pill); background: var(--red-01); color: var(--danger); font-size: var(--text-s); font-weight: 500; }
  .title { font-size: var(--text-xl); font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .length { display: inline-flex; align-items: center; gap: 6px; font-size: var(--text-l); color: var(--grey-43); font-variant-numeric: tabular-nums; }
  .status { display: inline-flex; align-items: center; gap: 8px; font-size: var(--text-l); color: var(--grey-43); }
  .dot { width: 8px; height: 8px; border-radius: var(--round); background: var(--grey-31); }
  .dot.in-review { background: var(--orange-16); }
  .dot.approved { background: var(--green-06); }
  .dot.template { border-radius: var(--radius-2xs); background: var(--grey-37); }
  .split { position: relative; display: inline-flex; }
  .split > .small:first-child { border-radius: var(--radius-l) 0 0 var(--radius-l); padding-right: 16px; }
  .split .more { width: 40px; padding: 0; border-left: 1px solid var(--blue-34); border-radius: 0 var(--radius-l) var(--radius-l) 0; display: inline-flex; align-items: center; justify-content: center; }
  .menu { position: absolute; right: 0; top: 50px; z-index: 20; width: 260px; padding: 6px; box-sizing: border-box; border: 1px solid var(--line); border-radius: var(--radius-xl); background: var(--white); box-shadow: var(--shadow-13); }
  .menu p { margin: 0; padding: 8px 10px 4px; font-size: var(--text-s); color: var(--muted); }
  .menu button { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 40px; padding: 0 10px; border: 0; border-radius: var(--radius-m); background: none; text-align: left; font: inherit; font-size: var(--text-l); color: var(--ink); cursor: pointer; }
  .menu button:hover { background: var(--grey-06); }
  .menu .add { color: var(--accent); }
  .menu hr { height: 1px; margin: 6px 4px; border: 0; background: var(--grey-10); }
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
