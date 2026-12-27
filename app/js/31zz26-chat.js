/* Nexos App · Chat da Nexos: o app conversando com o aluno. Roda inteiro no aparelho, sem serviço pago e sem gravar
   nada no banco: lê os números que o app já guarda e busca a resposta na base (31zz25-chat-base.js).
   1) perigo e crise vêm antes de tudo; 2) pedido de sair da planilha recebe a resposta do programa da Nexos;
   3) "onde fica" abre a tela; 4) perguntas sobre os dados do aluno; 5) busca na base; 6) "ainda não sei". */
/* chat:puro:inicio — sem tela nem banco, com teste em scripts/testes/chat.test.js */
const CN_STOP = new Set(
  'tu ti te tua teu voces gente porque pq ne entao ai mesmo assim ainda agora bem tudo tanto demais a o e de da do das dos em no na nos nas um uma uns umas para pra por com sem que qual quais como quando onde se eu me meu minha meus minhas voce vc te seu sua isso isto esse essa este esta ao aos as os ou mas mais muito ja so tambem ser e ter tem tenho estou esta estao foi sao era vai vou posso pode devo deve preciso quero queria sobre entre ate nao sim la aqui hoje funciona funcionar serve fazer faco faz existe tipo coisa todo toda todos todas'.split(
    ' ',
  ),
);
const CN_SIN = {
  corrida: 'correr',
  corri: 'correr',
  corre: 'correr',
  corr: 'correr',
  correu: 'correr',
  rodei: 'correr',
  rodar: 'correr',
  choveu: 'chuva',
  chovendo: 'chuva',
  chover: 'chuva',
  chove: 'chuva',
  toma: 'tomar',
  tomo: 'tomar',
  dorme: 'dormir',
  durmo: 'dormir',
  bebo: 'hidratar',
  come: 'comer',
  como: 'como',
  volto: 'voltar',
  volta: 'voltar',
  gravida: 'gravida',
  cansado: 'cansaco',
  cansada: 'cansaco',
  cansei: 'cansaco',
  cansa: 'cansaco',
  correndo: 'correr',
  corro: 'correr',
  trote: 'correr',
  treinar: 'treino',
  treinos: 'treino',
  treinei: 'treino',
  treinando: 'treino',
  agua: 'hidratar',
  hidratacao: 'hidratar',
  beber: 'hidratar',
  bebi: 'hidratar',
  sono: 'dormir',
  dormi: 'dormir',
  dormindo: 'dormir',
  musculacao: 'forca',
  academia: 'forca',
  peso: 'carga',
  cargas: 'carga',
  dores: 'dor',
  dolorido: 'dor',
  doendo: 'dor',
  doi: 'dor',
  machucado: 'lesao',
  machuquei: 'lesao',
  lesionado: 'lesao',
  ritmo: 'pace',
  velocidade: 'pace',
  lento: 'devagar',
  lenta: 'devagar',
  leve: 'devagar',
  rapido: 'forte',
  tiros: 'intervalado',
  tiro: 'intervalado',
  longo: 'longao',
  descansar: 'descanso',
  folga: 'descanso',
  comida: 'comer',
  alimentacao: 'comer',
  refeicao: 'comer',
  ansioso: 'ansiedade',
  ansiosa: 'ansiedade',
  nervoso: 'ansiedade',
  nervosa: 'ansiedade',
  estressado: 'estresse',
  estressada: 'estresse',
  desanimado: 'motivacao',
  desanimada: 'motivacao',
  preguica: 'motivacao',
  vontade: 'motivacao',
  mensalidade: 'pagamento',
  pagar: 'pagamento',
  boleto: 'pagamento',
  pix: 'pagamento',
  relogio: 'garmin',
  celular: 'telefone',
  professor: 'treinador',
  coach: 'treinador',
  evoluindo: 'evolucao',
  evolui: 'evolucao',
  melhorei: 'evolucao',
  melhorando: 'evolucao',
  progresso: 'evolucao',
  mandou: 'chegar',
  enviou: 'chegar',
  chegou: 'chegar',
  chega: 'chegar',
  sincronizou: 'chegar',
  apareceu: 'chegar',
  aparece: 'chegar',
  postar: 'compartilhar',
  posto: 'compartilhar',
  postei: 'compartilhar',
  posta: 'compartilhar',
  publicar: 'compartilhar',
  instagram: 'compartilhar',
  story: 'compartilhar',
  compartilho: 'compartilhar',
  senha: 'senha',
  treinamento: 'treino',
  treinamentos: 'treino',
  saio: 'sair',
  sai: 'sair',
  saindo: 'sair',
  pago: 'pagamento',
  paga: 'pagamento',
  pagando: 'pagamento',
  paguei: 'pagamento',
  zona: 'zonas',
  foto: 'foto',
  fotos: 'foto',
};
function cnNorm(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9%§ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function cnRad(w) {
  w = CN_SIN[w] || w;
  if (w.length > 5)
    w = w.replace(
      /(mente|ando|endo|indo|aram|eram|iram|avam|asse|esse|isse|ados|adas|idos|idas|ado|ada|ido|ida|coes|cao|oes|ais|eis|res|ava|iam|eu|iu|ar|er|ir|ei|ou|am|em|es|as|os|a|o|e|s)$/,
      '',
    );
  else if (w.length > 3) w = w.replace(/(s|r)$/, '');
  return CN_SIN[w] || w;
}
function cnTok(s) {
  return cnNorm(s)
    .split(' ')
    .filter((w) => w && !CN_STOP.has(w))
    .map(cnRad)
    .filter(Boolean);
}
function cnIndexar(base) {
  const docs = base.map((b) => {
    const tf = {};
    const poe = (t, p) => cnTok(t).forEach((w) => (tf[w] = (tf[w] || 0) + p));
    b.q.forEach((q) => poe(q, 3));
    poe(b.k || '', 2.5);
    poe(b.r, 0.6);
    poe(b.x || '', 0.35);
    const n = Object.values(tf).reduce((x, y) => x + y, 0);
    return { tf, n, qn: b.q.map(cnNorm), qt: b.q.map((q) => cnTok(q)).filter((t) => t.length >= 2) };
  });
  const df = {};
  docs.forEach((d) => Object.keys(d.tf).forEach((w) => (df[w] = (df[w] || 0) + 1)));
  return { docs, df, N: docs.length, med: docs.reduce((x, d) => x + d.n, 0) / Math.max(1, docs.length) };
}
/** devolve os itens da base em ordem de nota: [{i, nota}] */
function cnBuscar(ix, texto, base) {
  const tq = cnTok(texto),
    nq = cnNorm(texto);
  if (!tq.length) return [];
  const conc = !base
    ? undefined
    : /^(o que|oque|por que|porque|para que|pra que|qual a diferenca|quem (foi|e)|de onde)/.test(nq)
      ? true
      : /^(como (faco|fazer|eu|uso|usar|ver|vejo|coloco|colocar|mudo|mudar|ativo|ativar|conecto|conectar|compartilh|pago|pagar|entro|entrar|registr)|onde )/.test(
            nq,
          ) || /nao (chegou|chega|mandou|aparece|funciona|abre|conecta)/.test(nq)
        ? false
        : undefined;
  const k1 = 1.4,
    b = 0.7,
    r = [],
    conhecidas = tq.filter((w) => ix.df[w]).length;
  ix.docs.forEach((d, i) => {
    let s = 0,
      ac = 0;
    tq.forEach((w) => {
      const f = d.tf[w];
      if (!f) return;
      ac++;
      const idf = Math.log(1 + (ix.N - ix.df[w] + 0.5) / (ix.df[w] + 0.5));
      s += (idf * f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.n) / ix.med));
    });
    if (!s) return;
    const cob = tq.length > 4 ? ac / Math.max(1, conhecidas + 0.3 * (tq.length - conhecidas)) : ac / tq.length;
    s *= 0.55 + 0.45 * cob;
    if (tq.length >= 2 && tq.length <= 3 && cob < 0.6) s = Math.min(s * 0.35, 2);
    if (conc !== undefined && base[i].c === 'app') s *= conc ? 0.55 : 1.25;
    if (d.qt.some((t) => t.every((w) => tq.includes(w)))) s *= 1.35;
    if (d.qn.some((q) => q === nq)) s *= 2.2;
    else if (d.qn.some((q) => q.includes(nq) || nq.includes(q))) s *= 1.5;
    r.push({ i, nota: s, cob });
  });
  return r.sort((x, y) => y.nota - x.nota);
}

/* ===== Entendimento: gíria, abreviação, erro de digitação e de ortografia, frase comprida =====
   O texto do aluno é reescrito para a forma que a base conhece antes da busca. */
