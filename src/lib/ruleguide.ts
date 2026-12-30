// Rules for the rules (WL-10, Kiva's picks and Go 2026-12-30; mock-up https://claude.ai/artifact/JQQnJzZ8RpWbYHFvuoo8bq):
// how a rule of the team rulebook is to be written, on a wiki page of its own. What people kept, reworded or turned
// down among the suggested rules is copied for an assistant, which suggests better instructions; a person ticks each.
// See ruleguide.md.
import { ENDED, GUIDE_EXAMPLE, MOST, applyChanges, type Change, type Count, type Ended, type RulePick, type Picked } from './rulebook';
import { RULES_PAGE, rulesOf, type Rule } from './screenpages';

/** The instructions until the team has a page of its own. */
export const BUILT_IN = [
  'Word a rule to catch the same problem in other words, but no wider than the reviews show.',
  'One person\'s taste, a picture swapped, praise or a one-off ("warmer colours", "Nice!") is NOT a rule: leave it out.',
  "A rule is one sentence about the script's words or what is on screen.",
];
const INTRO = 'How the assistant is asked to write the rules of the Team rulebook, kept up to date from Export / Share › Screen with an assistant › Update the rulebook. Edit them like any page.';

const itemsOf = (text: string) => rulesOf({ path: '', title: RULES_PAGE, text }).rules;
/** The page's text, with the built-in instructions on it when it has none: no page yet, or one with its title alone. */
export function guideText(text: string | null): string {
  if (text !== null && itemsOf(text).length) return text;
  const top = text?.trim() ? text.trim() : `# ${RULES_PAGE}`;
  return `${top}\n\n${top.includes(INTRO) ? '' : `${INTRO}\n\n`}${BUILT_IN.map((g) => `- ${g}`).join('\n')}\n`;
}
/** The instructions as they stand, each with its code. */
export const guideRules = (text: string | null): Rule[] => itemsOf(guideText(text));
/** The page with the ticked changes made. */
export const applyGuide = (text: string | null, changes: Change[]): string => applyChanges(guideText(text), changes, new Map());

/** The picks that go in one copy: whole files, oldest first, up to `MOST` picks (one file at least). */
export function sendingOf(picks: Picked[]): Picked[] {
  if (picks.length <= MOST) return picks;
  const cut = picks.findIndex((p) => p.file === picks[MOST].file); // where the file that doesn't fit starts
  return cut > 0 ? picks.slice(0, cut) : picks.filter((p) => p.file === picks[0].file);
}

/** The saved rules people keep setting aside: at least twice, and at least half the times they were raised. */
export const oftenAside = (rules: Rule[], counts: Map<string, Count>): { rule: Rule; count: Count }[] =>
  rules.flatMap((rule) => {
    const count = counts.get(rule.code);
    return count && count.aside >= 2 && count.aside * 2 >= count.raised ? [{ rule, count }] : [];
  });

const oneLine = (text: string) => text.replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
const worded = (c: { rule: string; not?: string }) => `“${oneLine(c.rule)}”${c.not ? ` (not when: ${oneLine(c.not)})` : ''}`;
/** What was done with a suggested rule, in a few words. */
export const pickEnd = (p: RulePick) => (!p.kept ? 'turned down' : p.saved ? 'kept, reworded' : 'kept');

/** The text to copy: the instructions, and the picks numbered P1, P2… in the order given, then the rules often set
 *  aside, numbered on. `ended`: the comments still there, by id. Never who picked. */
export function guidePack(o: { rules: Rule[]; picks: RulePick[]; aside: { rule: Rule; count: Count }[]; ended: Map<string, Ended> }): string {
  const picks = o.picks.map((p, i) => {
    const from = p.from.flatMap((id) => o.ended.get(id) ?? []).map((e) => {
      const said = e.text || e.rule || (e.replace ? `“${e.replace}” in its place` : '');
      return `${e.quote ? `on “${e.quote}”: ` : ''}${said || 'no words'} (${ENDED[e.how]})`;
    });
    return [
      `P${i + 1}. Suggested ${p.kind === 'new' ? 'a new rule' : `a change to “${oneLine(p.was)}”`}: ${worded(p)}`,
      `   From ${p.from.length} ${p.from.length === 1 ? 'comment' : 'comments'}${from.length ? `: ${from.map(oneLine).join('; ')}` : ''}`,
      `   The person ${p.saved ? `reworded it to ${worded(p.saved)} and kept it` : p.kept ? 'kept it as it was' : 'turned it down'}.${p.why ? ` Why: ${oneLine(p.why)}` : ''}`,
    ].join('\n');
  });
  const aside = o.aside.map(({ rule, count }, i) =>
    `P${o.picks.length + i + 1}. A saved rule: “${oneLine(rule.text)}”\n   Raised on scripts ${count.raised} times, and people said ${count.aside} of those times that it didn't apply.`);
  return `An assistant keeps a team's rulebook: short rules for reviewing educational video scripts, learnt from the team's
comments. It suggests rules by following the INSTRUCTIONS below, and a person keeps, rewords or turns down each one.

Improve the INSTRUCTIONS from the PICKS, so that more of the next rules are kept as they are suggested.
- NEW: an instruction for something the picks show again and again that no instruction covers.
- CHANGE: an instruction the picks show is unclear, too strict or too loose. Keep what it means.
- Look at what the turned-down rules have in common that the kept ones don't, and at what people change when they
  reword one. A reason given counts most.
- An instruction is about how to write or choose ANY rule. It never repeats one rule, and never says what a script
  should say. One pick alone is seldom enough.
- Small edits only: never start over, never drop an instruction. If the picks show nothing to improve, answer only: NOTHING.

Answer with one line per change and nothing else, in this form:
NEW | <the instruction, one sentence> | - | <the picks it comes from, like P3 P7>
CHANGE | <the instruction's code> | <the instruction, reworded> | - | <the picks it comes from>

Example:
${GUIDE_EXAMPLE}

INSTRUCTIONS
${o.rules.map((r) => `[${r.code}] ${oneLine(r.text)}`).join('\n')}

PICKS
${[...picks, ...aside].join('\n')}
`;
}
