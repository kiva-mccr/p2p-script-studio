<script lang="ts">
  import { opens } from './lib/opening.svelte';
  import { knob } from './lib/knobs';
  import { setFolderName } from './lib/problems';
  import { onMount } from 'svelte';
  import { setLucideProps } from '@lucide/svelte/context';
  import { opensComment, opensFind, opensReview, opensRow, parseRoute, routeHash, type Seek } from './lib/route';
  import { hasAccess, loadFolder, loadName, saveFolder, saveName } from './lib/remember';
  import List from './screens/List.svelte';
  import Setup from './screens/Setup.svelte';
  import LocalOffer from './screens/LocalOffer.svelte';
  import { askAtFirstClick, loadAgain, local, offerLocal, startLocal } from './lib/localfolder.svelte';
  import { watchCopies } from './lib/localcopies.svelte';
  import { openExample, SCRIPT as EXAMPLE_SCRIPT, startOver } from './lib/example';
  import { helpers } from './lib/helpers.svelte';
  import Welcome from './screens/Welcome.svelte';
  import Intro from './screens/Intro.svelte';
  import { tourAfresh } from './lib/tour';
  import { closed, saved } from './lib/leaving';
  import { tick, untrack } from 'svelte';
  import Feedback from './screens/Feedback.svelte';
  import { exampleBar } from './lib/examplebar.svelte';
  import DownloadSealed from './screens/DownloadSealed.svelte';
  import { UPDATE_HASH } from './lib/sealedfile';
  import Licences from './screens/Licences.svelte';
  import SealedLinks from './screens/SealedLinks.svelte';
  import SealedUpdate from './screens/SealedUpdate.svelte';
  import SealedUpdated from './screens/SealedUpdated.svelte';
  import NewVersion from './screens/NewVersion.svelte';
  import { big as bigAsk, example as exampleAsk, meet, tours, update } from './lib/help.svelte';
  import { bigReady, openBig, removeBig, startOverBig } from './lib/bigexample';
  import { who } from './lib/who.svelte';
  import { nowNamed } from './lib/renamed';

  import WhoAreYou from './screens/WhoAreYou.svelte';
  import Loading from './screens/Loading.svelte';
  import Notice from './screens/Notice.svelte';
  // Every Lucide icon, ours or a library's, at one line weight (UI-7; 2.5, Kiva's pick of four, 2026-12-14; screens/Icon.md).
  setLucideProps({ strokeWidth: 2.5 });

  let route = $state<string[]>([]);
  let review = $state(false); // a shared link: the script opens on Review (RV-10)
  let comment = $state(''); // a reply picked on the script list: the script opens at that comment (CM-5)
  let row = $state<{ id: string; branch: string } | null>(null); // a link to one row (IM-3); a fresh object, so the same link again goes too
  let found = $state<Seek | null>(null); // a row found by the list's search (IM-2): Write, Find holding the words
  let branchAt = $state(0); // counts each change of branch (HI-4c): the script opens again in the one picked
  // A link's row and comment are used once: opened again in another branch, the script doesn't go to them again, unless
  // it is the row link itself that asks for its branch (`keep`).
  const rebranch = (keep = false) => (keep || ((row = null), (comment = ''), (found = null)), branchAt++);
  let downloading = $state(false); // the Download sealed page (SE-10), from the ? menu on the website
  const DOWNLOAD = '#download-sealed';
  let forUpdate = $state(false); // reached from the sealed app's Update… (SE-13): the download is named with its version
  let updating = $state(false); // Update… (SE-13), from the sealed app's ? menu
  $effect(() => void (update.asked && (updating = true)));
  let forIt = $state(false); // the For IT page (SE-8), from the ? menu, on the website and in the sealed app
  let licencesOpen = $state(false); // the licences list (LI-1), from the ? menu, on both too
  function onHash() {
    forUpdate = location.hash === UPDATE_HASH;
    downloading = !__SEALED__ && (location.hash === DOWNLOAD || forUpdate);
    forIt = location.hash === '#for-it';
    licencesOpen = location.hash === '#licences';
    route = downloading || forIt || licencesOpen ? [] : parseRoute(location.hash);
    review = opensReview(location.hash);
    comment = opensComment(location.hash);
    row = opensRow(location.hash);
    found = opensFind(location.hash);
    // The mark is dropped from the address once read, so a reload after moving to Write stays there.
    if (review || comment || found) history.replaceState(null, '', location.pathname + location.search + routeHash(route));
  }
  onHash();

  // checking: looking for a remembered folder. setup: the first-time screen. open: a folder is open.
  let screen = $state<'checking' | 'setup' | 'open'>('checking');
  opens('startup', () => screen !== 'checking', 0); // from the page starting to load until its first screen (lib/opening.svelte.md)
  let folder = $state<FileSystemDirectoryHandle | null>(null);
  let name = $state(loadName());
  let offering = $state(false); // the folder on this computer is offered once, after the team's folder opens (LF-1)
  let needsOk = $state(false); // a remembered folder the browser wants permission for again
  let unreachable = $state(''); // the remembered folder's check never answered (a drive not mounted): its name
  // The example to try (AP-33): open in place of the folder, never remembered as it. `fresh` restarts its screens.
  let tourAgain = $state(0); // the example's guided tour (AP-34): goes up when Take the tour is clicked
  // `big`: the big example (BX-2), from Settings, in place of the small one.
  let example = $state<{ folder: FileSystemDirectoryHandle; name: string; fresh: number; big?: true } | null>(null);
  // The example's bar stays at the top of the window (issue #203): the script's top bar sticks under it.
  $effect(() => {
    const h = example ? exampleBar.height : 0;
    document.documentElement.style.setProperty('--example-h', `${h}px`);
    return () => document.documentElement.style.removeProperty('--example-h');
  });
  $effect(() => {
    if (!example) exampleBar.height = 0;
  });
  // See the example in the ? menu (issue #239), from any screen: the open script closes (it saves as it goes) and the
  // example opens at its list, as from the first screen; leaving it comes back to the list of your own folder.
  $effect(() => {
    exampleAsk.open = example !== null;
    bigAsk.open = !!example?.big;
  });
  // The big example's Settings section (BX-2) asks to open it, start it over while it is open, or take it out of this
  // browser.
  $effect(() => {
    if (!bigAsk.asked) return;
    untrack(() => {
      atList();
      tryBig(name || 'Guest').catch(() => leaveExample());
    });
  });
  $effect(() => {
    if (!bigAsk.restart) return;
    untrack(() => {
      if (example?.big) restart(); // closed, Settings starts it over itself (BigSettings.svelte)
    });
  });
  $effect(() => {
    if (!bigAsk.remove) return;
    untrack(async () => {
      if (example?.big) {
        await swap(async () => leaveExample());
      }
      await removeBig();
    });
  });
  $effect(() => {
    if (!exampleAsk.asked) return;
    untrack(() => {
      if (example) return;
      history.replaceState(null, '', location.pathname + location.search);
      onHash();
      seeExample(name || 'Guest').catch(() => leaveExample());
    });
  });
  let undoStart = $state<(() => Promise<FileSystemDirectoryHandle>) | null>(null);
  let swapping = $state(false); // the example's screens are closed while its folder is swapped (lib/leaving.md)
  let undoTimer: ReturnType<typeof setTimeout> | undefined;

  // Who everyone is now (ME-1, lib/who.svelte.md): the open folder's people, with their colours and earlier names.
  $effect(() => who.sit(example ? example.folder : screen === 'open' ? folder : null, example ? example.name : name, !!example));
  // Settings › You changed your name: kept in this browser (the example's, in this tab), then the page loads again so
  // everything read so far comes in under it.
  $effect(() => {
    const to = who.renamedTo;
    if (to) untrack(() => void takeName(to));
  });
  // This browser's name is someone's earlier name: it asks which of the two you are (screens/WhoAreYou.md).
  let unasked = $state(true);
  const nowCalled = $derived(who.read && !example && screen === 'open' && unasked && nowNamed(name) !== name ? nowNamed(name) : '');
  async function takeName(to: string) {
    if (example) session(to, !!example.big);
    else saveName(to);
    await saved();
    location.reload();
  }

  // Copies on this computer (LF-1c) are made of the open script's files only, never the example's.
  $effect(() => watchCopies(screen === 'open' && !example ? folder : null, route));

  // The folder on this computer wants the browser's OK again and Welcome back didn't get it: the first click asks.
  $effect(() => (screen === 'open' && local.folder && !local.ok ? askAtFirstClick() : undefined));

  // The folder's name goes in an error's copied details (AP-41).
  $effect(() => setFolderName(example ? 'the example' : (folder?.name ?? '')));

  onMount(async () => {
    // This computer's folder (LF-1): its settings are read before any screen reads them. When they differ from the
    // browser's (another browser changed one), the page loads once more with them, never twice in a visit.
    const differed = await Promise.race([startLocal().catch(() => false), new Promise<false>((r) => setTimeout(() => r(false), checkFor()))]);
    if (differed && loadAgain()) return;
    offering = offerLocal();
    const inExample = session('');
    const big = (() => { try { return sessionStorage.getItem('studio.example-big') === 'yes'; } catch { return false; } })();
    if (inExample) return (big ? tryBig(inExample) : tryExample(inExample, false)).catch(() => leaveExample()); // a reload stays in the example
    // Nothing shows while this looks, so it gives up after CHECK_FOR: on a drive that isn't mounted (seen on Fedora)
    // the browser never answered and the page stayed blank. The first-time screen then says so.
    let remembered: FileSystemDirectoryHandle | null = null;
    const found = await Promise.race([
      (async () => {
        remembered = name ? await loadFolder() : null;
        return remembered !== null && (await hasAccess(remembered).catch(() => false));
      })(),
      new Promise<'late'>((resolve) => setTimeout(() => resolve('late'), checkFor())),
    ]);
    if (found === 'late') {
      unreachable = (remembered as FileSystemDirectoryHandle | null)?.name ?? 'your scripts folder';
      screen = 'setup';
      return;
    }
    folder = remembered;
    if (found) screen = 'open';
    else {
      needsOk = remembered !== null;
      screen = 'setup';
    }
  });

  // 5 s; tests shorten it with localStorage `check-for`.
  function checkFor(): number {
    return knob('check-for', 5000);
  }

  async function open(picked: FileSystemDirectoryHandle, typed: string) {
    // Remembered before the list shows, so a reload straight after still finds the folder.
    await saveFolder(picked).catch(() => {}); // Storage blocked: asked again next visit.
    folder = picked;
    name = typed;
    saveName(typed);
    needsOk = false;
    unreachable = '';
    screen = 'open';
  }

  // `keep`: the name typed on the first screen becomes yours. Not on a reload inside the example: the name may be
  // one taken there in Settings › You (ME-1), which is the example's own.
  async function tryExample(typed: string, keep = true) {
    if (keep && typed !== 'Guest') saveName((name = typed));
    example = { folder: await openExample(), name: typed, fresh: 0 };
    session(typed);
    if (helpers.welcome) helpers.welcomed(); // opening the example answers the welcome: it asks once (KP-77)
  }

  // See the example and Try it with an example (BX-16, Kiva 2026-12-19): once the big example is all in this browser,
  // they open it in place of the small one; there is no way back to the small one but removing the big one in
  // Settings (Kiva's pick). Its folder gone (storage cleared), the small one opens. The tours keep the small one.
  async function seeExample(typed: string) {
    if (!bigReady()) return tryExample(typed);
    try {
      if (typed !== 'Guest') saveName((name = typed));
      await tryBig(typed);
      if (helpers.welcome) helpers.welcomed();
    } catch {
      await tryExample(typed);
    }
  }

  // Opened from Settings, the big example starts at its list, as the small one does from the ? menu.
  function atList() {
    history.replaceState(null, '', location.pathname + location.search);
    onHash();
  }

  async function tryBig(typed: string, folder?: FileSystemDirectoryHandle) {
    example = { folder: folder ?? (await openBig()), name: typed, fresh: (example?.fresh ?? 0) + 1, big: true };
    session(typed, true);
  }

  // Back where it was opened from, at the list: the example's script names mean nothing in the real folder. That is
  // the first-time screen, or your folder's list when See the example (issue #239) was chosen with it open.
  function leaveExample() {
    example = null;
    undoStart = null;
    session(null);
    if (screen !== 'open') screen = 'setup';
    history.replaceState(null, '', location.pathname + location.search);
    route = [];
  }

  // Being in the example, for this tab only (sessionStorage): the name it was opened as. '' only reads; null forgets.
  // `big`: it is the big example (BX-2); `session('')` then still says the name, and `bigSession()` which one.
  function session(set: string | null, big = false): string {
    try {
      if (set === null) sessionStorage.removeItem('studio.example');
      if (set === null || set) sessionStorage.setItem('studio.example-big', big ? 'yes' : '');
      if (set) sessionStorage.setItem('studio.example', set);
      return sessionStorage.getItem('studio.example') ?? '';
    } catch {
      return '';
    }
  }

  // Take the tour from the welcome (HP-7), wherever the app is: the example opens if it isn't, at its script, and the
  // tours play as on a first visit. In the big example's list nothing opens: its scripts have the bar's own link.
  async function takeTour() {
    if (example && route.length) return void tourAgain++; // a script of the example is open: as the bar's own link
    tourAfresh(); // a script that opens now plays its tour by itself, as on a first visit
    await atExampleScript();
  }

  // Meet the helpers (HP-9), from the welcome: the tour's last part by itself, on the example's
  // script, which opens as for Take the tour. The tour's own screen takes the ask once it is there (Tour.svelte).
  async function meetHelpers() {
    if ((example && route.length) || (await atExampleScript())) meet.asked = true;
  }

  // TR-4: the ? menu's and Settings' Take the tour / Meet the helpers. The helpers play on the open script, the
  // example's or the team's (the user's pick); with none open, as from the welcome.
  let toured = { ...tours };
  $effect(() => {
    const now = { ...tours };
    untrack(() => void (now.tour !== toured.tour ? takeTour() : now.helpers !== toured.helpers && (route.length && (example || screen === 'open') ? (meet.asked = true) : meetHelpers()), (toured = now)));
  });

  // The example opens if it isn't, at its script; false in the big example, whose list stays.
  async function atExampleScript(): Promise<boolean> {
    if (!example) await tryExample(name || 'Guest');
    if (example?.big) return false;
    history.replaceState(null, '', location.pathname + location.search + routeHash([EXAMPLE_SCRIPT]));
    onHash();
    return true;
  }

  // Start over goes through an Undo bar, like a delete.
  async function restart() {
    if (!example) return;
    const { folder, undo } = await swap(() => (example?.big ? startOverBig() : startOver()));
    example = { ...example, folder, fresh: example.fresh + 1 };
    undoStart = undo;
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => (undoStart = null), 10000);
  }

  async function undoRestart() {
    if (!example || !undoStart) return;
    const folder = await swap(undoStart);
    undoStart = null;
    example = { ...example, folder, fresh: example.fresh + 1 };
  }

  // A new version is live (KP-11): the open script saves what is waiting, then the new version loads. The script stays
  // open meanwhile, so a save that failed (or a lost OK) still has the browser hold the page (Session.unload).
  async function reloadNew() {
    await saved();
    location.reload();
  }

  // The open script is closed and has saved before the folder changes under it (lib/leaving.md).
  async function swap<T>(change: () => Promise<T>): Promise<T> {
    swapping = true;
    try {
      await tick();
      await closed();
      return await change();
    } finally {
      swapping = false;
    }
  }
