/* ---------- Câmera do treino ao vivo ----------
   O aluno apoia o celular, liga a câmera e faz o exercício: o app desenha o esqueleto em cima do corpo,
   conta as repetições e confere a técnica na hora, pelo padrão de movimento do exercício
   (agachamento, avanço, terra, ponte, empurrar, puxar, cotovelo, elevação, prancha, salto...).
   Todo exercício da biblioteca cai num padrão; o que não se encaixa usa o modo geral
   (descobre sozinho a articulação que mais mexe, conta e confere amplitude, ritmo e simetria).
   Roda no próprio celular (MediaPipe, modelo leve), nada de vídeo sai do aparelho; só o resumo da série é salvo
   (nx_camera_series), e o treinador do aluno vê as séries em Mais > Câmera do treino. */

/* camera:puro:inicio (contas testadas em scripts/testes/camera.test.js) */
const CMV_I = {
  nariz: 0,
  orelhaE: 7,
  orelhaD: 8,
  ombroE: 11,
  ombroD: 12,
  cotoveloE: 13,
  cotoveloD: 14,
  punhoE: 15,
  punhoD: 16,
  quadrilE: 23,
  quadrilD: 24,
  joelhoE: 25,
  joelhoD: 26,
  tornE: 27,
  tornD: 28,
  calcE: 29,
  calcD: 30,
  peE: 31,
  peD: 32,
};
const CMV_OSSOS = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
  [27, 29],
  [29, 31],
  [27, 31],
  [28, 30],
  [30, 32],
  [28, 32],
];
const cmvGrau = (r) => (r * 180) / Math.PI;
const cmvDist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cmvMeio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
// ângulo no ponto b (0 a 180)
function cmvAng(a, b, c) {
  const v1 = [a[0] - b[0], a[1] - b[1]],
    v2 = [c[0] - b[0], c[1] - b[1]];
  const n = Math.hypot(...v1) * Math.hypot(...v2);
  if (!n) return null;
  return cmvGrau(Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / n))));
}
// inclinação do segmento de baixo (a) para cima (b) em relação à vertical; positivo = topo à frente (frente = lado do nariz)
const cmvIncl = (a, b, frente) => cmvGrau(Math.atan2(frente * (b[0] - a[0]), a[1] - b[1]));
// distância com sinal de p até a reta a-b, dividida por n (positivo = para cima na imagem)
function cmvForaDaLinha(p, a, b, n) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  let d = ((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / L;
  // normal apontando para cima na imagem
  if (dx < 0) d = -d;
  return d / (n || 1);
}
const cmvMed = (v) => {
  const s = v.filter((x) => x != null && isFinite(x)).sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : null;
};
const cmvFaixa = (fr, k) => {
  let mi = Infinity,
    ma = -Infinity;
  fr.forEach((f) => {
    const v = f[k];
    if (v != null && isFinite(v)) {
      if (v < mi) mi = v;
      if (v > ma) ma = v;
    }
  });
  return ma >= mi ? ma - mi : null;
};
const cmvMax = (fr, k) => {
  const v = fr.map((f) => f[k]).filter((x) => x != null && isFinite(x));
  return v.length ? Math.max(...v) : null;
};
const cmvMin = (fr, k) => {
  const v = fr.map((f) => f[k]).filter((x) => x != null && isFinite(x));
  return v.length ? Math.min(...v) : null;
};

/* medidas de um quadro: lm = 33 pontos [x, y, visibilidade] em pixels */
function cmvMedir(lm, t) {
  const P = (i) => [lm[i][0], lm[i][1]];
  const vis = (i) => lm[i][2] ?? 1;
  const ladoE = [11, 13, 15, 23, 25, 27].reduce((a, i) => a + vis(i), 0);
  const ladoD = [12, 14, 16, 24, 26, 28].reduce((a, i) => a + vis(i), 0);
  const L = ladoE >= ladoD ? 'E' : 'D';
  const ix = (n) => CMV_I[n + L];
  const oM = cmvMeio(P(11), P(12)),
    qM = cmvMeio(P(23), P(24)),
    tM = cmvMeio(P(27), P(28));
  const troncoLen = cmvDist(oM, qM) || 1;
  const largOmbro = Math.abs(P(11)[0] - P(12)[0]);
  const largQuadril = Math.abs(P(23)[0] - P(24)[0]) || 1;
  const pernaLen =
    (cmvDist(P(23), P(25)) + cmvDist(P(25), P(27)) + cmvDist(P(24), P(26)) + cmvDist(P(26), P(28))) / 2 || 1;
  // de frente os ombros aparecem largos; de lado, um na frente do outro
  const deitado = Math.abs(oM[0] - qM[0]) > Math.abs(oM[1] - qM[1]);
  const razao = deitado ? Math.abs(P(11)[1] - P(12)[1]) / troncoLen : largOmbro / troncoLen;
  const vista = razao > 0.42 ? 'frente' : razao < 0.3 ? 'lado' : 'diagonal';
  // para que lado a pessoa olha (de lado): o nariz fica à frente dos ombros
  const frente = P(0)[0] >= oM[0] ? 1 : -1;
  const o = P(ix('ombro')),
    c = P(ix('cotovelo')),
    p = P(ix('punho')),
    q = P(ix('quadril')),
    j = P(ix('joelho')),
    tt = P(ix('torn')),
    ca = P(ix('calc')),
    pe = P(ix('pe')),
    or = P(L === 'E' ? 7 : 8);
  const f = { t, vista, razao, lado: L, frente, deitado, pernaLen, troncoLen };
  f.joelhoE = cmvAng(P(23), P(25), P(27));
  f.joelhoD = cmvAng(P(24), P(26), P(28));
  f.cotoveloE = cmvAng(P(11), P(13), P(15));
  f.cotoveloD = cmvAng(P(12), P(14), P(16));
  f.quadrilE = cmvAng(P(11), P(23), P(25));
  f.quadrilD = cmvAng(P(12), P(24), P(26));
  f.abdE = cmvAng(P(23), P(11), P(13));
  f.abdD = cmvAng(P(24), P(12), P(14));
  const lado = vista === 'lado';
  f.joelho = lado ? cmvAng(q, j, tt) : Math.min(f.joelhoE, f.joelhoD);
  f.joelhoMin = Math.min(f.joelhoE, f.joelhoD);
  f.cotovelo = lado ? cmvAng(o, c, p) : (f.cotoveloE + f.cotoveloD) / 2;
  f.quadril = lado ? cmvAng(o, q, j) : (f.quadrilE + f.quadrilD) / 2;
  f.abd = lado ? cmvAng(q, o, c) : (f.abdE + f.abdD) / 2;
  f.tronco = cmvIncl(qM, oM, frente); // em pé: 0 = reto, positivo = inclinado para a frente
  f.troncoAbs = cmvGrau(Math.atan2(Math.abs(oM[0] - qM[0]), Math.abs(qM[1] - oM[1])));
  f.pescoco = cmvAng(or, o, q);
  // linha do corpo (prancha, flexão): ombro-quadril-tornozelo e para que lado o quadril sai da linha
  f.linha = cmvAng(o, q, tt);
  f.quadrilFora = cmvForaDaLinha(q, o, tt, troncoLen);
  // ponte: quadril acima da reta ombro-joelho (lombar arqueada)
  f.ponteFora = cmvForaDaLinha(q, o, j, troncoLen);
  // de frente: joelhos para dentro (distância entre joelhos / entre tornozelos)
  const dJ = Math.abs(P(25)[0] - P(26)[0]),
    dT = Math.abs(P(27)[0] - P(28)[0]);
  f.valgo = dT > pernaLen * 0.05 ? dJ / dT : null;
  // de frente: joelho da perna mais dobrada fora da reta quadril-tornozelo (positivo = para dentro)
  const dob = f.joelhoE <= f.joelhoD ? 'E' : 'D';
  const qd = P(CMV_I['quadril' + dob]),
    jd = P(CMV_I['joelho' + dob]),
    td = P(CMV_I['torn' + dob]);
  const xLinha = qd[0] + ((td[0] - qd[0]) * (jd[1] - qd[1])) / (td[1] - qd[1] || 1);
  f.joelhoDentro = ((jd[0] - xLinha) * Math.sign(qM[0] - qd[0] || 1)) / pernaLen;
  f.desnivelQuadril = Math.abs(P(23)[1] - P(24)[1]) / largQuadril;
  f.deslocQuadril = (qM[0] - tM[0]) / largQuadril;
  f.assimCotovelo = Math.abs(f.cotoveloE - f.cotoveloD);
  f.assimJoelho = Math.abs(f.joelhoE - f.joelhoD);
  f.assimAbd = Math.abs(f.abdE - f.abdD);
  f.assimPunho = Math.abs(P(15)[1] - P(16)[1]) / (largOmbro || troncoLen);
  // de lado: punho (barra) à frente do meio do pé, em fração da perna
  const meioPe = cmvMeio(tt, pe);
  f.punhoPe = (Math.abs(p[0] - meioPe[0]) / pernaLen) * 1;
  f.punhoOmbro = Math.abs(p[0] - o[0]) / (cmvDist(o, c) + cmvDist(c, p) || 1);
  f.punhoAcima = (P(0)[1] - Math.min(P(15)[1], P(16)[1])) / troncoLen;
  f.calcPe = (pe[1] - ca[1]) / pernaLen; // cresce quando o calcanhar sobe
  f.tornY = tt[1];
  f.quadrilY = qM[1];
  f.ombroY = oM[1];
  f.orelhaOmbro = cmvDist(or, o) / troncoLen;
  f.punhos = Math.abs(P(15)[0] - P(16)[0]) / (largOmbro || troncoLen * 0.6);
  f.braco = cmvAng(q, o, c); // braço em relação ao tronco
  // perna da frente no avanço: de lado, o pé mais à frente; de frente, o joelho mais alto (o de trás desce até perto do chão)
  f.pernaFrente =
    vista === 'lado' ? ((P(27)[0] - P(28)[0]) * frente >= 0 ? 'E' : 'D') : P(25)[1] <= P(26)[1] ? 'E' : 'D';
  f.cotoveloMin = Math.min(f.cotoveloE, f.cotoveloD);
  f.cotoveloMax = Math.max(f.cotoveloE, f.cotoveloD);
  f.abdMax = Math.max(f.abdE, f.abdD);
  // antebraço em relação à vertical (pega giros de ombro e movimentos de punho no modo geral)
  f.antebracoE = cmvGrau(Math.atan2(P(15)[0] - P(13)[0], P(15)[1] - P(13)[1]));
  f.antebracoD = cmvGrau(Math.atan2(P(16)[0] - P(14)[0], P(16)[1] - P(14)[1]));
  // giro (de frente): o modelo estima a profundidade de cada ponto; a linha dos ombros e a do quadril viram em relação à
  // câmera. giroTronco = ombros em relação ao quadril (o giro que vem da coluna), giroQuadril = a pelve inteira virando
  const z = (i) => (lm[i] && lm[i][3] != null && isFinite(lm[i][3]) ? lm[i][3] : null);
  if (vista !== 'lado' && !deitado && z(11) != null && z(12) != null && z(23) != null && z(24) != null) {
    const giro = (a, b) => cmvGrau(Math.atan2(z(b) - z(a), Math.abs(P(b)[0] - P(a)[0]) || 1e-6));
    f.giroOmbro = giro(11, 12);
    f.giroQuadril = giro(23, 24);
    f.giroTronco = f.giroOmbro - f.giroQuadril;
  }
  // de frente: tronco tombando para um lado (0 = em pé reto)
  f.troncoLado = cmvGrau(Math.atan2(oM[0] - qM[0], qM[1] - oM[1] || 1e-6));
  // pontos que andam na repetição (para tempo e velocidade) e posição dos pés (pé firme no chão)
  f.yQuadril = qM[1];
  f.yOmbro = oM[1];
  f.yPunho = vista === 'lado' ? p[1] : (P(15)[1] + P(16)[1]) / 2;
  f.xQuadril = qM[0];
  f.xTornE = P(27)[0];
  f.xTornD = P(28)[0];
  return f;
}
// fases de cada padrão: [primeira metade (até o ponto mais longe), segunda metade, qual delas é a de força (concêntrica),
// pontos que podem mostrar a velocidade (o que mais andar na repetição)]
const CMV_FASES = {
  agachamento: ['Descida', 'Subida', 2, ['yQuadril', 'yOmbro']],
  unilateral: ['Descida', 'Subida', 2, ['yQuadril', 'yOmbro']],
  dobradica: ['Descida', 'Subida', 2, ['yPunho', 'yOmbro']],
  ponte: ['Subida', 'Descida', 1, ['yQuadril']],
  empurrar: ['Descida', 'Subida', 2, ['yPunho', 'yOmbro']],
  desenvolvimento: ['Subida', 'Descida', 1, ['yPunho']],
  remada: ['Puxada', 'Volta', 1, ['yPunho']],
  puxada: ['Puxada', 'Volta', 1, ['yPunho', 'yOmbro']],
  cotovelo: ['Ida', 'Volta', 1, ['yPunho']],
  elevacao: ['Subida', 'Descida', 1, ['yPunho']],
  abrir: ['Fechada', 'Volta', 1, []],
  joelhoMaq: ['Ida', 'Volta', 1, []],
  encolhimento: ['Subida', 'Descida', 1, ['yOmbro']],
  abdominal: ['Subida', 'Descida', 1, ['yOmbro']],
  panturrilha: ['Subida', 'Descida', 1, ['yQuadril']],
  rotacao: ['Giro', 'Volta', 1, []],
  olimpico: ['Puxada', 'Recepção', 1, ['yPunho']],
};
const cmvFasesDe = (id) => CMV_FASES[id] || ['Ida', 'Volta', 1, []];

// exercícios feitos em pé: quem está sentado não começa a série (panturrilha fica fora: a câmera às vezes só pega as pernas)
const CMV_EM_PE = ['agachamento', 'unilateral', 'dobradica', 'salto', 'olimpico', 'rotacao'];
const cmvEmPe = (id, nome) =>
  CMV_EM_PE.includes(id) &&
  !/sentad|sentar|cadeira|russian|rotacao russa|ajoelhad|deitad|joelhos no chao|leg press|maquina/.test(cmvTira(nome));
// a pessoa está bem posicionada para a câmera ver o exercício inteiro? area = pedaço do vídeo que aparece na tela.
// opc: { emPe, inicio (ainda não começou ou voltou para a tela), sub }
function cmvEnquadre(lm, area, pd, f, opc = {}) {
  const par = (i) => (i >= 7 && i <= 32 ? (i % 2 ? i + 1 : i - 1) : i);
  const pts = [...new Set([0, ...pd.pontos])]
    .map((i) => ((lm[i][2] ?? 1) > 0.5 ? lm[i] : (lm[par(i)][2] ?? 1) > 0.5 ? lm[par(i)] : null))
    .filter(Boolean);
  if (pts.length < 3) return 'Fique na frente da câmera, com o corpo inteiro aparecendo';
  const xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]);
  const W = area.x1 - area.x0,
    H = area.y1 - area.y0,
    mg = 0.02;
  if (
    Math.min(...xs) < area.x0 + W * mg ||
    Math.max(...xs) > area.x1 - W * mg ||
    Math.min(...ys) < area.y0 + H * mg ||
    Math.max(...ys) > area.y1 - H * mg
  )
    return 'Afaste a câmera ou dê um passo para trás: o corpo inteiro precisa aparecer';
  // tamanho: em pé conta a altura na tela; deitado (flexão, prancha, ponte) conta a largura
  const tam = Math.max((Math.max(...ys) - Math.min(...ys)) / H, (Math.max(...xs) - Math.min(...xs)) / W);
  const pernas = pd.pontos.some((i) => i >= 25);
  if (tam < (pernas ? 0.42 : 0.3)) return 'Chegue um pouco mais perto: seu corpo está pequeno na tela';
  const cx = ((Math.min(...xs) + Math.max(...xs)) / 2 - area.x0) / W;
  if (Math.abs(cx - 0.5) > 0.24) return 'Vá um pouco para o meio da tela';
  // exercício feito em pé: sentado não começa (joelho dobrado). Só na largada: no meio da série o terra
  // e o olímpico param embaixo com o joelho dobrado e isso não pode travar a contagem
  if (opc.inicio && opc.emPe && !f.deitado) {
    const v = (i) => (lm[i][2] ?? 1) > 0.35;
    const lados = [
      [23, 25, 27],
      [24, 26, 28],
    ].filter((t) => t.every(v));
    if (!lados.length) return 'Fique de pé, com as pernas aparecendo inteiras';
    const joelho = Math.max(...lados.map(([a, b, c]) => cmvAng(lm[a], lm[b], lm[c])));
    if (joelho < 145) return 'Fique de pé para começar';
  }
  // ângulo da câmera: só nos exercícios que precisam de um ângulo (o avanço com giro precisa de frente)
  const vistaFixa = pd.vista === 'lado' || pd.vista === 'frente';
  if (vistaFixa && !f.deitado && (!pd.ambas || opc.sub === 'rotacao')) {
    if (pd.vista === 'lado' && f.razao > 0.36)
      return f.vista === 'frente' ? 'Fique de lado para a câmera' : 'Vire um pouco mais de lado para a câmera';
    if (pd.vista === 'frente' && f.razao < 0.36)
      return f.vista === 'lado' ? 'Fique de frente para a câmera' : 'Vire um pouco mais de frente para a câmera';
  }
  return null;
}

