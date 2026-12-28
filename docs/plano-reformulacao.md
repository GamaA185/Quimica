# Plano da reformulação

> Para quem for executar com agentes: use `superpowers:executing-plans` ou `superpowers:subagent-driven-development`. Os passos usam caixas `- [ ]`.

**Objetivo:** deixar os quatro laboratórios com a mesma base de código, o modelo aberto na própria página e o mesmo padrão de ensino, antes de criar o quinto.

**Arquitetura:** o site continua sem build. O que hoje está copiado nos quatro apps vai para `comum/`. Cada app fica com o cálculo, a cena e os textos dele. Uma ficha "Modelo" por app alimenta a página e os testes.

**Tecnologias:** HTML, CSS, JavaScript, WebGL 2 (GLSL), `node --test`; Playwright em Python só nos testes.

**Origem:** documento "Plano de evolução e revisão técnica — Química" (28/12/2026), conferido contra o código em `7c7be94`.

## O que o documento pede e o código já tem

O documento avisa que não abriu as pastas dos apps. Conferido:

| Pedido | Situação |
| :-- | :-- |
| Testes automáticos no GitHub | Já existem: 48 blocos de teste. Só rodam na `main` e em pull request |
| Cálculo separado da interface e do desenho | Já é assim: nenhum arquivo de cálculo toca a página |
| Aviso sem WebGL 2, perda de contexto, movimento reduzido | Já existem nos quatro |
| Titulação: ácido fraco, polipróticos, derivada, espécies, amostra desconhecida | Já existem |
| Pastilha: perfil, φ, η, três formas, difusão, moléculas | Já existem |
| Reator: balanços, geração e retirada, estabilidade, controle, vazão, C₀ e T₀ | Já existem |
| Orbitais: nós, distribuição radial, distância entre os átomos | Já existem |
| Hipóteses e limites declarados | Só no README. **Na página, falta** |
| Referências bibliográficas | **Faltam** em três apps; no reator, só o livro, sem edição nem página |
| Mesmo padrão de ensino nos quatro | **Falta**: só o reator ensina as fórmulas e explica o erro |
| Base comum de código | **Falta**: preparar o WebGL, regular a nitidez, avisar e trocar de aba são quase iguais nos quatro |
| Testes de tela no repositório | **Faltam**: existem, mas fora dele |

## O que fica diferente do documento

1. **Sem filtros na página inicial.** Com quatro ou cinco cartões, filtro atrapalha. Entra o assunto em cada cartão.
2. **Sem "dificuldade" e "tempo estimado".** Ninguém mediu. No lugar, fatos: número de paradas e desafios.
3. **As abas continuam Bancada, Roteiro e Jogo.** São as mesmas três ideias (experimentar, aprender, desafiar-se) com nomes de laboratório. O que muda é o conteúdo.
4. **`comum/` em vez de `assets/` + `shared/` + `docs/fundamentos/`.** Uma pasta com três arquivos resolve o que se repete hoje.
5. **Pastilha: nada de "taxa local contra concentração local".** Na 1ª ordem com metal uniforme, r = k·C, e as duas curvas têm a mesma forma. Só vale mostrar na casca.
6. **Depois da reforma vem a destilação**, como já combinado. O trocador de calor fica em seguida.

## Regras para todas as etapas

- A `main` continua no ar e só muda com o seu sim. Conserto urgente entra na `main` e depois é trazido para cá.
- Sem build e sem módulos ES: os apps abrem com dois cliques no `index.html`, e módulos não funcionam assim.
- Caminhos relativos (`../../comum/…`), porque o site mora em `/Quimica/`.
- Visual mantido: fundo claro, títulos em serifa, ícone de cobre.
- Mudança de base não muda número nenhum: os testes de cálculo passam sem ser editados.
- Node 20 ou mais novo. Funciona de 320 px de largura para cima.
- Português; equação antes dos números; todo número dos textos conferido por teste.

## Onde é mais provável quebrar

