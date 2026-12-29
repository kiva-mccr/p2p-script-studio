<script lang="ts">
  // The pre-screen's matches in Write's Comments tab (WL-2a, Kiva's pick 2026-12-25: one folded line under the
  // comments): rows whose words match a past lesson or an accepted suggestion. See PastLessons.md.
  import IcBookmark from '@lucide/svelte/icons/bookmark';
  import IcCheck from '@lucide/svelte/icons/check';
  import IcChevronDown from '@lucide/svelte/icons/chevron-down';
  import IcChevronRight from '@lucide/svelte/icons/chevron-right';
  import Icon from './Icon.svelte';
  import LessonMark from './LessonMark.svelte';
  import LessonWhy from './LessonWhy.svelte';
  import Notice from './Notice.svelte';
  import { acts } from '../lib/acts';
  import { grow } from '../lib/slide';
  import { undo } from '../lib/undo.svelte';
  import { parseRoute } from '../lib/route';
  import { openInWiki, wikiNav } from '../lib/wikinav.svelte';
  import IcSparkles from '@lucide/svelte/icons/sparkles';
  import { cardOf, noteMarks } from '../lib/notemarks.svelte';
  import { askLesson, type LessonKit } from '../lib/lessons.svelte';
  import type { Flag, Judged } from '../lib/notelearn';
  import type { PastLessons } from '../lib/pastlessons.svelte';
  import type { Hide } from '../lib/prescreenhides';
  import type { Match } from '../lib/prescreen';

  let { past, numbers, me, onShow, lesson }: { past: PastLessons; numbers: Map<string, number>; me: string; onShow: (row: string) => void; lesson: (f: Judged) => LessonKit } = $props();
  let open = $state(false);
  let picked = $state(''); // the card clicked: its words are marked stronger in the rows (WL-2e)
  let failed = $state(''); // what couldn't be done, in words
  let showResolved = $state(false);
  // The card just answered, while its line for why is open (WL-7). The answer is kept at once; a set-aside card stays
  // in the list until the line is done with. `at`: its place among the cards of its kind.
  let asking = $state.raw<{ card: Match | Judged; applies: boolean; at: number; n?: number; said: Hide; dir: FileSystemDirectoryHandle; script: string; back: () => Promise<void> } | null>(null);
  let why = $state('');
  const askedNow = (m: Match | Flag) => !!asking && cardOf(asking.card) === cardOf(m);
  const withAsked = <T extends Match | Judged>(all: T[], kind: (m: Match | Judged) => boolean): T[] =>
    asking && !asking.applies && numbers.has(asking.card.row) && kind(asking.card) && !all.some(askedNow) ? all.toSpliced(asking.at, 0, asking.card as T) : all;
  const isMatch = (m: Match | Judged) => 'past' in m;
  const list = $derived(withAsked(past.found.filter((m) => numbers.has(m.row)), isMatch));
  // What an assistant flagged (WL-2f), in the rows' order: the same cards, never comments (Kiva's pick 2026-12-28).
  const inOrder = (all: Judged[]) => all.filter((f) => numbers.has(f.row)).sort((a, b) => numbers.get(a.row)! - numbers.get(b.row)!);
  const flags = $derived(withAsked(inOrder(past.flags), (m) => !isMatch(m)));
  const resolved = $derived(inOrder(past.resolved)); // done with, still to save as a lesson or open again (WL-5)

  // While the list is open, the words its cards are about are marked in Write's rows (Kiva's picks 2026-12-28).
  $effect(() => (open ? noteMarks.show(list, flags, picked) : noteMarks.show([], [], '')));
  $effect(() => () => noteMarks.show([], [], ''));
  const pick = (m: Match | Flag) => ((picked = cardOf(m)), onShow(m.row));

  const openable = (m: Match) => !!m.past.path && wikiNav.here;
  const lessonOf = (f: Flag) => !!f.path && wikiNav.here;
  // One at a time: a second answer, or an Undo, waits for the write before it, or it would miss that file.
  let last: Promise<void> = Promise.resolve();
  const inTurn = (run: () => Promise<void>) => (last = last.then(run, run));
  const script = () => parseRoute(location.hash).join('/');
  /** Applies, or Doesn't apply: kept at once, then the card asks why. */
  const say = (m: Match | Judged, applies: boolean) => inTurn(async () => {
    await finish();
    failed = '';
    const at = (isMatch(m) ? list : flags).findIndex((c) => cardOf(c) === cardOf(m));
    const back = await past.hide(m, me, applies ? 'applies' : undefined);
    const said = past.decided(m);
    if (!back || !said) return void (failed = applies ? 'keep that it applies' : 'set it aside');
    why = '';
    asking = { card: m, applies, at: Math.max(at, 0), n: numbers.get(m.row), said, dir: past.where().dir, script: script(), back: () => inTurn(back) };
  });
  /** Done with the line: what was typed is kept, and a set-aside card goes. Also when the list folds, another card is
   *  answered or the panel closes. `stay`: a reason that couldn't be kept leaves the line open, to try again. */
  async function finish(stay = false) {
    if (!asking) return;
    const { card, applies, n, said, dir, script: from, back } = asking;
    failed = '';
    if (why.trim() && !(await past.explain(dir, card, said, why.trim(), me))) {
      failed = 'keep the reason';
      if (stay) return;
    }
    asking = null;
    // Offered after the write, or Undo would miss it; on another tab of the script too, never on another script.
    if (!applies && script() === from) undo.offer({ what: `Set aside for row ${n}. Undo brings it back.`, back });
  }
  const done = (stay = false) => inTurn(() => finish(stay));
  const unsay = (m: Match | Judged, applies: boolean) => inTurn(async () => {
    failed = (await past.unsay(m, applies ? 'applies' : undefined)) ? '' : 'take it back';
    if (!failed) asking = null;
  });
  $effect(() => () => void done());
  async function resolve(f: Judged) {
    failed = '';
    const back = await past.resolve(f, me);
    if (!back) return void (failed = 'resolve it');
    undo.offer({ what: `Row ${numbers.get(f.row)}'s note resolved.`, back });
  }
  async function reopen(f: Judged) {
    failed = (await past.reopen(f)) ? '' : 'reopen it';
  }
  // Every note of the pasted answer at once (WL-4), so an updated one can be pasted later; the app's matches stay.
  let discarding = $state(false);
  async function discard() {
    await done();
    failed = '';
    discarding = true;
    const n = flags.length + resolved.length;
    const back = await past.discard(me);
    discarding = false;
    if (!back) return void (failed = 'discard the notes');
    undo.offer({ what: n === 1 ? "The assistant's note discarded." : `The assistant's ${n} notes discarded.`, back });
  }
  const cardActs = (m: Match) => () => [
    openable(m) && { name: 'Open the lesson', run: () => openInWiki(`wiki/${m.past.path}`) },
    ...sayActs(m, past.applied(m)),
  ];
  const sayActs = (m: Match | Judged, applied?: Hide) =>
    askedNow(m) ? [] : applied ? [{ name: "Undo “Applies”", run: () => void unsay(m, true) }] : [{ name: 'Applies', run: () => void say(m, true) }, { name: "Doesn't apply", run: () => void say(m, false) }];
  // A note that goes by a saved lesson or a page's rule has that to open; any other can be saved as one, as a comment can.
  const kitOf = (f: Judged) => (f.path ? null : lesson(f));
  const canReopen = (f: Judged) => !f.gone; // with its words edited away there is nothing to open again
  const flagActs = (f: Judged) => () => [
    lessonOf(f) && { name: f.page ? 'Open the page' : 'Open the lesson', run: () => openInWiki(`wiki/${f.path}`) },
    !f.how && !!f.applied && !askedNow(f) && { name: 'Resolve', run: () => void resolve(f) },
    ...(f.how ? [] : sayActs(f, f.applied)),
    !!f.how && canReopen(f) && { name: 'Reopen', run: () => void reopen(f) },
    ...lessonActs(f),
  ];
  function lessonActs(f: Judged) {
    const kit = kitOf(f);
    if (!kit) return [];
    return [!kit.saved && { name: 'Save as a lesson', run: () => askLesson(kit, f.id) }, !!kit.saved && !!kit.open && { name: 'Open the lesson', run: () => kit.open?.() }];
  }
