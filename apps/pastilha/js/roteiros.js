/* ---------- Roteiros: um por forma ----------
   confere: valores citados no texto; os testes recalculam todos.
   phi, eta, centro (C no centro / Cs), metal (fração do volume com metal), mantem (produção em relação à pastilha cheia) */
const ROTEIROS = {
  esfera: [
    { t: 'O reagente entra pelos poros', x: 'A pastilha é uma esponja de cerâmica com grãos de metal. A reação acontece no metal, então o reagente precisa entrar. Nesta, de 0,5 mm de raio, ele chega ao centro com 68% da concentração de fora, e a pastilha rende 87% do que poderia.', n: 'Esse rendimento é o fator de efetividade, η. Os pontos escuros são o metal; o azul é o reagente.', s: { R: 0.5, k: 10, De: 1e-6 }, confere: { phi: 0.53, eta: 0.865, centro: 0.679 } },
    { t: 'O miolo para de trabalhar', x: 'Mesmo catalisador, agora com 3 mm de raio. O reagente reage antes de chegar ao meio: no centro sobra 0,1%. O η cai para 28%, e quase todo o metal do miolo está lá à toa.', n: 'Mude para Moléculas: as azuis são reagente, as vermelhas já viraram produto.', s: { R: 3, k: 10, De: 1e-6 }, confere: { phi: 3.16, eta: 0.283, centro: 0.0014 } },
    { t: 'Moer ajuda, mas tem preço', x: 'Com metade do raio, o η sobe de 28% para 50%: a mesma massa de catalisador produz 76% a mais. O preço é que grãos menores apertam a passagem do gás no leito e aumentam a perda de pressão.', n: 'Por isso não se usa pó em reator de leito fixo. Diminua o raio e veja o η caminhar para 100%.', s: { R: 1.5, k: 10, De: 1e-6 }, confere: { phi: 1.58, eta: 0.499 } },
    { t: 'Casca de ovo', x: 'Se o miolo não trabalha, para que gastar metal nele? Volte aos 3 mm e ponha metal só nos 20% de fora. São 49% do metal, e a produção continua em 96% da pastilha cheia.', n: 'É um projeto usado com metais nobres, como a platina. Afine a casca e veja quando a produção começa a cair.', s: { R: 3, k: 10, De: 1e-6, casca: 0.2 }, confere: { metal: 0.488, mantem: 0.962 } },
  ],
  cilindro: [
    { t: 'O extrudado', x: 'Pastilhas em cilindro são baratas: a massa sai por um furo, como macarrão. Com os mesmos 3 mm de raio da esfera, o η é menor, 20% contra 28%. Sobra mais volume para cada pedaço de superfície.', n: 'O cálculo vale para um cilindro longo, em que as pontas quase não contam.', s: { R: 3, k: 10, De: 1e-6 }, confere: { phi: 4.74, eta: 0.199 } },
    { t: 'O tamanho que importa', x: 'O que decide não é o raio, e sim L = volume ÷ área externa. Na esfera é R/3; no cilindro, R/2. Este cilindro de 2 mm e a esfera de 3 mm têm o mesmo L, 1 mm: o η é 29% em um e 28% no outro.', n: 'Troque para a esfera na barra de baixo, ponha 3 mm de raio e compare os números.', s: { R: 2, k: 10, De: 1e-6 }, confere: { phi: 3.16, eta: 0.29 } },
    { t: 'Casca no cilindro', x: 'A ideia da casca vale aqui também. Com metal nos 30% de fora, usa-se 51% do metal e mantém-se 96% da produção.', n: 'Em cada forma, a mesma espessura gasta uma fração diferente do metal, porque a casca de fora ocupa volumes diferentes.', s: { R: 2, k: 10, De: 1e-6, casca: 0.3 }, confere: { metal: 0.51, mantem: 0.961 } },
  ],
  lamina: [
    { t: 'Fina o bastante', x: 'Uma camada de catalisador sobre uma parede, como no conversor catalítico dos carros, tem centésimos de milímetro. Aqui são 0,05 mm: mesmo com uma reação dez vezes mais rápida que a das outras paradas, o η é 92%.', n: 'A lâmina recebe reagente pelas duas faces. Uma camada presa à parede equivale a metade dela.', s: { R: 0.05, k: 100, De: 1e-6 }, confere: { phi: 0.5, eta: 0.924 } },
    { t: 'Três formas, uma curva', x: 'Com L de 1 mm, a lâmina tem φ = 3,16, igual à esfera de 3 mm e ao cilindro de 2 mm. Os η são 32%, 28% e 29%. Quando se usa o L certo, as três curvas quase se juntam: a diferença nunca passa de 14%.', n: 'Olhe o gráfico de η: a linha forte é a lâmina; as finas são as outras.', s: { R: 1, k: 10, De: 1e-6 }, confere: { phi: 3.16, eta: 0.315 } },
    { t: 'Quatro vezes mais rápida, só o dobro', x: 'Com k = 25 s⁻¹ o η é 20%. Com k = 100, ele cai para 10%. A reação ficou quatro vezes mais rápida e a produção só dobrou, porque a zona que trabalha encolheu pela metade.', n: 'Quando a difusão manda, a produção cresce com a raiz de k. Mova o k entre 25 e 100 e acompanhe o η.', s: { R: 1, k: 100, De: 1e-6 }, confere: { phi: 10, eta: 0.1 } },
  ],
};
if (typeof module !== 'undefined') module.exports = { ROTEIROS };
