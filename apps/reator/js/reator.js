/* ---------- CSTR exotérmico com camisa: óxido de propileno + água → propilenoglicol ----------
   dC/dt = (C0 − C)/τ − k·C
   dT/dt = (T0 − T)/τ + J·k·C − K·(T − Ta)/(ρcp·V)
   Unidades: min, kmol/m³ e K por dentro; °C nas telas. Cinética e calor de reação do exemplo clássico do Fogler
   (reação de 1ª ordem no óxido, com água em excesso e catalisador ácido); o vaso, a camisa e os limites são deste site. */
const ZERO = 273.15;
const REA = {
  k0: 16.96e12 / 60, EaR: 75362 / 8.314, // 1/min; K
  dH: 84670, // kJ/kmol liberados
  rc: 3568, // kJ/(m³·K), densidade × calor específico da mistura
  V: 1.2, UA: 8, // m³; kW/K na parede da camisa
  cpw: 4.186, // kJ/(kg·K), água da camisa
  limite: 82, disco: 100, // °C: alarme e disco de ruptura
};
const SUBIDA = REA.dH / REA.rc; // K por kmol/m³ convertido
const kT = (T) => REA.k0 * Math.exp(-REA.EaR / T);
// a camisa troca no máximo UA; com pouca água, ela esquenta no caminho e tira menos calor (kW/K)
const troca = (w) => (w > 0 ? w * REA.cpw * (1 - Math.exp(-REA.UA / (w * REA.cpw))) : 0);
// p: q (m³/h), C0 (kmol/m³), T0 e Ta (°C), w (kg/s)
const tau = (p) => REA.V / p.q * 60;
function taxas(p, C, T) {
  const t = tau(p), r = kT(T) * C;
  return [(p.C0 - C) / t - r, (p.T0 + ZERO - T) / t + SUBIDA * r - troca(p.w) * 60 / (REA.rc * REA.V) * (T - p.Ta - ZERO)];
}
// Runge-Kutta de 4ª ordem com passo que encolhe quando a reação dispara
function avancar(p, C, T, dt) {
  let feito = 0;
  while (feito < dt - 1e-12) {
    const h = Math.min(dt - feito, 0.05, 0.12 / (kT(T) * (1 + SUBIDA * C * REA.EaR / (T * T)) + 1 / tau(p)));
    const a = taxas(p, C, T), b = taxas(p, C + a[0] * h / 2, T + a[1] * h / 2), c = taxas(p, C + b[0] * h / 2, T + b[1] * h / 2), d = taxas(p, C + c[0] * h, T + c[1] * h);
    C += h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]); T += h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1]); feito += h;
  }
  return [Math.max(0, C), T];
}
/* Curvas de Van Heerden em kW, com a composição em regime naquela temperatura:
   gerado = calor da reação; retirado = aquecer a alimentação + camisa. Regime onde elas se cruzam. */
const convReg = (p, T) => { const a = tau(p) * kT(T); return a / (1 + a); };
const gerado = (p, T) => p.q / 3600 * p.C0 * REA.dH * convReg(p, T);
const retirado = (p, T) => p.q / 3600 * REA.rc * (T - p.T0 - ZERO) + troca(p.w) * (T - p.Ta - ZERO);
function regimes(p) {
  const f = (T) => gerado(p, T) - retirado(p, T), r = []; let A = 260, fa = f(A);
  for (let T = 260.25; T < 460; T += 0.25) {
    const fb = f(T);
    if (fa > 0 !== fb > 0) {
      let l = A, h = T; for (let i = 0; i < 50; i++) { const m = (l + h) / 2; f(m) > 0 === fa > 0 ? l = m : h = m; }
      r.push(estabilidade(p, (l + h) / 2));
    }
    A = T; fa = fb;
  }
  return r;
}
// linearização: determinante negativo = sela (ponto de não retorno); traço positivo = oscila
function estabilidade(p, T) {
  const t = tau(p), k = kT(T), C = p.C0 / (1 + t * k), kl = k * REA.EaR / (T * T), b = troca(p.w) * 60 / (REA.rc * REA.V);
  const a11 = -1 / t - k, a12 = -kl * C, a21 = SUBIDA * k, a22 = -1 / t - b + SUBIDA * kl * C, tr = a11 + a22, det = a11 * a22 - a12 * a21;
  return { T, C, X: 1 - C / p.C0, tipo: det < 0 ? 'sela' : tr > 0 ? 'oscila' : 'estavel' };
}
/* Controlador PI: abre a água quando esquenta. A integral para quando a válvula chega ao fim do curso. */
const PI = { Kc: 2, Ti: 10, base: 2, max: 12 }; // kg/s por °C; min; kg/s; kg/s
function controle(e, dt, est) {
  const u = PI.base + PI.Kc * (e + est.i / PI.Ti), s = Math.max(0, Math.min(PI.max, u));
  if (u === s || (u > s) !== (e > 0)) est.i += e * dt;
  return s;
}
/* A planta no tempo: vale para a tela, o roteiro, o jogo e os testes.
   M: óxido + glicol no tanque; segue só a alimentação, porque a reação troca um pelo outro.
   ini pode ser [C, T, M]; sem M, vale a alimentação atual. eventos: [minuto, mudanças, aviso]; bomba: vazão máxima de água que existe naquele momento. */
