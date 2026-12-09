/* Nexos App · Avaliação do movimento por vídeo (arquivo 31v-movimento)
   Testes de movimento filmados com o celular, no protocolo da Nexos (5 repetições em cada): mobilidade de tornozelo
   com o pé a 12 cm da parede, agachamento com bastão acima da cabeça (de frente e dos dois lados), step down num step de
   15 cm e salto com aterrissagem. Usa o mesmo motor da análise biomecânica da corrida (MediaPipe Pose,
   no próprio aparelho; o vídeo não sai do celular): acha o momento certo (o fundo do agachamento, a aterrissagem, o
   joelho mais à frente), mede os ângulos e marca os quadros com as linhas e os números.
   Referências: Munro, Herrington e Carolan (2012) e Herrington (2014) para o ângulo do joelho no plano frontal em vídeo 2D;
   Mizner et al. (2012) para a razão de afastamento joelho/tornozelo; Crossley et al. (2011) e Rabin e Kozol (2010) para o step down (joelho, quadril e tronco em apoio de uma perna);
   Bennell et al. (1998) e Hoch e McKeon (2011) para o teste do joelho na parede; Cook et al. (2006) e a avaliação de
   agachamento com bastão (NASM) para as compensações do agachamento. */

/* movimento:puro:inicio (contas sem tela: testadas em scripts/testes/movimento.test.js) */
// protocolo da Nexos: nesta ordem, sempre com no mínimo 5 repetições (MV_REPS)
const MV_REPS = 5;
const MV_TESTES = {
  tornozelo: {
    nome: 'Mobilidade de tornozelo (direito e esquerdo)',
    curto: 'Mobilidade de tornozelo',
    vista: 'lado',
    lado: true,
    dur: 22,
    resumo: 'Pé a 12 cm da parede: quanto o joelho avança sobre o pé com o calcanhar no chão',
    dicas: [
      'Marque no chão 12 cm da parede (uma régua ou fita métrica ajuda). Ponha a ponta do pé de teste nessa marca.',
      'A outra perna fica atrás, como num passo. Mãos na parede para se equilibrar.',
      'Leve o joelho da frente em direção à parede sem tirar o calcanhar do chão, e volte. Faça 5 repetições.',
      'Se o joelho encostar na parede com folga, afaste o pé mais 2 a 3 cm e recomece: o que vale é o ponto em que o joelho mal encosta com o calcanhar no chão. Se a parede segurar o joelho antes, a medida sai menor que a sua mobilidade.',
      'Câmera parada, baixa (no chão ou num banco), de lado, a uns 2 metros, pegando o joelho e o tornozelo da perna de teste.',
      'Grave uma perna de cada vez: escolha aqui qual é a perna da frente. Depois grave a outra.',
      'Bermuda: o app precisa ver o joelho e o tornozelo.',
    ],
  },
  agach_frente: {
    nome: 'Agachamento com bastão acima da cabeça · de frente',
    curto: 'Agachamento com bastão (frente)',
    vista: 'frente',
    lado: false,
    dur: 20,
    resumo: 'Joelho para dentro, abertura dos joelhos e quadril indo para um lado',
    dicas: [
      'Câmera parada (tripé ou apoiada) na altura do quadril, de frente para você, a uns 3 metros.',
      'Corpo inteiro na imagem, dos pés às mãos com o bastão (cabo de vassoura) acima da cabeça.',
      'Pés na largura do quadril, apontando para a frente. Braços estendidos segurando o bastão acima da cabeça.',
      'Faça 5 agachamentos devagar, descendo o máximo que conseguir sem tirar o calcanhar do chão.',
      'Bermuda ou legging: calça larga esconde o joelho.',
    ],
  },
  agach_lado: {
    nome: 'Agachamento com bastão acima da cabeça · de lado (direito e esquerdo)',
    curto: 'Agachamento com bastão (lado)',
    vista: 'lado',
    lado: true,
    dur: 20,
    resumo: 'Profundidade, tronco, calcanhar e braços, filmado pelos dois lados',
    dicas: [
      'Câmera parada (tripé ou apoiada) na altura do quadril, de lado para você, a uns 3 metros.',
      'Corpo inteiro na imagem, dos pés às mãos com o bastão acima da cabeça.',
      'Pés na largura do quadril. Braços estendidos segurando o bastão acima da cabeça.',
      'Faça 5 agachamentos devagar, descendo o máximo que conseguir.',
      'Grave os dois lados: escolha aqui qual lado está virado para a câmera. Depois vire e grave o outro.',
      'Roupa justa: o app precisa ver o joelho, o quadril e o ombro.',
    ],
  },
  // a chave continua "unipodal" (é o nome guardado no banco); o teste é o step down
  unipodal: {
    nome: 'Step down (direito e esquerdo)',
    curto: 'Step down',
    vista: 'frente',
    lado: true,
    dur: 25,
    resumo: 'Num step de 15 cm, descer até o outro pé encostar no chão: joelho, quadril e tronco, perna por perna',
    dicas: [
      'Suba num step (degrau) de 15 cm com uma perna só, perto da borda. A outra perna fica para fora do step, solta.',
      'Mãos na cintura. Dobre o joelho de apoio e desça devagar até o pé de fora encostar de leve no chão, sem apoiar o peso. Suba de novo.',
      'Faça 5 repetições seguidas, no seu ritmo, sem tirar a mão da cintura.',
      'Câmera parada na altura do quadril, de frente para você, a uns 3 metros, pegando do step até a cabeça.',
      'Grave uma perna de cada vez: escolha aqui qual é a perna de apoio (a que fica em cima do step).',
      'Bermuda ou legging: o app precisa ver o joelho.',
    ],
  },
  salto: {
    nome: 'Salto com aterrissagem',
    curto: 'Salto com aterrissagem',
    vista: 'frente',
    lado: false,
    dur: 35,
    resumo: 'Joelho para dentro ao cair do salto, o momento de mais risco de lesão',
    dicas: [
      'Câmera parada na altura do quadril, de frente para você, a uns 3 metros, pegando o corpo todo.',
      'Suba num caixote ou degrau de uns 30 cm, com os pés na largura do quadril.',
      'Deixe o corpo cair do caixote (sem pular para cima), aterrisse com os dois pés e salte o mais alto que puder.',
      'Faça 5 saltos no mesmo vídeo, voltando para o caixote entre um e outro.',
      'Só faça se estiver sem dor nos joelhos e tornozelos.',
    ],
  },
};
const MV_ORDEM = {
  agach_frente: ['valgoE', 'valgoD', 'kasr', 'desvio'],
  agach_lado: ['profundidade', 'troncoTibia', 'calcanhar', 'bracos'],
  unipodal: ['valgo', 'pelve', 'troncoLat'],
  salto: ['valgoE', 'valgoD', 'kasr'],
  tornozelo: ['canela'],
};
// faixas: ok até a, atenção até b, depois fora (inv: maior é melhor)
const MV_REF = {
  valgo: { nome: 'Joelho para dentro', un: '°', a: 10, b: 15 },
  valgoE: { nome: 'Joelho esquerdo para dentro', un: '°', a: 8, b: 15 },
  valgoD: { nome: 'Joelho direito para dentro', un: '°', a: 8, b: 15 },
  kasr: { nome: 'Abertura dos joelhos', un: '', a: 0.8, b: 0.6, inv: true },
  desvio: { nome: 'Quadril indo para um lado', un: '%', a: 10, b: 20 },
  profundidade: { nome: 'Profundidade', un: '°', info: true },
  troncoTibia: { nome: 'Tronco à frente da canela', un: '°', a: 10, b: 20 },
  calcanhar: { nome: 'Calcanhar sai do chão', un: '°', a: 5, b: 10 },
  bracos: { nome: 'Braços caindo à frente', un: '°', a: 20, b: 35 },
  pelve: { nome: 'Queda do quadril', un: '°', a: 5, b: 8 },
  troncoLat: { nome: 'Tronco inclinado para o lado', un: '°', a: 5, b: 10 },
  canela: { nome: 'Ângulo da canela', un: '°', a: 38, b: 35, inv: true },
};
// no salto o joelho vai mais para dentro do que no agachamento: faixas próprias
const MV_REF_SALTO = { valgoE: { a: 12, b: 20 }, valgoD: { a: 12, b: 20 } };
function mvNivel(teste, k, v) {
  const r = { ...MV_REF[k], ...((teste === 'salto' && MV_REF_SALTO[k]) || {}) };
  if (v == null || !isFinite(v) || !r || r.info) return 'info';
  if (r.inv) return v >= r.a ? 'ok' : v >= r.b ? 'atencao' : 'fora';
  // joelho para fora e quadril que sobe (em vez de cair) não contam como problema destas medidas
  const x = k.startsWith('valgo') || k === 'pelve' ? v : Math.abs(v);
  return x <= r.a ? 'ok' : x <= r.b ? 'atencao' : 'fora';
}
const mvMeio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
// ângulo de um segmento com a vertical (0 = em pé), em graus
const mvVert = (baixo, cima) => (Math.atan2(Math.abs(cima[0] - baixo[0]), baixo[1] - cima[1]) * 180) / Math.PI;
/** ângulo do joelho no plano frontal (FPPA): quanto a linha quadril-joelho-tornozelo se dobra.
 *  Positivo = joelho para dentro (em direção ao meio do corpo); negativo = para fora. meioX: x do meio do corpo. */
function mvFppa(q, j, t, meioX) {
  const ang = psAng(q, j, t);
  if (ang == null || t[1] === q[1]) return null;
  const xLinha = q[0] + ((t[0] - q[0]) * (j[1] - q[1])) / (t[1] - q[1]);
  const lado = Math.sign(meioX - q[0]) || 1;
  const dentro = (j[0] - xLinha) * lado > 0;
  return (dentro ? 1 : -1) * (180 - ang);
}
/** razão de afastamento: distância entre os joelhos dividida pela distância entre os tornozelos (1 = alinhados) */
function mvKasr(jE, jD, tE, tD) {
  const dt = Math.abs(tE[0] - tD[0]);
  return dt > 1 ? Math.abs(jE[0] - jD[0]) / dt : null;
}
/** a coxa precisa aparecer para o ângulo do joelho visto de frente ter sentido: no fundo do agachamento ela aponta para a
 *  câmera e encurta na imagem, e o ângulo cresce sem o joelho ter ido para dentro ou para fora. Coxa projetada menor que
 *  metade da canela = não mede (o ângulo frontal é medido com a coxa visível, como em Munro et al., 2012). */
