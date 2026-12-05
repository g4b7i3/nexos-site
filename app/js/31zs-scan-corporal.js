/* Nexos App · Scan corporal (arquivo 31zs-scan-corporal)
   O aluno tira 4 fotos (frente, lado esquerdo, lado direito e costas). O app acha os pontos do corpo no próprio celular
   (MediaPipe Pose, o mesmo motor da análise da corrida), mede a postura, dá uma nota de 0 a 100 e manda para o treinador,
   que confere, monta o plano de exercícios e envia de volta.
   Truque das fotos opostas: celular torto entra igual nas fotos de frente e de costas (e nas duas de lado), e a postura
   entra com o sinal trocado. Juntando as duas, o app separa a inclinação do corpo da inclinação do celular.
   Referências: Kendall (linha de prumo); Singla e Veqar (2017) para a medida da cabeça à frente em foto; Mahmoud et al.
   (2019) para a ligação entre cabeça à frente e dor no pescoço; Sheikhhoseini et al. (2018) para os exercícios de
   correção; Swain et al. (2020) para os limites da postura como causa de dor nas costas. */

/* scan:puro:inicio (contas sem tela: testadas em scripts/testes/scan.test.js) */
const SC_FOTOS = ['frente', 'costas', 'esq', 'dir'];
const SC_ORELHA = { E: 7, D: 8 };
// faixas: ok até a, atenção até b, depois fora. centro: valor de referência (a distância conta a partir dele)
const SC_REF = {
  ombros: { nome: 'Ombros desnivelados', un: '°', a: 2, b: 4, grupo: 'frontal' },
  pelve: { nome: 'Quadril desnivelado', un: '°', a: 2, b: 4, grupo: 'frontal' },
  cabecaLat: { nome: 'Cabeça inclinada para o lado', un: '°', a: 3, b: 6, grupo: 'frontal' },
  desvio: { nome: 'Tronco deslocado para o lado', un: '%', a: 5, b: 10, grupo: 'frontal' },
  joelhoE: { nome: 'Joelho esquerdo', un: '°', a: 5, b: 10, grupo: 'frontal' },
  joelhoD: { nome: 'Joelho direito', un: '°', a: 5, b: 10, grupo: 'frontal' },
  cabecaFrente: { nome: 'Cabeça à frente', un: '°', a: 20, b: 30, grupo: 'lateral' },
  tronco: { nome: 'Tronco inclinado', un: '°', a: 5, b: 10, grupo: 'lateral' },
  quadrilFrente: { nome: 'Quadril à frente dos pés', un: '°', a: 4, b: 8, centro: 3, grupo: 'lateral' },
  joelhoLado: { nome: 'Joelho em pé (de lado)', un: '°', a: 5, b: 10, grupo: 'lateral' },
};
const SC_ORDEM = [
  'ombros',
  'pelve',
  'cabecaLat',
  'desvio',
  'joelhoE',
  'joelhoD',
  'cabecaFrente',
  'tronco',
  'quadrilFrente',
  'joelhoLado',
];
const SC_PONTOS = { ok: 100, atencao: 65, fora: 30 };
function scNivel(k, v) {
  const r = SC_REF[k];
  if (!r || v == null || !isFinite(v)) return 'info';
  const x = Math.abs(v - (r.centro || 0));
  return x <= r.a ? 'ok' : x <= r.b ? 'atencao' : 'fora';
}
const scGraus = (r) => (r * 180) / Math.PI;
// pontos de uma foto: { p: [[x, y, vis]...] }
// ponto que o modelo "adivinha" fora da foto (corpo cortado) não vale: com o tamanho da foto, fica de fora
const scDentro = (f, q) => !f.w || !f.h || (q[0] >= 0 && q[0] <= f.w && q[1] >= 0 && q[1] <= f.h);
const scPt = (f, i, vis = 0.3) =>
  f && f.p && f.p[i] && (f.p[i][2] == null || f.p[i][2] >= vis) && scDentro(f, f.p[i]) ? f.p[i] : null;
const scMeio = (a, b) => (a && b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a || b || null);
/** inclinação de uma linha na imagem (graus): positivo quando o ponto da direita da imagem está mais alto */
function scInclina(a, b) {
  if (!a || !b) return null;
  const [e, d] = a[0] <= b[0] ? [a, b] : [b, a];
  if (d[0] - e[0] < 1) return null;
  return scGraus(Math.atan2(e[1] - d[1], d[0] - e[0]));
}
/** separa o corpo do celular torto: na foto de frente a direita da imagem é o lado esquerdo da pessoa, na de costas é o
 *  direito. Devolve { v: inclinação real (positivo = lado esquerdo da pessoa mais alto), cam: inclinação do celular } */
function scCombina(aFrente, aCostas) {
  if (aFrente != null && aCostas != null) return { v: (aFrente - aCostas) / 2, cam: (aFrente + aCostas) / 2 };
  if (aFrente != null) return { v: aFrente, cam: null };
  if (aCostas != null) return { v: -aCostas, cam: null };
  return { v: null, cam: null };
}
/** joelho em pé visto de frente (FPPA): positivo = para dentro, negativo = para fora */
function scFppa(q, j, t, meioX) {
  if (!q || !j || !t || t[1] === q[1]) return null;
  const v1 = [q[0] - j[0], q[1] - j[1]],
    v2 = [t[0] - j[0], t[1] - j[1]];
  const n = Math.hypot(...v1) * Math.hypot(...v2);
  if (!n) return null;
  const ang = scGraus(Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / n))));
  const xLinha = q[0] + ((t[0] - q[0]) * (j[1] - q[1])) / (t[1] - q[1]);
  const lado = Math.sign(meioX - q[0]) || 1;
  return ((j[0] - xLinha) * lado > 0 ? 1 : -1) * (180 - ang);
}
/** medidas de uma foto de frente ou de costas (em termos da imagem) */
function scFrontal(f, vista) {
  const P = PS_P;
  const oE = scPt(f, P.ombroE),
    oD = scPt(f, P.ombroD),
    qE = scPt(f, P.quadrilE),
    qD = scPt(f, P.quadrilD),
    tE = scPt(f, P.tornE),
    tD = scPt(f, P.tornD),
    orE = scPt(f, SC_ORELHA.E, 0.2),
    orD = scPt(f, SC_ORELHA.D, 0.2);
  const r = { ombros: scInclina(oE, oD), pelve: scInclina(qE, qD), cabecaLat: scInclina(orE, orD), desvio: null };
  const mo = oE && oD ? scMeio(oE, oD) : null,
    mt = tE && tD ? scMeio(tE, tD) : null;
  if (mo && mt) {
    const larg = Math.abs(oE[0] - oD[0]);
    // positivo = tronco para a direita da imagem
    if (larg > 1) r.desvio = ((mo[0] - mt[0]) / larg) * 100;
  }
  if (vista === 'frente' && qE && qD) {
    const meio = (qE[0] + qD[0]) / 2;
    // cada perna pelos pontos dela; o nome vem da posição na imagem (de frente, a direita da imagem é a perna esquerda)
    const pernas = [
      [qE, scPt(f, P.joelhoE), tE],
      [qD, scPt(f, P.joelhoD), tD],
    ].map(([q, j, t]) => ({ x: q[0], v: scFppa(q, j, t, meio) }));
    pernas.forEach((p) => (r[p.x > meio ? 'joelhoE' : 'joelhoD'] = p.v));
  }
  const ok = [oE, oD, qE, qD, tE, tD].filter(Boolean).length;
  return { ...r, vis: ok / 6 };
}
/** medidas de uma foto de lado, com o sinal "para a frente" (para onde o nariz aponta) */
function scLateral(f) {
  const P = PS_P;
  const nariz = scPt(f, P.nariz, 0.2);
  const orelha = scMeio(scPt(f, SC_ORELHA.E, 0.2), scPt(f, SC_ORELHA.D, 0.2));
  const ombro = scMeio(scPt(f, P.ombroE), scPt(f, P.ombroD));
  const quadril = scMeio(scPt(f, P.quadrilE), scPt(f, P.quadrilD));
  const joelho = scMeio(scPt(f, P.joelhoE), scPt(f, P.joelhoD));
  const torn = scMeio(scPt(f, P.tornE), scPt(f, P.tornD));
  const r = { cabecaFrente: null, tronco: null, quadrilFrente: null, joelhoLado: null, dir: 0 };
  if (!nariz || !orelha) return { ...r, vis: 0 };
  const dir = Math.sign(nariz[0] - orelha[0]) || 1;
  r.dir = dir;
  // ângulo de baixo para cima com a vertical, positivo quando o ponto de cima está à frente
  const frente = (baixo, cima) =>
    baixo && cima && baixo[1] > cima[1] ? scGraus(Math.atan2((cima[0] - baixo[0]) * dir, baixo[1] - cima[1])) : null;
  r.cabecaFrente = frente(ombro, orelha);
  r.tronco = frente(quadril, ombro);
  r.quadrilFrente = frente(torn, quadril);
  if (quadril && joelho && torn && torn[1] !== quadril[1]) {
    const v1 = [quadril[0] - joelho[0], quadril[1] - joelho[1]],
      v2 = [torn[0] - joelho[0], torn[1] - joelho[1]];
    const n = Math.hypot(...v1) * Math.hypot(...v2);
    if (n) {
      const ang = scGraus(Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / n))));
      const xLinha = quadril[0] + ((torn[0] - quadril[0]) * (joelho[1] - quadril[1])) / (torn[1] - quadril[1]);
      // joelho atrás da linha quadril-tornozelo = estendido demais (positivo); à frente = dobrado (negativo)
      r.joelhoLado = ((joelho[0] - xLinha) * dir < 0 ? 1 : -1) * (180 - ang);
    }
  }
  const ok = [orelha, ombro, quadril, joelho, torn].filter(Boolean).length;
  return { ...r, vis: ok / 5 };
}
const scMedia = (...v) => {
  const a = v.filter((x) => x != null && isFinite(x));
  return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
};
/** junta as 4 fotos. fotos: { frente, esq, dir, costas } com { p }. Devolve { m, por, cam, avisos } */
function scAnalisar(fotos) {
  const fr = fotos.frente ? scFrontal(fotos.frente, 'frente') : null;
  const co = fotos.costas ? scFrontal(fotos.costas, 'costas') : null;
  const le = fotos.esq ? scLateral(fotos.esq) : null;
  const ld = fotos.dir ? scLateral(fotos.dir) : null;
  const m = {};
  const avisos = [];
  // foto que não mostra o corpo inteiro (ex.: de frente cortada na cintura) não entra nos ombros, no quadril e no
  // desvio quando a outra está completa: o modelo chuta os pontos que faltam e a média sai errada
  const frOk = !!fr && fr.vis >= 0.8,
    coOk = !!co && co.vis >= 0.8;
  const fU = fr && (frOk || !coOk) ? fr : null,
    cU = co && (coOk || !frOk) ? co : null;
  const ombros = scCombina(fU ? fU.ombros : null, cU ? cU.ombros : null);
  const pelve = scCombina(fU ? fU.pelve : null, cU ? cU.pelve : null);
  const cab = scCombina(fr ? fr.cabecaLat : null, co ? co.cabecaLat : null);
  m.ombros = ombros.v;
  m.pelve = pelve.v;
  m.cabecaLat = cab.v;
  // deslocamento: de frente, direita da imagem = esquerda da pessoa; de costas, o contrário. Positivo = para a esquerda
  m.desvio = scMedia(fU ? fU.desvio : null, cU && cU.desvio != null ? -cU.desvio : null);
  m.joelhoE = fr ? (fr.joelhoE ?? null) : null;
  m.joelhoD = fr ? (fr.joelhoD ?? null) : null;
  // nas fotos de lado a pessoa olha para lados opostos: a média cancela o celular torto
  ['cabecaFrente', 'tronco', 'quadrilFrente', 'joelhoLado'].forEach((k) => (m[k] = scMedia(le && le[k], ld && ld[k])));
  const cam = scMedia(ombros.cam, pelve.cam);
  if (cam != null && Math.abs(cam) > 3)
    avisos.push(
      `O celular estava inclinado uns ${Math.round(Math.abs(cam))}° nas fotos de frente e de costas. O app descontou isso, mas da próxima vez deixe o celular reto, apoiado.`,
    );
  if (le && ld && le.dir && ld.dir && le.dir === ld.dir)
    avisos.push('As duas fotos de lado parecem viradas para o mesmo lado. Confira se trocou uma pela outra.');
  if (!fr || fr.vis < 0.8)
    avisos.push(
      `Na foto de frente o app não achou o corpo inteiro, dos ombros aos tornozelos.${fr && coOk ? ' Os ombros e o quadril foram medidos só pela foto de costas.' : ''}`,
    );
  if (!co || co.vis < 0.8)
    avisos.push(
      `Na foto de costas o app não achou o corpo inteiro, dos ombros aos tornozelos.${co && frOk ? ' Os ombros e o quadril foram medidos só pela foto de frente.' : ''}`,
    );
  if ((le ? le.vis : 0) < 0.8 && (ld ? ld.vis : 0) < 0.8)
    avisos.push('Nas fotos de lado o app não achou o corpo inteiro, da orelha ao tornozelo.');
  Object.keys(m).forEach((k) => typeof m[k] === 'number' && (m[k] = Math.round(m[k] * 10) / 10));
  return {
    m,
    por: { frente: fr, costas: co, esq: le, dir: ld },
    cam: cam == null ? null : Math.round(cam * 10) / 10,
    avisos,
  };
}
/** nota de 0 a 100: média dos pontos das medidas de cada grupo (ok 100, atenção 65, fora 30) */
function scNotas(m) {
  const grupo = (g) => {
    const ks = SC_ORDEM.filter((k) => SC_REF[k].grupo === g && m[k] != null && isFinite(m[k]));
    if (!ks.length) return null;
    return Math.round(ks.reduce((s, k) => s + SC_PONTOS[scNivel(k, m[k])], 0) / ks.length);
  };
  const frontal = grupo('frontal'),
    lateral = grupo('lateral');
  // simetria: diferença entre os dois joelhos de frente
  const dj = m.joelhoE != null && m.joelhoD != null ? Math.abs(m.joelhoE - m.joelhoD) : null;
  const simetria = dj == null ? null : Math.round(Math.max(30, Math.min(100, 100 - Math.max(0, dj - 3) * 7)));
  const c = m.corpo && !m.corpo.duvidosa ? m.corpo : {};
  const gordura = c.gordura != null ? scNotaGordura(c.gordura, c.sexo) : null;
  const musculo = c.ffmi != null ? scNotaMusculo(c.ffmi, c.sexo) : null;
  const postura = [frontal, lateral, simetria].filter((x) => x != null);
  const partes = [...postura, gordura, musculo].filter((x) => x != null);
  const total = partes.length ? Math.round(partes.reduce((s, x) => s + x, 0) / partes.length) : null;
  return { total, frontal, lateral, simetria, gordura, musculo };
}
/* ---- composição corporal pela silhueta ----
   A máscara do corpo (MediaPipe) dá a largura da cintura e do quadril de frente e a profundidade de lado. A altura informada
   dá a escala (cm por pixel). Cintura e quadril viram elipses (Ramanujan) e a gordura sai da Massa Gorda Relativa,
   RFM = 64 − 20 × altura/cintura (+12 nas mulheres), validada contra DXA (Woolcott e Bergman, 2018). Com o peso, sai a
   massa magra e o índice de massa magra (FFMI, kg/m²). mk: { d: 0/1 por pixel, w, h } */
