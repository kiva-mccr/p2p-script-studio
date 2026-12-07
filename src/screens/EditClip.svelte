<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { glide } from '../lib/glide';
  import { NO_EDIT, corners, editedLength, readTime, sizeName, snapRect, timeText, type ClipEdit, type Crop, type Point } from '../lib/clipedit';
  import EditedVideo from './EditedVideo.svelte';
  import Speed from './Speed.svelte';

  // Edit a video (AS-5, mock-up agreed by the user): cut, speed, sound, direction and crop (a rectangle, or four
  // corners straightened out, as a document scanner does). The file is never changed: Done, ×, Esc or a click outside
  // hands the edit to the row, which writes it on the file's line (one Ctrl+Z takes it back).
  let { name, url, row, start, onDone, onNotice }: {
    name: string; url: string; row: number; start: ClipEdit | null; onDone: (edit: ClipEdit) => void; onNotice: (message: string) => void;
  } = $props();

  let edit = $state<ClipEdit>({ ...NO_EDIT });
  onMount(() => (edit = structuredClone($state.snapshot(start) ?? NO_EDIT)));
  const finish = () => onDone($state.snapshot(edit));

  // The whole file, shown paused at `scrub` while the cut and crop are set; ▶ plays it as edited.
  let stage = $state<HTMLVideoElement>();
  let raw = $state(0);
  let size = $state({ width: 16, height: 9 });
  let scrub = $state(0);
  let playing = $state(false);
  let stageW = $state(0), stageH = $state(0);
  async function loaded() {
    const v = stage!;
    size = { width: v.videoWidth || 16, height: v.videoHeight || 9 };
    if (!Number.isFinite(v.duration)) {
      const found = new Promise<void>((done) => v.addEventListener('durationchange', () => done(), { once: true }));
      v.currentTime = 1e9;
      await Promise.race([found, new Promise((done) => setTimeout(done, 3000))]);
    }
    raw = Number.isFinite(v.duration) ? v.duration : 0;
    scrub = edit.from ?? 0;
    v.currentTime = scrub;
    void strip();
  }
  $effect(() => {
    if (stage && raw) stage.currentTime = Math.min(scrub, raw);
  });
  // Zoom (the user, 2026-12-07): the stage's picture drawn 1× to 4× its size, scrolled inside the stage; − and +, or
  // Ctrl + the wheel, keep the middle of what's in view where it is.
  const ZOOMS = [1, 1.5, 2, 3, 4];
  let zoom = $state(1);
  let view = $state<HTMLElement>();
  function zoomTo(next: number, at?: { x: number; y: number }) {
    next = Math.min(4, Math.max(1, next));
    if (!view || next === zoom) return;
    const ax = at?.x ?? stageW / 2, ay = at?.y ?? stageH / 2;
    const fx = (view.scrollLeft + ax) / (stageW * zoom), fy = (view.scrollTop + ay) / (stageH * zoom);
    zoom = next;
    requestAnimationFrame(() => view && view.scrollTo(fx * stageW * next - ax, fy * stageH * next - ay));
  }
  const step = (d: 1 | -1) => zoomTo(d > 0 ? (ZOOMS.find((z) => z > zoom + 0.01) ?? 4) : (ZOOMS.findLast((z) => z < zoom - 0.01) ?? 1));
  function wheel(e: WheelEvent) {
    if (!e.ctrlKey || !view) return;
    e.preventDefault();
    const box = view.getBoundingClientRect();
    zoomTo(zoom * (e.deltaY < 0 ? 1.25 : 0.8), { x: e.clientX - box.left, y: e.clientY - box.top });
  }
  // Where the picture sits in the (zoomed) stage (it fits inside, centred), for the crop's handles.
  const pic = $derived.by(() => {
    const w = stageW * zoom, h = stageH * zoom;
    const k = Math.min(w / size.width, h / size.height) || 0;
    const width = size.width * k, height = size.height * k;
    return { left: (w - width) / 2, top: (h - height) / 2, width, height };
  });

  // The magnifier (the user, 2026-12-07): while a corner is dragged (or moved with the keys), a round close-up of the
  // picture around it, four times its size on screen, with the crop's edges and a cross on the corner.
  const LOUPE = 140;
  let loupe = $state<number | null>(null); // the corner being placed
  let lens = $state<HTMLCanvasElement>();
  let scrollX = $state(0), scrollY = $state(0);
  const lensAt = $derived.by(() => {
    if (loupe === null || !quad) return null;
    const [x, y] = quad[loupe];
    const hx = pic.left + x * pic.width - scrollX, hy = pic.top + y * pic.height - scrollY;
    const left = Math.min(stageW - LOUPE - 6, Math.max(6, hx - LOUPE / 2));
    const top = hy - LOUPE - 24 >= 6 ? hy - LOUPE - 24 : Math.min(stageH - LOUPE - 6, hy + 24);
    return { left, top };
  });
  $effect(() => {
    const g = lens?.getContext('2d');
    if (!g || loupe === null || !quad || !stage) return;
    const [x, y] = quad[loupe];
    const vw = size.width, vh = size.height;
    const side = LOUPE / ((pic.width / vw) * 4); // the picture's pixels shown across the lens
    const sx = x * vw - side / 2, sy = y * vh - side / 2;
    const k = LOUPE / side;
    g.fillStyle = '#111';
    g.fillRect(0, 0, LOUPE, LOUPE);
    g.drawImage(stage, sx, sy, side, side, 0, 0, LOUPE, LOUPE);
    g.strokeStyle = '#fff';
    g.lineWidth = 1.5;
    g.beginPath();
    quad.forEach(([qx, qy], j) => (j ? g.lineTo : g.moveTo).call(g, (qx * vw - sx) * k, (qy * vh - sy) * k));
    g.closePath();
    g.stroke();
    g.strokeStyle = '#e0322b';
    g.beginPath();
    g.moveTo(LOUPE / 2 - 9, LOUPE / 2);
    g.lineTo(LOUPE / 2 + 9, LOUPE / 2);
    g.moveTo(LOUPE / 2, LOUPE / 2 - 9);
    g.lineTo(LOUPE / 2, LOUPE / 2 + 9);
    g.stroke();
  });

  // While it plays as edited, a red bar on the filmstrip follows the file's moment shown (backwards too); stopped, it
  // goes and the blue mark is where it was left (the user, 2026-12-07).
  let at = $state<number | null>(null);
  let watch = 0;
  function follow(v: HTMLVideoElement) {
    cancelAnimationFrame(watch);
    const tick = () => {
      at = v.currentTime;
      watch = requestAnimationFrame(tick);
    };
    tick();
  }
  $effect(() => {
    if (playing) return;
    cancelAnimationFrame(watch);
    at = null;
  });
  onDestroy(() => cancelAnimationFrame(watch));

  // The filmstrip: ten stills from a second, hidden copy of the file.
  const STILLS = 10;
  let shots = $state<HTMLCanvasElement[]>([]);
  async function strip() {
    const v = document.createElement('video');
    v.muted = true;
    v.preload = 'auto';
    v.src = url;
    await new Promise<void>((done) => ((v.onloadeddata = () => done()), (v.onerror = () => done()), setTimeout(done, 5000)));
    for (let i = 0; i < STILLS && raw; i++) {
      await new Promise<void>((done) => {
        v.onseeked = () => done();
        v.currentTime = Math.min(raw - 0.01, ((i + 0.5) / STILLS) * raw);
        setTimeout(done, 2000);
      });
      const c = shots[i];
      if (c && v.videoWidth) c.getContext('2d')?.drawImage(v, 0, 0, c.width, c.height);
    }
    v.removeAttribute('src');
    v.load();
  }

  // The cut: yellow ends on the strip, dragged, or times typed.
  const from = $derived(edit.from ?? 0);
  const to = $derived(edit.to ?? raw);
  const MIN = 0.1; // the shortest cut, in seconds
  function setCut(a: number, b: number) {
    a = Math.max(0, Math.min(a, raw - MIN));
    b = Math.min(raw, Math.max(b, a + MIN));
    edit.from = a > 0.005 ? Math.round(a * 100) / 100 : undefined;
    edit.to = b < raw - 0.005 ? Math.round(b * 100) / 100 : undefined;
  }
  let film = $state<HTMLElement>();
  function drag(which: 'from' | 'to') {
    return (e: PointerEvent) => {
      if (!raw || !film) return;
      e.preventDefault();
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      const box = film.getBoundingClientRect();
      const move = (m: PointerEvent) => {
        const t = Math.min(1, Math.max(0, (m.clientX - box.left) / box.width)) * raw;
        if (which === 'from') setCut(t, to);
        else setCut(from, t);
        scrub = which === 'from' ? from : to;
        playing = false;
      };
      const up = () => (removeEventListener('pointermove', move), removeEventListener('pointerup', up));
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
    };
  }
  function nudge(which: 'from' | 'to', e: KeyboardEvent) {
    const step = e.shiftKey ? 1 : 0.1;
    const d = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
    if (!d) return;
    e.preventDefault();
    if (which === 'from') setCut(from + d, to);
    else setCut(from, to + d);
    scrub = which === 'from' ? from : to;
  }
  function look(e: MouseEvent) {
    if (!raw || !film || (e.target as Element).closest('.end')) return;
    const box = film.getBoundingClientRect();
    scrub = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) * raw;
    playing = false;
  }
  function typed(which: 'from' | 'to', input: HTMLInputElement) {
    const t = readTime(input.value);
    if (t === null || t > raw + 0.005) {
      onNotice(`“${input.value}” isn't a time in this video (0:00 to ${timeText(raw)}).`);
      input.value = timeText(which === 'from' ? from : to);
      return;
    }
    if (which === 'from') setCut(t, to);
    else setCut(from, t);
    scrub = which === 'from' ? from : to;
    input.value = timeText(which === 'from' ? from : to);
  }

  // The crop: a rectangle (corners and the box dragged) or four corners anywhere (Flatten).
  // Each shape's crop is kept while the window is open (the user, 2026-12-07): back to Rectangle or Flatten brings back
  // where it was. Only the one picked is saved on Done.
  const kept: { rect?: Crop; flat?: Crop } = {};
  function cropAs(kind: 'none' | 'rect' | 'flat') {
    playing = false;
    const now = edit.crop;
    if (now?.kind === kind) return;
    if (now) kept[now.kind] = $state.snapshot(now) as Crop;
    if (kind === 'none') return void (edit.crop = undefined);
    const rect: Crop = { kind: 'rect', x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
    edit.crop = structuredClone(kept[kind] ?? (kind === 'rect' ? rect : { kind: 'flat', corners: corners(now ?? kept.rect ?? rect) }));
  }
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  // Moves corner i (or the whole rectangle, i = -1) to (x, y), in fractions of the picture.
  let free = false; // Alt held: no snapping
  let snapped = $state(''); // the rectangle's size while dragged, when it matches a part of the picture
  function place(i: number, x: number, y: number, grab: Point = [0, 0]) {
    const c = edit.crop;
    if (!c) return;
    if (c.kind === 'flat') {
      c.corners[i] = [clamp(x), clamp(y)];
      return;
    }
    let next: Extract<Crop, { kind: 'rect' }>;
    if (i < 0) {
      next = { kind: 'rect', x: clamp(Math.min(x - grab[0], 1 - c.w)), y: clamp(Math.min(y - grab[1], 1 - c.h)), w: c.w, h: c.h };
    } else {
      const [l, t, r, b] = [c.x, c.y, c.x + c.w, c.y + c.h];
      const nx = clamp(x), ny = clamp(y);
      const left = i === 0 || i === 3 ? Math.min(nx, r - 0.05) : l, right = i === 1 || i === 2 ? Math.max(nx, l + 0.05) : r;
      const top = i === 0 || i === 1 ? Math.min(ny, b - 0.05) : t, bottom = i === 2 || i === 3 ? Math.max(ny, t + 0.05) : b;
      next = { kind: 'rect', x: left, y: top, w: right - left, h: bottom - top };
    }
    if (!free) next = snapRect(next, i);
    Object.assign(c, { x: next.x, y: next.y, w: next.w, h: next.h });
    snapped = sizeName(next);
  }
  let over = $state<SVGSVGElement>();
  function grab(i: number) {
    return (e: PointerEvent) => {
      if (!over || !edit.crop) return;
      e.preventDefault();
      e.stopPropagation();
      const box = over.getBoundingClientRect();
      const at = (m: PointerEvent): Point => [(m.clientX - box.left) / box.width, (m.clientY - box.top) / box.height];
      const c = edit.crop;
      const [x0, y0] = at(e);
      const hold: Point = c.kind === 'rect' ? [x0 - c.x, y0 - c.y] : [0, 0];
      if (i >= 0) loupe = i;
      const move = (m: PointerEvent) => ((free = m.altKey), place(i, ...at(m), hold));
      const up = () => ((loupe = null), (snapped = ''), removeEventListener('pointermove', move), removeEventListener('pointerup', up));
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
    };
  }
  function keyMove(i: number, e: KeyboardEvent) {
    const step = e.shiftKey ? 0.05 : 0.01;
    const d: Point = e.key === 'ArrowLeft' ? [-step, 0] : e.key === 'ArrowRight' ? [step, 0] : e.key === 'ArrowUp' ? [0, -step] : e.key === 'ArrowDown' ? [0, step] : [0, 0];
    if (!d[0] && !d[1]) return;
    e.preventDefault();
    if (i >= 0) loupe = i;
    free = true; // the keys move exactly a step
    const p = corners(edit.crop!)[Math.max(0, i)];
    place(i, p[0] + d[0], p[1] + d[1], i < 0 ? [0, 0] : undefined);
    free = false;
    snapped = '';
  }
  const quad = $derived(edit.crop ? corners(edit.crop) : null);
  const quadPath = $derived(quad ? `M${quad.map(([x, y]) => `${x} ${y}`).join(' L')} Z` : '');
  const cornerNames = ['top left', 'top right', 'bottom right', 'bottom left'];

  const cropKind = $derived(edit.crop?.kind ?? 'none');
  const length = $derived(editedLength(edit, raw));
  // Always one decimal, in even-width digits: the lines never change width or rewrap as the cut is dragged.
  const secs = (n: number) => `${n.toFixed(1)} s`;

  function reset() {
    edit = { ...NO_EDIT };
    scrub = 0;
    playing = false;
  }
  function keys(e: KeyboardEvent) {
    if (e.key === 'Escape' && !(e.target instanceof HTMLInputElement && e.target.classList.contains('value'))) {
      e.stopPropagation();
      finish();
    }
  }
</script>

<svelte:window onkeydown={keys} />

<div {@attach glide} class="backdrop" role="presentation" onpointerdown={(e) => e.target === e.currentTarget && finish()}>
  <div class="window" role="dialog" aria-modal="true" aria-labelledby="edit-title" tabindex="-1" data-edit-clip>
    <div class="top">
      <h2 id="edit-title">Edit <span data-hide>{name}</span> <span class="row">· row {row}</span></h2>
      <button class="link" onclick={reset}>Reset to the whole video</button>
      <button class="close" aria-label="Close" onclick={finish}>×</button>
    </div>
    <div class="body">
      <div class="left">
        <div class="stage" bind:clientWidth={stageW} bind:clientHeight={stageH}>
          <div class="view" class:hidden={playing} bind:this={view} {@attach glide} onwheel={wheel}
            onscroll={() => view && ((scrollX = view.scrollLeft), (scrollY = view.scrollTop))}>
          <div class="sheet" style:width="{stageW * zoom}px" style:height="{stageH * zoom}px">
          <!-- svelte-ignore a11y_media_has_caption -->
          <video bind:this={stage} src={url} muted preload="auto" playsinline onloadedmetadata={loaded}></video>
          {#if !playing && quad}
            <svg bind:this={over} class="crop" viewBox="0 0 1 1" preserveAspectRatio="none" role="group" aria-label="Crop"
              style:left="{pic.left}px" style:top="{pic.top}px" style:width="{pic.width}px" style:height="{pic.height}px">
              <path d="M0 0H1V1H0Z {quadPath}" fill="rgba(0,0,0,0.55)" fill-rule="evenodd" />
              <!-- svelte-ignore a11y_no_static_element_interactions -->
              <path d={quadPath} class="edge" class:movable={cropKind === 'rect'} onpointerdown={cropKind === 'rect' ? grab(-1) : undefined} />
            </svg>
            {#each quad as [x, y], i (i)}
              <button class="handle" class:square={cropKind === 'rect'} aria-label="Crop’s {cornerNames[i]} corner"
                style:left="{pic.left + x * pic.width}px" style:top="{pic.top + y * pic.height}px"
                onpointerdown={grab(i)} onkeydown={(e) => keyMove(i, e)} onblur={() => (loupe = null)}></button>
            {/each}
          {/if}
          </div>
          </div>
          {#if playing}
            <EditedVideo {url} {edit} seconds={raw} label="{name}, as edited" onEnded={() => (playing = false)} onMedia={follow} />
          {/if}
          {#if lensAt}
            <canvas bind:this={lens} class="lens" width={LOUPE} height={LOUPE} aria-hidden="true"
              style:left="{lensAt.left}px" style:top="{lensAt.top}px"></canvas>
          {/if}
          <span class="tag">{playing ? 'Playing as edited' : snapped ? snapped : quad ? (cropKind === 'flat' ? 'Drag the dots onto the corners' : 'Drag the box or its corners') : `${timeText(scrub)}`}</span>
        </div>
        <div class="filmline">
          <button class="play" aria-label={playing ? 'Stop' : 'Play as edited'} onclick={() => (playing = !playing)} disabled={!raw}>
            {#if playing}<svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><rect x="2" y="2" width="10" height="10" fill="#fff" /></svg>
            {:else}<svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2L13 8L4 14Z" fill="#fff" /></svg>{/if}
          </button>
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <div class="film" bind:this={film} onclick={look}>
            {#each { length: STILLS } as _, i (i)}<canvas bind:this={shots[i]} width="96" height="54"></canvas>{/each}
            {#if raw}
              <span class="out" style:left="0" style:width="{(from / raw) * 100}%"></span>
              <span class="out" style:right="0" style:width="{((raw - to) / raw) * 100}%"></span>
              <span class="kept" style:left="{(from / raw) * 100}%" style:width="{((to - from) / raw) * 100}%">
                <button class="end start" aria-label="Cut’s start, {timeText(from)}" onpointerdown={drag('from')} onkeydown={(e) => nudge('from', e)}></button>
                <button class="end finish" aria-label="Cut’s end, {timeText(to)}" onpointerdown={drag('to')} onkeydown={(e) => nudge('to', e)}></button>
              </span>
              <span class="head" style:left="{(scrub / raw) * 100}%"></span>
              {#if at !== null}<span class="playing" style:left="{(Math.min(at, raw) / raw) * 100}%" aria-hidden="true"></span>{/if}
            {/if}
          </div>
        </div>
        <div class="times">
          <label>Cut from {#key from}<input value={timeText(from)} aria-label="Cut from" onchange={(e) => typed('from', e.currentTarget)} />{/key}</label>
          <label>to {#key to}<input value={timeText(to)} aria-label="Cut to" onchange={(e) => typed('to', e.currentTarget)} />{/key}</label>
          <span class="help num">{raw ? `${secs(to - from)} of ${secs(raw)} · drag the yellow ends` : 'Reading the video…'}</span>
          {#if raw}
            <span class="zoom" role="group" aria-label="Zoom" title="Zoom the picture (Ctrl + wheel), to place the crop closely">
              <button aria-label="Zoom out" disabled={zoom <= 1 || playing} onclick={() => step(-1)}>−</button>
              <span class="pct" aria-live="polite">{Math.round(zoom * 100)}%</span>
              <button aria-label="Zoom in" disabled={zoom >= 4 || playing} onclick={() => step(1)}>+</button>
            </span>
          {/if}
        </div>
      </div>

      <div class="right">
        <div class="part">
          <b>Crop</b>
          <span class="segs" role="group" aria-label="Crop">
            <button aria-pressed={cropKind === 'none'} class:on={cropKind === 'none'} onclick={() => cropAs('none')}>None</button>
            <button aria-pressed={cropKind === 'rect'} class:on={cropKind === 'rect'} onclick={() => cropAs('rect')}>Rectangle</button>
            <button aria-pressed={cropKind === 'flat'} class:on={cropKind === 'flat'} onclick={() => cropAs('flat')}>Flatten</button>
          </span>
          {#if cropKind === 'flat'}<span class="help">Drag the four dots onto the corners of the page, board or screen; it is straightened into a flat rectangle.</span>{/if}
          {#if cropKind === 'rect'}<span class="help">Snaps to halves, thirds and quarters of the picture; hold Alt to drag freely.</span>{/if}
        </div>
        <div class="part">
          <b>Speed</b>
          <Speed rate={edit.speed} onRate={(r) => (edit.speed = r)} label="Clip speed" named={false} {onNotice} />
        </div>
        <div class="part">
          <b>Sound</b>
          <span class="segs" role="group" aria-label="Sound">
            <button aria-pressed={!edit.muted} class:on={!edit.muted} onclick={() => (edit.muted = false)}>On</button>
            <button aria-pressed={edit.muted} class:on={edit.muted} onclick={() => (edit.muted = true)}>Muted</button>
          </span>
          <span class="help">Muted, its own sound stays out of the video export.</span>
        </div>
        <div class="part">
          <b>Direction</b>
          <span class="segs" role="group" aria-label="Direction">
            <button aria-pressed={!edit.reversed} class:on={!edit.reversed} onclick={() => (edit.reversed = false)}>Forward</button>
            <button aria-pressed={edit.reversed} class:on={edit.reversed} onclick={() => (edit.reversed = true)}>Reverse</button>
          </span>
          {#if edit.reversed}<span class="help">Played backwards without sound.</span>{/if}
        </div>
        {#if raw}<p class="sum" role="status">On the timeline: <b>{secs(length)}</b><span class="whole">The whole video is {secs(raw)}.</span></p>{/if}
      </div>
    </div>
    <div class="foot">
      <span class="help">Used by the row’s tile, the timeline and the exports. The file itself is never changed.</span>
      <button class="done" onclick={finish}>Done</button>
    </div>
  </div>
</div>

<style>
  button { font: inherit; cursor: pointer; }
  .backdrop { position: fixed; inset: 0; z-index: 20; display: flex; justify-content: center; align-items: flex-start;
    padding: 48px 16px; background: rgba(20, 20, 20, 0.25); overflow: auto; }
  .window { width: 100%; max-width: 940px; box-sizing: border-box; border-radius: 12px; background: var(--ground); box-shadow: 0 16px 48px rgba(0, 0, 0, 0.18); }
  .top { display: flex; align-items: center; gap: 12px; padding: 8px 8px 8px 20px; border-bottom: 1px solid #eee; }
  h2 { flex: 1; margin: 0; font-size: 16px; font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .row { font-weight: 400; font-size: 13px; color: var(--muted); }
  .link { border: 0; background: none; color: var(--accent); font-size: 13px; padding: 8px; }
  .close { min-width: 44px; min-height: 44px; border: 0; border-radius: 8px; background: none; color: var(--muted); font-size: 20px; }
  .body { display: flex; flex-wrap: wrap; gap: 24px; padding: 18px 20px; }
  .left { flex: 1 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
  .right { flex: 1 1 240px; display: flex; flex-direction: column; gap: 20px; font-size: 13px; }
  .stage { position: relative; width: 100%; aspect-ratio: 16 / 9; border-radius: 6px; overflow: hidden; background: #111; }
  .view { position: absolute; inset: 0; overflow: auto; }
  .view.hidden { visibility: hidden; }
  .sheet { position: relative; }
  .sheet > video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
  .lens { position: absolute; z-index: 3; width: 140px; height: 140px; border: 2px solid #fff; border-radius: 50%;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45); pointer-events: none; }
  .zoom { margin-left: auto; display: flex; align-items: center; gap: 2px; padding: 2px; border-radius: 8px; background: #e8e8e8;
    color: var(--ink); font-size: 12px; }
  .zoom button { width: 28px; height: 28px; padding: 0; border: 0; border-radius: 6px; background: none; color: var(--ink); font-size: 16px; }
  .zoom button:hover:not(:disabled) { background: #fff; }
  .zoom button:disabled { opacity: 0.4; cursor: default; }
  .pct { min-width: 38px; text-align: center; font-variant-numeric: tabular-nums; }
  .crop { position: absolute; overflow: visible; }
  .edge { fill: transparent; stroke: #fff; stroke-width: 2; vector-effect: non-scaling-stroke; }
  .edge.movable { cursor: move; }
  .handle { position: absolute; width: 18px; height: 18px; margin: -9px 0 0 -9px; padding: 0; border: 2px solid #fff; border-radius: 50%;
    background: var(--accent); cursor: grab; touch-action: none; }
  .handle.square { border-radius: 2px; background: #fff; border-color: var(--accent); }
  .handle:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
  .tag { position: absolute; left: 10px; top: 10px; padding: 2px 6px; border-radius: 4px; background: rgba(0, 0, 0, 0.72); color: #fff; font-size: 11px; pointer-events: none; }
  .filmline { display: flex; align-items: center; gap: 10px; }
  .play { flex: none; display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; padding: 0; border: 0; border-radius: 50%; background: var(--accent); }
  .play:disabled { opacity: 0.5; cursor: default; }
  .film { position: relative; flex: 1; display: flex; gap: 2px; height: 44px; border-radius: 4px; overflow: hidden; background: #222; cursor: pointer; }
  .film canvas { flex: 1; min-width: 0; height: 100%; }
  .out { position: absolute; top: 0; bottom: 0; background: rgba(255, 255, 255, 0.75); pointer-events: none; }
  .kept { position: absolute; top: 0; bottom: 0; box-sizing: border-box; border: 3px solid #f2b705; border-radius: 4px; pointer-events: none; }
  .end { position: absolute; top: -3px; bottom: -3px; width: 12px; padding: 0; border: 0; background: #f2b705; cursor: ew-resize; pointer-events: auto; touch-action: none; }
  .end.start { left: -3px; border-radius: 4px 0 0 4px; }
  .end.finish { right: -3px; border-radius: 0 4px 4px 0; }
  .end:focus-visible { outline: 2px solid var(--accent); }
  .head { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: var(--accent); pointer-events: none; }
  .playing { position: absolute; top: 0; bottom: 0; width: 3px; margin-left: -1.5px; background: #e0322b; box-shadow: 0 0 0 1px #fff; pointer-events: none; }
  .times { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding-left: 42px; font-size: 13px; color: var(--muted); }
  .times label { display: flex; align-items: center; gap: 6px; }
  .times input { width: 66px; min-height: 30px; box-sizing: border-box; padding: 0 6px; border: 1px solid var(--line-strong); border-radius: 6px;
    font: inherit; font-variant-numeric: tabular-nums; color: var(--ink); }
  .part { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .help { font-size: 12px; color: var(--muted); line-height: 1.4; }
  .segs { display: inline-flex; gap: 2px; padding: 3px; border-radius: 10px; background: #e8e8e8; }
  .segs button { min-height: 28px; padding: 0 10px; border: 0; border-radius: 8px; background: none; font-size: 12px; font-weight: 500; }
  .segs button.on { background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
  .sum { margin: auto 0 0; padding: 10px 12px; border-radius: 8px; background: #eef2fb; color: var(--accent-dark); line-height: 1.4; font-variant-numeric: tabular-nums; }
  .sum .whole { display: block; color: var(--muted); font-size: 12px; }
  .num { font-variant-numeric: tabular-nums; }
  .foot { display: flex; align-items: center; gap: 12px; padding: 12px 20px; border-top: 1px solid #eee; }
  .foot .help { flex: 1; }
  .done { min-height: 36px; padding: 0 18px; border: 0; border-radius: 6px; background: var(--accent); color: #fff; font-size: 14px; }
</style>