function mvCoxaVisivel(q, j, t, coxaRef, frac = 0.6) {
  const coxa = Math.hypot(q[0] - j[0], q[1] - j[1]),
    canela = Math.hypot(j[0] - t[0], j[1] - t[1]);
  // com o vídeo inteiro: a coxa precisa ter pelo menos 60% do tamanho que tem em pé (a canela também encurta no fundo).
  // No step down o joelho dobra uns 60° e a coxa aparece com uns 65%: ali o limite é 45%
  if (coxaRef) return coxa >= frac * coxaRef;
  return canela > 0 && coxa >= 0.5 * canela;
}
// além disso o valor é impossível para o teste (ponto trocado de perna, perna de trás medida no lugar da da frente)
const MV_LIMITE = {
  valgo: 45,
  valgoE: 45,
  valgoD: 45,
  canela: 60,
  pelve: 25,
  troncoLat: 30,
  desvio: 50,
  kasr: 3,
  calcanhar: 40,
};
// versão das contas gravada com cada análise (2: calcanhar em graus, perna da frente pelo pé no chão, câmera de frente)
const MV_VERSAO = 2;
// inclinação do pé (graus): linha do calcanhar à ponta com o chão. Cresce quando o calcanhar sobe
function mvPe(f, L) {
  const c = psPt(f, PS_LADO[L].c, 0.3),
    p = psPt(f, PS_LADO[L].p, 0.3);
  return c && p ? (Math.atan2(p[1] - c[1], Math.abs(p[0] - c[0]) || 1e-6) * 180) / Math.PI : null;
}
// valor robusto do teste a partir do pico de cada repetição: tira o pico fora da curva (ponto que pulou) e faz a média
// dos 3 maiores (no joelho na parede vale o máximo alcançado, medido em mais de uma tentativa: Bennell et al., 1998)
function mvPicoRobusto(v) {
  const a = v.filter((x) => x != null && isFinite(x));
  if (!a.length) return { v: null, ok: [] };
  const m = psMediana(a);
  const mad = psMediana(a.map((x) => Math.abs(x - m))) || 0;
  const tol = Math.max(8, 3 * mad);
  const ok = a.filter((x) => Math.abs(x - m) <= tol);
  const top = ok
    .slice()
    .sort((x, y) => y - x)
    .slice(0, 3);
  return { v: top.reduce((x, y) => x + y, 0) / top.length, ok };
}
const mvPlausivel = (k, v) => v == null || !isFinite(v) || !MV_LIMITE[k] || Math.abs(v) <= MV_LIMITE[k];
/** fundos das repetições: picos da altura do quadril na imagem (y cresce para baixo), separados por 0,8 s */
function mvFundos(ys, fps) {
  const v = ys.filter((y) => y != null);
  if (!v.length) return [];
  const lo = psPercentil(v, 0.05),
    hi = psPercentil(v, 0.95);
  const lim = lo + 0.6 * (hi - lo);
  const sep = Math.max(3, Math.round(0.8 * fps));
  const picos = [];
  for (let i = 0; i < ys.length; i++) {
    const y = ys[i];
    if (y == null || y < lim) continue;
    let max = true;
    for (let k = Math.max(0, i - sep); k <= Math.min(ys.length - 1, i + sep); k++)
      if (k !== i && ys[k] != null && (ys[k] > y || (ys[k] === y && k < i))) max = false;
    if (max) picos.push(i);
  }
  if (!picos.length) {
    let m = 0;
    ys.forEach((y, i) => y != null && (ys[m] == null || y > ys[m]) && (m = i));
    return [m];
  }
  return picos;
}
const mvPts = (f, ...ns) => {
  const r = ns.map((n) => psPt(f, n, 0.35));
  return r.every(Boolean) ? r : null;
};
// mediana de uma medida nos quadros escolhidos e o quadro que melhor representa (mais perto da mediana)
function mvMedida(ids, fn) {
  const vs = ids.map((i) => ({ i, v: fn(i) })).filter((x) => x.v != null && isFinite(x.v));
  if (!vs.length) return { v: null, i: ids[0], vs: [] };
  const m = psMediana(vs.map((x) => x.v));
  const rep = vs.reduce((a, x) => (Math.abs(x.v - m) < Math.abs(a.v - m) ? x : a));
  return { v: m, i: rep.i, vs: vs.map((x) => x.v) };
}
/** analisa os quadros de um teste. fr: [{ p: [[x, y, vis]...] }], fps, lado ('E'|'D' nos testes de uma perna).
 *  Devolve { m: medidas, momento: índice do quadro marcado, reps, aviso } */
