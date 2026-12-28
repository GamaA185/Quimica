/* ---------- As fórmulas do CSTR, com os números do momento, e os desafios de cálculo ----------
   Cada fórmula tem o símbolo (simb), a conta feita com o estado atual (conta) e o significado das letras (onde).
   `val` é o resultado sem arredondar: os testes comparam com reator.js. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./reator.js'));
const nf = (x, d = 1) => x.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false }).replace('-', '−');
const nk = (k) => nf(k, k < 0.1 ? 3 : 2);
const fr = (a, b) => `<span class="fr"><span>${a}</span><span>${b}</span></span>`;
const L_ = (s, sub) => `<i>${s}</i>${sub ? `<sub>${sub}</sub>` : ''}`;
const Tk = L_('T'), T0_ = L_('T', '0'), Ta_ = L_('T', 'a'), C0_ = L_('C', '0'), dH_ = '(−Δ<i>H</i>)', rc_ = L_('ρc'), Qg = L_('Q', 'gerado'), Qs = L_('Q', 'sai'), ex = (x) => `e<sup>${x}</sup>`;
const ONDE = {
  tau: ['τ', 'tempo que o líquido fica no tanque'], V: ['V', 'volume: 1,2 m³'], q: ['q', 'vazão de alimentação'], k: ['k', 'velocidade da reação, 1/min'], k0: ['k₀', '2,827·10¹¹ 1/min'], ER: ['E/R', '9064 K, a barreira de energia'], TK: ['T', 'temperatura em kelvin (°C + 273)'],
  X: ['X', 'conversão: parte do óxido que reagiu'], C0: ['C₀', 'óxido na entrada, kmol/m³'], C: ['C', 'óxido dentro do tanque, kmol/m³'], dH: ['−ΔH', '84670 kJ liberados por kmol'], rc: ['ρc', '3568 kJ para esquentar 1 m³ em 1 °C'], T0: ['T₀', 'temperatura da entrada'], Ta: ['Tₐ', 'temperatura da água que entra na camisa'],
  K: ['K', 'quanto a camisa tira por grau, kW/°C'], w: ['w', 'água na camisa, kg/s'], c: ['c', '4,19 kJ/(kg·°C), calor específico da água'], UA: ['UA', '8 kW/°C, o máximo que a parede passa'], e: ['e', 'erro: temperatura menos o alvo'], pi: ['Kc, Ti', 'ajustes do controlador: 2 kg/s por °C e 10 min'],
};
// x: Planta. A água que vale é a que passa de fato (a bomba pode ter parado).
const efetivo = (x) => ({ ...x.p, w: Math.min(x.p.w, x.bomba) });
const FORMULAS = {
  tau: { nome: 'Tempo', simb: `${L_('τ')} = ${fr(L_('V'), L_('q'))}`, onde: ['tau', 'V', 'q'], conta: (x) => { const v = tau(x.p); return { val: v, num: `${fr('1,2', nf(x.p.q))} · 60 = <b>${nf(v)} min</b>` }; } },
  k: { nome: 'Velocidade', simb: `${L_('k')} = ${L_('k', '0')} · ${ex('−<i>E</i>/(<i>RT</i>)')}`, onde: ['k', 'k0', 'ER', 'TK'], conta: (x) => { const v = kT(x.T); return { val: v, num: `2,827·10¹¹ · ${ex(`−9064/${nf(x.T)}`)} = <b>${nk(v)} por min</b>` }; } },
  X: { nome: 'Conversão', simb: `${L_('X')} = ${fr('<i>τk</i>', '1 + <i>τk</i>')}`, onde: ['X', 'tau', 'k'], conta: (x) => { const a = tau(x.p) * kT(x.T), v = convReg(x.p, x.T); return { val: v, num: `${fr(nf(a, 2), `1 + ${nf(a, 2)}`)} = <b>${nf(v * 100, 0)}%</b>`, nota: `Se a temperatura ficasse parada aqui. Agora o tanque está em ${nf(x.X * 100, 0)}%.` }; } },
  G: { nome: 'Calor gerado', simb: `${Qg} = ${L_('q')} · ${C0_} · ${dH_} · ${L_('X')}`, onde: ['q', 'C0', 'dH', 'X'], conta: (x) => { const v = gerado(x.p, x.T); return { val: v, num: `${fr(nf(x.p.q), '3600')} · ${nf(x.p.C0)} · 84670 · ${nf(convReg(x.p, x.T), 2)} = <b>${nf(v, 0)} kW</b>`, nota: 'É a curva vermelha do gráfico. O 3600 passa de hora para segundo.' }; } },
  S: { nome: 'Calor que sai', simb: `${Qs} = ${L_('q')} · ${rc_} · (${Tk} − ${T0_}) + ${L_('K')} · (${Tk} − ${Ta_})`, onde: ['q', 'rc', 'T0', 'K', 'Ta'], conta: (x) => { const p = efetivo(x), a = p.q / 3600 * REA.rc * (x.Tc - p.T0), b = troca(p.w) * (x.Tc - p.Ta); return { val: a + b, num: `${nf(a, 0)} + ${nf(troca(p.w), 2)} · ${nf(x.Tc - p.Ta)} = <b>${nf(a + b, 0)} kW</b>`, nota: `${nf(a, 0)} kW esquentam a alimentação; ${nf(b, 0)} kW vão para a água da camisa.` }; } },
  K: { nome: 'Camisa', simb: `${L_('K')} = ${L_('w')}${L_('c')} · (1 − ${ex('−<i>UA</i>/(<i>wc</i>)')})`, onde: ['K', 'w', 'c', 'UA'], conta: (x) => { const w = efetivo(x).w, v = troca(w); return { val: v, num: w > 0 ? `${nf(w)} · 4,19 · (1 − ${ex(`−8/${nf(w * REA.cpw)}`)}) = <b>${nf(v, 2)} kW/°C</b>` : '<b>0 kW/°C</b>: sem água, a camisa não tira calor', nota: `Por mais água que passe, ${L_('K')} nunca chega a 8.` }; } },
  bal: { nome: 'Balanço', simb: `${fr(`d${Tk}`, 'd<i>t</i>')} = ${fr(`${Qg} − ${Qs}`, `${L_('V')} · ${rc_}`)}`, onde: ['V', 'rc'], conta: (x) => { const g = x.rompeu ? 0 : REA.V / 60 * kT(x.T) * x.C * REA.dH, s = retirado(efetivo(x), x.T), v = (g - s) * 60 / (REA.V * REA.rc); return { val: v, num: `${fr(`${nf(g, 0)} − ${nf(s, 0)}`, '1,2 · 3568')} · 60 = <b>${v > 0.05 ? '+' : ''}${nf(Math.abs(v) < 0.05 ? 0 : v)} °C por min</b>`, nota: Math.abs(v) < 0.05 ? 'Os dois calores empatam: a temperatura não muda.' : v > 0 ? 'Gera mais do que sai: esquenta.' : 'Sai mais do que gera: esfria.' }; } },
  ad: { nome: 'Sem água', simb: `${L_('T', 'máx')} = ${T0_} + ${fr(`${C0_} · ${dH_}`, rc_)}`, onde: ['T0', 'C0', 'dH', 'rc'], conta: (x) => { const s = x.p.C0 * SUBIDA; return { val: x.p.T0 + s, num: `${nf(x.p.T0, 0)} + ${fr(`${nf(x.p.C0)} · 84670`, '3568')} = <b>${nf(x.p.T0 + s, 0)} °C</b>`, nota: 'Até onde ele iria sem camisa, com todo o óxido reagindo. O disco abre a 100 °C.' }; } },
  estoque: { nome: 'Estoque', simb: `Δ${Tk} = ${fr(`${L_('C')} · ${dH_}`, rc_)}`, onde: ['C', 'dH', 'rc'], conta: (x) => { const v = x.C * SUBIDA; return { val: v, num: `${fr(`${nf(x.C, 2)} · 84670`, '3568')} = <b>+${nf(v, 0)} °C</b>`, nota: `É o que o óxido parado no tanque ainda pode esquentar. Somado aos ${nf(x.Tc, 0)} °C de agora, daria ${nf(x.Tc + v, 0)} °C.` }; } },
  est: { nome: 'Estabilidade', simb: `${fr(`d${Qs}`, `d${Tk}`)} &gt; ${fr(`d${Qg}`, `d${Tk}`)}`, onde: [], conta: (x) => { const p = efetivo(x), s = p.q / 3600 * REA.rc + troca(p.w), g = (gerado(p, x.T + 0.01) - gerado(p, x.T - 0.01)) / 0.02; return { val: s - g, num: `${nf(s)} ${s > g ? '&gt;' : '&lt;'} ${nf(g)} kW por °C: <b>${s > g ? 'segura' : 'foge'}</b>`, nota: s > g ? 'Se esquentar um pouco, sai mais calor do que nasce, e ele volta.' : 'Se esquentar um pouco, nasce mais calor do que sai, e ele dispara.' }; } },
  osc: { nome: 'Oscilação', simb: `${fr(`${dH_}`, rc_)} · ${L_('C')} · ${fr('d<i>k</i>', `d${Tk}`)} &gt; ${fr('2', L_('τ'))} + ${L_('k')} + ${fr(L_('K'), `${L_('V')} · ${rc_}`)}`, onde: ['C', 'k', 'tau', 'K'], conta: (x) => { const p = efetivo(x), r = regimes(p).at(-1), k = kT(r.T), a = SUBIDA * r.C * k * REA.EaR / (r.T * r.T), b = 2 / tau(p) + k + troca(p.w) * 60 / (REA.V * REA.rc); return { val: a - b, num: `${nf(a, 2)} ${a > b ? '&gt;' : '&lt;'} ${nf(b, 2)} por min: <b>${a > b ? 'oscila' : 'assenta'}</b>`, nota: `Conta feita no ponto de encontro das curvas, ${nf(r.T - ZERO, 0)} °C. À esquerda, o que empurra; à direita, o que freia.` }; } },
  pi: { nome: 'Controlador', simb: `${L_('w')} = 2 + ${L_('K', 'c')} · (${L_('e')} + ${fr('1', L_('T', 'i'))}∫${L_('e')} d<i>t</i>)`, onde: ['w', 'e', 'pi'], conta: (x) => { if (x.ctrl === null) return { val: x.p.w, num: '<b>desligado</b>: a água é a que você escolher' }; const e = x.Tc - x.ctrl; return { val: x.p.w, num: `2 + 2 · (${nf(e)} + ${nf(x.est.i / PI.Ti)}) = <b>${nf(x.p.w)} kg/s</b>`, nota: 'A válvula vai de 0 a 12 kg/s. O primeiro termo reage ao erro de agora; a integral soma os erros passados.' }; } },
};

/* ---------- Calculadora do campo de resposta ---------- aceita 1,2/8*60, 2,827e11*exp(-9064/343), ln, ^ e parênteses */
function calcular(txt) {
  const s = txt.replace(/\s+/g, '').replace(/,/g, '.').replace(/[×·]/g, '*').replace(/[÷:]/g, '/').replace(/[−–]/g, '-').toLowerCase(); let i = 0; if (!s) return NaN;
  const num = () => { const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; };
  const base = () => {
    if (s[i] === '(') { i++; const v = soma(); if (s[i++] !== ')') throw 0; return v; }
    for (const [n, f] of [['exp', Math.exp], ['ln', Math.log]]) if (s.startsWith(n + '(', i)) { i += n.length; return f(base()); }
    if (s[i] === 'e') { i++; return Math.E; } return num();
  };
  const pot = () => { const b = base(); if (s[i] === '^') { i++; return b ** sinal(); } return b; };
  const sinal = () => { if (s[i] === '-') { i++; return -sinal(); } if (s[i] === '+') { i++; return sinal(); } return pot(); };
  const prod = () => { let v = sinal(); while (s[i] === '*' || s[i] === '/') v = s[i++] === '*' ? v * sinal() : v / sinal(); return v; };
  const soma = () => { let v = prod(); while (s[i] === '+' || s[i] === '-') v = s[i++] === '+' ? v + prod() : v - prod(); return v; };
  try { const v = soma(); return i === s.length && Number.isFinite(v) ? v : NaN; } catch { return NaN; }
}

