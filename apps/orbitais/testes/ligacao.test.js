const { test } = require('node:test'), assert = require('node:assert/strict');
const L = require('../js/ligacao.js'), F = require('../js/fisica.js');
const perto = (a, b, tol, oque) => assert.ok(Math.abs(a - b) <= tol, `${oque}: ${a} em vez de ${b}`);
let x = 7; // gerador mulberry32, para o sorteio ser o mesmo em toda execução
const rnd = () => { x = (x + 0x6d2b79f5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// solução exata do H₂⁺ em eV, relativa aos átomos separados (Schrödinger em coordenadas elípticas, base de Laguerre e Legendre)
const EXATO = { 0.8: [5.32, 32.851], 1: [1.312, 25.448], 1.5: [-2.24, 14.789], 2: [-2.793, 9.047], 2.5: [-2.553, 5.658], 3: [-2.111, 3.59], 4: [-1.254, 1.482], 5: [-0.665, 0.618], 7: [-0.152, 0.101] };
test('par 1s contra a solução exata: ligante a 0,01 eV; antiligante a 0,05 eV a partir de 2 a0; nunca abaixo do exato', () => {
  for (const R in EXATO) for (const s of [1, -1]) {
    const d = L.molecula('1s', s, +R).E - EXATO[R][s > 0 ? 0 : 1]; assert.ok(d > -0.001, `abaixo do exato em ${R}`);
    if (s > 0) assert.ok(d < 0.01, `ligante em ${R}: ${d}`); else if (R >= 2) assert.ok(d < 0.05, `antiligante em ${R}: ${d}`);
  }
});
test('energia do par 1s por Monte Carlo com a energia local, caminho independente das integrais', () => {
  for (const [s, R] of [[1, 2], [1, 5], [-1, 3]]) {
    const m = L.molecula('1s', s, R), N = 200000; let e = 0;
    for (let i = 0; i < N; i++) {
      const [x, y, z] = L.sorteia(m, rnd), ra = Math.hypot(x, y, z + m.h), rb = Math.hypot(x, y, z - m.h), cos = (ra * ra + rb * rb - R * R) / (2 * ra * rb);
      const lap = (p, q) => p * p + q * q + 2 * p * q * cos - 2 * p / ra - 2 * q / rb, A = m.onda(x, y, z), B = s * m.onda(x, y, -z);
      e += -0.5 * (A * lap(m.P, m.Q) + B * lap(m.Q, m.P)) / (A + B) - 1 / ra - 1 / rb;
    }
    perto((e / N + 1 / R + 0.5) * L.EV, m.E, 0.06, `E(${R}, ${s})`);
  }
});
test('longe, cada onda volta a ser o 1s do hidrogênio', () => { const m = L.molecula('1s', 1, 7); perto(m.P, 1, 0.02, 'p'); perto(m.Q, 0, 0.06, 'q'); });
test('sobreposições 2p iguais às fórmulas fechadas', () => {
  for (const R of [5.5, 9, 13, 18]) {
    const p = R / 2, e = Math.exp(-p);
    perto(L.integrais('2ps', R).S, e * (-1 - p - p * p / 5 + 2 * p ** 3 / 15 + p ** 4 / 15), 1e-8, 'σ');
    perto(L.integrais('2pp', R).S, e * (1 + p + 2 * p * p / 5 + p ** 3 / 15), 1e-8, 'π');
  }
});
test('ligante 1s: mínimo em 2,00 a0 e 2,79 eV; antiligante nunca prende', () => {
  const m = L.minimo('1s', 1); perto(m.R, 1.998, 0.004, 'R'); perto(m.E, -2.788, 0.002, 'E');
  assert.equal(L.minimo('1s', -1), null); assert.ok(L.curvaE('1s').every((c) => c[2] > 0));
});
test('movimento: conserva energia, vibra em 14,4 fs como o H₂⁺ medido e leva 29 fs solto de 5 a0', () => {
  const periodo = (R0) => { const e = { R: R0, v: 0 }, E = L.total(e, 1), t = []; let ant = R0; for (let i = 1; i <= 4000; i++) { L.mover(e, 1, 0.05); if (ant > 2 && e.R <= 2) t.push(i * 0.05); ant = e.R; perto(L.total(e, 1), E, 0.001, 'energia'); } return (t.at(-1) - t[0]) / (t.length - 1); };
  perto(periodo(2.05), 14.37, 0.1, 'vibração pequena'); perto(periodo(5), 29.2, 0.3, 'solto de 5 a0');
  const e = { R: 5, v: 0 }; for (let i = 0; i < 4000; i++) L.mover(e, 1, 0.05, 0.09); perto(e.R, 1.998, 0.01, 'assenta no fundo');
});
test('norma, plano nodal e superfície de 50% nas seis combinações', () => {
  for (const p in L.PARES) for (const s of [1, -1]) {
    const m = L.molecula(p, s, L.PARES[p].R0), d = m.level(0.5).d, N = 20000; let c = 0, meio = 0, soma = 0;
    for (let i = 0; i < N; i++) { const q = L.sorteia(m, rnd); if (m.psi(...q) ** 2 >= d) c++; if (Math.abs(q[2]) < m.h) meio++; }
    perto(c / N, 0.5, 0.015, m.id + ' 50%'); perto(meio / N, m.meio, 0.015, m.id + ' meio');
    // norma por Monte Carlo com a mistura dos dois átomos livres
    for (let i = 0; i < N; i++) { const q = F.sample(m.atomo, rnd), a = F.psi(m.atomo, ...q), z = q[2] - m.h, b = F.psi(m.atomo, q[0], q[1], m.h - z); soma += m.psi(q[0], q[1], z) ** 2 / (0.5 * (a * a + b * b)); }
    perto(soma / N, 1, 0.025, m.id + ' norma');
    const y = 0.7; s < 0 ? perto(m.psi(0.3, y, 0), 0, 1e-12, 'plano do meio') : assert.ok(Math.abs(m.psi(0.3, y, 0)) > 1e-4);
  }
});
test('números citados no roteiro e nas notas', () => {
  const v = (p, s, R) => Math.round(L.molecula(p, s, R).meio * 100), S = (p, R) => +L.integrais(p, R).S.toFixed(2);
  assert.deepEqual([v('1s', 1, 7), v('1s', 1, 2), v('1s', -1, 2)], CITADOS.meio1s);
  assert.deepEqual([v('2ps', 1, 9), v('2ps', -1, 9), v('2pp', 1, 9), v('2pp', -1, 9)], CITADOS.meio2p);
  assert.deepEqual([S('2ps', 9), S('2pp', 9), S('2ps', 13), S('2pp', 13)], CITADOS.S);
});
const CITADOS = { meio1s: [55, 64, 23], meio2p: [68, 11, 56, 41], S: [0.33, 0.22, 0.21, 0.06] };