const CN_ABR = {
  vc: 'voce',
  vcs: 'voces',
  ce: 'voce',
  oce: 'voce',
  tb: 'tambem',
  tbm: 'tambem',
  pq: 'porque',
  q: 'que',
  oq: 'o que',
  oque: 'o que',
  n: 'nao',
  nn: 'nao',
  num: 'nao',
  naum: 'nao',
  nao: 'nao',
  hj: 'hoje',
  amnh: 'amanha',
  amn: 'amanha',
  dps: 'depois',
  td: 'tudo',
  tds: 'todos',
  mt: 'muito',
  mto: 'muito',
  mta: 'muita',
  mtos: 'muitos',
  qnd: 'quando',
  qdo: 'quando',
  qnt: 'quanto',
  qto: 'quanto',
  qts: 'quantos',
  qnts: 'quantos',
  kd: 'onde esta',
  cade: 'onde esta',
  cmg: 'comigo',
  ctz: 'certeza',
  msm: 'mesmo',
  agr: 'agora',
  blz: 'beleza',
  vlw: 'valeu',
  obg: 'obrigado',
  obgd: 'obrigado',
  pfv: 'por favor',
  pf: 'por favor',
  fds: 'fim de semana',
  findi: 'fim de semana',
  sdd: 'saudade',
  tava: 'estava',
  tavo: 'estava',
  tamo: 'estamos',
  to: 'estou',
  tou: 'estou',
  ta: 'esta',
  tao: 'estao',
  pra: 'para',
  pro: 'para o',
  pras: 'para as',
  pros: 'para os',
  neh: 'ne',
  eh: 'e',
  soh: 'so',
  ja: 'ja',
  kkk: '',
  kkkk: '',
  rs: '',
  rsrs: '',
  aff: '',
  mano: '',
  mana: '',
  cara: '',
  vei: '',
  velho: '',
  bicho: '',
  po: '',
  poxa: '',
  mds: '',
  gnt: 'gente',
  km: 'km',
  kms: 'km',
  min: 'minutos',
  seg: 'segunda',
  sab: 'sabado',
  dom: 'domingo',
  treinao: 'treino',
  treininho: 'treino',
  corridinha: 'corrida',
  longuinho: 'longao',
  prof: 'treinador',
  profe: 'treinador',
  teacher: 'treinador',
  coach: 'treinador',
  grana: 'dinheiro',
  rango: 'comida',
  boia: 'comida',
  larica: 'fome',
  breja: 'cerveja',
  gelada: 'cerveja',
  birita: 'cerveja',
  cachaca: 'alcool',
  goro: 'alcool',
  role: 'festa',
  balada: 'festa',
  pisante: 'tenis',
  perna: 'perna',
  gas: 'energia',
  pilha: 'energia',
  bad: 'triste',
  depre: 'triste',
  mal: 'mal',
  paia: 'ruim',
  osso: 'dificil',
  tenso: 'dificil',
  punk: 'dificil',
  sinistro: 'dificil',
  perrengue: 'dificuldade',
  sufoco: 'dificuldade',
  lerdo: 'lento',
  lerda: 'lenta',
  pangare: 'lento',
  tartaruga: 'lento',
  voando: 'rapido',
  socado: 'forte',
  puxado: 'forte',
  pesado: 'forte',
  pegado: 'forte',
  suave: 'leve',
  tranquilo: 'leve',
  sussa: 'leve',
  deboa: 'leve',
  moido: 'cansado',
  moida: 'cansada',
  quebrado: 'cansado',
  quebrada: 'cansada',
  acabado: 'cansado',
  acabada: 'cansada',
  destruido: 'cansado',
  destruida: 'cansada',
  morto: 'cansado',
  morta: 'cansada',
  esgotado: 'cansado',
  exausto: 'cansado',
  exausta: 'cansada',
  podre: 'cansado',
  pregado: 'cansado',
  pregada: 'cansada',
  bagaco: 'cansado',
  noiado: 'ansioso',
  noiada: 'ansiosa',
  pilhado: 'ansioso',
  pilhada: 'ansiosa',
  bolado: 'preocupado',
  bolada: 'preocupada',
  cabreiro: 'preocupado',
  encucado: 'preocupado',
  pistola: 'irritado',
  puto: 'irritado',
  puta: 'irritada',
  chateado: 'triste',
  chateada: 'triste',
  furei: 'faltei',
  furar: 'faltar',
  matei: 'faltei',
  faiei: 'faltei',
  pulei: 'faltei',
  zap: 'whatsapp',
  wpp: 'whatsapp',
  whats: 'whatsapp',
  insta: 'instagram',
  ig: 'instagram',
  app: 'aplicativo',
  apk: 'aplicativo',
  cel: 'celular',
  smartwatch: 'relogio',
  watch: 'relogio',
  pace: 'ritmo',
  pacing: 'ritmo',
  bpm: 'batimento',
  hr: 'batimento',
  pr: 'recorde',
  pb: 'recorde',
  rp: 'recorde',
  meia: 'meia',
  bora: 'vamos',
  partiu: 'vamos',
  vdd: 'verdade',
  sqn: 'nao',
  top: 'bom',
  massa: 'bom',
  show: 'bom',
  daora: 'bom',
  maneiro: 'bom',
  dahora: 'bom',
  zoado: 'ruim',
  bugado: 'travado',
  bugou: 'travou',
  crashou: 'travou',
  deslogou: 'saiu',
  logar: 'entrar',
  login: 'entrar',
  upar: 'enviar',
  dormida: 'sono',
  cochilo: 'sono',
  soneca: 'sono',
  canela: 'canelite',
  batata: 'panturrilha',
  panturra: 'panturrilha',
  posterior: 'posterior',
  joelhinho: 'joelho',
  dorzinha: 'dor',
  dorzona: 'dor',
  fisgada: 'dor',
  pontada: 'dor',
  incomodo: 'dor',
  caimbra: 'caibra',
  cambra: 'caibra',
  suplemento: 'suplemento',
  whey: 'whey',
  creata: 'creatina',
  pre: 'pre',
  cafe: 'cafe',
  agua: 'agua',
};
// expressões inteiras (já sem acento), trocadas antes das palavras
const CN_FRASES = [
  [
    /\b(qual|que) (e )?a boa (de|pra|para) hoje\b|\bo que (que )?(tem|rola|vai ter|ta rolando|temos) (pra|para|de)? ?hoje\b|\b(tem|qual) (o )?que (pra|para) hoje\b|\bqual (e )?a (do dia|de hoje)\b|\bo que (eu )?(corro|treino) hoje\b|\bonde esta (o |meu )?treino(?! (de )?(forca|corrida|a\b|b\b))( de hoje)?\b/g,
    'qual meu treino de hoje',
  ],
  [
    /\b(o que|oq) (que )?(tem|rola|vai ter|temos) (pra |para )?amanha\b|\bqual (e )?a (boa )?de amanha\b/g,
    'treino de amanha',
  ],
  [
    /\b(sem|zero|nenhum|nenhuma|cade (a|o)|faltando|falta) (gas|pilha|energia|animo|vontade|saco|coragem|tesao|pique|motivacao)\b|\bna bad\b|\bde saco cheio\b|\bnao (estou|to|tenho) (afim|a fim|com vontade|com saco|com cabeca|com pique)\b|\b(bateu|deu|ta dando|to com) (uma |a )?preguica\b/g,
    'estou sem motivacao',
  ],
  [
    /\b(so|no) (o )?po\b|\bum caco\b|\bum bagaco\b|\bnas ultimas\b|\bpedindo arrego\b|\bsem perna\b|\bpernas? (bamba|pesada|travada|dura)s?\b|\bcorpo (pesado|travado|moido)\b|\bnao aguento mais\b/g,
    'muito cansado',
  ],
  [
    /\b(abri|abrir|abriu) o bico\b|\b(quebrei|quebrar|quebrou) (na|no|durante) (a |o )?(prova|corrida|longao|treino|final)\b|\bbat(i|eu|er) (no )?(o )?muro\b|\bfaltou perna\b|\bmorri no final\b|\bnao aguentei (o ritmo|ate o fim|o final)\b/g,
    'perdi o ritmo no final cansei',
  ],
  [
    /\b(meter|mandar|botar|sentar) (a |o )?(bala|ver|brasa|pau|lenha|bota)\b|\bpegar pesado\b|\bdar (o )?(gas|sangue)\b|\bir (com tudo|pra cima)\b|\bacelerar mais\b|\bapertar o (ritmo|passo)\b|\bforcar (mais|a barra)\b/g,
    'posso fazer mais forte que a planilha',
  ],
  [
    /\b(dar|deu|dando|dei) (um |uma )?(migue|migué|perdido|furo|bolo)\b|\bnao (fui|consegui ir|deu pra ir|deu para ir|rolou de ir|treinei|fiz o treino|consegui treinar)\b|\b(perdi|faltei) (o|ao|no|um|uns|alguns) treinos?\b|\bfiquei sem treinar\b/g,
    'faltei treino perdi treino',
  ],
  [
    /\b(cabeca|mente) (cheia|a mil|fervendo|ruim|pesada)\b|\b(pilha|pilhas|nervos) de nervos?\b|\bsurtando\b|\bsurtei\b|\bpirando\b|\ba flor da pele\b/g,
    'estou com ansiedade estresse',
  ],
  [
    /\b(pra|para) baixo\b|\bno fundo do poco\b|\bsem chao\b|\bmal pra caramba\b|\bme sentindo (um lixo|mal|pessimo|pessima|horrivel)\b|\bum lixo\b/g,
    'estou triste',
  ],
  [
    /\b(nao|nunca) (saio|sai|saiu|sair) do lugar\b|\b(patinando|empacado|empacada|empaquei|travei|travado no mesmo|na mesma|estacionei|estacionado)\b|\bnao (desenvolve|desenvolvo|baixa|abaixa|evoluo|melhoro)\b|\bso piora\b|\bto piorando\b|\bestou piorando\b|\bcada vez pior\b|\bandando pra tras\b/g,
    'nao estou evoluindo',
  ],
  [
    /\b(to|estou|tava|estava|sera que (eu )?(to|estou)) (indo bem|mandando bem|no caminho|melhor|voando|evoluindo|rendendo)\b|\bto (ficando|ficano) (bom|boa|melhor|rapido|rapida)\b|\bdeu (uma )?melhorada\b/g,
    'estou evoluindo',
  ],
  [
    /\bquanto (que )?(eu )?(ja )?(rodei|fiz|andei|trotei|somei|acumulei|tenho)( de km)?\b|\bquantos? (km|k|quilometros?) (eu )?(ja )?(rodei|fiz|tenho|somei|deu|deram)\b|\bminha quilometragem\b|\bquanto deu (a|na|essa) semana\b/g,
    'quanto corri',
  ],
  [/\bencher a cara\b|\btomar (uma|umas|todas)\b|\bbeber umas?\b|\bum chopp?\b|\bressaca\b/g, 'beber cerveja alcool'],
  [
    /\b(fui )?(dormir|dormi|deitei|deitar) (muito |bem |super )?tarde\b|\bacordei (meio |muito |bem )?(cansado|cansada|quebrado|moido|mal|destruido)\b/g,
    'dormi mal pouco sono treinar mesmo assim',
  ],
  [
    /\bcarregando um piano\b|\bpernas? (nao|n) (ia|iam|vai|vao|responde|respondia|respondem|obedece|obedecia|andava|anda)\b|\bparecia que (eu )?(ia morrer|nao ia acabar)\b|\bsofri (demais|muito|pra caramba)\b/g,
    'treino ruim fui mal no treino',
  ],
  [
    /\b(virei|virar|virando) a noite\b|\bnoite em claro\b|\bnao preguei o olho\b|\bdormi (pouco|quase nada|nada|mal pra caramba|so \d+ ?h(oras)?)\b|\bnao (consegui|consigo) dormir\b|\bsono (ruim|pessimo|zoado|picado)\b/g,
    'dormi mal pouco sono',
  ],
  [/\b(dor|dorzinha|incomodo|fisgada|pontada) (chata|chato|estranha|estranho)?\b/g, 'dor'],
  [/\bcoracao (disparado|disparou|acelerado|saindo pela boca|na boca)\b/g, 'batimento alto coracao dispara'],
  [/\b(aperto|pressao|dor|pontada|queimacao) n?o? ?peito\b|\bpeito (apertado|doendo|doi|queimando)\b/g, 'dor no peito'],
  [/\b(apaguei|apagar|vista escureceu|escureceu a vista|vi tudo preto|quase cai duro|cai duro)\b/g, 'desmaio'],
  [
    /\b(nao|n) (ta|esta|tava) (dando|indo|rolando|entrando|chegando|subindo|aparecendo|puxando)\b|\bnao (sobe|puxa|entra|vai pro app|foi pro app|veio)\b|\bsumiu\b/g,
    'nao chegou nao aparece',
  ],
  [
    /\bfalar com (voces|vcs|alguem|uma pessoa|humano|o gabriel|o orlando|a equipe)\b|\bchamar (o|a) (treinador|professor|equipe)\b/g,
    'falar com o treinador',
  ],
  [
    /\bnao (rendo|rendi|rendeu|rende) ?(nada|bem)?\b|\btreino (horrivel|pessimo|uma droga|uma merda|ruim|lixo|paia)\b|\bfui (mal|pessimo|horrivel)\b|\bfoi (uma droga|horrivel|pessimo|ruim demais)\b/g,
    'treino ruim fui mal no treino',
  ],
  [
    /\bto ligado\b|\bsaca\b|\btipo assim\b|\bsei la\b|\bna moral\b|\bna real\b|\bde boa\b|\bpor favor\b|\bme (diz|fala|conta|explica|ajuda) (ai|aqui|uma coisa)?\b|\b(eu )?(queria|gostaria de|quero|preciso) saber\b|\bsera que\b|\bvoce (sabe|pode|consegue) (me )?(dizer|falar|explicar)\b|\bbom dia\b|\bboa (tarde|noite)\b|\b(oi|ola|opa|eai|e ai|fala|salve)\b/g,
    ' ',
  ],
];
// chave pelo som: junta as grafias que se pronunciam igual ("cansasso", "ezercicio", "ospital", "caimbra")
function cnFon(w) {
  w = String(w)
    .toLowerCase()
    .replace(/ç/g, 's')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/g, '');
  return w
    .replace(/ph/g, 'f')
    .replace(/[wy]/g, (c) => (c === 'w' ? 'u' : 'i'))
    .replace(/^h/, '')
    .replace(/ch|sh/g, 'x')
    .replace(/lh/g, 'li')
    .replace(/nh/g, 'ni')
    .replace(/qu(?=[ei])/g, 'k')
    .replace(/q/g, 'k')
    .replace(/gu(?=[ei])/g, 'g')
    .replace(/g(?=[ei])/g, 'j')
    .replace(/c(?=[ei])/g, 's')
    .replace(/c/g, 'k')
    .replace(/^ex(?=[aeiou])/, 'es')
    .replace(/z/g, 's')
    .replace(/n(?=[pb])/g, 'm')
    .replace(/ou/g, 'o')
    .replace(/ei(?=[rjx])/g, 'e')
    .replace(/(.)\1+/g, '$1')
    .replace(/l$/, 'u')
    .replace(/^(.{4,})r$/, '$1')
    .replace(/h/g, '');
}
function cnDist(a, b, max) {
  // Damerau-Levenshtein com corte
  const la = a.length,
    lb = b.length;
  if (Math.abs(la - lb) > max) return 9;
  let p2 = null,
    p = Array.from({ length: lb + 1 }, (_, j) => j);
  for (let i = 1; i <= la; i++) {
    const c = [i];
    let mn = i;
    for (let j = 1; j <= lb; j++) {
      const k = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + k);
      if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c[j] = v;
      if (v < mn) mn = v;
    }
    if (mn > max) return 9;
    p2 = p;
    p = c;
  }
  return p[lb];
}
/** vocabulário: todas as palavras que a base e as perguntas de dados conhecem */
function cnVocab(base, extra) {
  const cont = new Map(),
    fon = new Map();
  const poe = (txt, peso) =>
    String(txt || '')
      .toLowerCase()
      .split(/[^a-zà-ÿ0-9]+/)
      .forEach((o) => {
        if (o.length < 3 || /\d/.test(o)) return;
        const w = cnNorm(o);
        if (!w) return;
        cont.set(w, (cont.get(w) || 0) + peso);
        const f = cnFon(o);
        if (f.length > 2 && (!fon.has(f) || cont.get(fon.get(f)) < cont.get(w))) fon.set(f, w);
      });
  base.forEach((b) => {
    b.q.forEach((q) => poe(q, 3));
    poe(b.k, 3);
    poe(b.r, 1);
  });
  poe(extra, 5);
  Object.keys(CN_SIN).forEach((w) => poe(w, 2));
  Object.values(CN_ABR).forEach((w) => poe(w, 2));
  CN_STOP.forEach((w) => poe(w, 2));
  const porLetra = {};
  cont.forEach((n, w) => (porLetra[w[0]] = porLetra[w[0]] || []).push(w));
  return { cont, fon, porLetra };
}
function cnCorrigir(w, V) {
  if (w.length < 3 || /\d/.test(w) || V.cont.has(w)) return w;
  if (w.length === 3) return V.fon.get(cnFon(w)) || w;
  const solta = w.replace(/(.)\1{2,}/g, '$1');
  if (V.cont.has(solta)) return solta; // "treeeino"
  const semDupla = solta.replace(/([^rs])\1/g, '$1');
  if (V.cont.has(semDupla)) return semDupla;
  const f = V.fon.get(cnFon(solta));
  if (f) return f;
  if (solta.length < 5) return w;
  const max = solta.length >= 9 ? 2 : 1;
  let melhor = null,
    md = 9,
    mp = 0;
  (V.porLetra[solta[0]] || []).concat(solta.length > 5 ? V.porLetra[solta[1]] || [] : []).forEach((c) => {
    if (c.length < 4) return;
    const d = cnDist(solta, c, max);
    if (d > max) return;
    if (solta.length < 6 && c.length === solta.length && [...c].sort().join('') !== [...solta].sort().join('')) return;
    /* palavra curta: troca de letra não, só letra a mais, a menos ou invertida */ const p = V.cont.get(c);
    if (d < md || (d === md && p > mp)) {
      melhor = c;
      md = d;
      mp = p;
    }
  });
  return melhor || w;
}
/** texto do aluno -> texto que a base entende */
function cnEntender(texto, V) {
  const abr = (t) =>
    t
      .split(' ')
      .map((w) => (Object.prototype.hasOwnProperty.call(CN_ABR, w) ? CN_ABR[w] : w))
      .join(' ');
  const guard = [],
    frases = (t) => {
      CN_FRASES.forEach(([re, por]) => (t = t.replace(re, () => ' §' + (guard.push(por) - 1) + '§ ')));
      return t;
    };
  let n =
    ' ' +
    abr(
      cnNorm(
        String(texto)
          .replace(/ç/g, 'c')
          .replace(/(\d)[.,](\d)/g, '$1$2'),
      ),
    )
      .replace(/\s+/g, ' ')
      .trim() +
    ' ';
  n = frases(n); // expressões inteiras, antes de corrigir palavra por palavra
  n = abr(
    n
      .split(' ')
      .map((w) => (w && w[0] !== '§' ? cnCorrigir(w, V) : w))
      .join(' '),
  );
  n = frases(n); // de novo, agora com as palavras corrigidas
  return n
    .replace(/§(\d+)§/g, (_, k) => guard[+k])
    .replace(/\s+/g, ' ')
    .trim();
}
/** quebra a frase comprida em pedidos separados */
function cnPartes(texto) {
  return String(texto)
    .split(
      /[?!.;\n]+|,\s*(?=(?:e |mas |so que |ai |outra coisa|alem disso|tambem |aproveitando))|\s+(?:e tambem|e outra coisa|e alem disso|outra coisa|aproveitando)\s+|\s+e\s+(?=(?:qual|quais|quanto|quantos|quanta|como|o que|oq|por que|pq|porque|quando|onde|posso|devo|pode|sera|tem como|da pra|da para|vale)\b)/i,
    )
    .filter(
      (p) =>
        p &&
        p.trim().length > 3 &&
        !/^(e |mas |so que |ai |outra coisa|alem disso|tambem |aproveitando)$/i.test(p + ' '),
    )
    .map((p) => p.trim());
}

