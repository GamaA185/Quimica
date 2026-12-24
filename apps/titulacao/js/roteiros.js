/* ---------- Roteiros: três paradas por amostra ----------
   Todas a 0,100 mol/L, com titulante 0,100 mol/L e 25 mL de água.
   confere: [volume em mL, pH] citados no texto; vira: [indicador, início, fim] em mL.
   Os testes recalculam esses números. */
const VOLUME = { hcl: 25, acetico: 25, fosforico: 10, citrico: 10, amonia: 25, carbonato: 10 };
const ROTEIROS = {
  hcl: [
    { t: 'Contar ácido com base', x: 'Cada mol de NaOH que pinga consome um mol de H⁺. Quando a conta fecha, o volume lido na bureta revela quanto ácido havia no frasco.', n: 'Abra a torneira devagar e pare quando o rosa ficar. Aqui a conta fecha em 25,00 mL.', s: { V: 0, ind: 'fenolftaleina' }, confere: [[25, 7]] },
    { t: 'Duas gotas viram tudo', x: 'Estamos em 24,95 mL, uma gota antes da equivalência, com pH perto de 4,2. Mais duas gotas e ele chega a 9,8. É esse salto que faz o indicador virar de repente.', n: 'Clique em “1 gota” duas vezes e olhe o frasco.', s: { V: 24.95, ind: 'fenolftaleina', teo: true }, confere: [[24.95, 4.18], [25.05, 9.82]] },
    { t: 'Quase todo indicador serve', x: 'O salto é tão alto que indicadores bem diferentes param quase no mesmo volume. O alaranjado de metila termina de virar em 24,97 mL e a fenolftaleína, em 25,08 mL.', n: 'A diferença é menor que meio por cento. Troque o indicador na barra de baixo e compare as faixas.', s: { V: 24.9, ind: 'alaranjado', teo: true }, vira: [['alaranjado', 24.41, 24.97], ['fenolftaleina', 25.0, 25.08]] },
  ],
  acetico: [
    { t: 'Metade do caminho dá o pKa', x: 'Com um ácido fraco, a subida é mansa: ácido e acetato convivem e formam um tampão. Na metade do volume, os dois estão em quantidades iguais e o pH se iguala ao pKa, 4,76.', n: 'Veja as duas barras em 50%. É assim que se mede um pKa no laboratório.', s: { V: 12.5, ind: 'fenolftaleina', teo: true }, confere: [[12.5, 4.76]] },
    { t: 'A equivalência não fica em pH 7', x: 'Em 25,00 mL todo o ácido virou acetato, que é uma base fraca. Por isso o pH na equivalência é 8,6, e não 7.', n: 'A fenolftaleína vira entre 24,99 e 25,07 mL: é a escolha certa aqui.', s: { V: 25, ind: 'fenolftaleina', teo: true }, confere: [[25, 8.64]], vira: [['fenolftaleina', 24.99, 25.07]] },
    { t: 'O indicador errado mente', x: 'Mesmo ácido, agora com alaranjado de metila. Ele termina de virar em pH 4,4, com só 7,6 mL dos 25 necessários: 30% do valor certo.', n: 'Escolha um indicador cuja faixa colorida cruze a parte vertical da curva.', s: { V: 7.6, ind: 'alaranjado', teo: true }, confere: [[7.6, 4.4]], vira: [['alaranjado', 0.14, 7.57]] },
  ],
  fosforico: [
    { t: 'Três prótons, dois saltos', x: 'O ácido fosfórico solta os prótons em etapas. O 1º e o 2º aparecem na curva, em 10 e 20 mL. O 3º é tão fraco (pKa 12,35) que some no meio da base.', n: 'A derivada mostra dois picos. O verde de bromocresol marca o 1º, em pH 4,7.', s: { V: 10, ind: 'verde', teo: true, der: true }, confere: [[10, 4.74]], vira: [['verde', 9.71, 10.15]] },
    { t: 'O tampão entre os saltos', x: 'Em 15 mL, metade do H₂PO₄⁻ virou HPO₄²⁻ e o pH é o 2º pKa: 7,2. É o tampão fosfato, muito usado em bioquímica por ficar perto do pH neutro.', n: 'Pingue algumas gotas: o pH quase não sai do lugar.', s: { V: 15, ind: 'azul', teo: true }, confere: [[15, 7.2]] },
    { t: 'A fenolftaleína se adianta', x: 'Na 2ª equivalência, em 20 mL, o pH é 9,6. A fenolftaleína começa a ficar rosa em 19,09 mL, 4,5% cedo demais. A timolftaleína só começa em 19,94 mL.', n: 'Troque para a timolftaleína e vá de gota em gota até o azul aparecer.', s: { V: 19.5, ind: 'fenolftaleina', teo: true }, confere: [[20, 9.6]], vira: [['fenolftaleina', 19.09, 20.08], ['timolftaleina', 19.94, 20.31]] },
  ],
  citrico: [
    { t: 'Três prótons, um salto só', x: 'O ácido cítrico também tem três prótons, mas os pKa são próximos: 3,13, 4,76 e 6,40. Antes de um acabar, o outro já começou a sair, e a curva sobe quase reta.', n: 'A derivada tem um pico só, em 30 mL. Compare com a do ácido fosfórico.', s: { V: 0, ind: 'fenolftaleina', teo: true, der: true }, confere: [[0, 2.37]] },
    { t: 'Uma equivalência que ninguém vê', x: 'Em 10 mL, um terço da base necessária, só 77% do ácido está como H₂Cit⁻. Uns 12% ainda têm os três prótons e outros 12% já perderam dois.', n: 'No fosfórico, no mesmo ponto, 99% está em uma forma só. É essa mistura que apaga o salto.', s: { V: 10, ind: 'nenhum', teo: true }, confere: [[10, 3.95]], especies: [10, [0.12, 0.77, 0.12, 0]] },
    { t: 'Divida por três', x: 'O salto que aparece conta os três prótons juntos. Em 30,00 mL o pH é 9,3, e a fenolftaleína vira entre 29,84 e 30,06 mL. Na conta, cada mol de ácido gasta 3 de NaOH.', n: 'É assim que se mede a acidez de um suco de limão. Pingue até o rosa ficar.', s: { V: 29.7, ind: 'fenolftaleina', teo: true }, confere: [[30, 9.29]], vira: [['fenolftaleina', 29.84, 30.06]] },
  ],
  amonia: [
    { t: 'Agora a curva desce', x: 'A amostra é uma base, então quem está na bureta é o HCl. O pH começa em 11 e cai conforme a amônia vira amônio: NH₃ + H⁺ → NH₄⁺.', n: 'Abra a torneira e veja a curva descer.', s: { V: 0, ind: 'vermelho' }, confere: [[0, 10.97]] },
    { t: 'Meio amônia, meio amônio', x: 'Em 12,5 mL as duas formas estão em quantidades iguais e o pH é o pKa do amônio, 9,25. É o tampão amoniacal, comum em titulações com EDTA.', n: 'Repare que o tampão também funciona de cima para baixo.', s: { V: 12.5, ind: 'vermelho', teo: true }, confere: [[12.5, 9.25]] },
    { t: 'O fim é ácido', x: 'Na equivalência só há amônio, um ácido fraco: pH 5,4. O vermelho de metila vira entre 24,98 e 25,03 mL. A fenolftaleína desbotaria aos poucos, de 3,7 a 23 mL, sem marcar nada.', n: 'Pingue até o amarelo virar vermelho.', s: { V: 24.9, ind: 'vermelho', teo: true }, confere: [[25, 5.36]], vira: [['vermelho', 24.98, 25.03], ['fenolftaleina', 3.72, 22.95]] },
  ],
  carbonato: [
    { t: 'Uma base, dois degraus', x: 'O carbonato recebe dois prótons, um de cada vez: CO₃²⁻ vira HCO₃⁻, que vira CO₂ dissolvido. Com HCl na bureta, a curva desce em dois degraus, em 10 e 20 mL.', n: 'O frasco já começa rosa, porque o pH inicial é 11,4.', s: { V: 0, ind: 'fenolftaleina', teo: true, der: true }, confere: [[0, 11.37]] },
    { t: '1º degrau: o rosa some', x: 'Em 10 mL quase tudo é bicarbonato e o pH é 8,3. O salto é pequeno, então a fenolftaleína desbota devagar, de 6,8 a 10,1 mL.', n: 'Pingue até o último traço de rosa sumir. É um ponto final difícil de enxergar, também no laboratório.', s: { V: 9.5, ind: 'fenolftaleina', teo: true }, confere: [[10, 8.34]], vira: [['fenolftaleina', 6.77, 10.06]] },
    { t: '2º degrau: outro indicador', x: 'Em 20 mL o pH é 4,0, e a fenolftaleína já não ajuda. O verde de bromocresol vai de azul a amarelo entre 19,0 e 20,1 mL. Na conta, cada mol de carbonato gasta 2 de HCl.', n: 'No laboratório, ferve-se a solução perto do fim para expulsar o CO₂ e deixar a viragem nítida. Este modelo não simula essa perda.', s: { V: 19.5, ind: 'verde', teo: true }, confere: [[20, 4.05]], vira: [['verde', 18.99, 20.06]] },
  ],
};
if (typeof module !== 'undefined') module.exports = { ROTEIROS, VOLUME };
