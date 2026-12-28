# Pastilha de catalisador

Uma pastilha porosa cortada em 3D, com a cor mostrando até onde o reagente chega antes de reagir. Roda no navegador, sem instalação.

**Abrir:** https://gamaa185.github.io/Quimica/apps/pastilha/

## O que tem

- **Bancada:** esfera, cilindro e lâmina; tamanho, velocidade da reação, difusão e espessura da casca com metal. Mostra o perfil de concentração, o módulo de Thiele (φ) e o fator de efetividade (η).
- **Moléculas:** passeio ao acaso com o mesmo φ. Reagente em azul, produto em vermelho, numa fatia junto ao corte.
- **Roteiro:** dez paradas, com um roteiro para cada forma. Cada parada tem duas partes: a teoria mostra a fórmula com os números da cena, e a prática libera os controles com um objetivo.
- **Jogo:** achar a casca mais fina que mantém a produção pedida.

## Como funciona

Difusão com reação de 1ª ordem, em regime permanente:

$$\frac{D_e}{r^s}\frac{d}{dr}\left(r^s\frac{dC}{dr}\right) = k\,C, \qquad \varphi = L\sqrt{\frac{k}{D_e}}, \qquad L = \frac{\text{volume}}{\text{área externa}}$$

com s = 2 na esfera, 1 no cilindro e 0 na lâmina. O perfil sai de volumes finitos, com células mais finas perto da superfície, o que permite pôr metal só numa casca.

Alguns livros usam φ = R·√(k/Dₑ) para a esfera. Esse valor é três vezes o daqui.

**Simplificações:** temperatura uniforme, reação de 1ª ordem irreversível, sem resistência no filme de gás ao redor da pastilha, cilindro longo e lâmina larga (só conta a difusão numa direção), Dₑ igual na casca e no miolo.

| Arquivo | Conteúdo |
| :-- | :-- |
| `js/difusao.js` | perfil, efetividade, casca mínima e moléculas |
| `js/formulas.js` | fórmulas com os números do momento |
| `js/roteiros.js` | textos e práticas das paradas, com os números que os testes conferem |
| `js/shaders.js` | pastilha, corte e luz em GLSL (WebGL 2) |
| `js/app.js` | cena, controles, gráficos, roteiro e jogo |
| `testes/difusao.test.js` | conferência contra as fórmulas exatas |

## Testar

Com Node 20 ou mais novo, nesta pasta:

```bash
node --test testes/difusao.test.js
```
