/* ---------- Contas: montar fórmulas na tela e entender o que o aluno digita ----------
   Cada laboratório tem FORMULAS = { chave: { nome, simb, onde, conta(estado) → { val, num, nota } } }
   e ONDE = { letra: [símbolo, significado] }. simb pode ser uma função do estado. */
const nf = (x, d = 1) => x.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false }).replace('-', '−');
const fr = (a, b) => `<span class="fr"><span>${a}</span><span>${b}</span></span>`;
const L_ = (s, sub) => `<i>${s}</i>${sub ? `<sub>${sub}</sub>` : ''}`;
const ex = (x) => `e<sup>${x}</sup>`;

/* ---------- Fórmulas na tela, com os números do momento ---------- */
function contas(el, l, x) {
  const simb = l.map((f) => { const s = FORMULAS[f].simb; return typeof s === 'function' ? s(x) : s; }), ch = l.join() + simb.join();
  if (el.dataset.ch !== ch) {
    el.dataset.ch = ch; const vistos = new Set();
    el.innerHTML = l.map((f, i) => { const F = FORMULAS[f], o = F.onde.filter((q) => !vistos.has(q)); F.onde.forEach((q) => vistos.add(q)); return `<div class="conta"><div class="f">${simb[i]}</div><div class="n"></div><small></small>${o.length ? `<dl>${o.map((q) => `<dt>${ONDE[q][0]}</dt><dd>${ONDE[q][1]}</dd>`).join('')}</dl>` : ''}</div>`; }).join('');
  }
  l.forEach((f, i) => { const c = FORMULAS[f].conta(x), d = el.children[i]; [[d.children[1], c.num], [d.children[2], c.nota || '']].forEach(([e, t]) => { if (e.dataset.t !== t) { e.innerHTML = t; e.dataset.t = t; } }); });
}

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
if (typeof module !== 'undefined') module.exports = { nf, fr, L_, ex, calcular };
