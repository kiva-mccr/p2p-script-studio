<script lang="ts">
  // One change in "Update the rulebook"'s tick list (WL-9, Kiva's picks and Go 2026-12-30, mock-up
  // https://claude.ai/artifact/DvejxfHPRao7FUPvRjjeg5): its tick, its rule to reword in place, its "Not when" to pick or
  // write, and the comments it comes from under the pointer. See BookChange.md.
  import { tick } from 'svelte';
  import IcPencil from '@lucide/svelte/icons/pencil';
  import Icon from './Icon.svelte';
  import { focusNow } from '../lib/focusnow';
  import { glide } from '../lib/glide';
  import { helpers } from '../lib/helpers.svelte';
  import { ENDED, EXCEPTIONS, type Change, type Ended } from '../lib/rulebook';

  type Words = Pick<Change, 'rule' | 'not'>;
  let { change, first, edited, ticked, excepts, comments, onTick, onEdit, onPutBack }: {
    change: Change; first: Change; edited: boolean; ticked: boolean; excepts: string[]; comments: Ended[];
    onTick: (on: boolean) => void; onEdit: (words: Words) => void; onPutBack: () => void;
  } = $props();

  const OWN = '\n'; // "Write your own…": no exception holds a line break
  let editing = $state<keyof Words | null>(null);
  let words = $state<HTMLElement>();
  let list = $state<HTMLSelectElement>();
  // The assistant's own exception, and one written here, when no list has them.
  const own = $derived([...new Set([first.not, change.not])].filter((n) => n && !EXCEPTIONS.includes(n) && !excepts.includes(n)));

  function open(what: keyof Words) {
    if (what === 'rule') helpers.used('pencils');
    editing = what;
  }
  function keep(what: keyof Words, typed: string) {
    if (editing !== what) return; // already ended (Esc, or Enter before the blur)
    editing = null;
    const text = typed.replace(/\s+/g, ' ').trim();
    if (text !== change[what] && (text || what === 'not')) onEdit({ rule: change.rule, not: change.not, [what]: text });
  }
  async function keys(e: KeyboardEvent & { currentTarget: HTMLTextAreaElement }, what: keyof Words) {
    if (e.isComposing || (e.key !== 'Enter' && e.key !== 'Escape')) return;
    e.preventDefault();
    e.stopPropagation(); // Esc leaves the box, not the window
    if (e.key === 'Enter') keep(what, e.currentTarget.value);
    else editing = null;
    await tick();
    (what === 'rule' ? words : list)?.focus();
  }
  function pick(select: HTMLSelectElement) {
    if (select.value === OWN) open('not');
    else onEdit({ rule: change.rule, not: select.value });
  }

  // The comments' popup: under the pointer, or while its button has the focus. It waits a moment to go, so the pointer
  // can cross into it and scroll it.
  let over = $state(false);
  let focused = $state(false);
  let leaving: ReturnType<typeof setTimeout> | undefined;
  const enter = () => (clearTimeout(leaving), (over = true));
  const leave = () => (leaving = setTimeout(() => (over = false), 150));
  $effect(() => () => clearTimeout(leaving));
  const float = (box: HTMLElement) => box.showPopover();
  const count = $derived(`${change.from.length} comment${change.from.length === 1 ? '' : 's'}`);
</script>

