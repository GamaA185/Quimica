/* ---------- Química: pH exato pelo balanço de cargas (25 °C, atividades = concentrações) ---------- */
const KW = 1e-14;

// pKa: constantes sucessivas; z: carga da espécie totalmente protonada;
// na e cl: íons que já vêm com cada mol da amostra; com: titulante
const AMOSTRAS = {
  hcl: { nome: 'Ácido clorídrico', f: 'HCl', pKa: [], z: 0, na: 0, cl: 1, com: 'NaOH', n: 1, especies: ['Cl⁻'] },
  acetico: { nome: 'Ácido acético', f: 'CH₃COOH', pKa: [4.76], z: 0, na: 0, cl: 0, com: 'NaOH', n: 1, especies: ['CH₃COOH', 'CH₃COO⁻'] },
  fosforico: { nome: 'Ácido fosfórico', f: 'H₃PO₄', pKa: [2.15, 7.2, 12.35], z: 0, na: 0, cl: 0, com: 'NaOH', n: 3, especies: ['H₃PO₄', 'H₂PO₄⁻', 'HPO₄²⁻', 'PO₄³⁻'] },
  citrico: { nome: 'Ácido cítrico', f: 'H₃Cit', pKa: [3.13, 4.76, 6.4], z: 0, na: 0, cl: 0, com: 'NaOH', n: 3, especies: ['H₃Cit', 'H₂Cit⁻', 'HCit²⁻', 'Cit³⁻'] },
  amonia: { nome: 'Amônia', f: 'NH₃', pKa: [9.25], z: 1, na: 0, cl: 0, com: 'HCl', n: 1, especies: ['NH₄⁺', 'NH₃'] },
  carbonato: { nome: 'Carbonato de sódio', f: 'Na₂CO₃', pKa: [6.35, 10.33], z: 0, na: 2, cl: 0, com: 'HCl', n: 2, especies: ['CO₂(aq)', 'HCO₃⁻', 'CO₃²⁻'] },
};

// a e b: absorção (R, G, B) da forma ácida e da forma básica, por unidade de caminho óptico
const INDICADORES = {
  nenhum: { nome: 'Sem indicador', pKa: 7, faixa: null, cores: ['incolor', 'incolor'], a: [0, 0, 0], b: [0, 0, 0] },
  alaranjado: { nome: 'Alaranjado de metila', pKa: 3.47, faixa: [3.1, 4.4], cores: ['vermelho', 'amarelo'], a: [0.1, 4.2, 4.6], b: [0.05, 0.9, 5] },
  verde: { nome: 'Verde de bromocresol', pKa: 4.66, faixa: [3.8, 5.4], cores: ['amarelo', 'azul'], a: [0.05, 0.55, 4.5], b: [4.6, 1.7, 0.25] },
  vermelho: { nome: 'Vermelho de metila', pKa: 5.0, faixa: [4.4, 6.2], cores: ['vermelho', 'amarelo'], a: [0.15, 5, 3], b: [0.05, 0.55, 4.4] },
  azul: { nome: 'Azul de bromotimol', pKa: 7.1, faixa: [6.0, 7.6], cores: ['amarelo', 'azul'], a: [0.05, 0.55, 4.5], b: [4.8, 2.3, 0.2] },
  fenolftaleina: { nome: 'Fenolftaleína', pKa: 9.4, faixa: [8.2, 10.0], cores: ['incolor', 'rosa'], a: [0, 0, 0], b: [0.35, 5, 1.9] },
  timolftaleina: { nome: 'Timolftaleína', pKa: 9.9, faixa: [9.3, 10.5], cores: ['incolor', 'azul'], a: [0, 0, 0], b: [3.4, 1.55, 0.17] },
};

// fração de cada espécie, da mais protonada à menos protonada
function fracoes(pKa, h) {
  const t = [1];
  for (const pk of pKa) t.push((t[t.length - 1] * 10 ** -pk) / h);
  const s = t.reduce((a, b) => a + b, 0);
  return t.map((x) => x / s);
}

// t = { am, C, Va, agua, Ct }: amostra, mol/L, mL, mL de água, mol/L do titulante
function cargas(t, V, pH) {
  const a = AMOSTRAS[t.am], h = 10 ** -pH, Vt = t.Va + t.agua + V;
  const c = (t.C * t.Va) / Vt, ct = (t.Ct * V) / Vt;
  const media = a.pKa.length ? fracoes(a.pKa, h).reduce((s, x, i) => s + x * (a.z - i), 0) : 0;
  return h - KW / h + c * (media + a.na - a.cl) + (a.com === 'NaOH' ? ct : -ct);
}

// o saldo de cargas só diminui quando o pH sobe: a bissecção acha a única raiz
function pHde(t, V) {
  let lo = -1, hi = 15;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (cargas(t, V, m) > 0) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}

const equivalencias = (t) => Array.from({ length: AMOSTRAS[t.am].n }, (_, i) => ((i + 1) * t.C * t.Va) / t.Ct);

// salto de pH em ±1% do volume de equivalência: abaixo de 0,2 nenhum indicador marca o ponto
const salto = (t, V) => Math.abs(pHde(t, V * 1.01) - pHde(t, V * 0.99));
const visivel = (t, V) => salto(t, V) > 0.2;
// o indicador cujo meio da faixa de viragem fica mais perto do pH dado
const melhorIndicador = (p) => { const d = (i) => Math.abs((i.faixa[0] + i.faixa[1]) / 2 - p); return Object.values(INDICADORES).filter((i) => i.faixa).sort((a, b) => d(a) - d(b))[0]; };

const fracBasica = (ind, pH) => 1 / (1 + 10 ** (INDICADORES[ind].pKa - pH));
function absorcao(ind, pH) {
  const i = INDICADORES[ind], x = fracBasica(ind, pH);
  return i.a.map((v, k) => v * (1 - x) + i.b[k] * x);
}

if (typeof module !== 'undefined') module.exports = { KW, AMOSTRAS, INDICADORES, fracoes, cargas, pHde, equivalencias, salto, visivel, melhorIndicador, fracBasica, absorcao };
