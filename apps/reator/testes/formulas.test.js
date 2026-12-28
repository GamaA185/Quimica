const { test } = require('node:test'), assert = require('node:assert/strict');
const F = require('../js/formulas.js'), R = require('../js/reator.js'), { BASE, SITUACOES } = require('../js/roteiros.js');
const perto = (a, b, tol, oque) => assert.ok(Math.abs(a - b) <= tol, `${oque}: ${a} em vez de ${b}`);
let s = 5; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const monta = (c) => { const x = new R.Planta({ ...BASE, ...c.s }, c.ini); x.eventos = (c.ev || []).map((e) => [...e]); return x; };

test('no regime, as fórmulas fecham entre si', () => {
  const x = new R.Planta(BASE, 'quente'), v = (f) => F.FORMULAS[f].conta(x).val;
  perto(v('tau'), 7.2, 1e-9, 'τ'); perto(v('X'), x.X, 1e-9, 'X'); perto(v('G'), v('S'), 1e-6, 'G = S'); perto(v('bal'), 0, 1e-6, 'dT/dt'); perto(v('ad'), 114.9, 0.1, 'T sem água'); assert.ok(v('est') > 0);
});
test('balanço bate com a derivada da simulação fora do regime', () => {
  for (const [C, T] of [[3, 40], [1.5, 60], [0.5, 80]]) { const x = new R.Planta(BASE, [C, T]), a = F.FORMULAS.bal.conta(x).val, T0 = x.T, h = 1e-3; [x.C, x.T] = R.avancar(x.p, x.C, x.T, h); perto((x.T - T0) / h, a, 0.05, 'dT/dt'); }
});
test('critérios de estabilidade e oscilação concordam com a linearização', () => {
  let n = 0; for (const q of [5, 6, 8, 10, 14]) for (const w of [1, 2, 4, 8, 12]) for (const [i, r] of R.regimes({ ...BASE, q, w }).entries()) {
    const x = new R.Planta({ ...BASE, q, w }, [r.C, r.T - R.ZERO]); n++; assert.equal(F.FORMULAS.est.conta(x).val < 0, r.tipo === 'sela', `q=${q} w=${w}`);
    if (i === R.regimes(x.p).length - 1 && r.tipo !== 'sela') assert.equal(F.FORMULAS.osc.conta(x).val > 0, r.tipo === 'oscila', `oscila q=${q} w=${w}`);
  } assert.ok(n > 25);
});
test('toda fórmula citada existe, tem conta e legenda', () => {
  for (const f of Object.values(F.FORMULAS)) for (const o of f.onde) assert.ok(F.ONDE[o], o);
  for (const [n, sit] of Object.entries(SITUACOES)) for (const p of sit.roteiro) { assert.ok(p.f?.length, `${n}: ${p.t} sem fórmula`); for (const f of p.f) { const c = F.FORMULAS[f].conta(new R.Planta({ ...BASE, ...p.s }, p.ini, p.sp ?? null)); assert.ok(!/NaN|undefined|Infinity/.test(c.num + (c.nota || '')), f); } }
});
test('calculadora: contas, notação científica e entradas ruins', () => {
  for (const [t, v] of [['1,2/8*60', 9], ['2,827e11*exp(-9064/343,15)', 2.827e11 * Math.exp(-9064 / 343.15)], ['-2^2', -4], ['2^-1', 0.5], ['(100 − 20)·3568÷84670', 80 * 3568 / 84670], ['ln(e)', 1], ['1-(2-3)', 2], ['2*-3', -6], ['e^0', 1], ['8/4/2', 1]]) perto(F.calcular(t), v, 1e-9 * Math.max(1, Math.abs(v)), t);
  for (const t of ['', 'abc', '2+', '(3', '1/0', '3)', '2 3x', 'exp', '1..2']) assert.ok(Number.isNaN(F.calcular(t)), t);
});
test('desafios: 300 sorteios de cada; o reator confirma a resposta e cada erro típico recebe a sua explicação', () => {
  for (const D of F.DESAFIOS) for (let i = 0; i < 300; i++) {
    const d = D.gera(rnd), c = D.resposta(d); assert.ok(c > 0 && Number.isFinite(c)); assert.ok(F.corrigir(D, d, c).certo); assert.ok(F.corrigir(D, d, +c.toFixed(D.casas)).certo, `${D.nome}: arredondado ${c}`);
    for (const [e, m] of D.erros(d)) if (typeof e === 'number') { const r = F.corrigir(D, d, e); if (!r.certo) assert.ok(D.erros(d).some(([, t]) => r.msg.startsWith(t)), m); }
    assert.ok(!/NaN|undefined/.test(D.texto(d) + D.solucao(d) + D.dados(d) + (D.consequencia?.(d, c * 1.5) || '')));
    if (i % 5) continue; const x = monta(D.planta(d, c)); x.passo(60);
    if (D.f === 'tau') perto(R.tau(x.p), d.tau, 1e-9, 'τ'); if (D.f === 'k') perto(R.kT(x.T), c, 0.05 * c, 'k'); if (D.f === 'X') perto(x.X * 100, c, 2, 'X'); if (D.f === 'G') perto(R.gerado(x.p, x.T), c, 0.03 * c, 'G'); if (D.f === 'S') perto(x.Tc, d.Tc, 0.6, 'T'); if (D.f === 'ad') { assert.ok(!x.rompeu, `disco abriu com T0=${d.T0}`); assert.ok(x.pico > 82); }
  }
});
