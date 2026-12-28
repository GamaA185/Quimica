/* ---------- Roteiros: três paradas por amostra ----------
   Todas a 0,100 mol/L, com titulante 0,100 mol/L e 25 mL de água.
   f e p: fórmulas da parada e prática (ver comum/roteiro.js).
   confere: [volume em mL, pH] citados no texto; vira: [indicador, início, fim] em mL.
   Os testes recalculam esses números. */
if (typeof module !== 'undefined') Object.assign(globalThis, require('../../../comum/roteiro.js'), require('./formulas.js'));
const lido = (x) => `${nf(x.V, 2)} mL, pH ${nf(x.pH, 2)}`, comErro = (x) => `${nf(x.V, 2)} mL, erro de ${nf(erro(x).p, 1)}%`;
const parou = (x, i, tol = 0.1) => x.V > 0 && perto(x.V, alvoV(x, i), tol), noPH = (x, pH, tol = 0.035) => perto(x.pH, pH, tol);
const VOLUME = { hcl: 25, acetico: 25, fosforico: 10, citrico: 10, amonia: 25, carbonato: 10 };
const ROTEIROS = {
  hcl: [
    { t: 'Contar ácido com base', x: 'Cada mol de NaOH que pinga consome um mol de H⁺. Quando a conta fecha, o volume lido na bureta revela quanto ácido havia no frasco.', n: 'Abra a torneira devagar e pare quando o rosa ficar. Aqui a conta fecha em 25,00 mL.', f: ['veq'], s: { V: 0, ind: 'fenolftaleina' }, confere: [[25, 7]],
      p: { s: { C: 0.12, Va: 20 }, q: 'Agora são 20 mL a 0,120 mol/L. Calcule o volume de equivalência e pare nele, com até 0,10 mL de erro.', v: lido, ok: (x) => parou(x, 0), r: { V: 24 },
        k: 'Veq = 0,120 · 20 ÷ 0,100 = 24,00 mL.', d: 'Você previu a leitura antes de abrir a torneira. No laboratório se faz ao contrário: lê-se o volume e calcula-se a concentração.' } },
    { t: 'Duas gotas viram tudo', x: 'Estamos em 24,95 mL, uma gota antes da equivalência, com pH perto de 4,2. Mais duas gotas e ele chega a 9,8. É esse salto que faz o indicador virar de repente.', n: 'Clique em “1 gota” duas vezes e olhe o frasco.', f: ['sobra'], s: { V: 24.95, ind: 'fenolftaleina', teo: true }, confere: [[24.95, 4.18], [25.05, 9.82]],
      p: { q: 'Passe da equivalência até o pH chegar a 11,00. Quantos mL a mais serão?', v: lido, ok: (x) => noPH(x, 11), r: { V: 25.75 },
        k: 'pH 11 pede 10⁻³ mol/L de OH⁻ livre. Em 75,8 mL são 0,0758 mmol, ou 0,76 mL de NaOH a 0,100 mol/L: pare em 25,76 mL.', d: 'Menos de 1 mL levou o pH de 4 a 11. Longe da equivalência, o mesmo volume quase não o mexe.' } },
    { t: 'Quase todo indicador serve', x: 'O salto é tão alto que indicadores bem diferentes param quase no mesmo volume. O alaranjado de metila termina de virar em 24,97 mL e a fenolftaleína, em 25,08 mL.', n: 'A diferença é menor que meio por cento. Troque o indicador na barra de baixo e compare as faixas.', f: ['erro'], s: { V: 24.9, ind: 'alaranjado', teo: true }, vira: [['alaranjado', 24.41, 24.97], ['fenolftaleina', 25.0, 25.08]],
      p: { q: 'Troque para a fenolftaleína e pare com o rosa já visível e erro menor que 0,5%.', v: comErro, ok: (x) => x.ind === 'fenolftaleina' && fracBasica(x.ind, x.pH) > 0.1 && Math.abs(erro(x).p) < 0.5, r: { ind: 'fenolftaleina', V: 25.05 },
        k: 'Erro de 0,5% em 25 mL são 0,125 mL: duas gotas. A cor aparece entre a 1ª e a 2ª gota depois de 25,00 mL.', d: 'Num ácido forte o salto é tão alto que a cor e a conta fecham quase juntas.' } },
  ],
  acetico: [
    { t: 'Metade do caminho dá o pKa', x: 'Com um ácido fraco, a subida é mansa: ácido e acetato convivem e formam um tampão. Na metade do volume, os dois estão em quantidades iguais e o pH se iguala ao pKa, 4,76.', n: 'Veja as duas barras em 50%. É assim que se mede um pKa no laboratório.', f: ['hh'], s: { V: 12.5, ind: 'fenolftaleina', teo: true }, confere: [[12.5, 4.76]],
      p: { s: { V: 5 }, q: 'Prepare um tampão de pH 5,06. Que razão entre acetato e ácido ele tem, e em que volume isso acontece?', v: lido, ok: (x) => noPH(x, 5.06), r: { V: 16.65 },
        k: '5,06 − 4,76 = 0,30, e 10^0,30 = 2: duas partes de acetato para uma de ácido. São 2/3 do caminho: 16,67 mL.', d: 'É a conta que se usa para preparar qualquer tampão.' } },
    { t: 'A equivalência não fica em pH 7', x: 'Em 25,00 mL todo o ácido virou acetato, que é uma base fraca. Por isso o pH na equivalência é 8,6, e não 7.', n: 'A fenolftaleína vira entre 24,99 e 25,07 mL: é a escolha certa aqui.', f: ['veq', 'peqa'], s: { V: 25, ind: 'fenolftaleina', teo: true }, confere: [[25, 8.64]], vira: [['fenolftaleina', 24.99, 25.07]],
      p: { s: { C: 0.05, V: 10 }, q: 'A amostra agora tem metade da concentração. Calcule onde ela fecha e com que pH, e pare lá.', v: lido, ok: (x) => parou(x, 0, 0.06), r: { V: 12.5 },
        k: 'Veq = 0,050 · 25 ÷ 0,100 = 12,50 mL. O acetato fica a 0,050 · 25 ÷ 62,5 = 0,020 mol/L, e pH = 7 + ½(4,76 − 1,70) = 8,53.', d: 'Mais diluído, o pH da equivalência cai um pouco, de 8,6 para 8,5, mas continua acima de 7.' } },
    { t: 'O indicador errado mente', x: 'Mesmo ácido, agora com alaranjado de metila. Ele termina de virar em pH 4,4, com só 7,6 mL dos 25 necessários: 30% do valor certo.', n: 'Escolha um indicador cuja faixa colorida cruze a parte vertical da curva.', f: ['erro', 'ca'], s: { V: 7.6, ind: 'alaranjado', teo: true }, confere: [[7.6, 4.4]], vira: [['alaranjado', 0.14, 7.57]],
      p: { s: { V: 24 }, q: 'Troque o indicador por um que mude de cor perto de pH 8,6 e pare com a cor mudando e erro menor que 0,5%.', v: comErro, ok: (x) => x.ind === 'fenolftaleina' && fracBasica(x.ind, x.pH) > 0.1 && Math.abs(erro(x).p) < 0.5, r: { ind: 'fenolftaleina', V: 25.05 },
        k: 'O meio da faixa precisa ficar perto do pH da equivalência, 8,6. A fenolftaleína vira de 8,2 a 10,0.', d: 'Com o alaranjado, você relataria 0,030 mol/L em vez de 0,100.' } },
  ],
  fosforico: [
    { t: 'Três prótons, dois saltos', x: 'O ácido fosfórico solta os prótons em etapas. O 1º e o 2º aparecem na curva, em 10 e 20 mL. O 3º é tão fraco (pKa 12,35) que some no meio da base.', n: 'A derivada mostra dois picos. O verde de bromocresol marca o 1º, em pH 4,7.', f: ['veq', 'meio'], s: { V: 10, ind: 'verde', teo: true, der: true }, confere: [[10, 4.74]], vira: [['verde', 9.71, 10.15]],
      p: { s: { Va: 15, V: 12, der: false }, q: 'Com 15 mL de amostra, em que volume fecha a 1ª equivalência? Pare nela.', v: lido, ok: (x) => parou(x, 0), r: { V: 15 },
        k: 'Veq = 1 · 0,100 · 15 ÷ 0,100 = 15,00 mL. A 2ª fica no dobro, 30,00 mL.', d: 'Cada próton gasta o mesmo volume. Por isso as equivalências ficam igualmente espaçadas.' } },
    { t: 'O tampão entre os saltos', x: 'Em 15 mL, metade do H₂PO₄⁻ virou HPO₄²⁻ e o pH é o 2º pKa: 7,2. É o tampão fosfato, muito usado em bioquímica por ficar perto do pH neutro.', n: 'Pingue algumas gotas: o pH quase não sai do lugar.', f: ['hh'], s: { V: 15, ind: 'azul', teo: true }, confere: [[15, 7.2]],
      p: { s: { V: 12 }, q: 'Prepare um tampão fosfato de pH 7,50.', v: lido, ok: (x) => noPH(x, 7.5), r: { V: 16.65 },
        k: '7,50 − 7,20 = 0,30, e 10^0,30 = 2. São 2/3 do caminho entre 10 e 20 mL: 16,67 mL.', d: 'O 1º próton já foi todo. Só o par H₂PO₄⁻ e HPO₄²⁻ trabalha aqui.' } },
    { t: 'A fenolftaleína se adianta', x: 'Na 2ª equivalência, em 20 mL, o pH é 9,6. A fenolftaleína começa a ficar rosa em 19,09 mL, 4,5% cedo demais. A timolftaleína só começa em 19,94 mL.', n: 'Troque para a timolftaleína e vá de gota em gota até o azul firmar.', f: ['erro'], s: { V: 19.5, ind: 'fenolftaleina', teo: true }, confere: [[20, 9.6]], vira: [['fenolftaleina', 19.09, 20.08], ['timolftaleina', 19.94, 20.31]],
      p: { q: 'Escolha o indicador que erra menos na 2ª equivalência e pare com erro menor que 1%.', v: comErro, ok: (x) => x.ind === 'timolftaleina' && fracBasica(x.ind, x.pH) > 0.1 && Math.abs(erro(x).p) < 1, r: { ind: 'timolftaleina', V: 20 },
        k: 'O pH da 2ª equivalência é cerca de ½(7,20 + 12,35) = 9,8. A timolftaleína vira de 9,3 a 10,5.', d: 'O indicador se escolhe pelo pH da equivalência, não pelo hábito.' } },
  ],
  citrico: [
    { t: 'Três prótons, um salto só', x: 'O ácido cítrico também tem três prótons, mas os pKa são próximos: 3,13, 4,76 e 6,40. Antes de um acabar, o outro já começou a sair, e a curva sobe quase reta.', n: 'A derivada tem um pico só, em 30 mL. Compare com a do ácido fosfórico.', f: ['veq'], s: { V: 0, ind: 'fenolftaleina', teo: true, der: true }, confere: [[0, 2.37]],
      p: { s: { Va: 8, V: 20 }, q: 'Com 8 mL de amostra, pare onde os três prótons acabam.', v: lido, ok: (x) => parou(x, 2), r: { V: 24 },
        k: 'Veq = 3 · 0,100 · 8 ÷ 0,100 = 24,00 mL.', d: 'Só essa equivalência tem salto. As outras duas existem na conta, mas não na curva.' } },
    { t: 'Uma equivalência que ninguém vê', x: 'Em 10 mL, um terço da base necessária, só 77% do ácido está como H₂Cit⁻. Uns 12% ainda têm os três prótons e outros 12% já perderam dois.', n: 'No fosfórico, no mesmo ponto, 99% está em uma forma só. É essa mistura que apaga o salto.', f: ['hh'], s: { V: 10, ind: 'nenhum', teo: true }, confere: [[10, 3.95]], especies: [10, [0.12, 0.77, 0.12, 0]],
      p: { q: 'Continue até H₂Cit⁻ e HCit²⁻ ficarem meio a meio. Que pH será?', v: lido, ok: (x) => noPH(x, 4.76), r: { V: 15 },
        k: 'Meio a meio, o log vale zero e pH = pKa₂ = 4,76. Fica perto da metade entre 10 e 20 mL: 15 mL.', d: 'Aqui as duas formas somam 98%. Só no meio do caminho entre duas equivalências o ácido cítrico fica quase limpo.' } },
    { t: 'Divida por três', x: 'O salto que aparece conta os três prótons juntos. Em 30,00 mL o pH é 9,3, e a fenolftaleína vira entre 29,84 e 30,06 mL. Na conta, cada mol de ácido gasta 3 de NaOH.', n: 'É assim que se mede a acidez de um suco de limão. Pingue até o rosa ficar.', f: ['ca', 'erro'], s: { V: 29.7, ind: 'fenolftaleina', teo: true }, confere: [[30, 9.29]], vira: [['fenolftaleina', 29.84, 30.06]],
      p: { s: { C: 0.08, V: 23.5 }, q: 'Outro suco, também 10 mL. Pare no primeiro rosa e confira a concentração na fórmula, com erro menor que 0,5%.', v: comErro, ok: (x) => fracBasica(x.ind, x.pH) > 0.1 && x.ind === 'fenolftaleina' && Math.abs(erro(x).p) < 0.5, r: { V: 24 },
        k: 'Ca = 0,100 · 24,00 ÷ (3 · 10) = 0,080 mol/L.', d: 'Quem esquece o 3 relata três vezes mais ácido do que existe.' } },
  ],
  amonia: [
    { t: 'Agora a curva desce', x: 'A amostra é uma base, então quem está na bureta é o HCl. O pH começa em 11 e cai conforme a amônia vira amônio: NH₃ + H⁺ → NH₄⁺.', n: 'Abra a torneira e veja a curva descer.', f: ['inicio', 'hh'], s: { V: 0, ind: 'vermelho' }, confere: [[0, 10.97]],
      p: { q: 'Leve o pH de 11 a 10,00. Quanto da amônia terá virado amônio?', v: lido, ok: (x) => noPH(x, 10, 0.04), r: { V: 3.75 },
        k: '10,00 − 9,25 = 0,75, e 10^0,75 = 5,6: há 5,6 de NH₃ para 1 de NH₄⁺. Virou 1/6,6 = 15%: cerca de 3,8 mL.', d: 'Na conta, a base NH₃ faz o papel de A⁻ e o amônio, o de HA.' } },
    { t: 'Meio amônia, meio amônio', x: 'Em 12,5 mL as duas formas estão em quantidades iguais e o pH é o pKa do amônio, 9,25. É o tampão amoniacal, comum em titulações com EDTA.', n: 'Repare que o tampão também funciona de cima para baixo.', f: ['hh'], s: { V: 12.5, ind: 'vermelho', teo: true }, confere: [[12.5, 9.25]],
      p: { s: { V: 10 }, q: 'Prepare um tampão amoniacal de pH 9,00.', v: lido, ok: (x) => noPH(x, 9), r: { V: 16 },
        k: '9,00 − 9,25 = −0,25, e 10^−0,25 = 0,56 de NH₃ para 1 de NH₄⁺. Virou 1/1,56 = 64%: 16,0 mL.', d: 'Razão menor que 1 deixa o pH abaixo do pKa.' } },
    { t: 'O fim é ácido', x: 'Na equivalência só há amônio, um ácido fraco: pH 5,4. O vermelho de metila vira entre 24,98 e 25,03 mL. A fenolftaleína desbotaria aos poucos, de 3,7 a 23 mL, sem marcar nada.', n: 'Pingue até o amarelo virar vermelho.', f: ['veq', 'peqb'], s: { V: 24.9, ind: 'vermelho', teo: true }, confere: [[25, 5.36]], vira: [['vermelho', 24.98, 25.03], ['fenolftaleina', 3.72, 22.95]],
      p: { s: { C: 0.08, V: 18 }, q: 'A amostra agora tem 0,080 mol/L. Calcule onde ela fecha e pare lá.', v: lido, ok: (x) => parou(x, 0, 0.06), r: { V: 20 },
        k: 'Veq = 0,080 · 25 ÷ 0,100 = 20,00 mL. O amônio fica a 0,029 mol/L, e pH = ½(9,25 + 1,54) = 5,40.', d: 'Sal de base fraca com ácido forte: a solução final é ácida.' } },
  ],
  carbonato: [
    { t: 'Uma base, dois degraus', x: 'O carbonato recebe dois prótons, um de cada vez: CO₃²⁻ vira HCO₃⁻, que vira CO₂ dissolvido. Com HCl na bureta, a curva desce em dois degraus, em 10 e 20 mL.', n: 'O frasco já começa rosa, porque o pH inicial é 11,4.', f: ['veq', 'inicio'], s: { V: 0, ind: 'fenolftaleina', teo: true, der: true }, confere: [[0, 11.37]],
      p: { s: { Va: 15, V: 12, der: false }, q: 'Com 15 mL de amostra, pare no fim do 1º degrau.', v: lido, ok: (x) => parou(x, 0), r: { V: 15 },
        k: 'O 1º degrau gasta 1 mol de HCl por mol de carbonato: 0,100 · 15 ÷ 0,100 = 15,00 mL.', d: 'O 2º degrau gasta outro tanto e termina em 30,00 mL.' } },
    { t: '1º degrau: o rosa some', x: 'Em 10 mL quase tudo é bicarbonato e o pH é 8,3. O salto é pequeno, então a fenolftaleína desbota devagar, de 6,8 a 10,1 mL.', n: 'Pingue até o último traço de rosa sumir. É um ponto final difícil de enxergar, também no laboratório.', f: ['meio', 'hh'], s: { V: 9.5, ind: 'fenolftaleina', teo: true }, confere: [[10, 8.34]], vira: [['fenolftaleina', 6.77, 10.06]],
      p: { s: { V: 1 }, q: 'Ache o ponto em que carbonato e bicarbonato ficam meio a meio.', v: lido, ok: (x) => noPH(x, 10.33, 0.04), r: { V: 5 },
        k: 'Meio a meio, pH = pKa₂ = 10,33. É a metade do 1º degrau: cerca de 5 mL.', d: 'Um degrau depois, em 10 mL, o pH cai para perto da média dos dois pKa: 8,34.' } },
    { t: '2º degrau: outro indicador', x: 'Em 20 mL o pH é 4,0, e a fenolftaleína já não ajuda. O verde de bromocresol vai de azul a amarelo entre 19,0 e 20,1 mL. Na conta, cada mol de carbonato gasta 2 de HCl.', n: 'No laboratório, ferve-se a solução perto do fim para expulsar o CO₂ e deixar a viragem nítida. Este modelo não simula essa perda.', f: ['ca', 'erro'], s: { V: 19.5, ind: 'verde', teo: true }, confere: [[20, 4.05]], vira: [['verde', 18.99, 20.06]],
      p: { s: { V: 19 }, q: 'Pare quando o azul acabar de virar amarelo, com erro menor que 0,5%.', v: comErro, ok: (x) => x.ind === 'verde' && x.V >= 19.9 && Math.abs(erro(x).p) < 0.5, r: { V: 20 },
        k: 'Erro de 0,5% em 20 mL são 0,10 mL: duas gotas para cada lado de 20,00 mL.', d: 'Na conta, n = 2: cada carbonato recebeu dois prótons.' } },
  ],
};
if (typeof module !== 'undefined') module.exports = { ROTEIROS, VOLUME };
