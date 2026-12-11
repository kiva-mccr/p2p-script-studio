// An equation (`$…$`, LaTeX) as plain, readable text, for places that can't draw it with KaTeX: the on-screen title
// over the timeline's preview and in the exported video (EX-30 follow-up). Only the common bits are turned into
// characters: subscripts and superscripts, arrows, operators, Greek letters, fractions and roots; the rest keeps its
// letters with the backslash commands and braces taken away.

const SUB: Record<string, string> = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎', a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ' };
const SUP: Record<string, string> = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ' };
const WORDS: Record<string, string> = {
  rightarrow: '→', to: '→', leftarrow: '←', gets: '←', leftrightarrow: '↔', rightleftharpoons: '⇌', Rightarrow: '⇒', Leftarrow: '⇐',
  times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓', le: '≤', leq: '≤', ge: '≥', geq: '≥', neq: '≠', ne: '≠', approx: '≈',
  infty: '∞', degree: '°', circ: '°', partial: '∂', sum: '∑', prod: '∏', int: '∫', Delta: 'Δ', Sigma: 'Σ', Omega: 'Ω', Pi: 'Π',
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', theta: 'θ', lambda: 'λ', mu: 'μ', pi: 'π', rho: 'ρ', sigma: 'σ',
  tau: 'τ', phi: 'φ', omega: 'ω', ldots: '…', cdots: '⋯',
};

// A script's sub- or superscript: each character as its small form if every one has one, else "_(…)" / "^(…)".
const small = (text: string, map: Record<string, string>, mark: string) =>
  [...text].every((c) => map[c]) ? [...text].map((c) => map[c]).join('') : `${mark}(${text})`;

// Chemistry (mhchem, EQ-1): a reaction's numbers after a letter or a bracket drop down, its arrows drawn; a unit as written.
const chem = (formula: string) =>
  formula.replace(/<=>|<->|->|<-/g, (a) => ({ '<=>': '⇌', '<->': '↔', '->': '→', '<-': '←' })[a]!)
    .replace(/([A-Za-z)\]])(\d+)/g, (_, a, n) => a + small(n, SUB, '_'));

export function plainTex(tex: string): string {
  let s = tex.replace(/\^\{?\\circ\}?/g, '°'); // degrees
  for (let i = 0; i < 5; i++) {
    const before = s;
    s = s.replace(/\\(?:mathrm|text|mathbf|mathit|operatorname|textrm)\{([^{}]*)\}/g, '$1')
      .replace(/\\textcolor\{[^{}]*\}\{([^{}]*)\}/g, '$1') // a coloured term (EQ-1) keeps its words
      .replace(/\\ce\{([^{}]*)\}/g, (_, f) => chem(f))
      .replace(/\\pu\{([^{}]*)\}/g, '$1')
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, (_, a, b) => `${a.length > 1 ? `(${a})` : a}/${b.length > 1 ? `(${b})` : b}`)
      .replace(/\\sqrt\{([^{}]*)\}/g, (_, a) => `√${a.length > 1 ? `(${a})` : a}`)
      .replace(/_\{([^{}]*)\}/g, (_, a) => small(a, SUB, '_'))
      .replace(/\^\{([^{}]*)\}/g, (_, a) => small(a, SUP, '^'));
    if (s === before) break;
  }
  return s
    .replace(/_([A-Za-z0-9])/g, (_, a) => small(a, SUB, '_'))
    .replace(/\^([A-Za-z0-9])/g, (_, a) => small(a, SUP, '^'))
    .replace(/\\[,;: !]/g, (m) => (m === '\\!' ? '' : ' '))
    .replace(/\\(?:quad|qquad)\b/g, ' ')
    .replace(/\\(?:left|right)(?=[()[\]|.])\.?/g, '')
    .replace(/\\([A-Za-z]+)/g, (m, w) => WORDS[w] ?? w)
    .replace(/\\([{}%$&#_])/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Text with its `$…$` equations made plain (the rest left as it is).
export const plainEquations = (text: string): string => text.replace(/\$([^$\n]+)\$/g, (_, tex) => plainTex(tex));
