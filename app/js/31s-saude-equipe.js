/* Nexos App · Saúde da Atleta (equipe): o ciclo menstrual de todas as alunas cruzado com os treinos, os check-ins e
   os sintomas. Usa o que o app já coleta e vai ficando mais preciso a cada ciclo registrado.
   Base: na média, o ciclo muda pouco o desempenho e cada mulher responde de um jeito (McNulty et al., 2020); o
   sintoma pesa mais do que a fase na rotina de treino (Bruinvels et al., 2021); ciclo ausente ou muito longo é sinal
   de baixa disponibilidade energética (IOC 2023, Mountjoy et al.). As contas ficam em saudeEquipeAgrega, que tem
   teste em scripts/testes/saude-equipe.test.js. */

const SE_JANELA = 180; // dias de histórico olhados
const SE_MIN = 3; // registros mínimos para mostrar uma média
const seSoma = (iso, n) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

/**
 * Junta os dados de várias alunas por fase do ciclo.
 * alunas: [{ id, primeiro, pr:[{dia,energia,sono,dor}], tr:[...], dias:[{dia,menstruada,sintomas}] }]
 *   tr = corridas e treinos de força: { dia, tipo:'corrida'|'forca', km, min, zona (0 a 4), esforco (PSE, null se ela
 *   não informou), carga (kg levantados no treino de força), ef (velocidade/FC da corrida) }
 * faseDe(aluna, dia) -> { fase, dia } ou só o nome da fase; null quando não há fase ou o dia é só previsão
 */
function saudeEquipeAgrega(alunas, faseDe, hoje, janela = SE_JANELA) {
  const fases = ['menstrual', 'folicular', 'ovulatoria', 'lutea'];
  const novo = () => ({
    dias: 0,
    diasTreino: 0,
    energia: [],
    sono: [],
    dor: [],
    esforco: [],
    efic: [],
    km: 0,
    corridas: 0,
    forcas: 0,
    carga: 0,
    cargaInt: 0,
    zonas: [0, 0, 0, 0, 0],
    semZona: 0,
    semPse: 0,
    treinos: 0,
  });
  const F = Object.fromEntries(fases.map((f) => [f, novo()]));
  const porDia = {};
  const D = (n) => (porDia[n] = porDia[n] || { dias: 0, km: 0, esforco: [], fases: {} });
  const fx = (a, d) => {
    const r = faseDe(a, d);
    return !r ? null : typeof r === 'string' ? { fase: r, dia: null } : r;
  };
  const sint = {};
  let diasCiclo = 0;
  const ini0 = seSoma(hoje, -janela + 1);
  (alunas || []).forEach((a) => {
    if (!a || !a.primeiro) return;
    const tr = (a.tr || []).filter((x) => x.dia >= ini0 && x.dia <= hoje);
    const comTreino = new Set(tr.map((x) => x.dia));
    // dias contados: da primeira menstruação registrada (ou do começo da janela) até hoje
    for (let d = a.primeiro > ini0 ? a.primeiro : ini0; d <= hoje; d = seSoma(d, 1)) {
      const r = fx(a, d);
      if (!r || !F[r.fase]) continue;
      F[r.fase].dias++;
      if (comTreino.has(d)) F[r.fase].diasTreino++;
      if (r.dia) {
        const g = D(r.dia);
        g.dias++;
        g.fases[r.fase] = (g.fases[r.fase] || 0) + 1;
      }
    }
    (a.pr || []).forEach((p) => {
      if (p.dia < ini0 || p.dia > hoje) return;
      const r = fx(a, p.dia);
      if (!r || !F[r.fase]) return;
      if (p.energia) F[r.fase].energia.push(+p.energia);
      if (p.sono) F[r.fase].sono.push(+p.sono);
      if (p.dor) F[r.fase].dor.push(+p.dor);
    });
    // eficiência relativa à mediana da própria aluna (cada uma tem o seu nível)
    const efs = tr
      .map((x) => x.ef)
      .filter((v) => v > 0)
      .sort((x, y) => x - y);
    const med = efs.length >= SE_MIN ? efs[Math.floor(efs.length / 2)] : null;
    tr.forEach((x) => {
      const r = fx(a, x.dia);
      if (!r || !F[r.fase]) return;
      const g = F[r.fase];
      const pse = x.esforco != null && x.esforco > 0 ? +x.esforco : null;
      g.treinos++;
      if (pse != null) g.esforco.push(pse);
      else g.semPse++;
      if (med && x.ef > 0) g.efic.push(x.ef / med - 1);
      // carga interna da sessão: PSE × minutos (Foster, 2001), só quando ela informou a PSE
      if (pse != null && x.min > 0) g.cargaInt += pse * x.min;
      if (x.tipo === 'corrida') {
        g.corridas++;
        g.km += +x.km || 0;
        if (x.zona != null && x.zona >= 0 && x.zona <= 4) g.zonas[x.zona]++;
        else g.semZona++;
      } else if (x.tipo === 'forca') {
        g.forcas++;
        g.carga += +x.carga || 0;
      }
      if (r.dia) {
        const p = D(r.dia);
        if (x.tipo === 'corrida') p.km += +x.km || 0;
        if (pse != null) p.esforco.push(pse);
      }
    });
    (a.dias || []).forEach((x) => {
      if (x.dia < ini0 || x.dia > hoje) return;
      diasCiclo++;
      (x.sintomas || []).forEach((k) => (sint[k] = (sint[k] || 0) + 1));
    });
  });
  const media = (v, min = SE_MIN) => (v.length >= min ? v.reduce((s, x) => s + x, 0) / v.length : null);
  const resumo = (lista) => {
    const g = novo();
    lista.forEach((f) => {
      Object.keys(g).forEach((k) => {
        if (Array.isArray(g[k]) && k !== 'zonas') g[k].push(...F[f][k]);
        else if (k === 'zonas') F[f].zonas.forEach((v, i) => (g.zonas[i] += v));
        else g[k] += F[f][k];
      });
    });
    const comZona = g.zonas.reduce((s, v) => s + v, 0);
    return {
      dias: g.dias,
      pctTreino: g.dias ? g.diasTreino / g.dias : null,
      energia: media(g.energia),
      sono: media(g.sono),
      dor: media(g.dor),
      esforco: media(g.esforco),
      efic: media(g.efic),
      km: g.km,
      kmDia: g.dias ? g.km / g.dias : null,
      corridas: g.corridas,
      forcas: g.forcas,
      carga: g.carga,
      cargaDia: g.dias ? g.carga / g.dias : null,
      cargaIntDia: g.dias ? g.cargaInt / g.dias : null,
      zonas: g.zonas,
      zonasPct: comZona ? g.zonas.map((v) => v / comZona) : null,
      semZona: g.semZona,
      treinos: g.treinos,
      semPse: g.semPse,
      pctPse: g.treinos ? 1 - g.semPse / g.treinos : null,
      n: { energia: g.energia.length, esforco: g.esforco.length, efic: g.efic.length },
    };
  };
  const porFase = Object.fromEntries(fases.map((f) => [f, resumo([f])]));
  const ciclo = Object.keys(porDia)
    .map(Number)
    .sort((x, y) => x - y)
    .map((n) => {
      const g = porDia[n];
      const fase = Object.entries(g.fases).sort((x, y) => y[1] - x[1])[0];
      return {
        dia: n,
        dias: g.dias,
        kmDia: g.dias ? g.km / g.dias : 0,
        esforco: media(g.esforco, 2),
        fase: fase ? fase[0] : null,
      };
    });
  return {
    porFase,
    menstruacao: porFase.menstrual,
    outros: resumo(fases.slice(1)),
    ciclo,
    sintomas: Object.entries(sint)
      .map(([k, n]) => ({ k, n, pct: diasCiclo ? n / diasCiclo : 0 }))
      .sort((x, y) => y.n - x.n),
    diasCiclo,
  };
}

