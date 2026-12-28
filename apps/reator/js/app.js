{
const $ = (i) => document.getElementById(i);
const fmt = (x, d = 1) => x.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
const parado = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lim = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- Estado ---------- */
const S = { tab: 'bancada', sit: 'partida', x: null, vel: 0.5, rap: false, pausa: false, fase: false, carga: null, ficha: 'bal' };
const G = { modo: 'calc', r: 0, s: 0, t: null, on: false }; // jogo de operar; t: turno em andamento
const C = { r: 0, s: 0, d: null, tent: 0, dica: false, fim: true, x: null }; // jogo de calcular; d: dados do desafio, x: planta
const operar = () => S.tab === 'jogo' && G.modo === 'oper', calculo = () => S.tab === 'jogo' && G.modo === 'calc';
const JOGO_VEL = 0.6; // minutos de planta por segundo
let yaw = -0.35, pitch = 0.12, alvoR = null, drag = null, k = 0, dark = 0, giro = 0, fluxo = 0, corre = 0, vapor = 0;

/* Cor do líquido por temperatura (é só um código: o líquido de verdade não muda de cor) */
const CORES = [[20, 0.05, 0.52, 0.62], [42, 0.42, 0.66, 0.50], [58, 0.93, 0.68, 0.16], [74, 0.95, 0.36, 0.06], [84, 0.84, 0.07, 0.05], [100, 0.55, 0.0, 0.05]];
function cor(T) { let i = 1; while (i < CORES.length - 1 && T > CORES[i][0]) i++; const a = CORES[i - 1], b = CORES[i], f = lim((T - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * f); }
const css = (c) => `rgb(${c.map((v) => Math.round(255 * v ** (1 / 1.6))).join(',')})`;

/* ---------- WebGL ---------- */
const cv = $('gl'), gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
let P, D, flo, lin, ta = [], W = 0, H = 0, ping = 0;
const QUAD = '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}', TAN = 0.272, DIST = 6.9, ALVO = [0, 0.23, 0];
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
const olho = () => [Math.sin(yaw) * Math.cos(pitch) * DIST, ALVO[1] + Math.sin(pitch) * DIST, Math.cos(yaw) * Math.cos(pitch) * DIST];
function desenhar(mix, solta) { // solta: imagem parada, com sombra suave por sorteio
  const u = P.u, s = ta[ping], d = ta[1 - ping], x = S.x, w = x.rompeu ? 0 : Math.min(x.p.w, x.bomba), agita = parado ? 0 : 1;
  gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, d.b); gl.viewport(0, 0, W, H); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.uniform1i(u.uPrev, 0);
  gl.uniform2f(u.uRes, W, H); gl.uniform1i(u.uFrame, k); gl.uniform1f(u.uAcc, solta ? 1 : 0); gl.uniform1f(u.uMix, mix); gl.uniform1f(u.uDark, dark); gl.uniform1f(u.uTime, giro); gl.uniform1f(u.uGiro, agita);
  gl.uniform1f(u.uJato, x.rompeu ? 0 : 0.012 + 0.0011 * x.p.q); gl.uniform1f(u.uFluxo, fluxo % 6283.18); gl.uniform1f(u.uCorre, corre % 6283.18); gl.uniform1f(u.uVolante, w * 0.9); gl.uniform1f(u.uAgua, lim(w / 3, 0, 1)); gl.uniform1f(u.uBolha, x.rompeu ? 1 : lim((x.Tc - 68) / 22, 0, 1)); gl.uniform1f(u.uVapor, vapor); gl.uniform1f(u.uAlarme, x.Tc > REA.limite || x.rompeu ? 1 : 0);
  gl.uniform3fv(u.uCor, cor(x.Tc)); gl.uniform3fv(u.uRo, olho()); gl.uniform3fv(u.uBg, dark ? [0.03, 0.031, 0.037] : [0.8, 0.8, 0.785]);
  gl.drawArrays(gl.TRIANGLES, 0, 3); ping = 1 - ping;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(D.p); gl.bindTexture(gl.TEXTURE_2D, ta[ping].t); gl.uniform1i(D.u.uT, 0); gl.uniform2f(D.u.uRes, cv.width, cv.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* ---------- Laço ---------- */
let ultimo = 0, pintou = 0, mexia = false, rs = 0.7, ss = 1, naTela = true, lento = 0, corAntes = '';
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
const andando = () => !S.pausa && !S.x.rompeu && (!operar() || G.on);
function tick(t) {
  requestAnimationFrame(tick); const bruto = t - ultimo, dt = lim(bruto || 16, 1, 100); ultimo = t; const anda = andando();
  if (anda) {
    const min = dt / 1000 * (operar() ? JOGO_VEL : S.vel * (S.rap ? 4 : 1));
    if (operar()) { G.t.passo(min); if (G.t.fim) fimTurno(); } else S.x.passo(min);
    if (S.x.aviso !== undefined) { avisar(S.x.aviso); S.x.aviso = undefined; }
    if (S.x.rompeu) mostrar(); else if ((lento += dt) > 90) { lento = 0; vivo(); }
  }
  if (!P || !naTela) return;
  if (alvoR) { const f = parado ? 1 : 1 - Math.exp(-dt * 0.008); yaw += (alvoR[0] - yaw) * f; pitch += (alvoR[1] - pitch) * f; k = 0; if (Math.abs(alvoR[0] - yaw) + Math.abs(alvoR[1] - pitch) < 0.002) { [yaw, pitch] = alvoR; alvoR = null; } }
  // o agitador e o vapor só andam se o tempo anda; com "menos movimento" ligado, a cena só muda de cor
  const mexe = !parado && (anda || (S.x.rompeu && vapor < 0.999)); if (mexe) { giro += dt / 1000; fluxo += dt / 1000 * Math.min(S.x.p.w, S.x.bomba) * 0.9; if (!S.x.rompeu) corre += dt / 1000 * S.x.p.q * 0.55; }
  const v0 = vapor; vapor = S.x.rompeu ? (parado ? 1 : Math.min(1, vapor + dt / 900)) : 0; if (v0 !== vapor) k = Math.min(k, 1);
  const c = css(cor(S.x.Tc)) + (S.x.Tc > REA.limite) + (Math.min(S.x.p.w, S.x.bomba) > 0) + S.x.p.q; if (c !== corAntes) { corAntes = c; if (!mexe) k = 0; }
  const giraCena = drag || alvoR, ativo = mexe || giraCena; if (mexia && !ativo) k = 0; mexia = ativo; // ao parar, refaz a imagem em nitidez total
  if (ativo) regula(bruto); const passou = t - pintou; if (mexe && !giraCena && passou < 30) return; pintou = t; // só o agitador girando: 30 quadros por segundo bastam e poupam bateria
  const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.max(2, Math.round(r.width * d)), h = Math.max(2, Math.round(r.height * d));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; k = 0; ss = Math.min(1, Math.sqrt(1.8e6 / (w * h))); etiquetas(); }
  if (giraCena) etiquetas();
  const N = flo ? 160 : 1; if (!ativo && k >= N) return;
  const e = ativo ? Math.min(rs, 1.25 / d + 0.2) : ss; alvo(Math.max(2, Math.round(w * e)), Math.max(2, Math.round(h * e)));
  if (!ativo && k > 3 && k < 9 && bruto > 150 && bruto < 3000 && ss > 0.3) { ss *= 0.75; return; }
  if (ativo && k > 1e6) k = 10;
  // em movimento mistura poucos quadros, o que suaviza as bordas; parado, acumula
  desenhar(!flo || giraCena ? 1 : mexe ? lim(passou / 75, 0.3, 1) : 1 / (k + 1), flo && !ativo); k++;
}

/* ---------- Etiquetas presas na cena ---------- */
const PONTOS = [[[-1.45, 0.7, 0], -1], [[-1.46, -0.72, 0.3], -1], [[1.28, -0.2, -0.45], 1], [[1.5, -0.95, 0], 1]]; // ponto e lado da tela (−1 à esquerda dele, 1 à direita)
function etiquetas() {
  const r = cv.getBoundingClientRect(), o = olho(), n = (v) => { const l = Math.hypot(...v); return v.map((a) => a / l); }, f = n(ALVO.map((a, i) => a - o[i])), rt = n([-f[2], 0, f[0]]), up = [rt[1] * f[2] - rt[2] * f[1], rt[2] * f[0] - rt[0] * f[2], rt[0] * f[1] - rt[1] * f[0]];
  const as = r.width / r.height, z = Math.max(1, 0.86 / as), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cx = document.querySelector('.name'), nd = cx.offsetLeft + cx.offsetWidth + 8, nb = cx.offsetTop + cx.offsetHeight + 4, ba = document.querySelector('.barra'), postas = []; // a leitura de temperatura tem prioridade
  PONTOS.forEach(([p, lado], i) => {
    const e = $('e' + i), v = p.map((a, j) => a - o[j]), pr = dot(v, f), X = r.width / 2 * (1 + dot(v, rt) / (pr * TAN * z * as)), Y = r.height / 2 * (1 - dot(v, up) / (pr * TAN * z)), w = e.offsetWidth, h = e.offsetHeight, x = lim(lado * Math.sign(rt[0] || 1) < 0 ? X - w - 6 : X + 6, 6, r.width - w - 6); let y = lim(Y - h / 2, 4, r.height - h - 4); if (x < nd && y < nb) y = Math.max(nb, Y + 12); if (x + w > ba.offsetLeft - 6 && y + h > ba.offsetTop - 4) y = ba.offsetTop - h - 4;
    // se cair sobre outra etiqueta, a leitura ou os botões, vai para a altura livre mais próxima
    const bate = (v) => v < 2 || v + h > r.height - 2 || (x < nd && v < nb) || (x + w > ba.offsetLeft - 6 && v + h > ba.offsetTop - 2) || postas.some((q) => x < q[0] + q[2] && q[0] < x + w && v < q[1] + q[3] && q[1] < v + h);
    if (bate(y)) { const livre = [nb, ba.offsetTop - h - 4, ...postas.flatMap((q) => [q[1] - h - 3, q[1] + q[3] + 3])].filter((v) => !bate(v)).sort((a, b) => Math.abs(a - y) - Math.abs(b - y)); y = livre[0] ?? null; }
    e.style.visibility = y === null ? 'hidden' : ''; if (y === null) return; // sem lugar livre: some até a cena girar
    postas.push([x, y, w, h]);
    e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  });
}

/* ---------- Textos e números ---------- */
const kW = (x) => fmt(x, 0);
const agora = () => { const x = S.x, w = Math.min(x.p.w, x.bomba), p = { ...x.p, w }; return { p, w, g: x.rompeu ? 0 : REA.V / 60 * kT(x.T) * x.C * REA.dH, r: retirado(p, x.T) }; };
let ultReg = '';
function estado() {
  const x = S.x, a = agora(), dT = (a.g - a.r) / (REA.rc * REA.V) * 60, T = x.Tc;
  if (x.rompeu) return `O disco de ruptura abriu a 100 °C e a alimentação foi cortada.${S.tab === 'jogo' ? '' : ' Aperte "Recomeçar".'}`;
  if (T > REA.limite) return dT > 0 ? 'Acima do limite de 82 °C e subindo.' : 'Acima do limite de 82 °C, mas já esfriando.';
  if (dT > 2.5) return 'Disparando: a reação gera calor mais rápido do que ele sai.';
  if (dT < -0.6) return 'Esfriando: sai mais calor do que a reação gera.';
  if (dT > 0.12) return 'Esquentando devagar.';
  if (dT < -0.12) return 'Esfriando devagar.';
  return x.X < 0.35 ? 'Apagado: frio demais para reagir.' : 'Aceso: o calor gerado e o retirado empatam.';
}
// o que muda a cada instante
function vivo() {
  const x = S.x, a = agora(), T = x.Tc, som = a.w > 0 ? x.p.Ta + troca(a.w) * (T - x.p.Ta) / (a.w * REA.cpw) : 0;
  $('nm').textContent = `${fmt(T, T < 99.95 ? 1 : 0)} °C`; $('nm').classList.toggle('quente', T > REA.limite); $('ag').style.left = `${lim((T - 15) / 90, 0, 1) * 100}%`;
  $('desc').textContent = `minuto ${fmt(x.t, 0)}`;
  $('nX').textContent = `${fmt(x.X * 100, 0)}%`; $('nG').textContent = x.rompeu ? '–' : kW(a.g); $('nR').textContent = x.rompeu ? '–' : kW(a.r);
  const r = estado(); if (r !== ultReg) $('reg').textContent = ultReg = r;
  $('ow').textContent = x.bomba === 0 ? 'sem água' : `${fmt(x.p.w)} kg/s`; $('iw').value = x.p.w; $('iw').setAttribute('aria-valuetext', $('ow').textContent);
  const et = x.rompeu ? ['fechada', 'parada', 'parada', 'fechada'] : [`óxido em água, ${fmt(x.p.T0, 0)} °C`, a.w > 0 ? `${fmt(x.p.Ta, 0)} °C, ${fmt(a.w)} kg/s` : 'parada', a.w > 0 ? `${fmt(som, 0)} °C` : 'parada', calculo() && !C.fim ? '? % convertido' : `${fmt(x.X * 100, 0)}% convertido`];
  let mudou = false; et.forEach((t, i) => { const s = $('e' + i).lastElementChild; if (s.textContent !== t) { s.textContent = t; mudou = true; } }); if (mudou) etiquetas();
  if (operar()) { $('gp').value = x.t; $('gs').textContent = G.s + (G.on ? G.t.pontos : 0); }
  if (calculo() && C.fim) $('cm').textContent = `Medido agora: ${DESAFIOS[C.r - 1].medida(x, C.d)}.`;
  calor(); tempo(); if (S.tab === 'roteiro') contas($('rf'), SITUACOES[RT.f].roteiro[RT.i].f); if (!$('p-conta').hidden) contas($('fx'), [S.ficha]);
}
// o que só muda quando alguém mexe
function mostrar() {
  const x = S.x, p = x.p, jogo = S.tab === 'jogo', app = document.querySelector('.app'); app.dataset.tab = S.tab;
  $('oq').textContent = `${fmt(p.q)} m³/h`; $('oC0').textContent = `${fmt(p.C0)} kmol/m³`; $('oT0').textContent = `${fmt(p.T0, 0)} °C`; $('osp').textContent = x.ctrl === null ? '' : `${fmt(x.ctrl)} °C`;
  for (const [i, v] of [['iq', p.q], ['iC0', p.C0], ['iT0', p.T0], ['isp', x.ctrl ?? 60]]) { $(i).value = v; $(i).setAttribute('aria-valuetext', $('o' + i.slice(1)).textContent); }
  document.querySelectorAll('.livre').forEach((e) => (e.hidden = jogo)); if (!jogo) $('lsp').hidden = x.ctrl === null; $('p-conta').hidden = S.tab === 'roteiro' || calculo(); document.querySelectorAll('#fs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === S.ficha));
  // enquanto o desafio está aberto, os números que entregariam a resposta ficam escondidos
  const esconde = calculo() && !C.fim; for (const i of ['p-num', 'p-calor', 'p-tempo']) $(i).hidden = esconde; $('p-agua').hidden = calculo();
  document.querySelectorAll('#gm button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === G.modo));
  $('iw').disabled = x.ctrl !== null || x.rompeu || (operar() && !G.on); for (const i of ['iq', 'iC0', 'iT0', 'isp', 'bomba', 'auto', 'mais', 'menos']) $(i).disabled = x.rompeu;
  $('bomba').textContent = x.bomba === 0 ? 'Religar a água' : 'Cortar a água'; $('bomba').setAttribute('aria-pressed', x.bomba === 0); $('auto').setAttribute('aria-pressed', x.ctrl !== null);
  $('pausa').textContent = S.pausa ? 'Continuar' : 'Pausar'; $('pausa').hidden = operar() && !G.on; $('pausa').disabled = x.rompeu; $('rapido').hidden = $('reini').hidden = operar() || (calculo() && !C.fim); $('rapido').setAttribute('aria-pressed', S.rap);
  for (const t of ['bancada', 'roteiro', 'jogo']) { $('t-' + t).setAttribute('aria-selected', t === S.tab); if (t !== 'bancada') $('p-' + t).hidden = t !== S.tab; }
  $('shelf').hidden = jogo; document.querySelectorAll('#sits button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === S.sit)); document.querySelectorAll('#vista button').forEach((b) => b.setAttribute('aria-pressed', !!+b.dataset.v === S.fase));
  if (jogo) { $('gn').hidden = operar() ? G.on : !C.fim; for (const i of ['cf', 'cs', 'cm', 'cb']) if (!calculo()) $(i).hidden = true; $('gp').hidden = !operar(); }
  vivo();
}
let tAviso = 0;
function avisar(t) { const a = $('av'); clearTimeout(tAviso); a.textContent = t; a.hidden = !t; if (operar() && t) $('gx').textContent = t; if (t) tAviso = setTimeout(() => (a.hidden = true), 7000); if (!operar() || G.on) mostrar(); }

/* ---------- Fórmulas com os números do momento ---------- */
function contas(el, l) {
  const ch = l.join(); if (el.dataset.ch !== ch) {
    el.dataset.ch = ch; const vistos = new Set();
    el.innerHTML = l.map((f) => { const F = FORMULAS[f], o = F.onde.filter((q) => !vistos.has(q)); F.onde.forEach((q) => vistos.add(q)); return `<div class="conta"><div class="f">${F.simb}</div><div class="n"></div><small></small>${o.length ? `<dl>${o.map((q) => `<dt>${ONDE[q][0]}</dt><dd>${ONDE[q][1]}</dd>`).join('')}</dl>` : ''}</div>`; }).join('');
  }
  l.forEach((f, i) => { const c = FORMULAS[f].conta(S.x), d = el.children[i], n = d.children[1], s = d.children[2]; if (n.innerHTML !== c.num && n.dataset.t !== c.num) { n.innerHTML = c.num; n.dataset.t = c.num; } const t = c.nota || ''; if (s.dataset.t !== t) { s.innerHTML = t; s.dataset.t = t; } });
}

/* ---------- Gráfico de calor: as duas curvas de Van Heerden ---------- */
const guarda = {}; // curvas só são refeitas quando uma vazão ou temperatura muda
function calor() {
  const el = $('calor'), w = el.clientWidth || 340, h = 190, L = 42, R = w - 8, T = 12, B = h - 34, a = agora(), p = a.p, ch = [p.q, p.C0, p.T0, p.Ta, Math.round(p.w * 20), w].join(), teto = p.q / 3600 * p.C0 * REA.dH * 1.16, X = (t) => L + (R - L) * (t - 10) / 100, Y = (q) => B - (B - T) * lim(q / teto, -0.02, 1);
  if (guarda.ch !== ch) {
    guarda.ch = ch; let g = '', r = ''; for (let t = 10; t <= 110; t++) { g += `${g ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(gerado(p, t + ZERO)).toFixed(1)}`; const q = retirado(p, t + ZERO); if (q > -0.02 * teto && q <= teto) r += `${r ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(q).toFixed(1)}`; }
    const passo = [50, 100, 200, 500, 1000].find((v) => teto / v < 4.6); let s = ''; for (let q = 0; q < teto; q += passo) s += `<line x1="${L}" x2="${R}" y1="${Y(q)}" y2="${Y(q)}" stroke="var(--line)"/><text x="${L - 6}" y="${Y(q) + 5}" text-anchor="end">${fmt(q, 0)}</text>`;
    for (const t of [20, 40, 60, 80, 100]) s += `<text x="${X(t)}" y="${B + 17}" text-anchor="middle">${t}</text>`;
    s += `<text x="${(L + R) / 2}" y="${h - 3}" text-anchor="middle">temperatura do reator, °C</text><line x1="${X(REA.limite)}" x2="${X(REA.limite)}" y1="${T}" y2="${B}" stroke="var(--neg)" stroke-dasharray="4 4"/>`;
    s += `<path d="${g}" fill="none" stroke="var(--neg)" stroke-width="3"/><path d="${r}" fill="none" stroke="var(--pos)" stroke-width="3"/>`;
    guarda.reg = regimes(p); for (const c of guarda.reg) if (c.T - ZERO < 110) s += `<circle cx="${X(c.T - ZERO)}" cy="${Y(gerado(p, c.T))}" r="6" fill="${c.tipo === 'estavel' ? 'var(--ink)' : 'var(--bg)'}" stroke="${c.tipo === 'estavel' ? 'var(--bg)' : 'var(--ink)'}" stroke-width="2"/>`;
    s += '<g></g>'; el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = s;
    const e = guarda.reg.filter((c) => c.tipo !== 'estavel').length, t = guarda.reg.map((c) => `${fmt(c.T - ZERO, 0)} °C`);
    $('cn').innerHTML = `<b style="color:var(--neg)">Vermelho</b>: gerado. <b style="color:var(--pos)">Azul</b>: retirado, em kW. ${t.length > 1 ? `Empatam em ${t.slice(0, -1).join(', ')} e ${t.at(-1)}.` : `Empatam só em ${t[0]}.`}${e ? ' No círculo vazado o reator não para sozinho.' : ''}`;
  }
  const x = X(lim(S.x.Tc, 10, 110)); el.lastElementChild.innerHTML = S.x.rompeu ? '' : `<line x1="${x}" x2="${x}" y1="${T}" y2="${B}" stroke="var(--ink)" opacity=".5"/><circle cx="${x}" cy="${Y(a.g)}" r="4.5" fill="var(--neg)"/><circle cx="${x}" cy="${Y(a.r)}" r="4.5" fill="var(--pos)"/>`;
}

/* ---------- Gráfico do tempo, ou ciclo (temperatura contra conversão) ---------- */
function tempo() {
  const el = $('tempo'), w = el.clientWidth || 340, h = 170, L = 42, R = w - 8, T = 12, B = h - 34, x = S.x, H_ = x.hist; let s = '';
  $('tt').textContent = S.fase ? 'Temperatura contra conversão' : 'Temperatura no tempo'; el.setAttribute('aria-label', $('tt').textContent);
  if (!S.fase) {
    const jan = operar() ? TURNO : lim(Math.ceil(x.t / 30) * 30, 30, 120), t0 = Math.max(0, x.t - jan), X = (t) => L + (R - L) * (t - t0) / jan, Y = (c) => B - (B - T) * (lim(c, 0, 105) - 10) / 95;
    for (const c of [20, 40, 60, 80, 100]) s += `<line x1="${L}" x2="${R}" y1="${Y(c)}" y2="${Y(c)}" stroke="var(--line)"/><text x="${L - 6}" y="${Y(c) + 5}" text-anchor="end">${c}</text>`;
    const pt = jan > 60 ? 30 : 10; for (let t = Math.ceil(t0 / pt) * pt; t <= t0 + jan; t += pt) s += `<text x="${X(t)}" y="${B + 17}" text-anchor="middle">${t}</text>`;
    s += `<text x="${(L + R) / 2}" y="${h - 3}" text-anchor="middle">minutos</text><line x1="${L}" x2="${R}" y1="${Y(REA.limite)}" y2="${Y(REA.limite)}" stroke="var(--neg)" stroke-dasharray="4 4"/>`;
    if (x.ctrl !== null) s += `<line x1="${L}" x2="${R}" y1="${Y(x.ctrl)}" y2="${Y(x.ctrl)}" stroke="var(--ink)" stroke-dasharray="2 4"/>`;
    let d = ''; const n = H_.length, salto = Math.max(1, Math.floor(n / 500)); for (let i = 0; i < n; i += salto) if (H_[i][0] >= t0) d += `${d ? 'L' : 'M'}${X(H_[i][0]).toFixed(1)} ${Y(H_[i][1]).toFixed(1)}`; if (n) d += `${d ? 'L' : 'M'}${X(x.t).toFixed(1)} ${Y(x.Tc).toFixed(1)}`;
    s += `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${X(x.t)}" cy="${Y(x.Tc)}" r="5" fill="var(--ink)" stroke="var(--bg)" stroke-width="2"/>`;
  } else {
    const X = (t) => L + (R - L) * (lim(t, 10, 105) - 10) / 95, Y = (c) => B - (B - T) * lim(c, 0, 1);
    for (const c of [0, 0.5, 1]) s += `<line x1="${L}" x2="${R}" y1="${Y(c)}" y2="${Y(c)}" stroke="var(--line)"/><text x="${L - 6}" y="${Y(c) + 5}" text-anchor="end">${c * 100}%</text>`;
    for (const t of [20, 40, 60, 80, 100]) s += `<text x="${X(t)}" y="${B + 17}" text-anchor="middle">${t}</text>`; s += `<text x="${(L + R) / 2}" y="${h - 3}" text-anchor="middle">temperatura do reator, °C</text>`;
    let d = ''; for (const q of H_) d += `${d ? 'L' : 'M'}${X(q[1]).toFixed(1)} ${Y(q[2]).toFixed(1)}`;
    s += `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>`; for (const c of guarda.reg || []) if (c.T - ZERO < 105) s += `<circle cx="${X(c.T - ZERO)}" cy="${Y(c.X)}" r="6" fill="${c.tipo === 'estavel' ? 'var(--ink)' : 'var(--bg)'}" stroke="var(--ink)" stroke-width="2"/>`;
    s += `<circle cx="${X(x.Tc)}" cy="${Y(x.X)}" r="6" fill="var(--neg)" stroke="var(--bg)" stroke-width="2"/>`;
  }
  el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = s;
  const n = S.fase ? 'Ponto vermelho: agora. Círculos: onde os calores empatam.' : `Tracejado vermelho: limite de 82 °C.${x.ctrl !== null ? ' Pontilhado: alvo do automático.' : ''}`; if ($('tn').textContent !== n) $('tn').textContent = n;
}

/* ---------- Situações e roteiro (textos em roteiros.js) ---------- */
function topo(id) {
  const a = document.querySelector('aside'), c = $('stage');
  if (getComputedStyle(a).overflowY === 'visible') scrollTo(0, $(id).getBoundingClientRect().top + scrollY - c.offsetHeight - 14); // em pé: logo abaixo da cena presa
  else { a.scrollTop = 0; if (document.documentElement.scrollHeight > innerHeight + 4) scrollTo(0, c.offsetTop); }
}
const foco = (e) => { e.tabIndex = -1; e.focus({ preventScroll: true }); };
function carregar(c) { S.carga = c; const x = new Planta({ ...BASE, ...c.s }, c.ini, c.sp ?? null); x.eventos = (c.ev || []).map((e) => [...e]); S.x = x; S.vel = c.vel; S.pausa = false; guarda.ch = ''; vapor = 0; k = 0; clearTimeout(tAviso); $('av').hidden = true; mostrar(); }
const ORDEM = Object.keys(SITUACOES), RT = { f: ORDEM[0], i: 0 };
function passo(i, f = RT.f) {
  Object.assign(RT, { f, i }); const l = SITUACOES[f].roteiro, p = l[i], prox = ORDEM[ORDEM.indexOf(f) + 1];
  $('rc').textContent = `${SITUACOES[f].nome}: parada ${i + 1} de ${l.length}`; $('rt').textContent = p.t; $('rx').textContent = p.x; $('rn').textContent = p.n;
  $('rp').disabled = !i && f === ORDEM[0]; $('rq').textContent = i < l.length - 1 ? 'Próxima' : prox ? `Ir para ${SITUACOES[prox].nome.toLowerCase()}` : 'Ir para o jogo';
  S.sit = f; S.fase = !!p.fase; S.rap = false; carregar(p); topo('p-roteiro');
}
$('rp').onclick = () => { const ant = ORDEM[ORDEM.indexOf(RT.f) - 1]; if (RT.i) passo(RT.i - 1); else if (ant) passo(SITUACOES[ant].roteiro.length - 1, ant); if ($('rp').disabled) $('rq').focus(); };
$('rq').onclick = () => { const prox = ORDEM[ORDEM.indexOf(RT.f) + 1]; if (RT.i < SITUACOES[RT.f].roteiro.length - 1) passo(RT.i + 1); else if (prox) passo(0, prox); else { ir('jogo'); foco($('gt')); } };

/* ---------- Jogo de calcular: seis desafios; a resposta vai para o reator ---------- */
function desafio() {
  if (C.r >= DESAFIOS.length) { C.r = C.s = 0; C.rever = []; } const D = DESAFIOS[C.r++]; C.d = D.gera(Math.random); C.tent = 0; C.dica = C.fim = false; C.rever ||= [];
  $('gr').textContent = `Desafio ${C.r} de ${DESAFIOS.length}`; $('gs').textContent = C.s; $('gt').textContent = D.nome; $('gx').textContent = D.texto(C.d);
  $('cd').innerHTML = D.dados(C.d).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); $('cu').textContent = D.un; $('cr').value = ''; $('cv').textContent = 'Pode escrever a conta: use * / ^ ( ) e exp( ).'; $('cv').style.color = '';
  $('cf').hidden = false; $('ch').hidden = false; $('cr').disabled = $('cc').disabled = false; for (const i of ['cq', 'cs', 'cm', 'cb']) $(i).hidden = true;
  carregar({ s: { w: 4 }, ini: 'quente', vel: 0.5 }); topo('p-jogo');
}
// com mouse e teclado, o cursor já vai para o campo; no celular isso abriria o teclado em cima da pergunta
const vaiCampo = () => { if (matchMedia('(pointer:fine)').matches) $('cr').focus({ preventScroll: true }); else foco($('gt')); };
const valorDigitado = () => calcular($('cr').value);
$('cr').oninput = () => { const v = valorDigitado(), t = $('cr').value.trim(); $('cv').style.color = ''; $('cv').textContent = !t ? 'Pode escrever a conta: use * / ^ ( ) e exp( ).' : Number.isNaN(v) ? 'Conta incompleta.' : /^[\d.,]+$/.test(t) ? '' : `= ${v !== 0 && (Math.abs(v) < 0.01 || Math.abs(v) >= 1e6) ? v.toExponential(2).replace('.', ',').replace('-', '−') : v.toLocaleString('pt-BR', { maximumFractionDigits: 3, useGrouping: false })}`; };
$('ch').onclick = () => { C.dica = true; $('ch').hidden = true; const F = FORMULAS[DESAFIOS[C.r - 1].f]; $('cq').hidden = false; $('cq').innerHTML = `<div class="conta"><div class="f">${F.simb}</div><dl>${F.onde.map((q) => `<dt>${ONDE[q][0]}</dt><dd>${ONDE[q][1]}</dd>`).join('')}</dl></div>`; vaiCampo(); };
$('cf').onsubmit = (e) => {
  e.preventDefault(); if (C.fim) return; const D = DESAFIOS[C.r - 1], v = valorDigitado(); if (Number.isNaN(v)) { $('cv').textContent = 'Escreva um número ou uma conta completa.'; $('cr').focus(); return; }
  const r = corrigir(D, C.d, v); $('cv').style.color = r.certo ? '' : 'var(--neg)'; if (r.certo) return fechar(VALE[C.tent] - (C.dica ? 20 : 0));
  if (++C.tent >= VALE.length) return fechar(0, r.msg); $('cv').textContent = `${r.msg} ${VALE.length - C.tent === 1 ? 'Última tentativa.' : 'Restam 2 tentativas.'}`; $('cr').select();
};
function fechar(p, msg) {
  p = Math.max(0, p); const D = DESAFIOS[C.r - 1], d = C.d, ult = C.r === DESAFIOS.length; C.fim = true; C.s += p; if (p < 60) C.rever.push(D.nome.toLowerCase());
  $('gs').textContent = C.s; $('gt').textContent = p ? `Certo: +${p} pontos` : 'Veja como se faz'; $('cf').hidden = true; $('gx').textContent = D.texto(d) + (msg ? ` ${msg}` : '');
  $('cs').hidden = false; $('cs').innerHTML = `<div class="conta"><div class="f">${FORMULAS[D.f].simb}</div><div class="n">${D.solucao(d)}</div></div>`; $('cm').hidden = false; $('cb').hidden = p >= 100; $('cb').onclick = () => { ir('roteiro'); passo(D.parada, 'contas'); foco($('rt')); };
  $('gn').textContent = ult ? 'Jogar de novo' : 'Próximo desafio'; if (ult) $('gx').textContent += ` Fim: ${C.s} de ${DESAFIOS.length * 100}.${C.rever.length ? ` Vale rever: ${C.rever.join(', ')}.` : ' Todas as fórmulas na mão.'}`;
  carregar({ vel: 1, ...D.planta(d, D.resposta(d)) }); $('gn').focus({ preventScroll: true }); topo('p-jogo');
}
$('gm').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.dataset.v === G.modo) return; guardaJogo(); G.modo = b.dataset.v; abreJogo(); };
// cada modo guarda a sua planta: dá para trocar no meio e voltar
const jogos = {};
function guardaJogo() { const { tab, ...e } = S; jogos[G.modo] = { e: { ...e, pausa: operar() ? G.on : S.pausa }, t: ['gr', 'gt', 'gx', 'gs', 'gn'].map((i) => $(i).textContent), h: ['cf', 'cs', 'cm', 'cb'].map((i) => $(i).hidden) }; }
function abreJogo() {
  const j = jogos[G.modo]; guarda.ch = ''; vapor = 0; k = 0; $('av').hidden = true; if (!j) return G.modo === 'calc' ? desafio() : preparar();
  Object.assign(S, j.e); ['gr', 'gt', 'gx', 'gs', 'gn'].forEach((i, n) => ($(i).textContent = j.t[n])); ['cf', 'cs', 'cm', 'cb'].forEach((i, n) => ($(i).hidden = j.h[n])); mostrar(); topo('p-jogo');
}

/* ---------- Jogo de operar: cinco turnos cuidando da água ---------- */
function preparar() {
  if (G.r >= TURNOS.length) G.r = G.s = 0; const g = TURNOS[G.r++]; G.t = new Turno(G.r - 1); G.on = false; S.x = G.t.planta; S.fase = S.pausa = false; guarda.ch = ''; vapor = 0; k = 0; clearTimeout(tAviso); $('av').hidden = true;
  $('gr').textContent = `Turno ${G.r} de ${TURNOS.length}: ${g.nome}`; $('gt').textContent = G.r === 1 ? 'Produza o máximo sem passar de 82 °C' : g.nome;
  $('gx').textContent = (G.r === 1 ? 'Você só controla a água da camisa. ' : '') + g.dica; $('gn').textContent = 'Começar o turno'; mostrar(); topo('p-jogo');
}
function fimTurno() {
  G.on = false; const p = G.t.pontos, x = S.x, ult = G.r === TURNOS.length; G.s += p;
  $('gt').textContent = x.rompeu ? `+${p} pontos: o disco abriu no minuto ${fmt(x.t, 0)}` : `+${p} pontos`;
  $('gx').textContent = (x.rompeu ? 'O turno acaba quando o disco abre. Abra a água antes de a temperatura embalar: depois ela não dá conta.' : x.pico > REA.limite ? `O pico foi de ${fmt(x.pico, 0)} °C. O que saiu acima de 82 °C foi descartado.` : p >= 95 ? 'Turno de mestre: quente o bastante e sempre dentro do limite.' : x.X < 0.35 ? 'O reator apagou: água demais. Depois de frio, ele não acende sozinho.' : `Dentro do limite, mas dava para trabalhar mais quente. A 78 °C, τk = ${nf(tau(x.p) * kT(78 + ZERO))} e a conversão chega a ${nf(convReg(x.p, 78 + ZERO) * 100, 0)}%.`) + (ult ? ` Fim: ${G.s} de ${TURNOS.length * 100}.` : '');
  $('gn').textContent = ult ? 'Jogar de novo' : 'Próximo turno'; G.t.acabou = true; mostrar(); $('gs').textContent = G.s; $('gn').focus({ preventScroll: true }); topo('p-jogo');
}
$('gn').onclick = () => { if (calculo()) { desafio(); vaiCampo(); return; } if (G.t.acabou) { preparar(); return; } G.on = true; S.pausa = false; mostrar(); $('iw').focus({ preventScroll: true }); veAgua(); };
// em tela pequena, o controle da água precisa estar à vista enquanto o turno corre
function veAgua() {
  const a = document.querySelector('aside'), c = $('stage'), s = $('p-agua').getBoundingClientRect(), sobra = s.bottom - a.getBoundingClientRect().bottom;
  if (getComputedStyle(a).overflowY === 'visible') { if (s.bottom > innerHeight) scrollTo(0, s.top + scrollY - c.offsetHeight - 14); } else if (sobra > 0) a.scrollTop += Math.min(sobra + 14, s.top - a.getBoundingClientRect().top - 8);
}

/* ---------- Controles ---------- */
const guardado = {};
function ir(t) {
  if (t === S.tab) return; if (S.tab === 'jogo') guardaJogo(); const { tab, ...e } = S; guardado[tab] = { ...e }; const g = guardado[t]; S.tab = t; $('av').hidden = true; guarda.ch = ''; k = 0;
  if (t === 'jogo') abreJogo(); else if (g) { Object.assign(S, g); mostrar(); if (t === 'roteiro') topo('p-roteiro'); } else passo(RT.i);
}
const abas = [...document.querySelectorAll('[role=tab]')];
abas.forEach((b, i) => { const t = b.id.slice(2); b.setAttribute('aria-controls', t === 'bancada' ? 'p-agua' : 'p-' + t); b.onclick = () => ir(t); b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const x = abas[(i + d + abas.length) % abas.length]; x.focus(); x.click(); } }; });
$('sits').innerHTML = ORDEM.map((v) => `<button data-v="${v}">${SITUACOES[v].nome}</button>`).join('');
// na bancada cada situação abre no ponto mais marcante do seu roteiro
const ABRE = { contas: 5, partida: 2, estados: 1, agua: 0, oscila: 0, controle: 1 };
$('fs').innerHTML = Object.entries(FORMULAS).map(([v, f]) => `<button data-v="${v}">${f.nome}</button>`).join(''); $('fs').onclick = (e) => { const b = e.target.closest('button'); if (b) { S.ficha = b.dataset.v; mostrar(); } };
$('sits').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (S.tab === 'roteiro') return passo(0, b.dataset.v); S.sit = b.dataset.v; S.fase = false; carregar(SITUACOES[S.sit].roteiro[ABRE[S.sit]]); };
for (const [i, c] of [['iq', 'q'], ['iC0', 'C0'], ['iT0', 'T0']]) $(i).oninput = (e) => { S.x.p[c] = +e.target.value; mostrar(); };
$('iw').oninput = (e) => { S.x.p.w = +e.target.value; vivo(); }; $('isp').oninput = (e) => { S.x.ctrl = +e.target.value; mostrar(); };
$('bomba').onclick = () => { S.x.bomba = S.x.bomba === 0 ? PI.max : 0; mostrar(); };
$('auto').onclick = () => { const x = S.x; if (x.ctrl === null) x.ligar(Math.round(lim(x.Tc, 25, 80) * 2) / 2); else x.ctrl = null; mostrar(); };
for (const [i, d] of [['mais', 10], ['menos', -10]]) $(i).onclick = () => { const x = S.x; x.T = lim(x.Tc + d, 5, REA.disco - 0.1) + ZERO; x.pico = Math.max(x.pico, x.Tc); x.hist.push([x.t, x.Tc, x.X]); mostrar(); };
$('pausa').onclick = () => { S.pausa = !S.pausa; k = 0; mostrar(); }; $('rapido').onclick = () => { S.rap = !S.rap; mostrar(); }; $('reini').onclick = () => carregar(S.carga);
$('vista').onclick = (e) => { const b = e.target.closest('button'); if (b) { S.fase = !!+b.dataset.v; mostrar(); } };
cv.addEventListener('pointerdown', (e) => { try { cv.setPointerCapture(e.pointerId); } catch {} drag = [e.clientX, e.clientY]; alvoR = null; });
const inclina = (v) => lim(v, -0.1, 0.75);
cv.addEventListener('pointermove', (e) => { if (!drag) return; const s = Math.min(cv.clientWidth, cv.clientHeight); yaw -= (e.clientX - drag[0]) / s * 2.4; pitch = inclina(pitch + (e.clientY - drag[1]) / s * 1.6); drag = [e.clientX, e.clientY]; k = 0; });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { drag = null; k = 0; });
cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key]; if (!d) return; e.preventDefault(); alvoR = null; yaw += d[0]; pitch = inclina(pitch + d[1]); k = 0; etiquetas(); });