// distância de um ponto ao segmento a-b
function scDistSeg(x, y, a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const t = dx || dy ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}
// braços da foto (ombro-cotovelo e cotovelo-punho), para não somar braço na cintura
function scBracos(f, raio) {
  const P = PS_P,
    seg = [];
  [
    [P.ombroE, P.cotoveloE, P.punhoE],
    [P.ombroD, P.cotoveloD, P.punhoD],
  ].forEach(([o, c, pu]) => {
    const O = scPt(f, o, 0.2),
      C = scPt(f, c, 0.2),
      U = scPt(f, pu, 0.2);
    if (O && C) seg.push([O, C]);
    // a mão continua depois do punho (uns 80% do antebraço): mão encostada na coxa não entra no quadril
    if (C && U) seg.push([C, [U[0] + (U[0] - C[0]) * 0.8, U[1] + (U[1] - C[1]) * 0.8]]);
  });
  return { seg, raio };
}
function scTrecho(mk, y, cx, br) {
  y = Math.round(y);
  let x = Math.round(cx);
  if (!mk || y < 0 || y >= mk.h || x < 0 || x >= mk.w) return null;
  const o = y * mk.w;
  if (!mk.d[o + x]) {
    let achou = false;
    for (let k = 1; k < mk.w * 0.04 && !achou; k++) {
      if (x - k >= 0 && mk.d[o + x - k]) ((x -= k), (achou = true));
      else if (x + k < mk.w && mk.d[o + x + k]) ((x += k), (achou = true));
    }
    if (!achou) return null;
  }
  let a = x,
    b = x;
  while (a > 0 && mk.d[o + a - 1]) a--;
  while (b < mk.w - 1 && mk.d[o + b + 1]) b++;
  // braço encostado ou cotovelo para fora do tronco: corta das pontas o que é braço
  if (br && br.seg.length) {
    const ehBraco = (x) => br.seg.some(([p, q]) => scDistSeg(x, y, p, q) < br.raio);
    while (a < b && ehBraco(a)) a++;
    while (b > a && ehBraco(b)) b--;
  }
  return { y, a, b, l: b - a + 1 };
}
// altura da pessoa na foto, em pixels: do alto da cabeça (máscara) até o calcanhar ou a ponta do pé (pontos do corpo).
// O pé some da máscara em piso escuro; por isso o chão vem dos pontos, e a máscara só dá o topo da cabeça.
function scEstaturaPx(f) {
  const e = scEstatura(f.mk);
  if (!e) return null;
  const pes = [29, 30, 31, 32].map((i) => scPt(f, i, 0.3)).filter(Boolean);
  const chao = pes.length ? Math.max(...pes.map((q) => q[1])) : null;
  if (e.top <= 2) return null; // cabeça cortada na foto
  const bot = chao != null ? Math.max(chao, e.bot) : e.bot;
  if (chao == null || bot >= f.mk.h - 2) return null; // pé fora da foto
  return { top: e.top, bot, px: bot - e.top + 1 };
}
function scEstatura(mk) {
  let top = -1,
    bot = -1;
  for (let y = 0; y < mk.h; y++) {
    let n = 0;
    const o = y * mk.w;
    for (let x = 0; x < mk.w; x++) n += mk.d[o + x];
    if (n > 2) {
      if (top < 0) top = y;
      bot = y;
    }
  }
  return top < 0 ? null : { top, bot, px: bot - top + 1 };
}
// perímetro da elipse pelos dois diâmetros (Ramanujan)
function scElipse(larg, prof) {
  const a = larg / 2,
    b = prof / 2;
  return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
}
// ombro e quadril de uma foto: altura (y) e meio (x)
function scTorso(f) {
  const P = PS_P;
  const o = scMeio(scPt(f, P.ombroE), scPt(f, P.ombroD)),
    q = scMeio(scPt(f, P.quadrilE), scPt(f, P.quadrilD));
  return o && q && q[1] > o[1] ? { yO: o[1], yQ: q[1], L: q[1] - o[1], x: q[0], xO: o[0] } : null;
}
// cintura: a parte mais fina entre 45% e 95% do caminho ombro-quadril; quadril: a parte mais larga perto da articulação
function scFaixas(mk, t, cxFn, fixo, br) {
  const linha = (fr) => {
    const y = t.yO + fr * t.L;
    return { fr, r: scTrecho(mk, y, cxFn(fr), br) };
  };
  let cint = null,
    quad = null;
  if (fixo) {
    // de lado: na mesma altura relativa achada de frente
    cint = linha(fixo.cint).r;
    for (let fr = fixo.quad - 0.12; fr <= fixo.quad + 0.12; fr += 0.01) {
      const r = linha(fr).r;
      if (r && (!quad || r.l > quad.r.l)) quad = { fr, r };
    }
    return { cint: cint ? { fr: fixo.cint, r: cint } : null, quad };
  }
  for (let fr = 0.45; fr <= 0.95; fr += 0.01) {
    const r = linha(fr).r;
    if (r && (!cint || r.l < cint.r.l)) cint = { fr, r };
  }
  for (let fr = 0.9; fr <= 1.35; fr += 0.01) {
    const r = linha(fr).r;
    if (r && (!quad || r.l > quad.r.l)) quad = { fr, r };
  }
  return { cint, quad };
}
// gordura pelo IMC (Deurenberg et al., 1991), só para conferir se a medida das fotos faz sentido
function scDeurenberg(peso, altura, idade, sexo) {
  if (!peso || !altura) return null;
  const imc = peso / (altura / 100) ** 2;
  return 1.2 * imc + 0.23 * (idade || 30) - 10.8 * (sexo === 'M' ? 1 : 0) - 5.4;
}
/** confere a composição: cintura ÷ altura fora do possível, ou gordura muito longe da esperada pelo IMC, é medida ruim */
function scConfere(c) {
  if (!c) return { ok: false };
  if (c.rcest < 0.33 || c.rcest > 0.85) return { ok: false, motivo: 'cintura' };
  const esp = scDeurenberg(c.peso, c.altura, c.idade, c.sexo);
  if (esp != null && Math.abs(c.gordura - esp) > 12) return { ok: false, motivo: 'imc', esperado: esp };
  return { ok: true, esperado: esp };
}
/** fr: { p, mk } de frente; lados: [{ p, mk }]; altura em cm; sexo 'F' | 'M'; peso em kg e idade (opcionais) */
function scCorpo(fr, lados, altura, sexo, peso, idade) {
  if (!fr || !fr.mk || !altura || !(sexo === 'F' || sexo === 'M')) return null;
  const tF = scTorso(fr),
    eF = scEstaturaPx(fr);
  if (!tF || !eF) return null;
  const cmF = altura / eF.px;
  const xF = (fx) => tF.xO + (tF.x - tF.xO) * Math.min(1, fx);
  const fF = scFaixas(fr.mk, tF, xF, null, scBracos(fr, eF.px * 0.028));
  if (!fF.cint || !fF.quad) return null;
  const linhas = { frente: { cint: fF.cint.r, quad: fF.quad.r } };
  const profC = [],
    profQ = [];
  (lados || []).forEach((l, i) => {
    const t = l && l.mk ? scTorso(l) : null,
      e = l && l.mk ? scEstaturaPx(l) : null;
    if (!t || !e) return;
    const cm = altura / e.px;
    const f = scFaixas(
      l.mk,
      t,
      (fx) => t.xO + (t.x - t.xO) * Math.min(1, fx),
      { cint: fF.cint.fr, quad: fF.quad.fr },
      scBracos(l, e.px * 0.028),
    );
    if (f.cint) profC.push(f.cint.r.l * cm);
    if (f.quad) profQ.push(f.quad.r.l * cm);
    linhas['lado' + i] = { cint: f.cint ? f.cint.r : null, quad: f.quad ? f.quad.r : null };
  });
  if (!profC.length || !profQ.length) return null;
  const media = (v) => v.reduce((a, b) => a + b, 0) / v.length;
  const cintura = scElipse(fF.cint.r.l * cmF, media(profC));
  const quadril = scElipse(fF.quad.r.l * cmF, media(profQ));
  const g = Math.max(3, Math.min(60, (sexo === 'F' ? 76 : 64) - (20 * altura) / cintura));
  const r = {
    sexo,
    altura,
    peso: peso || null,
    idade: idade || null,
    estaturaPx: eF.px,
    cintura,
    quadril,
    gordura: g,
    rcest: cintura / altura,
    rcq: cintura / quadril,
    magra: null,
    gorda: null,
    ffmi: null,
  };
  if (peso) {
    r.gorda = (peso * g) / 100;
    r.magra = peso - r.gorda;
    r.ffmi = r.magra / (altura / 100) ** 2;
  }
  Object.keys(r).forEach((k) => typeof r[k] === 'number' && (r[k] = Math.round(r[k] * 100) / 100));
  r.linhas = linhas;
  const cf = scConfere(r);
  r.duvidosa = !cf.ok;
  // quadril fora do possível (mão ou braço somados): não mostra quadril nem cintura ÷ quadril
  r.quadrilDuvidoso = r.rcq < (sexo === 'M' ? 0.75 : 0.62) || r.quadril / altura > 0.7;
  return r;
}
// faixas de gordura do ACE (atleta, em forma, média, acima): 100 até "em forma", cai até 70 na média e até 30 depois
function scNotaGordura(g, sexo) {
  if (g == null) return null;
  const [lo, bom, med, alto] = sexo === 'F' ? [14, 24, 31, 42] : [6, 17, 24, 35];
  if (g < lo) return 75;
  if (g <= bom) return 100;
  if (g <= med) return Math.round(100 - (30 * (g - bom)) / (med - bom));
  return Math.round(Math.max(30, 70 - (40 * (g - med)) / (alto - med)));
}
// índice de massa magra: 100 a partir de 20 (homens) ou 17 (mulheres), 40 em 16 ou 13
function scNotaMusculo(ffmi, sexo) {
  if (ffmi == null) return null;
  const [baixo, bom] = sexo === 'F' ? [13, 17] : [16, 20];
  return Math.round(Math.max(30, Math.min(100, 40 + (60 * (ffmi - baixo)) / (bom - baixo))));
}
// achados que pedem exercício, em ordem de importância
function scAchados(m) {
  const ruim = (k) => ['atencao', 'fora'].includes(scNivel(k, m[k]));
  const a = [];
  if (ruim('cabecaFrente') && m.cabecaFrente > 0) a.push('cabeca');
  if (ruim('tronco') && m.tronco > 0) a.push('ombroFrente');
  if (ruim('ombros')) a.push('ombros');
  if (ruim('pelve') || ruim('desvio')) a.push('pelve');
  if ((ruim('joelhoE') && m.joelhoE > 0) || (ruim('joelhoD') && m.joelhoD > 0)) a.push('valgo');
  if (ruim('joelhoLado') && m.joelhoLado > 0) a.push('hiper');
  if (ruim('quadrilFrente') || (ruim('tronco') && m.tronco < 0)) a.push('sway');
  const n = scNotas(m);
  if ((n.gordura != null && n.gordura < 70) || (n.musculo != null && n.musculo < 70)) a.push('composicao');
  return a;
}
/** inclinação do celular em pé pela gravidade (devicemotion). Android e iPhone dão o sinal ao contrário; o sinal de y
 *  acerta os dois. roll: giro para os lados (0 = reto); pitch: deitado para trás ou para a frente. null se estiver deitado */
function scNivelGrav(x, y, z) {
  const ay = Math.abs(y);
  if (ay < 3) return null;
  const s = y >= 0 ? 1 : -1;
  return { roll: (Math.atan2(-x * s, ay) * 180) / Math.PI, pitch: (Math.atan2(z * s, ay) * 180) / Math.PI };
}
/* scan:puro:fim */

const SC_FOTO_INFO = {
  frente: {
    nome: 'De frente',
    dica: 'Com short de compressão e top (ou sem camisa). De frente para o celular, olhando para a frente. Pés afastados na largura do quadril, braços um pouco afastados do corpo, sem encostar na cintura.',
  },
  esq: {
    nome: 'Lado esquerdo',
    dica: 'Vire o lado esquerdo do corpo para o celular. Olhe para a frente (não para o celular), braços soltos.',
  },
  dir: {
    nome: 'Lado direito',
    dica: 'Vire o lado direito do corpo para o celular. Olhe para a frente (não para o celular), braços soltos.',
  },
  costas: {
    nome: 'De costas',
    dica: 'De costas para o celular, mesma posição da foto de frente, com os braços sem encostar na cintura. Cabelo preso, se for comprido.',
  },
};
const SC_EXPLICA = {
  ombros:
    'Diferença de altura entre os dois ombros. Um pouco de diferença é comum, principalmente no lado do braço dominante.',
  pelve:
    'Diferença de altura entre os dois lados do quadril. Pode vir de diferença de força entre os lados, do jeito de ficar em pé ou de diferença no comprimento das pernas.',
  cabecaLat: 'Quanto a cabeça pende para um dos ombros.',
  desvio: 'Quanto o tronco fica deslocado para um lado em relação aos pés, em % da largura dos ombros.',
  joelhoE: 'Alinhamento do joelho esquerdo visto de frente, em pé. Para dentro é o joelho em X; para fora, em O.',
  joelhoD: 'Alinhamento do joelho direito visto de frente, em pé. Para dentro é o joelho em X; para fora, em O.',
  cabecaFrente:
    'Quanto a orelha fica à frente do ombro, visto de lado (média dos dois lados). A cabeça à frente aumenta a carga no pescoço e se associa a dor no pescoço.',
  tronco:
    'Quanto o ombro fica à frente (ou atrás) do quadril, visto de lado. Ombro à frente costuma vir junto com costas arredondadas.',
  quadrilFrente:
    'Quanto o quadril fica à frente do tornozelo. Um pouco à frente é o normal; muito à frente é a postura de "quadril empurrado", com o tronco jogado para trás.',
  joelhoLado:
    'Visto de lado, em pé. Estendido demais (para trás) sobrecarrega a parte de trás do joelho; dobrado pode indicar encurtamento.',
};
const scFmt = (k, v) => {
  if (v == null || !isFinite(v)) return '–';
  const a = f1(Math.abs(v), 1) + SC_REF[k].un;
  // positivo = lado esquerdo mais alto (na cabeça, orelha esquerda mais alta = cabeça pendendo para a direita)
  if (k === 'cabecaLat') return Math.abs(v) < 0.5 ? 'Reta' : `${a} para a ${v > 0 ? 'direita' : 'esquerda'}`;
  if (k === 'ombros' || k === 'pelve')
    return Math.abs(v) < 0.5 ? 'Nivelado' : `${a}, ${v > 0 ? 'esquerdo mais alto' : 'direito mais alto'}`;
  if (k === 'desvio') return Math.abs(v) < 1 ? 'Centrado' : `${a} para a ${v > 0 ? 'esquerda' : 'direita'}`;
  if (k === 'joelhoE' || k === 'joelhoD')
    return Math.abs(v) < 1 ? 'Alinhado' : `${a} ${v > 0 ? 'para dentro' : 'para fora'}`;
  if (k === 'cabecaFrente') return `${a} ${v >= 0 ? 'à frente' : 'atrás'}`;
  if (k === 'tronco') return `${a} ${v >= 0 ? 'ombro à frente' : 'ombro atrás'}`;
  if (k === 'quadrilFrente') return `${a} ${v >= 0 ? 'à frente' : 'atrás'}`;
  if (k === 'joelhoLado') return Math.abs(v) < 1 ? 'Reto' : `${a} ${v > 0 ? 'estendido demais' : 'dobrado'}`;
  return a;
};
// exercícios do plano, por achado (o treinador escolhe e edita antes de enviar)
const SC_EXERCICIOS = {
  cabeca: {
    titulo: 'Cabeça à frente',
    itens: [
      ['Retração do queixo (queixo para trás, sem olhar para baixo)', '3 × 10, segurando 5 s'],
      ['Extensão da coluna torácica no rolo de espuma', '2 × 10'],
      ['Remada com faixa elástica', '3 × 15'],
    ],
  },
  ombroFrente: {
    titulo: 'Ombros e costas arredondados',
    itens: [
      ['Alongamento de peitoral no batente da porta', '3 × 30 s'],
      ['Y-T-W deitado de bruços', '2 × 8 de cada'],
      ['Face pull com faixa elástica', '3 × 15'],
    ],
  },
  ombros: {
    titulo: 'Ombros desnivelados',
    itens: [
      ['Remada unilateral com halter, começando pelo lado mais fraco', '3 × 12'],
      ['Caminhada do fazendeiro com peso em uma mão', '3 × 30 m de cada lado'],
    ],
  },
  pelve: {
    titulo: 'Quadril desnivelado e tronco para o lado',
    itens: [
      ['Prancha lateral', '3 × 30 s de cada lado'],
      ['Abdução de quadril deitado de lado', '3 × 15 de cada lado'],
      ['Ponte de glúteo em uma perna', '3 × 10 de cada lado'],
    ],
  },
  valgo: {
    titulo: 'Joelho para dentro',
    itens: [
      ['Agachamento com mini band nos joelhos', '3 × 12'],
      ['Caminhada lateral com mini band', '3 × 12 passos para cada lado'],
      ['Descida do degrau em uma perna, devagar, com o joelho alinhado ao pé', '3 × 8 de cada lado'],
    ],
  },
  hiper: {
    titulo: 'Joelho estendido demais',
    itens: [
      ['Stiff com halteres, leve', '3 × 10'],
      ['Ficar em pé com o joelho destravado (leve dobra), no dia a dia', 'Lembrete'],
    ],
  },
  composicao: {
    titulo: 'Composição corporal',
    itens: [
      ['Treino de força para o corpo todo', '2 a 3 vezes por semana'],
      ['Aeróbio moderado (caminhada, bike, corrida leve)', '150 a 300 min por semana'],
      ['Acompanhamento com nutricionista', 'Para a alimentação'],
    ],
  },
  sway: {
    titulo: 'Quadril empurrado para a frente',
    itens: [
      ['Dead bug', '3 × 8 de cada lado'],
      ['Prancha frontal', '3 × 30 s'],
      ['Ponte de glúteo', '3 × 12'],
    ],
  },
};
const SC_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2"/><circle cx="12" cy="7.5" r="1.6"/><path d="M12 10v5M9 18l3-3 3 3M8.5 11.5h7"/></svg>';
const SC_RODAPE =
  '<p class="tiny dim" style="margin-top:12px">Referências: linha de prumo de Kendall; Singla e Veqar (2017) e Mahmoud et al. (2019) para a cabeça à frente; Sheikhhoseini et al. (2018) para os exercícios de correção; Swain et al. (2020) para os limites da postura como causa de dor; Woolcott e Bergman (2018) para a Massa Gorda Relativa; faixas de gordura do American Council on Exercise.</p>';

