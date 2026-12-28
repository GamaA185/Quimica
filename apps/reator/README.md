# Reator que dispara

Um tanque agitado contínuo (CSTR) com reação que solta calor, em 3D e em tempo real. Roda no navegador, sem instalação.

**Abrir:** https://gamaa185.github.io/Quimica/apps/reator/

## O que tem

- **Bancada:** água da camisa, vazão, concentração e temperatura da entrada; cortar a água, ligar o controle automático e dar um tranco de 10 °C. Mostra o calor gerado e o retirado, a temperatura no tempo e o ciclo temperatura contra conversão.
- **A conta agora:** 12 fórmulas do CSTR com os números do momento: tempo no tanque, velocidade, conversão, calor gerado e retirado, camisa, balanço, temperatura sem água, estabilidade, oscilação e controlador.
- **Situações:** as contas, partida, três estados, falta de água, oscilação e automático.
- **Roteiro:** 26 paradas. As oito primeiras montam as fórmulas uma a uma; as outras 18 usam essas fórmulas em cada situação. Em 15 delas, depois da teoria os controles são liberados com um objetivo.
- **Jogo, Calcular:** seis desafios com números sorteados. O campo aceita contas (`1,2/8*60`, `exp(-9064/343)`), explica os erros mais comuns e manda a resposta para o reator.
- **Jogo, Operar:** cinco turnos controlando só a água. Conta o que sai abaixo de 82 °C.

## Como funciona

A reação é óxido de propileno + água → propilenoglicol, de 1ª ordem no óxido:

$$\frac{dC}{dt} = \frac{C_0 - C}{\tau} - kC, \qquad \frac{dT}{dt} = \frac{T_0 - T}{\tau} + \frac{(-\Delta H)}{\rho c_p}\,kC - \frac{K(w)}{\rho c_p V}\,(T - T_a), \qquad k = k_0\,e^{-E/RT}$$

A conversão mostrada é a fração do óxido que está saindo como glicol. Ela não dá salto quando você muda a concentração da entrada.

A água da camisa esquenta no caminho, então K(w) = w·c·(1 − e^(−UA/(w·c))): com muita água, quem limita é a parede.

Nos encontros das curvas de calor, a linearização diz se o reator para ali sozinho (círculo cheio) ou não (vazado). O controlador é um PI que mexe na vazão de água.

| Dado | Valor | Origem |
| :-- | :-- | :-- |
| k₀, E | 16,96·10¹² h⁻¹, 75,4 kJ/mol | exemplo de Fogler, *Elements of Chemical Reaction Engineering* |
| ΔH, ρc_p | −84,7 kJ/mol, 3,57 MJ/(m³·K) | mesmo exemplo, a partir das vazões e calores específicos |
| Limite de 82 °C | 355 K (180 °F) | exemplo da partida do mesmo CSTR, no mesmo livro |
| V, UA, disco de ruptura | 1,2 m³, 8 kW/K, 100 °C | escolhidos para este site |

**Simplificações:** mistura perfeita, volume constante, calor de reação e propriedades constantes, sem calor acumulado na camisa e no aço, sem evaporação. O livro evita passar de 82 °C por causa de reações paralelas e de dano ao equipamento; acima disso o modelo perde precisão. A cor do líquido é um código de temperatura: a mistura de verdade é transparente. Não serve para projeto nem para operar um reator real.

| Arquivo | Conteúdo |
| :-- | :-- |
| `js/reator.js` | balanços, regimes, estabilidade, controlador e turnos do jogo |
| `js/formulas.js` | fórmulas com os números do momento, calculadora do campo e desafios |
| `js/roteiros.js` | textos e práticas das paradas, com os números que os testes conferem |
| `js/shaders.js` | vidro, líquido, bolhas, vapor e luz em GLSL (WebGL 2) |
| `js/app.js` | cena, controles, gráficos, roteiro e jogo |
| `testes/` | balanços, estabilidade, números dos roteiros, turnos, fórmulas e 300 sorteios de cada desafio |

## Testar

Com Node 20 ou mais novo, nesta pasta:

```bash
node --test testes/reator.test.js testes/formulas.test.js
```
