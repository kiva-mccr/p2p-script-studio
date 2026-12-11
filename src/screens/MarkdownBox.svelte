<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte';
  import type { EditorView } from '@codemirror/view';
  import type { FileView, LiveOptions } from '../lib/livemd';

  // Live Markdown in one box (LM-1, lib/livemd.ts): formatted as it is typed, the marks showing only on the caret's
  // lines. `value` is the text, kept both ways: typing changes it, and a new value from outside (someone else's save)
  // goes into the box. CodeMirror is fetched the first time a box shows (about 90 KB gzipped), not with the app.
  let { value = $bindable(''), label, placeholder, readonly = false, file, onPage, title, oninput, onfocus, onescape, autofocus = false, lines = 0, box = $bindable() }: {
    value?: string; label: string; placeholder?: string; readonly?: boolean; file?: FileView;
    onPage?: LiveOptions['onPage']; title?: string; oninput?: () => void; onfocus?: () => void; onescape?: () => void; autofocus?: boolean;
    /** At least this many lines tall, as a textarea's rows (a comment's box). */
    lines?: number;
    /** The editor, for a parent that moves the caret or adds text (the wiki's + Add a file). */
    box?: EditorView;
  } = $props();

  let host: HTMLDivElement;
  let view = $state<EditorView>();
  let gone = false;
  let lib: typeof import('../lib/livemd') | undefined;

  onMount(async () => {
    lib = await import('../lib/livemd');
    if (gone) return;
    view = box = lib.liveBox(host, value, {
      label, placeholder, readonly, file, title,
      onPage: (p, h) => onPage?.(p, h),
      onEscape: onescape ? () => onescape?.() : undefined,
      onFocus: () => onfocus?.(),
      onChange: (t) => {
        value = t;
        oninput?.();
      },
    });
    // The caret at the end: after what was typed while CodeMirror was fetched (a comment's first letters, RV-31).
    if (autofocus) view.dispatch({ selection: { anchor: view.state.doc.length } }), view.focus();
  });
  onDestroy(() => ((gone = true), view?.destroy()));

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

<div class="md" bind:this={host} style:--lines={lines || null}></div>

<style>
  /* Its full height from the start, before CodeMirror is fetched, so nothing grows a moment after it shows. */
  .md { box-sizing: border-box; min-height: calc(var(--lines, 1) * 1.6em + 22px); border: 1px solid var(--line-strong); border-radius: var(--radius-l);
    padding: 4px 10px; background: var(--ground); font-size: var(--text-l); }
  .md:focus-within { border-color: var(--accent); }
  .md :global(.cm-content) { min-height: calc(var(--lines, 1) * 1.6em + 12px); }
</style>
