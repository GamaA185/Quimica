const { test } = require('node:test'), assert = require('node:assert/strict');
const R = require('../js/reator.js'), F = require('../js/formulas.js'), { BASE, SITUACOES } = require('../js/roteiros.js');
const perto = (a, b, tol, oque) => assert.ok(Math.abs(a - b) <= tol, `${oque}: ${a} em vez de ${b}`);
const graus = (p) => R.regimes(p).map((r) => r.T - R.ZERO);

test('cinética do livro: 0,95 por hora a 75 °F', () => perto(R.kT(297.04) * 60, 0.947, 0.003, 'k'));
test('reproduz o exemplo adiabático do livro: cerca de 66 °C e 83%', () => {
  // 40,1 ft³, 326,3 ft³/h, 0,1319 lbmol/ft³, entrada a 75 °F
  const q = 326.3 * 0.0283168, V = 40.1 * 0.0283168, p = { q: q * R.REA.V / V, C0: 2.113, T0: 23.89, Ta: 20, w: 0 }, [r] = R.regimes(p); // mesmo tempo de residência
  perto(r.T - R.ZERO, 65.7, 0.3, 'T'); perto(r.X, 0.834, 0.005, 'X');
});
test('balanço de energia fecha: sem camisa, T sobe com a conversão', () => {
  for (const T0 of [10, 25, 40]) for (const r of R.regimes({ ...BASE, T0, w: 0 })) perto(r.T - R.ZERO, T0 + R.SUBIDA * BASE.C0 * r.X, 1e-6, 'T');
});
test('regimes anulam as taxas; estabilidade confere com a simulação', () => {
  let n = 0;
  for (const q of [5, 6, 8, 10, 14, 18]) for (const w of [0, 1, 3, 5, 8, 12]) for (const r of R.regimes({ ...BASE, q, w })) {
    const p = { ...BASE, q, w }, d = R.taxas(p, r.C, r.T); perto(d[0], 0, 1e-8, 'dC'); perto(d[1], 0, 1e-6, 'dT');
    let C = r.C, T = r.T + 0.05, longe = 0; for (let i = 0; i < 900; i++) { [C, T] = R.avancar(p, C, T, 1); if (i > 600) longe = Math.max(longe, Math.abs(T - r.T)); }
    if (r.tipo !== 'estavel') assert.ok(longe > 0.1, `${r.tipo} devia fugir em q=${q}, w=${w}`); n++;
    if (r.tipo === 'estavel') { C = r.C; T = r.T + 0.002; for (let i = 0; i < 1500; i++) [C, T] = R.avancar(p, C, T, 1); perto(T, r.T, 0.01, `estável em q=${q}, w=${w}`); }
  }
  assert.ok(n > 40);
});
test('passo de tempo não muda o resultado', () => {
  let a = [4, 340], b = [4, 340]; const p = { ...BASE, w: 0 };
  a = R.avancar(p, ...a, 10); for (let i = 0; i < 10000; i++) b = R.avancar(p, ...b, 0.001);
  perto(a[0], b[0], 1e-4, 'C'); perto(a[1], b[1], 1e-2, 'T');
});
test('conversão fica entre 0 e 100% e não salta quando a entrada muda', () => {
  const x = new R.Planta(BASE, 'quente'), a = x.X; x.p.C0 = 1; perto(x.X, a, 1e-12, 'sem salto');
  // glicol pela equação dele, dP/dt = kC − P/τ, integrada à parte
  let P = x.glicol; for (let i = 0; i < 6000; i++) { const C = x.C, T = x.T; if (i === 3000) x.p.C0 = 5; x.passo(0.01); P += 0.01 * ((R.kT(T) * C + R.kT(x.T) * x.C) / 2 - P / R.tau(x.p)); assert.ok(x.X >= 0 && x.X <= 1); }
  perto(x.glicol, P, 0.02, 'glicol');
  assert.equal(new R.Planta(BASE, [0, 70, 0]).X, 0); assert.equal(new R.Planta(BASE, 'frio').X, 0);
});
test('camisa: nunca passa de UA e cresce com a água', () => { let a = 0; for (let w = 0.2; w <= 12; w += 0.2) { const k = R.troca(w); assert.ok(k > a && k < R.REA.UA); a = k; } });

