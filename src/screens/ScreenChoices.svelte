<script lang="ts" module>
  export const SCREENS = { print: 'Print', prompter: 'Teleprompter', review: 'Review', sides: 'Side panels', list: 'Script list', assets: 'Assets' };
</script>

<script lang="ts">
  // Settings › the choices other screens remember (AR-8b, the user's pick: every choice listed in the one window). The
  // same keys as the switches on those screens, read and written through `choices` (lib/choices.svelte.md), so a screen
  // open behind the window follows at once and nothing moves away from where it is used.
  import { choices } from '../lib/choices.svelte';
  import { SIDE_TABS, type SideTab } from '../lib/docks.svelte';
  import { COLUMNS, readHidden, type Column } from '../lib/printcolumns';

  type Tick = { tick: string; label: string; on: string; off: string }; // ticked unless it holds `off`
  type Pick = { pick: string; label: string; options: [value: string, label: string][] };
  type Count = { count: string; label: string; min: number; max: number; step: number; usual: number; unit: string };
  const tick = (key: string, label: string, usual = false): Tick => ({ tick: key, label, on: usual ? '' : '1', off: usual ? 'off' : '' });

  const LISTS: Record<Exclude<keyof typeof SCREENS, 'sides'>, (Tick | Pick | Count)[]> = {
    print: [
      { pick: 'print-page', label: 'Page', options: [['', 'Portrait'], ['landscape', 'Landscape']] },
      tick('print-notes', 'Notes column on each row'),
      tick('print-lines', 'Notes lines on every page'),
      { count: 'print-line-count', label: 'Notes lines', min: 2, max: 8, step: 1, usual: 4, unit: 'lines' },
      tick('print-cite-marks', 'Citation marks in the text', true),
      tick('print-cite-sources', 'Sources page at the end', true),
      tick('export-credits', 'Credits after the rows', true),
      { count: 'print-scale', label: 'Text size', min: 60, max: 140, step: 5, usual: 100, unit: '%' },
    ],
    prompter: [
      { count: 'prompter-size', label: 'Text size', min: 24, max: 96, step: 4, usual: 44, unit: 'pixels' },
      tick('prompter-mirror', 'Mirror'),
      tick('prompter-cues', 'On-screen cues'),
    ],
    review: [tick('review-changes', 'What’s changed', true), tick('review-edits', 'Show the edits')],
    list: [
      { pick: 'list-for-me', label: 'Shows', options: [['', 'All'], ['1', 'For me'], ['replies', 'Replies'], ['published', 'Published']] },
      { pick: 'list-replies', label: 'Replies to you', options: [['', 'In For me'], ['tab', 'Their own tab'], ['off', 'Off']] },
    ],
    assets: [
      { pick: 'assets-view', label: 'Shows', options: [['', 'Tiles'], ['list', 'List']] },
      { pick: 'assets-order', label: 'Order', options: [['', 'By what needs doing'], ['row', 'By row']] },
    ],
  };
  const TAB_NAMES: Record<SideTab, string> = { planning: 'Planning', comments: 'Comments', wiki: 'Wiki', plugins: 'Plugins' };

  let { of }: { of: keyof typeof SCREENS } = $props();

  const hidden = $derived(readHidden(choices.get('print-hide')));
  const showColumn = (id: Column, on: boolean) => choices.set('print-hide', (on ? hidden.filter((c) => c !== id) : [...hidden, id]).join(','));
  const left = $derived(choices.get('side-left').split(','));
  const dock = (tab: SideTab, toLeft: boolean) => choices.set('side-left', SIDE_TABS.filter((t) => (t === tab ? toLeft : left.includes(t))).join(','));
  const within = (c: Count, n: number) => String(Math.min(c.max, Math.max(c.min, n || c.usual)));
</script>

{#snippet ticked(key: string, label: string, on: string, off: string)}
  <label class="check"><input type="checkbox" checked={choices.get(key) !== off} onchange={(e) => choices.set(key, e.currentTarget.checked ? on : off)} />
    <span>{label}</span></label>
{/snippet}

{#if of === 'sides'}
  {#each SIDE_TABS.filter((t) => !(__SEALED__ && t === 'plugins')) as tab (tab)}
    <div class="pick" role="radiogroup" aria-label={TAB_NAMES[tab]}>
      <span>{TAB_NAMES[tab]}</span>
      <label><input type="radio" name="side-{tab}" checked={left.includes(tab)} onchange={() => dock(tab, true)} /> Left</label>
      <label><input type="radio" name="side-{tab}" checked={!left.includes(tab)} onchange={() => dock(tab, false)} /> Right</label>
    </div>
  {/each}
  {@render ticked('side-left-open', 'Left side open', '1', '')}
  {@render ticked('planning-open', 'Right side open', '1', '')}
{:else}
  {#each LISTS[of] as line ('tick' in line ? line.tick : 'pick' in line ? line.pick : line.count)}
    {#if 'tick' in line}
      {@render ticked(line.tick, line.label, line.on, line.off)}
    {:else if 'pick' in line}
      <div class="pick" role="radiogroup" aria-label={line.label}>
        <span>{line.label}</span>
        <!-- Replies is a view only while Replies to you have their own tab (CM-5b). -->
        {#each line.options.filter(([v]) => v !== 'replies' || choices.get('list-replies') === 'tab') as [value, label] (value)}
          <label><input type="radio" name={line.pick} checked={(line.options.some(([v]) => v === choices.get(line.pick)) ? choices.get(line.pick) : '') === value}
            onchange={() => choices.set(line.pick, value)} /> {label}</label>
        {/each}
      </div>
    {:else}
      <label class="count"><span>{line.label}</span>
        <input type="number" min={line.min} max={line.max} step={line.step} value={within(line, Number(choices.get(line.count)))}
          onchange={(e) => { choices.set(line.count, within(line, Number(e.currentTarget.value))); e.currentTarget.value = within(line, Number(choices.get(line.count))); }} />
        {line.unit}</label>
    {/if}
  {/each}
  {#if of === 'print'}
    <div class="pick" role="group" aria-label="Columns to print">
      <span>Columns to print</span>
      {#each COLUMNS as c (c.id)}
        {@const on = !hidden.includes(c.id)}
        <label><input type="checkbox" checked={on} disabled={on && hidden.length === COLUMNS.length - 1} onchange={() => showColumn(c.id, !on)} /> {c.name}</label>
      {/each}
    </div>
  {/if}
{/if}
<p class="hint help">The same {of === 'sides' ? 'places' : 'choices'} as on {of === 'sides' ? 'the panels themselves' : of === 'list' ? 'the script list' : of === 'print' ? 'Export › Print' : `${SCREENS[of]}`}: changing one changes the other.</p>

<style>
  .check { display: flex; gap: 10px; align-items: flex-start; margin: 0 0 10px; font-size: var(--text-l); line-height: 1.4; cursor: pointer; }
  .check input { width: 18px; height: 18px; margin: 1px 0 0; flex: none; accent-color: var(--accent); }
  .pick, .count { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; margin: 0 0 10px; font-size: var(--text-l); }
  .pick > span, .count > span { min-width: 120px; font-weight: 500; }
  .pick label { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
  .pick input { accent-color: var(--accent); }
  .count input { width: 80px; min-height: 36px; box-sizing: border-box; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); font: inherit; }
</style>