/* ---------- pontos do corpo numa foto ---------- */
async function scImagem(arq) {
  const img = await new Promise((ok, erro) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => erro(new Error('Não foi possível abrir a foto.'));
    im.src = typeof arq === 'string' ? arq : URL.createObjectURL(arq);
  });
  const W = img.naturalWidth,
    H = img.naturalHeight;
  const sc = Math.min(1, 1280 / Math.max(W, H));
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * sc);
  cv.height = Math.round(H * sc);
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return cv;
}
async function scDetectar(cv) {
  const motor = await psMotor();
  let r = null;
  try {
    // foto solta: modo de imagem (no modo de vídeo o motor seguiria a pessoa da foto anterior)
    // com a máscara do corpo (silhueta), para medir cintura e quadril
    await motor.setOptions({ runningMode: 'IMAGE', outputSegmentationMasks: true });
    r = motor.detect(cv);
    const mm = r && r.segmentationMasks && r.segmentationMasks[0];
    if (mm) {
      const fl = mm.getAsFloat32Array();
      const d = new Uint8Array(fl.length);
      for (let i = 0; i < fl.length; i++) d[i] = fl[i] > 0.5 ? 1 : 0;
      r.mk = { d, w: mm.width, h: mm.height };
      r.segmentationMasks.forEach((x) => x.close && x.close());
    }
  } finally {
    await motor.setOptions({ runningMode: 'VIDEO', outputSegmentationMasks: false }).catch(() => {});
  }
  const lm = r && r.landmarks && r.landmarks[0];
  if (!lm) return null;
  // a máscara vem no tamanho da foto (se não vier, fica sem a composição)
  const mk = r.mk && r.mk.w === cv.width && r.mk.h === cv.height ? r.mk : null;
  return { p: lm.map((q) => [q.x * cv.width, q.y * cv.height, q.visibility ?? 1]), mk, w: cv.width, h: cv.height };
}
/* ---------- foto marcada no padrão da avaliação postural: simetrógrafo, linha de prumo e pontos anatômicos ---------- */
function scDesenha(cv, f, vista, an) {
  const W = Math.min(720, cv.width),
    sc = W / cv.width;
  const out = document.createElement('canvas');
  out.width = W;
  out.height = Math.round(cv.height * sc);
  const H = out.height;
  const ctx = out.getContext('2d');
  ctx.drawImage(cv, 0, 0, W, H);
  ctx.fillStyle = 'rgba(4,10,24,.38)';
  ctx.fillRect(0, 0, W, H);
  if (!f || !f.p) return out;
  const P = PS_P,
    m = an.m;
  const pt = (i) => {
    const p = scPt(f, i, 0.2);
    return p ? [p[0] * sc, p[1] * sc] : null;
  };
  const meio = (a, b) => (a && b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a || b || null);
  const COR = { ok: '#34d399', atencao: '#fbbf24', fora: '#f87171', info: '#7dd3fc' };
  const nivelCor = (k, v) => COR[scNivel(k, v)];
  const frontal = vista === 'frente' || vista === 'costas';
  // altura da pessoa na foto (do topo da cabeça estimado ao calcanhar) para a grade de 5 em 5 cm
  const nariz = pt(P.nariz),
    calc = [pt(29), pt(30), pt(31), pt(32)].filter(Boolean);
  const chao = calc.length ? Math.max(...calc.map((q) => q[1])) : H * 0.95;
  const ombroY = (meio(pt(P.ombroE), pt(P.ombroD)) || [0, H * 0.25])[1];
  const topo = nariz ? nariz[1] - (ombroY - nariz[1]) * 0.95 : H * 0.05;
  const passo = Math.max(8, (chao - topo) / 34);
  const tornoz = meio(pt(P.tornE), pt(P.tornD));
  const px = tornoz ? tornoz[0] : W / 2;
  // simetrógrafo: grade fina alinhada na linha de prumo, mais forte a cada 25 cm
  ctx.save();
  ctx.lineWidth = 1;
  for (let k = -40; k <= 40; k++) {
    const x = px + k * passo;
    if (x < 0 || x > W) continue;
    ctx.strokeStyle = k % 5 === 0 ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.09)';
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
    ctx.stroke();
  }
  for (let k = 0; chao - k * passo > 0; k++) {
    const y = chao - k * passo;
    ctx.strokeStyle = k % 5 === 0 ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.09)';
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
    ctx.stroke();
  }
  ctx.restore();
  // linha de prumo com o peso no chão
  ctx.save();
  ctx.strokeStyle = '#46d6ff';
  ctx.lineWidth = 2;
  ctx.shadowColor = 'rgba(70,214,255,.8)';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(px, 26);
  ctx.lineTo(px, chao);
  ctx.stroke();
  ctx.fillStyle = '#46d6ff';
  ctx.beginPath();
  ctx.moveTo(px - 7, chao);
  ctx.lineTo(px + 7, chao);
  ctx.lineTo(px, chao + 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // marcador de ponto anatômico: alvo com mira
  const alvo = (p, cor) => {
    if (!p) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p[0], p[1], 9, 0, 7);
    ctx.stroke();
    ctx.beginPath();
    [
      [-14, 0, -10, 0],
      [10, 0, 14, 0],
      [0, -14, 0, -10],
      [0, 10, 0, 14],
    ].forEach(([a, b, c, d]) => {
      ctx.moveTo(p[0] + a, p[1] + b);
      ctx.lineTo(p[0] + c, p[1] + d);
    });
    ctx.stroke();
    ctx.fillStyle = cor || '#fff';
    ctx.beginPath();
    ctx.arc(p[0], p[1], 4.5, 0, 7);
    ctx.fill();
    ctx.restore();
  };
  const linha = (a, b, cor, larg = 3, trac) => {
    if (!a || !b) return;
    ctx.save();
    ctx.strokeStyle = cor;
    ctx.lineWidth = larg;
    ctx.lineCap = 'round';
    if (trac) ctx.setLineDash(trac);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    ctx.restore();
  };
  // arco do ângulo entre a linha medida e a referência
  const arco = (c, r, a0, a1, cor) => {
    ctx.save();
    ctx.strokeStyle = cor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c[0], c[1], r, Math.min(a0, a1), Math.max(a0, a1));
    ctx.stroke();
    ctx.restore();
  };
  // etiquetas na margem, uma embaixo da outra, ligadas ao ponto por uma linha fina
  const etiquetas = [];
  const etiqueta = (p, txt, val, cor) => p && etiquetas.push({ p, txt, val, cor });
  const desenhaEtiquetas = () => {
    const lado = px < W / 2 ? 'dir' : 'esq';
    ctx.font = "700 21px 'Manrope', system-ui, sans-serif";
    const larg = Math.min(250, Math.max(...etiquetas.map((e) => ctx.measureText(e.txt).width), 0) + 40);
    ctx.font = "800 22px 'Manrope', system-ui, sans-serif";
    const largV = Math.max(...etiquetas.map((e) => ctx.measureText(e.val).width), 0) + 18;
    const wE = Math.min(W * 0.46, Math.max(larg, largV));
    const x0 = lado === 'dir' ? W - wE - 10 : 10;
    let ultimo = -1e9;
    etiquetas
      .sort((a, b) => a.p[1] - b.p[1])
      .forEach((e) => {
        let y = Math.max(e.p[1] - 26, ultimo + 8, 30);
        ultimo = y + 52;
        const ax = lado === 'dir' ? x0 : x0 + wE;
        linha(e.p, [ax, y + 26], 'rgba(255,255,255,.55)', 1.5);
        ctx.save();
        ctx.fillStyle = 'rgba(5,12,28,.86)';
        ctx.strokeStyle = 'rgba(255,255,255,.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x0, y, wE, 52, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = e.cor;
        ctx.fillRect(x0, y + 10, 4, 32);
        ctx.fillStyle = 'rgba(255,255,255,.7)';
        ctx.font = "600 15px 'Manrope', system-ui, sans-serif";
        ctx.fillText(e.txt, x0 + 14, y + 20);
        ctx.fillStyle = '#fff';
        ctx.font = "800 19px 'Manrope', system-ui, sans-serif";
        ctx.fillText(e.val, x0 + 14, y + 42);
        ctx.restore();
      });
  };
  if (frontal) {
    // pares bilaterais: orelhas, ombros, quadril, joelhos e tornozelos, cada um com a horizontal de referência
    const pares = [
      [SC_ORELHA.E, SC_ORELHA.D, 'cabecaLat', 'Cabeça'],
      [P.ombroE, P.ombroD, 'ombros', 'Ombros'],
      [P.quadrilE, P.quadrilD, 'pelve', 'Quadril'],
      [P.joelhoE, P.joelhoD, null, null],
      [P.tornE, P.tornD, null, null],
    ];
    // eixo do corpo: meio dos ombros, meio do quadril e meio dos tornozelos
    const mO = meio(pt(P.ombroE), pt(P.ombroD)),
      mQ = meio(pt(P.quadrilE), pt(P.quadrilD));
    linha(tornoz, mQ, 'rgba(255,255,255,.65)', 2, [6, 6]);
    linha(mQ, mO, 'rgba(255,255,255,.65)', 2, [6, 6]);
    // pernas: quadril, joelho e tornozelo de cada lado
    [
      [P.quadrilE, P.joelhoE, P.tornE],
      [P.quadrilD, P.joelhoD, P.tornD],
    ].forEach(([q, j, t]) => {
      const Q = pt(q),
        J = pt(j),
        T = pt(t);
      if (!Q || !J || !T || !mQ) return;
      const k = Q[0] > mQ[0] === (vista === 'frente') ? 'joelhoE' : 'joelhoD';
      const cor = vista === 'frente' && m[k] != null ? nivelCor(k, m[k]) : 'rgba(255,255,255,.8)';
      linha(Q, J, cor, 3);
      linha(J, T, cor, 3);
      if (vista === 'frente' && m[k] != null)
        etiqueta(J, k === 'joelhoE' ? 'Joelho esquerdo' : 'Joelho direito', scFmt(k, m[k]), cor);
    });
    // tronco: ombro e quadril de cada lado
    linha(pt(P.ombroE), pt(P.quadrilE), 'rgba(255,255,255,.55)', 2);
    linha(pt(P.ombroD), pt(P.quadrilD), 'rgba(255,255,255,.55)', 2);
    pares.forEach(([a, b, k, rot]) => {
      const A = pt(a),
        B = pt(b);
      if (!A || !B) return;
      const cor = k && m[k] != null ? nivelCor(k, m[k]) : 'rgba(255,255,255,.85)';
      const [e, d] = A[0] < B[0] ? [A, B] : [B, A];
      if (k) {
        // horizontal de referência saindo do ponto da esquerda e o arco até a linha medida
        linha([e[0] - 30, e[1]], [d[0] + 30, e[1]], 'rgba(255,255,255,.6)', 1.5, [5, 5]);
        const ang = Math.atan2(d[1] - e[1], d[0] - e[0]);
        arco(e, 34, 0, ang, cor);
      }
      linha(A, B, cor, k ? 3.5 : 2);
      alvo(A, cor);
      alvo(B, cor);
      if (k && m[k] != null) etiqueta(meio(A, B), rot, scFmt(k, m[k]), cor);
    });
    if (mO) {
      ctx.save();
      ctx.fillStyle = m.desvio != null ? nivelCor('desvio', m.desvio) : '#fff';
      ctx.translate(mO[0], mO[1]);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
      if (m.desvio != null)
        etiqueta(mO, 'Tronco em relação ao prumo', scFmt('desvio', m.desvio), nivelCor('desvio', m.desvio));
    }
  } else {
    // perfil: orelha, ombro, quadril (trocânter), joelho e tornozelo (maléolo) contra a linha de prumo
    const por = an.por[vista] || {};
    const orelha = meio(pt(SC_ORELHA.E), pt(SC_ORELHA.D)),
      ombro = meio(pt(P.ombroE), pt(P.ombroD)),
      quadril = meio(pt(P.quadrilE), pt(P.quadrilD)),
      joelho = meio(pt(P.joelhoE), pt(P.joelhoD));
    const pontos = [
      [orelha, 'cabecaFrente', 'Cabeça (orelha)'],
      [ombro, 'tronco', 'Ombro'],
      [quadril, 'quadrilFrente', 'Quadril'],
      [joelho, 'joelhoLado', 'Joelho'],
      [tornoz, null, null],
    ];
    // corrente de segmentos
    for (let i = 0; i < pontos.length - 1; i++) linha(pontos[i][0], pontos[i + 1][0], 'rgba(255,255,255,.75)', 2.5);
    pontos.forEach(([p, k, rot]) => {
      if (!p) return;
      const cor = k && por[k] != null ? nivelCor(k, por[k]) : 'rgba(255,255,255,.85)';
      // distância horizontal até a linha de prumo
      if (k) linha([px, p[1]], p, cor, 3);
      alvo(p, cor);
      if (k && por[k] != null) etiqueta(p, rot, scFmt(k, por[k]), cor);
    });
  }
  // cintura e quadril medidos (composição), como uma régua de paquímetro
  const corpo = m.corpo;
  const lin =
    corpo && corpo.linhas
      ? corpo.linhas[vista === 'frente' ? 'frente' : vista === 'esq' ? 'lado0' : vista === 'dir' ? 'lado1' : '']
      : null;
  if (lin)
    [
      ['cint', corpo.cintura],
      ['quad', corpo.quadril],
    ].forEach(([k]) => {
      const t = lin[k];
      if (!t || (k === 'quad' && corpo.quadrilDuvidoso)) return;
      const y = t.y * sc,
        a = t.a * sc,
        b = (t.b + 1) * sc;
      linha([a, y], [b, y], '#c084fc', 2.5);
      [a, b].forEach((x) => linha([x, y - 8], [x, y + 8], '#c084fc', 2.5));
    });
  desenhaEtiquetas();
  // cabeçalho com o nome da vista
  const nomes = { frente: 'Vista anterior', costas: 'Vista posterior', esq: 'Perfil esquerdo', dir: 'Perfil direito' };
  ctx.save();
  ctx.font = "800 18px 'Manrope', system-ui, sans-serif";
  const tw = ctx.measureText(nomes[vista]).width + 28;
  ctx.fillStyle = 'rgba(5,12,28,.85)';
  ctx.beginPath();
  ctx.roundRect(10, H - 46, tw, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#46d6ff';
  ctx.fillText(nomes[vista], 24, H - 23);
  ctx.restore();
  return out;
}

const scBlob = (cv) => new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.85));

