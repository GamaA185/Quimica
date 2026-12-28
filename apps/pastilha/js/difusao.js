/* ---------- Física: difusão com reação de 1ª ordem num sólido poroso, isotérmico, regime permanente ----------
   De·(1/r^s)·d/dr(r^s·dC/dr) = k·C,  C = Cs na superfície e fluxo nulo no centro.
   s = 2 (esfera), 1 (cilindro longo), 0 (lâmina). r é a distância ao centro dividida por R. */
const FORMAS = {
  esfera: { nome: 'Esfera', s: 2, medida: 'Raio' },
  cilindro: { nome: 'Cilindro', s: 1, medida: 'Raio' },
  lamina: { nome: 'Lâmina', s: 0, medida: 'Meia espessura' },
};
// comprimento característico L = volume/área externa: R/3, R/2 e R
const divisor = (f) => FORMAS[f].s + 1;
// módulo de Thiele generalizado, φ = L·√(k/De), com R em mm, k em 1/s e De em m²/s
const thiele = (f, R, k, De) => (R * 1e-3 / divisor(f)) * Math.sqrt(k / De);

// fórmulas exatas do fator de efetividade, com o metal espalhado por toda a pastilha
function razaoBessel(x) { let c = 0; for (let n = Math.ceil(x) + 60; n >= 1; n--) c = 1 / (2 * n / x + c); return c; } // I1(x)/I0(x)
function etaExata(f, phi) {
  if (phi < 1e-3) return 1;
  if (f === 'esfera') return (1 / Math.tanh(3 * phi) - 1 / (3 * phi)) / phi;
  if (f === 'cilindro') return razaoBessel(2 * phi) / phi;
  return Math.tanh(phi) / phi;
}

/* Perfil por volumes finitos, com células mais finas perto da superfície.
   casca = espessura ativa / R (1 = pastilha toda). Devolve o perfil, a produção relativa
   a uma pastilha toda ativa e sem resistência à difusão, e a fração de volume com metal. */
function resolver(f, phi, casca = 1, N = 500) {
  const s = FORMAS[f].s, p = s + 1, K = (phi * p) ** 2, a = 1 - casca, face = [], r = [], sub = [], dia = [], sup = [], b = [];
  for (let i = 0; i <= N; i++) face.push(1 - (1 - i / N) ** 2);
  for (let i = 0; i < N; i++) r.push((face[i] + face[i + 1]) / 2);
  const vol = [];
  for (let i = 0; i < N; i++) {
    const x = Math.max(face[i], Math.min(a, face[i + 1])); vol.push((face[i + 1] ** p - x ** p) / p); // parte ativa da célula
    const w = i ? face[i] ** s / (r[i] - r[i - 1]) : 0, e = face[i + 1] ** s / ((i < N - 1 ? r[i + 1] : 1) - r[i]);
    sub.push(-w); sup.push(i < N - 1 ? -e : 0); dia.push(w + e + K * vol[i]); b.push(i < N - 1 ? 0 : e);
  }
  for (let i = 1; i < N; i++) { const m = sub[i] / dia[i - 1]; dia[i] -= m * sup[i - 1]; b[i] -= m * b[i - 1]; }
  const C = new Float64Array(N); C[N - 1] = b[N - 1] / dia[N - 1]; for (let i = N - 2; i >= 0; i--) C[i] = (b[i] - sup[i] * C[i + 1]) / dia[i];
  let prod = 0; for (let i = 0; i < N; i++) prod += C[i] * vol[i] * p;
  const metal = 1 - a ** p;
  const em = (x) => { if (x >= r[N - 1]) return C[N - 1] + (1 - C[N - 1]) * (x - r[N - 1]) / (1 - r[N - 1]); let i = 0, j = N - 1; while (j - i > 1) { const m = (i + j) >> 1; r[m] < x ? i = m : j = m; } return x <= r[0] ? C[0] : C[i] + (C[j] - C[i]) * (x - r[i]) / (r[j] - r[i]); };
  return { r, C, em, producao: prod, metal, eta: prod / metal, centro: C[0] };
}

// menor casca que mantém a fração pedida da produção da pastilha toda ativa
function cascaMinima(f, phi, meta) {
  const cheia = resolver(f, phi).producao; let a = 0, b = 1;
  for (let i = 0; i < 30; i++) { const m = (a + b) / 2; resolver(f, phi, m).producao < meta * cheia ? a = m : b = m; }
  return b;
}

/* Moléculas: passeio ao acaso com o mesmo φ. Em cada passo, quem está na parte ativa reage
   com probabilidade 1 − e^(−k·dt). Fora da pastilha, um banho mantém a concentração em Cs.
   O passo é finito, então a borda do banho entra 0,58 passo na pastilha (extrapolação de Milne).
   A cena só mostra o corte, então basta simular a metade z ≤ 0, com espelho em z = 0. */