/* padrões de movimento */
const cmvRegra = (k, nome, quando, medir, ok, aviso, peso, opc = {}) => ({
  k,
  nome,
  quando,
  medir,
  ok,
  aviso,
  peso,
  ...opc,
});
const CMV_PADROES = {
  agachamento: {
    nome: 'Agachamento',
    vista: 'lado',
    dica: 'Celular de lado, na altura do quadril, a uns 2 a 3 metros',
    sinal: 'descida',
    mostra: 'joelho',
    dir: 1,
    amp: 8,
    pontos: [11, 12, 23, 24, 25, 26, 27, 28],
    rastro: 'quadril',
    regras: [
      cmvRegra(
        'prof',
        'Profundidade (joelho)',
        'pico',
        (f) => f.joelho,
        (v) => v <= 100,
        'Desça mais, até a coxa ficar paralela ao chão',
        25,
        { un: '°', vista: 'lado' },
      ),
      cmvRegra(
        'desc',
        'Descida do quadril',
        'pico',
        (f) => f.descida,
        (v) => v >= 25,
        'Desça mais, até a coxa ficar paralela ao chão',
        25,
        { un: '%', vista: 'frente' },
      ),
      cmvRegra(
        'tronco',
        'Tronco à frente',
        'pico',
        (f) => f.tronco,
        (v) => v <= 50,
        'Peito aberto, tronco menos inclinado',
        20,
        { un: '°', vista: 'lado' },
      ),
      cmvRegra(
        'valgo',
        'Joelhos x pés',
        'pico',
        (f) => f.valgo,
        (v) => v >= 0.9,
        'Joelhos para fora, na linha dos pés',
        25,
        { un: 'x', vista: 'frente' },
      ),
      cmvRegra(
        'calc',
        'Calcanhar',
        'pico',
        (f, c) => (f.calcPe - c.base.calcPe) * 100,
        (v) => v <= 3,
        'Calcanhar no chão',
        15,
        { un: '%', vista: 'lado' },
      ),
      cmvRegra(
        'peso',
        'Peso nos dois pés',
        'pico',
        (f) => Math.abs(f.deslocQuadril),
        (v) => v <= 0.2,
        'Peso igual nas duas pernas',
        15,
        { un: 'x', vista: 'frente' },
      ),
      cmvRegra(
        'desce',
        'Tempo de descida',
        'rep',
        (fr, c) => c.tPico - c.t0,
        (v) => v >= 0.8,
        'Desça mais devagar, com controle',
        10,
        { un: 's' },
      ),
    ],
  },
  unilateral: {
    nome: 'Avanço e afundo',
    ambas: true,
    vista: 'frente',
    dica: 'Celular de frente ou de lado, a uns 2 a 3 metros, corpo inteiro na tela',
    sinal: 'descida',
    mostra: 'joelhoMin',
    dir: 1,
    amp: 7,
    minRep: 0.45,
    ladoRep: (f) => f.pernaFrente,
    pontos: [11, 12, 23, 24, 25, 26, 27, 28],
    rastro: 'quadril',
    regras: [
      cmvRegra(
        'giro',
        'Rotação do tronco',
        'rep',
        (fr, c) => {
          const g = fr.map((f) => f.giroTronco).filter((x) => x != null);
          return g.length && c.base.giroTronco != null
            ? Math.max(...g.map((x) => Math.abs(x - c.base.giroTronco)))
            : null;
        },
        (v) => v >= 20,
        'Gire o tronco para o lado da perna da frente, com controle',
        20,
        { un: '°', vista: 'frente', soSub: 'rotacao' },
      ),
      cmvRegra(
        'pelveGiro',
        'Quadril de frente',
        'rep',
        (fr) => cmvFaixa(fr, 'giroQuadril'),
        (v) => v <= 15,
        'Quadril de frente: o giro vem do tronco, não da bacia',
        20,
        { un: '°', vista: 'frente', soSub: 'rotacao' },
      ),
      cmvRegra(
        'lateral',
        'Tronco firme',
        'rep',
        (fr) => cmvFaixa(fr, 'troncoLado'),
        (v) => v <= 12,
        'Abdômen firme, tronco sem tombar para o lado',
        10,
        { un: '°', vista: 'frente' },
      ),
      cmvRegra(
        'pe',
        'Pé da frente firme',
        'rep',
        (fr, c) => {
          // só a parte de baixo da repetição: no avanço com passo, o pé anda até apoiar e depois fica firme
          const k = fr[c.iPico].pernaFrente;
          const baixo = fr.filter((f) => c.dir * (f._s - c.r0) >= c.amp * 0.5);
          return ((cmvFaixa(baixo.length >= 3 ? baixo : fr, 'xTorn' + k) || 0) / (fr[c.iPico].pernaLen || 1)) * 100;
        },
        (v) => v <= 6,
        'Pé da frente firme no chão, sem escorregar',
        10,
        { un: '%', semSub: 'alternado' },
      ),
      cmvRegra(
        'prof',
        'Joelho da frente',
        'pico',
        (f) => f.joelhoMin,
        (v) => v <= 105,
        'Desça mais, joelho da frente perto de 90°',
        25,
        { un: '°', vista: 'lado' },
      ),
      cmvRegra(
        'desc',
        'Descida do quadril',
        'pico',
        (f) => f.descida,
        (v) => v >= 18,
        'Desça mais, joelho de trás perto do chão',
        25,
        { un: '%', vista: 'frente' },
      ),
      cmvRegra(
        'valgo',
        'Joelho para dentro',
        'pico',
        (f) => f.joelhoDentro * 100,
        (v) => v <= 8,
        'Joelho da frente na linha do pé, sem cair para dentro',
        25,
        { un: '%', vista: 'frente' },
      ),
      cmvRegra(
        'pelve',
        'Quadril nivelado',
        'pico',
        (f) => f.desnivelQuadril,
        (v) => v <= 0.25,
        'Quadril nivelado, sem cair para um lado',
        15,
        { un: 'x', vista: 'frente' },
      ),
      cmvRegra(
        'tronco',
        'Tronco à frente',
        'pico',
        (f) => f.tronco,
        (v) => v <= 35,
        'Tronco mais reto',
        20,
        { un: '°', vista: 'lado' },
      ),
      cmvRegra(
        'desce',
        'Tempo de descida',
        'rep',
        (fr, c) => c.tPico - c.t0,
        (v) => v >= 0.7,
        'Desça com controle',
        10,
        { un: 's' },
      ),
    ],
  },
  dobradica: {
    nome: 'Terra e stiff',
    vista: 'lado',
    dica: 'Celular de lado, na altura do quadril, a uns 2 a 3 metros',
    sinal: 'ombroDesce',
    mostra: 'quadril',
    dir: 1,
    amp: 25,
    pontos: [11, 12, 23, 24, 25, 26, 27, 28],
    rastro: 'punho',
    regras: [
      cmvRegra(
        'perto',
        'Peso perto das pernas',
        'pico',
        (f) => f.punhoPe * 100,
        (v) => v <= 15,
        'Peso perto das pernas, sobre o meio do pé',
        20,
        { un: '%', vista: 'lado', semSub: 'swing' },
      ),
      cmvRegra(
        'nivel',
        'Barra nivelada',
        'pico',
        (f) => f.assimPunho,
        (v) => v <= 0.2,
        'Barra nivelada: puxe igual com os dois braços',
        15,
        { un: 'x', vista: 'frente' },
      ),
      cmvRegra(
        'valgoT',
        'Joelhos x pés',
        'pico',
        (f) => f.valgo,
        (v) => v >= 0.85,
        'Joelhos na linha dos pés',
        15,
        { un: 'x', vista: 'frente', semSub: 'stiff' },
      ),
      cmvRegra(
        'joelho',
        'Joelho no fundo',
        'pico',
        (f) => f.joelho,
        (v, c) => (c.sub === 'stiff' ? v >= 140 : v >= 90),
        (c) =>
          c.sub === 'stiff'
            ? 'Menos joelho: leve o quadril para trás'
            : 'Quadril mais alto: é um levantamento, não um agachamento',
        20,
        { un: '°', vista: 'lado' },
      ),
      cmvRegra(
        'pescoco',
        'Pescoço',
        'pico',
        (f) => f.pescoco,
        (v) => v >= 140,
        'Pescoço neutro, olhar para o chão à frente',
        10,
        { un: '°', vista: 'lado' },
      ),
      cmvRegra(
        'fim',
        'Quadril no fim',
        'rep',
        (fr) => cmvMax(fr.slice(Math.floor(fr.length * 0.6)), 'quadril'),
        (v) => v >= 160,
        'Termine em pé, com o quadril estendido',
        15,
        { un: '°' },
      ),
      cmvRegra(
        'hiper',
        'Inclinação para trás',
        'rep',
        (fr) => -cmvMin(fr.slice(Math.floor(fr.length * 0.6)), 'tronco'),
        (v) => v <= 10,
        'Não incline o tronco para trás no fim',
        15,
        { un: '°', vista: 'lado' },
      ),
      cmvRegra(
        'desce',
        'Tempo de descida',
        'rep',
        (fr, c) => c.tPico - c.t0,
        (v) => v >= 0.8,
        'Desça com controle',
        10,
        { un: 's', semSub: 'swing' },
      ),
    ],
  },
  ponte: {
    nome: 'Ponte e elevação pélvica',
    vista: 'lado',
    dica: 'Celular de lado, no chão ou num banco, a uns 2 metros',
    sinal: 'quadril',
    dir: 1,
    amp: 25,
    pontos: [11, 23, 25, 27],
    rastro: 'quadril',
    regras: [
      cmvRegra(
        'alto',
        'Quadril em cima',
        'pico',
        (f) => f.quadril,
        (v) => v >= 165,
        'Suba mais, até alinhar ombro, quadril e joelho',
        30,
        { un: '°' },
      ),
      cmvRegra(
        'lombar',
        'Lombar',
        'pico',
        (f) => f.ponteFora * 100,
        (v) => v <= 8,
        'Não arqueie a lombar lá em cima',
        20,
        { un: '%', vista: 'lado' },
      ),
      cmvRegra(
        'pes',
        'Joelho em cima',
        'pico',
        (f) => f.joelho,
        (v) => v >= 70 && v <= 115,
        'Ajuste os pés: joelho perto de 90° lá em cima',
        15,
        { un: '°', vista: 'lado' },
      ),
      cmvRegra(
        'valgo',
        'Joelhos x pés',
        'pico',
        (f) => f.valgo,
        (v) => v >= 0.85,
        'Joelhos afastados, na linha dos pés',
        20,
        { un: 'x', vista: 'frente' },
      ),
      cmvRegra(
        'pausa',
        'Pausa em cima',
        'rep',
        (fr, c) => c.tPausa,
        (v) => v >= 0.3,
        'Segure um segundo lá em cima',
        15,
        { un: 's' },
      ),
    ],
  },
  empurrar: {
    nome: 'Supino e flexão',
    vista: 'lado',
    dica: 'Celular de lado, na altura do corpo, a uns 2 metros',
    sinal: 'cotovelo',
    dir: -1,
    amp: 35,
    pontos: [11, 12, 13, 14, 15, 16, 23, 24],
    rastro: 'punho',
    regras: [
      cmvRegra(
        'prof',
        'Cotovelo embaixo',
        'pico',
        (f) => f.cotovelo,
        (v) => v <= 95,
        'Desça mais',
        25,
        { un: '°' },
      ),
      cmvRegra(
        'fim',
        'Braço estendido',
        'rep',
        (fr) => cmvMax(fr.slice(Math.floor(fr.length * 0.6)), 'cotovelo'),
        (v) => v >= 155,
        'Estenda os braços por completo',
        15,
        { un: '°' },
      ),
      cmvRegra(
        'linha',
        'Corpo alinhado',
        'rep',
        (fr) => {
          const v = fr.map((f) => f.quadrilFora * 100);
          return v.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);
        },
        (v) => Math.abs(v) <= 10,
        (c, v) => (v < 0 ? 'Quadril caiu: contraia o abdômen' : 'Quadril alto demais: corpo reto'),
        25,
        { un: '%', vista: 'lado', soSub: 'flexao' },
      ),
      cmvRegra(
        'aberto',
        'Abertura do cotovelo',
        'pico',
        (f) => Math.max(f.abdE, f.abdD),
        (v) => v <= 75,
        'Cotovelos mais perto do corpo, a uns 45°',
        20,
        { un: '°', vista: 'frente' },
      ),
      cmvRegra(
        'simetria',
        'Os dois braços',
        'pico',
        (f) => f.assimCotovelo,
        (v) => v <= 15,
        'Desça os dois braços por igual',
        15,
        { un: '°', vista: 'frente' },
      ),
      cmvRegra(
        'desce',
        'Tempo de descida',
        'rep',
        (fr, c) => c.tPico - c.t0,
        (v) => v >= 0.8,
        'Desça com controle',
        10,
        { un: 's' },
      ),
    ],
  },
  desenvolvimento: {
    nome: 'Desenvolvimento',
    ambas: true,
    vista: 'lado',
    dica: 'Celular de lado ou de frente, a uns 2 metros, braços inteiros na tela',
    sinal: 'cotovelo',
    sinalAlt: 'cotoveloMax',
    ladoRep: (f) => (f.cotoveloE >= f.cotoveloD ? 'E' : 'D'),
    dir: 1,
    amp: 40,
    pontos: [0, 11, 12, 13, 14, 15, 16, 23, 24],
    rastro: 'punho',
    regras: [
      cmvRegra(
        'fim',
        'Braço lá em cima',
        'pico',
        (f, c) => f[c.sinal], // no alternado, o braço que subiu
        (v) => v >= 160,
        'Estenda os braços lá em cima',
        25,
        { un: '°' },
      ),
      cmvRegra(
        'cima',
        'Peso sobre a cabeça',
        'pico',
        (f) => f.punhoOmbro * 100,
        (v) => v <= 25,
        'Termine com o peso em cima da cabeça, não à frente',
        20,
        { un: '%', vista: 'lado' },
      ),
      cmvRegra(
        'lombar',
        'Inclinação para trás',
        'pico',
        (f) => -f.tronco,
        (v) => v <= 10,
        'Não arqueie para trás: abdômen firme',
        20,
        { un: '°', vista: 'lado' },
      ),
      cmvRegra(
        'baixo',
        'Cotovelo embaixo',
        'rep',
        // a repetição só começa a ser gravada depois que o braço já subiu um pouco: o fundo é a posição parada antes dela
        (fr, c) => Math.min(cmvMin(fr, c.sinal) ?? 999, (c.base && c.base[c.sinal]) ?? 999),
        (v) => v <= 100,
        'Desça até a altura do ombro',
        15,
        { un: '°' },
      ),
      cmvRegra(
        'simetria',
        'Os dois braços',
        'pico',
        (f) => f.assimPunho,
        (v) => v <= 0.25,
        'Suba os dois braços juntos',
        10,
        { un: 'x', vista: 'frente', semSub: 'alternado' },
      ),
      cmvRegra(
        'desce',
        'Tempo de descida',
        'rep',
        (fr, c) => c.tFim - c.tPico,
        (v) => v >= 0.6,
        'Desça com controle',
        10,
        { un: 's', semSub: 'explosivo' },
      ),
    ],
  },
  remada: {
    nome: 'Remada',
    vista: 'lado',
    dica: 'Celular de lado, a uns 2 metros, tronco e braços na tela',
    sinal: 'cotovelo',
    dir: -1,
    amp: 35,
    pontos: [11, 12, 13, 14, 15, 16, 23, 24],
    rastro: 'punho',
    regras: [
      cmvRegra(
        'quadril',
        'Quadril parado',
        'rep',
        (fr, c) => ((cmvFaixa(fr, 'yQuadril') || 0) / (fr[c.iPico].pernaLen || 1)) * 100,
        (v) => v <= 6,
        'Quadril parado: só os braços e as costas trabalham',
        10,
        { un: '%', vista: 'lado' },
      ),
      cmvRegra(
        'aperto',
        'Aperto em cima',
        'rep',
        (fr, c) => c.tPausa,
        (v) => v >= 0.2,
        'Segure um instante em cima, escápulas juntas',
        5,
        { un: 's' },
      ),
      cmvRegra(
        'puxa',
        'Cotovelo na puxada',
        'pico',
        (f) => f.cotovelo,
        (v) => v <= 95,
        'Puxe mais, cotovelo passando do tronco',
        25,
        { un: '°' },
      ),
      cmvRegra(
        'tronco',
        'Tronco parado',
        'rep',
        (fr) => cmvFaixa(fr, 'tronco'),
        (v) => v <= 15,
        'Tronco parado, sem dar impulso',
        25,
        { un: '°', vista: 'lado' },
      ),
      cmvRegra(
        'volta',
        'Braço na volta',
        'rep',
        (fr) => Math.max(cmvMax(fr.slice(0, 3), 'cotovelo') || 0, cmvMax(fr.slice(-4), 'cotovelo') || 0),
        (v) => v >= 145,
        'Estique os braços na volta',
        15,
        { un: '°' },
      ),
      cmvRegra(
        'ombro',
        'Ombro longe da orelha',
        'pico',
        (f, c) => f.orelhaOmbro / (c.base.orelhaOmbro || 1),
        (v) => v >= 0.8,
        'Ombros baixos, longe das orelhas',
        15,
        { un: 'x' },
      ),
      cmvRegra(
        'volta2',
        'Tempo de volta',
        'rep',
        (fr, c) => c.tFim - c.tPico,
        (v) => v >= 0.6,
        'Volte com controle',
        10,
        { un: 's' },
      ),
    ],
  },
  puxada: {
    nome: 'Puxada e barra fixa',
    ambas: true,
    vista: 'frente',
    dica: 'Celular de frente ou de lado, a uns 2 metros, braços inteiros na tela',
    sinal: 'cotovelo',
    dir: -1,
    amp: 40,
    pontos: [11, 12, 13, 14, 15, 16, 23, 24],
    rastro: 'punho',
    regras: [
      cmvRegra(
        'pendulo',
        'Corpo parado',
        'rep',
        (fr, c) => ((cmvFaixa(fr, 'xQuadril') || 0) / (fr[c.iPico].troncoLen || 1)) * 100,
        (v) => v <= 15,
        'Corpo parado, sem pendular',
        15,
        { un: '%', vista: 'frente' },
      ),
      cmvRegra(
        'topo',
        'Cotovelo na puxada',
        'pico',
        (f) => f.cotovelo,
        (v) => v <= 80,
        'Puxe até a barra perto do peito',
        25,
        { un: '°' },
      ),
      cmvRegra(
        'estica',
        'Braço em cima',
        'rep',
        (fr) => Math.max(cmvMax(fr.slice(0, 3), 'cotovelo') || 0, cmvMax(fr.slice(-4), 'cotovelo') || 0),
        (v) => v >= 150,
        'Estique os braços em cima',
        20,
        { un: '°' },
      ),
      cmvRegra(
        'balanco',
        'Balanço do corpo',
        'rep',
        (fr) => cmvFaixa(fr, 'tronco'),
        (v) => v <= 15,
        'Sem balançar o corpo',
        25,
        { un: '°', vista: 'lado' },
      ),
      cmvRegra(
        'simetria',
        'Os dois braços',
        'pico',
        (f) => f.assimCotovelo,
        (v) => v <= 15,
        'Puxe igual com os dois braços',
        15,
        { un: '°', vista: 'frente' },
      ),
      cmvRegra(
        'volta',
        'Tempo de volta',
        'rep',
        (fr, c) => c.tFim - c.tPico,
        (v) => v >= 0.7,
        'Volte com controle',
        15,
        { un: 's' },
      ),
    ],
  },
  cotovelo: {
    nome: 'Rosca e tríceps',
    vista: 'lado',
    dica: 'Celular de lado, a uns 2 metros, braço e tronco na tela',
    sinal: 'cotovelo',
    sinalAlt: 'cotoveloMin',
    ladoRep: (f) => (f.cotoveloE <= f.cotoveloD ? 'E' : 'D'),
    dir: 0,
    amp: 40,
    pontos: [11, 13, 15, 23],
    rastro: 'punho',
    regras: [
      cmvRegra(
        'ombro',
        'Ombro parado',
        'rep',
        (fr, c) => ((cmvFaixa(fr, 'yOmbro') || 0) / (fr[c.iPico].troncoLen || 1)) * 100,
        (v) => v <= 7,
        'Ombro parado, sem subir junto com o peso',
        10,
        { un: '%' },
      ),
      cmvRegra(
        'amp',
        'Amplitude',
        'rep',
        (fr, c) => cmvFaixa(fr, c.sinal), // no alternado e no unilateral, o braço que trabalha
        (v) => v >= 80,
        'Faça o movimento completo',
        25,
        { un: '°' },
      ),
      cmvRegra(
        'braco',
        'Cotovelo parado',
        'rep',
        (fr) => cmvFaixa(fr, 'braco'),
        (v) => v <= 20,
        'Cotovelo parado: só o antebraço mexe',
        30,
        { un: '°' },
      ),
      cmvRegra(
        'balanco',
        'Balanço do tronco',
        'rep',
        (fr) => cmvFaixa(fr, 'tronco'),
        (v) => v <= 10,
        'Sem balançar o tronco',
        25,
        { un: '°', vista: 'lado' },
      ),
      cmvRegra(
        'volta',
        'Tempo de volta',
        'rep',
        (fr, c) => c.tFim - c.tPico,
        (v) => v >= 0.8,
        'Volte devagar',
        10,
        { un: 's' },
      ),
      cmvRegra(
        'simetria',
        'Os dois braços',
        'pico',
        (f) => f.assimCotovelo,
        (v) => v <= 20,
        'Os dois braços juntos',
        10,
        { un: '°', vista: 'frente', semSub: ['unilateral', 'alternado'] },
      ),
    ],
  },
  elevacao: {
    nome: 'Elevação de ombro',
    vista: 'frente',
    dica: 'Celular de frente, a uns 2 metros, braços inteiros na tela',
    sinal: 'abd',
    sinalAlt: 'abdMax',
    ladoRep: (f) => (f.abdE >= f.abdD ? 'E' : 'D'),
    dir: 1,
    amp: 40,
    pontos: [11, 12, 13, 14, 15, 16, 23, 24],
    rastro: 'punho',
    regras: [
      cmvRegra(
        'altura',
        'Altura do braço',
        'pico',
        (f, c) => f[c.sinal], // no alternado e no unilateral, o braço que subiu
        (v, c) => v >= 75 && (c.alta || v <= 110),
        (c, v) => (v < 75 ? 'Suba até a altura do ombro' : 'Pare na altura do ombro'),
        30,
        { un: '°' },
      ),
      cmvRegra(
        'cotovelo',
        'Cotovelo',
        'rep',
        (fr) => cmvMin(fr, 'cotovelo'),
        (v) => v >= 135,
        'Cotovelo quase reto e fixo',
        15,
        { un: '°' },
      ),
      cmvRegra(
        'ombro',
        'Ombro longe da orelha',
        'pico',
        (f, c) => f.orelhaOmbro / (c.base.orelhaOmbro || 1),
        (v) => v >= 0.8,
        'Ombros baixos, longe das orelhas',
        20,
        { un: 'x' },
      ),
      cmvRegra(
        'balanco',
        'Embalo do tronco',
        'rep',
        (fr) => cmvFaixa(fr, 'tronco'),
        (v) => v <= 10,
        'Sem embalo do tronco',
        20,
        { un: '°' },
      ),
      cmvRegra(
        'simetria',
        'Os dois braços',
        'pico',
        (f) => f.assimAbd,
        (v) => v <= 15,
        'Suba os dois braços na mesma altura',
        15,
        { un: '°', vista: 'frente', semSub: ['unilateral', 'alternado'] },
      ),
    ],
  },
  abrir: {
    nome: 'Crucifixo e crossover',
    ambas: true,
    vista: 'frente',
    dica: 'Celular de frente ou de cima, a uns 2 metros, braços inteiros na tela',
    sinal: 'punhos',
    dir: 0,
    amp: 60,
    escala: 100,
    pontos: [11, 12, 13, 14, 15, 16],
    rastro: 'punho',
    regras: [
      cmvRegra(
        'cotovelo',
        'Cotovelos fixos',
        'rep',
        (fr) => cmvFaixa(fr, 'cotovelo'),
        (v) => v <= 30,
        'Cotovelos fixos, levemente dobrados',
        30,
        { un: '°' },
      ),
      cmvRegra(
        'simetria',
        'Os dois braços',
        'pico',
        (f) => f.assimCotovelo,
        (v) => v <= 20,
        'Os dois braços por igual',
        20,
        { un: '°' },
      ),
      cmvRegra(
        'volta',
        'Tempo de volta',
        'rep',
        (fr, c) => c.tFim - c.tPico,
        (v) => v >= 0.8,
        'Volte devagar, sentindo o peito',
        15,
        { un: 's' },
      ),
    ],
  },
  joelhoMaq: {
    nome: 'Máquina de pernas',
    vista: 'lado',
    dica: 'Celular de lado, a uns 2 metros, pernas inteiras na tela',
    sinal: 'joelho',
    dir: 0,
    amp: 35,
    pontos: [23, 25, 27],
    rastro: null,
    regras: [
      cmvRegra(
        'amp',
        'Amplitude do joelho',
        'rep',
        (fr) => cmvFaixa(fr, 'joelho'),
        (v) => v >= 70,
        'Faça o movimento completo',
        30,
        { un: '°' },
      ),
      cmvRegra(
        'estende',
        'Perna estendida',
        'rep',
        (fr) => cmvMax(fr, 'joelho'),
        (v) => v >= 160,
        'Estenda as pernas por completo',
        20,
        { un: '°', soSub: 'extensora' },
      ),
      cmvRegra(
        'valgo',
        'Joelhos x pés',
        'pico',
        (f) => f.valgo,
        (v) => v >= 0.85,
        'Joelhos na linha dos pés',
        20,
        { un: 'x', vista: 'frente', soSub: 'press' },
      ),
      cmvRegra(
        'volta',
        'Tempo de volta',
        'rep',
        (fr, c) => c.tFim - c.tPico,
        (v) => v >= 0.8,
        'Volte devagar, sem soltar o peso',
        15,
        { un: 's' },
      ),
    ],
  },
  encolhimento: {
    nome: 'Encolhimento',
    vista: 'frente',
    dica: 'Celular de frente, a uns 2 metros, cabeça e ombros bem visíveis',
    sinal: 'ombroSobe',
    dir: 1,
    amp: 5,
    pontos: [0, 7, 8, 11, 12],
    rastro: null,
    regras: [
      cmvRegra(
        'alto',
        'Ombro em cima',
        'pico',
        (f) => f.ombroSobe,
        (v) => v >= 7,
        'Suba mais os ombros, em direção às orelhas',
        30,
        { un: '%' },
      ),
      cmvRegra(
        'pausa',
        'Pausa em cima',
        'rep',
        (fr, c) => c.tPausa,
        (v) => v >= 0.3,
        'Segure um instante lá em cima',
        25,
        { un: 's' },
      ),
      cmvRegra(
        'cotovelo',
        'Braço reto',
        'rep',
        (fr) => cmvMin(fr, 'cotovelo'),
        (v) => v >= 150,
        'Braços retos: quem sobe é o ombro',
        20,
        { un: '°' },
      ),
    ],
  },
  abdominal: {
    nome: 'Abdominal',
    vista: 'lado',
    dica: 'Celular de lado, no chão, a uns 2 metros',
    sinal: 'quadril',
    dir: 0,
    amp: 20,
    pontos: [11, 23, 25],
    rastro: null,
    regras: [
      cmvRegra(
        'pescoco',
        'Pescoço',
        'pico',
        (f) => f.pescoco,
        (v) => v >= 120,
        'Não puxe o pescoço: olhe para o teto',
        20,
        { un: '°', vista: 'lado' },
      ),
      cmvRegra(
        'tempo',
        'Ritmo',
        'rep',
        (fr, c) => c.tFim - c.t0,
        (v) => v >= 1.2,
        'Mais devagar, sem embalo',
        20,
        { un: 's' },
      ),
      cmvRegra(
        'amp',
        'Amplitude',
        'rep',
        (fr, c) => cmvFaixa(fr, 'quadril'),
        (v, c) => !c.ampRef || v >= c.ampRef * 0.75,
        'Mantenha a amplitude',
        20,
        { un: '°' },
      ),
    ],
  },
  panturrilha: {
    nome: 'Panturrilha',
    vista: 'lado',
    dica: 'Celular de lado, no chão, pés e pernas na tela',
    sinal: 'tornSobe',
    dir: 1,
    amp: 2.5,
    pontos: [25, 26, 27, 28],
    rastro: null,
    regras: [
      cmvRegra(
        'alto',
        'Altura do calcanhar',
        'pico',
        (f) => f.tornSobe,
        (v) => v >= 4,
        'Suba mais na ponta dos pés',
        30,
        { un: '%' },
      ),
      cmvRegra(
        'pausa',
        'Pausa em cima',
        'rep',
        (fr, c) => c.tPausa,
        (v) => v >= 0.3,
        'Segure um instante lá em cima',
        20,
        { un: 's' },
      ),
      cmvRegra(
        'desce',
        'Tempo de descida',
        'rep',
        (fr, c) => c.tFim - c.tPico,
        (v) => v >= 0.6,
        'Desça devagar, alongando',
        15,
        { un: 's' },
      ),
    ],
  },
  salto: {
    nome: 'Salto',
    vista: 'frente',
    dica: 'Celular de frente, a uns 3 metros, com espaço acima da cabeça',
    sinal: 'subida',
    dir: 1,
    amp: 8,
    pontos: [23, 24, 25, 26, 27, 28],
    rastro: 'quadril',
    regras: [
      cmvRegra(
        'macio',
        'Joelho na aterrissagem',
        'rep',
        (fr, c) => cmvMin(fr.slice(c.iPico), 'joelhoMin'),
        (v) => v <= 150,
        'Aterrisse dobrando os joelhos',
        30,
        { un: '°' },
      ),
      cmvRegra(
        'valgo',
        'Joelhos x pés na queda',
        'rep',
        (fr, c) => cmvMin(fr.slice(c.iPico), 'valgo'),
        (v) => v >= 0.85,
        'Joelhos para fora ao aterrissar',
        35,
        { un: 'x', vista: 'frente' },
      ),
      cmvRegra(
        'peso',
        'Peso nos dois pés',
        'rep',
        (fr, c) => Math.max(...fr.slice(c.iPico).map((f) => Math.abs(f.deslocQuadril || 0))),
        (v) => v <= 0.3,
        'Aterrisse com o peso nas duas pernas',
        15,
        { un: 'x', vista: 'frente', soSub: 'duplo' },
      ),
    ],
  },
  prancha: {
    nome: 'Prancha',
    vista: 'lado',
    dica: 'Celular de lado, no chão, a uns 2 metros',
    segurar: true,
    pontos: [11, 23, 27],
    rastro: null,
    regras: [
      cmvRegra(
        'linha',
        'Corpo alinhado',
        'sempre',
        (f) => f.quadrilFora * 100,
        (v) => Math.abs(v) <= 10,
        (c, v) => (v < 0 ? 'Quadril caiu: contraia abdômen e glúteos' : 'Abaixe o quadril: corpo reto'),
        40,
        { un: '%', vista: 'lado' },
      ),
      cmvRegra(
        'pescoco',
        'Cabeça',
        'sempre',
        (f) => f.pescoco,
        (v) => v >= 145,
        'Cabeça alinhada com o corpo',
        15,
        { un: '°', vista: 'lado' },
      ),
      cmvRegra(
        'linhaL',
        'Quadril alinhado',
        'sempre',
        (f) => f.quadrilFora * 100,
        (v) => Math.abs(v) <= 10,
        (c, v) => (v < 0 ? 'Quadril caiu: suba o quadril' : 'Abaixe um pouco o quadril'),
        40,
        { un: '%', soSub: 'lateral', vista: 'frente' },
      ),
    ],
  },
  cadeirinha: {
    nome: 'Agachamento isométrico',
    vista: 'lado',
    dica: 'Celular de lado, a uns 2 metros, corpo inteiro na tela',
    segurar: true,
    pontos: [11, 23, 25, 27],
    rastro: null,
    regras: [
      cmvRegra(
        'joelho',
        'Joelho',
        'sempre',
        (f) => f.joelho,
        (v) => v >= 75 && v <= 110,
        (c, v) => (v > 110 ? 'Desça mais, joelho perto de 90°' : 'Suba um pouco, joelho perto de 90°'),
        40,
        { un: '°' },
      ),
      cmvRegra(
        'tronco',
        'Tronco',
        'sempre',
        (f) => Math.abs(f.tronco),
        (v) => v <= 15,
        'Costas retas, apoiadas',
        20,
        { un: '°', vista: 'lado' },
      ),
    ],
  },
  segurar: {
    nome: 'Alongamento e mobilidade',
    vista: 'qualquer',
    dica: 'Celular a uns 2 metros, corpo inteiro na tela',
    segurar: true,
    livre: true,
    pontos: [11, 12, 23, 24],
    rastro: null,
    regras: [
      cmvRegra(
        'antigiro',
        'Tronco sem girar',
        'pico',
        (f, c) =>
          f.giroTronco != null && c.base.giroTronco != null ? Math.abs(f.giroTronco - c.base.giroTronco) : null,
        (v) => v <= 10,
        'Segure firme: não deixe o tronco girar',
        40,
        { un: '°', soSub: 'antiRot' },
      ),
      cmvRegra(
        'antilado',
        'Tronco reto',
        'pico',
        (f, c) => Math.abs(f.troncoLado - c.base.troncoLado),
        (v) => v <= 8,
        'Tronco reto, sem tombar para o lado',
        30,
        { un: '°', soSub: 'antiRot' },
      ),
    ],
  },
  rotacao: {
    nome: 'Rotação de tronco',
    vista: 'frente',
    dica: 'Celular de frente, a uns 2 a 3 metros, de preferência com o corpo inteiro na tela',
    sinal: 'giroRel',
    dir: 1,
    amp: 15,
    minRep: 0.35,
    ladoRep: (f) => f.giroLado,
    pontos: [11, 12, 23, 24],
    regras: [
      cmvRegra(
        'amp',
        'Rotação',
        'pico',
        (f) => f.giroRel,
        (v) => v >= 25,
        'Gire mais o tronco, com controle',
        20,
        { un: '°' },
      ),
      cmvRegra(
        'pelve',
        'Quadril firme',
        'rep',
        (fr) => cmvFaixa(fr, 'giroQuadril'),
        (v) => v <= 20,
        'Quadril firme: o giro vem do tronco',
        25,
        { un: '°' },
      ),
      cmvRegra(
        'lateral',
        'Tronco firme',
        'rep',
        (fr) => cmvFaixa(fr, 'troncoLado'),
        (v) => v <= 12,
        'Abdômen firme, sem tombar para o lado',
        15,
        { un: '°' },
      ),
      cmvRegra(
        'pes',
        'Pés firmes',
        'rep',
        (fr, c) =>
          (Math.max(cmvFaixa(fr, 'xTornE') || 0, cmvFaixa(fr, 'xTornD') || 0) / (fr[c.iPico].pernaLen || 1)) * 100,
        (v) => v <= 6,
        'Pés firmes no chão',
        10,
        { un: '%' },
      ),
      cmvRegra(
        'lados',
        'Os dois lados',
        'rep',
        (fr, c) => (c.ampRef ? (Math.abs(c.amp - c.ampRef) / c.ampRef) * 100 : null),
        (v) => v <= 30,
        'Gire o mesmo tanto para os dois lados',
        15,
        { un: '%' },
      ),
      cmvRegra(
        'volta',
        'Tempo de volta',
        'rep',
        (fr, c) => c.tFim - c.tPico,
        (v) => v >= 0.5,
        'Volte controlando o giro',
        10,
        { un: 's' },
      ),
    ],
  },
  geral: {
    nome: 'Padrão geral',
    vista: 'qualquer',
    dica: 'Celular a uns 2 metros, corpo inteiro na tela',
    sinal: 'auto',
    dir: 0,
    amp: 25,
    pontos: [11, 12, 23, 24],
    rastro: null,
    regras: [
      cmvRegra(
        'amp',
        'Amplitude igual',
        'rep',
        (fr, c) => cmvFaixa(fr, c.sinal),
        (v, c) => !c.ampRef || v >= c.ampRef * 0.8,
        'Mantenha a mesma amplitude',
        30,
        { un: '°' },
      ),
      cmvRegra(
        'tempo',
        'Ritmo',
        'rep',
        (fr, c) => c.tFim - c.t0,
        (v) => v >= 1,
        'Mais controle no movimento',
        20,
        { un: 's', semSub: 'rapido' },
      ),
      cmvRegra(
        'tronco',
        'Tronco firme',
        'rep',
        (fr, c) => (/quadril/.test(c.sinal) ? 0 : cmvFaixa(fr, 'tronco')),
        (v) => v <= 15,
        'Tronco firme, sem embalo',
        20,
        { un: '°' },
      ),
      cmvRegra(
        'simetria',
        'Os dois lados',
        'rep',
        (fr, c) => {
          const par = c.sinal.endsWith('E')
            ? c.sinal.slice(0, -1) + 'D'
            : c.sinal.endsWith('D')
              ? c.sinal.slice(0, -1) + 'E'
              : null;
          if (!par) return 0;
          const a = cmvFaixa(fr, c.sinal) || 0,
            b = cmvFaixa(fr, par) || 0;
          return b < a * 0.5 ? 0 : (Math.abs(a - b) / Math.max(a, b)) * 100;
        },
        (v) => v <= 25,
        'Mesma amplitude dos dois lados',
        15,
        { un: '%', vista: 'frente' },
      ),
    ],
  },
};
// olímpicos: modo geral com a extensão tripla
CMV_PADROES.olimpico = {
  ...CMV_PADROES.geral,
  nome: 'Levantamento olímpico',
  vista: 'lado',
  dica: 'Celular de lado, a uns 3 metros, corpo e barra inteiros na tela',
  sinal: 'quadril',
  dir: -1,
  amp: 30,
  rastro: 'punho',
  regras: [
    cmvRegra(
      'tripla',
      'Extensão completa',
      'rep',
      (fr) => Math.max(...fr.map((f) => Math.min(f.quadril || 0, f.joelho || 0))),
      (v) => v >= 165,
      'Estenda quadril e joelhos por completo antes de puxar',
      35,
      { un: '°' },
    ),
    cmvRegra(
      'perto',
      'Barra perto do corpo',
      'rep',
      (fr) => cmvMax(fr, 'punhoPe') * 100,
      (v) => v <= 22,
      'Barra perto do corpo na subida',
      25,
      { un: '%', vista: 'lado' },
    ),
  ],
};

