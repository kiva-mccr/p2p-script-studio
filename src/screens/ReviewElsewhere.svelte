<script lang="ts">
  // Review, when another branch is the one out for review (HI-4d). See ReviewElsewhere.md.
  import { WORKING, type Reviewed } from '../lib/branches';

  let { out, here, onGo }: {
    out: Reviewed; // the branch out for review
    here: string; // the name of the branch open here; '' is script.md
    onGo: () => void; // go into that branch, on Review
  } = $props();
  const own = (name: string) => (name === WORKING ? undefined : '');
</script>

<div class="elsewhere" role="status">
  <p>
    <b>{#if out.version}{out.version} was sent{:else}It was sent for review{/if} from <span data-hide={own(out.name)}>{out.name}</span>.</b>
    You are in {#if here}<span data-hide>{here}</span>{:else}the working line{/if}, which is not in review.
  </p>
  <button class="primary" onclick={onGo}><span>Review <span data-hide={own(out.name)}>{out.name}</span></span></button>
</div>

<style>
  .elsewhere { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; margin: 0 0 16px; padding: 8px 8px 8px 14px; border-radius: var(--radius-l); background: color-mix(in srgb, var(--accent) 8%, var(--ground)); font-size: var(--text-l); }
  p { flex: 1 1 320px; margin: 0; line-height: 1.5; }
  b { font-weight: 600; }
  button { min-height: 44px; padding: 0 16px; font-size: var(--text-l); font-weight: 600; }
</style>
