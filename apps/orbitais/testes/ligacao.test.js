const { test } = require('node:test'), assert = require('node:assert/strict');
const L = require('../js/ligacao.js'), F = require('../js/fisica.js');
const perto = (a, b, tol, oque) => assert.ok(Math.abs(a - b) <= tol, `${oque}: ${a} em vez de ${b}`);
let x = 7; // gerador mulberry32, para o sorteio ser o mesmo em toda execução
const rnd = () => { x = (x + 0x6d2b79f5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

test('integrais 1s iguais às fórmulas fechadas', () => {
  for (const R of [0.8, 1.5, 2.5, 4, 7]) {
    const i = L.integrais('1s', R), e = Math.exp(-R);
    perto(i.S, e * (1 + R + R * R / 3), 1e-9, 'S'); perto(i.J, 1 / R - e * e * (1 + 1 / R), 1e-9, 'J'); perto(i.K, e * (1 + R), 1e-9, 'K');
  }
});
test('sobreposições 2p iguais às fórmulas fechadas', () => {
  for (const R of [5.5, 9, 13, 18]) {
    const p = R / 2, e = Math.exp(-p);
    perto(L.integrais('2ps', R).S, e * (-1 - p - p * p / 5 + 2 * p ** 3 / 15 + p ** 4 / 15), 1e-8, 'σ');
    perto(L.integrais('2pp', R).S, e * (1 + p + 2 * p * p / 5 + p ** 3 / 15), 1e-8, 'π');
  }
});
test('ligante 1s: mínimo do modelo em 2,49 a0 e 1,76 eV; antiligante nunca prende', () => {
  const m = L.minimo('1s', 1); perto(m.R, 2.493, 0.003, 'R'); perto(m.E, -1.764, 0.002, 'E');
  assert.equal(L.minimo('1s', -1), null); assert.ok(L.curvaE('1s').every((c) => c[2] > 0));
});
test('norma, plano nodal e superfície de 50% nas seis combinações', () => {
  for (const p in L.PARES) for (const s of [1, -1]) {
    const m = L.molecula(p, s, L.PARES[p].R0), d = m.level(0.5).d, N = 20000; let c = 0, meio = 0, soma = 0;
    for (let i = 0; i < N; i++) { const q = L.sorteia(m, rnd); if (m.psi(...q) ** 2 >= d) c++; if (Math.abs(q[2]) < m.h) meio++; }
    perto(c / N, 0.5, 0.015, m.id + ' 50%'); perto(meio / N, m.meio, 0.015, m.id + ' meio');
    // norma por Monte Carlo com a própria mistura dos dois átomos
    for (let i = 0; i < N; i++) { const q = F.sample(m.atomo, rnd), a = F.psi(m.atomo, ...q), z = q[2] - m.h, b = F.psi(m.atomo, q[0], q[1], m.h - z); soma += m.psi(q[0], q[1], z) ** 2 / (0.5 * (a * a + b * b)); }
    perto(soma / N, 1, 0.02, m.id + ' norma');
    const y = 0.7; s < 0 ? perto(m.psi(0.3, y, 0), 0, 1e-12, 'plano do meio') : assert.ok(Math.abs(m.psi(0.3, y, 0)) > 1e-4);
  }
});
test('números citados no roteiro e nas notas', () => {
  const v = (p, s, R) => Math.round(L.molecula(p, s, R).meio * 100), S = (p, R) => +L.integrais(p, R).S.toFixed(2);
  assert.deepEqual([v('1s', 1, 7), v('1s', 1, 2.5), v('1s', -1, 2.5)], CITADOS.meio1s);
  assert.deepEqual([v('2ps', 1, 9), v('2ps', -1, 9), v('2pp', 1, 9), v('2pp', -1, 9)], CITADOS.meio2p);
  assert.deepEqual([S('2ps', 9), S('2pp', 9), S('2ps', 13), S('2pp', 13)], CITADOS.S);
});
const CITADOS = { meio1s: [51, 55, 32], meio2p: [68, 11, 56, 41], S: [0.33, 0.22, 0.21, 0.06] };
