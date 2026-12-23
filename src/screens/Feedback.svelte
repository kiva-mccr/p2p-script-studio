<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('write', 110, { target: 'feedback', title: 'Feedback mode', text: 'Feedback… turns the pointer into a picker: click the part it\'s about (outlined in orange), write what\'s wrong, and send it with a picture of that part, the script\'s words covered.', show: 'feedback' });
</script>

<script lang="ts">
  import Notice from './Notice.svelte';
  import { shows } from '../lib/opening.svelte';
  import { glide } from '../lib/glide';
  import { keys } from '../lib/keys';
  import { tick, untrack } from 'svelte';
  import { big, feedback } from '../lib/help.svelte';
  import { describe, onScrollbar, partOf, placePanel, ringBox, stripFoot, issueBody, issueTitle, issueUrl, plainText, type Env, type Part } from '../lib/feedback';
  import { makePictures, warmPictures } from '../lib/feedbackshot';
  import { parseRoute } from '../lib/route';
  import { withMarks, type Mark } from '../lib/drawn';
  import MarkPicture from './MarkPicture.svelte';

  // Feedback mode (AP-48, board 71): Feedback… in the ? menu of the top bar (SB-5), click the part that's the trouble, write a
  // note, and open GitHub's new issue page filled in (the picture is copied to paste in). Nothing is sent by the app.

  let mode = $state<'off' | 'picking' | 'paused' | 'open'>('off');
  shows('panel: Feedback', () => mode === 'open');
  let hover = $state<DOMRect | null>(null);
  let picked: Element | null = null;
  let rect = $state<DOMRect | null>(null);
  let part = $state<Part | null>(null);
  let note = $state('');
  let withPicture = $state(true);
  let cover = $state(true);
  let withName = $state(false);
  // Both pictures (covered and not) are taken once per pick, from the same moment: the ticks only choose (issue #244).
  type Shot = { blob: Blob; url: string } | 'making' | 'failed' | null;
  let shots = $state<{ covered: Shot; plain: Shot }>({ covered: null, plain: null });
  const shot = $derived(withPicture ? shots[cover ? 'covered' : 'plain'] : null);
  const picture = $derived(shot && typeof shot === 'object' ? shot : null);
  const making = $derived(shot === 'making');
  const pictureFailed = $derived(shot === 'failed');
  // Rings and lines drawn on the picture to point at the spot (AP-78): on both pictures, cleared with them.
  let marks = $state<Mark[]>([]);
  let done = $state<'' | 'sent' | 'sent-alone' | 'copied' | 'failed'>('');
  let box = $state<HTMLTextAreaElement>();
  let made = 0; // which pick the pictures are for, so a slow one never replaces a newer one

  // Started from the ? menu in the top bar (SB-5): it raises feedback.asked.
  let seenAsk = feedback.asked;
  $effect(() => {
    if (feedback.asked === seenAsk) return;
    seenAsk = feedback.asked;
    untrack(() => (mode === 'off' ? start() : again()));
  });

  const ours = (t: EventTarget | null) => t instanceof Element && !!t.closest('[data-feedback-ui]');
  // The page's own scroll bar (lib/glide.ts) still scrolls while picking; a box's bar is picked.
  const left = (t: EventTarget | null) => ours(t) || (t instanceof Element && !!t.closest('.glide-page'));

  // KP-93: the pill sits clear of the timeline's controls (lib/feedback.ts `stripFoot`), placed again whenever the page
  // changes (a drawer opens or folds, a timeline comes with a tab or a script) or the window resizes; once a frame.
  let foot = $state(16);
  let pill = $state<HTMLElement>();
  $effect(() => {
    if (!pill) return;
    const el = pill;
    let asked = 0;
    const place = () => (asked ||= requestAnimationFrame(() => ((asked = 0), (foot = stripFoot(el.offsetWidth, el.offsetHeight)))));
    place();
    const changes = new MutationObserver(place);
    changes.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    addEventListener('resize', place);
    return () => (changes.disconnect(), removeEventListener('resize', place), cancelAnimationFrame(asked));
  });

  function start() {
    if (mode !== 'off') return stop();
    mode = 'picking';
    hover = null;
    // The big example is public, so nothing needs covering and naming it helps (Kiva, 2026-12-10); a tick changed
    // stays until Feedback is closed.
    cover = !big.open;
    withName = big.open;
    warmPictures();
  }

  // The note belongs to one piece of feedback: once it's sent or copied, or the panel is closed, the next starts
  // empty. Pick again before sending keeps it (the person is only changing the part).
  function again() {
    if (done) note = '';
    mode = 'picking';
    rect = null;
    done = '';
  }

  function stop() {
    mode = 'off';
    hover = null;
    picked = null;
    rect = null;
    done = '';
    note = '';
    clearPictures();
  }

  function clearPictures() {
    made++;
    for (const s of [shots.covered, shots.plain]) if (s && typeof s === 'object') URL.revokeObjectURL(s.url);
    shots = { covered: null, plain: null };
    marks = [];
  }

  // While picking, the page's own clicks and keys are held back: the click only says which part. Use the page (or U)
  // pauses it (issue #354, board 94): the page works as usual, Shift+click included, until Pick (or U) again. It
  // replaced holding Shift (AP-49), which took Shift+click away from links.
  const typing = (t: EventTarget | null) =>
    t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  const isU = (e: KeyboardEvent) => e.code === 'KeyU' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e.target);

  function pause() {
    mode = mode === 'picking' ? 'paused' : 'picking';
    hover = null;
  }

  $effect(() => {
    if (mode !== 'picking') return;
    const move = (e: PointerEvent) => {
      hover = e.target instanceof Element && !left(e.target) ? partOf(e.target).getBoundingClientRect() : null;
    };
    const hold = (e: Event) => {
      if (left(e.target)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const m = e as MouseEvent;
      if (e.type === 'pointerdown' && m.target instanceof Element && onScrollbar(m.target, m.clientX, m.clientY)) {
        keepScroll(m.target);
        pick(m.target);
      }
    };
    const click = (e: MouseEvent) => {
      if (left(e.target)) return;
      hold(e);
      if (e.target instanceof Element) pick(partOf(e.target));
    };
    const held = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'dblclick', 'auxclick', 'contextmenu'];
    // Away to another browser tab or window, the outline under the pointer goes: it came back stale (Kiva, 2026-12-10).
    const away = () => (hover = null);
    addEventListener('pointermove', move, true);
    addEventListener('blur', away);
    held.forEach((t) => addEventListener(t, hold, true));
    addEventListener('click', click, true);
    document.documentElement.classList.add('feedback-picking');
    return () => {
      removeEventListener('pointermove', move, true);
      removeEventListener('blur', away);
      held.forEach((t) => removeEventListener(t, hold, true));
      removeEventListener('click', click, true);
      document.documentElement.classList.remove('feedback-picking');
    };
  });

  // Esc stops and U switches, while picking or paused; every other key is the page's.
  // A capture layer (lib/keys.ts), on top while it lasts: a window's own Esc never hears it.
  $effect(() => {
    if (mode !== 'picking' && mode !== 'paused') return;
    return keys.on({
      '*': (e) => {
        if (e.key !== 'Escape' && !isU(e)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.key === 'Escape') stop();
        else if (!e.repeat) pause();
        return true;
      },
    }, { capture: true });
  });

  // A press on a scroll bar (the timeline's, issue #252) drags it whatever preventDefault says, and no click follows:
  // it picks at once, and the bar is put back where it was until the button is let go. Scroll events come a frame
  // late, so the last of a drag can land after the release: it is put back once more and watched a little longer,
  // until the next press.
  function keepScroll(el: Element) {
    const left = el.scrollLeft, top = el.scrollTop;
    const back = () => el.scrollTo(left, top);
    const end = () => {
      el.removeEventListener('scroll', back);
      removeEventListener('pointerdown', end, true);
    };
    const release = () => {
      removeEventListener('pointerup', release, true);
      removeEventListener('blur', release);
      back();
      addEventListener('pointerdown', end, true);
      setTimeout(end, 300);
    };
    el.addEventListener('scroll', back);
    addEventListener('pointerup', release, true);
    addEventListener('blur', release);
  }

  // The tour's Feedback step (issue #202) shows the mode in use: the strip, and the orange outline on a row on screen,
  // as if the pointer were over it. Nothing is caught, so the tour's buttons keep working.
  // Played through (Kiva's pick, 2026-12-07): a pointer moves from the strip to the row, the outline comes on, it
  // clicks, and a sample Feedback box opens beside the row, then the step waits. With reduced motion, the end at once.
  let demo = $state<DOMRect | null>(null);
  let demoPart = $state<Part | null>(null);
  // TR-5 (Kiva's ask): the sample box shows the real picture of the row, words covered, as it would be sent.
  let demoRow = $state.raw<Element | null>(null);
  let demoShot = $state<string | null>(null);
  let stage = $state<'start' | 'move' | 'click' | 'open'>('start');
  const showing = $derived(feedback.tour === 'feedback' && mode === 'off');
  $effect(() => {
    if (!showing) return;
    const row0 = untrack(roomyRow);
    const place = () => untrack(() => {
      const row = row0?.isConnected ? row0 : rowOnScreen();
      demo = row?.getBoundingClientRect() ?? null;
      demoRow = row ?? null;
      demoPart ??= row ? describe(row, location.hash) : null;
    });
    place();
    addEventListener('scroll', place, true);
    addEventListener('resize', place);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    stage = still ? 'open' : 'start';
    const timers = still ? [] : [setTimeout(() => (stage = 'move'), 80), setTimeout(() => (stage = 'click'), 1100), setTimeout(() => (stage = 'open'), 1400)];
    return () => {
      removeEventListener('scroll', place, true);
      removeEventListener('resize', place);
      timers.forEach(clearTimeout);
      demo = demoPart = demoRow = null;
    };
  });
  $effect(() => {
    if (stage !== 'open' || !demoRow) return;
    let url = '', live = true;
    makePictures(demoRow).covered.then((blob) => void (live && (demoShot = url = URL.createObjectURL(blob))), () => {});
    return () => ((live = false), url && URL.revokeObjectURL(url), (demoShot = null));
  });
  // The pointer starts on the strip, and lands on the row's first words.
  const pointer = $derived(!demo ? null : stage === 'start' ? { x: 120, y: innerHeight - foot - 20 }
    : { x: demo.left + Math.min(demo.width * 0.3, 360), y: demo.top + Math.min(demo.height / 2, 44) });
  // The sample box sits at the row's right, clear of the tour's card (marked data-tour-avoid, the card goes elsewhere).
  const STRIP_ROOM = $derived(foot + 64); // the pill's height and its place off the foot, with a gap
  let demoW = $state(440);
  let demoH = $state(360);
  const demoStyle = $derived.by(() => {
    if (!demo) return '';
    // …and above the strip, so its buttons stay in sight.
    const at = placePanel(demo, { width: demoW, height: demoH }, { width: innerWidth, height: innerHeight - STRIP_ROOM });
    return `left: ${Math.max(16, Math.min(demo.right - demoW, innerWidth - demoW - 16))}px; top: ${Math.max(16, at.top)}px;`;
  });

  // The tour's row: one in sight with room above or below it for the tour's card (which may sit over the top bar, but
  // not over the strip), a whole one first. If none has, the nearest row is scrolled to just under the card's room: a
  // tall row at the top of a short window left the card nowhere to go but over the strip (flaky on a 720 px window).
  function roomyRow(): Element | undefined {
    // The tour's card with what it keeps clear: its own 217 px, the outline's 3 and the tour's 6 round the row, a gap of
    // 12 each side. The floor is the pill's own top, worked out now: the pill is placed a frame later, and 240 px under
    // a floor 20 px too low left a row 2 px short, so the tour cut the outline's foot off (RM-1's shorter rows, 2026-12-23).
    const CARD = 250, EDGE = 16; // how near the window's top it may go
    const pad = getComputedStyle(document.documentElement);
    const top = parseFloat(pad.scrollPaddingTop) || 0;
    const floor = pill ? innerHeight - stripFoot(pill.offsetWidth, pill.offsetHeight) - pill.offsetHeight : innerHeight - STRIP_ROOM;
    const rows = [...document.querySelectorAll('[data-tour="row"]')].map((el) => ({ el, r: el.getBoundingClientRect() }));
    const room = ({ r }: { r: DOMRect }) => r.top - EDGE >= CARD || floor - r.bottom >= CARD;
    const inSight = rows.filter(({ r }) => r.bottom > top && r.top < floor);
    const found = inSight.find((x) => x.r.top >= top && x.r.bottom <= floor && room(x)) ?? inSight.find((x) => x.r.top >= top && room(x));
    if (found) return found.el;
    const near = [...rows].sort((a, b) => Math.abs(a.r.top - EDGE - CARD) - Math.abs(b.r.top - EDGE - CARD))[0];
    if (!near) return undefined;
    scrollBy({ top: near.r.top - EDGE - CARD, behavior: 'instant' });
    return near.el;
  }

  // The first row wholly between the top bar and the timeline's drawer (html's scroll padding), else any row in sight.
  function rowOnScreen(): Element | undefined {
    const pad = getComputedStyle(document.documentElement);
    const top = parseFloat(pad.scrollPaddingTop) || 0, bottom = innerHeight - (parseFloat(pad.scrollPaddingBottom) || 0);
    const rows = [...document.querySelectorAll('[data-tour="row"]')];
    const at = (el: Element) => el.getBoundingClientRect();
    return rows.find((el) => at(el).top >= top && at(el).bottom <= bottom) ?? rows.find((el) => at(el).bottom > top && at(el).top < bottom);
  }

  // The picked part keeps its outline as the page scrolls or the window changes size, and the outline goes with the
  // part's tab: Write is moved out of the page while another tab shows (TS-1, lib/aside.ts), with no scroll to say so,
  // so a change to the page is watched too (once a frame at most), and the outline comes back with the tab.
  $effect(() => {
    if (mode !== 'open') return;
    const place = () => (rect = picked?.isConnected ? picked.getBoundingClientRect() : null);
    let frame = 0;
    const soon = () => (frame ||= requestAnimationFrame(() => ((frame = 0), place())));
    const changes = new MutationObserver(soon);
    changes.observe(document.body, { childList: true, subtree: true });
    addEventListener('scroll', place, true);
    addEventListener('resize', place);
    return () => {
      changes.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener('scroll', place, true);
      removeEventListener('resize', place);
    };
  });

  async function pick(el: Element) {
    picked = el;
    rect = el.getBoundingClientRect();
    part = describe(el, location.hash);
    hover = null;
    if (done) note = '';
    done = '';
    mode = 'open';
    clearPictures();
    drawPictures();
    await tick();
    box?.focus();
  }

  // Taken when the part is picked, or when Add a picture is first ticked after that; never again for the same pick.
  function drawPictures() {
    if (!withPicture || !picked || shots.covered || shots.plain) return;
    const n = made;
    const taking = makePictures(picked);
    for (const kind of ['covered', 'plain'] as const) {
      shots[kind] = 'making';
      taking[kind].then(
        (blob) => { if (n === made) shots[kind] = { blob, url: URL.createObjectURL(blob) }; },
        () => { if (n === made) shots[kind] = 'failed'; },
      );
    }
  }

  function env(): Env {
    const named = withName ? { script: parseRoute(location.hash).join('/') || undefined, page: location.hash || '#/' } : {};
    return { version: __VERSION__, ua: navigator.userAgent, width: innerWidth, height: innerHeight, ...named };
  }

  async function send() {
    if (!part) return;
    let pasted = false;
    if (withPicture && picture) {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': withMarks(picture.blob, marks) })]);
        pasted = true;
      } catch {
        // Clipboard blocked: the issue goes without the picture.
      }
    }
    window.open(issueUrl(issueTitle(part), issueBody(note, part, env(), pasted)), '_blank', 'noopener');
    done = pasted ? 'sent' : 'sent-alone';
  }

  async function copy() {
    if (!part) return;
    try {
      await navigator.clipboard.writeText(plainText(issueTitle(part), issueBody(note, part, env(), false)));
      done = 'copied';
    } catch {
      done = 'failed';
    }
  }

  // Beside the part, always whole on screen (placePanel): it is measured once drawn, and placed again as it grows.
  let panelW = $state(440);
  let panelH = $state(360);
  const panelStyle = $derived.by(() => {
    const at = placePanel(rect, { width: panelW, height: panelH }, { width: innerWidth, height: innerHeight });
    return `left: ${at.left}px; top: ${at.top}px;`;
  });
