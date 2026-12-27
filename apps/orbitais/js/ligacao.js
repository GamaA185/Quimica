/* ---------- Ligação: dois prótons e um elétron (H₂⁺) ----------
   ψ± = c·(φa ± φb), com os prótons no eixo z, em −R/2 e +R/2. φb é a imagem de φa no espelho do meio,
   então "soma" sempre junta sinais iguais entre os núcleos.
   Par 1s: cada onda se deforma quando o outro próton chega (forma de Guillemin–Zener, 1929),
     φa = exp(−p·ra − q·rb),  ou seja  ψ+ ∝ e^(−a(ra+rb))·cosh(b(ra−rb))  e  ψ− com senh,  p = a + b, q = a − b.
     a e b minimizam a energia em cada R. Longe, p → 1 e q → 0: sobra o 1s do hidrogênio.
     A energia fica a menos de 0,01 eV da solução exata do H₂⁺ em toda a faixa do ligante.
   Pares 2p: soma de orbitais 2p puros. A forma vale para comparar σ com π, mas a energia enganaria
     (o 2p puro se mistura com 1s e 2s), então o site mostra a sobreposição S = ∫φa·φb. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./fisica.js'));
const EV = 27.2114, ANG = 0.529177;
// R: distâncias do controle; R0: distância inicial, a mesma nos dois pares 2p para comparar
const PARES = {
  '1s': { o: [1, 0, 0], nome: '1s com 1s', tipo: 'σ', sub: '1s', R: [0.8, 7], R0: 2, passo: 0.05, energia: true },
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
/* Energia do par 1s, em hartree, contando a repulsão dos prótons. As integrais em ξ são fechadas; as em η, por quadratura. */
function energiaGZ(a, b, R, s) {
  const k = 2 * a * R, A0 = 1 / k, A1 = A0 + 1 / k ** 2, A2 = A0 + 2 / k ** 2 + 2 / k ** 3, be = b * R; let B0 = 0, B2 = 0, D = 0;
  for (let j = 0; j < 40; j++) { const e = GE[0][j], w = 2 * GE[1][j], c = Math.cosh(be * e), h = Math.sinh(be * e), y = s > 0 ? c : h, d = s > 0 ? h : c; B0 += w * y * y; B2 += w * e * e * y * y; D += w * (1 - e * e) * be * be * d * d; }
  const N = R ** 3 / 8 * (A2 * B0 - A0 * B2), T = R / 4 * ((a * R) ** 2 * (A2 - A0) * B0 + A0 * D) / N, V = -R * R / 2 * A1 * B0 / N + 1 / R;
  return { E: T + V, T, N: 2 * Math.PI * N * Math.exp(-k) };
}
// melhores a e b para esta distância, a partir de um palpite
function onda1s(R, s, [a, b] = [0.7, 0.45], passo = 0.05) {
  let m = energiaGZ(a, b, R, s);
  while (passo > 2e-6) { let andou = false; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const u = a + x * passo, v = b + y * passo; if (u < 0.05 || v < 1e-3) continue; const n = energiaGZ(u, v, R, s); if (n.E < m.E) { m = n; a = u; b = v; andou = true; } } if (!andou) passo /= 3; }
  // no ótimo vale o virial: dE/dR = −(T + E)/R
  return { a, b, c: 0.5 / Math.sqrt(m.N), E: m.E + 0.5, dE: -(m.T + m.E) / R };
}
// curva de energia das duas combinações, calculada uma vez por par
const curvas = {};
function curvaE(par) {
  if (curvas[par]) return curvas[par]; const [a, b] = PARES[par].R, c = [];
  if (PARES[par].energia) { let m, n; for (let i = 90; i >= 0; i--) { const R = a + (b - a) * i / 90; m = onda1s(R, 1, m && [m.a, m.b]); n = onda1s(R, -1, n ? [n.a, n.b] : [0.5, 0.5]); c[i] = [R, m.E * EV, n.E * EV, m, n]; } }
  else for (let i = 0; i <= 90; i++) { const R = a + (b - a) * i / 90; c.push([R, 0, 0, integrais(par, R).S]); }
  return curvas[par] = c;
}
// energia (hartree) e força −dE/dR em qualquer distância, por Hermite cúbico entre os 91 pontos: força contínua conserva a energia
function campo(s, R) {
  const c = curvaE('1s'), [a, b] = PARES['1s'].R, d = (b - a) / 90, i = Math.max(0, Math.min(89, Math.floor((R - a) / d))), k = s > 0 ? 3 : 4, u = c[i][k], v = c[i + 1][k], t = (R - c[i][0]) / d, D = v.E - u.E;
  return { E: u.E + t * (u.dE * d + t * (3 * D - (2 * u.dE + v.dE) * d + t * ((u.dE + v.dE) * d - 2 * D))), F: -(u.dE * d + 2 * t * (3 * D - (2 * u.dE + v.dE) * d) + 3 * t * t * ((u.dE + v.dE) * d - 2 * D)) / d };
}
/* Movimento dos prótons: massa reduzida real (918 elétrons) na curva de energia, como na aproximação de Born–Oppenheimer.
   e = {R, v}; dt em fs; atrito em 1/fs (0 = nada tira energia). Verlet, com o passo dividido. */
