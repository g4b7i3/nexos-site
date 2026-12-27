/* Nexos App · Relatório de corrida (parte detalhada do Resumo do mês, só corrida; a musculação fica com o
   treinador de força). Entra na folha do Resumo do mês, depois da primeira página, e vai junto no PDF.
   Seções: semana a semana e distribuição de intensidade, planilha por tipo de treino, melhores treinos do mês,
   tiros (tiro por tiro, contra a faixa pedida, pausas, veredito e comparação com a sessão igual anterior),
   quilômetro a quilômetro (metades, fora da faixa, deriva da frequência), ritmo por tipo de treino, provas,
   previsão de prova, cadência, frequência cardíaca por zona com o aviso sobre o sensor de pulso, esforço e dores,
   tênis e o que faltou de dado.
   As contas ficam no bloco puro (teste em scripts/testes/relatorio-corrida.test.js).
   Parte do app; os arquivos de app/js dividem o mesmo escopo. */
'use strict';

/* relcorr:puro:inicio */
const RC_LEVES = ['rodagem', 'longao', 'regenerativo'];
const RC_NOMES = {
  rodagem: 'Rodagem',
  regenerativo: 'Regenerativo',
  longao: 'Longão',
  ritmo: 'Ritmo',
  intervalado: 'Intervalado',
  tiros: 'Tiros',
  fartlek: 'Fartlek',
  prova: 'Prova',
  teste: 'Teste',
};
const RC_FORA = ['folga', 'forca', 'bike', 'caminhada', 'alongamento'];
const rcMedia = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
const rcPace = (seg, m) => (m > 0 ? seg / (m / 1000) : null);
/** veredito de uma série de tiros pelo ritmo de cada um (s/km), na ordem em que foram feitos.
 *  progressivo: nenhum tiro mais de 1,5% mais lento que o anterior e o terço final pelo menos 2% mais rápido que o
 *  inicial. caiu: terço final mais de 3% mais lento. regular: do mais lento ao mais rápido, menos de 4%. */
function rcVeredito(ps) {
  if (!ps || ps.length < 2) return null;
  const k = Math.max(1, Math.floor(ps.length / 3));
  const ini = rcMedia(ps.slice(0, k)),
    fim = rcMedia(ps.slice(-k)),
    med = rcMedia(ps),
    vari = ((Math.max(...ps) - Math.min(...ps)) / med) * 100;
  const semRecuo = ps.every((p, i) => !i || p <= ps[i - 1] * 1.015);
  let tipo;
  if ((ini - fim) / ini >= 0.02 && semRecuo) tipo = 'progressivo';
  else if ((fim - ini) / ini > 0.03) tipo = 'caiu';
  else if (vari < 4) tipo = 'regular';
  else tipo = 'irregular';
  return { tipo, vari, med, ini, fim };
}
/** onde o ritmo ficou em relação à faixa pedida [mais rápido, mais lento] em s/km, com 3 s de folga */
function rcNaFaixa(pace, faixa) {
  if (!faixa || !pace) return null;
  const a = Math.min(faixa[0], faixa[1]),
    b = Math.max(faixa[0], faixa[1]);
  return pace < a - 3 ? 'rapido' : pace > b + 3 ? 'lento' : 'dentro';
}
/** quilômetros inteiros de uma corrida (o pedaço do fim, menor que 1 km, sai) */
function rcKms(c) {
  let pr = (c.parciais || []).filter((p) => p && p.seg > 0 && p.seg < 1200);
  const km = (c.distancia_m || 0) / 1000;
  if (pr.length > Math.floor(km + 0.08)) pr = pr.slice(0, Math.floor(km + 0.08));
  return pr;
}
/** um treino contínuo quilômetro a quilômetro: metades, variação, fora da faixa e deriva da frequência */
function rcContinuo(c, faixa) {
  const pr = rcKms(c);
  if (pr.length < 4) return null;
  const ps = pr.map((p) => p.seg),
    h = Math.floor(ps.length / 2);
  const a = rcMedia(ps.slice(0, h)),
    b = rcMedia(ps.slice(h)),
    med = rcMedia(ps);
  const cv = (Math.sqrt(rcMedia(ps.map((p) => (p - med) ** 2))) / med) * 100;
  const st = ps.map((p) => rcNaFaixa(p, faixa));
  const fcs = pr.map((p) => p.fc || 0);
  let deriva = null;
  if (fcs.every((f) => f > 0)) {
    const fa = rcMedia(fcs.slice(0, h)),
      fb = rcMedia(fcs.slice(h));
    // só vale com o ritmo parado: a frequência sobe sozinha quando as metades diferem menos de 3%
    if (Math.abs(b - a) / a < 0.03) deriva = Math.round(fb - fa);
  }
  let rap = 0,
    len = 0;
  ps.forEach((p, i) => {
    if (p < ps[rap]) rap = i;
    if (p > ps[len]) len = i;
  });
  return {
    ps,
    a,
    b,
    cv,
    rap,
    len,
    metades: b < a - 3 ? 'negativo' : b > a + 3 ? 'positivo' : 'igual',
    dentro: faixa ? st.filter((x) => x === 'dentro').length : null,
    rapidos: faixa ? st.filter((x) => x === 'rapido').length : null,
    lentos: faixa ? st.filter((x) => x === 'lento').length : null,
    deriva,
  };
}
/** tudo o que o relatório mostra. d = {
 *   corridas: do mês, em ordem de data, com { id, data, tipo, distancia_m, duracao_s, fc_media, cadencia, elevacao_m,
 *     rpe, dor, dor_local, plano_id, avulsa, parciais, voltas, est, tenis_id },
 *   ant: corridas do mês anterior (mesmos campos), planos: do mês e do anterior ({ id, data, tipo, titulo, zona,
 *   estrutura, liberado }), ini, fim (AAAA-MM-DD do mês), paces (faixas do aluno ou null), zonasFc (5 limites ou null),
 *   diaDe(data), etapas(voltas, reps) (separação das séries), zona(pace) (zona de um ritmo) } */
