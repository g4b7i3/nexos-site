/* Nexos App · Meditação (Mais › Entretenimento): sessões guiadas por voz, exercícios de respiração com sons que
   guiam a inspiração e a expiração, sons de fundo, meditação livre com sino, sequência de dias e humor depois da sessão.
   Parte 31c: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo.
   Base: respiração lenta, perto de 6 por minuto, acalma o corpo (Zaccaro et al., 2018, Front Hum Neurosci);
   o suspiro fisiológico (duas inspirações e uma expiração longa) melhora o humor e reduz a ansiedade em poucos minutos
   (Balban et al., 2023, Cell Rep Med); atenção plena ajuda atletas a lidar com ansiedade e estresse
   (Bühlmayer et al., 2017, Sports Med) e melhora a qualidade do sono (Rusch et al., 2019, Ann N Y Acad Sci). */
'use strict';

// lótus: símbolo da meditação no app
const MEDIT_IC =
  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.5c1.9 2 2.9 4.3 2.9 6.6 0 2.3-1 4.2-2.9 5.4-1.9-1.2-2.9-3.1-2.9-5.4 0-2.3 1-4.6 2.9-6.6z"/><path d="M12 16.5c-1.3-2.7-3.9-4.8-7.6-5.2.2 3.5 3.1 5.6 7.6 5.2z"/><path d="M12 16.5c1.3-2.7 3.9-4.8 7.6-5.2-.2 3.5-3.1 5.6-7.6 5.2z"/><path d="M4.5 19.5c2.4-1.3 4.9-1.9 7.5-1.9s5.1.6 7.5 1.9"/></svg>';
const MEDIT_KEY = 'nx-meditacao';
const MEDIT_CFG = 'nx-medit-cfg';

// resp: [inspira, segura, solta, segura] em segundos (null = respiração natural); dupla: duas inspirações (suspiro)
// roteiro: [segundo, fala]; mins: durações que a pessoa pode escolher (a primeira com * é a padrão)
const MEDIT_RESP = [
  {
    id: 'coerente',
    nome: 'Respiração coerente',
    resumo: '6 por minuto',
    desc: 'Inspire 5 e solte 5. O ritmo que mais acalma o coração e a mente.',
    resp: [5, 0, 5, 0],
    mins: [3, 5, 10],
    padrao: 5,
  },
  {
    id: 'quadrada',
    nome: 'Respiração quadrada',
    resumo: '4 · 4 · 4 · 4',
    desc: 'Inspire, segure, solte e segure, 4 tempos cada. Foco e controle antes da prova.',
    resp: [4, 4, 4, 4],
    mins: [2, 3, 5],
    padrao: 3,
  },
  {
    id: '478',
    nome: 'Respiração 4-7-8',
    resumo: 'para dormir',
    desc: 'Inspire 4, segure 7 e solte 8. Desacelera o corpo para pegar no sono.',
    resp: [4, 7, 8, 0],
    mins: [2, 4, 6],
    padrao: 4,
  },
  {
    id: 'suspiro',
    nome: 'Suspiro fisiológico',
    resumo: 'alívio rápido',
    desc: 'Duas inspirações pelo nariz e uma expiração longa pela boca. Baixa o estresse em poucos minutos.',
    resp: [3, 0, 6, 0],
    dupla: true,
    mins: [1, 3, 5],
    padrao: 3,
  },
  {
    id: 'recuperar-r',
    nome: 'Expiração longa',
    resumo: '4 · 8',
    desc: 'Solte o ar no dobro do tempo da entrada. Ajuda o corpo a sair do modo de esforço.',
    resp: [4, 0, 8, 0],
    mins: [3, 5, 10],
    padrao: 5,
  },
];
const MEDIT_SESSOES = [
  {
    id: 'acalmar',
    grupo: 'Para o dia a dia',
    nome: 'Respirar e acalmar',
    min: 5,
    desc: 'Seis respirações por minuto para baixar a ansiedade e o estresse do dia.',
    resp: [4, 0, 6, 0],
    roteiro: [
      [0, 'Sente-se ou deite-se numa posição confortável. Se quiser, feche os olhos.'],
      [10, 'Siga o som. Quando ele sobe, inspire pelo nariz.'],
      [20, 'Quando ele desce, solte o ar devagar.'],
      [70, 'Se a mente se distrair, tudo bem. Volte com calma para a respiração.'],
      [140, 'Perceba os ombros e o rosto. Deixe que fiquem soltos.'],
      [210, 'Cada vez que o ar sai, o corpo fica um pouco mais leve.'],
      [270, 'Mais algumas respirações, no seu ritmo.'],
      [295, 'Abra os olhos devagar. Você terminou.'],
    ],
  },
  {
    id: 'manha',
    grupo: 'Para o dia a dia',
    nome: 'Começar o dia',
    min: 4,
    desc: 'Respiração para acordar o corpo, clarear a mente e definir a intenção do dia.',
    resp: [4, 0, 4, 0],
    roteiro: [
      [0, 'Bom dia. Sente-se com as costas retas e os pés no chão.'],
      [10, 'Inspire fundo pelo nariz, enchendo a barriga e o peito.'],
      [20, 'Solte o ar pela boca, sem pressa.'],
      [70, 'Perceba como está o seu corpo hoje, sem julgar.'],
      [130, 'Pense em uma coisa que você quer fazer bem hoje. Só uma.'],
      [190, 'Leve essa intenção com você.'],
      [230, 'Abra os olhos. Bom treino e bom dia.'],
    ],
  },
  {
    id: 'gratidao',
    grupo: 'Para o dia a dia',
    nome: 'Gratidão',
    min: 5,
    desc: 'Cinco minutos para reconhecer o que vai bem, inclusive no seu treino.',
    resp: null,
    roteiro: [
      [0, 'Sente-se confortável e feche os olhos se quiser.'],
      [10, 'Respire naturalmente e deixe o corpo se acomodar.'],
      [50, 'Lembre de algo bom que aconteceu hoje ou ontem, por menor que seja.'],
      [110, 'Agora pense no seu corpo. No que ele já conseguiu fazer nos treinos.'],
      [170, 'Pense em uma pessoa que te apoia. Mande um obrigado em pensamento.'],
      [240, 'Guarde essa sensação.'],
      [292, 'Abra os olhos devagar. Você terminou.'],
    ],
  },
  {
    id: 'prova',
    grupo: 'Treino e prova',
    nome: 'Foco antes da prova',
    min: 3,
    desc: 'Respiração quadrada para controlar o nervosismo da largada e entrar com foco.',
    resp: [4, 4, 4, 4],
    roteiro: [
      [0, 'Fique de pé ou sente-se, com os pés firmes no chão.'],
      [8, 'Inspire em quatro tempos. Segure. Solte em quatro. Segure.'],
      [60, 'Pense no seu plano: largar com calma e manter o ritmo combinado.'],
      [110, 'Você treinou para isso. Confie no seu treino.'],
      [170, 'Mais uma respiração. Agora é com você.'],
    ],
  },
  {
    id: 'recuperar',
    grupo: 'Treino e prova',
    nome: 'Recuperar depois do treino',
    min: 5,
    desc: 'Expiração longa para o corpo sair do modo de esforço e começar a recuperar.',
    resp: [4, 0, 8, 0],
    roteiro: [
      [0, 'Deite-se de costas, com as pernas apoiadas, se der.'],
      [10, 'Inspire em quatro tempos e solte o ar bem devagar, em oito.'],
      [70, 'Sinta as pernas pesadas, apoiadas no chão.'],
      [130, 'O coração vai desacelerando. Deixe acontecer.'],
      [200, 'Repare como você se sente agora, depois do treino que fez.'],
      [290, 'Quando quiser, mexa as mãos e os pés devagar. Você terminou.'],
    ],
  },
  {
    id: 'dormir',
    grupo: 'Sono',
    nome: 'Relaxar para dormir',
    min: 10,
    desc: 'Relaxamento do corpo inteiro, dos pés à cabeça, para pegar no sono com mais facilidade.',
    resp: [4, 0, 6, 0],
    semFim: true,
    roteiro: [
      [0, 'Deite-se na cama, apague a luz e deixe o celular de lado. Só escute.'],
      [15, 'Respire devagar. A cada saída do ar, o corpo afunda um pouco mais no colchão.'],
      [60, 'Leve a atenção para os pés. Deixe que eles relaxem.'],
      [110, 'Agora as panturrilhas e os joelhos. Soltos e pesados.'],
      [160, 'As coxas e o quadril. Nenhum esforço.'],
      [210, 'A barriga sobe e desce com a respiração.'],
      [260, 'O peito e as costas. Deixe que o colchão segure você.'],
      [310, 'As mãos, os braços e os ombros. Soltos.'],
      [360, 'O pescoço, o queixo, os olhos e a testa. Tudo relaxado.'],
      [420, 'O corpo inteiro está em descanso. Siga respirando devagar.'],
      [540, 'Pode continuar assim e deixar o sono chegar.'],
    ],
  },
  {
    id: 'atencao',
    grupo: 'Atenção plena',
    nome: 'Atenção plena',
    min: 5,
    desc: 'Cinco minutos para sair do piloto automático e voltar ao momento presente.',
    resp: null,
    roteiro: [
      [0, 'Sente-se com as costas retas, sem tensão. Feche os olhos se quiser.'],
      [10, 'Não precisa mudar nada. Só observe a sua respiração natural.'],
      [70, 'Perceba os sons ao redor, perto e longe. Só escute, sem julgar.'],
      [130, 'Pensamentos vão aparecer. Note cada um e volte para a respiração.'],
      [200, 'Perceba o contato do corpo com o chão ou com a cadeira.'],
      [260, 'Agradeça a você por estes minutos.'],
      [295, 'Abra os olhos devagar. Você terminou.'],
    ],
  },
  {
    id: 'corpo',
    grupo: 'Atenção plena',
    nome: 'Escaneamento do corpo',
    min: 8,
    desc: 'Percorra o corpo com atenção e encontre onde está a tensão do treino e do dia.',
    resp: null,
    roteiro: [
      [0, 'Deite-se ou sente-se confortável. Feche os olhos.'],
      [12, 'Respire fundo três vezes e deixe o corpo pesar.'],
      [45, 'Leve a atenção para o topo da cabeça. Só perceba o que está ali.'],
      [95, 'Desça para o rosto: testa, olhos, mandíbula. Solte o que estiver apertado.'],
      [150, 'Pescoço e ombros. Muito da tensão do dia fica aqui. Deixe ir.'],
      [210, 'Braços e mãos, até a ponta dos dedos.'],
      [265, 'Peito e barriga, subindo e descendo com o ar.'],
      [320, 'Costas e quadril. Perceba o apoio.'],
      [375, 'Coxas, joelhos, panturrilhas e pés. As pernas que te levam em cada treino.'],
      [430, 'Agora sinta o corpo inteiro de uma vez, respirando.'],
      [470, 'Mexa os dedos devagar e abra os olhos quando quiser.'],
    ],
  },
  {
    id: 'sos',
    grupo: 'Para o dia a dia',
    nome: 'SOS ansiedade',
    min: 2,
    desc: 'Dois minutos para quando bater a ansiedade: suspiro fisiológico e a técnica dos 5 sentidos para voltar ao presente.',
    resp: [3, 0, 6, 0],
    dupla: true,
    roteiro: [
      [0, 'Pare onde você está. Pode ser de pé ou sentado.'],
      [6, 'Puxe o ar pelo nariz, puxe mais um pouco, e solte devagar pela boca.'],
      [40, 'Agora olhe ao redor e encontre cinco coisas que você consegue ver.'],
      [60, 'Quatro coisas que você consegue tocar. Sinta a textura de cada uma.'],
      [78, 'Três sons que você escuta agora.'],
      [92, 'Dois cheiros, e um gosto na boca.'],
      [105, 'Mais um suspiro longo. Você está aqui, e está seguro.'],
    ],
  },
  {
    id: 'pausa',
    grupo: 'Para o dia a dia',
    nome: 'Pausa de 3 minutos',
    min: 3,
    desc: 'Uma parada no meio do dia: perceber como está, respirar e voltar com mais clareza.',
    resp: null,
    roteiro: [
      [0, 'Onde você estiver, ajeite a postura e solte os ombros.'],
      [8, 'Primeiro minuto: perceba o que está acontecendo agora. Pensamentos, emoções, sensações no corpo. Só note.'],
      [65, 'Segundo minuto: leve toda a atenção para a respiração, o ar entrando e saindo.'],
      [125, 'Terceiro minuto: abra a atenção para o corpo inteiro, do jeito que ele está.'],
      [170, 'Leve essa calma para o que vem agora.'],
    ],
  },
  {
    id: 'foco',
    grupo: 'Atenção plena',
    nome: 'Foco para estudar e trabalhar',
    min: 5,
    desc: 'Contar as respirações para treinar a atenção e começar uma tarefa com a cabeça no lugar.',
    resp: null,
    roteiro: [
      [0, 'Sente-se com as costas retas e os pés no chão. Deixe o celular de lado.'],
      [10, 'Conte as respirações: inspira e solta é um. Vá até dez e recomece.'],
      [70, 'Se perder a conta, sem problema. Volte para o um. É assim que a atenção é treinada.'],
      [150, 'Perceba a diferença entre estar no piloto automático e estar presente.'],
      [230, 'Escolha a primeira coisa que você vai fazer quando abrir os olhos.'],
      [285, 'Abra os olhos e comece por ela.'],
    ],
  },
  {
    id: 'bondade',
    grupo: 'Atenção plena',
    nome: 'Bondade amorosa',
    min: 7,
    desc: 'Desejar o bem a si mesmo e aos outros. Diminui a autocrítica e aumenta as emoções positivas.',
    resp: null,
    roteiro: [
      [0, 'Sente-se confortável e feche os olhos. Respire com calma.'],
      [15, 'Pense em você mesmo e repita em silêncio: que eu esteja bem, que eu esteja em paz.'],
      [80, 'Que eu seja gentil comigo, nos dias bons e nos dias difíceis.'],
      [130, 'Agora pense numa pessoa que você ama. Deseje a ela: que você esteja bem, que você esteja em paz.'],
      [200, 'Pense numa pessoa que você só conhece de vista. Deseje o mesmo a ela.'],
      [265, 'Pense em alguém com quem você teve dificuldade. Se conseguir, deseje o bem a essa pessoa também.'],
      [335, 'Por fim, estenda esse desejo a todos: que todos estejam bem, que todos estejam em paz.'],
      [400, 'Respire fundo e abra os olhos devagar.'],
    ],
  },
  {
    id: 'visualizar',
    grupo: 'Treino e prova',
    nome: 'Visualização da prova',
    min: 6,
    desc: 'Ensaiar a prova na mente, da largada à chegada. Atletas usam a visualização para chegar mais confiantes.',
    resp: [4, 0, 6, 0],
    roteiro: [
      [0, 'Sente-se, feche os olhos e respire devagar algumas vezes.'],
      [20, 'Imagine o lugar da largada. As pessoas, o barulho, a temperatura. Você está calmo.'],
      [70, 'Foi dada a largada. Você sai no seu ritmo, sem se deixar levar pelos outros.'],
      [125, 'Os primeiros quilômetros passam. A respiração está controlada e a passada, leve.'],
      [180, 'Chega a parte difícil. Você sente o cansaço e responde: eu treinei para isso. Mantém o ritmo.'],
      [245, 'Você vê a chegada. Acelera o que ainda tem, com a postura firme.'],
      [295, 'Cruza a linha. Sinta a satisfação de ter feito a sua prova.'],
      [335, 'Respire fundo, guarde essa sensação e abra os olhos.'],
    ],
  },
  {
    id: 'caminhar',
    grupo: 'Treino e prova',
    nome: 'Caminhada consciente',
    min: 8,
    desc: 'Para fazer andando, de olhos abertos: atenção nos passos, na respiração e no que está ao redor.',
    resp: null,
    roteiro: [
      [0, 'Comece a caminhar devagar, num lugar seguro. Mantenha os olhos abertos.'],
      [12, 'Perceba o pé tocando o chão: o calcanhar, a sola, os dedos.'],
      [70, 'Combine a respiração com os passos. Três passos para inspirar, três para soltar.'],
      [140, 'Repare nos braços balançando e nos ombros soltos.'],
      [210, 'Agora abra a atenção para fora: as cores, os sons, o vento no rosto.'],
      [290, 'Se a mente fugir, volte para os pés tocando o chão.'],
      [370, 'Vá diminuindo o ritmo até parar. Sinta o corpo parado, respirando.'],
      [450, 'Você terminou. Siga o seu dia com essa calma.'],
    ],
  },
  {
    id: 'progressivo',
    grupo: 'Sono',
    nome: 'Relaxamento muscular progressivo',
    min: 12,
    desc: 'Contrair e soltar cada parte do corpo, dos pés ao rosto. Ajuda a soltar a tensão e a dormir melhor.',
    resp: null,
    semFim: true,
    roteiro: [
      [0, 'Deite-se de costas, braços ao lado do corpo. Feche os olhos.'],
      [15, 'Vamos contrair cada parte por alguns segundos e depois soltar de uma vez.'],
      [35, 'Os pés: puxe os dedos para cima e aperte. Segure. Agora solte.'],
      [90, 'As panturrilhas e as coxas: estique as pernas e contraia. Segure. Solte.'],
      [150, 'O glúteo e a barriga: contraia. Segure. Solte e sinta a diferença.'],
      [215, 'As mãos: feche bem os punhos. Segure. Abra devagar.'],
      [275, 'Os braços e os ombros: leve os ombros até as orelhas. Segure. Solte.'],
      [340, 'O rosto: aperte os olhos e a boca. Segure. Solte.'],
      [400, 'Agora o corpo inteiro está solto e pesado. Só respire.'],
      [500, 'A cada saída do ar, você afunda um pouco mais no colchão.'],
      [620, 'Pode continuar assim e deixar o sono chegar.'],
    ],
  },
];
// som de fundo das sessões guiadas e da respiração
const MEDIT_SONS = [
  ['silencio', 'Silêncio'],
  ['chuva', 'Chuva'],
  ['mar', 'Mar'],
  ['riacho', 'Riacho'],
  ['floresta', 'Floresta'],
  ['fogueira', 'Fogueira'],
  ['grilos', 'Noite com grilos'],
  ['tigelas', 'Tigelas tibetanas'],
  ['ruido-marrom', 'Ruído marrom'],
];
// todos os sons gravados (app/sons/<k>.mp3). Origem e licença em app/sons/CREDITOS.txt
const MED_CAT = [
  ['chuva', 'Chuva suave', 'Chuva'],
  ['chuva-leve', 'Chuva leve', 'Chuva'],
  ['chuva-forte', 'Chuva forte', 'Chuva'],
  ['chuva-folhas', 'Chuva nas folhas', 'Chuva'],
  ['chuva-janela', 'Chuva na janela', 'Chuva'],
  ['chuva-barraca', 'Chuva na barraca', 'Chuva'],
  ['trovoada', 'Trovoada', 'Chuva'],
  ['mar', 'Ondas do mar', 'Água'],
  ['rio', 'Rio', 'Água'],
  ['riacho', 'Riacho', 'Água'],
  ['cachoeira', 'Cachoeira', 'Água'],
  ['gotas', 'Gotas na caverna', 'Água'],
  ['fundo-mar', 'Fundo do mar', 'Água'],
  ['floresta', 'Floresta de dia', 'Natureza'],
  ['mata', 'Mata tropical', 'Natureza'],
  ['folhas', 'Vento nas árvores', 'Natureza'],
  ['vento', 'Brisa', 'Natureza'],
  ['fogueira', 'Fogueira', 'Natureza'],
  ['passaros', 'Pássaros', 'Animais'],
  ['grilos', 'Grilos', 'Animais'],
  ['sapos', 'Sapos', 'Animais'],
  ['coruja', 'Coruja', 'Animais'],
  ['gaivotas', 'Gaivotas', 'Animais'],
  ['baleias', 'Baleias', 'Animais'],
  ['tigela', 'Tigela tibetana', 'Meditação'],
  ['sinos-vento', 'Sinos de vento', 'Meditação'],
  ['templo', 'Templo', 'Meditação'],
  ['noite-vila', 'Noite no interior', 'Lugares'],
  ['veleiro', 'Veleiro', 'Lugares'],
  ['barco-remo', 'Barco a remo', 'Lugares'],
  ['ruido-marrom', 'Ruído marrom', 'Ruídos'],
  ['ruido-rosa', 'Ruído rosa', 'Ruídos'],
  ['binaural-delta', 'Delta · sono profundo', 'Ondas binaurais'],
  ['binaural-theta', 'Teta · meditação', 'Ondas binaurais'],
  ['binaural-alpha', 'Alfa · relaxamento', 'Ondas binaurais'],
];
// sessões infinitas: tocam sem fim (o motor contínuo não repete) e a mistura muda devagar ao longo da noite
const MED_INFINITAS = [
  {
    id: 'mar',
    nome: 'Mar a noite inteira',
    desc: 'Ondas sem fim, para dormir a noite toda.',
    base: 'beira-mar',
    camadas: [['mar', 0.9]],
  },
  {
    id: 'chuva',
    nome: 'Chuva a noite inteira',
    desc: 'Chuva constante caindo lá fora.',
    base: 'janela',
    camadas: [
      ['chuva-leve', 0.8],
      ['chuva-folhas', 0.35],
    ],
  },
  {
    id: 'tempestade',
    nome: 'Tempestade lá fora',
    desc: 'Chuva forte e trovões distantes, protegido em casa.',
    base: 'tempestade',
    camadas: [
      ['chuva-forte', 0.6],
      ['trovoada', 0.4],
      ['chuva-janela', 0.3],
    ],
  },
  {
    id: 'floresta',
    nome: 'Floresta viva',
    desc: 'A mata, os pássaros e um riacho ao fundo.',
    base: 'riacho-manha',
    camadas: [
      ['mata', 0.55],
      ['passaros', 0.35],
      ['riacho', 0.4],
    ],
  },
  {
    id: 'fogueira',
    nome: 'Fogueira até amanhecer',
    desc: 'A lenha estalando e os grilos da noite.',
    base: 'fogueira',
    camadas: [
      ['fogueira', 0.8],
      ['grilos', 0.3],
    ],
  },
  {
    id: 'rio',
    nome: 'Beira do rio à noite',
    desc: 'O rio correndo, sapos e grilos ao longe.',
    base: 'noite-campo',
    camadas: [
      ['rio', 0.75],
      ['grilos', 0.3],
      ['sapos', 0.2],
    ],
  },
  {
    id: 'cachoeira',
    nome: 'Cachoeira sem fim',
    desc: 'Água caindo nas pedras, contínua e forte.',
    base: 'cachoeira',
    camadas: [
      ['cachoeira', 0.75],
      ['folhas', 0.25],
    ],
  },
  {
    id: 'ruido',
    nome: 'Ruído marrom profundo',
    desc: 'Um som grave e constante que esconde os barulhos da casa.',
    base: 'sono-profundo',
    camadas: [['ruido-marrom', 0.7]],
  },
];
// fotos de fundo (Unsplash License: uso livre, sem exigir crédito)
const medFoto = (pz, w = 700) =>
  pz && pz.foto ? `https://images.unsplash.com/${pz.foto}?auto=format&fit=crop&w=${w}&q=70` : '';
