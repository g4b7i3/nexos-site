/* Nexos App · Yoga.
   Sessões guiadas postura por postura: foto de cada postura (Wikimedia Commons, recortada e nas cores da Nexos,
   créditos em img/yoga/CREDITOS.txt), cronômetro por postura e por lado, voz em português (a mesma da Meditação),
   som de fundo opcional (sons livres da Meditação) e o vídeo "Como fazer" de cada postura, que abre dentro do app
   (YouTube sem os controles do YouTube, com os botões da Nexos). Cada prática fica em nx_yoga (sequência de dias,
   meta da semana e programas); o "como o corpo ficou" vai para a Conversa do treino.
   Objetivo, nível e meta da semana ficam em nx_membros.yoga (rpc nx_yoga_perfil). */
'use strict';

const YG_PREP = 5; // segundos para entrar na postura
const YG_IC = {
  pause:
    '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.2" height="14" rx="1.2"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 6v12l-8.5-6zM6 6h2.4v12H6z"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 6v12l8.5-6zM15.6 6H18v12h-2.4z"/></svg>',
  vid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"/></svg>',
  fogo: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 3.5 5 5.6 5 10.4A5 5 0 0 1 12 18a5 5 0 0 1-5-5.2c0-2 1-3.4 2.2-4.6.2 1.6 1 2.6 2 3 0-3.3.8-6.3.8-9.2z"/></svg>',
  lupa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  voz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  mudo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="m16 9.5 5 5M21 9.5l-5 5"/></svg>',
  replay:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/></svg>',
};