function rcMontar(d) {
  const C = (d.corridas || []).filter((c) => c.distancia_m > 0 && c.duracao_s > 0);
  const ANT = (d.ant || []).filter((c) => c.distancia_m > 0 && c.duracao_s > 0);
  const plPor = Object.fromEntries((d.planos || []).map((p) => [p.id, p]));
  const pl = (c) => (c.plano_id && plPor[c.plano_id]) || null;
  const tipo = (c) => (pl(c) ? pl(c).tipo : null);
  const faixaDe = (z) => (d.paces && d.paces[z]) || null;
  const zonaTipo = {
    rodagem: 'leve',
    longao: 'leve',
    regenerativo: 'leve',
    ritmo: 'limiar',
    intervalado: 'intervalado',
    tiros: 'tiros',
    fartlek: 'limiar',
  };
  const km = C.reduce((a, c) => a + c.distancia_m, 0) / 1000,
    seg = C.reduce((a, c) => a + c.duracao_s, 0);
  const R = {
    kpis: {
      km,
      n: C.length,
      seg,
      pace: km ? seg / km : null,
      elev: Math.round(C.reduce((a, c) => a + (+c.elevacao_m || 0), 0)),
    },
  };

  // planilha por tipo de treino (corrida ligada ou, sem ligação, corrida no mesmo dia)
  const lig = new Set(
      C.concat(ANT)
        .map((c) => c.plano_id)
        .filter(Boolean),
    ),
    dias = new Set(C.filter((c) => !c.plano_id && !c.avulsa).map((c) => d.diaDe(c.data)));
  const doMes = (d.planos || []).filter(
    (p) =>
      p.data >= d.ini &&
      p.data <= d.fim &&
      p.data <= (d.hoje || d.fim) &&
      p.liberado !== false &&
      !RC_FORA.includes(p.tipo || ''),
  );
  const pt = {};
  doMes.forEach((p) => {
    const o = pt[p.tipo] || (pt[p.tipo] = { tipo: p.tipo, nome: RC_NOMES[p.tipo] || p.tipo, feitos: 0, total: 0 });
    o.total++;
    if (lig.has(p.id) || dias.has(p.data)) o.feitos++;
  });
  R.porTipo = Object.values(pt).sort((a, b) => b.total - a.total);

  // semana a semana (segunda a domingo, só os dias do mês)
  const seg0 = (iso) => {
    const x = new Date(iso + 'T12:00:00');
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return d.diaDe(x);
  };
  const sem = {};
  for (let x = new Date(d.ini + 'T12:00:00'); d.diaDe(x) <= d.fim; x.setDate(x.getDate() + 1))
    sem[seg0(d.diaDe(x))] = { ini: seg0(d.diaDe(x)), km: 0, n: 0 };
  C.forEach((c) => {
    const s = sem[seg0(d.diaDe(c.data))];
    if (s) {
      s.km += c.distancia_m / 1000;
      s.n++;
    }
  });
  R.semanas = Object.values(sem)
    .sort((a, b) => (a.ini < b.ini ? -1 : 1))
    .filter((s) => s.ini <= (d.hoje || d.fim))
    .map((s, i, l) => {
      const fimSem = new Date(s.ini + 'T12:00:00');
      fimSem.setDate(fimSem.getDate() + 6);
      const aberta = d.diaDe(fimSem) > (d.hoje || d.fim); // semana que ainda não terminou: comparar seria injusto
      return {
        ...s,
        aberta,
        var: i && !aberta && l[i - 1].km > 0 ? Math.round(((s.km - l[i - 1].km) / l[i - 1].km) * 100) : null,
      };
    });

  // distribuição de intensidade pelo ritmo (não pela frequência): cada volta ou quilômetro cai numa zona
  R.distrib = null;
  if (d.paces && d.zona) {
    const t = { leve: 0, moderado: 0, forte: 0 };
    C.forEach((c) => {
      const ps = (c.voltas && c.voltas.length > 1 ? c.voltas : c.parciais || []).filter((v) => v && v.seg > 0);
      const lista = ps.length
        ? ps.map((v) => [v.seg, v.d ? rcPace(v.seg, v.d) : v.seg])
        : [[c.duracao_s, rcPace(c.duracao_s, c.distancia_m)]];
      lista.forEach(([s, p]) => {
        const z = p ? d.zona(p) : 'rec';
        t[z === 'rec' || z === 'leve' ? 'leve' : z === 'maratona' || z === 'limiar' ? 'moderado' : 'forte'] += s;
      });
    });
    const tot = t.leve + t.moderado + t.forte;
    if (tot > 0)
      R.distrib = { leve: (t.leve / tot) * 100, moderado: (t.moderado / tot) * 100, forte: (t.forte / tot) * 100 };
  }

  // tiros: cada bloco de séries de cada treino, tiro por tiro
  const blocosDe = (c) => {
    const p = pl(c);
    const reps = p && Array.isArray(p.estrutura) ? p.estrutura.filter((e) => e && e.k === 'rep' && e.n > 1) : [];
    if (!reps.length || !c.voltas || !d.etapas) return [];
    const E = d.etapas(c.voltas, reps);
    if (!E || !E.blocos) return [];
    return E.blocos
      .map((b) => {
        const co = (b.repPl.passos || []).find((x) => x.k === 'co') || {};
        const esf = (b.esf || []).filter((e) => e.pace);
        if (esf.length < 2) return null;
        // acelerações de fim de rodagem (menos de 200 m ou de 45 s) não são sessão de tiros
        if (rcMedia(esf.map((e) => e.d || 0)) < 195 && rcMedia(esf.map((e) => e.seg)) < 45) return null;
        const faixa = faixaDe(co.z);
        const ps = esf.map((e) => e.pace),
          v = rcVeredito(ps);
        const rec = (b.rec || []).filter((e) => e.seg > 0);
        const fcE = rcMedia(esf.map((e) => e.fc).filter(Boolean)),
          fcR = rcMedia(rec.map((e) => e.fc).filter(Boolean));
        return {
          corrida: c,
          plano: p,
          chave: `${b.repPl.n}x${co.v}${co.med}`,
          rot: `${b.repPl.n} × ${co.med === 'min' ? `${String(co.v).replace('.', ',')} min` : co.med === 'km' ? `${String(co.v).replace('.', ',')} km` : `${co.v} m`}`,
          pedidos: b.repPl.n,
          zona: co.z || null,
          faixa,
          tiros: esf.map((e) => ({
            pace: e.pace,
            seg: e.seg,
            d: e.d,
            fc: e.fc || null,
            cad: e.cad || null,
            st: rcNaFaixa(e.pace, faixa),
          })),
          ...v,
          pausa: rec.length
            ? {
                seg: rcMedia(rec.map((e) => e.seg)),
                queda: fcE && fcR && fcE - fcR >= 5 ? Math.round(fcE - fcR) : null,
              }
            : null,
          cad: rcMedia(esf.map((e) => e.cad).filter(Boolean)),
          cadIni: esf[0].cad || null,
          cadFim: esf[esf.length - 1].cad || null,
        };
      })
      .filter(Boolean);
  };
  const blAnt = ANT.flatMap(blocosDe);
  R.tiros = C.flatMap(blocosDe);
  R.tiros.forEach((b, i) => {
    // a sessão igual mais recente antes desta (no mês ou no mês anterior)
    const antes = R.tiros
      .slice(0, i)
      .concat(blAnt)
      .filter((x) => x.chave === b.chave && x.corrida.data < b.corrida.data);
    const ult = antes.sort((x, y) => (x.corrida.data < y.corrida.data ? 1 : -1))[0];
    b.antes = ult ? { data: ult.corrida.data, med: ult.med } : null;
  });

  // treinos contínuos
  const cont = (c) => rcContinuo(c, faixaDe((pl(c) && pl(c).zona) || zonaTipo[tipo(c)] || ''));
  const comK = C.map((c) => ({ c, k: cont(c), tipo: tipo(c), plano: pl(c) })).filter((x) => x.k);
  const provas = comK.filter((x) => x.tipo === 'prova'),
    longoes = comK.filter((x) => x.tipo === 'longao').sort((a, b) => b.c.distancia_m - a.c.distancia_m),
    rods = comK.filter((x) => x.tipo === 'rodagem');
  const melhorRod = rods.slice().sort((a, b) => a.k.cv - b.k.cv)[0] || null;
  const leves = comK.filter((x) => RC_LEVES.includes(x.tipo));
  const pctDentro = (x) => (x.k.dentro == null ? null : x.k.dentro / x.k.ps.length);
  const melhorLeve =
    leves
      .filter((x) => !melhorRod || x.c.id !== melhorRod.c.id)
      .sort((a, b) => (pctDentro(b) ?? -1) - (pctDentro(a) ?? -1) || a.k.cv - b.k.cv)[0] || null;
  const ordemV = { progressivo: 0, regular: 1, irregular: 2, caiu: 3 };
  const melhorTiro = R.tiros.slice().sort((a, b) => ordemV[a.tipo] - ordemV[b.tipo] || a.vari - b.vari)[0] || null;
  R.melhores = {
    rodagem: melhorRod,
    tiros: melhorTiro,
    leve: melhorLeve,
    leveDentro: melhorLeve ? pctDentro(melhorLeve) : null,
  };
  R.continuos = [...provas.slice(0, 2), ...longoes.slice(0, 1), ...(melhorRod ? [melhorRod] : [])];

  // ritmo médio por tipo de treino, mês contra mês anterior
  const porT = (lista) => {
    const o = {};
    lista.forEach((c) => {
      const t = tipo(c);
      if (!t || RC_FORA.includes(t)) return;
      const x = o[t] || (o[t] = { m: 0, s: 0, n: 0 });
      x.m += c.distancia_m;
      x.s += c.duracao_s;
      x.n++;
    });
    return o;
  };
  const a1 = porT(C),
    a0 = porT(ANT);
  R.ritmoTipo = Object.keys(a1)
    .map((t) => ({
      tipo: t,
      nome: RC_NOMES[t] || t,
      n: a1[t].n,
      pace: rcPace(a1[t].s, a1[t].m),
      antes: a0[t] ? rcPace(a0[t].s, a0[t].m) : null,
    }))
    .sort((a, b) => b.n - a.n);
  R.provas = C.filter((c) => tipo(c) === 'prova').map((c) => ({
    c,
    plano: pl(c),
    pace: rcPace(c.duracao_s, c.distancia_m),
  }));

  // cadência
  const cads = C.filter((c) => c.cadencia > 0);
  R.cadencia = cads.length
    ? {
        media: Math.round(rcMedia(cads.map((c) => c.cadencia))),
        lista: cads.map((c) => ({ c, plano: pl(c), cad: c.cadencia })),
        porTipo: Object.entries(
          cads.reduce((o, c) => {
            const t = tipo(c);
            if (t) (o[t] = o[t] || []).push(c.cadencia);
            return o;
          }, {}),
        ).map(([t, l]) => ({ nome: RC_NOMES[t] || t, cad: Math.round(rcMedia(l)), n: l.length })),
      }
    : null;

  // frequência cardíaca por zona (segundos em cada faixa, do histograma do relógio)
  R.fc = null;
  if (d.zonasFc && d.zonasFc.length === 5) {
    const zs = [0, 0, 0, 0, 0];
    C.forEach((c) => {
      const h = c.est && c.est.h;
      if (!h) return;
      Object.entries(h).forEach(([bpm, s]) => {
        const i = Math.min(4, Math.max(0, d.zonasFc.filter((z) => +bpm >= z).length - 1));
        zs[i] += +s || 0;
      });
    });
    const tot = zs.reduce((a, b) => a + b, 0);
    const lv = C.filter((c) => RC_LEVES.includes(tipo(c)) && c.fc_media > 0);
    if (tot > 0)
      R.fc = {
        zonas: zs.map((z) => (z / tot) * 100),
        leves: lv.length,
        levesAcima: lv.filter((c) => c.fc_media >= d.zonasFc[2]).length,
        z3: d.zonasFc[2],
      };
  }

  // esforço, dores e o que faltou
  R.esforco = {
    com: C.filter((c) => c.rpe != null).length,
    total: C.length,
    media: rcMedia(C.filter((c) => c.rpe != null).map((c) => c.rpe)),
  };
  R.dores = C.filter((c) => c.dor).map((c) => ({ c, plano: pl(c), local: c.dor_local || null }));
  R.tenis = Object.entries(
    C.reduce((o, c) => {
      if (c.tenis_id) o[c.tenis_id] = (o[c.tenis_id] || 0) + c.distancia_m / 1000;
      return o;
    }, {}),
  ).map(([id, k]) => ({ id, km: k }));
  // acelerações de fim de rodagem (repetições de menos de 200 m ou de 45 s) não são sessão de tiros
  const ehTiro = (e) => {
    const co = (e.passos || []).find((x) => x.k === 'co');
    if (!co || !co.v) return true;
    return !((co.med === 'm' && co.v < 195) || (co.med === 's' && co.v < 45) || (co.med === 'km' && co.v < 0.195));
  };
  const comSeries = C.filter(
    (c) =>
      pl(c) &&
      Array.isArray(pl(c).estrutura) &&
      pl(c).estrutura.some((e) => e && e.k === 'rep' && e.n > 1 && ehTiro(e)),
  );
  const lidas = new Set(R.tiros.map((b) => b.corrida.id));
  R.faltou = {
    semFc: C.filter((c) => !c.fc_media).length,
    semKm: C.filter((c) => rcKms(c).length < 1).length,
    semSeries: comSeries.filter((c) => !lidas.has(c.id)).map((c) => ({ c, plano: pl(c) })),
    semFaixas: !d.paces,
    semZonas: !R.fc,
  };
  return R;
}
/** leitura de UM treino para o Chat da Nexos ("como foi meu treino?"): ficou dentro da faixa de ritmo pedida?
 *  Não usa frequência cardíaca. c: corrida { distancia_m, duracao_s, parciais, voltas }; p: treino da planilha ligado
 *  a ela (ou null); d: { paces, etapas }. Treino bom = pelo menos 80% dos tiros (ou dos quilômetros) dentro da faixa.
 *  modo: 'tiros' (tiro por tiro), 'continuo' (km por km), 'media' (corrida curta, pelo ritmo médio) ou 'simples'
 *  (sem faixa para comparar; semLeitura quando era treino de tiros e as voltas não vieram). */
