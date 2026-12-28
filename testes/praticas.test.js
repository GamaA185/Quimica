/* Todas as práticas dos quatro roteiros: não começam resolvidas, têm solução ao alcance dos controles,
   e a fórmula mostrada bate com o cálculo do laboratório. */
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), cp = require('node:child_process');
const raiz = path.join(__dirname, '..'), app = process.env.APP;
// cada app define FORMULAS e ONDE globais, então cada um roda no seu processo
if (!app) for (const a of ['pastilha', 'titulacao', 'reator', 'orbitais']) test(`práticas: ${a}`, () => { const env = { ...process.env, APP: a }; delete env.NODE_TEST_CONTEXT; const r = cp.spawnSync(process.execPath, ['--test', __filename], { env, encoding: 'utf8' }); assert.equal(r.status, 0, r.stdout + r.stderr); });
else {
  const js = (f) => require(path.join(raiz, 'apps', app, 'js', f + '.js')), F = js('formulas'), T = js('roteiros'), passos = [];
  const perto = (a, b, tol, o) => assert.ok(Math.abs(a - b) <= tol, `${o}: ${a} em vez de ${b}`);
  const comeca = (p, x) => assert.equal(p.p.ok(x), false, `${p.t}: a prática já começa resolvida`), resolve = (p, x) => assert.equal(p.p.ok(x), true, `${p.t}: a solução não serve (${p.p.v(x)})`);
  const paradas = (T.ROTEIROS ? Object.entries(T.ROTEIROS) : T.TOUR ? T.TOUR.map((g) => [g.id, g.paradas]) : Object.entries(T.SITUACOES).map(([f, s]) => [f, s.roteiro])).flatMap(([f, l]) => l.map((p) => [f, p]));
  test('toda parada mostra fórmula, e toda prática tem os textos', () => { for (const [, p] of paradas) { assert.ok(p.f?.length && p.f.every((f) => F.FORMULAS[f]), p.t); for (const c of p.f) for (const o of F.FORMULAS[c].onde) assert.ok(F.ONDE[o], `${c}: ${o}`); if (p.p) for (const c of ['q', 'k', 'd']) assert.ok(p.p[c].length > 15, `${p.t}: ${c}`); } });
  if (app === 'pastilha') test('a solução cabe nos controles', () => {
    const FAIXA = { R: [0.05, 10], k: [0.1, 100], De: [1e-7, 1e-5] }, grade = (c) => (c === 'casca' ? Array.from({ length: 486 }, (_, i) => 0.03 + i * 0.002) : Array.from({ length: 101 }, (_, v) => +(FAIXA[c][0] * (FAIXA[c][1] / FAIXA[c][0]) ** (v / 100)).toPrecision(2)));
    for (const [f, p] of paradas) { const s = { f, ...p.s, ...p.p.s }; comeca(p, F.estadoDe(s)); const r = Object.fromEntries(Object.entries(p.p.r).map(([c, v]) => [c, grade(c).reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a))])), x = F.estadoDe({ ...s, ...r }); resolve(p, x);
      perto(F.FORMULAS.eta.conta(x).val, x.cheia.eta, 0.004, p.t); perto(F.FORMULAS.phi.conta(x).val, x.phi, 1e-9, p.t); }
  });
  if (app === 'titulacao') test('a solução cabe na bureta, e as fórmulas batem com o balanço de cargas', () => {
    for (const [am, p] of paradas) { const s = { Va: T.VOLUME[am], ...p.s, ...p.p.s, am }; comeca(p, F.estadoDe(s)); const x = F.estadoDe({ ...s, ...p.p.r }); resolve(p, x); assert.ok(x.V <= 50 && Math.abs(x.V / 0.05 - Math.round(x.V / 0.05)) < 1e-6, p.t);
      if (p.f.includes('hh')) perto(F.FORMULAS.hh.conta(x).val, x.pH, 0.001, p.t); }
    const em = (s) => F.estadoDe(s), c = (f, s, tol) => { const x = em(s); perto(F.FORMULAS[f].conta(x).val, x.pH, tol, f + ' ' + s.am); };
    c('sobra', { am: 'hcl', V: 10 }, 0.005); c('sobra', { am: 'hcl', V: 26 }, 0.005); c('peqa', { am: 'acetico', V: 25 }, 0.01); c('peqb', { am: 'amonia', V: 25 }, 0.01); c('meio', { am: 'carbonato', Va: 10, V: 10 }, 0.01); c('meio', { am: 'fosforico', Va: 10, V: 10 }, 0.08); c('inicio', { am: 'amonia', V: 0 }, 0.01); c('inicio', { am: 'carbonato', Va: 10, V: 0 }, 0.1);
  });
  if (app === 'reator') test('a solução funciona na simulação, e ninguém passa sem mexer', () => {
    const R = js('reator'); for (const [, p] of paradas) if (p.p) {
      const c = { ...p, ...p.p.abre, s: { ...p.s, ...p.p.s } }, novo = () => { const x = new R.Planta({ ...T.BASE, ...c.s }, c.ini, c.sp ?? null); x.eventos = (c.ev || []).map((e) => [...e]); return x; };
      let x = novo(); comeca(p, x); for (let m = 0; m < 60; m += 0.1) { x.passo(0.1); comeca(p, x); }
      x = novo(); const fila = [...p.p.r]; let ok = false; for (let m = 0; m < 120 && !ok; m += 0.1) { while (fila.length && fila[0][0] <= m + 1e-9) { const { T: dT, ctrl, alvo, bomba, ...q } = fila.shift()[1]; if (dT) x.T += dT; if (ctrl) x.ligar(ctrl); if (alvo) x.ctrl = alvo; if (bomba !== undefined) x.bomba = bomba; Object.assign(x.p, q); } x.passo(0.1); ok = !fila.length && p.p.ok(x); } resolve(p, x);
    }
  });
  if (app === 'orbitais') test('a solução é um orbital ou uma distância que existe', () => {
    const O = js('fisica'), L = js('ligacao'), monta = (s) => Object.assign(Object.create(s.lig ? L.molecula(...s.lig) : O.orbital(...s.o)), { p: s.p ?? 50 });
    for (const [, p] of paradas) if (p.p) { const s = { ...p.s, ...p.p.s }, r = { ...s, ...p.p.r }; if (p.p.r.o) delete r.lig; comeca(p, monta(s)); resolve(p, monta(r)); }
    for (let n = 1; n <= 4; n++) for (let l = 0; l < n; l++) { const x = O.orbital(n, l, 0), v = (f) => F.FORMULAS[f].conta(x).val; perto(v('medio'), x.mean, 0.001, 'raio médio'); perto(v('radial'), x.nodes.length, 0, 'nós radiais'); if (l === n - 1) perto(v('pico'), n * n, 0.01, 'pico'); }
  });
}
if (!app) test('base comum: nitidez, números e versões', () => {
  const { criarNitidez } = require('../comum/cena.js'), { calcular } = require('../comum/conta.js'), lote = (Q, ms) => { for (let i = 0; i < 20; i++) Q.medir(ms); };
  const a = criarNitidez(0.7); lote(a, 50); assert.ok(a.rs < 0.7); const b = criarNitidez(0.7); for (let i = 0; i < 20; i++) lote(b, 16); assert.ok(b.rs > 0.8 && b.rs <= 0.95);
  const c = criarNitidez(0.9); for (let i = 0; i < 5; i++) lote(c, 50); assert.ok(c.fixo && c.rs === 0.9, 'três quedas sem ganho devolvem a nitidez');
  for (const [t, v] of [['12,5', 12.5], ['12.5', 12.5], [' 12,5 ', 12.5], ['3,5*(80-20)', 210], ['1,2/8*60', 9]]) assert.equal(calcular(t), v, t);
  for (const x of ['orbitais', 'titulacao', 'pastilha', 'reator']) { const h = fs.readFileSync(path.join(raiz, 'apps', x, 'index.html'), 'utf8'), v = [...h.matchAll(/(?:src|href)="((?!http)[^"]+\.(?:js|css))(\?v=\d+)?"/g)]; assert.ok(v.length > 6); assert.equal(new Set(v.map((m) => m[2])).size, 1, `${x}: versões diferentes`); for (const m of v) assert.ok(fs.existsSync(path.join(raiz, 'apps', x, m[1])), m[1]); }
});
