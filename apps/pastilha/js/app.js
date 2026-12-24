{
const $ = (i) => document.getElementById(i);
const fmt = (x, d = 2) => x.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
const parado = matchMedia('(prefers-reduced-motion:reduce)').matches;
const sig = (x, n = 2) => +x.toPrecision(n); // dois algarismos significativos
const curto = (x) => x.toLocaleString('pt-BR', { maximumSignificantDigits: 3 });
const pot = (x) => { const e = Math.floor(Math.log10(x) + 1e-9); return `${fmt(x / 10 ** e, 1)}·10${String(e).replace(/./g, (c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)])}`; };
const pc = (x) => (x > 0 && x < 0.01 ? `${fmt(x * 100, x < 0.001 ? 2 : 1)}%` : `${fmt(x * 100, 0)}%`);

/* ---------- Estado ---------- */
const S = { tab: 'bancada', f: 'esfera', R: 3, k: 10, De: 1e-6, casca: 1, modo: 0 };
const G = { r: 0, s: 0, fim: true };
const FAIXA = { R: [0.05, 10], k: [0.1, 100], De: [1e-7, 1e-5] }; // controles em escala logarítmica
const deLog = (v, [a, b]) => sig(a * (b / a) ** (v / 100)), paraLog = (x, [a, b]) => 100 * Math.log(x / a) / Math.log(b / a);
let phi = 1, sol, cheia, mol = null, ptN = 0, yaw = -0.62, pitch = 0.3, alvoR = null, drag = null, k = 0, dark = 0;
const secreto = () => S.tab === 'jogo' && !G.fim;

/* ---------- WebGL ---------- */
const cv = $('gl'), gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
let P, D, Pt, flo, lin, ta = [], W = 0, H = 0, ping = 0, buf, tp, sujo = true;
const TAN = 0.262, DIST = 5.4;
const QUAD = '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}';
function prog(v, f) {
  const p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; });
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(hs.map((h) => gl.getShaderInfoLog(h)).join('\n') + gl.getProgramInfoLog(p));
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
// mundo -> pastilha: gira em torno do eixo vertical e depois inclina
function matriz() { const c = Math.cos(yaw), s = Math.sin(yaw), a = Math.cos(pitch), b = Math.sin(pitch); return [c, 0, s, b * s, a, -b * c, -a * s, b, a * c]; }
function perfilTex() { const d = new Float32Array(256); for (let i = 0; i < 256; i++) d[i] = sol.em(i / 255); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tp); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 256, 1, 0, gl.RED, gl.FLOAT, d); sujo = false; }
function desenhar(acc) {
  if (sujo) perfilTex(); const u = P.u, s = ta[ping], d = ta[1 - ping]; gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, d.b); gl.viewport(0, 0, W, H); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tp); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.t);
  gl.uniform2f(u.uRes, W, H); gl.uniform1i(u.uFrame, k); gl.uniform1f(u.uAcc, acc); gl.uniform1i(u.uForma, Object.keys(FORMAS).indexOf(S.f)); gl.uniform1i(u.uCorte, S.modo); gl.uniform1f(u.uCasca, S.casca); gl.uniform1f(u.uVer, S.modo || secreto() ? 0 : 1);
  gl.uniform1f(u.uDark, dark); gl.uniform1f(u.uDist, DIST); gl.uniform1f(u.uTan, TAN); gl.uniform3fv(u.uBg, dark ? [0.03, 0.031, 0.037] : [0.8, 0.8, 0.785]); gl.uniformMatrix3fv(u.uR, false, matriz()); gl.uniform1i(u.uPrev, 0); gl.uniform1i(u.uPerfil, 1);
  gl.drawArrays(gl.TRIANGLES, 0, 3); ping = 1 - ping; mostra();
}
function mostra() {
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(D.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ta[ping].t); gl.uniform1i(D.u.uT, 0); gl.uniform2f(D.u.uRes, cv.width, cv.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (S.modo !== 1 || !mol) return;
  const u = Pt.u; gl.useProgram(Pt.p); gl.enableVertexAttribArray(0); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, mol.pos.subarray(0, mol.n * 4), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.uniformMatrix3fv(u.uR, false, matriz()); gl.uniform1f(u.uDist, DIST); gl.uniform1f(u.uTan, TAN); gl.uniform1f(u.uFrente, Math.cos(yaw) * Math.cos(pitch) > 0.05 ? 1 : 0); gl.uniform1f(u.uDark, dark); gl.uniform2f(u.uRes, cv.width, cv.height); gl.uniform1f(u.uPt, Math.min(cv.width, cv.height) / 560 * 5.4);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.POINTS, 0, mol.n); gl.disable(gl.BLEND); gl.disableVertexAttribArray(0);
}