function rcLeituraTreino(c, p, d) {
  const ZT = {
    rodagem: 'leve',
    longao: 'leve',
    regenerativo: 'leve',
    ritmo: 'limiar',
    intervalado: 'intervalado',
    tiros: 'tiros',
  };
  const faixaDe = (z) => (d && d.paces && z && d.paces[z]) || null;
  const est = p && Array.isArray(p.estrutura) ? p.estrutura : [];
  const reps = est.filter((e) => e && e.k === 'rep' && e.n > 1);
  const conta = (sts) => ({
    total: sts.length,
    dentro: sts.filter((x) => x === 'dentro').length,
    rapidos: sts.filter((x) => x === 'rapido').length,
    lentos: sts.filter((x) => x === 'lento').length,
  });
  let eraTiros = false;
  if (reps.length && c.voltas && d && d.etapas) {
    const E = d.etapas(c.voltas, reps);
    const tiros = [];
    let zona = null,
      faixa = null;
    ((E && E.blocos) || []).forEach((b) => {
      const co = (b.repPl.passos || []).find((x) => x.k === 'co') || {};
      const esf = (b.esf || []).filter((e) => e.pace);
      if (esf.length < 2) return;
      // acelerações de fim de rodagem não são sessão de tiros
      if (rcMedia(esf.map((e) => e.d || 0)) < 195 && rcMedia(esf.map((e) => e.seg)) < 45) return;
      const f = faixaDe(co.z);
      if (!zona) {
        zona = co.z || null;
        faixa = f;
      }
      esf.forEach((e) => tiros.push({ pace: e.pace, st: rcNaFaixa(e.pace, f) }));
    });
    if (tiros.length >= 2) {
      const v = rcVeredito(tiros.map((t) => t.pace));
      const comFaixa = tiros.every((t) => t.st);
      const n = comFaixa
        ? conta(tiros.map((t) => t.st))
        : { total: tiros.length, dentro: null, rapidos: null, lentos: null };
      return {
        modo: 'tiros',
        zona,
        faixa,
        ...n,
        med: v.med,
        veredito: v.tipo,
        otimo: comFaixa ? n.dentro / n.total >= 0.8 : null,
      };
    }
  }
  // repetições de verdade (não aceleração) que não deu para ler: não julga o treino pelo ritmo médio
  reps.forEach((r) => {
    const co = (r.passos || []).find((x) => x.k === 'co') || {};
    if (!((co.med === 'm' && co.v < 195) || (co.med === 's' && co.v < 45) || (co.med === 'km' && co.v < 0.195)))
      eraTiros = true;
  });
  const cos = est.filter((e) => e && e.k === 'co' && e.z);
  const zona = (p && (p.zona || (cos.length === 1 && cos[0].z) || ZT[p.tipo])) || null;
  const faixa = eraTiros ? null : faixaDe(zona);
  const vazio = { total: null, dentro: null, rapidos: null, lentos: null, otimo: null };
  if (!faixa) return { modo: 'simples', zona, faixa: null, ...vazio, semLeitura: eraTiros };
  const k = rcContinuo(c, faixa);
  if (k) {
    const n = { total: k.ps.length, dentro: k.dentro, rapidos: k.rapidos, lentos: k.lentos };
    return { modo: 'continuo', zona, faixa, ...n, otimo: n.dentro / n.total >= 0.8, metades: k.metades };
  }
  const st = rcNaFaixa(rcPace(c.duracao_s, c.distancia_m), faixa);
  return { modo: 'media', zona, faixa, ...conta([st]), otimo: st === 'dentro' };
}
/* relcorr:puro:fim */