const MED_FOTO_GRUPO = {
  Chuva: 'chuva-floresta',
  Água: 'cachoeira',
  Natureza: 'riacho-manha',
  Animais: 'noite-campo',
  Meditação: 'templo',
  Lugares: 'vila',
  Ruídos: 'sono-profundo',
  'Ondas binaurais': 'sono-profundo',
};
const medPzDoGrupo = (k) => {
  const g = (MED_CAT.find((x) => x[0] === k) || [])[2];
  return MED_PAISAGENS.find((x) => x.id === MED_FOTO_GRUPO[g]) || {};
};
const medNomeSom = (k) => (MED_CAT.find((x) => x[0] === k) || [k, k])[1];
// paisagens sonoras: sons da natureza misturados, para ouvir deitado, sem voz
const MED_PAISAGENS = [
  {
    id: 'chuva-floresta',
    foto: 'photo-1725429928872-a35ac36e3b38',
    autor: 'Katarzyna Zygnerska',
    nome: 'Chuva na floresta',
    desc: 'Chuva caindo nas folhas, com a mata respirando ao fundo.',
    cor: ['#123a2c', '#2f7a5a'],
    camadas: [
      ['chuva-folhas', 0.9],
      ['mata', 0.3],
    ],
  },
  {
    id: 'beira-mar',
    foto: 'photo-1584358838337-8f86d1b3922e',
    autor: 'Simon Marsault',
    nome: 'Beira-mar',
    desc: 'Ondas quebrando na areia e gaivotas ao longe.',
    cor: ['#0d3150', '#2a8fb8'],
    camadas: [
      ['mar', 0.9],
      ['gaivotas', 0.2],
    ],
  },
  {
    id: 'cachoeira',
    foto: 'photo-1707151478621-a0e9a09b8063',
    autor: 'Vitor Camilo',
    nome: 'Cachoeira na mata',
    desc: 'Água caindo nas pedras e pássaros na mata.',
    cor: ['#0e3b3b', '#3a9b8a'],
    camadas: [
      ['cachoeira', 0.75],
      ['passaros', 0.4],
    ],
  },
  {
    id: 'riacho-manha',
    foto: 'photo-1765700937681-618f300c3619',
    autor: 'Kuu Akura',
    nome: 'Riacho de manhã',
    desc: 'Um riacho correndo e os pássaros acordando.',
    cor: ['#1d3a1a', '#7aa84a'],
    camadas: [
      ['riacho', 0.85],
      ['passaros', 0.45],
    ],
  },
  {
    id: 'noite-campo',
    foto: 'photo-1541782211150-275829de291c',
    autor: 'Aurélien Lemasson-Théobald',
    nome: 'Noite no campo',
    desc: 'Grilos, sapos e o vento nas árvores.',
    cor: ['#0e1430', '#34407a'],
    camadas: [
      ['grilos', 0.7],
      ['sapos', 0.3],
      ['folhas', 0.3],
    ],
  },
  {
    id: 'fogueira',
    foto: 'photo-1632211663769-f67b63ff5102',
    autor: 'Hamid Tajik',
    nome: 'Fogueira sob as estrelas',
    desc: 'A lenha estalando e a noite ao redor.',
    cor: ['#3a160c', '#b8582a'],
    camadas: [
      ['fogueira', 0.85],
      ['grilos', 0.3],
    ],
  },
  {
    id: 'tempestade',
    foto: 'photo-1497163326116-446ff9cbfe51',
    autor: 'SHTTEFAN',
    nome: 'Tempestade ao longe',
    desc: 'Chuva forte e trovões distantes. Ótimo para dormir.',
    cor: ['#151a26', '#4a5670'],
    camadas: [
      ['chuva-forte', 0.7],
      ['trovoada', 0.55],
    ],
  },
  {
    id: 'barraca',
    foto: 'photo-1600539717700-955ec0cf3198',
    autor: 'Gary Meulemans',
    nome: 'Chuva na barraca',
    desc: 'Protegido, ouvindo a chuva bater na lona.',
    cor: ['#1f2b20', '#5b6d4a'],
    camadas: [
      ['chuva-barraca', 0.9],
      ['trovoada', 0.2],
    ],
  },
  {
    id: 'janela',
    foto: 'photo-1512511708753-3150cd2ec8ee',
    autor: 'Anant Jain',
    nome: 'Chuva na janela',
    desc: 'Em casa, a chuva escorrendo no vidro.',
    cor: ['#1a2333', '#5a6f8f'],
    camadas: [
      ['chuva-janela', 0.9],
      ['chuva-leve', 0.3],
    ],
  },
  {
    id: 'templo',
    foto: 'photo-1758647533664-9aefd77dd787',
    autor: 'Honney Artkongharn',
    nome: 'Templo',
    desc: 'Silêncio de templo, sinos de vento e a tigela tibetana.',
    cor: ['#3a2410', '#b88a3a'],
    camadas: [
      ['templo', 0.7],
      ['sinos-vento', 0.3],
      ['tigela', 0.3],
    ],
  },
  {
    id: 'oceano',
    foto: 'photo-1698551007683-7226dc6f4e85',
    autor: 'Oliver Tsappis',
    nome: 'Oceano profundo',
    desc: "Debaixo d'água, com o canto das baleias.",
    cor: ['#061c33', '#1d5a8a'],
    camadas: [
      ['fundo-mar', 0.8],
      ['baleias', 0.55],
    ],
  },
  {
    id: 'veleiro',
    foto: 'photo-1725412625923-4cd8aa78c040',
    autor: 'Leslie Cross',
    nome: 'Veleiro em alto-mar',
    desc: 'O casco rangendo, as velas e o mar.',
    cor: ['#0f2a40', '#4a86a8'],
    camadas: [
      ['veleiro', 0.8],
      ['mar', 0.35],
    ],
  },
  {
    id: 'caverna',
    foto: 'photo-1532449637670-ba23a300b8ff',
    autor: 'Jared Rice',
    nome: 'Gotas na caverna',
    desc: 'Gotas pingando num lugar fresco e silencioso.',
    cor: ['#14161f', '#3d4a5c'],
    camadas: [
      ['gotas', 0.85],
      ['ruido-marrom', 0.15],
    ],
  },
  {
    id: 'vila',
    foto: 'photo-1725477038986-8caac4022c7e',
    autor: 'Achim Ruhnau',
    nome: 'Noite no interior',
    desc: 'Uma vila tranquila à noite, longe da cidade.',
    cor: ['#121a2a', '#3d5170'],
    camadas: [
      ['noite-vila', 0.85],
      ['coruja', 0.25],
    ],
  },
  {
    id: 'sono-profundo',
    foto: 'photo-1499578124509-1611b77778c8',
    autor: 'Ganapathy Kumar',
    nome: 'Sono profundo',
    desc: 'Ruído marrom com ondas binaurais delta. Use fone de ouvido.',
    cor: ['#120c26', '#3b2a7a'],
    camadas: [
      ['ruido-marrom', 0.55],
      ['binaural-delta', 0.45],
    ],
  },
  {
    id: 'foco-calmo',
    foto: 'photo-1768069853451-4f6ad57d6917',
    autor: 'Nejc Soklič',
    nome: 'Foco tranquilo',
    desc: 'Ruído rosa com ondas alfa, para estudar ou relaxar. Use fone.',
    cor: ['#1a1030', '#6a4cf0'],
    camadas: [
      ['ruido-rosa', 0.4],
      ['binaural-alpha', 0.45],
    ],
  },
];
const MEDIT_HUMOR = [
  [1, 'Agitado'],
  [2, 'Tenso'],
  [3, 'Neutro'],
  [4, 'Calmo'],
  [5, 'Em paz'],
];

