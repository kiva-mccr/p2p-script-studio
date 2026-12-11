import { expect, test } from 'vitest';
import katex from 'katex';
import 'katex/contrib/mhchem';
import { colour, equationAt, equations, reason } from '../../src/lib/equations';

// EQ-1: which equation the caret is in, colouring a term, and the plain reason one can't be read.
test('finds the equation the caret or a selection is in', () => {
  const text = 'Water $\\ce{H2O}$ and speed $v = d/t$.';
  expect(equations(text).map((q) => text.slice(q.start, q.end))).toEqual(['\\ce{H2O}', 'v = d/t']);
  expect(equationAt(text, text.indexOf('H2O'))).toBe(0);
  expect(equationAt(text, text.indexOf('v ='), text.indexOf('d/t'))).toBe(1);
  expect(equationAt(text, 2)).toBe(-1);
  expect(equationAt(text, text.indexOf('H2O'), text.indexOf('v ='))).toBe(-1); // across two
});

test('a colour is put on, changed, and taken off by the same colour again', () => {
  const on = colour('E = mc^2', 4, 8, '#2a5bd7');
  expect(on.tex).toBe('E = \\textcolor{#2a5bd7}{mc^2}');
  const changed = colour(on.tex, on.from, on.to, '#b45309');
  expect(changed.tex).toBe('E = \\textcolor{#b45309}{mc^2}');
  expect(colour(changed.tex, changed.from, changed.to, '#b45309').tex).toBe('E = mc^2');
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