class Planta {
  constructor(p, ini = 'frio', ctrl = null) {
    Object.assign(this, { p: { ...p }, t: 0, ctrl, est: { i: 0 }, bomba: PI.max, rompeu: false, eventos: [], pico: -99, hist: [] });
    const r = regimes(p), g = { quente: r[r.length - 1], meio: r[1] || r[0] }[ini];
    [this.C, this.T] = g ? [g.C, g.T] : ini === 'frio' ? [p.C0, p.T0 + ZERO] : [ini[0], ini[1] + ZERO];
    this.M = Array.isArray(ini) ? ini[2] ?? p.C0 : p.C0;
    if (ctrl !== null) this.ligar(ctrl);
  }
  get Tc() { return this.T - ZERO; }
  get glicol() { return Math.max(0, this.M - this.C); }
  // parte do óxido que está saindo já convertida; não depende da alimentação do momento
  get X() { return this.M > 1e-9 ? this.glicol / this.M : 0; }
  // entra em automático sem dar tranco na válvula
  ligar(sp) { this.ctrl = sp; this.est.i = (this.p.w - PI.base) / PI.Kc * PI.Ti - (this.Tc - sp) * PI.Ti; }
  passo(dt) {
    for (let falta = dt; falta > 1e-9 && !this.rompeu; falta -= 0.05) {
      const h = Math.min(0.05, falta);
      while (this.eventos.length && this.eventos[0][0] <= this.t + 1e-9) { const [, m, txt] = this.eventos.shift(), { bomba, ...q } = m; Object.assign(this.p, q); if (bomba !== undefined) this.bomba = bomba; if (txt) this.aviso = txt; }
      if (this.ctrl !== null) this.p.w = controle(this.Tc - this.ctrl, h, this.est);
      [this.C, this.T] = avancar({ ...this.p, w: Math.min(this.p.w, this.bomba) }, this.C, this.T, h); this.M = this.p.C0 + (this.M - this.p.C0) * Math.exp(-h / tau(this.p)); this.t += h;
      this.pico = Math.max(this.pico, this.Tc); if (this.Tc >= REA.disco) { this.rompeu = true; this.T = REA.disco + ZERO; this.pico = REA.disco; }
      if (!this.hist.length || this.t - this.hist[this.hist.length - 1][0] >= 0.1) { this.hist.push([this.t, this.Tc, this.X]); if (this.hist.length > 1300) this.hist.shift(); }
    }
    return this;
  }
}
/* ---------- Jogo ---------- cada turno dura 36 min de planta; só conta o que sai abaixo do limite */
const TURNO = 36;
const TURNOS = [
  { nome: 'Sol e chuva', p: { q: 10, C0: 4, T0: 20, Ta: 20, w: 8 }, dica: 'Quanto mais quente, mais produto. Mas acima de 82 °C nada conta.', ev: [[8, { T0: 29 }, 'Bateu sol no tanque de alimentação: a entrada subiu para 29 °C.'], [22, { T0: 12 }, 'Chuva forte: a entrada caiu para 12 °C.']] },
  { nome: 'Carga forte', folga: 0.95, p: { q: 10, C0: 3.4, T0: 24, Ta: 20, w: 4 }, dica: 'A concentração da alimentação vai mudar.', ev: [[10, { C0: 4.3 }, 'Tambor novo: a alimentação subiu de 3,4 para 4,3 kmol/m³.']] },
  { nome: 'Bomba em manutenção', folga: 0.94, p: { q: 10, C0: 4, T0: 20, Ta: 20, w: 5 }, dica: 'A bomba de água vai parar no minuto 14, por 2 minutos. Prepare o reator antes.', ev: [[11, {}, 'Faltam 3 minutos para a bomba parar.'], [14, { bomba: 0 }, 'Bomba parada: sem água na camisa.'], [16, { bomba: 12 }, 'A bomba voltou.']] },
  { nome: 'Pedido urgente', p: { q: 8, C0: 4, T0: 22, Ta: 20, w: 4 }, dica: 'A vazão vai subir. Água demais agora pode apagar o reator.', ev: [[10, { q: 15 }, 'Pedido urgente: a vazão foi de 8 para 15 m³/h.']] },
  { nome: 'Reator nervoso', ini: [2.4, 37], folga: 0.87, p: { q: 6, C0: 4, T0: 20, Ta: 20, w: 8 }, dica: 'Com esta vazão ele sobe e desce sozinho. Descubra a água que o acalma.', ev: [[22, { Ta: 28 }, 'A torre de resfriamento perdeu força: a água agora chega a 28 °C.']] },
];
// 100 pontos = produzir como se o reator passasse o turno a 78 °C (menos a folga dos turnos em que isso não é possível)
class Turno {
  constructor(i) { const g = TURNOS[i]; this.g = g; this.planta = new Planta(g.p, g.ini || 'quente'); this.planta.eventos = g.ev.map((e) => [...e]); this.bom = 0; }
  passo(dt) {
    for (let falta = Math.min(dt, TURNO - this.planta.t); falta > 1e-9; falta -= 0.05) {
      const x = this.planta, h = Math.min(0.05, falta), f = x.p.q / 60 * h;
      if (x.rompeu) x.t += h; else x.passo(h); if (!x.rompeu && x.Tc <= REA.limite) this.bom += f * x.glicol;
    }
    return this;
  }
  get fim() { return this.planta.t >= TURNO - 1e-6 || this.planta.rompeu; }
  // produto bom contra o que o turno inteiro poderia render
  get pontos() { const x = { ...this.g.p }; let r = 0, t = 0; for (const [m, d] of [...this.g.ev, [TURNO, {}]]) { r += (m - t) * x.q / 60 * x.C0 * convReg(x, 78 + ZERO); t = m; Object.assign(x, d); } return Math.round(100 * Math.min(1, this.bom / (r * (this.g.folga || 1)))); }
}
if (typeof module !== 'undefined') module.exports = { ZERO, REA, PI, SUBIDA, kT, troca, tau, taxas, avancar, convReg, gerado, retirado, regimes, estabilidade, controle, Planta, TURNO, TURNOS, Turno };