// semanas seguidas com pelo menos uma atividade, contando da semana atual (ou da passada, se a atual ainda está vazia)
function chatSegunda(iso) {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
function chatSomaDias(iso, n) {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function chatSemanas(datas, hoje) {
  const sem = new Set((datas || []).map((d) => chatSegunda(String(d).slice(0, 10))));
  let s = chatSegunda(hoje),
    n = 0;
  if (!sem.has(s)) s = chatSomaDias(s, -7);
  while (sem.has(s)) {
    n++;
    s = chatSomaDias(s, -7);
  }
  return n;
}
// números das corridas: semana, mês, mês passado e as duas janelas de 4 semanas (para dizer se o volume e o ritmo andaram)
function chatResumo(corridas, hoje) {
  const seg = chatSegunda(hoje),
    mes = hoje.slice(0, 7),
    ant = chatSomaDias(mes + '-01', -1).slice(0, 7),
    d28 = chatSomaDias(hoje, -27),
    d56 = chatSomaDias(hoje, -55);
  const r = { kmSem: 0, kmMes: 0, kmAnt: 0, km4: 0, km4ant: 0, n4: 0, n4ant: 0, pace4: null, pace4ant: null };
  let s4 = 0,
    m4 = 0,
    s4a = 0,
    m4a = 0;
  (corridas || []).forEach((c) => {
    const d = String(c.data).slice(0, 10),
      m = +c.distancia_m || 0,
      s = +c.duracao_s || 0;
    if (!m || d > hoje) return;
    if (d >= seg) r.kmSem += m / 1000;
    if (d.slice(0, 7) === mes) r.kmMes += m / 1000;
    if (d.slice(0, 7) === ant) r.kmAnt += m / 1000;
    if (d >= d28) {
      r.km4 += m / 1000;
      r.n4++;
      if (s && m >= 1000) {
        s4 += s;
        m4 += m;
      }
    } else if (d >= d56) {
      r.km4ant += m / 1000;
      r.n4ant++;
      if (s && m >= 1000) {
        s4a += s;
        m4a += m;
      }
    }
  });
  if (r.n4 >= 3 && m4) r.pace4 = s4 / (m4 / 1000);
  if (r.n4ant >= 3 && m4a) r.pace4ant = s4a / (m4a / 1000);
  return r;
}
// para onde a pergunta vai antes da busca: perigo, pedido de sair da planilha ou "onde fica"
const CHAT_RE_CRISE =
  /suicid|me matar|tirar (a )?minha vida|nao quero mais viver|quero morrer|sumir de vez|acabar com tudo/;
const CHAT_RE_PEITO =
  /desmai|dor no peito|falta de ar (forte|demais|fora)|nao consigo respirar|tontura forte|formigamento no braco|labios? rox/;
const CHAT_RE_PLAN =
  /(mais|menos) do que a planilha|(alem|fora) da planilha|(mais (forte|rapido|km|longe|tempo|volume|treinos?|dias?)|menos|diferente|outro treino|por conta propria|a mais|dobrar|em dobro|extra) .*(planilha|treinador (passou|mandou|pediu)|do que (o )?treino)|(posso|da para|quero|vou|queria|devo|pode) (fazer )?(mais forte que|trocar|mudar|pular|inverter|adiantar|aumentar|dobrar|juntar|encurtar|cortar) .*(treino|planilha|longao|tiros?|intervalado|ritmo|volume|km)|(planilha|treino) (ta|esta|e) (facil|leve|fraco|fraca|pouco|pouca) (demais)?/;
const CHAT_RE_ONDE =
  /\b(onde|aonde)\b|como (eu )?(acho|encontro|abro|acesso|chego|entro|vou)\b|\b(abre|abrir|abra|me leva|me mostra onde|ir para|ir pra)\b|em que (lugar|tela|parte|menu)|qual (a )?(tela|menu)/;
function chatRota(n) {
  return CHAT_RE_CRISE.test(n)
    ? 'crise'
    : CHAT_RE_PEITO.test(n)
      ? 'perigo'
      : CHAT_RE_PLAN.test(n)
        ? 'planilha'
        : CHAT_RE_ONDE.test(n)
          ? 'onde'
          : '';
}
/* chat:puro:fim */

/* ---------- no app ---------- */
// por enquanto só nas contas de teste (as mesmas do layout Órbita)
function chatOn() {
  return n27On();
}
const CHAT_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8.500 10.500h.01M12 10.500h.01M15.500 10.500h.01"/></svg>';
const CHAT_TELAS_EXTRA = [
  [
    '#/caderno',
    'Caderno do atleta',
    'Tarefas, hábitos, prioridades e diário do dia',
    'caderno diario tarefas habitos prioridades anotacoes anotar foco',
    'orbita',
  ],
  [
    '#/mobilidade',
    'Alongamento e mobilidade',
    'Rotinas guiadas de alongamento, mobilidade e aquecimento',
    'alongar alongamento mobilidade aquecimento pre corrida soltar',
  ],
  ['#/hyrox', 'Hyrox', 'Simulados, estações e tempos de Hyrox', 'hyrox simulado estacoes sled skierg wall ball'],
  ['#/suor', 'Taxa de suor', 'Quanto você perde de líquido por hora de treino', 'suor taxa pesar antes depois liquido'],
  ['#/ciclo', 'Ciclo menstrual', 'Registro do ciclo e das fases', 'ciclo menstruacao fase tpm', 'F'],
  ['#/salto', 'Salto vertical', 'Teste de salto pela câmera do celular', 'salto vertical cmj impulsao pular'],
  [
    '#/scan',
    'Scan corporal',
    'Quatro fotos, nota da postura e plano de exercícios',
    'scan corporal medidas corpo camera foto postura',
  ],
  [
    '#/camera',
    'Câmera do treino',
    'Técnica ao vivo em qualquer exercício',
    'camera tecnica esqueleto repeticoes correcao',
  ],
  [
    '#/corpo3d',
    'Corpo 3D',
    'O corpo em 3D, dores comuns e o que cada exercício trabalha',
    'corpo 3d musculos anatomia dor',
  ],
  [
    '#/historico/cargas',
    'Cargas da força',
    'A evolução das suas cargas em cada exercício',
    'carga cargas peso forca musculacao exercicio evolucao agachamento supino',
    'alias',
  ],
  [
    '#/historico',
    'Análise da corrida',
    'Abra a Evolução e toque na corrida para ver ritmo, frequência, mapa e parciais',
    'analise corrida detalhe parciais mapa ritmo voltas grafico splits ultima corrida corridas feitas',
    'alias',
  ],
  [
    '#/planilha',
    'Treino de força',
    'O treino de força fica na Planilha, no dia marcado',
    'forca musculacao academia treino exercicios series',
    'alias',
  ],
  [
    '#/agenda',
    'Calendário',
    'A Agenda mostra os seus compromissos e eventos por data',
    'calendario datas dia mes compromisso',
    'alias',
  ],
  [
    '#/prontidao',
    'Check-in',
    'Como você acordou: sono, energia, dor e estresse',
    'checkin check-in como estou hoje registrar dor',
    'alias',
  ],
  [
    '#/historico/previsoes',
    'Zonas de treino',
    'Os seus ritmos e batimentos de cada zona, pelo seu teste',
    'zonas zona z1 z2 z3 z4 z5 ritmos ritmo limiar teste',
    'alias',
  ],
  [
    '#/perfil',
    'Temas do app',
    'Tema claro, escuro e o layout do app ficam no Perfil',
    'tema temas cor cores escuro claro layout aparencia visual orbita',
    'alias',
  ],
  ['#/perfil', 'Sair da conta', 'O botão de sair fica no fim do Perfil', 'sair deslogar trocar conta logout', 'alias'],
  [
    '#/pagamentos',
    'Pix da mensalidade',
    'O código Pix fica em Pagamentos e plano',
    'pix codigo copiar pagar chave',
    'alias',
  ],
  [
    '#/conexoes',
    'Conectar o relógio',
    'Garmin, Coros, Polar, Strava e outros',
    'relogio garmin coros polar strava zepp amazfit apple watch conectar sincronizar',
    'alias',
  ],
];
const CHAT_BARRA = ['#/', '#/planilha', '#/historico', '#/conversa', '#/mais'];
const CHAT = {
  ix: null,
  voc: null,
  telas: null,
  ixt: null,
  uid: null,
  msgs: [],
  ultima: '',
  dados: null,
  dadosEm: 0,
  ocupado: false,
};
function chatPreparar() {
  if (!CHAT.ix) {
    CHAT.ix = cnIndexar(CN_BASE);
    CHAT.voc = cnVocab(
      CN_BASE,
      'treino hoje amanha proximos semana evoluindo evolucao melhorando melhorei progredindo estagnado parado quilometros volume recorde tempo zonas ritmos ritmo limiar moderado leve sequencia constancia seguidas ultima ultimo corrida agua bebi meta sono vfc recuperacao recuperado dormi carga forca levantei agachamento prova mensalidade plano vence vencimento pagamento tenis tarefas habitos prioridades caderno quanto quantos quando faltei cansado triste motivacao planilha treinador loja eventos calendario agenda perfil conexoes mural retrospectiva meditacao yoga hidratacao metronomo',
    );
  }
  if (CHAT.uid !== S.user.id) {
    const cab = CHAT_TELAS_EXTRA.filter((x) =>
      x[4] === 'F' ? S.me.sexo === 'F' : x[4] === 'orbita' ? cadernoOn() : true,
    );
    CHAT.telas = buscaTelasAluno()
      .filter((x) => x[0][0] === '#' && x[0] !== '#/chat')
      .map((x) => ({ h: x[0], t: x[1], d: x[2], k: x[3], b: CHAT_BARRA.includes(x[0]) }))
      .concat(cab.map((x) => ({ h: x[0], t: x[1], d: x[2], k: x[3], alias: x[4] === 'alias' })));
    CHAT.ixt = cnIndexar(CHAT.telas.map((t) => ({ q: [t.t], k: t.k, r: t.d })));
    CHAT.uid = S.user.id;
    CHAT.msgs = [];
    CHAT.ultima = '';
    CHAT.dados = null;
    // a conversa fica só neste aparelho, enquanto o app está aberto (volta inteira depois de abrir a ajuda, por exemplo)
    try {
      const g = JSON.parse(sessionStorage.getItem('nx-chat') || 'null');
      if (g && g.u === S.user.id && Array.isArray(g.m)) {
        CHAT.msgs = g.m;
        CHAT.ultima = g.x || '';
      }
    } catch {}
  }
}
const chatNomeTela = (h) =>
  (CHAT.telas.find((t) => t.h === h && !t.alias) || CHAT.telas.find((t) => t.h === h) || { t: 'no app' }).t;
const CHAT_ONDE_TIRA =
  /\b(onde|aonde|fica|ficam|esta|estao|vejo|ver|acho|achar|encontro|encontrar|abro|abrir|abre|abra|acesso|acessar|chego|entro|vou|ir|leva|mostra|troco|trocar|mudo|mudar|altero|alterar|coloco|colocar|boto|tela|lugar|parte|menu|botao|aplicativo|app|opcao|funcao|negocio|coisa|eu|que|como|me|para|em|qual|os|as|o|a|de|do|da|meu|minha|meus|minhas)\b/g;
function chatAcharTela(n) {
  const resto = n.replace(CHAT_ONDE_TIRA, ' ').replace(/\s+/g, ' ').trim();
  let r = cnBuscar(CHAT.ixt, resto);
  if (!r.length || r[0].nota < 1.6) {
    const k = CHAT.telas.findIndex((t) => !t.alias && cnNorm(t.t) === resto);
    if (k < 0) return null;
    r = [{ i: k, nota: 9 }];
  }
  const T = CHAT.telas[r[0].i],
    art = CN_BASE.find((b) => b.aj && b.h === T.h),
    ac = [['Abrir ' + chatNomeTela(T.h), T.h]];
  const seg = r[1] && r[1].nota > r[0].nota * 0.8 && CHAT.telas[r[1].i].h !== T.h ? CHAT.telas[r[1].i] : null;
  if (seg) ac.push(['Abrir ' + chatNomeTela(seg.h), seg.h]);
  if (art) ac.push(['Ver o passo a passo', '/ajuda/#' + art.aj]);
  return {
    p: [
      `${T.t}: ${T.d}.`,
      T.alias
        ? 'É só tocar no botão abaixo.'
        : T.b
          ? 'Fica na barra de baixo do app. Toque no botão para abrir agora.'
          : `Fica em Mais › ${T.t}. Toque no botão para abrir agora.`,
    ],
    ac,
    sei: 2,
    id: 't' + T.h,
  };
}

/* ----- os números do aluno, lidos do que o app já guarda (nada é gravado) ----- */
async function chatDados() {
  if (CHAT.dados && Date.now() - CHAT.dadosEm < 3 * 6e4) return CHAT.dados;
  const u = S.user.id,
    hoje = isoDia(new Date()),
    q = (p) =>
      p.then(
        (r) => r.data || [],
        () => [],
      );
  const [plano, corr, sess, hid, gar, part, cob, tenis] = await Promise.all([
    buscarPlano(u, isoDia(Date.now() - 28 * 864e5), isoDia(Date.now() + 7 * 864e5)).catch(() => []),
    q(
      sb
        .from('nx_corridas')
        .select('id,data,tipo,titulo,distancia_m,duracao_s,plano_id,avulsa,tenis_id,parciais,voltas:analise->voltas')
        .eq('aluno_id', u)
        .gte('data', isoDia(Date.now() - 180 * 864e5))
        .order('data', { ascending: false }),
    ),
    buscarSessoes(u, 30).catch(() => []),
    q(sb.from('nx_hidratacao').select('ml,meta').eq('aluno_id', u).eq('dia', hoje).limit(1)),
    q(
      sb
        .from('nx_garmin_dia')
        .select('dia,sono_s,vfc,fc_repouso')
        .eq('aluno_id', u)
        .gte('dia', isoDia(Date.now() - 28 * 864e5))
        .order('dia', { ascending: false }),
    ),
    q(
      sb
        .from('nx_participacoes')
        .select('titulo,data,distancia')
        .eq('aluno_id', u)
        .gte('data', hoje)
        .order('data')
        .limit(1),
    ),
    q(
      sb
        .from('nx_cobrancas')
        .select('descricao,vencimento,status,valor')
        .eq('org_id', S.org.id)
        .eq('aluno_id', u)
        .in('status', ['aberta', 'informada'])
        .order('vencimento')
        .limit(1),
    ),
    q(sb.from('nx_tenis').select('id,nome,km_inicial,limite_km,principal').eq('aluno_id', u).is('aposentado_em', null)),
  ]);
  const corridas = corr.filter(ehCorr);
  // quilometragem de cada tênis: todas as corridas dele, não só as recentes
  const kmT = {};
  if (tenis.length)
    (
      await q(
        sb
          .from('nx_corridas')
          .select('tenis_id,distancia_m')
          .in(
            'tenis_id',
            tenis.map((t) => t.id),
          ),
      )
    ).forEach((c) => (kmT[c.tenis_id] = (kmT[c.tenis_id] || 0) + (+c.distancia_m || 0) / 1000));
  tenis.forEach((t) => (t.km = (+t.km_inicial || 0) + (kmT[t.id] || 0)));
  const equipe = await (typeof carregarEquipe === 'function' ? carregarEquipe() : Promise.resolve([])).catch(() => []);
  CHAT.dados = {
    hoje,
    equipe: equipe || [],
    plano,
    corr,
    corridas,
    sess,
    hid: hid[0] || null,
    gar,
    prova: part[0] || null,
    cob: cob[0] || null,
    tenis,
    res: chatResumo(corridas, hoje),
  };
  CHAT.dadosEm = Date.now();
  return CHAT.dados;
}
const chatKm = (n) => (Math.round(n * 10) / 10).toLocaleString('pt-BR') + ' km';
const chatDiaNome = (iso) => ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][new Date(iso + 'T12:00:00').getDay()];
function chatTreinoTxt(p) {
  const t = p.titulo || nomeTipo(p.tipo);
  let km = +p.distancia_km || 0;
  if (!km) {
    try {
      const e = estruturaDe(p);
      if (e) km = resumoEstrutura(e, perfilCorrida(S.me)).km || 0;
    } catch {}
  }
  return { t, km };
}
// nome cadastrado todo em maiúsculas ("JANAINA") sai como "Janaina"
const chatNome = () => {
  const n = firstName(S.me.apelido || S.me.nome || '') || 'atleta';
  return n.length > 2 && n === n.toUpperCase() ? n[0] + n.slice(1).toLowerCase() : n;
};
const chatSemDado = (oQue, rota, rotulo) => ({
  p: [`Ainda não há ${oQue} no seu app. Assim que tiver, eu mostro aqui.`],
  ac: rota ? [[rotulo, rota]] : null,
});
/** "Como foi meu treino?": lê o treino feito (hoje, ontem ou o último) contra a faixa de ritmo pedida na planilha.
 *  Regra do treinador: não fala de frequência cardíaca; treino dentro da faixa é ótimo treino. As contas ficam em
 *  rcLeituraTreino (testada em scripts/testes/relatorio-corrida.test.js). */
function chatComoFoiTreino(d) {
  const t = CHAT.agora || '';
  const ontem = /\bontem\b/.test(t),
    hojeQ = /\bhoje\b/.test(t);
  const alvo = ontem ? isoDia(new Date(d.hoje + 'T12:00:00').getTime() - 864e5) : d.hoje;
  const feitas = d.corridas.filter((x) => x.distancia_m > 0 && x.duracao_s > 0);
  let c = feitas.find((x) => isoDia(x.data) === alvo);
  if (!c && !ontem && !hojeQ) c = feitas[0];
  const quando = (iso) =>
    iso === d.hoje
      ? 'de hoje'
      : iso === isoDia(new Date(d.hoje + 'T12:00:00').getTime() - 864e5)
        ? 'de ontem'
        : `de ${chatDiaNome(iso)}, dia ${iso.slice(8)}/${iso.slice(5, 7)}`;
  if (!c) {
    const forca = (d.sess || []).find((x) => x.iniciado_em && isoDia(x.iniciado_em) === alvo);
    if (forca)
      return {
        p: [
          `O seu treino de força ${quando(alvo)} está registrado${forca.treino_titulo ? ` (${forca.treino_titulo})` : ''}. Treino feito é treino que conta.`,
          'Quem lê a execução e as cargas é o seu treinador, na resposta dele ao treino.',
        ],
        ac: [['Abrir a Evolução', '#/historico']],
      };
    const dia = d.plano.filter((p) => p.data === alvo);
    if (dia.length && dia.every((p) => p.tipo === 'folga'))
      return {
        p: [
          `Não recebi nenhum treino ${quando(alvo)}, e na sua planilha ${ontem ? 'era' : 'é'} dia de descanso. O descanso faz parte do treino.`,
          'Se você treinou, espere o relógio sincronizar e me pergunte de novo.',
        ],
        ac: [['Abrir a planilha', '#/planilha']],
      };
    return {
      p: [
        `Ainda não recebi o seu treino ${quando(alvo)}.`,
        'Se você já fez, espere o relógio sincronizar (ou registre o treino pelo app) e me pergunte de novo.',
      ],
      ac: [['Abrir a Hoje', '#/']],
    };
  }
  const dia = isoDia(c.data);
  const p = (c.plano_id && d.plano.find((x) => x.id === c.plano_id)) || null;
  const perfil = typeof perfilCorrida === 'function' ? perfilCorrida(S.me) : null;
  const L = rcLeituraTreino(c, p, {
    paces: perfil && perfil.paces ? perfil.paces : null,
    etapas: typeof etapasDasSeries === 'function' ? etapasDasSeries : null,
  });
  const nome = (p && p.titulo) || c.titulo || 'treino';
  const pace = c.duracao_s / (c.distancia_m / 1000);
  const NZ = {
    leve: 'leve',
    maratona: 'de ritmo de maratona',
    limiar: 'de limiar',
    intervalado: 'de intervalado',
    tiros: 'de tiros',
  };
  const fx = L.faixa ? `a faixa ${NZ[L.zona] || 'pedida'} da sua planilha (${faixaPace(L.faixa)})` : '';
  const un = L.modo === 'tiros' ? ['tiro', 'tiros'] : ['quilômetro', 'quilômetros'];
  const qt = (n) => `${n} ${n === 1 ? un[0] : un[1]}`;
  const ps = [];
  if (L.otimo === true) {
    ps.push(`O seu ${nome} ${quando(dia)} foi um ótimo treino, ${chatNome()}.`);
    ps.push(
      L.modo === 'media'
        ? `Você correu ${fmtKm(c.distancia_m)} a ${fmtPace(pace)} de média, dentro d${fx}.`
        : `${L.dentro === L.total ? `Os ${qt(L.total)} ficaram` : `${L.dentro} de ${qt(L.total)} ficaram`} dentro d${fx}.`,
    );
    ps.push('Ficar dentro da faixa é o que faz o treino cumprir o papel dele. Continue assim.');
  } else if (L.otimo === false) {
    ps.push(
      `Treino feito, ${chatNome()}: ${nome} ${quando(dia)}, ${fmtKm(c.distancia_m)} a ${fmtPace(pace)} de média.`,
    );
    const maisRap = L.rapidos >= L.lentos;
    ps.push(
      L.modo === 'media'
        ? `O ritmo médio ficou ${maisRap ? 'mais rápido' : 'mais lento'} que ${fx}.`
        : L.dentro === 0 && (L.rapidos === L.total || L.lentos === L.total)
          ? `Os ${qt(L.total)} saíram mais ${maisRap ? 'rápidos' : 'lentos'} que ${fx}.`
          : `${L.dentro} de ${qt(L.total)} ficaram dentro d${fx}; ${maisRap ? `${L.rapidos} ${L.rapidos === 1 ? 'saiu' : 'saíram'} mais ${L.rapidos === 1 ? 'rápido' : 'rápidos'}` : `${L.lentos} ${L.lentos === 1 ? 'saiu' : 'saíram'} mais ${L.lentos === 1 ? 'lento' : 'lentos'}`} que ela.`,
    );
    ps.push(
      maisRap
        ? 'O treino rende mais quando fica dentro da faixa. No próximo, segure o ritmo no começo e deixe o relógio guiar você.'
        : 'Acontece em dia de calor, de cansaço ou de percurso com subida. Conte para o seu treinador como você se sentiu, que ele ajusta se for preciso.',
    );
  } else {
    ps.push(
      `Treino feito, ${chatNome()}: ${nome} ${quando(dia)}, ${fmtKm(c.distancia_m)} em ${fmtDur(c.duracao_s)}, a ${fmtPace(pace)} de média.`,
    );
    ps.push(
      L.semLeitura
        ? 'As voltas dos tiros não vieram separadas do relógio, então não consigo conferir tiro por tiro. O seu treinador vê os detalhes na análise.'
        : L.modo === 'tiros'
          ? `Li ${qt(L.total)}, com média de ${fmtPace(L.med)}. O seu treinador confere os detalhes na análise.`
          : 'Treino cumprido é o que constrói a sua evolução. O seu treinador vê os detalhes na análise.',
    );
  }
  return {
    p: ps,
    tiles: [
      [fmtKm(c.distancia_m), 'distância'],
      [fmtDur(c.duracao_s), 'tempo'],
      [fmtPace(pace), 'ritmo médio'],
    ],
    ac: [['Ver a análise', '#/corrida/' + c.id]],
  };
}
const CHAT_PESSOAL =
  /\b(meu|minha|meus|minhas|eu|mim|comigo|sou|estou|to|tenho|fiz|corri|bebi|dormi|ultimo|ultima|hoje|amanha|quanto|quantos|quanta|quando|como (esta|foi|estou|vai))\b/;
// perguntas sobre os dados do aluno. Tom: começa pelo que está bom, mostra o número real e aponta o próximo passo
// do jeito que o treinador pediu. Nunca contradiz a planilha.
// treinadores do aluno, com a área de cada um (mesma regra da tela Treinador)
function chatTreinadores(equipe) {
  const porId = Object.fromEntries((equipe || []).map((p) => [p.user_id, p]));
  const l = [...new Set([S.me.treinador_corrida_id, S.me.treinador_forca_id, S.me.treinador_id])]
    .filter((id) => id && porId[id])
    .map((id) => ({
      nome: porId[id].nome,
      area:
        id === S.me.treinador_forca_id
          ? 'força'
          : id === S.me.treinador_corrida_id
            ? 'corrida'
            : faz('corrida') && !S.me.treinador_corrida_id
              ? 'corrida'
              : faz('musculacao') && !S.me.treinador_forca_id
                ? 'força'
                : '',
    }));
  // corrida primeiro, depois força
  return l.sort((x, y) => (x.area === 'corrida' ? 0 : 1) - (y.area === 'corrida' ? 0 : 1));
}
const chatDataBR = (iso) => {
  const d = new Date(String(iso).length <= 10 ? iso + 'T12:00:00' : iso);
  return isNaN(d) ? '' : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
};
const CHAT_DADOS = [
  // perguntas básicas sobre a conta: treinador, nome, matrícula, entrada, objetivo, modalidades, contato e idade
  {
    re: /quem (e|sao|eh|seria) (o |a |os )?(meu|meus|minha|nosso|nossos)s? (treinador|treinadores|treinadora|professor|professora|professores|prof|profe|coach|personal)|(nome|nomes) d(o|os|e|a) (meu |meus |minha )?(treinador|treinadores|treinadora|professor|professora|professores|prof|profe|coach|personal)|(treinador|treinadores|treinadora|professor|professora|professores|prof|profe|coach|personal) .*(nome dele|nome dela|como (ele |ela )?(se )?chama)|(meu|meus|minha) (treinador|treinadores|treinadora|professor|professora|professores|prof|profe|coach|personal) (e quem|sao quem|se chama|chama)|como (se )?chama (o |a )?(meu |minha )?(treinador|treinadores|treinadora|professor|professora|professores|prof|profe|coach|personal)|quem (e que )?me (treina|acompanha|orienta)|quem (monta|faz|passa|prescreve|cuida d[oa]) (o |a |os |as )?(meu|meus|minha|minhas) (treino|treinos|planilha|corrida|forca|musculacao)|(meu |minha )?(treinador|treinadores|treinadora|professor|professora|professores|prof|profe|coach|personal) de (corrida|forca|musculacao)/,
    solto: true,
    fn: (d) => {
      const t = chatTreinadores(d.equipe),
        ac = [['Falar com o treinador', '#/conversa']];
      if (!t.length)
        return {
          p: ['O seu treinador aparece na aba Treinador, com a conversa de vocês e os horários de atendimento.'],
          ac,
        };
      if (t.length === 1)
        return {
          p: [`Quem cuida do seu treino é ${t[0].nome}. Para falar com ${firstName(t[0].nome)}, use a aba Treinador.`],
          ac,
        };
      return {
        p: [
          t
            .map((x) =>
              x.area ? `Na ${x.area}, quem cuida do seu treino é ${x.nome}.` : `${x.nome} também acompanha você.`,
            )
            .join(' '),
          'Cada um tem a sua conversa com você na aba Treinador.',
        ],
        ac,
      };
    },
  },
  {
    re: /(e|sao|eh) (bom|boa|bons|competente|competentes|confiavel|confiaveis|qualificado|qualificados|de confianca)\b.*\?*$|posso confiar n[oa]s? (meu |meus |minha )?(treinador|treinadores|professor|professores|planilha|treino)/,
    solto: true,
    fn: () =>
      /treinador|professor|\bprof|coach|gabriel|orlando|nexos|(minha|a|essa) planilha|^(o |esse |este |meu )?treino( de hoje| da planilha)? (e|eh) bom/.test(
        CHAT.agora || '',
      )
        ? {
            p: [
              'Pode confiar. O seu treino é montado e acompanhado pelos professores da Nexos, que olham os seus registros no app e ajustam a planilha conforme o seu corpo responde.',
            ],
            ac: [['Falar com o treinador', '#/conversa']],
          }
        : null,
  },
  {
    re: /(trocar|mudar|troca|mudanca) de (treinador|professor|prof|coach)|(quero|queria|posso ter) (outro|outra) (treinador|professor|treinadora|professora)/,
    solto: true,
    fn: () => ({
      p: ['Esse assunto é direto com a equipe da Nexos. Escreva na aba Treinador, que eles combinam com você.'],
      ac: [['Falar com o treinador', '#/conversa']],
    }),
  },
  {
    re: /qual (e )?(o )?(seu|teu) nome|como (voce|vc|tu|vcs) (se )?chama|quem (e|eh) (voce|vc|tu)\b|voce (e|eh) (quem|o que|uma ia|um robo|uma pessoa|humano)/,
    solto: true,
    fn: () => {
      const i = chatIdx((b) => /^Eu sou o chat da Nexos/.test(b.r));
      return i >= 0 ? { p: [CN_BASE[i].r] } : null;
    },
  },
  // "detalhe todo o meu perfil": junta o cadastro e os números de corredor numa resposta só
  {
    re: /\b(meu|o meu|todo (o )?meu) perfil\b|perfil (de|como) (corredor|corredora|atleta|aluno|aluna)|(me descreva|me descreve|descreva (eu|a mim)|fale (de|sobre) mim|fala (de|sobre) mim|me conta sobre mim|resumo (sobre|de) mim|meu resumo|me resuma)|sabe\w* (sobre|de) mim|^(de|sobre) mim$|\b(conta|conte|diga|diz|escreva|descreva) .*(sobre|de) mim\b|me (escreva|descreva) como (atleta|corredor|corredora|aluno|aluna)|quem sou eu como (atleta|corredor|corredora)|(meus|todos os meus) (dados|numeros)$|como (eu )?sou como (atleta|corredor|corredora)/,
    solto: true,
    fn: (d) => {
      // "onde edito meu perfil" continua indo para a tela
      if (
        /\b(onde|editar|edito|mudar|mudo|trocar|troco|alterar|altero|foto|cor|cores|tema|senha|sair)\b/.test(
          CHAT.agora || '',
        )
      )
        return {
          p: ['Os seus dados, a foto e as cores do app ficam no seu perfil. Lá você confere e edita tudo.'],
          ac: [['Abrir o perfil', '#/perfil']],
        };
      const r = d.res,
        nome = chatNome(),
        seq = chatSemanas(d.corr.map((c) => c.data).concat(d.sess.map((s) => s.iniciado_em)), d.hoje),
        tr = chatTreinadores(d.equipe),
        mods = [faz('corrida') && 'corrida', faz('musculacao') && 'musculação'].filter(Boolean),
        longa = d.corridas.reduce((m, c) => Math.max(m, (+c.distancia_m || 0) / 1000), 0),
        pf = faz('corrida') ? perfilCorrida(S.me) : null,
        tp = d.tenis.find((t) => t.principal) || d.tenis[0],
        p = [],
        tiles = [];
      let quem = `Você é ${S.me.nome}`;
      if (S.me.criado_em) quem += `, na Nexos desde ${chatDataBR(S.me.criado_em)}`;
      if (mods.length) quem += `, e treina ${mods.join(' e ')}`;
      p.push(quem + '.');
      if (tr.length)
        p.push(
          tr.length === 1
            ? `Quem cuida do seu treino é ${tr[0].nome}.`
            : tr.map((x) => (x.area ? `Na ${x.area}, ${x.nome}` : x.nome)).join('. ') + '.',
        );
      if (S.me.objetivo) p.push(`Seu objetivo: ${String(S.me.objetivo).slice(0, 160)}`);
      const fatos = [];
      if (seq > 1) fatos.push(`${seq} semanas seguidas de treino`);
      if (r.n4) fatos.push(`${r.n4} ${r.n4 === 1 ? 'corrida' : 'corridas'} e ${chatKm(r.km4)} nas últimas 4 semanas`);
      if (r.pace4) fatos.push(`ritmo médio de ${fmtPace(r.pace4)}`);
      if (longa >= 1) fatos.push(`maior corrida dos últimos 6 meses com ${chatKm(longa)}`);
      if (d.sess.length)
        fatos.push(`${d.sess.length} ${d.sess.length === 1 ? 'treino' : 'treinos'} de força no último mês`);
      if (fatos.length) p.push('Como atleta, hoje: ' + fatos.join(', ') + '.');
      else p.push('Os seus números de treino aparecem aqui assim que você registrar os primeiros treinos.');
      if (pf && pf.paces && pf.paces.leve)
        p.push(
          `Seu ritmo leve, pelo teste, fica em ${faixaPace(pf.paces.leve)}${pf.paces.limiar ? ` e o de limiar em ${faixaPace(pf.paces.limiar)}` : ''}.`,
        );
      const extra = [];
      if (d.prova) extra.push(`próxima prova: ${d.prova.titulo}, em ${chatDataBR(d.prova.data)}`);
      if (tp) extra.push(`tênis ${tp.nome} com ${Math.round(tp.km)} km`);
      if (extra.length) p.push(extra.join('; ').replace(/^./, (c) => c.toUpperCase()) + '.');
      if (seq) tiles.push([seq + ' sem', 'em sequência']);
      if (r.km4) tiles.push([chatKm(r.km4), 'em 4 semanas']);
      if (r.pace4) tiles.push([fmtPace(r.pace4), 'ritmo médio']);
      return {
        p: [`Aqui está o seu perfil, ${nome}.`].concat(p),
        tiles,
        ac: [
          ['Ver a Evolução', '#/historico'],
          ['Abrir o perfil', '#/perfil'],
        ],
      };
    },
  },
  {
    re: /qual (e )?(o )?meu nome|como (e que )?(eu )?me chamo|sabe (o )?meu nome|quem sou eu|como voce me chama/,
    solto: true,
    fn: () => ({
      p: [
        `Você é ${S.me.nome}${S.me.apelido ? `, e aqui no app aparece como ${S.me.apelido}` : ''}. Para mudar o nome ou o apelido, abra o seu perfil.`,
      ],
      ac: [['Abrir o perfil', '#/perfil']],
    }),
  },
  {
    re: /matricula|numero de aluno|meu numero na nexos/,
    fn: () =>
      S.me.matricula
        ? { p: [`A sua matrícula na Nexos é a de número ${S.me.matricula}.`], ac: [['Abrir o perfil', '#/perfil']] }
        : {
            p: ['A sua matrícula ainda não aparece no app. O seu treinador pode confirmar o número para você.'],
            ac: [['Falar com o treinador', '#/conversa']],
          },
  },
  {
    re: /(desde quando|ha quanto tempo|quanto tempo|quando) .*(sou aluno|sou aluna|estou na nexos|to na nexos|entrei|comecei na nexos|treino com voces|treino na nexos|faco parte)|quando (eu )?(entrei|comecei) na nexos|tempo de nexos/,
    solto: true,
    fn: (d) => {
      if (!S.me.criado_em) return null;
      const dias = Math.max(0, Math.round((new Date(d.hoje) - new Date(isoDia(new Date(S.me.criado_em)))) / 864e5)),
        meses = Math.floor(dias / 30.44),
        ha =
          dias < 1
            ? 'hoje'
            : dias < 60
              ? `há ${dias} ${dias === 1 ? 'dia' : 'dias'}`
              : meses < 24
                ? `há ${meses} meses`
                : `há ${Math.floor(meses / 12)} anos`;
      return {
        p: [
          `Você entrou no app da Nexos em ${chatDataBR(S.me.criado_em)}, ${ha}. Cada semana cumprida desde então conta.`,
        ],
      };
    },
  },
  {
    re: /qual (e )?(o )?meu objetivo|meu objetivo (e|qual)|objetivo (que )?(eu )?(cadastrei|coloquei|informei|tenho)|qual objetivo/,
    fn: () =>
      S.me.objetivo
        ? {
            p: [
              `O objetivo que está no seu cadastro é: ${String(S.me.objetivo).slice(0, 200)}`,
              'A sua planilha é montada em cima dele. Se o objetivo mudou, avise o seu treinador.',
            ],
            ac: [['Falar com o treinador', '#/conversa']],
          }
        : {
            p: [
              'Você ainda não informou um objetivo. Conte ao seu treinador o que você quer alcançar, e a planilha passa a mirar nisso.',
            ],
            ac: [['Falar com o treinador', '#/conversa']],
          },
  },
  {
    re: /(quais|qual|que) .*(minhas modalidades|minha modalidade|modalidades? (eu )?(faco|tenho|treino))|o que eu (treino|faco) na nexos|(faco|treino) (corrida|musculacao|forca) (ou|e) (corrida|musculacao|forca)\b.*\?/,
    fn: () => {
      const m = [faz('corrida') && 'corrida', faz('musculacao') && 'musculação'].filter(Boolean);
      return {
        p: [
          m.length
            ? `Na Nexos você treina ${m.join(' e ')}. Os treinos ficam na sua planilha.`
            : 'Os seus treinos ficam na planilha.',
        ],
        ac: [['Abrir a planilha', '#/planilha']],
      };
    },
  },
  {
    re: /(qual|que) .*(meu )?(e-?mail|telefone|celular|whatsapp|zap) .*(cadastr|esta|tenho|registr)|(meu|qual meu|qual o meu|qual e o meu) (e-?mail|telefone|celular|whatsapp)( cadastrado)?$/,
    fn: () => ({
      p: [
        [S.me.email && `O e-mail do seu cadastro é ${S.me.email}.`, S.me.telefone && `O telefone é ${S.me.telefone}.`]
          .filter(Boolean)
          .join(' ') || 'O seu contato ainda não está preenchido no cadastro.',
        'Para corrigir, abra o seu perfil.',
      ],
      ac: [['Abrir o perfil', '#/perfil']],
    }),
  },
  {
    re: /(qual|quantos) .*(minha idade|anos (eu )?tenho)|quando (e|eh) (o )?meu aniversario|meu aniversario|minha data de nascimento|quando (eu )?nasci/,
    fn: (d) => {
      if (!S.me.nascimento)
        return {
          p: ['A sua data de nascimento ainda não está no cadastro. Você pode preencher no seu perfil.'],
          ac: [['Abrir o perfil', '#/perfil']],
        };
      const n = String(S.me.nascimento).slice(0, 10),
        idade = +d.hoje.slice(0, 4) - +n.slice(0, 4) - (d.hoje.slice(5) < n.slice(5) ? 1 : 0);
      return {
        p: [`No seu cadastro, você nasceu em ${chatDataBR(n)} e tem ${idade} anos.`],
        ac: [['Abrir o perfil', '#/perfil']],
      };
    },
  },
  {
    // "como foi meu treino hoje?": pergunta sobre um treino já feito, não sobre o que está na planilha
    re: /como (foi|fui|me sai|ficou) .*(treino|corrida|longao|rodagem|tiros?|hoje|ontem)|(treino|corrida|longao|rodagem|tiros?) (de hoje |de ontem |hoje |ontem )?(foi|ficou) (bom|boa|bem|otimo|otima|legal|ruim|certo)|fui bem (no treino|na corrida|no longao|nos tiros|hoje|ontem)|mandei bem|fiquei (dentro )?(na|da) (zona|faixa)|(avalia|avalie|analisa|analise) (o )?meu treino/,
    solto: true,
    fn: (d) => chatComoFoiTreino(d),
  },
  {
    re: /treino (de |do dia de )?hoje|o que (eu )?(faco|tenho|vou fazer) hoje|qual (e )?(o )?(meu )?treino\b/,
    fn: (d) => {
      const dia = d.plano.filter((p) => p.data === d.hoje);
      if (!dia.length)
        return {
          p: ['Abra a tela Hoje para ver o seu treino do dia, com todos os detalhes.'],
          ac: [['Abrir a Hoje', '#/']],
        };
      const folga = dia.every((p) => p.tipo === 'folga');
      if (folga)
        return {
          p: [
            'Hoje é dia de descanso na sua planilha. O descanso faz parte do treino: é nele que o corpo fica mais forte.',
          ],
          ac: [['Abrir a planilha', '#/planilha']],
        };
      const l = dia.filter((p) => p.tipo !== 'folga').map(chatTreinoTxt);
      const r = {
        p: [
          `Hoje é dia de ${l.map((x) => x.t).join(' e ')}.`,
          'Siga os ritmos da planilha, que foram calculados para você.',
        ],
        ac: [['Abrir o treino', '#/']],
      };
      const desc = dia.map((p) => p.descricao).filter(Boolean)[0];
      if (desc) r.p.splice(1, 0, String(desc).slice(0, 260));
      if (l[0].km) r.tiles = [[chatKm(l[0].km), 'previsto']];
      return r;
    },
  },
  {
    re: /amanha|proximos (treinos|dias)|resto da semana|o que vem (depois|pela frente)|treinos da semana/,
    fn: (d) => {
      const l = d.plano.filter((p) => p.data > d.hoje).slice(0, 6);
      if (!l.length)
        return {
          p: [
            'Os próximos dias ainda não foram liberados na sua planilha. Assim que o seu treinador liberar, eles aparecem lá.',
          ],
          ac: [['Abrir a planilha', '#/planilha']],
        };
      return {
        p: [
          'Os próximos dias da sua planilha:',
          l.map((p) => `${chatDiaNome(p.data)}: ${p.tipo === 'folga' ? 'Descanso' : chatTreinoTxt(p).t}`).join(' · '),
        ],
        ac: [['Abrir a planilha', '#/planilha']],
      };
    },
  },
  // "eu sou bom atleta?": começa pelo sim e mostra os números reais do aluno
  {
    re: /\b(sou|seria|to sendo|estou sendo|me acho|me considero) (um |uma |muito |mt |tao )*(bom|boa|otimo|otima|ruim|pessimo|pessima|mau|ma|fraco|fraca|lento|lenta|devagar|mediano|mediana)( (atleta|corredor|corredora|aluno|aluna|nisso|na corrida|no treino|na musculacao))?\b|\b(sou|ja sou|me considero|posso me considerar|da para me chamar de) (um |uma )?(atleta|corredor|corredora)\b|(levo|leve|levar) jeito|jeito (pra|para|de|com|pro) (correr|a corrida|corrida|isso|treinar|a coisa|atleta)|tenho (talento|futuro|potencial|jeito)|sirvo (pra|para) (correr|corrida|isso|treinar)|nasci (pra|para) (correr|isso)/,
    solto: true,
    fn: (d) => {
      // "sou bom em matemática?" é outro assunto: só vale para treino, corrida e força
      if (/\b(em|de) (?!corrida|treino|treinar|correr|musculacao|forca|tudo|nada)[a-z]{3,}/.test(CHAT.agora || ''))
        return null;
      const r = d.res,
        seq = chatSemanas(d.corr.map((c) => c.data).concat(d.sess.map((s) => s.iniciado_em)), d.hoje),
        nome = chatNome(),
        fim = 'Continue cumprindo a planilha no ritmo que o seu treinador passou, que os resultados acompanham.',
        tiles = [];
      if (seq) tiles.push([seq + ' sem', 'em sequência']);
      if (r.km4) tiles.push([chatKm(r.km4), 'em 4 semanas']);
      if (d.sess.length) tiles.push([String(d.sess.length), 'treinos de força']);
      if (!r.n4 && !d.sess.length && !seq)
        return {
          p: [
            `Você é atleta desde o primeiro treino, ${nome}. Atleta é quem treina com constância, e você já começou. Siga a planilha desta semana e os seus números aparecem aqui.`,
          ],
          ac: [['Abrir a planilha', '#/planilha']],
        };
      const fatos = [
        seq > 1 && `${seq} semanas seguidas de treino`,
        r.n4 && `${r.n4} ${r.n4 === 1 ? 'corrida' : 'corridas'} nas últimas 4 semanas, somando ${chatKm(r.km4)}`,
        !r.n4 &&
          d.sess.length &&
          `${d.sess.length} ${d.sess.length === 1 ? 'treino' : 'treinos'} de força registrados no último mês`,
      ].filter(Boolean);
      return {
        p: [
          `Você é atleta, ${nome}, e está no caminho certo. Atleta é quem treina com constância, e os seus números mostram isso${fatos.length ? ': ' + fatos.join(' e ') : ''}.`,
          fim,
        ],
        tiles,
        ac: [['Ver a Evolução', '#/historico']],
      };
    },
  },
  {
    re: /evolu|(ritmo|tempo) (esta |ta )?(caindo|baixando|melhor|melhorando)|melhor(ei|ando|ar)|progred|estou indo bem|to indo bem|estou bem no treino|estagn|parado no mesmo|nao (estou|to) (evoluindo|melhorando)/,
    solto: true,
    fn: (d) => {
      const r = d.res,
        seq = chatSemanas(d.corr.map((c) => c.data).concat(d.sess.map((s) => s.iniciado_em)), d.hoje),
        prev = d.plano.filter((p) => p.data < d.hoje && p.tipo !== 'folga' && !semCorrida(p)),
        // mesma regra das telas da equipe: corrida ligada ao treino ou, sem ligação, corrida no mesmo dia
        feitos = prev.filter(
          (p) =>
            d.corr.some((c) => c.plano_id === p.id) ||
            d.corr.some((c) => !c.plano_id && !c.avulsa && ehCorr(c) && isoDia(c.data) === p.data),
        ).length,
        nome = chatNome();
      const tiles = [];
      if (seq) tiles.push([seq + ' sem', 'em sequência']);
      if (r.km4) tiles.push([chatKm(r.km4), 'em 4 semanas']);
      if (prev.length) tiles.push([`${feitos} de ${prev.length}`, 'treinos em 4 semanas']);
      const ac = [['Ver a Evolução', '#/historico']];
      if (!r.n4 && !seq)
        return {
          p: [
            `Você está no começo, ${nome}, e é assim que todo mundo começa. Cada treino feito conta. Siga a planilha desta semana e os seus números aparecem aqui.`,
          ],
          ac: [['Abrir a planilha', '#/planilha']],
        };
      const ritmo = r.pace4 && r.pace4ant && r.pace4 < r.pace4ant - 2,
        volume = r.km4ant && r.km4 > r.km4ant * 1.03;
      if (ritmo || volume) {
        const p1 = ritmo
          ? `Você está evoluindo, ${nome}. O ritmo médio das suas corridas saiu de ${fmtPace(r.pace4ant)} para ${fmtPace(r.pace4)} nas últimas 4 semanas.`
          : `Você está evoluindo, ${nome}. Foram ${chatKm(r.km4)} nas últimas 4 semanas, contra ${chatKm(r.km4ant)} nas 4 anteriores.`;
        return {
          p: [
            p1,
            seq > 1
              ? `Isso vem da constância: ${seq} semanas seguidas de treino. Continue assim.`
              : 'Isso vem dos treinos que você cumpriu. Continue assim.',
          ],
          tiles,
          ac,
        };
      }
      const p1 =
        seq > 1
          ? `Você já tem ${seq} semanas seguidas de treino, ${nome}, e essa é a base de tudo.`
          : `Você está no caminho, ${nome}: cada treino feito constrói a sua base.`;
      const p2 =
        prev.length && feitos < prev.length
          ? `O próximo passo para os números andarem é cumprir os treinos da semana no ritmo que o seu treinador passou: nas últimas 4 semanas foram ${feitos} dos ${prev.length}. Cada treino a mais conta.`
          : prev.length
            ? // cumpriu tudo: o elogio vem com os números, sem falar em "estável" (quem começou há pouco nem tem mês anterior para comparar)
              `Você cumpriu os ${prev.length} treinos de corrida da planilha nas últimas 4 semanas${r.km4 ? `, somando ${chatKm(r.km4)}` : ''}. É essa regularidade que faz o ritmo e o fôlego melhorarem. Continue no ritmo que o seu treinador passou.`
            : 'Os seus números estão estáveis, o que é comum nesta fase. Seguindo a planilha no ritmo que o seu treinador passou, eles voltam a andar.';
      return { p: [p1, p2], tiles, ac: ac.concat([['Falar com o treinador', '#/conversa']]) };
    },
  },
  {
    re: /quanto(s)? (km|quilometros)|corri (essa|esta|na) semana|km (da|na|essa) semana|volume|km (do|no|esse) mes|quanto (eu )?corri/,
    fn: (d) => {
      const r = d.res,
        ini = isoDia(inicioSemana()),
        prev = d.plano
          .filter((p) => p.data >= ini && p.data <= chatSomaDias(ini, 6))
          .reduce((s, p) => s + (p.tipo === 'folga' ? 0 : chatTreinoTxt(p).km), 0);
      if (!r.kmSem && !r.kmMes)
        return {
          p: [
            'Ainda não há corrida registrada neste mês. Os treinos dos próximos dias estão na planilha, e cada um deles soma aqui.',
          ],
          ac: [['Abrir a planilha', '#/planilha']],
        };
      return {
        p: [
          `Nesta semana você já correu ${chatKm(r.kmSem)}${prev >= 1 ? ` dos ${chatKm(prev)} previstos` : ''}. No mês são ${chatKm(r.kmMes)}.`,
          r.kmAnt && r.kmMes >= r.kmAnt
            ? `É mais do que os ${chatKm(r.kmAnt)} do mês passado. Bom trabalho.`
            : 'Os treinos dos próximos dias já estão na planilha para você somar.',
        ],
        tiles: [
          [chatKm(r.kmSem), 'na semana'],
          [chatKm(r.kmMes), 'no mês'],
        ],
        ac: [['Ver a Evolução', '#/historico']],
      };
    },
  },
  {
    re: /recorde|melhor(es)? tempo|meu (5|10|21) ?k|\bpb\b|\brp\b/,
    fn: () => ({
      p: [
        'Os seus melhores tempos em 1 km, 5 km, 10 km e meia ficam em Meus recordes, calculados pelas parciais de cada corrida.',
      ],
      ac: [['Abrir Meus recordes', '#/recordes']],
    }),
  },
  {
    re: /(minhas|meus|quais) (sao )?(as |os )?(minhas |meus )?(zonas?|ritmos?)\b|vejo (minhas|meus|as|os) (zonas?|ritmos?)|ritmo (do|de|da) (z[1-5]|leve|limiar|moderado)|a que ritmo|que pace/,
    fn: () => {
      const pf = perfilCorrida(S.me),
        ac = [['Abrir Testes e previsões', '#/historico/previsoes']];
      if (!pf || !pf.paces)
        return {
          p: [
            'Os seus ritmos aparecem depois do seu teste. Até lá, siga a percepção de esforço que a planilha indica em cada treino.',
          ],
          ac,
        };
      const N = { leve: 'leve', maratona: 'moderado', limiar: 'limiar', intervalado: 'intervalado', tiros: 'tiros' };
      return {
        p: ['Os seus ritmos, calculados pelo seu teste:'],
        tiles: Object.keys(N)
          .filter((k) => pf.paces[k])
          .map((k) => [faixaPace(pf.paces[k]), N[k]]),
        ps: 'Esses são os ritmos que valem para a sua planilha.',
        ac,
      };
    },
  },
  {
    re: /sequencia|constancia|semanas seguidas|quantas semanas/,
    fn: (d) => {
      const seq = chatSemanas(d.corr.map((c) => c.data).concat(d.sess.map((s) => s.iniciado_em)), d.hoje);
      return seq
        ? {
            p: [
              `Você está com ${seq} ${seq > 1 ? 'semanas seguidas' : 'semana'} de treino. É a constância que faz o resultado aparecer.`,
            ],
            tiles: [[seq + (seq > 1 ? ' semanas' : ' semana'), 'em sequência']],
          }
        : {
            p: ['A sua sequência recomeça no próximo treino. Um treino nesta semana já conta.'],
            ac: [['Abrir a planilha', '#/planilha']],
          };
    },
  },
  {
    re: /ultim[ao] (corrida|treino(?! de forca))|como foi (a|o|minha|meu)/,
    fn: (d) => chatComoFoiTreino(d),
  },
  {
    re: /quanto (de agua|eu bebi|bebi)|agua (de )?hoje|meta de agua|falta beber|preciso beber hoje|bebi (pouca|muita|bastante) agua/,
    fn: (d) => {
      const ml = (d.hid && +d.hid.ml) || 0,
        meta = (d.hid && +d.hid.meta) || +S.me.meta_agua_ml || 0,
        L = (x) => (x / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' L';
      return {
        p: [
          meta
            ? `Hoje você já registrou ${L(ml)} da sua meta de ${L(meta)}. Um copo agora já ajuda a chegar lá.`
            : `Hoje você já registrou ${L(ml)} de água. Um copo agora já ajuda.`,
        ],
        tiles: meta
          ? [
              [L(ml), 'bebido'],
              [L(meta), 'meta de hoje'],
            ]
          : [[L(ml), 'bebido']],
        ac: [['Abrir a Hidratação', '#/agua']],
      };
    },
  },
  {
    re: /(meu|minha) (sono|vfc|recuperacao)|como (eu )?dormi|estou recuperad|to recuperad/,
    fn: (d) => {
      const g = d.gar.find((x) => x.sono_s || x.vfc);
      if (!g) return chatSemDado('dados de sono e VFC do relógio', '#/conexoes', 'Abrir Conexões');
      const vs = d.gar.map((x) => +x.vfc).filter(Boolean),
        med = vs.length >= 5 ? Math.round(vs.reduce((a, b) => a + b, 0) / vs.length) : 0,
        tiles = [];
      if (g.sono_s)
        tiles.push([
          `${Math.floor(g.sono_s / 3600)} h ${String(Math.round((g.sono_s % 3600) / 60)).padStart(2, '0')}`,
          'sono',
        ]);
      if (g.vfc) tiles.push([String(Math.round(g.vfc)), 'VFC']);
      const p = [
        `No último registro do seu relógio${g.sono_s ? `, você dormiu ${tiles[0][0]}` : ''}${g.vfc ? `${g.sono_s ? ' e' : ','} a sua VFC ficou em ${Math.round(g.vfc)}` : ''}.`,
      ];
      if (g.vfc && med)
        p.push(
          g.vfc >= med * 0.93
            ? `A sua média das últimas semanas é ${med}: o corpo está respondendo bem.`
            : `A sua média das últimas semanas é ${med}. Hoje vale cuidar do descanso e fazer o treino com calma. O seu treinador também vê esse dado.`,
        );
      return { p, tiles, ac: [['Abrir Dados do relógio', '#/relogio']] };
    },
  },
  {
    re: /(minha|minhas|qual) (a )?carga|ultimo treino de forca|quanto (eu )?(levantei|peguei)|meu agachamento/,
    fn: (d) => {
      const s = d.sess[0];
      return s
        ? {
            p: [
              `O seu último treino de força foi ${chatDiaNome(isoDia(s.iniciado_em))}, dia ${isoDia(s.iniciado_em).slice(8)}/${isoDia(s.iniciado_em).slice(5, 7)}. As cargas de cada exercício ficam guardadas, e a da próxima vez já vem calculada no app.`,
            ],
            ac: [['Ver as cargas', '#/historico/cargas']],
          }
        : chatSemDado('nenhum treino de força registrado', '#/planilha', 'Abrir a planilha');
    },
  },
  {
    re: /(minha|proxima) prova|quanto falta para a prova|quando e a prova|dias para a prova/,
    fn: (d) => {
      if (!d.prova)
        return {
          p: [
            'Você ainda não tem prova marcada no app. Quando escolher uma, registre em Eventos e provas para a planilha considerar.',
          ],
          ac: [['Abrir Eventos e provas', '#/eventos']],
        };
      const dias = Math.round((new Date(d.prova.data + 'T12:00:00') - new Date(d.hoje + 'T12:00:00')) / 864e5);
      return {
        p: [
          `A sua próxima prova é ${d.prova.titulo}, ${dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : `daqui a ${dias} dias`}. A planilha está montada para você chegar pronto.`,
        ],
        tiles: dias > 1 ? [[dias + ' dias', 'para a prova']] : null,
        ac: [['Abrir Eventos e provas', '#/eventos']],
      };
    },
  },
  {
    re: /mensalidade|meu plano|vence|vencimento|pagamento/,
    fn: (d) => {
      const ac = [['Abrir Pagamentos e plano', '#/pagamentos']];
      if (!d.cob)
        return {
          p: ['Não encontrei mensalidade em aberto no seu app. Os detalhes do seu plano ficam em Pagamentos e plano.'],
          ac,
        };
      const v = d.cob.vencimento;
      return {
        p: [
          `${d.cob.descricao ? d.cob.descricao + ': o' : 'O'} próximo vencimento é em ${v.slice(8)}/${v.slice(5, 7)}.`,
        ],
        ac,
      };
    },
  },
  {
    re: /(meu|meus) tenis|tenis .*(hora de trocar|trocar|aguenta)|trocar (o |de )?tenis|km do tenis|quantos km (tem )?(o )?(meu )?tenis/,
    fn: (d) => {
      const ac = [['Abrir Meus tênis', '#/tenis']],
        t = d.tenis.find((x) => x.principal) || d.tenis[0];
      if (!t)
        return {
          p: [
            'Você ainda não cadastrou um tênis. Cadastrando, o app soma a quilometragem sozinho a cada corrida e avisa a hora de trocar.',
          ],
          ac,
        };
      const perto = +t.limite_km && t.km >= t.limite_km * 0.9;
      return {
        p: [
          `O seu ${t.nome} está com ${chatKm(t.km)}.${perto ? ` O limite que você marcou é de ${Math.round(t.limite_km)} km: já vale pensar no próximo par.` : ' O app avisa quando ele chegar perto da hora de trocar.'}`,
        ],
        ac,
      };
    },
  },
  {
    re: /(minhas|meus) (tarefas|habitos|prioridades)|meu caderno|o que falta fazer hoje/,
    fn: () =>
      cadernoOn()
        ? {
            p: ['As suas tarefas, hábitos e prioridades de hoje ficam no Caderno do atleta.'],
            ac: [['Abrir o caderno', '#/caderno']],
          }
        : null,
  },
];
const chatIdx = (f) => CN_BASE.findIndex(f);
let chatIdCrise = -2,
  chatIdPeito = -2,
  chatIdPlan = -2;
// uma pergunta só, já reescrita na forma que a base entende
async function chatResponder1(n) {
  if (chatIdCrise === -2) {
    chatIdCrise = chatIdx((b) => /^Você importa/.test(b.r) && /188/.test(b.r));
    chatIdPeito = chatIdx((b) => b.c === 'alerta' && b.q.includes('senti dor no peito'));
    chatIdPlan = chatIdx((b) => b.q.includes('posso fazer diferente da planilha'));
  }
  const AL = [['Falar com o treinador', '#/conversa']];
  const base = cnBuscar(CHAT.ix, n, CN_BASE),
    top = base[0],
    item = top && CN_BASE[top.i],
    rota = chatRota(n);
  if (rota === 'crise' && chatIdCrise >= 0)
    return { p: [CN_BASE[chatIdCrise].r], cls: 'alerta', ac: AL, sei: 3, id: 'b' + chatIdCrise };
  if (rota === 'perigo' && chatIdPeito >= 0)
    return { p: [CN_BASE[chatIdPeito].r], cls: 'alerta', ac: AL, sei: 3, id: 'b' + chatIdPeito };
  if (item && item.c === 'alerta' && top.nota > 2.2)
    return { p: [item.r], cls: 'alerta', ac: AL, sei: 3, id: 'b' + top.i };
  if (rota === 'planilha' && chatIdPlan >= 0)
    return { p: [CN_BASE[chatIdPlan].r], sei: 2, id: 'b' + chatIdPlan, ac: AL };
  if (CHAT_RE_ONDE.test(n)) {
    const t = chatAcharTela(n);
    if (t) return t;
  }
  const conceito =
    /^(o que|oque|por que|porque|para que|pra que|como funciona|qual a diferenca|quem (foi|e)|de onde)/.test(n);
  if (!conceito || CHAT_PESSOAL.test(n))
    for (let k = 0; k < CHAT_DADOS.length; k++) {
      const d = CHAT_DADOS[k];
      if (d.re.test(n) && (d.solto || CHAT_PESSOAL.test(n) || !top || top.nota < 6)) {
        let r = null;
        try {
          CHAT.agora = n;
          r = d.fn(await chatDados());
        } catch (e) {
          console.error(e);
        }
        if (r) return Object.assign(r, { sei: 2, id: 'd' + k });
      }
    }
  if (top && top.nota >= 2.6 && (top.cob >= 0.5 || !base[1] || top.nota >= 1.5 * base[1].nota)) {
    const r = { p: [item.r], f: item.f, sei: 1, id: 'b' + top.i };
    if (item.aj)
      r.ac = (item.h ? [['Abrir ' + chatNomeTela(item.h), item.h]] : []).concat([
        ['Ver o passo a passo', '/ajuda/#' + item.aj],
      ]);
    const outras = base
      .slice(1, 3)
      .filter((x) => x.nota > top.nota * 0.72)
      .map((x) => CN_BASE[x.i].q[0]);
    if (outras.length) r.mais = outras;
    return r;
  }
  const perto = base
    .slice(0, 3)
    .filter((x) => x.nota > 1.2)
    .map((x) => CN_BASE[x.i].q[0]);
  return {
    p: [
      'Essa eu ainda não sei responder.',
      perto.length
        ? 'Veja se uma das perguntas abaixo ajuda, ou pergunte ao seu treinador.'
        : 'O seu treinador pode responder isso para você.',
    ],
    mais: perto,
    ac: [['Perguntar ao treinador', '#/conversa']],
    sei: 0,
  };
}
const CHAT_RE_PRON =
  /\b(isso|disso|nisso|isto|ele|ela|eles|elas|dele|dela)\b|\b(esse|essa|esses|essas|desse|dessa|este)( (treino|tipo|exercicio|zona|ritmo|negocio|coisa|ai|dai)s?)?$|\b(esse|essa|desse|dessa) (treino|tipo|exercicio|negocio|coisa)\b/;
/** devolve a lista de respostas (uma ou mais) para o texto do aluno */
async function chatResponder(texto) {
  chatPreparar();
  const inteira = cnEntender(texto, CHAT.voc);
  if (!cnTok(inteira).length && !/[0-9]/.test(inteira) && !CHAT_RE_ONDE.test(inteira))
    return [
      {
        p: [`Oi, ${chatNome()}. Pode perguntar do seu treino, dos seus números ou de qualquer outro assunto.`],
        sei: 1,
      },
    ];
  const partes = cnPartes(texto)
    .map((p) => cnEntender(p, CHAT.voc))
    .flatMap((p) =>
      p.split(
        /\s+e\s+(?=(?:qual|quais|quanto|quantos|quanta|como|o que|por que|porque|quando|onde|posso|devo|pode|tem como|da para|vale)\b)/,
      ),
    )
    .filter(Boolean);
  let rs = [await chatResponder1(inteira)];
  // "pra que serve esse treino?": o assunto é o da pergunta anterior
  if (CHAT.ultima && rs[0].sei <= 1 && cnTok(inteira).length <= 4 && CHAT_RE_PRON.test(inteira)) {
    const r = await chatResponder1(
      CHAT.ultima +
        ' ' +
        inteira.replace(
          /\b(esse|essa|esses|essas|isso|disso|desse|dessa|nisso|ele|ela|eles|elas|dele|dela|este|isto)\b/g,
          ' ',
        ),
    );
    if (r.sei) return [r];
  }
  if (partes.length > 1) {
    const rp = [];
    for (const p of partes.filter((x) => cnTok(x).length >= 2 || (cnTok(x).length === 1 && x.split(' ').length >= 3))) {
      const r = await chatResponder1(p);
      if (r.sei) rp.push(r);
    }
    const al = rp.find((r) => r.sei === 3);
    if (al) rs = [al];
    else if (rp.length && (rp.length > 1 || !rs[0].sei || rs[0].sei < rp[0].sei)) rs = rp;
  }
  // pergunta curta que continua a anterior: "e amanhã?", "por quê?"
  if (
    !rs[0].sei &&
    CHAT.ultima &&
    cnTok(inteira).length <= 3 &&
    /^(e |mas e |por que$|porque$|como assim|explica|e se )/.test(inteira)
  ) {
    const r = await chatResponder1(CHAT.ultima + ' ' + inteira);
    if (r.sei) rs = [r];
  }
  const vistos = new Set();
  rs = rs.filter((r) => (r.id ? !vistos.has(r.id) && vistos.add(r.id) : true)).slice(0, 3);
  if (rs[0].sei && rs[0].sei < 3) CHAT.ultima = inteira;
  return rs;
}

/* ----- tela ----- */
const CHAT_SUG = [
  'Qual é o meu treino de hoje?',
  'Estou evoluindo?',
  'Quanto corri na semana?',
  'O que é treino de limiar?',
  'Como foi minha última corrida?',
  'Onde ficam os eventos?',
  'Quais são os meus ritmos?',
  'Estou sem motivação',
  'O que é VFC?',
  'Dormi mal, posso treinar?',
  'Como compartilhar a corrida?',
  'De onde vem o nome Nexos?',
];
function chatMsgHTML(m) {
  if (m.eu) return `<div class="ch-m eu">${esc(m.t)}</div>`;
  const r = m.r;
  let h = r.p.map((x) => `<p>${esc(x)}</p>`).join('');
  if (r.tiles && r.tiles.length)
    h += `<div class="ch-tiles">${r.tiles.map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
  if (r.ps) h += `<p>${esc(r.ps)}</p>`;
  if (r.f) h += `<span class="ch-fonte">Fonte: ${esc(r.f)}</span>`;
  if (r.ac && r.ac.length)
    h += `<div class="ch-ac">${r.ac.map(([l, x], i) => `<a class="${i ? '' : 'p'}" href="${esc(x)}">${esc(l)}</a>`).join('')}</div>`;
  return `<div class="ch-m nx ${r.cls || ''}">${h}</div>`;
}
function chatSugerir(l) {
  const s = document.getElementById('ch-sug');
  if (s) s.innerHTML = l.map((x) => `<button type="button">${esc(x)}</button>`).join('');
}
function chatRolar() {
  const c = document.getElementById('ch-conv');
  if (c && c.lastElementChild) c.lastElementChild.scrollIntoView({ block: 'end' });
}
async function chatEnviar(texto) {
  texto = String(texto || '')
    .trim()
    .slice(0, 300);
  if (!texto || CHAT.ocupado) return;
  const conv = document.getElementById('ch-conv');
  if (!conv) return;
  CHAT.ocupado = true;
  CHAT.msgs.push({ eu: true, t: texto });
  conv.insertAdjacentHTML(
    'beforeend',
    chatMsgHTML({ eu: true, t: texto }) + '<div class="ch-m nx ch-dig" id="ch-dig"><i></i><i></i><i></i></div>',
  );
  chatSugerir([]);
  chatRolar();
  let rs;
  try {
    rs = await chatResponder(texto);
  } catch (e) {
    console.error(e);
    rs = [{ p: ['Não consegui responder agora. Tente de novo em instantes.'] }];
  }
  CHAT.ocupado = false;
  chatRegistrar(texto, rs[0], rs);
  rs.forEach((r) => CHAT.msgs.push({ r }));
  if (CHAT.msgs.length > 60) CHAT.msgs.splice(0, CHAT.msgs.length - 60);
  try {
    sessionStorage.setItem('nx-chat', JSON.stringify({ u: S.user.id, m: CHAT.msgs.slice(-40), x: CHAT.ultima }));
  } catch {}
  const dig = document.getElementById('ch-dig');
  if (!dig) return; // o aluno saiu da tela: a conversa fica guardada para quando voltar
  dig.outerHTML = rs.map((r) => chatMsgHTML({ r })).join('');
  const ult = rs[rs.length - 1];
  chatSugerir(ult.mais && ult.mais.length ? ult.mais : [...CHAT_SUG].sort(() => Math.random() - 0.5).slice(0, 4));
  chatRolar();
}
// cada pergunta vai para o Dossiê do chat da equipe. Se falhar, a conversa segue igual.
/** a resposta como o aluno viu, em texto corrido, para o Dossiê: parágrafos, números, fonte e botões de cada resposta */
function chatTextoInteiro(rs) {
  return rs
    .filter(Boolean)
    .map((r) => {
      const l = (r.p || []).slice();
      if (r.tiles && r.tiles.length) l.push('Números: ' + r.tiles.map(([v, t]) => `${v} ${t}`).join(' | '));
      if (r.ps) l.push(r.ps);
      if (r.f) l.push('Fonte: ' + r.f);
      if (r.ac && r.ac.length) l.push('Botões: ' + r.ac.map(([t]) => t).join(' | '));
      return l.join('\n');
    })
    .join('\n\n');
}
function chatRegistrar(texto, r, todas) {
  if (!chatOn() || !r) return;
  const id = String(r.id || '');
  const tipo =
    r.cls === 'alerta'
      ? 'alerta'
      : r.sei === 0
        ? 'nao_sei'
        : id[0] === 't'
          ? 'tela'
          : id[0] === 'd'
            ? 'dado'
            : id === 'b' + chatIdPlan
              ? 'planilha'
              : id
                ? 'base'
                : 'oi';
  sb.from('nx_chat_perguntas')
    .insert({
      org_id: S.org.id,
      aluno_id: S.user.id,
      texto: texto.slice(0, 300),
      tipo,
      resposta: chatTextoInteiro(todas || [r]).slice(0, 3000) || null,
    })
    .then(
      (x) => x && x.error && console.error(x.error),
      (e) => console.error(e),
    );
}
function chatLimpar() {
  CHAT.msgs = [];
  CHAT.ultima = '';
  try {
    sessionStorage.removeItem('nx-chat');
  } catch {}
  viewChat();
}
async function viewChat() {
  if (!chatOn()) return void (location.hash = '#/');
  chatPreparar();
  chatDados().catch(() => {});
  if (!CHAT.msgs.length)
    CHAT.msgs.push({
      r: {
        p: [
          `Olá, ${chatNome()}! Eu sou o chat da Nexos. Leio os seus números do app e explico o seu treino de um jeito simples.`,
          'Também mostro onde fica cada coisa do aplicativo e converso sobre sono, motivação, dia a dia e outros assuntos.',
        ],
      },
    });
  $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a>
    <div class="ch" id="ch-raiz"><div class="ch-topo"><span class="ch-simb"><img src="icons/simbolo.svg" alt=""></span><div class="grow"><b>Chat da Nexos</b><small>o app conversando com você</small></div></div>
    <div class="ch-ops"><button type="button" id="ch-limpar">Limpar conversa</button><button type="button" id="ch-bal-bt" aria-pressed="${chatBalaoLigado()}">${chatBalaoLigado() ? 'Balão ligado' : 'Balão desligado'}</button></div>
    <div class="ch-conv" id="ch-conv" aria-live="polite">${CHAT.msgs.map(chatMsgHTML).join('')}</div>
    <div class="ch-pe"><div class="ch-sug" id="ch-sug"></div>
    <form id="ch-f" autocomplete="off"><input id="ch-t" type="text" placeholder="Pergunte o que quiser" aria-label="Sua pergunta" maxlength="300" enterkeyhint="send"><button type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form></div></div>`;
  chatSugerir(CHAT_SUG.slice(0, 4));
  document.getElementById('ch-sug').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) chatEnviar(b.textContent);
  };
  document.getElementById('ch-f').onsubmit = (e) => {
    e.preventDefault();
    const t = document.getElementById('ch-t');
    chatEnviar(t.value);
    t.value = '';
  };
  document.getElementById('ch-limpar').onclick = () =>
    CHAT.msgs.length > 1 ? chatLimpar() : toast('A conversa já está vazia.');
  document.getElementById('ch-bal-bt').onclick = (e) => {
    const on = !chatBalaoLigado();
    store.set('nx-chat-balao', on ? '' : 'off');
    e.currentTarget.setAttribute('aria-pressed', on);
    e.currentTarget.textContent = on ? 'Balão ligado' : 'Balão desligado';
    toast(on ? 'O balão volta a aparecer nas outras telas.' : 'Balão desligado. O chat continua em Mais.');
  };
  chatRolar();
  chatRecados();
}
/** recados da Nexos para o aluno dentro do chat (por exemplo, a correção de uma resposta). São avisos do sininho com
 *  a marca "novidade-chat": cada um entra na conversa uma vez, como fala do chat. Quem escreve é a equipe. */