function mvAnalisar(teste, fr, fps, lado) {
  const P = PS_P,
    LE = PS_LADO.E,
    LD = PS_LADO.D;
  const yQuadril = fr.map((f) => {
    const a = mvPts(f, P.quadrilE, P.quadrilD);
    return a ? (a[0][1] + a[1][1]) / 2 : null;
  });
  const ys = psSuavizar(yQuadril);
  const m = {};
  // análise dinâmica: o valor de cada repetição, em ordem (mostra se piora com o cansaço ou se varia muito)
  const serie = {};
  const med = (k, ids, fn) => {
    const r = mvMedida(ids, fn);
    serie[k] = r.vs;
    return r;
  };
  let momento = 0,
    reps = 0,
    aviso = null,
    ladoMedido = lado || null;
  const meioX = (f) => {
    const a = mvPts(f, P.quadrilE, P.quadrilD);
    return a ? (a[0][0] + a[1][0]) / 2 : null;
  };
  // tamanho da coxa em pé (o maior do vídeo), para saber quando ela some apontando para a câmera
  const coxaRef = {};
  [LE, LD].forEach((L) => {
    coxaRef[L === LE ? 'E' : 'D'] = psPercentil(
      fr.map((f) => {
        const a = mvPts(f, L.q, L.j);
        return a ? Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) : null;
      }),
      0.9,
    );
  });
  const fppa = (f, L) => {
    const a = mvPts(f, L.q, L.j, L.t);
    return a && mvCoxaVisivel(a[0], a[1], a[2], coxaRef[L === LE ? 'E' : 'D'], teste === 'unipodal' ? 0.45 : 0.6)
      ? mvFppa(a[0], a[1], a[2], meioX(f))
      : null;
  };
  // testes filmados de frente: com a câmera de lado os dois quadris ficam um atrás do outro e a largura some.
  // De frente, a distância entre os pontos do quadril passa de 20% do comprimento da perna; de lado fica perto de 5%
  const deFrente = () => {
    const larg = psMediana(
      fr.map((f) => {
        const a = mvPts(f, P.quadrilE, P.quadrilD);
        return a ? Math.abs(a[0][0] - a[1][0]) : null;
      }),
    );
    const perna = psMediana([psPerna(fr, 'E'), psPerna(fr, 'D')].filter(Boolean));
    return larg == null || !perna || larg / perna >= 0.12;
  };
  // repetição de verdade: o quadril desceu. Em relação ao tronco (não muda com a distância da câmera), a altura do
  // quadril sobre os tornozelos precisa cair pelo menos 15% da altura em pé. Quadro em pé no começo ou no fim
  // (pessoa chegando perto da câmera) não conta como repetição
  const altQ = (f) => {
    const a = mvPts(f, P.quadrilE, P.quadrilD, LE.t, LD.t, P.ombroE, P.ombroD);
    if (!a) return null;
    const q = mvMeio(a[0], a[1]),
      t = mvMeio(a[2], a[3]),
      o = mvMeio(a[4], a[5]);
    const tronco = Math.hypot(o[0] - q[0], o[1] - q[1]);
    return tronco > 1 ? (t[1] - q[1]) / tronco : null;
  };
  const desceram = (ids, fator = 0.85) => {
    const emPe = psPercentil(fr.map(altQ), 0.9);
    if (emPe == null) return ids;
    const ok = ids.filter((i) => {
      const h = altQ(fr[i]);
      return h == null || h <= fator * emPe;
    });
    return ok.length ? ok : ids;
  };
  // em cada repetição, o quadro mais fundo em que as duas coxas ainda aparecem (até 0,6 s antes ou depois do fundo)
  let trocouQuadro = false;
  const mediveis = (ids) => {
    const w = Math.max(2, Math.round(0.6 * fps));
    const ok = (i) => fppa(fr[i], LE) != null && fppa(fr[i], LD) != null;
    const out = [];
    ids.forEach((b) => {
      if (ok(b)) return out.push(b);
      trocouQuadro = true;
      let melhor = null;
      for (let k = Math.max(0, b - w); k <= Math.min(fr.length - 1, b + w); k++)
        if (ok(k) && ys[k] != null && (melhor == null || ys[k] > ys[melhor])) melhor = k;
      if (melhor != null) out.push(melhor);
    });
    return out;
  };
  const frontal = (ids0) => {
    const ids = mediveis(ids0);
    const vE = med('valgoE', ids, (i) => fppa(fr[i], LE));
    const vD = med('valgoD', ids, (i) => fppa(fr[i], LD));
    const k = med('kasr', ids.length ? ids : ids0, (i) => {
      const a = mvPts(fr[i], LE.j, LD.j, LE.t, LD.t);
      return a ? mvKasr(...a) : null;
    });
    m.valgoE = vE.v;
    m.valgoD = vD.v;
    m.kasr = k.v;
    // quadro marcado: o do joelho que mais vai para dentro
    momento = (vE.v ?? -99) >= (vD.v ?? -99) ? vE.i : vD.i;
  };
  const frontalOk = ['agach_frente', 'salto', 'unipodal'].includes(teste) ? deFrente() : true;
  if (teste === 'agach_frente') {
    const ids = desceram(mvFundos(ys, fps));
    reps = ids.length;
    frontal(ids);
    m.desvio = med('desvio', ids, (i) => {
      const a = mvPts(fr[i], LE.q, LD.q, LE.t, LD.t);
      if (!a) return null;
      const larg = Math.abs(a[0][0] - a[1][0]);
      return larg > 1 ? ((mvMeio(a[0], a[1])[0] - mvMeio(a[2], a[3])[0]) / larg) * 100 : null;
    }).v;
  } else if (teste === 'salto') {
    // cada aterrissagem: o ponto mais baixo do quadril depois de cair do caixote. Mede todas (5 saltos) e usa a mediana.
    // Cada salto tem até 2 aterrissagens (a queda do caixote e a volta do salto): as que ficam a menos de 1,8 s uma da
    // outra contam como o mesmo salto
    const ids = desceram(mvFundos(ys, fps));
    reps = ids.filter((i, k) => !k || i - ids[k - 1] > 1.8 * fps).length;
    frontal(ids);
  } else if (teste === 'unipodal') {
    // step down: de frente o app às vezes troca esquerda e direita. A perna de apoio é a do pé que fica parado em cima
    // do step; o outro pé sobe e desce até o chão a cada repetição
    const mov = (L) => {
      const ys = fr.map((f) => (psPt(f, PS_LADO[L].t, 0.35) || [0, null])[1]).filter((y) => y != null);
      return ys.length > 5 ? psPercentil(ys, 0.9) - psPercentil(ys, 0.1) : null;
    };
    const mE = mov('E'),
      mD = mov('D');
    const ap =
      mE == null
        ? 'D'
        : mD == null
          ? 'E'
          : Math.abs(mE - mD) < 0.2 * Math.max(mE, mD)
            ? lado || 'E'
            : mE < mD
              ? 'E'
              : 'D';
    ladoMedido = ap;
    const S = PS_LADO[ap],
      O = PS_LADO[ap === 'D' ? 'E' : 'D'];
    const ids = mvFundos(ys, fps);
    reps = ids.length;
    const v = med('valgo', ids, (i) => fppa(fr[i], S));
    m.valgo = v.v;
    momento = v.i;
    // queda do quadril do lado da perna levantada (positivo = caiu)
    m.pelve = med('pelve', ids, (i) => {
      const a = mvPts(fr[i], S.q, O.q);
      if (!a) return null;
      return (Math.atan2(a[1][1] - a[0][1], Math.abs(a[1][0] - a[0][0])) * 180) / Math.PI;
    }).v;
    m.troncoLat = med('troncoLat', ids, (i) => {
      const a = mvPts(fr[i], P.quadrilE, P.quadrilD, P.ombroE, P.ombroD);
      return a ? mvVert(mvMeio(a[0], a[1]), mvMeio(a[2], a[3])) : null;
    }).v;
  } else if (teste === 'agach_lado') {
    const L = psLadoVisivel(fr).lado;
    const S = PS_LADO[L];
    const ysL = psSuavizar(fr.map((f) => (psPt(f, S.q, 0.35) || [0, null])[1]));
    const joelho = (f) => {
      const a = mvPts(f, S.q, S.j, S.t);
      return a ? psAng(a[0], a[1], a[2]) : null;
    };
    // repetições pelo joelho dobrando (não muda com a distância da câmera); fundo de verdade: joelho dobrado pelo menos
    // 30° (em pé ele fica perto de 180°)
    const flex = psSuavizar(fr.map((f) => (joelho(f) == null ? null : 180 - joelho(f))));
    const ids0 = flex.some((x) => x != null) ? mvFundos(flex, fps) : mvFundos(ysL, fps);
    const idsOk = ids0.filter((i) => {
      const a = joelho(fr[i]);
      return a == null || a <= 150;
    });
    const ids = idsOk.length ? idsOk : ids0;
    reps = ids.length;
    // coxa em relação à linha paralela ao chão: positivo = quadril acima do joelho
    const prof = med('profundidade', ids, (i) => {
      const a = mvPts(fr[i], S.q, S.j);
      return a ? (Math.atan2(a[1][1] - a[0][1], Math.abs(a[1][0] - a[0][0]) || 1e-6) * 180) / Math.PI : null;
    });
    m.profundidade = prof.v;
    momento = prof.i;
    m.tronco = mvMedida(ids, (i) => {
      const a = mvPts(fr[i], S.q, S.o);
      return a ? mvVert(a[0], a[1]) : null;
    }).v;
    m.tibia = mvMedida(ids, (i) => {
      const a = mvPts(fr[i], S.t, S.j);
      return a ? mvVert(a[0], a[1]) : null;
    }).v;
    m.troncoTibia = m.tronco != null && m.tibia != null ? m.tronco - m.tibia : null;
    med('troncoTibia', ids, (i) => {
      const a = mvPts(fr[i], S.q, S.o, S.t, S.j);
      return a ? mvVert(a[0], a[1]) - mvVert(a[2], a[3]) : null;
    });
    // calcanhar: quanto o pé inclinou no fundo em relação a quando está em pé (graus). Comparar a inclinação do pé, e
    // não a altura do calcanhar, não sofre com a pessoa chegando perto da câmera nem com o ponto do calcanhar que treme
    const retos = fr
      .map((f) => [joelho(f), f])
      .filter((x) => x[0] != null)
      .sort((a, b) => b[0] - a[0]);
    const base = psMediana(retos.slice(0, Math.max(3, Math.round(retos.length * 0.2))).map((x) => mvPe(x[1], L)));
    const fundo = psMediana(ids.map((i) => mvPe(fr[i], L)));
    m.calcanhar = base != null && fundo != null ? Math.max(0, fundo - base) : null;
    // braços: o quanto a linha ombro-punho sai do prolongamento do tronco (0 = alinhados acima da cabeça)
    m.bracos = med('bracos', ids, (i) => {
      const a = mvPts(fr[i], S.q, S.o, S.pu);
      const ang = a ? psAng(a[0], a[1], a[2]) : null;
      return ang == null ? null : 180 - ang;
    }).v;
    m.ladoFilmado = L;
    ladoMedido = L;
  } else if (teste === 'tornozelo') {
    // a perna medida é a da frente: canela mais em pé e pé apoiado inteiro no chão. A de trás fica ajoelhada (canela
    // deitada) ou na ponta do pé (pé inclinado); o app às vezes troca os nomes das duas
    const nota = (L) => {
      const S = PS_LADO[L];
      const can = psMediana(
        fr.map((f) => {
          const a = mvPts(f, S.t, S.j);
          return a ? mvVert(a[0], a[1]) : null;
        }),
      );
      const pe = psMediana(fr.map((f) => mvPe(f, L)));
      return can == null ? null : can + Math.abs(pe ?? 20);
    };
    const nE = nota('E'),
      nD = nota('D');
    const fr0 =
      nE == null && nD == null
        ? lado || 'E'
        : nD == null
          ? 'E'
          : nE == null
            ? 'D'
            : Math.abs(nE - nD) < 5
              ? lado || (nE <= nD ? 'E' : 'D')
              : nE < nD
                ? 'E'
                : 'D';
    ladoMedido = fr0;
    const S = PS_LADO[fr0];
    const angs = fr.map((f) => {
      const a = mvPts(f, S.t, S.j);
      return a ? mvVert(a[0], a[1]) : null;
    });
    const sv = psSuavizar(angs);
    const picos = sv.some((x) => x != null) ? mvFundos(sv, fps) : [];
    reps = picos.length;
    const rob = mvPicoRobusto(picos.map((i) => sv[i]));
    const alvo = rob.v ?? psPercentil(sv, 0.95);
    let mi = 0;
    sv.forEach((v, i) => v != null && Math.abs(v - alvo) < Math.abs((sv[mi] ?? 1e9) - alvo) && (mi = i));
    m.canela = alvo;
    momento = mi;
    serie.canela = picos.map((i) => sv[i]).filter((x) => x != null && rob.ok.includes(x));
    // calcanhar: o pé inclina quando o calcanhar sai do chão. Compara o pé no ponto mais à frente com o pé quando a
    // canela está mais em pé (começo de cada repetição)
    const emPe = sv
      .map((v, i) => [v, i])
      .filter((x) => x[0] != null)
      .sort((a, b) => a[0] - b[0]);
    const base = psMediana(emPe.slice(0, Math.max(3, Math.round(emPe.length * 0.25))).map((x) => mvPe(fr[x[1]], fr0)));
    const noPico = psMediana((picos.length ? picos : [mi]).map((i) => mvPe(fr[i], fr0)));
    if (base != null && noPico != null && noPico - base > 8)
      aviso = 'O calcanhar parece ter saído do chão no ponto mais à frente: a medida pode estar maior que a real.';
  }
  // teste de frente filmado de lado: joelho para dentro, abertura e quadril indo para um lado não têm como ser medidos
  if (!frontalOk) {
    ['valgoE', 'valgoD', 'kasr', 'desvio', 'valgo', 'pelve', 'troncoLat'].forEach((k) => {
      if (k in m) m[k] = null;
      delete serie[k];
    });
    aviso =
      'A câmera não estava de frente para a pessoa (os dois lados do quadril aparecem um atrás do outro). Este teste é filmado de frente: grave de novo com a câmera de frente, na altura do quadril.';
  }
  if (trocouQuadro && ['agach_frente', 'salto'].includes(teste) && (m.valgoE != null || m.valgoD != null))
    aviso =
      'No fundo do agachamento a coxa fica de frente para a câmera e o ângulo do joelho visto de frente perde o sentido. O app mediu os joelhos no ponto mais baixo em que as coxas ainda aparecem.';
  // valor impossível para o teste não vale
  const fora = Object.keys(m).filter((k) => typeof m[k] === 'number' && !mvPlausivel(k, m[k]));
  fora.forEach((k) => (m[k] = null));
  if (fora.length)
    aviso = `O app descartou ${fora.map((k) => MV_REF[k].nome.toLowerCase()).join(' e ')}: o valor saiu fora do possível para este teste (ponto em lugar errado). Confira os pontos ou grave de novo.`;
  // qualidade: quantos quadros têm os pontos principais
  const vis = fr.filter((f) => mvPts(f, P.quadrilE, P.quadrilD, LE.j, LD.j, LE.t, LD.t)).length / (fr.length || 1);
  if (!aviso && vis < 0.6)
    aviso = 'Em parte do vídeo o app não achou o corpo inteiro. Para medir melhor, filme com o corpo todo na imagem.';
  if (!aviso && reps < MV_REPS)
    aviso = `O app achou ${reps} ${reps === 1 ? 'repetição' : 'repetições'}. O teste pede no mínimo ${MV_REPS}: com menos, a medida fica menos confiável. Se possível, grave de novo com ${MV_REPS} repetições.`;
  Object.keys(m).forEach((k) => typeof m[k] === 'number' && (m[k] = Math.round(m[k] * 100) / 100));
  m.versao = MV_VERSAO;
  // série só das medidas do teste, com 2 ou mais repetições, sem valores impossíveis
  const sr = {};
  (MV_ORDEM[teste] || []).forEach((k) => {
    const v = (serie[k] || []).filter((x) => x != null && isFinite(x) && mvPlausivel(k, x));
    if (v.length >= 2) sr[k] = v.map((x) => Math.round(x * 10) / 10);
  });
  if (Object.keys(sr).length) m.serie = sr;
  return { m, momento, reps, aviso, vis: Math.round(vis * 100), ladoMedido };
}
/** medidas de um quadro só, com os pontos conferidos pelo treinador. f: { p }, lado: perna medida ('E'|'D').
 *  Devolve as medidas do teste refeitas naquele quadro (as que precisam do vídeo inteiro ficam como estavam). */