/* qual padrão cada exercício usa (pelo nome, grupo e categoria) */
const cmvTira = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
function cmvPadrao(ex) {
  const n = cmvTira(ex && ex.nome),
    g = cmvTira(ex && ex.grupo),
    cat = cmvTira(ex && ex.categoria);
  const tem = (re) => re.test(n);
  const P = (id, sub = null, alta = false) => ({
    id,
    sub,
    alta,
    padrao: CMV_PADROES[id],
    emPe: cmvEmPe(id, ex && ex.nome),
  });
  const mob = /alongamento|liberacao|mobilidade|aquecimento/.test(g + ' ' + cat);
  const rapido = mob || /cardio|pliometria|funcional|educativo/.test(cat + ' ' + g) ? 'rapido' : null;
  // aquecimento e mobilidade com movimento (círculos, balanços, avanço, salto) contam repetição; o resto segura a posição
  const dinamico = tem(
    /circulo|balanco|groiner|inchworm|toque nos|cotovelos para tras|joelhos? (ao peito|cruzado)|abraco|cruzamento|gafanhoto|superman|salto|agacha|avanco|afundo|abdominal|elevacao|extensao|inclinacao|rotacao|encolhimento|abducao|aducao/,
  );
  // sem repetição para contar: segura a posição (tempo na tela)
  if (
    (mob && !dinamico) ||
    tem(/alongamento|liberacao|mobilidade|respira|sapinho|frog|livro aberto|vacuo|posicao da crianca/)
  )
    return P('segurar');
  if (tem(/prancha|plank|hollow/) && !tem(/flexao|remada|punch|trocando|aranha|butt|body-up/))
    return P('prancha', tem(/lateral|copenhague/) ? 'lateral' : null);
  if (tem(/cadeirinha|wall sit/) || (tem(/isometric/) && tem(/agach/))) return P('cadeirinha');
  if (
    tem(
      /isometric|isometria|estabilidade|estabilizacao|equilibrio|carry|fazendeiro|caminhada com|yoke|rickshaw|segurar/,
    ) &&
    !tem(/monster|elastico/)
  )
    return P('segurar');
  if (
    cat === 'cardio' ||
    tem(/esteira|eliptico|ergometr|bicicleta ergo|remo ergo|ciclismo|patinacao|skierg|stairmaster|step mill/)
  )
    return P('geral', 'rapido');
  // exercícios de rotação: o giro do tronco em relação ao quadril é o que conta e o que se confere
  if (tem(/pallof|anti ?rotacao|antirrotacao/)) return P('segurar', 'antiRot');
  if (tem(/afundo|avanco|passada|lunge|bulgaro/) && tem(/rotacao|giro|twist/) && !tem(/passada lateral/))
    return P('unilateral', 'rotacao');
  if (
    tem(
      /lenhador|wood ?chop|rotacao russa|russian twist|giro (do|de) tronco|rotacao (do|de) tronco|rotacao (com|no|na) (cabo|polia|landmine|medicine|bola|elastico|anilha)|landmine (rotacao|twist|giro)|arremesso rotacional|rotacao com/,
    ) &&
    !tem(/rotacao (externa|interna)/)
  )
    return P('rotacao');
  // movimentos sem articulação grande para medir: modo geral (antebraço, punho, ombro girando)
  if (
    tem(
      /rosca de punho|rolo de punho|pronacao|supinacao|pinca|pegada de anilha|rotacao (externa|interna)|car drivers|halo|pirate|lenhador|wood chop|pallof|anti rotacao|rotacao|windmill|turkish|oito com|spell caster|arremesso|passe de peito|marreta|golpes|empurrao|pullover|passada lateral|monster|carioca|devolucao|receber/,
    )
  )
    return P('geral', rapido);
  if (tem(/(split|com afundo).*(clean|jerk|snatch)|(clean|jerk|arranco|snatch).*(afundo|split)/)) return P('olimpico');
  if (
    tem(/afundo|avanco|passada|lunge|bulgaro|tesoura/) &&
    !tem(/passada lateral|rotacao|desenvolvimento|aceleracao|remada|abdominal/)
  )
    return P('unilateral', tem(/alternad|salto|saltad|tesoura|caminhando/) ? 'alternado' : null);
  if (tem(/encolhimento|shrug|elevacao escapular/) && !tem(/pernas|barra fixa/)) return P('encolhimento');
  if (tem(/dead hang|pendurado na barra|suspensao na barra/)) return P('segurar');
  if (tem(/clean deadlift|clean pull|snatch pull|terra de arranco|puxada de arranco/)) return P('dobradica', 'terra');
  if (tem(/agachamento frontal|front squat/)) return P('agachamento');
  if (tem(/jm press|tate press/)) return P('cotovelo');
  if (tem(/clean|snatch|arranco|jerk|hang |tripla extensao/) && !tem(/thruster/)) return P('olimpico');
  // flexão nórdica e mesa flexora em pé: o joelho é que trabalha
  if (tem(/nordic|nordica|leg curl|hamstring curl/)) return P('joelhoMaq', 'flexora');
  if (
    tem(/triceps|rosca|biceps|curl|frances|testa|zottman|scott|extensao de cotovelo/) &&
    !tem(
      /supino|flexao de braco|flexao fechada|mergulho|paralelas|curl ?up|reverse crunch|testa apoiada|elevacao posterior/,
    )
  )
    return P(
      'cotovelo',
      tem(/alternad/) ? 'alternado' : tem(/unilateral|concentrad|um halter|cruzada/) ? 'unilateral' : null,
    );
  if (
    tem(/salto|jump|pulo|saltit|burpee|polichinelo|skipping|drop jump|depth|bound|box skip|saltada|impulsao/) &&
    !tem(/drop.?set|flexao de braco|flexao com/)
  )
    return P('salto', tem(/unilateral|unipodal|alternad|uma perna/) ? 'uni' : 'duplo');
  if (
    tem(/flexao|push ?up|supino|paralelas|mergulho|dip\b|svend|chest press|bench press|floor press|body-up/) &&
    !tem(/flexao de quadril|flexao de perna|flexao de joelho|flexao lateral|flexao de pescoco|flexao plantar/)
  )
    return P('empurrar', tem(/flexao|push ?up|body-up/) ? 'flexao' : null);
  if (tem(/panturrilha|gemeos|calf|soleo/) || g === 'panturrilha') return P('panturrilha');
  if (tem(/elevacao pelvica|ponte|hip thrust|glute bridge|elevacao de quadril|bottoms up/)) return P('ponte');
  if (
    tem(
      /stiff|stif |romeno|good morning|bom dia|terra|deadlift|swing|pull through|rack pull|extensao de quadril em pe|rdl|atlas|keg/,
    )
  )
    return P(
      'dobradica',
      tem(/swing/) ? 'swing' : tem(/stiff|stif |romeno|good morning|bom dia|rdl|pull through/) ? 'stiff' : 'terra',
    );
  if (
    tem(
      /extensora|flexora|leg press|leg horizontal|sissy|hack na maquina|hack com pes|agachamento deitado|flexao de perna|flexao de joelho|glute ham/,
    )
  )
    return P(
      'joelhoMaq',
      tem(/extensora/) ? 'extensora' : tem(/leg press|leg horizontal|hack|deitado/) ? 'press' : 'flexora',
    );
  if (
    tem(
      /afundo|avanco|passada|bulgaro|lunge|recuo|subida no (banco|step|caixote)|subida no step|step ?(up|down)|pistol|unilateral no caixote|agachamento unilateral|split squat|base unilateral com/,
    ) &&
    !tem(/desenvolvimento|remada|clean|jerk|arranco|snatch/)
  )
    return P('unilateral');
  if (tem(/agach|achamento|squat|thruster|goblet|wall ball|sentar e levantar/))
    return P('agachamento', tem(/desenvolvimento|thruster/) ? 'combo' : null);
  if (
    tem(
      /abducao|aducao|abdutora|adutora|coice|conchinha|flexao de quadril|extensao de quadril|fire hydrant|extensao lombar|superman|bird dog|paraquedas/,
    )
  )
    return P('geral', rapido);
  if (
    tem(
      /abdominal|abdomina |crunch|canivete|sit ?up|elevacao (alternada )?de (pernas|joelhos)|encolhimento de pernas|infra|supra|v-up|russian|rotacao russa|roda abdominal|toes to bar|dead ?bug|cocoons|otis|fallout|flexao lateral/,
    )
  )
    return P('abdominal');
  if (tem(/remada alta/)) return P('remada');
  if (
    tem(
      /crucifixo inverso|crucifixo invertido|voador inverso|face pull|abertura com elastico|pull apart|elevacao lateral|elevacao frontal|elevacao posterior|iron cross|escaption/,
    ) &&
    !tem(/perna/)
  )
    return P(
      'elevacao',
      tem(/alternad/) ? 'alternado' : tem(/unilateral|um halter|uma mao|combinada/) ? 'unilateral' : null,
      tem(/acima da cabeca/),
    );
  if (tem(/crucifixo|crossover|peck ?deck|voador|fly/)) return P('abrir');
  if (tem(/bracos estendidos|braco estendido|straight arm|elevacao escapular/)) return P('geral');
  if (tem(/remada na barra|remada invertida/)) return P('remada');
  if (tem(/puxada|barra fixa|pull ?up|chin ?up|pulldown|pulldow|graviton|muscle.?up|subida na corda/))
    return P('puxada');
  if (tem(/remada|\brow\b|serrote|cavalinho/)) return P('remada');
  if (
    tem(
      /desenvolvimento|push press|militar|arnold|landmine|handstand|parada de mao|press$|^press |bradford|log lift|circus/,
    )
  )
    return P(
      'desenvolvimento',
      tem(/push press|jammer|explosiv|jerk/)
        ? 'explosivo'
        : tem(/alternad|gangorra/)
          ? 'alternado'
          : tem(/unilateral|um halter|uma mao/)
            ? 'unilateral'
            : null,
    );
  return P('geral', rapido);
}

