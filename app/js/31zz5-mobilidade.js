/* Nexos App · Alongamento e mobilidade (Mais › Alongamento e mobilidade)
   Biblioteca de sessões guiadas, no estilo da Meditação: circuitos de mobilidade, antes e depois do treino, dia a dia
   e "Onde dói?" (toca no corpo e abre a sessão da região). A mobilidade usa só os vídeos da equipe Nexos; os
   alongamentos podem usar também os da biblioteca de exercícios. O player é o mesmo da sessão da planilha (alSessao).
   Base científica (resumo, com as fontes no fim da tela):
   - antes de treinar, movimentos dinâmicos; alongamento parado e longo logo antes pode reduzir um pouco a força e a
     velocidade (Behm e colegas, 2016)
   - ganho de amplitude vem da regularidade: cerca de 5 min por semana para cada músculo (Thomas e colegas, 2018); o
     treino de força ganha amplitude parecida (Afonso e colegas, 2021)
   - o que mais previne lesão é o treino de força; o alongamento sozinho não mostrou esse efeito (Lauersen e
     colegas, 2014); alongar não diminui de forma relevante a dor muscular tardia (Herbert e colegas, 2011)
   - dor no calcanhar e na sola: alongar panturrilha e fáscia plantar é recomendado (diretriz da APTA, Koc e
     colegas, 2023); tornozelo com pouca dorsiflexão se associa ao joelho indo para dentro (Rabin e colegas, 2014)
   - respiração lenta, com a expiração mais longa, acalma (Zaccaro e colegas, 2018) */
'use strict';

// exercícios: mobilidade com vídeo da equipe (fonte Nexos) e alongamentos (da equipe ou da biblioteca)
const MOB_X = {
  // mobilidade (equipe)
  tor: '5d99353c-7665-4688-8cb9-6a2f6523f7dd',
  torPost: '5547ab4d-52ff-4a05-92c9-fdf8246b352f',
  torElast: 'd01552a3-96ac-438b-aa7d-0b6266751fbd',
  dorsi: 'bba14009-958a-451a-9940-5fb66538630e',
  joelho: '45386ae4-76c7-4195-a5d3-3db85dca6867',
  q9090: '4805b760-483f-4d55-930f-d326b2d4488e',
  qFlex: 'ae04d341-8be4-436e-afe8-aed1b1e55d47',
  qBase: 'c69c3051-a596-4ddd-af4e-3c59532961fe',
  qLat: '9682750c-1c5e-477e-8d98-4db508f51054',
  qRotPe: '34d8bd0e-d664-4377-8675-2018ed1fe5ad',
  qRotDeit: '199c6ded-e5d2-45ad-99be-e4c3cd828847',
  qPost: '3b3ce853-92a6-4c2d-a66f-c5b1e28f75fb',
  piriTor: '3840e593-ef86-4d0e-9781-adfe6f147ef9',
  frog: '0b76ef15-aa64-42b9-a260-1f7d65ea4a74',
  frogU: '35404b43-bb8c-4789-bf7d-b409205647f7',
  sapinho: 'c257c208-680e-488d-a0dd-b55c83e20ad7',
  escorp: 'fa92be38-4b83-4ce7-8abc-e9e41e436ead',
  livro: 'e8caeee0-c88f-4558-be85-56664051ea20',
  torAfundo: 'e027bb12-7379-4af6-bf9d-a7c61263ff1d',
  rotAfundo: '9212090c-dfb8-444f-934a-5518f2c93b50',
  avRot: 'aec409cc-1e21-412a-b0d7-8543e9f73aca',
  ombBastao: '0f369d41-9f54-4fb8-90cf-125c3ad427bc',
  // alongamentos da equipe
  cervical: 'b786b98e-b7ee-4681-b54b-3ae49dd2f223',
  ombro: '763b5c3e-fbab-45cc-a17c-9ccfb10e1dca',
  pant: '5747859a-f9af-46e1-8f23-4b60682a42ef',
  piri: 'a0f51ae4-f9ae-4dfa-80a1-7d786e1299fc',
  piriBanco: 'df6262a0-a99a-4936-84ff-8c80682b943d',
  post: 'ba9535db-4aed-4356-ac78-5abfed553698',
  postBi: 'b3e304f6-1fd5-41e6-a1db-0dfc3a5fc117',
  postCoxa: 'ba4dea6c-8366-4ea1-b01d-403b3b6d1a10',
  postDinU: 'f27ff1c0-f854-4035-8c3c-4e0457a344e9',
  postDin: '91febbe3-c90b-4781-b2a5-672388241b03',
  retoBanco: '1490955b-1dcd-4b88-884e-97b14dc6c0e0',
  reto: 'bc1b3dcd-36f9-4a23-99e9-c894b56ad137',
  lateral: 'be9553b3-bede-475d-8789-77cd6e2fb865',
  qLombar: 'fd3dbddb-3fb6-4a16-b2b9-e5d18dae42fd',
  projecao: 'eb787bb0-c56d-496d-9b0d-5e4e20e4487d',
  // alongamentos da biblioteca de exercícios
  soleo: 'aeeb01f7-d2b3-4e57-8de9-52c83039f352',
  flexQ: 'bfea8ab0-073e-484f-934a-74259f1f8faa',
  itb: 'a0e83691-2571-48c5-be70-2f634e1dedaf',
  crianca: 'bfd77f53-7af0-4c07-b9a6-e10585e34672',
  peitoral: '032dc9cf-9b4d-4396-87c1-417e6f0fde43',
  joelhosPeito: '62505391-17ed-493e-9d8e-c41ed239db3e',
  gato: '71727c3a-b3e4-4b79-ae84-3f55f7a67b27',
  adutor: '8e7b3429-9dd3-4cce-80ec-1c4a6955be47',
  tibialP: 'f0a2eca7-f737-43be-a22c-10a4b1f070db',
  fibulares: 'f711ee32-fd5a-490d-bb28-f47eb6ac7e09',
  pes: '4c550ea0-85f2-4541-ab1e-0cbbf337ff95',
};
// dicas curtas de cada exercício (os vídeos da equipe não têm texto)
const MOB_DICA = {
  tor: 'Leve o joelho à frente, passando da ponta do pé, sem tirar o calcanhar do chão.',
  torPost: 'Movimento lento, indo até onde for confortável e voltando com controle.',
  torElast: 'Com o elástico preso atrás do tornozelo, leve o joelho à frente sem tirar o calcanhar do chão.',
  dorsi: 'Suba na ponta dos pés e volte apoiando o calcanhar, com controle.',
  joelho: 'Movimento suave e contínuo, sem dor.',
  q9090: 'Tronco alto. Gire as pernas de um lado para o outro sem pressa.',
  qFlex: 'Suba o joelho com o tronco firme, sem jogar o corpo para trás.',
  qBase: 'Pés afastados. Desça girando o tronco e leve a mão em direção ao pé oposto.',
  qLat: 'Amplitude que for confortável, com o tronco firme.',
  qRotPe: 'Gire o quadril para dentro e para fora, com equilíbrio. Apoie a mão na parede se precisar.',
  qRotDeit: 'Deitado, deixe os joelhos irem de um lado para o outro, devagar.',
  qPost: 'Leve o quadril para trás mantendo as costas retas.',
  piriTor: 'Sem pressa. Sinta o glúteo esticar e o tornozelo se mover.',
  frog: 'Joelhos afastados. Leve o quadril para trás devagar e volte.',
  frogU: 'Uma perna esticada para o lado. Leve o quadril para trás devagar.',
  sapinho: 'Pés afastados, desça o quadril e use os cotovelos para abrir os joelhos.',
  escorp: 'Barriga para cima, braços abertos. Cruze a perna sobre o corpo e volte, com os ombros no chão.',
  livro: 'Deitado de lado, joelhos dobrados. Abra o braço de cima como um livro, olhando para a mão.',
  torAfundo: 'Na posição de afundo, gire o tronco para o lado da perna da frente.',
  rotAfundo: 'Afundo firme. Faça os dois movimentos de rotação com calma.',
  avRot: 'Dê o passo à frente e gire o tronco para o lado da perna da frente.',
  ombBastao: 'Use um bastão ou uma toalha. Braços esticados, sem forçar o ombro.',
  cervical: 'Incline a cabeça devagar, ombros soltos e longe das orelhas.',
  ombro: 'Puxe o braço pelo cotovelo, sem levantar o ombro.',
  pant: 'Calcanhar no chão e joelho de trás esticado.',
  piri: 'Puxe a perna em direção ao peito até sentir o glúteo.',
  piriBanco: 'Tronco alto, incline para a frente até sentir o glúteo.',
  post: 'Costas retas. Incline o tronco a partir do quadril.',
  postBi: 'Joelhos levemente soltos. Desça devagar, sem balançar.',
  postCoxa: 'Costas retas e joelho quase esticado.',
  postDinU: 'Movimento controlado, sem balanço forte.',
  postDin: 'Movimento controlado, sem balanço forte.',
  retoBanco: 'Contraia o glúteo da perna de trás para sentir a frente da coxa.',
  reto: 'Joelhos juntos e quadril encaixado para a frente.',
  lateral: 'Alongue o lado do corpo, sem girar o tronco.',
  qLombar: 'Incline devagar e respire no lado que estica.',
  projecao: 'Pés afastados, leve o tronco à frente com as costas longas.',
  soleo: 'Joelho de trás dobrado, calcanhar no chão. Estica a parte baixa da panturrilha.',
  flexQ: 'Joelho de trás no chão. Contraia o glúteo e leve o quadril à frente.',
  itb: 'Cruze a perna e incline o tronco até sentir a lateral do quadril.',
  crianca: 'Solte o peso para trás e respire devagar.',
  peitoral: 'Abra o peito sem arquear a lombar.',
  joelhosPeito: 'Abrace os joelhos e solte a lombar no chão.',
  gato: 'Arredonde e estenda a coluna devagar, junto com a respiração.',
  adutor: 'Sinta a parte de dentro da coxa, sem dor na virilha.',
  tibialP: 'Movimento suave, sem dor na canela.',
  fibulares: 'Sinta a lateral da perna, sem forçar o tornozelo.',
  pes: 'Role a sola do pé numa bolinha, com pressão confortável.',
};
// helpers de dose: rep = repetições por lado, seg = segundos parado
const mR = (k, reps, lados = 2, series = 1) => ({ k: 'al', ex: MOB_X[k], reps, lados, series, dica: MOB_DICA[k] });
const mS = (k, seg, lados = 2, series = 1) => ({ k: 'al', ex: MOB_X[k], seg, lados, series, dica: MOB_DICA[k] });

