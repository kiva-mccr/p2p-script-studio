<script lang="ts">
  import Icon from './Icon.svelte';
  import IcPencil from '@lucide/svelte/icons/pencil';
  import Notice from './Notice.svelte';
  // Settings › Help and helpers (AR-7, mock-up https://claude.ai/artifact/6Y2RReU2NkQMrcwL9pF9i5): the signs for people new to
  // the app, each with a switch and two working pictures of what it adds, Off and On (the user's standing rule,
  // 2026-12-10). The pictures are for trying: their names are made up and kept nowhere. A double-click on a picture,
  // anywhere but on a name, switches the helper to it.
  import { settingsAsk, tours } from '../lib/help.svelte';
  import { helpHidden, hideHelp } from '../lib/helptext';
  import { helpers, type Helper } from '../lib/helpers.svelte';
  import DotsPicture from './DotsPicture.svelte';
  import DropPicture from './DropPicture.svelte';
  import GripPicture from './GripPicture.svelte';
  import HoldPicture from './HoldPicture.svelte';
  import JoinPicture from './JoinPicture.svelte';
  import KeysPicture from './KeysPicture.svelte';
  import LearningPicture from './LearningPicture.svelte';
  import SpeakerPicture from './SpeakerPicture.svelte';
  import WheelPicture from './WheelPicture.svelte';
  import RowLengthPicture from './RowLengthPicture.svelte';
  import RowAddPicture from './RowAddPicture.svelte';
  import WikiToolsPicture from './WikiToolsPicture.svelte';
  import HelperEquations from './HelperEquations.svelte';

  // Opened from a helper's intro (HP-8, "Turn this helper off…"): that helper is lit and in view, with Learning mode
  // lit beside it and saying what it does to the helpers left on.
  // 'all' (the end of Meet the helpers, HP-9): the section's top, nothing lit.
  const lit = settingsAsk.helper === 'all' ? null : settingsAsk.helper;
  // Meet the helpers (TR-4, the user: "the helpers setting card needs a meet the helpers button"): Settings closes and
  // the helpers' cards play on the script that is open.
  let { onClose }: { onClose: () => void } = $props();
  $effect(() => {
    if (lit) document.querySelector(`#settings-helpers [data-helper="${lit}"]`)?.scrollIntoView({ block: 'center' });
    else if (settingsAsk.helper) document.getElementById('settings-helpers')?.scrollIntoView();
  });

  let hidingHelp = $state(helpHidden()); // Hide help text (AP-43), here since ST-1

  type Key = 'link' | 'branch';
  const START: Record<Key, string> = { link: 'River notes', branch: 'Shorter cut' };
  // The two pictures' names, [off, on], and the one being edited.
  let names = $state([{ ...START }, { ...START }]);
  let editing = $state<{ pic: number; key: Key } | null>(null);

  function field(input: HTMLInputElement) {
    input.focus();
    input.select();
  }
  function keep(pic: number, key: Key, typed: string) {
    if (editing?.pic !== pic || editing.key !== key) return; // already ended (Esc, or Enter before the blur)
    editing = null;
    names[pic][key] = typed.trim() || names[pic][key];
  }
  // A double-click on a picture's own ground picks it; on a name it edits the name, which is what the picture shows.
  function pick(e: MouseEvent, id: Helper, on: boolean) {
    if (!(e.target as Element).closest('.sample, .tile, .thing, input, textarea, button')) helpers.set(id, on);
  }
</script>

