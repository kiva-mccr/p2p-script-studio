// Our spell check in a Markdown box (SP-1b, lib/spell.md; lib/livemd.ts): the same check and card as Write's boxes.
// While the box has the focus its words are checked a moment after typing stops and the misspelled ones underlined
// (`cm-miss`); a click on one hands it to the box's owner (screens/MarkdownBox.svelte), which opens SpellMenu.
import { StateEffect, StateField } from '@codemirror/state';
import { Decoration, EditorView, ViewPlugin, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { spell } from './spell.svelte';
import type { Miss } from './spell';
import { markAt, onWord, type Act } from './acts';

/** A click on an underlined word: the word, where to open the card (window coordinates), how to put a fix in, and from a
 * right-click the text actions that go under the fixes (KP-124). */
export type OnMiss = (miss: Miss, at: { x: number; y: number }, fix: (word: string) => void, acts?: Act[]) => void;

const found = StateEffect.define<Miss[]>();
const missMark = Decoration.mark({ class: 'cm-miss' });

// The misspelled words, moved along with typing until the next check; dropped when one is typed into.
const misses = StateField.define<{ list: Miss[]; marks: DecorationSet }>({
  create: () => ({ list: [], marks: Decoration.none }),
  update(value, tr) {
    for (const e of tr.effects) if (e.is(found)) {
      const list = e.value.filter((m) => m.end <= tr.state.doc.length && tr.state.doc.sliceString(m.start, m.end) === m.word);
      return { list, marks: Decoration.set(list.map((m) => missMark.range(m.start, m.end))) };
    }
    if (!tr.docChanged) return value;
    const list = value.list.flatMap((m) => {
      const start = tr.changes.mapPos(m.start, 1);
      const end = tr.changes.mapPos(m.end, -1);
      return end - start === m.end - m.start && tr.state.doc.sliceString(start, end) === m.word ? [{ ...m, start, end }] : [];
    });
    return { list, marks: Decoration.set(list.map((m) => missMark.range(m.start, m.end))) };
  },
  provide: (f) => EditorView.decorations.from(f, (v) => v.marks),
});

const DOUBLE_CLICK = 250; // a double-click still just selects the word (as Write's boxes, screens/TextField.md)

function checker(markdown: boolean) {
  return ViewPlugin.fromClass(class {
    timer: ReturnType<typeof setTimeout> | undefined;
    constructor(readonly view: EditorView) {}
    update(u: ViewUpdate) {
      if (u.focusChanged && !u.view.hasFocus) return this.clear();
      if (u.docChanged || (u.focusChanged && u.view.hasFocus)) this.soon();
    }
    soon() {
      clearTimeout(this.timer);
      this.timer = setTimeout(async () => {
        const text = this.view.state.doc.toString();
        const list = await spell.check(text, markdown);
        if (this.view.hasFocus && this.view.state.doc.toString() === text) this.view.dispatch({ effects: found.of(list ?? []) });
      }, 250);
    }
    clear() {
      clearTimeout(this.timer);
      // Not while the card for one of them has the keyboard (screens/SpellMenu.svelte).
      queueMicrotask(() => {
        if (!this.view.state.field(misses).list.length || document.activeElement?.closest('.spell-menu')) return;
        this.view.dispatch({ effects: found.of([]) });
      });
    }
    destroy() {
      clearTimeout(this.timer);
    }
  });
}

/** The spell check for a live box. Words added or ignored elsewhere are checked again at the next typing. */
export function spellChecked(onMiss: OnMiss) {
  let opening: ReturnType<typeof setTimeout> | undefined;
  // How to open the card for an underlined word; null when it is no longer one.
  function card(view: EditorView, el: Element, acts?: Act[]): (() => void) | null {
    const at = view.posAtDOM(el);
    const miss = view.state.field(misses).list.find((m) => at >= m.start && at < m.end);
    const spot = miss && view.coordsAtPos(miss.start);
    if (!miss || !spot) return null;
    return () => onMiss(miss, { x: spot.left, y: spot.bottom }, (word) => {
      const now = view.state.field(misses).list.find((m) => m.word === miss.word && m.start === miss.start) ?? miss;
      if (view.state.doc.sliceString(now.start, now.end) !== now.word) return; // the text moved on under the card
      view.dispatch({ changes: { from: now.start, to: now.end, insert: word }, selection: { anchor: now.start + word.length }, userEvent: 'input.spell' });
    }, acts);
  }
  return [
    misses,
    checker(true),
    // A right-click on one opens the card at once (KP-124, screens/ActMenu.svelte).
    ViewPlugin.define((view) => ({
      destroy: onWord((on, acts) => {
        clearTimeout(opening);
        const marks = view.contentDOM.querySelectorAll('.cm-miss');
        const el = marks[markAt(marks, on)];
        const open = el && card(view, el, acts);
        open?.();
        return !!open;
      })(view.contentDOM),
    })),
    // The browser's own check is off once ours has answered (lib/spell.md, `ready`).
    EditorView.contentAttributes.of(() => ({ spellcheck: spell.ready ? 'false' : 'true' })),
    EditorView.domEventHandlers({
      mousedown: () => void clearTimeout(opening),
      click(e, view) {
        clearTimeout(opening);
        const el = e.target instanceof Element ? e.target.closest('.cm-miss') : null;
        if (!el || e.button !== 0 || e.detail !== 1 || !view.state.selection.main.empty) return false;
        const open = card(view, el);
        if (open) opening = setTimeout(open, DOUBLE_CLICK);
        return false;
      },
    }),
    EditorView.theme({ '.cm-miss': { textDecoration: 'underline wavy var(--danger)', textDecorationSkipInk: 'none', textUnderlineOffset: '3px' } }),
  ];
}

/** Takes a word's marks out of a box at once (after Ignore or Add), before the next check. */
export function forget(view: EditorView, word: string) {
  const list = view.state.field(misses, false)?.list ?? [];
  const lower = word.toLowerCase();
  view.dispatch({ effects: found.of(list.filter((m) => m.word.toLowerCase() !== lower)) });
}
