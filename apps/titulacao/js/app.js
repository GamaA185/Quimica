{
const $ = (i) => document.getElementById(i);
const fmt = (x, d = 2) => x.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
const parado = matchMedia('(prefers-reduced-motion:reduce)').matches;
const GOTA = 0.05, BURETA = 50, AGUA = 25;

/* ---------- Estado ---------- */
const S = { tab: 'bancada', am: 'hcl', ind: 'fenolftaleina', C: 0.1, Va: 25, Ct: 0.1, V: 0, teo: false, der: false, passo: 0 };
const G = { r: 0, s: 0, fim: true };
const sol = () => ({ am: S.am, C: S.C, Va: S.Va, agua: AGUA, Ct: S.Ct });
let valv = 0, pH = 7, abs = [0, 0, 0], tinta = 0, gotaY = -9, fila = 0, giro = 0, k = 0, dark = 0;

/* ---------- Volume do frasco -> altura do líquido (tronco de cone) ---------- */
const R0 = 0.585, R1 = 0.165, ALT = 0.95, CAP = 140;
const cone = (y) => { const r = R0 + (R1 - R0) * y / ALT; return y * (R0 * R0 + R0 * r + r * r); };
function altura(ml) { let a = 0, b = ALT; const alvo = cone(ALT) * ml / CAP; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; cone(m) < alvo ? a = m : b = m; } return a + 0.03; }