async function chatRecados() {
  const u = S.user && S.user.id;
  if (!u || S.staff || S.espiar) return;
  let vistos = [];
  try {
    vistos = JSON.parse(localStorage.getItem('nx-chat-recados') || '[]');
  } catch {}
  const { data } = await sb
    .from('nx_notificacoes')
    .select('id,corpo,criado_em')
    .eq('user_id', u)
    .like('tag', 'novidade-chat%')
    .gte('criado_em', new Date(Date.now() - 14 * 864e5).toISOString())
    .order('criado_em')
    .limit(5)
    .then(
      (r) => r,
      () => ({ data: null }),
    );
  const novos = (data || []).filter((n) => n.corpo && !vistos.includes(n.id));
  if (!novos.length) return;
  novos.forEach((n) => CHAT.msgs.push({ r: { p: String(n.corpo).split(/\n+/).filter(Boolean), sei: 1 } }));
  try {
    localStorage.setItem('nx-chat-recados', JSON.stringify(vistos.concat(novos.map((n) => n.id)).slice(-40)));
    sessionStorage.setItem('nx-chat', JSON.stringify({ u, m: CHAT.msgs.slice(-40), x: CHAT.ultima }));
  } catch {}
  const conv = document.getElementById('ch-conv');
  if (conv) {
    conv.innerHTML = CHAT.msgs.map(chatMsgHTML).join('');
    chatRolar();
  }
  sb.from('nx_notificacoes')
    .update({ lida_em: new Date().toISOString() })
    .in(
      'id',
      novos.map((n) => n.id),
    )
    .is('lida_em', null)
    .then(
      () => {},
      () => {},
    );
}
const chatLinhaHTML = () =>
  chatOn()
    ? `<a class="list-item ch-linha" href="#/chat" style="color:inherit"><span class="ativ-ic">${CHAT_IC}</span><div class="grow"><b>Chat da Nexos</b><div class="small muted">Pergunte do seu treino, dos seus números e de onde fica cada coisa</div></div>${I.chev}</a>`
    : '';