for (const [nome, sit] of Object.entries(SITUACOES)) sit.roteiro.forEach((s, i) => test(`roteiro ${nome} ${i + 1}: ${s.t}`, () => {
  const p = { ...BASE, ...s.s }, x = new R.Planta(p, s.ini, s.sp ?? null), c = s.confere; x.eventos = (s.ev || []).map((e) => [...e]);
  let t82, disco, ant = x.Tc, mi = 1e9, ma = -1e9; const t50 = [];
  for (let k = 0; k < s.min * 20; k++) { x.passo(0.05); if (x.Tc > 82) t82 ??= x.t; if (x.rompeu) disco ??= x.t; if (ant < 50 && x.Tc >= 50) t50.push(x.t); ant = x.Tc; if (x.t > s.min * 0.5) { mi = Math.min(mi, x.Tc); ma = Math.max(ma, x.Tc); } }
  if (c.T) perto(x.Tc, c.T, 0.3, 'T final'); if (c.X) perto(x.X, c.X, 0.005, 'conversão'); if (c.pico) perto(x.pico, c.pico, 0.4, 'pico'); if (c.w) perto(x.p.w, c.w, 0.15, 'água');
  if (c.t82) perto(t82, c.t82, 0.1, 'minutos até 82 °C'); if (c.disco) perto(disco, c.disco, 0.2, 'minutos até o disco'); else assert.equal(x.rompeu, false);
  if (c.t50) perto(t50[0], c.t50, 0.5, 'minutos até 50 °C'); if (c.periodo) perto(t50.at(-1) - t50.at(-2), c.periodo, 0.5, 'período');
  if (c.faixa) { perto(mi, c.faixa[0], 0.4, 'mínimo'); perto(ma, c.faixa[1], 0.4, 'máximo'); }
  if (c.regimes) { const g = graus(p); assert.equal(g.length, c.regimes.length); g.forEach((v, j) => perto(v, c.regimes[j], 0.1, 'regime')); }
  const ini = new R.Planta(p, s.ini, s.sp ?? null), v = (q, f) => F.FORMULAS[f].conta(q).val;
  for (const f in c.val || {}) perto(v(ini, f), c.val[f], Math.max(0.006, c.val[f] * 0.002), f); for (const f in c.val0 || {}) perto(v(ini, f), c.val0[f], 0.3, f);
  if (c.razaoK) perto(R.kT(c.razaoK[0] + R.ZERO) / R.kT(c.razaoK[1] + R.ZERO), c.razaoK[2], 0.5, 'razão de k');
  if (c.partes) { perto(p.q / 3600 * R.REA.rc * (ini.Tc - p.T0), c.partes[0], 0.6, 'alimentação'); perto(R.troca(p.w) * (ini.Tc - p.Ta), c.partes[1], 0.6, 'camisa'); }
  if (c.outro) perto(graus({ ...p, ...c.outro[0] }).at(-1), c.outro[1], 0.1, 'comparação');
}));
test('citações soltas: 35 °C na entrada e 7 minutos sem água abrem o disco', () => {
  const a = new R.Planta({ ...BASE, T0: 35 }, [3.392, 28.4]).passo(30); assert.ok(a.rompeu);
  const b = new R.Planta(BASE, 'quente'); b.eventos = [[0, { bomba: 0 }], [7, { bomba: 12 }]]; assert.ok(b.passo(30).rompeu);
  const c = new R.Planta(BASE, 'quente'); c.T -= 10; c.passo(60); perto(c.Tc, 28.4, 1, 'quente apaga ao esfriar 10 °C');
  const d = new R.Planta(BASE, [2.36, 43]); d.T -= 10; d.passo(60); perto(d.Tc, 28.4, 1, 'apaga');
});
test('parada 7: com menos óxido, o disco não abre sem água', () => {
  const x = new R.Planta({ ...BASE, C0: 3.3 }, 'quente'); assert.ok(F.FORMULAS.ad.conta(x).val < 100); x.bomba = 0; x.passo(60); assert.ok(!x.rompeu && x.pico > 90);
});
test('jogo: dá para passar de 90 em todo turno, e sem água o disco abre', () => {
  for (let i = 0; i < R.TURNOS.length; i++) {
    const g = new R.Turno(i), h = []; let w = g.planta.p.w;
    for (let k = 0; !g.fim; k++) { h.push(g.planta.Tc); if (k % 10 === 0) { const T = h.at(-7) ?? h[0]; w = Math.max(0, Math.min(12, w + 0.25 * (T - 74) + 0.9 * (T - (h.at(-27) ?? h[0])))); g.planta.p.w = w; } g.passo(0.05); }
    assert.ok(g.pontos >= 90 && g.pontos <= 100, `turno ${i + 1}: ${g.pontos}`);
    const z = new R.Turno(i); z.planta.p.w = 0; while (!z.fim) z.passo(0.05); assert.ok(z.planta.rompeu && z.pontos < 15);
  }
});
