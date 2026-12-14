<script lang="ts">
  import Icon from './Icon.svelte';
  import IcCheck from '@lucide/svelte/icons/check';
  import Notice from './Notice.svelte';
  import { opens } from '../lib/opening.svelte';
  import { fileOf } from '../lib/read';
  // Update… (SE-13, mock-up agreed 2026-12-02), in the sealed app's ? menu: copy the Download sealed page's link, drop
  // the downloaded file in (checked: the sealed app, which version), then the app writes it over its own file and
  // reloads. The write needs Chrome's Save window the first time, then only its Allow (the file is remembered).
  import { APP_NAME, APP_SLUG } from '../appname';
  import { onMount } from 'svelte';
  import { loadFile, saveFile, askFile } from '../lib/remember';
  import { compare, fingerprint, markUpdated, ownFile, replaceSelf, stampLabel, stampOf, UPDATE_LINK, type Stamp } from '../lib/selfupdate';
  import Window from './Window.svelte';
  import { sizeText } from '../lib/time';

  let { onClose }: { onClose: () => void } = $props();
  opens('window: Update sealed');

  const now: Stamp = __VERSION__ ? { pr: __VERSION__.pr, at: __VERSION__.at } : 'dev';
  const own = ownFile(location.href);
  const ownPath = `${own.folder.replace(/[\\/]$/, '')}${own.folder.includes('\\') ? '\\' : '/'}${own.name}`;
  type Next = { file: Blob; name: string; stamp: Stamp; fp: string; handle: FileSystemFileHandle | null };

  let copied = $state('');
  let next = $state<Next | null>(null);
  let reading = $state(false);
  let problem = $state('');
  let busy = $state(false);
  let kept = $state<FileSystemFileHandle | null>(null);
  let over = $state(false);
  let done = $state<HTMLButtonElement>();
  const standing = $derived(next ? compare(now, next.stamp) : null);

  onMount(() => {
    done?.focus();
    loadFile('self').then((h) => (kept = h));
  });

  async function copy() {
    try {
      await navigator.clipboard.writeText(UPDATE_LINK);
      copied = 'Copied. Paste it into a Chrome or Edge tab.';
    } catch {
      copied = "Couldn't copy: select the address and copy it with Ctrl+C.";
    }
  }

  async function take(file: File | null, handle: FileSystemFileHandle | null) {
    if (!file) return;
    problem = '';
    next = null;
    reading = true;
    try {
      const stamp = await stampOf(file);
      if (!stamp) problem = `${file.name} isn't the sealed ${APP_NAME}. Choose the file you downloaded from the link (${APP_SLUG}-sealed-….html).`;
      else next = { file, name: file.name, stamp, fp: await fingerprint(file), handle };
    } catch {
      problem = `${file.name} couldn't be read. Try choosing it again.`;
    } finally {
      reading = false;
    }
  }

  function drop(e: DragEvent) {
    e.preventDefault();
    over = false;
    const item = e.dataTransfer?.items[0] as (DataTransferItem & { getAsFileSystemHandle?: () => Promise<FileSystemHandle | null> }) | undefined;
    const file = e.dataTransfer?.files[0] ?? null;
    const handle = item?.getAsFileSystemHandle?.(); // asked for during the drop, or Chrome forgets it
    (handle ?? Promise.resolve(null)).then((h) => take(file, h?.kind === 'file' ? (h as FileSystemFileHandle) : null), () => take(file, null));
  }

  async function choose() {
    const picker = (window as unknown as { showOpenFilePicker?: (o: object) => Promise<FileSystemFileHandle[]> }).showOpenFilePicker;
    try {
      const [handle] = await picker!({ id: 'sealed-download', startIn: 'downloads', types: [{ description: 'The sealed app', accept: { 'text/html': ['.html'] } }] });
      await take(await fileOf(handle), handle);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) problem = "The file couldn't be opened. Try dropping it here instead.";
    }
  }

  async function place() {
    if (!next) return;
    problem = '';
    busy = true;
    try {
      // Remembered from the last update: Chrome's Allow, no Save window. A file moved or changed since falls through.
      if (kept && (await askFile(kept).catch(() => false)) && !(await replaceSelf(kept, next.file, now, own.name, next.handle).catch(() => 'gone')))
        return finish(kept);
      const save = (window as unknown as { showSaveFilePicker: (o: object) => Promise<FileSystemFileHandle> }).showSaveFilePicker;
      let target: FileSystemFileHandle;
      try {
        target = await save({ id: 'sealed-app', suggestedName: own.name, types: [{ description: 'The sealed app', accept: { 'text/html': ['.html'] } }] });
      } catch (e) {
        if (!(e instanceof DOMException && e.name === 'AbortError')) problem = "Chrome didn't open its Save window. Try again.";
        return;
      }
      const wrong = await replaceSelf(target, next.file, now, own.name, next.handle);
      if (!wrong) return finish(target);
      problem = wrong;
      // A new name makes an empty file: take it away again.
      if ((await fileOf(target)).size === 0) await (target as FileSystemFileHandle & { remove?: () => Promise<void> }).remove?.().catch(() => {});
    } catch {
      problem = "The new version couldn't be written. Nothing was changed: try again.";
    } finally {
      busy = false;
    }
  }

  async function finish(self: FileSystemFileHandle) {
    await saveFile('self', self).catch(() => {});
    await saveFile('download', next!.handle).catch(() => {});
    markUpdated(now, next!.stamp);
    location.reload();
  }