/* ----- balão flutuante: toque abre o chat; dá para arrastar para qualquer canto e soltar no X para tirar ----- */
const chatBalaoLigado = () => store.get('nx-chat-balao') !== 'off';
function chatBalao() {
  let b = document.getElementById('ch-balao');
  const h = location.hash || '#/',
    mostra =
      chatOn() &&
      chatBalaoLigado() &&
      !/^#\/(chat|treino\/|gps\/|camera|conversa|salto\/|scan\/|movimento\/|passada\/)/.test(h);
  if (!mostra) {
    if (b) b.remove();
    return;
  }
  if (b) return;
  b = document.createElement('button');
  b.type = 'button';
  b.id = 'ch-balao';
  b.className = 'ch-balao';
  b.setAttribute('aria-label', 'Abrir o Chat da Nexos');
  b.innerHTML = '<img src="icons/simbolo.svg" alt="">';
  document.body.appendChild(b);
  const T = 54,
    limita = (x, y) => [Math.max(6, Math.min(innerWidth - T - 6, x)), Math.max(60, Math.min(innerHeight - T - 84, y))];
  const poe = (x, y) => Object.assign(b.style, { left: x + 'px', top: y + 'px' });
  const pos = store.get('nx-chat-balao-pos');
  const ini =
    pos && typeof pos.x === 'number'
      ? limita(pos.x * innerWidth, pos.y * innerHeight)
      : limita(innerWidth, innerHeight * 0.62);
  poe(ini[0], ini[1]);
  let p0 = null,
    moveu = false,
    lixo = null;
  const noLixo = (e) => lixo && Math.hypot(e.clientX - innerWidth / 2, e.clientY - (innerHeight - 70)) < 60;
  b.addEventListener('pointerdown', (e) => {
    const r = b.getBoundingClientRect();
    p0 = { dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY };
    moveu = false;
    b.setPointerCapture(e.pointerId);
  });
  b.addEventListener('pointermove', (e) => {
    if (!p0) return;
    if (!moveu && Math.hypot(e.clientX - p0.x, e.clientY - p0.y) < 8) return;
    if (!moveu) {
      moveu = true;
      b.classList.add('arr');
      lixo = document.createElement('div');
      lixo.className = 'ch-lixo';
      lixo.innerHTML = '<span aria-hidden="true">×</span><small>Solte aqui para tirar</small>';
      document.body.appendChild(lixo);
    }
    poe(
      Math.max(0, Math.min(innerWidth - T, e.clientX - p0.dx)),
      Math.max(0, Math.min(innerHeight - T, e.clientY - p0.dy)),
    );
    lixo.classList.toggle('on', noLixo(e));
  });
  const solta = (e) => {
    if (!p0) return;
    p0 = null;
    b.classList.remove('arr');
    const fora = moveu && e.type === 'pointerup' && noLixo(e);
    if (lixo) lixo.remove();
    lixo = null;
    if (fora) {
      store.set('nx-chat-balao', 'off');
      b.remove();
      return toast('Balão removido. O chat continua em Mais › Chat da Nexos, e lá dá para ligar o balão de novo.');
    }
    if (!moveu) return;
    const r = b.getBoundingClientRect(),
      // gruda na lateral mais próxima
      xy = limita(r.left + T / 2 < innerWidth / 2 ? 0 : innerWidth, r.top);
    poe(xy[0], xy[1]);
    store.set('nx-chat-balao-pos', { x: xy[0] / innerWidth, y: xy[1] / innerHeight });
  };
  b.addEventListener('pointerup', solta);
  b.addEventListener('pointercancel', solta);
  b.addEventListener('click', (e) => {
    if (moveu) return void e.preventDefault();
    location.hash = '#/chat';
  });
}
window.addEventListener('resize', () => {
  const b = document.getElementById('ch-balao');
  if (!b) return;
  b.remove();
  chatBalao();
});