/* ---------- análise na hora: laser passando, silhueta acendendo e o esqueleto aparecendo ---------- */
const scEspera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const scSemAnim = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// silhueta em ciano com linhas de varredura
function scMascaraCv(mk) {
  const c = document.createElement('canvas');
  c.width = mk.w;
  c.height = mk.h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(mk.w, mk.h);
  for (let i = 0; i < mk.d.length; i++)
    if (mk.d[i]) {
      const y = (i / mk.w) | 0,
        o = i * 4;
      img.data[o] = 70;
      img.data[o + 1] = 214;
      img.data[o + 2] = 255;
      img.data[o + 3] = y % 6 < 2 ? 140 : 55;
    }
  ctx.putImageData(img, 0, 0);
  return c;
}
function scFundo(el, cv) {
  const W = Math.min(720, cv.width),
    sc = W / cv.width;
  el.width = W;
  el.height = Math.round(cv.height * sc);
  const ctx = el.getContext('2d');
  ctx.drawImage(cv, 0, 0, el.width, el.height);
  ctx.fillStyle = 'rgba(4,10,24,.35)';
  ctx.fillRect(0, 0, el.width, el.height);
  return { ctx, sc, W: el.width, H: el.height };
}
async function scAnimar(el, cv, det) {
  const masc = det.mk ? scMascaraCv(det.mk) : null;
  const quadro = (f, laser, flash) => {
    const { ctx, sc, W, H } = scFundo(el, cv);
    const ly = H * f;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, ly);
    ctx.clip();
    if (masc) ctx.drawImage(masc, 0, 0, W, H);
    psEsqueleto(ctx, det.p, sc, null);
    ctx.restore();
    if (laser) {
      const g = ctx.createLinearGradient(0, ly - 60, 0, ly);
      g.addColorStop(0, 'rgba(70,214,255,0)');
      g.addColorStop(1, 'rgba(70,214,255,.5)');
      ctx.fillStyle = g;
      ctx.fillRect(0, ly - 60, W, 60);
      ctx.fillStyle = '#e6fbff';
      ctx.fillRect(0, ly - 2, W, 4);
    }
    if (flash) {
      ctx.fillStyle = `rgba(216,247,255,${flash})`;
      ctx.fillRect(0, 0, W, H);
    }
  };
  if (scSemAnim()) return quadro(1, false, 0);
  const dur = 1900;
  const t0 = performance.now();
  await new Promise((ok) => {
    const passo = (t) => {
      const f = Math.min(1, (t - t0) / dur);
      quadro(1 - (1 - f) * (1 - f), f < 1, 0);
      if (f < 1) requestAnimationFrame(passo);
      else ok();
    };
    requestAnimationFrame(passo);
  });
  // flash no fim, como a foto do scanner
  const t1 = performance.now();
  await new Promise((ok) => {
    const passo = (t) => {
      const f = Math.min(1, (t - t1) / 380);
      quadro(1, false, 0.75 * (1 - f));
      if (f < 1) requestAnimationFrame(passo);
      else ok();
    };
    requestAnimationFrame(passo);
  });
}
// o que a foto mostrou, para aparecer em lista enquanto analisa
function scAchouHTML(v, det) {
  const it = [];
  const n = det.p.filter((q) => q && (q[2] == null || q[2] >= 0.5)).length;
  it.push(`${n} pontos do corpo encontrados`);
  if (v === 'frente' || v === 'costas') {
    it.push('Altura dos ombros e do quadril marcada', 'Linha de prumo traçada');
    if (v === 'frente') it.push('Alinhamento dos joelhos medido');
  } else it.push('Orelha, ombro, quadril, joelho e tornozelo na linha de prumo');
  if (det.mk && v !== 'costas') it.push('Silhueta medida para a cintura e o quadril');
  return `<ul class="sc-achou">${it.map((t, i) => `<li style="animation-delay:${i * 0.18}s">${I.check}<span>${t}</span></li>`).join('')}</ul>`;
}

/** Só aceita a foto que dá para medir de verdade: corpo inteiro dentro do quadro, com folga na cabeça e nos pés, e
 *  cada ponto usado nas medidas visto com segurança. Devolve o motivo (para a pessoa corrigir) ou null se a foto serve. */
const SC_PARTES = [
  [[7, 8], 'a cabeça'],
  [[11, 12], 'os ombros'],
  [[23, 24], 'o quadril'],
  [[25, 26], 'os joelhos'],
  [[27, 28], 'os tornozelos'],
];
function scValidaFoto(det, vista) {
  if (!det || !det.p || !det.p.length)
    return 'Não achei ninguém na foto. Fique de corpo inteiro na frente do celular, com boa luz.';
  const { p } = det;
  const w = det.w || 1,
    h = det.h || 1;
  const visto = (i, v = 0.5) => p[i] && (p[i][2] == null || p[i][2] >= v);
  const frontal = vista === 'frente' || vista === 'costas';
  // de lado, cada parte vale pelo lado mais perto da câmera (o de trás fica escondido)
  const escolhe = (par) => {
    if (frontal) return par;
    const [a, b] = par;
    return [(p[a] ? (p[a][2] ?? 1) : 0) >= (p[b] ? (p[b][2] ?? 1) : 0) ? a : b];
  };
  const faltam = SC_PARTES.filter(([par]) => escolhe(par).some((i) => !visto(i))).map(([, n]) => n);
  // pontos chutados fora da foto: a foto cortou o corpo
  const usados = SC_PARTES.flatMap(([par]) => escolhe(par));
  const fora = (i) => !p[i] || p[i][0] < w * 0.01 || p[i][0] > w * 0.99 || p[i][1] < h * 0.01 || p[i][1] > h * 0.99;
  const pes = frontal ? [29, 30] : escolhe([29, 30]);
  const pesFora = pes.some((i) => !p[i] || p[i][1] > h * 0.995 || p[i][1] < 0);
  const ys = usados.filter((i) => p[i]).map((i) => p[i][1]);
  const orelhaY = Math.min(...escolhe([7, 8]).map((i) => (p[i] ? p[i][1] : Infinity)));
  const ombroY = Math.min(...escolhe([11, 12]).map((i) => (p[i] ? p[i][1] : Infinity)));
  // topo da cabeça estimado acima da orelha
  const topo = isFinite(orelhaY) && isFinite(ombroY) ? orelhaY - 0.75 * Math.max(0, ombroY - orelhaY) : null;
  if (pesFora || escolhe([27, 28]).some(fora))
    return 'Os pés não aparecem inteiros na foto. Afaste o celular ou deixe ele mais baixo, com um espaço abaixo dos pés.';
  if ((topo != null && topo < h * 0.005) || escolhe([7, 8]).some(fora))
    return 'A cabeça ficou cortada no alto da foto. Afaste o celular, deixando um espaço acima da cabeça.';
  if (usados.some(fora))
    return 'Parte do corpo ficou fora da foto, na lateral. Fique no meio da foto, de corpo inteiro.';
  if (faltam.length)
    return `Não deu para ver com segurança ${faltam.join(', ').replace(/, ([^,]*)$/, ' e $1')}. Use roupa justa, braços um pouco afastados do corpo e boa luz, e tire de novo.`;
  const alto = Math.max(...ys) - (topo != null ? topo : Math.min(...ys));
  if (alto < h * 0.4)
    return 'Você ficou longe demais e o corpo ficou pequeno na foto. Chegue o celular mais perto, até o corpo ocupar mais da metade da altura da foto, sem cortar a cabeça nem os pés.';
  return null;
}

/* ---------- câmera com temporizador e nível ---------- */
const SC_IC_X =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const SC_IC_TIMER =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/></svg>';
const SC_IC_GIRA =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5"/></svg>';
async function scCamera(vista, sexo) {
  // iPhone: a permissão do sensor precisa sair do toque no botão, antes de qualquer espera
  try {
    if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission)
      DeviceMotionEvent.requestPermission().catch(() => {});
  } catch {}
  return new Promise((pronto) => {
    const ov = document.createElement('div');
    ov.className = 'sc-cam';
    ov.innerHTML = `<div class="sc-cam-tela"><video playsinline muted autoplay></video>
        <div class="sc-cam-nivel" id="sc-niv"><i></i><b></b><i></i></div>
        <div class="sc-cam-cont" id="sc-cont"></div></div>
      <div class="sc-cam-topo">
        <button type="button" class="sc-cam-bt" id="sc-c-x" aria-label="Fechar">${SC_IC_X}</button>
        <div class="sc-cam-tit"><b>${SC_FOTO_INFO[vista].nome}</b><span id="sc-niv-t">Deixe a linha do meio verde</span></div>
        <span class="sc-cam-bt sc-cam-vazio"></span>
      </div>
      <div class="sc-cam-base">
        <button type="button" class="sc-cam-bt sc-cam-tm" id="sc-c-t" aria-label="Temporizador">${SC_IC_TIMER}<small>10s</small></button>
        <button type="button" class="sc-cam-disp" id="sc-c-ok" aria-label="Tirar a foto"><i></i></button>
        <button type="button" class="sc-cam-bt" id="sc-c-g" aria-label="Trocar de câmera">${SC_IC_GIRA}</button>
        <p class="sc-cam-dica" id="sc-c-dica">Celular apoiado em pé, na altura do umbigo. Toque para começar a contagem.</p>
      </div>`;
    document.body.appendChild(ov);
    document.body.classList.add('sc-cam-on');
    const v = ov.querySelector('video');
    let stream = null,
      seg = 10,
      timer = null,
      frente = false,
      rr = 0,
      pp = 0,
      temSensor = false;
    const fim = (r) => {
      clearInterval(timer);
      window.removeEventListener('devicemotion', mov);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      document.body.classList.remove('sc-cam-on');
      ov.remove();
      pronto(r);
    };
    // nível pela gravidade (funciona com o celular em pé; o giroscópio em graus não serve nessa posição)
    const mov = (e) => {
      const g = e.accelerationIncludingGravity;
      if (!g || g.x == null || g.y == null) return;
      const n = scNivelGrav(g.x, g.y, g.z || 0);
      if (!n) return;
      temSensor = true;
      rr = rr * 0.8 + n.roll * 0.2;
      pp = pp * 0.8 + n.pitch * 0.2;
      const el = document.getElementById('sc-niv'),
        t = document.getElementById('sc-niv-t');
      if (!el) return;
      const reto = Math.abs(rr) <= 1.5,
        emPe = Math.abs(pp) <= 18;
      el.style.transform = `translate(-50%,-50%) rotate(${-rr}deg)`;
      el.classList.toggle('ok', reto && emPe);
      el.querySelector('b').textContent = reto ? '' : `${Math.round(Math.abs(rr))}°`;
      t.textContent = !emPe
        ? 'Deixe o celular em pé, sem deitar'
        : reto
          ? 'Celular reto'
          : 'Gire o celular até a linha ficar verde';
      t.classList.toggle('ok', reto && emPe);
    };
    window.addEventListener('devicemotion', mov);
    setTimeout(() => {
      if (!temSensor) {
        const n = document.getElementById('sc-niv');
        if (n) n.remove();
      }
    }, 2500);
    const abrir = () => {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      navigator.mediaDevices
        .getUserMedia({
          video: { facingMode: frente ? 'user' : 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        })
        .then((s) => {
          stream = s;
          v.srcObject = s;
          v.classList.toggle('espelho', frente);
        })
        .catch(() => {
          toast('Não foi possível abrir a câmera. Use a opção Foto da galeria.', true);
          fim(null);
        });
    };
    abrir();
    const tm = ov.querySelector('#sc-c-t');
    tm.onclick = () => {
      seg = seg === 10 ? 0 : seg === 0 ? 5 : 10;
      tm.querySelector('small').textContent = seg ? seg + 's' : 'Sem';
      tm.classList.toggle('desl', !seg);
    };
    ov.querySelector('#sc-c-g').onclick = () => {
      frente = !frente;
      abrir();
    };
    ov.querySelector('#sc-c-x').onclick = () => fim(null);
    const bip = (alto) => {
      try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const o = ac.createOscillator();
        o.frequency.value = alto ? 1320 : 880;
        o.connect(ac.destination);
        o.start();
        o.stop(ac.currentTime + 0.12);
      } catch {}
      try {
        if (navigator.vibrate) navigator.vibrate(alto ? 80 : 30);
      } catch {}
    };
    const tirar = () => {
      const cv = document.createElement('canvas');
      cv.width = v.videoWidth;
      cv.height = v.videoHeight;
      cv.getContext('2d').drawImage(v, 0, 0);
      ov.classList.add('flash');
      cv.toBlob((b) => setTimeout(() => fim(b), 180), 'image/jpeg', 0.92);
    };
    const disp = ov.querySelector('#sc-c-ok');
    disp.onclick = () => {
      // tocar de novo durante a contagem cancela
      if (timer) {
        clearInterval(timer);
        timer = null;
        ov.classList.remove('contando');
        document.getElementById('sc-cont').textContent = '';
        return;
      }
      if (!v.videoWidth) return;
      if (!seg) return tirar();
      let n = seg;
      const cont = document.getElementById('sc-cont');
      ov.classList.add('contando');
      cont.textContent = n;
      bip(false);
      timer = setInterval(() => {
        n--;
        if (n <= 0) {
          clearInterval(timer);
          timer = null;
          cont.textContent = '';
          bip(true);
          tirar();
          return;
        }
        cont.textContent = n;
        cont.classList.remove('pulsa');
        void cont.offsetWidth;
        cont.classList.add('pulsa');
        bip(false);
      }, 1000);
    };
  });
}

/* ---------- telas ---------- */
// scans antigos sem a conferência da composição: confere agora e tira da nota se a medida não faz sentido
function scPrepara(x) {
  const c = x && x.metricas && x.metricas.corpo;
  if (c && c.quadrilDuvidoso == null && c.rcq != null)
    c.quadrilDuvidoso = c.rcq < (c.sexo === 'M' ? 0.75 : 0.62) || c.quadril / c.altura > 0.7;
  if (c && c.duvidosa == null) {
    c.duvidosa = !scConfere(c).ok;
    if (c.duvidosa) x.pontuacao = scNotas(x.metricas);
  }
  return x;
}
async function scListar(alunoId) {
  const { data } = await sb
    .from('nx_scan')
    .select('*')
    .eq('aluno_id', alunoId)
    .order('criado_em', { ascending: false })
    .limit(40);
  return (data || []).map(scPrepara);
}
async function scUrls(x) {
  const urls = {};
  await Promise.all(
    (x.fotos || []).map(async (q) => {
      const { data } = await sb.storage.from('nx-fotos').createSignedUrl(q.path, 3600);
      if (data && data.signedUrl) urls[q.path] = data.signedUrl;
    }),
  );
  return urls;
}
// composição corporal da última avaliação física (o scan não estima gordura nem músculo por foto)
async function scComposicao(alunoId) {
  try {
    const { data } = await sb
      .from('nx_avaliacoes')
      .select('*')
      .eq('aluno_id', alunoId)
      .order('data', { ascending: false })
      .limit(1);
    const a = data && data[0];
    if (!a) return null;
    const r = calcAval(a);
    return {
      data: a.data,
      peso: num(a.peso),
      gordura: r.gordura ?? null,
      magra: r.massa_magra ?? null,
      musculo: r.massa_muscular ?? null,
    };
  } catch {
    return null;
  }
}
function scAnel(n, tam = 132) {
  const r = tam / 2 - 9,
    c = 2 * Math.PI * r;
  const cor = n == null ? '#46d6ff' : n >= 80 ? '#22c55e' : n >= 60 ? '#f59e0b' : '#ef4444';
  return `<svg class="sc-anel" viewBox="0 0 ${tam} ${tam}" width="${tam}" height="${tam}"><circle cx="${tam / 2}" cy="${tam / 2}" r="${r}" fill="none" stroke="rgba(148,163,184,.22)" stroke-width="10"/>
    <circle cx="${tam / 2}" cy="${tam / 2}" r="${r}" fill="none" stroke="${cor}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${n == null ? c : c * (1 - n / 100)}" transform="rotate(-90 ${tam / 2} ${tam / 2})"/>
    <text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" fill="currentColor" font-size="${tam * 0.3}" font-weight="800">${n == null ? '–' : n}</text></svg>`;
}
function scNotaHTML(x, ant) {
  const p = x.pontuacao || {};
  const barra = (rot, v) =>
    v == null
      ? ''
      : `<div class="sc-sub"><div class="row between"><span>${rot}</span><b>${v}</b></div><div class="sc-barra"><i style="width:${v}%;background:${v >= 80 ? '#22c55e' : v >= 60 ? '#f59e0b' : '#ef4444'}"></i></div></div>`;
  const dif =
    ant && ant.pontuacao && ant.pontuacao.total != null && p.total != null ? p.total - ant.pontuacao.total : null;
  return `<div class="card sc-nota"><div class="sc-nota-l">${scAnel(p.total)}<span class="tiny dim">${p.gordura != null || p.musculo != null ? 'Nota do scan' : 'Nota da postura'}</span>${dif != null ? `<span class="small" style="color:${dif >= 0 ? '#22c55e' : '#f59e0b'}">${dif >= 0 ? '+' : ''}${dif} desde ${fmtDia(ant.criado_em)}</span>` : ''}</div>
    <div class="sc-nota-r">${barra('Frente e costas', p.frontal)}${barra('De lado', p.lateral)}${barra('Simetria dos joelhos', p.simetria)}${barra('Gordura', p.gordura)}${barra('Músculo', p.musculo)}</div></div>`;
}
const SC_CLASSE_G = (g, sx) => {
  const [lo, bom, med] = sx === 'F' ? [14, 24, 31] : [6, 17, 24];
  return g < lo ? 'Abaixo do essencial' : g <= bom ? 'Em forma' : g <= med ? 'Na média' : 'Acima da média';
};