- Celular com o teclado aberto no meio de um desafio: o campo e a pergunta precisam ficar visíveis. (Etapas 1 e 3)
- Placa de vídeo reinicia no meio do jogo: a rodada e a pontuação continuam. (Etapa 1)
- Página aberta por `file://` ou com o arquivo comum ainda antigo no cache: não pode ficar em branco. (Etapa 1)
- Resposta digitada com vírgula, ponto, espaço ou unidade: `12,5`, `12.5` e `12,5 min` valem o mesmo. (Etapa 3)
- Trocar de aba com uma curva guardada para comparar: ela some ou continua certa, nunca fica com os ajustes de outro caso. (Etapa 4)

---

## Etapa 0 — Rede de segurança

Nada visível muda. Sem isto, mexer nos quatro ao mesmo tempo é no escuro.

**Arquivos:** criar `testes/telas.py`, `testes/referencia.json`, `testes/README.md`; mudar `.github/workflows/testes.yml`.

- [ ] Rodar os testes em todo push: trocar `branches: [main]` por `branches: ['**']`.
- [ ] `testes/telas.py`: abre as cinco páginas em 320, 390, 768 e 1280 px e falha se houver erro de JavaScript, `NaN` ou `undefined` na tela, rolagem lateral, botão sem nome, contraste abaixo de 4,5 ou alvo de toque menor que 24 px. Percorre todo roteiro do começo ao fim e joga uma rodada de cada jogo.
- [ ] Dois casos forçados em cada app: sem WebGL 2 e com perda de contexto. Números e gráficos continuam.
- [ ] `testes/referencia.json`: 10 casos por app com entrada e resultado do cálculo; `testes/referencia.test.js` compara com tolerância relativa de 1e-9.
- [ ] Pôr os dois no GitHub Actions.

**Pronto quando:** tudo passa no código atual, exceto dois defeitos já medidos, corrigidos aqui: o rótulo "Azul" do reator (contraste 4,0) e o link de volta "Química" (21 px de altura).

## Etapa 1 — Base comum

**Arquivos:** criar `comum/base.css`, `comum/cena.js`, `comum/tela.js`; mudar `index.html`, `css/estilo.css` e `js/app.js` dos quatro.

**Interfaces:**

```js
// comum/cena.js — tudo que hoje se repete para falar com a placa de vídeo
criarCena(canvas, { shaders, aoVoltar, aoFalhar }) // → { gl, ok, prog(vert, frag) → {p, u}, tex(w, h) }
criarNitidez({ inicio, minimo: 0.28, teto: 0.95 }) // → { valor, medir(ms) }
girar(canvas, { aoGirar(dx, dy), tecla: 0.15 })    // arrastar e setas
// comum/tela.js — abas, foco e números
abas(lista, aoTrocar); topo(id); foco(el); aviso(texto); fmt(x, casas)
```

- [ ] Testar `criarNitidez` em Node: quadros de 50 ms baixam o valor; de 16 ms sobem até o teto; três quedas sem ganho devolvem o valor inicial e travam.
- [ ] `comum/base.css`: cores, letras, botões, abas, painéis, foco e movimento reduzido. No CSS de cada app sobra só o que é dele.
- [ ] Migrar um app por vez, com um commit cada: pastilha (o mais simples), titulação, reator, orbitais (o mais diferente).
- [ ] Testar a perda de contexto no meio de uma rodada: pontuação igual antes e depois.
- [ ] Separar `apps/orbitais/js/app.js` (50 kB): textos para `js/roteiros.js`, como nos outros.

**Pronto quando:** `referencia.test.js` passa sem mudança, as telas batem com as de antes a olho e nenhuma função de `comum/` tem cópia em `apps/`.

## Etapa 2 — Modelo aberto

Cada laboratório ganha o botão "Modelo", que abre: equações, símbolos com unidade, hipóteses, o que o modelo não representa, método numérico, com o que foi conferido e referências.

**Arquivos:** criar `apps/<nome>/js/modelo.js` e `testes/modelo.test.js`; os READMEs passam a apontar para a página.

```js
const MODELO = { equacoes: [{ html, nome }], simbolos: [{ s, nome, un, valor }],
  hipoteses: [], limites: [], metodo: '', conferido: [], fontes: [{ autor, titulo, ano, onde, url, usado }] };
```

