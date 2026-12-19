<script lang="ts">
  import { opens } from '../lib/opening.svelte';
  import { untrack } from 'svelte';
  // Export > Fountain and Final Draft (EX-3, EX-4, EX-9): the file (Fountain's is shown) beside roughly how a
  // screenplay app shows it, and the settings the two share. `kind` picks which; each remembers its own settings.
  import { glide } from '../lib/glide';
  import { clock } from '../lib/time';
  import { download } from '../lib/download';
  import { numbered, readSeconds, screenplay, standOf, today } from '../lib/exported';
  import { creditsSwitch, kept } from '../lib/exportkept.svelte';
  import { toFdx } from '../lib/fdx';
  import { toHtml } from '../lib/format';
  import { fountainPieces, SCREENPLAY, speakerName } from '../lib/fountain';
  import { shownCredits, speakers } from '../lib/people';
  import { speaking } from '../lib/readtime.svelte';
  import { together } from '../lib/together';
  import type { Script } from '../lib/script';
  import ExportFrame from './ExportFrame.svelte';

  // name: the file's name without its ending. version: "r3", or "" for a draft.
  let { script, kind, title, name, version }: { script: Script; kind: 'fountain' | 'fdx'; title: string; name: string; version: string } = $props();
  opens(untrack(() => `export: ${kind}`));

  // svelte-ignore state_referenced_locally (Export.svelte makes this again for the other kind)
  const how = kept(kind === 'fountain' ? 'export-fountain' : 'export-fdx', SCREENPLAY);
  const credits = creditsSwitch();
  const people = $derived(shownCredits(script.front));
  const stand = $derived(standOf(script.front, version));
  const date = today();
  // Fountain's file in pieces: the title page, then one for each of `scenes`, so the look can scroll with it.
  const pieces = $derived(kind === 'fountain' ? fountainPieces(script, title, stand, date, how, credits.on ? people : []) : []);
  const file = $derived(kind === 'fountain' ? pieces.join('') : toFdx(script, title, stand, date, how, credits.on ? people : []));
  const scenes = $derived(screenplay(script, how));
  // A section heading and the row under it are one place to scroll by (the heading alone, ".INTRO", would be a piece
  // of the file that Feedback's Cover can't tell is the script's): place k + 1 is scene k, 0 the title page.
  const joined = (k: number) => k > 0 && 'section' in scenes[k - 1];
  const parts = $derived(pieces.reduce<{ at: number; text: string }[]>((all, text, i) => (i > 1 && joined(i - 1) ? all[all.length - 1].text += text : all.push({ at: i, text }), all), []));

  // Who speaks (#221): the narrator first (rows with no speaker), then each speaker in the credits' order, then any
  // name a row has that the credits no longer do; each with its rows and their read time.
  const cast = $derived.by(() => {
    const order = ['', ...speakers(script.front)];
    const by = new Map<string, { who: string; rows: number; seconds: number }>();
    for (const { row } of numbered(script)) {
      if (!by.has(row.speaker)) by.set(row.speaker, { who: row.speaker, rows: 0, seconds: 0 });
      const c = by.get(row.speaker)!;
      c.rows++;
      c.seconds += readSeconds(row, speaking.wpm);
    }
    const rank = (who: string) => (order.includes(who) ? order.indexOf(who) : order.length);
    return [...by.values()].sort((a, b) => rank(a.who) - rank(b.who));
  });
</script>