/* analisador ao vivo: recebe um quadro por vez e devolve o estado */
function cmvAnalisador(id, sub, opc = {}) {
  const pd = CMV_PADROES[id] || CMV_PADROES.geral;
  const FASES = cmvFasesDe(id);
  // altura da pessoa (m) para passar de pixels a metros: coxa + perna ≈ 49% da altura, tronco ≈ 29% (tabelas de Winter)
  const altura = opc.altura > 1.1 && opc.altura < 2.3 ? opc.altura : null;
  const st = {
    id,
    sub,
    pd,
    reps: [],
    fase: 'repouso',
    base: null,
    r: null,
    dir: pd.dir || 0,
    sinal: pd.sinal === 'auto' ? null : ((sub === 'alternado' || sub === 'unilateral') && pd.sinalAlt) || pd.sinal,
    fr: [],
    janela: [],
    s: null,
    aviso: null,
    avisoT: 0,
    bom: 0,
    total: 0,
    tUlt: null,
    tornoBase: null,
    quadrilBase: null,
    vistas: { frente: 0, lado: 0, diagonal: 0 },
    faseAgora: null,
  };
  const mPorPx = () => (altura ? altura / Math.max(st.pernaRef / 0.49, st.troncoRef / 0.288, 1) : null);
  // tempo de cada metade, pausa e velocidade do ponto que mais andou na metade de força
  function numeros(fr, iPico, tPausa) {
    const t1 = fr[iPico].t - fr[0].t,
      t2 = fr[fr.length - 1].t - fr[iPico].t;
    const n = { t1: +t1.toFixed(2), t2: +t2.toFixed(2), pausa: +tPausa.toFixed(2), conc: FASES[2] };
    const k = mPorPx();
    const tr = FASES[2] === 2 ? fr.slice(iPico) : fr.slice(0, iPico + 1);
    if (k && tr.length >= 3 && FASES[3].length) {
      let melhor = null;
      FASES[3].forEach((pt) => {
        const ys = tr.map((f) => f[pt]);
        if (ys.some((y) => y == null || !isFinite(y))) return;
        const desl = Math.abs(ys[ys.length - 1] - ys[0]) * k;
        if (!melhor || desl > melhor.desl) melhor = { pt, desl, ys };
      });
      const dt = tr[tr.length - 1].t - tr[0].t;
      if (melhor && melhor.desl >= 0.05 && dt > 0.1) {
        // pico: maior velocidade em janelas de ~0,15 s
        let pico = 0;
        for (let i = 0, j = 0; i < tr.length; i++) {
          while (j < i && tr[i].t - tr[j].t > 0.15) j++;
          const d = tr[i].t - tr[j].t;
          if (d >= 0.08) pico = Math.max(pico, (Math.abs(melhor.ys[i] - melhor.ys[j]) * k) / d);
        }
        n.cm = Math.round(melhor.desl * 100);
        n.vMed = +(melhor.desl / dt).toFixed(2);
        n.vPico = +Math.max(pico, melhor.desl / dt).toFixed(2);
      }
    }
    return n;
  }
  // regra que precisa de um ângulo de câmera só vale quando a pessoa está nesse ângulo
  const regraValida = (rg, vista) =>
    (!rg.vista || rg.vista === vista) &&
    (!rg.soSub || rg.soSub === sub) &&
    (!rg.semSub || ![].concat(rg.semSub).includes(sub));
  const avTxt = (rg, c, v) => (typeof rg.aviso === 'function' ? rg.aviso(c, v) : rg.aviso);
  function valorSinal(f) {
    if (st.sinal === 'tornSobe') return f.tornSobe;
    if (st.sinal === 'subida') return f.subida;
    if (st.sinal === 'descida') return f.descida;
    if (st.sinal === 'ombroDesce') return f.ombroDesce;
    if (st.sinal === 'ombroSobe') return f.ombroSobe;
    if (st.sinal === 'punhos') return f.punhos * (pd.escala || 1);
    return f[st.sinal];
  }
  function escolherSinal() {
    // modo geral: a articulação que mais mexeu nos últimos 3 segundos
    const cand = [
      'joelhoE',
      'joelhoD',
      'quadrilE',
      'quadrilD',
      'cotoveloE',
      'cotoveloD',
      'abdE',
      'abdD',
      'antebracoE',
      'antebracoD',
    ];
    let best = null,
      br = 0;
    cand.forEach((k) => {
      const r = cmvFaixa(st.janela, k) || 0;
      if (r > br) {
        br = r;
        best = k;
      }
    });
    return br >= pd.amp ? best : null;
  }
  function avaliar() {
    const fr = st.fr;
    let iPico = 0,
      ex = -Infinity;
    fr.forEach((f, i) => {
      const e = st.dir * (f._s - st.r0);
      if (e > ex) {
        ex = e;
        iPico = i;
      }
    });
    const pico = fr[iPico];
    // tempo perto do pico (pausa): quadros a menos de 12% da amplitude do pico
    let tPausa = 0;
    for (let i = 1; i < fr.length; i++) if (st.dir * (fr[i]._s - st.r0) >= ex * 0.88) tPausa += fr[i].t - fr[i - 1].t;
    const cv = { frente: 0, lado: 0, diagonal: 0 };
    fr.forEach((f) => cv[f.vista]++);
    const vistaRep = Object.keys(cv).sort((a, b) => cv[b] - cv[a])[0];
    const ampAnt = st.reps.map((r) => r.amp).filter(Boolean);
    const c = {
      base: st.base,
      sub,
      t0: fr[0].t,
      tPico: pico.t,
      tFim: fr[fr.length - 1].t,
      iPico,
      tPausa,
      sinal: st.sinal,
      ampRef: ampAnt.length ? cmvMed(ampAnt) : null,
      amp: Math.abs(ex),
      r0: st.r0,
      dir: st.dir,
      alta: !!opc.alta,
    };
    const checks = [];
    let nota = 100;
    pd.regras.forEach((rg) => {
      if (!regraValida(rg, vistaRep)) return;
      const v = rg.quando === 'pico' ? rg.medir(pico, c) : rg.medir(fr, c);
      if (v == null || !isFinite(v)) return;
      const ok = !!rg.ok(v, c);
      if (!ok) nota -= rg.peso;
      checks.push({ k: rg.k, nome: rg.nome, v, un: rg.un, ok, peso: rg.peso, aviso: ok ? null : avTxt(rg, c, v) });
    });
    const falhas = checks.filter((x) => !x.ok).sort((a, b) => b.peso - a.peso);
    const num = numeros(fr, iPico, tPausa);
    const vRef = st.reps.map((r) => r.num && r.num.vMed).filter(Boolean);
    if (num.vMed && vRef.length) num.perda = Math.round(((Math.max(...vRef) - num.vMed) / Math.max(...vRef)) * 100);
    const rep = {
      n: st.reps.length + 1,
      num,
      nota: Math.max(0, Math.min(100, Math.round(nota))),
      checks,
      aviso: falhas.length ? falhas[0].aviso : null,
      dur: c.tFim - c.t0,
      amp: Math.abs(ex),
      vista: vistaRep,
      lado: pd.ladoRep && (pd.sinalAlt ? sub === 'alternado' || sub === 'unilateral' : true) ? pd.ladoRep(pico) : null,
    };
    st.reps.push(rep);
    st.aviso = rep.aviso;
    st.avisoT = c.tFim;
    return rep;
  }
  function quadro(f) {
    st.vistas[f.vista] = (st.vistas[f.vista] || 0) + 1;
    // sinais derivados que dependem do início (altura do quadril e do tornozelo em relação a parado)
    if (st.quadrilBase == null) st.quadrilBase = f.quadrilY;
    if (st.tornoBase == null) st.tornoBase = f.tornY;
    st.pernaRef = Math.max((st.pernaRef || 0) * 0.999, f.pernaLen);
    st.troncoRef = Math.max((st.troncoRef || 0) * 0.999, f.troncoLen);
    if (st.ombroBase == null) st.ombroBase = f.ombroY;
    f.subida = ((st.quadrilBase - f.quadrilY) / st.pernaRef) * 100;
    f.descida = -f.subida;
    f.tornSobe = ((st.tornoBase - f.tornY) / st.pernaRef) * 100;
    f.ombroDesce = ((f.ombroY - st.ombroBase) / st.troncoRef) * 100;
    if (st.orelhaBase == null) st.orelhaBase = f.orelhaOmbro;
    f.ombroSobe = (st.orelhaBase - f.orelhaOmbro) * 100;
    if (f.giroTronco != null) {
      if (st.giroBase == null) st.giroBase = f.giroTronco;
      f.giroRel = Math.abs(f.giroTronco - st.giroBase);
      f.giroLado = f.giroTronco - st.giroBase >= 0 ? 'D' : 'E';
    }
    const dt = st.tUlt == null ? 0 : Math.min(0.2, Math.max(0, f.t - st.tUlt));
    st.tUlt = f.t;
    if (pd.segurar) {
      if (!st.base) st.base = f;
      st.total += dt;
      let pior = null,
        nota = 100;
      const checks = [];
      pd.regras.forEach((rg) => {
        if (!regraValida(rg, f.vista)) return;
        const v = rg.medir(f, { base: st.base || f, sub });
        if (v == null || !isFinite(v)) return;
        const ok = !!rg.ok(v, {});
        if (!ok) {
          nota -= rg.peso;
          if (!pior || rg.peso > pior.peso) pior = { ...rg, v };
        }
        checks.push({ k: rg.k, nome: rg.nome, v, un: rg.un, ok, peso: rg.peso });
      });
      if (!pior) st.bom += dt;
      // aviso só depois de meio segundo fora da posição
      st.ruim = pior ? (st.ruim || 0) + dt : 0;
      st.aviso = pior && st.ruim > 0.5 ? avTxt(pior, {}, pior.v) : null;
      if (st.aviso) (st.avisosSeg = st.avisosSeg || {})[st.aviso] = (st.avisosSeg[st.aviso] || 0) + dt;
      st.checks = checks;
      st.notaAgora = Math.max(0, nota);
      st.ang = pd.regras[0] ? checks[0] && checks[0].v : null;
      return { evento: null };
    }
    if (!st.base) st.base = f;
    if (!st.sinal) {
      st.janela.push(f);
      while (st.janela.length && f.t - st.janela[0].t > 3) st.janela.shift();
      st.sinal = escolherSinal();
      if (!st.sinal) return { evento: null };
      st.r = null;
    }
    const bruto = valorSinal(f);
    if (bruto == null || !isFinite(bruto)) return { evento: null };
    const sAnt = st.s;
    st.s = st.s == null ? bruto : st.s * 0.55 + bruto * 0.45;
    f._s = st.s;
    if (pd.mostra && f.vista === 'lado' && f[pd.mostra] != null) {
      st.ang = f[pd.mostra];
      st.angK = pd.mostra;
    } else {
      st.ang = st.s;
      st.angK = st.sinal;
    }
    // velocidade do sinal (por segundo): parado = menos da metade da amplitude mínima por segundo
    const vel = sAnt == null || !dt ? 0 : Math.abs(st.s - sAnt) / dt;
    st.vel = st.vel == null ? vel : st.vel * 0.6 + vel * 0.4;
    if (st.r == null) st.r = st.s;
    const e0 = st.s - st.r;
    if (st.fase === 'repouso') {
      // descobre o sentido do movimento quando o padrão não diz
      if (!st.dir && Math.abs(e0) > pd.amp * 0.45) st.dir = Math.sign(e0);
      const e = st.dir ? st.dir * e0 : 0;
      st.faseAgora = null;
      if (st.dir && e > pd.amp * 0.3) {
        st.faseAgora = 0;
        st.fase = 'rep';
        st.r0 = st.r;
        st.fr = [f];
        return { evento: 'inicio' };
      }
      // a referência (posição de partida) só anda quando a pessoa está parada; em movimento ela fica fixa
      if (st.vel < pd.amp * 0.5) {
        st.r = st.r * 0.8 + st.s * 0.2;
        if (Math.abs(e0) < pd.amp * 0.15) {
          st.base = f;
          st.quadrilBase = st.quadrilBase * 0.9 + f.quadrilY * 0.1;
          st.tornoBase = st.tornoBase * 0.9 + f.tornY * 0.1;
          st.ombroBase = st.ombroBase * 0.9 + f.ombroY * 0.1;
          st.orelhaBase = st.orelhaBase * 0.9 + f.orelhaOmbro * 0.1;
          if (f.giroTronco != null && st.giroBase != null) st.giroBase = st.giroBase * 0.9 + f.giroTronco * 0.1;
        }
      }
      return { evento: null };
    }
    st.fr.push(f);
    const e = st.dir * (st.s - st.r0);
    const pico = Math.max(...st.fr.map((x) => st.dir * (x._s - st.r0)));
    // fase ao vivo: 0 = primeira metade, 1 = parado no ponto mais longe, 2 = voltando
    st.faseAgora =
      e >= pico * 0.92 && st.vel < pd.amp * 0.6 && st.fr.length > 3 ? 1 : e >= pico - pd.amp * 0.05 ? 0 : 2;
    const dur = f.t - st.fr[0].t;
    // volta perto de onde começou (no alternado, a menos de 1/4 do fundo: quem troca de perna emenda uma na outra)
    if (e < (sub === 'alternado' ? Math.max(pd.amp * 0.2, pico * 0.25) : pd.amp * 0.2) && dur > (pd.minRep || 0.3)) {
      st.fase = 'repouso';
      st.r = st.r0 * 0.5 + st.s * 0.5;
      if (pico >= pd.amp) return { evento: 'rep', rep: avaliar() };
      return { evento: 'meia', frac: pico / pd.amp };
    }
    if (dur > 12) {
      // ficou muito tempo longe de onde começou: recomeça a referência
      st.fase = 'repouso';
      st.r = st.s;
      if (!pd.dir) st.dir = 0;
    }
    return { evento: null };
  }
  function resumo() {
    const n = st.reps.length;
    const notas = st.reps.map((r) => r.nota);
    const media = n
      ? Math.round(notas.reduce((a, b) => a + b, 0) / n)
      : pd.segurar && st.total
        ? Math.round((st.bom / st.total) * 100)
        : null;
    const cont = {};
    st.reps.forEach((r) => r.checks.filter((x) => !x.ok).forEach((x) => (cont[x.aviso] = (cont[x.aviso] || 0) + 1)));
    // na repetição conta quantas vezes cada aviso apareceu; no exercício de segurar, quantos segundos
    const avisos = Object.entries(pd.segurar ? st.avisosSeg || {} : cont)
      .filter(([, q]) => !pd.segurar || q >= 1)
      .sort((a, b) => b[1] - a[1])
      .map(([t, q]) => ({ t, q: pd.segurar ? Math.round(q) : q, seg: !!pd.segurar }));
    const vista = Object.entries(st.vistas).sort((a, b) => b[1] - a[1])[0];
    return {
      reps: n,
      notas,
      media,
      avisos,
      segundos: Math.round(st.total * 10) / 10,
      bom: Math.round(st.bom * 10) / 10,
      vista: vista ? vista[0] : null,
      vel: (() => {
        const v = st.reps.map((r) => r.num && r.num.vMed).filter(Boolean);
        if (!v.length) return null;
        const melhor = Math.max(...v);
        return {
          reps: st.reps.map((r) => (r.num && r.num.vMed) || null),
          melhor,
          perda: Math.round(((melhor - v[v.length - 1]) / melhor) * 100),
        };
      })(),
      tempos: st.reps.map((r) => r.num && [r.num.t1, r.num.t2, r.num.pausa]),
      fases: FASES.slice(0, 3),
      porLado: st.reps.some((r) => r.lado)
        ? { E: st.reps.filter((r) => r.lado === 'E').length, D: st.reps.filter((r) => r.lado === 'D').length }
        : null,
    };
  }
  // a pessoa saiu da posição e voltou (ou mudou de lugar): a posição parada de antes não vale mais
  function reinicia() {
    Object.assign(st, {
      fase: 'repouso',
      r: null,
      s: null,
      vel: null,
      fr: [],
      janela: [],
      tUlt: null,
      faseAgora: null,
      quadrilBase: null,
      tornoBase: null,
      ombroBase: null,
      orelhaBase: null,
      giroBase: null,
      pernaRef: null,
      troncoRef: null,
    });
    if (!pd.segurar) st.base = null;
    if (pd.sinal === 'auto') st.sinal = null;
    if (!pd.dir) st.dir = 0;
  }
  return { st, quadro, resumo, reinicia };
}
/* camera:puro:fim */

