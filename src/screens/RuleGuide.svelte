<script lang="ts" module>
  // What was last copied, by the picked folder's name: the answer names the picks P1, P2… in that order, and the window
  // may be closed while the assistant works.
  type Last = { files: string[]; behind: Behind[]; rules: Rule[] };
  const copiedAt = new Map<string, Last>();
</script>

<script lang="ts">
  // "Improve how rules are written", the folded line under Update the rulebook (WL-10, Kiva's picks and Go 2026-12-30):
  // copy the instructions and what people did with the suggested rules, paste the assistant's answer back, tick each
  // change that is right, and save it to the wiki page "Rules for the rules". See RuleGuide.md.
  import BookChange from './BookChange.svelte';
  import Notice from './Notice.svelte';
  import Spin from './Spin.svelte';
  import { glide } from '../lib/glide';
  import { addTaken, readChanges, removeTaken, updatePage, type Behind, type Change, type Count, type Ended, type Picked } from '../lib/rulebook';
  import { applyGuide, guidePack, guideRules, oftenAside, pickEnd, sendingOf } from '../lib/ruleguide';
  import { RULES_PAGE, type Rule } from '../lib/screenpages';
  import { undo } from '../lib/undo.svelte';
  import type { Page } from '../lib/wiki';

  let { root, page, pages, picks, ended, rules, counts, me, onClose }: {
    root: FileSystemDirectoryHandle; page: Page | null; pages: Page[]; picks: Picked[]; ended: Map<string, Ended>;
    rules: Rule[]; counts: Map<string, Count>; me: string; onClose: () => void;
  } = $props();

  let open = $state(false);
  let copied = $state<'' | 'copied' | 'failed'>('');
  let answer = $state('');
  let ticked = $state.raw<Set<number>>(new Set());
  let edits = $state.raw<Map<number, Pick<Change, 'rule' | 'not'>>>(new Map());
  let busy = $state(false);
  let failed = $state(false);
  // svelte-ignore state_referenced_locally
  let last = $state.raw(copiedAt.get(root.name) ?? null); // a window's folder never changes

  const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
  const guide = $derived(guideRules(page?.text ?? null));
  const sending = $derived(sendingOf(picks));
  const aside = $derived(oftenAside(rules, counts));
  const restart = () => ((ticked = new Set()), (edits = new Map()));

  async function copy() {
    if (!sending.length) return;
    try {
      await navigator.clipboard.writeText(guidePack({ rules: guide, picks: sending, aside, ended }));
      last = {
        rules: guide,
        files: [...new Set(sending.map((p) => p.file))],
        behind: [
          ...sending.map((p, i) => ({ id: `${i}`, head: '', quote: p.rule, said: p.saved ? [`Now “${p.saved.rule}”`, ...(p.saved.not ? [`Not when: ${p.saved.not}`] : [])] : [], end: pickEnd(p), more: p.why ?? '' })),
          ...aside.map(({ rule, count }) => ({ id: rule.code, head: '', quote: rule.text, said: [], end: `set aside ${count.aside} of ${count.raised} times`, more: '' })),
        ],
      };
      copiedAt.set(root.name, last);
      copied = 'copied';
      restart();
    } catch {
      copied = 'failed';
    }
  }

  const read = $derived(last ? readChanges(answer, last.rules, last.behind.length, 'P') : { changes: [], unread: 0 });
  const changes = $derived(read.changes.map((c, i) => ({ ...c, ...edits.get(i) })));
  const chosen = $derived(changes.filter((_, i) => ticked.has(i)));
  const tick = (i: number, on: boolean) => (ticked = new Set([...ticked].filter((n) => n !== i).concat(on ? [i] : [])));
  function edit(i: number, words: Pick<Change, 'rule' | 'not'>) {
    edits = new Map([...edits].filter(([n]) => n !== i));
    if (words.rule !== read.changes[i].rule) edits = new Map(edits).set(i, words);
    tick(i, true);
  }

  /** Saves the ticked instructions, or with none ticked ("None of these are right", "Nothing to change") only that these picks were learnt from. */
  async function save() {
    if (!last || busy) return;
    const { files } = last;
    const saving = chosen;
    busy = true;
    failed = false;
    try {
      const back = saving.length ? (await updatePage(root, page, RULES_PAGE, pages, me, (was) => applyGuide(was, saving))).back : null;
      const learnt = addTaken(root, { learnt: files }, me);
      const name = await (back ? learnt.catch(() => '') : learnt); // once the page is written, nothing may fail the save
      copiedAt.delete(root.name);
      last = null;
      undo.offer({
        what: back ? `${many(saving.length, 'change')} saved to the wiki page “${RULES_PAGE}”.` : 'No instructions changed.',
        back: async () => {
          await back?.();
          if (name) await removeTaken(root, name);
        },
      });
      onClose();
    } catch {
      failed = true;
    }
    busy = false;
  }