/* ---------- Laço ---------- */
let ultimo = 0, rs = 0.75, ss = 1, naTela = true, tempo = 0;
new IntersectionObserver((e) => (naTela = e[0].isIntersecting)).observe(cv);
/* Nitidez em movimento: mede de 20 em 20 quadros. Baixa se estiver lento, sobe até o teto que já deu certo.
   Se baixar três vezes não acelera, quem limita é o navegador (economia de energia): devolve a nitidez. */
const Q = { n: 0, s: 0, teto: 0.95, antes: 0, inicio: 0, inutil: 0, fixo: false };
function regula(ms) {
  if (Q.fixo || ms > 700) return; Q.s += ms; if (++Q.n < 20) return; const m = Q.s / Q.n; Q.n = Q.s = 0;
  if (m > 30) {
    if (rs < 0.285) return; // já no mínimo: a placa é que é lenta
    Q.inutil = Q.antes && m > Q.antes * 0.92 ? Q.inutil + 1 : 0; if (!Q.antes) Q.inicio = rs;
    if (Q.inutil >= 3) { rs = Q.inicio; Q.fixo = true; return; }
    Q.teto = rs; Q.antes = m; rs = Math.max(0.28, rs * 0.8);
  } else { Q.antes = 0; if (m < 21 && rs * 1.1 < Q.teto) rs *= 1.1; }
}
function tick(t) {
  requestAnimationFrame(tick); const bruto = t - ultimo, dt = Math.min(bruto, 100) || 16; ultimo = t; if (!P || !naTela) return;
  if (alvoR) { const f = parado ? 1 : 1 - Math.exp(-dt * 0.008); yaw += (alvoR[0] - yaw) * f; pitch += (alvoR[1] - pitch) * f; k = 0; if (Math.abs(alvoR[0] - yaw) + Math.abs(alvoR[1] - pitch) < 0.002) { [yaw, pitch] = alvoR; alvoR = null; } }
  const vivo = drag || alvoR; if (vivo) regula(bruto);
  const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; k = 0; ss = Math.min(1, Math.sqrt(2.2e6 / (w * h))); }
  let andou = false; if (S.modo === 1 && mol && !parado) { tempo = Math.min(tempo + dt, 34); for (; tempo > 16; tempo -= 16.6) { mol.passo(); andou = true; } }
  const N = flo ? 200 : 1; if (vivo || k < N) { const e = vivo ? rs : ss; alvo(Math.max(2, Math.round(w * e)), Math.max(2, Math.round(h * e))); if (!vivo && k > 3 && k < 9 && bruto > 150 && bruto < 3000 && ss > 0.3) { ss *= 0.75; return; } desenhar(vivo || !flo ? 0 : 1); k++; } else if (andou) mostra();
}