- [ ] `modelo.test.js`: todo símbolo tem unidade; todo `valor` é igual à constante usada no cálculo; toda constante tem uma fonte ou diz "escolhido para este site".
- [ ] Conferir cada constante na fonte antes de citar: pKa e faixas dos indicadores (titulação), k₀, E, ΔH e ρc_p (reator), energia e período do H₂⁺ (orbitais).
- [ ] Avisos onde o aluno olha: φ com L = volume/área e a diferença para φ com R (pastilha); "aproximação, não solução exata" nos pares 2p (orbitais); equivalência ≠ ponto final (titulação); "não serve para projeto" (reator).

**Pronto quando:** dá para responder "de onde saiu este número?" sem sair da página.

## Etapa 3 — Ensinar as fórmulas nos quatro

O reator vira o padrão: a parada monta a fórmula com os números da tela, o jogo pede a conta, a resposta vai para a cena e o erro típico é explicado.

| App | Paradas hoje | Fórmulas que o roteiro passa a montar | Desafios novos |
| :-- | :-- | :-- | :-- |
| Titulação | 18 | n = C·V; pH = pKa + log([A⁻]/[HA]); pH na equivalência | concentração, pH no meio do caminho, escolha do indicador pelo cálculo |
| Pastilha | 10 | L = V/A; φ = L√(k/Dₑ); η nas três formas; η ≈ 1/φ | φ pelo tamanho, η, tamanho máximo para η = 0,9 |
| Orbitais | 15 | nós = n − 1; Eₙ = −13,6/n²; raio mais provável; S e distância da ligação | contar nós, energia do salto, raio de onde a chance é máxima |
| Reator | 26 | pronto | pronto |

- [ ] Levar `calcular(txt)` e `corrigir` de `apps/reator/js/formulas.js` para `comum/conta.js`, com teste para `12,5`, `12.5`, `12,5 min` e `3,5*(80-20)`.
- [ ] Criar `js/formulas.js` em cada app. Cada desafio tem dados, resposta, erros típicos com explicação, solução e a parada onde rever.
- [ ] Em pelo menos três paradas por app, perguntar antes de mostrar: "o que vai acontecer com η?". O aluno escolhe, vê e lê o porquê.
- [ ] 300 sorteios por desafio nos testes: resposta finita, dentro da faixa e aceita pela correção; erro típico nunca aceito como certo.
- [ ] Os jogos atuais continuam como segundo modo.

**Pronto quando:** toda parada mostra a conta e todo desafio errado explica o erro.

## Etapa 4 — O que falta em cada laboratório

- [ ] **Todos:** "Guardar para comparar". A curva atual fica em cinza atrás da próxima, com os ajustes dela escritos.
- [ ] **Orbitais:** comparar a distribuição radial de dois orbitais (2s e 2p, por exemplo) no mesmo gráfico.
- [ ] **Titulação:** erro do ponto final em mL e em %; segunda derivada ao lado da primeira.
- [ ] **Pastilha:** temperatura, com k = k₀·e^(−E/RT), mostrando a energia de ativação aparente cair para perto da metade com difusão lenta.
- [ ] **Reator:** UA e volume ajustáveis; mesma perturbação com e sem controle automático.

**Pronto quando:** cada item tem teste contra uma conta independente e uma parada no roteiro.

## Etapa 5 — Página inicial

- [ ] Em cada cartão: assunto, a pergunta que o laboratório responde e "26 paradas · 6 desafios", número conferido por teste contra os roteiros.
- [ ] "Como usar", em três frases: Bancada, Roteiro e Jogo.
- [ ] Nada de "em breve".

## Etapa 6 — Aparelhos de verdade e publicação

- [ ] Zoom de 200%, só teclado, leitor de tela nos resultados.
- [ ] Você abre em um computador com placa de vídeo e em um celular; o que travar volta para a Etapa 1.
- [ ] Revisão final do código inteiro por alguém que não o escreveu.
- [ ] Pull request para a `main`. Publica com o seu sim.

## Depois

Coluna de destilação, já sobre a base nova. Em seguida, trocador de calor.

## Pronto, para qualquer laboratório

Objetivo, equações com unidades, hipóteses, limites e referências na página; casos de referência e casos extremos nos testes; de 320 px para cima e só com teclado; toda parada com a conta; todo desafio explicando o erro.
