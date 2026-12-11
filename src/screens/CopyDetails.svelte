<script lang="ts">
  import CopyIcon from './CopyIcon.svelte';
  import { hasProblem, problemDetails } from '../lib/problems';

  // The small copy icon after an error message (AP-41). Shows only for messages given to `problem()`.
  let { message }: { message: string } = $props();

  let copied = $state<'' | 'copied' | 'failed'>('');
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function copy() {
    const text = problemDetails(message, { page: location.hash, version: __VERSION__, ua: navigator.userAgent });
    try {
      await navigator.clipboard.writeText(text);
      copied = 'copied';
    } catch {
      copied = 'failed';
    }
    clearTimeout(timer);
    timer = setTimeout(() => (copied = ''), 1500);
  }
</script>

{#if message && hasProblem(message)}
  <button type="button" class="copy-details" onclick={copy} aria-label="Copy details" title={copied === 'failed' ? "Couldn't copy" : copied === 'copied' ? 'Copied' : 'Copy details'}>
    <CopyIcon done={copied === 'copied'} />
  </button>
  {#if copied === 'failed'}<span class="copy-failed" role="status">Couldn't copy</span>{/if}
{/if}

<style>
  .copy-details {
    display: inline-flex; align-items: center; justify-content: center; vertical-align: middle;
    width: 28px; height: 28px; margin-left: 4px; padding: 0; border: 0; border-radius: var(--radius-m);
    background: none; color: inherit; opacity: 0.55; cursor: pointer; flex: none;
  }
  .copy-details:hover, .copy-details:focus-visible { opacity: 1; }
  .copy-failed { font-size: var(--text-s); opacity: 0.8; }
</style>
