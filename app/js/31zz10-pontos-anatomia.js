/* Nexos App · Onde fica cada ponto: boneco anatômico com seta em cada ponto que o app lê nas análises
   (scan corporal, avaliação do movimento e análise da corrida), para o treinador conferir sem errar.
   Os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo.
   Imagens: app/img/anatomia, feitas a partir dos modelos Z-Anatomy do Corpo 3D (CC BY-SA 4.0). As posições de cada
   ponto saem dos próprios ossos do modelo (ponta do acrômio, trocânter maior, maléolos, calcâneo etc.). */
'use strict';

// posições na imagem (px), por vista e por osso; _l = lado esquerdo do corpo, _r = lado direito
const ANAT_IMG = {
  frente: {
    w: 446,
    h: 1102,
    p: {
      acromio_l: [333.7, 197.8],
      trocanter_l: [317.9, 566.3],
      quadril_l: [271.2, 548.6],
      crista_l: [285.8, 452.7],
      patela_l: [277.8, 814.0],
      joelho_l: [271.8, 825.4],
      malLat_l: [286.9, 1057.3],
      malMed_l: [265.0, 1044.2],
      tornozelo_l: [275.9, 1050.7],
      calcanhar_l: [274.7, 1075.7],
      ponta_l: [275.8, 1087.8],
      orelha_l: [266.6, 88.2],
      cotovelo_l: [360.7, 397.8],
      punho_l: [388.0, 548.2],
      acromio_r: [112.7, 197.8],
      trocanter_r: [128.5, 566.3],
      quadril_r: [175.2, 548.6],
      crista_r: [160.6, 452.7],
      patela_r: [168.6, 814.0],
      joelho_r: [174.6, 825.4],
      malLat_r: [159.5, 1057.3],
      malMed_r: [181.4, 1044.2],
      tornozelo_r: [170.5, 1050.7],
      calcanhar_r: [171.7, 1075.7],
      ponta_r: [170.6, 1087.8],
      orelha_r: [179.8, 88.2],
      cotovelo_r: [85.7, 397.8],
      punho_r: [58.4, 548.2],
    },
  },
  costas: {
    w: 446,
    h: 1102,
    p: {
      acromio_l: [112.7, 197.8],
      trocanter_l: [128.5, 566.3],
      quadril_l: [175.2, 548.6],
      crista_l: [160.6, 452.7],
      patela_l: [168.6, 814.0],
      joelho_l: [174.6, 825.4],
      malLat_l: [159.5, 1057.3],
      malMed_l: [181.4, 1044.2],
      tornozelo_l: [170.5, 1050.7],
      calcanhar_l: [171.7, 1075.7],
      ponta_l: [170.6, 1087.8],
      orelha_l: [179.8, 88.2],
      cotovelo_l: [85.7, 397.8],
      punho_l: [58.4, 548.2],
      acromio_r: [333.7, 197.8],
      trocanter_r: [317.9, 566.3],
      quadril_r: [271.2, 548.6],
      crista_r: [285.8, 452.7],
      patela_r: [277.8, 814.0],
      joelho_r: [271.8, 825.4],
      malLat_r: [286.9, 1057.3],
      malMed_r: [265.0, 1044.2],
      tornozelo_r: [275.9, 1050.7],
      calcanhar_r: [274.7, 1075.7],
      ponta_r: [275.8, 1087.8],
      orelha_r: [266.6, 88.2],
      cotovelo_r: [360.7, 397.8],
      punho_r: [388.0, 548.2],
    },
  },
  ladoE: {
    w: 190,
    h: 1102,
    p: {
      acromio_l: [125.4, 197.8],
      trocanter_l: [104.0, 566.3],
      quadril_l: [100.4, 548.6],
      crista_l: [113.7, 452.7],
      patela_l: [92.5, 814.0],
      joelho_l: [118.6, 825.4],
      malLat_l: [129.3, 1057.3],
      malMed_l: [121.8, 1044.2],
      tornozelo_l: [125.5, 1050.7],
      calcanhar_l: [155.4, 1075.7],
      ponta_l: [11.6, 1087.8],
      orelha_l: [102.6, 88.2],
      cotovelo_l: [119.5, 397.8],
      punho_l: [88.3, 548.2],
      acromio_r: [125.4, 197.8],
      trocanter_r: [104.0, 566.3],
      quadril_r: [100.4, 548.6],
      crista_r: [113.7, 452.7],
      patela_r: [92.5, 814.0],
      joelho_r: [118.6, 825.4],
      malLat_r: [129.3, 1057.3],
      malMed_r: [121.8, 1044.2],
      tornozelo_r: [125.5, 1050.7],
      calcanhar_r: [155.4, 1075.7],
      ponta_r: [11.6, 1087.8],
      orelha_r: [102.6, 88.2],
      cotovelo_r: [119.5, 397.8],
      punho_r: [88.3, 548.2],
    },
  },
  ladoD: {
    w: 190,
    h: 1102,
    p: {
      acromio_l: [64.2, 197.8],
      trocanter_l: [85.6, 566.3],
      quadril_l: [89.2, 548.6],
      crista_l: [75.9, 452.7],
      patela_l: [97.1, 814.0],
      joelho_l: [71.0, 825.4],
      malLat_l: [60.3, 1057.3],
      malMed_l: [67.8, 1044.2],
      tornozelo_l: [64.1, 1050.7],
      calcanhar_l: [34.2, 1075.7],
      ponta_l: [178.0, 1087.8],
      orelha_l: [87.0, 88.2],
      cotovelo_l: [70.1, 397.8],
      punho_l: [101.3, 548.2],
      acromio_r: [64.2, 197.8],
      trocanter_r: [85.6, 566.3],
      quadril_r: [89.2, 548.6],
      crista_r: [75.9, 452.7],
      patela_r: [97.1, 814.0],
      joelho_r: [71.0, 825.4],
      malLat_r: [60.3, 1057.3],
      malMed_r: [67.8, 1044.2],
      tornozelo_r: [64.1, 1050.7],
      calcanhar_r: [34.2, 1075.7],
      ponta_r: [178.0, 1087.8],
      orelha_r: [87.0, 88.2],
      cotovelo_r: [70.1, 397.8],
      punho_r: [101.3, 548.2],
    },
  },
};
// o que cada ponto é no corpo; o = osso usado no boneco
const ANAT_PT = {
  orelha: { o: 'orelha', n: 'Orelha (trago)', d: 'A saliência de cartilagem na frente do canal do ouvido.' },
  acromio: { o: 'acromio', n: 'Ombro (acrômio)', d: 'A ponta óssea no alto do ombro, onde termina a clavícula.' },
  crista: {
    o: 'crista',
    n: 'Crista ilíaca',
    d: 'A borda de cima do osso do quadril, onde a mão apoia na cintura. É só referência para achar o quadril.',
  },
  quadril: {
    o: 'quadril',
    n: 'Quadril (centro da articulação)',
    d: 'Uns dois dedos abaixo da crista ilíaca e um pouco para dentro. O que conta é a altura dos dois lados.',
  },
  trocanter: {
    o: 'trocanter',
    n: 'Quadril (trocânter maior)',
    d: 'A saliência óssea na lateral do quadril, no alto da coxa.',
  },
  patela: { o: 'patela', n: 'Joelho (patela)', d: 'O meio da patela.' },
  joelhoLado: {
    o: 'joelho',
    n: 'Joelho (linha da articulação)',
    d: 'No meio da lateral do joelho, onde o fêmur encontra a tíbia.',
  },
  joelhoCostas: { o: 'joelho', n: 'Joelho (dobra)', d: 'O meio da dobra de trás do joelho.' },
  tornozelo: {
    o: 'tornozelo',
    n: 'Tornozelo (meio dos maléolos)',
    d: 'No meio, entre o osso saliente de dentro e o de fora do tornozelo.',
  },
  malLat: { o: 'malLat', n: 'Tornozelo (maléolo lateral)', d: 'O osso saliente do lado de fora do tornozelo.' },
  calcanhar: { o: 'calcanhar', n: 'Calcanhar', d: 'O ponto mais de trás do calcanhar.' },
  ponta: { o: 'ponta', n: 'Ponta do pé', d: 'A ponta do dedão.' },
  cotovelo: { o: 'cotovelo', n: 'Cotovelo', d: 'A ponta óssea do lado de fora do cotovelo (epicôndilo lateral).' },
  punho: { o: 'punho', n: 'Punho', d: 'O meio do punho, na linha da dobra.' },
};
// pontos de cada análise, por vista
const ANAT_GUIA = {
  scanFrente: { v: 'frente', t: 'De frente', k: ['orelha', 'acromio', 'crista', 'quadril', 'patela', 'tornozelo'] },
  scanCostas: { v: 'costas', t: 'De costas', k: ['orelha', 'acromio', 'quadril', 'joelhoCostas', 'tornozelo'] },
  scanLado: { v: 'lado', t: 'De lado', k: ['orelha', 'acromio', 'trocanter', 'joelhoLado', 'malLat'] },
  mvFrente: { v: 'frente', t: 'De frente', k: ['crista', 'quadril', 'patela', 'tornozelo'] },
  mvLado: { v: 'lado', t: 'De lado', k: ['acromio', 'trocanter', 'joelhoLado', 'malLat', 'calcanhar', 'punho'] },
  psLado: {
    v: 'lado',
    t: 'De lado',
    k: ['acromio', 'cotovelo', 'punho', 'trocanter', 'joelhoLado', 'malLat', 'calcanhar', 'ponta'],
  },
  psTras: { v: 'costas', t: 'Por trás', k: ['quadril', 'joelhoCostas', 'tornozelo', 'calcanhar'] },
};

