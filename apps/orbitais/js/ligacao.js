/* ---------- Ligação: dois prótons e um elétron (H₂⁺), por combinação de orbitais atômicos ----------
   ψ± = (φa ± φb) / √(2(1 ± S)).  Os prótons ficam no eixo z, em −R/2 e +R/2.
   φb é a imagem de φa no espelho do meio, então "soma" sempre junta sinais iguais entre os núcleos.
   Energia em relação aos átomos separados, em hartree:  ΔE± = 1/R − (J ± K)/(1 ± S),
   com S = ∫φa·φb, J = ∫φa²/rb e K = ∫φa·φb/rb.
   A energia só é usada no par 1s. No par 2p de frente este modelo põe o mínimo em 4,5 a0, e o cálculo exato
   do H₂⁺ põe em 8,8 a0, porque o 2p puro se mistura com 1s e 2s. Nos pares 2p o site mostra a sobreposição S. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./fisica.js'));
const EV = 27.2114, ANG = 0.529177;
// R: distâncias do controle; R0: distância inicial, a mesma nos dois pares 2p para comparar
const PARES = {
  '1s': { o: [1, 0, 0], nome: '1s com 1s', tipo: 'σ', sub: '1s', R: [0.8, 7], R0: 2.5, passo: 0.05, energia: true },
  '2ps': { o: [2, 1, 0], nome: '2p de frente', tipo: 'σ', sub: '2p', R: [5.5, 18], R0: 9, passo: 0.1 },
  '2pp': { o: [2, 1, -1], nome: '2p de lado', tipo: 'π', sub: '2p', R: [5.5, 18], R0: 9, passo: 0.1 },
};
// nós e pesos de Gauss-Legendre em [0, 1]
function gauss(n) {
  const x = [], w = [];
  for (let i = 0; i < n; i++) {
    let t = Math.cos(Math.PI * (i + 0.75) / (n + 0.5)), d = 1;
    for (let q = 0; q < 50; q++) { let a = 1, b = t; for (let k = 2; k <= n; k++) [a, b] = [b, ((2 * k - 1) * t * b - (k - 1) * a) / k]; d = n * (t * b - a) / (t * t - 1); const p = b / d; t -= p; if (Math.abs(p) < 1e-15) break; }
    x.push((1 - t) / 2); w.push(1 / ((1 - t * t) * d * d));
  }
  return [x, w];
}
const GX = gauss(56), GE = gauss(40);
/* Coordenadas elípticas: ξ = (ra + rb)/R, η = (ra − rb)/R. O volume traz o fator ξ² − η² = 4·ra·rb/R²,
   que cancela o 1/rb: a integral fica lisa. */