/* posturas: nome, sânscrito, vídeo "Como fazer" (YouTube, em português), passo a passo, para que serve e cuidados */
const YG_POS = {
  montanha: {
    n: 'Montanha',
    sk: 'Tadasana',
    v: '6ro7mNJZa74',
    c: 'Cura Pelo Som',
    d: '1:15',
    como: [
      'Pés paralelos, na largura do quadril, peso igual nos dois.',
      'Joelhos destravados, cóccix apontando para o chão.',
      'Cresça pelo topo da cabeça e solte os ombros.',
    ],
    ben: 'Ensina a postura de base de todas as outras e melhora a consciência do alinhamento.',
    cuid: 'Sem contraindicações.',
  },
  cadeira: {
    n: 'Cadeira',
    sk: 'Utkatasana',
    v: 'Ia7UEq3Rw-0',
    c: 'Cura Pelo Som',
    d: '1:12',
    como: [
      'Dobre os joelhos como se fosse sentar numa cadeira.',
      'Peso nos calcanhares, joelhos atrás da ponta dos pés.',
      'Braços para cima, ao lado das orelhas.',
    ],
    ben: 'Fortalece quadríceps e glúteos, muito usados na corrida.',
    cuid: 'Com dor no joelho, desça menos.',
  },
  arvore: {
    n: 'Árvore',
    sk: 'Vrksasana',
    v: 'ZWIpoimBLWA',
    c: 'Cura Pelo Som',
    d: '1:12',
    lados: 1,
    como: [
      'Apoie o peso em uma perna e leve a sola do outro pé para a parte interna da coxa ou da canela.',
      'Nunca apoie o pé no joelho.',
      'Fixe o olhar em um ponto e una as mãos.',
    ],
    ben: 'Treina o equilíbrio e a estabilidade do tornozelo e do quadril.',
    cuid: 'Fique perto de uma parede se perder o equilíbrio.',
  },
  triangulo: {
    n: 'Triângulo',
    sk: 'Utthita Trikonasana',
    v: 'N_Czsr3ZJ_4',
    c: 'Pri Leite Yoga',
    d: '8:11',
    lados: 1,
    como: [
      'Pernas afastadas, pé da frente apontando para a frente.',
      'Alongue o tronco sobre a perna da frente e apoie a mão na canela.',
      'Braço de cima aponta para o teto, peito aberto.',
    ],
    ben: 'Alonga posteriores, quadril e lateral do tronco.',
    cuid: 'Não force a mão até o chão, a canela basta.',
  },
  angulo: {
    n: 'Ângulo lateral',
    sk: 'Utthita Parsvakonasana',
    v: 'BZm5CcDCRSY',
    c: 'Venha Praticar Yoga',
    d: '2:41',
    lados: 1,
    como: [
      'Pernas afastadas, joelho da frente dobrado sobre o tornozelo.',
      'Apoie o antebraço na coxa ou a mão no chão.',
      'Estique o outro braço por cima da orelha, numa linha só com a perna de trás.',
    ],
    ben: 'Fortalece as pernas e alonga toda a lateral do corpo e a virilha.',
    cuid: 'Use o antebraço na coxa se a mão não chegar ao chão.',
  },
  guerreiro2: {
    n: 'Guerreiro II',
    sk: 'Virabhadrasana II',
    v: 'J1YU195g0xE',
    c: 'Yoga com Neurociência',
    d: '0:54',
    lados: 1,
    como: [
      'Pernas bem afastadas, joelho da frente dobrado sobre o tornozelo.',
      'Braços abertos na altura dos ombros.',
      'Olhar sobre a mão da frente.',
    ],
    ben: 'Fortalece pernas e glúteos e abre o quadril.',
    cuid: 'Ombros longe das orelhas.',
  },
  avanco: {
    n: 'Avanço baixo',
    sk: 'Anjaneyasana',
    v: 'f1v6R3M5zmA',
    c: 'Cura Pelo Som',
    d: '1:02',
    lados: 1,
    como: [
      'Um pé à frente, joelho de trás apoiado no chão.',
      'Leve o quadril para a frente e para baixo.',
      'Braços para cima, sem arquear a lombar.',
    ],
    ben: 'Alonga o flexor do quadril, que fica encurtado em quem corre e passa o dia sentado.',
    cuid: 'Use uma toalha embaixo do joelho de trás.',
  },
  cachorro: {
    n: 'Cachorro olhando para baixo',
    sk: 'Adho Mukha Svanasana',
    v: '_d0pgUD8lcI',
    c: 'Babi Rezende',
    d: '1:34',
    como: [
      'Mãos na largura dos ombros, empurre o chão.',
      'Leve o quadril para cima e para trás, formando um V invertido.',
      'Pode dobrar os joelhos: o que importa é a coluna longa.',
    ],
    ben: 'Alonga panturrilhas e posteriores e fortalece ombros.',
    cuid: 'Com dor no punho, apoie os antebraços.',
  },
  cobra: {
    n: 'Cobra',
    sk: 'Bhujangasana',
    v: 'MAsE6F0eUzU',
    c: 'Yoga com Neurociência',
    d: '0:53',
    como: [
      'De barriga para baixo, mãos embaixo dos ombros.',
      'Tire o peito do chão usando as costas, cotovelos dobrados.',
      'Púbis e pés continuam no chão.',
    ],
    ben: 'Fortalece os músculos das costas e alivia a rigidez da coluna.',
    cuid: 'Suba só até onde não sentir dor na lombar.',
  },
  gafanhoto: {
    n: 'Gafanhoto',
    sk: 'Salabhasana',
    v: 'w8QV-ePt1GQ',
    c: 'Imira Brito',
    d: '3:21',
    como: [
      'De barriga para baixo, braços ao lado do corpo.',
      'Ao inspirar, tire peito, braços e pernas do chão.',
      'Pescoço longo, olhar para o chão à frente.',
    ],
    ben: 'Fortalece glúteos, posteriores e toda a musculatura das costas.',
    cuid: 'Comece tirando só o peito ou só as pernas.',
  },
  barco: {
    n: 'Barco',
    sk: 'Paripurna Navasana',
    v: 'dAN3W_4AFyU',
    c: 'Evelyn Penna',
    d: '2:55',
    como: [
      'Sente e incline o tronco para trás com a coluna reta.',
      'Tire os pés do chão, canelas paralelas ao chão ou pernas esticadas.',
      'Braços à frente, na altura dos joelhos.',
    ],
    ben: 'Fortalece o abdômen e os flexores do quadril, o centro de força da corrida.',
    cuid: 'Mantenha os joelhos dobrados se a lombar arredondar.',
  },
  crianca: {
    n: 'Postura da criança',
    sk: 'Balasana',
    v: 'MSjifsyHLFE',
    c: 'Yoga com Iris Gimaiel',
    d: '1:41',
    como: [
      'Ajoelhe, una os dedões e sente sobre os calcanhares.',
      'Leve o tronco à frente e apoie a testa no chão.',
      'Braços à frente ou ao lado do corpo. Respire nas costas.',
    ],
    ben: 'Descansa a lombar e acalma a respiração.',
    cuid: 'Com dor no joelho, ponha um travesseiro entre coxas e calcanhares.',
  },
  pombo: {
    n: 'Pombo',
    sk: 'Eka Pada Rajakapotasana',
    v: 'b1JO9FkLWwM',
    c: 'Yoga com Neurociência',
    d: '4:39',
    lados: 1,
    como: [
      'Traga um joelho à frente, com a canela no chão.',
      'Estique a outra perna para trás.',
      'Quadril reto. Se quiser ir além, segure o pé de trás.',
    ],
    ben: 'Alonga glúteo e piriforme, muito tensos em corredores.',
    cuid: 'Se o joelho incomodar, use um travesseiro embaixo do quadril.',
  },
  pinca: {
    n: 'Cabeça no joelho',
    sk: 'Janu Sirsasana',
    v: '7r2CZq3IzoQ',
    c: 'Angélica Rosa',
    d: '4:28',
    lados: 1,
    como: [
      'Sente com uma perna esticada e a sola do outro pé na coxa.',
      'Gire o tronco para a perna esticada.',
      'Incline à frente a partir do quadril, coluna longa.',
    ],
    ben: 'Alonga posteriores da coxa e panturrilha, um lado de cada vez.',
    cuid: 'Dobre o joelho esticado se a lombar arredondar demais.',
  },
  torcao: {
    n: 'Torção sentada',
    sk: 'Ardha Matsyendrasana',
    v: '3PG00Eti2Gw',
    c: 'Cristína Shiraishi',
    d: '2:06',
    lados: 1,
    como: [
      'Sente e cruze um pé por fora do joelho oposto.',
      'Abrace o joelho e cresça a coluna ao inspirar.',
      'Gire o tronco ao expirar, olhando por cima do ombro.',
    ],
    ben: 'Solta a coluna e alivia a rigidez da lombar e do quadril.',
    cuid: 'Gire a partir do tronco, sem forçar o pescoço.',
  },
  heroi: {
    n: 'Herói',
    sk: 'Virasana',
    v: 'KSryu0LJKIs',
    c: 'Saúde e Bem-estar',
    d: '1:41',
    como: [
      'Ajoelhe com os joelhos juntos e os pés afastados.',
      'Sente entre os calcanhares ou sobre um bloco.',
      'Mãos nas coxas, coluna longa.',
    ],
    ben: 'Alonga quadríceps e a frente dos tornozelos, que endurecem com a corrida.',
    cuid: 'Sente sobre uma almofada se o joelho reclamar.',
  },
  ponte: {
    n: 'Ponte',
    sk: 'Setu Bandhasana',
    v: 'ZY5MEEuc_FE',
    c: 'Jessica Franson',
    d: '5:16',
    como: [
      'Deitado, joelhos dobrados e pés no chão na largura do quadril.',
      'Empurre os pés e suba o quadril.',
      'Glúteos firmes, ombros apoiados no chão.',
    ],
    ben: 'Fortalece glúteos e posteriores e alivia a lombar.',
    cuid: 'Não vire a cabeça enquanto estiver na postura.',
  },
  savasana: {
    n: 'Relaxamento final',
    sk: 'Savasana',
    v: '6zltJyKwaFM',
    c: 'Evelyn Penna',
    d: '3:07',
    como: [
      'Deite de barriga para cima, pernas e braços soltos.',
      'Feche os olhos e deixe o corpo pesar.',
      'Respiração natural, sem controlar.',
    ],
    ben: 'Fecha a prática e ajuda o corpo a sair do modo de esforço.',
    cuid: 'Cubra-se se sentir frio.',
  },
};
const YG_OBJ = [
  ['corrida', 'Pós-corrida', 'Recupera o que a corrida mais usa', 'pombo'],
  ['flex', 'Flexibilidade', 'Posteriores, quadril e coluna', 'triangulo'],
  ['lombar', 'Lombar', 'Alívio e força para as costas', 'cobra'],
  ['forca', 'Força e equilíbrio', 'Pernas e tornozelo estáveis', 'guerreiro2'],
  ['relaxar', 'Relaxar', 'Para desacelerar e dormir', 'crianca'],
];
// sessões: [postura, segundos] (posturas de um lado só repetem do outro lado)
const YG_SES = [
  {
    id: 'pos',
    t: 'Yoga pós-corrida',
    s: 'Solta quadril, posterior e panturrilha depois do treino',
    nv: 'Iniciante',
    obj: 'corrida',
    capa: 'pombo',
    it: [
      ['guerreiro2', 30],
      ['avanco', 30],
      ['cachorro', 45],
      ['pombo', 60],
      ['pinca', 45],
      ['crianca', 45],
      ['savasana', 60],
    ],
  },
  {
    id: 'lombar',
    t: 'Lombar e quadril',
    s: 'Para quem passa o dia sentado ou sente a lombar depois do longão',
    nv: 'Iniciante',
    obj: 'lombar',
    capa: 'cobra',
    it: [
      ['crianca', 45],
      ['cobra', 30],
      ['gafanhoto', 20],
      ['ponte', 30],
      ['torcao', 45],
      ['pinca', 45],
      ['savasana', 60],
    ],
  },
  {
    id: 'forca',
    t: 'Força e equilíbrio',
    s: 'Pernas fortes e tornozelo estável para a corrida',
    nv: 'Intermediário',
    obj: 'forca',
    capa: 'guerreiro2',
    it: [
      ['montanha', 30],
      ['cadeira', 30],
      ['guerreiro2', 30],
      ['angulo', 30],
      ['arvore', 30],
      ['barco', 20],
      ['savasana', 60],
    ],
  },
  {
    id: 'flex',
    t: 'Flexibilidade',
    s: 'Posteriores, quadril e coluna, um pouco mais fundo',
    nv: 'Intermediário',
    obj: 'flex',
    capa: 'angulo',
    it: [
      ['avanco', 45],
      ['triangulo', 30],
      ['angulo', 30],
      ['pinca', 60],
      ['heroi', 60],
      ['torcao', 45],
      ['savasana', 60],
    ],
  },
  {
    id: 'dormir',
    t: 'Antes de dormir',
    s: 'Tudo no chão, devagar, para desacelerar',
    nv: 'Todos',
    obj: 'relaxar',
    capa: 'crianca',
    it: [
      ['crianca', 60],
      ['heroi', 60],
      ['pinca', 60],
      ['torcao', 60],
      ['savasana', 120],
    ],
  },
];
// programas: sequência de sessões; o progresso é contado pelas práticas feitas dentro do programa
const YG_PROG = [
  {
    id: 'corredores',
    t: 'Yoga para corredores',
    s: '4 semanas · 3 vezes por semana',
    k: 'pombo',
    seq: ['pos', 'flex', 'forca', 'pos', 'lombar', 'flex', 'pos', 'forca', 'flex', 'pos', 'lombar', 'forca'],
  },
  {
    id: 'primeiros',
    t: 'Primeiros passos',
    s: '7 práticas curtas para começar',
    k: 'montanha',
    seq: ['dormir', 'pos', 'lombar', 'forca', 'flex', 'pos', 'dormir'],
  },
  {
    id: 'quadril',
    t: 'Quadril livre',
    s: '10 práticas para soltar o quadril',
    k: 'avanco',
    seq: ['pos', 'flex', 'lombar', 'pos', 'flex', 'dormir', 'pos', 'flex', 'lombar', 'pos'],
  },
];
const YG_SONS = [
  ['nenhum', 'Sem som'],
  ['floresta', 'Floresta'],
  ['chuva-leve', 'Chuva leve'],
  ['mar', 'Mar'],
];