/** volume de carga de um exercício: carga × repetições × séries (repetições feitas ou, sem elas, as prescritas) */
function seVolumeCarga(r, series) {
  const kg = +r.carga_kg;
  if (!(kg > 0) || r.feito === false) return 0;
  const reps = r.reps_feitas > 0 ? +r.reps_feitas : parseInt(String(r.reps || '').match(/\d+/), 10) || 0;
  return kg * reps * (series > 0 ? +series : 1);
}

/** zona (0 a 4) da corrida pela FC média e as zonas da aluna; null sem FC ou sem zonas */
function seZonaCorrida(zs, fcMedia) {
  if (!zs || !zs.length || !(fcMedia > 0)) return null;
  return zs.slice(1).filter((z) => fcMedia >= z.de).length;
}

/** dias de menstruação da aluna no período, com o que ela fez em cada um (mais recente primeiro) */
function seDiario(a, faseDe, desde, hoje) {
  const out = [];
  if (!a || !a.primeiro) return out;
  const prD = Object.fromEntries((a.pr || []).map((p) => [p.dia, p]));
  const diaD = Object.fromEntries((a.dias || []).map((p) => [p.dia, p]));
  for (let d = hoje; d >= desde && d >= a.primeiro; d = seSoma(d, -1)) {
    const r = faseDe(a, d);
    const fase = r && (typeof r === 'string' ? r : r.fase);
    if (fase !== 'menstrual') continue;
    out.push({
      dia: d,
      diaCiclo: r && r.dia,
      pr: prD[d] || null,
      sintomas: (diaD[d] && diaD[d].sintomas) || [],
      tr: (a.tr || []).filter((x) => x.dia === d),
    });
  }
  return out;
}

/** alerta do ciclo: atraso grande, ciclos fora de 21 a 35 dias ou sem menstruar (sem fase da vida que explique) */
function saudeEquipeAlerta(c, info, faseVida) {
  if (!c || !c.ativo) return null;
  const fv = faseVida && faseVida.tipo;
  if (fv === 'gestante' || fv === 'menopausa' || fv === 'pos_parto') return null;
  if (c.situacao === 'nao_menstrua')
    return 'Marcou que não menstrua. Sem anticoncepcional que explique, vale investigar baixa disponibilidade energética.';
  if (info && info.atraso >= 7) return `A menstruação prevista passou há ${info.atraso} dias.`;
  const ins = (c.inicios || []).slice().sort().reverse();
  for (let i = 0; i < Math.min(ins.length - 1, 3); i++) {
    const d = Math.round((Date.parse(ins[i] + 'T12:00:00Z') - Date.parse(ins[i + 1] + 'T12:00:00Z')) / 864e5);
    if (d > 35) return `Um dos últimos ciclos durou ${d} dias (o esperado vai de 21 a 35).`;
    if (d < 21) return `Um dos últimos ciclos durou ${d} dias (o esperado vai de 21 a 35).`;
  }
  return null;
}