const CMV_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="9.5" r="1.4"/><path d="M12 11v4l-2 3M12 15l2 3M9.5 12.5h5"/></svg>';
const CMV_MODELO_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
// modelo completo: acompanha melhor o corpo (perna de trás, quadril dobrado, braço cruzando o tronco);
// usado quando o celular roda a análise na placa de vídeo e dá conta de manter o ritmo
const CMV_MODELO_FULL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';
const cmvLeve = () => {
  try {
    return localStorage.getItem('nx-cmv-leve') === '1';
  } catch {
    return false;
  }
};

/* baixa o modelo uma vez e guarda no aparelho */
async function cmvModelo(url, prog) {
  let cache = null;
  try {
    cache = await caches.open('nx-modelos-v1');
    const r = await cache.match(url);
    if (r) return new Uint8Array(await r.arrayBuffer());
  } catch {}
  const r = await fetch(url);
  if (!r.ok) throw new Error('modelo ' + r.status);
  const total = +r.headers.get('content-length') || (url === CMV_MODELO_FULL ? 9.4e6 : 5.8e6);
  const leitor = r.body.getReader();
  const partes = [];
  let n = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    partes.push(value);
    n += value.length;
    if (prog) prog(Math.min(1, n / total));
  }
  const buf = new Uint8Array(n);
  let o = 0;
  partes.forEach((pt) => {
    buf.set(pt, o);
    o += pt.length;
  });
  try {
    if (cache) await cache.put(url, new Response(buf, { headers: { 'content-type': 'application/octet-stream' } }));
  } catch {}
  return buf;
}
const cmvOpcoes = (modelo, delegate) => ({
  baseOptions: { modelAssetBuffer: modelo, delegate },
  runningMode: 'VIDEO',
  numPoses: 1,
  minPoseDetectionConfidence: 0.5,
  minPosePresenceConfidence: 0.5,
  minTrackingConfidence: 0.5,
});
let _cmvMotor = null;
// devolve { lm: PoseLandmarker, leve: bool }. Placa de vídeo com o modelo completo; sem placa, modelo leve no processador
async function cmvMotor(prog) {
  if (_cmvMotor) return _cmvMotor;
  _cmvMotor = (async () => {
    const mp = await import('/app/vendor/mediapipe/vision_bundle.mjs');
    const files = await mp.FilesetResolver.forVisionTasks('/app/vendor/mediapipe/wasm');
    if (!cmvLeve()) {
      try {
        const lm = await mp.PoseLandmarker.createFromOptions(
          files,
          cmvOpcoes(await cmvModelo(CMV_MODELO_FULL, prog), 'GPU'),
        );
        return { lm, leve: false, mp, files };
      } catch {}
    }
    const leve = await cmvModelo(CMV_MODELO_URL, prog);
    let lm;
    try {
      lm = await mp.PoseLandmarker.createFromOptions(files, cmvOpcoes(leve, 'GPU'));
    } catch {
      lm = await mp.PoseLandmarker.createFromOptions(files, cmvOpcoes(leve, 'CPU'));
    }
    return { lm, leve: true, mp, files };
  })();
  _cmvMotor.catch(() => (_cmvMotor = null));
  return _cmvMotor;
}
// celular que não deu conta do modelo completo: troca pelo leve (e lembra para as próximas vezes)
async function cmvMotorLeve() {
  try {
    localStorage.setItem('nx-cmv-leve', '1');
  } catch {}
  const m = await _cmvMotor;
  const buf = await cmvModelo(CMV_MODELO_URL);
  let lm;
  try {
    lm = await m.mp.PoseLandmarker.createFromOptions(m.files, cmvOpcoes(buf, 'GPU'));
  } catch {
    lm = await m.mp.PoseLandmarker.createFromOptions(m.files, cmvOpcoes(buf, 'CPU'));
  }
  const velho = m.lm;
  _cmvMotor = Promise.resolve({ ...m, lm, leve: true });
  setTimeout(() => {
    try {
      velho.close();
    } catch {}
  }, 500);
  return lm;
}