const RC_VER = {
  progressivo: ['Progressivo', 'ok', 'cada tiro saiu igual ou mais rápido que o anterior'],
  regular: ['Regular', 'ok', 'todos os tiros no mesmo ritmo'],
  irregular: ['Irregular', 'at', 'o ritmo oscilou entre um tiro e outro'],
  caiu: ['Caiu no fim', 'at', 'os últimos tiros saíram mais lentos que os primeiros'],
};
const RC_ST = { dentro: 'na faixa', rapido: 'mais rápido', lento: 'mais lento' };
const rcDia = (iso) => {
  const x = new Date(iso);
  return `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}`;
};
/** barras de ritmo: a mais alta é a mais rápida. dest(i) pinta a barra */
function rcBarras(ps, dest) {
  const mx = Math.max(...ps),
    mn = Math.min(...ps),
    r = mx - mn;
  // ritmos iguais: todas as barras na mesma altura, no meio
  return `<div class="rc-bars">${ps.map((p, i) => `<i class="${dest ? dest(i) || '' : ''}" style="height:${r ? Math.round(24 + ((mx - p) / r) * 46) : 47}px"><b>${fmtPace(p).replace('/km', '')}</b></i>`).join('')}</div><div class="rc-eixo">${ps.map((_, i) => `<span>${i + 1}</span>`).join('')}</div>`;
}

