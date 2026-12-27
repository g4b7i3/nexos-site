/* ---------- Retrospectiva na Nexos: do dia em que o aluno chegou até hoje, em cartões de story ----------
   Só coisas boas: cada cartão aparece apenas para quem tem aquele dado, e número que não ajuda fica de fora.
   As contas ficam em retroCalc (testadas em scripts/testes/retro.test.js); os cartões são desenhados em canvas
   (1080 × 1920), então o que a pessoa vê é exatamente o que ela baixa. O "atleta parecido" vem do banco
   (nx_retro_parecido), que devolve só o primeiro nome, a foto e a semelhança de ritmos. */

/* retro:puro:inicio — contas da retrospectiva (testadas em scripts/testes/retro.test.js) */
const RN_MES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const RN_DSEM = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const rnDia = (v) => {
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v))
    return new Date(+v.slice(0, 4), +v.slice(5, 7) - 1, +v.slice(8, 10));
  const x = new Date(v);
  return new Date(x.getFullYear(), x.getMonth(), x.getDate());
};
const rnDif = (a, b) => Math.round((b - a) / 864e5);
const rnChave = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const rnSegunda = (d) => {
  const x = new Date(d);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};
const rnPace = (s) => {
  const r = Math.round(s);
  return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`;
};
/** tempo de prova ou de trecho: 15:56, 1:03:14 */
const rnTempo = (s) => {
  const r = Math.round(s),
    h = Math.floor(r / 3600),
    m = Math.floor((r % 3600) / 60),
    ss = String(r % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
};
const rnN = (n, dec = 0) => {
  const [i, f] = Math.abs(n).toFixed(dec).split('.');
  return (n < 0 ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (f ? ',' + f : '');
};
const rnNota = (v) => rnN(Math.round(v * 10) / 10, Math.round(v * 10) % 10 ? 1 : 0);
const rnKmTxt = (v) => (v >= 100 ? rnN(v, 0) : rnNota(v));
const rnData = (d) => `${d.getDate()} de ${RN_MES[d.getMonth()]}`;
const rnDur = (seg) => {
  const m = Math.round(seg / 60),
    h = Math.floor(m / 60);
  return h ? `${h} h ${m % 60} min` : `${m} min`;
};
const rnSegTxt = (s) => {
  const r = Math.round(s);
  return r >= 60 ? `${Math.floor(r / 60)} min${r % 60 ? ` ${r % 60} s` : ''}` : `${r} s`;
};
const rnPl = (n, um, varios) => `${rnN(n)} ${n === 1 ? um : varios}`;
const rnMediana = (l) => {
  const s = l.slice().sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null;
};
const RN_TIPOS_PLANO = [
  'rodagem',
  'longao',
  'ritmo',
  'intervalado',
  'tiros',
  'fartlek',
  'regenerativo',
  'prova',
  'teste',
];
const rnNomeProprio = (n) =>
  String(n || '')
    .trim()
    .split(/\s+/)[0]
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase());
/** nome da prova: o da planilha; sem ela, o título do relógio sem a cidade na frente */
const rnNomeProva = (c, p) => {
  const t = String(c.titulo || '').trim(),
    cid = t.match(/^(.+?) - .+$/),
    generico = (v) =>
      !v ||
      /^(prova|corrida|treino)\b\s*([\d,.]+\s*km)?$/i.test(v) ||
      /^prova\b/i.test(v) ||
      /^[\d,.]+\s*km?$/i.test(v);
  if (!cid && !generico(t)) return t; // nome que a pessoa deu à atividade
  const pl = p && p.tipo === 'prova' && p.titulo ? p.titulo.split(' · ')[0].trim() : '';
  if (!generico(pl)) return pl;
  return cid ? `Prova em ${cid[1].trim()}` : `Prova de ${rnData(c.dia)}`;
};

/** todas as contas da retrospectiva; devolve null quando ainda não há treino suficiente */
function retroCalc(d, hoje) {
  const H = rnDia(hoje || new Date()),
    m = d.membro || {},
    ini0 = rnDia(m.criado_em || H),
    planos = {};
  (d.planos || []).forEach((p) => (planos[p.id] = p));
  const naJanela = (x) => x >= ini0 && x <= H;
  const C = (d.corridas || [])
    .filter(
      (c) => (!c.tipo || ['corrida', 'esteira', 'trail'].includes(c.tipo)) && c.distancia_m > 300 && c.duracao_s > 0,
    )
    .map((c) => ({
      ...c,
      dia: rnDia(c.data),
      hora: new Date(c.data).getHours(),
      pace: c.duracao_s / (c.distancia_m / 1000),
      plano: planos[c.plano_id] || null,
    }))
    .filter((c) => naJanela(c.dia))
    .sort((a, b) => new Date(a.data) - new Date(b.data));
  const F = (d.sessoes || [])
    .filter((s) => s.finalizado_em)
    .map((s) => ({ ...s, dia: rnDia(s.finalizado_em) }))
    .filter((s) => naJanela(s.dia));
  if (C.length + F.length < 3) return null;
  const R = { nome: rnNomeProprio(m.nome) || 'Atleta', fem: m.sexo === 'F', hoje: H };
  const diasSet = new Set([...C, ...F].map((x) => rnChave(x.dia)));
  const diasOrd = [...diasSet].sort().map(rnDia);
  const ini = diasOrd[0];
  R.ini = ini;
  R.dias = rnDif(ini, H) + 1;
  R.juntos = rnDif(ini0, H) + 1;
  R.nCorr = C.length;
  R.nForca = F.length;
  R.diasTreino = diasSet.size;
  const porDia = {};
  C.forEach((c) => (porDia[rnChave(c.dia)] = (porDia[rnChave(c.dia)] || 0) + 1));
  R.diasDuplos = Object.values(porDia).filter((n) => n > 1).length;

  /* semanas do calendário (segunda a domingo), da primeira com treino até a atual */
  const sem = [];
  for (let s = rnSegunda(ini); s <= H; s = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7))
    sem.push({ ini: s, km: 0, n: 0, forca: 0 });
  const idxSem = (dia) => Math.floor(rnDif(sem[0].ini, dia) / 7);
  C.forEach((c) => {
    const w = sem[idxSem(c.dia)];
    if (w) {
      w.km += c.distancia_m / 1000;
      w.n++;
    }
  });
  F.forEach((f) => {
    const w = sem[idxSem(f.dia)];
    if (w) w.forca++;
  });
  // a semana atual ainda não acabou: se ainda não teve treino, não conta contra a pessoa
  if (sem.length > 1 && H.getDay() !== 0 && !(sem[sem.length - 1].n + sem[sem.length - 1].forca)) sem.pop();
  R.sem = sem;
  R.semTot = sem.length;
  R.semCom = sem.filter((w) => w.n + w.forca).length;
  let seq = 1,
    best = 1,
    fim = diasOrd[0];
  for (let i = 1; i < diasOrd.length; i++) {
    seq = rnDif(diasOrd[i - 1], diasOrd[i]) === 1 ? seq + 1 : 1;
    if (seq > best) {
      best = seq;
      fim = diasOrd[i];
    }
  }
  R.seq =
    best >= 3 ? { n: best, de: new Date(fim.getFullYear(), fim.getMonth(), fim.getDate() - best + 1), ate: fim } : null;

  /* treinos da planilha feitos: só aparece quando a pessoa fez pelo menos 80% */
  const presc = (d.planos || []).filter(
    (p) => RN_TIPOS_PLANO.includes(p.tipo) && p.liberado !== false && naJanela(rnDia(p.data)) && rnDia(p.data) >= ini,
  );
  // feito = corrida ligada ao treino ou, sem ligação, corrida no mesmo dia (a "por fora" não conta); igual às telas da equipe
  const feitos = new Set(C.map((c) => c.plano_id).filter(Boolean));
  const diasSoltos = new Set(C.filter((c) => !c.plano_id && !c.avulsa).map((c) => +c.dia));
  const nFeitos = presc.filter((p) => feitos.has(p.id) || diasSoltos.has(+rnDia(p.data))).length;
  R.planilha = presc.length >= 5 && nFeitos / presc.length >= 0.8 ? { feitos: nFeitos, total: presc.length } : null;

  /* corrida: distância, tempo, subida */
  if (C.length) {
    R.km = C.reduce((s, c) => s + c.distancia_m, 0) / 1000;
    R.seg = C.reduce((s, c) => s + c.duracao_s, 0);
    R.paceGeral = R.seg / R.km;
    const longa = C.reduce((a, c) => (c.distancia_m > a.distancia_m ? c : a), C[0]);
    R.longa = { km: longa.distancia_m / 1000, dia: longa.dia };
    R.elev = Math.round(C.reduce((s, c) => s + (+c.elevacao_m || 0), 0));
    const semKm = sem.filter((w) => w.n);
    R.maiorSem = semKm.length >= 3 ? semKm.reduce((a, w) => (w.km > a.km ? w : a), semKm[0]) : null;
    if (R.dias >= 21) {
      const soma = (a, b) => C.filter((c) => c.dia >= a && c.dia <= b).reduce((s, c) => s + c.distancia_m, 0) / 1000;
      const k1 = soma(ini, new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + 6)),
        k2 = soma(new Date(H.getFullYear(), H.getMonth(), H.getDate() - 6), H);
      R.antesDepois = k1 >= 1 && k2 >= k1 * 1.1 ? { antes: k1, depois: k2 } : null;
    }
  }

  /* provas: o dia da planilha marcado como prova (o melhor ritmo do dia, para não pegar o aquecimento) */
  const provasDia = {};
  C.forEach((c) => {
    const t = c.titulo || '';
    const eh =
      ((c.plano && c.plano.tipo === 'prova') || (/\bprova\b/i.test(t) && !/ritmo de prova/i.test(t))) &&
      !/aquec|desaquec|fartlek/i.test(t) &&
      c.distancia_m >= 2000;
    const k = rnChave(c.dia);
    if (eh && (!provasDia[k] || c.pace < provasDia[k].pace)) provasDia[k] = c;
  });
  R.provas = Object.values(provasDia)
    .sort((a, b) => a.dia - b.dia)
    .map((c) => ({ nome: rnNomeProva(c, c.plano), dia: c.dia, km: c.distancia_m / 1000, pace: c.pace }));

  /* melhores marcas do relógio; marca fora do possível para a pessoa (erro de GPS) cai e vale a seguinte */
  const pmed = rnMediana(C.filter((c) => c.distancia_m >= 1000).map((c) => c.pace));
  R.paceTipico = pmed;
  const marcas = (k) =>
    C.filter((c) => c.est && c.est.m && +c.est.m[k] > 0)
      .map((c) => ({ seg: +c.est.m[k], dia: c.dia }))
      .sort((a, b) => a.seg - b.seg);
  const m5 = marcas('5000')[0] || null,
    m1 = marcas('1000').find((x) => (m5 ? x.seg >= 0.75 * (m5.seg / 5) : pmed ? x.seg >= 0.7 * pmed : true)) || null;
  R.marcas = [
    ['1 km', m1],
    ['5 km', m5],
    ['10 km', marcas('10000')[0]],
    ['21 km', marcas('21098')[0]],
  ].filter((x) => x[1]);

  /* ritmos dos tiros: fortes, moderados, corre e caminha; trecho muito acima do normal da pessoa sai da conta */
  const grupos = { forte: [], mod: [], cc: [], acel: [] };
  const passosCc = [];
  C.forEach((c) => {
    if (!c.voltas || !c.voltas.length) return;
    const x = { titulo: c.titulo, tipo: c.tipo, analise: { voltas: c.voltas } };
    let sr;
    try {
      sr = serieDe(x, c.plano);
      x._serie = sr;
      if (!sr || !sr.qual) return;
      const t = `${(c.plano && c.plano.titulo) || ''} ${c.titulo || ''}`.toLowerCase();
      const g = /caminha/.test(t)
        ? 'cc'
        : sr.titulo === 'Acelerações'
          ? 'acel'
          : sr.titulo === 'Sublimiar' || /moderad/.test(t)
            ? 'mod'
            : 'forte';
      tirosDe(x).forEach(
        (v) => v.d >= 80 && v.seg > 0 && grupos[g].push({ d: v.d, seg: v.seg, pace: v.seg / (v.d / 1000), dia: c.dia }),
      );
      if (g === 'cc' && sr.rep) {
        const co = (sr.rep.passos || []).find((p) => p.k === 'co');
        if (co && co.med === 'min' && co.v > 0) passosCc.push({ min: co.v, dia: c.dia });
      }
    } catch {}
  });
  // tiro forte vale: só cai o que passa de 2:00 por km (ninguém corre isso) e o erro grosseiro de GPS (mais de 35%
  // mais rápido que os próprios tiros da pessoa). No corre-e-caminha o GPS erra mais nos blocos curtos: lá o corte é 20%
  const limpa = (l, corte = 0.65) => {
    const md = rnMediana(l.map((v) => v.pace));
    return l.filter((v) => v.pace >= corte * md && v.pace >= 120);
  };
  const mediaG = (l) =>
    l.length >= 3 ? l.reduce((s, v) => s + v.seg, 0) / (l.reduce((s, v) => s + v.d, 0) / 1000) : null;
  const gf = limpa(grupos.forte),
    gm = limpa(grupos.mod),
    gc = limpa(grupos.cc, 0.8),
    ga = limpa(grupos.acel);
  const rapidos = [...gf, ...gc, ...ga].sort((a, b) => a.pace - b.pace);
  /* coerência: quem faz tiros e corre-e-caminha ganha uma linha só de trechos fortes; "moderado" mais rápido que
     "forte" vira uma média só; média que não é mais rápida que a de todas as corridas não aparece; e o trecho
     mais rápido só aparece se for mais rápido que o melhor quilômetro (senão os dois cartões se contradizem) */
  let fortes = gf.length ? [...gf, ...gc] : gf,
    forte = mediaG(fortes),
    mod = mediaG(gm),
    cc = gf.length ? null : mediaG(gc);
  if (forte && mod && mod <= forte * 1.02) {
    fortes = [...fortes, ...gm];
    forte = mediaG(fortes);
    mod = null;
  }
  const maisRapido = (v) => (v && R.paceGeral && v < R.paceGeral * 0.97 ? v : null);
  const ex = rapidos.length >= 3 ? rapidos[0] : null,
    teto = m1 ? m1.seg : R.paceGeral;
  R.ritmos = {
    forte: maisRapido(forte),
    mod: maisRapido(mod),
    cc: maisRapido(cc),
    extremo: ex && teto && ex.pace < teto ? ex : null,
  };
  if (passosCc.length >= 2) {
    const p0 = passosCc[0],
      pM = passosCc.reduce((a, p) => (p.min > a.min ? p : a), p0);
    R.blocos = pM.min >= p0.min * 2 ? { de: p0, para: pM } : null;
  }
  /* evolução do ritmo: as três primeiras corridas contra as três últimas (só para quem melhorou 10% ou mais) */
  const C1 = C.filter((c) => c.distancia_m >= 1000);
  if (C1.length >= 8) {
    const mp = (l) => l.reduce((s, c) => s + c.duracao_s, 0) / (l.reduce((s, c) => s + c.distancia_m, 0) / 1000);
    const a = mp(C1.slice(0, 3)),
      b = mp(C1.slice(-3));
    R.evolucao = b <= a * 0.9 ? { de: a, para: b, pct: Math.round((1 - b / a) * 100) } : null;
  }

  /* cadência e coração */
  const cad = C.filter((c) => c.cadencia > 120 && c.cadencia < 230);
  R.cad =
    cad.length >= 5
      ? {
          media: Math.round(cad.reduce((s, c) => s + c.cadencia, 0) / cad.length),
          max: Math.max(...cad.map((c) => c.cadencia)),
        }
      : null;
  const fc = C.filter((c) => c.fc_media > 60);
  R.fc =
    fc.length >= 5 ? { media: Math.round(fc.reduce((s, c) => s + c.fc_media, 0) / fc.length), n: fc.length } : null;

  /* horário e dia da semana */
  if (C.length >= 6) {
    const n = C.length,
      cedo = C.filter((c) => c.hora < 7).length,
      manha = C.filter((c) => c.hora < 12).length,
      fimDia = C.filter((c) => c.hora >= 17).length;
    const conta = (f) => {
      const o = {};
      C.forEach((c) => (o[f(c)] = (o[f(c)] || 0) + 1));
      return Object.entries(o).sort((a, b) => b[1] - a[1])[0];
    };
    const hh = conta((c) => c.hora),
      ds = conta((c) => c.dia.getDay());
    R.horario = {
      n,
      cedo,
      manha,
      fimDia,
      tipo: cedo / n >= 0.6 ? 'cedo' : manha / n >= 0.6 ? 'manha' : fimDia / n >= 0.6 ? 'fim' : null,
      hora: +hh[0],
      dsem: +ds[0],
      dsemN: ds[1],
    };
  }

  /* água, check-in, energia, tênis, mobilidade */
  const A = (d.agua || []).filter((a) => naJanela(rnDia(a.dia)) && a.ml > 0);
  R.agua =
    A.length >= 10
      ? {
          dias: A.length,
          litros: Math.round(A.reduce((s, a) => s + a.ml, 0) / 1000),
          meta: A.filter((a) => a.meta > 0 && a.ml >= a.meta).length,
        }
      : null;
  const P = (d.prontidao || []).filter((p) => naJanela(rnDia(p.dia)));
  if (P.length >= 7) {
    const md = (k) => {
      const l = P.map((p) => +p[k]).filter((v) => v > 0);
      return l.length >= 5 ? l.reduce((s, v) => s + v, 0) / l.length : null;
    };
    R.checkin = { n: P.length, sono: md('sono'), energia: md('energia') };
  }
  const kc = C.filter((c) => c.resumo_rel && +c.resumo_rel.kcal > 0);
  if (kc.length >= 5) {
    const ps = C.filter((c) => c.resumo_rel && +c.resumo_rel.passos > 0);
    R.energia = {
      kcal: Math.round(kc.reduce((s, c) => s + +c.resumo_rel.kcal, 0)),
      nKcal: kc.length,
      passos: ps.length >= 5 ? Math.round(ps.reduce((s, c) => s + +c.resumo_rel.passos, 0)) : 0,
      nPassos: ps.length,
    };
  }
  const tn = (d.tenis || [])
    .map((t) => {
      const l = C.filter((c) => c.tenis_id === t.id);
      return { nome: t.nome, km: l.reduce((s, c) => s + c.distancia_m, 0) / 1000, n: l.length };
    })
    .filter((t) => t.n)
    .sort((a, b) => b.km - a.km);
  R.tenis = tn.length >= 2 ? tn.slice(0, 4) : null;
  R.mob = (d.mob || 0) >= 3 ? d.mob : 0;

  /* força: exercícios feitos e cargas que subiram */
  if (F.length >= 3) {
    const Rg = (d.registros || []).filter((r) => naJanela(rnDia(r.criado_em)) && r.feito !== false);
    const porEx = {};
    Rg.filter((r) => +r.carga_kg > 0)
      .sort((a, b) => new Date(a.criado_em) - new Date(b.criado_em))
      .forEach((r) => (porEx[r.exercicio_nome] = porEx[r.exercicio_nome] || []).push(+r.carga_kg));
    const sub = Object.entries(porEx)
      .map(([nome, l]) => ({ nome, de: l[0], para: Math.max(...l), n: l.length }))
      .filter((x) => x.n >= 2 && x.para > x.de)
      .sort((a, b) => b.para / b.de - a.para / a.de || b.n - a.n);
    R.forca = {
      n: F.length,
      feitos: Rg.length,
      exs: new Set(Rg.map((r) => r.exercicio_nome)).size,
      sub: sub.slice(0, 2),
      subiu: sub.length > 0,
    };
  }

  /* atleta parecido: só com 90% ou mais de semelhança nos ritmos */
  const par = d.parecido;
  R.parecido =
    par && par.pct >= 90 && par.nome
      ? { nome: rnNomeProprio(par.nome), foto: par.foto_url || null, pct: Math.round(par.pct), fem: par.sexo === 'F' }
      : null;

  R.titulo = retroTitulo(R);
  return R;
}

/** título de atleta: vale o primeiro da lista que servir; ninguém fica sem */
function retroTitulo(R) {
  const h = R.horario,
    n = R.provas ? R.provas.length : 0,
    a = R.fem ? 'a' : 'o';
  const semAmbos = R.sem.filter((w) => w.n + w.forca);
  if (n >= 3) {
    const teto = (Math.floor(Math.max(...R.provas.map((p) => p.pace)) / 10) + 1) * 10;
    return [
      'competicao',
      'Atleta de',
      'Competição',
      `${rnN(n)} provas desde que chegou, todas abaixo de ${rnPace(teto)} por quilômetro.`,
    ];
  }
  if (R.longa && R.longa.km >= 30)
    return ['longa', 'Atleta de', 'Longa Distância', `A sua corrida mais longa teve ${rnNota(R.longa.km)} km.`];
  if (R.longa && R.longa.km > 18)
    return ['resistencia', 'Atleta de', 'Resistência', `A sua corrida mais longa teve ${rnNota(R.longa.km)} km.`];
  if (semAmbos.length >= 4 && semAmbos.every((w) => w.n && w.forca))
    return [
      'completo',
      'Atleta',
      `Complet${a}`,
      `Corrida e força em todas as ${rnN(semAmbos.length)} semanas de treino.`,
    ];
  if (h && h.cedo / h.n >= 0.7)
    return ['amanhecer', 'Atleta do', 'Amanhecer', `${rnN(h.cedo)} de ${rnN(h.n)} corridas começaram antes das 7h.`];
  if (h && h.fimDia / h.n >= 0.7)
    return [
      'entardecer',
      'Atleta do',
      'Entardecer',
      `${rnN(h.fimDia)} de ${rnN(h.n)} corridas começaram depois das 17h.`,
    ];
  if (R.km >= 30 && R.elev / R.km >= 15)
    return ['altimetria', 'Atleta de', 'Altimetria', `${rnN(R.elev)} m de subida em ${rnN(R.km)} km.`];
  if (R.evolucao && R.evolucao.pct >= 15)
    return [
      'ascensao',
      'Atleta em',
      'Ascensão',
      `O seu ritmo médio melhorou ${R.evolucao.pct}% desde as primeiras corridas.`,
    ];
  if (R.forca && R.forca.n >= 8 && R.forca.subiu)
    return ['forca', 'Atleta de', 'Força', `${rnN(R.forca.n)} treinos de força, com as cargas subindo.`];
  if (R.semTot >= 6 && R.semCom === R.semTot)
    return [
      'regularidade',
      'Atleta de',
      'Regularidade',
      `${rnN(R.semTot)} semanas seguidas com treino, desde o primeiro.`,
    ];
  if (R.semTot >= 4 && R.semCom / R.semTot >= 0.8)
    return [
      'disciplina',
      'Atleta de',
      'Disciplina',
      R.semCom === R.semTot
        ? `Você treinou em todas as ${rnN(R.semTot)} semanas desde o primeiro treino.`
        : `Você treinou em ${rnN(R.semCom)} das ${rnN(R.semTot)} semanas desde o primeiro treino.`,
    ];
  if (R.juntos < 28) return ['formacao', 'Atleta em', 'Formação', 'Os primeiros treinos já estão registrados.'];
  return [
    'nexos',
    'Atleta',
    'Nexos',
    R.diasTreino >= 10
      ? `${rnN(R.diasTreino)} dias de treino registrados na Nexos.`
      : 'Cada treino registrado conta a sua história.',
  ];
}

/** os cartões, na ordem em que aparecem; cada um só entra se a pessoa tem o dado */
function retroCartoes(R) {
  const L = [],
    H = R.hoje,
    mes = H.getMonth(),
    dia = H.getDate();
  const natal = mes === 11 && dia <= 25,
    virada = natal || (mes === 11 && dia > 25) || (mes === 0 && dia <= 6);
  const anoNovo = mes === 11 ? H.getFullYear() + 1 : H.getFullYear();
  const j = R.juntos,
    tempo =
      j < 14
        ? rnPl(j, 'dia', 'dias')
        : j < 60
          ? `${rnN(Math.floor(j / 7))} semanas`
          : j < 365
            ? `${rnN(Math.floor(j / 30))} meses`
            : 'mais de um ano';
  const add = (cor, deco, b) => L.push({ cor, deco, b: b.filter(Boolean) });

  add('navy', 'raia', [
    natal && ['arv'],
    ['rot', virada ? `${R.nome}, a Nexos deseja a você` : `${R.nome}, esta é a`],
    [
      'h2',
      natal ? 'Feliz Natal e um próspero Ano Novo' : virada ? 'Feliz Ano Novo' : 'sua retrospectiva na Nexos',
      1.25,
    ],
    [
      'tx',
      j < 180
        ? `Estamos juntos há ${tempo}. É pouco tempo, e mesmo assim já deu para juntar bastante coisa.`
        : `Estamos juntos há ${tempo}.`,
    ],
    ['tx', 'Veja o que você construiu desde que chegou à Nexos.'],
  ]);

  const partes = [
    R.nCorr && `**${rnPl(R.nCorr, 'corrida', 'corridas')}**`,
    R.nForca && `**${rnPl(R.nForca, 'treino de força', 'treinos de força')}**`,
  ].filter(Boolean);
  add('ciano', 'bar', [
    ['rot', `Desde ${rnData(R.ini)}`],
    ['num', rnN(R.nCorr + R.nForca), 'g'],
    ['h2', `${R.nForca ? 'treinos' : 'corridas'} em ${rnN(R.dias)} dias`],
    [
      'tx',
      `${partes.length > 1 ? `Foram ${partes.join(' e ')}. ` : ''}Você treinou em **${rnPl(R.diasTreino, 'dia diferente', 'dias diferentes')}**${R.diasDuplos ? `, e em ${rnN(R.diasDuplos)} deles correu duas vezes` : ''}.`,
    ],
  ]);

  const todas = R.semTot >= 2 && R.semCom === R.semTot,
    quase = R.semTot >= 4 && R.semCom / R.semTot >= 0.8;
  const duoC = [
    R.seq && [rnPl(R.seq.n, 'dia', 'dias'), `seguidos treinando, de ${rnData(R.seq.de)} a ${rnData(R.seq.ate)}`],
    R.planilha && [`${rnN(R.planilha.feitos)} de ${rnN(R.planilha.total)}`, 'treinos da planilha feitos'],
  ].filter(Boolean);
  if (todas || quase || duoC.length)
    add('creme', null, [
      ['rot', 'Constância'],
      [
        'num',
        todas ? rnN(R.semTot) : quase ? `${rnN(R.semCom)} de ${rnN(R.semTot)}` : rnN(R.diasTreino),
        todas ? 'g' : 'm',
      ],
      ['h2', todas ? 'semanas seguidas com treino' : quase ? 'semanas com treino' : 'dias de treino'],
      todas && R.semTot <= 12 && ['sem', R.semTot],
      duoC.length === 2 && ['duo', duoC[0], duoC[1]],
      todas && [
        'tx',
        `Desde o seu primeiro treino, em ${rnData(R.ini)}, nenhuma semana do calendário ficou em branco.`,
      ],
      duoC.length === 1 &&
        R.seq && [
          'tx',
          `A sua maior sequência foi de **${rnN(R.seq.n)} dias seguidos** treinando, de ${rnData(R.seq.de)} a ${rnData(R.seq.ate)}.`,
        ],
      duoC.length === 1 &&
        R.planilha && [
          'tx',
          `Você fez **${rnN(R.planilha.feitos)} dos ${rnN(R.planilha.total)} treinos** da planilha.`,
        ],
    ]);

  if (R.km >= 5) {
    const bs = R.sem.length >= 3 && R.sem.length <= 16;
    add('ouro', null, [
      ['rot', 'Distância'],
      ['num', `${rnKmTxt(R.km)} km`, 'm'],
      ['h2', `em ${rnPl(R.nCorr, 'corrida', 'corridas')}`],
      bs && ['cap', 'Quilômetros em cada semana'],
      bs && ['bars', R.sem.map((w) => w.km), true],
      [
        'tx',
        [
          R.maiorSem &&
            `A sua maior semana teve **${rnNota(R.maiorSem.km)} km** em ${rnPl(R.maiorSem.n, 'corrida', 'corridas')}.`,
          R.antesDepois &&
            `Nos primeiros sete dias você correu **${rnN(R.antesDepois.antes, 0)} km**; nos últimos sete, **${rnN(R.antesDepois.depois, 0)} km**.`,
        ]
          .filter(Boolean)
          .join(' ') || `A corrida mais longa teve **${rnNota(R.longa.km)} km**, em ${rnData(R.longa.dia)}.`,
      ],
    ]);
    add('azul', 'raia', [
      ['rot', 'Tempo em movimento'],
      ['num', rnDur(R.seg), 'p'],
      ['h2', 'correndo'],
      R.elev >= 100
        ? [
            'duo',
            [`${rnNota(R.longa.km)} km`, `a corrida mais longa, em ${rnData(R.longa.dia)}`],
            [`${rnN(R.elev)} m`, 'de subida acumulada'],
          ]
        : ['linhas', [['A corrida mais longa', `${rnNota(R.longa.km)} km`, rnData(R.longa.dia)]]],
    ]);
  }

  if (R.provas.length) {
    const n = R.provas.length,
      teto = (Math.floor(Math.max(...R.provas.map((p) => p.pace)) / 10) + 1) * 10;
    add('branco', null, [
      ['rot', 'Provas'],
      ['num', rnN(n), 'g'],
      ['h2', n >= 2 ? `provas, todas abaixo de ${rnPace(teto)} por km` : 'prova no período', 0.82],
      ['linhas', R.provas.slice(-5).map((p) => [p.nome, rnPace(p.pace), `${rnData(p.dia)}, ${rnNota(p.km)} km`])],
    ]);
  }

  if (R.marcas.length >= 2)
    add('navy', 'bar', [
      ['rot', 'Suas melhores marcas'],
      ['h2', 'Os trechos mais rápidos das suas corridas'],
      ['linhas', R.marcas.map(([k, x]) => [k, rnTempo(x.seg), rnData(x.dia)])],
    ]);

  const rt = R.ritmos,
    ex = rt.extremo;
  const linR = [
    rt.forte && ['Média dos tiros e treinos fortes', rnPace(rt.forte)],
    rt.mod && ['Média dos treinos moderados', rnPace(rt.mod)],
    rt.cc && ['Média dos trechos de corrida', rnPace(rt.cc), 'sem contar a caminhada'],
    R.paceGeral && [
      'Média de todas as corridas',
      rnPace(R.paceGeral),
      rt.cc ? 'corrida e caminhada somadas' : `os ${rnKmTxt(R.km)} km somados`,
    ],
    ex && [
      'O seu trecho mais rápido',
      rnPace(ex.pace),
      `${ex.d >= 950 ? `${rnNota(ex.d / 1000)} km` : `${rnN(Math.round(ex.d / 10) * 10)} m`} em ${rnSegTxt(ex.seg)}, em ${rnData(ex.dia)}`,
    ],
  ].filter(Boolean);
  if (linR.length >= 3)
    add('ouro', null, [
      ['rot', 'Ritmos'],
      ['h2', 'Os seus ritmos por quilômetro'],
      ['linhas', linR],
    ]);

  if (R.evolucao)
    add('azul', 'raia', [
      ['rot', 'Ritmo médio por quilômetro'],
      ['seta', rnPace(R.evolucao.de), rnPace(R.evolucao.para)],
      ['h2', 'das três primeiras corridas para as três últimas'],
      [
        'tx',
        `São **${rnSegTxt(R.evolucao.de - R.evolucao.para)} a menos** em cada quilômetro, ${R.evolucao.pct}% mais rápido.`,
      ],
    ]);
  if (R.blocos)
    add('navy', null, [
      ['rot', 'Correndo sem parar'],
      ['num', `${rnN(R.blocos.de.min)} → ${rnN(R.blocos.para.min)} min`, 'p'],
      ['h2', 'cada bloco de corrida'],
      [
        'faixa',
        R.blocos.de.min / R.blocos.para.min,
        `${rnData(R.blocos.de.dia)}, ${rnPl(R.blocos.de.min, 'minuto', 'minutos')} por vez`,
      ],
      ['faixa', 1, `${rnData(R.blocos.para.dia)}, ${rnPl(R.blocos.para.min, 'minuto seguido', 'minutos seguidos')}`],
    ]);

  if (R.cad)
    add('ciano', 'raia', [
      ['rot', 'Cadência'],
      ['num', rnN(R.cad.media), 'g'],
      ['h2', 'passos por minuto, em média'],
      R.cad.max > R.cad.media + 4 && [
        'tx',
        `Na corrida de passada mais rápida, você chegou a **${rnN(R.cad.max)} passos por minuto**.`,
      ],
    ]);
  if (R.fc)
    add('creme', 'bar', [
      ['rot', 'Coração'],
      ['num', rnN(R.fc.media), 'g'],
      ['h2', 'batimentos por minuto, em média'],
      ['tx', `Foi nesse compasso que o seu coração acompanhou **${rnPl(R.fc.n, 'corrida', 'corridas')}**.`],
    ]);
  if (R.energia)
    add('navy', 'bar', [
      ['rot', 'Energia'],
      ['num', rnN(R.energia.kcal), 'm'],
      ['h2', 'calorias gastas correndo'],
      R.energia.passos && [
        'tx',
        `O aparelho também contou **${R.energia.passos >= 10000 ? `${rnN(Math.round(R.energia.passos / 1000))} mil` : rnN(R.energia.passos)} passos** em ${rnN(R.energia.nPassos)} dessas corridas.`,
      ],
    ]);
  if (R.tenis)
    add('creme', null, [
      ['rot', 'Tênis'],
      ['num', rnN(R.tenis.length), 'g'],
      ['h2', 'pares na rotação'],
      ['linhas', R.tenis.map((t) => [t.nome, `${rnN(t.km, 0)} km`, rnPl(t.n, 'corrida', 'corridas')])],
    ]);

  const h = R.horario;
  if (h && h.tipo) {
    const q = h.tipo === 'cedo' ? h.cedo : h.tipo === 'manha' ? h.manha : h.fimDia;
    add('noite', null, [
      ['rot', 'O seu horário'],
      ['num', `${rnN(q)} de ${rnN(h.n)}`, 'm'],
      [
        'h2',
        h.tipo === 'cedo'
          ? 'corridas começaram antes das 7h'
          : h.tipo === 'manha'
            ? 'corridas de manhã'
            : 'corridas no fim do dia',
      ],
      [
        'duo',
        [`${h.hora}h`, 'a hora em que você mais começa a correr'],
        [RN_DSEM[h.dsem], `o dia em que você mais correu, ${rnPl(h.dsemN, 'vez', 'vezes')}`],
      ],
    ]);
  }
  if (R.forca) {
    const f = R.forca;
    add('creme', 'bar', [
      ['rot', 'Força'],
      ['num', rnN(f.n), 'g'],
      ['h2', 'treinos de força'],
      [
        'linhas',
        [
          f.feitos && ['Exercícios feitos', rnN(f.feitos), `somando os ${rnN(f.n)} treinos`],
          ...f.sub.map((s) => [s.nome, `${rnN(s.de, s.de % 1 ? 1 : 0)} → ${rnN(s.para, s.para % 1 ? 1 : 0)} kg`]),
        ].filter(Boolean),
      ],
      f.exs >= 5 && [
        'tx',
        `Você passou por **${rnN(f.exs)} exercícios diferentes**${f.subiu ? ', e as cargas já começaram a subir' : ''}.`,
      ],
    ]);
  }
  if (R.mob)
    add('ciano', 'bar', [
      ['rot', 'Mobilidade'],
      ['num', rnN(R.mob), 'g'],
      ['h2', 'sessões de mobilidade, alongamento e yoga'],
      ['tx', 'Cuidar do corpo também é treino.'],
    ]);
  if (R.agua)
    add('azul', 'bar', [
      ['rot', 'Hidratação'],
      ['num', `${rnN(R.agua.litros)} litros`, 'm'],
      ['h2', 'de água registrados'],
      [
        'tx',
        `Você anotou a água em **${rnN(R.agua.dias)} dias**${R.agua.meta / R.agua.dias >= 0.5 ? ` e bateu a meta em **${rnN(R.agua.meta)}** deles` : ''}.`,
      ],
    ]);
  if (R.checkin) {
    const c = R.checkin,
      bom = c.sono >= 3.5 && c.energia >= 3.5;
    add('ouro', 'raia', [
      ['rot', 'Check-in'],
      ['num', rnN(c.n), 'g'],
      ['h2', 'check-ins de prontidão'],
      [
        'tx',
        bom
          ? `Na média, o seu sono ficou em **${rnNota(c.sono)} de 5** e a energia em **${rnNota(c.energia)} de 5**.`
          : 'Cada resposta sobre como você acordou ajuda o treinador a acertar a carga do seu dia.',
      ],
    ]);
  }
  if (R.parecido) {
    const p = R.parecido;
    add('azul', null, [
      ['par', { l: R.nome[0], foto: R.foto || null }, { l: p.nome[0], foto: p.foto }],
      ['rot', 'Atleta parecido com você'],
      ['num', `${p.pct}%`, 'm'],
      ['h2', `de semelhança com ${p.nome}`],
      [
        'linhas',
        [
          R.paceTipico && ['Ritmo típico das corridas', rnPace(R.paceTipico)],
          ...R.marcas
            .filter((x) => x[0] === '1 km' || x[0] === '5 km')
            .map(([k, x]) => [k === '1 km' ? 'Melhor quilômetro' : 'Melhor 5 km', rnTempo(x.seg)]),
        ].filter(Boolean),
      ],
      ['tx', `É ${p.fem ? 'a' : 'o'} atleta da Nexos com ritmos mais próximos dos seus.`],
    ]);
  }
  const [k, l1, l2, frase] = R.titulo;
  add('navy', null, [
    ['selo', k],
    ['rot', j < 180 ? 'Neste começo na Nexos, você é' : 'Na Nexos, você é'],
    ['h2', `${l1}\n${l2}`, 1.25],
    ['tx', frase],
  ]);
  add('azul', 'raia', [
    ['rot', `${R.nome},`],
    [
      'h2',
      virada
        ? `que ${anoNovo} traga saúde, constância e novas linhas de chegada.`
        : 'que venham saúde, constância e novas linhas de chegada.',
    ],
    j < 300 && ['tx', `Isto foi só o começo. No fim de ${anoNovo}, a sua retrospectiva vai contar um ano inteiro.`],
    ['tx', '**Nexos Performance e Saúde**'],
    ['fim'],
  ]);
  return L;
}
/** o cartão em texto, para leitor de tela */
const retroTexto = (c) =>
  c.b
    .map((b) =>
      b[0] === 'linhas'
        ? b[1].map((l) => `${l[0]}: ${l[1]}${l[2] ? ` (${l[2]})` : ''}`).join('. ')
        : b[0] === 'duo'
          ? `${b[1][0]} ${b[1][1]}. ${b[2][0]} ${b[2][1]}`
          : b[0] === 'seta'
            ? `de ${b[1]} para ${b[2]}`
            : b[0] === 'faixa'
              ? b[2]
              : ['rot', 'num', 'h2', 'tx', 'cap'].includes(b[0])
                ? String(b[1]).replace(/\*\*/g, '').replace(/\n/g, ' ')
                : '',
    )
    .filter(Boolean)
    .map((t) => t.replace(/[.,]$/, ''))
    .join('. ');
/* retro:puro:fim */

/* ---------- selos dos títulos (traço dourado e branco em círculo azul-marinho) ---------- */
const RN_OURO = '#f1c65b';
const RN_SELO = {
  competicao: `<path d="M78 48l22 40 22-40" stroke="#fff"/><circle cx="100" cy="116" r="30"/><path d="M100 100l5 10 11 1.5-8 8 2 11-10-5.5-10 5.5 2-11-8-8 11-1.5z" fill="${RN_OURO}" stroke="none"/>`,
  longa: `<path d="M62 150L92 70M138 150L108 70" stroke="#fff"/><path d="M100 146v-14M100 118v-12M100 94v-9"/><path d="M100 70V44M100 46h24l-7 8 7 8h-24"/>`,
  resistencia: `<rect x="46" y="66" width="108" height="68" rx="34"/><rect x="62" y="82" width="76" height="36" rx="18" stroke="#fff"/><path d="M100 118v16"/>`,
  forca: `<path d="M70 100h60" stroke="#fff"/><rect x="54" y="74" width="16" height="52" rx="5"/><rect x="130" y="74" width="16" height="52" rx="5"/><path d="M44 86v28M156 86v28"/>`,
  completo: `<circle cx="82" cy="100" r="30"/><circle cx="118" cy="100" r="30" stroke="#fff"/>`,
  amanhecer: `<path d="M48 124h104" stroke="#fff"/><path d="M70 124a30 30 0 0160 0"/><path d="M100 74V60M64 88l-10-10M136 88l10-10M52 112H42M148 112h10"/><path d="M70 140h60" stroke="#fff" opacity=".6"/>`,
  entardecer: `<path d="M48 108h104" stroke="#fff"/><path d="M68 108a32 32 0 0164 0"/><path d="M64 122h72M76 136h48M88 150h24" stroke="#fff" opacity=".7"/>`,
  altimetria: `<path d="M44 138l34-58 18 28 14-20 46 50z"/><path d="M68 98l10-18 10 16" stroke="#fff"/>`,
  ascensao: `<path d="M52 142h26v-22h26v-22h26V76" stroke="#fff"/><path d="M112 62h32v32M144 62l-40 40"/>`,
  regularidade: `<path d="M50 140h100" stroke="#fff"/><path d="M62 128V78M81 128V78M100 128V78M119 128V78M138 128V78"/>`,
  disciplina: `<rect x="56" y="62" width="88" height="80" rx="8" stroke="#fff"/><path d="M56 84h88M78 54v16M122 54v16" stroke="#fff"/><path d="M80 112l14 14 28-30"/>`,
  formacao: `<path d="M100 150v-52" stroke="#fff"/><path d="M100 104c0-22-14-34-38-34 0 22 14 34 38 34zM100 118c0-18 12-28 32-28 0 18-12 28-32 28z"/>`,
  nexos: '', // o símbolo da marca é desenhado por cima (icons/simbolo.svg)
};
const rnSeloSvg = (k) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="1200" height="1200"><circle cx="100" cy="100" r="98" fill="#081230"/><circle cx="100" cy="100" r="88" fill="none" stroke="${RN_OURO}" stroke-width="2"/><circle cx="100" cy="100" r="82" fill="none" stroke="${RN_OURO}" stroke-width=".8" opacity=".6"/><g fill="none" stroke="${RN_OURO}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${RN_SELO[k] || RN_SELO.nexos}</g></svg>`;
const RN_ARV =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 170" width="480" height="680"><path d="M60 34 74 50 40 66 86 84 28 102 98 122 14 142 110 160" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M60 3l5.3 10.8 11.9 1.7-8.6 8.4 2 11.8L60 30.1l-10.6 5.6 2-11.8-8.6-8.4 11.9-1.7z" fill="#f1c65b"/></svg>';

/* ---------- desenho do cartão em canvas (1080 × 1920) ---------- */
const RN_W = 1080,
  RN_H = 1920,
  RN_PX = 86,
  RN_NAVY = '#0d1a3f';
const RN_COR = {
  navy: { fg: '#fff', rot: '#2fc4f2' },
  azul: { fg: '#fff', rot: '#2fc4f2' },
  noite: { fg: '#fff', rot: RN_OURO },
  ciano: { fg: RN_NAVY, bg: '#2fc4f2' },
  creme: { fg: RN_NAVY, bg: '#f3ecdc' },
  ouro: { fg: RN_NAVY, bg: RN_OURO },
  branco: { fg: RN_NAVY, bg: '#ffffff' },
};
const rnImgs = {};
const rnImg = (src, cors) =>
  rnImgs[src] ||
  (rnImgs[src] = new Promise((ok) => {
    const im = new Image();
    if (cors) im.crossOrigin = 'anonymous';
    im.onload = () => ok(im);
    im.onerror = () => ok(null);
    im.src = src;
  }));
const rnSvgImg = (svg) => rnImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
const rnFonte = (x, peso, px, fam) => (x.font = `${peso} ${Math.round(px)}px '${fam}'`);
/** retângulo de cantos arredondados (celulares antigos não têm roundRect) */
function rnRet(x, x0, y0, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  x.moveTo(x0 + q, y0);
  x.arcTo(x0 + w, y0, x0 + w, y0 + h, q);
  x.arcTo(x0 + w, y0 + h, x0, y0 + h, q);
  x.arcTo(x0, y0 + h, x0, y0, q);
  x.arcTo(x0, y0, x0 + w, y0, q);
  x.closePath();
}
/** quebra o texto em linhas, com trechos em **negrito** */
function rnQuebra(x, texto, maxW, px, fam, pesoN, pesoB) {
  const linhas = [];
  String(texto)
    .split('\n')
    .forEach((par) => {
      let neg = false,
        lin = [],
        w = 0;
      const sp = (rnFonte(x, pesoN, px, fam), x.measureText(' ').width);
      par.split(/(\*\*)/).forEach((tk) => {
        if (tk === '**') {
          neg = !neg;
          return;
        }
        tk.split(' ').forEach((p, i, arr) => {
          if (!p) {
            return;
          }
          rnFonte(x, neg ? pesoB : pesoN, px, fam);
          const pw = x.measureText(p).width,
            cola = i === 0 && !/^\s/.test(tk) && lin.length && !lin[lin.length - 1].esp;
          if (w + (lin.length && !cola ? sp : 0) + pw > maxW && lin.length) {
            linhas.push(lin);
            lin = [];
            w = 0;
          }
          const gap = lin.length && !cola ? sp : 0;
          lin.push({ t: p, neg, x: w + gap, esp: i < arr.length - 1 || /\s$/.test(tk) });
          w += gap + pw;
        });
      });
      if (lin.length) linhas.push(lin);
    });
  return linhas;
}
/** mede (desenhar=false) ou desenha os blocos a partir de y; devolve o y final */
function rnBlocos(x, c, k, y0, desenhar, im, faixas) {
  const cor = RN_COR[c.cor],
    maxW = RN_W - 2 * RN_PX;
  let y = y0;
  const txt = (texto, px, fam, pesoN, pesoB, lh, larg, alpha) => {
    const ls = rnQuebra(x, texto, larg || maxW, px, fam, pesoN, pesoB);
    ls.forEach((lin) => {
      if (desenhar) {
        x.globalAlpha = alpha || 1;
        x.fillStyle = cor.fg;
        x.textBaseline = 'alphabetic';
        lin.forEach((p) => {
          rnFonte(x, p.neg ? pesoB : pesoN, px, fam);
          x.fillText(p.t, RN_PX + p.x, y + px * 0.86);
        });
        x.globalAlpha = 1;
      }
      y += px * lh;
    });
  };
  /** texto de uma linha só, que encolhe até caber */
  const cabe = (t, px, larg, peso = 600, fam = 'Unbounded') => {
    let p = px;
    rnFonte(x, peso, p, fam);
    while (x.measureText(t).width > larg && p > 20) rnFonte(x, peso, (p -= 4), fam);
    return p;
  };
  const regua = (yy, x0 = RN_PX, w = maxW) => {
    if (!desenhar) return;
    x.fillStyle = cor.fg;
    x.globalAlpha = 0.9;
    x.fillRect(x0, yy, w, 3);
    x.globalAlpha = 1;
  };
  c.b.forEach((b, i) => {
    const t = b[0],
      ant = i ? c.b[i - 1][0] : '',
      yIni = y;
    let partes = null, // faixas menores dentro do bloco (cada linha da lista entra sozinha)
      inf = null; // dados para a contagem do número na animação
    if (t === 'arv' || t === 'selo') {
      const a = t === 'arv' ? 205 * k : 430 * k,
        w = t === 'arv' ? a : a,
        hh = t === 'arv' ? a * (170 / 120) : a;
      if (desenhar && im[t]) x.drawImage(im[t], RN_PX, y, w, hh);
      // Atleta Nexos: o símbolo da marca no centro do selo
      if (desenhar && t === 'selo' && im.simb) {
        const sw = w * 0.56,
          sh = sw * (im.simb.height / im.simb.width || 0.42);
        x.drawImage(im.simb, RN_PX + (w - sw) / 2, y + (hh - sh) / 2, sw, sh);
      }
      y += hh + 60 * k;
    } else if (t === 'par') {
      const r = 108 * k;
      if (desenhar)
        [b[1], b[2]].forEach((p, n) => {
          const cx = RN_PX + r + n * (2 * r - 50 * k),
            cy = y + r,
            foto = im['foto' + n];
          x.save();
          x.beginPath();
          x.arc(cx, cy, r, 0, 7);
          x.fillStyle = '#1b3f9c';
          x.fill();
          x.beginPath();
          x.arc(cx, cy, r - 11 * k, 0, 7);
          x.clip();
          if (foto) {
            const s = Math.max((2 * r) / foto.width, (2 * r) / foto.height);
            x.drawImage(foto, cx - (foto.width * s) / 2, cy - (foto.height * s) / 2, foto.width * s, foto.height * s);
          } else {
            x.fillStyle = n ? RN_OURO : '#2fc4f2';
            x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
            x.fillStyle = RN_NAVY;
            rnFonte(x, 600, 86 * k, 'Unbounded');
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText(String(p.l || '').toUpperCase(), cx, cy + 4 * k);
            x.textAlign = 'left';
          }
          x.restore();
        });
      y += 2 * r + 40 * k;
    } else if (t === 'rot') {
      if (desenhar) {
        rnFonte(x, 700, 47 * k, 'Manrope');
        x.fillStyle = cor.rot || cor.fg;
        x.globalAlpha = cor.rot ? 1 : 0.85;
        x.textBaseline = 'alphabetic';
        x.fillText(b[1], RN_PX, y + 40 * k);
        x.globalAlpha = 1;
      }
      y += 47 * k * 1.3 + 44 * k;
    } else if (t === 'num') {
      const px = cabe(b[1], (b[2] === 'g' ? 270 : b[2] === 'm' ? 200 : 140) * k, maxW);
      if (desenhar) {
        x.fillStyle = cor.fg;
        x.textBaseline = 'alphabetic';
        x.fillText(b[1], RN_PX - px * 0.03, y + px * 0.8);
      }
      const mN = String(b[1]).match(/^(\d[\d.]*)(?:,(\d+))?(\D.*)?$/);
      if (mN)
        inf = {
          px,
          bx: RN_PX - px * 0.03,
          by: y + px * 0.8,
          cor: cor.fg,
          val: parseFloat(`${mN[1].replace(/\./g, '')}.${mN[2] || '0'}`),
          dec: mN[2] ? mN[2].length : 0,
          suf: mN[3] || '',
        };
      y += px * 0.98 + 10 * k;
    } else if (t === 'h2') {
      txt(b[1], 80 * k * (b[2] || 1), 'Unbounded', 600, 600, 1.12);
    } else if (t === 'tx') {
      y += (ant === 'tx' ? 26 : 52) * k;
      txt(b[1], 50 * k, 'Manrope', 500, 800, 1.4, Math.min(maxW, 860));
    } else if (t === 'cap') {
      y += 54 * k;
      txt(b[1], 36 * k, 'Manrope', 700, 700, 1.3, maxW, 0.8);
    } else if (t === 'bars') {
      y += (ant === 'cap' ? 14 : 60) * k;
      const v = b[1],
        hh = 300 * k,
        mx = Math.max(...v, 0.1),
        gap = 14,
        bw = (maxW - gap * (v.length - 1)) / v.length,
        rot = b[2] && v.length <= 10;
      if (desenhar)
        v.forEach((val, n) => {
          const bh = Math.max(6, (val / mx) * hh * (rot ? 0.84 : 1)),
            bx = RN_PX + n * (bw + gap);
          x.fillStyle = val === mx ? '#b93a0a' : RN_NAVY;
          x.beginPath();
          rnRet(x, bx, y + hh - bh, bw, bh, 12);
          x.fill();
          if (rot) {
            rnFonte(x, 800, 31 * k, 'Manrope');
            x.fillStyle = RN_NAVY;
            x.textAlign = 'center';
            x.fillText(rnN(Math.round(val)), bx + bw / 2, y + hh - bh - 10);
            x.textAlign = 'left';
          }
        });
      y += hh;
    } else if (t === 'sem') {
      y += 60 * k;
      const n = b[1],
        gap = 19,
        d = Math.min(120, (maxW - gap * (n - 1)) / n);
      if (desenhar)
        for (let q = 0; q < n; q++) {
          const cx = RN_PX + q * (d + gap) + d / 2,
            cy = y + d / 2;
          x.fillStyle = RN_NAVY;
          x.beginPath();
          x.arc(cx, cy, d / 2, 0, 7);
          x.fill();
          x.strokeStyle = '#f3ecdc';
          x.lineWidth = d * 0.1;
          x.lineCap = 'round';
          x.lineJoin = 'round';
          x.beginPath();
          x.moveTo(cx - d * 0.2, cy);
          x.lineTo(cx - d * 0.04, cy + d * 0.16);
          x.lineTo(cx + d * 0.22, cy - d * 0.14);
          x.stroke();
        }
      y += d;
    } else if (t === 'linhas') {
      y += 56 * k;
      partes = [];
      b[1].forEach((l) => {
        const yL = partes.length ? y : yIni;
        regua(y);
        y += 22 * k;
        cabe(l[1], 56 * k, maxW * 0.5);
        const wv = x.measureText(l[1]).width,
          alt = 44 * k * 1.25 + (l[2] ? 33 * k * 1.3 : 0);
        if (desenhar) {
          x.fillStyle = cor.fg;
          x.textBaseline = 'middle';
          x.textAlign = 'right';
          x.fillText(l[1], RN_W - RN_PX, y + alt / 2 + 2);
          x.textAlign = 'left';
          x.textBaseline = 'alphabetic';
          const larg = maxW - wv - 30;
          cabe(l[0], 44 * k, larg, 700, 'Manrope');
          x.fillText(l[0], RN_PX, y + 40 * k);
          if (l[2]) {
            cabe(l[2], 33 * k, larg, 500, 'Manrope');
            x.globalAlpha = 0.8;
            x.fillText(l[2], RN_PX, y + 44 * k * 1.25 + 28 * k);
            x.globalAlpha = 1;
          }
        }
        y += alt + 16 * k;
        partes.push([yL, y]);
      });
    } else if (t === 'duo') {
      y += 60 * k;
      const gap = 44,
        cw = (maxW - gap) / 2,
        y1 = y;
      let yMax = y;
      [b[1], b[2]].forEach((col, n) => {
        const x0 = RN_PX + n * (cw + gap);
        regua(y1, x0, cw);
        let yy = y1 + 22 * k;
        const pv = cabe(col[0], 78 * k, cw);
        if (desenhar) {
          x.fillStyle = cor.fg;
          x.textBaseline = 'alphabetic';
          x.fillText(col[0], x0, yy + pv * 0.84);
        }
        yy += 78 * k * 1.12;
        rnQuebra(x, col[1], cw, 38 * k, 'Manrope', 700, 700).forEach((lin) => {
          if (desenhar) {
            x.fillStyle = cor.fg;
            lin.forEach((p) => {
              rnFonte(x, 700, 38 * k, 'Manrope');
              x.fillText(p.t, x0 + p.x, yy + 38 * k * 0.86);
            });
          }
          yy += 38 * k * 1.3;
        });
        yMax = Math.max(yMax, yy);
      });
      y = yMax;
    } else if (t === 'seta') {
      const p1 = 96 * k,
        p2 = cabe(b[2], 200 * k, maxW);
      if (desenhar) {
        x.fillStyle = cor.fg;
        x.textBaseline = 'alphabetic';
        rnFonte(x, 600, p1, 'Unbounded');
        x.globalAlpha = 0.55;
        x.fillText(b[1], RN_PX, y + p1 * 0.84);
        x.fillRect(RN_PX, y + p1 * 0.5, x.measureText(b[1]).width, 5);
        x.globalAlpha = 1;
        rnFonte(x, 600, p2, 'Unbounded');
        x.fillText(b[2], RN_PX - p2 * 0.03, y + p1 * 1.15 + p2 * 0.8);
      }
      y += p1 * 1.15 + p2 * 0.98 + 10 * k;
    } else if (t === 'faixa') {
      y += (ant === 'faixa' ? 34 : 58) * k;
      if (desenhar) {
        x.fillStyle = RN_OURO;
        x.beginPath();
        rnRet(x, RN_PX, y, Math.max(60, maxW * b[1]), 84 * k, 15);
        x.fill();
      }
      y += 84 * k + 14 * k;
      txt(b[2], 36 * k, 'Manrope', 700, 700, 1.3, maxW, 0.85);
    }
    if (faixas && y > yIni) (partes || [[yIni, y]]).forEach((r) => faixas.push([r[0], r[1], t, inf]));
  });
  return y;
}
async function rnLogo(escuro) {
  const lg = await logoNx();
  if (!lg) return null;
  if (!escuro) return lg;
  const hh = 44,
    w = Math.round((lg.width / lg.height) * hh) || 280;
  const t = document.createElement('canvas');
  t.width = w * 2;
  t.height = hh * 2;
  const tx = t.getContext('2d');
  tx.drawImage(lg, 0, 0, t.width, t.height);
  tx.globalCompositeOperation = 'source-in';
  tx.fillStyle = RN_NAVY;
  tx.fillRect(0, 0, t.width, t.height);
  return t;
}
/** desenha um cartão. esc=2 gera a imagem em alta definição para baixar (stories 2160 × 3840; feed, com H = 1350, 2160 × 2700).
   Com cam, o conteúdo vai para uma camada à parte (cam.cont, com as faixas de cada bloco em cam.faixas),
   para a tela animar a entrada; sem cam, sai o cartão inteiro, fixo. */
async function retroDesenhar(cv, c, esc = 1, cam = null, H = RN_H) {
  const feed = H < 1600; // formato do feed (4:5): menos altura, então topo e rodapé mais justos
  await fontesStory();
  try {
    await Promise.all(["700 40px 'Manrope'", "800 40px 'Manrope'"].map((f) => document.fonts.load(f)));
  } catch {}
  cv.width = RN_W * esc;
  cv.height = H * esc;
  const x = cv.getContext('2d'),
    cor = RN_COR[c.cor],
    claro = cor.fg === RN_NAVY;
  x.scale(esc, esc);
  const im = {};
  for (const b of c.b) {
    if (b[0] === 'selo') {
      im.selo = await rnSvgImg(rnSeloSvg(b[1]));
      im.simb = b[1] === 'nexos' ? await rnImg('icons/simbolo.svg') : null;
    }
    if (b[0] === 'arv') im.arv = await rnSvgImg(RN_ARV);
    if (b[0] === 'par') {
      im.foto0 = b[1].foto ? await rnImg(b[1].foto, true) : null;
      im.foto1 = b[2].foto ? await rnImg(b[2].foto, true) : null;
    }
  }
  /* fundo */
  let g;
  if (c.cor === 'navy') {
    g = x.createRadialGradient(RN_W * 0.3, H * 0.2, 0, RN_W * 0.3, H * 0.2, H * 0.8);
    g.addColorStop(0, '#1d3f92');
    g.addColorStop(0.6, RN_NAVY);
    g.addColorStop(1, '#081230');
  } else if (c.cor === 'azul') {
    g = x.createLinearGradient(0, 0, RN_W * 0.6, H);
    g.addColorStop(0, '#2450bd');
    g.addColorStop(0.55, '#1b3f9c');
    g.addColorStop(1, '#15317c');
  } else if (c.cor === 'noite') {
    g = x.createLinearGradient(0, 0, 0, H * 1.28);
    g.addColorStop(0, '#081230');
    g.addColorStop(0.45, '#16306e');
    g.addColorStop(1, '#e98a4b');
  }
  x.fillStyle = g || cor.bg;
  x.fillRect(0, 0, RN_W, H);
  /* marca d'água: três barras ou raias de pista */
  x.save();
  x.fillStyle = x.strokeStyle = cor.fg;
  if (c.deco === 'bar') {
    x.globalAlpha = 0.1;
    const s = 5.2;
    x.translate(RN_W - 560, H - 290);
    x.scale(s, s);
    x.fill(new Path2D('M18 0h26L26 60H0zM56 0h26L64 60H38zM94 0h26l-18 60H76z'));
  } else if (c.deco === 'raia') {
    x.globalAlpha = 0.13;
    x.lineWidth = 3;
    [0, 1, 2, 3, 4].forEach((n) => {
      x.beginPath();
      x.arc(RN_W / 2, H + 180, 1020 - n * 72, 0, 7);
      x.stroke();
    });
  }
  x.restore();
  /* logo no alto */
  const lg = await rnLogo(claro);
  if (lg) {
    const hh = 40,
      w = (lg.width / lg.height) * hh;
    x.drawImage(lg, RN_PX, feed ? 78 : 112, w, hh);
  }
  /* conteúdo: encolhe até caber */
  const topo = feed ? 190 : 288,
    fundo = H - (feed ? 120 : c.b.some((b) => b[0] === 'fim') ? 600 : 230);
  let k = 1;
  while (k > (feed ? 0.44 : 0.6) && rnBlocos(x, c, k, topo, false, im) > fundo) k -= 0.04;
  let xc = x;
  if (cam) {
    cam.cont = document.createElement('canvas');
    cam.cont.width = cv.width;
    cam.cont.height = cv.height;
    xc = cam.cont.getContext('2d');
    xc.scale(esc, esc);
    cam.faixas = [];
  }
  rnBlocos(xc, c, k, topo, true, im, cam && cam.faixas);
  /* rodapé */
  rnFonte(x, 700, 33, 'Manrope');
  x.fillStyle = cor.fg;
  x.globalAlpha = 0.7;
  x.textBaseline = 'alphabetic';
  x.fillText('Minha retrospectiva na Nexos', RN_PX, H - (feed ? 54 : 84));
  x.textAlign = 'right';
  x.fillText('@nexos.perform', RN_W - RN_PX, H - (feed ? 54 : 84));
  x.textAlign = 'left';
  x.globalAlpha = 1;
}

/* ---------- animação de entrada do cartão (tela e vídeo) ----------
   O fundo abre em círculo sobre o cartão anterior; depois cada bloco entra do seu jeito (o rótulo desliza, o número
   conta, o selo gira, o gráfico cresce, as linhas chegam pela direita). No fim fica o cartão fixo. */
const RN_ANIM = { INI: 420, PASSO: 240, DUR: 820 };
const rnAnimFim = (cam) => RN_ANIM.INI + Math.max(0, cam.faixas.length - 1) * RN_ANIM.PASSO + RN_ANIM.DUR + 60;
/** desenha em g o quadro do instante t (ms); fundo = cartão sem o conteúdo, cam = camada do conteúdo e faixas */
function rnQuadroAnim(g, fundo, cam, antes, t) {
  const F = cam.faixas,
    { INI, PASSO, DUR } = RN_ANIM,
    pf = Math.min(1, t / 640);
  const cub = (v) => 1 - Math.pow(1 - v, 3),
    mola = (v) => 1 + 2.70158 * Math.pow(v - 1, 3) + 1.70158 * Math.pow(v - 1, 2);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  if (antes && pf < 1) {
    g.drawImage(antes, 0, 0);
    g.save();
    g.beginPath();
    g.arc(RN_W * 0.86, RN_H * 0.56, cub(pf) * RN_H * 1.15, 0, 7);
    g.clip();
    g.drawImage(fundo, 0, 0);
    g.restore();
  } else g.drawImage(fundo, 0, 0);
  if (t >= rnAnimFim(cam)) return void g.drawImage(cam.cont, 0, 0);
  F.forEach(([a, b, tipo, inf], q) => {
    const p0 = Math.max(0, Math.min(1, (t - INI - q * PASSO) / DUR));
    if (p0 <= 0) return;
    const h = b - a,
      p = cub(p0),
      fatia = () => g.drawImage(cam.cont, 0, a, RN_W, h, 0, a, RN_W, h);
    g.save();
    g.globalAlpha = Math.min(1, p0 * 2.4);
    if (p0 >= 1) fatia();
    else if (tipo === 'bars') {
      g.globalAlpha = 1;
      g.beginPath();
      g.rect(0, b - h * p, RN_W, h * p);
      g.clip();
      fatia();
    } else if (tipo === 'sem' || tipo === 'faixa') {
      g.globalAlpha = 1;
      g.beginPath();
      g.rect(0, a, RN_W * p, h);
      g.clip();
      fatia();
    } else if (tipo === 'num' && inf && inf.val > 1) {
      g.fillStyle = inf.cor;
      g.textBaseline = 'alphabetic';
      rnFonte(g, 600, inf.px, 'Unbounded');
      g.fillText(rnN(inf.val * p, inf.dec) + inf.suf, inf.bx, inf.by + (1 - p) * 30);
    } else if (tipo === 'num' || tipo === 'seta') {
      const e = 0.6 + 0.4 * mola(p0),
        cy = a + h / 2;
      g.translate(RN_PX, cy);
      g.scale(e, e);
      g.translate(-RN_PX, -cy);
      fatia();
    } else if (tipo === 'selo' || tipo === 'par' || tipo === 'arv') {
      const e = 0.3 + 0.7 * mola(p0),
        cx = RN_PX + h * 0.42,
        cy = a + h / 2;
      g.translate(cx, cy);
      g.rotate((1 - p) * -0.6);
      g.scale(e, e);
      g.translate(-cx, -cy);
      fatia();
    } else if (tipo === 'rot') {
      g.translate(-(1 - p) * 90, 0);
      fatia();
    } else if (tipo === 'linhas') {
      g.translate((1 - p) * 150, 0);
      fatia();
    } else {
      g.translate(0, (1 - p) * 64);
      fatia();
    }
    g.restore();
  });
}

/* ---------- vídeo para postar: os cartões animados, gravados do próprio canvas (1080 × 1920, sem som) ---------- */
const rnVideoMime = () =>
  window.MediaRecorder && HTMLCanvasElement.prototype.captureStream
    ? ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) =>
        MediaRecorder.isTypeSupported(t),
      ) || null
    : null;
