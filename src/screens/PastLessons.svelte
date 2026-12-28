<script lang="ts">
  // The pre-screen's matches in Write's Comments tab (WL-2a, Kiva's pick 2026-12-25: one folded line under the
  // comments): rows whose words match a past lesson or an accepted suggestion. See PastLessons.md.
  import IcBookmark from '@lucide/svelte/icons/bookmark';
  import IcChevronDown from '@lucide/svelte/icons/chevron-down';
  import IcChevronRight from '@lucide/svelte/icons/chevron-right';
  import Icon from './Icon.svelte';
  import Notice from './Notice.svelte';
  import { acts } from '../lib/acts';
  import { grow } from '../lib/slide';
  import { undo } from '../lib/undo.svelte';
  import { openInWiki, wikiNav } from '../lib/wikinav.svelte';
  import IcSparkles from '@lucide/svelte/icons/sparkles';
  import { cardOf, noteMarks } from '../lib/notemarks.svelte';
  import type { Flag, PastLessons } from '../lib/pastlessons.svelte';
  import type { Match } from '../lib/prescreen';

  let { past, numbers, me, onShow }: { past: PastLessons; numbers: Map<string, number>; me: string; onShow: (row: string) => void } = $props();
  let open = $state(false);
  let picked = $state(''); // the card clicked: its words are marked stronger in the rows (WL-2e)
  let failed = $state<'' | 'aside' | 'discard'>('');
  const list = $derived(past.found.filter((m) => numbers.has(m.row)));
  // What an assistant flagged (WL-2f), in the rows' order: the same cards, never comments (Kiva's pick 2026-12-28).
  const flags = $derived(past.flags.filter((f) => numbers.has(f.row)).sort((a, b) => numbers.get(a.row)! - numbers.get(b.row)!));

  // While the list is open, the words its cards are about are marked in Write's rows (Kiva's picks 2026-12-28).
  $effect(() => (open ? noteMarks.show(list, flags, picked) : noteMarks.show([], [], '')));
  $effect(() => () => noteMarks.show([], [], ''));
  const pick = (m: Match | Flag) => ((picked = cardOf(m)), onShow(m.row));

  const openable = (m: Match) => !!m.past.path && wikiNav.here;
  const lessonOf = (f: Flag) => !!f.path && wikiNav.here;
  async function hide(m: Match | Flag) {
    failed = '';
    const back = await past.hide(m, me);
    if (!back) return void (failed = 'aside');
    undo.offer({ what: `Set aside for row ${numbers.get(m.row)}. Undo brings it back.`, back });
  }
  // Every note of the pasted answer at once (WL-4), so an updated one can be pasted later; the app's matches stay.
  let discarding = $state(false);
  async function discard() {
    failed = '';
    discarding = true;
    const n = flags.length;
    const back = await past.discard(me);
    discarding = false;
    if (!back) return void (failed = 'discard');
    undo.offer({ what: n === 1 ? "The assistant's note discarded." : `The assistant's ${n} notes discarded.`, back });
  }
  const cardActs = (m: Match) => () => [
    openable(m) && { name: 'Open the lesson', run: () => openInWiki(`wiki/${m.past.path}`) },
    { name: "Doesn't apply", run: () => void hide(m) },
  ];
  const flagActs = (f: Flag) => () => [
    lessonOf(f) && { name: f.page ? 'Open the page' : 'Open the lesson', run: () => openInWiki(`wiki/${f.path}`) },
    { name: "Doesn't apply", run: () => void hide(f) },
  ];
</script>