const MOB_GRUPOS = [
  ['circuitos', 'Circuitos de mobilidade', 'Com os vídeos da equipe Nexos. Faça 2 a 3 vezes por semana.'],
  ['antes', 'Antes de treinar', 'Movimentos dinâmicos, para aquecer sem perder força.'],
  ['depois', 'Depois de treinar', 'Para soltar o corpo e voltar à calma.'],
  ['dia', 'No dia a dia', 'Para relaxar e para quem passa muito tempo sentado.'],
];
const MOB_SESSOES = [
  {
    id: 'circuito',
    g: 'circuitos',
    titulo: 'Circuito completo',
    sub: '8 exercícios, do tornozelo à coluna',
    cor: ['#0b3a8c', '#1f8fd6'],
    voltas: 2,
    porque:
      'Passa pelas três regiões que mais mudam a passada: tornozelo, quadril e coluna. O ganho de amplitude vem da regularidade, então vale mais fazer 2 a 3 vezes por semana do que uma vez longa.',
    itens: [
      mR('tor', 10),
      mR('avRot', 6),
      mR('q9090', 8),
      mR('qFlex', 10),
      mR('qBase', 8),
      mR('livro', 8),
      mR('escorp', 8),
      mR('sapinho', 10, 1),
    ],
  },
  {
    id: 'quadril',
    g: 'circuitos',
    titulo: 'Quadril em foco',
    sub: 'Rotação, abertura e flexão do quadril',
    cor: ['#5b2a86', '#a24bd1'],
    voltas: 2,
    porque:
      'O quadril controla o joelho e a pelve a cada passada. Rotação e abertura em boa amplitude ajudam o corpo a não compensar na lombar.',
    itens: [
      mR('qRotDeit', 10, 1),
      mR('q9090', 8),
      mR('frog', 10, 1),
      mR('frogU', 8),
      mR('qLat', 10),
      mR('qRotPe', 8),
      mR('piriTor', 8),
    ],
  },
  {
    id: 'tornozelo',
    g: 'circuitos',
    titulo: 'Tornozelo e pé',
    sub: 'Para a base da passada',
    cor: ['#0f5c4d', '#22a87a'],
    voltas: 2,
    porque:
      'Tornozelo com pouca dobra para a frente se associa ao joelho indo para dentro no apoio. É a primeira articulação a receber o impacto de cada passo.',
    itens: [mR('dorsi', 12, 1), mR('tor', 10), mR('torPost', 8), mR('joelho', 10, 1), mR('piriTor', 8)],
  },
  {
    id: 'coluna',
    g: 'circuitos',
    titulo: 'Coluna e ombros',
    sub: 'Rotação do tronco e braços soltos',
    cor: ['#8a3b12', '#e0782a'],
    voltas: 2,
    porque:
      'A rotação do tronco acompanha o balanço dos braços na corrida. Uma coluna torácica que gira bem tira carga da lombar e do pescoço.',
    itens: [
      mR('livro', 8),
      mR('torAfundo', 8),
      mR('rotAfundo', 6),
      mR('avRot', 6),
      mR('escorp', 8),
      mR('ombBastao', 10, 1),
    ],
  },
  {
    id: 'pre-corrida',
    g: 'antes',
    titulo: 'Antes da corrida',
    sub: 'Aquecimento dinâmico',
    cor: ['#0b2352', '#2f6bff'],
    porque:
      'Antes de treinar, movimentos dinâmicos preparam as articulações sem tirar força. Alongamento parado e longo logo antes pode reduzir um pouco a força e a velocidade.',
    itens: [mR('dorsi', 12, 1), mR('tor', 10), mR('qFlex', 10), mR('qRotPe', 8), mR('avRot', 6), mR('postDinU', 8)],
  },
  {
    id: 'pre-forca',
    g: 'antes',
    titulo: 'Antes do treino de força',
    sub: 'Quadril, ombros e coluna prontos para carga',
    cor: ['#1d2b4f', '#5b6fd6'],
    porque:
      'Prepara as articulações que mais trabalham no agachamento, no levantamento e nos exercícios de braço, sem cansar o músculo antes da série.',
    itens: [
      mR('qRotPe', 8),
      mR('q9090', 8),
      mR('sapinho', 10, 1),
      mR('torAfundo', 8),
      mR('ombBastao', 10, 1),
      mR('tor', 10),
    ],
  },
  {
    id: 'pos-corrida',
    g: 'depois',
    titulo: 'Depois da corrida',
    sub: 'Panturrilha, coxa e quadril',
    cor: ['#0e4a5c', '#1fb3c9'],
    porque:
      'Depois do treino, o alongamento parado ajuda a voltar à calma e a manter a amplitude. Panturrilha, coxa e quadril são os que mais trabalham na corrida.',
    itens: [mS('pant', 40), mS('soleo', 40), mS('postCoxa', 40), mS('reto', 40), mS('flexQ', 40), mS('piri', 40)],
  },
  {
    id: 'pos-longao',
    g: 'depois',
    titulo: 'Depois do longão',
    sub: 'Suave, deitado e com respiração lenta',
    cor: ['#22365e', '#4f7fc9'],
    porque:
      'Depois de muito tempo correndo, o objetivo é soltar sem forçar. Alongar não acelera a recuperação do músculo, mas ajuda na sensação de rigidez e no relaxamento.',
    itens: [
      mR('qRotDeit', 10, 1),
      mS('joelhosPeito', 45, 1),
      mS('piri', 45),
      mS('postBi', 45, 1),
      mS('retoBanco', 40),
      mS('pant', 40),
      mS('itb', 40),
      mS('crianca', 60, 1),
    ],
  },
  {
    id: 'pos-forca',
    g: 'depois',
    titulo: 'Depois do treino de força',
    sub: 'Pernas, tronco e ombros',
    cor: ['#3a1d5c', '#8a5bd6'],
    porque: 'Solta as regiões mais trabalhadas no treino de força e ajuda a voltar à calma antes de ir para casa.',
    itens: [
      mS('post', 40),
      mS('reto', 40),
      mR('frog', 10, 1),
      mS('peitoral', 40),
      mS('ombro', 30),
      mS('lateral', 30),
      mS('qLombar', 30),
      mS('cervical', 30),
    ],
  },
  {
    id: 'relaxar',
    g: 'dia',
    titulo: 'Para relaxar e dormir',
    sub: 'Posições confortáveis e respiração lenta',
    cor: ['#151a2e', '#3b4a7a'],
    porque:
      'Respirar devagar, com a expiração mais longa que a inspiração, acalma o corpo. Faça com pouca luz, sem pressa, e deixe o corpo pesar em cada posição.',
    rodape:
      'Respire pelo nariz e solte o ar devagar, mais devagar do que puxou. Não precisa sentir o músculo esticar forte: aqui o objetivo é soltar.',
    itens: [
      mR('gato', 8, 1),
      mS('crianca', 60, 1),
      mS('joelhosPeito', 60, 1),
      mR('qRotDeit', 10, 1),
      mS('piri', 45),
      mS('lateral', 45),
      mS('cervical', 30),
    ],
  },
  {
    id: 'sentado',
    g: 'dia',
    titulo: 'Para quem fica muito sentado',
    sub: 'Quadril, coluna e pescoço',
    cor: ['#4a3b12', '#c99a2a'],
    porque:
      'Muitas horas sentado deixam o quadril dobrado e o tronco parado. Esta sessão abre a frente do quadril e devolve rotação para a coluna e o pescoço.',
    itens: [
      mR('qFlex', 10),
      mS('flexQ', 40),
      mR('livro', 8),
      mR('torAfundo', 8),
      mS('projecao', 40, 1),
      mS('cervical', 30),
    ],
  },
];
// "Onde dói?": regiões do mapa do corpo (as mesmas do check-in) e a sessão de cada uma
const MOB_DOR = {
  pescoco: {
    titulo: 'Pescoço e trapézio',
    porque: 'Soltar o pescoço e devolver rotação para a parte alta das costas costuma aliviar a tensão do trapézio.',
    itens: [mS('cervical', 30, 2, 2), mS('ombro', 30), mR('livro', 8), mR('torAfundo', 6)],
  },
  ombro: {
    titulo: 'Ombro',
    porque: 'Mobilidade do ombro com o tronco girando bem tira carga da articulação.',
    itens: [mR('ombBastao', 10, 1), mS('ombro', 30, 2, 2), mS('peitoral', 30), mR('livro', 8)],
  },
  costas: {
    titulo: 'Costas',
    porque: 'Mexer a coluna com calma, em todas as direções, costuma aliviar a rigidez das costas.',
    itens: [mR('gato', 8, 1), mR('livro', 8), mR('torAfundo', 8), mR('rotAfundo', 6), mS('crianca', 45, 1)],
  },
  lombar: {
    titulo: 'Lombar',
    porque:
      'Na dor lombar comum, ficar em movimento costuma ajudar mais do que o repouso. Movimentos suaves de quadril e coluna soltam a região.',
    itens: [
      mR('qRotDeit', 10, 1),
      mS('joelhosPeito', 45, 1),
      mR('gato', 8, 1),
      mS('qLombar', 30),
      mS('piri', 30),
      mS('crianca', 45, 1),
    ],
  },
  quadril: {
    titulo: 'Quadril e virilha',
    porque: 'Abrir o quadril com calma, sem dor na virilha, ajuda a recuperar a amplitude.',
    itens: [mR('q9090', 8), mR('frog', 10, 1), mS('adutor', 30), mS('flexQ', 30), mR('sapinho', 8, 1)],
  },
  gluteo: {
    titulo: 'Glúteo',
    porque: 'O piriforme e a lateral do quadril costumam ficar tensos em quem corre bastante.',
    itens: [mS('piri', 30, 2, 2), mR('piriTor', 8), mR('q9090', 8), mS('itb', 30), mR('frogU', 8)],
  },
  coxa_f: {
    titulo: 'Coxa (frente)',
    porque:
      'Alongar o quadríceps e a frente do quadril alivia a sensação de coxa pesada depois de treinos fortes e descidas.',
    itens: [mS('reto', 30, 2, 2), mS('retoBanco', 30), mS('flexQ', 30), mR('qFlex', 10)],
  },
  coxa_t: {
    titulo: 'Coxa (posterior)',
    porque:
      'Comece pelo movimento dinâmico e só depois segure as posições. Se a dor for de repuxão forte durante um tiro, pare e fale com o seu treinador.',
    itens: [mR('postDin', 8), mS('postCoxa', 30, 2, 2), mS('postBi', 30, 1), mR('qPost', 8)],
  },
  joelho: {
    titulo: 'Joelho',
    porque:
      'O joelho sofre com o que acontece no tornozelo e no quadril. Soltar os dois e a frente da coxa ajuda. Para dor no joelho, o que mais resolve é o fortalecimento do quadril e da coxa.',
    itens: [mR('joelho', 10, 1), mR('tor', 10), mS('reto', 30), mS('itb', 30), mS('pant', 30)],
  },
  canela: {
    titulo: 'Canela',
    porque:
      'Tornozelo solto e panturrilha alongada aliviam a carga na canela. Dor num ponto do osso, que dói ao apertar, pode ser fratura por estresse: pare de correr e fale com o seu treinador.',
    itens: [mR('dorsi', 12, 1), mR('tor', 10), mS('tibialP', 30), mS('pant', 30), mS('soleo', 30)],
  },
  panturrilha: {
    titulo: 'Panturrilha e tendão de Aquiles',
    porque:
      'Alongar a panturrilha nas duas posições, joelho esticado e joelho dobrado, pega os dois músculos dela. Para o tendão de Aquiles, o que mais ajuda é o fortalecimento: fale com o seu treinador.',
    itens: [mS('pant', 30, 2, 2), mS('soleo', 30, 2, 2), mR('dorsi', 12, 1), mR('torPost', 8)],
  },
  tornozelo: {
    titulo: 'Tornozelo',
    porque:
      'Mobilidade em todas as direções, sem dor. Se o tornozelo estiver inchado depois de uma torção, espere e fale com o seu treinador.',
    itens: [mR('tor', 10), mR('dorsi', 12, 1), mS('fibulares', 30), mR('torPost', 8)],
  },
  pe: {
    titulo: 'Pé, calcanhar e sola',
    porque:
      'Para dor no calcanhar e na sola, as diretrizes recomendam alongar a panturrilha e a sola do pé, todos os dias. Faça de manhã, antes dos primeiros passos, se a dor for maior ao acordar.',
    itens: [mS('pes', 60), mS('pant', 30, 2, 2), mS('soleo', 30, 2, 2), mR('dorsi', 12, 1)],
  },
};
const MOB_DOR_ALIAS = { aquiles: 'panturrilha', calcanhar: 'pe' };
const MOB_FONTES = [
  'Behm DG e colegas (2016). Efeitos agudos do alongamento no desempenho. Applied Physiology, Nutrition, and Metabolism.',
  'Thomas E e colegas (2018). Volume de alongamento e ganho de amplitude. International Journal of Sports Medicine.',
  'Afonso J e colegas (2021). Treino de força e alongamento para amplitude de movimento. Sports Medicine.',
  'Lauersen JB e colegas (2014). Exercício para prevenção de lesões esportivas. British Journal of Sports Medicine.',
  'Herbert RD e colegas (2011). Alongamento e dor muscular tardia. Cochrane.',
  'Rabin A e colegas (2014). Dorsiflexão do tornozelo e alinhamento do joelho. Journal of Orthopaedic & Sports Physical Therapy.',
  'Koc TA e colegas (2023). Diretriz para dor no calcanhar e fascite plantar. Journal of Orthopaedic & Sports Physical Therapy.',
  'Zaccaro A e colegas (2018). Respiração lenta e relaxamento. Frontiers in Human Neuroscience.',
];