/** O gravador do navegador escreve a duração do MP4 numa unidade errada (ou zerada), e o Instagram mostra o vídeo
   com 1 segundo. Aqui a duração é corrigida no cabeçalho do arquivo (mvhd, tkhd e mdhd), sem regravar nada. */
async function rnMp4Duracao(blob, ms) {
  try {
    const buf = await blob.arrayBuffer(),
      dv = new DataView(buf),
      tipo = (o) => String.fromCharCode(dv.getUint8(o + 4), dv.getUint8(o + 5), dv.getUint8(o + 6), dv.getUint8(o + 7));
    const filhos = (ini, fim) => {
      const l = [];
      for (let o = ini; o + 8 <= fim; ) {
        let tam = dv.getUint32(o),
          cab = 8;
        if (tam === 1) {
          tam = Number(dv.getBigUint64(o + 8));
          cab = 16;
        }
        if (tam < 8) break;
        l.push({ t: tipo(o), o, ini: o + cab, fim: Math.min(fim, o + tam) });
        o += tam;
      }
      return l;
    };
    const acha = (l, t) => l.find((b) => b.t === t);
    /** escala e duração de uma caixa: antes delas vêm versão, datas e "pula" bytes (v0: 32 bits; v1: 64 bits) */
    const campo = (b, temEscala, pula) => {
      const v1 = dv.getUint8(b.ini) === 1,
        oEsc = b.ini + 4 + (v1 ? 16 : 8) + pula,
        oDur = oEsc + (temEscala ? 4 : 0);
      return {
        escala: temEscala ? dv.getUint32(oEsc) : 0,
        dur: v1 ? Number(dv.getBigUint64(oDur)) : dv.getUint32(oDur),
        grava: (n) => (v1 ? dv.setBigUint64(oDur, BigInt(Math.round(n))) : dv.setUint32(oDur, Math.round(n))),
      };
    };
    const moov = acha(filhos(0, buf.byteLength), 'moov');
    if (!moov) return blob;
    const noMoov = filhos(moov.ini, moov.fim),
      mvhd = acha(noMoov, 'mvhd');
    if (!mvhd) return blob;
    const mv = campo(mvhd, true, 0),
      real = ms / 1000;
    // duração de verdade: a do cabeçalho do filme, se fizer sentido; senão, o tempo que a gravação levou
    const seg = mv.escala && mv.dur / mv.escala > real / 2 && mv.dur / mv.escala < real * 2 ? mv.dur / mv.escala : real;
    mv.grava(seg * mv.escala);
    noMoov
      .filter((b) => b.t === 'trak')
      .forEach((trak) => {
        const ft = filhos(trak.ini, trak.fim),
          tkhd = acha(ft, 'tkhd'),
          mdia = acha(ft, 'mdia');
        if (tkhd) campo(tkhd, false, 8).grava(seg * mv.escala); // depois do id da faixa e do reservado, na escala do filme
        const mdhd = mdia && acha(filhos(mdia.ini, mdia.fim), 'mdhd');
        if (mdhd) {
          const md = campo(mdhd, true, 0);
          if (md.escala) md.grava(seg * md.escala);
        }
      });
    return new Blob([buf], { type: blob.type });
  } catch {
    return blob;
  }
}
/** grava os cartões um a um no canvas cv; devolve o vídeo (Blob) ou null se cancelado */
async function rnGravarVideo(cards, cv, aoAndar, cancelado) {
  const mime = rnVideoMime();
  if (!mime) throw new Error('sem gravador');
  cv.width = RN_W;
  cv.height = RN_H;
  const g = cv.getContext('2d'),
    rec = new MediaRecorder(cv.captureStream(30), { mimeType: mime, videoBitsPerSecond: 9e6 }),
    partes = [],
    V = 1.5; // a animação corre um pouco mais rápida no vídeo, para caber em menos de um minuto
  rec.ondataavailable = (e) => e.data && e.data.size && partes.push(e.data);
  const parou = new Promise((ok) => (rec.onstop = ok));
  let antes = null,
    inicio = 0,
    sem = 7;
  const rnd = () => {
    sem = (sem * 1664525 + 1013904223) >>> 0;
    return sem / 4294967296;
  };
  const cores = ['#2fc4f2', RN_OURO, '#ffffff', '#5b86ff', '#ff8a65'];
  for (let k = 0; k < cards.length && !cancelado(); k++) {
    aoAndar(k);
    const c = cards[k],
      fundo = document.createElement('canvas'),
      cam = {};
    await retroDesenhar(fundo, c, 1, cam);
    if (k === 0) {
      rec.start();
      inicio = performance.now();
    }
    const selo = c.b.some((b) => b[0] === 'selo'),
      total = rnAnimFim(cam) + (selo ? 2000 : k === cards.length - 1 ? 2200 : 800) * V,
      conf = selo
        ? Array.from({ length: 150 }, () => ({
            x: rnd() * RN_W,
            y: -80 - rnd() * 900,
            vx: (rnd() - 0.5) * 5,
            vy: 9 + rnd() * 12,
            r: rnd() * 6,
            vr: (rnd() - 0.5) * 0.4,
            w: 14 + rnd() * 14,
            h: 8 + rnd() * 10,
            c: cores[Math.floor(rnd() * cores.length)],
          }))
        : null;
    let t0 = 0;
    await new Promise((ok) => {
      const q = (agora) => {
        if (cancelado() || !cv.isConnected) return ok();
        t0 = t0 || agora;
        const t = (agora - t0) * V;
        rnQuadroAnim(g, fundo, cam, antes, t);
        if (conf && t > 900)
          conf.forEach((p) => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.12;
            p.r += p.vr;
            g.save();
            g.translate(p.x, p.y);
            g.rotate(p.r);
            g.fillStyle = p.c;
            g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            g.restore();
          });
        if (t >= total) return ok();
        requestAnimationFrame(q);
      };
      requestAnimationFrame(q);
    });
    antes = document.createElement('canvas');
    antes.width = RN_W;
    antes.height = RN_H;
    const ga = antes.getContext('2d');
    ga.drawImage(fundo, 0, 0);
    ga.drawImage(cam.cont, 0, 0);
  }
  if (rec.state !== 'inactive') rec.stop();
  await parou;
  if (cancelado()) return null;
  const video = new Blob(partes, { type: mime.split(';')[0] });
  return video.type.includes('mp4') ? await rnMp4Duracao(video, performance.now() - inicio) : video;
}

