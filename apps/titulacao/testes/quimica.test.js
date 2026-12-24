// Confere o pH contra valores conhecidos e contra a equação inversa V(pH).
// Rode nesta pasta com: node --test testes/quimica.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { KW, AMOSTRAS, pHde, equivalencias, fracoes, salto, fracBasica } = require('../js/quimica.js');

const perto = (a, b, tol, msg) => assert.ok(Math.abs(a - b) < tol, `${msg}: ${a}, esperado ${b}`);
const puro = (am, C = 0.1) => ({ am, C, Va: 25, agua: 0, Ct: 0.1 });

test('soluções 0,1 mol/L antes de titular', () => {
  perto(pHde(puro('hcl'), 0), 1.0, 0.005, 'HCl');
  // ácido fraco: h² + Ka·h − Ka·C = 0
  const Ka = 10 ** -4.76, h = (-Ka + Math.sqrt(Ka * Ka + 0.4 * Ka)) / 2;
  perto(pHde(puro('acetico'), 0), -Math.log10(h), 0.001, 'CH3COOH');
  const Kb = KW / 10 ** -9.25, oh = (-Kb + Math.sqrt(Kb * Kb + 0.4 * Kb)) / 2;
  perto(pHde(puro('amonia'), 0), 14 + Math.log10(oh), 0.001, 'NH3');
});

test('ácido e base fortes: pH 7 na equivalência', () => perto(pHde(puro('hcl'), 25), 7, 1e-6, 'HCl'));

test('meia equivalência do ácido acético: pH ≈ pKa', () => perto(pHde(puro('acetico'), 12.5), 4.76, 0.01, 'tampão'));

test('duas gotas em volta da equivalência do HCl, com 25 mL de água', () => {
  const t = { ...puro('hcl'), agua: 25 };
  perto(pHde(t, 24.95), 4.18, 0.01, 'antes');
  perto(pHde(t, 25.05), 9.82, 0.01, 'depois');
});

test('o pH calculado devolve o volume pela equação inversa', () => {
  for (const am in AMOSTRAS) {
    const a = AMOSTRAS[am], t = { am, C: 0.08, Va: 20, agua: 25, Ct: 0.12 };
    for (let V = 0.5; V <= 50; V += 1.7) {
      const pH = pHde(t, V), h = 10 ** -pH, D = h - KW / h;
      const media = a.pKa.length ? fracoes(a.pKa, h).reduce((s, x, i) => s + x * (a.z - i), 0) : 0;
      const q = media + a.na - a.cl, sinal = a.com === 'NaOH' ? 1 : -1;
      // D(V0 + V) + C·Va·q + sinal·Ct·V = 0
      perto(-(D * (t.Va + t.agua) + t.C * t.Va * q) / (D + sinal * t.Ct), V, 1e-6, `${am} em ${V} mL`);
    }
  }
});

test('o pH só sobe com NaOH e só desce com HCl', () => {
  for (const am in AMOSTRAS) {
    const t = { ...puro(am), agua: 25 }, s = AMOSTRAS[am].com === 'NaOH' ? 1 : -1;
    for (let V = 0; V < 50; V += 0.25) assert.ok(s * (pHde(t, V + 0.25) - pHde(t, V)) > 0, `${am} em ${V}`);
  }
});

test('ácido fosfórico: dois saltos visíveis, o terceiro não', () => {
  const t = { am: 'fosforico', C: 0.1, Va: 10, agua: 25, Ct: 0.1 }, [a, b, c] = equivalencias(t).map((V) => salto(t, V));
  assert.deepEqual(equivalencias(t).map((v) => Math.round(v * 1e6) / 1e6), [10, 20, 30]);
  assert.ok(a > 0.3 && b > 0.3 && c < 0.05, [a, b, c].join(' '));
});

test('indicador: metade em cada forma no próprio pKa', () => perto(fracBasica('fenolftaleina', 9.4), 0.5, 1e-9, 'fração'));