const mobMin = (s) => alMinutos(s.itens) * Math.max(1, s.voltas || 1);
const mobDaRegiao = (r) => {
  const b = String(r || '').replace(/_(d|e)$/, '');
  return MOB_DOR_ALIAS[b] || b;
};
function mobSessao(id) {
  const s = MOB_SESSOES.find((x) => x.id === id);
  const m = s && (S.cache.mobMont || {})[id];
  if (m && Array.isArray(m.itens) && m.itens.length)
    return { ...s, itens: m.itens, voltas: m.voltas || 1, montada: true };
  if (s) return s;
  if (/^dor-/.test(id)) {
    const k = id.slice(4),
      d = MOB_DOR[k];
    if (d)
      return {
        ...d,
        id,
        g: 'dor',
        dor: true,
        sub: 'Para incômodo leve',
        cor: ['#5c1d2a', '#d6455f'],
      };
  }
  return null;
}
async function mobHistorico() {
  if (S.staff || !S.user) return [];
  const { data } = await sb
    .from('nx_mobilidade_feita')
    .select('sessao,min,feito_em')
    .eq('aluno_id', S.user.id)
    .order('feito_em', { ascending: false })
    .limit(200)
    .then(
      (r) => r,
      () => ({ data: [] }),
    );
  return data || [];
}

