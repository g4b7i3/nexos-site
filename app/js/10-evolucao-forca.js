/* Nexos App · Evolução: atividades, execução do treino, cargas e periodização da força.
   Parte 10 de 31: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo. */
'use strict';

// exercício com barra livre (supino, agachamento, terra, remada...): a barra da academia pode ser pesada demais
// para quem está começando. Barra fixa (de pendurar) não entra.
const BARRA_AVISO =
  'A barra olímpica pesa cerca de 20 kg sem anilhas. Se a barra disponível for pesada demais para você, use uma barra mais leve ou mais fina. Fazer o movimento bem feito vem antes da carga.';
function ehBarraLivre(ex) {
  const nome = String((ex && ex.nome) || ''),
    eq = String((ex && ex.equipamento) || '');
  if (/fixa/i.test(nome) || /^barra\b/i.test(nome)) return false;
  return /^barra( w)?$/i.test(eq.trim()) || /\bbarra\b/i.test(nome);
}

/* ---------- Evolução > Atividades: feed de tudo o que o aluno fez (relógio, celular e força no app) ---------- */
const ATV_FILTROS = [
  ['todas', 'Todas'],
  ['corrida', 'Corrida'],
  ['forca', 'Força'],
  ['outras', 'Outras'],
];
function atvTitulo(c) {
  if (c.titulo && !/^(running|corrida|run)$/i.test(c.titulo.trim())) return c.titulo;
  const h = atvData(c.data).getHours(),
    temHora = /T\d\d:\d\d/.test(String(c.data)) && !/T00:00:00/.test(String(c.data));
  const per = !temHora
    ? ''
    : h < 5
      ? ' da madrugada'
      : h < 12
        ? ' da manhã'
        : h < 17
          ? ' da tarde'
          : h < 19
            ? ' ao entardecer'
            : ' da noite';
  return nomeAtiv(c) + per;
}
const atvData = (d) => new Date(/^\d{4}-\d\d-\d\d$/.test(String(d)) ? d + 'T12:00:00' : d);
const atvDur = (s) => {
  if (!s) return '–';
  s = Math.round(s);
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    x = s % 60;
  return h ? `${h}h ${String(m).padStart(2, '0')}min` : `${m}min ${String(x).padStart(2, '0')}s`;
};
function atvGrupo(x) {
  if (x.k === 'ses') return 'forca';
  if (x.c.tipo === 'forca') return 'forca';
  return ehCorr(x.c) ? 'corrida' : 'outras';
}
const COMPART_IC =
  '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