{#if list.length + flags.length}
  <button class="link" aria-expanded={open} onclick={() => (open = !open)}>
    <Icon of={open ? IcChevronDown : IcChevronRight} /> Past lessons · {list.length + flags.length} may apply
  </button>
  {#if open}
    <div class="group" in:grow>
      <p class="quiet help">Rows that share words with a saved lesson or a suggestion accepted before{#if flags.length}, and what an assistant flagged{/if}. A first pass, so some won't fit.</p>
      {#if flags.length}<button class="link" disabled={discarding} onclick={() => void discard()}>Discard assistant's notes</button>{/if}
      {#if failed}<Notice small>Couldn't {failed === 'aside' ? 'set it aside' : 'discard the notes'}. The folder may be busy: try again.</Notice>{/if}
      {#each list as m (`${m.past.id} ${m.row}`)}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
        <article class="past" class:picked={cardOf(m) === picked} aria-label="Past lesson for row {numbers.get(m.row)}" onclick={() => pick(m)} {@attach acts(cardActs(m))}>
          <p class="where">row {numbers.get(m.row)}</p>
          <p class="title"><span class="mark"><Icon of={IcBookmark} /></span><span data-hide>{m.past.title}</span></p>
          <p class="quiet">Matched on “{#each m.on as word, i (word)}{#if i}{' … '}{/if}<span class="words" data-hide>{word}</span>{/each}”{#if m.past.script}{' · from '}<span data-hide>{m.past.script}</span>{#if m.past.n}, row {m.past.n}{/if}{/if}</p>
          <div class="acts">
            {#if openable(m)}<button class="outline small" onclick={(e) => (e.stopPropagation(), openInWiki(`wiki/${m.past.path}`))}>Open lesson</button>{/if}
            <button class="link" onclick={(e) => (e.stopPropagation(), void hide(m))}>Doesn't apply</button>
          </div>
        </article>
      {/each}
      {#each flags as f (f.id)}
        <!-- The assistant's words are drawn as plain text: never as markup, a link or a button that changes the script. -->
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
        <article class="past" class:picked={cardOf(f) === picked} aria-label="Assistant's note for row {numbers.get(f.row)}" onclick={() => pick(f)} {@attach acts(flagActs(f))}>
          <p class="where">row {numbers.get(f.row)} · from the assistant</p>
          <p class="title"><span class="mark"><Icon of={IcSparkles} /></span><span data-hide>{f.note}</span></p>
          {#if f.swap}<p class="swap">Suggests “<span data-hide>{f.swap}</span>”</p>{/if}
          <p class="quiet">{#if f.words}On “<span class="words" data-hide>{f.words}</span>”{:else}On the whole row{/if}{' · '}{#if f.lesson}lesson{#if f.page}{' from '}<span data-hide>{f.page}</span>{/if}{': '}<span data-hide>{f.lesson}</span>{:else}screening editor{/if}</p>
          <div class="acts">
            {#if lessonOf(f)}<button class="outline small" onclick={(e) => (e.stopPropagation(), openInWiki(`wiki/${f.path}`))}>{f.page ? 'Open page' : 'Open lesson'}</button>{/if}
            <button class="link" onclick={(e) => (e.stopPropagation(), void hide(f))}>Doesn't apply</button>
          </div>
        </article>
      {/each}
    </div>
  {/if}
{/if}

<style>
  .group { display: flex; flex-direction: column; gap: 10px; }
  .link { align-self: flex-start; }
  .quiet { margin: 0; font-size: var(--text-s); color: var(--muted); overflow-wrap: anywhere; }
  .past { display: flex; flex-direction: column; gap: 4px; padding: 12px 14px; border: 1px dashed var(--line-strong); border-radius: var(--radius-l); cursor: pointer; }
  .past.picked { box-shadow: 0 0 0 2px var(--accent-line); }
  .words { background: var(--accent-tint); color: var(--ink); text-decoration: underline dashed 2px var(--accent); }
  .picked .words { background: var(--accent-tint-strong); }
  .swap { margin: 0; overflow-wrap: anywhere; }
  .where { margin: 0; font-size: var(--text-s); color: var(--muted); }
  .title { display: flex; gap: 6px; margin: 0; font-weight: 600; overflow-wrap: anywhere; }
  .mark { flex: none; color: var(--accent); }
  .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin-top: 4px; }
</style>