/* ---------- Início ---------- */
$('regua').style.background = `linear-gradient(90deg,${Array.from({ length: 13 }, (_, i) => css(cor(15 + 7.5 * i))).join(',')})`; $('regua').lastElementChild.style.left = `${(REA.limite - 15) / 90 * 100}%`;
carregar(SITUACOES.partida.roteiro[0]);
const mq = matchMedia('(prefers-color-scheme:dark)'), tema = () => { dark = +mq.matches; k = 0; }; mq.addEventListener('change', tema); tema();
const ro = new ResizeObserver(() => { k = 0; vivo(); etiquetas(); }); ro.observe($('stage')); ro.observe($('calor'));
document.fonts?.ready.then(etiquetas);
function aviso(txt) { let p = $('fail'); if (!p) { p = document.createElement('p'); p.id = 'fail'; p.className = 'note'; $('stage').append(p); } p.textContent = txt; p.hidden = !txt; }
function ligar() {
  try {
    if (!gl) throw Error('WebGL 2'); flo = !!gl.getExtension('EXT_color_buffer_float'); lin = !!gl.getExtension('OES_texture_float_linear');
    D = prog(QUAD, SHADERS.tela); P = prog(QUAD, SHADERS.cena); ta = []; W = H = k = 0; aviso('');
  } catch (e) { console.error(e); P = null; aviso('O 3D precisa de WebGL 2. Ative a aceleração por hardware no navegador. Os gráficos e os números continuam funcionando.'); }
}
ligar();
cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); P = null; aviso('A placa de vídeo reiniciou. Voltando…'); });
cv.addEventListener('webglcontextrestored', ligar);
requestAnimationFrame(tick);
self.__lab = { S, G, C, RT, desafio, ir, passo, carregar, preparar, mostrar, get k() { return k; }, get rs() { return rs; }, avancar(m) { (operar() ? G.t : S.x).passo(m); mostrar(); }, olhar(a, b) { yaw = a; pitch = b; k = 0; etiquetas(); } };
}