{#snippet box(what: keyof Words, label: string)}
  <textarea rows="1" aria-label={label} value={change[what]} spellcheck="true" data-hide {@attach focusNow} {@attach glide}
    onkeydown={(e) => keys(e, what)} onblur={(e) => keep(what, e.currentTarget.value)}></textarea>
{/snippet}

<li>
  <input type="checkbox" aria-label={change.rule} checked={ticked} onchange={(e) => onTick(e.currentTarget.checked)} />
  <div class="change">
    <span class="tag" class:new={change.kind === 'new'}>{change.kind === 'new' ? 'New' : 'Change'}</span>
    {#if editing === 'rule'}{@render box('rule', 'The rule')}
    {:else}
      <!-- svelte-ignore a11y_no_static_element_interactions, a11y_no_noninteractive_tabindex -->
      <span class="words" bind:this={words} title="Double-click or F2 to reword" tabindex="0" data-hide
        ondblclick={() => open('rule')} onkeydown={(e) => e.key === 'F2' && open('rule')}>{change.rule}</span>
      <button class="pen pencil" aria-label="Reword {change.rule}" title="Reword" onclick={() => open('rule')}><Icon of={IcPencil} size={12} /></button>
    {/if}
    <div class="quiet">
      {#if editing === 'not'}Not when:{@render box('not', 'Not when')}
      {:else}
        <label>Not when:
          <select bind:this={list} value={change.not} data-hide onchange={(e) => pick(e.currentTarget)}>
            <option value="">no exceptions</option>
            {#each own as n (n)}<option value={n}>{n}</option>{/each}
            <optgroup label="Common">{#each EXCEPTIONS as n (n)}<option value={n}>{n}</option>{/each}</optgroup>
            {#if excepts.length}<optgroup label="Already in your rulebook">{#each excepts as n (n)}<option value={n}>{n}</option>{/each}</optgroup>{/if}
            <option value={OWN}>Write your own…</option>
          </select>
        </label>
      {/if}
    </div>
    <div class="quiet">
      {#if change.kind === 'change' && change.was !== change.rule}<span data-hide>was “{change.was}” · </span>{/if}<!--
      --><span class="behind" class:open={over || focused} role="presentation" onmouseenter={enter} onmouseleave={leave}>
        <button class="from" aria-expanded={over || focused} onfocus={() => (focused = true)} onblur={() => (focused = false)} onclick={() => (focused = true)}
          onkeydown={(e) => e.key === 'Escape' && (over || focused) && (e.stopPropagation(), (over = focused = false))}>from {count}</button>
        {#if over || focused}
          <div class="peek" popover="manual" role="note" aria-label="The comments behind this rule" {@attach float}>
            <div class="scroll" {@attach glide}>
              {#each comments as c (c.id)}
                <div class="one">
                  <span class="faint" data-hide>{c.script}</span>
                  {#if c.quote}<q data-hide>{c.quote}</q>{:else}<span class="faint">On the whole row</span>{/if}
                  {#if c.text || c.rule}<span data-hide>{c.text || c.rule}</span>{/if}
                  {#if c.replace}<span data-hide>Suggested “{c.replace}”</span>{/if}
                  <span class="faint end">{ENDED[c.how]}{#if c.replies.length}<span data-hide>: {c.replies.join(' · ')}</span>{/if}</span>
                </div>
              {:else}<p class="one">These comments can't be found any more.</p>{/each}
            </div>
          </div>
        {/if}
      </span>
      {#if edited} · edited <button class="back" onclick={onPutBack}>Put back</button>{/if}
    </div>
  </div>
</li>

<style>
  li { display: flex; gap: 8px; align-items: flex-start; border-top: 1px solid var(--line); padding: 8px 0; font-size: var(--text-m); }
  input { margin-top: 4px; flex: none; }
  .change { flex: 1; min-width: 0; }
  .quiet { margin-top: 3px; font-size: var(--text-s); color: var(--muted); }
  .tag { display: inline-block; margin-right: 2px; padding: 0 7px; border: 1px solid var(--line-strong); border-radius: var(--pill); font-size: var(--text-s); color: var(--muted); }
  .tag.new { color: var(--accent); border-color: var(--accent); }
  .words { cursor: text; border-radius: var(--radius-s); }
  .words:hover { background: var(--tray); }
  .pen { min-height: 0; padding: 4px; border: 0; border-radius: var(--radius-s); background: none; color: var(--muted); vertical-align: middle; line-height: 0; opacity: 0; }
  li:hover .pen, .pen:focus-visible { opacity: 1; }
  .pen:hover { color: var(--ink); background: var(--line); }
  textarea { display: block; box-sizing: border-box; width: 100%; margin: 3px 0; padding: 5px 9px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--ground); color: var(--ink); font: inherit; font-size: var(--text-m); resize: none; field-sizing: content; }
  select { max-width: min(100%, 320px); height: 26px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--ground); color: var(--ink); font: inherit; }
  .from, .back { min-height: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; }
  .from { text-decoration: underline dotted; text-underline-offset: 3px; cursor: help; }
  .back { color: var(--accent); text-decoration: underline; }
  /* The popup is in the browser's top layer, so the list it hangs in never cuts it; only the open one is the anchor. */
  .open .from { anchor-name: --behind; }
  .peek { position: fixed; position-anchor: --behind; inset: auto; top: anchor(bottom); left: anchor(left); position-try-fallbacks: flip-block; box-sizing: border-box; width: 320px; margin: 0; padding: 0; overflow: hidden; border: 1px solid var(--line-strong); border-radius: var(--radius-l); background: var(--ground); color: var(--ink); box-shadow: var(--pop-shadow); }
  .scroll { max-height: 240px; overflow-y: auto; overscroll-behavior: contain; padding: 2px 13px; }
  .one { display: flex; flex-direction: column; margin: 0; padding: 8px 0; overflow-wrap: anywhere; }
  .one + .one { border-top: 1px solid var(--line); }
  .faint { color: var(--muted); }
  .end { display: block; }
  .end::first-letter { text-transform: uppercase; }
  q { font-style: italic; }
</style>
