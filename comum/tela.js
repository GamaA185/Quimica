/* ---------- Tela: abas, foco, avisos e números, iguais em todos os laboratórios ---------- */
const $ = (i) => document.getElementById(i);
const parado = matchMedia('(prefers-reduced-motion:reduce)').matches; // quem pediu menos movimento
const numero = (x, d) => x.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
const foco = (e) => { e.tabIndex = -1; e.focus({ preventScroll: true }); };
// ao trocar de parada, o título precisa estar à vista
function topo(id) {
  const a = document.querySelector('aside'), c = $('stage');
  if (getComputedStyle(a).overflowY === 'visible') scrollTo(0, $(id).getBoundingClientRect().top + scrollY - c.offsetHeight - 14); // em pé: logo abaixo da cena presa
  else { a.scrollTop = 0; if (document.documentElement.scrollHeight > innerHeight + 4) scrollTo(0, c.offsetTop); }
}
function aviso(txt) { let p = $('fail'); if (!p) { p = document.createElement('p'); p.id = 'fail'; p.className = 'note'; $('stage').append(p); } p.textContent = txt; p.hidden = !txt; }
// abas com clique e setas; o id do botão é "t-" + nome e o do painel, "p-" + nome
function abas(ir) {
  const l = [...document.querySelectorAll('[role=tab]')];
  l.forEach((b, i) => { const t = b.id.slice(2); if ($('p-' + t)) b.setAttribute('aria-controls', 'p-' + t); b.onclick = () => ir(t); b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const x = l[(i + d + l.length) % l.length]; x.focus(); x.click(); } }; });
}
