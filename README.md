# Quimica

Coisas de Engenharia Química

**Abrir o site:** https://gamaa185.github.io/Quimica/

[![Orbital 4f do hidrogênio em 3D](apps/orbitais/capa.jpg)](https://gamaa185.github.io/Quimica/apps/orbitais/)

## Laboratórios

| Laboratório | O que dá para fazer | Feito com |
| :-- | :-- | :-- |
| [Orbitais do hidrogênio](https://gamaa185.github.io/Quimica/apps/orbitais/) ([código](apps/orbitais/)) | Girar, cortar e comparar 55 orbitais calculados pela solução exata de Schrödinger; aproximar dois átomos e ver a ligação se formar (σ, σ*, π, π*); roteiro guiado e jogo | WebGL 2, GLSL, JavaScript |
| [Titulação](https://gamaa185.github.io/Quimica/apps/titulacao/) ([código](apps/titulacao/)) | Titular seis amostras com seis indicadores, com pH exato pelo balanço de cargas; roteiro guiado e jogo de achar a concentração | WebGL 2, GLSL, JavaScript |
| [Pastilha de catalisador](https://gamaa185.github.io/Quimica/apps/pastilha/) ([código](apps/pastilha/)) | Ver até onde o reagente chega em esfera, cilindro e lâmina: módulo de Thiele, efetividade, casca de ovo e moléculas ao acaso; roteiro guiado e jogo | WebGL 2, GLSL, JavaScript |
| [Reator que dispara](https://gamaa185.github.io/Quimica/apps/reator/) ([código](apps/reator/)) | Aprender as contas do CSTR e operar em tempo real um tanque agitado que solta calor: fórmulas passo a passo, partida, três estados, falta de água, oscilação e controle automático; roteiro guiado e jogo | WebGL 2, GLSL, JavaScript |

## Estrutura

```
index.html        página inicial
apps/<nome>/      um laboratório por pasta, com README e testes próprios
comum/            o que todos usam: cena 3D, abas, fórmulas, roteiro e folha de estilo
testes/           práticas dos roteiros (Node) e telas (navegador)
```

Não há etapa de build. Para ver no computador, rode `python -m http.server` nesta pasta e abra http://localhost:8000. Para testar os cálculos, com Node 20 ou mais novo:

```bash
node --test testes/praticas.test.js apps/orbitais/testes/fisica.test.js apps/orbitais/testes/ligacao.test.js apps/titulacao/testes/quimica.test.js apps/pastilha/testes/difusao.test.js apps/reator/testes/reator.test.js apps/reator/testes/formulas.test.js
```

## Licença

[MIT](LICENSE)