<!-- Learning mode (HP-6) has faded this helper's sign: said under its switch, which stays as the person set it. -->
{#snippet known(id: Helper)}
  {#if helpers.faded(id)}<small class="known">Faded by Learning mode: you have used this. It returns after about two months unused.</small>{/if}
  {#if lit === id && helpers.switched(id) && helpers.switched('learning')}<small class="learn">Learning mode is on (the first switch here): left on, this sign fades by itself once you know its gesture, and returns if you stop using it.</small>{/if}
  {#if lit === id && !helpers.switched(id)}<span class="undo"><Notice kind="note" small>Switched off. Its sign is gone; what it pointed at still works. <button class="link" onclick={() => helpers.set(id, true)}>Undo</button></Notice></span>{/if}
{/snippet}

{#snippet name(pic: number, key: Key)}
  <span class="line {key}">
    {#if editing?.pic === pic && editing.key === key}
      <input aria-label="New name" value={names[pic][key]} maxlength="40" size="12" data-hide {@attach field}
        onkeydown={(e) => {
          if (e.key === 'Enter') keep(pic, key, e.currentTarget.value);
          else if (e.key === 'Escape') (e.stopPropagation(), (editing = null));
        }}
        onblur={(e) => keep(pic, key, e.currentTarget.value)} />
    {:else}
      <!-- svelte-ignore a11y_no_static_element_interactions, a11y_no_noninteractive_tabindex -->
      <span class="sample" title="Double-click or F2 to rename" tabindex="0" data-hide={names[pic][key] === START[key] ? undefined : ''}
        ondblclick={() => (editing = { pic, key })} onkeydown={(e) => e.key === 'F2' && (editing = { pic, key })}>{names[pic][key]}</span>
      {#if pic}<button class="pen" aria-label="Rename {names[pic][key]}" title="Rename" onclick={() => (editing = { pic, key })}>
          <Icon of={IcPencil} size={12} /></button>{/if}
    {/if}
  </span>
{/snippet}

<h4>Help text</h4>
<label class="check"><input type="checkbox" checked={hidingHelp} onchange={(e) => hideHelp((hidingHelp = e.currentTarget.checked))} />
  <span>Hide help text<small>The grey lines that explain how things work. For people who know the app.</small></span></label>
<h4>Helpers</h4>
<p class="hint help">Signs for people new to the app. Switch off the ones you no longer need: everything they point at keeps working.</p>
{#if helpers.all}<button class="outline meet" onclick={() => (onClose(), tours.helpers++)}>Meet the helpers</button>{/if}
<label class="check all"><input type="checkbox" checked={helpers.all} onchange={(e) => helpers.setAll(e.currentTarget.checked)} />
  <span>Helpers {helpers.all ? 'on' : 'off'}<small>One switch for every sign below. Off, each keeps its own tick for when you switch back on.</small></span></label>
<label class="check" class:lit={!!lit} data-helper="learning"><input type="checkbox" checked={helpers.switched('learning')} disabled={!helpers.all} onchange={(e) => helpers.set('learning', e.currentTarget.checked)} />
  <span>Learning mode<small>{#if lit}While this is on, the helpers you leave on still come and go by themselves: a sign fades once you know its gesture and returns if you stop using it.{:else}Each time the app opens it works out which signs you still need. A sign fades once you have used what it points at three times, and returns if you then leave that unused for about two months. A helper you switch off stays off. Remembered by this browser alone.{/if}</small></span></label>
<div class="pics">
  {#each [0, 1] as pic (pic)}
    {@const cur = helpers.switched('learning') === !!pic}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pic" class:cur role="group" aria-label="Learning mode {pic ? 'on' : 'off'}: try it" ondblclick={(e) => pick(e, 'learning', !!pic)}>
      <span class="tag">{pic ? 'On' : 'Off'}{cur ? ' · in use' : ''}</span>
      <LearningPicture on={!!pic} />
    </div>
  {/each}
</div>
<label class="check" class:lit={lit === 'pencils'} data-helper="pencils"><input type="checkbox" checked={helpers.switched('pencils')} disabled={!helpers.all} onchange={(e) => helpers.set('pencils', e.currentTarget.checked)} />
  <span>Pencils beside names you can edit<small>Double-click always edits a name, and so does F2. The pencil shows where.</small>{@render known('pencils')}</span></label>
<div class="pics">
  {#each [0, 1] as pic (pic)}
    {@const cur = helpers.switched('pencils') === !!pic}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pic" class:cur role="group" aria-label="Pencils {pic ? 'on' : 'off'}: try it" ondblclick={(e) => pick(e, 'pencils', !!pic)}>
      <span class="tag">{pic ? 'On' : 'Off'}{cur ? ' · in use' : ''}</span>
      {@render name(pic, 'link')}
      {@render name(pic, 'branch')}
      <span class="say help">{pic ? 'Click a pencil, or double-click a name.' : 'No pencils. Double-click a name.'}</span>
    </div>
  {/each}
</div>
<label class="check" class:lit={lit === 'grip'} data-helper="grip"><input type="checkbox" checked={helpers.switched('grip')} disabled={!helpers.all} onchange={(e) => helpers.set('grip', e.currentTarget.checked)} />
  <span>A grip on files, and lit rows while you carry one<small>A file can be carried to another row to use it there too. This shows that it can, and where it can go.</small>{@render known('grip')}</span></label>
<div class="pics">
  {#each [0, 1] as pic (pic)}
    {@const cur = helpers.switched('grip') === !!pic}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pic" class:cur role="group" aria-label="File grip {pic ? 'on' : 'off'}: try it" ondblclick={(e) => pick(e, 'grip', !!pic)}>
      <span class="tag">{pic ? 'On' : 'Off'}{cur ? ' · in use' : ''}</span>
      <GripPicture on={!!pic} />
    </div>
  {/each}
</div>
<label class="check" class:lit={lit === 'dots'} data-helper="dots"><input type="checkbox" checked={helpers.switched('dots')} disabled={!helpers.all} onchange={(e) => helpers.set('dots', e.currentTarget.checked)} />
  <span>A ⋯ on things that have a menu<small>Right-click a row, a file, a timeline block or a comment for what it can do. The ⋯ opens the same menu, and the menu's last line says how to get the browser's.</small>{@render known('dots')}</span></label>
<div class="pics">
  {#each [0, 1] as pic (pic)}
    {@const cur = helpers.switched('dots') === !!pic}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pic" class:cur role="group" aria-label="Menu dots {pic ? 'on' : 'off'}: try it" ondblclick={(e) => pick(e, 'dots', !!pic)}>
      <span class="tag">{pic ? 'On' : 'Off'}{cur ? ' · in use' : ''}</span>
      <DotsPicture on={!!pic} />
    </div>
  {/each}
</div>
<label class="check" class:lit={lit === 'row-keys'} data-helper="row-keys"><input type="checkbox" checked={helpers.switched('row-keys')} disabled={!helpers.all} onchange={(e) => helpers.set('row-keys', e.currentTarget.checked)} />
  <span>Keys under the row you are typing in<small>Four keys add a row, move it, go from row to row and delete it. This lists them under the row that has the cursor.</small>{@render known('row-keys')}</span></label>
<!-- One over the other, as in the mock-up: the line of keys needs the width a row has. -->
<div class="pics wide">
  {#each [0, 1] as pic (pic)}
    {@const cur = helpers.switched('row-keys') === !!pic}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pic" class:cur role="group" aria-label="Row keys {pic ? 'on' : 'off'}: try it" ondblclick={(e) => pick(e, 'row-keys', !!pic)}>
      <span class="tag">{pic ? 'On' : 'Off'}{cur ? ' · in use' : ''}</span>
      <KeysPicture on={!!pic} />
    </div>
  {/each}
</div>
<label class="check" class:lit={lit === 'row-hold'} data-helper="row-hold"><input type="checkbox" checked={helpers.switched('row-hold')} disabled={!helpers.all} onchange={(e) => helpers.set('row-hold', e.currentTarget.checked)} />
  <span>“Hold to move”, and a faint grip on every row<small>A row can be dragged by its grip, or lifted by pressing and holding it until a ring fills. This shows the grip faintly on every row, and the words “Hold to move” beside the ring.</small>{@render known('row-hold')}</span></label>
<div class="pics">
  {#each [0, 1] as pic (pic)}
    {@const cur = helpers.switched('row-hold') === !!pic}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pic" class:cur role="group" aria-label="Hold to move {pic ? 'on' : 'off'}: try it" ondblclick={(e) => pick(e, 'row-hold', !!pic)}>
      <span class="tag">{pic ? 'On' : 'Off'}{cur ? ' · in use' : ''}</span>
      <HoldPicture on={!!pic} />
    </div>
  {/each}
</div>
<label class="check" class:lit={lit === 'drop-cells'} data-helper="drop-cells"><input type="checkbox" checked={helpers.switched('drop-cells')} disabled={!helpers.all} onchange={(e) => helpers.set('drop-cells', e.currentTarget.checked)} />
  <span>“Drop here” on every row while a file is dragged<small>A file from your computer can be dropped straight onto a row's Images &amp; files. This outlines every row's cell and says so the moment a file is over the page.</small>{@render known('drop-cells')}</span></label>
<div class="pics">
  {#each [0, 1] as pic (pic)}
    {@const cur = helpers.switched('drop-cells') === !!pic}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pic" class:cur role="group" aria-label="Drop here {pic ? 'on' : 'off'}: try it" ondblclick={(e) => pick(e, 'drop-cells', !!pic)}>
      <span class="tag">{pic ? 'On' : 'Off'}{cur ? ' · in use' : ''}</span>
      <DropPicture on={!!pic} />
    </div>
  {/each}
</div>
<label class="check" class:lit={lit === 'speaker-list'} data-helper="speaker-list"><input type="checkbox" checked={helpers.switched('speaker-list')} disabled={!helpers.all} onchange={(e) => helpers.set('speaker-list', e.currentTarget.checked)} />
  <span>A ▾ on the speaker, and “Type a letter to pick”<small>A click on a row's speaker opens the cast as a list, and a first letter typed on it picks without opening anything. This adds a ▾ after the name and a first line in the list that says so. It starts off.</small>{@render known('speaker-list')}</span></label>
<div class="pics">
  {#each [0, 1] as pic (pic)}
    {@const cur = helpers.switched('speaker-list') === !!pic}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pic" class:cur role="group" aria-label="Speaker arrow {pic ? 'on' : 'off'}: try it" ondblclick={(e) => pick(e, 'speaker-list', !!pic)}>
      <span class="tag">{pic ? 'On' : 'Off · how it starts'}{cur ? ' · in use' : ''}</span>
      <SpeakerPicture on={!!pic} />
    </div>
  {/each}
</div>
<label class="check" class:lit={lit === 'wheel-zoom'} data-helper="wheel-zoom"><input type="checkbox" checked={helpers.switched('wheel-zoom')} disabled={!helpers.all} onchange={(e) => helpers.set('wheel-zoom', e.currentTarget.checked)} />
  <span>“Wheel zooms · Shift+wheel scrolls” by the timeline's − +<small>Over the timeline a plain turn of the wheel zooms, gently, and Shift+wheel scrolls along it. This says so in small grey words beside − +.</small>{@render known('wheel-zoom')}</span></label>
<!-- One over the other: side by side the words had no room beside − +. -->
<div class="pics wide">
  {#each [0, 1] as pic (pic)}
    {@const cur = helpers.switched('wheel-zoom') === !!pic}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pic" class:cur role="group" aria-label="Wheel words {pic ? 'on' : 'off'}: try it" ondblclick={(e) => pick(e, 'wheel-zoom', !!pic)}>
      <span class="tag">{pic ? 'On' : 'Off'}{cur ? ' · in use' : ''}</span>
      <WheelPicture on={!!pic} />
    </div>
  {/each}
</div>
<label class="check" class:lit={lit === 'row-length'} data-helper="row-length"><input type="checkbox" checked={helpers.switched('row-length')} disabled={!helpers.all} onchange={(e) => helpers.set('row-length', e.currentTarget.checked)} />
  <span>A pencil on the timeline's voice-over boxes<small>A click on a row's box under the pictures changes how long the row lasts. This shows a pencil in place of its length while the pointer is over it.</small>{@render known('row-length')}</span></label>
<div class="pics">
  {#each [0, 1] as pic (pic)}
    {@const cur = helpers.switched('row-length') === !!pic}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pic" class:cur role="group" aria-label="Row length pencil {pic ? 'on' : 'off'}: try it" ondblclick={(e) => pick(e, 'row-length', !!pic)}>
      <span class="tag">{pic ? 'On' : 'Off'}{cur ? ' · in use' : ''}</span>
      <RowLengthPicture on={!!pic} />
    </div>
  {/each}
</div>
<label class="check" class:lit={lit === 'row-add'} data-helper="row-add"><input type="checkbox" checked={helpers.switched('row-add')} disabled={!helpers.all} onchange={(e) => helpers.set('row-add', e.currentTarget.checked)} />
  <span>The Add menu on a row's images and files<small>A row's Add in Write opens a menu: Choose a file…, Reuse a file…, Paste a link, Describe what to find. Off, it is the plain grey + Add that unfolds the same ways in the cell.</small>{@render known('row-add')}</span></label>
<div class="pics">
  {#each [0, 1] as pic (pic)}
    {@const cur = helpers.switched('row-add') === !!pic}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pic" class:cur role="group" aria-label="Row Add menu {pic ? 'on' : 'off'}: try it" ondblclick={(e) => pick(e, 'row-add', !!pic)}>
      <span class="tag">{pic ? 'On' : 'Off'}{cur ? ' · in use' : ''}</span>
      <RowAddPicture on={!!pic} />
    </div>
  {/each}
</div>
<label class="check" class:lit={lit === 'wiki-add'} data-helper="wiki-add"><input type="checkbox" checked={helpers.switched('wiki-add')} disabled={!helpers.all} onchange={(e) => helpers.set('wiki-add', e.currentTarget.checked)} />
  <span>The Add menu on a wiki page<small>Choose a file…, Reuse a file… and Build a calculator… sit in one Add menu by the page's title. Off, they are a row of buttons above it.</small>{@render known('wiki-add')}</span></label>
<div class="pics">
  {#each [0, 1] as pic (pic)}
    {@const cur = helpers.switched('wiki-add') === !!pic}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pic" class:cur role="group" aria-label="Wiki Add menu {pic ? 'on' : 'off'}: try it" ondblclick={(e) => pick(e, 'wiki-add', !!pic)}>
      <span class="tag">{pic ? 'On' : 'Off'}{cur ? ' · in use' : ''}</span>
      <WikiToolsPicture which="add" on={!!pic} />
    </div>
  {/each}
</div>
<label class="check" class:lit={lit === 'wiki-dots'} data-helper="wiki-dots"><input type="checkbox" checked={helpers.switched('wiki-dots')} disabled={!helpers.all} onchange={(e) => helpers.set('wiki-dots', e.currentTarget.checked)} />
  <span>A ⋯ menu on a wiki page<small>Versions and Save as a major version move from the line under the page's title into a ⋯ beside it (and the ways to add too, with the Add menu off).</small>{@render known('wiki-dots')}</span></label>
<div class="pics">
  {#each [0, 1] as pic (pic)}
    {@const cur = helpers.switched('wiki-dots') === !!pic}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pic" class:cur role="group" aria-label="Wiki ⋯ menu {pic ? 'on' : 'off'}: try it" ondblclick={(e) => pick(e, 'wiki-dots', !!pic)}>
      <span class="tag">{pic ? 'On' : 'Off'}{cur ? ' · in use' : ''}</span>
      <WikiToolsPicture which="dots" on={!!pic} />
    </div>
  {/each}
</div>
<label class="check" class:lit={lit === 'review-select'} data-helper="review-select"><input type="checkbox" checked={helpers.switched('review-select')} disabled={!helpers.all} onchange={(e) => helpers.set('review-select', e.currentTarget.checked)} />
  <span>Say how to comment in Review<small>The first time Review opens, a small card on the script's words says that selecting any text comments on it or suggests a change. Shown once.</small></span></label>
<label class="check" class:lit={lit === 'replies-ask'} data-helper="replies-ask"><input type="checkbox" checked={helpers.switched('replies-ask')} disabled={!helpers.all} onchange={(e) => helpers.set('replies-ask', e.currentTarget.checked)} />
  <span>Ask where Replies to you should show<small>The first time the script list's For me shows replies to your comments, a small card asks where they should live: above the scripts, in a tab of their own, or nowhere. Asked once; Settings › Script list changes it any time.</small></span></label>
<label class="check" class:lit={lit === 'pick-keys'} data-helper="pick-keys"><input type="checkbox" checked={helpers.switched('pick-keys')} disabled={!helpers.all} onchange={(e) => helpers.set('pick-keys', e.currentTarget.checked)} />
  <span>“Shift+click ticks a run” in Reuse a file<small>A click ticks a file and a second click unticks it; Ctrl+click does the same, and Shift+click ticks every file from the last one clicked. This says so in small grey words at the window's foot.</small>{@render known('pick-keys')}</span></label>
<label class="check" class:lit={lit === 'join'} data-helper="join"><input type="checkbox" checked={helpers.switched('join')} disabled={!helpers.all} onchange={(e) => helpers.set('join', e.currentTarget.checked)} />
  <span>Signs for joining versions in History<small>The filled dot can be dragged onto another version to join them. This makes that dot grow under the pointer, and adds a hand, a note, a line and glowing targets.</small>{@render known('join')}</span></label>
<div class="pics">
  {#each [0, 1] as pic (pic)}
    {@const cur = helpers.switched('join') === !!pic}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pic" class:cur role="group" aria-label="Join signs {pic ? 'on' : 'off'}: try it" ondblclick={(e) => pick(e, 'join', !!pic)}>
      <span class="tag">{pic ? 'On' : 'Off'}{cur ? ' · in use' : ''}</span>
      <JoinPicture on={!!pic} />
    </div>
  {/each}
</div>
<p class="hint help">Both pictures work, so you can feel the difference. A double-click on a picture switches to it.</p>
<HelperEquations />

<style>
  .meet { min-height: 36px; margin: 4px 0 2px; padding: 0 14px; }
  .check { display: flex; gap: 10px; align-items: flex-start; margin: 14px 0 10px; font-size: var(--text-l); line-height: 1.4; cursor: pointer; }
  .check input { width: 18px; height: 18px; margin: 1px 0 0; flex: none; accent-color: var(--accent); }
  .check.all { font-weight: 600; }
  .check.all small { font-weight: 400; }
  /* Helpers off (HP-7): each switch goes grey and keeps its tick; the pictures still work. */
  .check:has(input:disabled) { opacity: 0.5; cursor: default; }
  .check small { display: block; font-size: var(--text-m); color: var(--muted); }
  .check .known { margin-top: 2px; color: var(--accent-dark); }
  .check.lit { margin-left: -8px; margin-right: -8px; padding: 8px; border-radius: var(--radius-l); background: color-mix(in srgb, var(--accent) 10%, var(--ground)); }
  .check .undo, .check .learn { margin-top: 4px; color: var(--ink); }
  .undo .link { min-height: 0; padding: 0 2px; border: 0; background: none; font: inherit; font-weight: 600; color: var(--accent-dark); }
  .pics { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-left: 28px; }
  .pics.wide { grid-template-columns: minmax(0, 1fr); }
  .pic { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; min-width: 0; min-height: 124px; box-sizing: border-box; padding: 10px;
    border: 1.5px solid var(--line); border-radius: var(--radius-xl); background: color-mix(in srgb, var(--line) 35%, var(--ground)); font-size: var(--text-m); user-select: none; }
  .pic.cur { border-color: var(--accent); }
  .tag { font-size: var(--text-xs); font-weight: 600; color: var(--muted); }
  .cur .tag { color: var(--accent); }
  .line { display: inline-flex; align-items: center; gap: 2px; min-height: 26px; }
  .sample:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .sample { padding: 4px 9px; border-radius: var(--radius-m); background: var(--ground); border: 1px solid var(--line); cursor: default; }
  .branch .sample { border-color: currentColor; border-radius: var(--pill); color: var(--accent); font-weight: 600; }
  .line input { padding: 3px 8px; border: 1px solid var(--accent); border-radius: var(--radius-m); background: var(--ground); color: var(--ink); font: inherit; }
  .pen { min-height: 0; padding: 4px; border: 0; border-radius: var(--radius-s); background: none; color: var(--muted); line-height: 0; }
  .pen:hover { color: var(--ink); background: var(--line); }
  .say { margin-top: auto; font-size: var(--text-s); color: var(--muted); }
  @media (max-width: 640px) { .pics { grid-template-columns: 1fr; margin-left: 0; } }
</style>