/** busca tudo, de 1000 em 1000, para o painel não perder registros quando o histórico crescer */
async function seTodos(mk) {
  const out = [];
  for (let de = 0; de < 20000; de += 1000) {
    const { data, error } = await mk().range(de, de + 999);
    if (error || !data) break;
    out.push(...data);
    if (data.length < 1000) break;
  }
  return out;
}

const SE_PER = [30, 90, 180];
let SE_EST = { per: 90, aluna: '' };
let SE_DADOS = null; // { t, ... } guarda a busca por 2 minutos para os filtros trocarem na hora
const SE_ZCOR = ['#8fa1c4', '#3ddc97', 'var(--p1)', '#ffcf5c', '#ff8a8a'];
const SE_ZNOME = ['Regenerativo', 'Aeróbico leve', 'Aeróbico moderado', 'Limiar', 'Máximo'];

async function seBuscar() {
  const hoje = hojeISO(),
    desde = seSoma(hoje, -SE_JANELA + 1);
  const membros = await sb
    .from('nx_membros')
    .select(
      'user_id,nome,apelido,foto_url,ativo,aprovacao,treinador_id,treinador_forca_id,treinador_corrida_id,sexo,fase_vida,nascimento,corrida',
    )
    .eq('org_id', S.org.id)
    .eq('papel', 'aluno')
    .order('nome')
    .then(
      (r) => r.data || [],
      () => [],
    );
  const alunas = membros.filter(
    (m) => m.sexo === 'F' && m.ativo && m.aprovacao !== 'pendente' && m.aprovacao !== 'recusado' && ehMeuAluno(m),
  );
  const ids = alunas.map((m) => m.user_id);
  const vazio = Promise.resolve([]);
  const [ciclos, inis, dias, pronts, corrs, sess, regs] = ids.length
    ? await Promise.all([
        seTodos(() => sb.from('nx_ciclo').select('*').in('aluno_id', ids)),
        seTodos(() =>
          sb.from('nx_ciclo_inicios').select('aluno_id,data').in('aluno_id', ids).order('data', { ascending: false }),
        ),
        seTodos(() =>
          sb.from('nx_ciclo_dias').select('aluno_id,dia,menstruada,sintomas').in('aluno_id', ids).gte('dia', desde),
        ),
        seTodos(() =>
          sb.from('nx_prontidao').select('aluno_id,dia,energia,sono,dor').in('aluno_id', ids).gte('dia', desde),
        ),
        seTodos(() =>
          sb
            .from('nx_corridas')
            .select('aluno_id,data,tipo,distancia_m,duracao_s,fc_media,fc_max,rpe')
            .in('aluno_id', ids)
            .gte('data', desde + 'T00:00:00'),
        ),
        seTodos(() =>
          sb
            .from('nx_sessoes')
            .select('id,aluno_id,iniciado_em,finalizado_em,esforco,treino_titulo')
            .in('aluno_id', ids)
            .not('finalizado_em', 'is', null)
            .gte('iniciado_em', desde + 'T00:00:00'),
        ),
        seTodos(() =>
          sb
            .from('nx_registros')
            .select('aluno_id,sessao_id,treino_item_id,carga_kg,reps,reps_feitas,feito')
            .in('aluno_id', ids)
            .gt('carga_kg', 0)
            .gte('criado_em', desde + 'T00:00:00'),
        ),
      ])
    : await Promise.all([vazio, vazio, vazio, vazio, vazio, vazio, vazio]);
  // séries prescritas de cada exercício, para o volume de carga
  const itIds = [...new Set(regs.map((r) => r.treino_item_id).filter(Boolean))];
  const series = {};
  for (let k = 0; k < itIds.length; k += 150) {
    const { data } = await sb
      .from('nx_treino_itens')
      .select('id,series')
      .in('id', itIds.slice(k, k + 150))
      .then(
        (r) => r,
        () => ({ data: [] }),
      );
    (data || []).forEach((x) => (series[x.id] = x.series));
  }
  return { t: Date.now(), hoje, alunas, ciclos, inis, dias, pronts, corrs, sess, regs, series };
}

async function viewSaudeEquipe() {
  if (!SE_DADOS || Date.now() - SE_DADOS.t > 120000 || SE_DADOS.org !== S.org.id) {
    loading();
    SE_DADOS = { ...(await seBuscar()), org: S.org.id };
  }
  seRender();
}

/** anel de indicador: fração de 0 a 1 */
function seAnel(frac, cor, txt) {
  const r = 26,
    c = 2 * Math.PI * r,
    v = frac == null ? 0 : Math.max(0, Math.min(1, frac));
  return `<svg class="se-anel" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="var(--line2)" stroke-width="6"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="${cor}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(v * c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/><text x="32" y="36.5" text-anchor="middle">${txt}</text></svg>`;
}

