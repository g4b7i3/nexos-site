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
  if (id) return mobAbrir(id);
  $app.innerHTML = '<div class="skel" style="height:220px;margin-top:20px"></div>';
  const hist = await mobHistorico();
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
    titulo: s.titulo,
    sub: `${s.itens.length} exercícios${s.voltas > 1 ? `, ${s.voltas} voltas` : ''} · cerca de ${min} min`,
    topo: `<div class="card mob-porque"><b>Por que fazer</b><p class="small">${esc(s.porque)}</p></div>`,
    rodape: s.rodape,
    pergunta: s.dor ? 'Como está o incômodo agora?' : 'Como o corpo ficou?',
    opcoes: s.dor ? ['melhorou', 'igual', 'piorou'] : ['mais solto', 'igual', 'incomodou'],
    refazer: () => mobAbrir(id),
    aoSentir: async (sentiu, pos) => {
      const { error } = await sb
        .from('nx_mobilidade_feita')
        .insert({ org_id: S.org.id, aluno_id: S.user.id, sessao: s.id, titulo: s.titulo, min, sentiu });
      if (error) return toast('Não foi possível salvar.', true);
      if (pos && (sentiu === 'piorou' || sentiu === 'incomodou'))
        pos.innerHTML = `<p class="small" style="margin-top:12px">Se o incômodo continuar ou aumentar, pare e conte ao seu treinador.</p><a class="btn ghost sm" href="#/conversa" style="margin-top:8px">Falar com o treinador</a>`;
      else toast('Sessão registrada.');
    },
  });
}
