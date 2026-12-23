// Tables in the wiki's live box as a grid you type into (LM-4, the user's pick, mock-up
// https://claude.ai/artifact/Q6fJp1tRUkmWnAD9Ye3gRc). The library draws them and saves plain Markdown, lined up; this
// file only gives it the site's look and keys. See livetables.md.
import { markdownTables, TableStyle, TableTheme } from 'codemirror-markdown-tables';
import { defaultKeymap, historyKeymap } from '@codemirror/commands';
import type { Extension } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';

// The site's tokens (tokens.css), which already change for a dark page, so one theme serves both.
const theme = TableTheme.light.with({
  '--tbl-theme-row-background': 'var(--white)',
  '--tbl-theme-header-row-background': 'var(--surface-sunken)',
  '--tbl-theme-border-color': 'var(--line-strong)',
  '--tbl-theme-border-hover-color': 'var(--accent-line)',
  '--tbl-theme-border-active-color': 'var(--accent)',
  '--tbl-theme-outline-color': 'var(--accent)',
  '--tbl-theme-text-color': 'var(--ink)',
  '--tbl-theme-menu-border-color': 'var(--line-strong)',
  '--tbl-theme-menu-background': 'var(--white)',
  '--tbl-theme-menu-hover-background': 'var(--accent-tint)',
  '--tbl-theme-menu-text-color': 'var(--ink)',
  '--tbl-theme-menu-hover-text-color': 'var(--accent-dark)',
});
const style = TableStyle.default.with({
  '--tbl-style-font-family': 'var(--font)',
  '--tbl-style-menu-font-family': 'var(--font)',
});

// A wide table scrolls inside its own strip (the library's), never widens the box: the box's lines may shrink. The
// row and column menu is the app's pop-up (menu.css's look).
const fit = EditorView.theme({
  '.cm-content': { minWidth: '0' },
  '.tbl-menu': { borderRadius: 'var(--radius-l)', boxShadow: 'var(--pop-shadow)', padding: '4px 0' },
});

// Bold, italic, struck and code in a cell, as the box draws them (lib/livemd.ts's look); the marks stay, as on the
// caret's line. The library reads the box's own highlighting, so this goes on the box too: only what the box's marks
// already draw the same way, so nothing outside a table changes.
const cellLook = syntaxHighlighting(HighlightStyle.define([
  { tag: tags.strong, fontWeight: '700' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.strikethrough, textDecoration: 'line-through' },
  { tag: tags.monospace, fontFamily: 'ui-monospace, Menlo, Consolas, monospace', fontSize: '12.5px' },
]));

/** The table grid for a wiki box: keys inside a cell work on the cell (Ctrl+A picks its words), Ctrl+Z on the page.
 *  `cell` is the box's spell check, for the small editor in the cell being typed in. */
export const tables = (cell: Extension): Extension => [
  fit,
  cellLook,
  markdownTables({ theme, style, extensions: [keymap.of(defaultKeymap), cellLook, cell], globalKeyBindings: historyKeymap }),
];