function integrais(par, R) {
  const o = orbital(...PARES[par].o), az = o.m ? Math.PI : 2 * Math.PI, h = R / 2, um = Math.sqrt(2 * o.rmax / R); let S = 0, J = 0, K = 0;
  for (let i = 0; i < 56; i++) {
    const u = GX[0][i] * um, xi = 1 + u * u, wx = GX[1][i] * um * 2 * u;
    for (let j = 0; j < 40; j++) {
      const eta = 2 * GE[0][j] - 1, w = wx * GE[1][j] * 2 * az * h * h, ra = h * (xi + eta), rb = h * (xi - eta), z = h * xi * eta, q = h * Math.sqrt((xi * xi - 1) * (1 - eta * eta));
      const a = psi(o, 0, q, z + h), b = psi(o, 0, q, h - z);
      S += w * h * (xi * xi - eta * eta) * a * b; J += w * (ra / h) * a * a; K += w * (ra / h) * a * b; // h·(ξ²−η²)/rb = ra/h
    }
  }
  return { S, J, K };
}
const energia = (i, R, s) => 1 / R - (i.J + s * i.K) / (1 + s * i.S);
// curva de energia das duas combinações, calculada uma vez por par
const curvas = {};
function curvaE(par) {
  if (curvas[par]) return curvas[par]; const [a, b] = PARES[par].R, c = [];
  for (let i = 0; i <= 90; i++) { const R = a + (b - a) * i / 90, g = integrais(par, R); c.push([R, energia(g, R, 1) * EV, energia(g, R, -1) * EV, g.S]); }
  return curvas[par] = c;
}
function minimo(par, s) {
  const c = curvaE(par), k = s > 0 ? 1 : 2; let i = 0; c.forEach((p, j) => { if (p[k] < c[i][k]) i = j; }); if (!i || i === c.length - 1) return null;
  let a = c[i - 1][0], b = c[i + 1][0]; const f = (R) => energia(integrais(par, R), R, s);
  for (let q = 0; q < 40; q++) { const x = a + (b - a) * 0.382, y = a + (b - a) * 0.618; f(x) < f(y) ? b = y : a = x; }
  const R = (a + b) / 2; return { R, E: f(R) * EV };
}
// rapido: grade mais grossa, para quando a distância muda a cada quadro
function molecula(par, s, R, rapido = false) {
  const o = orbital(...PARES[par].o), g = integrais(par, R), h = R / 2, c = 1 / Math.sqrt(2 * (1 + s * g.S));
  const m = { lig: true, id: 'L' + par + (s > 0 ? '+' : '-'), par, s, R, h, c, n: o.n, l: o.l, m: o.m, atomo: o, S: g.S, E: energia(g, R, s) * EV };
  m.psi = (x, y, z) => c * (psi(o, x, y, z + h) + s * psi(o, x, y, h - z));
  // probabilidade -> corte de |ψ|², e fração do elétron entre os dois planos que passam pelos núcleos
  const B = 5000, hist = new Float64Array(B), far = new Float64Array(B), LO = -40, HI = 0, nu = rapido ? 90 : 150, ne = rapido ? 48 : 84, np = o.m ? 10 : 1, um = Math.sqrt(1.6 * o.rmax / R); let tot = 0, meio = 0;
  for (let i = 0; i < nu; i++) {
    const u = (i + 0.5) / nu * um, xi = 1 + u * u;
    for (let j = 0; j < ne; j++) {
      const eta = (j + 0.5) / ne, z = h * xi * eta, q = h * Math.sqrt((xi * xi - 1) * (1 - eta * eta)), v = u * (xi * xi - eta * eta), d0 = m.psi(0, q, z) ** 2, far0 = Math.hypot(q, z);
      for (let f = 0; f < np; f++) { const k = o.m ? Math.cos((f + 0.5) / np * Math.PI / 2) ** 2 : 1, d = d0 * k, w = d * v; tot += w; if (z < h) meio += w; const e = Math.floor((Math.log(d + 1e-300) - LO) / (HI - LO) * B); if (e >= 0 && e < B) { hist[e] += w; if (far0 > far[e]) far[e] = far0; } }
    }
  }
  m.meio = meio / tot; let ac = 0, rf = 0; const tab = [];
  for (let e = B - 1; e >= 0; e--) { ac += hist[e] / tot; rf = Math.max(rf, far[e]); if (hist[e]) tab.push([ac, Math.exp(LO + (e + 0.5) * (HI - LO) / B), rf]); }
  m.level = (p) => { let a = 0, b = tab.length - 1; while (a < b) { const k = a + b >> 1; tab[k][0] < p ? a = k + 1 : b = k; } return { d: tab[a][1], reach: tab[a][2] + 0.05 }; };
  return m;
}
// sorteio exato: escolhe um átomo, sorteia nele e aceita na proporção de |φa ± φb|² sobre 2(φa² + φb²)
function sorteia(m, rnd = Math.random) {
  if (!m.lig) return sample(m, rnd);
  for (;;) { const q = sample(m.atomo, rnd), z = rnd() < 0.5 ? q[2] - m.h : m.h - q[2], a = psi(m.atomo, q[0], q[1], z + m.h), b = psi(m.atomo, q[0], q[1], m.h - z); if (rnd() * 2 * (a * a + b * b) <= (a + m.s * b) ** 2) return [q[0], q[1], z]; }
}
const valor = (o, x, y, z) => (o.lig ? o.psi(x, y, z) : psi(o, x, y, z));
if (typeof module !== 'undefined') module.exports = { PARES, EV, ANG, integrais, energia, curvaE, minimo, molecula, sorteia, valor };
