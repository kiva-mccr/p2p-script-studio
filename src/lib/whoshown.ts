import type { Block, Row } from './script';

/**
 * The rows whose speaker is named above the dialogue (UI-4): a named speaker where they start speaking, after a row
 * with another speaker or the narrator, or first in a section. Nothing for the narrator, and nothing at all when the
 * script has one voice (Kiva, 2026-12-13: "when there is only one speaker it should not display").
 */
export function whoShown(blocks: Block[]): Set<Row> {
  const rows = blocks.filter((b): b is Row => b.type === 'row');
  const shown = new Set<Row>();
  if (new Set(rows.map((r) => r.speaker)).size < 2) return shown;
  let before: string | null = null; // the speaker of the row above, or null after a section's heading
  for (const block of blocks) {
    if (block.type === 'section') {
      before = null;
      continue;
    }
    if (block.speaker && block.speaker !== before) shown.add(block);
    before = block.speaker;
  }
  return shown;
}

// Each speaker's dot, by their place in the credits; told apart by lightness as well as hue (tokens.css). The narrator
// is `speaker-none`, a name no longer in the credits `speaker-gone`.
const TINTS = [1, 2, 3, 4, 5, 6].map((n) => `var(--speaker-${n})`);
export const tintOf = (name: string, cast: string[] | null | undefined): string =>
  !name ? 'var(--speaker-none)' : cast?.includes(name) ? TINTS[cast.indexOf(name) % TINTS.length] : 'var(--speaker-gone)';
