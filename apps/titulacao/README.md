# Titulação

Bancada 3D de titulação ácido-base. Abra a torneira, veja o indicador virar e a curva de pH aparecer. Roda no navegador, sem instalação.

**Abrir:** https://gamaa185.github.io/Quimica/apps/titulacao/

## O que tem

- **Bancada:** seis amostras (HCl, ácidos acético, fosfórico e cítrico, amônia e carbonato de sódio), seis indicadores, gotas de 0,05 mL ou jato, curva prevista, derivada e as espécies presentes no frasco.
- **Roteiro:** três paradas para cada amostra, da conta de mols do HCl até os dois degraus do carbonato. Cada parada tem duas partes: a teoria mostra a fórmula com os números da cena, e a prática libera os controles com um objetivo.
- **Jogo:** a concentração é desconhecida e o pH fica escondido. Escolha o indicador, titule, leia o menisco e faça a conta.

## Como funciona

O pH sai do balanço de cargas. Para o ácido fosfórico com NaOH:

$$[\mathrm{Na^+}]+[\mathrm{H^+}]=[\mathrm{OH^-}]+[\mathrm{H_2PO_4^-}]+2[\mathrm{HPO_4^{2-}}]+3[\mathrm{PO_4^{3-}}]$$

O saldo de cargas só diminui quando o pH sobe, então há uma única raiz, achada por bissecção. A cor do líquido vem da fração de cada forma do indicador e da lei de Beer-Lambert ao longo do caminho da luz.

**Simplificações:** 25 °C, atividades iguais às concentrações, volumes aditivos, sem perda de CO₂ e sem o consumo de base pelo próprio indicador. Toda amostra recebe 25 mL de água. As cores são aproximadas; as faixas de viragem são valores usuais de tabela.

| Arquivo | Conteúdo |
| :-- | :-- |
| `js/quimica.js` | constantes, balanço de cargas, equivalências e indicadores |
| `js/shaders.js` | vidro, líquido e luz em GLSL (WebGL 2) |
| `js/formulas.js` | fórmulas com os números do momento |
| `js/roteiros.js` | textos e práticas das 18 paradas, com os números que os testes conferem |
| `js/app.js` | bureta, gráfico, roteiro e jogo |
| `testes/quimica.test.js` | conferência contra valores conhecidos e contra a equação inversa V(pH) |

## Testar

Com Node 20 ou mais novo, nesta pasta:

```bash
node --test testes/quimica.test.js
```