/* ---------- aquecimento antes da corrida montado pela equipe ----------
   A equipe monta quantos quiser: escolhe os vídeos, a ordem, a dose, as voltas e para quem vale (todos os alunos ou
   alguns). O aluno vê o montado só para ele; se não houver, o de todos; se não houver nenhum, a sessão padrão do app.
   Aparece no Hoje, no topo de cada corrida do dia. */
const MOB_MONTAVEL = { 'pre-corrida': 'Aquecimento antes da corrida' };
// o que o aluno vê (o nome que a equipe dá a cada aquecimento fica só com a equipe)
const MOB_AQ_NOME = 'Aquecimento pré-corrida',
  MOB_AQ_SUB = 'Alongamentos dinâmicos + coordenativos';
async function mobCarregarMontadas() {
  if (!S.org) return {};
  const { data } = await sb
    .from('nx_aquecimentos')
    .select('id,sessao,alunos,itens,voltas,atualizado_em')
    .eq('org_id', S.org.id)
    .order('atualizado_em', { ascending: false })
    .then(
      (r) => r,
      () => ({ data: [] }),
    );
  const l = data || [];
  // o nome do aquecimento é só da equipe (pode ter o nível dos alunos): fica numa tabela que o aluno não lê
  if (S.staff && l.length) {
    const { data: ns } = await sb
      .from('nx_aquecimentos_nome')
      .select('aquecimento_id,nome')
      .in(
        'aquecimento_id',
        l.map((r) => r.id),
      )
      .then(
        (r) => r,
        () => ({ data: [] }),
      );
    const nm = Object.fromEntries((ns || []).map((x) => [x.aquecimento_id, x.nome]));
    l.forEach((r) => (r.nome = nm[r.id] || ''));
  }
  S.cache.mobAquec = l;
  // a que vale para quem está usando: a específica dele primeiro, depois a de todos (a equipe vê a de todos)
  const minha = (sessao) =>
    (!S.staff && l.find((r) => r.sessao === sessao && (r.alunos || []).includes(S.user.id))) ||
    l.find((r) => r.sessao === sessao && r.alunos == null);
  S.cache.mobMont = Object.fromEntries(
    Object.keys(MOB_MONTAVEL)
      .map((k) => [k, minha(k)])
      .filter((x) => x[1]),
  );
  return S.cache.mobMont;
}
/** Hoje do aluno e treino aberto pela Planilha: a faixa do aquecimento no topo de cada corrida ainda não feita.
    op.data: dia do treino (o "aquecimento feito" só vale para o treino de hoje); op.painel: o toque fecha o painel */