</script>

<!-- tour: the tour's Feedback step's outline (issue #328): under the tour's card, lit by the tour's hole. -->
{#snippet ring(r: DOMRect, tour = false, faint = false)}
  {@const b = ringBox(r, { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight })}
  <div class="ring" class:tour class:faint data-feedback-ring data-tour={tour ? 'feedback' : undefined} aria-hidden="true" style:left="{b.left}px" style:top="{b.top}px" style:width="{b.width}px" style:height="{b.height}px"></div>
{/snippet}

{#snippet strip(paused = false)}
  {#if paused}
    <p><b>Feedback paused:</b> the page works as usual · <span class="help">U or Pick goes back · Esc stops</span></p>
    <button type="button" class="primary" onclick={pause}>Pick</button>
  {:else}
    <p><b>Feedback:</b> click a part · <span class="help">U uses the page · Esc stops</span></p>
    <button type="button" class="outline use" onclick={pause}>Use the page</button>
  {/if}
  <button type="button" class="outline" onclick={stop}>Stop</button>
{/snippet}

{#if mode === 'picking'}
  <div bind:this={pill} style:bottom="{foot}px" class="strip" role="status" data-feedback-ui>{@render strip()}</div>
  {#if hover}{@render ring(hover)}{/if}
{:else if mode === 'paused'}
  <!-- The page's menus close on a press anywhere (on window): a press on the strip stops there, so one opened while
       paused stays open to be picked. -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div bind:this={pill} style:bottom="{foot}px" class="strip paused" role="status" data-feedback-ui onpointerdown={(e) => e.stopPropagation()}>{@render strip(true)}</div>
{:else if showing}
  <!-- Shown by the tour (issue #202): inert, the tour's own card does the talking. -->
  <div bind:this={pill} style:bottom="{foot}px" class="strip" data-tour-clear inert>{@render strip()}</div>
  {#if demo}
    {@render ring(demo, true, stage === 'start' || stage === 'move')}
    {#if pointer}
      <svg class="pointer" class:clicking={stage === 'click'} class:moving={stage !== 'start'} aria-hidden="true" width="22" height="26" viewBox="0 0 22 26"
        style:left="{pointer.x}px" style:top="{pointer.y}px"><path d="M2 2 L2 20 L7 15.5 L10.5 23.5 L14 22 L10.5 14 L17 14 Z" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" /></svg>
    {/if}
    <!-- A sample of the box that opens on a click: inert, nothing in it works. -->
    <section class="panel demo" class:shown={stage === 'open'} inert data-tour-avoid aria-label="Feedback, a sample" style={demoStyle} bind:offsetWidth={demoW} bind:offsetHeight={demoH}>
      <div class="top"><h2>Feedback on: row {demoPart?.row ?? 1}</h2></div>
      <div class="note">What's wrong, or what could be better?
        <p class="typed">The play button is hard to see on my screen. Could it be bigger?</p>
      </div>
      <div class="extras">
        <!-- The row's picture, its words covered (grey bars until it is made). -->
        {#if demoShot}<div class="picture shot" aria-hidden="true"><img src={demoShot} alt="" /></div>
        {:else}<div class="picture covered" aria-hidden="true"><span></span><span></span><span class="short"></span></div>{/if}
        <div class="ticks">
          <label><input type="checkbox" checked /> Add a picture of this part</label>
          <label><input type="checkbox" checked /> Cover the script's words and names</label>
        </div>
      </div>
      <div class="actions">
        <button type="button" class="primary">{__SEALED__ ? 'Copy' : 'Open on GitHub'}</button>
        <button type="button" class="link">Cancel</button>
      </div>
    </section>
  {/if}
{/if}

{#if mode === 'open' && part}
  {#if rect}{@render ring(rect)}{/if}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <section {@attach glide} class="panel" aria-label="Feedback" data-feedback-ui style={panelStyle} bind:offsetWidth={panelW} bind:offsetHeight={panelH}
    onkeydown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); stop(); } }}>
    <div class="top">
      <h2>Feedback on: {part.label}{part.row ? `, row ${part.row}` : ''}</h2>
      <button type="button" class="again" onclick={again}>Pick again</button>
    </div>
    <label class="note">What's wrong, or what could be better?
      <textarea {@attach glide} rows="3" bind:value={note} bind:this={box}></textarea>
    </label>
    <div class="extras">
      {#if withPicture}
        <div class="picture">
          {#if picture}<MarkPicture src={picture.url} bind:marks />
          {:else if making}<span>Making the picture…</span>
          {:else if pictureFailed}<span>The picture couldn't be made.</span>{/if}
        </div>
        {#if picture}
          <p class="draw"><span class="help">Click to ring the spot, or drag to draw.</span>
            {#if marks.length}<button type="button" class="link" onclick={() => (marks = marks.slice(0, -1))}>Undo</button>
              <button type="button" class="link" onclick={() => (marks = [])}>Clear</button>{/if}</p>
        {/if}
      {/if}
      <div class="ticks">
        <label><input type="checkbox" bind:checked={withPicture} onchange={drawPictures} /> Add a picture of this part</label>
        <label><input type="checkbox" bind:checked={cover} disabled={!withPicture} /> Cover the script's words and names</label>
        <label><input type="checkbox" bind:checked={withName} /> Say which script</label>
      </div>
    </div>
    <div class="actions">
      {#if __SEALED__}
        <!-- The sealed app opens no website (SE-10): the note is copied, to pass on by hand. -->
        <button type="button" class="primary" onclick={copy}>Copy</button>
      {:else}
        <button type="button" class="primary" onclick={send} disabled={making}>Open on GitHub</button>
        <button type="button" class="outline" onclick={copy}>Copy instead</button>
      {/if}
      <button type="button" class="link" onclick={stop}>{done ? 'Close' : 'Cancel'}</button>
    </div>
    {#if done === 'sent'}<Notice kind="done">GitHub opened in a new tab with your note filled in. The picture is copied: click in the issue's box and press Ctrl+V, then Submit new issue.</Notice>
    {:else if done === 'sent-alone'}<Notice kind="done">GitHub opened in a new tab with your note filled in. Press Submit new issue there.</Notice>
    {:else if done === 'copied'}<Notice kind="done">Copied. Paste it into Teams or an email to whoever looks after the app.</Notice>
    {:else if done === 'failed'}<Notice>Couldn't copy.{__SEALED__ ? '' : ' Try Open on GitHub instead.'}</Notice>{/if}
    {#if !__SEALED__}<p class="help">GitHub is public. Nothing from the script goes in unless you tick it, and you see it all on GitHub before you submit.</p>{/if}
  </section>
{/if}

<style>
  :global(html.feedback-picking), :global(html.feedback-picking *) { cursor: crosshair !important; }
  /* KP-93: a slim pill in the bottom-left corner, `bottom` from stripFoot (clear of the timeline). */
  .strip { position: fixed; z-index: var(--z-feedback); left: 16px; max-width: calc(100% - 32px);
    box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; padding: 4px 4px 4px 14px;
    border: 1px solid var(--accent-line); border-radius: var(--radius-xl); background: var(--accent-tint); font-size: var(--text-l); box-shadow: var(--pop-shadow); }
  .strip p { flex: 0 1 auto; margin: 0; color: var(--ink-2); }
  .strip b { color: var(--ink); font-weight: 600; }
  .strip button { min-height: 36px; }
  .strip .outline { border-color: var(--accent-line); }
  .strip .use { color: var(--accent); }
  .strip.paused { border-color: var(--line-strong); background: var(--surface); }
  .strip.paused .outline { border-color: var(--line-strong); }
  .ring { position: fixed; z-index: calc(var(--z-feedback) - 1); box-sizing: border-box; border: 2px solid var(--flag-mark); border-radius: var(--radius-s); pointer-events: none; }
  .ring.tour { z-index: calc(var(--z-tour) - 1); transition: opacity 0.15s; }
  .ring.faint { opacity: 0; }
  .pointer { position: fixed; z-index: calc(var(--z-feedback) + 2); pointer-events: none; filter: drop-shadow(0 1px 2px var(--black-a30)); }
  .pointer.moving { transition: left 0.9s cubic-bezier(0.4, 0, 0.2, 1), top 0.9s cubic-bezier(0.4, 0, 0.2, 1), transform 0.15s; }
  .pointer.clicking { transform: scale(0.85); }
  .pointer path { fill: var(--flag-mark); } /* the orange of Feedback's outline (TR-5) */
  .picture.shot img { display: block; max-width: 100%; max-height: 140px; }
  .typed { margin: 0; min-height: 66px; padding: 8px 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); font-size: var(--text-l); line-height: 1.5; color: var(--ink); }
  .panel.demo { opacity: 0; transform: translateY(6px); transition: opacity 0.2s, transform 0.2s; }
  .panel.demo.shown { opacity: 1; transform: none; }
  .picture.covered { flex-direction: column; align-items: stretch; gap: 8px; padding: 14px; height: 80px; justify-content: center; }
  .picture.covered span { display: block; height: 8px; border-radius: var(--radius-s); background: var(--line-strong); }
  .picture.covered span.short { width: 60%; }
  @media (prefers-reduced-motion: reduce) { .pointer.moving, .panel.demo, .ring.tour { transition: none; } }
  .panel { position: fixed; z-index: calc(var(--z-feedback) + 1); width: min(440px, calc(100% - 32px)); max-height: calc(100vh - 16px); overflow: auto;
    box-sizing: border-box; display: flex; flex-direction: column; gap: 12px; padding: 16px; border: 1px solid var(--line);
    border-radius: var(--radius-2xl); background: var(--ground); box-shadow: var(--pop-shadow); font-size: var(--text-l); text-align: left; }
  .top { display: flex; align-items: baseline; gap: 8px; }
  h2 { flex: 1; margin: 0; font-size: var(--text-l); font-weight: 600; overflow-wrap: anywhere; }
  .again { min-height: 32px; padding: 0 6px; border: 0; background: none; color: var(--accent); font-size: var(--text-m); white-space: nowrap; }
  .note { display: flex; flex-direction: column; gap: 6px; font-size: var(--text-m); color: var(--muted); }
  textarea { box-sizing: border-box; width: 100%; padding: 8px 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-l);
    font: 14px/1.5 inherit; font-family: inherit; color: var(--ink); resize: vertical; }
  .extras { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-start; }
  .picture { flex: none; width: 100%; min-height: 60px; display: flex; align-items: center; justify-content: center;
    border: 1px solid var(--line); border-radius: var(--radius-m); background: var(--surface); font-size: var(--text-s); color: var(--muted); text-align: center; }
  .draw { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; width: 100%; min-height: 28px; margin: -6px 0 0; font-size: var(--text-s); }
  .draw .link { min-height: 28px; padding: 0; font-size: var(--text-m); }
  .ticks { display: flex; flex-direction: column; gap: 2px; font-size: var(--text-m); color: var(--ink-2); }
  .ticks label { display: flex; align-items: center; gap: 8px; min-height: 32px; }
  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .actions .primary { min-height: 40px; padding: 0 16px; font-size: var(--text-l); }
  .actions .outline { min-height: 40px; }
  .actions .link { min-height: 40px; }
  .help { margin: 0; font-size: var(--text-s); line-height: 1.5; color: var(--muted); }
</style>