const TAM = { esfera: [1, 1, 1], cilindro: [0.72, 1.05, 0.72], lamina: [1.05, 0.42, 0.8] };
function posicao(f, x, y, z) { return f === 'esfera' ? Math.hypot(x, y, z) : f === 'cilindro' ? Math.hypot(x, z) / 0.72 : Math.abs(y) / 0.42; }
class Moleculas {
  constructor(f, phi, casca, densidade, rnd = Math.random) {
    Object.assign(this, { f, casca, rnd, n: 0, dens: densidade }); const e = f === 'esfera' ? 1 : f === 'cilindro' ? 0.72 : 0.42; this.esc = e;
    this.kR = phi * (FORMAS[f].s + 1); // R·√(k/De)
    this.sigma = Math.min(0.03, 0.45 / this.kR); this.banho = Math.max(0.1, 4 * this.sigma); // em unidades de R
    this.borda = 1 - 0.5826 * this.sigma; this.p = 1 - Math.exp(-(this.kR ** 2) * this.sigma ** 2 / 2);
    const m = 1 + this.banho; this.lim = f === 'esfera' ? [m, m, m] : f === 'cilindro' ? [m * e, 1.05, m * e] : [1.05, m * e, 0.8];
    this.vBanho = f === 'esfera' ? 4 / 3 * Math.PI * (m ** 3 - this.borda ** 3) / 2 : f === 'cilindro' ? Math.PI * e * e * (m * m - this.borda ** 2) * 2.1 / 2 : 2 * 1.05 * 0.8 * 2 * e * (m - this.borda);
    this.cx = 4 * this.lim[0] * this.lim[1] * this.lim[2]; const cap = Math.ceil(this.cx * densidade * 1.3) + 500; this.pos = new Float32Array(cap * 4);
    const perfil = resolver(f, phi, casca, 200);
    for (let i = 0, N = Math.round(this.cx * densidade); i < N; i++) { const q = this.ponto(), s = posicao(f, ...q); if (s > m) continue; this.por(q, s > this.borda || rnd() < perfil.em(s) ? 0 : 1); }
  }
  ponto() { const L = this.lim, r = this.rnd; return [(2 * r() - 1) * L[0], (2 * r() - 1) * L[1], -r() * L[2]]; }
  // sorteia um ponto uniforme na camada do banho, borda < s < 1 + banho
  doBanho() {
    const r = this.rnd, m = 1 + this.banho, b = this.borda, L = this.lim, e = this.esc;
    if (this.f === 'esfera') { const R = Math.cbrt(b ** 3 + r() * (m ** 3 - b ** 3)), c = 2 * r() - 1, t = -Math.PI * r(), q = R * Math.sqrt(1 - c * c); return [q * Math.cos(t), R * c, q * Math.sin(t)]; }
    if (this.f === 'cilindro') { const R = e * Math.sqrt(b * b + r() * (m * m - b * b)), t = -Math.PI * r(); return [R * Math.cos(t), (2 * r() - 1) * L[1], R * Math.sin(t)]; }
    return [(2 * r() - 1) * L[0], (r() < 0.5 ? -1 : 1) * e * (b + r() * (m - b)), -r() * L[2]];
  }
  por(q, tipo) { const i = this.n * 4; if (i + 4 > this.pos.length) return; this.pos[i] = q[0]; this.pos[i + 1] = q[1]; this.pos[i + 2] = q[2]; this.pos[i + 3] = tipo; this.n++; }
  passo() {
    const P = this.pos, f = this.f, h = this.sigma * this.esc * Math.sqrt(3) * 2, r = this.rnd, a = 1 - this.casca, L = this.lim;
    for (let i = 0; i < this.n; i++) {
      const j = i * 4; let x = P[j] + (r() - 0.5) * h, y = P[j + 1] + (r() - 0.5) * h, z = P[j + 2] + (r() - 0.5) * h;
      if (f === 'cilindro') { if (Math.abs(y) > L[1]) y = Math.sign(y) * 2 * L[1] - y; } else if (f === 'lamina') { if (Math.abs(x) > L[0]) x = Math.sign(x) * 2 * L[0] - x; if (Math.abs(z) > L[2]) z = Math.sign(z) * 2 * L[2] - z; }
      if (z > 0) z = -z;
      const s = posicao(f, x, y, z);
      if (s > this.borda) { this.n--; const u = this.n * 4; P[j] = P[u]; P[j + 1] = P[u + 1]; P[j + 2] = P[u + 2]; P[j + 3] = P[u + 3]; i--; continue; } // saiu: o banho repõe
      P[j] = x; P[j + 1] = y; P[j + 2] = z; if (P[j + 3] === 0 && s >= a && r() < this.p) P[j + 3] = 1;
    }
const V = this.vBanho * this.dens, N = Math.floor(V) + (r() < V % 1 ? 1 : 0); for (let i = 0; i < N; i++) this.por(this.doBanho(), 0);
  }
}
if (typeof module !== 'undefined') module.exports = { razaoBessel, FORMAS, TAM, divisor, thiele, etaExata, resolver, cascaMinima, posicao, Moleculas };
