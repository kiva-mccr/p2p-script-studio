<script lang="ts">
  import { focusNow } from '../lib/focusnow';
  import IcBookmark from '@lucide/svelte/icons/bookmark';
  import Icon from './Icon.svelte';
  import IcChevronRight from '@lucide/svelte/icons/chevron-right';
  import PersonDot from './PersonDot.svelte';
  import Notice from './Notice.svelte';
  import { glide } from '../lib/glide';
  import { acts } from '../lib/acts';
  import type { Attachment, Field, Note, Thread } from '../lib/comments';
  import { grow } from '../lib/slide';
  import { ago } from '../lib/when';
  import { who } from '../lib/who.svelte';
  import AttachBox from './AttachBox.svelte';
  import Attached from './Attached.svelte';
  import Spin from './Spin.svelte';
  import MarkdownBox from './MarkdownBox.svelte';
  import NoteText from './NoteText.svelte';
  import type { RowPeek } from '../lib/replyquote';
  import { math, toHtml } from '../lib/format';
  import LineChange from './LineChange.svelte';
  import { asking, type LessonKit } from '../lib/lessons.svelte';
  import { keepTyped, typedOf } from '../lib/typed';
  import { untrack } from 'svelte';

  // One comment or suggestion with its replies, as a card: reply, resolve and reopen, accept or reject with Undo, and
  // edit or delete your own (RV-7), put on hold and take off hold (RV-19). Shared by Review and Write's Comments panel (RV-13).
  let {
    t,
    dir,
    me,
    where,
    gone,
    leaving = null,
    quote, onRow, peek,
    active,
    recent = false,
    undoResolve = false,
    use,
    lesson,
    onActivate,
    onAdd,
    onApply,
    onDecided,
    onHeld = () => {},
    onGone,
  }: {
    t: Thread;
    dir: FileSystemDirectoryHandle; // files on comments (RV-11) are read from the script's folder
    me: string; // this person's name: Edit and Delete show on what they wrote
    where: string; // "row 3", or "row 3, Dialogue"
    gone: boolean; // its quote is no longer in the row
    // Its words typed over in the cell still being typed in (CM-2): faded, with the old and new words it will be
    // resolved with when the cell is left.
    leaving?: [string, string] | null;
    // Words pasted from the script go into a reply as a quote of their row (CM-7, lib/replyquote.ts), and a quote's
    // row button takes Write there (`onRow`).
    quote?: (text: string) => string | null;
    onRow?: (row: string) => void; peek?: (row: string) => RowPeek | null; // and a pasted row link's hover card (RL-1)
    active: boolean; // the one being read: its quote is marked darker
    recent?: boolean; // decided, resolved or put on hold here just now: kept in place with Undo
    undoResolve?: boolean; // Resolve keeps it in place with Undo (Write, RV-13) instead of moving it to Resolved (Review)
    // Write only (RV-12): "Use in script" on its files copies one into its row (number and Files lines); `from` is
    // "Sam's comment" or "Ana's reply", shown under the new chip.
    use?: { row: number; lines: string[]; add: (item: Attachment, from: string) => Promise<boolean> };
    lesson?: LessonKit; // the bookmark in its corner: save it to the wiki as a lesson (WL-1)
    onActivate: (e: MouseEvent) => void; // any click on the card
    onAdd: (note: Omit<Note, 'v' | 'id' | 'when' | 'who'>, files?: File[]) => Promise<boolean>;
    onApply: (row: string, field: Field, from: string, to: string) => boolean;
    onDecided: (id: string) => void; // accepted, rejected (or resolved, with undoResolve)
    onHeld?: (id: string) => void; // put on hold: kept in place with Undo for a few seconds (RV-19)
    onGone: (id: string, deleted: boolean) => void; // deleted (kept in place with Undo) or brought back
  } = $props();

  const suggestion = $derived(t.comment.kind === 'suggestion');
  // A reply or an edit left open when the card last went from the page (its tab moved to the other side, its side
  // folded: lib/typed.md) is open again, as it was.
  const typed = untrack(() => typedOf(t.comment.id));
  let replying = $state(typed?.replying ?? false);
  let reply = $state(typed?.reply ?? '');
  let replyFiles = $state<File[]>(typed?.replyFiles ?? []);
  let whyShown = $state(false); // a suggestion's reason (#242) starts folded to one line

  // Editing your own (RV-7): one comment, suggestion or reply at a time, in place.
  let editing = $state(typed?.editing ?? '');
  let edit = $state(typed?.edit ?? '');
  let editKept = $state<Attachment[]>(typed?.editKept ?? []); // files the edited one keeps (RV-11)
  let editFiles = $state<File[]>(typed?.editFiles ?? []); // and new ones
  $effect(() => keepTyped(t.comment.id, replying || editing ? { replying, reply, replyFiles: [...replyFiles], editing, edit, editKept: $state.snapshot(editKept), editFiles: [...editFiles] } : null));
  let editMissing = $state('');
  const mine = (n: Note) => n.who === me && !t.resolved;

  // The action being written (AP-75): its button shows a spinner and "Resolving…", and none can be pressed meanwhile.
  let busy = $state('');
  async function add(what: string, entry: Omit<Note, 'v' | 'id' | 'when' | 'who'>, files?: File[]): Promise<boolean> {
    if (busy) return false;
    busy = what;
    try {
      return await onAdd(entry, files);
    } finally {
      busy = '';
    }
  }
  const using = (n: Note) => use && { row: use.row, lines: use.lines, add: (item: Attachment) => use.add(item, `${n.who}'s ${n.kind === 'reply' ? 'reply' : 'comment'}`) };

  function startEdit(n: Note) {
    editing = n.id;
    edit = (n.kind === 'suggestion' ? n.replace : n.text) ?? '';
    editKept = n.files ?? [];
    editFiles = [];
    editMissing = '';
  }

  async function saveEdit(e: SubmitEvent, n: Note) {
    e.preventDefault();
    const isSuggestion = n.kind === 'suggestion';
    const now = isSuggestion ? edit : edit.trim();
    if (isSuggestion) {
      if (!now.trim()) return void (editMissing = 'Write something first, or Delete it.');
      if (now === n.quote) return void (editMissing = 'Change the text first.');
      if (now === n.replace) return void (editing = '');
      if (await add('save', { kind: 'edit', about: n.id, replace: now })) editing = '';
      return;
    }
    const filesChanged = editFiles.length > 0 || editKept.length !== (n.files ?? []).length;
    if (!now && !editKept.length && !editFiles.length) return void (editMissing = 'Write something first, or Delete it.');
    if (now === n.text && !filesChanged) return void (editing = '');
    const entry = { kind: 'edit' as const, about: n.id, text: now, ...(filesChanged ? { files: editKept } : {}) };
    if (await add('save', entry, editFiles)) editing = '';
  }

  async function remove(n: Note) {
    if (await add(`delete ${n.id}`, { kind: 'delete', about: n.id })) (editing = ''), onGone(n.id, true);
  }

  async function restore(n: Note) {
    if (await add(`undelete ${n.id}`, { kind: 'undelete', about: n.id })) onGone(n.id, false);
  }

  async function decide(accept: boolean) {
    const { row = '', field = 'dialogue', quote = '', replace = '' } = t.comment;
    if (accept && !onApply(row, field, quote, replace)) return;
    if (await add(accept ? 'accept' : 'reject', { kind: accept ? 'accept' : 'reject', about: t.comment.id })) onDecided(t.comment.id);
  }

  async function hold() {
    if (await add('hold', { kind: 'hold', about: t.comment.id })) onHeld(t.comment.id);
  }

  async function resolve() {
    if ((await add('resolve', { kind: 'resolve', about: t.comment.id })) && undoResolve) onDecided(t.comment.id);
  }

  const reopen = () => add('reopen', { kind: 'reopen', about: t.comment.id });

  // Undo an accept puts the old words back; either way it is open again.
  async function undo() {
    const { row = '', field = 'dialogue', quote = '', replace = '' } = t.comment;
    if (t.decision === 'accepted' && !onApply(row, field, replace, quote)) return;
    await add('reopen', { kind: 'reopen', about: t.comment.id });
  }

  async function sendReply(e: SubmitEvent) {
    e.preventDefault();
    if (!reply.trim() && !replyFiles.length) return;
    if (await add('reply', { kind: 'reply', about: t.comment.id, text: reply.trim() }, replyFiles)) (replying = false), (reply = ''), (replyFiles = []);
  }

  // What the card can do (AR-7b, lib/acts.md): its right-click menu, the buttons it shows now and no others.
  const cardActs = () => {
    if (busy || editing || replying) return [];
    const open = !t.resolved && !t.held;
    const decided = suggestion && !!t.decision;
    const own = open && !decided && mine(t.comment);
    return [
      open && !decided && suggestion && { name: 'Accept', run: () => void decide(true) },
      open && !decided && suggestion && { name: 'Reject', run: () => void decide(false) },
      (open ? !decided : !!t.held && !recent) && { name: 'Reply', run: startReply },
      open && !decided && !suggestion && { name: 'Resolve', run: () => void resolve() },
      open && !decided && { name: 'Put on hold', run: () => void hold() },
      !!t.held && !recent && { name: 'Take off hold', run: () => void reopen() },
      !t.held && !decided && t.resolved && !(recent && undoResolve) && { name: 'Reopen', run: () => void reopen() },
      '-' as const,
      own && { name: 'Edit', run: () => startEdit(t.comment) },
      own && { name: 'Delete', run: () => void remove(t.comment), danger: true },
      '-' as const,
      !!lesson && !lesson.saved && { name: 'Save as a lesson', run: startLesson },
      !!lesson?.saved && !!lesson.open && { name: 'Open the lesson', run: () => lesson?.open?.() },
    ];
  };

  // Save as a lesson (WL-1): the window (drawn by the Editor, `asking`) asks for the lesson; once saved the bookmark has a + and opens it (Write).
  const lessoning = $derived(!!asking.kit && asking.id === t.comment.id);
  const startLesson = () => void (lesson && ((asking.kit = lesson), (asking.id = t.comment.id)));
  function bookmark(e: MouseEvent) {
    e.stopPropagation();
    if (!lesson) return;
    if (!lesson.saved) startLesson();
    else lesson.open?.();
  }

  let replyFocus = $state(false); // Reply puts the cursor in its box, a reply kept open doesn't take it (KP-94)
  function startReply() {
    replyFocus = replying = true;
    (reply = ''), (replyFiles = []);
  }