</script>

<details bind:open data-rule-guide>
  <summary>Improve how rules are written{#if picks.length}{' '}({many(picks.length, 'new pick')}){/if}</summary>
  {#if open}
    <div class="body">
      <h3>1. Copy</h3>
      <p class="quiet">
        {#if picks.length}{many(picks.length, 'pick')} since the last time: which suggested rules were kept, reworded or turned down, and why.{#if sending.length < picks.length}{' '}The oldest {sending.length} are copied now, the rest next time.{/if}{#if aside.length}{' '}Saved rules that people keep setting aside go too.{/if}
          Never who picked.
        {:else}No picks since the last time. They are kept each time suggested rules are saved or turned down above.{/if}
      </p>
      <p class="quiet">The instructions as they stand, {page ? 'on' : 'built in until a change is saved to'} the wiki page “{RULES_PAGE}”:</p>
      <ul>{#each guide as g, i (i)}<li data-hide>{g.text}</li>{/each}</ul>
      <div class="actions">
        {#if copied === 'failed'}<span class="quiet" role="status">Couldn't copy. Try again.</span>{/if}
        <button class="primary" disabled={!sending.length} onclick={copy}>{copied === 'copied' ? 'Picks copied' : 'Copy the picks'}</button>
      </div>

      <h3>2. Paste the changes back</h3>
      <textarea rows="3" bind:value={answer} oninput={restart} aria-label="The assistant's changes to the instructions" placeholder="NEW | instruction | - | P1 P4" spellcheck="false" disabled={!last}></textarea>
      {#if !last}
        <p class="quiet">Copy first: the answer names the picks as they were copied.</p>
      {:else if answer.trim()}
        {#if changes.length}
          <ul class="changes" aria-label="Instructions the assistant suggests" {@attach glide}>
            {#each changes as c, i (i)}
              <BookChange change={c} first={read.changes[i]} edited={edits.has(i)} ticked={ticked.has(i)} noun="pick" behind={c.from.map((n) => last!.behind[n - 1])}
                onTick={(on) => tick(i, on)} onEdit={(words) => edit(i, words)} onPutBack={() => (edits = new Map([...edits].filter(([n]) => n !== i)))} />
            {/each}
          </ul>
        {/if}
        <p class="quiet" role="status">{many(changes.length, 'change')} read.{#if read.unread}{' '}{read.unread} {read.unread === 1 ? "line couldn't" : "lines couldn't"} be read.{/if}</p>
      {/if}
      {#if failed}<Notice small --notice-margin="0">The changes couldn't be saved. Check the folder is still open, then try again.</Notice>{/if}
      <div class="actions">
        {#if last && !chosen.length}<button disabled={busy} onclick={save}>{changes.length ? 'None of these are right' : 'Nothing to change'}</button>{/if}
        <button class="primary" disabled={!chosen.length || busy} class:busy onclick={save}>{#if busy}<Spin />Saving…{:else}Save {many(chosen.length, 'instruction')}{/if}</button>
      </div>
    </div>
  {/if}
</details>

<style>
  details { margin-top: 8px; padding-top: 10px; border-top: 1px solid var(--line); }
  summary { cursor: pointer; font-size: var(--text-m); font-weight: 600; }
  .body { display: flex; flex-direction: column; gap: 8px; }
  h3 { margin: 8px 0 0; font-size: var(--text-m); }
  .quiet { margin: 0; font-size: var(--text-m); color: var(--muted); }
  ul { margin: 0; padding-left: 18px; font-size: var(--text-m); }
  textarea { font: inherit; font-size: var(--text-m); padding: 9px 11px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); resize: vertical; }
  .changes { list-style: none; padding: 0; max-height: 280px; overflow-y: auto; overscroll-behavior: contain; }
  .actions { display: flex; justify-content: flex-end; align-items: center; gap: 8px; }
</style>