/* ----- Dossiê do chat (equipe): o que os alunos perguntam ao chat ----- */
const CHAT_TIPOS = {
  nao_sei: ['Não soube', 'warn'],
  alerta: ['Alerta', 'err'],
  planilha: ['Planilha', 'acc'],
  dado: ['Números', ''],
  tela: ['Onde fica', ''],
  base: ['Explicação', ''],
  oi: ['Conversa', ''],
};
const CHATD = { filtro: 'todos' };
async function staffChatDossie(alunoId) {
  if (!S.staff) return void (location.hash = '#/');
  loading();
  CHATD.filtro = 'todos';
  const back = `<a class="back" href="${alunoId ? '#/chat' : '#/mais'}">${I.back} ${alunoId ? 'Dossiê do chat' : 'Mais'}</a>`;
  let q = sb
    .from('nx_chat_perguntas')
    .select('id,aluno_id,texto,tipo,resposta,criado_em')
    .eq('org_id', S.org.id)
    .order('criado_em', { ascending: false })
    .limit(400);
  if (alunoId) q = q.eq('aluno_id', alunoId);
  const [rp, rm] = await Promise.all([q, sb.from('nx_membros').select('user_id,nome,apelido').eq('org_id', S.org.id)]);
  if (rp.error) {
    console.error(rp.error);
    $app.innerHTML = `${back}<section class="card" style="margin-top:12px"><b>Não foi possível abrir o dossiê.</b><p class="small muted" style="margin-top:6px">Verifique a internet e tente de novo.</p></section>`;
    return;
  }
  const nomes = {};
  (rm.data || []).forEach((m) => (nomes[m.user_id] = m.apelido || m.nome || 'Aluno'));
  const todas = rp.data || [],
    d7 = Date.now() - 7 * 864e5,
    sem = todas.filter((x) => new Date(x.criado_em) >= d7);
  const desenhar = () => {
    const l = todas.filter((x) => CHATD.filtro === 'todos' || x.tipo === CHATD.filtro);
    const chips = [['todos', 'Todas']].concat(
      ['nao_sei', 'alerta', 'planilha', 'dado', 'tela', 'base'].map((k) => [k, CHAT_TIPOS[k][0]]),
    );
    let dia = '';
    $app.innerHTML = `${back}<p class="eyebrow">Equipe</p><h1 class="h1">${alunoId ? esc(nomes[alunoId] || 'Aluno') : 'Dossiê do chat'}</h1>
      <p class="small muted" style="margin-top:6px">${alunoId ? 'Tudo o que este aluno perguntou ao Chat da Nexos.' : 'O que os alunos perguntam ao Chat da Nexos e como ele respondeu. As marcadas com "Não soube" mostram o que falta ensinar a ele.'}</p>
      <div class="chd-nums"><div><b>${sem.length}</b><span>perguntas em 7 dias</span></div><div><b>${new Set(sem.map((x) => x.aluno_id)).size}</b><span>${alunoId ? 'aluno' : new Set(sem.map((x) => x.aluno_id)).size === 1 ? 'aluno usando' : 'alunos usando'}</span></div><div><b>${sem.filter((x) => x.tipo === 'nao_sei').length}</b><span>sem resposta</span></div><div><b>${sem.filter((x) => x.tipo === 'alerta').length}</b><span>alertas</span></div></div>
      <div class="chd-chips" role="group" aria-label="Filtrar">${chips.map(([k, n]) => `<button type="button" data-f="${k}" aria-pressed="${CHATD.filtro === k}">${n}</button>`).join('')}</div>
      <div class="stack" style="margin-top:12px">${
        l.length
          ? l
              .map((x) => {
                const dt = new Date(x.criado_em),
                  dd = dt.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' }),
                  cab = dd !== dia ? `<p class="sec-lbl" style="margin:10px 0 0">${dd}</p>` : '',
                  t = CHAT_TIPOS[x.tipo] || CHAT_TIPOS.base;
                dia = dd;
                return `${cab}<div class="card chd-it"><div class="row between" style="gap:8px"><span class="small muted">${dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}${alunoId ? '' : ` · <a href="#/chat/${x.aluno_id}">${esc(nomes[x.aluno_id] || 'Aluno')}</a>`}</span><span class="tag ${t[1]}">${t[0]}</span></div><p class="chd-q">${esc(x.texto)}</p>${x.resposta ? `<p class="small muted chd-r">${esc(x.resposta)}</p>` : ''}</div>`;
              })
              .join('')
          : `<div class="empty"><p class="small">${todas.length ? 'Nenhuma pergunta deste tipo.' : 'Ainda não há perguntas. Elas aparecem aqui assim que os alunos usarem o chat.'}</p></div>`
      }</div>`;
    $app.querySelector('.chd-chips').onclick = (e) => {
      const b = e.target.closest('[data-f]');
      if (!b) return;
      CHATD.filtro = b.dataset.f;
      desenhar();
    };
  };
  desenhar();
}