const meditCfg = () => {
  const c = { voz: true, tons: true, vib: true, som: 'silencio', vol: 0.7, ...(store.get(MEDIT_CFG, {}) || {}) };
  c.som = { tigela: 'tigelas', marrom: 'ruido-marrom', vento: 'floresta' }[c.som] || c.som; // nomes antigos
  return c;
};
const meditSalvarCfg = (c) => store.set(MEDIT_CFG, c);
// cada sessão guarda de quem é (u): no mesmo aparelho podem entrar contas diferentes
const meditDono = (x) => !x.u || !S.user || x.u === S.user.id;
function meditHist() {
  return (store.get(MEDIT_KEY, []) || []).filter((x) => x && x.d && x.m > 0 && meditDono(x));
}
const meditDia = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
function meditResumo() {
  const h = meditHist();
  const porDia = {};
  h.forEach((x) => (porDia[meditDia(x.d)] = (porDia[meditDia(x.d)] || 0) + x.m));
  // sequência: dias seguidos com meditação, contando de hoje (ou de ontem, se hoje ainda não meditou)
  let seq = 0;
  const d = new Date();
  if (!porDia[meditDia(d)]) d.setDate(d.getDate() - 1);
  while (porDia[meditDia(d)]) {
    seq++;
    d.setDate(d.getDate() - 1);
  }
  const semana = [];
  for (let i = 6; i >= 0; i--) {
    const x = new Date();
    x.setDate(x.getDate() - i);
    semana.push({ dia: x, m: porDia[meditDia(x)] || 0 });
  }
  return {
    seq,
    semana,
    min7: Math.round(semana.reduce((a, x) => a + x.m, 0)),
    total: Math.round(h.reduce((a, x) => a + x.m, 0)),
    sessoes: new Set(h.map((x) => x.k || x.d)).size,
  };
}

/* ---------- sons (Web Audio), compostos para a Nexos e gerados no aparelho ----------
   Respiração: acorde quente que se abre ao inspirar (Ré maior) e se fecha ao soltar (Si menor), com um sino suave
   marcando cada troca. Tigela: parciais de tigela tibetana em pares levemente desafinados, que fazem o batimento
   natural do metal. Tudo passa por uma sala com eco (reverberação) para soar acústico. */
const MED_AUDIO = { c: null, mestre: null, rev: null, fundo: null, fundoTimer: null, agendar: null };
function medIR(c, seg) {
  const n = Math.floor(c.sampleRate * seg),
    pre = Math.floor(c.sampleRate * 0.025),
    b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let lp = 0;
    for (let i = pre; i < n; i++) {
      const x = (i - pre) / (n - pre);
      lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.42 * x); // a cauda vai ficando mais escura, como numa sala
      d[i] = lp * Math.pow(1 - x, 2.4) * 1.6;
    }
  }
  return b;
}
function medMontar(c) {
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 3;
  comp.attack.value = 0.01;
  comp.release.value = 0.4;
  comp.connect(c.destination);
  const mestre = c.createGain();
  mestre.gain.value = 0.9;
  mestre.connect(comp);
  const rev = c.createConvolver();
  rev.buffer = medIR(c, 4);
  const rg = c.createGain();
  rg.gain.value = 0.5;
  rev.connect(rg).connect(comp);
  Object.assign(MED_AUDIO, { c, mestre, rev });
}
function medCtx() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  if (!MED_AUDIO.c) medMontar(new C());
  if (MED_AUDIO.c.state === 'suspended') MED_AUDIO.c.resume().catch(() => {});
  return MED_AUDIO.c;
}
// manda o som para a saída direta e para a sala (eco), com posição no espaço
function medSaida(no, seco = 1, sala = 0.4, pan = 0, dest = null) {
  const c = MED_AUDIO.c;
  let x = no;
  if (pan && c.createStereoPanner) {
    const p = c.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    no.connect(p);
    x = p;
  }
  const a = c.createGain(),
    b = c.createGain();
  a.gain.value = seco;
  b.gain.value = sala;
  x.connect(a).connect(dest || MED_AUDIO.mestre);
  x.connect(b).connect(MED_AUDIO.rev);
}
// gravações reais (créditos e licenças em app/sons/CREDITOS.txt)
const MED_GRAVADOS = Object.fromEntries(MED_CAT.map(([k]) => [k, `/app/sons/${k}.mp3`]));
// sons com eventos isolados (um pio, um trovão): uma voz só, para não duplicar o evento
const MED_ESPARSOS = new Set([
  'coruja',
  'baleias',
  'gaivotas',
  'trovoada',
  'sinos-vento',
  'tigela',
  'barco-remo',
  'sapos',
]);
const medBufGrav = {};
function medCarregarGravado(c, k) {
  if (medBufGrav[k] && medBufGrav[k].c === c) return medBufGrav[k].p;
  const p = fetch(MED_GRAVADOS[k])
    .then((r) => {
      if (!r.ok) throw new Error('som');
      return r.arrayBuffer();
    })
    .then((ab) => new Promise((ok, er) => c.decodeAudioData(ab, ok, er)));
  medBufGrav[k] = { c, p };
  p.then(
    (b) => medBufGrav[k] && medBufGrav[k].p === p && (medBufGrav[k].b = b),
    () => delete medBufGrav[k],
  );
  return p;
}
// uma camada gravada tocando em laço, com fusão suave entre o fim e o começo e volume próprio
function medCamada(k, vol = 1, dest = null) {
  const c = medCtx();
  const g = c.createGain(),
    cam = { k, g, fontes: [], timer: null, vivo: true };
  g.gain.setValueAtTime(0.0001, c.currentTime);
  g.gain.linearRampToValueAtTime(Math.max(0.0001, vol), c.currentTime + 2.5);
  g.connect(dest || MED_AUDIO.mestre);
  // ondas binaurais: um tom em cada ouvido, com a diferença na frequência da onda (gerado aqui, sem emendas)
  const bi = { 'binaural-delta': 2, 'binaural-theta': 6, 'binaural-alpha': 10 }[k];
  if (bi) {
    const m = c.createChannelMerger(2),
      t = c.currentTime;
    [0, bi].forEach((d, ch) => {
      const o = c.createOscillator(),
        og = c.createGain();
      o.frequency.value = 180 + d;
      og.gain.value = 0.12;
      o.connect(og).connect(m, 0, ch);
      o.start(t);
      cam.fontes.push(o);
    });
    m.connect(g);
    cam.pronto = Promise.resolve();
  } else
    cam.pronto = medCarregarGravado(c, k).then((buf) => {
      if (!cam.vivo) return;
      // som contínuo: em vez de repetir do começo, cada trecho começa num ponto sorteado da gravação, com
      // andamento levemente diferente, e duas vozes desencontradas se misturam (sons esparsos usam uma voz só).
      // Assim o ouvido não acha o padrão da repetição.
      const D = buf.duration,
        esparso = MED_ESPARSOS.has(k),
        vozes = esparso ? 1 : 2,
        ganhoVoz = vozes === 2 ? 0.74 : 1,
        curva = (sobe) => {
          const n = 64,
            a = new Float32Array(n);
          for (let i = 0; i < n; i++) {
            const x = i / (n - 1);
            a[i] = Math.max(0.0001, (sobe ? Math.sin((x * Math.PI) / 2) : Math.cos((x * Math.PI) / 2)) * ganhoVoz);
          }
          return a;
        };
      const prox = Array.from({ length: vozes }, (_, i) => c.currentTime + 0.05 + (i ? Math.min(D * 0.45, 9) : 0));
      const trecho = (t) => {
        const L =
            D <= 20 ? D * (0.6 + Math.random() * 0.3) : Math.min(D * 0.85, 18 + Math.random() * Math.min(40, D * 0.5)),
          XF = Math.min(4, L / 3),
          ini = Math.random() * Math.max(0, D - L),
          vel = 0.97 + Math.random() * 0.06,
          dur = L / vel,
          src = c.createBufferSource(),
          v = c.createGain();
        src.buffer = buf;
        src.playbackRate.value = vel;
        v.gain.setValueCurveAtTime(curva(true), t, XF);
        v.gain.setValueAtTime(ganhoVoz, t + XF + 0.001);
        v.gain.setValueCurveAtTime(curva(false), t + dur - XF, XF);
        src.connect(v).connect(g);
        src.start(t, ini, L + 0.05);
        cam.fontes.push(src);
        if (cam.fontes.length > 8) cam.fontes.shift();
        return t + dur - XF;
      };
      cam.agendar = (ate) => {
        for (let i = 0; i < vozes; i++) while (prox[i] < ate) prox[i] = trecho(prox[i]);
      };
      cam.agendar(c.currentTime + 2);
      cam.timer = setInterval(() => cam.vivo && cam.agendar(c.currentTime + 2), 400);
    });
  cam.pronto.catch(() => {});
  cam.vol = (v, tau = 0.12) => {
    try {
      g.gain.cancelScheduledValues(c.currentTime);
      g.gain.setTargetAtTime(Math.max(0.0001, v), c.currentTime, tau);
    } catch {}
  };
  cam.parar = (fade = 1.5) => {
    cam.vivo = false;
    clearInterval(cam.timer);
    try {
      g.gain.cancelScheduledValues(c.currentTime);
      g.gain.setValueAtTime(g.gain.value, c.currentTime);
      g.gain.linearRampToValueAtTime(0.0001, c.currentTime + fade);
    } catch {}
    setTimeout(
      () => {
        cam.fontes.forEach((s) => {
          try {
            s.stop();
          } catch {}
        });
        try {
          g.disconnect();
        } catch {}
      },
      fade * 1000 + 200,
    );
  };
  return cam;
}
const medBufs = {};
function medRuidoBuf(c, tipo, seg = 6) {
  const chave = tipo + seg + c.sampleRate;
  if (medBufs[chave] && medBufs[chave].c === c) return medBufs[chave].b;
  const n = Math.floor(c.sampleRate * seg),
    buf = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let ult = 0,
      b0 = 0,
      b1 = 0,
      b2 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (tipo === 'marrom') {
        ult = (ult + 0.02 * w) / 1.02;
        d[i] = ult * 3.5;
      } else if (tipo === 'rosa') {
        b0 = 0.99765 * b0 + w * 0.099;
        b1 = 0.963 * b1 + w * 0.2965;
        b2 = 0.57 * b2 + w * 1.0526;
        d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.12;
      } else if (tipo === 'gota') {
        d[i] = w * Math.exp(-i / (c.sampleRate * 0.0035));
      } else d[i] = w;
    }
  }
  medBufs[chave] = { c, b: buf };
  return buf;
}
function medFonte(c, tipo, seg, loop = true) {
  const s = c.createBufferSource();
  s.buffer = medRuidoBuf(c, tipo, seg);
  s.loop = loop;
  return s;
}
// sino suave (lembra uma kalimba): marca o começo de cada fase
function medChime(f, t0, vol = 1, pan = 0) {
  const c = MED_AUDIO.c,
    g = c.createGain();
  [
    [1, 0.15, 2.4],
    [2.01, 0.035, 1.1],
    [5.43, 0.016, 0.35],
  ].forEach(([r, a, d]) => {
    const o = c.createOscillator(),
      og = c.createGain();
    o.type = 'sine';
    o.frequency.value = f * r;
    og.gain.setValueAtTime(0.0001, t0);
    og.gain.exponentialRampToValueAtTime(a * vol, t0 + 0.006);
    og.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(og).connect(g);
    o.start(t0);
    o.stop(t0 + d + 0.05);
  });
  medSaida(g, 0.75, 0.55, pan);
}
// acorde quente que acompanha a fase inteira: abre ao inspirar e fecha ao soltar
const MED_ACORDE_IN = [146.83, 220, 293.66, 369.99, 440];
const MED_ACORDE_OUT = [123.47, 185, 246.94, 293.66, 369.99];
function medPad(notas, dur, abre, t0, vol = 1) {
  const c = MED_AUDIO.c,
    f = c.createBiquadFilter(),
    g = c.createGain(),
    pico = 0.07 * vol;
  f.type = 'lowpass';
  f.Q.value = 0.5;
  f.frequency.setValueAtTime(abre ? 320 : 1900, t0);
  f.frequency.exponentialRampToValueAtTime(abre ? 1900 : 300, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(pico, t0 + Math.min(1.6, dur * 0.45));
  g.gain.setValueAtTime(pico, t0 + dur * 0.72);
  g.gain.linearRampToValueAtTime(0.0001, t0 + dur + 0.9);
  f.connect(g);
  medSaida(g, 0.7, 0.75);
  notas.forEach((fr, i) =>
    [-7, 7].forEach((ct) => {
      const o = c.createOscillator(),
        og = c.createGain();
      o.type = i === 0 ? 'triangle' : 'sawtooth';
      o.frequency.value = fr;
      o.detune.value = ct + (Math.random() * 4 - 2);
      og.gain.value = i === 0 ? 0.55 : 0.14;
      o.connect(og).connect(f);
      o.start(t0);
      o.stop(t0 + dur + 1);
    }),
  );
}
// tigela tibetana: golpe + parciais em pares desafinados (batimento) com decaimento longo
function medTigela(base = 196, t0, vol = 1, dest = null, pan = 0) {
  const c = MED_AUDIO.c,
    g = c.createGain();
  [
    [1, 0.13, 12],
    [2.71, 0.07, 9],
    [5.12, 0.032, 6],
    [8.27, 0.014, 3.5],
  ].forEach(([r, a, d], k) =>
    [0, 0.7 + k * 0.45].forEach((dt, j) => {
      const o = c.createOscillator(),
        og = c.createGain();
      o.type = 'sine';
      o.frequency.value = base * r + dt;
      og.gain.setValueAtTime(0.0001, t0);
      og.gain.exponentialRampToValueAtTime(a * vol * (j ? 0.8 : 1), t0 + 0.01);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(og).connect(g);
      o.start(t0);
      o.stop(t0 + d + 0.1);
    }),
  );
  const n = medFonte(c, 'branco', 1, false),
    bp = c.createBiquadFilter(),
    ng = c.createGain();
  bp.type = 'bandpass';
  bp.frequency.value = base * 6;
  bp.Q.value = 1.2;
  ng.gain.setValueAtTime(0.06 * vol, t0);
  ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.04);
  n.connect(bp).connect(ng).connect(g);
  n.start(t0);
  n.stop(t0 + 0.06);
  medSaida(g, 0.7, 0.6, pan, dest);
}
// guias da respiração (t0 permite agendar adiantado)
function medTom(sobe, dur, vol = 1, t0) {
  const c = medCtx();
  if (!c || dur <= 0) return;
  t0 = t0 ?? c.currentTime;
  medChime(sobe ? 880 : 659.25, t0, 0.9 * vol, sobe ? -0.15 : 0.15);
  medPad(sobe ? MED_ACORDE_IN : MED_ACORDE_OUT, dur, sobe, t0, vol);
}
function medToque(vol = 1, t0) {
  const c = medCtx();
  if (!c) return;
  medChime(1174.66, t0 ?? c.currentTime, 0.32 * vol);
}
// sino de início e fim: a tigela tibetana gravada (se já carregou) ou a nossa tigela composta
function medSino(vol = 1, t0) {
  const c = medCtx();
  if (!c) return;
  t0 = t0 ?? c.currentTime;
  const b = medBufGrav.tigela && medBufGrav.tigela.c === c && medBufGrav.tigela.b;
  if (!b) return medTigela(196, t0, vol);
  const s = c.createBufferSource(),
    g = c.createGain(),
    dur = Math.min(10, b.duration);
  s.buffer = b;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(0.9 * vol, t0 + 0.05);
  g.gain.setValueAtTime(0.9 * vol, t0 + dur - 4);
  g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
  s.connect(g);
  medSaida(g, 0.8, 0.35);
  s.start(t0);
  s.stop(t0 + dur + 0.1);
}
// deixa a tigela gravada pronta para o sino
function medPrepararSino() {
  const c = medCtx();
  if (!c) return;
  medCarregarGravado(c, 'tigela').catch(() => {});
}
function medFundoParar(fade = 1.5) {
  const c = MED_AUDIO.c;
  clearInterval(MED_AUDIO.fundoTimer);
  MED_AUDIO.fundoTimer = null;
  MED_AUDIO.agendar = null;
  if (!c || !MED_AUDIO.fundo) return;
  const g = MED_AUDIO.fundo;
  try {
    g.gain.cancelScheduledValues(c.currentTime);
    g.gain.setValueAtTime(g.gain.value, c.currentTime);
    g.gain.linearRampToValueAtTime(0.0001, c.currentTime + fade);
  } catch {}
  setTimeout(
    () => {
      (g._pare || []).forEach((s) => {
        try {
          s.stop();
        } catch {}
      });
      if (g._cam) g._cam.parar(0.05);
      try {
        g.disconnect();
      } catch {}
    },
    fade * 1000 + 200,
  );
  MED_AUDIO.fundo = null;
}
// sons de fundo: camadas contínuas + eventos agendados (gotas, ondas, rajadas, tigelas)
function medFundo(tipo, vol = 0.7) {
  medFundoParar(0.6);
  const c = medCtx();
  if (!c || !tipo || tipo === 'silencio') return;
  const t0 = c.currentTime,
    g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol * 0.55, t0 + 3); // o fundo fica uns 8 dB abaixo da guia da respiração
  g.connect(MED_AUDIO.mestre);
  let prox = t0 + 0.2,
    agendar = null;
  if (MED_GRAVADOS[tipo]) {
    g._cam = medCamada(tipo, 1, g); // gravação de verdade, em laço
  } else if (tipo === 'tigelas') {
    const notas = [174.61, 196, 220, 261.63, 293.66];
    agendar = (ate) => {
      while (prox < ate) {
        medTigela(
          notas[Math.floor(Math.random() * notas.length)],
          prox,
          0.55 + Math.random() * 0.3,
          g,
          Math.random() * 1.2 - 0.6,
        );
        prox += 9 + Math.random() * 9;
      }
    };
  }
  MED_AUDIO.fundo = g;
  MED_AUDIO.agendar = agendar;
  if (agendar) agendar(c.currentTime + 2);
  if (agendar) {
    MED_AUDIO.fundoTimer = setInterval(() => MED_AUDIO.agendar && MED_AUDIO.agendar(MED_AUDIO.c.currentTime + 2), 400);
  }
}
let medVozEscolhida;
function medFalar(t) {
  if (!window.speechSynthesis) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'pt-BR';
    if (medVozEscolhida === undefined) {
      const vs = speechSynthesis.getVoices().filter((v) => /^pt(-|_)BR/i.test(v.lang));
      medVozEscolhida = vs.find((v) => /Luciana|Francisca|Google|Natural/i.test(v.name)) || vs[0] || null;
    }
    if (medVozEscolhida) u.voice = medVozEscolhida;
    u.rate = 0.86;
    u.pitch = 0.95;
    u.volume = 0.95;
    speechSynthesis.speak(u);
  } catch {}
}
const medCalar = () => {
  try {
    speechSynthesis.cancel();
  } catch {}
};
const medVibrar = (p) => {
  try {
    if (navigator.vibrate) navigator.vibrate(p);
  } catch {}
};