async function mobAquecPreencher(raiz, op = {}) {
  const slots = [...raiz.querySelectorAll('[data-preaq]')];
  if (!slots.length || S.staff) return;
  await mobCarregarMontadas();
  const s = mobSessao('pre-corrida');
  if (!s) return;
  const ehHoje = !op.data || op.data === hojeISO();
  const dc = op.painel ? ' data-close' : '';
  const ini = new Date();
  ini.setHours(0, 0, 0, 0);
  const { data: feitas } = !ehHoje
    ? { data: [] }
    : await sb
        .from('nx_mobilidade_feita')
        .select('feito_em')
        .eq('aluno_id', S.user.id)
        .eq('sessao', 'pre-corrida')
        .gte('feito_em', ini.toISOString())
        .order('feito_em', { ascending: false })
        .limit(1)
        .then(
          (r) => r,
          () => ({ data: [] }),
        );
  const ja = (feitas || [])[0];
  const min = mobMin(s),
    n = s.itens.length;
  const html = ja
    ? `<a class="pre-aq feito" href="#/mobilidade/pre-corrida"${dc}><span class="pre-aq-ic"><img src="icons/simbolo.svg" alt=""></span><span><b>Aquecimento feito</b><small>${MOB_AQ_NOME} · hoje às ${fmtHora(ja.feito_em)}</small></span><span class="pre-aq-play">${I.check}</span></a>`
    : `<a class="pre-aq" href="#/mobilidade/pre-corrida"${dc}><span class="pre-aq-ic"><img src="icons/simbolo.svg" alt=""></span><span><b>${MOB_AQ_NOME}</b><small>${MOB_AQ_SUB} · ${min} min · ${n} ${n === 1 ? 'vídeo' : 'vídeos'}</small></span><span class="pre-aq-play">${I.play}</span></a>`;
  slots.forEach((el) => (el.innerHTML = html));
}
/** alunos que o treinador pode escolher (os dele, ativos) */
async function mobAlunosEscolha() {
  const { data } = await sb
    .from('nx_membros')
    .select('user_id,nome,foto_url,ativo,treinador_id,treinador_forca_id,treinador_corrida_id')
    .eq('org_id', S.org.id)
    .eq('papel', 'aluno')
    .order('nome');
  return (data || []).filter((a) => a.ativo && ehMeuAluno(a));
}
const mobParaQuem = (r, nomes) => {
  if (r.alunos == null) return 'Para todos os alunos';
  const l = r.alunos || [];
  if (!l.length) return 'Guardado, sem aluno';
  const ns = l.map((id) => firstName(nomes[id] || 'aluno'));
  return 'Para ' + (ns.length <= 3 ? ns.join(', ') : `${ns.slice(0, 3).join(', ')} e mais ${ns.length - 3}`);
};
/** equipe: lista dos aquecimentos montados */
async function mobAquecLista() {
  if (!S.staff) return void (location.hash = '#/mobilidade');
  $app.innerHTML = '<div class="skel" style="height:220px;margin-top:20px"></div>';
  const [, alunos] = await Promise.all([mobCarregarMontadas(), mobAlunosEscolha()]);
  const nomes = Object.fromEntries(alunos.map((a) => [a.user_id, a.nome]));
  const l = (S.cache.mobAquec || []).filter((r) => r.sessao === 'pre-corrida');
  const base = MOB_SESSOES.find((x) => x.id === 'pre-corrida');
  const temTodos = l.some((r) => r.alunos == null);
  const linha = (href, tit, sub) =>
    `<a class="card tap mm-cta" href="${href}"><span class="pre-aq-ic"><img src="icons/simbolo.svg" alt=""></span><span class="grow"><b>${esc(tit)}</b><small>${sub}</small></span><span class="mm-editar">Editar</span></a>`;
  $app.innerHTML = `<a class="back" href="#/mobilidade">${I.back} Alongamento e mobilidade</a>
    <h1 class="h1" style="margin-top:6px">Aquecimento antes da corrida</h1>
    <p class="small muted" style="margin-top:6px">Aparece no Hoje do aluno, no topo de cada corrida do dia. Quem tem um aquecimento só para ele vê esse; os outros veem o de todos os alunos. Os guardados sem aluno não aparecem para ninguém.</p>
    <div class="stack" style="margin-top:14px">${l
      .map((r) => {
        const its = r.itens || [];
        return linha(
          `#/mobilidade/montar-${r.id}`,
          r.nome || 'Aquecimento sem nome',
          `${esc(mobParaQuem(r, nomes))} · ${its.length} vídeos · ${alMinutos(its) * (r.voltas || 1)} min`,
        );
      })
      .join('')}
    ${temTodos ? '' : linha('#/mobilidade/montar-padrao', base.titulo, `Padrão do app, para todos os alunos · ${base.itens.length} vídeos · ${mobMin(base)} min`)}</div>
    <a class="btn block" href="#/mobilidade/montar-novo" style="margin-top:14px">${I.plus} Montar novo aquecimento</a>`;
}
/** escolhe vários exercícios de uma vez, na ordem em que forem marcados. Abre em tela cheia (na janela de baixo,
    rolar a lista para baixo fechava a janela) */
function mobEscolherVarios(exs, aoConfirmar) {
  const sel = [];
  let q = '',
    soMob = true,
    soEq = true,
    n = 60;
  const tela = document.createElement('div');
  tela.className = 'mv-tela';
  tela.setAttribute('role', 'dialog');
  tela.innerHTML = `<div class="mv-cab"><button type="button" class="icon-btn" id="mv-x" aria-label="Fechar">×</button><b class="h2">Adicionar vídeos</b></div>
    <div class="mv-filtros"><div class="search">${I.search}<input class="input" id="mv-q" placeholder="Buscar exercício"></div>
    <div class="chips" style="margin-top:10px"><button type="button" class="chip on" id="mv-eq">Da equipe</button><button type="button" class="chip on" id="mv-mob">Só mobilidade</button></div></div>
    <div class="mv-lista" id="mv-l"></div>
    <div class="mv-pe"><button class="btn block" id="mv-ok" disabled>Marque os vídeos</button></div>`;
  document.body.appendChild(tela);
  document.body.classList.add('mv-aberta');
  const fechar = () => {
    tela.remove();
    document.body.classList.remove('mv-aberta');
  };
  const draw = () => {
    const nq = semAcento(q);
    const l = exs.filter(
      (e) =>
        (!soEq || e.criado_por || /nexos|equipe/i.test(e.fonte || '')) &&
        (!soMob || /mobilidade|alongamento/i.test(`${e.grupo} ${e.categoria}`)) &&
        (!nq || semAcento(e.nome).includes(nq)),
    );
    tela.querySelector('#mv-l').innerHTML =
      (l
        .slice(0, n)
        .map((e) => {
          const k = sel.indexOf(e.id);
          return `<label class="mv-it ${k >= 0 ? 'on' : ''}"><input type="checkbox" data-e="${e.id}" ${k >= 0 ? 'checked' : ''}>${exFig(e, 'thumb')}<span class="grow"><b class="ellip2">${esc(e.nome)}</b>${e.grupo ? `<small>${esc(e.grupo)}</small>` : ''}</span><span class="mv-n">${k >= 0 ? k + 1 : ''}</span></label>`;
        })
        .join('') || '<p class="small muted" style="padding:16px 0">Nenhum exercício encontrado.</p>') +
      (l.length > n
        ? `<button type="button" class="btn ghost block sm" id="mv-mais" style="margin-top:8px">Mostrar mais (${l.length - n})</button>`
        : '');
    const ok = tela.querySelector('#mv-ok');
    ok.disabled = !sel.length;
    ok.textContent = sel.length
      ? `Adicionar ${sel.length} ${sel.length === 1 ? 'vídeo' : 'vídeos'}`
      : 'Marque os vídeos';
    const mais = tela.querySelector('#mv-mais');
    if (mais)
      mais.onclick = () => {
        n += 60;
        draw();
      };
  };
  draw();
  tela.querySelector('#mv-x').onclick = fechar;
  tela.querySelector('#mv-q').oninput = (e) => {
    q = e.target.value;
    n = 60;
    draw();
  };
  tela.querySelector('#mv-eq').onclick = (e) => {
    soEq = !soEq;
    e.currentTarget.classList.toggle('on', soEq);
    n = 60;
    draw();
  };
  tela.querySelector('#mv-mob').onclick = (e) => {
    soMob = !soMob;
    e.currentTarget.classList.toggle('on', soMob);
    n = 60;
    draw();
  };
  tela.querySelector('#mv-l').onchange = (e) => {
    const c = e.target.closest('[data-e]');
    if (!c) return;
    const k = sel.indexOf(c.dataset.e);
    if (c.checked && k < 0) sel.push(c.dataset.e);
    if (!c.checked && k >= 0) sel.splice(k, 1);
    const top = tela.querySelector('#mv-l').scrollTop;
    draw();
    tela.querySelector('#mv-l').scrollTop = top;
  };
  tela.querySelector('#mv-ok').onclick = () => {
    fechar();
    aoConfirmar(sel.map((id) => exs.find((e) => e.id === id)).filter(Boolean));
  };
}
/** arrastar pela alça para mudar a ordem. O cartão segue o dedo por cima da lista e um espaço vazio mostra onde ele
    vai cair; ao soltar, chama aoSoltar com a nova ordem dos índices */
function mobArrastar(lista, aoSoltar) {
  lista.querySelectorAll('.mm-alca').forEach((h) => {
    h.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      e.preventDefault();
      const it = h.closest('.mm-item');
      const r = it.getBoundingClientRect();
      const dy = e.clientY - r.top;
      // espaço vazio no lugar do cartão
      const vaga = document.createElement('div');
      vaga.className = 'mm-vaga';
      vaga.style.height = r.height + 'px';
      lista.insertBefore(vaga, it);
      Object.assign(it.style, {
        position: 'fixed',
        left: r.left + 'px',
        top: r.top + 'px',
        width: r.width + 'px',
        zIndex: 50,
      });
      it.classList.add('arrastando');
      try {
        h.setPointerCapture(e.pointerId);
      } catch {}
      let y = e.clientY,
        rolar = 0,
        moveu = false;
      const y0 = e.clientY;
      const posicionar = () => {
        it.style.top = y - dy + 'px';
        const outros = [...lista.querySelectorAll('.mm-item:not(.arrastando)')];
        const depois = outros.find((x) => {
          const b = x.getBoundingClientRect();
          return y < b.top + b.height / 2;
        });
        if (depois) {
          if (vaga.nextElementSibling !== depois) lista.insertBefore(vaga, depois);
        } else if (lista.lastElementChild !== vaga) lista.appendChild(vaga);
      };
      // perto da borda da tela, a página rola sozinha
      const passo = () => {
        const cima = 90 - y,
          baixo = y - (innerHeight - 120);
        const v = !moveu ? 0 : cima > 0 ? -Math.min(12, 2 + cima / 8) : baixo > 0 ? Math.min(12, 2 + baixo / 8) : 0;
        if (v) {
          scrollBy(0, v);
          posicionar();
        }
        rolar = requestAnimationFrame(passo);
      };
      rolar = requestAnimationFrame(passo);
      const mover = (ev) => {
        y = ev.clientY;
        if (Math.abs(y - y0) > 8) moveu = true;
        posicionar();
      };
      const soltar = () => {
        cancelAnimationFrame(rolar);
        h.removeEventListener('pointermove', mover);
        h.removeEventListener('pointerup', soltar);
        h.removeEventListener('pointercancel', soltar);
        lista.insertBefore(it, vaga);
        vaga.remove();
        it.classList.remove('arrastando');
        it.removeAttribute('style');
        aoSoltar([...lista.querySelectorAll('.mm-item')].map((x) => +x.dataset.i));
      };
      h.addEventListener('pointermove', mover);
      h.addEventListener('pointerup', soltar);
      h.addEventListener('pointercancel', soltar);
    });
  });
}
/** equipe: monta um aquecimento escolhendo os vídeos da biblioteca e para quem vale */
async function mobMontar(rid) {
  if (!S.staff) return void (location.hash = '#/mobilidade');
  $app.innerHTML = '<div class="skel" style="height:220px;margin-top:20px"></div>';
  const [, exs, alunos] = await Promise.all([mobCarregarMontadas(), carregarExercicios(), mobAlunosEscolha()]);
  const nova = rid === 'novo' || rid === 'padrao';
  const r = nova ? null : (S.cache.mobAquec || []).find((x) => x.id === rid);
  if (!nova && !r) return void (location.hash = '#/mobilidade/aquecimentos');
  const base = MOB_SESSOES.find((x) => x.id === 'pre-corrida');
  const nomes = Object.fromEntries(alunos.map((a) => [a.user_id, a.nome]));
  // para quem: 'todos', 'alguns' ou 'guardar' (ninguém por enquanto)
  const st = {
    nome: (r && r.nome) || '',
    alunos: new Set((r && r.alunos) || []),
    quem: r
      ? r.alunos == null
        ? 'todos'
        : r.alunos.length
          ? 'alguns'
          : 'guardar'
      : rid === 'padrao'
        ? 'todos'
        : 'guardar',
    itens: JSON.parse(JSON.stringify(r ? r.itens || [] : rid === 'padrao' ? base.itens : [])),
    voltas: (r && r.voltas) || (rid === 'padrao' ? base.voltas || 1 : 1),
  };
  const exDe = Object.fromEntries(exs.map((e) => [e.id, e]));
  const faltam = st.itens.map((x) => x.ex).filter((i) => !exDe[i]);
  if (faltam.length) {
    const { data } = await sb.from('nx_exercicios').select('id,nome,grupo,video_url,capa_url,imagens').in('id', faltam);
    (data || []).forEach((e) => (exDe[e.id] = e));
  }
  // escolher os alunos em tela cheia (na janela de baixo, tocar num aluno fazia a lista pular e sumir)
  const escolher = () => {
    const sel = new Set(st.alunos);
    let q = '';
    const tela = document.createElement('div');
    tela.className = 'mv-tela';
    tela.setAttribute('role', 'dialog');
    tela.innerHTML = `<div class="mv-cab"><button type="button" class="icon-btn" id="ma-x" aria-label="Fechar">×</button><b class="h2">Para quem é</b></div>
      <div class="mv-filtros"><div class="search">${I.search}<input class="input" id="ma-q" placeholder="Buscar aluno"></div>
      <div class="row between" style="margin-top:10px"><button type="button" class="link-btn small" id="ma-todos">Marcar todos</button><span class="small muted" id="ma-n"></span></div></div>
      <div class="mv-lista" id="ma-l"></div>
      <div class="mv-pe"><button class="btn block" id="ma-ok">Pronto</button></div>`;
    document.body.appendChild(tela);
    document.body.classList.add('mv-aberta');
    const fechar = () => {
      tela.remove();
      document.body.classList.remove('mv-aberta');
    };
    const draw = () => {
      const nq = semAcento(q);
      const lista = tela.querySelector('#ma-l'),
        topo = lista.scrollTop;
      lista.innerHTML =
        alunos
          .filter((a) => !nq || semAcento(a.nome).includes(nq))
          .map(
            (a) =>
              `<button type="button" class="mv-it ma-it ${sel.has(a.user_id) ? 'on' : ''}" data-a="${a.user_id}">${avAluno(a)}<span class="grow"><b class="ellip2">${esc(a.nome)}</b></span><span class="mv-n">${sel.has(a.user_id) ? '✓' : ''}</span></button>`,
          )
          .join('') || '<p class="small muted" style="padding:16px 0">Nenhum aluno encontrado.</p>';
      lista.scrollTop = topo;
      tela.querySelector('#ma-n').textContent = sel.size
        ? `${sel.size} selecionado${sel.size > 1 ? 's' : ''}`
        : 'nenhum selecionado';
      tela.querySelector('#ma-ok').textContent = sel.size
        ? `Pronto, ${sel.size} aluno${sel.size > 1 ? 's' : ''}`
        : 'Pronto';
    };
    draw();
    tela.querySelector('#ma-x').onclick = fechar;
    tela.querySelector('#ma-q').oninput = (e) => {
      q = e.target.value;
      draw();
    };
    tela.querySelector('#ma-todos').onclick = () => {
      const todos = alunos.every((a) => sel.has(a.user_id));
      alunos.forEach((a) => (todos ? sel.delete(a.user_id) : sel.add(a.user_id)));
      draw();
    };
    tela.querySelector('#ma-l').onclick = (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      sel.has(b.dataset.a) ? sel.delete(b.dataset.a) : sel.add(b.dataset.a);
      draw();
    };
    tela.querySelector('#ma-ok').onclick = () => {
      st.alunos = sel;
      if (!sel.size) st.quem = 'guardar';
      fechar();
      desenhar();
    };
  };
  const desenhar = () => {
    const tot = st.itens.length ? alMinutos(st.itens) * st.voltas : 0;
    const quemTxt = st.alunos.size ? mobParaQuem({ alunos: [...st.alunos] }, nomes) : 'Nenhum aluno escolhido';
    $app.innerHTML = `<a class="back" href="#/mobilidade/aquecimentos">${I.back} Aquecimentos</a>
      <h1 class="h1" style="margin-top:6px">${r ? 'Editar aquecimento' : 'Novo aquecimento'}</h1>
      <div class="card" style="margin-top:14px">
        <label class="field"><span>Nome (só a equipe vê)</span><input class="input" id="mm-tit" maxlength="60" placeholder="Ex.: iniciantes, nível 1" value="${esc(st.nome)}"><small class="tiny dim">O aluno vê sempre ${MOB_AQ_NOME}: ${MOB_AQ_SUB.toLowerCase()}.</small></label>
        <span class="small muted" style="display:block;margin-bottom:6px">Para quem</span>
        <div class="seg mm-seg">${[
          ['todos', 'Todos'],
          ['alguns', 'Escolher'],
          ['guardar', 'Ninguém'],
        ]
          .map(([k, l]) => `<button type="button" data-quem="${k}" class="${st.quem === k ? 'on' : ''}">${l}</button>`)
          .join('')}</div>
        <p class="tiny dim" style="margin-top:6px">${st.quem === 'todos' ? 'Vale para todos os alunos que não têm um aquecimento só para eles.' : st.quem === 'guardar' ? 'Fica guardado, sem aparecer para nenhum aluno. Escolha os alunos quando quiser.' : 'Só os alunos escolhidos veem este aquecimento.'}</p>
        ${st.quem === 'alguns' ? `<button type="button" class="list-item mm-quem" id="mm-quem" style="width:100%;margin-top:8px"><div class="grow" style="text-align:left"><b>${esc(quemTxt)}</b><div class="tiny dim">Toque para escolher</div></div>${I.chev}</button>` : ''}
      </div>
      <div class="card" style="margin-top:10px"><div class="row between"><b>${st.itens.length} ${st.itens.length === 1 ? 'vídeo' : 'vídeos'}${tot ? ` · cerca de ${tot} min` : ''}</b>
        <label class="row" style="gap:6px"><span class="small muted">Voltas</span><select class="input sm" id="mm-voltas" style="width:auto">${[1, 2, 3, 4].map((v) => `<option ${v === st.voltas ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
        ${st.itens.length > 1 ? '<p class="tiny dim" style="margin-top:6px">Para mudar a ordem, segure os pontinhos à esquerda e arraste.</p>' : ''}</div>
      <div class="stack mm-lista" id="mm-lista" style="margin-top:10px">${st.itens
        .map((x, i) => {
          const e = exDe[x.ex] || { id: x.ex },
            porTempo = x.seg != null;
          return `<div class="card mm-item" data-i="${i}"><div class="mm-top">
            <span class="mm-alca" aria-label="Arrastar para mudar a ordem">⋮⋮</span>
            ${exFig(e, 'thumb')}
            <div class="grow" style="min-width:0"><b class="ellip2">${i + 1}. ${esc(e.nome || 'Exercício')}</b>${e.video_url ? '<span class="tiny dim">Toque na imagem para ver o vídeo</span>' : '<span class="tag warn">sem vídeo</span>'}</div>
            <button class="icon-btn sm" data-rm aria-label="Tirar">×</button></div>
            <div class="mm-dose"><select class="input sm" data-k="modo"><option value="r" ${porTempo ? '' : 'selected'}>repetições</option><option value="s" ${porTempo ? 'selected' : ''}>segundos</option></select>
              <input class="input sm" data-k="qtd" inputmode="numeric" value="${porTempo ? x.seg : x.reps || 10}">
              <label class="mm-lado"><input type="checkbox" data-k="lados" ${x.lados === 2 ? 'checked' : ''}> cada lado</label></div></div>`;
        })
        .join('')}</div>
      <button class="btn ghost block" id="mm-add" style="margin-top:10px">${I.plus} Adicionar vídeos da biblioteca</button>
      <button class="btn block" id="mm-salvar" style="margin-top:14px">Salvar</button>
      ${r ? '<button class="btn ghost block sm" id="mm-apagar" style="margin-top:10px;color:var(--err)">Apagar este aquecimento</button>' : ''}`;
    $app.querySelector('#mm-tit').oninput = (e) => (st.nome = e.target.value);
    $app.querySelectorAll('[data-quem]').forEach(
      (b) =>
        (b.onclick = () => {
          st.quem = b.dataset.quem;
          desenhar();
          if (st.quem === 'alguns' && !st.alunos.size) escolher();
        }),
    );
    const bq = $app.querySelector('#mm-quem');
    if (bq) bq.onclick = escolher;
    $app.querySelector('#mm-voltas').onchange = (e) => {
      st.voltas = +e.target.value || 1;
      desenhar();
    };
    $app.querySelectorAll('.mm-item').forEach((el) => {
      const i = +el.dataset.i,
        x = st.itens[i];
      const ler = () => {
        const q = Math.max(1, Math.min(600, Math.round(+el.querySelector('[data-k="qtd"]').value || 0) || 1));
        delete x.seg;
        delete x.reps;
        if (el.querySelector('[data-k="modo"]').value === 's') x.seg = q;
        else x.reps = q;
        x.lados = el.querySelector('[data-k="lados"]').checked ? 2 : 1;
      };
      el.querySelectorAll('[data-k]').forEach((c) => (c.onchange = () => (ler(), desenhar())));
      el.querySelector('[data-rm]').onclick = () => {
        st.itens.splice(i, 1);
        desenhar();
      };
    });
    mobArrastar($app.querySelector('#mm-lista'), (ordem) => {
      st.itens = ordem.map((k) => st.itens[k]);
      desenhar();
    });
    $app.querySelector('#mm-add').onclick = () =>
      mobEscolherVarios(exs, (l) => {
        l.forEach((ex) => {
          exDe[ex.id] = ex;
          st.itens.push({ k: 'al', ex: ex.id, reps: 10, lados: 2, series: 1 });
        });
        desenhar();
      });
    $app.querySelector('#mm-salvar').onclick = async (e) => {
      if (!st.itens.length) return toast('Coloque pelo menos um vídeo.', true);
      e.target.disabled = true;
      const linha = {
        org_id: S.org.id,
        sessao: 'pre-corrida',
        alunos: st.quem === 'todos' ? null : st.quem === 'alguns' ? [...st.alunos] : [],
        itens: st.itens,
        voltas: st.voltas,
        atualizado_em: new Date().toISOString(),
      };
      const { data: salvo, error } = r
        ? await sb.from('nx_aquecimentos').update(linha).eq('id', r.id).select('id').single()
        : await sb.from('nx_aquecimentos').insert(linha).select('id').single();
      if (error || !salvo) {
        e.target.disabled = false;
        return toast('Não foi possível salvar.', true);
      }
      const nome = st.nome.trim();
      const { error: eNome } = nome
        ? await sb.from('nx_aquecimentos_nome').upsert({ aquecimento_id: salvo.id, org_id: S.org.id, nome })
        : await sb.from('nx_aquecimentos_nome').delete().eq('aquecimento_id', salvo.id);
      if (eNome) toast('O aquecimento foi salvo, mas o nome não.', true);
      toast(
        st.quem === 'guardar'
          ? 'Salvo. Fica guardado, sem aparecer para os alunos.'
          : 'Salvo. Já aparece para os alunos.',
      );
      location.hash = '#/mobilidade/aquecimentos';
    };
    const ap = $app.querySelector('#mm-apagar');
    if (ap)
      ap.onclick = async () => {
        if (!confirm('Apagar este aquecimento? Os alunos dele passam a ver o de todos.')) return;
        const { error } = await sb.from('nx_aquecimentos').delete().eq('id', r.id);
        if (error) return toast('Não foi possível apagar.', true);
        toast('Aquecimento apagado.');
        location.hash = '#/mobilidade/aquecimentos';
      };
  };
  desenhar();
}