/* ---------- WebGL ---------- */
const cv = $('gl'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
let P, D, flo, lin, ta = [], W = 0, H = 0, ping = 0;
const QUAD = '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}';
function prog(f) {
  const p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, QUAD], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; });
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(hs.map((h) => gl.getShaderInfoLog(h)).join('\n') + gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u };
}
function tex(w, h) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, flo ? (lin ? gl.RGBA32F : gl.RGBA16F) : gl.RGBA8, w, h, 0, gl.RGBA, flo ? (lin ? gl.FLOAT : gl.HALF_FLOAT) : gl.UNSIGNED_BYTE, null);
  for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR);
  for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE);
  const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  return { t, b, free() { gl.deleteTexture(t); gl.deleteFramebuffer(b); } };
}
function alvo(w, h) { if (w === W && h === H) return; ta.forEach((t) => t.free()); ta = [tex(w, h), tex(w, h)]; W = w; H = h; k = 0; }
function desenhar(acc, t) {
  const u = P.u, s = ta[ping], d = ta[1 - ping]; gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, d.b); gl.viewport(0, 0, W, H); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.t);
  // o que cai da bureta traz a cor do indicador no meio do titulante
  const pl = absorcao(S.ind, AMOSTRAS[S.am].com === 'NaOH' ? 13 : 1);
  gl.uniform2f(u.uRes, W, H); gl.uniform1i(u.uFrame, k); gl.uniform1f(u.uAcc, acc); gl.uniform1f(u.uDark, dark); gl.uniform1f(u.uLev, altura(S.Va + AGUA + S.V)); gl.uniform1f(u.uValve, vis);
  gl.uniform1f(u.uDrop, gotaY); gl.uniform1f(u.uStream, jato); gl.uniform1f(u.uPlume, tinta); gl.uniform1f(u.uSpin, giro); gl.uniform1f(u.uTime, t / 1000);
  gl.uniform3fv(u.uBg, dark ? [0.03, 0.031, 0.037] : [0.8, 0.8, 0.785]); gl.uniform3fv(u.uAbs, abs); gl.uniform3fv(u.uAbsP, pl); gl.uniform1i(u.uPrev, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3); ping = 1 - ping;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(D.p); gl.bindTexture(gl.TEXTURE_2D, ta[ping].t); gl.uniform1i(D.u.uT, 0); gl.uniform2f(D.u.uRes, cv.width, cv.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* ---------- Bureta: gotas e jato ---------- */
const vazao = () => (valv ? 0.04 + 1.4 * (valv / 100) ** 2.2 : 0); // mL/s
let ultimo = 0, ema = 16, rs = 0.7, ss = 1, vis = 0, jato = 0, resto = 0, vy = 0, pendente = 0;
function pingar() { if (S.V + pendente >= BURETA - 1e-9) return; pendente += GOTA; if (parado) return cair(); if (gotaY < -1) { gotaY = 1.43; vy = 0; fila = GOTA; } else fila += GOTA; }
function cair() { const v = Math.min(pendente, BURETA - S.V); fila = 0; pendente = 0; gotaY = -9; somar(v); }
function somar(v) {
  S.V = Math.min(BURETA, Math.round((S.V + v) * 1e4) / 1e4); quimica(); tinta = 1;
  if (S.V >= BURETA) { valv = 0; $('valv').value = 0; }
  mostrar();
}
function quimica() { pH = pHde(sol(), S.V); abs = absorcao(S.ind, pH); }
let ui = 0;
function tick(t) {
  requestAnimationFrame(tick); const dt = Math.min(t - ultimo, 100) || 16; ultimo = t;
  const q = vazao(), corre = q > 0.45; vis += ((valv ? 0.25 + 0.75 * valv / 100 : fila ? 0.2 : 0) - vis) * (1 - Math.exp(-dt * 0.015));
  jato = corre ? 0.007 + 0.011 * Math.sqrt(q / 1.4) : 0;
  if (q && S.V < BURETA) {
    if (corre) { S.V = Math.min(BURETA, S.V + q * dt / 1000); quimica(); tinta = 1; if (t - ui > 60) { ui = t; mostrar(); } if (S.V >= BURETA) { valv = 0; $('valv').value = 0; mostrar(); } }
    else { resto += q * dt / 1000; if (resto >= GOTA) { resto -= GOTA; pingar(); } }
  } else resto = 0;
  if (gotaY > -1) { vy += dt * 0.0000042 * dt; gotaY -= vy; if (gotaY < altura(S.Va + AGUA + S.V)) cair(); }
  // a nuvem de cor demora mais a sumir quando o pH está perto de virar
  const viraJa = Math.abs(fracBasica(S.ind, pHde(sol(), S.V + 0.4)) - fracBasica(S.ind, pH));
  tinta *= Math.exp(-dt / (260 + 1100 * Math.min(1, viraJa * 2))); if (tinta < 0.015) tinta = 0;
  const vivo = q || gotaY > -1 || tinta || vis > 0.004; if (!vivo) vis = 0; if (vivo) { if (!parado) giro += dt * 0.02; k = 0; }
  if (!P) return;
  if (vivo) { ema += (dt - ema) * 0.08; if (ema > 30 && rs > 0.28) { rs *= 0.86; ema = 22; } else if (ema < 18 && rs < 0.95) { rs *= 1.06; ema = 20; } }
  const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; k = 0; }
  const N = flo ? 160 : 1; if (vivo || k < N) { const e = vivo ? rs : ss; alvo(Math.max(2, Math.round(w * e)), Math.max(2, Math.round(h * e))); if (!vivo && k > 3 && k < 9 && dt > 150 && ss > 0.4) { ss *= 0.75; return; } desenhar(vivo || !flo ? 0 : 1, t); k++; }
}