/* ---------- dados ---------- */
async function retroCarregar(alunoId) {
  const eu = alunoId === S.user.id;
  const q = (tabela, campos, extra) => {
    let r = sb.from(tabela).select(campos).eq('aluno_id', alunoId);
    if (extra) r = extra(r);
    return r.then(
      (x) => x.data || [],
      () => [],
    );
  };
  const conta = (tabela) =>
    sb
      .from(tabela)
      .select('id', { count: 'exact', head: true })
      .eq('aluno_id', alunoId)
      .then(
        (x) => x.count || 0,
        () => 0,
      );
  const [membro, corridas, planos, sessoes, registros, prontidao, agua, tenis, yg, al, mb, par] = await Promise.all([
    eu && S.me
      ? S.me
      : sb
          .from('nx_membros')
          .select('nome,sexo,criado_em,foto_url')
          .eq('org_id', S.org.id)
          .eq('user_id', alunoId)
          .maybeSingle()
          .then(
            (x) => x.data,
            () => null,
          ),
    q(
      'nx_corridas',
      'id,data,titulo,tipo,distancia_m,duracao_s,elevacao_m,fc_media,cadencia,plano_id,avulsa,tenis_id,est,resumo_rel,voltas:analise->voltas',
      (r) => r.order('data').limit(3000),
    ),
    q('nx_plano_corrida', 'id,data,tipo,titulo,estrutura,zona,distancia_km,duracao_min,liberado', (r) => r.limit(3000)),
    q('nx_sessoes', 'id,finalizado_em', (r) => r.not('finalizado_em', 'is', null).limit(3000)),
    q('nx_registros', 'exercicio_nome,carga_kg,criado_em,feito', (r) => r.limit(8000)),
    q('nx_prontidao', 'dia,sono,energia'),
    q('nx_hidratacao', 'dia,ml,meta'),
    q('nx_tenis', 'id,nome'),
    conta('nx_yoga'),
    conta('nx_alongamento_feito'),
    conta('nx_mobilidade_feita'),
    sb.rpc('nx_retro_parecido', { p_org: S.org.id, p_aluno: alunoId }).then(
      (x) => x.data || null,
      () => null,
    ),
  ]);
  if (!membro) return null;
  return { membro, corridas, planos, sessoes, registros, prontidao, agua, tenis, mob: yg + al + mb, parecido: par };
}

