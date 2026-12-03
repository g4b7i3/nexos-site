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
 * alunas: [{ id, primeiro, pr:[{dia,energia,sono,dor}], tr:[{dia,esforco,ef}], dias:[{dia,menstruada,sintomas}] }]
 *   tr = corridas e treinos de força do dia (ef = velocidade/FC da corrida, opcional)
 * faseDe(aluna, dia) -> 'menstrual' | 'folicular' | 'ovulatoria' | 'lutea' | null (sem fase ou só previsão)
 */
function saudeEquipeAgrega(alunas, faseDe, hoje, janela = SE_JANELA) {
  const fases = ['menstrual', 'folicular', 'ovulatoria', 'lutea'];
  const F = Object.fromEntries(
    fases.map((f) => [f, { dias: 0, diasTreino: 0, energia: [], sono: [], dor: [], esforco: [], efic: [] }]),
  );
  const sint = {};
  let diasCiclo = 0;
  const ini0 = seSoma(hoje, -janela + 1);
  (alunas || []).forEach((a) => {
    if (!a || !a.primeiro) return;
    const comTreino = new Set((a.tr || []).map((x) => x.dia));
    // dias contados: da primeira menstruação registrada (ou do começo da janela) até hoje
    for (let d = a.primeiro > ini0 ? a.primeiro : ini0; d <= hoje; d = seSoma(d, 1)) {
      const f = faseDe(a, d);
      if (!f || !F[f]) continue;
      F[f].dias++;
      if (comTreino.has(d)) F[f].diasTreino++;
    }
    (a.pr || []).forEach((p) => {
      const f = faseDe(a, p.dia);
      if (!f || !F[f]) return;
      if (p.energia) F[f].energia.push(+p.energia);
      if (p.sono) F[f].sono.push(+p.sono);
      if (p.dor) F[f].dor.push(+p.dor);
    });
    // eficiência relativa à mediana da própria aluna (cada uma tem o seu nível)
    const efs = (a.tr || [])
      .map((x) => x.ef)
      .filter((v) => v > 0)
      .sort((x, y) => x - y);
    const med = efs.length >= SE_MIN ? efs[Math.floor(efs.length / 2)] : null;
    (a.tr || []).forEach((x) => {
      const f = faseDe(a, x.dia);
      if (!f || !F[f]) return;
      if (x.esforco != null && x.esforco > 0) F[f].esforco.push(+x.esforco);
      if (med && x.ef > 0) F[f].efic.push(x.ef / med - 1);
    });
    (a.dias || []).forEach((x) => {
      diasCiclo++;
      (x.sintomas || []).forEach((k) => (sint[k] = (sint[k] || 0) + 1));
    });
  });
  const media = (v) => (v.length >= SE_MIN ? v.reduce((s, x) => s + x, 0) / v.length : null);
  const resumo = (lista) => {
    const g = { dias: 0, diasTreino: 0, energia: [], sono: [], dor: [], esforco: [], efic: [] };
    lista.forEach((f) => {
      g.dias += F[f].dias;
      g.diasTreino += F[f].diasTreino;
      ['energia', 'sono', 'dor', 'esforco', 'efic'].forEach((k) => g[k].push(...F[f][k]));
    });
    return {
      dias: g.dias,
      pctTreino: g.dias ? g.diasTreino / g.dias : null,
      energia: media(g.energia),
      sono: media(g.sono),
      dor: media(g.dor),
      esforco: media(g.esforco),
      efic: media(g.efic),
      n: { energia: g.energia.length, esforco: g.esforco.length, efic: g.efic.length },
    };
  };
  const porFase = Object.fromEntries(fases.map((f) => [f, resumo([f])]));
  return {
    porFase,
    menstruacao: porFase.menstrual,
    outros: resumo(fases.slice(1)),
    sintomas: Object.entries(sint)
      .map(([k, n]) => ({ k, n, pct: diasCiclo ? n / diasCiclo : 0 }))
      .sort((x, y) => y.n - x.n),
    diasCiclo,
  };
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

async function viewSaudeEquipe() {
  loading();
  const hoje = hojeISO(),
    desde = seSoma(hoje, -SE_JANELA + 1);
  const membros = await sb
    .from('nx_membros')
    .select(
      'user_id,nome,apelido,foto_url,ativo,aprovacao,treinador_id,treinador_forca_id,treinador_corrida_id,sexo,fase_vida',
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
  const [ciclos, inis, dias, pronts, corrs, sess] = ids.length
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
            .select('aluno_id,data,tipo,distancia_m,duracao_s,fc_media,rpe')
            .in('aluno_id', ids)
            .gte('data', desde + 'T00:00:00'),
        ),
        seTodos(() =>
          sb
            .from('nx_sessoes')
            .select('aluno_id,iniciado_em,esforco')
            .in('aluno_id', ids)
            .gte('iniciado_em', desde + 'T00:00:00'),
        ),
      ])
    : await Promise.all([vazio, vazio, vazio, vazio, vazio, vazio]);
  const por = (lista, k = 'aluno_id') => {
    const o = {};
    lista.forEach((x) => (o[x[k]] = o[x[k]] || []).push(x));
    return o;
  };
  const cicP = Object.fromEntries(ciclos.map((c) => [c.aluno_id, c])),
    iniP = por(inis),
    diaP = por(dias),
    prP = por(pronts),
    coP = por(corrs),
    seP = por(sess);
  const linhas = alunas.map((m) => {
    const c0 = cicP[m.user_id];
    const c = c0 ? { ...c0, inicios: (iniP[m.user_id] || []).map((x) => x.data) } : null;
    const info = c ? cicloInfo(c) : null;
    return { m, c, info, alerta: saudeEquipeAlerta(c, info, m.fase_vida) };
  });
  const comFase = linhas.filter((l) => l.info && !l.info.semFase && !l.info.semData);
  const dados = comFase.map((l) => ({
    id: l.m.user_id,
    c: l.c,
    primeiro: l.c.inicios.slice().sort()[0],
    pr: prP[l.m.user_id] || [],
    dias: diaP[l.m.user_id] || [],
    tr: [
      ...(coP[l.m.user_id] || [])
        .filter((x) => ehCorrHist(x))
        .map((x) => ({
          dia: isoDia(x.data),
          esforco: x.rpe,
          ef:
            x.fc_media && x.distancia_m >= 2000 && x.duracao_s > 0
              ? (x.distancia_m / x.duracao_s / x.fc_media) * 1000
              : null,
        })),
      ...(seP[l.m.user_id] || []).map((x) => ({ dia: isoDia(x.iniciado_em), esforco: x.esforco })),
    ],
  }));
  const faseDe = (a, d) => {
    const f = cicloFaseDia(a.c, d);
    return f && !f.previsto ? f.fase : null;
  };
  const A = saudeEquipeAgrega(dados, faseDe, hoje);
  const nomeCurto = (m) => esc(m.apelido || String(m.nome || '').split(' ')[0] || 'Aluna');
  const pct = (v) => (v == null ? '–' : Math.round(v * 100) + '%');
  const um = (v) => (v == null ? '–' : f1(v));
  const delta = (a, b, maior, fmt, lim) => {
    if (a == null || b == null) return '<small class="se-d">ainda juntando dados</small>';
    const d = a - b;
    if (Math.abs(d) < lim) return '<small class="se-d">igual aos outros dias</small>';
    const bom = maior ? d > 0 : d < 0;
    return `<small class="se-d ${bom ? 'bom' : 'ruim'}">${d > 0 ? '+' : '−'}${fmt(Math.abs(d))} vs. outros dias</small>`;
  };
  const M = A.menstruacao,
    O = A.outros;
  const tiles = [
    [
      'Dias com treino',
      pct(M.pctTreino),
      delta(M.pctTreino, O.pctTreino, true, (v) => Math.round(v * 100) + ' p.p.', 0.05),
    ],
    ['Esforço dos treinos', um(M.esforco), delta(M.esforco, O.esforco, false, f1, 0.5)],
    ['Energia de manhã', um(M.energia), delta(M.energia, O.energia, true, f1, 0.3)],
    ['Sono', um(M.sono), delta(M.sono, O.sono, true, f1, 0.3)],
  ];
  const nomeF = { menstrual: 'Menstrual', folicular: 'Folicular', ovulatoria: 'Ovulação', lutea: 'Lútea' };
  const metr = [
    ['pctTreino', 'Dias com treino', '% dos dias', pct],
    ['esforco', 'Esforço dos treinos', 'de 0 a 10', um],
    ['energia', 'Energia de manhã', 'de 1 a 5', um],
    ['sono', 'Sono', 'de 1 a 5', um],
    ['dor', 'Sem dor muscular', '5 = nenhuma', um],
    [
      'efic',
      'Eficiência na corrida',
      'pace pela FC',
      (v) => (v == null ? '–' : (v >= 0 ? '+' : '') + Math.round(v * 100) + '%'),
    ],
  ];
  const tab = `<div class="ct-tab"><div class="ct-l ct-h"><span></span>${CT_FASES.map((f) => `<em style="--cf:${FASES_CICLO[f][1]}">${nomeF[f]}</em>`).join('')}</div>
    ${metr.map(([k, l, u, fmt]) => `<div class="ct-l"><span><b>${l}</b><small>${u}</small></span>${CT_FASES.map((f) => `<em>${fmt(A.porFase[f][k])}</em>`).join('')}</div>`).join('')}
    <div class="ct-l"><span><b>Dias observados</b><small>soma das alunas</small></span>${CT_FASES.map((f) => `<em>${A.porFase[f].dias}</em>`).join('')}</div></div>`;
  const ordemFase = { menstrual: 0, lutea: 1, ovulatoria: 2, folicular: 3 };
  const hojeL = comFase
    .slice()
    .sort((a, b) => ordemFase[a.info.fase] - ordemFase[b.info.fase] || a.info.dia - b.info.dia)
    .map((l) => {
      const f = FASES_CICLO[l.info.fase];
      const sub = l.info.atraso
        ? `previsão passou há ${l.info.atraso} dia${l.info.atraso > 1 ? 's' : ''}`
        : `dia ${l.info.dia} de ${l.info.ciclo} · próxima ~${fmtCurto(l.info.prox + 'T12:00:00')}`;
      return `<a class="list-item" href="#/aluno/${l.m.user_id}/energia" style="color:inherit">${avAluno(l.m)}<div class="grow" style="min-width:0"><b class="ellip" style="display:block">${esc(l.m.nome || 'Aluna')}</b><div class="small muted">${sub}</div></div><span class="se-fase" style="--cf:${f[1]}">${esc(nomeF[l.info.fase])}</span></a>`;
    })
    .join('');
  const alertas = linhas.filter((l) => l.alerta);
  const semCiclo = linhas.filter((l) => !l.c || !l.c.ativo);
  const semFase = linhas.filter((l) => l.info && l.info.semFase);
  const prox7 = comFase.filter((l) => l.info.fase !== 'menstrual' && l.info.prox <= seSoma(hoje, 7)).length;
  const menstHoje = comFase.filter((l) => l.info.fase === 'menstrual').length;
  const sintTop = A.sintomas.filter((s) => !CIC_CUID.some((y) => y[0] === s.k)).slice(0, 5);
  const mx = sintTop.length ? sintTop[0].n : 1;
  $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a><p class="eyebrow">Equipe</p><h1 class="h1">Saúde da Atleta</h1>
    <p class="small muted" style="margin-top:4px">Ciclo menstrual e desempenho das suas alunas. Usa o que elas já registram no app e fica mais preciso a cada ciclo.</p>
    <div class="se-res">
      <div><b>${comFase.length}<small>/${alunas.length}</small></b><span>acompanham o ciclo</span></div>
      <div><b>${menstHoje}</b><span>menstruadas hoje</span></div>
      <div><b>${prox7}</b><span>menstruam nos próximos 7 dias</span></div>
      <div class="${alertas.length ? 'warn' : ''}"><b>${alertas.length}</b><span>com alerta</span></div>
    </div>
    ${
      alertas.length
        ? `<div class="section"><div class="section-h"><h2 class="h2">Alertas</h2><span class="tag warn">${alertas.length}</span></div><div class="stack">${alertas
            .map(
              (l) =>
                `<a class="list-item" href="#/aluno/${l.m.user_id}/energia" style="color:inherit">${avAluno(l.m)}<div class="grow" style="min-width:0"><b class="ellip" style="display:block">${esc(l.m.nome || 'Aluna')}</b><div class="small muted">${esc(l.alerta)}</div></div>${I.chev}</a>`,
            )
            .join(
              '',
            )}</div><p class="tiny dim" style="margin-top:8px">Ciclo ausente, muito longo ou muito curto pode indicar baixa disponibilidade energética (IOC, 2023). Converse com ela e, se continuar, encaminhe para médico e nutricionista.</p></div>`
        : ''
    }
    <div class="section"><div class="section-h"><h2 class="h2">Na menstruação</h2></div>
      <p class="small muted" style="margin-bottom:10px">Média de todas as alunas nos dias de menstruação, comparada com os outros dias do ciclo.</p>
      <div class="se-tiles">${tiles.map(([l, v, d]) => `<div class="card se-tile"><span class="small muted">${l}</span><b>${v}</b>${d}</div>`).join('')}</div>
    </div>
    <div class="section"><div class="section-h"><h2 class="h2">Por fase do ciclo</h2></div><div class="card">
      <p class="small muted">Médias da equipe em cada fase. Um traço aparece quando ainda há menos de ${SE_MIN} registros.</p>${tab}
      <p class="tiny dim" style="margin-top:10px">Na média, o ciclo muda pouco o desempenho, e cada mulher responde de um jeito (McNulty et al., 2020). Use a equipe como panorama e a página de cada aluna para decidir o treino dela.</p></div></div>
    ${
      sintTop.length
        ? `<div class="section"><div class="section-h"><h2 class="h2">Sintomas mais registrados</h2></div><div class="card">${sintTop
            .map(
              (s) =>
                `<div class="se-sint"><span class="small"><b>${esc(nomeSint(s.k))}</b></span><i><em style="width:${Math.round((s.n / mx) * 100)}%"></em></i><span class="tiny dim">${s.n} ${s.n > 1 ? 'dias' : 'dia'}</span></div>`,
            )
            .join(
              '',
            )}<p class="tiny dim" style="margin-top:8px">Dos ${A.diasCiclo} dias que as alunas registraram nos últimos ${SE_JANELA} dias. O sintoma costuma pesar mais na rotina de treino do que a fase em si (Bruinvels et al., 2021).</p></div></div>`
        : ''
    }
    <div class="section"><div class="section-h"><h2 class="h2">Fase de cada aluna hoje</h2></div>${
      hojeL
        ? `<div class="stack">${hojeL}</div>`
        : '<div class="card"><p class="small muted">Nenhuma aluna com o ciclo registrado ainda.</p></div>'
    }</div>
    ${
      semFase.length
        ? `<div class="section"><div class="section-h"><h2 class="h2">Sem fase para acompanhar</h2></div><div class="card"><p class="small muted">${semFase
            .map((l) => nomeCurto(l.m))
            .join(
              ', ',
            )}: anticoncepcional sem menstruação ou não menstrua. Para elas, o ajuste do treino segue o check-in e os sintomas.</p></div></div>`
        : ''
    }
    ${
      semCiclo.length
        ? `<div class="section"><div class="section-h"><h2 class="h2">Ainda não registram o ciclo</h2><span class="tag">${semCiclo.length}</span></div><div class="card"><p class="small muted">${semCiclo
            .map((l) => nomeCurto(l.m))
            .join(
              ', ',
            )}. Elas ativam em Ficha de saúde, no app de aluno. Com o ciclo registrado, o painel passa a contar os treinos delas também.</p></div></div>`
        : ''
    }
    <p class="tiny dim" style="margin:18px 0 8px">Últimos ${SE_JANELA} dias. Fases estimadas pela data da menstruação e pela duração média dos ciclos de cada aluna; dias só previstos ficam de fora.</p>`;
}