{#snippet look(notes: boolean)}
  <!-- Roughly how a screenplay app shows the file. Fountain's [[notes]] and sections are hidden there; Final Draft
       shows its General paragraphs. -->
  <div {@attach glide} class="screenplay" data-together>
    {#each scenes as s, k ('row' in s ? s.row : s.section)}
      <!-- Where each scene starts, for scrolling with the file (data-at counts the file's title page as 0). -->
      <div data-at={joined(k) ? undefined : k + 1}>
      {#if 'section' in s}
        {#if how.scenes}<p class="scene" data-hide>{s.section.title.toUpperCase()}</p>{:else if notes}<p data-hide>{s.section.title}</p>{/if}
      {:else}
        {@const about = [s.n && { app: `Row ${s.n}` }, s.note && { hide: s.note }, s.files.length && { app: 'Files: ', hide: s.files.join(', ') }].filter((a) => !!a)}
        {#if notes && about.length}<p class="general">{#each about as a, k (k)}{k ? ' · ' : ''}{a.app ?? ''}{#if a.hide}<span data-hide>{a.hide}</span>{/if}{/each}</p>{/if}
        {#if s.action}<p class="action" data-hide>{@html toHtml(s.action)}</p>{/if}
        {#if s.dialogue}
          <p class="speaker">{#if s.own}<span data-hide>{speakerName(s.speaker)}</span>{:else}{speakerName(s.speaker)}{/if}</p>
          <p class="dialogue" data-hide>{@html toHtml(s.dialogue)}</p>
        {/if}
      {/if}
      </div>
    {/each}
  </div>
{/snippet}

<ExportFrame action={kind === 'fountain' ? 'Save .fountain' : 'Save .fdx'} onSave={() => download(`${name}.${kind}`, file)}>
  {#snippet preview()}
    {#if kind === 'fountain'}
      <p class="caption"><span data-hide>{name}</span>.fountain</p>
      <!-- The two scroll together, row by row (lib/together.md): each marks where every scene starts. -->
      <div class="pair" {@attach together}>
        <pre {@attach glide} class="file" data-hide data-together>{#each parts as p (p.at)}<span data-at={p.at}>{p.text}</span>{/each}</pre>
        {@render look(false)}
      </div>
      <p class="caption">Left: the file as saved. Right: roughly how a screenplay app (Trelby, Highland) shows it.</p>
    {:else}
      <p class="caption"><span data-hide>{name}</span>.fdx</p>
      {@render look(true)}
      <p class="caption">Roughly how Final Draft shows it. The file itself is XML, so it isn't shown.</p>
    {/if}
  {/snippet}
  {#snippet settings()}
    <label class="text">{cast.length > 1 ? "Narrator's name" : 'Speaker name'} <input type="text" value={how.speaker} oninput={(e) => (how.speaker = e.currentTarget.value)} /></label>
    {#if cast.length > 1}
      <!-- #221 (board 88): each speaker's rows and read time; rows with no speaker are the narrator's. -->
      <ul class="cast" aria-label="Speakers">{#each cast as c (c.who)}<li><b>{#if c.who}<span data-hide>{c.who}</span>{:else}Narrator ({speakerName(how.speaker)}){/if}</b> {c.rows} {c.rows === 1 ? 'row' : 'rows'}, {clock(c.seconds)}</li>{/each}</ul>
    {/if}
    <label><input type="checkbox" bind:checked={how.scenes} /> Sections as scene headings</label>
    {#if kind === 'fountain'}
      <label><input type="checkbox" bind:checked={how.numbers} /> Row numbers as notes</label>
      <label><input type="checkbox" bind:checked={how.files} /> Files as notes</label>
    {:else}
      <!-- One box for both (board 27 drew one). -->
      <label><input type="checkbox" checked={how.numbers && how.files} onchange={(e) => (how.numbers = how.files = e.currentTarget.checked)} /> Row numbers and files</label>
    {/if}
    {#if people.length}<label><input type="checkbox" bind:checked={credits.on} /> Credits on the title page</label>{/if}
  {/snippet}
</ExportFrame>

<style>
  /* Fountain's line under the pair; Final Draft's sits tight under its page, as it always has. */
  .pair + .caption { margin-top: 8px; }
  .pair { display: flex; flex-wrap: wrap; gap: 16px; }
  .pair > :global(*) { flex: 1 1 280px; min-width: 0; }
  .file { box-sizing: border-box; margin: 0; max-height: 75vh; overflow: auto; padding: 16px 18px; border: 1px solid var(--line); border-radius: var(--radius-xl);
    font: 12.5px/1.6 ui-monospace, Menlo, monospace; color: var(--ink-2); white-space: pre-wrap; }
  .screenplay { max-height: 75vh; overflow: auto; box-sizing: border-box; padding: 28px 32px; border: 1px solid var(--line); border-radius: var(--radius-s);
    box-shadow: var(--pop-shadow); font: 12.5px/1.5 'Courier New', Courier, monospace; }
  .screenplay p { margin: 0 0 12px; white-space: pre-wrap; }
  .screenplay .scene { font-weight: 700; }
  .screenplay .general { color: var(--muted); }
  .screenplay .speaker { margin: 0 0 0 37%; }
  .screenplay .dialogue { margin: 0 12% 12px 18%; }
  label.text { flex-direction: column; align-items: stretch; gap: 4px; }
  label.text input { min-height: 40px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); font: inherit; }
  .cast { margin: 0; padding: 0; list-style: none; font-size: var(--text-m); line-height: 1.7; color: var(--muted); }
  .cast b { font-weight: 600; color: var(--ink); }
</style>