/* ---------- Lupa: leitura no menisco, crescendo para baixo ---------- */
function lupa() {
  const V = S.V, px = 116, y0 = 88; let s = '';
  for (let i = Math.floor((V - 0.85) * 10); i <= (V + 0.85) * 10; i++) {
    if (i < 0 || i > BURETA * 10) continue; const y = y0 + (i / 10 - V) * px, g = i % 10 === 0, m = i % 5 === 0;
    s += `<line x1="38" x2="${g ? 84 : m ? 70 : 58}" y1="${y}" y2="${y}" stroke="var(--ink)" stroke-width="${g ? 2.4 : 1.4}"/>`;
    if (g) s += `<text x="90" y="${y + 7}">${i / 10}</text>`;
  }
  $('lupa').innerHTML = `<defs><clipPath id="cl"><ellipse cx="66" cy="88" rx="66" ry="88"/></clipPath></defs><g clip-path="url(#cl)"><path d="M34 ${y0 - 9}Q61 ${y0 + 9} 88 ${y0 - 9}V190H34Z" fill="var(--pos)" opacity=".28"/><path d="M34 ${y0 - 9}Q61 ${y0 + 9} 88 ${y0 - 9}" fill="none" stroke="var(--pos)" stroke-width="3"/><path d="M34 0V190M88 0V190" stroke="var(--mute)" stroke-width="2"/>${s}</g>`;
}

/* ---------- Gráfico ---------- */
const rgb = (a, l = 0.55) => `rgb(${a.map((x) => Math.round(255 * Math.exp(-x * l) ** (1 / 1.6))).join(',')})`;
function curva() {
  const el = $('curva'), w = el.clientWidth || 340, h = 236, t = sol(), eq = equivalencias(t), xm = Math.min(BURETA, Math.max(10, Math.ceil(eq[eq.length - 1] * 1.25 / 5) * 5, S.V)), L = 26, R = w - 8, T = 8, B = h - 38;
  const X = (v) => L + (R - L) * v / xm, Y = (p) => B - (B - T) * p / 14, linha = (ate) => { let s = '', n = 420; for (let i = 0; i <= n; i++) { const v = ate * i / n; s += `${i ? 'L' : 'M'}${X(v).toFixed(1)} ${Y(pHde(t, v)).toFixed(1)}`; } return s; };
  const ind = INDICADORES[S.ind]; let s = '';
  if (ind.faixa) { const [a, b] = ind.faixa; s += `<defs><linearGradient id="fx" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${rgb(ind.a)}"/><stop offset="1" stop-color="${rgb(ind.b)}"/></linearGradient></defs><rect x="${L}" width="${R - L}" y="${Y(b)}" height="${Y(a) - Y(b)}" fill="url(#fx)" opacity=".75"/>`; }
  for (const p of [0, 7, 14]) s += `<line x1="${L}" x2="${R}" y1="${Y(p)}" y2="${Y(p)}" stroke="var(--line)"/><text x="${L - 6}" y="${Y(p) + 5}" text-anchor="end">${p}</text>`;
  const st = xm > 30 ? 10 : 5; for (let v = 0; v <= xm; v += st) s += `<text x="${X(v)}" y="${B + 17}" text-anchor="${v ? (v === xm ? 'end' : 'middle') : 'start'}">${v}</text>`;
  s += `<text x="${(L + R) / 2}" y="${h - 4}" text-anchor="middle">mL de ${AMOSTRAS[S.am].com}</text>`;
  const ver = S.teo && S.tab !== 'jogo' || S.tab === 'jogo' && G.fim;
  if (ver) { s += `<path d="${linha(xm)}" fill="none" stroke="var(--mute)" stroke-width="1.5" stroke-dasharray="4 4"/>`; eq.forEach((v, i) => { if (v <= xm) { const y = Y(pHde(t, v)); s += `<circle cx="${X(v)}" cy="${y}" r="5" fill="var(--bg)" stroke="var(--ink)" stroke-width="2"/><text x="${X(v) - 9}" y="${y + 5}" text-anchor="end" style="fill:var(--ink)">${i + 1}º</text>`; } }); }
  if (S.der) { const ate = ver ? xm : S.V, n = 300, d = []; for (let i = 0; i <= n; i++) { const v = ate * i / n; d.push(Math.abs(pHde(t, v + 0.05) - pHde(t, Math.max(0, v - 0.05))) / (v < 0.05 ? v + 0.05 : 0.1)); }
    const m = Math.max(...d, 0.5); s += `<path d="${d.map((y, i) => `${i ? 'L' : 'M'}${X(ate * i / n).toFixed(1)} ${(B - (B - T) * 0.9 * Math.sqrt(y / m)).toFixed(1)}`).join('')}" fill="none" stroke="var(--pos)" stroke-width="2"/>`; }
  if (S.V) s += `<path d="${linha(S.V)}" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"/>`;
  s += `<circle cx="${X(S.V)}" cy="${Y(pH)}" r="6" fill="${rgb(abs)}" stroke="var(--ink)" stroke-width="2.5"/>`;
  el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = s;
  $('cn').textContent = (ind.faixa ? `Faixa colorida: ${ind.nome.toLowerCase()} vira entre pH ${fmt(ind.faixa[0], 1)} e ${fmt(ind.faixa[1], 1)}.` : '') + (S.der ? ' Linha azul: quanto o pH muda por mL, em escala de raiz; os picos marcam as equivalências.' : '');
}