/* ---------- telas ---------- */
const medCard = (href, titulo, sub, extra = '', cls = '') =>
  `<a class="med-card ${cls}" href="${href}"><span class="med-card-ic">${MEDIT_IC}</span><span class="med-card-tx"><b>${esc(titulo)}</b><small>${sub}</small>${extra}</span>${I.chev}</a>`;

/** #/meditacao (início), #/meditacao/<id> (sessão ou respiração) e #/meditacao/livre */
// todas as opções da meditação (respiração, sessões guiadas, sons sem fim, sons da natureza, personalizar e livre);
// usada na tela da Meditação e na de Pernas para cima, antes de dormir
function medOpcoesHTML() {
  const grupos = [...new Set(MEDIT_SESSOES.map((x) => x.grupo))];
  return `    <p class="sec-lbl">Respiração guiada</p>
    <div class="med-resp">${MEDIT_RESP.map(
      (x) =>
        `<a href="#/meditacao/${x.id}" class="med-resp-c"><span class="med-resp-anel"><i></i></span><b>${esc(x.nome)}</b><small>${esc(x.resumo)}</small></a>`,
    ).join('')}</div>
    <p class="tiny dim" style="margin-top:6px">Com som: o tom sobe para inspirar e desce para soltar. Dá para fazer de olhos fechados.</p>
    ${grupos
      .map(
        (g) =>
          `<p class="sec-lbl">${esc(g)}</p><div class="stack">${MEDIT_SESSOES.filter((x) => x.grupo === g)
            .map((x) => medCard(`#/meditacao/${x.id}`, x.nome, `${x.min} min · ${esc(x.desc)}`))
            .join('')}</div>`,
      )
      .join('')}
    <p class="sec-lbl">Sessões infinitas</p>
    <p class="tiny dim" style="margin:-4px 0 10px">Tocam a noite inteira, sem repetir e sem parar. A mistura muda devagar, como na natureza.</p>
    <div class="med-pz">${MED_INFINITAS.map((x) => {
      const b = MED_PAISAGENS.find((y) => y.id === x.base);
      return `<a href="#/meditacao/i-${x.id}" class="med-pz-c" style="--c1:${b.cor[0]};--c2:${b.cor[1]}"><img class="med-pz-img" src="${medFoto(b, 420)}" alt="" loading="lazy" onerror="this.remove()"><span class="med-pz-ic">${I.play}</span><span class="med-pz-inf">Sem fim</span><b>${esc(x.nome)}</b><small>${esc(x.desc)}</small></a>`;
    }).join('')}</div>
    <p class="sec-lbl">Sons da natureza</p>
    <p class="tiny dim" style="margin:-4px 0 10px">Paisagens sonoras sem voz, para ouvir deitado, relaxar ou dormir.</p>
    <div class="med-pz">${MED_PAISAGENS.map(
      (x) =>
        `<a href="#/meditacao/p-${x.id}" class="med-pz-c" style="--c1:${x.cor[0]};--c2:${x.cor[1]}"><img class="med-pz-img" src="${medFoto(x, 420)}" alt="" loading="lazy" onerror="this.remove()"><span class="med-pz-ic">${I.play}</span><b>${esc(x.nome)}</b><small>${esc(x.camadas.map((c) => medNomeSom(c[0])).join(' · '))}</small></a>`,
    ).join('')}</div>
    <div class="stack" style="margin-top:10px">${medCard('#/meditacao/mix', 'Personalize seu som', `Combine até 6 dos ${MED_CAT.length} sons e ajuste o volume de cada um.`)}</div>
    <details class="med-todos"><summary>Todos os sons (${MED_CAT.length})</summary>${[
      ...new Set(MED_CAT.map((x) => x[2])),
    ]
      .map(
        (gr) =>
          `<p class="med-todos-g">${esc(gr)}</p><div class="med-chips2">${MED_CAT.filter((x) => x[2] === gr)
            .map((x) => `<a class="med-chip2" href="#/meditacao/som-${x[0]}">${esc(x[1])}</a>`)
            .join('')}</div>`,
      )
      .join('')}</details>
    <p class="sec-lbl">No seu tempo</p><div class="stack">${medCard('#/meditacao/livre', 'Meditação livre', 'Escolha o tempo, o som de fundo e o sino de intervalo. Sem voz.')}</div>`;
}
async function viewMeditacao(id) {
  if (id === 'estatisticas') return meditEstatisticas();
  if (!id) meditSincronizar().catch(() => {});
  if (id === 'mix') return medPaisagem(null);
  if (id && id.startsWith('i-')) {
    const inf = MED_INFINITAS.find((x) => 'i-' + x.id === id);
    const b = inf && MED_PAISAGENS.find((x) => x.id === inf.base);
    if (inf) return medPaisagem({ ...inf, id: 'i-' + inf.id, cor: b.cor, foto: b.foto, infinita: true });
  }
  if (id && id.startsWith('p-')) {
    const pz = MED_PAISAGENS.find((x) => 'p-' + x.id === id);
    if (pz) return medPaisagem(pz);
  }
  if (id && id.startsWith('som-') && MED_GRAVADOS[id.slice(4)])
    return medPaisagem({
      id,
      nome: medNomeSom(id.slice(4)),
      som: true,
      cor: ['#151a2e', '#3b4a7a'],
      foto: medPzDoGrupo(id.slice(4)).foto,
      autor: medPzDoGrupo(id.slice(4)).autor,
      camadas: [[id.slice(4), 0.85]],
    });
  if (id === 'livre')
    return meditSessao({ id: 'livre', grupo: 'Meditação livre', nome: 'Meditação livre', livre: true });
  const r = id && MEDIT_RESP.find((x) => x.id === id);
  if (r) return meditSessao({ ...r, grupo: 'Respiração', tipoResp: true });
  const s = id && MEDIT_SESSOES.find((x) => x.id === id);
  if (s) return meditSessao(s);
  const R = meditResumo();
  const h = new Date().getHours();
  const sug = h < 11 ? 'manha' : h >= 21 || h < 4 ? 'dormir' : h >= 17 ? 'recuperar' : 'acalmar';
  const sugS = MEDIT_SESSOES.find((x) => x.id === sug);
  const maxS = Math.max(10, ...R.semana.map((x) => x.m));
  $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a>
    <div class="med-topo">
      <div class="med-topo-cab"><span class="med-logo">${MEDIT_IC}</span><div><p class="med-eyebrow">Bem-estar</p><h1>Meditação</h1></div></div>
      <a class="med-stats" href="#/meditacao/estatisticas" style="color:inherit">
        <div><b>${R.seq}</b><span>${R.seq === 1 ? 'dia seguido' : 'dias seguidos'}</span></div>
        <div><b>${R.min7}</b><span>min nesta semana</span></div>
        <div><b>${R.total}</b><span>min no total</span></div>
      </a>
      <div class="med-semana-g">${R.semana
        .map(
          (x) =>
            `<div class="${x.m ? 'on' : ''}"><i style="height:${Math.max(6, (x.m / maxS) * 100)}%"></i><span>${DSEM[x.dia.getDay()].slice(0, 1)}</span></div>`,
        )
        .join('')}</div>
      <a class="med-ver-st" href="#/meditacao/estatisticas">Ver estatísticas e conquistas ${I.chev}</a>
    </div>
    ${(() => {
      const dd = meditDoDia();
      return dd.id === sugS.id
        ? ''
        : `<a class="med-sug med-dodia" href="#/meditacao/${dd.id}"><span class="med-sug-play">${MEDIT_IC}</span><span><small>MEDITAÇÃO DO DIA</small><b>${esc(dd.nome)}</b><em>${dd.min} min · ${esc(dd.grupo.toLowerCase())}</em></span></a>`;
    })()}
    <a class="med-sug" href="#/meditacao/${sugS.id}"><span class="med-sug-play">${I.play}</span><span><small>${h < 11 ? 'PARA COMEÇAR O DIA' : h >= 21 || h < 4 ? 'PARA ESTA NOITE' : h >= 17 ? 'DEPOIS DO TREINO' : 'PARA AGORA'}</small><b>${esc(sugS.nome)}</b><em>${sugS.min} min · guiada por voz</em></span></a>
    ${medOpcoesHTML()}
    <p class="tiny dim" style="margin-top:18px">Use fone de ouvido para a melhor experiência. A meditação ajuda no bem-estar e não substitui acompanhamento de saúde. Se sentir tontura, volte a respirar no seu ritmo natural.</p>`;
}

function meditSessao(s) {
  const cfg = meditCfg();
  const st = {
    t: 0,
    rodando: false,
    feito: 0,
    min: s.padrao || s.min || 10,
    intervalo: store.get('nx-medit-int', 0),
    fase: '',
    ciclo: -1,
    k: Date.now().toString(36),
    fim: false,
    olhos: false,
  };
  let timer = null,
    lock = null,
    ultimo = 0,
    falados = new Set();
  const total = () => st.min * 60;
  medPrepararSino();
  const opcoesMin = s.livre ? [3, 5, 10, 15, 20, 30] : s.mins || null;
  const chip = (on, attr, txt) => `<button class="med-chip${on ? ' on' : ''}" ${attr}>${txt}</button>`;
  $app.innerHTML = `<div class="med-play" id="m-raiz">
    <div class="med-play-top"><a class="med-x" href="#/meditacao" aria-label="Voltar">${I.back}</a><div class="grow" style="min-width:0"><p class="med-eyebrow">${esc(s.grupo)}</p><h1>${esc(s.nome)}</h1></div><button class="med-x" id="m-olhos" aria-label="Modo olhos fechados" title="Olhos fechados"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 10c2.5 3 5.5 4.5 9 4.5s6.5-1.5 9-4.5M7 13.5 5.5 16M12 14.5V17M17 13.5l1.5 2.5"/></svg></button></div>
    ${s.desc ? `<p class="med-desc">${esc(s.desc)}</p>` : ''}
    <div class="med-antes" id="m-antes"><span>Antes de começar, como você está?</span><div class="med-chips">${MEDIT_HUMOR.map(([v, l]) => chip(false, `data-ha="${v}"`, l)).join('')}</div></div>
    <div class="med-palco"><span class="med-onda o1"></span><span class="med-onda o2"></span><div class="med-circ" id="m-circ"></div><div class="med-centro"><div class="med-fase" id="m-fase">Pronto</div><div class="med-conta" id="m-conta"></div></div></div>
    <p class="med-fala" id="m-fala">${esc(s.roteiro ? s.roteiro[0][1] : s.livre ? 'Sente-se confortável, feche os olhos e apenas respire. O sino avisa o fim.' : 'Siga o som e o círculo. Quando o tom sobe, inspire. Quando desce, solte o ar.')}</p>
    <div class="med-barra"><i id="m-prog"></i></div>
    <div class="med-tempo-l"><span id="m-ja">0:00</span><span id="m-tempo"></span></div>
    <div class="med-ctrl"><button class="med-bt2" id="m-rec" aria-label="Recomeçar"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button>
      <button class="med-bt" id="m-play" aria-label="Começar">${I.play}</button>
      <button class="med-bt2" id="m-som" aria-label="Som de fundo"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></button></div>
    <div class="med-opc" id="m-opc">
      ${opcoesMin ? `<div class="med-opc-l"><span>Duração</span><div class="med-chips" id="m-min">${opcoesMin.map((m) => chip(m === st.min, `data-min="${m}"`, `${m} min`)).join('')}</div></div>` : ''}
      ${
        s.livre
          ? `<div class="med-opc-l"><span>Sino de intervalo</span><div class="med-chips" id="m-int">${[0, 1, 5]
              .map((m) => chip(m === st.intervalo, `data-int="${m}"`, m ? `a cada ${m} min` : 'só no fim'))
              .join('')}</div></div>`
          : ''
      }
      <div class="med-opc-l"><span>Som de fundo</span><div class="med-chips" id="m-sons">${MEDIT_SONS.map(([k, l]) => chip(cfg.som === k, `data-som="${k}"`, l)).join('')}</div></div>
      <div class="med-opc-l"><span>Guia</span><div class="med-chips">
        ${s.roteiro || s.tipoResp ? chip(cfg.voz, 'data-tg="voz"', 'Voz') : ''}
        ${s.resp || s.tipoResp ? chip(cfg.tons, 'data-tg="tons"', 'Sons da respiração') : ''}
        ${'vibrate' in navigator ? chip(cfg.vib, 'data-tg="vib"', 'Vibração') : ''}
      </div></div>
    </div>
    <div class="med-escuro" id="m-escuro" hidden><div class="med-circ" id="m-circ2"></div><p id="m-fase2"></p><small>Toque para sair do modo olhos fechados</small></div>
  </div>`;
  const tela = {};
  $app._med = tela;
  const el = (x) => document.getElementById(x);
  // humor antes da sessão (opcional): nas estatísticas, compara com o de depois
  el('m-antes')
    .querySelectorAll('[data-ha]')
    .forEach(
      (b) =>
        (b.onclick = () => {
          st.ha = +b.dataset.ha;
          el('m-antes')
            .querySelectorAll('[data-ha]')
            .forEach((x) => x.classList.toggle('on', x === b));
        }),
    );
  const minha = () => $app._med === tela && !!el('m-raiz');
  const fmt = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
  const pintarTempo = () => {
    el('m-tempo').textContent = s.semFim && st.t >= total() ? '' : '-' + fmt(Math.max(0, total() - st.t));
    el('m-ja').textContent = fmt(st.t);
    el('m-prog').style.width = `${Math.min(100, (st.t / total()) * 100)}%`;
  };
  pintarTempo();
  const pedirTela = async () => {
    try {
      if ('wakeLock' in navigator && !lock) {
        lock = await navigator.wakeLock.request('screen');
        lock.addEventListener('release', () => (lock = null));
      }
    } catch {}
  };
  const soltarTela = () => {
    try {
      if (lock) lock.release();
    } catch {}
    lock = null;
  };
  // padrão da respiração: lista de fases [nome, chave, segundos]
  const padrao = (() => {
    if (!s.resp) return null;
    const [a, b, c, d] = s.resp;
    const L = s.dupla
      ? [
          ['Inspire', 'in', a * 0.65],
          ['Mais um pouco', 'in2', a * 0.35],
          ['Solte devagar', 'out', c],
        ]
      : [
          ['Inspire', 'in', a],
          ['Segure', 'cheio', b],
          ['Solte o ar', 'out', c],
          ['Segure', 'vazio', d],
        ];
    return L.filter((x) => x[2] > 0);
  })();
  const ciclo = padrao ? padrao.reduce((x, f) => x + f[2], 0) : 0;
  const faseEm = (t) => {
    if (!padrao) return null;
    let x = t % ciclo;
    for (let i = 0; i < padrao.length; i++) {
      if (x < padrao[i][2])
        return {
          i,
          n: padrao[i][0],
          k: padrao[i][1],
          dur: padrao[i][2],
          resta: padrao[i][2] - x,
          c: Math.floor(t / ciclo),
        };
      x -= padrao[i][2];
    }
    return null;
  };
  // círculo: muda de tamanho na duração exata da fase (animação suave pelo CSS)
  const escala = { in: 1, in2: 1.08, cheio: 1, out: 0.55, vazio: 0.55 };
  const mexerCirc = (k, dur) => {
    ['m-circ', 'm-circ2'].forEach((id) => {
      const c = el(id);
      if (!c) return;
      c.style.transition = `transform ${dur}s ${k === 'in' || k === 'in2' || k === 'out' ? 'cubic-bezier(.45,.05,.55,.95)' : 'linear'}`;
      c.style.transform = `scale(${escala[k] || 0.8})`;
    });
    el('m-raiz').dataset.fase = k;
  };
  const salvar = () => {
    const m = Math.round((st.t / 60) * 10) / 10;
    if (m - st.feito < 0.5) return;
    meditRegistrar({
      d: new Date().toISOString(),
      m: Math.round((m - st.feito) * 10) / 10,
      s: s.id,
      k: st.k,
      ha: st.ha,
    });
    st.feito = m;
  };
  const botaoPlay = () => {
    el('m-play').innerHTML = st.rodando
      ? '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>'
      : I.play;
    el('m-play').setAttribute('aria-label', st.rodando ? 'Pausar' : 'Começar');
    if (st.rodando && el('m-antes')) el('m-antes').remove();
    el('m-raiz').classList.toggle('rodando', st.rodando);
  };
  const parar = (fim) => {
    clearInterval(timer);
    timer = null;
    st.rodando = false;
    soltarTela();
    salvar();
    medFundoParar(fim ? 4 : 1.2);
    if (!minha()) return medCalar();
    botaoPlay();
    if (!fim) {
      el('m-fase').textContent = 'Pausado';
      el('m-conta').textContent = '';
      return;
    }
    st.fim = true;
    sairOlhos();
    mexerCirc('vazio', 2);
    el('m-fase').textContent = 'Concluído';
    el('m-conta').textContent = '';
    const R = meditResumo();
    el('m-fala').innerHTML =
      `<span class="med-fim"><b>Sessão concluída</b><span>${fmt(st.t)} de meditação · ${R.seq} ${R.seq === 1 ? 'dia seguido' : 'dias seguidos'}</span><span class="med-fim-q">Como você está agora?</span><span class="med-chips med-humor">${MEDIT_HUMOR.map(([v, l]) => `<button class="med-chip" data-humor="${v}">${l}</button>`).join('')}</span></span>`;
    el('m-fala')
      .querySelectorAll('[data-humor]')
      .forEach(
        (b) =>
          (b.onclick = () => {
            meditHumor(st.k, +b.dataset.humor);
            el('m-fala').querySelector('.med-humor').innerHTML = `<span class="med-ok">Anotado. Bom trabalho.</span>`;
          }),
      );
  };
  const guiaFase = (f) => {
    if (cfg.tons) {
      if (f.k === 'in' || f.k === 'in2') medTom(true, f.dur, f.k === 'in2' ? 0.7 : 1);
      else if (f.k === 'out') medTom(false, f.dur);
      else medToque();
    }
    if (cfg.vib) medVibrar(f.k === 'in' ? 60 : f.k === 'out' ? [30, 60, 30] : 25);
    // nos exercícios de respiração, a voz conta as primeiras fases e depois deixa só o som
    if (cfg.voz && s.tipoResp && f.c < 2) medFalar(f.n);
  };
  const tique = () => {
    if (!minha()) {
      parar(false);
      return;
    }
    const agora = performance.now();
    st.t += Math.min(1, (agora - ultimo) / 1000);
    ultimo = agora;
    const f = faseEm(st.t);
    if (f) {
      const chave = f.c * 10 + f.i;
      if (chave !== st.fase) {
        st.fase = chave;
        mexerCirc(f.k, f.resta);
        guiaFase(f);
      }
      el('m-fase').textContent = f.n;
      el('m-conta').textContent = Math.ceil(f.resta);
      el('m-fase2').textContent = f.n;
    } else {
      el('m-fase').textContent = s.livre ? 'Respire' : 'Respire naturalmente';
      el('m-conta').textContent = '';
      el('m-fase2').textContent = '';
      // respiração livre: o círculo pulsa devagar
      const k = Math.floor(st.t / 5) % 2 ? 'out' : 'in';
      if (k !== st.fase) {
        st.fase = k;
        mexerCirc(k === 'in' ? 'livreIn' : 'livreOut', 5);
        ['m-circ', 'm-circ2'].forEach(
          (id) => el(id) && (el(id).style.transform = `scale(${k === 'in' ? 0.86 : 0.74})`),
        );
      }
    }
    if (s.livre && st.intervalo && st.t < total() - 2) {
      const marca = Math.floor(st.t / (st.intervalo * 60));
      if (marca > 0 && marca !== st.ultSino) {
        st.ultSino = marca;
        medSino(0.7);
      }
    }
    (s.roteiro || []).forEach(([seg, txt]) => {
      if (st.t >= seg && !falados.has(seg)) {
        falados.add(seg);
        el('m-fala').textContent = txt;
        if (cfg.voz) medFalar(txt);
      }
    });
    pintarTempo();
    if (st.t >= total() && !st.fim) {
      medSino();
      if (s.semFim) {
        // sono: não acorda a pessoa; os sons de fundo terminam devagar
        st.fim = true;
        salvar();
        medFundoParar(30);
        cfg.tons = false;
        return;
      }
      parar(true);
    }
  };
  const comecar = () => {
    if (st.rodando) return parar(false);
    medCtx();
    if (st.fim || st.t >= total()) {
      st.t = 0;
      st.feito = 0;
      st.fim = false;
      st.fase = '';
      st.k = Date.now().toString(36);
      falados = new Set();
    }
    st.rodando = true;
    botaoPlay();
    pedirTela();
    medFundo(cfg.som, cfg.vol);
    if (st.t === 0) medSino(0.8);
    st.fase = '';
    ultimo = performance.now();
    // começa depois do sino, para dar tempo de se acomodar
    setTimeout(
      () => {
        if (!st.rodando || !minha()) return;
        ultimo = performance.now();
        timer = setInterval(tique, 100);
        tique();
      },
      st.t === 0 ? 1800 : 0,
    );
    if (st.t === 0) {
      el('m-fase').textContent = 'Prepare-se';
      el('m-conta').textContent = '';
    }
  };
  el('m-play').onclick = comecar;
  el('m-rec').onclick = () => {
    const ia = st.rodando;
    if (ia) parar(false);
    st.t = 0;
    st.feito = 0;
    st.fim = false;
    st.fase = '';
    st.ultSino = 0;
    falados = new Set();
    medCalar();
    pintarTempo();
    mexerCirc('vazio', 0.6);
    el('m-fase').textContent = 'Pronto';
    el('m-conta').textContent = '';
    if (s.roteiro) el('m-fala').textContent = s.roteiro[0][1];
    if (ia) comecar();
  };
  el('m-som').onclick = () => el('m-sons').scrollIntoView({ behavior: 'smooth', block: 'center' });
  const raiz = el('m-raiz');
  raiz.addEventListener('click', (e) => {
    const b = e.target.closest('[data-min],[data-int],[data-som],[data-tg]');
    if (!b) return;
    if (b.dataset.min) {
      st.min = +b.dataset.min;
      if (st.t >= total()) st.fim = true;
      raiz.querySelectorAll('[data-min]').forEach((x) => x.classList.toggle('on', x === b));
      pintarTempo();
    } else if (b.dataset.int) {
      st.intervalo = +b.dataset.int;
      store.set('nx-medit-int', st.intervalo);
      raiz.querySelectorAll('[data-int]').forEach((x) => x.classList.toggle('on', x === b));
    } else if (b.dataset.som) {
      cfg.som = b.dataset.som;
      meditSalvarCfg(cfg);
      raiz.querySelectorAll('[data-som]').forEach((x) => x.classList.toggle('on', x === b));
      // toca na hora para a pessoa ouvir (e para de novo se a sessão estiver parada)
      medFundo(cfg.som, cfg.vol);
      if (!st.rodando) setTimeout(() => !st.rodando && medFundoParar(1), 3500);
    } else if (b.dataset.tg) {
      cfg[b.dataset.tg] = !cfg[b.dataset.tg];
      meditSalvarCfg(cfg);
      b.classList.toggle('on', cfg[b.dataset.tg]);
      if (b.dataset.tg === 'voz' && !cfg.voz) medCalar();
    }
  });
  // modo olhos fechados: tela escura, só o círculo bem fraco e o som guiando
  const sairOlhos = () => {
    st.olhos = false;
    const e = el('m-escuro');
    if (e) e.hidden = true;
  };
  el('m-olhos').onclick = () => {
    st.olhos = true;
    el('m-escuro').hidden = false;
    if (!st.rodando) comecar();
  };
  el('m-escuro').onclick = sairOlhos;
  // ao sair da tela, para tudo
  const sair = () => {
    if ($app._med !== tela || !el('m-raiz')) {
      medCalar();
      medFundoParar(0.5);
      soltarTela();
      clearInterval(timer);
      removeEventListener('hashchange', aoTrocar);
    }
  };
  const aoTrocar = () => setTimeout(sair, 50);
  addEventListener('hashchange', aoTrocar);
}

/* ---------- paisagens sonoras e mistura: só sons, sem voz, com temporizador para dormir ---------- */
const MED_MIX_KEY = 'nx-medit-mix';
function medPaisagem(pz) {
  const mix = !pz;
  if (mix) {
    const salvo = store.get(MED_MIX_KEY, null);
    pz = {
      id: 'mix',
      nome: 'Sua mistura',
      desc: 'Adicione sons e ajuste o volume de cada um. A mistura fica salva.',
      cor: ['#1a1240', '#6a4cf0'],
      foto: (MED_PAISAGENS.find((x) => x.id === 'foco-calmo') || {}).foto,
      autor: (MED_PAISAGENS.find((x) => x.id === 'foco-calmo') || {}).autor,
      camadas: Array.isArray(salvo) && salvo.length ? salvo.filter((x) => MED_GRAVADOS[x[0]]) : [['chuva-leve', 0.8]],
    };
  }
  const st = {
    min: pz.infinita ? store.get('nx-medit-inf-min', 0) : store.get('nx-medit-pz-min', 30),
    t: 0,
    rodando: false,
    camadas: pz.camadas.map(([k, v]) => ({ k, v })),
    k: Date.now().toString(36),
    feito: 0,
  };
  let timer = null,
    lock = null,
    ultimo = 0;
  const tela = {};
  $app._med = tela;
  const el = (x) => document.getElementById(x);
  const minha = () => $app._med === tela && !!el('pz-raiz');
  const fmt = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
  const salvarMix = () =>
    mix &&
    store.set(
      MED_MIX_KEY,
      st.camadas.map((c) => [c.k, c.v]),
    );
  const listaHTML = () =>
    st.camadas
      .map(
        (c, i) =>
          `<div class="pz-cam"><span>${esc(medNomeSom(c.k))}</span><input type="range" min="0" max="100" value="${Math.round(c.v * 100)}" data-vol="${i}" aria-label="Volume de ${esc(medNomeSom(c.k))}">${mix ? `<button class="med-x pz-tira" data-tira="${i}" aria-label="Tirar">${I.x}</button>` : ''}</div>`,
      )
      .join('') || '<p class="small" style="color:rgba(255,255,255,.6)">Nenhum som ainda. Toque em adicionar som.</p>';
  $app.innerHTML = `<div class="med-play pz${pz.foto ? ' com-foto' : ''}" id="pz-raiz" style="--c1:${pz.cor[0]};--c2:${pz.cor[1]}">
    ${pz.foto ? `<div class="pz-foto"><img src="${medFoto(pz, 1200)}" alt="" onerror="this.parentNode.remove()"></div>` : ''}
    <div class="pz-aurora"><i></i><i></i><i></i></div>
    <div class="med-play-top"><a class="med-x" href="#/meditacao" aria-label="Voltar">${I.back}</a><div class="grow" style="min-width:0"><p class="med-eyebrow">${mix ? 'Mistura' : pz.infinita ? 'Sessão infinita' : pz.som ? 'Som' : 'Paisagem sonora'}</p><h1>${esc(pz.nome)}</h1></div><button class="med-x" id="pz-olhos" aria-label="Apagar a tela" title="Apagar a tela"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></button></div>
    ${pz.desc ? `<p class="med-desc">${esc(pz.desc)}</p>` : ''}
    <div class="pz-centro"><div class="pz-tempo" id="pz-tempo"></div><div class="pz-sub" id="pz-sub">Deite-se, feche os olhos e só escute</div></div>
    <div class="med-ctrl"><button class="med-bt" id="pz-play" aria-label="Tocar">${I.play}</button></div>
    <div class="med-opc">
      <div class="med-opc-l"><span>Desligar em</span><div class="med-chips">${(pz.infinita
        ? [60, 120, 240, 480, 0]
        : [15, 30, 45, 60, 90, 0]
      )
        .map(
          (m) =>
            `<button class="med-chip${m === st.min ? ' on' : ''}" data-min="${m}">${m ? (m >= 60 && pz.infinita ? m / 60 + ' h' : m + ' min') : 'Sem parar'}</button>`,
        )
        .join('')}</div></div>
      <div class="med-opc-l"><span>${mix ? 'Seus sons' : 'Sons desta paisagem'}</span><div class="pz-lista" id="pz-lista">${listaHTML()}</div>
      ${mix ? '<button class="med-chip" id="pz-add" style="margin-top:10px">+ Adicionar som</button>' : '<a class="med-chip" href="#/meditacao/mix" style="display:inline-block;margin-top:10px">Montar a minha mistura</a>'}</div>
    </div>
    <div class="med-escuro" id="pz-escuro" hidden><p id="pz-esc-t"></p><small>Toque para voltar</small></div>
  </div>`;
  const cams = {};
  const tocarCamadas = () =>
    st.camadas.forEach((c, i) => {
      if (!cams[i]) cams[i] = medCamada(c.k, c.v);
    });
  const pararCamadas = (fade) =>
    Object.keys(cams).forEach((i) => {
      cams[i].parar(fade);
      delete cams[i];
    });
  const salvarHist = () => {
    const m = Math.round((st.t / 60) * 10) / 10;
    if (m - st.feito < 1) return;
    meditRegistrar({ d: new Date().toISOString(), m: Math.round((m - st.feito) * 10) / 10, s: 'pz-' + pz.id, k: st.k });
    st.feito = m;
  };
  const pintar = () => {
    if (!minha()) return;
    const resta = Math.max(0, st.min * 60 - st.t);
    el('pz-tempo').textContent = st.min ? fmt(resta) : st.t ? fmt(st.t) : 'Sem parar';
    el('pz-esc-t').textContent = st.min ? fmt(resta) : '';
    el('pz-play').innerHTML = st.rodando
      ? '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>'
      : I.play;
    el('pz-raiz').classList.toggle('rodando', st.rodando);
  };
  const parar = (fade = 1.5) => {
    clearInterval(timer);
    timer = null;
    st.rodando = false;
    pararCamadas(fade);
    try {
      if (lock) lock.release();
    } catch {}
    lock = null;
    salvarHist();
    pintar();
  };
  const tique = () => {
    if (!minha()) return parar(0.5);
    const agora = performance.now();
    st.t += Math.min(1, (agora - ultimo) / 1000);
    ultimo = agora;
    // sessão infinita: a cada meio minuto, cada som sobe ou desce um pouco, bem devagar (a paisagem "respira")
    if (pz.infinita && !st.sumindo && Math.floor(st.t / 30) !== st.deriva) {
      st.deriva = Math.floor(st.t / 30);
      Object.entries(cams).forEach(
        ([i, c]) => st.camadas[i] && c.vol(st.camadas[i].v * (0.7 + Math.random() * 0.45), 12),
      );
    }
    // no último minuto o som vai sumindo devagar, para não acordar ninguém
    if (st.min && st.t >= st.min * 60 - 60 && !st.sumindo) {
      st.sumindo = true;
      pararCamadas(58);
    }
    if (st.min && st.t >= st.min * 60) {
      parar(0.1);
      st.t = 0;
      st.feito = 0;
      el('pz-sub').textContent = 'Terminou. Bom descanso.';
      el('pz-escuro').hidden = true;
    }
    pintar();
  };
  el('pz-play').onclick = async () => {
    if (st.rodando) return parar(1.2);
    medCtx();
    if (!st.camadas.length) return toast('Adicione pelo menos um som.', true);
    st.rodando = true;
    st.sumindo = false;
    tocarCamadas();
    el('pz-sub').textContent = 'Deite-se, feche os olhos e só escute';
    try {
      if ('wakeLock' in navigator && !lock) lock = await navigator.wakeLock.request('screen');
    } catch {}
    ultimo = performance.now();
    timer = setInterval(tique, 500);
    pintar();
  };
  const raiz = el('pz-raiz');
  raiz.addEventListener('click', (e) => {
    const m = e.target.closest('[data-min]');
    if (m) {
      st.min = +m.dataset.min;
      store.set(pz.infinita ? 'nx-medit-inf-min' : 'nx-medit-pz-min', st.min);
      raiz.querySelectorAll('[data-min]').forEach((x) => x.classList.toggle('on', x === m));
      if (st.min && st.t >= st.min * 60 - 60) st.t = 0;
      return pintar();
    }
    const tr = e.target.closest('[data-tira]');
    if (tr) {
      const i = +tr.dataset.tira;
      const vivos = st.camadas.map((c, j) => cams[j]);
      if (vivos[i]) vivos[i].parar(0.6);
      st.camadas.splice(i, 1);
      vivos.splice(i, 1);
      Object.keys(cams).forEach((j) => delete cams[j]);
      vivos.forEach((c, j) => c && (cams[j] = c));
      salvarMix();
      el('pz-lista').innerHTML = listaHTML();
    }
  });
  raiz.addEventListener('input', (e) => {
    const r = e.target.closest('[data-vol]');
    if (!r) return;
    const i = +r.dataset.vol;
    st.camadas[i].v = r.value / 100;
    if (cams[i]) cams[i].vol(st.camadas[i].v);
    salvarMix();
  });
  const add = el('pz-add');
  if (add)
    add.onclick = () =>
      openSheet(
        `<p class="eyebrow">Mistura</p><div class="h2" style="margin-top:4px">Adicionar som</div>${[
          ...new Set(MED_CAT.map((x) => x[2])),
        ]
          .map(
            (gr) =>
              `<p class="sec-lbl">${esc(gr)}</p><div class="chips wrap">${MED_CAT.filter((x) => x[2] === gr)
                .map(
                  (x) =>
                    `<button class="chip" data-addk="${x[0]}" ${st.camadas.some((c) => c.k === x[0]) ? 'disabled' : ''}>${esc(x[1])}</button>`,
                )
                .join('')}</div>`,
          )
          .join('')}`,
        (r) =>
          r.querySelectorAll('[data-addk]').forEach(
            (b) =>
              (b.onclick = () => {
                if (st.camadas.length >= 6) return toast('Use até 6 sons ao mesmo tempo.', true);
                st.camadas.push({ k: b.dataset.addk, v: 0.6 });
                salvarMix();
                if (st.rodando && !st.sumindo) tocarCamadas();
                el('pz-lista').innerHTML = listaHTML();
                closeSheet();
              }),
          ),
      );
  el('pz-olhos').onclick = () => {
    el('pz-escuro').hidden = false;
    if (!st.rodando) el('pz-play').click();
  };
  el('pz-escuro').onclick = () => (el('pz-escuro').hidden = true);
  const aoTrocar = () =>
    setTimeout(() => {
      if (!minha()) {
        parar(0.6);
        removeEventListener('hashchange', aoTrocar);
      }
    }, 50);
  addEventListener('hashchange', aoTrocar);
  pintar();
}

/* ---------- histórico salvo na conta (vale em qualquer aparelho) ----------
   Cada pedaço de sessão vira uma linha em nx_meditacao. O aparelho guarda uma cópia para abrir sem internet; o que
   ficou só no aparelho sobe na próxima vez que a pessoa abre a meditação. */
const meditId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 3) | 8).toString(16);
      });
function meditNome(id) {
  if (!id) return 'Meditação';
  if (id === 'livre') return 'Meditação livre';
  const r = MEDIT_RESP.find((x) => x.id === id) || MEDIT_SESSOES.find((x) => x.id === id);
  if (r) return r.nome;
  if (id.startsWith('pz-i-')) {
    const x = MED_INFINITAS.find((y) => 'pz-i-' + y.id === id);
    return x ? x.nome : 'Sessão infinita';
  }
  if (id.startsWith('pz-som-')) return medNomeSom(id.slice(7));
  if (id === 'pz-mix') return 'Seu som';
  if (id.startsWith('pz-')) {
    const x = MED_PAISAGENS.find((y) => 'pz-' + y.id === id);
    return x ? x.nome : 'Sons da natureza';
  }
  return 'Meditação';
}
const meditLinha = (x) => ({
  id: x.id,
  org_id: S.org.id,
  aluno_id: S.user.id,
  feito_em: x.d,
  minutos: x.m,
  sessao: x.s || null,
  tipo: meditTipo(x.s),
  humor: x.humor || null,
  humor_antes: x.ha || null,
});
const meditPodeEnviar = () => !!(S.user && S.org && S.org.id && typeof sb !== 'undefined');
function meditGravarLocal(h) {
  const outros = (store.get(MEDIT_KEY, []) || []).filter((x) => x && !meditDono(x));
  store.set(
    MEDIT_KEY,
    [...outros, ...h].filter((x) => new Date(x.d).getTime() > Date.now() - 400 * 864e5),
  );
}
async function meditEnviar(itens) {
  if (!meditPodeEnviar() || !itens.length) return;
  try {
    const { error } = await sb.from('nx_meditacao').upsert(itens.map(meditLinha));
    // recusado pelo banco (sessão gravada por outra conta neste aparelho): para de tentar de novo a cada abertura
    if (error && error.code !== '42501') return;
    const ids = new Set(itens.map((x) => x.id));
    meditGravarLocal(meditHist().map((x) => (ids.has(x.id) ? { ...x, env: 1 } : x)));
  } catch {}
}
function meditRegistrar(item) {
  const x = { ...item, id: meditId(), u: S.user ? S.user.id : undefined };
  if (!x.ha) delete x.ha;
  meditGravarLocal([...meditHist(), x]);
  meditEnviar([x]);
}
function meditHumor(k, v) {
  const h = meditHist();
  const doK = h.filter((x) => x.k === k);
  if (!doK.length) return;
  doK.forEach((x) => {
    x.humor = v;
    x.env = 0;
  });
  meditGravarLocal(h);
  meditEnviar(doK);
}
let meditSincEm = 0;
async function meditSincronizar() {
  if (!meditPodeEnviar() || S.staff) return;
  if (Date.now() - meditSincEm < 60e3) return;
  meditSincEm = Date.now();
  // o que ficou só no aparelho (inclusive o de antes de existir a tabela) sobe agora
  const h = meditHist().map((x) => ({ ...x, id: x.id || meditId(), u: S.user.id }));
  meditGravarLocal(h);
  await meditEnviar(h.filter((x) => !x.env));
  // e o que foi feito em outro aparelho desce
  try {
    const { data } = await sb
      .from('nx_meditacao')
      .select('id,feito_em,minutos,sessao,humor,humor_antes')
      .eq('aluno_id', S.user.id)
      .gte('feito_em', new Date(Date.now() - 400 * 864e5).toISOString())
      .order('feito_em')
      .limit(5000);
    if (!data) return;
    const local = new Map(meditHist().map((x) => [x.id, x]));
    data.forEach((r) => {
      const x = local.get(r.id) || {};
      local.set(r.id, {
        ...x,
        id: r.id,
        d: r.feito_em,
        m: +r.minutos,
        s: r.sessao || x.s,
        k: x.k || r.id,
        humor: r.humor ?? x.humor,
        ha: r.humor_antes ?? x.ha,
        u: S.user.id,
        env: 1,
      });
    });
    meditGravarLocal([...local.values()].sort((a, b) => new Date(a.d) - new Date(b.d)));
  } catch {}
}

/* ---------- estatísticas (contas sem tela) ---------- */
/* meditacao:puro:inicio (testado em scripts/testes/meditacao.test.js) */
function meditTipo(id) {
  if (!id) return 'outro';
  if (/^(pz-|i-|som-)/.test(id)) return 'sons';
  if (id === 'livre') return 'livre';
  if (MEDIT_RESP.some((x) => x.id === id)) return 'respiracao';
  return 'guiada';
}
const MEDIT_MARCOS = [
  ['seq', 1, 'Primeiro passo', 'Primeira sessão'],
  ['seq', 3, 'Três dias', '3 dias seguidos'],
  ['seq', 7, 'Uma semana', '7 dias seguidos'],
  ['seq', 21, 'Hábito', '21 dias seguidos'],
  ['seq', 30, 'Um mês', '30 dias seguidos'],
  ['seq', 100, 'Cem dias', '100 dias seguidos'],
  ['seq', 365, 'Um ano', '365 dias seguidos'],
  ['min', 60, 'Uma hora', '60 min no total'],
  ['min', 300, 'Cinco horas', '300 min no total'],
  ['min', 1000, 'Mil minutos', '1.000 min no total'],
  ['ses', 10, 'Dez sessões', '10 sessões'],
  ['ses', 50, 'Cinquenta sessões', '50 sessões'],
  ['ses', 100, 'Cem sessões', '100 sessões'],
];
const meditDiaL = (x) => {
  const d = new Date(x);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
/** h: [{ d (ISO), m (min), s (sessão), k (sessão inteira), humor, ha }]. agora: Date. metaDias: dias por semana */
function meditStats(h, agora = new Date(), metaDias = 5) {
  const porDia = {};
  h.forEach((x) => (porDia[meditDiaL(x.d)] = (porDia[meditDiaL(x.d)] || 0) + x.m));
  const dias = Object.keys(porDia).sort();
  // sequência atual: conta de hoje para trás (ou de ontem, se hoje ainda não teve)
  let seq = 0;
  const d = new Date(agora);
  if (!porDia[meditDiaL(d)]) d.setDate(d.getDate() - 1);
  while (porDia[meditDiaL(d)]) {
    seq++;
    d.setDate(d.getDate() - 1);
  }
  // maior sequência da história
  let maior = 0,
    run = 0,
    ant = null;
  dias.forEach((k) => {
    const t = new Date(k + 'T12:00:00').getTime();
    run = ant != null && Math.round((t - ant) / 864e5) === 1 ? run + 1 : 1;
    maior = Math.max(maior, run);
    ant = t;
  });
  // sessões: cada sessão inteira (k) conta uma vez
  const ses = {};
  h.forEach((x) => {
    const k = x.k || x.id || x.d;
    if (!ses[k]) ses[k] = { k, d: x.d, m: 0, s: x.s, humor: null, ha: null };
    ses[k].m += x.m;
    if (x.humor) ses[k].humor = x.humor;
    if (x.ha) ses[k].ha = x.ha;
  });
  const lista = Object.values(ses);
  const total = h.reduce((a, x) => a + x.m, 0);
  // semana de segunda a domingo
  const seg = new Date(agora);
  seg.setHours(12, 0, 0, 0);
  seg.setDate(seg.getDate() - ((seg.getDay() + 6) % 7));
  const semana = Array.from({ length: 7 }, (_, i) => {
    const x = new Date(seg);
    x.setDate(seg.getDate() + i);
    const k = meditDiaL(x);
    return { k, m: porDia[k] || 0, hoje: k === meditDiaL(agora), futuro: x > agora && k !== meditDiaL(agora) };
  });
  const sesSemana = lista.filter((x) => semana.some((y) => y.k === meditDiaL(x.d))).length;
  const diasSemana = semana.filter((x) => x.m > 0).length;
  // últimas 8 semanas (minutos)
  const semanas = Array.from({ length: 8 }, (_, i) => {
    const ini = new Date(seg);
    ini.setDate(seg.getDate() - 7 * (7 - i));
    const fim = new Date(ini);
    fim.setDate(ini.getDate() + 7);
    return {
      ini,
      m: h.filter((x) => new Date(x.d) >= ini && new Date(x.d) < fim).reduce((a, x) => a + x.m, 0),
    };
  });
  // por tipo e por hora do dia
  const tipos = {};
  h.forEach((x) => (tipos[meditTipo(x.s)] = (tipos[meditTipo(x.s)] || 0) + x.m));
  const periodos = { madrugada: 0, manha: 0, tarde: 0, noite: 0 };
  lista.forEach((x) => {
    const hr = new Date(x.d).getHours();
    periodos[hr < 5 ? 'madrugada' : hr < 12 ? 'manha' : hr < 18 ? 'tarde' : 'noite']++;
  });
  // favoritas
  const cont = {};
  lista.forEach((x) => x.s && (cont[x.s] = (cont[x.s] || 0) + 1));
  const favoritas = Object.entries(cont)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([s, n]) => ({ s, n }));
  // humor: média depois e, quando marcou os dois, quanto melhorou
  const comH = lista.filter((x) => x.humor);
  const par = lista.filter((x) => x.humor && x.ha);
  const humorMedio = comH.length ? comH.reduce((a, x) => a + x.humor, 0) / comH.length : null;
  const melhora = par.length ? par.reduce((a, x) => a + (x.humor - x.ha), 0) / par.length : null;
  const melhorou = par.filter((x) => x.humor > x.ha).length;
  // mês atual
  const mesK = meditDiaL(agora).slice(0, 7);
  const diasMes = dias.filter((k) => k.startsWith(mesK)).length;
  const minMes = dias.filter((k) => k.startsWith(mesK)).reduce((a, k) => a + porDia[k], 0);
  const v = { seq: maior, min: total, ses: lista.length };
  const marcos = MEDIT_MARCOS.map(([t, n, nome, desc]) => ({ t, n, nome, desc, ok: v[t] >= n }));
  return {
    porDia,
    seq,
    maior,
    total,
    sessoes: lista.length,
    media: lista.length ? total / lista.length : 0,
    diasTotal: dias.length,
    semana,
    sesSemana,
    diasSemana,
    metaDias,
    metaOk: diasSemana >= metaDias,
    semanas,
    tipos,
    periodos,
    favoritas,
    humorMedio,
    melhora,
    melhorou,
    pares: par.length,
    diasMes,
    minMes,
    marcos,
    hojeMin: porDia[meditDiaL(agora)] || 0,
  };
}
/** meditação do dia: muda todo dia e é a mesma para todo mundo naquele dia (só as guiadas) */
function meditDoDia(agora = new Date(), lista = MEDIT_SESSOES) {
  const n = Math.floor(new Date(meditDiaL(agora) + 'T12:00:00').getTime() / 864e5);
  return lista[((n % lista.length) + lista.length) % lista.length];
}
/* meditacao:puro:fim */

const MEDIT_TIPO_NOME = {
  guiada: 'Guiadas',
  respiracao: 'Respiração',
  sons: 'Sons e natureza',
  livre: 'Livre',
  outro: 'Outras',
};
// ensō: o círculo zen feito numa pincelada só (símbolo de meditação). O número de dias fica dentro dele
const MEDIT_ENSO = `<svg viewBox="0 0 120 120" class="medst-enso" aria-hidden="true"><defs><linearGradient id="meg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd9e4"/><stop offset=".55" stop-color="#c9b6ff"/><stop offset="1" stop-color="#8f74ff"/></linearGradient><filter id="mef" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter><mask id="mem"><circle cx="60" cy="60" r="47" fill="none" stroke="#fff" stroke-width="18" pathLength="100" stroke-dasharray="100" class="medst-enso-m" transform="rotate(-62 60 60)"/></mask></defs><path d="M82.1 18.4 L85.2 19.2 L88.0 20.5 L90.8 22.1 L93.3 23.9 L95.8 26.0 L98.1 28.2 L100.3 30.5 L102.3 33.1 L104.1 35.8 L105.7 38.6 L107.2 41.5 L108.4 44.5 L109.4 47.6 L110.2 50.8 L110.8 54.1 L111.2 57.3 L111.3 60.6 L111.2 63.9 L110.9 67.2 L110.4 70.5 L109.6 73.7 L108.7 76.9 L107.5 80.0 L106.1 83.0 L104.5 85.9 L102.7 88.7 L100.7 91.4 L98.6 93.9 L96.3 96.3 L93.8 98.5 L91.3 100.5 L88.6 102.4 L85.7 104.1 L82.8 105.6 L79.8 106.9 L76.7 108.0 L73.6 108.9 L70.4 109.6 L67.2 110.1 L63.9 110.4 L60.7 110.4 L57.4 110.3 L54.2 110.0 L51.0 109.4 L47.9 108.7 L44.8 107.8 L41.7 106.6 L38.8 105.3 L36.0 103.8 L33.2 102.2 L30.6 100.3 L28.0 98.3 L25.7 96.2 L23.4 93.9 L21.3 91.4 L19.4 88.9 L17.6 86.2 L16.0 83.4 L14.6 80.5 L13.4 77.6 L12.4 74.5 L11.6 71.4 L10.9 68.3 L10.5 65.1 L10.3 61.9 L10.3 58.7 L10.5 55.5 L11.0 52.4 L11.6 49.2 L12.5 46.2 L13.5 43.2 L14.8 40.3 L16.3 37.4 L17.9 34.7 L19.7 32.2 L21.8 29.7 L24.0 27.5 L26.4 25.5 L28.8 23.6 L31.3 21.7 L33.8 19.9 L36.4 18.4 L39.2 17.0 L42.0 15.7 L44.9 14.7 L47.9 13.9 L50.9 13.3 L53.9 12.8 L56.9 12.6 L60.0 12.6 L60.0 14.8 L57.1 14.8 L54.2 15.0 L51.3 15.4 L48.4 16.0 L45.6 16.8 L42.8 17.8 L40.1 18.9 L37.5 20.3 L35.0 21.8 L32.6 23.5 L30.3 25.3 L28.3 27.5 L26.5 29.8 L24.9 32.2 L23.4 34.7 L22.0 37.2 L20.8 39.8 L19.7 42.4 L18.9 45.1 L18.2 47.8 L17.7 50.6 L17.3 53.4 L17.2 56.1 L17.2 58.9 L17.4 61.7 L17.8 64.4 L18.3 67.0 L19.0 69.7 L19.9 72.2 L20.9 74.7 L22.1 77.2 L23.4 79.5 L24.9 81.7 L26.5 83.9 L28.2 85.9 L30.0 87.8 L31.9 89.6 L33.9 91.2 L36.1 92.8 L38.3 94.2 L40.5 95.4 L42.9 96.6 L45.3 97.6 L47.8 98.4 L50.3 99.1 L52.8 99.6 L55.4 100.0 L57.9 100.2 L60.5 100.3 L63.1 100.2 L65.7 99.9 L68.3 99.5 L70.8 98.9 L73.3 98.2 L75.8 97.4 L78.2 96.3 L80.5 95.2 L82.8 93.8 L85.0 92.4 L87.1 90.8 L89.1 89.0 L90.9 87.2 L92.7 85.2 L94.3 83.1 L95.8 80.9 L97.2 78.6 L98.4 76.2 L99.5 73.7 L100.4 71.2 L101.1 68.6 L101.6 65.9 L102.0 63.2 L102.2 60.5 L102.3 57.8 L102.1 55.1 L101.8 52.4 L101.3 49.7 L100.7 47.0 L99.8 44.4 L98.8 41.8 L97.6 39.3 L96.3 36.9 L94.8 34.5 L93.2 32.3 L91.4 30.1 L89.5 28.1 L87.5 26.1 L85.4 24.2 L83.2 22.4 L81.1 20.4Z" fill="url(#meg)" filter="url(#mef)" mask="url(#mem)"/></svg>`;
const meditMeta = () => meditCfg().metaDias || 5;
const meditFmtMin = (m) =>
  m >= 60 ? `${Math.floor(m / 60)}h${String(Math.round(m % 60)).padStart(2, '0')}` : `${Math.round(m)} min`;

async function meditEstatisticas() {
  $app.innerHTML = `<a class="back" href="#/meditacao">${I.back} Meditação</a><div class="medst-hero"><p class="medst-car">Carregando…</p></div>`;
  window.scrollTo(0, 0);
  await Promise.race([meditSincronizar(), new Promise((r) => setTimeout(r, 2500))]);
  if (location.hash !== '#/meditacao/estatisticas') return;
  const E = meditStats(meditHist(), new Date(), meditMeta());
  const DIAS_L = ['se', 'te', 'qu', 'qu', 'se', 'sá', 'do'];
  const pctSem = Math.min(100, (E.diasSemana / E.metaDias) * 100);
  const maxSem = Math.max(10, ...E.semanas.map((x) => x.m));
  const totTipo = Object.values(E.tipos).reduce((a, x) => a + x, 0) || 1;
  const totPer = Object.values(E.periodos).reduce((a, x) => a + x, 0) || 1;
  const hoje = new Date();
  const ini = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  const nDias = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
  const vazio = (ini.getDay() + 6) % 7;
  const maxDia = Math.max(10, ...Object.values(E.porDia));
  const cal = [
    ...Array.from({ length: vazio }, () => '<i class="v"></i>'),
    ...Array.from({ length: nDias }, (_, i) => {
      const k = meditDiaL(new Date(hoje.getFullYear(), hoje.getMonth(), i + 1));
      const m = E.porDia[k] || 0;
      const n = m ? Math.min(4, 1 + Math.floor((m / maxDia) * 4)) : 0;
      return `<i class="n${n}${k === meditDiaL(hoje) ? ' hj' : ''}" title="${m ? Math.round(m) + ' min' : ''}">${i + 1}</i>`;
    }),
  ].join('');
  const frase =
    E.diasSemana === 0
      ? 'Comece a semana com uma sessão curta.'
      : E.metaOk
        ? `Meta da semana cumprida: ${E.diasSemana} ${E.diasSemana === 1 ? 'dia' : 'dias'} com meditação.`
        : `Você completou ${E.sesSemana} ${E.sesSemana === 1 ? 'sessão' : 'sessões'} esta semana. Continue assim.`;
  const humorTxt = (v) => (MEDIT_HUMOR.find((x) => x[0] === Math.round(v)) || [0, ''])[1];
  $app.innerHTML = `<a class="back" href="#/meditacao">${I.back} Meditação</a>
    <section class="medst-hero">
      <div class="medst-circ">${MEDIT_ENSO}<div><b class="medst-num">${E.seq}</b><span class="medst-lbl">${E.seq === 1 ? 'dia seguido' : 'dias seguidos'}</span></div></div>
      <div class="medst-dias">${E.semana.map((x, i) => `<span class="${x.hoje ? 'hj' : ''}${x.m ? ' on' : ''}${x.futuro ? ' fut' : ''}"><i></i>${DIAS_L[i]}</span>`).join('')}</div>
      <div class="medst-meta-l"><i style="width:${pctSem}%"></i></div>
      <p class="medst-frase">${frase}</p>
      <p class="medst-meta">${Math.min(E.diasSemana, E.metaDias)} de ${E.metaDias} dias da meta da semana · <button type="button" class="medst-link" id="medst-meta">mudar</button></p>
    </section>
    <div class="medst-grid">
      <div><b>${meditFmtMin(E.total)}</b><span>meditados no total</span></div>
      <div><b>${E.sessoes}</b><span>${E.sessoes === 1 ? 'sessão' : 'sessões'}</span></div>
      <div><b>${E.maior}</b><span>maior sequência</span></div>
      <div><b>${E.sessoes ? Math.round(E.media) : 0} min</b><span>por sessão, em média</span></div>
    </div>
    <p class="sec-lbl">Este mês</p>
    <div class="card medst-cal-c"><div class="medst-cal-t"><b>${hoje.toLocaleDateString('pt-BR', { month: 'long' }).replace(/^./, (c) => c.toUpperCase())}</b><span>${E.diasMes} ${E.diasMes === 1 ? 'dia' : 'dias'} · ${meditFmtMin(E.minMes)}</span></div>
      <div class="medst-cal-s">${DIAS_L.map((x) => `<span>${x}</span>`).join('')}</div><div class="medst-cal">${cal}</div></div>
    <p class="sec-lbl">Minutos por semana</p>
    <div class="card"><div class="medst-sem">${E.semanas
      .map(
        (x, i) =>
          `<div class="${i === 7 ? 'at' : ''}"><em>${x.m ? Math.round(x.m) : ''}</em><i style="height:${Math.max(4, (x.m / maxSem) * 100)}%"></i><span>${x.ini.getDate()}/${x.ini.getMonth() + 1}</span></div>`,
      )
      .join('')}</div></div>
    ${
      E.humorMedio != null
        ? `<p class="sec-lbl">Como você fica depois</p><div class="card medst-humor"><div><b>${humorTxt(E.humorMedio)}</b><span>é como você costuma terminar as sessões</span></div>${
            E.pares
              ? `<p class="small" style="margin-top:10px">Nas ${E.pares} ${E.pares === 1 ? 'sessão' : 'sessões'} em que você marcou o antes e o depois, ${E.melhorou === E.pares ? 'saiu melhor em todas' : `saiu melhor em ${E.melhorou}`}${E.melhora > 0 ? ` (em média, ${E.melhora.toFixed(1).replace('.', ',')} ${E.melhora >= 1.5 ? 'pontos' : 'ponto'} a mais na escala)` : ''}.</p>`
              : '<p class="tiny dim" style="margin-top:8px">Marque como você está antes de começar, e o app mostra quanto a meditação muda o seu estado.</p>'
          }</div>`
        : ''
    }
    ${
      E.total
        ? `<p class="sec-lbl">O que você mais faz</p><div class="card">${Object.entries(E.tipos)
            .sort((a, b) => b[1] - a[1])
            .map(
              ([t, m]) =>
                `<div class="medst-bar"><span>${MEDIT_TIPO_NOME[t] || t}</span><i><em style="width:${(m / totTipo) * 100}%"></em></i><b>${Math.round((m / totTipo) * 100)}%</b></div>`,
            )
            .join('')}
          <div class="medst-per">${[
            ['manha', 'Manhã'],
            ['tarde', 'Tarde'],
            ['noite', 'Noite'],
            ['madrugada', 'Madrugada'],
          ]
            .map(([k, l]) => `<div><b>${Math.round((E.periodos[k] / totPer) * 100)}%</b><span>${l}</span></div>`)
            .join('')}</div>
          ${E.favoritas.length ? `<p class="tiny dim" style="margin-top:12px">Favoritas</p><div class="stack" style="margin-top:6px">${E.favoritas.map((f) => `<div class="row" style="justify-content:space-between"><span class="small">${esc(meditNome(f.s))}</span><span class="tiny dim">${f.n}×</span></div>`).join('')}</div>` : ''}
        </div>`
        : ''
    }
    <p class="sec-lbl">Conquistas</p>
    <div class="medst-marcos">${E.marcos.map((x) => `<div class="${x.ok ? 'ok' : ''}"><span>${x.ok ? MEDIT_IC : '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/></svg>'}</span><b>${esc(x.nome)}</b><small>${esc(x.desc)}</small></div>`).join('')}</div>
    <a class="btn" href="#/meditacao" style="margin-top:18px;width:100%;justify-content:center">Meditar agora</a>`;
  document.getElementById('medst-meta').onclick = () => {
    const c = meditCfg();
    const ops = [3, 5, 7];
    c.metaDias = ops[(ops.indexOf(c.metaDias || 5) + 1) % ops.length];
    meditSalvarCfg(c);
    meditEstatisticas();
  };
}

/* ---------- cartão na tela Hoje: convida para meditar, e fecha até o dia seguinte ---------- */
const MEDIT_FECHADO = 'nx-medit-hoje-fechado';
function meditHojeCard(el) {
  if (!el || S.staff) return;
  const hojeK = meditDiaL(new Date());
  if (store.get(MEDIT_FECHADO, '') === hojeK) return (el.innerHTML = '');
  const E = meditStats(meditHist(), new Date(), meditMeta());
  const h = new Date().getHours();
  const id =
    h < 11 ? 'manha' : h >= 21 || h < 4 ? 'dormir' : h >= 17 ? 'recuperar' : E.seq ? meditDoDia().id : 'acalmar';
  const s = MEDIT_SESSOES.find((x) => x.id === id) || MEDIT_SESSOES[0];
  const feito = E.hojeMin > 0;
  el.innerHTML = `<div class="medh">
    <button type="button" class="medh-x" aria-label="Fechar">${I.x}</button>
    <span class="medh-ic">${MEDIT_IC}</span>
    <div class="grow">
      <small>Meditação${E.seq ? ` · ${E.seq} ${E.seq === 1 ? 'dia seguido' : 'dias seguidos'}` : ''}</small>
      <b>${feito ? `Você meditou ${Math.round(E.hojeMin)} min hoje` : 'Quer meditar agora?'}</b>
      <span>${feito ? 'Que tal mais uma sessão curta antes de dormir?' : `${esc(s.nome)} · ${s.min} min, guiada por voz`}</span>
      <div class="medh-bts"><a class="btn sm" href="#/meditacao/${feito && h < 20 ? 'estatisticas' : s.id}">${feito && h < 20 ? 'Ver estatísticas' : 'Meditar'}</a><a class="btn sm ghost" href="#/meditacao">Todas</a></div>
    </div></div>`;
  el.querySelector('.medh-x').onclick = () => {
    store.set(MEDIT_FECHADO, hojeK);
    el.innerHTML = '';
  };
  // traz o que foi feito em outro aparelho e redesenha se mudou
  const antes = E.hojeMin + '|' + E.seq;
  meditSincronizar().then(() => {
    const E2 = meditStats(meditHist(), new Date(), meditMeta());
    if (el.isConnected && E2.hojeMin + '|' + E2.seq !== antes && store.get(MEDIT_FECHADO, '') !== hojeK)
      meditHojeCard(el);
  });
}