function mvMedirQuadro(teste, f, ladoMedido, mAntes) {
  const P = PS_P,
    LE = PS_LADO.E,
    LD = PS_LADO.D;
  const m = { ...(mAntes || {}) };
  const qs = mvPts(f, P.quadrilE, P.quadrilD);
  const meio = qs ? (qs[0][0] + qs[1][0]) / 2 : null;
  const fppa = (L) => {
    const a = mvPts(f, L.q, L.j, L.t);
    return a && meio != null && mvCoxaVisivel(a[0], a[1], a[2]) ? mvFppa(a[0], a[1], a[2], meio) : null;
  };
  if (teste === 'agach_frente' || teste === 'salto') {
    m.valgoE = fppa(LE);
    m.valgoD = fppa(LD);
    const a = mvPts(f, LE.j, LD.j, LE.t, LD.t);
    m.kasr = a ? mvKasr(...a) : null;
    if (teste === 'agach_frente') {
      const b = mvPts(f, LE.q, LD.q, LE.t, LD.t);
      const larg = b ? Math.abs(b[0][0] - b[1][0]) : 0;
      m.desvio = larg > 1 ? ((mvMeio(b[0], b[1])[0] - mvMeio(b[2], b[3])[0]) / larg) * 100 : null;
    }
  } else if (teste === 'unipodal') {
    const S = PS_LADO[ladoMedido || 'E'],
      O = PS_LADO[ladoMedido === 'D' ? 'E' : 'D'];
    m.valgo = fppa(S);
    const a = mvPts(f, S.q, O.q);
    m.pelve = a ? (Math.atan2(a[1][1] - a[0][1], Math.abs(a[1][0] - a[0][0])) * 180) / Math.PI : null;
    const b = mvPts(f, P.quadrilE, P.quadrilD, P.ombroE, P.ombroD);
    m.troncoLat = b ? mvVert(mvMeio(b[0], b[1]), mvMeio(b[2], b[3])) : null;
  } else if (teste === 'agach_lado') {
    const S = PS_LADO[ladoMedido || m.ladoFilmado || 'E'];
    const qj = mvPts(f, S.q, S.j);
    m.profundidade = qj
      ? (Math.atan2(qj[1][1] - qj[0][1], Math.abs(qj[1][0] - qj[0][0]) || 1e-6) * 180) / Math.PI
      : null;
    const qo = mvPts(f, S.q, S.o);
    m.tronco = qo ? mvVert(qo[0], qo[1]) : null;
    const tj = mvPts(f, S.t, S.j);
    m.tibia = tj ? mvVert(tj[0], tj[1]) : null;
    m.troncoTibia = m.tronco != null && m.tibia != null ? m.tronco - m.tibia : null;
    const br = mvPts(f, S.q, S.o, S.pu);
    const ang = br ? psAng(br[0], br[1], br[2]) : null;
    m.bracos = ang == null ? null : 180 - ang;
  } else if (teste === 'tornozelo') {
    const S = PS_LADO[ladoMedido || 'E'];
    const a = mvPts(f, S.t, S.j);
    m.canela = a ? mvVert(a[0], a[1]) : null;
  }
  Object.keys(m).forEach((k) => {
    if (typeof m[k] !== 'number') return;
    m[k] = mvPlausivel(k, m[k]) ? Math.round(m[k] * 100) / 100 : null;
  });
  return m;
}
// análise dinâmica: o que a série das repetições mostra. dif: mudança que já conta (na unidade da medida)
const MV_DIF = {
  valgo: 4,
  valgoE: 4,
  valgoD: 4,
  kasr: 0.1,
  desvio: 5,
  profundidade: 8,
  troncoTibia: 5,
  calcanhar: 3,
  bracos: 6,
  pelve: 2,
  troncoLat: 2,
  canela: 3,
};
/** série de uma medida (em ordem) → { k: 'piora' | 'melhora' | 'varia' | 'constante', txt } (null com menos de 3) */
function mvTendencia(k, serie) {
  const v = (serie || []).filter((x) => x != null && isFinite(x));
  const d = MV_DIF[k];
  if (v.length < 3 || !d) return null;
  const n = Math.min(2, Math.floor(v.length / 2));
  const media = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  // sinal: + quando maior é pior (joelho para dentro, queda do quadril...); nas de "maior é melhor", o contrário
  const pior = MV_REF[k] && MV_REF[k].inv ? -1 : 1;
  const mud = (media(v.slice(-n)) - media(v.slice(0, n))) * pior;
  const amp = Math.max(...v) - Math.min(...v);
  if (k !== 'profundidade' && mud >= d)
    return { k: 'piora', txt: 'Piorou nas últimas repetições: o controle se perde com o cansaço.' };
  if (k !== 'profundidade' && mud <= -d)
    return { k: 'melhora', txt: 'Melhorou ao longo das repetições: o corpo foi se ajustando ao movimento.' };
  if (amp >= 2 * d)
    return { k: 'varia', txt: 'Variou bastante entre as repetições: o movimento ainda não é consistente.' };
  return { k: 'constante', txt: 'Constante nas repetições: o padrão se repete do mesmo jeito.' };
}
// resultado final: o último vídeo de cada teste e lado vira um retrato de como o corpo se movimenta
const MV_PROTOCOLO = [
  ['tornozelo', 'E'],
  ['tornozelo', 'D'],
  ['agach_frente', null],
  ['agach_lado', 'E'],
  ['agach_lado', 'D'],
  ['unipodal', 'E'],
  ['unipodal', 'D'],
  ['salto', null],
];
// frase de qualidade (ok) e de limitação (atenção ou fora) de cada medida; {l} = lado, {v} = valor
const MV_FRASE = {
  canela: ['Boa mobilidade do tornozelo {l}', 'Tornozelo {l} com pouca mobilidade: a canela avança pouco sobre o pé'],
  valgo: ['Joelho {l} alinhado com o pé no step down', 'Joelho {l} vai para dentro no step down'],
  valgoE: ['Joelho esquerdo alinhado com o pé {t}', 'Joelho esquerdo vai para dentro {t}'],
  valgoD: ['Joelho direito alinhado com o pé {t}', 'Joelho direito vai para dentro {t}'],
  kasr: ['Joelhos alinhados com os pés {t}', 'Joelhos se aproximam um do outro {t}'],
  desvio: ['Quadril centrado no agachamento', 'Quadril vai para um lado no agachamento'],
  troncoTibia: ['Tronco e canela equilibrados no agachamento', 'Tronco vai muito à frente no agachamento'],
  calcanhar: ['Calcanhar firme no chão no agachamento', 'Calcanhar sai do chão no agachamento'],
  bracos: [
    'Braços se mantêm acima da cabeça',
    'Braços caem para a frente: ombro e coluna torácica com pouca mobilidade',
  ],
  pelve: ['Quadril estável no step down, apoio {l}', 'Quadril cai no step down com apoio {l}: glúteo médio pede força'],
  troncoLat: ['Tronco firme no step down, apoio {l}', 'Tronco inclina para o lado no step down com apoio {l}'],
};
const MV_ONDE = { agach_frente: 'no agachamento', salto: 'na aterrissagem do salto' };
// diferença entre os lados que já merece atenção
const MV_ASSIM = { canela: 5, valgo: 6, pelve: 3, troncoLat: 3 };
/** itens: [{ teste, lado, metricas }] (o mais recente primeiro). Devolve qualidades, limitações, diferenças entre os
 *  lados, o que piora com o cansaço e os testes que faltam no protocolo */
function mvResumoCorpo(itens) {
  const ult = {};
  (itens || []).forEach((x) => {
    const k = x.teste + '|' + (x.lado || '');
    if (!ult[k]) ult[k] = x;
  });
  const out = { qualidades: [], limitacoes: [], diferencas: [], cansaco: [], faltam: [], feitos: 0 };
  const ladoTxt = (L, fem) =>
    L === 'E' ? (fem ? 'esquerda' : 'esquerdo') : L === 'D' ? (fem ? 'direita' : 'direito') : '';
  const r1 = (v) => Math.round(v * 10) / 10;
  MV_PROTOCOLO.forEach(([t, L]) => {
    const x = ult[t + '|' + (L || '')];
    if (!x) return out.faltam.push({ teste: t, lado: L });
    out.feitos++;
    const m = x.metricas || {};
    (MV_ORDEM[t] || []).forEach((k) => {
      const v = m[k];
      if (v == null || !isFinite(v) || !MV_FRASE[k]) return;
      const n = mvNivel(t, k, v);
      if (n === 'info') return;
      const txt = (n === 'ok' ? MV_FRASE[k][0] : MV_FRASE[k][1])
        .replace('{l}', ladoTxt(L))
        .replace('{t}', MV_ONDE[t] || '');
      (n === 'ok' ? out.qualidades : out.limitacoes).push({ teste: t, lado: L, k, v: r1(v), nivel: n, txt });
      const tend = m.serie && m.serie[k] ? mvTendencia(k, m.serie[k]) : null;
      if (tend && tend.k === 'piora') out.cansaco.push({ teste: t, lado: L, k, txt });
    });
  });
  // diferença entre as pernas (tornozelo e step down)
  ['tornozelo', 'unipodal'].forEach((t) => {
    const e = ult[t + '|E'],
      d = ult[t + '|D'];
    if (!e || !d) return;
    Object.keys(MV_ASSIM).forEach((k) => {
      const a = (e.metricas || {})[k],
        b = (d.metricas || {})[k];
      if (a == null || b == null || !(MV_ORDEM[t] || []).includes(k)) return;
      const dif = Math.abs(a - b);
      if (dif < MV_ASSIM[k]) return;
      const pior = MV_REF[k].inv ? (a < b ? 'E' : 'D') : a > b ? 'E' : 'D';
      out.diferencas.push({
        teste: t,
        k,
        dif: r1(dif),
        pior,
        txt: `${MV_REF[k].nome}: diferença de ${r1(dif)}${MV_REF[k].un} entre as pernas, pior na ${ladoTxt(pior, true)}`,
      });
    });
  });
  return out;
}
/** medidas de análises antigas (de antes da versão 2 das contas) que a revisão com os testes reais mostrou que saíam
 *  erradas: calcanhar em outra unidade e com a base errada, joelho de frente no fundo do agachamento (antes da
 *  conferência da coxa) e tornozelo medido na perna de trás. Devolve as chaves que não devem aparecer. */