</script>

{#if list.length + flags.length + resolved.length}
  <button class="link" aria-expanded={open} onclick={() => (void done(), (open = !open))}>
    <Icon of={open ? IcChevronDown : IcChevronRight} /> Past lessons · {list.length + flags.length ? `${list.length + flags.length} may apply` : `${resolved.length} resolved`}
  </button>
  {#if open}
    <div class="group" in:grow>
      <p class="quiet help">Rows that share words with a saved lesson or a suggestion accepted before{#if flags.length + resolved.length}, and what an assistant flagged{/if}. A first pass, so some won't fit.</p>
      {#if flags.length + resolved.length}<button class="link" disabled={discarding} onclick={() => void discard()}>Discard assistant's notes</button>{/if}
      {#if failed}<Notice small>Couldn't {failed}. The folder may be busy: try again.</Notice>{/if}
      {#each list as m (`${m.past.id} ${m.row}`)}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
        <article class="past" class:picked={cardOf(m) === picked} aria-label="Past lesson for row {numbers.get(m.row)}" onclick={() => pick(m)} {@attach acts(cardActs(m))}>
          <p class="where">row {numbers.get(m.row)}</p>
          <p class="title"><span class="mark"><Icon of={IcBookmark} /></span><span data-hide>{m.past.title}</span></p>
          <p class="quiet">Matched on “{#each m.on as word, i (word)}{#if i}{' … '}{/if}<span class="words" data-hide>{word}</span>{/each}”{#if m.past.script}{' · from '}<span data-hide>{m.past.script}</span>{#if m.past.n}, row {m.past.n}{/if}{/if}</p>
          {@render said(past.applied(m), askedNow(m))}
          <div class="acts">
            {#if openable(m)}<button class="outline small" onclick={(e) => (e.stopPropagation(), openInWiki(`wiki/${m.past.path}`))}>Open lesson</button>{/if}
            {@render answers(m, past.applied(m))}
          </div>
          {@render ask(m)}
        </article>
      {/each}
      {#each flags as f (f.id)}{@render note(f)}{/each}
      {#if resolved.length}
        <button class="link" aria-expanded={showResolved} onclick={() => (showResolved = !showResolved)}>
          <Icon of={showResolved ? IcChevronDown : IcChevronRight} /> Resolved · {resolved.length}
        </button>
        {#if showResolved}<div class="group" in:grow>{#each resolved as f (f.id)}{@render note(f)}{/each}</div>{/if}
      {/if}
    </div>
  {/if}
{/if}

<!-- The assistant's words are drawn as plain text: never as markup, a link or a button that changes the script. -->
{#snippet note(f: Judged)}
  {@const kit = kitOf(f)}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <article class="past" class:done={!!f.how} class:picked={cardOf(f) === picked} aria-label="Assistant's note for row {numbers.get(f.row)}" onclick={() => pick(f)} {@attach acts(flagActs(f))}>
    <div class="where"><span>row {numbers.get(f.row)} · from the assistant</span>{#if kit}<span class="corner"><LessonMark {kit} id={f.id} /></span>{/if}</div>
    <p class="title"><span class="mark"><Icon of={IcSparkles} /></span><span data-hide>{f.note}</span></p>
    {#if f.swap}<p class="swap">Suggests “<span data-hide>{f.swap}</span>”</p>{/if}
    <p class="quiet">{#if f.words}On “<span class="words" data-hide>{f.words}</span>”{:else}On the whole row{/if}{' · '}{#if f.lesson}lesson{#if f.page}{' from '}<span data-hide>{f.page}</span>{/if}{': '}<span data-hide>{f.lesson}</span>{:else}screening editor{/if}</p>
    {#if f.how}<p class="quiet">{#if f.how === 'used'}Resolved: its suggestion was used{:else if f.end}Resolved by <span data-hide>{f.end.who}</span>{:else}Resolved when its words changed{/if}</p>{/if}
    {@render said(f.applied, askedNow(f))}
    <div class="acts">
      {#if lessonOf(f)}<button class="outline small" onclick={(e) => (e.stopPropagation(), openInWiki(`wiki/${f.path}`))}>{f.page ? 'Open page' : 'Open lesson'}</button>{/if}
      {#if !f.how}
        {#if f.applied && !askedNow(f)}<button class="link" onclick={(e) => (e.stopPropagation(), void resolve(f))}>Resolve</button>{/if}
        {@render answers(f, f.applied)}
      {:else if canReopen(f)}<button class="link" onclick={(e) => (e.stopPropagation(), void reopen(f))}>Reopen</button>{/if}
    </div>
    {@render ask(f)}
  </article>
{/snippet}

<!-- Whether the lesson applies, and why (WL-7, Kiva's picks 2026-12-29). -->
{#snippet said(applied: Hide | undefined, hidden: boolean)}
  {#if applied && !hidden}<p class="said"><span class="yes"><Icon of={IcCheck} /> Applies</span>{#if applied.why}: <span data-hide>{applied.why}</span>{/if}</p>{/if}
{/snippet}
{#snippet answers(m: Match | Judged, applied: Hide | undefined)}
  {#if askedNow(m)}<!-- its line for why is open below -->
  {:else if applied}<button class="link" onclick={(e) => (e.stopPropagation(), void unsay(m, true))}>Undo</button>
  {:else}
    <button class="link" onclick={(e) => (e.stopPropagation(), void say(m, true))}>Applies</button>
    <button class="link" onclick={(e) => (e.stopPropagation(), void say(m, false))}>Doesn't apply</button>
  {/if}
{/snippet}
{#snippet ask(m: Match | Judged)}
  {#if asking && askedNow(m)}<LessonWhy applies={asking.applies} bind:why onDone={() => void done(true)} onUndo={() => void unsay(m, asking!.applies)} />{/if}
{/snippet}

<style>
  .group { display: flex; flex-direction: column; gap: 10px; }
  .link { align-self: flex-start; }
  .quiet { margin: 0; font-size: var(--text-s); color: var(--muted); overflow-wrap: anywhere; }
  .past { display: flex; flex-direction: column; gap: 4px; padding: 12px 14px; border: 1px dashed var(--line-strong); border-radius: var(--radius-l); cursor: pointer; }
  .past.picked { box-shadow: 0 0 0 2px var(--accent-line); }
  .words { background: var(--accent-tint); color: var(--ink); text-decoration: underline dashed 2px var(--accent); }
  .picked .words { background: var(--accent-tint-strong); }
  .said { margin: 0; overflow-wrap: anywhere; }
  .yes { color: var(--accent); font-weight: 600; }
  .swap { margin: 0; overflow-wrap: anywhere; }
  .past.done { background: var(--surface); }
  .where { display: flex; justify-content: space-between; align-items: center; margin: 0; font-size: var(--text-s); color: var(--muted); }
  .corner { margin-right: 28px; } /* the ⋯ helper sits in the card's corner */
  .title { display: flex; gap: 6px; margin: 0; font-weight: 600; overflow-wrap: anywhere; }
  .mark { flex: none; color: var(--accent); }
  .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin-top: 4px; }
</style>
