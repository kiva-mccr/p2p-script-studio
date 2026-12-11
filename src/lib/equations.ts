// Equations ($…$, LaTeX) beyond drawing them (EQ-1, mock-up https://claude.ai/artifact/Uh9UfwNrtLYA17e6Nes6C1): KaTeX
// with its chemistry extension (mhchem: \ce{…} reactions, \pu{…} units), the plain reason an equation can't be read,
// which equation a place in a field is in, the samples ∑ Equation offers, and the colours a term can take.
// script.md always keeps the plain `$…$`.
import type katexType from 'katex';

type Katex = typeof katexType;
let loading: Promise<Katex> | null = null;

// KaTeX, its stylesheet and mhchem, loaded the first time an equation is drawn.
export function loadKatex(): Promise<Katex> {
  loading ??= (async () => {
    const [{ default: katex }] = await Promise.all([import('katex'), import('katex/dist/katex.min.css')]);
    await import('katex/contrib/mhchem'); // adds \ce and \pu to KaTeX
    return katex;
  })();
  return loading;
}

// Why KaTeX can't read an equation, in plain words (its own messages are for programmers).
export function reason(message: string): string {
  const command = message.match(/Undefined control sequence: (\\[A-Za-z]+)/);
  if (command) return `${command[1]} isn't a command it knows`;
  if (/Expected '\}'|Expected group|Unexpected end of input|Missing close brace/i.test(message)) return 'a brace is missing';
  if (/Extra \}|Unexpected character: '\}'|Expected 'EOF', got '\}'/i.test(message)) return 'a brace too many';
  if (/\\left|\\right/.test(message)) return 'a \\left without its \\right';
  if (/No such environment|\\begin|\\end/.test(message)) return "a \\begin and \\end that don't match";
  return "it can't be read";
}

// Draws `tex` into `spot`; a broken one keeps its code, marked (`.bad`, a red wavy line in app.css) with the reason in
// `data-why` (shown in Review) and in its tooltip.
export function drawTex(katex: Katex, tex: string, spot: HTMLElement) {
  try {
    katex.render(tex, spot, { throwOnError: true });
    spot.classList.remove('bad');
    delete spot.dataset.why;
    spot.removeAttribute('title');
  } catch (e) {
    const why = reason(e instanceof Error ? e.message : String(e));
    spot.textContent = tex;
    spot.classList.add('bad');
    spot.dataset.why = why;
    spot.title = `This equation can't be read: ${why}`;
  }
}

// The equations of a field, where their code starts and ends (inside the dollars), as format.ts finds them.
export function equations(text: string): { start: number; end: number }[] {
  return [...text.matchAll(/\$([^$\n]+)\$/g)].map((m) => ({ start: m.index + 1, end: m.index + 1 + m[1].length }));
}

// Which equation (its number in the field) holds the stretch [from, to], or -1.
export function equationAt(text: string, from: number, to = from): number {
  return equations(text).findIndex((q) => from >= q.start && to <= q.end);
}

// Ready-made equations to start from (the user's pick, "Start equations from a sample").
export const SAMPLES: { name: string; tex: string }[] = [
  { name: 'Fraction', tex: '\\frac{a}{b}' },
  { name: 'Power', tex: 'x^{2}' },
  { name: 'Square root', tex: '\\sqrt{x}' },
  { name: 'Greek', tex: '\\Delta T' },
  { name: 'Reaction', tex: '\\ce{A + B -> C}' },
  { name: 'Units', tex: '\\pu{9.81 m/s^2}' },
];

// The colours a term can take (the app's own: its blue and the timeline's branch colours), saved as \textcolor.
export const COLOURS: { name: string; hex: string }[] = [
  { name: 'Blue', hex: '#2a5bd7' },
  { name: 'Orange', hex: '#b45309' },
  { name: 'Purple', hex: '#6b3fa0' },
  { name: 'Green', hex: '#0f766e' },
];

// `tex` with the stretch [from, to] in a colour: put in, changed, or (the same colour again) taken off.
export function colour(tex: string, from: number, to: number, hex: string): { tex: string; from: number; to: number } {
  const inner = tex.slice(from, to);
  const wrapped = inner.match(/^\\textcolor\{(#[0-9a-fA-F]{3,6})\}\{(.*)\}$/s);
  if (wrapped) {
    const put = wrapped[1].toLowerCase() === hex.toLowerCase() ? wrapped[2] : `\\textcolor{${hex}}{${wrapped[2]}}`;
    return { tex: tex.slice(0, from) + put + tex.slice(to), from, to: from + put.length };
  }
  const put = `\\textcolor{${hex}}{${inner}}`;
  return { tex: tex.slice(0, from) + put + tex.slice(to), from, to: from + put.length };
}