/* fileira de sessões que desliza para os lados: o cartão do centro fica de frente; os vizinhos diminuem, apagam
   e giram de leve conforme o dedo arrasta; os pontos mostram qual está no centro */
const mobCarrosselHTML = (cards) =>
  `<div class="mob-car"><div class="mob-trilho">${cards.join('')}</div><div class="mob-pontos">${cards.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div></div>`;
function mobCarrossel(car) {
  const t = car.querySelector('.mob-trilho'),
    cs = [...t.children],
    ps = [...car.querySelectorAll('.mob-pontos i')],
    calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pedido = 0;
  const pinta = () => {
    pedido = 0;
    const r = t.getBoundingClientRect(),
      cx = r.left + r.width / 2;
    let melhor = 0,
      menor = Infinity;
    cs.forEach((c, i) => {
      const b = c.getBoundingClientRect(),
        d = (b.left + b.width / 2 - cx) / b.width,
        a = Math.min(1, Math.abs(d));
      if (!calmo) {
        c.style.transform = `perspective(900px) rotateY(${(-d * 14).toFixed(2)}deg) scale(${(1 - a * 0.1).toFixed(3)})`;
        c.style.opacity = (1 - a * 0.35).toFixed(2);
      }
      if (Math.abs(d) < menor) {
        menor = Math.abs(d);
        melhor = i;
      }
    });
    ps.forEach((p, i) => p.classList.toggle('on', i === melhor));
  };
  t.addEventListener('scroll', () => pedido || (pedido = requestAnimationFrame(pinta)), { passive: true });
  pinta();
}