/* ---------- arquivo .zip sem compressão (as imagens já são comprimidas) ---------- */
const RN_CRC = new Uint32Array(256).map((_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function rnZip(arqs) {
  const enc = new TextEncoder(),
    pt = [],
    cd = [];
  let off = 0;
  for (const [nome, d] of arqs) {
    let c = -1;
    for (let i = 0; i < d.length; i++) c = RN_CRC[(c ^ d[i]) & 255] ^ (c >>> 8);
    c = (c ^ -1) >>> 0;
    const nm = enc.encode(nome),
      h = new DataView(new ArrayBuffer(30)),
      e = new DataView(new ArrayBuffer(46));
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(6, 0x800, true);
    h.setUint32(14, c, true);
    h.setUint32(18, d.length, true);
    h.setUint32(22, d.length, true);
    h.setUint16(26, nm.length, true);
    e.setUint32(0, 0x02014b50, true);
    e.setUint16(4, 20, true);
    e.setUint16(6, 20, true);
    e.setUint16(8, 0x800, true);
    e.setUint32(16, c, true);
    e.setUint32(20, d.length, true);
    e.setUint32(24, d.length, true);
    e.setUint16(28, nm.length, true);
    e.setUint32(42, off, true);
    pt.push(h, nm, d);
    cd.push(e, nm);
    off += 30 + nm.length + d.length;
  }
  const tam = cd.reduce((a, v) => a + v.byteLength, 0),
    f = new DataView(new ArrayBuffer(22));
  f.setUint32(0, 0x06054b50, true);
  f.setUint16(8, arqs.length, true);
  f.setUint16(10, arqs.length, true);
  f.setUint32(12, tam, true);
  f.setUint32(16, off, true);
  return new Blob([...pt, ...cd, f], { type: 'application/zip' });
}

/* ---------- tela: cartões em tela cheia ---------- */
const RN_BAIXAR_IC =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/></svg>';
const rnSlug = (nome) =>
  String(nome || 'atleta')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'atleta';
const rnArq = (nome, i, fmt = 'st') =>
  `retrospectiva-nexos-${rnSlug(nome)}-${RN_FMT[fmt][0]}-${String(i + 1).padStart(2, '0')}.jpg`;
const RN_FMT = { st: ['stories', RN_H], fd: ['feed', 1350] };
const rnBlobCartao = async (c, fmt = 'st') => {
  const cv = document.createElement('canvas');
  await retroDesenhar(cv, c, 2, null, RN_FMT[fmt][1]); // alta definição, cartão fixo (sem animação)
  return await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.95));
};
function rnBaixarBlob(b, nome) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const rnIOS = () => ehIOS() || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const rnAndroid = () => /android/i.test(navigator.userAgent);
/** entrega as imagens já prontas, sem esperar nada antes (o iPhone só abre a tela de compartilhar dentro do toque).
   iPhone e iPad: tela de compartilhar, que é por onde a imagem vai para Fotos. Android e computador: uma imagem,
   ou um .zip com todas (o Android bloqueia vários downloads seguidos). Devolve 'ok', 'cancelou' ou 'toque' (o iPhone pediu outro toque). */