function mvAntigasErradas(x) {
  const m = x.metricas || {},
    q = x.qualidade || {};
  // medidas conferidas pelo treinador (pontos arrastados à mão) valem como ele deixou
  if (m.versao >= 2 || q.conferido_em) return [];
  const out = [];
  if (m.calcanhar != null) out.push('calcanhar');
  if (['agach_frente', 'salto'].includes(x.teste) && !q.pontos) out.push('valgoE', 'valgoD');
  if (x.teste === 'tornozelo' && m.canela != null && q.pontos && q.lado_medido) {
    const f = { p: q.pontos };
    const nota = (L) => {
      const a = mvPts(f, PS_LADO[L].t, PS_LADO[L].j);
      return a ? mvVert(a[0], a[1]) + Math.abs(mvPe(f, L) ?? 20) : null;
    };
    const med = nota(q.lado_medido),
      outra = nota(q.lado_medido === 'E' ? 'D' : 'E');
    if (med != null && outra != null && med > outra + 15) out.push('canela');
  }
  return out;
}
function mvMotivoAntigo(x, ks) {
  const t = [];
  if (ks.includes('calcanhar')) t.push('o calcanhar era medido de outro jeito');
  if (ks.includes('valgoE') || ks.includes('valgoD')) t.push('o joelho era medido também no fundo, onde a coxa some');
  if (ks.includes('canela')) t.push('o app mediu a perna de trás');
  return t.join('; ');
}
/* movimento:puro:fim */

// textos de cada medida (o que é, e o que fazer quando sai do comum)
const MV_EXPLICA = {
  valgo:
    'Quanto o joelho vai em direção ao meio do corpo no fundo do agachamento. Joelho muito para dentro se associa a dor na frente do joelho e a lesões; costuma melhorar com força de glúteo médio e controle do quadril.',
  valgoE: 'Quanto o joelho esquerdo vai em direção ao meio do corpo no ponto mais baixo.',
  valgoD: 'Quanto o joelho direito vai em direção ao meio do corpo no ponto mais baixo.',
  kasr: 'Distância entre os joelhos dividida pela distância entre os tornozelos. Perto de 1, os joelhos ficam alinhados com os pés; abaixo de 0,6, eles se aproximam demais.',
  desvio:
    'Quanto o quadril se desloca para um dos lados no fundo, em relação aos pés (em % da largura do quadril). Pode indicar diferença de força ou de mobilidade entre os lados.',
  profundidade:
    'Ângulo da coxa com a linha paralela ao chão no ponto mais baixo. Abaixo de zero, o quadril desceu abaixo do joelho.',
  troncoTibia:
    'Quanto o tronco inclina a mais do que a canela. Num agachamento equilibrado, tronco e canela ficam quase paralelos. Tronco bem mais à frente costuma vir de pouca mobilidade do tornozelo ou do quadril, ou de pouca força do core.',
  calcanhar:
    'Quanto o pé inclinou no fundo do agachamento em relação a quando está em pé (calcanhar subindo). Calcanhar saindo do chão costuma indicar pouca mobilidade do tornozelo.',
  bracos:
    'Quanto os braços saem da linha do tronco e caem para a frente. Pode indicar pouca mobilidade do ombro e da coluna torácica.',
  pelve:
    'Quanto o quadril do lado da perna levantada cai. Queda grande indica pouca força do glúteo médio do lado do apoio.',
  troncoLat: 'Quanto o tronco inclina para o lado para equilibrar. Costuma compensar pouca força do quadril.',
  canela:
    'Ângulo da canela com a vertical com o calcanhar no chão (teste do joelho na parede), pela média das 3 melhores repetições. Menos de 35° indica tornozelo duro, o que se associa a lesões na corrida; diferença de mais de 5° entre as pernas também merece atenção. Se o joelho encostou na parede com folga, a parede segurou o movimento e a medida sai menor que a mobilidade real.',
};
const MV_NIVEL_TXT = { ok: 'Dentro do comum', atencao: 'Atenção', fora: 'Fora do comum', info: 'Informativo' };
const mvFmt = (k, v) => {
  if (v == null || !isFinite(v)) return '–';
  if (k === 'kasr') return f1(v, 2);
  if (k === 'profundidade')
    return `${f1(Math.abs(v), 0)}° ${v > 2 ? 'acima da paralela' : v < -2 ? 'abaixo da paralela' : '(na paralela)'}`;
  if (k.startsWith('valgo')) return `${f1(Math.abs(v), 0)}° ${v >= 0 ? 'para dentro' : 'para fora'}`;
  if (k === 'desvio') return `${f1(Math.abs(v), 0)}%`;
  if (k === 'pelve') return `${f1(Math.abs(v), 0)}° ${v >= 0 ? 'de queda' : 'para cima'}`;
  return f1(v, 0) + MV_REF[k].un;
};
const MV_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4" r="1.8"/><path d="M12 7v5"/><path d="m8 21 1.5-5H14l1.5 5"/><path d="M9.5 16 12 12l2.5 4"/><path d="M5 9h14"/></svg>';
const MV_COR = { ok: '#22c55e', atencao: '#f59e0b', fora: '#ef4444', info: '#46d6ff' };

/* ---------- quadro marcado com as linhas e os ângulos ---------- */
/** quadro do vídeo: a foto limpa (sem nada por cima) e os pontos na escala dela, para guardar e conferir depois */
async function mvQuadroLimpo(v, f) {
  await psBuscar(v, f.tv ?? f.t);
  const W = v.videoWidth,
    H = v.videoHeight;
  const cw = Math.min(720, W),
    sc = cw / W;
  const cv = document.createElement('canvas');
  cv.width = cw;
  cv.height = Math.round(H * sc);
  cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height);
  const p = f.p ? f.p.map((q) => (q ? [q[0] * sc, q[1] * sc, q[2]] : q)) : null;
  return { cv, p };
}
async function mvDesenha(v, f, teste, an, lado) {
  const { cv: limpo, p } = await mvQuadroLimpo(v, f);
  return { cv: mvDesenhaSobre(limpo, p, teste, an, lado), limpo, p };
}
/** desenha as linhas e os ângulos sobre a foto limpa. o.etiquetas = false: só as linhas, sem os textos */
function mvDesenhaSobre(img, pts, teste, an, lado, o = {}) {
  const cv = document.createElement('canvas');
  cv.width = img.width;
  cv.height = img.height;
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0, cv.width, cv.height);
  ctx.fillStyle = 'rgba(4,10,24,.25)';
  ctx.fillRect(0, 0, cv.width, cv.height);
  if (!pts) return cv;
  const f = { p: pts },
    sc = 1;
  const etq = o.etiquetas === false ? () => {} : psEtiqueta;
  // a perna medida (de apoio, ou a da frente no tornozelo) pode não ser a que o aluno escolheu: o app confere pelo vídeo
  lado = an.ladoMedido || lado;
  psEsqueleto(ctx, f.p, sc, null);
  const pt = (i) => (f.p[i] ? [f.p[i][0] * sc, f.p[i][1] * sc] : null);
  const cor = (k) => MV_COR[mvNivel(teste, k, an.m[k])];
  const joelho = (L, k) => {
    const s = PS_LADO[L];
    const q = pt(s.q),
      j = pt(s.j),
      t = pt(s.t);
    if (!q || !j || !t || an.m[k] == null) return;
    psLinha(ctx, q, t, 'rgba(255,255,255,.7)', 2, [8, 8]);
    psLinha(ctx, q, j, cor(k), 6);
    psLinha(ctx, j, t, cor(k), 6);
    etq(
      ctx,
      j[0] + (L === 'E' ? 14 : -200),
      j[1] - 20,
      `${f1(Math.abs(an.m[k]), 0)}° ${an.m[k] >= 0 ? 'p/ dentro' : 'p/ fora'}`,
      cor(k),
    );
  };
  if (teste === 'agach_frente' || teste === 'salto') {
    joelho('E', 'valgoE');
    joelho('D', 'valgoD');
  } else if (teste === 'unipodal') {
    const S = PS_LADO[lado],
      O = PS_LADO[lado === 'D' ? 'E' : 'D'];
    joelho(lado, 'valgo');
    const a = pt(S.q),
      b = pt(O.q);
    if (a && b && an.m.pelve != null) {
      psLinha(ctx, a, b, cor('pelve'), 6);
      psLinha(ctx, a, [b[0], a[1]], 'rgba(255,255,255,.7)', 2, [8, 8]);
      etq(
        ctx,
        Math.min(a[0], b[0]),
        Math.min(a[1], b[1]) - 60,
        `Quadril ${f1(Math.abs(an.m.pelve), 0)}°`,
        cor('pelve'),
      );
    }
  } else if (teste === 'agach_lado') {
    const S = PS_LADO[an.m.ladoFilmado || 'E'];
    const q = pt(S.q),
      o = pt(S.o),
      j = pt(S.j),
      t = pt(S.t),
      pu = pt(S.pu);
    if (q && o) {
      psLinha(ctx, q, o, cor('troncoTibia'), 6);
      psLinha(ctx, q, [q[0], q[1] - 160], 'rgba(255,255,255,.7)', 2, [8, 8]);
      etq(ctx, o[0] + 16, o[1] - 10, `Tronco ${f1(an.m.tronco, 0)}°`, cor('troncoTibia'));
    }
    if (j && t) {
      psLinha(ctx, t, j, cor('troncoTibia'), 6);
      psLinha(ctx, t, [t[0], t[1] - 160], 'rgba(255,255,255,.7)', 2, [8, 8]);
      etq(ctx, t[0] + 16, t[1] - 70, `Canela ${f1(an.m.tibia, 0)}°`, cor('troncoTibia'));
    }
    if (q && j) {
      psLinha(ctx, [j[0] - 120, j[1]], [j[0] + 120, j[1]], 'rgba(255,255,255,.7)', 2, [8, 8]);
      etq(
        ctx,
        j[0] - 100,
        j[1] + 18,
        `Coxa ${mvFmt('profundidade', an.m.profundidade).replace(' da paralela', '')}`,
        MV_COR.info,
      );
    }
    if (o && pu && an.m.bracos != null) {
      psLinha(ctx, o, pu, cor('bracos'), 6);
      etq(ctx, pu[0] + 14, pu[1], `Braços ${f1(an.m.bracos, 0)}°`, cor('bracos'));
    }
  } else if (teste === 'tornozelo') {
    const S = PS_LADO[lado];
    const j = pt(S.j),
      t = pt(S.t);
    if (j && t) {
      psLinha(ctx, t, [t[0], t[1] - Math.hypot(j[0] - t[0], j[1] - t[1])], 'rgba(255,255,255,.75)', 3, [8, 8]);
      psLinha(ctx, t, j, cor('canela'), 7);
      etq(ctx, j[0] + 16, j[1] - 20, `Canela ${f1(an.m.canela, 0)}°`, cor('canela'));
    }
  }
  return cv;
}
const mvBlob = (cv) => new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.85));

