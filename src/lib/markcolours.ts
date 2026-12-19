// Each person's comments marked in their own colour (ME-2): the words a comment is on take a light tint of the
// colour the commenter picked in Settings › You (ME-1), and the line under them that colour, darkened where a pale
// pick would be lost on the page. Someone who hasn't picked a colour keeps the one yellow (`comment` in app.css).
// A highlight can't take its colour from the element it is on, so each colour gets highlights of its own, with
// rules added to one stylesheet made here as the colours are first met.

const GROUND = '#ffffff'; // --ground: the cells the marks sit in
const DARK = '#000000';

/** How light a colour (#rrggbb) is, as WCAG works it out (0 black, 1 white). */
export function luminance(hex: string): number {
  const part = (at: number) => {
    const v = parseInt(hex.slice(at, at + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * part(1) + 0.7152 * part(3) + 0.0722 * part(5);
}

// The contrast between two colours (1 to 21).
function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** `share` of a colour, the rest `to` (what the browser's color-mix in srgb gives). */
function mix(hex: string, share: number, to: string): string {
  const at = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map((i) => Math.round(at(hex, i) * share + at(to, i) * (1 - share)).toString(16).padStart(2, '0')).join('');
}

export type MarkPaint = { tint: string; on: string; line: string };

/** A person's colour as marks: the tint under the words, the stronger one under the comment being read, and the line.
 * A pale colour gets a stronger tint, so it still shows; the line is darkened until it reaches 3:1 on the page. */
export function paints(hex: string): MarkPaint {
  const pale = luminance(hex) > 0.4;
  let line = hex;
  for (let step = 0; step < 30 && contrast(line, GROUND) < 3; step++) line = mix(line, 0.9, DARK);
  return { tint: mix(hex, pale ? 0.38 : 0.16, GROUND), on: mix(hex, pale ? 0.76 : 0.32, GROUND), line };
}

// A person's colour as kept ("1" to "8", a set colour; "#rrggbb", their own) to a colour: a set colour from tokens.css.
function hexOf(colour: string): string {
  if (colour.startsWith('#')) return colour;
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--person-${colour}`).trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(value) ? value : '';
}

const made = new Map<string, MarkPaint | null>(); // colour → its paints (null: not a colour)
let sheet: CSSStyleSheet | null = null;

function paintsOf(colour: string): MarkPaint | null {
  if (!made.has(colour)) {
    const hex = hexOf(colour);
    const p = hex ? paints(hex) : null;
    made.set(colour, p);
    if (p) {
      if (!sheet) {
        sheet = new CSSStyleSheet();
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      }
      const name = nameOf(colour);
      sheet.insertRule(`::highlight(${name}) { background: ${p.tint}; text-decoration: underline 2px ${p.line}; }`);
      sheet.insertRule(`::highlight(${name}-on) { background: ${p.on}; text-decoration: underline 2px ${p.line}; }`);
    }
  }
  return made.get(colour) ?? null;
}

const nameOf = (colour: string) => `comment-c${colour.replace('#', '')}`;

/** The highlight a comment's words go in: its writer's colour ('' for none: the yellow), being read or not. */
export function markName(colour: string, on: boolean): string {
  const name = colour && paintsOf(colour) ? nameOf(colour) : 'comment';
  return on ? `${name}-on` : name;
}

/** The line a comment card's quote has on its left: its writer's colour, or '' for the yellow. */
export const markLine = (colour: string): string => (colour && paintsOf(colour)?.line) || '';