const MU = 1836.15267 / 2, FS = 41.341374;
function mover(e, s, dt, atrito = 0) {
  const n = Math.ceil(Math.abs(dt) / 0.02), h = dt / n * FS, g = Math.exp(-atrito * dt / n);
  for (let i = 0; i < n; i++) { e.v += campo(s, e.R).F / MU * h / 2; e.R += e.v * h; e.v = (e.v + campo(s, e.R).F / MU * h / 2) * g; }
  return e;
}
const total = (e, s) => (campo(s, e.R).E + MU * e.v * e.v / 2) * EV;
function minimo(par, s) {
  const c = curvaE(par), k = s > 0 ? 1 : 2; let i = 0; c.forEach((p, j) => { if (p[k] < c[i][k]) i = j; }); if (!i || i === c.length - 1) return null;
  let a = c[i - 1][0], b = c[i + 1][0]; const f = (R) => campo(s, R).E;
  for (let q = 0; q < 40; q++) { const x = a + (b - a) * 0.382, y = a + (b - a) * 0.618; f(x) < f(y) ? b = y : a = x; }
  const R = (a + b) / 2; return { R, E: f(R) * EV };
}
// rapido: grade mais grossa, para quando a distância muda a cada quadro
function molecula(par, s, R, rapido = false) {
  const o = orbital(...PARES[par].o), h = R / 2, m = { lig: true, id: 'L' + par + (s > 0 ? '+' : '-'), par, s, R, h, n: o.n, l: o.l, m: o.m, atomo: o };
  if (PARES[par].energia) {
    const t = curvaE(par), i = Math.max(0, Math.min(90, Math.round((R - t[0][0]) / (t[1][0] - t[0][0])))), g = t[i][s > 0 ? 3 : 4], w = onda1s(R, s, [g.a, g.b], 0.004);
    Object.assign(m, { c: w.c, E: w.E * EV, a: w.a, b: w.b, P: w.a + w.b, Q: w.a - w.b }); m.onda = (x, y, z) => { const r = x * x + y * y; return Math.exp(-m.P * Math.sqrt(r + (z + h) ** 2) - m.Q * Math.sqrt(r + (z - h) ** 2)); };
  } else { m.S = integrais(par, R).S; m.c = 1 / Math.sqrt(2 * (1 + s * m.S)); m.onda = (x, y, z) => psi(o, x, y, z + h); }
  const c = m.c; m.psi = (x, y, z) => c * (m.onda(x, y, z) + s * m.onda(x, y, -z)); // onda: a parte do próton em −R/2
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
// sorteio exato no par 1s: ξ pela exponencial, η por rejeição, e o fator de volume ξ² − η² no fim
function sorteiaGZ(m, rnd) {
  const k = 2 * m.a * m.R, be = m.b * m.R, g = (s) => (s > 0 ? Math.cosh : Math.sinh), f = g(m.s), top = f(be) ** 2, p1 = 1 / k, p2 = 2 / k ** 2, p3 = 2 / k ** 3, ln = () => -Math.log(1 - rnd()) / k;
  for (;;) {
    const u = rnd() * (p1 + p2 + p3), xi = 1 + ln() + (u > p1 ? ln() : 0) + (u > p1 + p2 ? ln() : 0), eta = 2 * rnd() - 1; if (rnd() * top > f(be * eta) ** 2 || rnd() * xi * xi > xi * xi - eta * eta) continue;
    const q = m.h * Math.sqrt((xi * xi - 1) * (1 - eta * eta)), t = 2 * Math.PI * rnd(); return [q * Math.cos(t), q * Math.sin(t), m.h * xi * eta];
  }
}
// nos pares 2p: escolhe um átomo, sorteia nele e aceita na proporção de |φa ± φb|² sobre 2(φa² + φb²)
function sorteia(m, rnd = Math.random) {
  if (!m.lig) return sample(m, rnd); if (m.a) return sorteiaGZ(m, rnd);
  for (;;) { const q = sample(m.atomo, rnd), z = rnd() < 0.5 ? q[2] - m.h : m.h - q[2], a = psi(m.atomo, q[0], q[1], z + m.h), b = psi(m.atomo, q[0], q[1], m.h - z); if (rnd() * 2 * (a * a + b * b) <= (a + m.s * b) ** 2) return [q[0], q[1], z]; }
}
const valor = (o, x, y, z) => (o.lig ? o.psi(x, y, z) : psi(o, x, y, z));
if (typeof module !== 'undefined') module.exports = { PARES, EV, ANG, integrais, energiaGZ, onda1s, campo, mover, total, curvaE, minimo, molecula, sorteia, valor };
