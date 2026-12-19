<script lang="ts">
  import Notice from './Notice.svelte';
  import Spin from './Spin.svelte';
  import Window from './Window.svelte';
  import { opens } from '../lib/opening.svelte';
  import { problem } from '../lib/problems';
  import { addPlugin, listPlugins, loadPlugin, putPlugin, refused, refusedAbout, titleOf, PLUGINS_DIR, type Found, type Loaded, type Show } from '../lib/plugins';
  import { complete, loadFromZip, manifestOf, openZip, type FromZip } from '../lib/pluginzip';
  import type { Plugged } from '../lib/plugged.svelte';

  // The Plugins window (PL-1a, lib/plugins.md; mock-up https://claude.ai/artifact/1nPUZViArmHsieKuD118q8): the
  // plugins in this folder's plugins/, each added by agreeing to it once in this browser (its licence and source
  // shown first), opened, or removed; and a new one put in the folder from an .html file, or from a zip (PL-3,
  // lib/pluginzip.md; mock-up https://claude.ai/artifact/7ERMHWEh7iuCcErn4FibWz).
  let { plugged, onOpen, onClose }: { plugged: Plugged; onOpen: (id: string) => void; onClose: () => void } = $props();
  opens('window: Plugins', () => list !== null);

  let list = $state<Found[] | null>(null);
  let asking = $state<Loaded | null>(null); // the plugin whose "Add?" is showing
  // A zip's plugin on the "Add?" page: not in the folder yet; Allow puts it there with this plugin.json.
  let pending = $state.raw<{ zip: FromZip; manifest: string } | null>(null);
  // A new one's form: from an .html file, or from a zip (`zip`, its app picked from `zip.apps`).
  let fresh = $state<{ file: File; zip?: FromZip; app: string; name: string; licence: string; source: string; show: Show } | null>(null);
  let error = $state('');
  let busy = $state(false);

  const read = async () => (list = __SEALED__ ? [] : await listPlugins(plugged.root).catch(() => []));
  $effect(() => void read());

  // Only the plugin asked for last is ever shown to agree to: a slow read of an earlier one must not take its place
  // under the Allow button.
  let asked = 0;
  async function ask(id: string) {
    const mine = ++asked;
    error = '';
    const got = await loadPlugin(plugged.root, id);
    if (mine !== asked) return;
    pending = null;
    if (typeof got === 'string') error = got;
    else asking = got;
  }

  const notNow = () => ((asking = null), (pending = null), asked++);

  async function allow() {
    if (!asking || busy) return;
    if (!pending) {
      if (!asking.plugin.id) return;
      plugged.agree(asking.plugin, asking.mark);
      onOpen(asking.plugin.id);
      return;
    }
    // A zip's plugin goes in the folder now, and is agreed to only if the folder reads back what was shown.
    const { zip, manifest } = pending;
    const shown = asking;
    const mine = asked;
    busy = true;
    error = '';
    try {
      const id = await putPlugin(plugged.root, shown.plugin.name, zip.files, manifest);
      const got = await loadPlugin(plugged.root, id);
      await read();
      if (mine !== asked) return; // left the page meanwhile: it is in the folder, agreed to by nobody
      if (typeof got === 'string' || got.mark !== shown.mark) {
        // Not what was shown: nothing is agreed to; it is asked about again as the folder has it.
        asking = null;
        pending = null;
        if (typeof got === 'string') return void (error = got);
        return void (await ask(id));
      }
      plugged.agree(got.plugin, got.mark);
      onOpen(id);
    } catch (e) {
      error = "Couldn't put the plugin in the folder.";
      problem(error, 'Putting a zip plugin in the folder', e);
    } finally {
      busy = false;
    }
  }

  /** The "Add?" page for a zip's plugin, read from the zip itself: nothing is in the folder yet. */
  async function askZip(zip: FromZip, manifest: string) {
    const mine = ++asked;
    const got = await loadFromZip(zip, manifest);
    if (mine !== asked) return;
    if (typeof got === 'string') {
      // Its plugin.json can't be run as it is: the form, filled in, saying why.
      formFor(zip, new File([], zip.zip));
      return void (error = got);
    }
    asking = got;
    pending = { zip, manifest };
  }

  /** "Change the details" on a zip's "Add?" page: its form, filled in; still nothing written. */
  function change() {
    if (!pending) return;
    const { zip } = pending;
    notNow();
    formFor(zip, new File([], zip.zip));
  }

  function formFor(zip: FromZip, file: File) {
    fresh = { file, zip, app: zip.app || zip.apps[0], name: zip.name, licence: zip.licence, source: zip.source, show: zip.show };
  }

  async function picked(file: File | undefined) {
    error = '';
    if (!file) return;
    if (/\.zip$/i.test(file.name)) {
      busy = true;
      const zip = await openZip(file).finally(() => (busy = false));
      if (typeof zip === 'string') return void (error = zip);
      if (complete(zip)) return askZip(zip, manifestOf(zip));
      return formFor(zip, file);
    }
    if ((error = refused(file, { name: 'x', licence: 'x', source: '', show: 'tab' }))) return;
    fresh = { file, app: '', name: titleOf(await file.slice(0, 65536).text()) || file.name.replace(/\.html?$/i, ''), licence: '', source: '', show: 'tab' };
  }

  async function put() {
    if (!fresh || busy) return;
    const { file, zip } = fresh;
    const about = { name: fresh.name.trim(), licence: fresh.licence.trim(), source: fresh.source.trim(), show: fresh.show };
    if ((error = zip ? refusedAbout(about) : refused(file, about))) return;
    busy = true;
    try {
      const id = zip ? await putPlugin(plugged.root, about.name, zip.files, manifestOf(zip, { ...about, app: fresh.app })) : await addPlugin(plugged.root, file, about);
      fresh = null;
      await read();
      await ask(id);
    } catch (e) {
      error = "Couldn't put the plugin in the folder.";
      problem(error, 'Putting a plugin in the folder', e);
    } finally {
      busy = false;
    }
  }