/** gráfico do ciclo: barras = km por dia, linha = PSE média, cor da barra = fase mais comum naquele dia */
function seGraficoCiclo(ciclo) {
  const pts = ciclo.filter((x) => x.dia <= 35);
  if (pts.length < 5) return '<p class="small muted">Ainda poucos dias registrados para desenhar o ciclo.</p>';
  const W = 420,
    H = 190,
    L = 26,
    R = 22,
    T = 14,
    B = 26;
  const n = Math.max(28, pts[pts.length - 1].dia);
  const bw = (W - L - R) / n;
  const kmMax = Math.max(1, ...pts.map((x) => x.kmDia));
  const topo = Math.ceil(kmMax);
  const y = (v) => T + (H - T - B) * (1 - v / topo);
  const yp = (v) => T + (H - T - B) * (1 - v / 10);
  const bars = pts
    .map((x) => {
      const cor = x.fase ? FASES_CICLO[x.fase][1] : 'var(--mute)';
      const h = Math.max(0, H - B - y(x.kmDia));
      return `<rect x="${(L + (x.dia - 1) * bw + bw * 0.16).toFixed(1)}" y="${(H - B - h).toFixed(1)}" width="${(bw * 0.68).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${cor}" opacity=".85"><title>Dia ${x.dia}: ${f1(x.kmDia)} km por dia${x.esforco != null ? ', PSE ' + f1(x.esforco) : ''}</title></rect>`;
    })
    .join('');
  let linha = '',
    seg = [];
  const fecha = () => {
    if (seg.length > 1)
      linha += `<polyline points="${seg.join(' ')}" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
    seg = [];
  };
  let ant = 0;
  pts.forEach((x) => {
    if (x.esforco == null || x.dia - ant > 1) fecha();
    if (x.esforco != null) {
      const cx = L + (x.dia - 0.5) * bw;
      seg.push(`${cx.toFixed(1)},${yp(x.esforco).toFixed(1)}`);
      linha += `<circle cx="${cx.toFixed(1)}" cy="${yp(x.esforco).toFixed(1)}" r="2.6" fill="var(--ink)"/>`;
    }
    ant = x.dia;
  });
  fecha();
  const grade = [0, 0.5, 1]
    .map(
      (f) =>
        `<line x1="${L}" x2="${W - R}" y1="${y(topo * f).toFixed(1)}" y2="${y(topo * f).toFixed(1)}" stroke="var(--line)"/><text x="${L - 6}" y="${(y(topo * f) + 4).toFixed(1)}" text-anchor="end">${f1(topo * f, topo * f >= 10 ? 0 : 1)}</text><text x="${W - R + 6}" y="${(y(topo * f) + 4).toFixed(1)}">${10 * f}</text>`,
    )
    .join('');
  const xs = [1, 7, 14, 21, 28, n > 30 ? n : null]
    .filter(Boolean)
    .map((d) => `<text x="${(L + (d - 0.5) * bw).toFixed(1)}" y="${H - 8}" text-anchor="middle">${d}</text>`)
    .join('');
  return `<svg class="se-graf" viewBox="0 0 ${W} ${H}" role="img" aria-label="Quilômetros por dia e PSE média em cada dia do ciclo">${grade}${bars}${linha}${xs}</svg>`;
}

function seRender() {
  const Dd = SE_DADOS,
    hoje = Dd.hoje,
    per = SE_EST.per,
    desde = seSoma(hoje, -per + 1);
  const por = (lista, k = 'aluno_id') => {
    const o = {};
    lista.forEach((x) => (o[x[k]] = o[x[k]] || []).push(x));
    return o;
  };
  const cicP = Object.fromEntries(Dd.ciclos.map((c) => [c.aluno_id, c])),
    iniP = por(Dd.inis),
    diaP = por(Dd.dias),
    prP = por(Dd.pronts),
    coP = por(Dd.corrs),
    seP = por(Dd.sess),
    rgP = por(Dd.regs, 'sessao_id');
  const linhas = Dd.alunas.map((m) => {
    const c0 = cicP[m.user_id];
    const c = c0 ? { ...c0, inicios: (iniP[m.user_id] || []).map((x) => x.data) } : null;
    const info = c ? cicloInfo(c) : null;
    // zonas: as do perfil; sem elas, pela FC máxima estimada (Tanaka: 208 − 0,7 × idade) ou a maior já registrada
    const pc = m.corrida || {};
    const perfil = {
      lthr: pc.lthr || null,
      fc_max: pc.fc_max || null,
      fcRep: pc.fc_rep || null,
      zonas_fc_manual: pc.zonas_fc_manual || null,
    };
    let zs =
      zonasOk(perfil.zonas_fc_manual) || perfil.lthr || perfil.fc_max ? zonasFCdoAluno(perfil, perfil.fc_max) : null;
    const zonaFonte = zs ? 'perfil' : 'estimada';
    if (!zs) {
      const idade = m.nascimento ? idadeEm(m.nascimento, hoje) : null;
      const obs = Math.max(0, ...(coP[m.user_id] || []).map((x) => +x.fc_max || 0).filter((v) => v <= 215));
      const fm = Math.max(idade ? Math.round(208 - 0.7 * idade) : 0, obs);
      zs = fm ? zonasFC(fm) : null;
    }
    return { m, c, info, zs, zonaFonte, alerta: saudeEquipeAlerta(c, info, m.fase_vida) };
  });
  const comFase = linhas.filter((l) => l.info && !l.info.semFase && !l.info.semData);
  const dadosDe = (l) => ({
    id: l.m.user_id,
    m: l.m,
    c: l.c,
    primeiro: l.c.inicios.slice().sort()[0],
    pr: prP[l.m.user_id] || [],
    dias: diaP[l.m.user_id] || [],
    tr: [
      ...(coP[l.m.user_id] || [])
        .filter((x) => ehCorrHist(x))
        .map((x) => ({
          dia: isoDia(x.data),
          tipo: 'corrida',
          km: (x.distancia_m || 0) / 1000,
          min: (x.duracao_s || 0) / 60,
          fc: x.fc_media || null,
          zona: seZonaCorrida(l.zs, x.fc_media),
          esforco: x.rpe,
          ef:
            x.fc_media && x.distancia_m >= 2000 && x.duracao_s > 0
              ? (x.distancia_m / x.duracao_s / x.fc_media) * 1000
              : null,
        })),
      ...(seP[l.m.user_id] || []).map((x) => {
        const min = (Date.parse(x.finalizado_em) - Date.parse(x.iniciado_em)) / 6e4;
        return {
          dia: isoDia(x.iniciado_em),
          tipo: 'forca',
          titulo: x.treino_titulo || 'Treino de força',
          min: min > 0 && min < 240 ? min : null,
          esforco: x.esforco,
          carga: (rgP[x.id] || []).reduce((s, r) => s + seVolumeCarga(r, Dd.series[r.treino_item_id]), 0),
        };
      }),
    ],
  });
  const todas = comFase.map(dadosDe);
  const sel = SE_EST.aluna && todas.find((a) => a.id === SE_EST.aluna);
  if (SE_EST.aluna && !sel) SE_EST.aluna = '';
  const dados = sel ? [sel] : todas;
  const faseDe = (a, d) => {
    const f = cicloFaseDia(a.c, d);
    return f && !f.previsto ? { fase: f.fase, dia: f.dia } : null;
  };
  const A = saudeEquipeAgrega(dados, faseDe, hoje, per);
  const M = A.menstruacao,
    O = A.outros;
  const nomeCurto = (m) => esc(m.apelido || String(m.nome || '').split(' ')[0] || 'Aluna');
  const pct = (v) => (v == null ? '–' : Math.round(v * 100) + '%');
  const um = (v) => (v == null ? '–' : f1(v));
  const kg = (v) => (v == null ? '–' : Math.round(v).toLocaleString('pt-BR'));
  const rel = (a, b) => (a == null || b == null || !b ? null : a / b);
  const nomeF = { menstrual: 'Menstrual', folicular: 'Folicular', ovulatoria: 'Ovulação', lutea: 'Lútea' };
  const corM = FASES_CICLO.menstrual[1];
  // indicadores com anel: na menstruação vs. outros dias
  const kpi = (titulo, valor, unid, frac, anelTxt, outros, cor = corM) =>
    `<div class="se-kpi">${seAnel(frac, cor, anelTxt)}<div class="se-kpi-t"><span>${titulo}</span><b>${valor}<small>${unid}</small></b><em>${outros}</em></div></div>`;
  const vsTxt = (r) => (r == null ? '–' : Math.round(r * 100) + '%');
  const kpis = [
    kpi('Dias com treino', pct(M.pctTreino), '', M.pctTreino, pct(M.pctTreino), `outros dias ${pct(O.pctTreino)}`),
    kpi(
      'Volume de corrida',
      M.kmDia == null ? '–' : f1(M.kmDia),
      ' km/dia',
      rel(M.kmDia, O.kmDia),
      vsTxt(rel(M.kmDia, O.kmDia)),
      `outros dias ${O.kmDia == null ? '–' : f1(O.kmDia)} km/dia`,
    ),
    kpi(
      'Carga na força',
      kg(M.cargaDia),
      ' kg/dia',
      rel(M.cargaDia, O.cargaDia),
      vsTxt(rel(M.cargaDia, O.cargaDia)),
      `outros dias ${kg(O.cargaDia)} kg/dia`,
    ),
    kpi(
      'PSE média',
      um(M.esforco),
      ' de 10',
      M.esforco == null ? null : M.esforco / 10,
      um(M.esforco),
      `outros dias ${um(O.esforco)}`,
    ),
  ].join('');
  const mini = [
    ['Energia de manhã', um(M.energia), um(O.energia), 'de 1 a 5'],
    ['Sono', um(M.sono), um(O.sono), 'de 1 a 5'],
    ['Carga interna', kg(M.cargaIntDia), kg(O.cargaIntDia), 'PSE × min por dia'],
    ['PSE informada', pct(M.pctPse), pct(O.pctPse), 'dos treinos'],
  ]
    .map(
      ([l, a, b, u]) => `<div class="se-mini"><span>${l}</span><b>${a}</b><small>outros dias ${b} · ${u}</small></div>`,
    )
    .join('');
  // intensidade da corrida por fase (zona pela FC média)
  const zonaBar = (r) => {
    const tot = r.zonas.reduce((s, v) => s + v, 0);
    if (!tot) return `<i class="se-zb vazia"></i>`;
    return `<i class="se-zb">${r.zonas
      .map((v, k) =>
        v
          ? `<em style="width:${((v / tot) * 100).toFixed(1)}%;background:${SE_ZCOR[k]}" title="Z${k + 1}: ${v} corrida${v > 1 ? 's' : ''}">${v / tot >= 0.12 ? 'Z' + (k + 1) : ''}</em>`
          : '',
      )
      .join('')}</i>`;
  };
  const zonasHTML = CT_FASES.map((f) => {
    const r = A.porFase[f];
    return `<div class="se-zl"><span style="--cf:${FASES_CICLO[f][1]}"><b>${nomeF[f]}</b><small>${r.corridas} corrida${r.corridas === 1 ? '' : 's'}${r.semZona ? ` · ${r.semZona} sem FC` : ''}</small></span>${zonaBar(r)}</div>`;
  }).join('');
  const nZEst = (sel ? linhas.filter((l) => l.m.user_id === sel.id) : linhas.filter((l) => comFase.includes(l))).filter(
    (l) => l.zonaFonte === 'estimada',
  ).length;
  // força por fase
  const fMax = Math.max(1, ...CT_FASES.map((f) => A.porFase[f].cargaDia || 0));
  const forcaHTML = CT_FASES.map((f) => {
    const r = A.porFase[f];
    return `<div class="se-fl"><span style="--cf:${FASES_CICLO[f][1]}"><b>${nomeF[f]}</b><small>${r.forcas} treino${r.forcas === 1 ? '' : 's'}</small></span><i><em style="width:${(((r.cargaDia || 0) / fMax) * 100).toFixed(1)}%;background:${FASES_CICLO[f][1]}"></em></i><strong>${kg(r.cargaDia)}<small> kg/dia</small></strong></div>`;
  }).join('');
  // tabela por fase
  const metr = [
    ['pctTreino', 'Dias com treino', '% dos dias', pct],
    ['kmDia', 'Corrida', 'km por dia', um],
    ['cargaDia', 'Força', 'kg por dia', kg],
    ['esforco', 'PSE média', 'de 0 a 10', um],
    ['cargaIntDia', 'Carga interna', 'PSE × min por dia', kg],
    ['energia', 'Energia de manhã', 'de 1 a 5', um],
    ['sono', 'Sono', 'de 1 a 5', um],
    ['dor', 'Sem dor muscular', '5 = nenhuma', um],
    [
      'efic',
      'Eficiência na corrida',
      'pace pela FC',
      (v) => (v == null ? '–' : (v >= 0 ? '+' : '') + Math.round(v * 100) + '%'),
    ],
    ['pctPse', 'PSE informada', '% dos treinos', pct],
  ];
  const tab = `<div class="ct-tab"><div class="ct-l ct-h"><span></span>${CT_FASES.map((f) => `<em style="--cf:${FASES_CICLO[f][1]}">${nomeF[f]}</em>`).join('')}</div>
    ${metr.map(([k, l, u, fmt]) => `<div class="ct-l"><span><b>${l}</b><small>${u}</small></span>${CT_FASES.map((f) => `<em>${fmt(A.porFase[f][k])}</em>`).join('')}</div>`).join('')}
    <div class="ct-l"><span><b>Dias observados</b><small>${sel ? 'dela' : 'soma das alunas'}</small></span>${CT_FASES.map((f) => `<em>${A.porFase[f].dias}</em>`).join('')}</div></div>`;
  // diário dos dias de menstruação
  const nInf = '<span class="se-ni">não informou</span>';
  const trLinha = (x) =>
    x.tipo === 'corrida'
      ? `<div class="se-at"><i class="se-at-i corr"></i><div><b>Corrida ${f1(x.km)} km</b><small>${x.min ? Math.round(x.min) + ' min · ' : ''}${x.zona != null ? `<span class="se-z" style="--zc:${SE_ZCOR[x.zona]}">Z${x.zona + 1}</span> ${SE_ZNOME[x.zona].toLowerCase()} (FC média ${Math.round(x.fc)})` : 'sem FC registrada'}</small></div><span class="se-pse">${x.esforco > 0 ? `PSE <b>${x.esforco}</b>` : nInf}</span></div>`
      : `<div class="se-at"><i class="se-at-i forca"></i><div><b>${esc(x.titulo)}</b><small>${x.carga > 0 ? kg(x.carga) + ' kg levantados' : 'sem carga registrada'}${x.min ? ' · ' + Math.round(x.min) + ' min' : ''}</small></div><span class="se-pse">${x.esforco > 0 ? `PSE <b>${x.esforco}</b>` : nInf}</span></div>`;
  const prTxt = (p) =>
    p ? `Check-in: energia ${p.energia || '–'}, sono ${p.sono || '–'}, dor ${p.dor || '–'}` : 'Sem check-in';
  let diarioHTML;
  if (sel) {
    const dd = seDiario(sel, faseDe, desde, hoje);
    const dia1 = (d) =>
      `<div class="se-dia"><div class="se-dia-h"><b>${fmtDiaSem(d.dia)}</b><span>dia ${d.diaCiclo || '–'} do ciclo</span></div><p class="tiny dim">${prTxt(d.pr)}${d.sintomas.length ? ' · ' + d.sintomas.map((k) => esc(nomeSint(k))).join(', ') : ''}</p>${d.tr.length ? d.tr.map(trLinha).join('') : '<p class="small muted">Sem treino neste dia.</p>'}</div>`;
    diarioHTML = dd.length
      ? dd.slice(0, 8).map(dia1).join('') +
        (dd.length > 8
          ? `<details class="se-mais"><summary>Ver mais ${dd.length - 8}</summary>${dd.slice(8).map(dia1).join('')}</details>`
          : '')
      : '<p class="small muted">Nenhum dia de menstruação no período.</p>';
  } else {
    const ev = [];
    dados.forEach((a) => seDiario(a, faseDe, desde, hoje).forEach((d) => d.tr.forEach((x) => ev.push({ a, d, x }))));
    ev.sort((p, q) => (p.d.dia < q.d.dia ? 1 : p.d.dia > q.d.dia ? -1 : 0));
    const item = (e) =>
      `<div class="se-dia"><div class="se-dia-h"><b>${nomeCurto(e.a.m)}</b><span>${fmtDiaSem(e.d.dia)} · dia ${e.d.diaCiclo || '–'}</span></div>${trLinha(e.x)}</div>`;
    diarioHTML = ev.length
      ? ev.slice(0, 12).map(item).join('') +
        (ev.length > 12
          ? `<details class="se-mais"><summary>Ver mais ${ev.length - 12}</summary>${ev.slice(12).map(item).join('')}</details>`
          : '')
      : '<p class="small muted">Nenhum treino em dia de menstruação no período.</p>';
  }
  const ordemFase = { menstrual: 0, lutea: 1, ovulatoria: 2, folicular: 3 };
  const hojeL = comFase
    .slice()
    .sort((a, b) => ordemFase[a.info.fase] - ordemFase[b.info.fase] || a.info.dia - b.info.dia)
    .map((l) => {
      const f = FASES_CICLO[l.info.fase];
      const sub = l.info.atraso
        ? `previsão passou há ${l.info.atraso} dia${l.info.atraso > 1 ? 's' : ''}`
        : `dia ${l.info.dia} de ${l.info.ciclo} · próxima ~${fmtCurto(l.info.prox + 'T12:00:00')}`;
      return `<button type="button" class="list-item se-pick${SE_EST.aluna === l.m.user_id ? ' on' : ''}" data-aluna="${l.m.user_id}">${avAluno(l.m)}<div class="grow" style="min-width:0;text-align:left"><b class="ellip" style="display:block">${esc(l.m.nome || 'Aluna')}</b><div class="small muted">${sub}</div></div><span class="se-fase" style="--cf:${f[1]}">${esc(nomeF[l.info.fase])}</span></button>`;
    })
    .join('');
  const alertas = linhas.filter((l) => l.alerta);
  const semCiclo = linhas.filter((l) => !l.c || !l.c.ativo);
  const semFase = linhas.filter((l) => l.info && l.info.semFase);
  const prox7 = comFase.filter((l) => l.info.fase !== 'menstrual' && l.info.prox <= seSoma(hoje, 7)).length;
  const menstHoje = comFase.filter((l) => l.info.fase === 'menstrual').length;
  const sintTop = A.sintomas.filter((s) => !CIC_CUID.some((y) => y[0] === s.k)).slice(0, 6);
  const mx = sintTop.length ? sintTop[0].n : 1;
  const selL = sel && comFase.find((l) => l.m.user_id === sel.id);
  const card = (titulo, corpo, extra = '') =>
    `<section class="card se-card ${extra}"><h2 class="se-h">${titulo}</h2>${corpo}</section>`;
  $app.innerHTML = `<div class="se-dash"><a class="back" href="#/mais">${I.back} Mais</a><p class="eyebrow">Equipe</p><h1 class="h1">Saúde da Atleta</h1>
    <p class="small muted" style="margin-top:4px">Como suas alunas treinam na menstruação e em cada fase do ciclo. Usa o que elas registram no app e fica mais preciso a cada ciclo.</p>
    <div class="se-filtros">
      <div class="se-seg" role="group" aria-label="Período">${SE_PER.map((p) => `<button type="button" data-per="${p}" class="${p === per ? 'on' : ''}" aria-pressed="${p === per}">${p} dias</button>`).join('')}</div>
      <select id="se-aluna" class="se-sel" aria-label="Aluna"><option value="">Equipe toda (${comFase.length})</option>${comFase.map((l) => `<option value="${l.m.user_id}" ${SE_EST.aluna === l.m.user_id ? 'selected' : ''}>${esc(l.m.nome || 'Aluna')}</option>`).join('')}</select>
    </div>
    ${
      selL
        ? `<div class="se-quem">${avAluno(selL.m)}<div class="grow" style="min-width:0"><b class="ellip" style="display:block">${esc(selL.m.nome || 'Aluna')}</b><span class="small muted">${esc(FASES_CICLO[selL.info.fase][0])}, dia ${selL.info.dia} de ${selL.info.ciclo}</span></div><a class="btn sm ghost" href="#/aluno/${selL.m.user_id}/energia">Abrir ficha</a></div>`
        : `<div class="se-res">
      <div><b>${comFase.length}<small>/${Dd.alunas.length}</small></b><span>acompanham o ciclo</span></div>
      <div><b style="color:${corM}">${menstHoje}</b><span>menstruadas hoje</span></div>
      <div><b>${prox7}</b><span>menstruam nos próximos 7 dias</span></div>
      <div class="${alertas.length ? 'warn' : ''}"><b>${alertas.length}</b><span>com alerta</span></div>
    </div>`
    }
    <div class="se-grid">
      <div class="se-col">
        ${card(
          'Na menstruação',
          `<p class="se-sub">${M.dias} dia${M.dias === 1 ? '' : 's'} de menstruação no período. O anel compara com os outros dias do ciclo (100% = igual).</p><div class="se-kpis">${kpis}</div><div class="se-minis">${mini}</div>`,
          'se-hero',
        )}
        ${card(
          'Ao longo do ciclo',
          `<p class="se-sub">Barras: quilômetros corridos por dia, na cor da fase (escala à esquerda). Linha: PSE média. Do dia 1 da menstruação ao fim do ciclo.</p>${seGraficoCiclo(A.ciclo)}<div class="se-leg">${CT_FASES.map((f) => `<span><i style="background:${FASES_CICLO[f][1]}"></i>${nomeF[f]}</span>`).join('')}<span><i class="ln"></i>PSE (escala à direita)</span></div>`,
        )}
        ${card(
          'Intensidade da corrida',
          `<p class="se-sub">Zona de cada corrida pela FC média, em cada fase.</p>${zonasHTML}<div class="se-leg">${SE_ZCOR.map((c, k) => `<span><i style="background:${c}"></i>Z${k + 1}</span>`).join('')}</div>${nZEst ? `<p class="tiny dim" style="margin-top:8px">${sel ? 'Ela ainda não tem' : nZEst + (nZEst > 1 ? ' alunas ainda não têm' : ' aluna ainda não tem')} zonas no perfil: a zona foi estimada pela FC máxima da idade (Tanaka, 2001) ou a maior já registrada. Com o teste de zonas, fica exata.</p>` : ''}`,
        )}
        ${card('Treino de força', `<p class="se-sub">Volume de carga por dia em cada fase (carga × repetições × séries).</p>${forcaHTML}`)}
        ${card(
          sel ? 'Dias de menstruação' : 'Treinos na menstruação',
          `<p class="se-sub">${sel ? 'Cada dia de menstruação no período, com o check-in e o que ela fez.' : 'Cada treino feito em dia de menstruação, do mais recente.'} Quando a aluna não marca a PSE, aparece “não informou”.</p><div class="se-diario">${diarioHTML}</div>`,
        )}
      </div>
      <div class="se-col">
        ${card(
          'Por fase do ciclo',
          `<p class="se-sub">Médias ${sel ? 'dela' : 'da equipe'} em cada fase. Um traço aparece quando ainda há menos de ${SE_MIN} registros.</p>${tab}<p class="tiny dim" style="margin-top:10px">Na média, o ciclo muda pouco o desempenho, e cada mulher responde de um jeito (McNulty et al., 2020). Use a equipe como panorama e a página de cada aluna para decidir o treino dela.</p>`,
        )}
        ${
          sintTop.length
            ? card(
                'Sintomas mais registrados',
                `${sintTop.map((s) => `<div class="se-sint"><span class="small"><b>${esc(nomeSint(s.k))}</b></span><i><em style="width:${Math.round((s.n / mx) * 100)}%"></em></i><span class="tiny dim">${s.n} ${s.n > 1 ? 'dias' : 'dia'}</span></div>`).join('')}<p class="tiny dim" style="margin-top:8px">Dos ${A.diasCiclo} dias registrados no período. O sintoma costuma pesar mais na rotina de treino do que a fase em si (Bruinvels et al., 2021).</p>`,
              )
            : ''
        }
        ${
          alertas.length && !sel
            ? card(
                `Alertas <span class="tag warn">${alertas.length}</span>`,
                `<div class="stack">${alertas.map((l) => `<a class="list-item" href="#/aluno/${l.m.user_id}/energia" style="color:inherit">${avAluno(l.m)}<div class="grow" style="min-width:0"><b class="ellip" style="display:block">${esc(l.m.nome || 'Aluna')}</b><div class="small muted">${esc(l.alerta)}</div></div>${I.chev}</a>`).join('')}</div><p class="tiny dim" style="margin-top:8px">Ciclo ausente, muito longo ou muito curto pode indicar baixa disponibilidade energética (IOC, 2023). Converse com ela e, se continuar, encaminhe para médico e nutricionista.</p>`,
              )
            : ''
        }
        ${card('Fase de cada aluna hoje', hojeL ? `<p class="se-sub">Toque numa aluna para ver o painel dela.</p><div class="stack">${hojeL}</div>` : '<p class="small muted">Nenhuma aluna com o ciclo registrado ainda.</p>')}
        ${semFase.length && !sel ? card('Sem fase para acompanhar', `<p class="small muted">${semFase.map((l) => nomeCurto(l.m)).join(', ')}: anticoncepcional sem menstruação ou não menstrua. Para elas, o ajuste do treino segue o check-in e os sintomas.</p>`) : ''}
        ${semCiclo.length && !sel ? card(`Ainda não registram o ciclo <span class="tag">${semCiclo.length}</span>`, `<p class="small muted">${semCiclo.map((l) => nomeCurto(l.m)).join(', ')}. Elas ativam em Ficha de saúde, no app de aluno. Com o ciclo registrado, o painel passa a contar os treinos delas também.</p>`) : ''}
      </div>
    </div>
    <p class="tiny dim" style="margin:18px 0 8px">Últimos ${per} dias. Fases estimadas pela data da menstruação e pela duração média dos ciclos de cada aluna; dias só previstos ficam de fora. Volume e carga são divididos pelos dias de cada fase, para comparar fases de tamanhos diferentes.</p></div>`;
  $app.querySelectorAll('[data-per]').forEach((b) =>
    b.addEventListener('click', () => {
      SE_EST.per = +b.dataset.per;
      seRender();
    }),
  );
  const s = $app.querySelector('#se-aluna');
  if (s)
    s.addEventListener('change', () => {
      SE_EST.aluna = s.value;
      seRender();
    });
  $app.querySelectorAll('.se-pick').forEach((b) =>
    b.addEventListener('click', () => {
      SE_EST.aluna = SE_EST.aluna === b.dataset.aluna ? '' : b.dataset.aluna;
      seRender();
      scrollTo({ top: 0, behavior: semMov() ? 'auto' : 'smooth' });
    }),
  );
}
