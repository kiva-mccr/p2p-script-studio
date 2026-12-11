import { describe, expect, it } from 'vitest';
import { plainTex } from '../../src/lib/plaintex';
import { onScreenShown, partsText } from '../../src/lib/caption';

describe('equations as plain text (on the preview and in the video)', () => {
  it("makes the example's recipe readable", () => {
    expect(plainTex('6\\,\\mathrm{CO_2} + 6\\,\\mathrm{H_2O} \\rightarrow \\mathrm{C_6H_{12}O_6} + 6\\,\\mathrm{O_2}')).toBe('6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂');
  });

  it('reads chemistry, units and a coloured term (EQ-1)', () => {
    expect(plainTex('\\ce{6CO2 + 6H2O -> C6H12O6 + 6O2}')).toBe('6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂');
    expect(plainTex('\\ce{N2 + 3H2 <=> 2NH3}')).toBe('N₂ + 3H₂ ⇌ 2NH₃');
    expect(plainTex('\\pu{9.81 m/s^2}')).toBe('9.81 m/s²');
    expect(plainTex('E = \\textcolor{#2a5bd7}{mc^2}')).toBe('E = mc²');
    expect(plainTex('\\pu{\\textcolor{#0f766e}{9.81} m/s^2}')).toBe('9.81 m/s²');
    expect(plainTex('\\ce{\\textcolor{#2a5bd7}{H2O} -> H2}')).toBe('H₂O → H₂');
    expect(plainTex('\\ce{SO4^{2-}}')).toBe('SO₄²⁻');
  });

  it('turns powers, fractions, roots, operators and Greek letters into characters', () => {
    expect(plainTex('E = mc^2')).toBe('E = mc²');
    expect(plainTex('x^{-1} \\times 10^{23}')).toBe('x⁻¹ × 10²³');
    expect(plainTex('\\frac{1}{2} \\pi r^2')).toBe('1/2 π r²');
    expect(plainTex('\\sqrt{a^2 + b^2}')).toBe('√(a² + b²)');
    expect(plainTex('\\Delta T \\approx 3^\\circ')).toBe('Δ T ≈ 3°');
    expect(plainTex('x_{max}')).toBe('xₘₐₓ');
    expect(plainTex('x_{b}^{q}')).toBe('x_(b)^(q)'); // letters with no small form stay readable
  });

  it("the on-screen title keeps its equations apart, to draw, with a plain form where KaTeX can't (EQ-2)", () => {
    const parts = onScreenShown('The recipe: $\\mathrm{H_2O}$ **and** light.');
    expect(parts).toEqual([{ text: 'The recipe: ' }, { tex: '\\mathrm{H_2O}' }, { text: ' and light.' }]);
    expect(partsText(parts)).toBe('The recipe: H₂O and light.');
  });
});
