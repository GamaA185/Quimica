# Orbitais do hidrogênio

Laboratório 3D dos orbitais do átomo de hidrogênio, de n = 1 a 5 (55 orbitais), calculados pela solução exata da equação de Schrödinger. Roda no navegador, sem instalação e sem engine: a placa de vídeo avalia a função de onda em cada pixel.

**Abrir:** https://gamaa185.github.io/Quimica/apps/orbitais/

## O que tem

- **Explorar:** superfície de 10 a 95% de probabilidade, nuvem de |ψ|² e medições ponto a ponto; corte, nós, escala fixa e foto em 4K.
- **Ligação:** dois prótons e um elétron (H₂⁺). Aproxime os átomos e veja os orbitais se somarem (ligante) ou se cancelarem (antiligante), com 1s, 2p de frente (σ) e 2p de lado (π); no 1s, solte os átomos e veja a molécula vibrar.
- **Roteiro:** 15 paradas: seis no átomo, de "o elétron não orbita" até por que o tamanho cresce com n², e nove na ligação. Cada parada tem duas partes: a teoria mostra a fórmula com os números da cena, e a prática libera os controles com um objetivo.
- **Jogo:** adivinhar o orbital com o menor número de medições; as duas últimas das sete rodadas são de ligação.

## Como funciona

Em unidades atômicas, com o núcleo fixo e sem spin:

$$\psi_{nlm}(r,\theta,\varphi) = R_{nl}(r)\,Y_{lm}(\theta,\varphi), \qquad E_n = -\frac{1}{2n^2}$$

R usa os polinômios de Laguerre associados, e Y são os harmônicos esféricos reais. A superfície é o conjunto de pontos em que |ψ|² vale o corte que guarda a probabilidade escolhida.

### A ligação

No par 1s, cada onda se deforma quando o outro próton chega (forma de Guillemin–Zener):

$$\psi_\pm = c\,(\varphi_A \pm \varphi_B), \qquad \varphi_A = e^{-p\,r_A - q\,r_B}, \qquad \varphi_B = e^{-p\,r_B - q\,r_A}$$

p e q minimizam a energia em cada distância R. Com os prótons longe, p → 1 e q → 0, e sobra o 1s do hidrogênio.

| H₂⁺ | Site | Exato |
| :-- | :-- | :-- |
| Distância de equilíbrio | 2,00 a₀ | 2,00 a₀ |
| Energia para separar | 2,79 eV | 2,79 eV |
| Período da vibração pequena | 14,4 fs | 14,4 fs (medido, cerca de 2.320 cm⁻¹) |

"Soltar os átomos" move os prótons com a massa real na curva de energia, em câmera lenta (1 s = 6 fs). Sem perder energia eles vibram para sempre; "Tirar energia" liga um freio.

Limites do modelo:

- Um elétron só. No H₂, com dois, a ligação é mais curta (1,40 a₀) e mais forte (4,75 eV).
- O antiligante 1s fica a até 0,05 eV do exato a partir de 2 a₀; mais perto que isso, o erro cresce (0,7 eV em 0,8 a₀).
- Os prótons são pontos clássicos, e o elétron acompanha na hora (Born–Oppenheimer). O freio é um truque: na natureza a energia costuma sair numa colisão.
- Nos pares 2p é a soma de dois 2p puros. O site mostra a sobreposição S, não a energia: o 2p se mistura com 1s e 2s, e esta soma poria o mínimo do par σ em 4,5 a₀, contra 8,8 a₀ no cálculo exato.
- A superfície guarda 50% da chance e não é a borda da nuvem; o véu mostra parte do resto.

| Arquivo | Conteúdo |
| :-- | :-- |
| `js/fisica.js` | função de onda, níveis de probabilidade e sorteio de posições |
| `js/ligacao.js` | combinação de dois orbitais: integrais, energia, níveis e sorteio |
| `js/shaders.js` | traçado de raios em GLSL (WebGL 2) |
| `js/formulas.js`, `js/roteiros.js` | fórmulas com os números do momento, textos e práticas |
| `js/app.js` | cena, controles, roteiro e jogo |
| `testes/` | conferência contra os valores exatos |

## Rodar e testar

Abra `index.html` no navegador. Para os testes, com Node 20 ou mais novo, nesta pasta:

```bash
node --test testes/fisica.test.js testes/ligacao.test.js
```

Os testes conferem, nos 55 orbitais, normalização, raio médio, número de nós radiais, raio mais provável (quando l = n − 1) e a probabilidade guardada pelas superfícies de 50% e 90%. Na ligação, conferem a energia contra a solução exata do H₂⁺ e por Monte Carlo, o período da vibração, a sobreposição 2p contra as fórmulas fechadas, a norma, o plano nodal e os números citados no roteiro.

Precisa de um navegador com WebGL 2 e aceleração por hardware ligada.
