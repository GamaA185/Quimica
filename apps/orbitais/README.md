# Orbitais do hidrogênio

Laboratório 3D dos orbitais do átomo de hidrogênio, de n = 1 a 5 (55 orbitais), calculados pela solução exata da equação de Schrödinger. Roda no navegador, sem instalação e sem engine: a placa de vídeo avalia a função de onda em cada pixel.

**Abrir:** https://gamaa185.github.io/Quimica/apps/orbitais/

## O que tem

- **Explorar:** superfície de 10 a 95% de probabilidade, nuvem de |ψ|² e medições ponto a ponto; corte, nós, escala fixa e foto em 4K.
- **Ligação:** dois prótons e um elétron (H₂⁺). Aproxime os átomos e veja os orbitais se somarem (ligante) ou se cancelarem (antiligante), com 1s, 2p de frente (σ) e 2p de lado (π); no 1s, solte os átomos e veja onde param.
- **Roteiro:** 15 paradas: seis no átomo, de "o elétron não orbita" até por que o tamanho cresce com n², e nove na ligação.
- **Jogo:** adivinhar o orbital com o menor número de medições; as duas últimas das sete rodadas são de ligação.

## Como funciona

Em unidades atômicas, com o núcleo fixo e sem spin:

$$\psi_{nlm}(r,\theta,\varphi) = R_{nl}(r)\,Y_{lm}(\theta,\varphi), \qquad E_n = -\frac{1}{2n^2}$$

R usa os polinômios de Laguerre associados, e Y são os harmônicos esféricos reais. A superfície é o conjunto de pontos em que |ψ|² vale o corte que guarda a probabilidade escolhida.

### A ligação

$$\psi_\pm = \frac{\varphi_A \pm \varphi_B}{\sqrt{2(1 \pm S)}}, \qquad \Delta E_\pm(R) = \frac{1}{R} - \frac{J \pm K}{1 \pm S}$$

S = ∫φ_A φ_B, J = ∫φ_A²/r_B e K = ∫φ_A φ_B/r_B, integradas em coordenadas elípticas. ΔE é medida em relação aos átomos separados.

Limites do modelo:

- Só um elétron e só dois orbitais. No 1s, o mínimo fica em 2,49 a₀ e 1,76 eV; o cálculo exato do H₂⁺ dá 2,00 a₀ e 2,79 eV.
- Nos pares 2p o site mostra a sobreposição, não a energia. O 2p puro se mistura com 1s e 2s: esta soma simples poria o mínimo do par σ em 4,5 a₀, e o cálculo exato dá 8,8 a₀.
- "Soltar os átomos" é um movimento amortecido na curva de energia, não a vibração real da molécula.

| Arquivo | Conteúdo |
| :-- | :-- |
| `js/fisica.js` | função de onda, níveis de probabilidade e sorteio de posições |
| `js/ligacao.js` | combinação de dois orbitais: integrais, energia, níveis e sorteio |
| `js/shaders.js` | traçado de raios em GLSL (WebGL 2) |
| `js/app.js` | cena, controles, roteiro e jogo |
| `testes/` | conferência contra os valores exatos |

## Rodar e testar

Abra `index.html` no navegador. Para os testes, com Node 20 ou mais novo, nesta pasta:

```bash
node --test testes/fisica.test.js testes/ligacao.test.js
```

Os testes conferem, nos 55 orbitais, normalização, raio médio, número de nós radiais, raio mais provável (quando l = n − 1) e a probabilidade guardada pelas superfícies de 50% e 90%. Na ligação, conferem S, J e K contra as fórmulas fechadas, o mínimo de energia, a norma, o plano nodal e os números citados no roteiro.

Precisa de um navegador com WebGL 2 e aceleração por hardware ligada.
