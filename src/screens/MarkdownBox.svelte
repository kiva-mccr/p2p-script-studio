<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte';
  import type { EditorView } from '@codemirror/view';
  import type { FileView, LiveOptions } from '../lib/livemd';
  import type { Miss, Picked } from '../lib/spell';
  import { spell } from '../lib/spell.svelte';
  import type { Act } from '../lib/acts';
  import SpellMenu from './SpellMenu.svelte';
  import Notice from './Notice.svelte';

  // Live Markdown in one box (LM-1, lib/livemd.ts): formatted as it is typed, the marks showing only on the caret's
  // lines. `value` is the text, kept both ways: typing changes it, and a new value from outside (someone else's save)
  // goes into the box. CodeMirror is fetched the first time a box shows (about 90 KB gzipped), not with the app.
  let { value = $bindable(''), label, placeholder, readonly = false, file, onPage, title, oninput, onfocus, onescape, autofocus = false, lines = 0, box = $bindable(), scriptWords = true, onpaste, tables = false }: {
    value?: string; label: string; placeholder?: string; readonly?: boolean; file?: FileView;
    /** The spell check's card offers Add to the script's words (SP-1b); not in the wiki, which is the whole team's. */
    scriptWords?: boolean;
    onPage?: LiveOptions['onPage']; title?: string; oninput?: () => void; onfocus?: () => void; onescape?: () => void; autofocus?: boolean;
    /** At least this many lines tall, as a textarea's rows (a comment's box). */
    lines?: number;
    /** The editor, for a parent that moves the caret or adds text (the wiki's + Add a file). */
    box?: EditorView;
    /** Pasted text put in as something else (lib/livemd.ts `onPaste`; a reply quoting the script, CM-7). */
    onpaste?: (text: string) => string | null;
    /** Tables as a grid you type into (LM-4, lib/livetables.ts): the wiki only; its code comes with the box. */
    tables?: boolean;
  } = $props();

  let host: HTMLDivElement;
  let view = $state<EditorView>();
  let gone = false;
  let lib: typeof import('../lib/livemd') | undefined;

  onMount(async () => {
    const [l, grid] = await Promise.all([import('../lib/livemd'), tables ? import('../lib/livetables') : null]);
    lib = l;
    if (gone) return;
    view = box = lib.liveBox(host, value, {
      label, placeholder, readonly, file, title, tables: grid?.tables,
      onPage: (p, h) => onPage?.(p, h),
      onEscape: onescape ? () => onescape?.() : undefined,
      onPaste: onpaste ? (text) => onpaste(text) : undefined,
      onFocus: () => onfocus?.(),
      onMiss: (miss, at, fix, acts) => ((unsaved = ''), (fixing = { miss, at, fix, acts })),
      onChange: (t) => {
        value = t;
        oninput?.();
      },
    });
    // The caret at the end: after what was typed while CodeMirror was fetched (a comment's first letters, RV-31).
    if (autofocus) view.dispatch({ selection: { anchor: view.state.doc.length } }), view.focus();
  });
  onDestroy(() => ((gone = true), view?.destroy()));

  // Our spell check (SP-1b, lib/spellbox.ts): the card for a clicked word, as in Write's boxes (screens/TextField.md).
  let fixing = $state<{ miss: Miss; at: { x: number; y: number }; fix: (word: string) => void; acts?: Act[] } | null>(null);
  let unsaved = $state(''); // a word Add couldn't write to the shared folder
  async function fixed(picked: Picked) {
    const { miss, fix } = fixing!;
    fixing = null;
    if (!view || !lib) return;
    view.focus();
    if (!picked) return;
    if (picked !== 'ignore' && picked !== 'add') return fix(picked.fix);
    (await import('../lib/spellbox')).forget(view, miss.word);
    if (picked === 'ignore') return spell.ignore(miss.word);
    if (!(await spell.add(miss.word))) unsaved = miss.word;
  }

  // A renamed page: its new first line hides as the old one did.
  let titleNow = untrack(() => title ?? '');
  $effect(() => {
    const t = title ?? '';
    if (view && lib && t !== titleNow) ((titleNow = t), lib.setTitle(view, t));
  });

  $effect(() => {
    const v = value;
    if (view && lib && view.state.doc.toString() !== v) lib.setText(view, v);
  });
</script>

<div class="md" bind:this={host} style:--lines={lines || null} onfocusout={() => (unsaved = '')}></div>
{#if fixing}<SpellMenu miss={fixing.miss} at={fixing.at} canAdd={scriptWords && spell.canAdd} acts={fixing.acts} onDone={fixed} />{/if}
{#if unsaved}<Notice>“<span data-hide>{unsaved}</span>” couldn't be added to the script's words: the shared folder couldn't be written. It is underlined again once you type; try once the folder is back.</Notice>{/if}

<style>
  /* Its full height from the start, before CodeMirror is fetched, so nothing grows a moment after it shows. */
  .md { box-sizing: border-box; min-height: calc(var(--lines, 1) * 1.6em + 22px); border: 1px solid var(--line-strong); border-radius: var(--radius-l);
    padding: 4px 10px; background: var(--ground); font-size: var(--text-l); }
  .md:focus-within { border-color: var(--accent); }
  /* The box's own lines only, not a table cell's small editor inside it (LM-4). */
  .md > :global(.cm-editor > .cm-scroller > .cm-content) { min-height: calc(var(--lines, 1) * 1.6em + 12px); }
</style>
