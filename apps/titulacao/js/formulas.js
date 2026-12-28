/* ---------- As fórmulas da titulação, com os números do momento ----------
   Estado x = { am, C, Va, agua, Ct, V, ind, pH }: estadoDe() monta um igual ao da tela. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('../../../comum/conta.js'), require('./quimica.js'));
const estadoDe = (s) => { const x = { am: 'hcl', C: 0.1, Va: 25, agua: 25, Ct: 0.1, V: 0, ind: 'fenolftaleina', ...s }; x.pH = pHde(x, x.V); return x; };
const Ca = L_('C', 'a'), Va_ = L_('V', 'a'), Ct_ = L_('C', 't'), V_ = L_('V'), VT = L_('V', 'total'), lg = 'log', cc = (x) => `[${x}]`, c3 = (x) => nf(x, 3);
const total = (x) => x.Va + x.agua + x.V, veqs = (x) => equivalencias(x), alvoV = (x, i = 0) => veqs(x)[i];
// qual par está em jogo agora: o que tem as duas maiores frações vizinhas
function parAgora(x) { const f = fracoes(AMOSTRAS[x.am].pKa, 10 ** -x.pH); let j = 0; for (let i = 1; i < f.length - 1; i++) if (f[i] * f[i + 1] > f[j] * f[j + 1]) j = i; return { j, a: f[j], b: f[j + 1], pK: AMOSTRAS[x.am].pKa[j], ha: AMOSTRAS[x.am].especies[j], A: AMOSTRAS[x.am].especies[j + 1] }; }
// distância até a equivalência mais próxima, em %
const erro = (x) => { const e = veqs(x), v = e.reduce((a, b) => (Math.abs(b - x.V) < Math.abs(a - x.V) ? b : a)); return { v, p: (x.V / v - 1) * 100 }; };
const ONDE = {
  Ca: ['Cₐ', 'concentração da amostra, mol/L'], Va: ['Vₐ', 'volume da amostra, mL'], Ct: ['Cₜ', 'concentração do titulante, mol/L'], Veq: ['Veq', 'volume lido quando a conta fecha, mL'], n: ['n', 'quantos mols de titulante cada mol de amostra gasta até ali'],
  Vt: ['Vtotal', 'amostra + água + titulante, mL'], pKa: ['pKa', 'pH em que as duas formas ficam meio a meio'], HA: ['[HA]', 'forma que ainda tem o próton'], A: ['[A⁻]', 'forma que já perdeu o próton'], Cs: ['Cs', 'concentração do sal na equivalência'],
};
const FORMULAS = {
  veq: { nome: 'Equivalência', onde: ['Veq', 'n', 'Ca', 'Va', 'Ct'], simb: `${L_('V', 'eq')} = ${fr(`${L_('n')} · ${Ca} · ${Va_}`, Ct_)}`,
    conta: (x) => { const e = veqs(x), i = Math.max(0, e.findIndex((v) => x.V <= v * 1.03)), n = (x.V > e.at(-1) * 1.03 ? e.length : i + 1); return { val: e[n - 1], num: `${fr(`${n} · ${c3(x.C)} · ${nf(x.Va, 0)}`, c3(x.Ct))} = <b>${nf(e[n - 1], 2)} mL</b>`, nota: e.length > 1 ? `Conta da ${n}ª equivalência. Agora você está em ${nf(x.V, 2)} mL.` : `Agora você está em ${nf(x.V, 2)} mL.` }; } },
  ca: { nome: 'Concentração', onde: ['Ca', 'Ct', 'Veq', 'n', 'Va'], simb: `${Ca} = ${fr(`${Ct_} · ${L_('V', 'eq')}`, `${L_('n')} · ${Va_}`)}`,
    conta: (x) => { const { v } = erro(x), n = veqs(x).indexOf(v) + 1, r = x.Ct * x.V / (n * x.Va); return { val: r, num: `${fr(`${c3(x.Ct)} · ${nf(x.V, 2)}`, `${n} · ${nf(x.Va, 0)}`)} = <b>${nf(r, 4)} mol/L</b>`, nota: `É o que você relataria se parasse agora. O valor real é ${c3(x.C)}.` }; } },
  sobra: { nome: 'Sobra', onde: ['Ca', 'Va', 'Ct', 'Vt'], simb: `sobra = ${fr(`|${Ca}${Va_} − ${Ct_}${V_}|`, VT)}`,
    conta: (x) => { const d = x.C * x.Va - x.Ct * x.V, c = Math.abs(d) / total(x), ac = d > 0, z = Math.abs(d) < 1e-6; return { val: z ? 7 : ac ? -Math.log10(c) : 14 + Math.log10(c), num: z ? '<b>zero</b>: pH 7,00' : `${fr(`|${nf(x.C * x.Va, 3)} − ${nf(x.Ct * x.V, 3)}|`, nf(total(x), 1))} = ${nf(c, 5)} mol/L de ${ac ? 'H⁺' : 'OH⁻'}`, nota: z ? 'Só a água decide o pH.' : ac ? `pH = −log(${nf(c, 5)}) = ${nf(-Math.log10(c), 2)}` : `pH = 14 + log(${nf(c, 5)}) = ${nf(14 + Math.log10(c), 2)}` }; } },
  hh: { nome: 'Tampão', onde: ['pKa', 'A', 'HA'], simb: `pH = pKa + ${lg} ${fr(cc('A⁻'), cc('HA'))}`,
    conta: (x) => { const q = parAgora(x), v = q.pK + Math.log10(q.b / q.a); return { val: v, num: `${nf(q.pK, 2)} + ${lg} ${fr(`${nf(q.b * 100, 1)}%`, `${nf(q.a * 100, 1)}%`)} = <b>${nf(v, 2)}</b>`, nota: `Par da vez: ${q.A} sobre ${q.ha}.` }; } },
  peqa: { nome: 'pH do sal', onde: ['pKa', 'Cs'], simb: `pH = 7 + ½ (pKa + ${lg} ${L_('C', 's')})`, conta: (x) => sal(x, 1) },
  peqb: { nome: 'pH do sal', onde: ['pKa', 'Cs'], simb: `pH = ½ (pKa − ${lg} ${L_('C', 's')})`, conta: (x) => sal(x, -1) },
  meio: { nome: 'Entre dois pKa', onde: ['pKa'], simb: `pH ≈ ½ (pKa<sub>1</sub> + pKa<sub>2</sub>)`,
    conta: (x) => { const k = AMOSTRAS[x.am].pKa, i = AMOSTRAS[x.am].com === 'HCl' ? 0 : x.V > alvoV(x) * 1.5 ? 1 : 0, v = (k[i] + k[i + 1]) / 2; return { val: v, num: `½ (${nf(k[i], 2)} + ${nf(k[i + 1], 2)}) = <b>${nf(v, 2)}</b>`, nota: 'Vale na equivalência entre os dois. Falha se a solução for muito diluída ou os pKa muito próximos.' }; } },
  inicio: { nome: 'pH da base', onde: ['pKa', 'Ca'], simb: `pH ≈ 7 + ½ (pKa + ${lg} ${L_('C')})`, conta: (x) => { const c = x.C * x.Va / (x.Va + x.agua), k = AMOSTRAS[x.am].pKa.at(-1), v = 7 + (k + Math.log10(c)) / 2; return { val: v, num: `7 + ½ (${nf(k, 2)} + ${lg} ${c3(c)}) = <b>${nf(v, 2)}</b>`, nota: 'C é a concentração já diluída pelos 25 mL de água. Vale antes da primeira gota.' }; } },
  erro: { nome: 'Erro', onde: ['Veq'], simb: `erro = ${fr(`${V_} − ${L_('V', 'eq')}`, L_('V', 'eq'))}`, conta: (x) => { const e = erro(x); return { val: e.p, num: `${fr(`${nf(x.V, 2)} − ${nf(e.v, 2)}`, nf(e.v, 2))} = <b>${e.p > 0 ? '+' : ''}${nf(e.p, 1)}%</b>`, nota: 'Ponto final é onde a cor muda. Equivalência é onde a conta fecha. O erro é a distância entre os dois.' }; } },
};
function sal(x, s) { const v = alvoV(x), c = x.C * x.Va / (x.Va + x.agua + v), k = AMOSTRAS[x.am].pKa[0], r = s > 0 ? 7 + (k + Math.log10(c)) / 2 : (k - Math.log10(c)) / 2; return { val: r, num: s > 0 ? `7 + ½ (${nf(k, 2)} + ${lg} ${nf(c, 4)}) = <b>${nf(r, 2)}</b>` : `½ (${nf(k, 2)} − ${lg} ${nf(c, 4)}) = <b>${nf(r, 2)}</b>`, nota: `Vale na equivalência. Cs = ${c3(x.C)} · ${nf(x.Va, 0)} ÷ ${nf(x.Va + x.agua + v, 1)} mL. Previsto para ${nf(v, 2)} mL.` }; }
if (typeof module !== 'undefined') module.exports = { FORMULAS, ONDE, estadoDe, alvoV, erro, total };