// figura de uma vista: boneco, ponto em cada osso e seta saindo do número na margem
// lado: 'E' ou 'D' (qual lado do corpo está virado para a câmera nas vistas de lado)
function anatFigura(chave, lado = 'E') {
  const g = ANAT_GUIA[chave];
  if (!g) return '';
  const vista = g.v === 'lado' ? (lado === 'D' ? 'ladoD' : 'ladoE') : g.v;
  const im = ANAT_IMG[vista];
  // de frente, o lado esquerdo do corpo fica à direita da imagem; de costas, o direito
  const suf = vista === 'frente' ? '_l' : vista === 'costas' ? '_r' : vista === 'ladoE' ? '_l' : '_r';
  const outro = suf === '_l' ? '_r' : '_l';
  const margemEsq = vista === 'ladoD'; // de lado direito o boneco olha para a direita: números à esquerda
  const M = 120,
    R = 24;
  const W = im.w + M,
    dx = margemEsq ? M : 0;
  const bx = margemEsq ? M - 50 : im.w + 50;
  const itens = g.k
    .map((k, i) => ({
      k,
      i,
      p: im.p[ANAT_PT[k].o + suf],
      q: vista === 'frente' || vista === 'costas' ? im.p[ANAT_PT[k].o + outro] : null,
    }))
    .filter((x) => x.p);
  // números em ordem de altura, sem encostar um no outro
  const ord = [...itens].sort((a, b) => a.p[1] - b.p[1]);
  let y = -1e9;
  ord.forEach((x) => (x.by = y = Math.max(x.p[1], y + R * 2 + 10)));
  const sobra = ord.length ? ord[ord.length - 1].by - (im.h - R - 6) : 0;
  if (sobra > 0) ord.forEach((x) => (x.by -= sobra));
  const svg = itens
    .map((x) => {
      const px = x.p[0] + dx,
        py = x.p[1];
      const ang = Math.atan2(py - x.by, px - bx);
      const sx = bx + Math.cos(ang) * (R + 2),
        sy = x.by + Math.sin(ang) * (R + 2);
      const ex = px - Math.cos(ang) * 11,
        ey = py - Math.sin(ang) * 11;
      const par = x.q ? `<circle cx="${x.q[0] + dx}" cy="${x.q[1]}" r="7" class="anat-par"/>` : '';
      return `${par}<line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" class="anat-seta" marker-end="url(#anat-ponta)"/><circle cx="${px}" cy="${py}" r="8" class="anat-pt"/><circle cx="${bx}" cy="${x.by}" r="${R}" class="anat-num"/><text x="${bx}" y="${x.by + 9}" class="anat-num-t">${x.i + 1}</text>`;
    })
    .join('');
  const lista = itens
    .map((x) => `<li><b>${x.i + 1}</b><span><b>${esc(ANAT_PT[x.k].n)}</b> ${esc(ANAT_PT[x.k].d)}</span></li>`)
    .join('');
  return `<figure class="anat-fig"><figcaption>${esc(g.t)}</figcaption><div class="anat-cv"><svg viewBox="0 0 ${W} ${im.h}" role="img" aria-label="Boneco anatômico com os pontos ${esc(g.t.toLowerCase())}"><defs><marker id="anat-ponta" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="anat-ponta"/></marker></defs><image href="/app/img/anatomia/${vista}.webp?v=1" x="${dx}" y="0" width="${im.w}" height="${im.h}"/>${svg}</svg></div><ol class="anat-lista">${lista}</ol></figure>`;
}
// card "Onde fica cada ponto" com uma ou mais vistas; extra: parágrafo no fim
function anatCardHTML(chaves, lado, extra = '') {
  return `<span class="eyebrow">Onde fica cada ponto</span><div class="anat-grade">${chaves.map((k) => anatFigura(k, lado)).join('')}</div>${extra ? `<p class="small muted" style="margin-top:8px">${extra}</p>` : ''}<p class="tiny dim" style="margin-top:8px">Boneco a partir dos modelos Z-Anatomy (CC BY-SA 4.0).</p>`;
}
// seção que abre e fecha, para os relatórios do treinador
function anatSecaoHTML(chaves, lado, extra = '') {
  return `<details class="card anat-det" style="margin-top:12px"><summary><b>Onde fica cada ponto</b><small>Boneco anatômico com cada ponto que o app lê nesta análise</small></summary><div style="margin-top:10px">${anatCardHTML(chaves, lado, extra).replace('<span class="eyebrow">Onde fica cada ponto</span>', '')}</div></details>`;
}
