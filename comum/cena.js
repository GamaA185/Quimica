/* ---------- Cena 3D: o que os laboratórios repetiam para falar com a placa de vídeo ----------
   criarCena(canvas, { montar, perdeu, nome }) devolve:
   gl; prog(vert, frag) → {p, u}; tex(l, a, tipo) → {t, b, w, h, free} (tipo 1: 8 bits; 2: sem 32 bits);
   flo e lin: o que a placa aceita; rs: nitidez em movimento; medir(ms): ajusta rs; ligar(): chama montar().
   Sem WebGL 2, ou se a placa reiniciar, chama perdeu(): números e gráficos continuam. */
const QUAD = '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}';

/* Nitidez em movimento: mede de 20 em 20 quadros. Baixa se estiver lento, sobe até o teto que já deu certo.
   Se baixar três vezes não acelera, quem limita é o navegador (economia de energia): devolve a nitidez. */
function criarNitidez(rs = 0.7, teto = 0.95) {
  const Q = { rs, teto, n: 0, s: 0, antes: 0, inicio: 0, inutil: 0, fixo: false };
  Q.medir = (ms) => {
    if (Q.fixo || ms > 700) return; Q.s += ms; if (++Q.n < 20) return; const m = Q.s / Q.n; Q.n = Q.s = 0;
    if (m > 30) {
      if (Q.rs < 0.285) return; // já no mínimo: a placa é que é lenta
      Q.inutil = Q.antes && m > Q.antes * 0.92 ? Q.inutil + 1 : 0; if (!Q.antes) Q.inicio = Q.rs;
      if (Q.inutil >= 3) { Q.rs = Q.inicio; Q.fixo = true; return; }
      Q.teto = Q.rs; Q.antes = m; Q.rs = Math.max(0.28, Q.rs * 0.8);
    } else { Q.antes = 0; if (m < 21 && Q.rs * 1.1 < Q.teto) Q.rs *= 1.1; }
  };
  return Q;
}

function criarCena(cv, { montar, perdeu, antialias = true, rs, teto }) {
  const gl = cv.getContext('webgl2', { antialias, alpha: false, powerPreference: 'high-performance' }), c = Object.assign(criarNitidez(rs, teto), { gl, flo: false, lin: false });
  c.prog = (v, f) => {
    const p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; });
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(hs.map((h) => gl.getShaderInfoLog(h)).join('\n') + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u };
  };
  c.tex = (w, h, tipo) => {
    const t = gl.createTexture(), oito = !c.flo || tipo === 1, cheio = c.lin && tipo !== 2; gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, oito ? gl.RGBA8 : cheio ? gl.RGBA32F : gl.RGBA16F, w, h, 0, gl.RGBA, oito ? gl.UNSIGNED_BYTE : cheio ? gl.FLOAT : gl.HALF_FLOAT, null);
    for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR);
    for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE);
    const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, b, w, h, free() { gl.deleteTexture(t); gl.deleteFramebuffer(b); } };
  };
  c.ligar = () => {
    try { if (!gl) throw Error('WebGL 2'); c.flo = !!gl.getExtension('EXT_color_buffer_float'); c.lin = !!gl.getExtension('OES_texture_float_linear'); montar(); aviso(''); }
    catch (e) { console.error(e); perdeu(); aviso('O 3D precisa de WebGL 2. Ative a aceleração por hardware no navegador. Os gráficos e os números continuam funcionando.'); }
  };
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perdeu(); aviso('A placa de vídeo reiniciou. Voltando…'); });
  cv.addEventListener('webglcontextrestored', c.ligar);
  return c;
}
if (typeof module !== 'undefined') module.exports = { criarNitidez };