function atvCard(x, rotas, staff) {
  if (x.k === 'ses') {
    const s = x.s,
      d = new Date(s.iniciado_em),
      min = minutosSessao(s);
    return `<div class="card atv"><div class="atv-top"><span class="atv-ic fo">${HALTER_S}</span><div class="grow" style="min-width:0"><b class="ellip" style="display:block">${esc(s.treino_titulo || 'Treino de força')}</b><span class="small muted">${d.getDate()} de ${MESES_N[d.getMonth()]} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} · no app</span></div>${staff || !s.finalizado_em ? '' : `<button type="button" class="icon-btn sm" data-card-ses="${s.id}" aria-label="Compartilhar o treino" title="Compartilhar">${COMPART_IC}</button>`}</div>
      <div class="atv-num"><div><small>Tempo</small><b>${min != null ? min + ' min' : '–'}</b></div><div><small>Esforço</small><b>${s.esforco != null ? s.esforco + '/10' : '–'}</b></div><div><small>Carga</small><b>${min != null && s.esforco != null ? cargaSessao(s.esforco, min) + ' UA' : '–'}</b></div></div></div>`;
  }
  const c = x.c,
    d = atvData(c.data),
    R = rotas[c.id];
  const temHora = /T\d\d:\d\d/.test(String(c.data)) && !/T00:00:00/.test(String(c.data));
  const fonte =
    c.fonte === 'garmin'
      ? 'Garmin'
      : c.fonte === 'arquivo'
        ? 'relógio'
        : c.fonte === 'intervals'
          ? 'Intervals'
          : c.fonte === 'celular'
            ? 'GPS do celular'
            : c.fonte === 'relogio'
              ? 'relógio'
              : 'registrada à mão';
  const corr = ehCorr(c),
    dist = comDist(c);
  const nums = dist
    ? [
        ['Distância', fmtKm(c.distancia_m, 2)],
        corr ? ['Ritmo', fmtPace(paceDe(c))] : ['FC média', c.fc_media ? c.fc_media + ' bpm' : '–'],
        ['Tempo', atvDur(c.duracao_s)],
      ]
    : [
        ['Tempo', atvDur(c.duracao_s)],
        ['FC média', c.fc_media ? c.fc_media + ' bpm' : '–'],
        ['Esforço', c.rpe != null ? c.rpe + '/10' : '–'],
      ];
  let mapa = '';
  if (R && R.length > 5) {
    const passo = Math.max(1, Math.ceil(R.length / 300));
    mapa = `<div class="atv-mapa">${rotaSVG(
      R.filter((_, i) => i % passo === 0 || i === R.length - 1),
      150,
    )}</div>`;
  }
  return `<a class="card tap atv" href="#/corrida/${c.id}" style="color:inherit"><div class="atv-top"><span class="atv-ic ${c.tipo === 'forca' ? 'fo' : ''}">${c.tipo === 'forca' ? HALTER_S : corr ? icCorr(S.me) : I.watch}</span><div class="grow" style="min-width:0"><b class="ellip" style="display:block">${staff && !c.visto_treinador ? '<i class="alert-dot" style="display:inline-block;margin-right:6px;vertical-align:middle" title="Nova"></i>' : ''}${esc(atvTitulo(c))}</b><span class="small muted">${d.getDate()} de ${MESES_N[d.getMonth()]}${temHora ? ` · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : ''} · ${fonte}</span></div>${I.chev}</div>
    <div class="atv-num">${nums.map(([l, v]) => `<div><small>${l}</small><b>${v}</b></div>`).join('')}</div>
    ${c.dor || c.plano_id ? `<div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap">${c.plano_id ? '<span class="tag ok">da planilha</span>' : ''}${c.dor ? '<span class="tag warn">dor</span>' : ''}</div>` : ''}${mapa}</a>`;
}
async function histAtividades(head) {
  $app.innerHTML = head + '<div id="atv-feed"></div>';
  await feedAtividades(S.user.id, document.getElementById('atv-feed'), false);
}
/** lista de tudo o que o aluno fez (relógio, celular e força no app), com filtros e mapinha; também na ficha do aluno para o treinador */
async function feedAtividades(alunoId, alvo, staff) {
  const [cor, ses] = await Promise.all([
    sb
      .from('nx_corridas')
      .select('id,data,tipo,distancia_m,duracao_s,fc_media,titulo,fonte,rpe,dor,plano_id,visto_treinador')
      .eq('aluno_id', alunoId)
      .order('data', { ascending: false })
      .limit(1000)
      .then(
        (r) => r.data || [],
        () => [],
      ),
    buscarSessoes(alunoId, 300).catch(() => []),
  ]);
  const todas = [
    ...cor.map((c) => ({ k: 'cor', t: atvData(c.data).getTime(), c })),
    ...ses.map((s) => ({ k: 'ses', t: new Date(s.iniciado_em).getTime(), s })),
  ].sort((a, b) => b.t - a.t);
  const st = { f: 'todas', n: 15 },
    rotas = {};
  const filtradas = () => (st.f === 'todas' ? todas : todas.filter((x) => atvGrupo(x) === st.f));
  alvo.innerHTML = `<div class="chips" id="atv-f" style="margin-top:14px">${ATV_FILTROS.map(([k, l]) => `<button type="button" class="chip ${k === st.f ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div><div id="atv-l" style="margin-top:12px"></div>`;
  const box = document.getElementById('atv-l');
  box.onclick = (e) => {
    const b = e.target.closest('[data-card-ses]');
    if (b) abrirCardForca(b.dataset.cardSes);
  };
  const desenha = async () => {
    const L = filtradas(),
      vis = L.slice(0, st.n);
    const falta = vis.filter((x) => x.k === 'cor' && !(x.c.id in rotas)).map((x) => x.c.id);
    if (falta.length) {
      const { data } = await sb
        .from('nx_corridas')
        .select('id,rota')
        .in('id', falta)
        .then(
          (r) => r,
          () => ({ data: [] }),
        );
      falta.forEach((id) => {
        rotas[id] = null;
      });
      (data || []).forEach((r) => {
        rotas[r.id] = r.rota;
      });
    }
    if (!L.length) {
      box.innerHTML = `<div class="empty"><div class="h3">Nada por aqui ainda</div><p class="small">${st.f === 'todas' ? (staff ? 'Quando o aluno treinar, pelo relógio, pelo celular ou no app, a atividade aparece aqui.' : 'Quando você treinar, pelo relógio, pelo celular ou no app, a atividade aparece aqui.') : 'Nenhuma atividade deste tipo ainda.'}</p></div>`;
      return;
    }
    let html = '',
      mesAtual = '';
    vis.forEach((x) => {
      const d = new Date(x.t),
        chave = d.getFullYear() + '-' + d.getMonth();
      if (chave !== mesAtual) {
        mesAtual = chave;
        const doMes = L.filter((y) => {
          const e = new Date(y.t);
          return e.getFullYear() === d.getFullYear() && e.getMonth() === d.getMonth();
        });
        const km = doMes.filter((y) => y.k === 'cor' && comDist(y.c)).reduce((a, y) => a + y.c.distancia_m, 0);
        html += `<div class="atv-mes"><b>${MESES_N[d.getMonth()].replace(/^./, (m) => m.toUpperCase())} de ${d.getFullYear()}</b><span>${doMes.length} atividade${doMes.length > 1 ? 's' : ''}${km >= 1000 ? ` · ${fmtKm(km, 1)}` : ''}</span></div>`;
      }
      html += atvCard(x, rotas, staff);
    });
    box.innerHTML = `<div class="stack">${html}</div>${L.length > st.n ? `<button class="btn ghost block sm" id="atv-mais" style="margin-top:12px">Ver mais (${L.length - st.n})</button>` : ''}`;
    const m = document.getElementById('atv-mais');
    if (m)
      m.onclick = () => {
        m.disabled = true;
        m.textContent = 'Carregando…';
        st.n += 15;
        desenha();
      };
  };
  document.getElementById('atv-f').onclick = (e) => {
    const b = e.target.closest('[data-f]');
    if (!b || b.dataset.f === st.f) return;
    st.f = b.dataset.f;
    st.n = 15;
    document.querySelectorAll('#atv-f .chip').forEach((x) => x.classList.toggle('on', x === b));
    desenha();
  };
  await desenha();
}
async function alunoHistorico(aba) {
  loading();
  const abasH = [
    ['atividades', 'Atividades'],
    ['previsoes', 'Previsões'],
    ['relatorio', 'Resumo do mês'],
    ['treinos', 'Musculação'],
    ['corrida', 'Corrida'],
    ['cargas', 'Cargas'],
    ['avaliacoes', 'Avaliações'],
    ['fotos', 'Fotos'],
  ]
    .filter(([k]) => (k !== 'treinos' && k !== 'cargas') || faz('musculacao'))
    .filter(([k]) => (k !== 'corrida' && k !== 'previsoes') || faz('corrida'));
  const INFO = {
    previsoes: [I.flag, 'Previsões de desempenho', 'Seus tempos estimados para 5K, 10K, meia e maratona'],
    relatorio: [I.ficha, 'Resumo do mês', 'Seus números do mês e a análise do treinador, em PDF'],
    treinos: [
      I.feed,
      'Treinos de musculação feitos',
      faz('corrida') ? 'Só musculação: histórico e feedbacks. As corridas ficam em Corrida' : 'Histórico e feedbacks',
    ],
    corrida: [icCorr(S.me), 'Corrida', 'Volume, pace e corridas'],
    cargas: [I.hist, 'Cargas', 'Quanto você evoluiu em cada exercício'],
    avaliacoes: [I.check, 'Avaliações', 'Composição corporal e relatórios'],
    fotos: [I.cam, 'Fotos', 'Seu progresso visual'],
    atividades: [I.watch, 'Atividades', 'Tudo o que você fez, com mapa e números'],
  };
  if (!aba || !abasH.some(([k]) => k === aba)) {
    const [ses, cor] = await Promise.all([
      buscarSessoes(S.user.id, 200),
      sb
        .from('nx_corridas')
        .select('data')
        .eq('aluno_id', S.user.id)
        .gte('data', isoDia(Date.now() - 60 * 864e5))
        .then((r) => r.data || [])
        .catch(() => []),
    ]);
    const datas = [...ses.map((x) => x.iniciado_em), ...cor.map((c) => c.data)];
    $app.innerHTML = `<p class="eyebrow">Evolução</p><h1 class="h1">Sua evolução</h1>
      <div class="stack" style="margin-top:16px">${freqSemanaHTML(datas)}${constanciaHTML(datas)}
      <p class="sec-lbl" style="margin-top:8px">Seus momentos</p>
      <div class="sec-grid sec-mom">${[
        ['#/medalhas', TROFEU_IC, 'Medalhas', 'Suas conquistas e cards para o story'],
        ['#/retrospectiva', I.cal, 'Retrospectivas', 'Seu mês e seu ano em tela cheia'],
        ['#/antes-depois', I.hist, 'Antes e depois', 'Primeiro mês contra agora'],
      ]
        .map(
          ([h, ic, t, d]) =>
            `<a class="sec-tile mom" href="${h}"><span class="st-ic">${ic}</span><b>${t}</b><small>${d}</small></a>`,
        )
        .join('')}</div>
      <p class="sec-lbl" style="margin-top:8px">Detalhes</p>
      <div class="sec-grid sec-det">${abasH.map(([k]) => `<a class="sec-tile" href="#/historico/${k}"><span class="st-ic">${INFO[k][0]}</span><b>${INFO[k][1]}</b><small>${INFO[k][2]}</small></a>`).join('')}</div></div>`;
    return;
  }
  const head = `<a class="back" href="#/historico">${I.back} Evolução</a><div class="sec-tit"><span class="st-ic">${INFO[aba][0]}</span><div><p class="eyebrow">Sua evolução</p><h1 class="h2">${INFO[aba][1]}</h1></div></div>`;
  const bindTabs = () => {};
  if (aba === 'atividades') return histAtividades(head);
  if (aba === 'previsoes') {
    $app.innerHTML = head + '<div id="pv-box" style="margin-top:14px"></div><div id="th-box"></div>';
    thMontar(document.getElementById('th-box'), { alunoId: S.user.id, staff: false, orgId: S.org.id }).catch((e) =>
      console.error(e),
    );
    return previsoesCard(document.getElementById('pv-box'), await buscarCorridasPrev(S.user.id), perfilCorrida(S.me), {
      titulo: false,
    });
  }
  if (aba === 'relatorio') {
    $app.innerHTML = head + '<div id="relm"></div>';
    return relatorioMes(S.user.id, document.getElementById('relm'), false, S.me);
  }
  if (aba === 'cargas') {
    const grupos = agruparCargas(await buscarRegistros(S.user.id));
    $app.innerHTML = head + `<div id="cargas">${cargasHTML(grupos, false)}</div>`;
    bindTabs();
    bindCargas(document.getElementById('cargas'), grupos);
    return;
  }
  if (aba === 'corrida') {
    $app.innerHTML = head + '<div id="corr"></div>';
    bindTabs();
    if (/\/(garmin-ok|garmin-erro|ok|erro)$/.test(location.hash)) {
      trocarRota(location.pathname + '#/conexoes/' + location.hash.split('/').pop());
      return;
    }
    if (/\/garmin-(ok|erro)$/.test(location.hash)) {
      const ok = location.hash.endsWith('-ok');
      toast(
        ok
          ? 'Garmin conectado! Suas próximas corridas chegam sozinhas.'
          : 'Não foi possível conectar o Garmin. Tente de novo.',
        !ok,
      );
      history.replaceState(null, '', location.pathname + '#/historico/corrida');
    } else if (/\/(ok|erro)$/.test(location.hash)) {
      toast(
        location.hash.endsWith('/ok')
          ? 'Intervals.icu conectado! Buscando suas corridas…'
          : 'Não foi possível conectar o Intervals.icu.',
        !location.hash.endsWith('/ok'),
      );
      history.replaceState(null, '', location.pathname + '#/historico/corrida');
      S.cache.semCorr = { off: 0, sub: 'corridas', aluno: S.user.id };
    }
    await viewCorridaPainel(S.user.id, document.getElementById('corr'), false, S.me, [
      'evolucao',
      'corridas',
      'ritmos',
    ]);
    return;
  }
  if (aba === 'fotos') {
    $app.innerHTML = head + '<div id="fotos"></div>';
    bindTabs();
    await viewFotos(S.user.id, document.getElementById('fotos'), false);
    return;
  }
  if (aba === 'avaliacoes') {
    const [avs, temCk] = await Promise.all([
      buscarAvaliacoes(S.user.id),
      sb
        .from('nx_checkups')
        .select('id', { count: 'exact', head: true })
        .eq('aluno_id', S.user.id)
        .then(
          (r) => (r.count || 0) > 0,
          () => false,
        ),
    ]);
    $app.innerHTML =
      head +
      (temCk
        ? `<a class="list-item" href="#/checkup" style="color:inherit;margin:14px 0 4px"><span class="ativ-ic">${I.check}</span><div class="grow"><b>Check-up do Corredor</b><div class="small muted">Seus testes de entrada e saída</div></div>${I.chev}</a>`
        : '') +
      `<div class="card med-cta"><div class="grow"><b>Medidas em casa</b><p class="small muted">Com fita métrica e balança, uma vez por mês. O app estima a sua composição corporal no formato de uma bioimpedância.</p></div><button class="btn sm" id="med-reg">Registrar medidas</button></div>` +
      avaliacoesHTML(avs, S.user.id, false);
    bindTabs();
    document.getElementById('med-reg').onclick = () =>
      registrarMedidas((id) => {
        location.hash = '#/relatorio/' + id;
      });
    return;
  }
  const sessoes = await buscarSessoes(S.user.id, 120);
  const total = sessoes.length;
  const mes = sessoes.filter((s) => diasDesde(s.iniciado_em) < 30).length;
  const media = total
    ? (sessoes.slice(0, 10).reduce((a, s) => a + (s.esforco ?? 0), 0) / Math.min(10, total))
        .toFixed(1)
        .replace('.', ',')
    : '–';
  const sem = Array(12).fill(0);
  sessoes.forEach((s) => {
    const w = Math.floor(diasDesde(s.iniciado_em) / 7);
    if (w < 12) sem[11 - w]++;
  });
  const max = Math.max(3, ...sem);
  const bars = sem
    .map(
      (v, i) =>
        `<div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:4px;height:90px"><div title="${v} treinos" style="height:${(v / max) * 100}%;min-height:${v ? 6 : 2}px;border-radius:6px;background:${i === 11 ? 'linear-gradient(180deg,var(--acc),var(--acc2))' : 'var(--s3)'}"></div></div>`,
    )
    .join('');
  $app.innerHTML =
    head +
    `
    <div class="stats" style="margin-top:0"><div class="stat"><b>${total}</b><span>treinos no total</span></div><div class="stat"><b>${mes}</b><span>nos últimos 30 dias</span></div><div class="stat"><b>${media}</b><span>esforço médio recente</span></div></div>
    <div class="card"><div class="row between"><span class="small muted">Treinos por semana</span><span class="tiny dim">últimas 12 semanas</span></div><div style="display:flex;gap:6px;margin-top:14px">${bars}</div></div>
    <div class="section"><div class="section-h"><h2 class="h2">Sessões</h2>${slashes}</div>
    ${sessoes.length ? sessoes.map((s) => sessaoCard(s)).join('') : '<div class="empty"><div class="h3">Nenhum treino registrado ainda</div><p class="small">Quando você finalizar um treino, ele aparece aqui.</p></div>'}</div>`;
  bindTabs();
}

/* ---------- execução do treino ---------- */
let restT = null;
function stopRest() {
  clearInterval(restT);
  restT = null;
  const r = document.getElementById('rest');
  if (r) r.hidden = true;
}
function startRest(seg, rotulo) {
  stopRest();
  const r = document.getElementById('rest');
  let left = seg;
  const C = 2 * Math.PI * 100;
  r.innerHTML = `<p class="eyebrow">${rotulo || 'Descanso'}</p><div class="ring"><svg viewBox="0 0 220 220"><defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stop-color="#2f6bff"/><stop offset="1" stop-color="#46d6ff"/></linearGradient></defs><circle class="bgc" cx="110" cy="110" r="100"/><circle class="fgc" id="rest-c" cx="110" cy="110" r="100" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg><div class="t mono" id="rest-t">${left}</div></div><div class="row" style="gap:10px"><button class="btn ghost sm" id="rest-mais">+15 s</button><button class="btn sm" id="rest-pular">Pular</button></div>`;
  r.hidden = false;
  let total = seg;
  const tick = () => {
    document.getElementById('rest-t').textContent = left;
    document.getElementById('rest-c').style.strokeDashoffset = String(C * (1 - left / total));
    if (left <= 0) {
      stopRest();
      try {
        navigator.vibrate && navigator.vibrate([180, 80, 180]);
      } catch {}
      toast(rotulo ? 'Tempo concluído!' : 'Descanso concluído. Próxima série!');
    }
    left--;
  };
  document.getElementById('rest-mais').onclick = () => {
    left += 15;
    total += 15;
  };
  document.getElementById('rest-pular').onclick = stopRest;
  tick();
  restT = setInterval(tick, 1000);
}

/* ---------- cargas: histórico e sugestão ---------- */
const numCarga = (v) => {
  const m = String(v ?? '')
    .replace(',', '.')
    .match(/\d+(\.\d+)?/);
  return m ? +m[0] : null;
};
const fmtKg = (n) => (n == null ? '–' : (Math.round(n * 10) / 10).toString().replace('.', ',') + ' kg');
function passoCarga(kg) {
  return kg < 10 ? 1 : kg < 40 ? 2 : 2.5;
}
function arred(kg, passo) {
  return Math.round(kg / passo) * passo;
}
/* ---------- carga sem saber o RM do aluno ----------
   Teste de 1RM não é indicado para iniciante. O app estima o RM com uma série de 6 a 10 repetições perto da falha:
   repetições até a falha = feitas + as que ainda sobravam (RIR), e RM = carga × (1 + repetições até a falha / 30)
   (Epley). A estimativa é boa até umas 10 a 12 repetições até a falha. Depois, a carga de cada treino sai da fase da
   semana e se reajusta pelo desempenho do último treino (autorregulação: Larsen et al. 2021; Hickmott et al. 2022).
   Terminar a série com 1 a 3 repetições sobrando dá praticamente o mesmo ganho que ir à falha, com menos cansaço
   (Refalo et al. 2023 e 2024; Robinson et al. 2024). Iniciante erra mais a conta de quantas sobravam, e erra menos
   quanto mais perto da falha (Halperin et al. 2022): por isso a calibração usa uma série quase até a falha. */
/* ---------- opções do exercício: combinado (bi-set, tri-set, circuito), tempo, técnica e cadência ---------- */
const TECNICAS = {
  '': ['Normal', ''],
  drop: ['Drop-set', 'Ao chegar perto da falha, tire uns 20 a 30% do peso e continue, sem descanso.'],
  rest: ['Rest-pause', 'Perto da falha, descanse uns 15 segundos e faça mais algumas repetições com o mesmo peso.'],
  cluster: ['Cluster', 'Divida a série em blocos curtos, com 10 a 20 segundos de pausa entre eles.'],
  exc: ['Excêntrica lenta', 'Desça o peso devagar, em 3 a 4 segundos, e suba normal.'],
  iso: ['Isometria', 'Segure a posição parada pelo tempo indicado.'],
  uni: ['Unilateral', 'Faça um lado de cada vez. O número vale para cada lado.'],
  expl: ['Explosivo', 'Suba o mais rápido possível, com a descida controlada.'],
  falha: ['Até a falha técnica', 'Faça o máximo de repetições com boa técnica. Pare quando a técnica piorar.'],
  alt: ['Alternado', 'Alterne os lados a cada repetição.'],
};
const TEMPO_RE = /^\s*\d+([.,]\d+)?\s*(s|seg|segundos?|´´|''|"|min|minutos?)\s*$/i;
const ehTempo = (it) => !!(it.extra && it.extra.tempo) || TEMPO_RE.test(String(it.repeticoes || ''));
const tempoSeg = (it) => {
  const v = String(it.repeticoes || '');
  const n = parseFloat(v.replace(',', '.'));
  if (!(n > 0)) return 0;
  return /min/i.test(v) ? Math.round(n * 60) : Math.round(n);
};
const tempoTxt = (s) => (s < 60 ? s + ' s' : s % 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : s / 60 + ' min');
// exercícios ligados por "combinar com o próximo" formam um grupo feito em sequência
function gruposCombo(itens) {
  const r = [];
  let ini = 0,
    letra = 0;
  for (let i = 0; i < itens.length; i++) {
    const liga = itens[i].extra && itens[i].extra.comb && i < itens.length - 1;
    if (!liga) {
      const n = i - ini + 1;
      const l = n > 1 ? String.fromCharCode(65 + letra++) : '';
      for (let k = ini; k <= i; k++) r[k] = { ini, pos: k - ini, n, l };
      ini = i + 1;
    }
  }
  return r;
}
const nomeCombo = (n) => (n === 2 ? 'Bi-set' : n === 3 ? 'Tri-set' : 'Circuito');
const extraLimpo = (x) => {
  if (!x) return null;
  const o = {};
  if (x.comb) o.comb = true;
  if (x.tempo) o.tempo = true;
  if (x.tec && TECNICAS[x.tec]) o.tec = x.tec;
  if (String(x.cad || '').trim()) o.cad = String(x.cad).trim().slice(0, 20);
  return Object.keys(o).length ? o : null;
};

const SEM_CARGA_G = [
  'Core',
  'Abdômen',
  'Pliometria',
  'Alongamento',
  'Cardio',
  'Mobilidade',
  'Corrida/Educativo',
  'Funcional',
];
// mobilidade, alongamento e aquecimento não têm carga mesmo quando o grupo é um músculo (ex.: "Mobilidade de ombro")
const SEM_CARGA_NOME =
  /^(mobilidade|alongamento|aquecimento|ativa[çc][ãa]o|libera[çc][ãa]o|respira[çc][ãa]o|prancha|abdominal|superman)\b/i;
const semCarga = (it) => {
  const ex = it.nx_exercicios || {};
  return (
    SEM_CARGA_G.includes(ex.grupo) ||
    ['Mobilidade', 'Alongamento'].includes(ex.categoria) ||
    SEM_CARGA_NOME.test(String(ex.nome || '').trim()) ||
    /\d\s*(s|seg|min)\b/i.test(String(it.repeticoes || '')) ||
    ehTempo(it) ||
    /peso do corpo|peso corporal|nenhum|bola su[íi][çc]a/i.test(ex.equipamento || '')
  );
};
const rmEstimado = (kg, reps, rir) => {
  if (!(kg > 0) || !(reps > 0)) return null;
  const r = reps + (rir || 0);
  return r > 12 ? null : Math.round(kg * (1 + r / 30) * 10) / 10;
};
// repetições e quantas devem sobrar em cada fase; potência usa cerca de 60% do máximo, movido rápido
const ALVO_F = {
  resistencia: { reps: 15, rir: 2 },
  hipertrofia: { reps: 10, rir: 2 },
  forca: { reps: 5, rir: 2 },
  potencia: { pct: 0.6 },
  deload: { reps: 10, rir: 4, fator: 0.9 },
};
const alvoDaFase = (fase, it, psr) => {
  let f = fase;
  if (f === 'flexivel') f = psr != null && psr >= 8 ? 'forca' : psr != null && psr < 5 ? 'deload' : 'hipertrofia';
  if (ALVO_F[f]) return ALVO_F[f];
  if (f === 'micro' && it && microValido(it._micro)) return { reps: mediaReps(it._micro), rir: 2 };
  // sem fase (ou autorregulada): as repetições do treino, terminando com 2 sobrando
  const ns = (String((it && it.repeticoes) || '').match(/\d+/g) || []).map(Number).filter((n) => n > 0 && n <= 30);
  return { reps: ns.length ? Math.round(ns.reduce((a, b) => a + b, 0) / ns.length) : 10, rir: 2 };
};
const cargaDoAlvo = (rm, a) => (a.pct ? rm * a.pct : (rm / (1 + (a.reps + a.rir) / 30)) * (a.fator || 1));
// alvo de hoje para um exercício: o da fase da semana (já calculado em it._presc) ou o das repetições do treino
function alvoHoje(it, fase, psr) {
  const pr = it && it._presc;
  if (pr && !pr.rapido) return { reps: pr.alvo, rir: Math.min(3, pr.rir), fator: pr.leve ? 0.9 : 1 };
  return alvoDaFase(fase, it, psr);
}
/** enquanto o aluno treina: pela carga, repetições feitas e quantas sobravam, a carga ideal para o alvo na próxima
   série. null quando falta algum dado ou a fase é de velocidade (potência) */
function ajusteAoVivo(kg, feitas, rir, alvo) {
  if (!(kg > 0) || !(feitas > 0) || rir == null || !alvo || !alvo.reps) return null;
  const p = passoCarga(kg);
  const rm = rmEstimado(kg, feitas, rir);
  let ideal;
  if (rm) ideal = Math.max(p, arred(cargaDoAlvo(rm, alvo), p));
  else {
    const margem = feitas + rir - (alvo.reps + alvo.rir);
    ideal = margem >= 3 ? arred(kg + Math.max(p, kg * 0.05), p) : margem <= -3 ? Math.max(p, arred(kg - p, p)) : kg;
  }
  if (Math.abs(ideal - kg) < p) return { kg, igual: true };
  return { kg: ideal, sobe: ideal > kg };
}
/** sugestão: pelo RM estimado e pela fase; sem RM, usa a última carga, o esforço e a dor do último treino */
/** recuperação baixa (PSR 4 ou menos): carga do dia ~10% mais leve (15% com 2 ou menos).
   Na fase flexível e no deload a carga já vem mais leve, então não reduz de novo. */
const PSR_BAIXA = 4;
const psrReduz = (psr) => (psr == null || psr > PSR_BAIXA ? 0 : psr <= 2 ? 0.15 : 0.1);
function sugerirCarga(prev, presc, fase, it, psr) {
  const r = sugerirCargaBase(prev, presc, fase, it, psr);
  const red = psrReduz(psr);
  if (!r || !red || !(r.kg > 0) || fase === 'flexivel' || fase === 'deload') return r;
  const p = passoCarga(r.kg);
  const kg = Math.min(r.kg - p, arred(r.kg * (1 - red), p));
  if (!(kg > 0)) return r;
  return {
    kg,
    normal: r.kg,
    leve: true,
    motivo: `você chegou cansado (recuperação ${psr}/10): hoje cerca de ${Math.round(red * 100)}% mais leve. Num dia normal seria ${fmtKg(r.kg)}`,
  };
}
function sugerirCargaBase(prev, presc, fase, it, psr) {
  const doTeste = !(prev && prev.rm) && it && +it.rm_est > 0;
  const rm = (prev && prev.rm) || (doTeste ? +it.rm_est : null);
  const last = prev && prev.carga_kg != null ? +prev.carga_kg : null;
  const novaPresc = presc != null && (last == null || presc > last);
  if (rm && !novaPresc) {
    const a = alvoHoje(it, fase, psr);
    const bruto = cargaDoAlvo(rm, a);
    const kg = Math.max(passoCarga(bruto), arred(bruto, passoCarga(bruto)));
    const s = (prev && prev.sessao) || {};
    if (last != null && kg > last && s.dor) return { kg: last, motivo: 'você relatou dor no último treino: mantenha' };
    if (last != null && kg > last && s.esforco != null && s.esforco >= 9)
      return { kg: last, motivo: 'último treino foi muito intenso: mantenha' };
    return {
      kg,
      motivo: a.pct
        ? 'cerca de 60% do seu máximo: mova o mais rápido possível'
        : `para ${a.reps} repetições sobrando ${a.rir} ${doTeste ? '(pelo teste do treinador)' : '(pelo seu último treino)'}`,
    };
  }
  if (!prev || prev.carga_kg == null)
    return presc != null ? { kg: presc, motivo: 'carga prescrita pelo treinador' } : null;
  const s = prev.sessao || {};
  if (presc != null && presc > last) return { kg: presc, motivo: 'nova carga definida pelo treinador' };
  if (s.dor) return { kg: last, motivo: 'você relatou dor no último treino: mantenha' };
  if (s.esforco != null && s.esforco >= 9) return { kg: last, motivo: 'último treino foi muito intenso: mantenha' };
  // dupla progressão: o que fez da última vez contra o alvo de hoje (passou do alvo, sobe; ficou bem abaixo, desce)
  const alvo = alvoHoje(it, fase, psr);
  const feitas = +prev.reps_feitas > 0 ? +prev.reps_feitas : null;
  if (feitas && alvo && alvo.reps && prev.feito !== false) {
    const p = passoCarga(last);
    const sobra = prev.rir != null ? +prev.rir : alvo.rir;
    const margem = feitas + sobra - (alvo.reps + alvo.rir);
    if (margem >= 2)
      return { kg: arred(last + Math.max(p, last * 0.05), p), motivo: `da última vez fez ${feitas} com folga: suba` };
    if (margem <= -3 && last - p > 0)
      return {
        kg: arred(last - p, p),
        motivo: `da última vez ficou abaixo de ${alvo.reps} repetições: um pouco mais leve`,
      };
    return { kg: last, motivo: `mantenha e busque ${alvo.reps} repetições, sobrando ${alvo.rir}` };
  }
  if (s.esforco != null && s.esforco <= 7 && prev.feito !== false) {
    const p = passoCarga(last);
    return { kg: arred(last + Math.max(p, last * 0.05), p), motivo: 'você treinou com folga: tente subir' };
  }
  return { kg: last, motivo: 'repita e consolide a técnica' };
}
async function ultimasCargas(alunoId, exIds) {
  if (!exIds.length) return {};
  const { data } = await sb
    .from('nx_registros')
    .select('exercicio_id,carga_kg,reps,reps_feitas,rir,rm_est,feito,criado_em,sessao_id,nx_sessoes(esforco,dor)')
    .eq('aluno_id', alunoId)
    .in('exercicio_id', exIds)
    .not('carga_kg', 'is', null)
    .order('criado_em', { ascending: false })
    .limit(400);
  const out = {};
  (data || []).forEach((r) => {
    if (!out[r.exercicio_id]) out[r.exercicio_id] = { ...r, sessao: r.nx_sessoes, rm: null };
    // RM estimado mais recente (dos últimos 120 dias: sem treinar, a força cai)
    const o = out[r.exercicio_id];
    if (o.rm == null && r.rm_est > 0 && Date.now() - Date.parse(r.criado_em) < 120 * 864e5) o.rm = +r.rm_est;
  });
  return out;
}

async function viewExecucao(treinoId, preview) {
  loading();
  const { data: t, error } = await sb
    .from('nx_treinos')
    .select(
      '*, nx_treino_itens(*, nx_exercicios(nome,grupo,categoria,equipamento,descricao,video_url,capa_url,video_credito,com_audio,imagens,instrucoes,musculos,musculos_sec,nivel,ref_externa))',
    )
    .eq('id', treinoId)
    .maybeSingle();
  if (error) throw error;
  if (!t) {
    $app.innerHTML =
      '<div class="empty" style="margin-top:40px"><div class="h3">Treino não encontrado</div><a class="btn sm" href="#/" style="margin-top:12px">Voltar</a></div>';
    return;
  }
  let itens = (t.nx_treino_itens || []).sort((a, b) => a.ordem - b.ordem);
  // ajustes temporários do treinador (dor): exercício pausado some; carga reduzida vira aviso no exercício
  const ajF = await sb
    .from('nx_ajustes_forca')
    .select('item_id,tipo,nota,ate')
    .eq('aluno_id', t.aluno_id)
    .gte('ate', hojeISO())
    .then(
      (r) => r.data || [],
      () => [],
    );
  const pausados = itens.filter((i) => ajF.some((a) => a.item_id === i.id && a.tipo === 'pausar'));
  if (ajF.length)
    itens = itens
      .filter((i) => !pausados.includes(i))
      .map((i) => {
        const a = ajF.find((y) => y.item_id === i.id && y.tipo === 'reduzir');
        return a
          ? {
              ...i,
              observacao: `Ajuste do treinador: ${a.nota || 'carga reduzida nesta semana.'}${i.observacao ? ' · ' + i.observacao : ''}`,
            }
          : i;
      });
  t._pausados = pausados.map((i) => (i.nx_exercicios && i.nx_exercicios.nome) || 'Exercício');
  // exercício mudado só nesta semana pelo treinador
  const daSemana = await sb
    .from('nx_forca_item_semana')
    .select('exercicio_id,dados')
    .eq('treino_id', t.id)
    .eq('semana', isoDia(inicioSemana()))
    .then(
      (r) => r.data || [],
      () => [],
    );
  if (daSemana.length) {
    const dd = (x) => x.dados || {};
    const fora = new Set(daSemana.filter((x) => dd(x).removido).map((x) => x.exercicio_id));
    itens = itens
      .filter((i) => !fora.has(i.exercicio_id))
      .map((i) => {
        const m = daSemana.find((x) => x.exercicio_id === i.exercicio_id && !dd(x).removido && !dd(x).adicionado);
        return m ? { ...i, ...m.dados, _semana: true, _fixo: semanaFixa(i, m.dados) } : i;
      });
    // exercício que o treinador pôs só nesta semana
    const novos = daSemana.filter((x) => dd(x).adicionado && !itens.some((i) => i.exercicio_id === x.exercicio_id));
    if (novos.length) {
      const exs = await sb
        .from('nx_exercicios')
        .select(
          'id,nome,grupo,equipamento,descricao,video_url,capa_url,video_credito,com_audio,imagens,instrucoes,musculos,musculos_sec,nivel,ref_externa',
        )
        .in(
          'id',
          novos.map((x) => x.exercicio_id),
        )
        .then(
          (r) => r.data || [],
          () => [],
        );
      novos
        .sort((a, b) => (dd(a).ordem ?? 99) - (dd(b).ordem ?? 99))
        .forEach((x) => {
          const { adicionado, ordem, ...d } = dd(x);
          const ex = exs.find((e) => e.id === x.exercicio_id);
          if (!adicionado || !ex) return;
          itens.splice(Math.min(itens.length, ordem ?? itens.length), 0, {
            id: 'sem-' + x.exercicio_id,
            treino_id: t.id,
            exercicio_id: x.exercicio_id,
            ...d,
            _semana: true,
            nx_exercicios: ex,
          });
        });
    }
  }
  const exIdsT = [...new Set(itens.map((i) => i.exercicio_id))];
  const fInfo = await faseInfo(t.aluno_id, isoDia(inicioSemana()));
  const fase = faseDoTreino(fInfo.fase, t, fInfo.k);
  const [prevs, prevsFase] = await Promise.all([
    ultimasCargas(t.aluno_id, exIdsT),
    ultimasCargasFase(t.aluno_id, exIdsT, fase),
  ]);
  const key = 'nx-exec-' + t.id;
  const st = preview
    ? { feitos: [], cargas: {}, ser: {} }
    : store.get(key, { feitos: [], ini: null, cargas: {}, ser: {} });
  st.cargas = st.cargas || {};
  st.ser = st.ser || {};
  st.repsf = st.repsf || {};
  st.rir = st.rir || {};
  st.pre = st.pre || {}; // cargas que vieram preenchidas pela sugestão (ainda não mexidas pelo aluno)
  // treino que ficou aberto de outro dia (ou há mais de 4 h) recomeça do zero: senão o treino de hoje sairia com o
  // horário e as marcações daquele dia
  if (!preview && st.ini && (isoDia(st.ini) !== isoDia(new Date()) || Date.now() - Date.parse(st.ini) > 4 * 3600e3)) {
    const velho = st.feitos.length;
    Object.assign(st, { feitos: [], ini: null, cargas: {}, ser: {}, repsf: {}, rir: {}, pre: {} });
    store.set(key, st);
    if (velho)
      setTimeout(() => toast('Este treino tinha ficado aberto de outro dia. Recomeçamos do zero para hoje.'), 600);
  }
  if (!preview && !st.ini) {
    st.ini = new Date().toISOString();
    store.set(key, st);
  }
  const feitos = new Set(st.feitos);
  if (fase) itens.forEach(juntarSeriesIguais);
  if (fInfo.micro) itens.forEach((it) => (it._micro = fInfo.micro));
  const marcaPresc = () =>
    itens.forEach((it) => {
      it._presc = prescSemana(fase, fInfo.k, it, st.psr);
      // mesociclo: cadência e descanso da tabela valem para os exercícios com peso
      if (it._presc && it._presc.f === 'micro') {
        if (it._presc.desc != null) it.descanso_seg = it._presc.desc;
        if (it._presc.cad) it.extra = { ...(it.extra || {}), cad: it._presc.cad };
      }
    });
  marcaPresc();
  const sug = {};
  itens.forEach((it) => {
    sug[it.id] = sugerirCarga(prevs[it.exercicio_id], numCarga(it.carga), fase, it, st.psr);
  });

  // depois da série: carga, repetições feitas e quantas sobravam viram a carga certa para o alvo na próxima série
  const ajusteTxt = (it) => {
    const aj = ajusteAoVivo(
      numCarga(st.cargas[it.id]),
      +st.repsf[it.id] || 0,
      st.rir[it.id],
      alvoHoje(it, fase, st.psr),
    );
    if (!aj) return '';
    const a = alvoHoje(it, fase, st.psr);
    return aj.igual
      ? `<b>Carga certa</b> para ${a.reps} repetições sobrando ${a.rir}: mantenha.`
      : `Para ${a.reps} repetições sobrando ${a.rir}, use <b>${fmtKg(aj.kg)}</b> na próxima série${aj.sobe ? ' (pode subir)' : ' (um pouco mais leve)'}.`;
  };
  const pintaAjuste = (id) => {
    const it = itens.find((x) => String(x.id) === String(id));
    const el = $app.querySelector(`[data-ajv="${id}"]`);
    if (it && el) el.innerHTML = ajusteTxt(it);
  };
  const cargaHTML = (it) => {
    const prev = prevs[it.exercicio_id];
    const sg = (sug[it.id] = sugerirCarga(prev, numCarga(it.carga), fase, it, st.psr));
    // o campo já vem com a carga sugerida; o aluno só mexe se quiser outra
    if (!preview && sg && (st.cargas[it.id] == null || st.pre[it.id])) {
      st.cargas[it.id] = String(sg.kg).replace('.', ',');
      st.pre[it.id] = true;
      store.set(key, st);
    }
    const comCarga = !semCarga(it);
    // depois da carga: quantas repetições fez e quantas ainda conseguiria (é isso que ajusta as próximas cargas)
    const rirH = comCarga
      ? `<div class="rir-box" data-rirbox="${it.id}"><label class="load-in reps-in"><span>Repetições na última série</span><input data-mask="num" data-max="2" inputmode="numeric" data-repsf="${it.id}" value="${esc(st.repsf[it.id] ?? '')}" placeholder="ex. 8" ${preview ? 'disabled' : ''}></label>
        <div class="rir-q"><span>Quantas ainda conseguiria fazer?</span><div class="rir-ch" role="group" aria-label="Repetições que sobravam">${[0, 1, 2, 3, 4].map((n) => `<button type="button" data-rir="${it.id}" data-v="${n}" class="${st.rir[it.id] === n ? 'on' : ''}" ${preview ? 'disabled' : ''}>${n === 4 ? '4+' : n}</button>`).join('')}</div><small>0 = não conseguiria mais nenhuma</small></div><p class="ajv" data-ajv="${it.id}">${ajusteTxt(it)}</p></div>`
      : '';
    const primeira = comCarga && !prev && !sg && !numCarga(it.carga);
    const calib = primeira
      ? `<div class="calib"><b>Primeira vez neste exercício: descubra a sua carga</b><ol><li>Aqueça com um peso leve, 8 a 10 repetições.</li><li>Suba o peso aos poucos, descansando um pouco entre as tentativas.</li><li>Na série para valer, use um peso que você consiga levantar de 6 a 10 vezes com boa técnica. Pare quando a técnica começar a piorar.</li><li>Anote o peso, quantas repetições fez e quantas ainda conseguiria fazer. Com isso o app calcula as suas próximas cargas.</li></ol></div>`
      : '';
    if (!prev && !sg && !numCarga(it.carga) && !(fase && prevsFase[it.exercicio_id]))
      return `${calib}<div class="load"><label class="load-in"><span>Carga hoje</span><input data-mask="dec" data-int="3" data-casas="1" inputmode="decimal" data-carga="${it.id}" value="${esc(st.cargas[it.id] ?? '')}" placeholder="kg" ${preview ? 'disabled' : ''}></label><span class="tiny dim">Sem carga? Deixe em branco.</span></div>${rirH}`;
    const rmV = (prev && prev.rm) || (+it.rm_est > 0 ? +it.rm_est : null);
    return `<div class="load">
      <label class="load-in"><span>Carga hoje</span><input data-mask="dec" data-int="3" data-casas="1" inputmode="decimal" data-carga="${it.id}" value="${esc(st.cargas[it.id] ?? '')}" placeholder="${sg ? String(sg.kg).replace('.', ',') : 'kg'}" ${preview ? 'disabled' : ''}><em>kg</em></label>
      <div class="load-info">
        ${prev ? `<span class="tiny muted">Última vez: <b>${fmtKg(prev.carga_kg)}</b>${prev.reps_feitas ? ` × ${prev.reps_feitas}` : ''} · ${quando(prev.criado_em)}</span>` : '<span class="tiny muted">Primeira vez registrando</span>'}
        ${fase && prevsFase[it.exercicio_id] ? `<span class="tiny fase-prev" style="--fc:${FASES_F[fase].cor}">Última semana de ${FASES_F[fase].n.toLowerCase()}: <b>${fmtKg(prevsFase[it.exercicio_id].carga_kg)}</b> · ${quando(prevsFase[it.exercicio_id].criado_em)}</span>` : ''}
        ${sg ? `<button type="button" class="sug${sg.leve ? ' leve' : ''}" data-sug="${it.id}" data-kg="${sg.kg}" title="${esc(sg.motivo)}">Sugerida <b>${fmtKg(sg.kg)}</b></button><span class="tiny dim">${esc(sg.motivo)}</span>` : ''}
        ${rmV ? `<span class="tiny dim">Máximo estimado: ${fmtKg(rmV)}</span>` : ''}
      </div></div>${rirH}`;
  };

  const render = () => {
    marcaPresc();
    const grupos = gruposCombo(itens);
    const pct = itens.length ? Math.round((feitos.size / itens.length) * 100) : 0;
    $app.innerHTML = `
      <div class="exec-head">
        <div class="row between">
          <a class="icon-btn" href="${preview ? `#/aluno/${t.aluno_id}` : '#/'}" aria-label="Voltar">${I.back}</a>
          <div class="grow center"><div class="eyebrow">${preview ? 'Pré-visualização' : 'Em treino'}</div><div class="h3 ellip">${esc(t.titulo)}</div></div>
          <span class="mono small muted" style="width:42px;text-align:right">${feitos.size}/${itens.length}</span>
        </div>
        <div class="progress"><i style="width:${pct}%"></i></div>
      </div>
      ${!preview && st.psr != null && st.psr <= PSR_BAIXA ? `<div class="psr-leve"><b>Você chegou cansado hoje (recuperação ${st.psr}/10)</b><span>${fase === 'flexivel' || fase === 'deload' ? 'O treino de hoje já está na versão mais leve.' : `As cargas sugeridas já vieram cerca de ${Math.round(psrReduz(st.psr) * 100)}% mais leves.`} Capriche na técnica e pare se sentir dor. Seu treinador já foi avisado e pode ajustar o seu treino.</span></div>` : ''}
      ${t._pausados && t._pausados.length ? `<div class="aj-pausa">${I.alerta || ''}<span><b>Pausado pelo treinador nesta semana:</b> ${esc(t._pausados.join(', '))}. Pule ${t._pausados.length > 1 ? 'esses exercícios' : 'esse exercício'}.</span></div>` : ''}
      ${fase && S.staff ? faseCardHTML(fase, (FASES_F[fInfo.fase] && fInfo.n > 1 ? `<span class="tiny fase-sem">Semana ${fInfo.k} de ${fInfo.n} deste bloco${PRESC_F[fase] && PRESC_F[fase].reps ? `: ${prescTxt(prescSemana(fase, fInfo.k, { series: 3 }, st.psr) || {})}` : ''}</span>` : '') + (st.psr != null ? `<span class="tiny" style="display:block;margin-top:6px">Recuperação hoje: <b style="color:${psrCor(st.psr)}">${st.psr}/10 · ${PSR_TXT(st.psr)}</b></span>` : '')) : st.psr != null ? `<p class="small muted">Recuperação hoje: <b style="color:${psrCor(st.psr)}">${st.psr}/10 · ${PSR_TXT(st.psr)}</b></p>` : ''}
      ${t.observacoes ? `<div class="card" style="border-color:rgba(70,214,255,.3)"><span class="eyebrow">Recado do treinador</span><p style="margin-top:6px">${esc(t.observacoes)}</p></div>` : ''}
      ${fInfo.micro && (fInfo.micro.obs || fInfo.micro.nome) ? `<div class="card micro-obs"><span class="eyebrow">${esc(fInfo.micro.nome || `Semana ${fInfo.k} do mesociclo`)}</span>${fInfo.micro.obs ? `<p style="margin-top:6px">${esc(fInfo.micro.obs)}</p>` : ''}</div>` : ''}
      <div class="stack" style="margin-top:12px">
      ${itens
        .map((it, i) => {
          const ex = it.nx_exercicios || {};
          const done = feitos.has(it.id);
          const g = grupos[i] || { n: 1 };
          const x = it.extra || {};
          const emCombo = g.n > 1,
            fimCombo = emCombo && g.pos === g.n - 1;
          const tSeg = ehTempo(it) ? tempoSeg(it) : 0;
          const cab =
            emCombo && g.pos === 0
              ? `<div class="combo-h"><b>${nomeCombo(g.n)} ${g.l}</b><span>Faça os ${g.n} exercícios em sequência, sem descanso entre eles. Descanse no fim de cada volta.</span></div>`
              : '';
          return `${cab}<div class="card ex ${done ? 'done' : ''} ${emCombo ? 'combo' + (fimCombo ? ' combo-fim' : '') + (g.pos === 0 ? ' combo-ini' : '') : ''}" data-item="${it.id}">
          <span class="ex-num">${emCombo ? g.l + (g.pos + 1) : String(i + 1).padStart(2, '0')}</span>
          <div class="grow" data-toggle-info>
            ${exFig(ex, 'ex-fig')}
            <div class="ex-name">${esc(ex.nome || 'Exercício')}</div>
            ${
              Array.isArray(it.series_det) && it.series_det.length
                ? `<div class="ser-ex">${it.series_det
                    .map((d, k) => {
                      const ok = (st.ser[it.id] || []).includes(k);
                      return `<button type="button" class="se-l ${ok ? 'ok' : ''}" data-ser="${it.id}" data-k="${k}" data-desc="${d.desc || ''}"><b class="mono">${k + 1}ª</b><span class="se-t">${[d.reps ? `<b>${esc(d.reps)}</b> reps` : '', d.carga ? `<b>${esc(d.carga)}</b>` : ''].filter(Boolean).join(' · ')}</span><span class="dim">${d.desc ? d.desc + 's' : ''}</span><i>${I.check}</i></button>`;
                    })
                    .join(
                      '',
                    )}<p class="tiny dim" style="margin-top:4px">Toque na série quando terminar: o descanso começa sozinho.</p></div>`
                : `<div class="ex-pres">
              ${
                it._presc
                  ? `<span class="pill fase-p"><b>${it._presc.series}</b> séries</span><span class="pill fase-p"><b>${esc(it._presc.reps)}</b> reps</span><span class="pill fase-p">${it._presc.rapido ? '<b>rápido</b>, sem chegar perto da falha' : `sobrando <b>${it._presc.rir}</b>`}</span>`
                  : `${it.series ? `<span class="pill"><b>${it.series}</b> ${it.series == 1 ? 'série' : 'séries'}</span>` : ''}
              ${tSeg ? `<span class="pill"><b>${tempoTxt(tSeg)}</b> por série</span>` : it.repeticoes ? `<span class="pill"><b>${esc(it.repeticoes)}</b>${/[a-zà-ú]/i.test(it.repeticoes) ? '' : x.tec === 'uni' ? ' reps cada lado' : ' reps'}</span>` : ''}`
              }
              ${it.carga ? `<span class="pill">prescrita <b>${esc(it.carga)}</b></span>` : ''}
              ${x.cad ? `<span class="pill">cadência <b>${esc(x.cad)}</b></span>` : ''}
              ${emCombo && !fimCombo ? '<span class="pill pill-seg">sem descanso, vá para o próximo</span>' : it.descanso_seg ? `<span class="pill">descanso <b>${it.descanso_seg} s</b></span>` : ''}
            </div>`
            }
            ${x.tec && TECNICAS[x.tec] ? `<p class="ex-tec"><b>${TECNICAS[x.tec][0]}</b> ${TECNICAS[x.tec][1]}</p>` : ''}
            ${x.cad ? `<p class="tiny dim" style="margin-top:4px">Cadência ${esc(x.cad)}: segundos descendo, parado e subindo.</p>` : ''}
            ${it.observacao ? `<p class="ex-obs">${esc(it.observacao)}</p>` : ''}
            ${ehBarraLivre(ex) ? `<p class="ex-obs ex-barra">${BARRA_AVISO}</p>` : ''}
            ${cargaHTML(it)}
            <div class="ex-more">${exDetalhe(ex)}</div>
            <button type="button" class="link-btn ex-how" data-how>Como fazer</button>
            <div class="ex-actions">
              ${tSeg ? `<button class="btn sm" data-tempo="${tSeg}">${I.timer} Cronômetro ${tempoTxt(tSeg)}</button>` : ''}
              ${it.descanso_seg && !(emCombo && !fimCombo) ? `<button class="btn ghost sm" data-rest="${it.descanso_seg}">${I.timer} Descanso</button>` : ''}
              ${preview ? '' : `<button type="button" class="btn ghost sm" data-cam="${it.id}">${CMV_IC} Câmera</button>`}
              ${ex.video_url ? (ehVideoArquivo(ex.video_url) ? `<button type="button" class="btn ghost sm" data-vid>${I.play} Vídeo</button>` : `<a class="btn ghost sm" href="${esc(ex.video_url)}" target="_blank" rel="noopener">${I.play} Vídeo</a>`) : ''}
            </div>
          </div>
          <button class="check" data-check aria-label="Marcar como feito">${I.check}</button>
        </div>`;
        })
        .join('')}
      </div>
      ${preview ? '' : `<div style="height:90px"></div><div class="finish-bar"><button class="btn" id="finalizar">${feitos.size === itens.length && itens.length ? 'Finalizar treino' : `Finalizar treino (${feitos.size}/${itens.length})`} ${I.arrow}</button></div>`}`;
  };
  render();
  // PSR antes de começar: como o aluno chega recuperado para este treino
  if (!preview && st.psr == null && !st.psrPulou) {
    let psr = null;
    openSheet(
      `<p class="eyebrow">Antes de começar</p><div class="h2" style="margin-top:4px">Como está a sua recuperação?</div>
      <p class="small muted" style="margin-top:6px">De 0 (muito cansado) a 10 (totalmente recuperado). Ajuda o treinador a ajustar a carga.</p>
      <div class="effort" id="psr">${Array.from({ length: 11 }, (_, n) => `<button type="button" data-n="${n}">${n}</button>`).join('')}</div>
      <div class="effort-lbl"><span>Muito cansado</span><span id="psr-txt"></span><span>Recuperado</span></div>
      <button class="btn block" id="psr-ok" style="margin-top:16px">Começar o treino ${I.arrow}</button>
      <button class="btn ghost block" id="psr-pular" style="margin-top:8px">Pular</button>`,
      (r) => {
        r.querySelector('#psr').onclick = (e) => {
          const b = e.target.closest('[data-n]');
          if (!b) return;
          psr = +b.dataset.n;
          r.querySelectorAll('#psr button').forEach((x) => {
            const on = +x.dataset.n === psr;
            x.classList.toggle('on', on);
            x.style.background = on ? psrCor(psr) : '';
          });
          r.querySelector('#psr-txt').textContent = PSR_TXT(psr);
        };
        r.querySelector('#psr-ok').onclick = () => {
          if (psr == null) return toast('Escolha de 0 a 10.', true);
          st.psr = psr;
          // recuperação baixa: avisa o treinador uma vez por treino
          if (psr <= PSR_BAIXA && !st.psrAvisado) {
            st.psrAvisado = true;
            notificar('recuperacao', t.id, { psr });
          }
          store.set(key, st);
          closeSheet();
          const y = window.scrollY;
          render();
          window.scrollTo(0, y);
        };
        r.querySelector('#psr-pular').onclick = () => {
          st.psrPulou = true;
          store.set(key, st);
          closeSheet();
        };
      },
    );
  }
  $app.oninput = (e) => {
    const rp = e.target.closest('[data-repsf]');
    if (rp && !preview) {
      st.repsf[rp.dataset.repsf] = rp.value;
      store.set(key, st);
      pintaAjuste(rp.dataset.repsf);
      return;
    }
    const inp = e.target.closest('[data-carga]');
    if (!inp || preview) return;
    st.cargas[inp.dataset.carga] = inp.value;
    delete st.pre[inp.dataset.carga];
    store.set(key, st);
    pintaAjuste(inp.dataset.carga);
  };
  // se a análise da câmera já está guardada no celular, deixa pronta para o botão Câmera abrir na hora
  if (!preview) setTimeout(() => typeof cmvAquecer === 'function' && cmvAquecer(false), 2500);
  $app.onclick = (e) => {
    const card = e.target.closest('[data-item]');
    // câmera ao vivo para conferir a técnica deste exercício (abre por cima, sem sair do treino)
    const camB = e.target.closest('[data-cam]');
    if (camB) {
      const it = itens.find((x) => String(x.id) === camB.dataset.cam);
      const ex = (it && it.nx_exercicios) || {};
      cmvAbrir(
        { id: it && it.exercicio_id, nome: ex.nome, grupo: ex.grupo, categoria: ex.categoria },
        { treinoId: treinoId },
      );
      return;
    }
    const vidB = e.target.closest('[data-vid]');
    if (vidB) {
      const card = vidB.closest('.ex');
      if (card) {
        card.classList.add('open');
        const v = card.querySelector('.ex-vid video');
        if (v) {
          v.scrollIntoView({ block: 'center', behavior: 'smooth' });
          // espera o vídeo ficar pronto antes de tocar (no primeiro toque ele ainda estava sem arquivo)
          if (typeof exvLigar === 'function' && v.dataset.exv)
            exvLigar(v)
              .then(() => v.play())
              .catch(() => {});
          else v.play().catch(() => {});
        }
      }
      return;
    }
    const rirB = e.target.closest('[data-rir]');
    if (rirB) {
      e.stopPropagation();
      if (preview) return;
      const id = rirB.dataset.rir,
        v = +rirB.dataset.v;
      st.rir[id] = st.rir[id] === v ? null : v;
      store.set(key, st);
      rirB.parentElement
        .querySelectorAll('[data-rir]')
        .forEach((x) => x.classList.toggle('on', +x.dataset.v === st.rir[id]));
      pintaAjuste(id);
      return;
    }
    const restB = e.target.closest('[data-rest]');
    if (restB) {
      e.stopPropagation();
      startRest(+restB.dataset.rest);
      return;
    }
    const tempoB = e.target.closest('[data-tempo]');
    if (tempoB) {
      e.stopPropagation();
      startRest(+tempoB.dataset.tempo, 'Exercício');
      return;
    }
    const serB = e.target.closest('[data-ser]');
    if (serB) {
      e.stopPropagation();
      if (preview) return toast('Pré-visualização: o aluno marca as séries.');
      const id = serB.dataset.ser,
        k = +serB.dataset.k;
      const l = new Set(st.ser[id] || []);
      const marcando = !l.has(k);
      marcando ? l.add(k) : l.delete(k);
      st.ser[id] = [...l];
      const it = itens.find((x) => x.id === id);
      const tot = it.series_det.length;
      if (l.size === tot) feitos.add(id);
      else feitos.delete(id);
      st.feitos = [...feitos];
      store.set(key, st);
      try {
        navigator.vibrate && navigator.vibrate(15);
      } catch {}
      const y = window.scrollY;
      render();
      window.scrollTo(0, y);
      if (marcando && l.size < tot && +serB.dataset.desc) startRest(+serB.dataset.desc);
      if (feitos.size === itens.length && itens.length) toast('Tudo feito! Finalize e conte como foi.');
      return;
    }
    // tocar no vídeo (play, pausa, tela cheia) não pode fechar o cartão: no iPhone o toque nos controles do vídeo
    // subia para o cartão, que fechava os detalhes e o vídeo sumia
    if (e.target.closest('.ex-vid,.exv-caixa,video')) return;
    if (e.target.closest('a') || e.target.closest('input') || e.target.closest('.load-in,.rir-box,.calib')) return;
    const sb_ = e.target.closest('[data-sug]');
    if (sb_) {
      if (preview) return;
      const v = String(sb_.dataset.kg).replace('.', ',');
      st.cargas[sb_.dataset.sug] = v;
      store.set(key, st);
      const inp = $app.querySelector(`[data-carga="${sb_.dataset.sug}"]`);
      if (inp) inp.value = v;
      toast('Carga sugerida aplicada');
      return;
    }
    if (card && e.target.closest('[data-check]')) {
      if (preview) return toast('Pré-visualização: o aluno marca os exercícios.');
      const id = card.dataset.item;
      feitos.has(id) ? feitos.delete(id) : feitos.add(id);
      st.feitos = [...feitos];
      store.set(key, st);
      try {
        navigator.vibrate && navigator.vibrate(18);
      } catch {}
      const y = window.scrollY;
      render();
      window.scrollTo(0, y);
      if (feitos.size === itens.length && itens.length) toast('Tudo feito! Finalize e conte como foi.');
      return;
    }
    if (card && e.target.closest('[data-toggle-info]')) {
      card.classList.toggle('open');
      hidratarInstrucoes(card);
    }
    if (e.target.closest('#finalizar')) abrirCheckin(t, itens, st, key, fase);
  };
}

/* ---------- periodização da força: fase da semana (zona de repetições), PSR e carga da sessão ---------- */
const FASES_F = {
  resistencia: {
    n: 'Resistência de força',
    c: 'R',
    reps: '15 a 20 repetições',
    desc: 'Adaptação ao exercício e resistência muscular: mais repetições, carga leve a moderada. Com as séries perto da falha, também ganha músculo (Schoenfeld et al. 2021).',
    desc2: 'descanso de 30 a 60 s',
    cor: '#1fae78',
  },
  hipertrofia: {
    n: 'Hipertrofia',
    c: 'H',
    reps: '8 a 12 repetições',
    desc: 'Faixa prática para ganhar músculo, mas não a única: o músculo cresce de umas 6 a 30 repetições, desde que a série termine perto da falha, com 0 a 3 repetições sobrando (Schoenfeld et al. 2021; Robinson et al. 2024).',
    desc2: 'descanso de pelo menos 60 a 90 s; mais nos exercícios grandes',
    cor: '#2f6bff',
  },
  forca: {
    n: 'Força',
    c: 'F',
    reps: '4 a 6 repetições',
    desc: 'Carga alta (cerca de 80% da máxima ou mais) e poucas repetições, com técnica impecável. Para força, não precisa ir à falha: terminar com 2 a 3 repetições sobrando dá o mesmo ganho (Robinson et al. 2024).',
    desc2: 'descanso de 2 a 3 min',
    cor: '#e39a12',
  },
  potencia: {
    n: 'Potência',
    c: 'P',
    reps: '4 a 6 repetições',
    desc: 'Carga moderada movida o mais rápido possível, com controle. Pare a série quando a velocidade começar a cair; nunca até a falha.',
    desc2: 'descanso de 2 a 3 min',
    cor: '#e5484d',
  },
  ondulatorio: {
    n: 'Ondulatório diário',
    c: 'O',
    reps: 'muda a cada treino',
    desc: 'Treino A em força (4 a 6 repetições), B em hipertrofia (8 a 12) e C em resistência (15 a 20).',
    desc2: 'descanso conforme o treino do dia',
    cor: '#b794ff',
  },
  deload: {
    n: 'Semana leve',
    c: 'L',
    reps: 'as mesmas repetições',
    desc: 'Metade das séries e carga uns 10% menor: controla o cansaço acumulado sem parar de treinar (Bell et al. 2023). Parar totalmente uma semana não aumentou o ganho de músculo e reduziu um pouco o de força (Coleman et al. 2024).',
    desc2: 'descanso normal',
    cor: '#8a97b2',
  },
  flexivel: {
    n: 'Ondulatório flexível',
    c: 'X',
    reps: 'escolhida pela recuperação do dia',
    desc: 'Bem recuperado: 4 a 6 repetições pesadas. Normal: 8 a 12. Cansado ou dormiu mal: 15 a 20 com carga leve.',
    desc2: 'descanso conforme a faixa escolhida',
    cor: '#14b8a6',
  },
  autorregulada: {
    n: 'Autorregulada (RIR)',
    c: 'A',
    reps: 'as do treino, carga pelo esforço',
    desc: 'Ajuste a carga para terminar cada série com 2 repetições sobrando (RIR 2). Sobrou mais? Aumente na próxima série. Sobrou menos? Diminua.',
    desc2: 'descanso normal',
    cor: '#d946ef',
  },
  conjugada: {
    n: 'Conjugada (Westside)',
    c: 'C',
    reps: 'muda a cada treino',
    desc: 'Treino A de esforço máximo (1 a 3 repetições bem pesadas), B de esforço dinâmico (carga média movida o mais rápido possível) e C de repetições (8 a 12).',
    desc2: 'descanso de 2 a 3 min nos pesados e explosivos',
    cor: '#f97316',
  },
  // semana montada na tabela do mesociclo (séries, repetições, cadência e descanso escolhidos pelo treinador)
  micro: {
    n: 'Mesociclo planejado',
    c: 'M',
    reps: 'as da tabela da semana',
    desc: 'Séries, repetições, cadência e descanso definidos semana a semana no mesociclo. Valem para todos os exercícios com peso.',
    desc2: 'descanso da tabela',
    cor: '#0891b2',
  },
};
/* ---------- mesociclo planejado ----------
   O treinador monta as semanas numa tabela (séries, repetições mínima e máxima, cadência e descanso). Antes do treino o
   app mostra o volume (séries × repetições médias × exercícios) e a intensidade estimada, em % da força máxima, pelas
   repetições médias: % = 1 / (1 + repetições / 30), a mesma conta (Epley) do máximo estimado do app. É a relação
   clássica entre repetições até a falha e % de 1RM (Reynolds et al. 2006); varia de pessoa para pessoa e de exercício
   para exercício, por isso é uma referência para planejar, e a carga de cada um continua saindo do desempenho dele. */
const mediaReps = (m) => Math.round(((+m.reps_min || 0) + (+m.reps_max || +m.reps_min || 0)) / 2);
const intensidadeRM = (reps) => (reps > 0 ? Math.round(100 / (1 + reps / 30)) : null);
const volumeMicro = (m, nEx) => (m && m.series > 0 && mediaReps(m) > 0 ? m.series * mediaReps(m) * (nEx || 0) : 0);
const microValido = (m) =>
  !!m && +m.series >= 1 && +m.series <= 10 && +m.reps_min >= 1 && +m.reps_max >= +m.reps_min && +m.reps_max <= 50;
const prescMicro = (m) => {
  if (!microValido(m)) return null;
  const a = mediaReps(m);
  return {
    series: +m.series,
    reps: +m.reps_min === +m.reps_max ? String(m.reps_min) : `${m.reps_min} a ${m.reps_max}`,
    alvo: a,
    rir: 2,
    pct: intensidadeRM(a),
    cad: m.cadencia || '',
    desc: m.descanso_seg ?? null,
    f: 'micro',
  };
};
// as 4 fases de carga (as outras duas são formas de organizar a semana)
const FASES_BASE = ['resistencia', 'hipertrofia', 'forca', 'potencia'];
// no ondulatório diário, a fase de cada treino sai da letra (A força, B hipertrofia, C resistência)
// a faixa de cada treino sai da letra dele e gira a cada semana do bloco: assim os mesmos músculos passam por todas as
// faixas (no ondulatório de Rhea et al. 2002 a faixa muda para os mesmos músculos), mesmo com treinos divididos
const faseDoTreino = (fase, t, k = 1) => {
  if (fase !== 'ondulatorio' && fase !== 'conjugada') return fase;
  const l = (String((t && t.titulo) || '').match(/\b([A-Z])\b/) || [])[1] || 'B';
  const idx = (Math.max(0, 'ABCD'.indexOf(l)) + (k || 1) - 1) % 3;
  // conjugada: esforço máximo, dinâmico e repetições; ondulatório: força, hipertrofia e resistência
  return (fase === 'conjugada' ? ['forca', 'potencia', 'hipertrofia'] : ['forca', 'hipertrofia', 'resistencia'])[idx];
};
/* ---------- progressão dentro do bloco ----------
   Num bloco da mesma fase, o volume sobe semana a semana (mais séries) e a série termina cada vez mais perto da falha
   (menos repetições sobrando), até a semana leve. É a progressão usada nos programas de hipertrofia e força com
   autorregulação (Helms et al. 2016; Zourdos et al. 2016). O volume semanal é o que mais pesa para ganhar músculo, até
   umas 10 a 20 séries por grupo na semana (Schoenfeld et al. 2017; Pelland et al. 2024). A carga de cada semana sai do
   máximo estimado do aluno e das repetições que devem sobrar (ver sugerirCarga). */
// séries: as do treino, com no máximo +1 ao longo do bloco (a progressão não pode passar da faixa de ganho
// decrescente: Pelland et al. 2024; corredor, 2 a 4 séries: Blagrove et al. 2018)
// dentro da faixa da fase, as repetições descem semana a semana e a carga sobe junto (progressão linear dentro do
// bloco; para ganhar músculo, linear e ondulatória dão resultado parecido: Grgic et al. 2017; Moesgaard et al. 2022)
const PRESC_F = {
  resistencia: { reps: '15 a 20', semR: [20, 18, 15, 15], mais: [-1, 0, 0, 0], rir: [3, 2, 2, 2] },
  hipertrofia: { reps: '8 a 12', semR: [12, 10, 10, 8], mais: [0, 0, 1, 1], rir: [3, 2, 2, 1] },
  forca: { reps: '4 a 6', semR: [6, 5, 5, 4], mais: [0, 0, 1, 1], rir: [3, 2, 2, 2] },
  potencia: { reps: '3 a 5', semR: [5, 4, 4, 3], mais: [0, 0, 1, 1], rir: [4, 4, 4, 4], rapido: true },
  autorregulada: { reps: null, semR: null, mais: [0, 0, 0, 0], rir: [2, 2, 2, 2] },
};
/** fase da semana e em que semana do bloco ela está (k de n) */
async function faseInfo(alunoId, semana) {
  const micro = await microDaSemana(alunoId, semana);
  if (micro) return micro;
  const { data } = await sb
    .from('nx_forca_fases')
    .select('semana,fase')
    .eq('aluno_id', alunoId)
    .gte('semana', somaDias(semana, -7 * 16))
    .lte('semana', somaDias(semana, 7 * 16))
    .then(
      (r) => r,
      () => ({ data: [] }),
    );
  const map = Object.fromEntries((data || []).map((r) => [r.semana, r.fase]));
  const f = map[semana];
  if (!f) return { fase: null, k: 1, n: 1 };
  // a semana do bloco conta desde a última semana leve (nos ciclos ondulatórios a fase muda, mas o bloco continua)
  if (f === 'deload') return { fase: f, k: 1, n: 1 };
  const carga = (x) => x && x !== 'deload';
  let k = 1,
    n = 1;
  for (let w = somaDias(semana, -7); carga(map[w]); w = somaDias(w, -7)) k++;
  n = k;
  for (let w = somaDias(semana, 7); carga(map[w]); w = somaDias(w, 7)) n++;
  return { fase: f, k, n };
}
// mudança só nesta semana nas séries ou repetições: é decisão do treinador para aquela semana e passa na frente da fase
const semanaFixa = (base, dados) =>
  !!dados &&
  ['series', 'repeticoes'].some(
    (c) => c in dados && String(dados[c] ?? '').trim() !== String((base && base[c]) ?? '').trim(),
  );
// séries montadas uma a uma só contam como pirâmide quando mudam de uma para outra; todas iguais (12, 12) é série comum
const seriesMontadas = (it) => {
  const d = Array.isArray(it && it.series_det) ? it.series_det : [];
  if (!d.length) return false;
  const chave = (x) => [x && x.reps, x && x.carga, x && x.desc].map((v) => String(v ?? '').trim()).join('|');
  return new Set(d.map(chave)).size > 1;
};
/** séries todas iguais viram série comum (para a fase poder mudar séries e repetições) */
const juntarSeriesIguais = (it) => {
  const d = Array.isArray(it.series_det) ? it.series_det : [];
  if (!d.length || seriesMontadas(it)) return it;
  const x = d[0] || {};
  it.series = d.length;
  if (String(x.reps ?? '').trim()) it.repeticoes = String(x.reps).trim();
  if (String(x.carga ?? '').trim() && !String(it.carga ?? '').trim()) it.carga = x.carga;
  it.series_det = null;
  return it;
};
/** semana do mesociclo planejado (null se a semana não está na tabela); k de n conta as semanas seguidas da tabela */
async function microDaSemana(alunoId, semana) {
  const { data } = await sb
    .from('nx_forca_micro')
    .select('semana,series,reps_min,reps_max,cadencia,descanso_seg,nome,obs')
    .eq('aluno_id', alunoId)
    .gte('semana', somaDias(semana, -7 * 26))
    .lte('semana', somaDias(semana, 7 * 26))
    .then(
      (r) => r,
      () => ({ data: [] }),
    );
  const map = Object.fromEntries((data || []).filter(microValido).map((r) => [r.semana, r]));
  if (!map[semana]) return null;
  let k = 1;
  for (let w = somaDias(semana, -7); map[w]; w = somaDias(w, -7)) k++;
  let n = k;
  for (let w = somaDias(semana, 7); map[w]; w = somaDias(w, 7)) n++;
  return { fase: 'micro', k, n, micro: map[semana] };
}
/** séries, repetições e quantas devem sobrar para um exercício naquela semana (null = segue o que o treinador escreveu) */
function prescSemana(fase, k, it, psr) {
  if (!fase || !it || it._fixo || semCarga(it)) return null;
  // a fase da semana manda nas séries e repetições de todo exercício com peso, mesmo com repetições escritas no treino
  // (assim o treinador muda a semana inteira num toque). Só não mexe em séries montadas uma a uma (pirâmide, aquecimento)
  if (seriesMontadas(it)) return null;
  const escritas = String(it.repeticoes || '').trim();
  // semana leve com repetições escritas: as mesmas repetições, com metade das séries
  if (fase === 'deload' && escritas) {
    const base = Math.min(5, numInt(it.series) || 3);
    return {
      series: Math.max(2, Math.round(base / 2)),
      reps: escritas,
      alvo: numInt(escritas) || 10,
      rir: 4,
      leve: true,
      f: 'deload',
    };
  }
  const lado = /cada lado|cada perna|cada bra[çc]o/i.exec(escritas);
  const r = prescFase(fase, k, it, psr);
  if (r && lado) r.reps += ' ' + lado[0].toLowerCase();
  return r;
}
function prescFase(fase, k, it, psr) {
  if (fase === 'micro') return prescMicro(it._micro);
  let f = fase;
  const base = Math.min(5, numInt(it.series) || 3);
  // flexível: bem recuperado, força; normal, hipertrofia; cansado, hipertrofia mais leve (menos séries, 3 a 4 sobrando)
  if (f === 'flexivel') {
    if (psr != null && psr < 5)
      return { series: Math.max(2, base - 1), reps: '8 a 12', alvo: 10, rir: 4, leve: true, f: 'hipertrofia' };
    f = psr != null && psr >= 8 ? 'forca' : 'hipertrofia';
  }
  if (f === 'deload')
    return { series: Math.max(2, Math.round(base / 2)), reps: '8 a 12', alvo: 10, rir: 4, leve: true, f };
  const P = PRESC_F[f];
  if (!P || !P.reps) return null;
  const i = Math.min(3, Math.max(0, (k || 1) - 1));
  return {
    series: Math.max(2, Math.min(5, base + P.mais[i])),
    reps: String(P.semR[i]),
    alvo: P.semR[i],
    rir: P.rir[i],
    rapido: !!P.rapido,
    f,
  };
}
const prescTxt = (p) =>
  p.rapido
    ? `${p.series} séries de ${p.reps}, o mais rápido possível`
    : `${p.series} séries de ${p.reps}, terminando com ${p.rir} sobrando`;
/* treino de força trocado de dia só numa semana (o dia fixo continua valendo nas outras) */
const buscarMovidos = (alunoId, de, ate) =>
  sb
    .from('nx_forca_movidos')
    .select('semana,treino_id,de,para')
    .eq('aluno_id', alunoId)
    .gte('semana', de)
    .lte('semana', ate || de)
    .then(
      (r) => r.data || [],
      () => [],
    );
/** treino colocado só num dia (não toda semana) */
const buscarAvulsos = (alunoId, de, ate) =>
  sb
    .from('nx_forca_avulsos')
    .select('semana,dia,treino_id')
    .eq('aluno_id', alunoId)
    .gte('semana', de)
    .lte('semana', ate || de)
    .then(
      (r) => r.data || [],
      () => [],
    );
// o treino só aparece nos dias fixos entre a semana em que começa e a em que termina (programa com prazo)
const treinoVale = (t, semana) => !semana || ((!t.inicio || semana >= t.inicio) && (!t.fim || semana <= t.fim));
/** onde o treino cai naquela semana: [{ orig: dia fixo, dia: dia daquela semana, avulso }] (0 = segunda) */
const diasNaSemana = (t, mov, semana, avul) => [
  ...(treinoVale(t, semana) ? t.dias || [] : []).map((d) => {
    const m = (mov || []).find((x) => x.treino_id === t.id && x.de === d && (!semana || x.semana === semana));
    return { orig: d, dia: m ? m.para : d };
  }),
  ...(avul || [])
    .filter((a) => a.treino_id === t.id && (!semana || a.semana === semana))
    .map((a) => ({ orig: a.dia, dia: a.dia, avulso: true })),
];
const treinoNoDia = (t, i, mov, semana, avul) => diasNaSemana(t, mov, semana, avul).some((x) => x.dia === i);
const faseDaSemana = (alunoId, semana) =>
  sb
    .from('nx_forca_fases')
    .select('fase')
    .eq('aluno_id', alunoId)
    .eq('semana', semana)
    .maybeSingle()
    .then(
      (r) => (r.data && r.data.fase) || null,
      () => null,
    );
const faseCardHTML = (f, extra = '') => {
  const x = FASES_F[f];
  if (!x) return '';
  return `<div class="fase-card" style="--fc:${x.cor}"><div class="fase-l"><span class="fase-c">${x.c}</span></div><div class="grow" style="min-width:0"><span class="tiny dim">Semana de</span><b>${x.n}</b><div class="fase-meta"><span>${x.reps}</span><span>${x.desc2}</span></div><p class="small muted">${x.desc}</p>${extra}</div></div>`;
};
// PSR: percepção subjetiva de recuperação (Laurent et al., 2011), 0 a 10, antes do treino
const PSR_TXT = (n) =>
  n == null
    ? ''
    : n <= 1
      ? 'Muito cansado'
      : n <= 3
        ? 'Mal recuperado'
        : n <= 5
          ? 'Um pouco recuperado'
          : n <= 7
            ? 'Recuperado'
            : n <= 9
              ? 'Bem recuperado'
              : 'Totalmente recuperado';
const psrCor = (n) =>
  n == null ? 'var(--dim)' : n <= 3 ? '#ff8a8a' : n <= 5 ? '#ffcf5c' : n <= 7 ? '#46d6ff' : '#3ddc97';
// carga interna da sessão (Foster, 2001): PSE da sessão × duração em minutos, em unidades arbitrárias (UA)
const cargaSessao = (pse, min) => (pse == null || !min ? null : Math.round(pse * Math.min(min, 240)));
async function ultimasCargasFase(alunoId, exIds, fase) {
  if (!fase || !exIds.length) return {};
  const { data } = await sb
    .from('nx_registros')
    .select('exercicio_id,carga_kg,reps,criado_em')
    .eq('aluno_id', alunoId)
    .eq('fase', fase)
    .in('exercicio_id', exIds)
    .not('carga_kg', 'is', null)
    .order('criado_em', { ascending: false })
    .limit(300)
    .then(
      (r) => r,
      () => ({ data: [] }),
    );
  const out = {};
  (data || []).forEach((r) => {
    if (!out[r.exercicio_id]) out[r.exercicio_id] = r;
  });
  return out;
}
// painel do treinador: carga semanal de força + corrida, PSR, PSE e cargas por fase
async function metricasForcaHTML(alunoId, semanaRef, sess) {
  const ini = somaDias(semanaRef, -49);
  const [corr, fases, regs] = await Promise.all([
    sb
      .from('nx_corridas')
      .select('data,duracao_s,rpe')
      .eq('aluno_id', alunoId)
      .gte('data', ini)
      .then(
        (r) => r.data || [],
        () => [],
      ),
    sb
      .from('nx_forca_fases')
      .select('semana,fase')
      .eq('aluno_id', alunoId)
      .gte('semana', ini)
      .then(
        (r) => r.data || [],
        () => [],
      ),
    sb
      .from('nx_registros')
      .select('exercicio_id,exercicio_nome,carga_kg,fase,criado_em')
      .eq('aluno_id', alunoId)
      .not('fase', 'is', null)
      .not('carga_kg', 'is', null)
      .order('criado_em', { ascending: false })
      .limit(800)
      .then(
        (r) => r.data || [],
        () => [],
      ),
  ]);
  const semanas = Array.from({ length: 8 }, (_, i) => somaDias(semanaRef, -7 * (7 - i)));
  const semDe = (iso) => isoDia(inicioSemana(new Date(iso)));
  const faseDe = Object.fromEntries(fases.map((f) => [f.semana, f.fase]));
  const W = semanas.map((k) => {
    const ss = sess.filter((x) => x.finalizado_em && semDe(x.iniciado_em) === k);
    const cc = corr.filter((c) => semDe(c.data) === k);
    const uaF = ss.reduce((a, x) => a + (cargaSessao(x.esforco, minutosSessao(x)) || 0), 0);
    const uaC = cc.reduce((a, c) => a + (cargaSessao(c.rpe, Math.round((c.duracao_s || 0) / 60)) || 0), 0);
    const psr = ss.filter((x) => x.psr != null).map((x) => x.psr),
      pse = [
        ...ss.filter((x) => x.esforco != null).map((x) => x.esforco),
        ...cc.filter((c) => c.rpe != null).map((c) => c.rpe),
      ];
    return {
      k,
      uaF,
      uaC,
      tot: uaF + uaC,
      nF: ss.length,
      nC: cc.length,
      psr: psr.length ? psr.reduce((a, b) => a + b, 0) / psr.length : null,
      pse: pse.length ? pse.reduce((a, b) => a + b, 0) / pse.length : null,
      fase: faseDe[k] || null,
    };
  });
  const atual = W[W.length - 1],
    cron = W.slice(-5, -1).filter((w) => w.tot > 0);
  // mesmo cálculo do alerta de carga: últimos 7 dias x média das 4 semanas anteriores
  const acwr = calcCarga(corr, sess, Math.min(Date.now(), dia(somaDias(semanaRef, 7)).getTime())).acwr;
  const acwrTag = acwr == null ? '' : acwr > 1.5 ? 'err' : acwr > 1.3 ? 'warn' : acwr < 0.8 ? 'warn' : 'ok';
  const mx = Math.max(1, ...W.map((w) => w.tot));
  const barras = W.map((w) => {
    const fx = FASES_F[w.fase];
    return `<div class="mf-col ${w.k === semanaRef ? 'on' : ''}" title="${fmtCurto(w.k)}: força ${w.uaF} UA · corrida ${w.uaC} UA"><div class="mf-bar"><i class="c" style="height:${(w.uaC / mx) * 100}%"></i><i class="f" style="height:${(w.uaF / mx) * 100}%"></i></div><span class="mf-fase" ${fx ? `style="background:${fx.cor}"` : ''}>${fx ? fx.c : '–'}</span><small>${fmtCurto(w.k)}</small></div>`;
  }).join('');
  // última carga de cada exercício em cada fase
  const porEx = new Map();
  regs.forEach((r) => {
    const k = r.exercicio_id || r.exercicio_nome;
    if (!porEx.has(k)) porEx.set(k, { nome: r.exercicio_nome || 'Exercício', ult: r.criado_em, f: {} });
    const e = porEx.get(k);
    if (!e.f[r.fase]) e.f[r.fase] = r;
  });
  const exs = [...porEx.values()].slice(0, 10);
  const tabela = exs.length
    ? `<div class="mf-tab"><div class="mf-tr mf-th"><span>Exercício</span>${FASES_BASE.map((k) => FASES_F[k])
        .map((x) => `<span style="color:${x.cor}">${x.c}</span>`)
        .join(
          '',
        )}</div>${exs.map((e) => `<div class="mf-tr"><span class="ellip">${esc(e.nome)}</span>${FASES_BASE.map((f) => `<span>${e.f[f] ? `<b>${fN(+e.f[f].carga_kg)}</b>` : '<em>–</em>'}</span>`).join('')}</div>`).join('')}</div><p class="tiny dim" style="margin-top:6px">Última carga (kg) de cada exercício em cada fase: R resistência, H hipertrofia, F força, P potência.</p>`
    : '<p class="small muted">As cargas por fase aparecem aqui quando o aluno registrar treinos em semanas com fase definida.</p>';
  return `<div class="card mf-card"><div class="row between" style="gap:8px;flex-wrap:wrap"><b>Métricas da semana</b><span class="tiny dim">força + corrida</span></div>
    <div class="mf-kpis">
      <div><span>PSR antes do treino</span><b style="color:${psrCor(atual.psr)}">${atual.psr == null ? '–' : f1(atual.psr)}</b><small>${atual.psr == null ? 'sem registro' : PSR_TXT(Math.round(atual.psr))}</small></div>
      <div><span>PSE média</span><b style="color:${rpeCor(atual.pse == null ? null : Math.round(atual.pse))}">${atual.pse == null ? '–' : f1(atual.pse)}</b><small>${atual.nF} força · ${atual.nC} corrida</small></div>
      <div><span>Carga da semana</span><b>${atual.tot || '–'}</b><small>${atual.tot ? `${atual.uaF} força · ${atual.uaC} corrida (UA)` : 'PSE × minutos'}</small></div>
      <div><span>Aguda : crônica</span><b>${acwr == null ? '–' : f1(acwr) + 'x'}</b><small>${acwr == null ? 'precisa de mais semanas' : `<span class="tag ${acwrTag}">${acwr > 1.5 ? 'pico de carga' : acwr > 1.3 ? 'subiu rápido' : acwr < 0.8 ? 'abaixo do habitual' : 'faixa segura'}</span>`}</small></div>
    </div>
    <div class="mf-graf"><div class="mf-cols">${barras}</div><div class="mf-leg"><span><i class="f"></i>Força</span><span><i class="c"></i>Corrida</span><span class="dim">letra = fase da semana</span></div></div>
    <details class="mf-det"><summary>Cargas por fase</summary>${tabela}</details>
    <p class="tiny dim" style="margin-top:8px">Carga da sessão = PSE × minutos (Foster, 2001). Aguda : crônica = semana atual ÷ média das 4 anteriores, para acompanhar a tendência; nos estudos mais recentes ela não previu lesão sozinha (Impellizzeri et al. 2020; Frandsen et al. 2025). Na corrida, o que mais pesa é não fazer um treino mais de 10% maior que o mais longo dos últimos 30 dias.</p></div>`;
}

/* termômetro: cansaço e sono (0 bom · 1 médio · 2 ruim) */
const CORPO = {
  cansaco: ['Cansaço', ['Normal', 'Cansado', 'Muito cansado']],
  sono: ['Sono da última noite', ['Bom', 'Regular', 'Ruim']],
};
const corpoTags = (x) =>
  [
    // valor fora de 0 a 2 (dado antigo ou importado) não derruba a tela: só não mostra a etiqueta
    CORPO.cansaco[1][x.cansaco] && x.cansaco
      ? `<span class="tag ${x.cansaco === 2 ? 'warn' : ''}">${CORPO.cansaco[1][x.cansaco]}</span>`
      : '',
    CORPO.sono[1][x.sono] && x.sono
      ? `<span class="tag ${x.sono === 2 ? 'warn' : ''}">Sono ${CORPO.sono[1][x.sono].toLowerCase()}</span>`
      : '',
  ].join('');
function corpoHTML(v = {}) {
  return `<div class="corpo">${Object.entries(CORPO)
    .map(
      ([k, [t, ops]]) =>
        `<div class="corpo-l"><span>${t}</span><div class="seg sm" data-corpo="${k}">${ops.map((o, i) => `<button type="button" data-v="${i}" class="${v[k] === i ? 'on' + (i === 2 ? ' alert' : '') : ''}">${o}</button>`).join('')}</div></div>`,
    )
    .join('')}</div>`;
}
function bindCorpo(root, v) {
  root.querySelectorAll('[data-corpo]').forEach(
    (g) =>
      (g.onclick = (e) => {
        const b = e.target.closest('[data-v]');
        if (!b) return;
        const k = g.dataset.corpo,
          n = +b.dataset.v;
        v[k] = v[k] === n ? null : n;
        g.querySelectorAll('button').forEach((x) => {
          const on = +x.dataset.v === v[k];
          x.classList.toggle('on', on);
          x.classList.toggle('alert', on && v[k] === 2);
        });
      }),
  );
}
function abrirCheckin(t, itens, st, key, fase) {
  let esforco = null,
    dor = false;
  const corpo = {};
  openSheet(
    `
    <div id="ck-1"><p class="eyebrow center">Treino finalizado</p><div class="h2 center" style="margin-top:4px">Qual foi o esforço do treino?</div>
      ${esforcoHTML(null)}
      <button class="btn block" id="ck-prox">Próximo</button>
      <button class="btn ghost block" data-close style="margin-top:8px">Voltar ao treino</button></div>
    <div id="ck-2" hidden><button type="button" class="back" id="ck-volta" style="background:none;border:0;padding:0">${I.back} Esforço</button>
    <p class="eyebrow" style="margin-top:8px">Check-in</p><div class="h2" style="margin-top:4px">E o corpo, como está?</div>
    <div style="margin-top:16px"><span class="small muted" style="font-weight:700">Sentiu alguma dor?</span>
      <div class="seg" style="margin-top:8px"><button type="button" class="on" data-dor="0">Não</button><button type="button" data-dor="1">Sim</button></div>
      <input class="input" id="dor-local" placeholder="Onde? Ex.: joelho direito" style="margin-top:12px" hidden></div>
    ${corpoHTML()}
    <label class="field" style="margin-top:16px"><span>Quer deixar um recado pro treinador? (opcional)</span><textarea class="textarea" id="coment" placeholder="Ex.: senti o ombro no supino"></textarea></label>
    <button class="btn block" id="salvar-sessao">Salvar treino ${I.check}</button></div>`,
    (root) => {
      bindEsforco(root, (n) => {
        esforco = n;
      });
      passosCheckin(root, () => esforco);
      root.querySelectorAll('[data-dor]').forEach(
        (b) =>
          (b.onclick = () => {
            dor = b.dataset.dor === '1';
            root.querySelectorAll('[data-dor]').forEach((x) => x.classList.toggle('on', x === b));
            b.classList.toggle('alert', dor);
            root.querySelector('#dor-local').hidden = !dor;
          }),
      );
      bindCorpo(root, corpo);
      root.querySelector('#salvar-sessao').onclick = async (e) => {
        if (esforco == null) return toast('Escolha o esforço de 0 a 10.', true);
        const btn = e.currentTarget;
        btn.disabled = true;
        const comentario = root.querySelector('#coment').value.trim() || null;
        const { data: ses, error } = await sb
          .from('nx_sessoes')
          .insert({
            org_id: S.org.id,
            aluno_id: S.user.id,
            treino_id: t.id,
            treino_titulo: t.titulo,
            iniciado_em: st.ini || new Date().toISOString(),
            finalizado_em: new Date().toISOString(),
            itens_feitos: st.feitos,
            total_itens: itens.length,
            esforco,
            dor,
            dor_local: dor ? root.querySelector('#dor-local').value.trim() || null : null,
            comentario,
            cansaco: corpo.cansaco ?? null,
            sono: corpo.sono ?? null,
            psr: st.psr ?? null,
            fase: fase || null,
          })
          .select('id')
          .single();
        if (error || !ses) {
          btn.disabled = false;
          return toast('Não foi possível salvar. Verifique a internet.', true);
        }
        const regs = itens
          .map((it) => ({
            org_id: S.org.id,
            aluno_id: S.user.id,
            sessao_id: ses.id,
            treino_item_id: String(it.id).startsWith('sem-') ? null : it.id,
            exercicio_id: it.exercicio_id,
            exercicio_nome: (it.nx_exercicios || {}).nome || null,
            // carga só preenchida pela sugestão, num exercício que ele não fez, não vira registro
            carga_kg: st.pre[it.id] && !st.feitos.includes(it.id) ? null : numCarga(st.cargas[it.id]),
            reps: (it._presc && it._presc.reps) || it.repeticoes || null,
            reps_feitas: parseInt(st.repsf[it.id], 10) > 0 ? Math.min(100, parseInt(st.repsf[it.id], 10)) : null,
            rir: st.rir[it.id] ?? null,
            feito: st.feitos.includes(it.id),
            fase: fase || null,
          }))
          .map((r) => ({
            ...r,
            // RM só sai de série perto da falha (não da potência nem da semana leve, que param bem antes)
            rm_est:
              r.rir != null && !['potencia', 'deload'].includes(fase)
                ? rmEstimado(r.carga_kg, r.reps_feitas, r.rir)
                : null,
          }))
          .filter((r) => r.feito || r.carga_kg != null);
        if (regs.length) await sb.from('nx_registros').insert(regs);
        notificar('checkin', ses.id);
        const novasCargas = regs.filter((r) => r.carga_kg != null).length;
        const ua = cargaSessao(esforco, minutos(st.ini || new Date().toISOString(), new Date().toISOString()));
        store.del(key);
        closeSheet();
        $app.innerHTML = `<section class="login center"><div class="slashes" style="justify-content:center;margin:0 auto 18px"><i></i><i></i><i></i></div><h1 class="h1">Treino concluído!</h1><p class="muted" style="margin:10px 0 6px">Seu treinador já recebeu o seu check-in.</p>${ua ? `<p class="small" style="margin-bottom:6px">Carga da sessão: <b>${ua} UA</b> <span class="dim">(esforço ${esforco} × ${minutos(st.ini || new Date().toISOString(), new Date().toISOString())} min)</span></p>` : ''}${novasCargas ? `<p class="small" style="margin-bottom:24px">${novasCargas} carga${novasCargas > 1 ? 's' : ''} registrada${novasCargas > 1 ? 's' : ''} na sua evolução.</p>` : '<div style="height:18px"></div>'}<a class="btn" href="#/">Voltar ao início</a><a class="btn ghost" href="#/historico/cargas" style="margin-top:12px">Ver minha evolução</a><button class="btn ghost" id="card-ses" style="margin-top:12px">${COMPART_IC} Compartilhar o treino</button></section>`;
        document.getElementById('card-ses').onclick = () => abrirCardForca(ses.id);
      };
    },
  );
}

/* ================= EVOLUÇÃO: cargas, avaliações e conversa ================= */
const num = (v) => {
  if (v === '' || v == null) return null;
  const n = +String(v).replace(',', '.');
  return isFinite(n) ? n : null;
};
// altura: a pessoa digita em metros (1,75); o banco e os cálculos seguem em cm (175)
const altCm = (v) => {
  const n = num(v);
  if (n == null) return null;
  return n < 3 ? Math.round(n * 100) : Math.round(n);
};
const altM = (cm) => (cm == null || cm === '' ? '' : (num(cm) / 100).toFixed(2).replace('.', ','));
const f1 = (n, d = 1) => (n == null || !isFinite(n) ? '–' : (+n).toFixed(d).replace('.', ','));
const fN = (n, d = 1) => f1(n, Math.abs((Math.round(n * 10 ** d) / 10 ** d) % 1) < 1e-9 ? 0 : d);
const dia = (d) => new Date(String(d).length === 10 ? d + 'T12:00:00' : d);
const fmtDia = (d) =>
  dia(d)
    .toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
    .replace(/ de /g, ' ')
    .replace('.', '');
const fmtCurto = (d) => dia(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const hojeISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};
const somaDias = (iso, n) => {
  const d = dia(iso);
  d.setDate(d.getDate() + n);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

/** gráfico de linha em SVG (mini = sparkline) */
function grafico(pts, { mini = false, unid = '', dec = 1, fmt = null } = {}) {
  if (!pts.length) return '';
  const W = mini ? 120 : 320,
    H = mini ? 38 : 140,
    pl = mini ? 3 : 10,
    pr = mini ? 3 : 10,
    pt = mini ? 5 : 22,
    pb = mini ? 5 : 22;
  const ys = pts.map((p) => p.y);
  let lo = Math.min(...ys),
    hi = Math.max(...ys);
  if (hi - lo < 1e-9) {
    lo -= 1;
    hi += 1;
  }
  const pad = (hi - lo) * 0.15;
  lo -= pad;
  hi += pad;
  const X = (i) => (pts.length === 1 ? W / 2 : pl + (i * (W - pl - pr)) / (pts.length - 1));
  const Y = (v) => pt + ((hi - v) * (H - pt - pb)) / (hi - lo);
  const line = pts.map((p, i) => `${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  const gid = 'g' + Math.random().toString(36).slice(2, 8);
  let s = `<svg class="chart${mini ? ' mini' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de evolução">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--acc)" stop-opacity=".28"/><stop offset="1" style="stop-color:var(--acc)" stop-opacity="0"/></linearGradient></defs>`;
  if (!mini) s += `<line x1="${pl}" x2="${W - pr}" y1="${H - pb}" y2="${H - pb}" style="stroke:var(--line2)"/>`;
  if (pts.length > 1)
    s += `<polygon points="${X(0).toFixed(1)},${H - pb} ${line} ${X(pts.length - 1).toFixed(1)},${H - pb}" fill="url(#${gid})"/><polyline points="${line}" fill="none" style="stroke:var(--acc)" stroke-width="${mini ? 2 : 2.5}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
  const iMax = ys.indexOf(Math.max(...ys));
  pts.forEach((p, i) => {
    const last = i === pts.length - 1;
    if (mini) {
      if (last) s += `<circle cx="${X(i)}" cy="${Y(p.y)}" r="3" style="fill:var(--acc)"/>`;
      return;
    }
    s += `<circle cx="${X(i)}" cy="${Y(p.y)}" r="${last ? 4.5 : 3}" style="fill:${last ? 'var(--acc)' : 'var(--bg2)'};stroke:var(--acc)" stroke-width="2"/>`;
    if (pts.length <= 8 || last || i === 0 || i === iMax)
      s += `<text x="${X(i)}" y="${Y(p.y) - 9}" text-anchor="middle" class="cv">${fmt ? fmt(p.y) : f1(p.y, p.y % 1 ? dec : 0) + unid}</text>`;
  });
  if (!mini) {
    s += `<text x="${X(0)}" y="${H - 6}" text-anchor="${pts.length === 1 ? 'middle' : 'start'}" class="cx">${esc(pts[0].x)}</text>`;
    if (pts.length > 1)
      s += `<text x="${X(pts.length - 1)}" y="${H - 6}" text-anchor="end" class="cx">${esc(pts[pts.length - 1].x)}</text>`;
  }
  return s + '</svg>';
}

/* ---------- cargas ---------- */
async function buscarRegistros(alunoId) {
  const { data, error } = await sb
    .from('nx_registros')
    .select('exercicio_id,exercicio_nome,carga_kg,reps,criado_em,sessao_id')
    .eq('aluno_id', alunoId)
    .not('carga_kg', 'is', null)
    .order('criado_em')
    .limit(3000);
  if (error) throw error;
  return data || [];
}
function agruparCargas(regs) {
  const m = new Map();
  regs.forEach((r) => {
    const k = r.exercicio_id || r.exercicio_nome;
    if (!m.has(k)) m.set(k, { nome: r.exercicio_nome || 'Exercício', regs: [] });
    const g = m.get(k);
    if (r.exercicio_nome) g.nome = r.exercicio_nome;
    g.regs.push(r);
  });
  return [...m.values()]
    .map((g) => {
      const porSes = new Map();
      g.regs.forEach((r) => {
        const k = r.sessao_id || r.criado_em;
        const c = porSes.get(k);
        if (!c || +r.carga_kg > +c.carga_kg) porSes.set(k, r);
      });
      const pts = [...porSes.values()].sort((a, b) => (a.criado_em < b.criado_em ? -1 : 1));
      const ys = pts.map((p) => +p.carga_kg);
      const melhor = Math.max(...ys);
      const antes = pts.filter((p) => diasDesde(p.criado_em) >= 30).map((p) => +p.carga_kg);
      const recorde =
        pts.length > 1 &&
        diasDesde(pts[ys.lastIndexOf(melhor)].criado_em) < 30 &&
        (!antes.length || melhor > Math.max(...antes));
      return {
        ...g,
        pts,
        ultima: ys[ys.length - 1],
        primeira: ys[0],
        melhor,
        recorde,
        quando: pts[pts.length - 1].criado_em,
      };
    })
    .sort((a, b) => (a.quando < b.quando ? 1 : -1));
}
function deltaTag(d, bom = 'up', unid = '', dec = 1) {
  if (d == null || !isFinite(d) || Math.abs(d) < 0.05) return '<span class="delta">=</span>';
  const cls = bom === 'up' ? (d > 0 ? 'good' : 'bad') : bom === 'down' ? (d < 0 ? 'good' : 'bad') : '';
  return `<span class="delta ${cls}">${d > 0 ? '▲ +' : '▼ '}${fN(Math.abs(d), dec)}${unid}</span>`;
}
function cargasHTML(grupos, staff) {
  if (!grupos.length)
    return `<div class="empty"><div class="h3">Nenhuma carga registrada ainda</div><p class="small">${staff ? 'Quando o aluno anotar a carga durante o treino, a evolução aparece aqui.' : 'Durante o treino, anote a carga que você usou em cada exercício. A sua evolução aparece aqui.'}</p></div>`;
  const rec = grupos.filter((g) => g.recorde).length;
  const subiu = grupos.filter((g) => g.ultima > g.primeira).length;
  return `<div class="stats"><div class="stat"><b>${grupos.length}</b><span>exercícios acompanhados</span></div><div class="stat"><b>${subiu}</b><span>com carga maior que no início</span></div><div class="stat"><b style="color:${rec ? 'var(--acc)' : 'inherit'}">${rec}</b><span>recordes nos últimos 30 dias</span></div></div>
    <div class="cols" style="margin-top:12px">${grupos
      .map(
        (g, i) => `
    <button type="button" class="card tap lift" data-lift="${i}">
      <div class="grow" style="min-width:0">
        <b class="lift-t">${esc(g.nome)}</b>
        <div class="lift-n"><b>${fmtKg(g.ultima)}</b>${g.pts.length > 1 ? deltaTag(g.ultima - g.primeira, 'up', ' kg') : ''}</div>
        ${g.recorde ? '<span class="tag acc" style="margin-bottom:4px">recorde recente</span><br>' : ''}<span class="tiny dim">melhor ${fmtKg(g.melhor)} · ${g.pts.length} ${g.pts.length === 1 ? 'treino' : 'treinos'} · ${quando(g.quando)}</span>
      </div>
      ${
        g.pts.length > 1
          ? grafico(
              g.pts.map((p) => ({ x: fmtCurto(p.criado_em), y: +p.carga_kg })),
              { mini: true },
            )
          : '<span class="tiny dim" style="flex:none">1º registro</span>'
      }
    </button>`,
      )
      .join('')}</div>`;
}
function bindCargas(root, grupos) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lift]');
    if (!b) return;
    const g = grupos[+b.dataset.lift];
    openSheet(`<p class="eyebrow">Evolução de carga</p><div class="h2" style="margin-top:4px">${esc(g.nome)}</div>
      <div class="row" style="gap:8px;margin:12px 0;flex-wrap:wrap"><span class="tag acc">atual ${fmtKg(g.ultima)}</span><span class="tag">melhor ${fmtKg(g.melhor)}</span><span class="tag">início ${fmtKg(g.primeira)}</span></div>
      <div class="card" style="padding:12px 8px">${grafico(
        g.pts.map((p) => ({ x: fmtCurto(p.criado_em), y: +p.carga_kg })),
        { unid: '' },
      )}</div>
      <div class="section" style="margin-top:16px"><span class="small muted" style="font-weight:700">Registros</span>
      <div class="tbl" style="margin-top:8px">${[...g.pts]
        .reverse()
        .map(
          (p, i, arr) =>
            `<div><span>${fmtDia(p.criado_em)}</span><span class="dim">${p.reps ? esc(p.reps) + ' reps' : ''}</span><b>${fmtKg(p.carga_kg)}</b>${arr[i + 1] ? deltaTag(+p.carga_kg - +arr[i + 1].carga_kg, 'up', '') : '<span></span>'}</div>`,
        )
        .join('')}</div></div>
      <button class="btn ghost block" data-close style="margin-top:16px">Fechar</button>`);
  });
}