// tela principal e cada sessão (#/mobilidade e #/mobilidade/<id>)
async function viewMobilidade(id) {
  if (id === 'aquecimentos') return mobAquecLista();
  if (id && id.startsWith('montar-')) return mobMontar(id.slice(7));
  if (id) return mobAbrir(id);
  $app.innerHTML = '<div class="skel" style="height:220px;margin-top:20px"></div>';
  const [hist] = await Promise.all([mobHistorico(), mobCarregarMontadas()]);
  const seg0 = inicioSemana(new Date()).getTime();
  const semana = hist.filter((x) => Date.parse(x.feito_em) >= seg0);
  const minSem = semana.reduce((a, x) => a + (x.min || 0), 0);
  const h = new Date().getHours();
  const sugId = h < 10 ? 'pre-corrida' : h >= 21 || h < 4 ? 'relaxar' : h >= 17 ? 'pos-corrida' : 'circuito';
  const sug = mobSessao(sugId);
  const card = (s) =>
    `<a class="mob-cc" href="#/mobilidade/${s.id}" style="--c1:${s.cor[0]};--c2:${s.cor[1]}"><div class="mob-cc-top"><span class="mob-cc-min">${mobMin(s)}<small>min</small></span>${s.voltas > 1 ? `<span class="mob-cc-vol">${s.voltas} voltas</span>` : ''}</div><b>${esc(s.titulo)}</b><span class="d">${esc(s.sub)}</span><div class="mob-cc-pe"><span class="mob-cc-ex">${s.itens.length} exercícios</span><span class="mob-cc-play">${I.play}</span></div></a>`;
  const sexo = (S.me && S.me.sexo) || 'M';
  $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a>
    <div class="mob-topo">
      <div class="med-topo-cab"><span class="med-logo mob-logo"><img src="icons/simbolo.svg" alt=""></span><div><p class="med-eyebrow">Corpo em movimento</p><h1>Alongamento e mobilidade</h1></div></div>
      ${S.staff ? '<p class="mob-topo-txt">Sessões guiadas que os alunos fazem sozinhos, com os vídeos da equipe.</p>' : `<div class="med-stats"><div><b>${semana.length}</b><span>${semana.length === 1 ? 'sessão' : 'sessões'} nesta semana</span></div><div><b>${minSem}</b><span>min nesta semana</span></div><div><b>${hist.length}</b><span>no total</span></div></div>`}
    </div>
    ${
      S.staff
        ? `<a class="card tap mm-cta" href="#/mobilidade/aquecimentos"><span class="pre-aq-ic"><img src="icons/simbolo.svg" alt=""></span><span class="grow"><b>Aquecimento antes da corrida</b><small>Monte para todos ou para alunos escolhidos. Aparece no Hoje, no topo de cada corrida.</small></span>${I.chev}</a>`
        : ''
    }
    <a class="med-sug" href="#/mobilidade/${sug.id}"><span class="med-sug-play">${I.play}</span><span><small>${h < 10 ? 'PARA COMEÇAR O DIA' : h >= 21 || h < 4 ? 'PARA ESTA NOITE' : h >= 17 ? 'DEPOIS DO TREINO' : 'PARA AGORA'}</small><b>${esc(sug.titulo)}</b><em>${mobMin(sug)} min · guiada com vídeo</em></span></a>
    ${MOB_GRUPOS.map(
      ([g, t, d]) =>
        `<div class="section"><div class="section-h"><h2 class="h2">${t}</h2></div><p class="small muted" style="margin:-6px 0 10px">${d}</p>${mobCarrosselHTML(MOB_SESSOES.filter((s) => s.g === g).map(card))}</div>`,
    ).join('')}
    <div class="section" id="mob-dor"><div class="section-h"><h2 class="h2">Onde dói?</h2></div>
      <p class="small muted" style="margin:-6px 0 10px">Toque na região do incômodo para abrir a sessão dela. Serve para incômodo leve. Dor forte, que piora correndo, com inchaço ou formigamento, ou que dura mais de uma semana: pare e fale com o seu treinador.</p>
      <div class="corpo-map mob-mapa"><div class="corpo-v"><span>Frente</span>${corpoSVG(sexo, 'frente')}</div><div class="corpo-v"><span>Costas</span>${corpoSVG(sexo, 'costas')}</div></div>
      <div class="chips wrap" style="margin-top:12px">${Object.entries(MOB_DOR)
        .map(([k, d]) => `<a class="chip" href="#/mobilidade/dor-${k}">${esc(d.titulo)}</a>`)
        .join('')}</div>
      <p class="small muted" id="mob-dor-msg" style="margin-top:8px" hidden></p></div>
    <details class="ajuda" style="margin-top:18px"><summary>A ciência por trás</summary>
      <p>Antes de treinar, use movimentos dinâmicos: alongamento parado e longo logo antes pode reduzir um pouco a força e a velocidade. O alongamento parado fica para depois do treino ou para outro momento do dia.</p>
      <p>O ganho de amplitude vem da regularidade: somar uns 5 minutos por semana para cada região já faz diferença. O treino de força também melhora a amplitude.</p>
      <p>O que mais protege contra lesões é o treino de força. A mobilidade e o alongamento completam esse cuidado, ajudam no conforto e na sensação de corpo solto, mas não substituem a força.</p>
      <p class="tiny dim" style="margin-top:8px">Fontes: ${MOB_FONTES.map(esc).join(' ')}</p></details>`;
  $app.querySelectorAll('.mob-car').forEach(mobCarrossel);
  const msg = document.getElementById('mob-dor-msg');
  $app.querySelector('.mob-mapa').onclick = (e) => {
    const p = e.target.closest('[data-r]');
    if (!p) return;
    const r = mobDaRegiao(p.dataset.r);
    // toque azul da Nexos: a região acende e uma onda sai do ponto tocado; depois abre a sessão
    $app.querySelectorAll('.mob-mapa [data-r].mob-on').forEach((x) => x.classList.remove('mob-on'));
    p.classList.add('mob-on');
    const v = p.closest('.corpo-v'),
      bx = v.getBoundingClientRect(),
      onda = document.createElement('i');
    onda.className = 'mob-onda';
    onda.style.left = e.clientX - bx.left + 'px';
    onda.style.top = e.clientY - bx.top + 'px';
    v.appendChild(onda);
    setTimeout(() => onda.remove(), 700);
    if (MOB_DOR[r]) return void setTimeout(() => (location.hash = '#/mobilidade/dor-' + r), 450);
    msg.hidden = false;
    msg.textContent = `Para ${nomeRegDor(r).toLowerCase()} ainda não temos sessão. Conte ao seu treinador pela conversa.`;
  };
}
async function mobAbrir(id) {
  if (MOB_MONTAVEL[id]) await mobCarregarMontadas();
  const s = mobSessao(id);
  if (!s) return void (location.hash = '#/mobilidade');
  $app.innerHTML = '<div class="skel" style="height:220px;margin-top:20px"></div>';
  const ids = [...new Set(s.itens.map((x) => x.ex))];
  const { data: exs } = await sb.from('nx_exercicios').select('*').in('id', ids);
  const min = mobMin(s);
  alSessao({
    itens: s.itens,
    exDe: Object.fromEntries((exs || []).map((e) => [e.id, e])),
    voltas: s.voltas,
    voltar: ['#/mobilidade', 'Alongamento e mobilidade'],
    eyebrow: s.dor ? 'Onde dói' : (MOB_GRUPOS.find((g) => g[0] === s.g) || [, 'Mobilidade'])[1],
    titulo: s.id === 'pre-corrida' ? MOB_AQ_NOME : s.titulo,
    sub: `${s.id === 'pre-corrida' ? MOB_AQ_SUB + ' · ' : ''}${s.itens.length} exercícios${s.voltas > 1 ? `, ${s.voltas} voltas` : ''} · cerca de ${min} min`,
    topo: `<div class="card mob-porque"><b>Por que fazer</b><p class="small">${esc(s.porque)}</p></div>`,
    rodape: s.rodape,
    pergunta: s.dor ? 'Como está o incômodo agora?' : 'Como o corpo ficou?',
    opcoes: s.dor ? ['melhorou', 'igual', 'piorou'] : ['mais solto', 'igual', 'incomodou'],
    refazer: () => mobAbrir(id),
    aoSentir: async (sentiu, pos) => {
      const { error } = await sb.from('nx_mobilidade_feita').insert({
        org_id: S.org.id,
        aluno_id: S.user.id,
        sessao: s.id,
        titulo: s.id === 'pre-corrida' ? MOB_AQ_NOME : s.titulo,
        min,
        sentiu,
      });
      if (error) return toast('Não foi possível salvar.', true);
      if (pos && (sentiu === 'piorou' || sentiu === 'incomodou'))
        pos.innerHTML = `<p class="small" style="margin-top:12px">Se o incômodo continuar ou aumentar, pare e conte ao seu treinador.</p><a class="btn ghost sm" href="#/conversa" style="margin-top:8px">Falar com o treinador</a>`;
      else toast('Sessão registrada.');
    },
  });
}
