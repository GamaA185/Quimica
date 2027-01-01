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
| Testes automáticos no GitHub | Já existem: 74 testes. Só rodam na `main` e em pull request |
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

## Etapa 0 — Rede de segurança (feita)

- [x] Testes em todo push, em qualquer branch.
- [x] `testes/telas.py`: abre as cinco páginas em quatro ou cinco tamanhos, percorre todos os roteiros, joga uma rodada e procura erro de JavaScript, `NaN`, rolagem lateral, fórmula cortada, contraste fraco e alvo de toque pequeno. Também testa sem WebGL 2 e com a placa reiniciando.
- [x] Corrigidos os dois defeitos medidos: o "Azul" do reator e o link de volta.
- `testes/referencia.json` saiu do plano: os arquivos de cálculo não foram mexidos, e os 74 testes que já existiam cobrem o mesmo.

## Etapa 1 — Base comum (feita)

- [x] `comum/cena.js` (WebGL, nitidez, reinício da placa), `comum/tela.js` (abas, foco, avisos), `comum/conta.js` (fórmulas e calculadora), `comum/roteiro.js` (a aula) e `comum/base.css`.
- [x] Os quatro apps migrados; textos dos orbitais em `js/roteiros.js`.
- Ficou em cada app: giro da cena, porque cada um gira de um jeito.

**Publicação:** etapas 0, 1 e 3 foram para a `main` em 01/01/2027, com o sim do dono do projeto. As etapas 2, 4, 5 e 6 continuam abertas.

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

## Etapa 3 — Teoria e depois prática (feita)

Pedido de 28/12: uma aba que ensine as fórmulas e então deixe mexer nos controles. Ficou assim, no Roteiro dos quatro:

1. **Teoria:** texto e fórmula com os números da cena. Os controles ficam travados.
2. **Praticar:** um objetivo ("leve φ a 1,00 mexendo só no raio"), os controles liberados e a conta mudando junto. O site percebe quando o objetivo foi atingido, mostra a conta e explica o resultado. "Ver a conta" ajuda antes, e "Pular" segue sem fazer.

- [x] 69 paradas, todas com fórmula: titulação 18, pastilha 10, orbitais 15, reator 26. Dessas, 57 têm prática.
- [x] `testes/praticas.test.js`: nenhuma prática começa resolvida, toda solução cabe nos controles (as do reator são simuladas) e as fórmulas batem com o cálculo.
- Os desafios de digitar a resposta continuam só no reator. Nos outros, a prática cumpre esse papel; levar o jogo de cálculo a eles fica para depois, se fizer falta.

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