function rnEntregar(arqs, zipNome) {
  const files = arqs.map(([nome, b]) => new File([b], nome, { type: 'image/jpeg' }));
  if (rnIOS() && navigator.canShare && navigator.canShare({ files }))
    return navigator.share({ files }).then(
      () => 'ok',
      (e) => (e && e.name === 'AbortError' ? 'cancelou' : 'toque'),
    );
  // várias imagens de uma vez: o Android só deixa passar o primeiro download automático, então vai tudo num .zip
  if (arqs.length === 1) {
    rnBaixarBlob(arqs[0][1], arqs[0][0]);
    return Promise.resolve('ok');
  }
  return (async () => {
    const dados = [];
    for (const [nome, b] of arqs) dados.push([nome, new Uint8Array(await b.arrayBuffer())]);
    rnBaixarBlob(rnZip(dados), zipNome);
    return 'ok';
  })();
}
function abrirRetroNexos(R, volta) {
  const cards = retroCartoes(R);
  let i = 0,
    vez = 0;
  const ov = document.createElement('div');
  ov.className = 'retro rn';
  ov.innerHTML = `<div class="rn-palco"><div class="rn-barras">${cards.map(() => '<i></i>').join('')}</div>
    <canvas class="rn-cv" role="img"></canvas>
    <button class="rn-zona rn-ant" aria-label="Cartão anterior"></button><button class="rn-zona rn-prox" aria-label="Próximo cartão"></button>
    <div class="rn-topo"><button class="rn-bt rn-baixar" data-a="baixar">${RN_BAIXAR_IC}<span>Baixar card</span></button><button class="rn-bt" data-a="fechar" aria-label="Fechar">${I.x}</button></div>
    <p class="rn-dica">Toque para continuar</p>
    <div class="rn-menu" hidden role="dialog" aria-label="Formato da imagem"><div class="rn-menuc"><b>Baixar em qual formato?</b><button class="rn-b1" data-a="fmt" data-f="st">Para os stories <small>vertical, 9:16</small></button><button class="rn-b1" data-a="fmt" data-f="fd">Para o feed <small>retrato, 4:5</small></button><button class="rn-b3" data-a="cancelar">Cancelar</button></div></div>
    <div class="rn-menu rn-vidok" hidden role="dialog" aria-label="Vídeo pronto"><div class="rn-menuc"><b>O vídeo está pronto</b><span class="rn-vidinfo"></span><button class="rn-b1" data-a="salvarvid">Salvar o vídeo</button><button class="rn-b3" data-a="cancelar">Fechar</button></div></div>
    <div class="rn-status" hidden role="status"><i></i><span></span></div>
    <div class="rn-grav" hidden><span></span><button class="rn-b3" data-a="pararvid">Cancelar</button></div>
    <div class="rn-fim" hidden><button class="rn-b1" data-a="todos">Baixar todos os cartões</button>${rnVideoMime() ? '<button class="rn-b2" data-a="video">Gerar vídeo para postar</button>' : ''}<button class="rn-b2" data-a="denovo">Ver de novo</button></div></div>`;
  document.body.append(ov);
  document.body.style.overflow = 'hidden';
  const cv = ov.querySelector('.rn-cv'),
    palco = ov.querySelector('.rn-palco');
  const fecha = () => {
    gravando = false;
    ov.remove();
    document.body.style.overflow = '';
    removeEventListener('keydown', tecla);
    if (volta) volta();
  };
  async function ir(n) {
    i = Math.max(0, Math.min(cards.length - 1, n));
    const minha = ++vez,
      c = cards[i],
      tmp = document.createElement('canvas'),
      cam = {};
    await retroDesenhar(tmp, c, 1, cam);
    if (minha !== vez) return;
    // guarda o cartão anterior: o novo abre em círculo por cima dele
    let antes = null;
    if (cv.width === RN_W && !semMov()) {
      antes = document.createElement('canvas');
      antes.width = RN_W;
      antes.height = RN_H;
      antes.getContext('2d').drawImage(cv, 0, 0);
    }
    cv.width = RN_W;
    cv.height = RN_H;
    const g = cv.getContext('2d'),
      t0 = performance.now(),
      fim = rnAnimFim(cam);
    if (!semMov() && c.b.some((b) => b[0] === 'selo'))
      setTimeout(() => minha === vez && cv.isConnected && confete(3200), RN_ANIM.INI + 700);
    const quadro = (agora) => {
      if (minha !== vez || !cv.isConnected) return;
      const t = semMov() ? fim : Math.max(0, agora - t0);
      rnQuadroAnim(g, tmp, cam, antes, t);
      if (t < fim) requestAnimationFrame(quadro);
    };
    quadro(t0);
    cv.setAttribute('aria-label', `Cartão ${i + 1} de ${cards.length}. ${retroTexto(c)}`);
    preparar(i, 'st').catch(() => {});
    menu.hidden = true;
    palco.classList.toggle('claro', RN_COR[c.cor].fg === RN_NAVY);
    [...ov.querySelectorAll('.rn-barras i')].forEach((b, q) => b.classList.toggle('ok', q <= i));
    const ult = i === cards.length - 1;
    ov.querySelector('.rn-fim').hidden = !ult;
    ov.querySelector('.rn-dica').hidden = ult || i > 0;
    ov.querySelector('.rn-prox').hidden = ult;
  }
  const tecla = (e) => {
    if (e.key === 'ArrowRight') ir(i + 1);
    if (e.key === 'ArrowLeft') ir(i - 1);
    if (e.key === 'Escape') fecha();
  };
  addEventListener('keydown', tecla);
  ov.querySelector('.rn-prox').onclick = () => ir(i + 1);
  ov.querySelector('.rn-ant').onclick = () => ir(i - 1);
  /* as imagens em alta definição ficam prontas antes do toque: no iPhone, compartilhar só abre dentro do toque */
  const prontos = {},
    fila = {};
  const preparar = (q, fmt) =>
    fila[fmt + q] || (fila[fmt + q] = rnBlobCartao(cards[q], fmt).then((bl) => (prontos[fmt + q] = bl)));
  let todosProntos = null, // { fmt, arqs }: imagens de todos os cartões já prontas (iPhone espera um toque novo)
    pedido = null; // 'baixar' ou 'todos', enquanto o menu de formato está aberto
  const menu = ov.querySelector('.rn-menu'),
    btTodos = ov.querySelector('[data-a="todos"]');
  const avisar = (r, varios) => {
    if (r === 'toque')
      toast(varios ? 'Imagens prontas. Toque de novo para salvar.' : 'Imagem pronta. Toque de novo em Baixar card.');
    else if (r === 'ok' && rnAndroid())
      toast(
        varios
          ? 'Baixado um arquivo .zip com todos os cartões. Abra em Downloads para ver as imagens.'
          : 'Card baixado. Ele fica em Downloads e na galeria.',
      );
  };
  let gravando = false,
    video = null;
  /** grava o vídeo na própria tela: a pessoa vê os cartões passando e, no fim, salva */
  async function gravarVideo() {
    if (gravando) return;
    gravando = true;
    vez++; // para a animação que estiver na tela
    const barra = ov.querySelector('.rn-grav'),
      esconder = ov.querySelectorAll('.rn-topo, .rn-fim, .rn-zona, .rn-dica, .rn-barras');
    esconder.forEach((el) => (el.style.visibility = 'hidden'));
    barra.hidden = false;
    let blob = null,
      falhou = false;
    try {
      blob = await rnGravarVideo(
        cards,
        cv,
        (k) => {
          barra.firstElementChild.textContent = `Gravando o vídeo: cartão ${k + 1} de ${cards.length}. Deixe o app aberto.`;
          palco.classList.toggle('claro', RN_COR[cards[k].cor].fg === RN_NAVY);
        },
        () => !gravando,
      );
    } catch {
      falhou = true;
    }
    gravando = false;
    barra.hidden = true;
    esconder.forEach((el) => (el.style.visibility = ''));
    await ir(cards.length - 1);
    if (falhou || (blob && blob.size < 20000))
      return toast('Este aparelho não conseguiu gravar o vídeo. Baixe os cartões.', true);
    if (!blob) return;
    video = blob;
    ov.querySelector('.rn-vidinfo').textContent =
      `${blob.type.includes('mp4') ? 'MP4' : 'WebM'}, vertical, sem som, ${rnN(blob.size / 1048576, 1)} MB${blob.type.includes('mp4') ? '' : '. Se o Instagram não aceitar este formato, atualize o navegador do celular e gere de novo'}.`;
    ov.querySelector('.rn-vidok').hidden = false;
  }
  /** faixa com a rodinha girando: "Preparando…", "Baixando…" */
  const stEl = ov.querySelector('.rn-status');
  let stT = 0;
  const status = (txt, ms) => {
    clearTimeout(stT);
    stEl.hidden = !txt;
    if (txt) stEl.lastElementChild.textContent = txt;
    if (txt && ms) stT = setTimeout(() => (stEl.hidden = true), ms);
  };
  const zipNome = (fmt) => `retrospectiva-nexos-${rnSlug(R.nome)}-${RN_FMT[fmt][0]}.zip`;
  ov.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a;
    if (a === 'fechar') return fecha();
    if (a === 'denovo') return ir(0);
    if (a === 'cancelar') return void ov.querySelectorAll('.rn-menu').forEach((m) => (m.hidden = true));
    if (a === 'pararvid') return void (gravando = false);
    if (a === 'salvarvid' && video) {
      // o toque abre a tela de compartilhar (iPhone) ou baixa o arquivo
      const nome = `retrospectiva-nexos-${rnSlug(R.nome)}.${video.type.includes('mp4') ? 'mp4' : 'webm'}`,
        arq = new File([video], nome, { type: video.type });
      if (rnIOS() && navigator.canShare && navigator.canShare({ files: [arq] }))
        return void navigator.share({ files: [arq] }).catch(() => {});
      status('Baixando o vídeo…', 2500);
      rnBaixarBlob(video, nome);
      return void setTimeout(() => toast('Vídeo baixado. Ele fica em Downloads e na galeria.'), 2500);
    }
    if (a === 'video') return void gravarVideo();
    if (b.disabled) return;
    try {
      if (a === 'baixar' || (a === 'todos' && !todosProntos)) {
        // primeiro escolhe o formato: stories (9:16) ou feed (4:5)
        pedido = a;
        menu.hidden = false;
        if (a === 'baixar') ['st', 'fd'].forEach((f) => preparar(i, f).catch(() => {}));
        return;
      }
      if (a === 'todos') {
        // iPhone: as imagens já estão prontas e este toque abre a tela de compartilhar
        const t = todosProntos;
        todosProntos = null;
        btTodos.textContent = 'Baixar todos os cartões';
        return void avisar(await rnEntregar(t.arqs, zipNome(t.fmt)), true);
      }
      if (a === 'fmt') {
        const fmt = b.dataset.f,
          q = i;
        menu.hidden = true;
        if (pedido === 'baixar') {
          // pronta: entrega direto, ainda dentro do toque
          if (!prontos[fmt + q]) status('Preparando a imagem…');
          const img = prontos[fmt + q] || (await preparar(q, fmt));
          status(rnIOS() ? '' : 'Baixando o card…', 1600);
          return void avisar(await rnEntregar([[rnArq(R.nome, q, fmt), img]]), false);
        }
        btTodos.disabled = true;
        const arqs = [];
        for (let n = 0; n < cards.length; n++) {
          btTodos.textContent = `Preparando ${n + 1} de ${cards.length}…`;
          status(`Preparando os cartões: ${n + 1} de ${cards.length}`);
          arqs.push([rnArq(R.nome, n, fmt), await preparar(n, fmt)]);
        }
        btTodos.disabled = false;
        status(rnIOS() && navigator.canShare ? '' : 'Baixando os cartões…', 2200);
        // iPhone: precisa de um toque novo para abrir a tela de compartilhar; nos outros, já baixa
        if (rnIOS() && navigator.canShare) {
          todosProntos = { fmt, arqs };
          btTodos.textContent = `Salvar os ${cards.length} cartões`;
        } else {
          btTodos.textContent = 'Baixar todos os cartões';
          avisar(await rnEntregar(arqs, zipNome(fmt)), true);
        }
      }
    } catch {
      status('');
      btTodos.disabled = false;
      btTodos.textContent = 'Baixar todos os cartões';
      toast('Não foi possível gerar a imagem. Tente de novo.', true);
    }
  });
  ir(0);
}