/* filtro "um euro" (o mesmo que o MediaPipe usa): parado, segura o tremido; rápido, solta e acompanha sem atraso */
function cmvFiltro(minCorte = 1.5, beta = 0.1, dCorte = 3) {
  let x0 = null,
    dx0 = 0,
    t0 = 0;
  const a = (corte, dt) => 1 / (1 + 1 / (2 * Math.PI * corte * dt));
  return (x, t) => {
    if (x0 == null || t <= t0) {
      x0 = x;
      t0 = t;
      return x;
    }
    const dt = Math.min(0.2, t - t0);
    const dx = (x - x0) / dt;
    const ad = a(dCorte, dt);
    dx0 = ad * dx + (1 - ad) * dx0;
    const ax = a(minCorte + beta * Math.abs(dx0), dt);
    x0 = ax * x + (1 - ax) * x0;
    t0 = t;
    return x0;
  };
}

// deixa a análise pronta antes de abrir a câmera (só quando o modelo já está guardado no celular, para não gastar dados)
async function cmvAquecer(baixar) {
  try {
    if (!baixar) {
      const c = await caches.open('nx-modelos-v1');
      if (!(await c.match(cmvLeve() ? CMV_MODELO_URL : CMV_MODELO_FULL)) && !(await c.match(CMV_MODELO_URL))) return;
    }
    const conex = navigator.connection;
    if (conex && conex.saveData) return;
    await cmvMotor();
  } catch {}
}
const cmvFmt = (v, un) => {
  if (v == null || !isFinite(v)) return '–';
  if (un === 's') return v.toFixed(1).replace('.', ',') + ' s';
  if (un === 'x') return v.toFixed(2).replace('.', ',');
  if (un === '%') return Math.round(v) + '%';
  return Math.round(v) + '°';
};
const cmvCorNota = (n) => (n == null ? 'var(--muted)' : n >= 85 ? '#2fbf71' : n >= 65 ? '#f2b33d' : '#e5484d');
const cmvRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const CMV_VISTA_TXT = { lado: 'de lado', frente: 'de frente', qualquer: 'de frente ou de lado' };
const CMV_SINAL_TXT = {
  joelho: 'Joelho',
  joelhoMin: 'Joelho',
  quadril: 'Quadril',
  cotovelo: 'Cotovelo',
  abd: 'Braço',
  punhos: 'Abertura',
  tornSobe: 'Calcanhar',
  subida: 'Altura',
  descida: 'Descida do quadril',
  ombroDesce: 'Descida do tronco',
  joelhoE: 'Joelho esq.',
  joelhoD: 'Joelho dir.',
  quadrilE: 'Quadril esq.',
  quadrilD: 'Quadril dir.',
  cotoveloE: 'Cotovelo esq.',
  cotoveloD: 'Cotovelo dir.',
  abdE: 'Braço esq.',
  abdD: 'Braço dir.',
  giroRel: 'Giro do tronco',
};
const cmvNum = (v, c = 2) => String(v.toFixed(c)).replace('.', ',');
// altura do aluno (m): a da última avaliação física; senão a que ele informou na própria câmera
async function cmvAltura() {
  const uid = S.user && S.user.id;
  if (!uid || S.staff) return null;
  try {
    const c = +localStorage.getItem('nx-altura:' + uid);
    if (c > 110 && c < 230) return c / 100;
  } catch {}
  try {
    const [{ data: av }, { data: mb }] = await Promise.all([
      sb
        .from('nx_avaliacoes')
        .select('altura')
        .eq('aluno_id', uid)
        .not('altura', 'is', null)
        .order('data', { ascending: false })
        .limit(1),
      sb.from('nx_membros').select('altura_cm').eq('user_id', uid).limit(1),
    ]);
    let cm = av && av[0] && +av[0].altura;
    if (cm && cm < 3) cm *= 100; // altura salva em metros
    if (!cm) cm = mb && mb[0] && +mb[0].altura_cm;
    if (cm > 110 && cm < 230) {
      try {
        localStorage.setItem('nx-altura:' + uid, String(cm));
      } catch {}
      return cm / 100;
    }
  } catch {}
  return null;
}
// texto dos números da repetição (tempos, pausa e velocidade)
function cmvNumHTML(num, fases, vMelhor) {
  if (!num) return '';
  const it = (l, v) => `<span><small>${l}</small><b>${v}</b></span>`;
  return `<div class="cmv-num">${it(fases[0], cmvNum(num.t1, 1) + ' s')}${num.pausa >= 0.15 ? it('Pausa', cmvNum(num.pausa, 1) + ' s') : ''}${it(fases[1], cmvNum(num.t2, 1) + ' s')}${
    num.vMed ? it('Velocidade', cmvNum(num.vMed) + ' m/s') + it('Pico', cmvNum(num.vPico) + ' m/s') : ''
  }${num.cm ? it('Percurso', num.cm + ' cm') : ''}${num.perda != null && vMelhor ? it('Queda de velocidade', (num.perda > 0 ? '−' : '') + Math.abs(num.perda) + '%') : ''}</div>`;
}
// articulação que ganha o arco com o ângulo no desenho
const CMV_ARCO = {
  joelho: [23, 25, 27],
  joelhoMin: [23, 25, 27],
  quadril: [11, 23, 25],
  cotovelo: [11, 13, 15],
  abd: [23, 11, 13],
};

