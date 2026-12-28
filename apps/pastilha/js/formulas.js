/* ---------- As fórmulas da pastilha, com os números do momento ----------
   Estado x = { f, R (mm), k (1/s), De (m²/s), casca, phi, sol, cheia }: estadoDe() monta um igual ao da tela. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('../../../comum/conta.js'), require('./difusao.js'));
const sg = (x, n = 3) => (+x.toPrecision(n)).toLocaleString('pt-BR', { maximumSignificantDigits: n, useGrouping: false });
const dez = (x) => { const e = Math.floor(Math.log10(x) + 1e-9), m = x / 10 ** e; return `${sg(m, 2)}·10${`${e}`.replace(/./g, (c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)])}`; };
const rz = (a) => `<span class="raiz">√<span>${a}</span></span>`, De_ = L_('D', 'e'), eta_ = L_('η'), phi_ = L_('φ'), pct = (v) => `${nf(v * 100, v < 0.0995 ? 1 : 0)}%`;
const estadoDe = (s) => { const x = { f: 'esfera', casca: 1, ...s }; x.phi = thiele(x.f, x.R, x.k, x.De); x.sol = resolver(x.f, x.phi, x.casca); x.cheia = x.casca < 1 ? resolver(x.f, x.phi) : x.sol; return x; };
const Lc = (x) => x.R / divisor(x.f), kEta = (x) => x.k * x.cheia.eta, penetra = (x) => Math.sqrt(x.De / x.k) * 1e3, mantem = (x) => x.sol.producao / x.cheia.producao;
const ONDE = {
  L: ['L', 'tamanho que importa: volume ÷ área externa'], R: ['R', 'raio (na lâmina, meia espessura)'], phi: ['φ', 'módulo de Thiele: pressa da reação contra pressa da difusão'], k: ['k', 'velocidade da reação, 1/s'], De: ['Dₑ', 'difusão nos poros, m²/s'],
  eta: ['η', 'efetividade: o que ela produz ÷ o que produziria sem depender da difusão'], d: ['δ', 'até onde o reagente penetra'], e: ['e', 'espessura da casca com metal'], C: ['Cs', 'reagente do lado de fora'], tanh: ['tanh', 'tangente hiperbólica, tecla da calculadora'],
};
const FORMULAS = {
  L: { nome: 'Tamanho', onde: ['L', 'R'], simb: (x) => `${L_('L')} = ${fr('volume', 'área externa')} = ${divisor(x.f) > 1 ? fr(L_('R'), divisor(x.f)) : L_('R')}`,
    conta: (x) => ({ val: Lc(x), num: `${divisor(x.f) > 1 ? fr(sg(x.R), divisor(x.f)) : sg(x.R)} = <b>${sg(Lc(x))} mm</b>` }) },
  phi: { nome: 'Thiele', onde: ['phi', 'L', 'k', 'De'], simb: `${phi_} = ${L_('L')} · ${rz(`${L_('k')} / ${De_}`)}`,
    conta: (x) => ({ val: x.phi, num: `${dez(Lc(x) / 1e3)} m · ${rz(`${sg(x.k)} / ${dez(x.De)}`)} = <b>${sg(x.phi)}</b>`, nota: x.phi < 0.4 ? 'Bem menor que 1: a difusão ganha, e o reagente chega a toda parte.' : x.phi > 3 ? 'Bem maior que 1: a reação ganha, e o reagente acaba antes do meio.' : 'Perto de 1: as duas disputam.' }) },
  eta: { nome: 'Efetividade', onde: ['eta', 'phi', 'tanh'], simb: (x) => (x.f === 'esfera' ? `${eta_} = ${fr('1', phi_)} · (${fr('1', `tanh 3${phi_}`)} − ${fr('1', `3${phi_}`)})` : x.f === 'lamina' ? `${eta_} = ${fr(`tanh ${phi_}`, phi_)}` : `${eta_} = ${fr('1', phi_)} · ${fr(`I₁(2${phi_})`, `I₀(2${phi_})`)}`),
    conta: (x) => { const p = x.phi, v = etaExata(x.f, p); return { val: v, num: `${x.f === 'esfera' ? `${fr('1', sg(p))} · (${fr('1', nf(Math.tanh(3 * p), 3))} − ${fr('1', sg(3 * p))})` : x.f === 'lamina' ? fr(nf(Math.tanh(p), 3), sg(p)) : `${fr('1', sg(p))} · ${nf(razaoBessel(2 * p), 3)}`} = <b>${pct(v)}</b>`, nota: x.f === 'cilindro' ? 'I₁ e I₀ são funções de Bessel, próprias do cilindro. O valor fica entre o da esfera e o da lâmina.' : '' }; } },
  rapido: { nome: 'Reação rápida', onde: ['eta', 'phi'], simb: `${eta_} ≈ ${fr('1', phi_)}, se ${phi_} &gt; 3`, conta: (x) => ({ val: 1 / x.phi, num: x.phi > 3 ? `${fr('1', sg(x.phi))} = <b>${pct(1 / x.phi)}</b>` : `<b>não vale aqui</b>: ${phi_} = ${sg(x.phi)}`, nota: x.phi > 3 ? `O valor exato é ${pct(etaExata(x.f, x.phi))}.` : '' }) },
  prod: { nome: 'Produção', onde: ['k', 'eta', 'C'], simb: `produção = ${L_('k')} · ${eta_} · ${L_('C', 's')}`, conta: (x) => ({ val: kEta(x), num: `${sg(x.k)} · ${nf(x.cheia.eta, 3)} · ${L_('C', 's')} = <b>${sg(kEta(x))} · ${L_('C', 's')}</b>`, nota: 'Mol por segundo em cada m³ de pastilha.' }) },
  delta: { nome: 'Penetração', onde: ['d', 'k', 'De'], simb: `${L_('δ')} = ${rz(`${De_} / ${L_('k')}`)}`, conta: (x) => ({ val: penetra(x), num: `${rz(`${dez(x.De)} / ${sg(x.k)}`)} = <b>${sg(penetra(x))} mm</b>`, nota: 'Regra prática: casca de 1,6 δ mantém 90% da produção; 1,9 δ, 95%.' }) },
  metal: { nome: 'Metal gasto', onde: ['e', 'R'], simb: (x) => `metal = 1 − (1 − ${fr(L_('e'), L_('R'))})${divisor(x.f) > 1 ? `<sup>${divisor(x.f)}</sup>` : ''}`, conta: (x) => ({ val: x.sol.metal, num: `1 − (1 − ${nf(x.casca, 2)})${divisor(x.f) > 1 ? `<sup>${divisor(x.f)}</sup>` : ''} = <b>${pct(x.sol.metal)}</b>`, nota: x.casca < 1 ? `Casca de ${sg(x.casca * x.R)} mm. Ela mantém ${pct(mantem(x))} da produção.` : 'Metal em toda a pastilha.' }) },
};
if (typeof module !== 'undefined') module.exports = { FORMULAS, ONDE, estadoDe, kEta, mantem, penetra, sg, pct };
