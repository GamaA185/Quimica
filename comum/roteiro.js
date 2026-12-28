/* ---------- Roteiro: cada parada ensina a fórmula e depois libera os controles para praticar ----------
   grupos: [{ id, nome, paradas }]. Uma parada tem
     t, x, n: título, texto e nota; f: fórmulas mostradas com os números do momento (conta.js);
     s: como a cena abre; p: a prática (sem p, a parada é livre: texto e controles juntos).
   p = { q: o objetivo; s: ajustes que valem só na prática; v(x): a leitura que importa; ok(x): chegou?;
         k: como se faz a conta; d: o que aprender com o resultado; r: uma solução, usada só pelos testes }.
   carregar(parada, grupo) prepara a cena; estado() devolve o x entregue às fórmulas e à prática.
   O app chama vivo() sempre que algo muda na tela. */
function criarRoteiro({ grupos, carregar, estado, fim, trava = [] }) {
  const app = document.querySelector('.app'), R = { f: grupos[0].id, i: 0, fase: 'livre', feita: false }, G = (f) => grupos.findIndex((g) => g.id === f);
  $('p-roteiro').innerHTML = `<span class="note" id="rc"></span><h3 id="rt"></h3><p id="rx"></p><div id="rf" class="contas"></div>
    <div id="rv" class="vez" hidden><div class="cab"><b>Sua vez</b><button id="rj">Ver a conta</button><button id="rr">Recomeçar</button></div><p id="ro"></p><p id="ra"></p><p id="rd" aria-live="polite"></p><p class="note" id="rk" hidden></p></div>
    <p class="note" id="rn"></p><div class="nav"><button id="rp">Anterior</button><button id="rq" class="main">Próxima</button></div>`;
  const grupo = () => grupos[G(R.f)], parada = () => grupo().paradas[R.i]; let espera = 0;
  const seguinte = () => (R.i < grupo().paradas.length - 1 ? [R.i + 1, R.f] : grupos[G(R.f) + 1] ? [0, grupos[G(R.f) + 1].id] : null);
  const anterior = () => (R.i ? [R.i - 1, R.f] : G(R.f) ? [grupos[G(R.f) - 1].paradas.length - 1, grupos[G(R.f) - 1].id] : null);
  function pintar() {
    const g = grupo(), p = parada(), pr = R.fase === 'pratica', s = seguinte(); app.dataset.fase = R.fase; trava.forEach((i) => ($(i).inert = app.dataset.tab === 'roteiro' && R.fase === 'teoria'));
    $('rc').textContent = `${g.nome}: parada ${R.i + 1} de ${g.paradas.length}`; $('rt').textContent = p.t; $('rx').textContent = p.x; $('rn').textContent = p.n; $('rn').hidden = R.fase === 'teoria';
    $('rv').hidden = !pr; $('rv').classList.toggle('ok', R.feita); if (pr) { $('ro').textContent = p.p.q; $('rk').innerHTML = p.p.k; $('rd').textContent = R.feita ? `Conseguiu. ${p.p.d}` : ''; }
    $('rp').disabled = !pr && !anterior(); $('rp').textContent = pr ? 'Rever a teoria' : 'Anterior';
    $('rq').textContent = R.fase === 'teoria' ? 'Praticar' : pr && !R.feita ? 'Pular' : !s ? 'Ir para o jogo' : s[1] === R.f ? 'Próxima' : `Ir para ${grupos[G(s[1])].curto || grupos[G(s[1])].nome}`; $('rq').classList.toggle('main', !pr || R.feita);
  }
  function abrir(i, f = R.f, fase) {
    clearTimeout(espera); espera = 0; const p = grupos[G(f)].paradas[i]; Object.assign(R, { f, i, fase: fase || (p.p ? 'teoria' : 'livre'), feita: false }); $('rk').hidden = true; $('rj').hidden = false;
    app.dataset.fase = R.fase; carregar(R.fase === 'pratica' ? { ...p, ...p.p.abre, s: { ...p.s, ...p.p.s } } : p, f); pintar(); vivo(); topo('rc');
  }
  function vivo() {
    if (app.dataset.tab !== 'roteiro') return; const p = parada(), x = estado(); $('rf').hidden = !p.f; if (p.f) contas($('rf'), p.f, x);
    if (R.fase !== 'pratica') return; const v = p.p.v(x); if ($('ra').textContent !== v) $('ra').textContent = v;
    // só vale se o objetivo continuar valendo meio segundo depois: passar pelo ponto não conta
    if (!R.feita && !espera && p.p.ok(x)) espera = setTimeout(() => { espera = 0; if (app.dataset.tab === 'roteiro' && R.fase === 'pratica' && p === parada() && p.p.ok(estado())) { R.feita = true; $('rk').hidden = false; $('rj').hidden = true; pintar(); } }, 500);
  }
  $('rj').onclick = () => { $('rk').hidden = false; $('rj').hidden = true; };
  $('rr').onclick = () => abrir(R.i, R.f, 'pratica');
  $('rp').onclick = () => { if (R.fase === 'pratica') return abrir(R.i); const a = anterior(); if (a) abrir(...a); if ($('rp').disabled) $('rq').focus(); };
  $('rq').onclick = () => { if (R.fase === 'teoria') { abrir(R.i, R.f, 'pratica'); foco($('rt')); return; } const s = seguinte(); if (s) abrir(...s); else fim(); };
  return Object.assign(R, { abrir, vivo, pintar });
}
const perto = (a, b, tol) => Math.abs(a - b) <= tol;
if (typeof module !== 'undefined') module.exports = { perto };