/* tela ao vivo (abre por cima de qualquer tela, sem perder o treino) */
async function cmvAbrir(ex, opc = {}) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)
    return toast('Este aparelho não libera a câmera para o app.', true);
  const { id, sub, padrao: pd, emPe, alta: altaEl } = cmvPadrao(ex);
  document.querySelector('.cmv')?.remove();
  const el = document.createElement('div');
  el.className = 'cmv';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Câmera do treino');
  el.innerHTML = `<video class="cmv-v" playsinline muted autoplay></video><canvas class="cmv-c"></canvas>
    <div class="cmv-top"><button type="button" class="cmv-b" data-x aria-label="Fechar">${I.x || '✕'}</button>
      <div class="cmv-tit"><b>${esc(ex.nome || pd.nome)}</b><small>${esc(pd.nome)} · melhor ${CMV_VISTA_TXT[pd.vista] || 'de frente ou de lado'}</small></div>
      <button type="button" class="cmv-b" data-info aria-label="Mostrar ou ocultar os números">${CMV_OLHO_IC}</button><button type="button" class="cmv-b" data-voz aria-label="Voz">${CMV_VOZ_IC}</button><button type="button" class="cmv-b" data-troca aria-label="Trocar câmera">${CMV_TROCA_IC}</button></div>
    <div class="cmv-hud"><div class="cmv-ang"><b data-ang>–</b><small data-angl>${pd.segurar ? 'segundos' : CMV_SINAL_TXT[pd.mostra || pd.sinal] || 'Movimento'}</small></div>
      <div class="cmv-cont"><b data-n>0</b><small data-nl>${pd.segurar ? 'na posição' : 'repetições'}</small></div></div>
    <div class="cmv-fases" data-fases${pd.segurar ? ' hidden' : ''}>${cmvFasesDe(id)
      .slice(0, 2)
      .map((x, i) => (i ? '<span>Pausa</span>' : '') + `<span>${x}</span>`)
      .join('')}</div>
    <div class="cmv-reps" data-reps></div>
    <div class="cmv-dica" data-dica hidden></div>
    <div class="cmv-aviso" data-aviso hidden></div>
    <div class="cmv-prep" data-prep><div class="cmv-prep-c"><span class="cmv-prep-ic">${CMV_IC}</span><b data-prept>Preparando a câmera</b><p data-prepd>${esc(pd.dica)}.</p><div class="cmv-barra"><i data-prog></i></div></div></div>
    <div class="cmv-pe"><button type="button" class="cmv-lista" data-lista aria-expanded="false"><span data-vista>–</span>${I.chev}</button><button type="button" class="btn cmv-fim" data-fim>Terminar série</button></div>
    <div class="cmv-checks" data-checks hidden></div>`;
  document.body.appendChild(el);
  document.documentElement.classList.add('cmv-on');
  const $ = (s) => el.querySelector(s);
  const v = $('.cmv-v'),
    cv = $('.cmv-c'),
    ctx = cv.getContext('2d');
  let face = opc.face || 'user',
    stream = null,
    vivo = true,
    motor = null,
    ana = cmvAnalisador(id, sub, { alta: altaEl }),
    altura = null,
    faseUlt = null,
    lmS = null,
    filtros = null,
    modeloLeve = true,
    tempos = [],
    trocando = false,
    rastro = [],
    wake = null,
    voz = (() => {
      try {
        return localStorage.getItem('nx-cmv-voz') !== '0';
      } catch {
        return true;
      }
    })(),
    ultFala = 0,
    tIni = null,
    semCorpo = 0,
    ultT = -1;
  // modo simples: só o esqueleto, a contagem e o aviso. O aluno começa nele; a escolha fica guardada
  let simples = (() => {
    try {
      const x = localStorage.getItem('nx-cmv-simples');
      return x == null ? !S.staff : x === '1';
    } catch {
      return !S.staff;
    }
  })();
  const pintaSimples = () => {
    el.classList.toggle('cmv-simples', simples);
    el.querySelector('[data-info]').classList.toggle('off', simples);
    el.querySelector('[data-info]').setAttribute('aria-pressed', String(!simples));
  };
  pintaSimples();
  el.querySelector('[data-info]').onclick = () => {
    simples = !simples;
    try {
      localStorage.setItem('nx-cmv-simples', simples ? '1' : '0');
    } catch {}
    pintaSimples();
    toast(simples ? 'Modo simples: esqueleto, contagem e avisos' : 'Mostrando todos os números');
  };
  const pintaVoz = () => el.querySelector('[data-voz]').classList.toggle('off', !voz);
  pintaVoz();
  const falar = (t) => {
    if (!voz || !t || !('speechSynthesis' in window)) return;
    const agora = performance.now();
    if (agora - ultFala < 1200) return;
    ultFala = agora;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(t);
      u.lang = 'pt-BR';
      u.rate = 1.08;
      speechSynthesis.speak(u);
    } catch {}
  };
  const prep = (t, d) => {
    const p = $('[data-prep]');
    if (t == null) return (p.hidden = true);
    p.hidden = false;
    $('[data-prept]').textContent = t;
    if (d != null) $('[data-prepd]').textContent = d;
  };
  async function ligar() {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: face, width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 30 } },
      audio: false,
    });
    v.srcObject = stream;
    v.classList.toggle('esp', face === 'user');
    await v.play().catch(() => {});
  }
  function fechar() {
    vivo = false;
    if (stream) stream.getTracks().forEach((t) => t.stop());
    try {
      wake && wake.release();
    } catch {}
    try {
      speechSynthesis.cancel();
    } catch {}
    el.remove();
    document.documentElement.classList.remove('cmv-on');
    window.removeEventListener('popstate', voltar);
    if (opc.depois) opc.depois();
  }
  const voltar = () => fechar();
  // o botão voltar do celular fecha a câmera sem sair do treino
  history.pushState({ cmv: 1 }, '');
  window.addEventListener('popstate', voltar, { once: true });
  el.querySelector('[data-x]').onclick = () => history.back();
  el.querySelector('[data-voz]').onclick = () => {
    voz = !voz;
    try {
      localStorage.setItem('nx-cmv-voz', voz ? '1' : '0');
    } catch {}
    pintaVoz();
    if (voz) falar('Voz ligada');
  };
  el.querySelector('[data-troca]').onclick = async () => {
    face = face === 'user' ? 'environment' : 'user';
    lmS = null;
    filtros = null;
    await ligar().catch(() => toast('Não foi possível trocar a câmera.', true));
  };
  el.querySelector('[data-lista]').onclick = () => {
    const c = $('[data-checks]');
    c.hidden = !c.hidden;
    el.querySelector('[data-lista]').setAttribute('aria-expanded', String(!c.hidden));
  };
  el.querySelector('[data-fim]').onclick = () => terminar();
  try {
    prep('Ligando a câmera', pd.dica + '.');
    let baixando = false;
    const pAltura = cmvAltura().catch(() => null);
    const pMotor = cmvMotor((x) => {
      if (!baixando) {
        baixando = true;
        prep('Carregando a análise', 'Na primeira vez baixa até 9 MB. Depois fica guardado no celular.');
      }
      $('[data-prog]').style.width = Math.round(x * 100) + '%';
    });
    await ligar();
    if ('wakeLock' in navigator) wake = await navigator.wakeLock.request('screen').catch(() => null);
    const [m, alt] = await Promise.all([pMotor, pAltura]);
    motor = m.lm;
    modeloLeve = m.leve;
    altura = alt;
    ana = cmvAnalisador(id, sub, { altura, alta: altaEl });
  } catch (e) {
    const neg = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
    prep(
      neg ? 'Câmera bloqueada' : 'Não foi possível abrir a câmera',
      neg
        ? 'Libere a câmera para o app nas configurações do navegador e tente de novo.'
        : 'Feche outros apps que usam a câmera e tente de novo.',
    );
    $('.cmv-barra').hidden = true;
    return;
  }
  if (!vivo) return;
  prep(null);
  $('.cmv-barra').hidden = true;
  mostraDica(pd.dica);

  // encaixa o vídeo na tela (como object-fit: cover) e converte os pontos para a tela
  const caixa = () => {
    const W = el.clientWidth,
      H = el.clientHeight,
      vw = v.videoWidth || 1,
      vh = v.videoHeight || 1;
    const s = Math.max(W / vw, H / vh);
    return { W, H, s, ox: (W - vw * s) / 2, oy: (H - vh * s) / 2, vw, vh };
  };
  const tela = (p, b) => {
    let x = b.ox + p[0] * b.s;
    if (face === 'user') x = b.W - x;
    return [x, b.oy + p[1] * b.s];
  };
  function desenhar(lm, rep) {
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    const b = caixa();
    if (cv.width !== Math.round(b.W * dpr)) {
      cv.width = Math.round(b.W * dpr);
      cv.height = Math.round(b.H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // pinta aqui o mesmo quadro em que os pontos foram medidos: o esqueleto fica colado no corpo,
    // sem o vídeo ao vivo passar na frente dele
    try {
      if (face === 'user') {
        ctx.save();
        ctx.translate(b.W, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(v, b.ox, b.oy, b.vw * b.s, b.vh * b.s);
        ctx.restore();
      } else ctx.drawImage(v, b.ox, b.oy, b.vw * b.s, b.vh * b.s);
      if (!v.classList.contains('sob')) v.classList.add('sob');
    } catch {
      ctx.clearRect(0, 0, b.W, b.H);
    }
    if (!lm) return;
    const T = (i) => tela(lm[i], b);
    const ok = (i) => (lm[i][2] ?? 1) > 0.6;
    // rastro do ponto que mais importa (quadril ou punho)
    if (rastro.length > 1 && !simples) {
      ctx.setLineDash([2, 7]);
      ctx.lineCap = 'round';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.beginPath();
      rastro.forEach((p, i) => {
        const q = tela(p, b);
        i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // esqueleto azul com brilho; depois de cada repetição o brilho ganha a cor da nota
    const notaCor = rep && rep.nota != null ? cmvCorNota(rep.nota) : null;
    const [r, g, bl] = notaCor ? cmvRgb(notaCor) : [70, 214, 255];
    const brilho = (al) => `rgba(${r},${g},${bl},${al})`;
    const miolo = notaCor || '#9eeaff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const meio = (i) => (lm[i][2] ?? 1) > 0.2;
    // tronco levemente preenchido
    if ([11, 12, 24, 23].every(ok)) {
      ctx.fillStyle = brilho(0.1);
      ctx.beginPath();
      [11, 12, 24, 23].forEach((i, k) => {
        const p = T(i);
        k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
      });
      ctx.closePath();
      ctx.fill();
    }
    // membro escondido atrás do corpo: tracejado, no mesmo azul
    ctx.save();
    ctx.setLineDash([6, 7]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = brilho(0.6);
    ctx.beginPath();
    CMV_OSSOS.forEach(([a, c]) => {
      if ((ok(a) && ok(c)) || !meio(a) || !meio(c)) return;
      const p = T(a),
        q = T(c);
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
    });
    ctx.stroke();
    ctx.restore();
    // ossos visíveis: um caminho só, pintado em três camadas (brilho largo, brilho médio, linha clara)
    ctx.beginPath();
    CMV_OSSOS.forEach(([a, c]) => {
      if (!ok(a) || !ok(c)) return;
      const p = T(a),
        q = T(c);
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
    });
    for (const [w, c] of [
      [14, brilho(0.18)],
      [8, brilho(0.38)],
      [3.2, miolo],
    ]) {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.stroke();
    }
    // juntas: halo, disco escuro com anel branco e centro azul
    [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach((i) => {
      if (!ok(i)) return;
      const [x, y] = T(i);
      ctx.fillStyle = brilho(0.25);
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, 6.283);
      ctx.fill();
      ctx.fillStyle = '#0a2a5c';
      ctx.beginPath();
      ctx.arc(x, y, 6.5, 0, 6.283);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
      ctx.fillStyle = notaCor || '#46d6ff';
      ctx.beginPath();
      ctx.arc(x, y, 2.8, 0, 6.283);
      ctx.fill();
    });
    // arco com o ângulo na articulação principal
    const st = ana.st,
      sinal = st.angK || st.sinal || '';
    const base = sinal.replace(/[ED]$/, ''),
      ladoS = /[ED]$/.test(sinal) ? sinal.slice(-1) : null;
    let tri = CMV_ARCO[base];
    if (tri && st.ang != null && !simples) {
      const f = st.base || {};
      const L =
        ladoS ||
        (base === 'joelhoMin'
          ? lm[25] && lm[26] && cmvAng(lm[23], lm[25], lm[27]) <= cmvAng(lm[24], lm[26], lm[28])
            ? 'E'
            : 'D'
          : f.lado || 'E');
      if (L === 'D') tri = tri.map((i) => i + 1);
      if (tri.every(ok)) {
        const [A, B, C] = tri.map(T);
        const a1 = Math.atan2(A[1] - B[1], A[0] - B[0]),
          a2 = Math.atan2(C[1] - B[1], C[0] - B[0]);
        let d = a2 - a1;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        ctx.fillStyle = 'rgba(70,214,255,.2)';
        ctx.strokeStyle = '#9eeaff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(B[0], B[1]);
        ctx.arc(B[0], B[1], 30, a1, a1 + d, d < 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.font = '800 15px Manrope, system-ui, sans-serif';
        const tx = Math.round(st.ang) + '°';
        const w = ctx.measureText(tx).width + 12;
        ctx.fillStyle = 'rgba(8,16,40,.82)';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(B[0] + 14, B[1] - 34, w, 24, 8) : ctx.rect(B[0] + 14, B[1] - 34, w, 24);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillText(tx, B[0] + 20, B[1] - 17);
      }
    }
  }
  let ultRep = null;
  function pintaRep(rep) {
    const box = $('[data-reps]');
    const tiles = ana.st.reps.slice(-6);
    box.innerHTML = tiles
      .map(
        (r) =>
          `<span class="cmv-rep${r === rep ? ' nova' : ''}" style="--c:${cmvCorNota(r.nota)}"><small>${r.n}</small><b>${r.nota}</b></span>`,
      )
      .join('');
    pintaChecks(rep.checks, rep.num);
  }
  function pintaChecks(checks, num) {
    const c = $('[data-checks]');
    c.innerHTML =
      checks && checks.length
        ? `<p class="cmv-checks-t">${pd.segurar ? 'Agora' : `Repetição ${ana.st.reps.length}`}</p>` +
          cmvNumHTML(num, cmvFasesDe(id), true) +
          checks
            .map(
              (x) =>
                `<div class="cmv-ck ${x.ok ? 'ok' : 'ruim'}"><i></i><span>${esc(x.nome)}</span><b>${cmvFmt(x.v, x.un)}</b></div>`,
            )
            .join('')
        : `<p class="cmv-checks-t">${pd.regras.length ? 'As conferências aparecem depois da primeira repetição' : 'Neste exercício o app mostra o tempo e o corpo na tela'}</p>`;
  }
  pintaChecks(null);
  function mostraDica(t) {
    const d = $('[data-dica]');
    d.hidden = !t;
    if (t) d.textContent = t;
  }
  let avisoTimer = null;
  function mostraAviso(t, bom, fixo) {
    const a = $('[data-aviso]');
    clearTimeout(avisoTimer);
    if (!t) return (a.hidden = true);
    if (!fixo) avisoTimer = setTimeout(() => (a.hidden = true), bom ? 1800 : 3500);
    a.hidden = false;
    a.textContent = t;
    a.classList.toggle('bom', !!bom);
  }
  let corpoVisto = false,
    posBoa = false,
    enqUlt = null,
    enqT = 0,
    enqFala = 0;
  const passo = () => {
    if (!vivo) return;
    if (v.readyState >= 2 && motor && v.currentTime !== ultT) {
      ultT = v.currentTime;
      const agora = performance.now();
      let res = null;
      try {
        res = motor.detectForVideo(v, agora);
      } catch {}
      // o modelo completo está pesado neste celular? passa para o leve sem parar a série
      const gasto = performance.now() - agora;
      if (!modeloLeve && !trocando) {
        tempos.push(gasto);
        if (tempos.length > 45) tempos.shift();
        if (tempos.length === 45 && tempos.slice().sort((x, y) => x - y)[22] > 42) {
          trocando = true;
          cmvMotorLeve()
            .then((lm) => {
              motor = lm;
              modeloLeve = true;
            })
            .catch(() => {})
            .finally(() => (trocando = false));
        }
      }
      const pts = res && res.landmarks && res.landmarks[0];
      const b = { vw: v.videoWidth, vh: v.videoHeight };
      if (pts) {
        const lm = pts.map((p) => [p.x * b.vw, p.y * b.vh, p.visibility ?? 1, (p.z || 0) * b.vw]);
        // segura o tremido quando a pessoa está parada e acompanha sem atraso quando ela se mexe
        const tq = agora / 1000;
        if (!filtros)
          filtros = lm.map(() => [cmvFiltro(), cmvFiltro(), cmvFiltro(1, 0.05), cmvFiltro(5, 0.6), cmvFiltro(5, 0.6)]);
        // o desenho usa um filtro bem leve (quase sem atraso, colado no corpo); as medidas usam o firme (sem tremido)
        const lmV = lm.map((p, i) => [filtros[i][3](p[0], tq), filtros[i][4](p[1], tq), p[2]]);
        lm.forEach((p, i) => {
          p[0] = filtros[i][0](p[0], tq);
          p[1] = filtros[i][1](p[1], tq);
          p[3] = filtros[i][2](p[3], tq); // a profundidade é mais tremida: filtro mais firme
        });
        lmS = lm;
        // de lado o braço e a perna de trás ficam escondidos: basta um dos dois lados de cada ponto aparecer
        const visto = (i) =>
          lm[i][2] > 0.5 && lm[i][0] > -5 && lm[i][0] < b.vw + 5 && lm[i][1] > -5 && lm[i][1] < b.vh + 5;
        const par = (i) => (i >= 7 && i <= 32 ? (i % 2 ? i + 1 : i - 1) : i);
        const dentro = pd.pontos.every((i) => visto(i) || visto(par(i)));
        if (dentro) {
          semCorpo = 0;
          if (tIni == null) tIni = agora;
          const f = cmvMedir(lm, (agora - tIni) / 1000);
          // posição: corpo inteiro na tela, tamanho bom, no meio e no ângulo certo para o exercício
          const bx = caixa();
          const area = {
            x0: Math.max(0, -bx.ox / bx.s),
            x1: Math.min(bx.vw, (bx.W - bx.ox) / bx.s),
            y0: Math.max(0, -bx.oy / bx.s),
            y1: Math.min(bx.vh, (bx.H - bx.oy) / bx.s),
          };
          const enq = ana.st.fase !== 'rep' ? cmvEnquadre(lm, area, pd, f, { emPe, inicio: !posBoa, sub }) : null;
          enqT = enq && enq === enqUlt ? enqT + 1 : 0;
          enqUlt = enq;
          if (enq && enqT > (posBoa ? 20 : 6) && ana.st.fase !== 'rep') {
            mostraDica(enq);
            if (agora - enqFala > 5000) {
              enqFala = agora;
              falar(enq);
            }
            posBoa = false;
          } else if (!enq && !posBoa) {
            posBoa = true;
            // recomeça do zero a posição parada: quem voltou para a tela ou mudou de lugar não ganha repetição falsa
            ana.reinicia();
            mostraDica(null);
            if (!corpoVisto) {
              corpoVisto = true;
              falar(pd.segurar ? 'Posição boa. Pode começar e segure a posição.' : 'Posição boa. Pode começar');
            }
          }
          // fora da posição o app não conta nada: evita repetição fantasma de quem está sentado ou passando
          const r = posBoa || ana.st.fase === 'rep' ? ana.quadro(f) : {};
          $('[data-vista]').textContent =
            `Conferências · ${f.vista === 'lado' ? 'de lado' : f.vista === 'frente' ? 'de frente' : 'diagonal'}`;
          const ptR =
            pd.rastro === 'quadril'
              ? cmvMeio(lm[23], lm[24])
              : pd.rastro === 'punho'
                ? lm[f.lado === 'E' ? 15 : 16]
                : null;
          if (r.evento === 'inicio') rastro = [];
          const fa = ana.st.fase === 'rep' ? ana.st.faseAgora : null;
          if (fa !== faseUlt) {
            faseUlt = fa;
            el.querySelectorAll('[data-fases] span').forEach((x, i) => x.classList.toggle('on', i === fa));
          }
          if (ptR && ana.st.fase === 'rep') {
            rastro.push(ptR);
            if (rastro.length > 120) rastro.shift();
          }
          if (r.evento === 'meia' && r.frac >= 0.6 && !pd.segurar) {
            mostraAviso('Repetição incompleta, não contou: vá até o fim do movimento', false);
            falar('Não contou, vá até o fim');
          }
          if (r.evento === 'rep') {
            ultRep = r.rep;
            $('[data-n]').textContent = ana.st.reps.length;
            if (r.rep.lado) {
              const pl = ana.resumo().porLado;
              $('[data-nl]').textContent = pl.E === pl.D ? `${pl.E} de cada lado` : `esq. ${pl.E} · dir. ${pl.D}`;
            }
            pintaRep(r.rep);
            const nr = r.rep.num || {};
            const extra =
              nr.vMed != null
                ? ` · ${cmvNum(nr.vMed)} m/s`
                : nr.t1 != null
                  ? ` · ${cmvFasesDe(id)[nr.conc - 1].toLowerCase()} em ${cmvNum(nr.conc === 2 ? nr.t2 : nr.t1, 1)} s`
                  : '';
            mostraAviso(r.rep.aviso || `Boa! Nota ${r.rep.nota}${extra}`, !r.rep.aviso);
            falar(r.rep.aviso || String(r.rep.n));
            if (navigator.vibrate) navigator.vibrate(r.rep.aviso ? [60, 60, 60] : 40);
          }
          if (pd.segurar) {
            $('[data-n]').textContent = Math.floor(ana.st.bom) + ' s';
            $('[data-ang]').textContent = Math.floor(ana.st.total);
            pintaChecks(ana.st.checks);
            mostraAviso(ana.st.aviso, false, true);
            if (ana.st.aviso && ana.st.ruim > 0.5 && ana.st.ruim < 0.6) falar(ana.st.aviso);
          } else {
            const k = ana.st.angK || ana.st.sinal;
            $('[data-ang]').textContent =
              ana.st.ang != null
                ? Math.round(/subida|descida|Desce|tornSobe/.test(k) ? Math.max(0, ana.st.ang) : ana.st.ang) +
                  (/subida|descida|Desce|tornSobe|punhos/.test(k) ? '%' : '°')
                : '–';
            if (k && $('[data-angl]').dataset.k !== k) {
              $('[data-angl]').dataset.k = k;
              $('[data-angl]').textContent = CMV_SINAL_TXT[k] || 'Movimento';
            }
          }
        } else if (++semCorpo > 20 && ana.st.fase !== 'rep') {
          // sem o corpo inteiro na tela não dá para conferir: orienta e só volta a contar com a posição boa de novo
          posBoa = false;
          mostraDica('Afaste a câmera ou dê um passo para trás: o corpo inteiro precisa aparecer');
          if (agora - enqFala > 5000) {
            enqFala = agora;
            falar('Afaste a câmera, o corpo inteiro precisa aparecer');
          }
        }
        desenhar(lmV, ultRep && ana.st.fase === 'repouso' ? ultRep : null);
      } else {
        desenhar(null);
        if (++semCorpo > 30 && corpoVisto) mostraAviso('Não estou te vendo: fique de frente para a câmera', false);
      }
    }
    if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(passo);
    else requestAnimationFrame(passo);
  };
  passo();

  async function terminar() {
    const rs = ana.resumo();
    vivo = false;
    if (stream) stream.getTracks().forEach((t) => t.stop());
    try {
      speechSynthesis.cancel();
    } catch {}
    const nota = rs.media;
    el.querySelector('.cmv-fim').disabled = true;
    const salva = !S.staff && (rs.reps > 0 || (pd.segurar && rs.segundos >= 5));
    if (salva) {
      sb.from('nx_camera_series')
        .insert({
          org_id: S.org.id,
          aluno_id: S.user.id,
          exercicio_id: ex.id || null,
          exercicio: String(ex.nome || pd.nome).slice(0, 160),
          padrao: id,
          vista: rs.vista,
          reps: rs.reps,
          nota,
          segundos: pd.segurar ? rs.segundos : null,
          notas: rs.notas,
          avisos: rs.avisos.slice(0, 6),
          numeros: rs.reps ? { vel: rs.vel, tempos: rs.tempos, fases: rs.fases } : null,
          treino_id: opc.treinoId || null,
        })
        .then(({ error }) => error && console.warn('camera', error.message));
    }
    const fim = document.createElement('div');
    fim.className = 'cmv-res';
    fim.innerHTML = `<div class="cmv-res-c">
      <p class="cmv-res-k">${esc(ex.nome || pd.nome)}</p>
      <div class="cmv-res-n" style="--c:${cmvCorNota(nota)}"><b>${nota ?? '–'}</b><small>${pd.segurar ? '% do tempo na posição certa' : 'nota média da técnica'}</small></div>
      <div class="cmv-res-l">${pd.segurar ? `<span><b>${Math.floor(rs.segundos)} s</b> no total</span><span><b>${Math.floor(rs.bom)} s</b> na posição certa</span>` : `<span><b>${rs.reps}</b> repetiç${rs.reps === 1 ? 'ão' : 'ões'}</span>${rs.porLado ? `<span><b>${rs.porLado.E}</b> esq. · <b>${rs.porLado.D}</b> dir.</span>` : ''}${rs.reps ? `<span><b>${Math.max(...rs.notas)}</b> melhor</span><span><b>${Math.min(...rs.notas)}</b> pior</span>` : ''}`}</div>
      ${rs.vel ? `<p class="cmv-res-t">Velocidade na ${cmvFasesDe(id)[rs.fases[2] - 1].toLowerCase()}</p><div class="cmv-res-l"><span><b>${cmvNum(rs.vel.melhor)} m/s</b> melhor</span><span><b>${cmvNum(rs.vel.reps.filter(Boolean).slice(-1)[0])} m/s</b> última</span><span><b>${rs.vel.perda > 0 ? '−' : ''}${Math.abs(rs.vel.perda)}%</b> queda</span></div>${rs.vel.perda >= 25 ? '<p class="cmv-res-obs" style="margin-top:6px">A velocidade caiu bastante no fim da série: sinal de que o músculo chegou perto do limite.</p>' : ''}` : ''}
      ${
        !altura && !S.staff && rs.reps && cmvFasesDe(id)[3].length
          ? `<form class="cmv-alt" data-alt><label>Sua altura, para medir a velocidade em m/s<input class="input" name="cm" inputmode="numeric" data-mask="num" placeholder="Ex.: 168" maxlength="3"></label><button class="btn sm" type="submit">Salvar</button></form>`
          : ''
      }
      ${rs.notas.length ? `<div class="cmv-res-reps">${rs.notas.map((n, i) => `<span style="--c:${cmvCorNota(n)}"><small>${i + 1}</small><b>${n}</b></span>`).join('')}</div>` : ''}
      ${
        rs.avisos.length
          ? `<p class="cmv-res-t">O que ajustar</p><ul class="cmv-res-av">${rs.avisos
              .slice(0, 4)
              .map((a) => `<li><b>${a.seg ? a.q + ' s' : a.q + 'x'}</b> ${esc(a.t)}</li>`)
              .join('')}</ul>`
          : rs.reps || rs.segundos
            ? '<p class="cmv-res-ok">Técnica dentro do esperado em todas as conferências.</p>'
            : '<p class="cmv-res-ok">Nenhuma repetição contada. Confira se o corpo inteiro aparece e se o movimento vai até o fim.</p>'
      }
      <p class="cmv-res-obs">${salva ? 'Salvo. Seu treinador vê esta série.' : ''} A análise pela câmera ajuda, mas não substitui o olhar do seu treinador.</p>
      <div class="cmv-res-b"><button type="button" class="btn ghost" data-de-novo>Outra série</button><button type="button" class="btn" data-sair>Fechar</button></div></div>`;
    el.appendChild(fim);
    fim.querySelector('[data-sair]').onclick = () => history.back();
    const fa = fim.querySelector('[data-alt]');
    if (fa)
      fa.onsubmit = async (e) => {
        e.preventDefault();
        const cm = parseInt(fa.cm.value, 10);
        if (!(cm > 110 && cm < 230)) return toast('Informe a altura em centímetros, por exemplo 168.', true);
        const { error } = await sb.rpc('nx_altura_salvar', { p_cm: cm });
        if (error) return toast('Não foi possível salvar agora.', true);
        try {
          localStorage.setItem('nx-altura:' + S.user.id, String(cm));
        } catch {}
        fa.outerHTML = '<p class="cmv-res-ok">Pronto. Na próxima série a velocidade aparece em m/s.</p>';
      };
    fim.querySelector('[data-de-novo]').onclick = () => {
      fechar();
      setTimeout(() => cmvAbrir(ex, { ...opc, face }), 60);
    };
  }
}
const CMV_OLHO_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path class="risco" d="M4 4l16 16"/></svg>';
const CMV_VOZ_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const CMV_TROCA_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 13a3 3 0 0 1 5-2.2M15 13a3 3 0 0 1-5 2.2"/><path d="M14 9v2h-2M10 17v-2h2"/></svg>';

/* Mais > Câmera do treino: escolher o exercício (e, para a equipe, ver as séries dos alunos) */
async function viewCameraTreino() {
  $app.innerHTML = `<div class="page-head"><a class="icon-btn" href="#/mais" aria-label="Voltar">${I.back}</a><div><h1>Câmera do treino</h1><p class="muted small">Análise da técnica ao vivo, em qualquer exercício</p></div></div>
    <div class="card cmv-intro"><span class="cmv-intro-ic">${CMV_IC}</span><div><b>Como funciona</b><p class="small muted">Apoie o celular a uns 2 ou 3 metros, com o corpo inteiro na tela, e faça o exercício. O app desenha o esqueleto, conta as repetições e avisa na hora o que ajustar. Nada do vídeo sai do seu celular.</p></div></div>
    ${S.staff ? '<p class="sec-lbl">Séries dos alunos</p><div class="stack" id="cmv-series"><p class="muted small">Carregando…</p></div>' : '<p class="sec-lbl">Suas últimas séries</p><div class="stack" id="cmv-series"><p class="muted small">Carregando…</p></div>'}
    <p class="sec-lbl">Escolha o exercício</p>
    <input class="input" id="cmv-busca" type="search" placeholder="Buscar exercício" autocomplete="off">
    <div class="cmv-pads" id="cmv-pads"></div>
    <div class="stack" id="cmv-lista" style="margin-top:10px"></div>`;
  const { data: exs } = await sb
    .from('nx_exercicios')
    .select('id,nome,grupo,categoria,equipamento')
    .order('nome')
    .limit(2000);
  const lista = (exs || []).map((x) => ({ ...x, _p: cmvPadrao(x), _n: cmvTira(x.nome) }));
  let filtro = '';
  const pads = Object.keys(CMV_PADROES).filter((k) => lista.some((x) => x._p.id === k));
  let pad = null;
  const pintaPads = () =>
    ($app.querySelector('#cmv-pads').innerHTML = pads
      .map(
        (k) =>
          `<button type="button" class="chip${pad === k ? ' on' : ''}" data-pad="${k}">${esc(CMV_PADROES[k].nome)}</button>`,
      )
      .join(''));
  const pinta = () => {
    const q = cmvTira(filtro);
    const r = lista.filter((x) => (!q || x._n.includes(q)) && (!pad || x._p.id === pad)).slice(0, 60);
    $app.querySelector('#cmv-lista').innerHTML = r.length
      ? r
          .map(
            (x) =>
              `<button type="button" class="list-item cmv-ex" data-ex="${x.id}"><span class="ativ-ic">${CMV_IC}</span><div class="grow"><b>${esc(x.nome)}</b><div class="small muted">${esc(x._p.padrao.nome)}${x.grupo ? ' · ' + esc(x.grupo) : ''}</div></div>${I.chev}</button>`,
          )
          .join('')
      : '<p class="muted small">Nenhum exercício com esse nome.</p>';
  };
  pintaPads();
  pinta();
  $app.querySelector('#cmv-busca').oninput = (e) => {
    filtro = e.target.value;
    pinta();
  };
  $app.querySelector('#cmv-pads').onclick = (e) => {
    const b = e.target.closest('[data-pad]');
    if (!b) return;
    pad = pad === b.dataset.pad ? null : b.dataset.pad;
    pintaPads();
    pinta();
  };
  $app.querySelector('#cmv-lista').onclick = (e) => {
    const b = e.target.closest('[data-ex]');
    if (!b) return;
    const x = lista.find((y) => y.id === b.dataset.ex);
    if (x) cmvAbrir(x, { depois: () => cmvSeries() });
  };
  async function cmvSeries() {
    const box = $app.querySelector('#cmv-series');
    if (!box) return;
    let q = sb
      .from('nx_camera_series')
      .select('id,aluno_id,exercicio,padrao,reps,nota,segundos,avisos,numeros,criado_em')
      .order('criado_em', { ascending: false })
      .limit(S.staff ? 40 : 8);
    if (!S.staff) q = q.eq('aluno_id', S.user.id);
    const { data } = await q;
    let nomes = {};
    if (S.staff && data && data.length) {
      const { data: ms } = await sb
        .from('nx_membros')
        .select('user_id,nome')
        .in('user_id', [...new Set(data.map((d) => d.aluno_id))]);
      (ms || []).forEach((m) => (nomes[m.user_id] = m.nome));
    }
    box.innerHTML =
      data && data.length
        ? data
            .map(
              (d) =>
                `<div class="list-item cmv-serie"><span class="cmv-serie-n" style="--c:${cmvCorNota(d.nota)}">${d.nota ?? '–'}</span><div class="grow"><b>${S.staff ? esc(firstName(nomes[d.aluno_id] || 'Aluno')) + ' · ' : ''}${esc(d.exercicio)}</b><div class="small muted">${d.segundos ? Math.floor(d.segundos) + ' s' : d.reps + ' reps'}${d.numeros && d.numeros.vel ? ` · ${cmvNum(d.numeros.vel.melhor)} m/s, queda de ${Math.max(0, d.numeros.vel.perda)}%` : ''} · ${fmtDia(d.criado_em)} · ${fmtHora(d.criado_em)}${d.avisos && d.avisos[0] ? ' · ' + esc(d.avisos[0].t) : ''}</div></div></div>`,
            )
            .join('')
        : `<p class="muted small">${S.staff ? 'Quando um aluno usar a câmera no treino, a série aparece aqui com a nota e o que ajustar.' : 'Nenhuma série ainda. Escolha um exercício abaixo ou use o botão Câmera dentro do treino.'}</p>`;
  }
  cmvSeries();
  // quem abre esta tela vai usar a câmera: já prepara a análise
  setTimeout(() => cmvAquecer(true), 400);
}
