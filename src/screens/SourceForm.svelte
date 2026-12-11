<script lang="ts">
  import { glide } from '../lib/glide';
  import type { Source } from '../lib/cite';
  import { saveSource } from '../lib/sources.svelte';

  // A new source (AP-8, board 2): saved to the wiki's sources for every script, then cited. The excerpt is the words
  // that back the claim, or a picture of them (picked, or pasted from a screenshot).
  let { root, title = '', onSaved, onCancel }: { root: FileSystemDirectoryHandle; title?: string; onSaved: (s: Source) => void; onCancel: () => void } = $props();

  const s = $state<Source>({ key: '', title: (() => title)(), author: '', publisher: '', link: '', date: '', excerpt: '', picture: '', note: '', body: '' });
  let picture = $state<File | null>(null);
  let problem = $state('');
  let saving = $state(false);
  let first = $state<HTMLInputElement>();
  $effect(() => first?.focus());

  async function save(e: Event) {
    e.preventDefault();
    if (!s.title.trim()) return void (problem = 'A source needs a title.');
    if (s.link.trim() && !/^https?:\/\//i.test(s.link.trim())) return void (problem = 'The link should start with https://');
    saving = true;
    try {
      onSaved(await saveSource(root, { ...s, title: s.title.trim(), link: s.link.trim() }, picture ?? undefined));
    } catch (err) {
      problem = `Couldn't save the source: ${(err as Error).message}`;
      saving = false;
    }
  }

  function paste(e: ClipboardEvent) {
    const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
    if (file) (e.preventDefault(), (picture = file));
  }
  function key(e: KeyboardEvent) {
    if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), onCancel());
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (Esc and a pasted picture anywhere in the form) -->
<form class="form" novalidate onsubmit={save} onkeydown={key} onpaste={paste} aria-label="New source">
  <div class="head"><strong>New source</strong><span class="help">Saved to the wiki's Sources, for every script</span></div>
  <label>Title<input bind:this={first} bind:value={s.title} /></label>
  <div class="two">
    <label>Author<input bind:value={s.author} placeholder="Person or people" /></label>
    <label>Publisher<input bind:value={s.publisher} /></label>
  </div>
  <div class="two wide">
    <label>Link<input bind:value={s.link} placeholder="https://" /></label>
    <label>Date<input bind:value={s.date} placeholder="2023" /></label>
  </div>
  <label>Excerpt (the words that back the claim)<textarea {@attach glide} rows="3" bind:value={s.excerpt}></textarea></label>
  <label class="drop">
    <input type="file" accept="image/*" onchange={(e) => (picture = e.currentTarget.files?.[0] ?? null)} />
    {#if picture}<span data-hide>{picture.name || 'Pasted picture'}</span>{:else}Or an excerpt as a picture: pick one, or paste a screenshot{/if}
  </label>
  <label>Note (optional: a page, a timecode, why it's trusted)<input bind:value={s.note} /></label>
  {#if problem}<p class="problem" role="alert">{problem}</p>{/if}
  <div class="acts">
    <button type="button" class="link" onclick={onCancel}>Cancel</button>
    <button type="submit" class="save" disabled={saving}>Save and cite</button>
  </div>
</form>

<style>
  .form { display: flex; flex-direction: column; gap: 10px; }
  .head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
  .help { font-size: var(--text-s); color: var(--muted); }
  label { display: flex; flex-direction: column; gap: 4px; font-size: var(--text-s); color: var(--muted); }
  input, textarea { box-sizing: border-box; width: 100%; padding: 7px 9px; border: 1px solid var(--line-strong); border-radius: var(--radius-l);
    font: inherit; font-size: var(--text-l); color: var(--ink); }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .two.wide { grid-template-columns: 2fr 1fr; }
  .drop { flex-direction: row; align-items: center; padding: 8px 10px; border: 1px dashed var(--line-strong); border-radius: var(--radius-l); cursor: pointer; }
  .drop input { width: auto; max-width: 110px; padding: 0; border: 0; font-size: var(--text-s); }
  .problem { margin: 0; color: var(--danger); font-size: var(--text-m); }
  .acts { display: flex; justify-content: flex-end; gap: 8px; }
  .link { min-height: 40px; padding: 0 12px; border: 0; background: none; color: var(--muted); font: inherit; }
  .save { min-height: 40px; padding: 0 16px; border: 0; border-radius: var(--radius-l); background: var(--accent); color: var(--white); font: inherit; font-weight: 500; }
</style>