</script>

<Window labelledby="plugins-title" width={560} {onClose}>
  {#snippet top()}
    <h2 id="plugins-title">{#if asking}Add “<span data-hide>{asking.plugin.name}</span>”?{:else if fresh}New plugin{:else}Plugins{/if}</h2>
  {/snippet}
  <div class="body">
    {#if __SEALED__}
      <Notice kind="note">Plugins run on the website version of the app, not the downloaded one.</Notice>
    {:else if asking}
      {@const p = asking.plugin}
      <p class="about">Licence: <b data-hide>{p.licence}</b>{#if p.source}{' · '}<a href={p.source} target="_blank" rel="noopener noreferrer" data-hide>{p.source}</a>{/if}</p>
      {#if asking.licence}
        <details class="licence"><summary>Read the licence</summary><pre data-hide>{asking.licence}</pre></details>
      {/if}
      {#if pending}<p>From <span data-hide>{pending.zip.zip}</span>: {pending.zip.files.length} {pending.zip.files.length === 1 ? 'file goes' : 'files go'} in <b>{PLUGINS_DIR}/</b> when you allow it, and it runs <span data-hide>{p.app}</span>.</p>{/if}
      <p>It opens as a {p.show}. It is handed only what you choose (a row's file, then “Open in <span data-hide>{p.name}</span>”; or the preview's picture, with its pencil), and a file it makes is saved only when you press Save as a new file, or add it to a comment.</p>
      {#if p.asks.length}
        <p>It asks to:</p>
        <ul>
          {#if p.asks.includes('words')}<li>Read the words of the script you have open (dialogue and on screen)</li>{/if}
          {#if p.asks.includes('suggest')}<li>Suggest changes to them, which you accept or reject in Comments</li>{/if}
        </ul>
      {/if}
      {#if p.adapter}<p>It comes with an adapter (<span data-hide>{p.adapter}</span>): a small script that works the app for this site, in the same locked box.</p>{/if}
      <p>A plugin can't:</p>
      <ul>
        <li>Read the folder, other scripts or what this browser keeps</li>
        <li>Change the script or the site</li>
        <li>Load anything from the internet</li>
      </ul>
      <p class="help">It is someone else's code, and a plugin made to do harm could send out a file you hand it{p.asks.includes('words') ? ' or the words it reads' : ''}: add it only if you trust where it comes from. You agree once per plugin, in this browser, and can remove it at any time. If its files change, you are asked again.</p>
      {#if error}<Notice --notice-margin="12px 0 0" data-hide>{error}</Notice>{/if}
      <div class="ends">
        {#if pending}<button class="link small change" disabled={busy} onclick={change}>Change the details</button>{/if}
        <button class="outline" disabled={busy} onclick={notNow}>Not now</button>
        <button class="dark" class:busy disabled={busy} onclick={allow}>{#if busy}<Spin /> Adding…{:else}Allow{/if}</button>
      </div>
    {:else if fresh}
      {@const z = fresh.zip}
      <p class="about" data-hide>{fresh.file.name}</p>
      {#if z?.problem}<Notice kind="note" --notice-margin="0 0 8px" data-hide>Its {z.problem} The rest is filled in from the zip.</Notice>{/if}
      <label><span>Name{#if z}<small> · from {z.from.name}</small>{/if}</span><input bind:value={fresh.name} maxlength="80" /></label>
      <label><span>Licence (it must be open source){#if z}<small>{z.from.licence ? ` · from ${z.from.licence}` : z.licenceText ? ' · not recognised in its licence file: type its name' : ' · not in the zip: type it from where you got it'}</small>{/if}</span><input bind:value={fresh.licence} maxlength="80" placeholder="MIT" /></label>
      {#if z && z.licenceText}<details class="licence"><summary>Read the licence</summary><pre data-hide>{z.licenceText}</pre></details>{/if}
      {#if z && z.apps.length > 1}
        <label>The app to run<select bind:value={fresh.app}>{#each z.apps as app (app)}<option value={app}>{app}</option>{/each}</select></label>
      {/if}
      <label>Where it comes from (optional)<input bind:value={fresh.source} maxlength="500" placeholder="https://" /></label>
      <div class="pick" role="radiogroup" aria-label="Where it shows">
        <span>Shows as</span>
        <label><input type="radio" bind:group={fresh.show} value="tab" /> A tab in the side panel</label>
        <label><input type="radio" bind:group={fresh.show} value="window" /> A window over the page</label>
      </div>
      {#if error}<Notice --notice-margin="12px 0 0" data-hide>{error}</Notice>{/if}
      <div class="ends">
        <button class="outline" onclick={() => ((fresh = null), (error = ''))}>Cancel</button>
        <button class="dark" class:busy disabled={busy} onclick={put}>{#if busy}<Spin /> Adding…{:else}Put it in {PLUGINS_DIR}/{/if}</button>
      </div>
    {:else}
      <p class="help">Tools other people wrote, kept in this folder's <b>{PLUGINS_DIR}/</b>. Everyone who opens the folder sees the same ones; each person adds the ones they want.</p>
      {#if list === null}
        <p class="about"><Spin after={300} /></p>
      {:else}
        {#each list as found (found.id)}
          {@const p = found.plugin}
          {@const added = !!plugged.of(found.id)}
          <div class="item">
            <div>
              <b data-hide>{p?.name ?? found.id}</b>
              {#if p}
                <small><span data-hide>{p.licence}</span> · opens as a {p.show}{#if p.source} · <a href={p.source} target="_blank" rel="noopener noreferrer">source</a>{/if}</small>
              {:else}
                <small>{found.problem}</small>
              {/if}
            </div>
            {#if p && added}
              <button class="link small" aria-label="Remove {p.name}" onclick={() => plugged.remove(found.id)}>Remove</button>
              <button class="outline small" aria-label="Open {p.name}" onclick={() => onOpen(found.id)}>Open</button>
            {:else if p}
              <button class="dark small" aria-label="Add {p.name}" onclick={() => ask(found.id)}>Add</button>
            {/if}
          </div>
        {:else}
          <p class="about">No plugins in this folder yet.</p>
        {/each}
      {/if}
      {#if error}<Notice --notice-margin="12px 0 0" data-hide>{error}</Notice>{/if}
      <label class="drop" ondragover={(e) => e.dataTransfer?.types.includes('Files') && e.preventDefault()}
        ondrop={(e) => (e.preventDefault(), picked(e.dataTransfer?.files[0]))}>
        {#if busy}<Spin /> Opening the zip…{:else}Drop a plugin's .zip or .html file here, or <span>choose a file…</span>{/if}
        <input type="file" hidden accept=".zip,.html,.htm,text/html,application/zip" aria-label="A plugin's .zip or .html file" onchange={(e) => (picked(e.currentTarget.files?.[0]), (e.currentTarget.value = ''))} />
      </label>
    {/if}
  </div>
</Window>

<style>
  .body { padding: 12px 24px 24px; font-size: var(--text-l); }
  p { margin: 8px 0; }
  ul { margin: 4px 0 12px; padding-left: 20px; }
  .about { color: var(--muted); font-size: var(--text-m); overflow-wrap: anywhere; }
  .item { display: flex; align-items: center; gap: 8px; padding: 10px 0; border-bottom: 1px solid var(--tray); }
  .item > div { flex: 1; min-width: 0; display: grid; gap: 2px; overflow-wrap: anywhere; }
  small { color: var(--muted); font-size: var(--text-s); }
  .ends { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
  .drop { display: block; margin-top: 16px; padding: 18px; border: 2px dashed var(--line); border-radius: var(--radius-xl); color: var(--muted);
    font-size: var(--text-m); text-align: center; cursor: pointer; }
  .drop:hover { border-color: var(--accent); }
  .drop span { color: var(--accent); }
  label:not(.drop) { display: grid; gap: 4px; margin: 10px 0; font-size: var(--text-m); color: var(--muted); }
  input:not([type]) { box-sizing: border-box; width: 100%; padding: 7px 9px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); font: inherit; color: var(--ink); }
  .pick { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; margin: 12px 0; font-size: var(--text-m); }
  .licence { margin: 4px 0 10px; font-size: var(--text-m); }
  .licence summary { cursor: pointer; color: var(--accent); }
  .licence pre { max-height: 160px; overflow: auto; margin: 6px 0 0; padding: 8px 10px; border: 1px solid var(--line); border-radius: var(--radius-l);
    font-size: var(--text-s); white-space: pre-wrap; overflow-wrap: anywhere; }
  .change { margin-right: auto; color: var(--accent); }
  label small { font-size: var(--text-s); }
  select { box-sizing: border-box; width: 100%; padding: 7px 9px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); font: inherit; color: var(--ink); }
  .pick label { display: inline-flex; grid-template-columns: none; align-items: center; gap: 6px; margin: 0; color: var(--ink); }
</style>