</script>

{#if t.deleted}
  <p class="card deleted" data-id={t.comment.id}>{suggestion ? 'Suggestion' : 'Comment'} deleted. <button disabled={!!busy} class:busy={busy === `undelete ${t.comment.id}`} class="link inline" onclick={() => restore(t.comment)}>{@render act(`undelete ${t.comment.id}`, 'Undo', 'Undoing…')}</button></p>
{:else}
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<article class="card" data-id={t.comment.id} class:active class:done={t.resolved} class:held={t.held && !recent} class:leaving={!!leaving} aria-label="{suggestion ? 'Suggestion' : 'Comment'} by {t.comment.who}"
  onclick={onActivate} {@attach acts(cardActs)}>
  <div class="who"><span class="head" title="{t.comment.who} · {where}"><PersonDot name={t.comment.who} /> <strong data-hide>{t.comment.who}</strong> <span>· {where}</span></span><span class="corner">{#if lesson}{@render mark(lesson)}{/if}{@render time(t.comment)}</span></div>
  <!-- It came into this branch with a join (HI-4d): the branch it was made in. -->
  {#if t.comment.from}<span class="from">from <span data-hide>{t.comment.from}</span></span>{/if}
  {#if t.back}<p class="back-tag">Back from hold · put on hold by <span data-hide>{t.back}</span></p>{/if}
  {#if leaving}
    <p class="was leaving-note"><span class="was-head">Resolves when you leave this cell:</span> <s data-hide>{leaving[0]}</s>{#if leaving[1]}{' → '}<span data-hide>{leaving[1]}</span>{/if}</p>
  {:else if gone && !t.decision && !t.gone && !t.change}<p class="quiet">On text that has since changed: “<span data-hide>{t.comment.quote}</span>”</p>{/if}
  {#if editing === t.comment.id}
    {#if t.comment.quote}<blockquote data-hide style:border-left-color={who.line(t.comment.who) || null}>{t.comment.quote}</blockquote>{/if}
    {@render editor(t.comment, suggestion ? 'Replace with' : 'Edit comment')}
  {:else if suggestion}
    <p class="text">Replace “<span class="old" data-hide>{t.comment.quote}</span>” with “<span class="new" data-hide>{t.comment.replace}</span>”.</p>
    {#if t.comment.text}
      <button type="button" class="why" class:open={whyShown} aria-expanded={whyShown} onclick={() => (whyShown = !whyShown)}>
        <span class="chev"><Icon of={IcChevronRight} /></span><span class="why-text"><b>Why:</b> <span data-hide use:math={t.comment.text}>{@html toHtml(t.comment.text)}</span></span>
      </button>
    {/if}
  {:else}
    {#if t.comment.text}<div class="text" data-hide><NoteText text={t.comment.text} onrow={onRow} {peek} /></div>{/if}
    {#if t.comment.files?.length}<Attached {dir} files={t.comment.files} use={using(t.comment)} row={t.comment.row} />{/if}
  {/if}
  {#if t.resolved && t.gone}
    <!-- Resolved by deleting its row or replacing its words (RV-24): what was there is kept. -->
    <div class="was">
      <span class="was-head">{t.gone.why === 'deleted' ? `Row ${t.gone.n}, as it was when deleted:` : 'The words it was on were changed:'}</span>
      <s data-hide>{t.gone.was}</s>{#if t.gone.why === 'replaced' && t.gone.now}{' → '}<span data-hide>{t.gone.now}</span>{/if}
    </div>
  {/if}
  {#if t.resolved && t.change}<LineChange change={t.change} by={t.by ?? ''} />{/if}
  {#each t.replies as r (r.id)}
    {#if r.deleted}
      <p class="reply quiet">Reply deleted. <button disabled={!!busy} class:busy={busy === `undelete ${r.id}`} class="link inline" onclick={() => restore(r)}>{@render act(`undelete ${r.id}`, 'Undo', 'Undoing…')}</button></p>
    {:else}
      <div class="reply">
        <div class="who"><span><PersonDot name={r.who} size="s" /> <strong data-hide>{r.who}</strong></span><span class="when">{@render time(r)}{#if mine(r) && editing !== r.id}<button class="link inline" onclick={() => startEdit(r)}>Edit</button><button disabled={!!busy} class:busy={busy === `delete ${r.id}`} class="link inline" onclick={() => remove(r)}>{@render act(`delete ${r.id}`, 'Delete', 'Deleting…')}</button>{/if}</span></div>
        {#if editing === r.id}{@render editor(r, 'Edit reply')}{:else}{#if r.text}<div class="text" data-hide><NoteText text={r.text} onrow={onRow} {peek} /></div>{/if}{#if r.files?.length}<Attached {dir} files={r.files} use={using(r)} row={t.comment.row} />{/if}{/if}
      </div>
    {/if}
  {/each}
  {#if editing === t.comment.id}
    <!-- Its own edit box is open above: no other actions until Save or Cancel. -->
  {:else if replying}
    <form class="reply-form" onsubmit={sendReply} in:grow>
      {#snippet buttons()}
        <button disabled={!!busy} class:busy={busy === 'reply'} class="primary small" type="submit">{@render act('reply', 'Reply', 'Sending…')}</button>
        <button class="link" type="button" onclick={() => (replying = false)}>Cancel</button>
      {/snippet}
      <AttachBox {dir} bind:files={replyFiles} actions={buttons}><MarkdownBox bind:value={reply} label="Reply" lines={2} autofocus={replyFocus} onpaste={quote} /></AttachBox>
    </form>
  {:else}
    {#if t.held && !recent}<p class="quiet">On hold · <span data-hide>{t.held.who}</span>, {ago(Date.parse(t.held.when))}</p>{/if}
    <div class="actions">
      {#if t.held && recent}
        <span class="decided">On hold.</span>
        <button disabled={!!busy} class:busy={busy === 'reopen'} class="link" onclick={reopen}>{@render act('reopen', 'Undo', 'Undoing…')}</button>
      {:else if t.held}
        <button disabled={!!busy} class:busy={busy === 'reopen'} class="outline" onclick={reopen}>{@render act('reopen', 'Take off hold', 'Taking off hold…')}</button>
        <button class="link" onclick={startReply}>Reply</button>
      {:else if suggestion && t.decision}
        <span class="decided">{t.decision === 'accepted' ? 'Accepted. The script is updated.' : 'Rejected. The original stays.'}</span>
        <button disabled={!!busy} class:busy={busy === 'reopen'} class="link" onclick={undo}>{@render act('reopen', 'Undo', 'Undoing…')}</button>
      {:else if suggestion && !t.resolved}
        <button disabled={!!busy} class:busy={busy === 'accept'} class="primary small" onclick={() => decide(true)}>{@render act('accept', 'Accept', 'Accepting…')}</button>
        <button disabled={!!busy} class:busy={busy === 'reject'} class="outline" onclick={() => decide(false)}>{@render act('reject', 'Reject', 'Rejecting…')}</button>
        <button class="link" onclick={startReply}>Reply</button>
        <button disabled={!!busy} class:busy={busy === 'hold'} class="link" onclick={hold}>{@render act('hold', 'Put on hold', 'Putting on hold…')}</button>
        {@render own()}
      {:else if !t.resolved}
        <button class="outline" onclick={startReply}>Reply</button>
        <button disabled={!!busy} class:busy={busy === 'resolve'} class="link" onclick={resolve}>{@render act('resolve', 'Resolve', 'Resolving…')}</button>
        <button disabled={!!busy} class:busy={busy === 'hold'} class="link" onclick={hold}>{@render act('hold', 'Put on hold', 'Putting on hold…')}</button>
        {@render own()}
      {:else if recent && undoResolve}
        <span class="decided">Resolved.</span>
        <button disabled={!!busy} class:busy={busy === 'reopen'} class="link" onclick={reopen}>{@render act('reopen', 'Undo', 'Undoing…')}</button>
      {:else}
        {#if t.gone}<span class="quiet gone"><span>{#if t.gone.why === 'deleted'}Resolved when <span data-hide>{t.gone.who}</span> deleted the row{:else}Resolved when the words were replaced{/if} · {ago(Date.parse(t.gone.when))}</span></span>{/if}
        <button disabled={!!busy} class:busy={busy === 'reopen'} class="link" onclick={reopen}>{@render act('reopen', 'Reopen', 'Reopening…')}</button>
      {/if}
    </div>
  {/if}
</article>
{/if}

{#snippet own()}
  {#if mine(t.comment) && editing !== t.comment.id}
    <span class="own">
      <button class="link compact" onclick={() => startEdit(t.comment)}>Edit</button>
      <button disabled={!!busy} class:busy={busy === `delete ${t.comment.id}`} class="link compact" onclick={() => remove(t.comment)}>{@render act(`delete ${t.comment.id}`, 'Delete', 'Deleting…')}</button>
    </span>
  {/if}
{/snippet}

{#snippet mark(kit: LessonKit)}
  <!-- WL-1 (Kiva's pick): a plain bookmark, a bookmark with a + once saved. Before the time, not after it: the ⋯ helper
       (HP-1) sits in the card's top right corner. -->
  {@const label = kit.saved ? (kit.open ? 'Saved as a lesson: open it' : 'Saved as a lesson in the wiki') : 'Save as a lesson'}
  <button class="bookmark" class:saved={!!kit.saved} aria-label={label} title={label} aria-expanded={kit.saved ? undefined : lessoning}
    aria-disabled={!!kit.saved && !kit.open} onclick={bookmark}>
    <Icon of={IcBookmark} size={16} on={!!kit.saved} />
  </button>
{/snippet}

{#snippet act(key: string, text: string, doing: string)}{#if busy === key}<Spin />{doing}{:else}{text}{/if}{/snippet}

{#snippet time(n: Note)}
  {ago(Date.parse(n.when))}{#if n.edited}<span title="Edited {ago(Date.parse(n.edited))}"> · edited</span>{/if}
{/snippet}

<!-- The edit box (RV-7): in place, Save and Cancel; Esc cancels. -->
{#snippet editor(n: Note, name: string)}
  <form class="reply-form" novalidate onsubmit={(e) => saveEdit(e, n)}>
    {#snippet typing()}
      {#if n.kind === 'suggestion'}
        <!-- The new words are the script's own, not a comment: a plain box (LM-3). -->
        <textarea {@attach glide} bind:value={edit} oninput={() => (editMissing = '')} onkeydown={(e) => e.key === 'Escape' && (editing = '')}
          aria-label={name} rows="3" {@attach focusNow}></textarea>
      {:else}
        <MarkdownBox bind:value={edit} oninput={() => (editMissing = '')} onescape={() => (editing = '')} label={name} lines={n.kind === 'reply' ? 2 : 3} autofocus onpaste={quote} />
      {/if}
      {#if editMissing}<Notice small>{editMissing}</Notice>{/if}
    {/snippet}
    {#snippet buttons()}
      <button disabled={!!busy} class:busy={busy === 'save'} class="primary small" type="submit">{@render act('save', 'Save', 'Saving…')}</button>
      <button class="link" type="button" onclick={() => (editing = '')}>Cancel</button>
    {/snippet}
    {#if n.kind === 'suggestion'}
      {@render typing()}
      <div class="actions">{@render buttons()}</div>
    {:else}
      <!-- Editing can take files off or add new ones (RV-11, with RV-7). -->
      <AttachBox {dir} bind:files={editFiles} bind:kept={editKept} actions={buttons}>{@render typing()}</AttachBox>
    {/if}
  </form>
{/snippet}

<style>
  .card { display: flex; flex-direction: column; gap: 10px; padding: 16px; border: 1px solid var(--line); border-radius: var(--radius-xl); background: var(--white); }
  /* The one being read (RV-20): a blue outline and tint that stand out, not just a pale border. */
  .card.active { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent), 0 0 0 5px var(--accent-tint-strong); background: var(--accent-tint); }
  .card.done { background: var(--surface); }
  /* Its words typed over (CM-2, pick B): faded in place, all but what it will be resolved with. */
  .card.leaving > :not(.leaving-note) { opacity: 0.45; transition: opacity 0.3s; }
  .card.held { border-style: dashed; border-color: var(--line-strong); background: var(--surface); }
  .back-tag { align-self: flex-start; margin: 0; padding: 2px 8px; border-radius: var(--radius-xl); background: var(--flag-tint); font-size: var(--text-s); color: var(--warn-ink); }
  .who { display: flex; justify-content: space-between; gap: 8px; font-size: var(--text-m); color: var(--muted); }
  .who strong { color: var(--ink); font-weight: 600; }
  /* One line, never wrapped (KP: Kiva 12-22): too narrow, the end is cut with … and the title shows it whole. */
  .head { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .from { display: block; width: fit-content; margin-top: 4px; padding: 1px 8px; border: 1px solid var(--flag-mark); border-radius: var(--pill); color: var(--flag); font-size: var(--text-s); font-weight: 500; }
  .text { margin: 0; font-size: var(--text-l); line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
  .old { color: var(--removed); text-decoration: line-through; }
  .new { color: var(--accent); }
  /* A suggestion's reason (#242, board 84): one line until clicked, then whole. */
  .why { display: flex; gap: 6px; align-items: flex-start; min-width: 0; padding: 6px 8px; border: 0; border-radius: var(--radius-m); background: var(--surface-sunken);
    text-align: left; font: inherit; font-size: var(--text-m); line-height: 1.5; color: var(--ink-2); cursor: pointer; }
  .why:hover { background: var(--tray); }
  .why b { font-weight: 600; }
  .chev { display: inline-block; color: var(--muted); transition: transform 0.15s; }
  .why.open .chev { transform: rotate(90deg); }
  /* Width 0 and grow (AR-1d): a nowrap line would otherwise set the column's least width and push it under the script. */
  .why-text { flex: 1 1 0; width: 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .why.open .why-text { white-space: pre-wrap; overflow-wrap: anywhere; }
  .decided { display: inline-flex; align-items: center; flex: 1; font-size: var(--text-l); color: var(--ink-2); }
  .reply { display: flex; flex-direction: column; gap: 4px; padding-left: 12px; border-left: 2px solid var(--line); }
  blockquote { margin: 0; padding-left: 10px; border-left: 3px solid var(--comment-line); font-size: var(--text-l); color: var(--ink-2); }
  textarea { font: inherit; font-size: var(--text-l); padding: 8px 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); resize: vertical; }
  .reply-form { display: flex; flex-direction: column; gap: 8px; }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .own { display: flex; margin-left: auto; }
  .compact { padding: 0 6px; }
  .when { display: inline-flex; align-items: center; gap: 2px; }
  .inline { min-height: 28px; padding: 0 6px; font-size: var(--text-m); }
  .deleted { flex-direction: row; align-items: center; margin: 0; padding: 10px 16px; border-style: dashed; font-size: var(--text-m); color: var(--muted); }
  .small { min-height: 40px; padding: 0 16px; font-size: var(--text-l); }
  .quiet { margin: 0; font-size: var(--text-m); color: var(--muted); }
  /* What a deleted row or replaced words said (RV-24, board 81). */
  .was { padding: 8px 10px; border-left: 3px solid var(--line-strong); border-radius: 0 var(--radius-m) var(--radius-m) 0; background: var(--white); font-size: var(--text-m); line-height: 1.5; color: var(--muted); overflow-wrap: anywhere; }
  .was-head { display: block; margin-bottom: 2px; font-size: var(--text-s); }
  .was s { color: var(--ink-2); }
  .corner { display: inline-flex; align-items: center; gap: 4px; flex: none; }
  .bookmark { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; margin: -6px 0; padding: 0;
    border: 0; border-radius: var(--radius-m); background: none; color: var(--muted); cursor: pointer; }
  .bookmark:hover { background: color-mix(in srgb, var(--muted) 12%, transparent); color: var(--ink); }
  .bookmark.saved { color: var(--accent); }
  .bookmark[aria-disabled='true'] { cursor: default; }
  .bookmark[aria-disabled='true']:hover { background: none; }
  .gone { display: inline-flex; align-items: center; flex: 1; font-size: var(--text-s); }
</style>