</script>

<Window labelledby="update-title" width={640} canClose={!busy} bind:closeRef={done} {onClose}>
  {#snippet top()}
      <h2 id="update-title">Update the sealed app</h2>
  {/snippet}
    <div class="body">
      <p class="this">This is {stampLabel(now)}. The sealed app can't go online, so it can't see whether there's a newer one: the link shows you.</p>

      <section class="step" class:done={copied}>
        <span class="n">{#if copied}<Icon of={IcCheck} />{:else}1{/if}</span>
        <div>
          <p><b>Copy the link</b> and paste it into a Chrome or Edge tab. Its page shows the newest version; press Download the app there.</p>
          <div class="row"><code>{UPDATE_LINK}</code><button class="outline small" onclick={copy}>Copy</button></div>
          {#if copied}<Notice kind="note" --notice-margin="6px 0 0">{copied}</Notice>{/if}
        </div>
      </section>

      <section class="step" class:done={next}>
        <span class="n">{#if next}<Icon of={IcCheck} />{:else}2{/if}</span>
        <div>
          <p><b>Drop the new file here</b>, or choose it in Downloads.</p>
          <div class="drop" class:over class:ok={next} role="region" aria-label="The new version"
            ondragover={(e) => (e.preventDefault(), (over = true))} ondragleave={() => (over = false)} ondrop={drop}>
            {#if reading}
              <span role="status">Checking the file…</span>
            {:else if next}
              <b><span data-hide>{next.name}</span> · {stampLabel(next.stamp)} · {sizeText(next.file.size)}</b>
              <span><Icon of={IcCheck} /> It's the sealed {APP_NAME}
                {#if standing === 'newer'}<Icon of={IcCheck} /> Newer than this one{:else if standing === 'same'}· The same version as this one{:else if standing === 'older'}· Older than this one: you can still use it to go back{:else}· Its version can't be compared with this one{/if}</span>
              <span class="fp">Fingerprint {next.fp.slice(0, 4)}…{next.fp.slice(-4)}: compare it with the Download page's.</span>
            {:else}
              <span class="muted">Drop the downloaded {APP_SLUG}-sealed-….html here</span>
            {/if}
            <button class="outline small" onclick={choose}>Choose…</button>
          </div>
        </div>
      </section>

      <section class="step">
        <span class="n">3</span>
        <div>
          {#if kept}
            <p><b>Put it in place of this one.</b> Chrome asks once whether the app may change its own file: click Allow.</p>
          {:else}
            <p><b>Put it in place of this one.</b> Windows' Save window opens: go to this app's folder, click Save, then Yes to replace it.</p>
          {/if}
          <div class="row">
            <button class="primary small" disabled={!next || busy} onclick={place}>{busy ? 'Putting it in place…' : 'Put it in place of this one…'}</button>
            <button class="outline small" disabled={busy} onclick={onClose}>Cancel</button>
          </div>
          {#if problem}<Notice --notice-margin="8px 0 0">{problem}</Notice>{/if}
          <p class="help">This app's file: <span class="path" data-hide>{ownPath}</span>. The app checks the file you pick is the one open now before it writes, then reloads this tab.</p>
          {#if !kept}<p class="help">Next time the app remembers its own file, so this step is one Allow in Chrome, with no Save window.</p>{/if}
        </div>
      </section>
    </div>
</Window>

<style>
  .body { padding: 12px 20px 16px; font-size: var(--text-l); line-height: 1.5; }
  .this { margin: 0 0 4px; color: var(--muted); }
  .step { display: grid; grid-template-columns: 28px minmax(0, 1fr); gap: 12px; padding: 14px 0; border-top: 1px solid var(--tray); }
  .step:first-of-type { border-top: 0; }
  .step p { margin: 2px 0 8px; }
  .n { display: grid; place-items: center; width: 28px; height: 28px; border: 1.5px solid var(--line-strong); border-radius: var(--round);
    color: var(--muted); font-weight: 600; }
  .done .n { border-color: var(--added); background: var(--added); color: var(--white); }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  code { padding: 5px 8px; border: 1px solid var(--line); border-radius: var(--radius-m); background: var(--surface-sunken); font-size: var(--text-m); overflow-wrap: anywhere; }
  .outline { background: var(--white); }
  .drop { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 12px; border: 1.5px dashed var(--line-strong);
    border-radius: var(--radius-l); }
  .drop.over { border-color: var(--accent); background: var(--accent-tint); }
  .drop.ok { border-color: var(--added); background: var(--added-bg); }
  .drop span { color: var(--ink-2); }
  .drop .muted { color: var(--muted); }
  .fp { font-size: var(--text-s); }
  .help { margin: 6px 0 0; font-size: var(--text-s); color: var(--muted); }
  .path { overflow-wrap: anywhere; }
</style>
