// Confere a pastilha contra as fórmulas exatas e os roteiros contra o cálculo.
// Rode nesta pasta com: node --test testes/difusao.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { FORMAS, thiele, etaExata, resolver, cascaMinima, posicao, Moleculas } = require('../js/difusao.js');
const { ROTEIROS } = require('../js/roteiros.js');
const perto = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a}, esperado ${b}`);

test('η numérico igual à fórmula exata nas três formas', () => {
  for (const f in FORMAS) for (const p of [0.05, 0.3, 1, 3, 10, 30]) perto(resolver(f, p).eta / etaExata(f, p), 1, 2e-4, `${f}, φ = ${p}`);
});

test('perfil da esfera: C = senh(3φr) / (r·senh 3φ)', () => {
  const p = 1.5, s = resolver('esfera', p);
  for (const r of [0.1, 0.4, 0.7, 0.95]) perto(s.em(r), Math.sinh(3 * p * r) / (r * Math.sinh(3 * p)), 2e-4, `r = ${r}`);
});

test('casca na lâmina: C no miolo = 1 / cosh(φ·casca)', () => {
  for (const c of [0.1, 0.3, 0.7]) { const s = resolver('lamina', 3, c); perto(s.centro, 1 / Math.cosh(3 * c), 3e-4, `casca ${c}`); perto(s.producao, Math.tanh(3 * c) / 3, 2e-4, `produção, casca ${c}`); }
});

test('limites: φ pequeno dá η = 1; φ grande dá η = 1/φ', () => {
  for (const f in FORMAS) { perto(resolver(f, 0.01).eta, 1, 1e-3, f); perto(resolver(f, 40).eta * 40, 1, 0.02, f); }
});

test('as três formas diferem no máximo 14,1% com o mesmo φ', () => {
  let m = 0; for (let p = 0.05; p < 50; p *= 1.03) { const v = Object.keys(FORMAS).map((f) => etaExata(f, p)); m = Math.max(m, 1 - Math.min(...v) / Math.max(...v)); }
  assert.ok(m > 0.13 && m < 0.1415, String(m));
});

test('moléculas ao acaso reproduzem o perfil', () => {
  let s = 7; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (const f in FORMAS) for (const phi of [1, 3]) {
    const m = new Moleculas(f, phi, 1, 6000, rnd), h = Array(10).fill(0), v = Array(10).fill(0), c = resolver(f, phi);
    for (let i = 0; i < 300; i++) { m.passo(); if (i > 120 && i % 5 === 0) for (let j = 0; j < m.n; j++) { const q = posicao(f, m.pos[j * 4], m.pos[j * 4 + 1], m.pos[j * 4 + 2]); assert.ok(m.pos[j * 4 + 2] <= 0); if (q < 1) { v[Math.floor(q * 10)]++; if (!m.pos[j * 4 + 3]) h[Math.floor(q * 10)]++; } } }
    for (let b = 4; b < 10; b++) { let e = 0; for (let g = 0; g < 10; g++) e += c.em((b + (g + 0.5) / 10) / 10) / 10; perto(h[b] / v[b], e, 0.035, `${f}, φ = ${phi}, faixa ${b}`); }
  }
});

test('casca mínima bate a meta com folga quase nula', () => {
  for (const [f, p, m] of [['esfera', 1.5, 0.95], ['cilindro', 3.3, 0.95], ['lamina', 5, 0.97]]) { const c = cascaMinima(f, p, m); perto(resolver(f, p, c).producao / resolver(f, p).producao, m, 1e-3, f); }
});

test('todo número citado nos roteiros bate com o cálculo', () => {
  assert.deepEqual(Object.keys(ROTEIROS), Object.keys(FORMAS));
  for (const f in ROTEIROS) for (const { t, s, confere: c } of ROTEIROS[f]) {
    const phi = thiele(f, s.R, s.k, s.De), r = resolver(f, phi, s.casca || 1), v = { phi, eta: r.eta, centro: r.centro, metal: r.metal, mantem: r.producao / resolver(f, phi).producao };
    for (const q in c) perto(v[q], c[q], q === 'phi' ? 0.006 : q === 'centro' ? 0.0006 : 0.0011, `${f}, ${t}, ${q}`);
  }
  perto(resolver('lamina', thiele('lamina', 1, 25, 1e-6)).eta, 0.2, 1e-3, 'k = 25'); // citado na última parada
  const e = (R) => resolver('esfera', thiele('esfera', R, 10, 1e-6)).eta; perto(e(1.5) / e(3), 1.76, 0.01, 'moer pela metade');
});