/** busca os dados e desenha o relatório dentro de el. previsoes = HTML das previsões de prova (ou '') */
async function relatorioCorridaEm(el, alunoId, m, ini, fim, iniAnt) {
  if (!el) return;
  el.innerHTML = '<p class="small muted rc-carrega">Montando o relatório de corrida…</p>';
  const campos =
    'id,data,tipo,distancia_m,duracao_s,fc_media,cadencia,elevacao_m,rpe,dor,dor_local,plano_id,avulsa,parciais,est,tenis_id,voltas:analise->voltas';
  const ate = fim + 'T23:59:59';
  let cs, pls, tenis, hist;
  try {
    [cs, pls, tenis, hist] = await Promise.all([
      sb
        .from('nx_corridas')
        .select(campos)
        .eq('aluno_id', alunoId)
        .gte('data', iniAnt)
        .lte('data', ate)
        .order('data')
        .then((r) => r.data || []),
      sb
        .from('nx_plano_corrida')
        .select('id,data,tipo,titulo,zona,estrutura,liberado')
        .eq('aluno_id', alunoId)
        .gte('data', iniAnt)
        .lte('data', fim)
        .then((r) => r.data || []),
      sb
        .from('nx_tenis')
        .select('id,nome')
        .eq('aluno_id', alunoId)
        .then((r) => r.data || []),
      sb
        .from('nx_corridas')
        .select('id,data,tipo,distancia_m,duracao_s,fc_media,fc_max,rpe')
        .eq('aluno_id', alunoId)
        .gte('data', new Date(Date.parse(ini + 'T00:00:00') - 50 * 864e5).toISOString())
        .lte('data', ate)
        .order('data')
        .then((r) => r.data || []),
    ]);
  } catch {
    el.innerHTML = '';
    return;
  }
  const corr = cs.filter((c) => ehCorr(c) && c.tipo !== 'caminhada');
  const doMes = corr.filter((c) => isoDia(c.data) >= ini && isoDia(c.data) <= fim),
    ant = corr.filter((c) => isoDia(c.data) < ini);
  if (!doMes.length || !document.body.contains(el)) {
    el.innerHTML = '';
    return;
  }
  const perfil = perfilCorrida(m);
  // as mesmas zonas de frequência do perfil do aluno: as do treinador, as do limiar ou as da FC máxima
  const zsAl = zonasFCdoAluno(perfil);
  const zf = zsAl && zsAl.length === 5 ? zsAl.map((z) => z.de) : null;
  const R = rcMontar({
    corridas: doMes,
    ant,
    planos: pls,
    ini,
    fim,
    hoje: hojeISO(),
    paces: perfil && perfil.paces ? perfil.paces : null,
    zonasFc: zf,
    diaDe: isoDia,
    etapas: etapasDasSeries,
    zona: perfil && perfil.paces ? (p) => zonaDoPace(p, perfil) : null,
  });
  // previsão de prova no fim do mês e no começo dele
  let prev = '';
  try {
    const h = hist.filter((c) => ehCorr(c));
    const p1 = previsaoEm(h, perfil, Date.parse(ate)),
      p0 = previsaoEm(h, perfil, Date.parse(ini + 'T00:00:00'));
    if (p1) prev = previsoesGrade(p1, p0, 'no começo do mês');
  } catch {}
  el.innerHTML = rcHTML(R, {
    tenis: Object.fromEntries(tenis.map((t) => [t.id, t.nome])),
    prev,
    nome: firstName(m.nome || ''),
  });
}