/* ---------- relatório do scan (o mesmo para o aluno e para o treinador, e para baixar em PDF) ---------- */
const SC_AVISO =
  'Este relatório é informativo. As medidas são estimadas por inteligência artificial a partir de fotos feitas com o celular e dependem das condições das fotos. Para uma análise mais precisa, use roupa adequada (short de compressão e top, ou sem camisa), boa luz e o celular apoiado e reto; roupa larga, sombra e mudança de postura alteram o resultado. Servem como referência para acompanhar a sua evolução de um scan para o outro. Não são diagnóstico e não substituem a avaliação de um profissional de Educação Física ou de saúde. A composição corporal estimada tem margem de erro de alguns pontos percentuais; a medida de referência é a avaliação física feita pelo seu treinador.';
// faixas de gordura do ACE, para a régua colorida
const SC_FAIXAS_G = {
  F: {
    min: 10,
    max: 45,
    f: [
      [14, 'Essencial', '#46d6ff'],
      [21, 'Atleta', '#22c55e'],
      [25, 'Em forma', '#84cc16'],
      [32, 'Média', '#f59e0b'],
      [99, 'Acima', '#ef4444'],
    ],
  },
  M: {
    min: 2,
    max: 38,
    f: [
      [6, 'Essencial', '#46d6ff'],
      [14, 'Atleta', '#22c55e'],
      [18, 'Em forma', '#84cc16'],
      [25, 'Média', '#f59e0b'],
      [99, 'Acima', '#ef4444'],
    ],
  },
};
function scRegua(v, min, max, faixas, fmt) {
  const pos = (x) => Math.max(0, Math.min(100, ((x - min) / (max - min)) * 100));
  let ini = min;
  const segs = faixas
    .map(([ate, rot, cor]) => {
      const a = pos(ini),
        b = pos(Math.min(ate, max));
      ini = ate;
      return b > a ? `<i style="left:${a}%;width:${b - a}%;background:${cor}" title="${rot}"></i>` : '';
    })
    .join('');
  ini = min;
  const rots = faixas
    .map(([ate, rot]) => {
      const a = pos(ini),
        b = pos(Math.min(ate, max));
      ini = ate;
      return b - a >= 15 ? `<span style="left:${a}%;width:${b - a}%">${rot}</span>` : '';
    })
    .join('');
  return `<div class="sc-regua"><div class="sc-regua-b">${segs}<b style="left:${pos(v)}%"><em>${fmt(v)}</em></b></div><div class="sc-regua-r">${rots}</div></div>`;
}
function scRelatorioHTML(x, o = {}) {
  const p = x.pontuacao || {},
    m = x.metricas || {},
    k = m.corpo || null,
    ant = o.ant;
  const dif =
    ant && ant.pontuacao && ant.pontuacao.total != null && p.total != null ? p.total - ant.pontuacao.total : null;
  const barra = (rot, v) =>
    v == null
      ? ''
      : `<div class="sc-sub"><div class="row between"><span>${rot}</span><b>${v}</b></div><div class="sc-barra"><i style="width:${v}%;background:${v >= 80 ? '#22c55e' : v >= 60 ? '#f59e0b' : '#ef4444'}"></i></div></div>`;
  const dados = [
    k && k.altura ? f1(k.altura, 0) + ' cm' : '',
    k && k.peso ? f1(k.peso, 1) + ' kg' : '',
    k && k.idade ? k.idade + ' anos' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  // composição
  let comp = '';
  const c = o.comp;
  const aval =
    c && (c.gordura != null || c.magra != null)
      ? `<p class="sc-rel-ref">Avaliação física de ${fmtDia(c.data)}: ${[c.gordura != null ? f1(c.gordura, 1) + '% de gordura' : '', c.magra != null ? f1(c.magra, 1) + ' kg de massa magra' : '', c.peso != null ? f1(c.peso, 1) + ' kg' : ''].filter(Boolean).join(', ')}. É a medida de referência.</p>`
      : '';
  if (k && k.duvidosa)
    comp = `<section class="sc-rel-sec"><h3>Composição corporal</h3><p class="small">A medida da cintura nas fotos deste scan não ficou confiável${k.gordura != null ? ` (deu ${f1(k.gordura, 0)}% de gordura, longe do esperado para a altura e o peso)` : ''}, então a composição ficou de fora da nota. Costuma ser roupa larga (o ideal é short de compressão e top), braço encostado na cintura ou o pé cortado da foto. Repita o scan seguindo as dicas.</p>${S.staff && k.cintura ? `<p class="tiny dim" style="margin-top:6px">Medido: cintura ${f1(k.cintura, 0)} cm e quadril ${f1(k.quadril, 0)} cm.</p>` : ''}${aval}</section>`;
  else if (k) {
    const fx = SC_FAIXAS_G[k.sexo] || SC_FAIXAS_G.F;
    const tile = (rot, v, sub) =>
      v == null ? '' : `<div class="sc-tile"><span>${rot}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    comp = `<section class="sc-rel-sec"><h3>Composição corporal <span class="sc-est">estimada</span></h3>
      <div class="sc-gord"><div><b>${f1(k.gordura, 1)}<small>%</small></b><span>de gordura</span></div><span class="sc-pill">${SC_CLASSE_G(k.gordura, k.sexo)}</span></div>
      ${scRegua(k.gordura, fx.min, fx.max, fx.f, (v) => f1(v, 0) + '%')}
      <div class="sc-tiles">
        ${tile('Massa magra', k.magra != null ? f1(k.magra, 1) + ' kg' : null)}${tile('Massa gorda', k.gorda != null ? f1(k.gorda, 1) + ' kg' : null)}
        ${tile('Cintura', f1(k.cintura, 0) + ' cm')}${k.quadrilDuvidoso ? '' : tile('Quadril', f1(k.quadril, 0) + ' cm')}
        ${tile('Índice de massa magra', k.ffmi != null ? f1(k.ffmi, 1) : null, 'kg/m²')}${k.quadrilDuvidoso ? '' : tile('Cintura ÷ quadril', f1(k.rcq, 2))}
      </div>
      <p class="sc-rel-lbl">Cintura ÷ altura</p>
      ${scRegua(
        k.rcest,
        0.35,
        0.75,
        [
          [0.5, 'Saudável', '#22c55e'],
          [0.6, 'Atenção', '#f59e0b'],
          [9, 'Risco aumentado', '#ef4444'],
        ],
        (v) => f1(v, 2),
      )}
      ${aval}</section>`;
  } else if (aval) comp = `<section class="sc-rel-sec"><h3>Composição corporal</h3>${aval}</section>`;
  // postura: linhas compactas com o estado de cada medida
  const linha = (kk) => {
    if (m[kk] == null) return '';
    const n = scNivel(kk, m[kk]);
    return `<details class="sc-med"><summary><i class="sc-dot ${n}"></i><span>${SC_REF[kk].nome}</span><b>${scFmt(kk, m[kk])}</b></summary><p>${SC_EXPLICA[kk]}</p></details>`;
  };
  const fr = SC_ORDEM.filter((kk) => SC_REF[kk].grupo === 'frontal')
    .map(linha)
    .join('');
  const la = SC_ORDEM.filter((kk) => SC_REF[kk].grupo === 'lateral')
    .map(linha)
    .join('');
  const urls = o.urls || {};
  const fotos = (x.fotos || []).filter((q) => urls[q.path] || q.src);
  return `<article class="sc-rel" id="sc-rel">
    <header class="sc-rel-cab"><img src="/app/icons/simbolo.svg" alt=""><div><span>Nexos · Scan corporal</span><h2>${esc(o.nome || '')}</h2><p>${fmtDia(x.criado_em || new Date().toISOString())}${dados ? ' · ' + dados : ''}</p>${x.qualidade && x.qualidade.conferido_em ? '<p class="sc-conf-selo">Pontos conferidos pelo treinador</p>' : ''}</div></header>
    <section class="sc-rel-hero"><div class="sc-nota-l">${scAnel(p.total, 128)}<span>${p.gordura != null || p.musculo != null ? 'Nota do scan' : 'Nota da postura'}</span>${dif != null ? `<em style="color:${dif >= 0 ? '#22c55e' : '#f59e0b'}">${dif >= 0 ? '+' : ''}${dif} desde ${fmtDia(ant.criado_em)}</em>` : ''}</div>
      <div class="sc-nota-r">${barra('Frente e costas', p.frontal)}${barra('De lado', p.lateral)}${barra('Simetria dos joelhos', p.simetria)}${barra('Gordura', p.gordura)}${barra('Músculo', p.musculo)}</div></section>
    ${comp}
    <section class="sc-rel-sec"><h3>Postura</h3>
      ${fotos.length ? `<div class="sc-rel-fotos">${fotos.map((q) => `<figure><img src="${q.src || urls[q.path]}" alt=""><figcaption>${esc((SC_FOTO_INFO[q.vista] || {}).nome || '')}</figcaption></figure>`).join('')}</div>` : ''}
      ${fr ? `<p class="sc-rel-lbl">De frente e de costas</p><div class="sc-meds">${fr}</div>` : ''}
      ${la ? `<p class="sc-rel-lbl">De lado</p><div class="sc-meds">${la}</div>` : ''}
      <p class="sc-legenda"><i class="sc-dot ok"></i>Dentro do comum <i class="sc-dot atencao"></i>Atenção <i class="sc-dot fora"></i>Fora do comum</p>
    </section>
    ${o.extra || ''}
    <aside class="sc-rel-aviso"><b>Sobre este relatório</b><p>${SC_AVISO}</p></aside>
  </article>
  <button class="btn ghost block" id="sc-pdf" style="margin-top:12px">${I.ficha} Baixar o relatório em PDF</button>`;
}
// análise do treinador dentro do relatório (vai junto no PDF)
function scAnaliseHTML(x) {
  const pl = x.plano || [];
  if (!x.comentario && !pl.length && !x.proximo_em) return '';
  return `<section class="sc-rel-sec sc-rel-trein"><h3>Análise do treinador</h3>
    ${x.comentario ? `<p class="sc-rel-com">${esc(x.comentario)}</p>` : ''}
    ${pl.length ? `<p class="sc-rel-lbl">Plano de exercícios</p>${pl.map((g) => `<div class="sc-rel-pl"><b>${esc(g.titulo)}</b><ul class="sc-plano">${g.itens.map((i) => `<li><span>${esc(i[0])}</span><small>${esc(i[1])}</small></li>`).join('')}</ul></div>`).join('')}` : ''}
    ${x.proximo_em ? `<p class="sc-rel-prox">Próximo scan em <b>${fmtDia(x.proximo_em)}</b>. Repita com a mesma roupa, no mesmo lugar e na mesma hora do dia para comparar.</p>` : ''}
  </section>`;
}
// imprime só o relatório (no celular, Salvar como PDF)
function scBindPdf() {
  const b = document.getElementById('sc-pdf');
  if (!b) return;
  b.onclick = () => {
    // uma cópia do relatório solta no corpo da página: imprime só ela, do topo da folha
    // No Android, o aviso de "impressão terminou" chega antes de a página ser copiada para o PDF; por isso a cópia só
    // sai quando a pessoa volta a mexer no app (ou muda de tela). Na tela ela fica escondida.
    const velha = document.getElementById('sc-print');
    if (velha) velha.remove();
    const copia = document.getElementById('sc-rel').cloneNode(true);
    copia.id = 'sc-print';
    copia.querySelectorAll('details').forEach((d) => (d.open = true));
    copia.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
    document.body.appendChild(copia);
    document.body.classList.add('sc-imprime');
    const fim = () => {
      copia.remove();
      document.body.classList.remove('sc-imprime');
      window.removeEventListener('pointerdown', fim);
      window.removeEventListener('hashchange', fim);
    };
    setTimeout(() => {
      try {
        window.print();
      } catch {
        fim();
        return;
      }
      setTimeout(() => {
        window.addEventListener('pointerdown', fim);
        window.addEventListener('hashchange', fim);
      }, 1500);
    }, 150);
  };
}

async function viewScan(sub) {
  loading();
  dockAluno();
  if (sub === 'nova') return scNova(S.user.id, '#/scan');
  const lista = await scListar(S.user.id);
  if (sub) {
    const x = lista.find((y) => y.id === sub);
    const topo = `<a class="back" href="#/scan">${I.back} Scan corporal</a>`;
    if (!x) return ($app.innerHTML = `${topo}<p class="muted">Scan não encontrado.</p>`);
    const ant = lista.find((y) => y.criado_em < x.criado_em);
    const [urls, comp] = await Promise.all([scUrls(x), scComposicao(S.user.id)]);
    $app.innerHTML = `${topo}
      ${x.enviado_em ? '' : '<div class="card ps-rel" style="margin-top:12px"><span class="eyebrow">Com o seu treinador</span><p style="margin-top:6px">Seu treinador está conferindo e vai mandar a análise e o plano de exercícios. Você recebe uma notificação quando chegar.</p></div>'}
      ${scRelatorioHTML(x, { ant, comp, urls, nome: S.me.nome, extra: scAnaliseHTML(x) })}${SC_RODAPE}`;
    scBindPdf();
    if (x.enviado_em && !x.visto_em)
      sb.rpc('nx_scan_visto', { p_id: x.id }).then(
        () => {},
        () => {},
      );
    return;
  }
  const ult = lista[0];
  $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a><p class="eyebrow">Avaliações</p><h1 class="h1">Scan corporal</h1>
    <p class="muted" style="margin-top:6px">Quatro fotos de corpo inteiro e o app mede a sua postura (ombros, quadril, joelhos, cabeça e tronco) e estima a composição corporal (gordura, massa magra, cintura e quadril). O resultado sai na hora e vai para o seu treinador, que manda a análise e o plano de exercícios.</p>
    ${
      ult
        ? scNotaHTML(
            ult,
            lista.find((y) => y.criado_em < ult.criado_em),
          )
        : ''
    }
    ${ult && ult.proximo_em ? `<p class="small muted" style="margin-top:8px">Próximo scan: ${fmtDia(ult.proximo_em)}</p>` : ''}
    <a class="btn block" href="#/scan/nova" style="margin-top:14px">${I.cam} Fazer um scan</a>
    ${scListaHTML(lista, '#/scan/')}`;
}
function scListaHTML(lista, base) {
  if (!lista.length) return '';
  return `<p class="sec-lbl" style="margin-top:20px">${S.staff ? 'Scans' : 'Seus scans'}</p><div class="stack">${lista
    .map((x) => {
      const n = (x.pontuacao || {}).total;
      const sub = !S.staff
        ? x.enviado_em
          ? 'Com a análise do treinador'
          : 'Esperando a análise do treinador'
        : x.enviado_em
          ? 'Enviado ao aluno'
          : 'Esperando a sua análise';
      const tag = x.enviado_em
        ? `<span class="tag ok">${!S.staff && !x.visto_em ? 'Novo' : 'Enviado'}</span>`
        : `<span class="tag">${S.staff ? 'A enviar' : 'Aguardando'}</span>`;
      return `<a class="list-item" href="${base}${x.id}" style="color:inherit"><span class="ativ-ic">${SC_IC}</span><div class="grow"><b>Scan corporal · nota ${n ?? '–'}</b><div class="small muted">${fmtDia(x.criado_em)} · ${sub}</div></div>${tag}${I.chev}</a>`;
    })
    .join('')}</div>`;
}

/* ---------- novo scan (aluno ou treinador) ---------- */
async function scNova(alunoId, voltar, nomeAluno, sexoAluno, nascAluno) {
  const st = {
    i: 0,
    fotos: {},
    cv: {},
    det: {},
    altura: null,
    peso: null,
    sexo: sexoAluno || (S.staff ? null : S.me.sexo),
    idade: idadeEm(nascAluno || (S.staff ? null : S.me.nascimento)),
  };
  // altura e peso da última avaliação física, para já vir preenchido
  try {
    const { data } = await sb
      .from('nx_avaliacoes')
      .select('altura,peso,sexo,data')
      .eq('aluno_id', alunoId)
      .order('data', { ascending: false })
      .limit(1);
    const a = data && data[0];
    if (a) {
      st.altura = num(a.altura) || null;
      st.peso = num(a.peso) || null;
      if (!st.sexo && (a.sexo === 'F' || a.sexo === 'M')) st.sexo = a.sexo;
    }
  } catch {}
  const topo = `<a class="back" href="${voltar}">${I.back} Scan corporal</a><p class="eyebrow">Novo scan${nomeAluno ? ' · ' + esc(firstName(nomeAluno)) : ''}</p>`;
  const inicio = () => {
    $app.innerHTML = `${topo}<h1 class="h1">Antes de começar</h1>
      <div class="card sc-roupa"><span class="sc-roupa-3d"><img src="/app/scan3d/${st.sexo === 'M' ? 'm' : 'f'}-frente.webp" alt=""></span><div><b>Roupa adequada</b><p class="small">${st.sexo === 'M' ? 'Short de compressão e sem camisa (ou com camisa de compressão).' : st.sexo === 'F' ? 'Short de compressão e top.' : 'Short de compressão e top, ou sem camisa.'} A roupa colada ao corpo deixa a silhueta, os ombros, o quadril e os joelhos à mostra. Roupa larga muda a medida da cintura e do quadril e deixa a análise imprecisa.</p></div></div>
      <ol class="ps-dicas">
        <li>Pés descalços, afastados na largura do quadril, braços um pouco afastados sem encostar na cintura. Fique em pé do seu jeito normal, sem se arrumar.</li>
        <li>Celular em pé, apoiado (numa estante ou cadeira), na altura do umbigo, a uns 2,5 a 3 metros.</li>
        <li>Parede lisa atrás e boa luz. O corpo inteiro na foto, com um pouco de espaço acima da cabeça e abaixo dos pés.</li>
        <li>Sozinho, use o temporizador. Com alguém, ela tira a foto sem mexer o celular de lugar.</li>
      </ol>
      <p class="sec-lbl" style="margin-top:16px">Para a composição corporal</p>
      <div class="grid2" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <label class="field"><span>Altura (cm)</span><input class="input" id="sc-alt" type="number" inputmode="numeric" min="120" max="230" value="${st.altura || ''}" placeholder="170"></label>
        <label class="field"><span>Peso (kg)</span><input class="input" id="sc-peso" type="number" inputmode="decimal" step="0.1" min="30" max="250" value="${st.peso || ''}" placeholder="70"></label>
      </div>
      ${st.sexo ? '' : '<div class="seg" id="sc-sexo" style="margin-top:10px;grid-template-columns:1fr 1fr"><button type="button" data-s="F">Feminino</button><button type="button" data-s="M">Masculino</button></div>'}
      <p class="tiny dim" style="margin-top:6px">Com a altura, o app mede a cintura e o quadril nas fotos e estima a gordura. Com o peso, também a massa magra.</p>
      <p class="small muted" style="margin-top:10px">São 4 fotos, uma depois da outra: frente, costas, lado esquerdo e lado direito. Cada uma é analisada na hora. As fotos ficam guardadas só para você e a equipe.</p>
      <button class="btn block" id="sc-com" style="margin-top:14px">Começar</button>`;
    const sx = document.getElementById('sc-sexo');
    if (sx)
      sx.onclick = (e) => {
        const b = e.target.closest('[data-s]');
        if (!b) return;
        st.sexo = b.dataset.s;
        sx.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      };
    document.getElementById('sc-com').onclick = () => {
      const alt = num(document.getElementById('sc-alt').value),
        pe = num(document.getElementById('sc-peso').value);
      st.altura = alt && alt >= 120 && alt <= 230 ? alt : null;
      st.peso = pe && pe >= 30 && pe <= 250 ? pe : null;
      foto(0);
    };
    window.scrollTo(0, 0);
  };
  const passos = (i) =>
    `<div class="sc-passos">${SC_FOTOS.map((k, j) => `<i class="${st.fotos[k] ? 'ok' : j === i ? 'on' : ''}"></i>`).join('')}</div>`;
  // botões de captura da foto i, dentro de alvo
  const captura = (i, alvo) => {
    const v = SC_FOTOS[i],
      info = SC_FOTO_INFO[v];
    alvo.innerHTML = `<div class="sc-prox"><div class="sc-silh"><img src="/app/scan3d/${st.sexo === 'M' ? 'm' : 'f'}-${v}.webp" alt="${info.nome}"></div><div><span class="eyebrow">${i + 1} de 4</span><b>${info.nome}</b><p class="small muted">${info.dica}</p></div></div>
      <input type="file" accept="image/*" class="sc-arq" hidden>
      <div class="ps-envio" style="margin-top:12px">
        <button type="button" class="ps-op sc-b-cam"><span class="ps-op-ic">${I.cam}</span><b>Câmera com temporizador</b><small>Com aviso de celular reto</small></button>
        <button type="button" class="ps-op sc-b-arq"><span class="ps-op-ic">${PS_UP_IC}</span><b>Foto da galeria</b><small>Ou tirada por outra pessoa</small></button>
      </div>`;
    const arq = alvo.querySelector('.sc-arq');
    alvo.querySelector('.sc-b-arq').onclick = () => arq.click();
    arq.onchange = () => usar(i, arq.files && arq.files[0]);
    alvo.querySelector('.sc-b-cam').onclick = async () => usar(i, await scCamera(v, st.sexo));
  };
  const foto = (i) => {
    st.i = i;
    $app.innerHTML = `${topo}${passos(i)}<h1 class="h1">${i === 0 ? 'Primeira foto' : 'Próxima foto'}</h1><div id="sc-cap" style="margin-top:10px"></div>
      ${i > 0 ? '<button class="link-btn small" id="sc-volta" style="margin-top:12px">Refazer a foto anterior</button>' : ''}`;
    captura(i, document.getElementById('sc-cap'));
    const vb = document.getElementById('sc-volta');
    if (vb) vb.onclick = () => foto(i - 1);
    window.scrollTo(0, 0);
  };
  let ocupado = false;
  // analisa a foto na hora, na frente do aluno, e já mostra a próxima
  const usar = async (i, blob) => {
    if (!blob || ocupado) return;
    ocupado = true;
    const v = SC_FOTOS[i],
      info = SC_FOTO_INFO[v];
    try {
      const cv = await scImagem(blob);
      $app.innerHTML = `${topo}${passos(i)}<h1 class="h1">Analisando · ${info.nome}</h1>
        <div class="sc-an"><canvas id="sc-an-cv"></canvas><div class="sc-an-laser" id="sc-an-laser"></div><div class="sc-an-st" id="sc-an-st">Procurando o corpo…</div></div>
        <div id="sc-an-res"></div><div id="sc-depois"></div>`;
      window.scrollTo(0, 0);
      const el = document.getElementById('sc-an-cv');
      scFundo(el, cv);
      const t0 = Date.now();
      setTimeout(() => {
        const e = document.getElementById('sc-an-st');
        if (e && !st.fotos[v]) e.textContent = 'Na primeira vez o celular baixa o modelo. Deixe a tela aberta.';
      }, 4000);
      const det = await scDetectar(cv);
      // tempo mínimo da varredura, para o aluno ver a análise acontecendo
      if (!scSemAnim()) await scEspera(Math.max(0, 1100 - (Date.now() - t0)));
      const erro = scValidaFoto(det, v);
      const laser = document.getElementById('sc-an-laser');
      if (laser) laser.remove();
      if (erro) {
        document.getElementById('sc-an-st').textContent = 'Esta foto não serve para medir';
        document.getElementById('sc-an-res').innerHTML =
          `<div class="card" style="margin-top:12px;border-color:rgba(214,120,0,.35)"><p class="small">${esc(erro)}</p><p class="tiny dim" style="margin-top:6px">Com a foto incompleta o app teria de adivinhar onde fica o corpo, e a medida sairia errada.</p></div><div id="sc-re"></div>`;
        captura(i, document.getElementById('sc-re'));
        return;
      }
      st.fotos[v] = det;
      st.cv[v] = cv;
      // a pessoa pode ter saído da tela enquanto a foto era analisada
      if (!document.getElementById('sc-an-st')) return;
      document.getElementById('sc-an-st').textContent = 'Analisando';
      await scAnimar(el, cv, det);
      if (!document.getElementById('sc-an-st')) return;
      document.getElementById('sc-an-st').textContent = `${info.nome} pronta`;
      document.getElementById('sc-an-res').innerHTML = scAchouHTML(v, det);
      const dep = document.getElementById('sc-depois');
      if (i < 3) {
        dep.innerHTML = `<p class="sec-lbl" style="margin-top:18px">Agora</p><div id="sc-cap"></div><button class="link-btn small" id="sc-refaz" style="margin-top:10px">Refazer esta foto</button>`;
        captura(i + 1, document.getElementById('sc-cap'));
      } else {
        dep.innerHTML = `<button class="btn block" id="sc-ver" style="margin-top:16px">Ver o resultado</button><button class="link-btn small" id="sc-refaz" style="margin-top:10px">Refazer esta foto</button>`;
        document.getElementById('sc-ver').onclick = analisar;
      }
      document.getElementById('sc-refaz').onclick = () => foto(i);
      setTimeout(() => dep.scrollIntoView({ behavior: scSemAnim() ? 'auto' : 'smooth', block: 'start' }), 900);
      document.querySelector('.sc-passos').outerHTML = passos(i + 1);
    } catch (e) {
      console.error(e);
      if (typeof reportarErro === 'function') reportarErro(e, 'scan corporal');
      toast('Não foi possível analisar a foto neste aparelho. Verifique a internet e tente de novo.', true);
      foto(i);
    } finally {
      ocupado = false;
    }
  };
  const analisar = async () => {
    // montando o resultado: as 4 fotos piscando enquanto junta as medidas
    $app.innerHTML = `${topo}<h1 class="h1">Montando o seu resultado</h1><div class="sc-montando">${SC_FOTOS.map((v, j) => `<canvas data-v="${v}" style="animation-delay:${j * 0.15}s"></canvas>`).join('')}</div>
      <p class="muted" style="margin-top:12px;text-align:center">Juntando frente, costas e os dois lados</p>`;
    $app.querySelectorAll('.sc-montando canvas').forEach((c) => {
      const { ctx, sc } = scFundo(c, st.cv[c.dataset.v]);
      psEsqueleto(ctx, st.fotos[c.dataset.v].p, sc, null);
    });
    window.scrollTo(0, 0);
    const t0 = Date.now();
    const an = scAnalisar(st.fotos);
    const corpo = scCorpo(st.fotos.frente, [st.fotos.esq, st.fotos.dir], st.altura, st.sexo, st.peso, st.idade);
    if (corpo) an.m.corpo = corpo;
    if (corpo && corpo.duvidosa)
      an.avisos.push(
        'A medida da cintura nas fotos não ficou boa: o resultado ficou longe do esperado para a sua altura e o seu peso. A composição corporal ficou de fora da nota. Para medir, refaça com short de compressão e top (ou sem camisa), os braços afastados da cintura e o corpo inteiro na foto, da cabeça aos pés.',
      );
    else if (!corpo && st.altura && st.sexo)
      an.avisos.push(
        'Não deu para medir a cintura e o quadril nas fotos. Para a composição, o corpo inteiro precisa aparecer, da cabeça aos pés, com roupa justa e os braços sem encostar na cintura.',
      );
    const notas = scNotas(an.m);
    const quadros = SC_FOTOS.map((v) => ({ vista: v, cv: scDesenha(st.cv[v], st.fotos[v], v, an) }));
    const x = {
      metricas: an.m,
      pontuacao: notas,
      fotos: quadros.map((q) => ({ vista: q.vista, src: q.cv.toDataURL('image/jpeg', 0.8) })),
    };
    if (!scSemAnim()) await scEspera(Math.max(0, 1600 - (Date.now() - t0)));
    const ant = (await scListar(alunoId)).find((y) => y.pontuacao && y.pontuacao.total != null);
    $app.innerHTML = `${topo}<h1 class="h1">Seu resultado</h1>
      ${an.avisos.length ? `<div class="card" style="margin-top:10px;border-color:rgba(214,120,0,.35)">${an.avisos.map((a) => `<p class="small">${esc(a)}</p>`).join('')}</div>` : ''}
      ${S.staff ? '' : '<div class="card ps-rel" id="sc-env-st" style="margin-top:12px"><span class="eyebrow">Com o seu treinador</span><p style="margin-top:6px">Enviando para o seu treinador…</p></div>'}
      ${scRelatorioHTML(x, { ant, nome: nomeAluno || (S.staff ? '' : S.me.nome) })}
      ${S.staff ? '<button class="btn block" id="sc-salvar" style="margin-top:14px">Salvar na ficha do aluno</button>' : ''}
      <button class="link-btn small" id="sc-refazer" style="margin-top:10px">Tirar as fotos de novo</button>${SC_RODAPE}`;
    scBindPdf();
    document.getElementById('sc-refazer').onclick = () => {
      st.fotos = {};
      st.cv = {};
      foto(0);
    };
    let salvo = null;
    const salvar = async () => {
      if (salvo) return salvo;
      const id = crypto.randomUUID();
      const fotos = [];
      for (const q of quadros) {
        const path = `${S.org.id}/${alunoId}/scan/${id}-${q.vista}.jpg`;
        const up = await sb.storage.from('nx-fotos').upload(path, await scBlob(q.cv), { contentType: 'image/jpeg' });
        if (up.error) throw up.error;
        // a foto sem marcação fica guardada para o treinador conferir e corrigir os pontos depois
        const orig = `${S.org.id}/${alunoId}/scan/${id}-${q.vista}-orig.jpg`;
        const uo = await sb.storage
          .from('nx-fotos')
          .upload(orig, await scBlob(st.cv[q.vista]), { contentType: 'image/jpeg' });
        fotos.push(uo.error ? { vista: q.vista, path } : { vista: q.vista, path, orig });
      }
      const pontos = {},
        dims = {};
      SC_FOTOS.forEach((v) => {
        pontos[v] = (st.fotos[v].p || []).map((p) => p.map((n) => Math.round(n * 100) / 100));
        dims[v] = [st.cv[v].width, st.cv[v].height];
      });
      const { error } = await sb.from('nx_scan').insert({
        id,
        org_id: S.org.id,
        aluno_id: alunoId,
        metricas: an.m,
        pontuacao: notas,
        fotos,
        qualidade: { avisos: an.avisos, cam: an.cam, por: an.por, pontos, dims },
      });
      if (error) throw error;
      if (!S.staff) notificar('scan_novo', id);
      salvo = id;
      return id;
    };
    if (S.staff) {
      document.getElementById('sc-salvar').onclick = async (e) => {
        const bt = e.currentTarget;
        bt.disabled = true;
        bt.textContent = 'Salvando…';
        try {
          const id = await salvar();
          toast('Salvo na ficha do aluno.');
          location.hash = voltar + '/' + id;
        } catch (err) {
          console.error(err);
          if (typeof reportarErro === 'function') reportarErro(err, 'scan corporal');
          bt.disabled = false;
          bt.textContent = 'Salvar na ficha do aluno';
          toast('Não foi possível salvar. Verifique a internet e tente de novo.', true);
        }
      };
    } else {
      // o aluno já vê o resultado; o scan vai sozinho para o treinador, que manda a análise e o plano
      const caixa = document.getElementById('sc-env-st');
      const enviar = async () => {
        caixa.innerHTML =
          '<span class="eyebrow">Com o seu treinador</span><p style="margin-top:6px">Enviando para o seu treinador…</p>';
        try {
          await salvar();
          caixa.innerHTML =
            '<span class="eyebrow">Com o seu treinador</span><p style="margin-top:6px">Enviado. Seu treinador vai conferir e mandar a análise e o plano de exercícios. Você recebe uma notificação quando chegar.</p>';
        } catch (err) {
          console.error(err);
          if (typeof reportarErro === 'function') reportarErro(err, 'scan corporal');
          caixa.innerHTML =
            '<span class="eyebrow">Não enviou</span><p style="margin-top:6px">Sem internet agora. Toque para tentar de novo.</p><button class="btn block" id="sc-reenv" style="margin-top:10px">Enviar ao treinador</button>';
          document.getElementById('sc-reenv').onclick = enviar;
        }
      };
      enviar();
    }
    window.scrollTo(0, 0);
  };
  inicio();
}

/* ---------- ficha do aluno (treinador) ---------- */
async function scTreinador(box, m, sub) {
  const alunoId = m.user_id;
  const base = `#/aluno/${alunoId}/scan`;
  if (sub === 'nova') return scNova(alunoId, base, m.nome, m.sexo, m.nascimento);
  if (sub && sub.startsWith('conferir-')) return scConferir(box, m, sub.slice(9), base);
  const lista = await scListar(alunoId);
  if (!sub) {
    box.innerHTML = `<p class="small muted">Quatro fotos de corpo inteiro (frente, lados e costas): o app mede a postura, estima gordura, massa magra, cintura e quadril e dá uma nota de 0 a 100. O aluno faz em Mais › Scan corporal, ou você tira aqui.</p>
      <a class="btn block" href="${base}/nova" style="margin-top:12px">${I.cam} Novo scan</a>${scListaHTML(lista, base + '/')}`;
    return;
  }
  const x = lista.find((y) => y.id === sub);
  if (!x) return (box.innerHTML = '<p class="muted">Scan não encontrado.</p>');
  const ant = lista.find((y) => y.criado_em < x.criado_em);
  const [urls, comp] = await Promise.all([scUrls(x), scComposicao(alunoId)]);
  const achados = scAchados(x.metricas || {});
  const escolhidos = x.plano ? new Set(x.plano.map((g) => g.chave)) : new Set(achados);
  const prox = x.proximo_em || new Date(Date.now() + 28 * 864e5).toISOString().slice(0, 10);
  const av = (x.qualidade && x.qualidade.avisos) || [];
  const conf = x.qualidade && x.qualidade.conferido_em;
  const podeConf = (x.fotos || []).length === 4 && x.fotos.every((f) => f.orig);
  box.innerHTML = `<a class="back" href="${base}">${I.back} Scan corporal</a>
    ${
      podeConf
        ? `<a class="card tap sc-cf-cta${conf ? ' feito' : ''}" href="${base}/conferir-${x.id}" style="margin-top:10px"><span class="sc-cf-ic">${conf ? I.check : '✎'}</span><span class="grow"><b>${conf ? 'Pontos conferidos' : 'Confira os pontos antes de enviar'}</b><small>${conf ? `Em ${fmtDia(conf)} às ${fmtHora(conf)}. Toque para abrir de novo.` : 'Veja de perto onde o app marcou ombro, quadril, joelho e tornozelo e corrija o que estiver fora do lugar.'}</small></span><span class="ex-chev">${I.chev}</span></a>`
        : '<p class="tiny dim" style="margin-top:10px">Este scan é anterior à conferência de pontos: a foto original não ficou guardada. Os próximos já podem ser conferidos.</p>'
    }
    ${av.length ? `<div class="card" style="margin-top:10px;border-color:rgba(214,120,0,.35)">${av.map((a) => `<p class="small">${esc(a)}</p>`).join('')}</div>` : ''}
    ${scRelatorioHTML(x, { ant, comp, urls, nome: m.nome, extra: scAnaliseHTML(x) })}
    <p class="sec-lbl" style="margin-top:22px">Sua análise para ${esc(firstName(m.nome || 'o aluno'))}</p>
    <div class="card" style="margin-top:8px"><span class="eyebrow">Plano de exercícios</span>
      <p class="tiny dim" style="margin-top:4px">${achados.length ? 'Marcados pelo que o scan achou. Tire ou acrescente.' : 'O scan não achou nada fora do comum. Marque se quiser mandar algum.'}</p>
      <div class="stack" id="sc-pl" style="margin-top:8px">${Object.entries(SC_EXERCICIOS)
        .map(
          ([k, g]) =>
            `<label class="sc-pl-it"><input type="checkbox" value="${k}" ${escolhidos.has(k) ? 'checked' : ''}><div><b>${g.titulo}</b><div class="tiny dim">${g.itens.map((i) => esc(i[0])).join(' · ')}</div></div></label>`,
        )
        .join('')}</div>
      <label class="field" style="margin-top:12px"><span>Próximo scan</span><input type="date" class="input" id="sc-prox" value="${prox}"></label>
    </div>
    <div class="card" style="margin-top:12px"><span class="eyebrow">O que você viu</span>
      <textarea class="textarea" id="sc-com" rows="6" style="margin-top:8px" placeholder="O que o aluno deve saber e o que vai mudar no treino.">${esc(x.comentario || scSugestao(x, m.nome, ant))}</textarea>
      <button class="btn block" id="sc-enviar" style="margin-top:10px">${x.enviado_em ? 'Reenviar ao aluno' : 'Enviar ao aluno'}</button>
      ${x.enviado_em ? `<p class="tiny dim" style="margin-top:6px">Enviado em ${fmtDia(x.enviado_em)} às ${fmtHora(x.enviado_em)}.</p>` : '<p class="tiny dim" style="margin-top:6px">O app sugeriu um texto a partir das medidas. Edite do seu jeito: o aluno só vê depois que você enviar.</p>'}
    </div>${SC_RODAPE}`;
  scBindPdf();
  document.getElementById('sc-enviar').onclick = async (e) => {
    const bt = e.currentTarget;
    bt.disabled = true;
    const plano = [...document.querySelectorAll('#sc-pl input:checked')].map((c) => ({
      chave: c.value,
      ...SC_EXERCICIOS[c.value],
    }));
    const { error } = await sb
      .from('nx_scan')
      .update({
        comentario: document.getElementById('sc-com').value.trim() || null,
        plano,
        proximo_em: document.getElementById('sc-prox').value || null,
        enviado_em: new Date().toISOString(),
        visto_em: null,
      })
      .eq('id', x.id);
    bt.disabled = false;
    if (error) return toast('Não foi possível enviar.', true);
    notificar('scan', x.id);
    toast('Enviado. O aluno foi avisado.');
    scTreinador(box, m, sub);
  };
}
function scSugestao(x, nome, ant) {
  const m = x.metricas || {};
  const n = firstName(nome || '');
  const p = x.pontuacao || {};
  const ruins = SC_ORDEM.filter((k) => ['atencao', 'fora'].includes(scNivel(k, m[k]))).map(
    (k) => `${SC_REF[k].nome.toLowerCase()} (${scFmt(k, m[k])})`,
  );
  const evo =
    ant && ant.pontuacao && ant.pontuacao.total != null && p.total != null
      ? ` A nota foi de ${ant.pontuacao.total} para ${p.total} desde o último scan.`
      : '';
  const k = m.corpo && !m.corpo.duvidosa ? m.corpo : null;
  const comp = k
    ? ` Pelas fotos, a gordura ficou em uns ${f1(k.gordura, 0)}% (${SC_CLASSE_G(k.gordura, k.sexo).toLowerCase()}), com cintura de ${f1(k.cintura, 0)} cm${k.magra != null ? ' e ' + f1(k.magra, 1) + ' kg de massa magra' : ''}.`
    : '';
  if (!ruins.length)
    return `${n ? n + ', a' : 'A'} sua postura ficou dentro do comum em todas as medidas (nota ${p.total ?? '–'}).${comp}${evo} Vamos manter o trabalho de força para continuar assim.`;
  return `${n ? n + ', o' : 'O'} seu scan mostrou ${ruins.join(', ')}.${comp}${evo} Coloquei no plano os exercícios para isso, e daqui a umas 4 semanas repetimos o scan para comparar.`;
}

/* ---------- zoom nas fotos da postura (só a equipe) ----------
   Toque numa foto do relatório: abre em tela cheia. Pinça com dois dedos (ou a roda do mouse) aproxima, um dedo arrasta,
   toque duplo alterna entre a foto inteira e 2,5x. */
function scZoomFoto(src, legenda) {
  const velho = document.getElementById('sc-zoom');
  if (velho) velho.remove();
  const d = document.createElement('div');
  d.id = 'sc-zoom';
  d.className = 'sc-zoom';
  d.setAttribute('role', 'dialog');
  d.setAttribute('aria-modal', 'true');
  d.setAttribute('aria-label', legenda || 'Foto');
  d.innerHTML = `<div class="sc-zoom-palco"><img src="${esc(src)}" alt="${esc(legenda || '')}" draggable="false"></div>
    <div class="sc-zoom-topo"><span>${esc(legenda || '')}</span><button type="button" class="sc-zoom-x" aria-label="Fechar">${I.x}</button></div>
    <div class="sc-zoom-bts"><button type="button" data-z="-1" aria-label="Afastar">−</button><button type="button" data-z="0" aria-label="Foto inteira">1x</button><button type="button" data-z="1" aria-label="Aproximar">+</button></div>
    <p class="sc-zoom-dica">Pinça para aproximar · arraste para mover · toque duplo para 2,5x</p>`;
  const palco = d.querySelector('.sc-zoom-palco'),
    img = d.querySelector('img');
  let s = 1,
    x = 0,
    y = 0;
  const MAX = 8;
  const limita = () => {
    s = Math.min(MAX, Math.max(1, s));
    const r = palco.getBoundingClientRect();
    const mx = ((s - 1) * r.width) / 2,
      my = ((s - 1) * r.height) / 2;
    x = Math.min(mx, Math.max(-mx, x));
    y = Math.min(my, Math.max(-my, y));
    img.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    d.querySelector('[data-z="0"]').textContent = s > 1.05 ? `${s.toFixed(1).replace('.', ',')}x` : '1x';
  };
  // aproxima mantendo parado o ponto (cx, cy) da tela
  const zoomEm = (ns, cx, cy) => {
    const r = palco.getBoundingClientRect();
    const px = cx - (r.left + r.width / 2),
      py = cy - (r.top + r.height / 2);
    const k = Math.min(MAX, Math.max(1, ns)) / s;
    x = px - (px - x) * k;
    y = py - (py - y) * k;
    s *= k;
    limita();
  };
  const dedos = new Map();
  let pinca = null,
    arrasto = null,
    ultimoToque = 0;
  palco.addEventListener('pointerdown', (e) => {
    palco.setPointerCapture(e.pointerId);
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 2) {
      const [a, b] = [...dedos.values()];
      pinca = { dist: Math.hypot(a[0] - b[0], a[1] - b[1]), s };
      arrasto = null;
    } else if (dedos.size === 1) {
      const agora = Date.now();
      if (agora - ultimoToque < 300) {
        zoomEm(s > 1.05 ? 1 : 2.5, e.clientX, e.clientY);
        ultimoToque = 0;
      } else ultimoToque = agora;
      arrasto = { x0: e.clientX - x, y0: e.clientY - y };
    }
  });
  palco.addEventListener('pointermove', (e) => {
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinca && dedos.size === 2) {
      const [a, b] = [...dedos.values()];
      const dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinca.dist > 0) zoomEm((pinca.s * dist) / pinca.dist, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    } else if (arrasto && s > 1) {
      x = e.clientX - arrasto.x0;
      y = e.clientY - arrasto.y0;
      limita();
    }
  });
  const solta = (e) => {
    dedos.delete(e.pointerId);
    if (dedos.size < 2) pinca = null;
    if (dedos.size === 1) {
      const [a] = [...dedos.values()];
      arrasto = { x0: a[0] - x, y0: a[1] - y };
    }
    if (!dedos.size) arrasto = null;
  };
  palco.addEventListener('pointerup', solta);
  palco.addEventListener('pointercancel', solta);
  palco.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoomEm(s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY);
    },
    { passive: false },
  );
  d.querySelectorAll('[data-z]').forEach(
    (b) =>
      (b.onclick = () => {
        const r = palco.getBoundingClientRect();
        const z = +b.dataset.z;
        if (!z) {
          s = 1;
          x = y = 0;
          limita();
        } else zoomEm(s * (z > 0 ? 1.6 : 1 / 1.6), r.left + r.width / 2, r.top + r.height / 2);
      }),
  );
  const fechar = () => {
    d.remove();
    document.removeEventListener('keydown', tecla);
    window.removeEventListener('popstate', fechar);
  };
  const sair = () => (history.state && history.state.nxZoom ? history.back() : fechar());
  const tecla = (e) => {
    if (e.key === 'Escape') sair();
  };
  d.querySelector('.sc-zoom-x').onclick = sair;
  document.addEventListener('keydown', tecla);
  // o "voltar" do celular fecha o zoom, sem sair da tela do relatório
  try {
    history.pushState({ ...(history.state || {}), nxZoom: 1 }, '');
  } catch {}
  window.addEventListener('popstate', fechar);
  document.body.append(d);
  limita();
}
document.addEventListener(
  'click',
  (e) => {
    if (!S.staff) return;
    const img = e.target.closest && e.target.closest('.sc-rel-fotos img');
    if (!img || !img.getAttribute('src')) return;
    e.preventDefault();
    const fig = img.closest('figure');
    const leg = fig && fig.querySelector('figcaption');
    scZoomFoto(img.getAttribute('src'), leg ? leg.textContent : '');
  },
  true,
);

