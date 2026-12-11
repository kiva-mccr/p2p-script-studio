<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte';
  import type { EditorView } from '@codemirror/view';
  import type { FileView, LiveOptions } from '../lib/livemd';

  // Live Markdown in one box (LM-1, lib/livemd.ts): formatted as it is typed, the marks showing only on the caret's
  // lines. `value` is the text, kept both ways: typing changes it, and a new value from outside (someone else's save)
  // goes into the box. CodeMirror is fetched the first time a box shows (about 90 KB gzipped), not with the app.
  let { value = $bindable(''), label, placeholder, readonly = false, file, onPage, title, oninput, onfocus, onescape, autofocus = false, box = $bindable() }: {
    value?: string; label: string; placeholder?: string; readonly?: boolean; file?: FileView;
    onPage?: LiveOptions['onPage']; title?: string; oninput?: () => void; onfocus?: () => void; onescape?: () => void; autofocus?: boolean;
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
    if (autofocus) view.focus();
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

<div class="md" bind:this={host}></div>

<style>
  .md { border: 1px solid var(--line-strong); border-radius: 8px; padding: 4px 10px; background: var(--ground); }
  .md:focus-within { border-color: var(--accent); }
</style>
