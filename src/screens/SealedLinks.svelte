<script lang="ts">
  import Notice from './Notice.svelte';
  // The sealed app (SE-10) opens no website: a click on a link to one (a script's link, a file's link) copies the
  // address instead, with a note, so it can be pasted into a browser on purpose. Mounted by App in the sealed app only.
  let note = $state('');
  let timer: ReturnType<typeof setTimeout> | undefined;

  function onClick(e: MouseEvent) {
    const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    const to = a && new URL(a.href, location.href);
    // The app's own links (#/a script) stay in the page, wherever the file is opened from.
    if (!to || !/^https?:$/.test(to.protocol) || (to.origin === location.origin && to.pathname === location.pathname)) return;
    e.preventDefault();
    navigator.clipboard.writeText(a.href).then(
      () => (note = `Link copied: ${a.href}. The sealed app doesn't open websites; paste it into a browser if you want it.`),
      () => (note = `The sealed app doesn't open websites. The link is ${a.href}`),
    );
    clearTimeout(timer);
    timer = setTimeout(() => (note = ''), 6000);
  }
</script>

<svelte:document onclickcapture={onClick} onauxclickcapture={onClick} />

{#if note}<div class="note"><Notice kind="note" lifted>{note}</Notice></div>{/if}

<style>
  .note { position: fixed; z-index: var(--z-tour); left: 50%; bottom: 24px; transform: translateX(-50%); width: min(640px, calc(100% - 32px)); }
</style>