function rcHTML(R, ctx) {
  const tit = (c, p) => esc((p && p.titulo) || RC_NOMES[c.tipo] || 'Corrida');
  const sec = (t, sub, corpo, cls = '') =>
    `<div class="rc-sec rx-sec ${cls}"><h3>${t}</h3>${sub ? `<p class="rc-leg">${sub}</p>` : ''}${corpo}</div>`;
  const cartao = (rot, corpo) => `<div class="rc-card"><small>${rot}</small>${corpo}</div>`;
  const M = R.melhores;
  const partes = [];

  // 1. o mês
  partes.push(
    `<div class="rc-abre rc-quebra"><span>Relatório de corrida</span><b>O mês em detalhe</b></div>
    <div class="rx-kpis rc-kpis"><div><span>Distância</span><b>${f1(R.kpis.km)}<small> km</small></b></div><div><span>Corridas</span><b>${R.kpis.n}</b></div><div><span>Tempo correndo</span><b>${fmtDur(R.kpis.seg)}</b></div><div><span>Ritmo médio</span><b>${fmtPace(R.kpis.pace).replace('/km', '')}<small> /km</small></b></div>${R.kpis.elev ? `<div><span>Subida acumulada</span><b>${R.kpis.elev}<small> m</small></b></div>` : ''}</div>`,
  );
  if (R.semanas.length) {
    const mx = Math.max(...R.semanas.map((s) => s.km), 1);
    partes.push(
      sec(
        'Semana a semana',
        'Quilômetros de cada semana do mês (segunda a domingo) e quanto mudou de uma para a outra.',
        `<div class="rc-sems">${R.semanas.map((s) => `<div><b>${f1(s.km, 0)}</b><i style="height:${Math.round(6 + (s.km / mx) * 60)}px"></i><span>${rcDia(s.ini + 'T12:00:00')}</span><small>${s.aberta ? 'em andamento' : s.var == null ? `${s.n} corrida${s.n === 1 ? '' : 's'}` : `${s.var > 0 ? '+' : ''}${s.var}%`}</small></div>`).join('')}</div>`,
      ),
    );
  }
  if (R.distrib)
    partes.push(
      sec(
        'Distribuição de intensidade',
        'Quanto do tempo correndo foi leve, moderado e forte, pelo ritmo de cada trecho (não pela frequência cardíaca). Aqui o aquecimento e as pausas de um treino de tiros contam como leves; por isso os números diferem da intensidade por treino do começo do relatório.',
        `<div class="rc-zb"><i class="lv" style="width:${R.distrib.leve}%"></i><i class="md" style="width:${R.distrib.moderado}%"></i><i class="ft" style="width:${R.distrib.forte}%"></i></div>
        <div class="rc-zl"><span><i class="lv"></i>Leve ${Math.round(R.distrib.leve)}%</span><span><i class="md"></i>Moderado ${Math.round(R.distrib.moderado)}%</span><span><i class="ft"></i>Forte ${Math.round(R.distrib.forte)}%</span></div>`,
      ),
    );
  if (R.porTipo.length)
    partes.push(
      sec(
        'Planilha cumprida por tipo de treino',
        'Treinos de corrida liberados até hoje e quantos foram feitos.',
        `<div class="rc-tab">${R.porTipo.map((t) => `<div><b>${esc(t.nome)}</b><span>${t.feitos} de ${t.total}</span><em><i style="width:${Math.round((t.feitos / t.total) * 100)}%"></i></em></div>`).join('')}</div>`,
      ),
    );
  if (M.rodagem || M.tiros || M.leve)
    partes.push(
      sec(
        'Os melhores treinos do mês',
        'Um de cada tipo, escolhido pelos números, com o critério escrito.',
        `<div class="rc-tres">
          ${cartao('Melhor rodagem', M.rodagem ? `<b>${rcDia(M.rodagem.c.data)} · ${tit(M.rodagem.c, M.rodagem.plano)}</b><p>O ritmo mais regular entre as rodagens: variação de ${f1(M.rodagem.k.cv)}% de um quilômetro para o outro, média de ${fmtPace(rcPace(M.rodagem.c.duracao_s, M.rodagem.c.distancia_m))}.</p>` : '<p>Nenhuma rodagem com quilômetros suficientes no mês.</p>')}
          ${cartao('Melhor treino de tiros', M.tiros ? `<b>${rcDia(M.tiros.corrida.data)} · ${tit(M.tiros.corrida, M.tiros.plano)}</b><p>${M.tiros.tiros.length} tiros (${M.tiros.rot}), média de ${fmtPace(M.tiros.med)}. ${RC_VER[M.tiros.tipo][0]}: ${RC_VER[M.tiros.tipo][2]}.</p>` : '<p>Nenhum treino de tiros lido no mês.</p>')}
          ${cartao('Melhor treino leve', M.leve ? `<b>${rcDia(M.leve.c.data)} · ${tit(M.leve.c, M.leve.plano)}</b><p>${M.leveDentro != null ? `${Math.round(M.leveDentro * 100)}% dos quilômetros dentro da faixa leve.` : `O ritmo mais regular entre os treinos leves: variação de ${f1(M.leve.k.cv)}%.`}</p>` : '<p>Nenhum outro treino leve com quilômetros suficientes no mês.</p>')}
        </div>`,
      ),
    );

  // 2. tiros
  if (R.tiros.length) {
    partes.push(
      `<div class="rc-abre rc-quebra"><span>Relatório de corrida</span><b>Tiros</b></div><p class="rc-leg">Cada sessão, tiro por tiro. Progressivo quer dizer que cada tiro saiu igual ou mais rápido que o anterior. Barra mais alta é tiro mais rápido.</p>`,
    );
    R.tiros.forEach((b) => {
      const v = RC_VER[b.tipo];
      const dentro = b.faixa ? b.tiros.filter((t) => t.st === 'dentro').length : null;
      const faixaTxt = b.faixa ? `${fmtPace(Math.min(...b.faixa))} a ${fmtPace(Math.max(...b.faixa))}` : null;
      const linhas = [
        `${b.tiros.length} de ${b.pedidos} tiros lidos (${b.rot}) · média <b>${fmtPace(b.med)}</b> · ${fmtPace(Math.max(...b.tiros.map((t) => t.pace))) === fmtPace(Math.min(...b.tiros.map((t) => t.pace))) ? '' : `do mais lento ao mais rápido, ${fmtPace(Math.max(...b.tiros.map((t) => t.pace)))} a ${fmtPace(Math.min(...b.tiros.map((t) => t.pace)))} (variação de ${f1(b.vari)}%). `}${v[2][0].toUpperCase() + v[2].slice(1)}.`,
        faixaTxt
          ? `Faixa pedida: ${faixaTxt}. <b>${dentro} de ${b.tiros.length}</b> na faixa${b.tiros.some((t) => t.st === 'rapido') ? `, ${b.tiros.filter((t) => t.st === 'rapido').length} mais rápido${b.tiros.filter((t) => t.st === 'rapido').length === 1 ? '' : 's'} que ela` : ''}${b.tiros.some((t) => t.st === 'lento') ? `, ${b.tiros.filter((t) => t.st === 'lento').length} mais lento${b.tiros.filter((t) => t.st === 'lento').length === 1 ? '' : 's'}` : ''}.`
          : '',
        b.pausa
          ? `Pausas de ${fmtSeg(b.pausa.seg)} em média${b.pausa.queda != null ? `; a frequência caiu ${b.pausa.queda} bpm entre o tiro e a pausa` : ''}.`
          : '',
        b.cadIni && b.cadFim ? `Cadência: ${b.cadIni} ppm no primeiro tiro e ${b.cadFim} ppm no último.` : '',
        b.antes
          ? `Sessão igual anterior (${rcDia(b.antes.data)}): média de ${fmtPace(b.antes.med)}. Agora, ${Math.abs(b.med - b.antes.med) < 1.5 ? 'o mesmo ritmo' : `${fmtSeg(Math.abs(b.med - b.antes.med))} por km ${b.med < b.antes.med ? 'mais rápido' : 'mais lento'}`}.`
          : '',
      ].filter(Boolean);
      partes.push(
        `<div class="rc-sec rx-sec rc-box"><div class="rc-cab"><h3>${rcDia(b.corrida.data)} · ${tit(b.corrida, b.plano)}</h3><span class="rc-tag ${v[1]}">${v[0]}</span></div>
        ${linhas.map((l) => `<p>${l}</p>`).join('')}
        ${rcBarras(
          b.tiros.map((t) => t.pace),
          (i) => (b.tiros[i].st === 'dentro' ? 'in' : b.tiros[i].st ? 'out' : ''),
        )}
        ${b.faixa ? '<p class="rc-leg" style="margin-top:6px">Azul forte: tiro dentro da faixa pedida. Azul claro: fora dela.</p>' : ''}</div>`,
      );
    });
  }

  // 3. quilômetro a quilômetro
  if (R.continuos.length) {
    partes.push(
      `<div class="rc-abre rc-quebra"><span>Relatório de corrida</span><b>Quilômetro a quilômetro</b></div><p class="rc-leg">Os treinos contínuos mais importantes do mês, um quilômetro por barra. Barra mais alta é quilômetro mais rápido; a mais escura é o mais rápido de todos.</p>`,
    );
    R.continuos.forEach((x) => {
      const k = x.k,
        c = x.c;
      const met =
        k.metades === 'negativo'
          ? `Segunda metade mais rápida (${fmtPace(k.b)} contra ${fmtPace(k.a)}): fechou forte.`
          : k.metades === 'positivo'
            ? `Segunda metade mais lenta (${fmtPace(k.b)} contra ${fmtPace(k.a)}).`
            : `As duas metades no mesmo ritmo (${fmtPace(k.a)}).`;
      const fx =
        k.dentro != null
          ? `${k.dentro} de ${k.ps.length} quilômetros dentro da faixa pedida${k.rapidos ? `, ${k.rapidos} mais rápido${k.rapidos === 1 ? '' : 's'} que ela` : ''}${k.lentos ? `, ${k.lentos} mais lento${k.lentos === 1 ? '' : 's'}` : ''}.`
          : '';
      const der =
        k.deriva != null && k.deriva >= 5
          ? `Com o ritmo estável, a frequência subiu ${k.deriva} bpm da primeira para a segunda metade.`
          : '';
      partes.push(
        `<div class="rc-sec rx-sec rc-box"><h3>${rcDia(c.data)} · ${tit(c, x.plano)}</h3>
        <p>${f1(c.distancia_m / 1000)} km a ${fmtPace(rcPace(c.duracao_s, c.distancia_m))}. ${met} Quilômetro mais rápido: ${k.rap + 1}º (${fmtPace(k.ps[k.rap])}). Mais lento: ${k.len + 1}º (${fmtPace(k.ps[k.len])}). Variação de ${f1(k.cv)}%.</p>
        ${fx || der ? `<p>${[fx, der].filter(Boolean).join(' ')}</p>` : ''}
        ${rcBarras(k.ps, (i) => (i === k.rap ? 'in' : ''))}</div>`,
      );
    });
  }

  // 4. ritmo, provas e previsão
  const p4 = [];
  if (R.ritmoTipo.length)
    p4.push(
      sec(
        'Ritmo médio por tipo de treino',
        'O ritmo médio de cada tipo de treino no mês e, quando existe, no mês anterior.',
        `<div class="rc-lin">${R.ritmoTipo.map((t) => `<div><b>${esc(t.nome)}</b><span>${t.n} treino${t.n === 1 ? '' : 's'}</span><strong>${fmtPace(t.pace)}</strong><small>${t.antes ? `mês anterior: ${fmtPace(t.antes)}` : 'sem mês anterior para comparar'}</small></div>`).join('')}</div>`,
      ),
    );
  if (R.provas.length)
    p4.push(
      sec(
        'Provas do mês',
        '',
        `<div class="rc-lin">${R.provas.map((p) => `<div><b>${rcDia(p.c.data)} · ${tit(p.c, p.plano)}</b><span>${f1(p.c.distancia_m / 1000)} km</span><strong>${fmtDur(p.c.duracao_s)}</strong><small>${fmtPace(p.pace)}</small></div>`).join('')}</div>`,
      ),
    );
  if (ctx.prev)
    p4.push(
      sec(
        'Previsão de prova',
        'Tempos estimados pelas corridas das últimas 6 semanas, e quanto mudaram desde o começo do mês.',
        ctx.prev,
      ),
    );
  if (p4.length)
    partes.push(`<div class="rc-abre rc-quebra"><span>Relatório de corrida</span><b>Ritmo e provas</b></div>`, ...p4);

  // 5. cadência, frequência, esforço
  const p5 = [];
  if (R.cadencia)
    p5.push(
      sec(
        'Cadência',
        'Passos por minuto. Nos tiros ela sobe e nos treinos leves desce: a comparação que vale é entre treinos do mesmo tipo.',
        `<p>Média do mês: <b>${R.cadencia.media} ppm</b>.</p><div class="rc-lin">${R.cadencia.porTipo.map((t) => `<div><b>${esc(t.nome)}</b><span>${t.n} treino${t.n === 1 ? '' : 's'}</span><strong>${t.cad} ppm</strong></div>`).join('')}</div>`,
      ),
    );
  if (R.fc)
    p5.push(
      sec(
        'Frequência cardíaca',
        'Tempo em cada zona no mês.',
        `<div class="rc-zb">${R.fc.zonas.map((z, i) => `<i class="z${i + 1}" style="width:${z}%"></i>`).join('')}</div>
        <div class="rc-zl">${R.fc.zonas.map((z, i) => `<span><i class="z${i + 1}"></i>Z${i + 1} ${Math.round(z)}%</span>`).join('')}</div>
        ${R.fc.leves ? `<p style="margin-top:8px">Em <b>${R.fc.levesAcima} de ${R.fc.leves}</b> treinos leves (rodagem, longão e regenerativo) a frequência média ficou na Z3 ou acima (a partir de ${R.fc.z3} bpm). Antes de concluir que o treino foi forte demais, leia o aviso abaixo.</p>` : ''}`,
      ),
    );
  p5.push(
    `<div class="rc-sec rx-sec rc-nota"><b>Como ler a frequência cardíaca do relógio</b><p>O sensor do pulso mede por luz e pode errar. O acerto muda com a marca do relógio, o aperto da pulseira e o tipo de movimento: num estudo de validação, o erro médio na corrida ficou perto de 2%; em outro, o mesmo relógio ficou dentro de 5 bpm do eletrocardiograma em 92% do tempo no ciclismo intervalado e em 35% no treino em circuito com pesos. As zonas também são um cálculo feito a partir do seu teste, e não uma medida direta. Por isso, neste relatório a frequência entra como apoio: o ritmo e o esforço percebido pesam mais. A cinta peitoral é a referência para quem quer a frequência precisa.</p><small>Fontes: Parak et al., JMIR mHealth and uHealth 2017;5(7):e97. Comparison of Polar M600 Optical Heart Rate and ECG Heart Rate during Exercise, Med Sci Sports Exerc 2017;49(12):2600-2607.</small></div>`,
  );
  const ef = R.esforco;
  const extras = [
    `Esforço percebido registrado em <b>${ef.com} de ${ef.total}</b> corridas${ef.com ? `, média de ${f1(ef.media)} (de 0 a 10)` : ''}.${ef.com < ef.total ? ' Com ele em todas, dá para cruzar o que você sentiu com o ritmo de cada treino.' : ''}`,
    R.dores.length
      ? `Dor registrada em ${R.dores.length} corrida${R.dores.length === 1 ? '' : 's'}: ${R.dores.map((x) => `${rcDia(x.c.data)}${x.local ? ` (${esc(x.local)})` : ''}`).join(', ')}.`
      : 'Nenhuma corrida com dor registrada.',
    R.tenis.length
      ? `Tênis no mês: ${R.tenis.map((t) => `${esc(ctx.tenis[t.id] || 'par sem nome')}, ${f1(t.km)} km`).join('; ')}.`
      : '',
  ].filter(Boolean);
  p5.push(sec('Esforço, dores e tênis', '', extras.map((x) => `<p>${x}</p>`).join('')));
  const fl = R.faltou;
  const faltas = [
    fl.semFaixas
      ? 'Sem faixas de ritmo no perfil: a comparação com a faixa pedida e a distribuição de intensidade não aparecem. Elas vêm do teste de corrida.'
      : '',
    fl.semZonas
      ? 'Sem zonas de frequência no perfil ou sem frequência nas corridas: o tempo por zona não aparece.'
      : '',
    fl.semFc ? `${fl.semFc} corrida${fl.semFc === 1 ? '' : 's'} sem frequência cardíaca.` : '',
    fl.semSeries.length
      ? `Tiros que não deu para ler tiro por tiro (as voltas do relógio não bateram com o treino da planilha): ${fl.semSeries.map((x) => `${rcDia(x.c.data)} · ${tit(x.c, x.plano)}`).join('; ')}.`
      : '',
  ].filter(Boolean);
  if (faltas.length)
    p5.push(
      sec(
        'Onde faltou dado',
        'O relatório mostra o que existe e diz o que ficou de fora.',
        faltas.map((x) => `<p>${x}</p>`).join(''),
      ),
    );
  partes.push(
    `<div class="rc-abre rc-quebra"><span>Relatório de corrida</span><b>Cadência, frequência e esforço</b></div>`,
    ...p5,
  );
  return `<div class="rc">${partes.join('')}</div>`;
}
