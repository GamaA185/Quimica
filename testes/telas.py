"""Abre as cinco páginas num navegador de verdade e procura defeitos que o Node não vê.
   python3 testes/telas.py [app]   (precisa de: pip install playwright; playwright install chromium)
   Falha se houver erro de JavaScript, NaN na tela, rolagem lateral, texto fraco, alvo de toque pequeno,
   botão sem nome, roteiro que não chega ao fim, prática sem controle à vista ou jogo que não responde."""
import http.server, functools, pathlib, sys, threading
from playwright.sync_api import sync_playwright
RAIZ = pathlib.Path(__file__).resolve().parent.parent
class Mudo(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Mudo, directory=str(RAIZ))); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/'; falhas = []
def nota(onde, o): falhas.append(f'{onde}: {o}'); print('FALHA', falhas[-1], flush=True)
OLHA = r'''()=>{const lum=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]},rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number);
const fundo=e=>{while(e){const c=rgb(getComputedStyle(e).backgroundColor);if(c.length>2&&(c.length<4||c[3]>.95))return c.slice(0,3);e=e.parentElement}return[255,255,255]},vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.visibility!='hidden'};
const ruim=[],ja=new Set(),w=document.createTreeWalker(document.body,4);while(w.nextNode()){const t=w.currentNode.data.trim(),e=w.currentNode.parentElement;if(!t||e.closest('script,style'))continue;if(vis(e)&&/NaN|undefined|Infinity/.test(t))ruim.push('texto: '+t);if(ja.has(e)||!vis(e)||e.closest('svg,button:disabled,[inert]'))continue;ja.add(e);const s=getComputedStyle(e),a=lum(rgb(s.color).slice(0,3)),b=lum(fundo(e)),r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(r<(parseFloat(s.fontSize)>=24?3:4.5))ruim.push(`contraste ${r.toFixed(1)}: ${t.slice(0,30)}`)}
document.querySelectorAll('button,a,input').forEach(e=>{if(!vis(e))return;const r=e.getBoundingClientRect();if(Math.min(r.width,r.height)<24)ruim.push(`alvo pequeno: ${e.id||e.textContent.trim()} ${r.width|0}x${r.height|0}`);if(!(e.textContent.trim()||e.getAttribute('aria-label')||e.labels?.length))ruim.push('sem nome: '+e.id)});
document.querySelectorAll('.conta').forEach(e=>{if(vis(e)&&e.scrollWidth>e.clientWidth+1)ruim.push(`fórmula cortada em ${e.scrollWidth-e.clientWidth}px: `+e.firstChild.textContent)});if(document.documentElement.scrollWidth>innerWidth)ruim.push('rolagem lateral');return ruim}'''
SEM3D = "HTMLCanvasElement.prototype.getContext=(o=>function(t,...a){return t==='webgl2'?null:o.call(this,t,...a)})(HTMLCanvasElement.prototype.getContext)"
JOGO = {
  'pastilha': "gok.click();[gt.textContent.includes('pontos'),gn.hidden]", 'orbitais': "document.querySelector('#go button').click();[/pontos/.test(gt.textContent),gn.hidden]",
  'titulacao': "document.getElementById('gc').value='0,1000';gf.requestSubmit();[gt.textContent.includes('pontos'),gn.hidden]",
  'reator': "{const d=__lab.C.d;cr.value=String(DESAFIOS[0].resposta(d)).replace('.',',')};cf.requestSubmit();[gt.textContent.startsWith('Certo'),gn.hidden]"}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
    def abre(app, l, a, antes=None):
        g = b.new_page(viewport={'width': l, 'height': a}); onde = f'{app or "início"} {l}x{a}'; g.on('pageerror', lambda e: nota(onde, f'JavaScript: {e}')); g.on('console', lambda m: m.type == 'error' and 'ERR_' not in m.text and 'WebGL 2' not in m.text and 'Failed to load' not in m.text and nota(onde, m.text[:200]))
        g.route('**/*', lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort()); antes and g.add_init_script(antes)
        g.goto(URL + (f'apps/{app}/' if app else ''), wait_until='load'); g.wait_for_timeout(500); return g, onde
    def olha(g, onde):
        for r in g.evaluate(OLHA): nota(onde, r)
    apps = sys.argv[1:] or ['', *JOGO]
    for app in apps:
        for l, a in [(320, 640), (390, 844), (768, 1024), (1280, 800)] + ([(844, 390)] if app else []):
            g, onde = abre(app, l, a, None if l == 390 else SEM3D); olha(g, onde)  # sem placa de vídeo o 3D é lento: ele roda num tamanho só
            if app:
                g.evaluate("document.querySelector('#t-roteiro').click()"); n = feitas = 0
                while n < 90:
                    n += 1; g.wait_for_timeout(60); r = g.evaluate("[rq.textContent,rc.textContent,document.querySelector('.app').dataset.fase,rf.textContent.length]")
                    if r[3] < 10: nota(onde, f'{r[1]}: sem fórmula')
                    if l in (390, 1280) or n < 4: olha(g, f'{onde}, {r[1]}, {r[2]}')
                    if r[2] == 'pratica':
                        feitas += 1
                        c = g.evaluate("(()=>{const v=[...document.querySelectorAll('.mexe input,.mexe button,.torneira input,.shelf button')].filter(e=>e.offsetWidth&&!e.closest('[inert]')&&!e.disabled);return v.length})()")
                        if not c: nota(onde, f'{r[1]}: prática sem controle')
                    q = g.evaluate("(()=>{const r=rq.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1})()")
                    if not q: nota(onde, f'{r[1]}: botão de seguir fora da tela')
                    g.evaluate('rq.click()')
                    if g.evaluate("document.querySelector('.app').dataset.tab") == 'jogo': break
                else: nota(onde, 'o roteiro não chega ao jogo')
                g.wait_for_timeout(300); olha(g, f'{onde}, jogo'); j = g.evaluate(JOGO[app])
                if j != [True, False]: nota(onde, f'jogo: {j}')
                g.wait_for_timeout(200); olha(g, f'{onde}, jogo fechado'); print(f'{onde}: {n} telas de roteiro, {feitas} práticas, jogo ok', flush=True)
            g.close()
        if not app: continue
        # sem WebGL 2 os números e o roteiro continuam; com a placa reiniciando, a rodada do jogo também
        g, onde = abre(app, 1000, 700, SEM3D); onde += ' sem WebGL'
        g.evaluate("document.querySelector('#t-roteiro').click();rq.click()"); g.wait_for_timeout(300)
        if not g.evaluate("!fail.hidden&&rf.textContent.length>10&&ra.textContent.length>3"): nota(onde, 'roteiro parou')
        g.close(); g, onde = abre(app, 1000, 700); onde += ' com a placa reiniciando'; g.evaluate("document.querySelector('#t-jogo').click()"); g.wait_for_timeout(300)
        ant = g.evaluate("[gr.textContent,gs.textContent]"); g.evaluate("self._x=document.getElementById('gl').getContext('webgl2').getExtension('WEBGL_lose_context');_x.loseContext()"); g.wait_for_timeout(300); caiu = g.evaluate('!fail.hidden'); g.evaluate('_x.restoreContext()'); g.wait_for_timeout(1200)
        if not caiu or not g.evaluate('fail.hidden') or g.evaluate("[gr.textContent,gs.textContent]") != ant: nota(onde, 'a rodada não voltou')
        g.close()
    # aberto como arquivo, sem servidor: a página inicial leva a cada laboratório e volta
    for app in JOGO if not sys.argv[1:] or sys.argv[1:] == [''] else []:
        g = b.new_page(); g.add_init_script(SEM3D); g.goto((RAIZ / 'index.html').as_uri(), wait_until='domcontentloaded'); g.click(f'a.abrir[href*="{app}"]'); g.wait_for_timeout(1200)
        if not g.evaluate("!!self.__lab&&getComputedStyle(document.querySelector('.app')).display!=='block'"): nota(f'{app} como arquivo', 'não abriu')
        g.click('header h1 a'); g.wait_for_timeout(400)
        if g.title() != 'Química': nota(f'{app} como arquivo', 'não voltou ao início')
        g.close()
    b.close()
print(f'{len(falhas)} falhas'); sys.exit(bool(falhas))