const ygImg = (k, cls = '') =>
  `<img class="yg-fig ${cls}" src="img/yoga/${k}.webp" alt="${esc(YG_POS[k].n)}" loading="lazy" decoding="async">`;
const ygLados = (k) => (YG_POS[k].lados ? 2 : 1);
const ygMin = (s) => Math.max(5, Math.round(s.it.reduce((a, [k, seg]) => a + ygLados(k) * (seg + YG_PREP), 0) / 60));
const ygObjN = (k) => (YG_OBJ.find((o) => o[0] === k) || [, ''])[1];
const ygSes = (id) => YG_SES.find((s) => s.id === id);
const ygAnel = (p, r = 26) => {
  const C = 2 * Math.PI * r;
  return `<svg viewBox="0 0 64 64" class="yg-anel" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="t"/><circle cx="32" cy="32" r="${r}" class="a" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - Math.min(1, p))).toFixed(1)}"/></svg>`;
};
const ygPerfil = () => Object.assign({ obj: 'corrida', nivel: '', meta: 3 }, (S.me && S.me.yoga) || {});
// as preferências de voz e som ficam no aparelho
const ygPref = () => Object.assign({ voz: true, som: 'floresta' }, store.get('nx-yoga-pref', {}) || {});

/* ---------- dados: práticas, sequência de dias e meta da semana ---------- */
let ygDados = null;
async function ygCarregar() {
  if (S.staff) return (ygDados = { lista: [], corr: null });
  const desde = new Date(Date.now() - 70 * 864e5).toISOString();
  const [{ data }, corr] = await Promise.all([
    sb
      .from('nx_yoga')
      .select('id,sessao,programa,minutos,feito_em')
      .eq('aluno_id', S.user.id)
      .gte('feito_em', desde)
      .order('feito_em', { ascending: false }),
    sb
      .from('nx_corridas')
      .select('data,distancia_m,tipo')
      .eq('aluno_id', S.user.id)
      .gte('data', new Date(Date.now() - 36 * 3600e3).toISOString())
      .order('data', { ascending: false })
      .limit(5)
      .then(
        (r) => (r.data || []).filter((c) => c.distancia_m && ehCorr(c))[0] || null,
        () => null,
      ),
  ]);
  ygDados = { lista: data || [], corr };
  return ygDados;
}
function ygResumo() {
  const l = (ygDados && ygDados.lista) || [];
  const dias = new Set(l.map((x) => isoDia(x.feito_em)));
  let seq = 0;
  const d = new Date();
  if (!dias.has(isoDia(d))) d.setDate(d.getDate() - 1); // a sequência continua até o fim do dia de hoje
  while (dias.has(isoDia(d))) {
    seq++;
    d.setDate(d.getDate() - 1);
  }
  const ini = inicioSemana();
  const semana = l.filter((x) => new Date(x.feito_em) >= ini);
  const diasSem = new Set(semana.map((x) => isoDia(x.feito_em)));
  const prog = {};
  l.forEach((x) => x.programa && (prog[x.programa] = (prog[x.programa] || 0) + 1));
  return { seq, feitas: semana.length, diasSem, prog };
}