/* ---------- conferir os pontos (só a equipe) ----------
   O treinador abre a foto original de cada vista, aproxima e arrasta o ponto que o app marcou errado. As medidas mudam
   na hora. Ao salvar, as fotos marcadas são refeitas, as medidas e a nota são trocadas e o scan fica como conferido. */
const SC_EDIT = {
  frontal: [
    [7, 'Orelha'],
    [8, 'Orelha'],
    [11, 'Ombro'],
    [12, 'Ombro'],
    [23, 'Quadril'],
    [24, 'Quadril'],
    [25, 'Joelho'],
    [26, 'Joelho'],
    [27, 'Tornozelo'],
    [28, 'Tornozelo'],
  ],
  // de lado vale um ponto por articulação (o app usa o meio dos dois lados): mexer nele leva os dois juntos
  lateral: [
    [[7, 8], 'Orelha'],
    [[11, 12], 'Ombro'],
    [[23, 24], 'Quadril (trocânter)'],
    [[25, 26], 'Joelho'],
    [[27, 28], 'Tornozelo (maléolo)'],
  ],
};
const SC_VISTA_CURTA = { frente: 'Frente', costas: 'Costas', esq: 'Lado esq.', dir: 'Lado dir.' };
async function scConferir(box, m, scanId, base) {
  box.innerHTML = '<div class="skel" style="height:320px;margin-top:20px"></div>';
  const { data: x } = await sb.from('nx_scan').select('*').eq('id', scanId).maybeSingle();
  if (!x) return (box.innerHTML = '<p class="muted">Scan não encontrado.</p>');
  const q0 = x.qualidade || {};
  const temOrig = (x.fotos || []).length === 4 && x.fotos.every((f) => f.orig) && q0.pontos;
  if (!temOrig) {
    box.innerHTML = `<a class="back" href="${base}/${x.id}">${I.back} Scan</a><h1 class="h1" style="margin-top:6px">Conferir os pontos</h1>
      <div class="card" style="margin-top:12px"><p class="small">Este scan foi feito antes de o app guardar a foto original, sem as marcações. Sem ela não dá para mexer nos pontos.</p><p class="small" style="margin-top:8px">Para conferir, faça um scan novo. Os próximos já ficam prontos para isso.</p></div>`;
    return;
  }
  // fotos originais (baixadas pelo app: assim o desenho na tela pode virar foto de novo)
  const cvs = {};
  try {
    await Promise.all(
      x.fotos.map(async (f) => {
        const { data, error } = await sb.storage.from('nx-fotos').download(f.orig);
        if (error || !data) throw error || new Error('sem foto');
        cvs[f.vista] = await scImagem(data);
      }),
    );
  } catch (e) {
    console.error(e);
    box.innerHTML = `<a class="back" href="${base}/${x.id}">${I.back} Scan</a><p class="muted" style="margin-top:12px">Não foi possível abrir as fotos. Verifique a internet e tente de novo.</p>`;
    return;
  }
  const dims = q0.dims || {};
  const orig = {},
    ed = {};
  SC_FOTOS.forEach((v) => {
    const [w, h] = dims[v] || [cvs[v].width, cvs[v].height];
    // a foto baixada pode ter outro tamanho que a da análise: os pontos acompanham
    const kx = cvs[v].width / w,
      ky = cvs[v].height / h;
    orig[v] = {
      p: (q0.pontos[v] || []).map((q) => [q[0] * kx, q[1] * ky, q[2]]),
      w: cvs[v].width,
      h: cvs[v].height,
    };
    ed[v] = { p: orig[v].p.map((q) => q.slice()), w: orig[v].w, h: orig[v].h };
  });
  const mudou = (v) => ed[v].p.some((q, i) => q[0] !== orig[v].p[i][0] || q[1] !== orig[v].p[i][1]);
  let vista = 'frente';
  const frontal = () => vista === 'frente' || vista === 'costas';
  box.innerHTML = `<a class="back" href="${base}/${x.id}">${I.back} Scan</a>
    <h1 class="h1" style="margin-top:6px">Conferir os pontos</h1>
    <p class="small muted" style="margin-top:4px">Aproxime a foto e arraste o ponto que o app marcou fora do lugar. As medidas mudam na hora. Nada muda para ${esc(firstName(m.nome || 'o aluno'))} até você salvar.</p>
    <div class="seg sc-cf-abas" id="sc-cf-abas">${SC_FOTOS.map((v) => `<button type="button" data-v="${v}">${SC_VISTA_CURTA[v]}<i></i></button>`).join('')}</div>
    <div class="sc-cf-palco" id="sc-cf-palco"><canvas id="sc-cf-cv"></canvas>
      <div class="sc-cf-bts"><button type="button" data-z="-1" aria-label="Afastar">−</button><button type="button" data-z="0" id="sc-cf-z">1x</button><button type="button" data-z="1" aria-label="Aproximar">+</button></div></div>
    <p class="tiny dim" style="margin-top:6px">Pinça ou + para aproximar · arraste o ponto · arraste a foto aproximada para mover · toque duplo para 2,5x</p>
    <div class="card" style="margin-top:12px" id="sc-cf-med"></div>
    <div class="card sc-cf-guia" style="margin-top:12px" id="sc-cf-guia"></div>
    <button class="link-btn small" id="sc-cf-desf" style="margin-top:10px">Desfazer as mudanças desta foto</button>
    <button class="btn block" id="sc-cf-salvar" style="margin-top:14px">Salvar a conferência</button>
    <p class="tiny dim" style="margin-top:6px">Ao salvar, as fotos marcadas, as medidas e a nota do scan são refeitas com os seus pontos, para você e para o aluno.</p>`;
  const palco = document.getElementById('sc-cf-palco'),
    cv = document.getElementById('sc-cf-cv'),
    ctx = cv.getContext('2d');
  // vista atual: escala s sobre a foto inteira, deslocamento (ox, oy) em px da tela
  let s = 1,
    ox = 0,
    oy = 0,
    sel = null,
    arrastando = null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const medida = () => {
    const img = cvs[vista];
    const W = palco.clientWidth;
    const H = Math.min(window.innerHeight * 0.66, (W * img.height) / img.width);
    return { W, H, base: Math.min(W / img.width, H / img.height) };
  };
  const pegaveis = () =>
    frontal()
      ? SC_EDIT.frontal.map(([i, n]) => ({ ids: [i], nome: n, q: ed[vista].p[i] }))
      : SC_EDIT.lateral.map(([ids, n]) => {
          const ps = ids.map((i) => ed[vista].p[i]).filter((q) => q && (q[2] == null || q[2] >= 0.3));
          const q =
            ps.length === 2 ? [(ps[0][0] + ps[1][0]) / 2, (ps[0][1] + ps[1][1]) / 2] : ps[0] || ed[vista].p[ids[0]];
          return { ids, nome: n, q };
        });
  const telaDe = (q, M) => [
    ox + (M.W - cvs[vista].width * M.base * s) / 2 + q[0] * M.base * s,
    oy + (M.H - cvs[vista].height * M.base * s) / 2 + q[1] * M.base * s,
  ];
  const fotoDe = (sx, sy, M) => [
    (sx - ox - (M.W - cvs[vista].width * M.base * s) / 2) / (M.base * s),
    (sy - oy - (M.H - cvs[vista].height * M.base * s) / 2) / (M.base * s),
  ];
  const limita = () => {
    const M = medida();
    s = Math.min(8, Math.max(1, s));
    const mx = Math.max(0, (cvs[vista].width * M.base * s - M.W) / 2),
      my = Math.max(0, (cvs[vista].height * M.base * s - M.H) / 2);
    ox = Math.min(mx, Math.max(-mx, ox));
    oy = Math.min(my, Math.max(-my, oy));
    document.getElementById('sc-cf-z').textContent = s > 1.05 ? `${s.toFixed(1).replace('.', ',')}x` : '1x';
  };
  const LIGA = [
    [7, 11],
    [8, 12],
    [11, 12],
    [11, 23],
    [12, 24],
    [23, 24],
    [23, 25],
    [24, 26],
    [25, 27],
    [26, 28],
  ];
  const desenha = () => {
    const M = medida();
    cv.width = Math.round(M.W * dpr);
    cv.height = Math.round(M.H * dpr);
    cv.style.width = M.W + 'px';
    cv.style.height = M.H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#05070d';
    ctx.fillRect(0, 0, M.W, M.H);
    const [x0, y0] = telaDe([0, 0], M);
    const img = cvs[vista];
    ctx.drawImage(img, x0, y0, img.width * M.base * s, img.height * M.base * s);
    const ps = pegaveis();
    // linha de prumo (de lado, do tornozelo; de frente, do meio dos tornozelos)
    const t = frontal() ? scMeio(ed[vista].p[27], ed[vista].p[28]) : ps[4].q;
    if (t) {
      const [tx] = telaDe(t, M);
      ctx.strokeStyle = 'rgba(56,189,248,.7)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tx, 0);
      ctx.lineTo(tx, M.H);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 2;
    if (frontal())
      LIGA.forEach(([a, b]) => {
        const A = ed[vista].p[a],
          B = ed[vista].p[b];
        if (!A || !B) return;
        const [ax, ay] = telaDe(A, M),
          [bx, by] = telaDe(B, M);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      });
    else {
      ctx.beginPath();
      ps.forEach((o, k) => {
        const [px, py] = telaDe(o.q, M);
        k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      });
      ctx.stroke();
    }
    ps.forEach((o) => {
      if (!o.q) return;
      const [px, py] = telaDe(o.q, M);
      const on = sel === o.ids.join(',');
      ctx.beginPath();
      ctx.arc(px, py, on ? 11 : 8, 0, Math.PI * 2);
      ctx.fillStyle = on ? '#fbbf24' : 'rgba(30,59,255,.9)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px - 4, py);
      ctx.lineTo(px + 4, py);
      ctx.moveTo(px, py - 4);
      ctx.lineTo(px, py + 4);
      ctx.stroke();
    });
    // lupa enquanto arrasta: o dedo cobre o ponto
    if (arrastando && arrastando.q) {
      const o = ps.find((z) => z.ids.join(',') === arrastando.k);
      if (o && o.q) {
        const R = 62,
          Z = Math.max(3, s * 2) * M.base;
        const [px, py] = telaDe(o.q, M);
        const cx = px < M.W / 2 ? M.W - R - 10 : R + 10,
          cy = R + 10;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = '#000';
        ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
        ctx.drawImage(img, cx - o.q[0] * Z, cy - o.q[1] * Z, img.width * Z, img.height * Z);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - R, cy);
        ctx.lineTo(cx + R, cy);
        ctx.moveTo(cx, cy - R);
        ctx.lineTo(cx, cy + R);
        ctx.stroke();
        ctx.restore();
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  };
  const medidas = () => {
    const an = scAnalisar(ed);
    const mm = an.m;
    const linha = (k, v) =>
      `<div class="sc-cf-l"><span>${SC_REF[k].nome}</span><b class="sc-${v == null ? '' : scNivel(k, v)}">${v == null ? '–' : esc(scFmt(k, v))}</b></div>`;
    const por = an.por[vista] || {};
    const corpo = x.metricas && x.metricas.corpo;
    const notas = scNotas({ ...mm, corpo });
    document.getElementById('sc-cf-med').innerHTML =
      `<span class="eyebrow">${frontal() ? 'De frente e de costas (juntas)' : 'Nesta foto de lado'}</span>
      <div style="margin-top:6px">${(frontal()
        ? ['ombros', 'pelve', 'cabecaLat', 'desvio', 'joelhoE', 'joelhoD']
        : ['cabecaFrente', 'tronco', 'quadrilFrente', 'joelhoLado']
      )
        .filter((k) => SC_REF[k])
        .map((k) => linha(k, frontal() ? mm[k] : por[k] != null ? Math.round(por[k] * 10) / 10 : null))
        .join('')}</div>
      <p class="small" style="margin-top:8px">Nota do scan: <b>${notas.total ?? '–'}</b>${x.pontuacao && x.pontuacao.total != null && notas.total !== x.pontuacao.total ? ` <span class="dim">(era ${x.pontuacao.total})</span>` : ''}</p>
      ${an.avisos.length ? an.avisos.map((a) => `<p class="tiny dim" style="margin-top:4px">${esc(a)}</p>`).join('') : ''}`;
    document.querySelectorAll('#sc-cf-abas button').forEach((b) => {
      b.classList.toggle('on', b.dataset.v === vista);
      b.classList.toggle('mexeu', mudou(b.dataset.v));
    });
  };
  const guia = () => {
    document.getElementById('sc-cf-guia').innerHTML = frontal()
      ? `<span class="eyebrow">Onde fica cada ponto</span><p class="small" style="margin-top:6px"><b>Ombro:</b> no acrômio, a ponta óssea no alto do ombro. <b>Quadril:</b> o app marca o centro da articulação do quadril, uns dois dedos abaixo da crista ilíaca e um pouco para dentro; a altura dos dois lados é o que conta. <b>Joelho:</b> no meio da patela (de frente) ou da dobra (de costas). <b>Tornozelo:</b> no meio dos dois maléolos.</p>`
      : `<span class="eyebrow">Onde fica cada ponto</span><p class="small" style="margin-top:6px"><b>Orelha:</b> no trago. <b>Ombro:</b> no acrômio. <b>Quadril:</b> no trocânter maior, a saliência na lateral do quadril. <b>Joelho:</b> no meio da lateral, na linha da articulação. <b>Tornozelo:</b> no maléolo lateral.</p>`;
  };
  const tudo = () => {
    limita();
    desenha();
  };
  const trocaVista = (v) => {
    vista = v;
    s = 1;
    ox = oy = 0;
    sel = null;
    tudo();
    medidas();
    guia();
  };
  document.getElementById('sc-cf-abas').onclick = (e) => {
    const b = e.target.closest('[data-v]');
    if (b) trocaVista(b.dataset.v);
  };
  const zoomEm = (ns, sx, sy) => {
    const M = medida();
    const k = Math.min(8, Math.max(1, ns)) / s;
    const cx = sx - M.W / 2,
      cy = sy - M.H / 2;
    ox = cx - (cx - ox) * k;
    oy = cy - (cy - oy) * k;
    s *= k;
    tudo();
  };
  palco.querySelectorAll('[data-z]').forEach(
    (b) =>
      (b.onclick = () => {
        const M = medida();
        const z = +b.dataset.z;
        if (!z) {
          s = 1;
          ox = oy = 0;
          tudo();
        } else zoomEm(s * (z > 0 ? 1.6 : 1 / 1.6), M.W / 2, M.H / 2);
      }),
  );
  const dedos = new Map();
  let pinca = null,
    pan = null,
    ultimo = 0;
  const local = (e) => {
    const r = cv.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture(e.pointerId);
    const [sx, sy] = local(e);
    dedos.set(e.pointerId, [sx, sy]);
    if (dedos.size === 2) {
      const [a, b] = [...dedos.values()];
      pinca = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s };
      arrastando = null;
      pan = null;
      desenha();
      return;
    }
    const M = medida();
    // ponto mais perto do dedo (até 26 px)
    let melhor = null;
    pegaveis().forEach((o) => {
      if (!o.q) return;
      const [px, py] = telaDe(o.q, M);
      const d = Math.hypot(px - sx, py - sy);
      if (d < 26 && (!melhor || d < melhor.d)) melhor = { d, o };
    });
    if (melhor) {
      const [px, py] = telaDe(melhor.o.q, M);
      arrastando = { k: melhor.o.ids.join(','), ids: melhor.o.ids, dx: px - sx, dy: py - sy, q: melhor.o.q };
      sel = arrastando.k;
      desenha();
      return;
    }
    const agora = Date.now();
    if (agora - ultimo < 300) {
      zoomEm(s > 1.05 ? 1 : 2.5, sx, sy);
      ultimo = 0;
      return;
    }
    ultimo = agora;
    pan = { x0: sx - ox, y0: sy - oy };
  });
  let rq = 0;
  cv.addEventListener('pointermove', (e) => {
    if (!dedos.has(e.pointerId)) return;
    const [sx, sy] = local(e);
    dedos.set(e.pointerId, [sx, sy]);
    if (pinca && dedos.size === 2) {
      const [a, b] = [...dedos.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinca.d > 0) zoomEm((pinca.s * d) / pinca.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      return;
    }
    if (arrastando) {
      const M = medida();
      const [fx, fy] = fotoDe(sx + arrastando.dx, sy + arrastando.dy, M);
      const nx = Math.min(ed[vista].w, Math.max(0, fx)),
        ny = Math.min(ed[vista].h, Math.max(0, fy));
      // conferido pelo treinador: o ponto passa a valer com toda a confiança
      arrastando.ids.forEach((i) => (ed[vista].p[i] = [nx, ny, 1]));
      arrastando.q = [nx, ny];
      if (!rq)
        rq = requestAnimationFrame(() => {
          rq = 0;
          desenha();
          medidas();
        });
      return;
    }
    if (pan && s > 1) {
      ox = sx - pan.x0;
      oy = sy - pan.y0;
      tudo();
    }
  });
  const solta = (e) => {
    dedos.delete(e.pointerId);
    if (dedos.size < 2) pinca = null;
    if (!dedos.size) {
      const tinha = !!arrastando;
      arrastando = null;
      pan = null;
      if (tinha) {
        desenha();
        medidas();
      }
    }
  };
  cv.addEventListener('pointerup', solta);
  cv.addEventListener('pointercancel', solta);
  cv.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const [sx, sy] = local(e);
      zoomEm(s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), sx, sy);
    },
    { passive: false },
  );
  const redim = () => document.body.contains(cv) && tudo();
  window.addEventListener('resize', redim);
  document.getElementById('sc-cf-desf').onclick = () => {
    ed[vista].p = orig[vista].p.map((q) => q.slice());
    tudo();
    medidas();
  };
  document.getElementById('sc-cf-salvar').onclick = async (e) => {
    const bt = e.currentTarget;
    bt.disabled = true;
    bt.textContent = 'Salvando…';
    try {
      const an = scAnalisar(ed);
      const corpo = x.metricas && x.metricas.corpo;
      if (corpo) an.m.corpo = corpo;
      // avisos da composição continuam; os da postura são refeitos com os pontos conferidos
      const avisos = [...an.avisos, ...(q0.avisos || []).filter((a) => /cintura|composi/i.test(a))];
      const notas = scNotas(an.m);
      const ts = Date.now();
      const fotos = [];
      for (const f of x.fotos) {
        const marcada = scDesenha(cvs[f.vista], ed[f.vista], f.vista, an);
        const path = `${x.org_id}/${x.aluno_id}/scan/${x.id}-${f.vista}-c${ts}.jpg`;
        const up = await sb.storage.from('nx-fotos').upload(path, await scBlob(marcada), { contentType: 'image/jpeg' });
        if (up.error) throw up.error;
        fotos.push({ ...f, path });
      }
      const pontos = {},
        nd = {};
      SC_FOTOS.forEach((v) => {
        pontos[v] = ed[v].p.map((q) => q.map((n) => Math.round(n * 100) / 100));
        nd[v] = [ed[v].w, ed[v].h];
      });
      const agora = new Date().toISOString();
      const { error } = await sb
        .from('nx_scan')
        .update({
          metricas: an.m,
          pontuacao: notas,
          fotos,
          qualidade: {
            ...q0,
            avisos,
            cam: an.cam,
            por: an.por,
            pontos,
            dims: nd,
            pontos_app: q0.pontos_app || q0.pontos,
            conferido_em: agora,
            conferido_por: S.user.id,
          },
        })
        .eq('id', x.id);
      if (error) throw error;
      // as fotos marcadas antigas saem do armazenamento (as originais ficam)
      const velhas = x.fotos.map((f) => f.path).filter((pth) => !fotos.some((f) => f.path === pth));
      if (velhas.length)
        sb.storage
          .from('nx-fotos')
          .remove(velhas)
          .catch(() => {});
      window.removeEventListener('resize', redim);
      toast('Conferência salva. Fotos, medidas e nota refeitas.');
      location.hash = `${base}/${x.id}`;
    } catch (err) {
      console.error(err);
      if (typeof reportarErro === 'function') reportarErro(err, 'conferir scan');
      bt.disabled = false;
      bt.textContent = 'Salvar a conferência';
      toast('Não foi possível salvar. Verifique a internet e tente de novo.', true);
    }
  };
  trocaVista('frente');
}
