<script lang="ts">
  import { changed, clearMarks, continueList, equationAt, equationSpans, math, renumber, showLists, toggleList, toHtml, toggle, unlist, type List, type Mark } from '../lib/format';
  import { paragraphs } from '../lib/script';
  import { caretAt } from '../lib/caret';
  import { tag, type CiteKit } from '../lib/cite';
  import CitePicker from './CitePicker.svelte';
  import CiteCard from './CiteCard.svelte';
  import EquationStrip from './EquationStrip.svelte';
  import { colour, noDollars } from '../lib/equations';
  import { spell } from '../lib/spell.svelte';
  import type { Miss, Picked } from '../lib/spell';
  import { markAt, onWord, type Act } from '../lib/acts';
  import SpellMenu from './SpellMenu.svelte';
  import Notice from './Notice.svelte';
  import { findQuotes, follow, type Span } from '../lib/quotefollow';
  import { untrack } from 'svelte';

  // A Write cell (mock-up 8): while typing you see the marks (**bold**); elsewhere they show as formatting. Selecting
  // text shows a toolbar; Ctrl+B, I, U and K work too.
  let {
    value = $bindable(),
    label,
    placeholder,
    oninput,
    onparagraphs,
    lists = false,
    cite,
    locked = false,
    equations,
    own = false,
    quotes = [],
  }: {
    // `apart`: a change of formatting, its own step for Write's Ctrl+Z rather than part of the typing (lib/steps.ts).
    value: string; label: string; placeholder: string; oninput: (apart?: boolean) => void;
    // Bullet, number and tick box buttons always shown, and the marks shown as • ☐ ☑ (the planning panel, AP-24).
    // Enter, Backspace and renumbering work on lists in every field (AP-29).
    lists?: boolean;
    // Pasting two or more paragraphs hands them over, with the text before and after the selection (AP-13).
    onparagraphs?: (lines: string[], head: string, tail: string) => void;
    // Citations (AP-8): a Cite button on the toolbar, the marks drawn as `cite.label` says, and a card for the one the
    // caret is in. Write's Dialogue and On screen.
    cite?: CiteKit;
    // Read only (YT-1c, a published script): the words can be selected and their quotes clicked, nothing typed.
    locked?: boolean;
    // The equation helpers (EQ-1): a strip under the box while it is typed in, MathLive's field or a live preview for
    // the equation the caret is in, else ∑ Equation (an empty one). Write's Dialogue and On screen.
    equations?: { visual: boolean };
    // The app's own made-up words (a Settings picture), left uncovered by Feedback's Cover; otherwise `data-hide`.
    own?: boolean;
    // The open comments' quoted words in this field (CM-4): faintly marked while it is typed in, following the typing.
    quotes?: string[];
  } = $props();

  let box = $state<HTMLTextAreaElement>();
  let apart = false; // a formatting button or key is putting its change in
  let focused = $state(false);
  let selecting = $state(false);
  const html = $derived(toHtml(lists ? showLists(value) : value, cite?.label));

  const TOOLS: { mark: Mark | 'clear'; text: string; name: string; keys?: string }[] = [
    { mark: 'bold', text: 'B', name: 'Bold', keys: 'Ctrl+B' },
    { mark: 'italic', text: 'I', name: 'Italic', keys: 'Ctrl+I' },
    { mark: 'underline', text: 'U', name: 'Underline', keys: 'Ctrl+U' },
    { mark: 'strike', text: 'S', name: 'Strikethrough' },
    { mark: 'link', text: 'Link', name: 'Link', keys: 'Ctrl+K' },
    { mark: 'equation', text: '∑ x', name: 'Equation (LaTeX)' },
    { mark: 'clear', text: 'Clear', name: 'Clear formatting' },
  ];
  const LISTS: { kind: List; text: string; name: string }[] = [
    { kind: 'bullet', text: '•', name: 'Bulleted list' },
    { kind: 'number', text: '1.', name: 'Numbered list' },
    { kind: 'tick', text: '☐', name: 'Tick box (again to tick it)' },
  ];
  const KEYS: Record<string, Mark> = { b: 'bold', i: 'italic', u: 'underline', k: 'link' };


  function look() {
    selecting = !!box && box.selectionStart !== box.selectionEnd;
    caret = box && !selecting ? box.selectionStart : -1;
    if (box) eq = equationAt(value, box.selectionStart, box.selectionEnd);
    if (selecting) place();
  }

  // The toolbar sits just above the selected words, from where they start (UX-7, board 73); with no room above (under
  // the column names or the top bar) it goes just below them. It slides in to stay inside the window.
  let toolbar = $state<HTMLElement>();
  let at = $state({ x: 0, y: 0 });
  const GAP = 8;
  function place() {
    if (!box) return;
    const start = caretAt(box, box.selectionStart);
    const end = caretAt(box, box.selectionEnd);
    const rect = box.getBoundingClientRect();
    const high = (toolbar?.offsetHeight || 42) + GAP;
    const wide = toolbar?.offsetWidth || 300;
    const below = rect.top + start.top - high < ceiling(box);
    const y = below ? end.top + end.height + GAP : start.top - high;
    const x = Math.min(Math.max(start.left, 8 - rect.left), innerWidth - rect.left - wide - 8);
    at = { x, y };
  }
  // The lowest thing stuck to the top of the window over the box: Write's column names, else the top bar.
  function ceiling(el: HTMLElement): number {
    const head = el.closest('.table')?.querySelector<HTMLElement>(':scope > .head');
    if (head) return head.getBoundingClientRect().bottom;
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 0;
  }

  function apply(mark: Mark | 'clear' | List) {
    if (!box || locked) return;
    const [start, end] = [box.selectionStart, box.selectionEnd];
    const next = mark === 'bullet' || mark === 'number' || mark === 'tick'
      ? toggleList(value, start, end, mark)
      : mark === 'clear'
      ? (() => {
          const cleared = clearMarks(value.slice(start, end), true); // citations aren't formatting
          return { text: value.slice(0, start) + cleared + value.slice(end), start, end: start + cleared.length };
        })()
      : toggle(value, start, end, mark);
    box.focus();
    apart = true;
    put(next.text, next.start, next.end);
    apart = false;
    look();
  }

  // Puts in a new text through the browser's own typing, so Ctrl+Z undoes it. Only the stretch that differs is
  // typed over, so the box doesn't scroll and the browser keeps the rest.
  function put(text: string, start: number, end = start) {
    if (!box || text === value) return box?.setSelectionRange(start, end);
    const diff = changed(value, text);
    box.setSelectionRange(diff.start, diff.start + diff.old);
    const typed = diff.added ? document.execCommand('insertText', false, diff.added) : document.execCommand('delete');
    if (!typed) {
      value = text;
      oninput(apart);
    }
    box.setSelectionRange(start, end);
  }

  // After every change, numbered lists count again from their first line (AP-29). Not after Ctrl+Z or Ctrl+Y, or
  // undoing the renumbering would renumber again and Ctrl+Z could never go back past it.
  function input(e: Event) {
    if (box) value = box.value;
    oninput(apart);
    look();
    const kind = (e as InputEvent).inputType;
    if (!box || kind === 'historyUndo' || kind === 'historyRedo') return;
    const next = renumber(value);
    if (next === value) return;
    const at = box.selectionStart;
    const diff = changed(value, next);
    put(next, at <= diff.start ? at : at + diff.added.length - diff.old);
  }

  function paste(e: ClipboardEvent) {
    const lines = paragraphs(e.clipboardData?.getData('text/plain') ?? '');
    if (!onparagraphs || !box || locked || lines.length < 2) return;
    e.preventDefault();
    onparagraphs(lines, value.slice(0, box.selectionStart), value.slice(box.selectionEnd));
  }

  // Citations (AP-8). `citing`: where the picked source's tag goes (after the selected words), or the tag it replaces.
  let citing = $state<{ at: number; end: number; x: number; y: number } | null>(null);
  let caret = $state(-1); // where the caret is while nothing is selected, for the card
  const CITE_ONE = / ?\[@([^\]\n]+)\]/g;
  const onTag = $derived.by(() => {
    if (!cite || caret < 0) return null;
    for (const m of value.matchAll(CITE_ONE)) {
      const start = m.index + (m[0].startsWith(' ') ? 1 : 0);
      if (caret > start && caret < m.index + m[0].length) return { key: m[1].trim(), start: m.index, end: m.index + m[0].length };
    }
    return null;
  });
  function startCite(replace?: { start: number; end: number }) {
    if (!box) return;
    const end = replace ? replace.end : box.selectionEnd;
    const spot = caretAt(box, end);
    citing = { at: replace ? replace.start : end, end, x: Math.max(0, Math.min(spot.left, box.clientWidth - 200)), y: spot.top + spot.height + GAP };
  }
  function putCite(key: string) {
    if (!box || !citing) return;
    const { at, end } = citing;
    citing = null;
    const put1 = (at > 0 && !/\s/.test(value[at - 1]) ? ' ' : '') + tag(key);
    box.focus();
    apart = true;
    put(value.slice(0, at) + put1 + value.slice(end), at + put1.length);
    apart = false;
    look();
  }
  function dropCite() {
    if (!box || !onTag) return;
    apart = true;
    put(value.slice(0, onTag.start) + value.slice(onTag.end), onTag.start);
    apart = false;
    look();
  }

  // Equations (EQ-1). `eq`: which equation the caret or selection is in (its number in the field), kept while the
  // strip has the focus, as the box's own caret is lost when MathLive's field changes the text.
  let eq = $state(-1);
  let inStrip = $state(false);
  let grab = $state(false); // MathLive's field takes the focus once ready
  const spot = $derived(eq >= 0 ? equationSpans(value)[eq] : undefined);
  // With words selected and no equation there, no ∑ Equation chip: it sat on the toolbar's Bold, which has its own ∑ (KP-112).
  const strip = $derived(!!equations && !locked && (focused || inStrip) && !(cite && (citing || onTag)) && !(selecting && !spot));

  // MathLive's field changed the equation: the text box is written as a whole (it hasn't the focus).
  function setTex(tex: string) {
    if (!spot) return;
    value = value.slice(0, spot.start) + (noDollars(tex) || ' ') + value.slice(spot.end);
    oninput();
  }
  // Back from the field: the caret just after the equation's closing dollar.
  function leave() {
    grab = false;
    if (!box || !spot) return box?.focus();
    const after = spot.end + 1;
    box.focus();
    box.setSelectionRange(after, after);
    look();
  }
  // ∑ Equation: a new one where the caret is, or after the selected words (never over them).
  function addEquation(tex: string) {
    if (!box) return;
    const code = tex || ' ';
    const start = box.selectionEnd;
    const end = start;
    const gap = start > 0 && !/\s/.test(value[start - 1]) ? ' ' : ''; // not stuck to the word before
    const at = start + gap.length + 1;
    box.focus();
    apart = true;
    // Code: its code selected, to type over. Visually: the caret at its end (no toolbar), as the field takes the focus.
    put(value.slice(0, start) + gap + '$' + code + '$' + value.slice(end), equations?.visual ? at + code.length : at, at + code.length);
    apart = false;
    look();
    if (equations?.visual) grab = true;
  }
  // Code mode: the selected code (or the whole equation) takes a colour, as \textcolor; the same colour again takes it off.
  function paint(hex: string) {
    if (!box || !spot) return;
    const [a, b] = box.selectionStart === box.selectionEnd ? [0, spot.end - spot.start] : [box.selectionStart - spot.start, box.selectionEnd - spot.start];
    const next = colour(value.slice(spot.start, spot.end), a, b, hex);
    apart = true;
    put(value.slice(0, spot.start) + next.tex + value.slice(spot.end), spot.start + next.from, spot.start + next.to);
    apart = false;
    look();
  }
  // A click on a drawn equation (the box not yet typed in) puts the caret in it, and, visually, opens it in the field.
  function mousedown(e: MouseEvent) {
    if (!equations || focused || locked || !box) return;
    const drawn = [...(box.parentElement?.querySelectorAll<HTMLElement>('.shown .math') ?? [])];
    const hit = drawn.findIndex((m) => {
      const r = m.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    });
    const at = equationSpans(value)[hit];
    if (!at) return;
    e.preventDefault();
    box.focus();
    box.setSelectionRange(at.end, at.end);
    look();
    if (equations.visual) grab = true;
  }

  // The comments' quotes while typing (CM-4, lib/quotefollow.md): found on focus, then moved with every change of
  // the text, whatever made it (typing, Write's Ctrl+Z, an equation), and drawn faint under a copy of the text.
  let marks = $state<Span[]>([]);
  let seen = '';
  function startMarks() {
    seen = value;
    marks = findQuotes(value, quotes).filter((s): s is Span => !!s);
  }
  $effect(() => {
    const text = value;
    untrack(() => {
      if (!focused || text === seen) return;
      marks = marks.map((s) => follow(s, seen, text));
      seen = text;
    });
  });
  const marked = $derived.by(() => {
    const on = new Array<boolean>(value.length).fill(false);
    for (const m of marks) for (let i = m.start; i < m.end; i++) on[i] = true;
    const out: { text: string; on: boolean }[] = [];
    for (let i = 0; i < value.length; i++) {
      const last = out.at(-1);
      if (last && last.on === on[i]) last.text += value[i];
      else out.push({ text: value[i], on: on[i] });
    }
    out.push({ text: '\n', on: false });
    return out;
  });

  // Our spell check (SP-1, lib/spell.md): the words are checked a moment after typing stops, while the box is
  // typed in, and drawn under a copy of its text (`.squiggles`). A click on an underlined word in a box already typed
  // in opens SpellMenu under it. The browser's own check is off once ours has answered (`spell.ready`).
  let misses = $state<Miss[]>([]);
  let fixing = $state<{ miss: Miss; at: { x: number; y: number }; acts?: Act[] } | null>(null);
  const shownMisses = $derived(misses.filter((m) => value.slice(m.start, m.end) === m.word));
  $effect(() => {
    if (!focused || locked) return;
    const text = value;
    void spell.words, void spell.ignored; // checked again when a word is added or ignored
    const timer = setTimeout(async () => {
      const found = await spell.check(text);
      if (text === value) misses = found ?? [];
    }, 250);
    return () => clearTimeout(timer);
  });
  const pieces = $derived.by(() => {
    const out: { text: string; miss: boolean }[] = [];
    let at = 0;
    for (const m of shownMisses) {
      out.push({ text: value.slice(at, m.start), miss: false }, { text: m.word, miss: true });
      at = m.end;
    }
    out.push({ text: value.slice(at) + '\n', miss: false }); // a last empty line still takes its height
    return out;
  });
  // The click must land on an underlined word as drawn (not the empty space past a line that ends with one), in a box
  // that already had the keyboard. The card waits out a double-click, which selects the word as ever.
  let squiggles = $state<HTMLElement>();
  let opening: ReturnType<typeof setTimeout> | undefined;
  function clicked(e: MouseEvent) {
    clearTimeout(opening);
    if (!box || !squiggles || locked || e.button !== 0 || e.detail !== 1 || box.selectionStart !== box.selectionEnd || !wasFocused) return;
    const miss = missAt({ x: e.clientX, y: e.clientY });
    if (!miss) return;
    e.stopPropagation(); // not also a click on a reviewer's quote (WriteRow's `clickQuote`)
    const at = under(box, miss);
    opening = setTimeout(() => focused && (fixing = { miss, at }), DOUBLE_CLICK);
  }
  const missAt = (at: { x: number; y: number }) => (squiggles && !locked ? shownMisses[markAt(squiggles.querySelectorAll('.miss'), at)] : undefined);
  function under(field: HTMLTextAreaElement, miss: Miss) {
    const spot = caretAt(field, miss.start);
    const rect = field.getBoundingClientRect();
    return { x: rect.left + spot.left, y: rect.top + spot.top + spot.height };
  }
  // A right-click on one (KP-124, screens/ActMenu.svelte): the card at once, with Paste and the rest under the fixes.
  function rightClicked(on: { x: number; y: number }, acts: Act[]) {
    clearTimeout(opening);
    const miss = missAt(on);
    if (box && miss) fixing = { miss, at: under(box, miss), acts };
    return !!miss;
  }
  const DOUBLE_CLICK = 250;
  let wasFocused = false; // the box had the keyboard before this click: the first click only puts the caret in
  let unsaved = $state(''); // a word Add couldn't write to the shared folder
  function fixed(picked: Picked) {
    const miss = fixing!.miss;
    fixing = null;
    // Back to the box after a pick or Esc; a click elsewhere keeps the focus where it went.
    const now = document.activeElement;
    if (!box || (!picked && now && now !== document.body && !now.closest('.spell-menu'))) return;
    box.focus();
    if (!picked) return;
    if (picked === 'ignore' || picked === 'add') {
      const others = (m: Miss) => m.word.toLowerCase() !== miss.word.toLowerCase();
      misses = misses.filter(others);
      if (picked === 'ignore') return spell.ignore(miss.word);
      unsaved = '';
      void spell.add(miss.word).then((kept) => {
        if (!kept) unsaved = miss.word;
      });
      return;
    }
    if (value.slice(miss.start, miss.end) !== miss.word) return; // the text moved on under the card
    put(value.slice(0, miss.start) + picked.fix + value.slice(miss.end), miss.start + picked.fix.length);
    misses = misses.filter((m) => m !== miss);
  }

  function keydown(e: KeyboardEvent) {
    if (locked) return;
    const plain = !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey;
    if (box && plain && (e.key === 'Enter' || e.key === 'Backspace') && box.selectionStart === box.selectionEnd) {
      const next = (e.key === 'Enter' ? continueList : unlist)(value, box.selectionStart);
      if (next) {
        e.preventDefault();
        put(next.text, next.at);
        return;
      }
    }
    const mark = (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey ? KEYS[e.key.toLowerCase()] : undefined;
    if (!mark) return;
    e.preventDefault();
    apply(mark);
  }
</script>

{#if lists}
  <div class="lists" role="toolbar" aria-label="Lists">
    {#each LISTS as tool (tool.kind)}
      <button class="tool" aria-label={tool.name} title={tool.name} onmousedown={(e) => e.preventDefault()} onclick={() => apply(tool.kind)}>{tool.text}</button>
    {/each}
  </div>
{/if}
<div class="field" class:focused={focused || !!fixing} class:empty={!value}>
  {#if focused && selecting && !locked}
    <div class="toolbar" role="toolbar" aria-label="Formatting" bind:this={toolbar} style:left="{at.x}px" style:top="{at.y}px"
      {@attach () => place()}>
      {#each TOOLS as tool (tool.mark)}
        <button class="tool {tool.mark}" aria-label={tool.name} title={tool.keys ? `${tool.name} (${tool.keys})` : tool.name}
          onmousedown={(e) => e.preventDefault()} onclick={() => apply(tool.mark)}>{tool.text}</button>
      {/each}
      {#if cite}<button class="tool cite" title="Cite a source or wiki page" onmousedown={(e) => e.preventDefault()} onclick={() => startCite()}>Cite</button>{/if}
    </div>
  {/if}
  {#if cite && citing}
    <div class="pop" style:left="{citing.x}px" style:top="{citing.y}px">
      <CitePicker root={cite.root} onPick={putCite} onClose={() => ((citing = null), box?.focus())} />
    </div>
  {:else if cite && focused && onTag && !locked}
    <div class="pop under">
      <CiteCard key={onTag.key} label={cite.label(onTag.key) ?? '[?]'} found={cite.find(onTag.key)} root={cite.root}
        onChange={() => startCite(onTag!)} onRemove={dropCite} />
    </div>
  {/if}
  {#if strip}
    <!-- With the caret in an equation, under the box; ∑ Equation alone sits just above its right end, clear of what is
      under the cell (Before you started, a flag's note). -->
    <div class="pop {spot ? 'under' : 'over'}" onfocusin={() => ((inStrip = true), (grab = false))}
      onfocusout={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && (inStrip = false)}>
      <EquationStrip tex={spot ? value.slice(spot.start, spot.end) : null} visual={equations!.visual} focusField={grab}
        onTex={setTex} onInsert={addEquation} onColour={paint} onLeave={leave} />
    </div>
  {/if}
  <textarea bind:this={box} bind:value aria-label={label} {placeholder} readonly={locked} oninput={input} onkeydown={keydown} onpaste={paste}
    onmousedown={(e) => ((wasFocused = focused), mousedown(e))} onclick={clicked} spellcheck={spell.ready ? 'false' : undefined} {@attach onWord(rightClicked)}
    onfocus={() => ((focused = true), startMarks(), look())} onblur={() => ((focused = false), (selecting = false), (unsaved = ''), (marks = []))}
    onmouseup={look} onkeyup={look} onselect={look}></textarea>
  <div class="shown" aria-hidden="true" data-hide={own ? undefined : ''} use:math={html}>{@html html}</div>
  {#if focused && marks.some((m) => m.end > m.start)}
    <div class="quotes" aria-hidden="true" data-hide={own ? undefined : ''}>{#each marked as piece, i (i)}{#if piece.on}<mark>{piece.text}</mark>{:else}{piece.text}{/if}{/each}</div>
  {/if}
  {#if (focused || fixing) && shownMisses.length}
    <div class="squiggles" aria-hidden="true" bind:this={squiggles} data-hide={own ? undefined : ''}>{#each pieces as piece, i (i)}{#if piece.miss}<span class="miss">{piece.text}</span>{:else}{piece.text}{/if}{/each}</div>
  {/if}
  {#if fixing}<SpellMenu miss={fixing.miss} at={fixing.at} canAdd={spell.canAdd} acts={fixing.acts} onDone={fixed} />{/if}
  {#if unsaved}<div class="pop under"><Notice>“<span data-hide>{unsaved}</span>” couldn't be added to the script's words: the shared folder couldn't be written. It is underlined again; try once the folder is back.</Notice></div>{/if}
</div>

<style>
  .field { position: relative; display: grid; }
  textarea, .shown, .squiggles, .quotes { grid-area: 1 / 1; min-width: 0; }
  textarea { width: 100%; box-sizing: border-box; margin: 0; padding: 0; border: 0; resize: none; field-sizing: content; min-height: 1.55em;
    font: inherit; line-height: 1.55; color: inherit; background: none; }
  textarea:focus { outline: none; background: var(--accent-tint); box-shadow: 0 0 0 6px var(--accent-tint); border-radius: var(--radius-s); }
  /* Not being typed in: the formatted text shows, over a see-through text box that still takes the click. */
  .shown { white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.55; pointer-events: none; }
  .field:not(.focused):not(.empty) textarea { opacity: 0; }
  /* Our spell check's marks (SP-1): the box's text again, unseen, with the misspelled words underlined, over the box. */
  .squiggles { white-space: pre-wrap; overflow-wrap: break-word; line-height: 1.55; pointer-events: none; color: transparent; user-select: none; }
  /* The comments' quotes while typing (CM-4, the user's pick A): the comment yellow at half strength. */
  .quotes { white-space: pre-wrap; overflow-wrap: break-word; line-height: 1.55; pointer-events: none; color: transparent; user-select: none; }
  .quotes mark { color: transparent; background: color-mix(in srgb, var(--comment-on) 45%, transparent); border-radius: var(--radius-s); }
  .miss { text-decoration: underline wavy var(--danger); text-decoration-skip-ink: none; text-underline-offset: 3px; }
  .focused .shown, .empty .shown { visibility: hidden; }
  .shown :global(a) { color: var(--accent); }
  .shown :global(s) { color: var(--faint); }
  .toolbar { position: absolute; z-index: 3; display: flex; align-items: center; gap: 2px; padding: 4px;
    border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--white); box-shadow: var(--pop-shadow); }
  .tool { min-width: 32px; height: 32px; padding: 0 8px; border: 0; border-radius: var(--radius-m); background: none; color: var(--ink); font-size: var(--text-l); }
  .tool:hover { background: var(--accent-tint); color: var(--accent); }
  .lists { display: flex; gap: 2px; margin: 0 0 10px -8px; }
  .lists .tool { color: var(--muted); }
  .bold { font-weight: 700; }
  .italic { font-style: italic; font-family: Georgia, serif; }
  .underline { text-decoration: underline; }
  .strike { text-decoration: line-through; }
  .link, .clear { font-size: var(--text-m); }
  .equation { font-style: italic; font-family: Georgia, serif; }
  .clear { color: var(--muted); }
  .equation, .clear { margin-left: 6px; }
  .cite { font-size: var(--text-m); margin-left: 6px; color: var(--accent); font-weight: 500; }
  .shown :global(sup.cite) { color: var(--accent); font-size: 0.72em; font-weight: 600; padding: 0 1px; }
  .pop { position: absolute; z-index: 4; }
  .pop.under { top: 100%; left: 0; margin-top: 8px; }
  .pop.over { bottom: 100%; right: 0; margin-bottom: 4px; }
</style>