/* ---------- rotas: aluno (#/retro) e equipe (#/retro e #/retro/<aluno>) ---------- */
async function viewRetroNexos(alunoId) {
  if (S.staff && !alunoId) return viewRetroLista();
  const id = S.staff ? alunoId : S.user.id,
    voltar = S.staff ? '#/retro' : '#/mais';
  $app.innerHTML = `<a class="back" href="${voltar}">${I.back} ${S.staff ? 'Retrospectivas' : 'Mais'}</a><p class="eyebrow">Retrospectiva</p><h1 class="h1">Retrospectiva na Nexos</h1><p class="small muted" style="margin-top:16px">Juntando os treinos…</p>`;
  let R = null,
    erro = false;
  try {
    const d = await retroCarregar(id);
    R = d && retroCalc(d);
    if (R) R.foto = d.membro.foto_url || null;
  } catch {
    erro = true;
  }
  if (!S.staff) store.set('nx-retro-nexos-visto', 1);
  const cab = `<a class="back" href="${voltar}">${I.back} ${S.staff ? 'Retrospectivas' : 'Mais'}</a><p class="eyebrow">Retrospectiva</p><h1 class="h1">Retrospectiva na Nexos</h1>`;
  if (!R) {
    $app.innerHTML = `${cab}<div class="empty" style="margin-top:20px"><div class="h3">${erro ? 'Não foi possível abrir agora' : 'Ainda não há treinos suficientes'}</div><p class="small muted" style="margin-top:6px">${erro ? 'Confira a internet e tente de novo.' : S.staff ? 'A retrospectiva aparece a partir de três treinos registrados no app.' : 'Com três treinos registrados no app, a sua retrospectiva aparece aqui.'}</p></div>`;
    return;
  }
  const n = retroCartoes(R).length;
  $app.innerHTML = `${cab}<p class="small muted" style="margin-top:6px">${S.staff ? `A retrospectiva de ${esc(R.nome)}, como aparece para o aluno.` : 'Do dia em que você chegou até hoje.'} São ${n} cartões em tela cheia; no fim dá para baixar todos.</p>
    <button class="btn block" id="rn-abrir" style="margin-top:16px">Ver a retrospectiva</button>`;
  document.getElementById('rn-abrir').onclick = () => abrirRetroNexos(R);
  abrirRetroNexos(R);
}
/** equipe: escolhe o aluno para ver a retrospectiva dele */
async function viewRetroLista() {
  $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a><p class="eyebrow">Retrospectiva</p><h1 class="h1">Retrospectivas dos alunos</h1><p class="small muted" style="margin-top:16px">Carregando…</p>`;
  const { data } = await sb
    .from('nx_membros')
    .select('user_id,nome,foto_url')
    .eq('org_id', S.org.id)
    .eq('papel', 'aluno')
    .eq('ativo', true)
    .order('nome');
  $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a><p class="eyebrow">Retrospectiva</p><h1 class="h1">Retrospectivas dos alunos</h1>
    <p class="small muted" style="margin-top:6px">Toque num aluno para ver a retrospectiva dele, do jeito que aparece no app dele. Cada cartão só entra se o aluno tem aquele dado.</p>
    <div class="stack" style="margin-top:16px">${(data || []).map((m) => `<a class="list-item" href="#/retro/${m.user_id}" style="color:inherit">${avAluno(m, 'sm')}<div class="grow"><b>${esc(m.nome || 'Aluno')}</b></div>${I.chev}</a>`).join('') || '<p class="small muted">Nenhum aluno ativo.</p>'}</div>`;
}
/** linha no Mais (aluno e equipe) */
function retroLinhaHTML() {
  return `<a class="list-item rn-linha" href="#/retro" style="color:inherit"><span class="rn-simb" aria-hidden="true"></span><div class="grow"><b>${S.staff ? 'Retrospectivas dos alunos' : 'Retrospectiva na Nexos'}</b><div class="small muted">${S.staff ? 'Os cartões de cada aluno, como ele vê' : 'As suas estatísticas desde que você chegou, em cartões para baixar'}</div></div>${I.chev}</a>`;
}
/** aviso na tela Hoje do aluno, uma vez, com X: de 24 de dezembro a 10 de janeiro */
function retroPopupTalvez() {
  const h = new Date(),
    naEpoca = (h.getMonth() === 11 && h.getDate() >= 24) || (h.getMonth() === 0 && h.getDate() <= 10);
  if (S.staff || !naEpoca || store.get('nx-retro-nexos-visto') || (typeof DEMO_ON !== 'undefined' && DEMO_ON)) return;
  setTimeout(() => {
    if (!['', '#', '#/'].includes(location.hash) || document.querySelector('.lj-pop,.rn-pop') || !$sheet.hidden) return;
    const el = document.createElement('div');
    el.className = 'lj-pop rn-pop';
    el.innerHTML = `<div class="lj-popc" role="dialog" aria-modal="true" aria-label="Retrospectiva na Nexos">
      <button class="lj-x" data-f aria-label="Fechar">✕</button>
      <div class="rn-pop-ft"><img src="icons/simbolo.svg" alt=""></div>
      <div class="lj-pop-tx"><h3>A sua retrospectiva na Nexos está pronta</h3>
      <p>As suas estatísticas desde que você chegou, em cartões para ver e baixar.</p>
      <a class="lj-pill" href="#/retro" data-f>Ver a retrospectiva</a><button class="lj-nao" data-f>Agora não</button></div></div>`;
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('[data-f]')) {
        store.set('nx-retro-nexos-visto', 1);
        el.remove();
      }
    });
    document.body.appendChild(el);
  }, 2600);
}