/* ---------- Desafios ----------
   gera(rnd): dados; resposta(d); erros(d): [valor de quem errou, explicação]; planta(d, r): o reator com a resposta r;
   medida(x, d): o que o reator mostra, para comparar com a previsão. parada: onde rever no roteiro "As contas". */
const sorteio = (l, rnd) => l[Math.floor(rnd() * l.length)], arred = (x, d) => +x.toFixed(d);
// água que dá um certo K; além do alcance, fica no limite da válvula
function aguaPara(K) { if (K <= 0) return 0; if (K >= troca(PI.max)) return PI.max; let a = 0, b = PI.max; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; troca(m) < K ? a = m : b = m; } return (a + b) / 2; }
const BASE_D = { q: 10, C0: 4, T0: 20, Ta: 20, w: 8 };
// onde o reator vai parar com a água w, partindo 2 °C abaixo do ponto
function destino(d, w) { const c = noPonto(d, w); return new Planta({ ...BASE_D, ...c.s }, c.ini).passo(90); }
// um ponto de operação que existe, é estável, cabe na camisa e se confirma na simulação, mesmo com a resposta 3% fora
function ponto(rnd) {
  for (;;) {
    const d = { q: sorteio([8, 9, 10, 11, 12, 13, 14], rnd), C0: sorteio([3.5, 4, 4.5], rnd), T0: sorteio([15, 20, 25], rnd), Ta: 20, Tc: sorteio([64, 66, 68, 70, 72, 74, 76], rnd) }, T = d.Tc + ZERO;
    d.G = Math.round(gerado(d, T)); d.K = (d.G - d.q / 3600 * REA.rc * (d.Tc - d.T0)) / (d.Tc - d.Ta); if (d.K < 1.5 || d.K > 6.9) continue;
    d.w = aguaPara(d.K); const e = estabilidade(d, T); if (e.tipo !== 'estavel') continue;
    d.tau = arred(tau(d), 1); d.k = arred(kT(T), 2); d.X = arred(convReg(d, T), 2);
    if ([0.97, 1, 1.03].every((f) => { const x = destino(d, aguaPara(d.K * f)); return !x.rompeu && x.pico < 95 && Math.abs(x.Tc - d.Tc) < (f === 1 ? 0.6 : 5); })) return d;
  }
}
const noPonto = (d, w = d.w) => ({ s: { q: d.q, C0: d.C0, T0: d.T0, w }, ini: [d.C0 * (1 - convReg(d, d.Tc + ZERO)), d.Tc - 2] });
const pc = (x) => `${nf(x * 100, 0)}%`;
const DESAFIOS = [
  { nome: 'Tempo no tanque', f: 'tau', parada: 0, un: 'm³/h', casas: 1, gera: (r) => ({ tau: sorteio([6, 7.5, 8, 9, 10, 12, 15], r) }),
    texto: (d) => `O líquido precisa ficar ${nf(d.tau, d.tau % 1 ? 1 : 0)} minutos no tanque de 1,2 m³. Que vazão você ajusta, em m³/h?`, dados: (d) => [['V', '1,2 m³'], ['τ', `${nf(d.tau, d.tau % 1 ? 1 : 0)} min`]],
    resposta: (d) => 72 / d.tau, erros: (d) => [[1.2 / d.tau, 'Essa vazão está em m³ por minuto. Para m³ por hora, multiplique por 60.'], [1.2 * d.tau, 'Você multiplicou. A vazão é o volume dividido pelo tempo.'], [d.tau / 1.2, 'A fração está invertida: é volume sobre tempo.']],
    solucao: (d) => `${L_('q')} = ${fr(L_('V'), L_('τ'))} = ${fr('1,2', nf(d.tau, d.tau % 1 ? 1 : 0))} · 60 = <b>${nf(72 / d.tau)} m³/h</b>`,
    planta: (d, r) => ({ s: { q: Math.max(4, Math.min(18, r)), w: 4 }, ini: 'quente' }), medida: (x) => `o tanque troca todo o volume a cada ${nf(tau(x.p))} min` },
  { nome: 'Velocidade da reação', f: 'k', parada: 1, un: 'por min', casas: 2, gera: ponto,
    texto: (d) => `O tanque está a ${d.Tc} °C. Quanto vale k, a velocidade da reação, por minuto?`, dados: (d) => [['T', `${d.Tc} °C`], ['k₀', '2,827·10¹¹ 1/min'], ['E/R', '9064 K']],
    resposta: (d) => 2.827e11 * Math.exp(-9064 / (d.Tc + 273.15)), erros: (d) => { const k = 2.827e11 * Math.exp(-9064 / (d.Tc + 273.15)); return [[(v) => v >= 0 && v < k / 1000, 'A temperatura entra em kelvin: some 273 aos graus Celsius.'], [k * 60, 'Esse é o valor por hora. A pergunta é por minuto.'], [k / 60, 'Esse é o valor por segundo. A pergunta é por minuto.'], [(v) => v > 1e11, 'Falta o sinal de menos no expoente.']]; },
    solucao: (d) => `${L_('k')} = 2,827·10¹¹ · ${ex(`−9064/${nf(d.Tc + 273.15)}`)} = <b>${nk(2.827e11 * Math.exp(-9064 / (d.Tc + 273.15)))} por min</b>`,
    planta: (d) => noPonto(d), medida: (x) => `a ${nf(x.Tc)} °C o reator reage a ${nk(kT(x.T))} por min` },
  { nome: 'Conversão', f: 'X', parada: 2, un: '%', casas: 0, gera: ponto,
    texto: (d) => `O líquido fica ${nf(d.tau)} min no tanque, e a reação anda a ${nf(d.k, 2)} por min. Que porcentagem do óxido vira glicol?`, dados: (d) => [['τ', `${nf(d.tau)} min`], ['k', `${nf(d.k, 2)} por min`]],
    resposta: (d) => 100 * d.tau * d.k / (1 + d.tau * d.k), tambem: (v) => v * 100, erros: (d) => { const a = d.tau * d.k; return [[100 * (1 - Math.exp(-a)), 'Essa é a conta do reator tubular ou da batelada. No tanque agitado, a entrada se dilui na hora e a conversão é menor.'], [100 / (1 + a), 'Essa é a parte que sobra sem reagir. A conversão é o resto.'], [a, 'Falta dividir por 1 + τk.'], [100 * a, 'Falta dividir por 1 + τk.']]; },
    solucao: (d) => { const a = d.tau * d.k; return `${L_('X')} = ${fr(`${nf(d.tau)} · ${nf(d.k, 2)}`, `1 + ${nf(d.tau)} · ${nf(d.k, 2)}`)} = ${fr(nf(a, 2), nf(1 + a, 2))} = <b>${pc(a / (1 + a))}</b>`; },
    planta: (d) => noPonto(d), medida: (x) => `${pc(x.X)} do óxido sai como glicol` },
  { nome: 'Calor gerado', f: 'G', parada: 3, un: 'kW', casas: 0, gera: ponto,
    texto: (d) => `Entram ${nf(d.q, 0)} m³/h com ${nf(d.C0)} kmol/m³ de óxido, e ${pc(d.X)} reage. Quantos kW a reação solta?`, dados: (d) => [['q', `${nf(d.q, 0)} m³/h`], ['C₀', `${nf(d.C0)} kmol/m³`], ['X', nf(d.X, 2)], ['−ΔH', '84670 kJ/kmol']],
    resposta: (d) => d.q / 3600 * d.C0 * 84670 * d.X, erros: (d) => { const g = d.q * d.C0 * 84670 * d.X; return [[g, 'Isso está em kJ por hora. Para kW (kJ por segundo), divida por 3600.'], [g / 60, 'Isso está em kJ por minuto. Para kW, a vazão tem de estar por segundo: divida por 3600.'], [g / 3600 / d.X, 'Faltou a conversão: só reage uma parte do óxido.'], [g / 36, 'Use X como fração, 0,85 e não 85.']]; },
    solucao: (d) => `${Qg} = ${fr(nf(d.q, 0), '3600')} · ${nf(d.C0)} · 84670 · ${nf(d.X, 2)} = <b>${nf(d.q / 3600 * d.C0 * 84670 * d.X, 0)} kW</b>`,
    planta: (d) => noPonto(d), medida: (x) => `a reação solta ${nf(REA.V / 60 * kT(x.T) * x.C * REA.dH, 0)} kW` },
  { nome: 'Água para segurar', f: 'S', parada: 5, un: 'kW/°C', casas: 2, gera: ponto,
    texto: (d) => `A ${d.Tc} °C a reação solta ${d.G} kW. Que K a camisa precisa ter para o reator parar nessa temperatura?`, dados: (d) => [['Q gerado', `${d.G} kW`], ['q', `${nf(d.q, 0)} m³/h`], ['ρc', '3568 kJ/(m³·°C)'], ['T₀', `${d.T0} °C`], ['Tₐ', '20 °C']],
    resposta: (d) => (d.G - d.q / 3600 * 3568 * (d.Tc - d.T0)) / (d.Tc - 20), erros: (d) => { const a = d.q / 3600 * 3568 * (d.Tc - d.T0); return [[d.G / (d.Tc - 20), 'Faltou descontar o calor que esquenta a alimentação fria.'], [(d.G + a) / (d.Tc - 20), 'O calor da alimentação ajuda a esfriar: ele diminui o trabalho da camisa.'], [d.G - a, 'Esse é o calor total da camisa, em kW. Divida pela diferença até a água, T − Tₐ.']]; },
    solucao: (d) => { const a = d.q / 3600 * 3568 * (d.Tc - d.T0); return `${L_('K')} = ${fr(`${d.G} − ${fr(nf(d.q, 0), '3600')} · 3568 · ${d.Tc - d.T0}`, `${d.Tc} − 20`)} = ${fr(nf(d.G - a, 0), d.Tc - 20)} = <b>${nf((d.G - a) / (d.Tc - 20), 2)} kW/°C</b>`; },
    planta: (d, r) => noPonto(d, aguaPara(r)), medida: (x) => `com ${nf(x.p.w)} kg/s de água, o reator está a ${nf(x.Tc)} °C`,
    consequencia: (d, r) => { if (r <= 0) return ''; const x = destino(d, aguaPara(r)), t = x.Tc; return `Com o seu valor, ele ${x.rompeu ? 'passaria de 100 °C e abriria o disco' : t < 45 ? `apagaria, perto de ${nf(t, 0)} °C` : `ficaria perto de ${nf(t, 0)} °C`}.`; } },
  { nome: 'Projeto à prova de falha', f: 'ad', parada: 6, un: 'kmol/m³', casas: 2, gera: (r) => ({ T0: sorteio([10, 15, 20, 25, 30], r) }),
    texto: (d) => `A bomba da camisa vai falhar um dia. Com a entrada a ${d.T0} °C, qual é a maior concentração de óxido que não deixa o tanque passar de 100 °C, mesmo sem água nenhuma?`, dados: (d) => [['T₀', `${d.T0} °C`], ['T máx', '100 °C'], ['−ΔH', '84670 kJ/kmol'], ['ρc', '3568 kJ/(m³·°C)']],
    resposta: (d) => (100 - d.T0) * 3568 / 84670, erros: (d) => [[100 * 3568 / 84670, 'A subida começa em T₀, não em zero: use 100 − T₀.'], [(100 - d.T0) * 84670 / 3568, 'A fração está invertida.'], [84670 / 3568 / (100 - d.T0), 'A fração está invertida.']],
    solucao: (d) => `${C0_} = ${fr(`(100 − ${d.T0}) · 3568`, '84670')} = <b>${nf((100 - d.T0) * 3568 / 84670, 2)} kmol/m³</b>`,
    planta: (d, r) => ({ s: { C0: Math.max(1, Math.min(5, r)), T0: d.T0, w: 1 }, ini: 'quente', ev: [[2, { bomba: 0 }, 'A bomba falhou: sem água na camisa.']] }), medida: (x) => `pico de ${nf(x.pico, 0)} °C até agora${x.rompeu ? ', e o disco abriu' : ''}`,
    consequencia: (d, r) => { const t = d.T0 + r * SUBIDA; return r <= 0 ? '' : t > 100 ? `Com o seu valor, ele poderia chegar a ${nf(t, 0)} °C.` : `Com o seu valor, ele chegaria no máximo a ${nf(t, 0)} °C: seguro, mas dá para produzir mais.`; } },
];
const TOLERA = 0.03, VALE = [100, 60, 30];
// confere uma resposta: certa, ou com a explicação do erro mais provável
function corrigir(D, d, v) {
  const c = D.resposta(d), bate = (a, b) => Math.abs(a - b) <= TOLERA * Math.abs(b); if (bate(v, c) || (D.tambem && bate(D.tambem(v), c))) return { certo: true };
  const e = D.erros(d).find(([x]) => (typeof x === 'function' ? x(v) : bate(v, x)));
  return { certo: false, msg: [e ? e[1] : v < 0 ? 'O valor tem de ser positivo. Confira o sinal.' : `Seu valor está ${v > c ? 'alto' : 'baixo'}. Confira as unidades e a ordem das contas.`, D.consequencia?.(d, v)].filter(Boolean).join(' ') };
}
if (typeof module !== 'undefined') module.exports = { FORMULAS, ONDE, calcular, DESAFIOS, corrigir, aguaPara, ponto, VALE };