/* ---------- listas, detalhe e telas ---------- */
async function mvListar(alunoId) {
  const { data } = await sb
    .from('nx_movimento')
    .select('*')
    .eq('aluno_id', alunoId)
    .order('criado_em', { ascending: false })
    .limit(60);
  return (data || []).map(mvSaneia);
}
// análises feitas antes da conferência das contas: valor impossível para o teste não aparece (e o relatório explica)
function mvSaneia(x) {
  const m = { ...(x.metricas || {}) };
  const q = x.qualidade || {};
  const fora = Object.keys(m).filter((k) => typeof m[k] === 'number' && k !== 'versao' && !mvPlausivel(k, m[k]));
  // análises de antes da revisão das contas (sem versão): o que a revisão mostrou que saía errado não aparece
  const antigas = mvAntigasErradas(x).filter((k) => m[k] != null && !fora.includes(k));
  if (!fora.length && !antigas.length) return x;
  fora.concat(antigas).forEach((k) => (m[k] = null));
  const nomes = (ks) => ks.map((k) => MV_REF[k].nome.toLowerCase()).join(' e ');
  const txt = [
    fora.length
      ? `O app descartou ${nomes(fora)}: o valor saiu fora do possível para este teste (ponto em lugar errado, perna trocada ou coxa apontada para a câmera). Para medir, grave de novo.`
      : '',
    antigas.length
      ? `Esta análise foi feita antes da revisão das contas do app. ${nomes(antigas).replace(/^./, (c) => c.toUpperCase())} não ${antigas.length > 1 ? 'aparecem' : 'aparece'} porque podia sair errado (${mvMotivoAntigo(x, antigas)}). Para medir de novo, grave outro vídeo.`
      : '',
  ]
    .filter(Boolean)
    .join(' ');
  return {
    ...x,
    metricas: m,
    descartadas: fora.concat(antigas),
    qualidade: { ...q, aviso: q.aviso ? `${txt} ${q.aviso}` : txt },
  };
}
async function mvUrls(x) {
  const urls = {};
  await Promise.all(
    (x.quadros || []).map(async (q) => {
      const { data } = await sb.storage.from('nx-fotos').createSignedUrl(q.path, 3600);
      if (data && data.signedUrl) urls[q.path] = data.signedUrl;
    }),
  );
  return urls;
}
// texto da escolha de lado e do título de cada teste de um lado só
const MV_LADO_TXT = {
  tornozelo: { E: 'Perna da frente: esquerda', D: 'Perna da frente: direita', t: 'perna' },
  agach_lado: { E: 'Lado esquerdo para a câmera', D: 'Lado direito para a câmera', t: 'lado' },
  unipodal: { E: 'Apoio na esquerda', D: 'Apoio na direita', t: 'perna' },
};
const mvTitulo = (x) =>
  MV_TESTES[x.teste].curto +
  (x.lado
    ? (MV_LADO_TXT[x.teste] || {}).t === 'lado'
      ? ` · lado ${x.lado === 'E' ? 'esquerdo' : 'direito'}`
      : ` · perna ${x.lado === 'E' ? 'esquerda' : 'direita'}`
    : '');
function mvMedidasHTML(x, outro) {
  return `<div class="stack" style="margin-top:8px">${(MV_ORDEM[x.teste] || [])
    .filter((k) => x.metricas[k] != null)
    .map((k) => {
      const n = mvNivel(x.teste, k, x.metricas[k]);
      const cmp =
        outro && outro.metricas[k] != null
          ? `<p class="tiny dim" style="margin-top:4px">Outra perna (${fmtDia(outro.criado_em)}): ${mvFmt(k, outro.metricas[k])}${Math.abs(outro.metricas[k] - x.metricas[k]) > 5 ? ' · diferença de ' + f1(Math.abs(outro.metricas[k] - x.metricas[k]), 0) + '°' : ''}</p>`
          : '';
      return `<div class="card mv-med"><div class="row between" style="gap:8px"><b>${MV_REF[k].nome}</b><span class="mv-niv ${n}">${MV_NIVEL_TXT[n]}</span></div>
        <div class="mv-val">${mvFmt(k, x.metricas[k])}</div>${mvSerieHTML(k, x)}<p class="small muted">${MV_EXPLICA[k]}</p>${cmp}</div>`;
    })
    .join('')}</div>`;
}
// repetição a repetição: cada valor com a cor da faixa e a leitura da série
function mvSerieHTML(k, x) {
  const v = x.metricas.serie && x.metricas.serie[k];
  if (!v || v.length < 2) return '';
  const t = mvTendencia(k, v);
  return `<div class="mv-serie"><span class="tiny dim">Repetição a repetição</span><div class="mv-serie-v">${v
    .map(
      (y, i) =>
        `<span class="mv-rep ${mvNivel(x.teste, k, y)}" title="Repetição ${i + 1}"><small>${i + 1}ª</small>${esc(mvFmt(k, y).split(' ')[0])}</span>`,
    )
    .join('')}</div>${t ? `<p class="small mv-tend ${t.k}">${t.txt}</p>` : ''}</div>`;
}
function mvQuadrosHTML(x, urls) {
  return (x.quadros || [])
    .filter((q) => urls[q.path] || q.src)
    .map(
      (q) =>
        `<figure class="mv-quadro"><img src="${q.src || urls[q.path]}" alt=""><figcaption>${esc(q.legenda || '')}</figcaption></figure>`,
    )
    .join('');
}
const MV_RODAPE =
  '<p class="tiny dim" style="margin-top:14px">Medidas feitas pelo celular a partir do vídeo (2D), aproximadas e sensíveis ao ângulo da câmera. Quem interpreta é o seu treinador. Baseado em Munro et al. (2012), Herrington (2014), Mizner et al. (2012), Crossley et al. (2011), Bennell et al. (1998) e Hoch e McKeon (2011).</p>';