/* ---------- abertura ---------- */
let ygVeioDe = '';
window.addEventListener('hashchange', (e) => (ygVeioDe = e.oldURL || ''));
function ygAbertura() {
  document.querySelectorAll('.yg-splash').forEach((x) => x.remove());
  const natal = document.documentElement.dataset.sazonal === 'natal';
  const logo = natal ? 'icons/simbolo-natal.svg' : 'icons/simbolo.svg';
  const el = document.createElement('div');
  el.className = 'nx-splash yg-splash';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="splash-c"><div class="splash-logo"><span class="splash-ring"></span><img src="${logo}" alt=""><span class="splash-shine" style="-webkit-mask-image:url(${logo});mask-image:url(${logo})"></span></div><div class="yg-splash-nome">Yoga</div><div class="splash-bar"><i></i></div></div>`;
  document.body.appendChild(el);
  const t0 = Date.now();
  // fica pelo menos o tempo da barra encher (como na abertura do app) e sai quando a tela estiver pronta
  return () =>
    setTimeout(
      () => {
        el.classList.add('saindo');
        setTimeout(() => el.remove(), 420);
      },
      Math.max(0, 1500 - (Date.now() - t0)),
    );
}

/* ---------- tela principal ---------- */
let ygFiltro = 'todas',
  ygBusca = '';
async function viewYoga(a, b) {
  if (a === 'sessao' && ygSes(b)) return ygDetalhe(ygSes(b), null);
  if (a === 'postura' && YG_POS[b]) return ygPostura(b);
  if (a === 'programa') {
    const p = YG_PROG.find((x) => x.id === b);
    if (p) return ygPrograma(p);
  }
  layout('');
  $app.innerHTML = '<div class="sk-pag"><div class="skel" style="height:260px;margin-top:20px"></div></div>';
  // abertura da Yoga (símbolo da Nexos com "Yoga" embaixo), igual à abertura do app, ao entrar vindo de fora da yoga
  const abertura = !String(ygVeioDe).includes('#/yoga') ? ygAbertura() : null;
  await ygCarregar().catch(() => (ygDados = { lista: [], corr: null }));
  ygHome();
  if (abertura) abertura();
  if (!S.staff && !(S.me && S.me.yoga)) ygComecar();
}
function ygRecomendada() {
  const pf = ygPerfil(),
    c = ygDados && ygDados.corr;
  if (c) {
    const km = (c.distancia_m / 1000).toFixed(1).replace('.', ',').replace(',0', '');
    return [
      ygSes('pos'),
      `Você correu ${km} km ${isoDia(c.data) === isoDia(new Date()) ? 'hoje' : 'ontem'}. Esta sessão solta o que a corrida mais usou.`,
    ];
  }
  const h = new Date().getHours();
  if (h >= 20 || h < 4) return [ygSes('dormir'), 'Para desacelerar no fim do dia e dormir melhor.'];
  const s = YG_SES.find((x) => x.obj === pf.obj) || YG_SES[0];
  const motivo = {
    corrida: 'Solta quadril, posterior e panturrilha, o que a corrida mais usa.',
    lombar: 'Para aliviar a lombar depois de um dia sentado e do treino.',
    flex: 'Um passo a mais na sua flexibilidade, sem forçar.',
    forca: 'Pernas fortes e tornozelo estável ajudam a correr melhor.',
    relaxar: 'Para desacelerar e soltar a tensão do dia.',
  }[s.obj];
  return [s, motivo];
}
function ygCartao(s) {
  return `<a class="yg-cap" href="#/yoga/sessao/${s.id}"><span class="yg-cap-img yg-t-${s.obj}">${ygImg(s.capa)}<em>${ygMin(s)} min</em></span><b>${esc(s.t)}</b><small>${ygObjN(s.obj)} · ${s.nv}</small></a>`;
}
function ygHome() {
  const pf = ygPerfil(),
    R = ygResumo();
  const [hoje, motivo] = ygRecomendada();
  const lista = YG_SES.filter((s) => ygFiltro === 'todas' || s.obj === ygFiltro);
  const hj = new Date().getHours();
  const saud = hj < 12 ? 'Bom dia' : hj < 18 ? 'Boa tarde' : 'Boa noite';
  const ini = inicioSemana();
  const semana = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => {
    const dia = new Date(ini);
    dia.setDate(dia.getDate() + i);
    return `<span class="${R.diasSem.has(isoDia(dia)) ? 'f' : ''}${isoDia(dia) === isoDia(new Date()) ? ' hj' : ''}">${d}</span>`;
  });
  const faltam = Math.max(0, pf.meta - R.feitas);
  $app.innerHTML = `<div class="yg">
    <div class="yg-topo"><a class="yg-redondo" href="#/mais" aria-label="Voltar para Mais">${I.back}</a><span class="yg-marca">Yoga <i>Nexos</i></span>${R.seq ? `<span class="yg-seq" title="Dias seguidos">${YG_IC.fogo} ${R.seq}</span>` : '<span class="yg-seq vazio"></span>'}</div>
    <h1 class="yg-ola">${saud}${S.me && S.me.nome ? ', ' + esc(firstName(S.me.nome)) : ''}</h1>
    <p class="yg-sub">${S.staff ? 'Esta é a área de yoga que os alunos veem.' : pf.nivel ? `Nível ${esc(pf.nivel.toLowerCase())} · foco em ${esc(ygObjN(pf.obj).toLowerCase())}` : 'Yoga guiada, postura por postura.'}${S.staff ? '' : ' <button type="button" class="yg-ajusta" id="yg-ajusta">Ajustar</button>'}</p>
    <a class="yg-hero" href="#/yoga/sessao/${hoje.id}"><span class="yg-hero-img">${ygImg(hoje.capa)}</span><span class="yg-hero-tx"><span class="yg-pre">Recomendado para hoje</span><b>${esc(hoje.t)}</b><small>${esc(motivo)}</small><span class="yg-hero-pe"><span>${ygMin(hoje)} min · ${hoje.it.length} posturas</span><i>${I.play}</i></span></span></a>
    ${S.staff ? '' : `<div class="yg-semana"><div class="yg-anel-w">${ygAnel(R.feitas / pf.meta)}<b>${R.feitas}/${pf.meta}</b></div><div class="grow"><b>Sua meta da semana</b><small>${faltam ? `${faltam === 1 ? 'Falta 1 prática' : `Faltam ${faltam} práticas`} para fechar a semana` : 'Meta da semana cumprida. Muito bem!'}</small><div class="yg-dias">${semana.join('')}</div></div></div>`}
    <div class="yg-h"><h2>Sessões guiadas</h2><span>${YG_SES.length}</span></div>
    <div class="yg-pills" id="yg-pills">${[['todas', 'Todas'], ...YG_OBJ.map((o) => [o[0], o[1]])].map(([k, n]) => `<button type="button" class="${ygFiltro === k ? 'on' : ''}" data-obj="${k}">${n}</button>`).join('')}</div>
    <div class="yg-carr">${lista.map(ygCartao).join('')}</div>
    <div class="yg-h"><h2>Por objetivo</h2></div>
    <div class="yg-objs">${YG_OBJ.map(([k, n, d, f]) => `<button type="button" class="yg-obj yg-t-${k}" data-obj2="${k}"><span>${ygImg(f)}</span><b>${n}</b><small>${d}</small></button>`).join('')}</div>
    <div class="yg-h"><h2>Programas</h2></div>
    <div class="yg-progs">${YG_PROG.map((p) => {
      const f = Math.min(p.seq.length, R.prog[p.id] || 0);
      return `<a class="yg-prog" href="#/yoga/programa/${p.id}"><span class="yg-prog-img">${ygImg(p.k)}</span><span class="grow"><b>${esc(p.t)}</b><small>${esc(p.s)}</small><span class="yg-barra"><i style="width:${Math.round((100 * f) / p.seq.length)}%"></i></span><span class="tiny dim">${f >= p.seq.length ? 'Programa concluído' : f ? `${f} de ${p.seq.length} feitas` : 'Comece quando quiser'}</span></span></a>`;
    }).join('')}</div>
    <div class="yg-h"><h2>Biblioteca de posturas</h2><span>${Object.keys(YG_POS).length}</span></div>
    <label class="yg-busca">${YG_IC.lupa}<input id="yg-q" type="search" placeholder="Buscar postura" value="${esc(ygBusca)}" autocomplete="off" enterkeyhint="search"></label>
    <div class="yg-posturas" id="yg-pos"></div>
    <div class="yg-h"><h2>Aulas completas</h2></div>
    <p class="yg-sub" style="margin:-6px 0 12px">Para seguir a professora do começo ao fim.</p>
    <div class="yg-carr">${YG_AULAS.map((x) => `<button type="button" class="yg-aula" data-aula="${x.v}"><span class="yg-tela"><img src="https://i.ytimg.com/vi/${x.v}/mqdefault.jpg" alt="" loading="lazy"><i>${I.play}</i><em>${x.d}</em></span><b>${esc(x.t)}</b><small>${esc(x.c)}</small></button>`).join('')}</div>
    <p class="yg-cred">Fotos das posturas: Kennguru (série Nina-Mel), Julija Zora Mazover, lululemon athletica, Iveto, Rutvi Bhimani e Satheesan.vn, no Wikimedia Commons, com licenças CC BY e CC BY-SA, tratadas pela Nexos. Vídeos dos próprios canais no YouTube.</p>
  </div>`;
  const pintaPos = () => {
    const q = ygSemAcento(ygBusca.trim().toLowerCase());
    const ks = Object.keys(YG_POS).filter(
      (k) => !q || ygSemAcento((YG_POS[k].n + ' ' + YG_POS[k].sk).toLowerCase()).includes(q),
    );
    document.getElementById('yg-pos').innerHTML =
      ks
        .map(
          (k) =>
            `<a class="yg-pos" href="#/yoga/postura/${k}"><span>${ygImg(k)}</span><b>${esc(YG_POS[k].n)}</b><small>${esc(YG_POS[k].sk)}</small></a>`,
        )
        .join('') || '<p class="small muted">Nenhuma postura com esse nome.</p>';
  };
  pintaPos();
  document.getElementById('yg-q').oninput = (e) => {
    ygBusca = e.target.value;
    pintaPos();
  };
  $app.onclick = (e) => {
    if (e.target.closest('#yg-ajusta')) return ygComecar();
    const au = e.target.closest('[data-aula]');
    if (au) {
      const x = YG_AULAS.find((y) => y.v === au.dataset.aula);
      return ygVideo({ v: x.v, t: x.t, c: x.c });
    }
    const b = e.target.closest('[data-obj],[data-obj2]');
    if (!b) return;
    ygFiltro = b.dataset.obj || b.dataset.obj2;
    const y = scrollY;
    ygHome();
    if (b.dataset.obj2) document.getElementById('yg-pills').scrollIntoView({ block: 'center', behavior: 'smooth' });
    else window.scrollTo(0, y);
  };
}
const YG_AULAS = [
  { t: 'Yoga para corredores', c: 'Pri Leite Yoga', d: '10 min', v: 'vg3hmmVoYHA' },
  { t: 'Yoga pós-corrida', c: 'Pri Leite Yoga', d: '21 min', v: 'ndI827zwYFY' },
  { t: 'Quadril e lombar', c: 'Fernanda Yoga', d: '26 min', v: 'UKZHsOhzOG4' },
  { t: 'Para quem nunca praticou', c: 'Pri Leite Yoga', d: '12 min', v: 'OuCvUDVoX3M' },
  { t: 'Restaurativa para dormir', c: 'Pri Leite Yoga', d: '24 min', v: '7r6_XMprzEY' },
  { t: 'Respiração vitoriosa', c: 'Pri Leite Yoga', d: '5 min', v: 'l5QS2T2f404' },
];
const ygSemAcento = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '');

/* ---------- primeira vez: objetivo, nível e meta da semana ---------- */
function ygComecar() {
  const pf = ygPerfil();
  const st = { obj: pf.obj, nivel: pf.nivel || 'Iniciante', meta: pf.meta || 3 };
  let passo = 0;
  document.querySelectorAll('.yg-folha').forEach((x) => x.remove());
  const el = document.createElement('div');
  el.className = 'yg-folha';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Monte a sua prática');
  const pinta = () => {
    el.innerHTML = `<div class="yg-folha-c"><div class="yg-ob-passo"><i class="on"></i><i class="${passo ? 'on' : ''}"></i></div>
      ${
        passo === 0
          ? `<h2 class="yg-ob-t">O que você quer da yoga?</h2><p class="yg-sub">A recomendação do dia parte daqui e do seu treino de corrida.</p>
        <div class="yg-ob-ops">${YG_OBJ.map(([k, n, d, f]) => `<button type="button" class="yg-ob-op${st.obj === k ? ' on' : ''}" data-k="${k}"><span class="yg-ob-img">${ygImg(f)}</span><span class="grow"><b>${n}</b><small>${d}</small></span><i></i></button>`).join('')}</div>
        <button type="button" class="btn block" data-ir style="margin-top:16px">Continuar</button>`
          : `<h2 class="yg-ob-t">Qual é a sua experiência?</h2><p class="yg-sub">Dá para mudar quando quiser.</p>
        <div class="yg-ob-ops">${[
          ['Iniciante', 'Nunca fiz ou faço pouco'],
          ['Intermediário', 'Já conheço as posturas básicas'],
          ['Avançado', 'Pratico com frequência'],
        ]
          .map(
            ([n, d]) =>
              `<button type="button" class="yg-ob-op${st.nivel === n ? ' on' : ''}" data-n="${n}"><span class="grow"><b>${n}</b><small>${d}</small></span><i></i></button>`,
          )
          .join('')}</div>
        <p class="yg-ob-l">Quantas práticas por semana?</p><div class="yg-ob-meta">${[2, 3, 4, 5].map((m) => `<button type="button" class="${st.meta === m ? 'on' : ''}" data-m="${m}">${m}</button>`).join('')}</div>
        <button type="button" class="btn block" data-ir style="margin-top:16px">Montar minha prática</button>`
      }</div>`;
  };
  pinta();
  document.body.appendChild(el);
  const fecha = () => el.remove();
  el.onclick = async (e) => {
    if (e.target === el) return fecha();
    const o = e.target.closest('[data-k],[data-n],[data-m]');
    if (o) {
      if (o.dataset.k) st.obj = o.dataset.k;
      else if (o.dataset.n) st.nivel = o.dataset.n;
      else st.meta = +o.dataset.m;
      return pinta();
    }
    if (!e.target.closest('[data-ir]')) return;
    if (passo === 0) {
      passo = 1;
      return pinta();
    }
    const { error } = await sb.rpc('nx_yoga_perfil', { p_obj: st.obj, p_nivel: st.nivel, p_meta: st.meta });
    if (error) return toast('Não foi possível salvar agora. Verifique a internet.', true);
    S.me.yoga = { obj: st.obj, nivel: st.nivel, meta: st.meta };
    fecha();
    ygFiltro = 'todas';
    if (location.hash === '#/yoga') ygHome();
  };
}

/* ---------- página da sessão e do programa ---------- */
function ygDetalhe(s, prog) {
  layout('');
  $app.innerHTML = `<div class="yg">
    <div class="yg-capa yg-t-${s.obj}"><a class="yg-redondo yg-capa-volta" href="${prog ? '#/yoga/programa/' + prog.id : '#/yoga'}" aria-label="Voltar">${I.back}</a>${ygImg(s.capa)}</div>
    <div class="yg-det"><span class="yg-pre2">${prog ? esc(prog.t) : ygObjN(s.obj)}</span><h1 class="yg-tit">${esc(s.t)}</h1><p class="yg-sub">${esc(s.s)}</p>
    <div class="yg-meta3"><span><b>${ygMin(s)}</b>minutos</span><span><b>${s.it.length}</b>posturas</span><span><b>${s.nv}</b>nível</span></div>
    <div class="yg-prec"><b>Você vai precisar</b><span>Tapete ou toalha</span><span>Roupa confortável</span><span>Uma almofada, se quiser</span></div>
    <div class="yg-h" style="margin-top:22px"><h2>Sequência</h2></div>
    <ol class="yg-seqlista">${s.it.map(([k, seg], i) => `<li><a href="#/yoga/postura/${k}"><span class="yg-sq-img">${ygImg(k)}</span><span class="grow"><b>${esc(YG_POS[k].n)}</b><small>${seg} s${ygLados(k) === 2 ? ' de cada lado' : ''}</small></span><span class="yg-sq-n">${i + 1}</span></a></li>`).join('')}</ol></div>
    <div class="yg-fixo"><button type="button" class="btn block" id="yg-ir">${I.play} Começar prática</button></div></div>`;
  document.getElementById('yg-ir').onclick = () => ygPlayer(s, prog);
}
function ygPrograma(p) {
  layout('');
  if (!ygDados)
    ygCarregar().then(
      () => location.hash === '#/yoga/programa/' + p.id && ygPrograma(p),
      () => {},
    );
  const f = Math.min(p.seq.length, ((ygDados && ygResumo().prog) || {})[p.id] || 0);
  $app.innerHTML = `<div class="yg">
    <div class="yg-capa"><a class="yg-redondo yg-capa-volta" href="#/yoga" aria-label="Voltar">${I.back}</a>${ygImg(p.k)}</div>
    <div class="yg-det"><span class="yg-pre2">Programa</span><h1 class="yg-tit">${esc(p.t)}</h1><p class="yg-sub">${esc(p.s)}</p>
    <div class="yg-semana" style="margin-top:16px"><div class="yg-anel-w">${ygAnel(f / p.seq.length)}<b>${f}/${p.seq.length}</b></div><div class="grow"><b>${f >= p.seq.length ? 'Programa concluído' : f ? 'Continue de onde parou' : 'Comece pela primeira prática'}</b><small>Cada prática feita aqui conta no programa.</small></div></div>
    <ol class="yg-seqlista" style="margin-top:16px">${p.seq
      .map((id, i) => {
        const s = ygSes(id);
        return `<li class="${i < f ? 'ok' : i === f ? 'atual' : ''}"><a href="#/yoga/sessao/${id}" data-prog-i="${i}"><span class="yg-sq-img">${ygImg(s.capa)}</span><span class="grow"><b>Dia ${i + 1} · ${esc(s.t)}</b><small>${ygMin(s)} min</small></span><span class="yg-sq-n">${i < f ? I.check : i + 1}</span></a></li>`;
      })
      .join('')}</ol></div>
    ${f < p.seq.length ? `<div class="yg-fixo"><button type="button" class="btn block" id="yg-ir">${I.play} ${f ? 'Continuar' : 'Começar'}: ${esc(ygSes(p.seq[f]).t)}</button></div>` : ''}</div>`;
  const ir = document.getElementById('yg-ir');
  if (ir) ir.onclick = () => ygDetalhe(ygSes(p.seq[f]), p);
  $app.onclick = (e) => {
    const a = e.target.closest('[data-prog-i]');
    if (!a) return;
    e.preventDefault();
    ygDetalhe(ygSes(p.seq[+a.dataset.progI]), p);
  };
}
function ygPostura(k) {
  layout('');
  const p = YG_POS[k];
  $app.innerHTML = `<div class="yg">
    <div class="yg-capa"><button type="button" class="yg-redondo yg-capa-volta" id="yg-volta" aria-label="Voltar">${I.back}</button>${ygImg(k)}</div>
    <div class="yg-det"><span class="yg-pre2">Postura</span><h1 class="yg-tit">${esc(p.n)}</h1><p class="yg-sub" style="font-style:italic">${esc(p.sk)}</p>
    <button type="button" class="yg-video" id="yg-vid"><span class="yg-video-pl">${I.play}</span><span class="grow"><b>Como fazer</b><small>${esc(p.c)} · ${p.d}</small></span></button>
    <div class="yg-h" style="margin-top:22px"><h2>Passo a passo</h2></div>
    <ol class="yg-passos">${p.como.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
    <div class="yg-info2"><div><b>Para que serve</b><p>${esc(p.ben)}</p></div><div><b>Cuidados</b><p>${esc(p.cuid)}</p></div></div></div></div>`;
  document.getElementById('yg-volta').onclick = () =>
    history.length > 1 ? history.back() : (location.hash = '#/yoga');
  document.getElementById('yg-vid').onclick = () => ygVideo({ v: p.v, t: p.n, c: p.c });
}

/* ---------- vídeo dentro do app (YouTube sem os controles do YouTube; os botões são da Nexos) ---------- */
function ygVideo(x, aoFechar) {
  document.querySelectorAll('.yg-vplayer').forEach((y) => y.remove());
  const el = document.createElement('div');
  el.className = 'yg-vplayer';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', x.t);
  const src = `https://www.youtube-nocookie.com/embed/${x.v}?autoplay=1&playsinline=1&rel=0&modestbranding=1&controls=0&iv_load_policy=3&enablejsapi=1&hl=pt&origin=${encodeURIComponent(location.origin)}`;
  el.innerHTML = `<div class="yg-vp-top"><button type="button" class="yg-redondo escuro" data-vx aria-label="Fechar">${I.x}</button><span class="grow"><b>${esc(x.t)}</b><small>Como fazer</small></span></div>
    <div class="yg-vp-tela"><iframe src="${src}" title="${esc(x.t)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    <div class="yg-vp-ctl"><button type="button" class="yg-vp-b" data-vr aria-label="Do começo">${YG_IC.replay}</button><button type="button" class="yg-vp-play" data-vp aria-label="Pausar">${YG_IC.pause}</button><span class="yg-vp-b vazio"></span></div>
    <p class="yg-vp-cred">Vídeo de ${esc(x.c)} no YouTube</p>
    <a class="yg-vp-fora" href="https://www.youtube.com/watch?v=${x.v}" target="_blank" rel="noopener">Não carregou? Abrir no YouTube</a>`;
  const ifr = el.querySelector('iframe');
  let tocando = true;
  const cmd = (func, args = []) => {
    try {
      ifr.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
    } catch {}
  };
  // o player do YouTube só aceita os comandos (pausar, voltar ao começo) depois de saber que a página está ouvindo
  ifr.addEventListener('load', () => {
    try {
      ifr.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'yg' }), '*');
    } catch {}
  });
  const fechar = () => {
    el.remove();
    window.removeEventListener('hashchange', fechar);
    if (aoFechar) aoFechar();
  };
  el.onclick = (e) => {
    if (e.target.closest('[data-vx]')) return fechar();
    if (e.target.closest('[data-vr]')) {
      cmd('seekTo', [0, true]);
      cmd('playVideo');
      tocando = true;
    } else if (e.target.closest('[data-vp]')) {
      tocando = !tocando;
      cmd(tocando ? 'playVideo' : 'pauseVideo');
    } else return;
    const b = el.querySelector('[data-vp]');
    b.innerHTML = tocando ? YG_IC.pause : I.play;
    b.setAttribute('aria-label', tocando ? 'Pausar' : 'Tocar');
  };
  window.addEventListener('hashchange', fechar);
  document.body.appendChild(el);
}