</script>

<svelte:window onhashchange={onHash} />

{#if downloading}
  <DownloadSealed {forUpdate} onBack={() => (history.length > 1 ? history.back() : (location.hash = ''))} />
{:else if forIt}
  {#await import('./screens/ForIT.svelte') then { default: ForIT }}<ForIT onBack={() => (history.length > 1 ? history.back() : (location.hash = ''))} />{:catch}<Notice>That part of the app couldn't be fetched. Check the connection, then try again.</Notice>{/await}
{:else if licencesOpen}
  <Licences onBack={() => (history.length > 1 ? history.back() : (location.hash = ''))} />
{:else if example}
  <div class="example" bind:offsetHeight={exampleBar.height}>
    <p><b>{example.big ? 'Big example.' : 'Example script.'}</b> Try anything: your changes stay in this browser and are never shared.</p>
    <!-- One way back to the tour (KP-77, Kiva's pick A): Meet the helpers is at its end, the helpers' switch in Settings. -->
    {#if route.length}<button class="link start" onclick={() => tourAgain++}>Take the tour</button>{/if}
    <button class="link start" onclick={restart}>Start over</button>
    <button class="outline" onclick={leaveExample}>Open your scripts folder</button>
  </div>
  {#key example.fresh}
    {#if swapping}
      <!-- Closed while its folder is swapped. -->
    {:else if route.length === 0}
      <List folder={example.folder} name={example.name} onChangeFolder={leaveExample} />
    {:else}
      {#key route.join('/') + branchAt}
        {#await import('./screens/Editor.svelte')}<Loading text="Opening the script…" big />{:then { default: Editor }}<Editor folder={example.folder} path={route} name={example.name} {review} {row} searched={found} tour={tourAgain} onBranch={rebranch} />{:catch}{@render unfetched()}{/await}
      {/key}
    {/if}
  {/key}
  {#if undoStart}
    <div class="undo" aria-live="polite">
      <p>The {example.big ? 'big ' : ''}example is back as new.</p>
      <button class="outline" onclick={undoRestart}>Undo</button>
    </div>
  {/if}
{:else if screen === 'setup'}
  <Setup {name} remembered={needsOk ? folder : null} {unreachable} onOpen={open} onExample={seeExample} />
{:else if screen === 'open' && folder && offering}
  <LocalOffer team={folder} onDone={() => (offering = false)} />
{:else if screen === 'open' && folder}
  {#if route.length === 0}
    <List {folder} {name} onChangeFolder={() => (screen = 'setup')} />
  {:else}
    {#key route.join('/') + branchAt}
      {#await import('./screens/Editor.svelte')}<Loading text="Opening the script…" big />{:then { default: Editor }}<Editor {folder} path={route} {name} {review} {comment} {row} searched={found} onBranch={rebranch} />{:catch}{@render unfetched()}{/await}
    {/key}
  {/if}
{/if}

<!-- The right-click menu (AR-7b): one for the whole app, loaded after the page is up so its library (Bits UI, about
     32 kB zipped) never slows the start; until it is there, and if it can't be fetched, a right-click is the browser's. -->
{#await import('./screens/ActMenu.svelte') then menu}<menu.default />{:catch}<!-- not fetched: the browser's menu stays -->{/await}
<!-- The speaker list (AR-7d), on the same library: until it is there, a click on a row's speaker steps to the next. -->
{#await import('./screens/SpeakerList.svelte') then list}<list.default />{:catch}<!-- not fetched: a click steps -->{/await}
<!-- The first-open welcome and the Undo bar of Turn helpers off (HP-7). -->
{#if !downloading && !forIt && !licencesOpen}<Welcome onTour={takeTour} onMeet={meetHelpers} />{/if}
<!-- A helper's first-time intro (HP-8): the first time its sign shows. -->
<Intro />
<!-- Feedback mode (AP-48), started from the ? menu in the top bar (HelpMenu, SB-5), with GitHub and the version. -->
<Feedback />
{#if nowCalled}<WhoAreYou {name} now={nowCalled} onName={takeName} onClose={() => (unasked = false)} />{/if}
<!-- A newer version went live while this tab was open (KP-11). -->
<NewVersion onReload={reloadNew} />
{#if __SEALED__}
  <SealedLinks />
  <SealedUpdated />
  {#if updating}<SealedUpdate onClose={() => (updating = false)} />{/if}
{/if}

<!-- IM-1: the script screen is its own file, fetched when a script opens, so the list and Welcome show sooner. A tab
     left open across a deploy is offered a reload (lib/newversion.ts); offline, this says so. -->
{#snippet unfetched()}<Notice --notice-margin="32px auto">The script screen couldn't be fetched. Check the connection, then reload the page.</Notice>{/snippet}
<style>
  .example { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; padding: 4px 24px; background: var(--accent-tint);
    font-size: var(--text-l); }
  /* It stays at the top of the window (issue #203), over the script's top bar (z 7), which sticks under it. */
  .example { position: sticky; top: 0; z-index: var(--z-example); }
  /* html's scroll-padding-top counts the bar's own place as hidden: as in Header, each thing in it counts as drawn
     lower, so focusing Take the tour doesn't scroll the page. */
  .example :global(*) { scroll-margin: calc(-1 * var(--bar-h, var(--example-h, 0px))) 0 var(--bar-h, var(--example-h, 0px)); }
  .example p { flex: 1 1 320px; margin: 0; color: var(--ink-2); }
  .example b { color: var(--ink); font-weight: 600; }
  .example .start { color: var(--accent-dark); font-weight: 500; }
  .example .outline { min-height: 36px; border-color: var(--accent-line); }
  .undo { position: fixed; z-index: var(--z-toast); left: 50%; bottom: calc(24px + var(--drawer, 0px)); transform: translateX(-50%); width: min(720px, calc(100% - 32px));
    box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 10px 16px;
    border-radius: var(--radius-xl); background: var(--ground); border: 1px solid var(--line); box-shadow: var(--pop-shadow); }
  .undo p { margin: 0; flex: 1 1 300px; font-size: var(--text-l); }
</style>