// central: corrida (análise biomecânica) e os testes de movimento
async function viewMovimento(sub) {
  loading();
  dockAluno();
  if (sub === 'nova') return mvNova(S.user.id, '#/movimento');
  const lista = await mvListar(S.user.id);
  if (sub) {
    const x = lista.find((y) => y.id === sub);
    if (!x)
      return ($app.innerHTML = `<a class="back" href="#/movimento">${I.back} Avaliação do movimento</a><p class="muted">Avaliação não encontrada.</p>`);
    const topo = `<a class="back" href="#/movimento">${I.back} Avaliação do movimento</a><p class="eyebrow">${fmtDia(x.criado_em)}</p><h1 class="h1">${esc(mvTitulo(x))}</h1>`;
    if (!x.enviado_em)
      return ($app.innerHTML = `${topo}<div class="card ps-rel"><span class="eyebrow">Com o seu treinador</span><p style="margin-top:6px">Seu treinador está analisando o vídeo e vai te mandar o resultado aqui mesmo. Você recebe uma notificação quando chegar.</p></div>`);
    const urls = await mvUrls(x);
    const outro = x.lado ? lista.find((y) => y.teste === x.teste && y.lado && y.lado !== x.lado && y.enviado_em) : null;
    $app.innerHTML = `${topo}
      ${x.comentario ? `<div class="card ps-rel pronto"><span class="eyebrow">O que o seu treinador viu</span><p style="margin-top:8px;white-space:pre-line">${esc(x.comentario)}</p></div>` : ''}
      ${mvQuadrosHTML(x, urls)}
      <p class="eyebrow" style="margin-top:18px">As medidas</p>${mvMedidasHTML(x, outro)}${MV_RODAPE}`;
    if (!x.visto_em)
      sb.rpc('nx_movimento_visto', { p_id: x.id }).then(
        () => {},
        () => {},
      );
    return;
  }
  const fC = faz('corrida');
  $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a><p class="eyebrow">Avaliações</p><h1 class="h1">Avaliação do movimento</h1>
    <p class="muted" style="margin-top:6px">Filme o teste com o celular e mande para o seu treinador. O app mede os ângulos no próprio aparelho, e o resultado chega aqui com a análise dele.</p>
    <div class="stack" style="margin-top:14px">
      ${fC ? `<a class="list-item" href="#/passada" style="color:inherit"><span class="ativ-ic">${PS_IC}</span><div class="grow"><b>Análise biomecânica da corrida</b><div class="small muted">Passada, joelho, tronco e quadril correndo</div></div>${I.chev}</a>` : ''}
      <a class="list-item" href="#/movimento/nova" style="color:inherit"><span class="ativ-ic">${MV_IC}</span><div class="grow"><b>Testes de movimento</b><div class="small muted">Mobilidade de tornozelo, agachamento com bastão, step down e salto com aterrissagem</div></div>${I.chev}</a>
    </div>
    ${mvResumoHTML(lista, true)}${mvListaHTML(lista, '#/movimento/')}`;
}
// resultado final do protocolo: qualidades e limitações do jeito de se movimentar, juntando todos os testes
function mvResumoHTML(lista, aluno) {
  const itens = aluno ? lista.filter((x) => x.enviado_em) : lista;
  const r = mvResumoCorpo(itens);
  if (!r.feitos) return '';
  const nomeT = (t, L) =>
    MV_TESTES[t].curto +
    (L
      ? (MV_LADO_TXT[t] || {}).t === 'lado'
        ? L === 'E'
          ? ' · lado esquerdo'
          : ' · lado direito'
        : L === 'E'
          ? ' · esquerda'
          : ' · direita'
      : '');
  const lista2 = (arr, cls) =>
    `<ul class="mv-res-l ${cls}">${arr.map((x) => `<li>${esc(x.txt)}${x.k && x.v != null ? ` <small>(${esc(mvFmt(x.k, x.v))})</small>` : ''}</li>`).join('')}</ul>`;
  const total = MV_PROTOCOLO.length;
  return `<div class="card mv-res" style="margin-top:16px"><span class="eyebrow">Resultado final</span>
    <div class="h2" style="margin-top:2px">${aluno ? 'Como o seu corpo se movimenta' : 'Como o corpo do aluno se movimenta'}</div>
    <p class="small muted" style="margin-top:4px">Juntando o último vídeo de cada teste: ${r.feitos} de ${total} vídeos do protocolo${r.feitos < total ? '. Com todos, o retrato fica completo.' : '.'}</p>
    ${r.qualidades.length ? `<p class="mv-res-t ok">Qualidades</p>${lista2(r.qualidades, 'ok')}` : ''}
    ${r.limitacoes.length ? `<p class="mv-res-t lim">Limitações</p>${lista2(r.limitacoes, 'lim')}` : ''}
    ${
      r.diferencas.length
        ? `<p class="mv-res-t lim">Diferença entre os lados</p>${lista2(
            r.diferencas.map((d) => ({ txt: d.txt })),
            'lim',
          )}`
        : ''
    }
    ${r.cansaco.length ? `<p class="mv-res-t lim">Piora com o cansaço</p><ul class="mv-res-l lim">${r.cansaco.map((c) => `<li>${esc(MV_REF[c.k].nome)}, ${esc(nomeT(c.teste, c.lado).toLowerCase())}: piorou nas últimas repetições</li>`).join('')}</ul>` : ''}
    ${r.faltam.length ? `<p class="mv-res-t">Falta gravar</p><ul class="mv-res-l">${r.faltam.map((f) => `<li>${esc(nomeT(f.teste, f.lado))}</li>`).join('')}</ul>` : ''}
    <p class="tiny dim" style="margin-top:10px">${aluno ? 'Medidas aproximadas, feitas pelo celular. O seu treinador usa este retrato para escolher os exercícios do seu treino.' : 'Medidas aproximadas, feitas pelo celular. Use este retrato para escolher os exercícios de força e mobilidade do aluno.'}</p>
  </div>`;
}
function mvListaHTML(lista, base) {
  if (!lista.length) return '';
  return `<p class="sec-lbl" style="margin-top:20px">Suas avaliações</p><div class="stack">${lista
    .map((x) => {
      const ruins = (MV_ORDEM[x.teste] || []).filter((k) =>
        ['atencao', 'fora'].includes(mvNivel(x.teste, k, x.metricas[k])),
      ).length;
      const sub = !S.staff
        ? x.enviado_em
          ? 'Resultado do treinador'
          : 'Com o treinador'
        : ruins
          ? `${ruins} ponto${ruins > 1 ? 's' : ''} para olhar`
          : 'Tudo dentro do comum';
      const tag = x.enviado_em
        ? `<span class="tag ok">${!S.staff && !x.visto_em ? 'Novo' : 'Enviado'}</span>`
        : `<span class="tag">${S.staff ? 'A enviar' : 'Aguardando'}</span>`;
      return `<a class="list-item" href="${base}${x.id}" style="color:inherit"><span class="ativ-ic">${MV_IC}</span><div class="grow"><b>${esc(mvTitulo(x))}</b><div class="small muted">${fmtDia(x.criado_em)} · ${sub}</div></div>${tag}${I.chev}</a>`;
    })
    .join('')}</div>`;
}

/* ---------- nova avaliação (aluno ou treinador) ---------- */
async function mvNova(alunoId, voltar, nomeAluno) {
  const st = { teste: null, lado: 'E', url: null, ini: 0, fim: 0 };
  const topo = `<a class="back" href="${voltar}">${I.back} Avaliação do movimento</a><p class="eyebrow">Novo teste${nomeAluno ? ' · ' + esc(firstName(nomeAluno)) : ''}</p>`;
  const passo1 = () => {
    $app.innerHTML = `${topo}<h1 class="h1">Qual teste?</h1>
      <div class="stack" style="margin-top:14px">${Object.entries(MV_TESTES)
        .map(
          ([k, t]) =>
            `<button type="button" class="list-item" data-t="${k}" style="width:100%;text-align:left"><span class="ativ-ic">${MV_IC}</span><div class="grow"><b>${t.nome}</b><div class="small muted">${t.resumo}</div></div>${I.chev}</button>`,
        )
        .join('')}</div>
      <p class="small muted" style="margin-top:12px">Faça na ordem da lista, com no mínimo 5 repetições em cada vídeo. No agachamento com bastão, grave de frente e dos dois lados. No tornozelo e no step down, grave as duas pernas, uma de cada vez, para comparar.</p>`;
    $app.querySelectorAll('[data-t]').forEach(
      (b) =>
        (b.onclick = () => {
          st.teste = b.dataset.t;
          passo2();
        }),
    );
    window.scrollTo(0, 0);
  };
  const passo2 = () => {
    const t = MV_TESTES[st.teste];
    $app.innerHTML = `${topo}<h1 class="h1">${t.nome}</h1>
      ${typeof mvtHTML === 'function' ? `<p class="sec-lbl" style="margin-top:12px">Como fazer</p>${mvtHTML(st.teste)}` : ''}
      <p class="sec-lbl" style="margin-top:14px">Passo a passo</p>
      <ol class="ps-dicas">${t.dicas.map((d) => `<li>${esc(d)}</li>`).join('')}</ol>
      ${t.lado ? `<div class="seg" id="mv-lado" style="margin-top:14px;grid-template-columns:1fr 1fr"><button type="button" data-l="E" class="${st.lado === 'E' ? 'on' : ''}">${MV_LADO_TXT[st.teste].E}</button><button type="button" data-l="D" class="${st.lado === 'D' ? 'on' : ''}">${MV_LADO_TXT[st.teste].D}</button></div>` : ''}
      <input type="file" accept="video/*" capture="environment" id="mv-gravar" hidden><input type="file" accept="video/*" id="mv-escolher" hidden>
      <p class="sec-lbl" style="margin-top:16px">Como quer mandar o vídeo?</p>
      <div class="ps-envio">
        <button type="button" class="ps-op" id="mv-b-gravar"><span class="ps-op-ic">${I.cam}</span><b>Gravar agora</b><small>Abre a câmera do celular</small></button>
        <button type="button" class="ps-op" id="mv-b-escolher"><span class="ps-op-ic">${PS_UP_IC}</span><b>Enviar um vídeo</b><small>Da galeria ou de um arquivo</small></button>
      </div>
      <p class="small muted" style="margin-top:12px">O vídeo não sai do celular. Só as medidas e os quadros marcados vão para o treinador.</p>
      <button class="link-btn small" id="mv-voltar" style="margin-top:10px">Escolher outro teste</button>`;
    const tut = $app.querySelector('.mvt');
    if (tut && t.lado) tut.dataset.lado = st.lado;
    if (tut && typeof mvtMontar === 'function') mvtMontar(tut);
    const sg = document.getElementById('mv-lado');
    if (sg)
      sg.onclick = (e) => {
        const b = e.target.closest('[data-l]');
        if (!b) return;
        st.lado = b.dataset.l;
        sg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
        if (tut) tut.dataset.lado = st.lado;
      };
    ['gravar', 'escolher'].forEach((k) => {
      const inp = document.getElementById('mv-' + k);
      document.getElementById('mv-b-' + k).onclick = () => inp.click();
      inp.onchange = () => {
        const f = inp.files && inp.files[0];
        if (!f) return;
        if (st.url) URL.revokeObjectURL(st.url);
        st.url = URL.createObjectURL(f);
        passo3();
      };
    });
    document.getElementById('mv-voltar').onclick = passo1;
    window.scrollTo(0, 0);
  };
  const passo3 = () => {
    const t = MV_TESTES[st.teste];
    $app.innerHTML = `${topo}<h1 class="h1">Escolha o trecho</h1>
      <p class="muted" style="margin-top:6px">Até ${t.dur} segundos, com o corpo inteiro na imagem e o teste completo.</p>
      <div class="ps-video"><video id="mv-v" src="${st.url}" playsinline muted preload="auto"></video><div class="ps-carr" id="mv-carr"><span class="ps-spin"></span><small>Carregando o vídeo…</small></div></div>
      <div class="field"><span id="mv-tr-t">Trecho</span><input type="range" id="mv-ini" min="0" max="0" step="0.1" value="0" class="ps-range"></div>
      <button class="btn block" id="mv-analisar" disabled>Analisar</button>
      <button class="link-btn small" id="mv-trocar" style="margin-top:10px">Trocar o vídeo</button>`;
    const v = document.getElementById('mv-v'),
      r = document.getElementById('mv-ini'),
      tt = document.getElementById('mv-tr-t');
    const atual = () => {
      st.ini = +r.value;
      st.fim = Math.min(v.duration, st.ini + t.dur);
      tt.textContent = `Trecho: de ${f1(st.ini, 1)} s a ${f1(st.fim, 1)} s`;
    };
    const tira = () => document.getElementById('mv-carr') && document.getElementById('mv-carr').remove();
    v.onloadeddata = tira;
    v.onloadedmetadata = () => {
      setTimeout(tira, 1500);
      if (!isFinite(v.duration) || v.duration < 1.5) {
        tt.textContent = 'Vídeo muito curto.';
        return;
      }
      r.max = Math.max(0, v.duration - t.dur).toFixed(1);
      r.value = '0';
      atual();
      v.currentTime = 0;
      document.getElementById('mv-analisar').disabled = false;
    };
    v.onerror = () => {
      tira();
      tt.textContent = 'Este vídeo não abriu no navegador. Tente gravar de novo ou em outro formato.';
    };
    r.oninput = () => {
      atual();
      v.currentTime = st.ini;
    };
    document.getElementById('mv-trocar').onclick = passo2;
    document.getElementById('mv-analisar').onclick = () => passo4(v);
    window.scrollTo(0, 0);
  };
  const passo4 = async (v) => {
    const t = MV_TESTES[st.teste];
    $app.innerHTML = `${topo}<h1 class="h1">Analisando o movimento</h1>
      <div class="card ps-prog"><div class="ps-barra"><i id="mv-p-b"></i></div><p class="ps-pct" id="mv-pct">0%</p>
      <p class="tiny dim" style="margin-top:6px" id="mv-et">Na primeira vez, o celular baixa o modelo de pontos do corpo. Deixe esta tela aberta.</p></div>
      <div class="ps-video ps-video-an"><canvas class="ps-vivo" id="mv-vivo"></canvas></div>`;
    $app.querySelector('.ps-video').prepend(v);
    const vivo = document.getElementById('mv-vivo'),
      pb = document.getElementById('mv-p-b'),
      pc = document.getElementById('mv-pct');
    const barra = (f) => {
      const x = Math.round(Math.max(0, Math.min(1, f)) * 100);
      pb.style.width = x + '%';
      pc.textContent = x + '%';
    };
    let res;
    try {
      await psMotor((f) => barra(f * 0.25));
      document.getElementById('mv-et').textContent = 'Encontrando os pontos do corpo, quadro a quadro.';
      res = await psProcessar(
        v,
        st.ini,
        st.fim,
        (p, q, W, H) => {
          barra(0.25 + p * 0.67);
          psDesenhaVivo(vivo, v, q, W, H);
        },
        1,
        30,
      );
    } catch (e) {
      console.error(e);
      if (typeof reportarErro === 'function') reportarErro(e, 'avaliação do movimento');
      pc.textContent =
        'Não foi possível analisar neste aparelho. Verifique a internet (na primeira vez o modelo é baixado) e tente de novo.';
      return;
    }
    const an = mvAnalisar(st.teste, res.fr, res.fps, t.lado ? st.lado : null);
    const okMedidas = (MV_ORDEM[st.teste] || []).some((k) => an.m[k] != null);
    if (!okMedidas) {
      $app.innerHTML = `${topo}<h1 class="h1">Não deu para medir</h1><p class="muted" style="margin-top:8px">O app não achou o corpo inteiro no vídeo. Confira as dicas: câmera parada, corpo todo na imagem e roupa justa.</p><button class="btn block" id="mv-de-novo" style="margin-top:14px">Gravar de novo</button>`;
      document.getElementById('mv-de-novo').onclick = passo2;
      return;
    }
    barra(0.95);
    const { cv, limpo, p: pts } = await mvDesenha(v, res.fr[an.momento] || res.fr[0], st.teste, an, st.lado);
    barra(1);
    const blob = await mvBlob(cv);
    const blobLimpo = await mvBlob(limpo);
    const legenda =
      st.teste === 'salto'
        ? 'Aterrissagem mais funda'
        : st.teste === 'tornozelo'
          ? 'Canela mais à frente com o calcanhar no chão'
          : 'Ponto mais baixo do agachamento';
    resultado({
      an,
      blob,
      src: cv.toDataURL('image/jpeg', 0.85),
      legenda,
      blobLimpo,
      pts,
      dims: [limpo.width, limpo.height],
    });
  };
  const resultado = ({ an, blob, src, legenda, blobLimpo, pts, dims }) => {
    const x = {
      teste: st.teste,
      lado: MV_TESTES[st.teste].lado ? st.lado : null,
      metricas: an.m,
      quadros: [{ src, legenda }],
      criado_em: new Date().toISOString(),
    };
    $app.innerHTML = `${topo}<h1 class="h1">${esc(mvTitulo(x))}</h1>
      ${an.aviso ? `<div class="card" style="margin-top:10px;border-color:rgba(214,120,0,.35)"><p class="small">${esc(an.aviso)}</p></div>` : ''}
      ${S.staff ? mvQuadrosHTML(x, {}) + `<p class="eyebrow" style="margin-top:18px">As medidas</p>${mvMedidasHTML(x)}` : `<div class="card ps-rel" style="margin-top:12px"><span class="eyebrow">Pronto para enviar</span><p style="margin-top:6px">O app mediu ${an.reps > 1 ? an.reps + ' repetições' : 'o teste'}. Envie para o seu treinador analisar: o resultado chega aqui com a análise dele.</p></div>${mvQuadrosHTML(x, {})}`}
      <button class="btn block" id="mv-salvar" style="margin-top:14px">${S.staff ? 'Salvar na ficha do aluno' : 'Enviar ao treinador'}</button>
      <button class="link-btn small" id="mv-refazer" style="margin-top:10px">Refazer o vídeo</button>${S.staff ? MV_RODAPE : ''}`;
    document.getElementById('mv-refazer').onclick = passo2;
    document.getElementById('mv-salvar').onclick = async (e) => {
      const bt = e.currentTarget;
      bt.disabled = true;
      bt.textContent = 'Enviando…';
      try {
        const id = crypto.randomUUID();
        const path = `${S.org.id}/${alunoId}/movimento/${id}-0.jpg`;
        const up = await sb.storage.from('nx-fotos').upload(path, blob, { contentType: 'image/jpeg' });
        if (up.error) throw up.error;
        // a foto sem marcação e os pontos ficam guardados para o treinador conferir, corrigir e ver sem as etiquetas
        const pathLimpo = `${S.org.id}/${alunoId}/movimento/${id}-0-limpo.jpg`;
        const ul = blobLimpo
          ? await sb.storage.from('nx-fotos').upload(pathLimpo, blobLimpo, { contentType: 'image/jpeg' })
          : { error: true };
        const pontos = (pts || []).map((q) => (q ? q.map((n) => Math.round(n * 100) / 100) : null));
        const { error } = await sb.from('nx_movimento').insert({
          id,
          org_id: S.org.id,
          aluno_id: alunoId,
          teste: x.teste,
          lado: x.lado,
          metricas: an.m,
          quadros: [ul.error ? { path, legenda } : { path, legenda, limpo: pathLimpo }],
          qualidade: {
            reps: an.reps,
            vis: an.vis,
            aviso: an.aviso,
            ...(ul.error ? {} : { pontos, dims, lado_medido: an.ladoMedido || null }),
          },
        });
        if (error) throw error;
        if (!S.staff) notificar('movimento_novo', id);
        toast(S.staff ? 'Salvo na ficha do aluno.' : 'Enviado! Seu treinador vai analisar.');
        location.hash = voltar.replace(/^#/, '#') + '/' + id;
      } catch (err) {
        console.error(err);
        if (typeof reportarErro === 'function') reportarErro(err, 'avaliação do movimento');
        bt.disabled = false;
        bt.textContent = S.staff ? 'Salvar na ficha do aluno' : 'Enviar ao treinador';
        toast('Não foi possível enviar. Verifique a internet e tente de novo.', true);
      }
    };
    window.scrollTo(0, 0);
  };
  passo1();
}

/* ---------- ficha do aluno (treinador) ---------- */
async function mvTreinador(box, m, sub) {
  const alunoId = m.user_id;
  const base = `#/aluno/${alunoId}/movimento`;
  if (sub === 'nova') return mvNova(alunoId, base, m.nome);
  if (sub && sub.startsWith('conferir-')) return mvConferir(box, m, sub.slice(9), base);
  const lista = await mvListar(alunoId);
  if (!sub) {
    box.innerHTML = `<p class="small muted">Testes filmados com o celular, 5 repetições em cada: mobilidade de tornozelo (pé a 12 cm da parede), agachamento com bastão acima da cabeça (de frente e dos dois lados), step down (step de 15 cm) e salto com aterrissagem. O aluno faz em Mais › Avaliação do movimento, ou você filma aqui.</p>
      <a class="btn block" href="${base}/nova" style="margin-top:12px">${I.cam} Novo teste</a>${mvResumoHTML(lista, false)}${mvListaHTML(lista, base + '/')}`;
    return;
  }
  const x = lista.find((y) => y.id === sub);
  if (!x) return (box.innerHTML = '<p class="muted">Avaliação não encontrada.</p>');
  const urls = await mvUrls(x);
  const outro = x.lado ? lista.find((y) => y.teste === x.teste && y.lado && y.lado !== x.lado) : null;
  const sug = mvSugestao(x, m.nome);
  box.innerHTML = `<a class="back" href="${base}">${I.back} Avaliação do movimento</a><p class="eyebrow">${fmtDia(x.criado_em)}${x.qualidade && x.qualidade.reps ? ` · ${x.qualidade.reps} repetiç${x.qualidade.reps > 1 ? 'ões' : 'ão'}` : ''}</p><h2 class="h2">${esc(mvTitulo(x))}</h2>
    ${x.qualidade && x.qualidade.aviso ? `<div class="card" style="margin-top:10px;border-color:rgba(214,120,0,.35)"><p class="small">${esc(x.qualidade.aviso)}</p></div>` : ''}
    ${(() => {
      const q = x.qualidade || {};
      const qd = (x.quadros || [])[0];
      if (!qd || !qd.limpo || !q.pontos)
        return '<p class="tiny dim" style="margin-top:10px">Esta avaliação é anterior à conferência de pontos: o quadro sem marcações não ficou guardado. As próximas já podem ser conferidas.</p>';
      const c = q.conferido_em;
      return `<a class="card tap sc-cf-cta${c ? ' feito' : ''}" href="${base}/conferir-${x.id}" style="margin-top:10px"><span class="sc-cf-ic">${c ? I.check : '✎'}</span><span class="grow"><b>${c ? 'Pontos conferidos' : 'Confira os pontos antes de enviar'}</b><small>${c ? `Em ${fmtDia(c)} às ${fmtHora(c)}. Toque para abrir de novo.` : 'Veja de perto onde o app marcou quadril, joelho e tornozelo e corrija o que estiver fora do lugar.'}</small></span><span class="ex-chev">${I.chev}</span></a>`;
    })()}
    ${anatSecaoHTML(
      [['agach_frente', 'salto', 'unipodal'].includes(x.teste) ? 'mvFrente' : 'mvLado'],
      (x.qualidade && x.qualidade.lado_medido) || x.lado || 'E',
    )}
    ${mvQuadrosHTML(x, urls)}${mvMedidasHTML(x, outro)}
    <div class="card" style="margin-top:14px"><span class="eyebrow">O que você viu</span>
      <textarea class="textarea" id="mv-com" rows="6" style="margin-top:8px" placeholder="O que o aluno deve saber e o que vai mudar no treino.">${esc(x.comentario || sug)}</textarea>
      <button class="btn block" id="mv-enviar" style="margin-top:10px">${x.enviado_em ? 'Reenviar ao aluno' : 'Enviar ao aluno'}</button>
      ${x.enviado_em ? `<p class="tiny dim" style="margin-top:6px">Enviado em ${fmtDia(x.enviado_em)} às ${fmtHora(x.enviado_em)}.</p>` : '<p class="tiny dim" style="margin-top:6px">O app sugeriu um texto a partir das medidas. Edite do seu jeito: o aluno só vê depois que você enviar.</p>'}
    </div>${MV_RODAPE}`;
  mvRegistrarZoom(x, urls);
  document.getElementById('mv-enviar').onclick = async (e) => {
    const bt = e.currentTarget;
    bt.disabled = true;
    const agora = new Date().toISOString();
    const { error } = await sb
      .from('nx_movimento')
      .update({ comentario: document.getElementById('mv-com').value.trim() || null, enviado_em: agora, visto_em: null })
      .eq('id', x.id);
    bt.disabled = false;
    if (error) return toast('Não foi possível enviar.', true);
    notificar('movimento', x.id);
    toast('Enviado. O aluno foi avisado.');
    mvTreinador(box, m, sub);
  };
}
// texto sugerido a partir das medidas (o treinador edita antes de enviar)
function mvSugestao(x, nome) {
  const pontos = (MV_ORDEM[x.teste] || [])
    .filter((k) => ['atencao', 'fora'].includes(mvNivel(x.teste, k, x.metricas[k])))
    .map((k) => `${MV_REF[k].nome.toLowerCase()} (${mvFmt(k, x.metricas[k])})`);
  const n = firstName(nome || '');
  if (!pontos.length)
    return `${n ? n + ', o' : 'O'} seu ${MV_TESTES[x.teste].curto.toLowerCase()} ficou dentro do comum em todas as medidas. Vamos manter o trabalho de força e mobilidade para continuar assim.`;
  return `${n ? n + ', no' : 'No'} ${MV_TESTES[x.teste].curto.toLowerCase()} apareceu ${pontos.join(' e ')}. Vou colocar no seu treino exercícios para isso e repetimos o teste em 6 a 8 semanas para comparar.`;
}