/* ---------- prática em tela cheia: cronômetro, voz, som de fundo e sino ---------- */
let ygT = null,
  ygAudio = null,
  ygCtx = null;
function ygSino(f = 660, d = 1.6, v = 0.16) {
  try {
    ygCtx = ygCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ygCtx.currentTime;
    [1, 2.01, 3.02].forEach((m, i) => {
      const o = ygCtx.createOscillator(),
        g = ygCtx.createGain();
      o.type = 'sine';
      o.frequency.value = f * m;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v / (i + 1), t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d / (i + 1));
      o.connect(g).connect(ygCtx.destination);
      o.start(t);
      o.stop(t + d);
    });
  } catch {}
}
function ygFundo(som) {
  try {
    if (ygAudio) ygAudio.pause();
    ygAudio = null;
    if (!som || som === 'nenhum') return;
    ygAudio = new Audio('sons/' + som + '.mp3');
    ygAudio.loop = true;
    ygAudio.volume = 0.35;
    ygAudio.play().catch(() => {});
  } catch {}
}
function ygPlayer(s, prog) {
  const pref = ygPref();
  const falar = (t) => pref.voz && typeof medFalar === 'function' && medFalar(t);
  const calar = () => typeof medCalar === 'function' && medCalar();
  const passos = [];
  s.it.forEach(([k, seg], i) =>
    (ygLados(k) === 2 ? ['Lado direito', 'Lado esquerdo'] : ['']).forEach((ld) => passos.push({ k, seg, ld, i })),
  );
  let i = 0,
    fase = 'prep',
    resta = YG_PREP,
    rodando = true,
    feitoS = 0,
    ultimoK = null,
    opcoes = false;
  clearInterval(ygT);
  document.querySelectorAll('.yg-player').forEach((x) => x.remove());
  const el = document.createElement('div');
  el.className = 'yg-player';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', s.t);
  document.body.appendChild(el);
  document.documentElement.classList.add('trava-scroll');
  let wake = null;
  try {
    navigator.wakeLock &&
      navigator.wakeLock.request('screen').then(
        (w) => (wake = w),
        () => {},
      );
  } catch {}
  const fecha = () => {
    clearInterval(ygT);
    calar();
    ygFundo(null);
    try {
      wake && wake.release();
    } catch {}
    el.remove();
    document.documentElement.classList.remove('trava-scroll');
    window.removeEventListener('hashchange', fecha);
  };
  window.addEventListener('hashchange', fecha);
  const anuncia = () => {
    const q = passos[i],
      p = YG_POS[q.k];
    if (q.ld === 'Lado esquerdo' && passos[i - 1] && passos[i - 1].k === q.k) return falar('Agora, o outro lado.');
    falar(`${i ? 'Próxima postura' : 'Vamos começar'}: ${p.n}${q.ld ? ', ' + q.ld.toLowerCase() : ''}. ${p.como[0]}`);
  };
  const pinta = () => {
    const q = passos[i],
      p = YG_POS[q.k],
      prox = passos.slice(i + 1).find((x) => x.i !== q.i);
    const pct = fase === 'vai' ? 1 - resta / q.seg : 0,
      R = 46,
      C = 2 * Math.PI * R,
      troca = ultimoK !== q.k;
    ultimoK = q.k;
    const anel = fase === 'prep' ? 1 - resta / YG_PREP : pct;
    el.innerHTML = `<div class="yp-top"><button type="button" class="yp-btn" data-yx aria-label="Sair">${I.x}</button><div class="grow"><div class="yp-seg">${s.it.map((_, j) => `<i class="${j < q.i ? 'ok' : ''}">${j === q.i ? `<b style="width:${Math.round((100 * (passos.filter((x) => x.i === j && passos.indexOf(x) < i).length + pct)) / ygLados(s.it[j][0]))}%"></b>` : ''}</i>`).join('')}</div><span class="yp-tt">${esc(s.t)}</span></div><button type="button" class="yp-btn" data-yop aria-label="Voz e som">${pref.voz ? YG_IC.voz : YG_IC.mudo}</button></div>
      <div class="yp-palco"><div class="yp-resp${rodando && fase === 'vai' ? ' vai' : ''}"></div><div class="yp-disco${troca ? ' entra' : ''}">${ygImg(q.k)}</div></div>
      <div class="yp-info"><span class="yp-n">${q.i + 1} de ${s.it.length}${q.ld ? ' · ' + q.ld : ''}</span><h2 class="yp-nome">${esc(p.n)}</h2><p class="yp-sk">${esc(p.sk)}</p>
      <div class="yp-linha"><div class="yp-tempo${fase === 'prep' && resta <= 3 ? ' conta' : ''}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${R}" class="trilha"/><circle cx="50" cy="50" r="${R}" class="anda" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - anel)).toFixed(1)}"/></svg><div><b>${resta}</b><small>${fase === 'prep' ? 'prepare-se' : rodando ? (Math.floor((q.seg - resta) / 4) % 2 ? 'expire' : 'inspire') : 'pausado'}</small></div></div>
      <button type="button" class="yp-comofaz" data-yv>${YG_IC.vid}<span>Como fazer<small>${p.d}</small></span></button></div>
      <p class="yp-dica">${esc(fase === 'prep' ? p.como[0] : p.como[1] || p.como[0])}</p></div>
      <div class="yp-ctl"><button type="button" class="yp-btn" data-yant aria-label="Postura anterior"${i ? '' : ' disabled'}>${YG_IC.prev}</button><button type="button" class="yp-play" data-yir aria-label="${rodando ? 'Pausar' : 'Continuar'}">${rodando ? YG_IC.pause : I.play}</button><button type="button" class="yp-btn" data-yprox aria-label="Próxima postura">${YG_IC.next}</button></div>
      ${prox ? `<div class="yp-prox"><span class="yp-prox-img">${ygImg(prox.k)}</span><span class="grow"><small>A seguir</small><b>${esc(YG_POS[prox.k].n)}</b></span><em>${prox.seg} s</em></div>` : '<div class="yp-seg-tx">Última postura</div>'}
      ${
        opcoes
          ? `<div class="yp-op"><div class="yp-op-c"><div class="row between"><b>Voz e som</b><button type="button" class="yp-btn" data-yopx aria-label="Fechar">${I.x}</button></div>
        <button type="button" class="yp-chave${pref.voz ? ' on' : ''}" data-yvoz><span><b>Voz guiando</b><small>Fala o nome da postura, a entrada e a troca de lado</small></span><i></i></button>
        <b class="yp-op-t">Som de fundo</b><div class="yp-sons">${YG_SONS.map(([k, n]) => `<button type="button" class="${pref.som === k ? 'on' : ''}" data-som="${k}">${n}</button>`).join('')}</div></div></div>`
          : ''
      }`;
  };
  const salvarPref = () => store.set('nx-yoga-pref', pref);
  const pausar = () => {
    rodando = false;
    clearInterval(ygT);
    calar();
    if (ygAudio) ygAudio.pause();
  };
  const continuar = () => {
    rodando = true;
    rodar();
    if (ygAudio) ygAudio.play().catch(() => {});
  };
  el.onclick = (e) => {
    const t = (sel) => e.target.closest(sel);
    if (t('[data-yx]')) return fecha();
    if (t('[data-yir]')) rodando ? pausar() : continuar();
    else if (t('[data-yprox]')) vai(i + 1);
    else if (t('[data-yant]')) vai(i - 1);
    else if (t('[data-yv]')) {
      const estava = rodando;
      pausar();
      pinta();
      const p = YG_POS[passos[i].k];
      return ygVideo({ v: p.v, t: p.n, c: p.c }, () => {
        if (estava && document.body.contains(el)) {
          continuar();
          pinta();
        }
      });
    } else if (t('[data-yop]')) opcoes = true;
    else if (t('[data-yopx]') || e.target.classList.contains('yp-op')) opcoes = false;
    else if (t('[data-yvoz]')) {
      pref.voz = !pref.voz;
      salvarPref();
      if (pref.voz) falar('Voz ligada.');
      else calar();
    } else if (t('[data-som]')) {
      pref.som = t('[data-som]').dataset.som;
      salvarPref();
      ygFundo(pref.som);
      if (!rodando && ygAudio) ygAudio.pause();
    } else if (t('.yp-chips button')) {
      return ygSentiu(t('.yp-chips button'));
    } else return;
    if (document.body.contains(el) && !el.querySelector('.yp-fim')) pinta();
  };
  let registro = null;
  const ygSentiu = async (b) => {
    el.querySelectorAll('.yp-chips button').forEach((x) => {
      x.classList.toggle('on', x === b);
      x.disabled = true;
    });
    const sentiu = b.dataset.s;
    if (S.staff || !registro) return;
    await sb.from('nx_yoga').update({ sentiu }).eq('id', registro);
    const { data: m } = await sb
      .from('nx_treino_msgs')
      .insert({
        org_id: S.org.id,
        aluno_id: S.user.id,
        ref: 'yoga:' + registro,
        titulo: 'Yoga · ' + s.t,
        texto: `Fiz a sessão de yoga "${s.t}" (${Math.max(1, Math.round(feitoS / 60))} min). O corpo ficou ${sentiu}.`,
      })
      .select('id')
      .single();
    if (m) notificar('treino_msg', m.id);
    toast('Pronto! Seu treinador recebe o aviso.');
  };
  const fim = async () => {
    clearInterval(ygT);
    ygSino(523, 2.6, 0.2);
    setTimeout(() => ygSino(784, 2.6, 0.14), 350);
    falar('Prática concluída. Muito bem. Respire fundo e volte devagar.');
    const min = Math.max(1, Math.round(feitoS / 60));
    if (!S.staff && feitoS >= 60) {
      const { data } = await sb
        .from('nx_yoga')
        .insert({
          org_id: S.org.id,
          sessao: s.id,
          programa: prog ? prog.id : null,
          minutos: min,
          posturas: s.it.length,
        })
        .select('id,sessao,programa,minutos,feito_em')
        .single();
      if (data) {
        registro = data.id;
        if (ygDados) ygDados.lista.unshift(data);
      }
    }
    const R = ygDados ? ygResumo() : { seq: 0, feitas: 0 },
      pf = ygPerfil();
    if (!document.body.contains(el)) return;
    el.innerHTML = `<div class="yp-top"><button type="button" class="yp-btn" data-yx aria-label="Sair">${I.x}</button><div class="grow"></div></div>
      <div class="yp-fim"><div class="yp-selo">${I.check}</div><h2 class="yp-nome">Prática concluída</h2><p class="yp-sk" style="font-style:normal">${esc(s.t)}</p>
      <div class="yp-num"><span><b>${min}</b>${min === 1 ? 'minuto' : 'minutos'}</span><span><b>${s.it.length}</b>posturas</span>${registro ? `<span><b>${R.seq || 1}</b>${(R.seq || 1) === 1 ? 'dia seguido' : 'dias seguidos'}</span>` : ''}</div>
      ${!S.staff && !registro ? `<p class="yp-dica">${feitoS < 60 ? 'Para contar na sua semana, a prática precisa ter pelo menos 1 minuto nas posturas.' : 'Não foi possível guardar esta prática agora. Verifique a internet.'}</p>` : ''}
      ${S.staff || !registro ? '' : `<div class="yp-meta-f">${ygAnel(R.feitas / pf.meta, 24)}<span><b>Meta da semana: ${Math.min(R.feitas, pf.meta)} de ${pf.meta}</b><small>${R.feitas >= pf.meta ? 'Semana fechada. Muito bem!' : pf.meta - R.feitas === 1 ? 'Mais uma e a semana fecha.' : `Faltam ${pf.meta - R.feitas} para fechar a semana.`}</small></span></div>`}
      ${S.staff || !registro ? '' : `<p class="yp-sk" style="margin-top:18px;font-style:normal">Como o corpo ficou?</p><div class="yp-chips">${['mais solto', 'igual', 'com incômodo'].map((t) => `<button type="button" data-s="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div><p class="yp-dica">A resposta vai para a conversa com o seu treinador.</p>`}</div>`;
  };
  const tick = () => {
    resta--;
    if (fase === 'vai') feitoS++;
    if (fase === 'prep' && resta > 0 && resta <= 3) {
      vibrar(30);
      ygSino(880, 0.25, 0.07);
    }
    if (fase === 'vai' && resta === Math.floor(passos[i].seg / 2) && passos[i].seg >= 30)
      falar('Continue respirando. Solte um pouco mais a cada expiração.');
    if (fase === 'vai' && resta === 3) falar('Três, dois, um.');
    if (resta > 0) return pinta();
    if (fase === 'prep') {
      fase = 'vai';
      resta = passos[i].seg;
      vibrar(80);
      ygSino(660, 1.4, 0.14);
      falar('Fique na postura e respire.');
      return pinta();
    }
    if (i >= passos.length - 1) return fim();
    i++;
    fase = 'prep';
    resta = YG_PREP;
    vibrar([60, 40, 60]);
    anuncia();
    pinta();
  };
  const rodar = () => {
    clearInterval(ygT);
    ygT = setInterval(() => {
      if (!document.body.contains(el)) return clearInterval(ygT);
      tick();
    }, 1000);
  };
  const vai = (n) => {
    if (n >= passos.length) return fim();
    i = Math.max(0, n);
    fase = 'prep';
    resta = YG_PREP;
    ultimoK = null;
    anuncia();
    if (rodando) rodar();
  };
  ygFundo(pref.som);
  anuncia();
  rodar();
  pinta();
}

/* ---------- card da Yoga no Mais (primeiro da lista, para alunos e equipe) ---------- */
function ygBannerHTML() {
  return `<a class="yg-banner" href="#/yoga"><span class="yg-banner-tx"><small>Novo</small><b>Yoga Nexos</b><span>Sessões guiadas postura por postura, com vídeo, voz e som para relaxar</span><em>Praticar</em></span><span class="yg-banner-img"><img class="yg-fig" src="img/yoga/pombo.webp" alt="" loading="lazy" decoding="async"></span></a>`;
}