/* ---------- Cálculo e textos ---------- */
let espera = 0;
function calcular() {
  phi = thiele(S.f, S.R, S.k, S.De); sol = resolver(S.f, phi, S.casca); cheia = S.casca < 1 ? resolver(S.f, phi) : sol; sujo = true; k = 0;
  clearTimeout(espera); if (S.modo === 1) { if (mol) espera = setTimeout(moleculas, 140); else moleculas(); }
}
function moleculas() { mol = new Moleculas(S.f, phi, S.casca, 3600); k = Math.max(k, 0); }
const delta = () => Math.sqrt(S.De / S.k) * 1e3; // mm
function regime() {
  const d = delta(), fina = S.casca < 1 && S.casca * S.R < d, base = phi < 0.3 ? (S.casca < 1 ? 'A difusão dá conta: o reagente chega a toda parte.' : 'A difusão dá conta: a pastilha inteira trabalha.')
    : fina ? 'A casca é tão fina que todo o metal dela trabalha.'
    : phi < 3 ? 'Difusão e reação disputam: o miolo recebe menos reagente.' : `Quem manda é a difusão: quase tudo reage nos primeiros ${curto(sig(2 * d))} mm a partir da superfície.`;
  return S.casca < 1 ? `${base} Com ${pc(sol.metal)} do metal, a casca mantém ${pc(sol.producao / cheia.producao)} da produção da pastilha cheia.` : base;
}
function mostrar() {
  const f = FORMAS[S.f], jogo = S.tab === 'jogo', oc = secreto();
  $('nm').textContent = f.nome; $('desc').innerHTML = `${f.medida} de ${curto(S.R)} mm<br>k = ${curto(S.k)} s⁻¹<br>D<sub>e</sub> = ${pot(S.De)} m²/s`;
  $('eta').textContent = pc(sol.eta); $('phi').textContent = phi < 0.1 ? curto(sig(phi)) : phi < 10 ? fmt(phi, 2) : phi < 100 ? fmt(phi, 1) : fmt(phi, 0); $('cen').textContent = pc(sol.centro);
  const t = regime(); if ($('reg').textContent !== t) $('reg').textContent = t;
  $('lR').textContent = f.medida; $('oR').textContent = curto(S.R) + ' mm'; $('ok').textContent = curto(S.k) + ' s⁻¹'; $('oD').textContent = pot(S.De) + ' m²/s'; $('oc').textContent = S.casca === 1 ? 'toda a pastilha' : `${curto(S.casca * 100)}% = ${curto(sig(S.casca * S.R, 3))} mm`;
  for (const [i, o] of [['iR', 'oR'], ['ik', 'ok'], ['iD', 'oD'], ['ic', 'oc']]) $(i).setAttribute('aria-valuetext', $(o).textContent);
  document.querySelector('.app').dataset.tab = S.tab;
  $('iR').value = paraLog(S.R, FAIXA.R); $('ik').value = paraLog(S.k, FAIXA.k); $('iD').value = paraLog(S.De, FAIXA.De); $('ic').value = S.casca * 100;
  $('leg').innerHTML = (S.modo ? '<span><i class="p" style="background:var(--pos)"></i>reagente</span><span><i class="p" style="background:var(--neg)"></i>produto</span>' : oc ? '' : '<span>sem reagente<i class="g"></i>cheio</span>') + '<span><i class="p m"></i>metal ativo</span>';
  document.querySelectorAll('#formas button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === S.f)); document.querySelectorAll('#modos button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.v === S.modo));
  for (const t of ['bancada', 'roteiro', 'jogo']) { $('t-' + t).setAttribute('aria-selected', t === S.tab); if (t !== 'bancada') $('p-' + t).hidden = t !== S.tab; }
  $('p-bancada').hidden = $('p-perfil').hidden = $('p-eta').hidden = oc; $('modos').hidden = oc; $('shelf').hidden = jogo; $('gb').hidden = !jogo; $('gok').hidden = G.fim; $('gn').hidden = !G.fim; $('ic').disabled = jogo && G.fim;
  document.querySelectorAll('[data-so=livre]').forEach((e) => (e.hidden = jogo));
  if (!oc) { perfil(); curvaEta(); }
}
function atualizar() { calcular(); mostrar(); }

/* ---------- Gráficos ---------- */
function perfil() {
  const el = $('perfil'), w = el.clientWidth || 340, h = 160, L = 40, R = w - 8, T = 10, B = h - 22, X = (s) => L + (R - L) * s, Y = (c) => B - (B - T) * c, a = 1 - S.casca;
  const curva = (z) => { let p = ''; for (let i = 0; i <= 160; i++) p += `${i ? 'L' : 'M'}${X(i / 160).toFixed(1)} ${Y(z.em(i / 160)).toFixed(1)}`; return p; };
  let s = `<rect x="${X(a)}" y="${T}" width="${X(1) - X(a)}" height="${B - T}" fill="var(--ink)" opacity=".09"/>`;
  for (const c of [0, 0.5, 1]) s += `<line x1="${L}" x2="${R}" y1="${Y(c)}" y2="${Y(c)}" stroke="var(--line)"/><text x="${L - 6}" y="${Y(c) + 5}" text-anchor="end">${c * 100}%</text>`;
  if (S.casca < 1) s += `<path d="${curva(cheia)}" fill="none" stroke="var(--mute)" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  s += `<path d="${curva(sol)}" fill="none" stroke="var(--pos)" stroke-width="3"/><text x="${L}" y="${h - 4}">centro</text><text x="${R}" y="${h - 4}" text-anchor="end">superfície, ${curto(S.R)} mm</text>`;
  el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = s;
  $('pn').textContent = S.casca < 1 ? 'Faixa cinza: onde há metal. Tracejado: a mesma pastilha com metal em toda parte.' : '';
}
const CURVAS = Object.fromEntries(Object.keys(FORMAS).map((f) => [f, Array.from({ length: 121 }, (_, i) => { const p = 0.05 * 1e4 ** (i / 120); return [p, etaExata(f, p)]; })]));
function curvaEta() {
  const el = $('geta'), w = el.clientWidth || 340, h = 196, L = 48, R = w - 10, T = 10, B = h - 38, lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const X = (p) => L + (R - L) * Math.log10(lim(p, 0.05, 500) / 0.05) / 4, Y = (e) => T + (B - T) * Math.log10(1 / lim(e, 0.002, 1)) / Math.log10(500);
  let s = ''; for (const e of [1, 0.1, 0.01]) s += `<line x1="${L}" x2="${R}" y1="${Y(e)}" y2="${Y(e)}" stroke="var(--line)"/><text x="${L - 6}" y="${Y(e) + 5}" text-anchor="end">${e * 100}%</text>`;
  for (const p of [0.1, 1, 10, 100]) s += `<text x="${X(p)}" y="${B + 17}" text-anchor="middle">${curto(p)}</text>`; s += `<text x="${(L + R) / 2}" y="${h - 3}" text-anchor="middle">φ = L·√(k/De)</text>`;
  for (const f in FORMAS) if (f !== S.f) s += `<path d="${CURVAS[f].map(([p, e], i) => `${i ? 'L' : 'M'}${X(p).toFixed(1)} ${Y(e).toFixed(1)}`).join('')}" fill="none" stroke="var(--mute)" stroke-width="1.2"/>`;
  s += `<path d="${CURVAS[S.f].map(([p, e], i) => `${i ? 'L' : 'M'}${X(p).toFixed(1)} ${Y(e).toFixed(1)}`).join('')}" fill="none" stroke="var(--ink)" stroke-width="3"/>`;
  if (S.casca < 1) s += `<line x1="${X(phi)}" x2="${X(phi)}" y1="${Y(sol.eta)}" y2="${Y(cheia.eta)}" stroke="var(--pos)" stroke-width="2"/><circle cx="${X(phi)}" cy="${Y(sol.eta)}" r="6" fill="var(--pos)" stroke="var(--bg)" stroke-width="2"/>`;
  s += `<circle cx="${X(phi)}" cy="${Y(cheia.eta)}" r="6" fill="${S.casca < 1 ? 'var(--bg)' : 'var(--pos)'}" stroke="${S.casca < 1 ? 'var(--ink)' : 'var(--bg)'}" stroke-width="2"/>`;
  el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = s;
  $('en').textContent = `L = volume ÷ área externa = ${['R', 'R/2', 'R/3'][FORMAS[S.f].s]} = ${curto(sig(S.R / divisor(S.f), 3))} mm.` + (S.casca < 1 ? ' Ponto cheio: cada grama de metal rende mais na casca do que na pastilha inteira (ponto vazado).' : S.f === 'esfera' ? ' Livros que usam φ = R·√(k/De) na esfera dão um valor três vezes maior.' : '');
}

/* ---------- Roteiro: um por forma (textos em roteiros.js) ---------- */
function topo(id) {
  const a = document.querySelector('aside'), c = $('stage');
  if (getComputedStyle(a).overflowY === 'visible') scrollTo(0, $(id).getBoundingClientRect().top + scrollY - c.offsetHeight - 14); // em pé: logo abaixo da cena presa
  else { a.scrollTop = 0; if (document.documentElement.scrollHeight > innerHeight + 4) scrollTo(0, c.offsetTop); }
}
const foco = (e) => { e.tabIndex = -1; e.focus({ preventScroll: true }); };
const ORDEM = Object.keys(ROTEIROS), R = { f: ORDEM[0], i: 0 };
function passo(i, f = R.f) {
  Object.assign(R, { f, i }); const l = ROTEIROS[f], p = l[i], prox = ORDEM[ORDEM.indexOf(f) + 1];
  $('rc').textContent = `${FORMAS[f].nome}: parada ${i + 1} de ${l.length}`; $('rt').textContent = p.t; $('rx').textContent = p.x; $('rn').textContent = p.n;
  $('rp').disabled = !i && f === ORDEM[0]; $('rq').textContent = i < l.length - 1 ? 'Próxima' : prox ? `Ir para ${FORMAS[prox].nome.toLowerCase()}` : 'Ir para o jogo';
  Object.assign(S, { casca: 1, modo: 0 }, p.s, { f }); pose(); atualizar(); topo('p-roteiro');
}
$('rp').onclick = () => { const ant = ORDEM[ORDEM.indexOf(R.f) - 1]; if (R.i) passo(R.i - 1); else if (ant) passo(ROTEIROS[ant].length - 1, ant); if ($('rp').disabled) $('rq').focus(); };
$('rq').onclick = () => { const prox = ORDEM[ORDEM.indexOf(R.f) + 1]; if (R.i < ROTEIROS[R.f].length - 1) passo(R.i + 1); else if (prox) passo(0, prox); else { ir('jogo'); foco($('gt')); } };

/* ---------- Jogo: a casca mais econômica ---------- */
const FASES = [
  { f: 'esfera', R: 2, k: 5, De: 1e-6, meta: 0.95 }, { f: 'esfera', R: 4, k: 20, De: 2e-6, meta: 0.9 }, { f: 'cilindro', R: 1.5, k: 10, De: 5e-7, meta: 0.95 },
  { f: 'lamina', R: 0.8, k: 40, De: 1e-6, meta: 0.97 }, { f: 'esfera', R: 3, k: 60, De: 1e-6, meta: 0.97 }];
function rodada() {
  if (G.r >= FASES.length) G.r = G.s = 0; const p = FASES[G.r++]; G.p = p; G.fim = false;
  Object.assign(S, { f: p.f, R: p.R, De: p.De, k: sig(p.k * (0.65 + Math.random() * 0.9)), casca: 1, modo: 0 });
  $('gr').textContent = `Pastilha ${G.r} de ${FASES.length}`; $('gs').textContent = G.s; $('gt').textContent = `Mantenha ${pc(p.meta)} da produção com o mínimo de metal`;
  $('gx').textContent = 'O metal é caro. Escolha a espessura da casca e teste: você só vê o reagente lá dentro depois.';
  $('ge').innerHTML = 'δ = <span class="raiz">√<span>D<sub>e</sub> / k</span></span> é a distância que o reagente penetra. Regra prática: casca de 1,6 δ mantém 90% da produção; 1,9 δ, 95%; 2,2 δ, 97%.';
  $('gn').textContent = 'Próxima pastilha'; pose(); atualizar(); topo('p-jogo');
}
$('gok').onclick = () => {
  if (G.fim) return; const m = G.p.meta, r = sol.producao / cheia.producao, otima = cascaMinima(S.f, phi, m), min = resolver(S.f, phi, otima).metal, ok = r >= m - 0.0005;
  const pts = Math.round(ok ? 100 * Math.min(1, min / sol.metal + 0.02) : Math.max(0, Math.min(100 * min, 60 - 400 * (m - r)))); G.fim = true; G.s += pts;
  $('gs').textContent = G.s; $('gt').textContent = `+${pts} pontos: ${pc(sol.metal)} do metal, ${fmt(r * 100, 1)}% da produção`;
  $('gx').textContent = `${ok ? (pts > 97 ? 'Na medida.' : 'Bateu a meta, mas com metal sobrando.') : 'Faltou metal para a meta.'} O mínimo era uma casca de ${curto(sig(otima * S.R))} mm, com ${pc(min)} do metal. Aqui δ = ${curto(sig(delta()))} mm.` + (G.r === FASES.length ? ` Fim: ${G.s} de ${FASES.length * 100}.` : '');
  if (G.r === FASES.length) $('gn').textContent = 'Jogar de novo'; k = 0; mostrar(); $('gn').focus({ preventScroll: true }); topo('p-jogo');
};
$('gn').onclick = () => { rodada(); $('ic').focus({ preventScroll: true }); };

/* ---------- Controles ---------- */
function pose() { yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); const a = S.modo ? [-0.12, 0.08] : S.f === 'lamina' ? [-0.7, 0.34] : [-0.62, 0.3]; if (parado) { [yaw, pitch] = a; k = 0; } else alvoR = a; }
const guardado = {};
function ir(t) {
  if (t === S.tab) return; guardado[S.tab] = { ...S, fim: G.fim }; const g = guardado[t]; S.tab = t; G.fim = true;
  if (t === 'roteiro') passo(R.i); else if (t === 'jogo' && !(g && G.r)) rodada(); else { const { fim, ...e } = g; if (t === 'jogo') G.fim = fim; Object.assign(S, e); pose(); atualizar(); }
}
const abas = [...document.querySelectorAll('[role=tab]')];
abas.forEach((b, i) => { const t = b.id.slice(2); b.setAttribute('aria-controls', 'p-' + t); b.onclick = () => ir(t); b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const x = abas[(i + d + abas.length) % abas.length]; x.focus(); x.click(); } }; });
const DES = { esfera: '<circle cx="14" cy="14" r="10"/>', cilindro: '<path d="M6 7v14a8 3.4 0 0 0 16 0V7"/><ellipse cx="14" cy="7" rx="8" ry="3.4"/>', lamina: '<path d="M3 13l12-5 10 4-12 5zM3 13v4l10 4v-4M13 21l12-5v-4"/>' };
$('formas').innerHTML = Object.entries(FORMAS).map(([v, f]) => `<button data-v="${v}"><svg viewBox="0 0 28 28" aria-hidden="true">${DES[v]}</svg>${f.nome}</button>`).join('');
$('formas').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (S.tab === 'roteiro' && b.dataset.v !== R.f) return passo(0, b.dataset.v); S.f = b.dataset.v; pose(); atualizar(); };
$('modos').onclick = (e) => { const b = e.target.closest('button'); if (!b || +b.dataset.v === S.modo) return; S.modo = +b.dataset.v; mol = null; pose(); atualizar(); };
for (const [i, c] of [['iR', 'R'], ['ik', 'k'], ['iD', 'De']]) $(i).oninput = (e) => { S[c] = deLog(+e.target.value, FAIXA[c]); const v = e.target.value; atualizar(); e.target.value = v; };
$('ic').oninput = (e) => { S.casca = +e.target.value / 100; atualizar(); };
cv.addEventListener('pointerdown', (e) => { try { cv.setPointerCapture(e.pointerId); } catch {} drag = [e.clientX, e.clientY]; alvoR = null; });
cv.addEventListener('pointermove', (e) => { if (!drag) return; const s = Math.min(cv.clientWidth, cv.clientHeight); yaw += (e.clientX - drag[0]) / s * 3; pitch = Math.max(-1.3, Math.min(1.3, pitch + (e.clientY - drag[1]) / s * 3)); drag = [e.clientX, e.clientY]; k = 0; });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { drag = null; k = 0; });
cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key]; if (!d) return; e.preventDefault(); alvoR = null; yaw += d[0]; pitch = Math.max(-1.3, Math.min(1.3, pitch + d[1])); k = 0; });

/* ---------- Início ---------- */
const mq = matchMedia('(prefers-color-scheme:dark)'), tema = () => { dark = +mq.matches; k = 0; }; mq.addEventListener('change', tema); tema();
const ro = new ResizeObserver(() => { k = 0; if (sol && !secreto()) { perfil(); curvaEta(); } }); ro.observe($('stage')); ro.observe($('perfil'));
function aviso(txt) { let p = $('fail'); if (!p) { p = document.createElement('p'); p.id = 'fail'; p.className = 'note'; $('stage').append(p); } p.textContent = txt; p.hidden = !txt; }
function ligar() {
  try {
    if (!gl) throw Error('WebGL 2'); flo = !!gl.getExtension('EXT_color_buffer_float'); lin = !!gl.getExtension('OES_texture_float_linear');
    D = prog(QUAD, SHADERS.tela); Pt = prog(SHADERS.pontosV, SHADERS.pontosF); buf = gl.createBuffer(); tp = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tp); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST);
    P = prog(QUAD, SHADERS.cena); ta = []; W = H = k = 0; sujo = true; aviso('');
  } catch (e) { console.error(e); P = null; aviso('O 3D precisa de WebGL 2. Ative a aceleração por hardware no navegador. Os gráficos e os números continuam funcionando.'); }
}
ligar();
cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); P = null; aviso('A placa de vídeo reiniciou. Voltando…'); });
cv.addEventListener('webglcontextrestored', ligar);
atualizar(); requestAnimationFrame(tick);
self.__lab = { S, G, R, ir, passo, rodada, atualizar, set(d) { Object.assign(S, d); mol = null; pose(); atualizar(); }, get k() { return k; }, get sol() { return sol; }, get mol() { return mol; } };
}
