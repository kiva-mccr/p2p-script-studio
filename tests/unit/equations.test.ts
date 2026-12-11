import { expect, test } from 'vitest';
import katex from 'katex';
import 'katex/contrib/mhchem';
import { colour, noDollars, reason } from '../../src/lib/equations';
import { equationAt, equationSpans as equations } from '../../src/lib/format';

// EQ-1: which equation the caret is in, colouring a term, and the plain reason one can't be read.
test('finds the equation the caret or a selection is in', () => {
  const text = 'Water $\\ce{H2O}$ and speed $v = d/t$.';
  expect(equations(text).map((q) => text.slice(q.start, q.end))).toEqual(['\\ce{H2O}', 'v = d/t']);
  expect(equationAt(text, text.indexOf('H2O'))).toBe(0);
  expect(equationAt(text, text.indexOf('v ='), text.indexOf('d/t'))).toBe(1);
  expect(equationAt(text, 2)).toBe(-1);
  expect(equationAt(text, text.indexOf('H2O'), text.indexOf('v ='))).toBe(-1); // across two
  // As the page draws them: a dollar inside bold or a link is the bold's, not an equation's start.
  const money = '**costs $5** then $E=mc^2$ and [$x$](https://a.example/$y)';
  expect(equations(money).map((q) => money.slice(q.start, q.end))).toEqual(['E=mc^2', 'x']);
  expect(equationAt(money, money.indexOf('then'))).toBe(-1);
});

test('a dollar from MathLive never ends the equation in script.md', () => {
  expect(noDollars('x\\$5')).toBe('x\\char36 5');
  expect(noDollars('x$')).toBe('x\\char36 ');
});

test('a colour is put on, changed, and taken off by the same colour again', () => {
  const on = colour('E = mc^2', 4, 8, '#2a5bd7');
  expect(on.tex).toBe('E = \\textcolor{#2a5bd7}{mc^2}');
  const changed = colour(on.tex, on.from, on.to, '#b45309');
  expect(changed.tex).toBe('E = \\textcolor{#b45309}{mc^2}');
  expect(colour(changed.tex, changed.from, changed.to, '#b45309').tex).toBe('E = mc^2');
  const two = '\\textcolor{#2a5bd7}{a} + \\textcolor{#b45309}{b}'; // two terms, not one wrapper
  expect(colour(two, 0, two.length, '#2a5bd7').tex).toBe(`\\textcolor{#2a5bd7}{${two}}`);
});

// The reasons come from KaTeX's real messages, so a new KaTeX that words them differently fails here.
const why = (tex: string) => {
  try {
    katex.renderToString(tex, { throwOnError: true });
    return null;
  } catch (e) {
    return reason((e as Error).message);
  }
};
test('says in plain words why an equation cannot be read', () => {
  expect(why('\\frac{a}{b')).toBe('a brace is missing');
  expect(why('x^{2')).toBe('a brace is missing');
  expect(why('a}')).toBe('a brace too many');
  expect(why('\\fraq{a}{b}')).toBe("\\fraq isn't a command it knows");
  expect(why('\\ce{6CO2 + 6H2O -> C6H12O6}')).toBeNull(); // chemistry reads
  expect(why('\\pu{9.81 m/s^2}')).toBeNull();
  expect(why('\\textcolor{#2a5bd7}{x}')).toBeNull();
});