/* ---------- Textos ---------- */
function regime() {
  const t = sol(), a = AMOSTRAS[S.am], eq = equivalencias(t), V = S.V, base = a.com === 'NaOH', i = eq.findIndex((v) => V < v - 0.03), j = eq.findIndex((v) => Math.abs(V - v) <= 0.03), ord = eq.length > 1 ? `${j + 1}ª equivalência` : 'Equivalência';
  if (j >= 0) return `${ord}: ${fmt(eq[j])} mL. ${salto(t, eq[j]) < 0.15 ? 'O pH quase não muda aqui, então nenhum indicador serve.' : 'A quantidade de titulante fecha a conta.'}`;
  if (i < 0) return `Passou da ${eq.length > 1 ? 'última ' : ''}equivalência: agora sobra ${a.com}.`;
  if (!V) return `Frasco com ${fmt(S.Va, 0)} mL de amostra e ${AGUA} mL de água. Titulante: ${a.com}.`;
  const ini = i ? eq[i - 1] : 0, f = (V - ini) / (eq[i] - ini);
  if (a.pKa.length) { const pk = base ? a.pKa[i] : a.pKa[a.pKa.length - 1 - i]; if (Math.abs(f - 0.5) < 0.06 && Math.abs(pk - pH) < 0.12) return `Meia equivalência: pH ≈ pKa = ${fmt(pk)}. É onde o tampão mais resiste.`; if (f > 0.1 && f < 0.9) return 'Região de tampão: o pH muda devagar.'; }
  return eq[i] - V < 1 ? 'Quase lá: vá de gota em gota.' : base ? 'Ainda sobra ácido no frasco.' : 'Ainda sobra base no frasco.';
}
function especies() {
  const a = AMOSTRAS[S.am]; $('p-esp').hidden = S.tab === 'jogo' || !a.pKa.length; if (!a.pKa.length) return;
  const f = fracoes(a.pKa, 10 ** -pH); $('esp').innerHTML = a.especies.map((e, i) => `<div class="bar"><span>${e}</span><div><i style="width:${(f[i] * 100).toFixed(1)}%"></i></div><b>${fmt(f[i] * 100, 0)}%</b></div>`).join('');
}
function mostrar() {
  const a = AMOSTRAS[S.am], jogo = S.tab === 'jogo', oculto = jogo && !G.fim;
  $('nm').textContent = a.f; $('desc').textContent = a.nome + (oculto ? ', concentração desconhecida' : `, ${fmt(S.C, 3)} mol/L`);
  $('ph').textContent = fmt(pH); $('vol').textContent = fmt(S.V); $('reg').textContent = regime();
  $('vz').textContent = !valv ? 'fechada' : vazao() > 0.45 ? `${fmt(vazao(), 1)} mL/s` : 'gotejando';
  $('gota').disabled = S.V >= BURETA; $('p-bancada').hidden = jogo; $('p-curva').hidden = oculto; $('p-aj').hidden = S.tab !== 'bancada'; $('teo').hidden = jogo;
  lupa(); if (!oculto) curva(); especies();
}
function controles() {
  document.querySelectorAll('#ams button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === S.am)); document.querySelectorAll('#inds button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === S.ind));
  for (const t of ['bancada', 'roteiro', 'jogo']) { $('t-' + t).setAttribute('aria-selected', t === S.tab); if (t !== 'bancada') $('p-' + t).hidden = t !== S.tab; }
  { const b = document.querySelector('#inds [aria-pressed=true]'), r = b && [b.closest('.shelf'), b.closest('.grp')].find((x) => x.scrollWidth > x.clientWidth + 2); const f = b && b.getBoundingClientRect(), g = r && r.getBoundingClientRect(); if (r && (f.left < g.left || f.right > g.right)) r.scrollLeft += b.getBoundingClientRect().left - r.getBoundingClientRect().left - r.clientWidth / 2 + 60; }
  $('g-am').hidden = S.tab === 'jogo'; $('teo').setAttribute('aria-pressed', S.teo); $('der').setAttribute('aria-pressed', S.der);
  $('iC').value = S.C; $('iVa').value = S.Va; $('iCt').value = S.Ct; $('oC').textContent = fmt(S.C, 3) + ' mol/L'; $('oVa').textContent = S.Va + ' mL'; $('oCt').textContent = fmt(S.Ct, 3) + ' mol/L';
  const e = equivalencias(sol()), fora = e.filter((v) => v > BURETA).length; $('aviso').textContent = fora ? `${fora === e.length && e.length === 1 ? 'A equivalência não cabe' : `${fora} de ${e.length} equivalências não cabem`} na bureta de 50 mL: dilua a amostra ou use titulante mais concentrado.` : '';
}
function fechar() { valv = 0; $('valv').value = 0; resto = fila = pendente = 0; gotaY = -9; jato = 0; }
function novo(d = {}) { fechar(); Object.assign(S, { V: 0 }, d); tinta = 0; quimica(); k = 0; controles(); mostrar(); }

/* ---------- Roteiro ---------- */
const PASSOS = [
  { t: 'Contar ácido com base', x: 'Cada mol de NaOH que pinga consome um mol de H⁺. Quando a conta fecha, o volume lido na bureta revela quanto ácido havia no frasco.', n: 'Abra a torneira devagar e pare quando o rosa ficar. Aqui a conta fecha em 25,00 mL.', s: { am: 'hcl', ind: 'fenolftaleina', C: 0.1, Va: 25, Ct: 0.1, V: 0, teo: false, der: false } },
  { t: 'Duas gotas viram tudo', x: 'Estamos em 24,95 mL, uma gota antes da equivalência, com pH perto de 4,2. Mais duas gotas e ele passa de 9,8. É esse salto que faz o indicador virar de repente.', n: 'Clique em “1 gota” duas vezes e olhe o frasco.', s: { am: 'hcl', ind: 'fenolftaleina', C: 0.1, Va: 25, Ct: 0.1, V: 24.95, teo: true, der: false } },
  { t: 'Metade do caminho dá o pKa', x: 'Com um ácido fraco, a subida é mansa no começo: ácido e sal convivem e formam um tampão. Na metade do volume, os dois estão em quantidades iguais e o pH se iguala ao pKa, 4,76.', n: 'Veja as duas barras em 50%. É assim que se mede um pKa no laboratório.', s: { am: 'acetico', ind: 'fenolftaleina', C: 0.1, Va: 25, Ct: 0.1, V: 12.5, teo: true, der: false } },
  { t: 'O indicador errado mente', x: 'Mesmo ácido, agora com alaranjado de metila. Ele termina de virar em pH 4,4, com só 7,6 mL dos 25 necessários: 30% do valor certo.', n: 'Escolha um indicador cuja faixa colorida cruze a parte vertical da curva. Tente a fenolftaleína.', s: { am: 'acetico', ind: 'alaranjado', C: 0.1, Va: 25, Ct: 0.1, V: 7.6, teo: true, der: false } },
  { t: 'Três prótons, dois saltos', x: 'O ácido fosfórico solta os prótons em etapas. O 1º e o 2º aparecem na curva. O 3º ácido é tão fraco (pKa 12,35) que some no meio da base.', n: 'A derivada mostra dois picos. O verde de bromocresol marca o 1º; a timolftaleína, o 2º.', s: { am: 'fosforico', ind: 'verde', C: 0.1, Va: 10, Ct: 0.1, V: 10, teo: true, der: true } },
];
function passo(i) { S.passo = i; const p = PASSOS[i]; $('rt').textContent = p.t; $('rx').textContent = p.x; $('rn').textContent = p.n; $('rp').disabled = !i; $('rq').textContent = i < PASSOS.length - 1 ? 'Próximo' : 'Ir para o jogo'; novo(p.s); }
$('rp').onclick = () => passo(S.passo - 1); $('rq').onclick = () => (S.passo < PASSOS.length - 1 ? passo(S.passo + 1) : ir('jogo'));

/* ---------- Jogo ---------- */
const melhor = (p) => Object.values(INDICADORES).filter((i) => i.faixa).sort((a, b) => Math.abs(a.pKa - p) - Math.abs(b.pKa - p))[0].nome.toLowerCase();
const FASES = [
  { am: 'hcl', Va: 20, n: 1, x: 'Ácido forte: quase todo indicador serve.' },
  { am: 'acetico', Va: 20, n: 1, x: 'Ácido fraco: o pH na equivalência fica acima de 7. Escolha bem o indicador.' },
  { am: 'amonia', Va: 25, n: 1, x: 'Agora a amostra é a base e o titulante é HCl. Para que lado da escala vai a equivalência?' },
  { am: 'fosforico', Va: 10, n: 2, x: 'Vá até a 2ª equivalência: cada mol de ácido gasta 2 de base.' },
  { am: 'carbonato', Va: 10, n: 2, x: 'Vá até a 2ª equivalência, com HCl: cada mol de carbonato gasta 2.' },
];
function rodada() {
  if (G.r >= FASES.length) { G.r = G.s = 0; } const f = FASES[G.r++]; G.f = f; G.fim = false;
  novo({ am: f.am, Va: f.Va, Ct: 0.1, C: Math.round((0.07 + Math.random() * 0.09) * 1e4) / 1e4, ind: 'nenhum', teo: false, der: false });
  $('gr').textContent = `Amostra ${G.r} de ${FASES.length}`; $('gs').textContent = G.s; $('gt').textContent = 'Descubra a concentração'; $('gx').textContent = f.x + ' Escolha o indicador, titule, leia o menisco na lupa e faça a conta.';
  $('ge').innerHTML = `C = <span><em>C<sub>t</sub> · V</em><em>${f.n > 1 ? f.n + ' · ' : ''}V<sub>a</sub></em></span>, com C<sub>t</sub> = 0,1000 mol/L e V<sub>a</sub> = ${fmt(f.Va)} mL`;
  $('gc').value = ''; $('gf').hidden = false; $('gn').hidden = true;
}
$('gf').onsubmit = (e) => {
  e.preventDefault(); if (G.fim) return; const c = parseFloat($('gc').value.replace(',', '.')); if (!(c > 0)) { $('gx').textContent = 'Digite a concentração em mol/L, como 0,1050.'; $('gc').focus(); return; }
  const er = Math.abs(c / S.C - 1) * 100, p = Math.max(0, Math.round(100 - Math.max(0, er - 0.5) * 10)); G.fim = true; G.s += p; fechar();
  const veq = equivalencias(sol())[G.f.n - 1], dv = S.V - veq; $('gs').textContent = G.s; $('gt').textContent = `+${p} pontos: erro de ${fmt(er, 1)}%`;
  $('gx').textContent = `Era ${fmt(S.C, 4)} mol/L, com equivalência em ${fmt(veq)} mL. Você parou em ${fmt(S.V)} mL, ${Math.abs(dv) < 0.06 ? 'na mosca.' : `${fmt(Math.abs(dv))} mL ${dv > 0 ? 'depois' : 'antes'}.`} Bom indicador aqui: ${melhor(pHde(sol(), veq))}.` + (G.r === FASES.length ? ` Fim: ${G.s} de ${FASES.length * 100}.` : '');
  $('gf').hidden = true; $('gn').hidden = false; $('gn').textContent = G.r < FASES.length ? 'Próxima amostra' : 'Jogar de novo'; mostrar();
};
$('gn').onclick = rodada;

/* ---------- Controles ---------- */
let guardado = null;
function ir(t) {
  if (t === S.tab) return; if (S.tab === 'bancada') guardado = { ...S }; S.tab = t; G.fim = true;
  if (t === 'bancada') novo({ ...(guardado || {}), tab: t }); else if (t === 'roteiro') passo(S.passo); else { G.r = G.s = 0; rodada(); }
}
for (const t of ['bancada', 'roteiro', 'jogo']) $('t-' + t).onclick = () => ir(t);
$('ams').innerHTML = Object.entries(AMOSTRAS).map(([v, a]) => `<button data-v="${v}" title="${a.nome}">${a.f}</button>`).join('');
$('inds').innerHTML = Object.entries(INDICADORES).map(([v, a]) => `<button data-v="${v}"><span class="sw"><i style="background:${rgb(a.a)}"></i><i style="background:${rgb(a.b)}"></i></span>${a.nome}</button>`).join('');
$('ams').onclick = (e) => { const b = e.target.closest('button'); if (b) novo({ am: b.dataset.v, Va: AMOSTRAS[b.dataset.v].n > 1 ? Math.min(S.Va, 10) : 25 }); };
$('inds').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; S.ind = b.dataset.v; quimica(); k = 0; controles(); mostrar(); };
$('valv').oninput = (e) => { valv = S.V >= BURETA || (S.tab === 'jogo' && G.fim) ? 0 : +e.target.value; if (!valv) e.target.value = 0; mostrar(); };
$('gota').onclick = () => { if (!(S.tab === 'jogo' && G.fim)) pingar(); };
$('zerar').onclick = () => { if (S.tab === 'roteiro') passo(S.passo); else if (!(S.tab === 'jogo' && G.fim)) novo(); };
$('teo').onclick = () => { S.teo = !S.teo; controles(); mostrar(); }; $('der').onclick = () => { S.der = !S.der; controles(); mostrar(); };
for (const [i, c] of [['iC', 'C'], ['iVa', 'Va'], ['iCt', 'Ct']]) $(i).oninput = (e) => novo({ [c]: +e.target.value });

/* ---------- Início ---------- */
const mq = matchMedia('(prefers-color-scheme:dark)'), tema = () => { dark = +mq.matches; k = 0; }; mq.addEventListener('change', tema); tema();
const ro = new ResizeObserver(() => { k = 0; if (!$('p-curva').hidden) curva(); }); ro.observe($('stage')); ro.observe($('curva'));
try { if (!gl) throw Error('WebGL 2'); flo = !!gl.getExtension('EXT_color_buffer_float'); lin = !!gl.getExtension('OES_texture_float_linear'); P = prog(SHADERS.cena); D = prog(SHADERS.tela); }
catch (e) { console.error(e); P = null; const p = document.createElement('p'); p.className = 'note'; p.textContent = 'O 3D precisa de WebGL 2. Ative a aceleração por hardware no navegador. A curva e os números continuam funcionando.'; p.style.cssText = 'position:absolute;top:45%;left:24px;right:24px'; $('stage').append(p); }
novo(); requestAnimationFrame(tick);
self.__lab = { S, G, novo, ir, passo, somar, get k() { return k; }, get pH() { return pH; }, tinta(v) { tinta = v; }, abrir(v) { valv = v; } };
}
