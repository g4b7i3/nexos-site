/* Nexos App · Relatório mensal, planilha do treinador, editor de treino, provas e polimento, calendário e painel de corrida.
   Parte 18 de 31: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo. */
'use strict';

/* ---------- relatório mensal do aluno (PDF para mandar no WhatsApp) ---------- */
async function relatorioMes(alunoId, box, staff, m) {
  const st = S.cache.relM || (S.cache.relM = { comp: compDe(), msg: '' });
  // o rascunho é de um aluno só: ao abrir outro aluno, os textos e as escolhas do anterior não podem vir junto
  if (st.aluno !== alunoId) {
    const veioDaLista = st.aluno === undefined && st.comp !== compDe();
    st.aluno = alunoId;
    st.txt = {};
    st.enxuto = {};
    // equipe: abre direto no mês que o aluno está esperando (pediu o relatório e ainda não recebeu)
    if (staff && !veioDaLista && typeof relmesMesPendente === 'function') {
      const pend = await relmesMesPendente(alunoId).catch(() => null);
      st.comp = pend || compDe();
    }
  }
  st.txt = st.txt || {};
  st.enxuto = st.enxuto || {};
  const [y, mm] = st.comp.split('-').map(Number);
  const ini = isoDia(new Date(y, mm - 1, 1, 12)),
    fim = isoDia(new Date(y, mm, 0, 12));
  const iniAnt = isoDia(new Date(y, mm - 2, 1, 12)),
    fimAnt = isoDia(new Date(y, mm - 1, 0, 12));
  box.innerHTML = esqBloco();
  const ate = (d) => d + 'T23:59:59';
  const [corrs, corrsAnt, sess, sessAnt, plano, regs, provas, pronts, resT, provaProx] = await Promise.all([
    sb
      .from('nx_corridas')
      .select(
        'data,tipo,distancia_m,duracao_s,plano_id,dor,dor_local,visto_treinador,comentario_treinador,rpe,fc_media,avulsa',
      )
      .eq('aluno_id', alunoId)
      .gte('data', ini)
      .lte('data', ate(fim))
      .order('data')
      .then((r) => (r.data || []).filter(ehCorr))
      .catch(() => []),
    sb
      .from('nx_corridas')
      .select('data,tipo,distancia_m,duracao_s')
      .eq('aluno_id', alunoId)
      .gte('data', iniAnt)
      .lte('data', ate(fimAnt))
      .then((r) => (r.data || []).filter(ehCorr))
      .catch(() => []),
    sb
      .from('nx_sessoes')
      .select('iniciado_em,finalizado_em,treino_titulo,dor,dor_local,visto_treinador')
      .eq('aluno_id', alunoId)
      .not('finalizado_em', 'is', null)
      .gte('iniciado_em', ini)
      .lte('iniciado_em', ate(fim))
      .then((r) => r.data || [])
      .catch(() => []),
    sb
      .from('nx_sessoes')
      .select('iniciado_em')
      .eq('aluno_id', alunoId)
      .not('finalizado_em', 'is', null)
      .gte('iniciado_em', iniAnt)
      .lte('iniciado_em', ate(fimAnt))
      .then((r) => r.data || [])
      .catch(() => []),
    sb
      .from('nx_plano_corrida')
      .select('id,data,tipo,liberado')
      .eq('aluno_id', alunoId)
      .gte('data', ini)
      .lte('data', fim)
      .then((r) => (r.data || []).filter((p) => !semCorrida(p) && p.liberado !== false))
      .catch(() => []),
    sb
      .from('nx_registros')
      .select('exercicio_nome,carga_kg,criado_em')
      .eq('aluno_id', alunoId)
      .not('carga_kg', 'is', null)
      .lte('criado_em', ate(fim))
      .order('criado_em')
      .limit(3000)
      .then((r) => r.data || [])
      .catch(() => []),
    sb
      .from('nx_participacoes')
      .select('titulo,data,distancia')
      .eq('aluno_id', alunoId)
      .gte('data', ini)
      .lte('data', fim)
      .then((r) => r.data || [])
      .catch(() => []),
    sb
      .from('nx_prontidao')
      .select('dia,total')
      .eq('aluno_id', alunoId)
      .gte('dia', ini)
      .lte('dia', fim)
      .then((r) => r.data || [])
      .catch(() => []),
    // texto do treinador para o mês (o aluno só recebe depois de enviado)
    sb
      .from('nx_resumos')
      .select('*')
      .eq('aluno_id', alunoId)
      .eq('mes', ini)
      .maybeSingle()
      .then((r) => r.data || null)
      .catch(() => null),
    sb
      .from('nx_participacoes')
      .select('titulo,data,distancia')
      .eq('aluno_id', alunoId)
      .gt('data', fim)
      .order('data')
      .limit(1)
      .then((r) => (r.data || [])[0] || null)
      .catch(() => null),
  ]);
  // aluno de corrida com outro treinador na musculação: este resumo é só de corrida (a força fica no do treinador dela)
  const soCorrida =
    faz('corrida', m) && !!m.treinador_forca_id && m.treinador_forca_id !== (m.treinador_corrida_id || m.treinador_id);
  if (soCorrida) {
    sess.length = 0;
    sessAnt.length = 0;
  }
  // entrou na Nexos com o mês anterior já andando (mais de 7 dias): a comparação com ele não vale, e sai da tela
  const entrou = m && m.criado_em ? isoDia(m.criado_em) : null,
    entrouTxt = entrou ? fmtCurto(entrou + 'T12:00:00') : '';
  const semAnt = !!entrou && entrou > somaDias(iniAnt, 7);
  if (semAnt) {
    corrsAnt.length = 0;
    sessAnt.length = 0;
  }
  const avisoEntrada = !entrou
    ? ''
    : entrou > fim
      ? `Este mês é anterior à entrada na Nexos (${entrouTxt}).`
      : entrou >= ini
        ? `Primeiro mês na Nexos (entrada em ${entrouTxt}): os números contam a partir desse dia e não há mês anterior para comparar.`
        : semAnt
          ? `Sem comparação com o mês anterior: a entrada na Nexos foi em ${entrouTxt}, com aquele mês já andando.`
          : '';
  const km = corrs.reduce((a, c) => a + c.distancia_m, 0) / 1000,
    kmAnt = corrsAnt.reduce((a, c) => a + c.distancia_m, 0) / 1000;
  const diasT = new Set([...corrs.map((c) => isoDia(c.data)), ...sess.map((x) => isoDia(x.iniciado_em))]).size;
  const diasAnt = new Set([...corrsAnt.map((c) => isoDia(c.data)), ...sessAnt.map((x) => isoDia(x.iniciado_em))]).size;
  // previstos só até hoje (no mês atual os dias que ainda não chegaram não contam). Feito segue a regra única do app
  // (planilhaFeitos): corrida ligada ao treino ou, sem ligação, corrida não avulsa no mesmo dia
  const planoAte = plano.filter((p) => p.data <= hojeISO());
  const feitosPl = planilhaFeitos(planoAte, corrs, isoDia).length;
  const ader = planoAte.length ? Math.round((feitosPl / planoAte.length) * 100) : null;
  // km e pace por semana do mês
  const semanas = [];
  for (let d = inicioSemana(dia(ini)); isoDia(d) <= fim; d.setDate(d.getDate() + 7)) semanas.push(isoDia(d));
  const porSem = semanas.map((s0) => {
    const s1 = isoDia(dia(s0).getTime() + 6 * 864e5);
    const l = corrs.filter((c) => isoDia(c.data) >= s0 && isoDia(c.data) <= s1);
    const dist = l.reduce((a, c) => a + c.distancia_m, 0);
    const t = l
      .filter((c) => c.distancia_m >= 2500)
      .reduce((a, c) => [a[0] + c.duracao_s, a[1] + c.distancia_m], [0, 0]);
    return { s0, km: dist / 1000, pace: t[1] ? t[0] / (t[1] / 1000) : null };
  });
  const maxKm = Math.max(5, ...porSem.map((x) => x.km));
  const longa = corrs.reduce((a, c) => (!a || c.distancia_m > a.distancia_m ? c : a), null);
  const rapida = corrs
    .filter((c) => c.distancia_m >= 3000)
    .reduce((a, c) => (!a || paceDe(c) < paceDe(a) ? c : a), null);
  // cargas: melhor carga no mês x antes do mês
  const porEx = {};
  regs.forEach((r) => {
    if (!r.criado_em) return;
    const n = r.exercicio_nome || 'Exercício';
    const e = (porEx[n] = porEx[n] || { antes: 0, mes: 0, vezes: 0 });
    const c = +r.carga_kg || 0;
    if (isoDia(r.criado_em) >= ini) {
      e.mes = Math.max(e.mes, c);
      e.vezes++;
    } else e.antes = Math.max(e.antes, c);
  });
  const cargas = Object.entries(porEx)
    .filter(([, e]) => e.mes > 0)
    .sort((a, b) => b[1].mes - b[1].antes - (a[1].mes - a[1].antes) || b[1].vezes - a[1].vezes)
    .slice(0, 5);
  // resumo do mês: dores, feedbacks, prontidão e as sugestões de pontos fortes e do que melhorar
  const paceMedio = (l) => {
    const t = l
      .filter((c) => c.distancia_m >= 2500 && c.duracao_s && c.tipo !== 'caminhada')
      .reduce((a, c) => [a[0] + c.duracao_s, a[1] + c.distancia_m], [0, 0]);
    return t[1] ? t[0] / (t[1] / 1000) : null;
  };
  const dores = [
    ...corrs.filter((c) => c.dor).map((c) => ({ data: c.data, local: c.dor_local || '' })),
    ...sess.filter((x) => x.dor).map((x) => ({ data: x.iniciado_em, local: x.dor_local || '' })),
  ].sort((a, b) => (a.data < b.data ? -1 : 1));
  const vistos = corrs.filter((c) => c.visto_treinador).length + sess.filter((x) => x.visto_treinador).length;
  const coments = corrs.filter((c) => c.comentario_treinador);
  const pront = pronts.length
    ? { media: pronts.reduce((a, x) => a + (+x.total || 0), 0) / pronts.length, dias: pronts.length }
    : null;
  // intensidade de cada corrida: tipo do treino da planilha, depois a percepção de esforço, depois a FC média
  const perfilR = perfilCorrida(m);
  const fcMax = perfilR.fcMax;
  const FORTES = ['intervalado', 'tiros', 'fartlek', 'ritmo', 'prova', 'teste'];
  const LEVES = ['rodagem', 'longao', 'regenerativo'];
  const intDe = (c) => {
    const pl = plano.find((p) => p.id === c.plano_id) || plano.find((p) => p.data === isoDia(c.data));
    if (pl && FORTES.includes(pl.tipo)) return 'forte';
    if (c.rpe != null) return c.rpe <= 4 ? 'leve' : c.rpe <= 6 ? 'mod' : 'forte';
    if (c.fc_media && fcMax) {
      const f = c.fc_media / fcMax;
      return f < 0.8 ? 'leve' : f < 0.88 ? 'mod' : 'forte';
    }
    if (pl && LEVES.includes(pl.tipo)) return 'leve';
    return c.tipo === 'caminhada' ? 'leve' : null;
  };
  const inten = resumoIntensidade(corrs.map((c) => ({ min: (c.duracao_s || 0) / 60, int: intDe(c) })));
  const sug = resumoSugestoes({
    leve: inten ? inten.leve : null,
    fC: faz('corrida', m),
    fM: faz('musculacao', m) && !soCorrida,
    km,
    kmAnt,
    corridas: corrs.length,
    previstos: planoAte.length,
    feitosPl,
    ader,
    paceMes: paceMedio(corrs),
    paceAnt: paceMedio(corrsAnt),
    longaKm: longa ? longa.distancia_m / 1000 : 0,
    forca: sess.length,
    forcaAnt: sessAnt.length,
    dores,
    treinos: corrs.length + sess.length,
    vistos,
    comentados: coments.length,
    pront,
  });
  const res = resT;
  // com áudio gravado, o padrão é o PDF enxuto (números e gráficos): o texto não repete o que foi dito no áudio
  const temAudio = !!(res && res.audio_path);
  const enxuto = st.enxuto[st.comp] ?? (temAudio && !(res.fortes || res.melhorar || res.metas));
  const enxutoOn = () => temAudio && (st.enxuto[st.comp] ?? enxuto);
  const tx =
    st.txt[st.comp] ||
    (st.txt[st.comp] =
      res && (res.fortes || res.melhorar || res.metas || res.recado || !staff)
        ? { fortes: res.fortes || '', melhorar: res.melhorar || '', metas: res.metas || '', recado: res.recado || '' }
        : staff
          ? {
              fortes: sug.fortes.join('\n'),
              melhorar: sug.melhorar.join('\n'),
              metas: sug.metas.join('\n'),
              recado: '',
            }
          : { fortes: '', melhorar: '', metas: '', recado: '' });
  const linhasTx = (t) =>
    String(t || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
  const listaTx = (t) =>
    linhasTx(t)
      .map((l) => `<li>${esc(l)}</li>`)
      .join('');
  const delta = (a, b, un = '') => {
    if (!b) return '';
    const d = a - b;
    if (Math.abs(d) < 0.05) return '<span class="rm-d">igual ao mês anterior</span>';
    return `<span class="rm-d ${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${un === 'km' ? f1(Math.abs(d)) + ' km' : Math.abs(Math.round(d))} vs. mês anterior</span>`;
  };
  const treinador = (await carregarEquipe()).find((p) => p.user_id === (m.treinador_id || S.user.id));
  // o aluno vê o resumo completo (e o PDF) só depois que o treinador envia
  const liberado = staff || !!(res && res.enviado_em);
  const hojeI = hojeISO();
  const semIdx = porSem
    .filter((x) => x.s0 <= hojeI)
    .map((x) => {
      const s1 = isoDia(dia(x.s0).getTime() + 6 * 864e5);
      return (
        corrs.filter((c) => isoDia(c.data) >= x.s0 && isoDia(c.data) <= s1).length +
        sess.filter((c) => isoDia(c.iniciado_em) >= x.s0 && isoDia(c.iniciado_em) <= s1).length
      );
    });
  // semana em andamento só entra na regularidade se já teve 3 treinos (senão pesaria contra o aluno no meio da semana)
  // e só entram as semanas com pelo menos 4 dias dentro do mês (a semana do dia 1 num domingo não conta)
  const semVale = semIdx.filter(
    (n, i) =>
      porSem[i].s0 >= isoDia(dia(ini).getTime() - 3 * 864e5) &&
      porSem[i].s0 <= isoDia(dia(fim).getTime() - 3 * 864e5) &&
      (n >= 3 || isoDia(dia(porSem[i].s0).getTime() + 6 * 864e5) < hojeI),
  );
  const idx = resumoIndice({ ader, semanas: semVale, pront, dores });
  const porDia = {};
  const dd = (k) => (porDia[k] = porDia[k] || {});
  corrs.forEach((c) => (dd(isoDia(c.data)).km = (dd(isoDia(c.data)).km || 0) + c.distancia_m / 1000));
  sess.forEach((x) => (dd(isoDia(x.iniciado_em)).forca = true));
  dores.forEach((x) => (dd(isoDia(x.data)).dor = true));
  planoAte.forEach((p) => (dd(p.data).prev = true));
  const cal = resumoCalendario(st.comp, hojeI, porDia);
  const maxDiaKm = Math.max(0, ...Object.values(porDia).map((x) => x.km || 0));
  const rec = resumoRecordes(
    corrs
      .filter((c) => c.tipo !== 'caminhada')
      .map((c) => ({ data: isoDia(c.data), km: c.distancia_m / 1000, seg: c.duracao_s })),
    [...corrs.map((c) => isoDia(c.data)), ...sess.map((x) => isoDia(x.iniciado_em))],
  );
  const tempoTot =
    corrs.reduce((a, c) => a + (c.duracao_s || 0), 0) +
    sess.reduce(
      (a, x) =>
        a +
        (x.finalizado_em
          ? Math.max(0, Math.min(3 * 3600, (Date.parse(x.finalizado_em) - Date.parse(x.iniciado_em)) / 1000))
          : 0),
      0,
    );
  const paceM = paceMedio(corrs),
    paceA = paceMedio(corrsAnt);
  const rpes = corrs.filter((c) => c.rpe != null).map((c) => +c.rpe);
  const rpeM = rpes.length >= 3 ? rpes.reduce((a, b) => a + b, 0) / rpes.length : null;
  const nomeMesTxt = nomeMes(st.comp);
  const fC = faz('corrida', m),
    fM = faz('musculacao', m) && !soCorrida;
  box.innerHTML = `
    <div class="rm-bar"><div class="row" style="gap:6px"><button class="icon-btn sm" id="rm-a" aria-label="Mês anterior">${I.back}</button><b class="rm-mes">${nomeMesTxt}</b><button class="icon-btn sm" id="rm-p" aria-label="Próximo mês" style="transform:scaleX(-1)">${I.back}</button></div>
      <div class="row" style="gap:6px">${staff ? `<button class="btn ghost sm" id="rm-apres">Apresentar</button>` : ''}${liberado ? `<button class="btn sm" id="rm-pdf">${I.ficha} ${staff ? 'Gerar PDF' : 'Baixar PDF'}</button>` : ''}</div></div>
    ${staff && typeof relmesMesesHTML === 'function' ? relmesMesesHTML(m, st.comp) : ''}
    ${
      staff
        ? `<div class="card rm-ed"><div class="row between" style="gap:8px;flex-wrap:wrap"><b>Sua análise do mês</b><span class="tag ${res && res.enviado_em ? 'ok' : ''}" id="rm-st">${res && res.enviado_em ? `Enviado em ${fmtDia(res.enviado_em)}` : res && (res.fortes || res.melhorar || res.recado) ? 'Rascunho salvo' : 'Ainda não enviado'}</span></div>
      <p class="tiny dim" style="margin-top:4px">${res && (res.fortes || res.melhorar || res.recado) ? 'Texto salvo.' : 'O app já sugeriu a partir dos números.'} Uma frase por linha. Edite antes ou durante a videochamada; o aluno só vê depois de você enviar.</p>
      <label class="field" style="margin-top:10px"><span>Pontos fortes</span><textarea class="textarea" id="rm-fortes-ed" rows="4">${esc(tx.fortes)}</textarea></label>
      <label class="field"><span>O que melhorar</span><textarea class="textarea" id="rm-melhorar-ed" rows="4">${esc(tx.melhorar)}</textarea></label>
      <label class="field"><span>Metas para ${nomeMes(somaMes(st.comp, 1)).split(' ')[0]}</span><textarea class="textarea" id="rm-metas-ed" rows="3">${esc(tx.metas)}</textarea></label>
      <label class="field"><span>Mensagem do treinador</span><textarea class="textarea" id="rm-msg" rows="3" placeholder="Ex.: Mês muito consistente! Agora é manter os longões e caprichar no sono.">${esc(tx.recado)}</textarea></label>
      ${sug.fortes.length || sug.melhorar.length ? '<button type="button" class="link-btn small" id="rm-sug">Voltar às sugestões do app</button>' : ''}
      ${relmesAudioEditorHTML(res, enxuto)}
      <div class="row" style="gap:8px;margin-top:12px"><button class="btn ghost grow" id="rm-salvar">Salvar</button><button class="btn grow" id="rm-enviar">${res && res.enviado_em ? 'Reenviar ao aluno' : 'Enviar ao aluno'}</button></div></div>`
        : ''
    }
    ${!staff && liberado && res && res.audio_path ? `<div class="card rmn-aud"><b class="small">Áudio do seu treinador</b>${audioBolhaHTML({ audio_path: res.audio_path, audio_seg: res.audio_seg }, true)}</div>` : ''}
    ${
      liberado
        ? `<div class="rm-folha rx" id="rm-folha">
      <div class="rx-capa"><div class="rx-capa-l"><img class="rx-logo" src="icons/wordmark.svg" alt="Nexos Performance e Saúde"><span class="rx-ey">Resumo do mês</span><b class="rx-mes">${nomeMesTxt}</b></div>
        <div class="rx-atl">${fotoHTML(m, 'md')}<div><h2>${esc(m.nome || '')}</h2><span>${m.objetivo ? esc(m.objetivo) : 'Atleta Nexos'}</span>${provaProx ? `<span class="rx-prova">${esc(provaProx.titulo)} · faltam ${Math.max(0, Math.round((dia(provaProx.data).getTime() - Date.now()) / 864e5))} dias</span>` : ''}</div></div></div>
      ${
        corrs.length || sess.length
          ? `<div class="rx-indice"><div class="rx-anel"><svg viewBox="0 0 120 120" width="120" height="120"><circle cx="60" cy="60" r="50" fill="none" stroke="#e3ebf7" stroke-width="12"/><circle cx="60" cy="60" r="50" fill="none" stroke="${idx.nota >= 85 ? '#16a34a' : idx.nota >= 70 ? '#1d9bf0' : idx.nota >= 55 ? '#f59e0b' : '#ef4444'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${((idx.nota / 100) * 314.16).toFixed(1)} 314.16" transform="rotate(-90 60 60)"/></svg><div class="rx-anel-t"><b>${idx.nota}</b><small>de 100</small></div></div>
        <div class="rx-ind-t"><span class="rx-sec-ey">Índice Nexos do mês</span><b>${idx.faixa}</b>
        <div class="rx-partes">${idx.partes.map((p) => `<div><span>${p.nome}</span><i><em style="width:${p.v}%"></em></i><b>${p.v}</b></div>`).join('')}</div></div></div>`
          : ''
      }
      ${avisoEntrada ? `<p class="rx-aviso">${esc(avisoEntrada)}</p>` : ''}
      <div class="rx-kpis">
        ${fC ? `<div><span>Distância</span><b>${f1(km)}<small> km</small></b>${delta(km, kmAnt, 'km')}</div>` : ''}
        <div><span>Tempo treinando</span><b>${fmtDur(tempoTot)}</b></div>
        <div><span>Treinos</span><b>${corrs.length + sess.length}</b><span class="rm-d">${fC ? `${corrs.length} corrida${corrs.length === 1 ? '' : 's'}` : ''}${fC && fM ? ' · ' : ''}${fM ? `${sess.length} de força` : ''}</span></div>
        <div><span>Dias ativos</span><b>${diasT}</b>${delta(diasT, diasAnt)}</div>
        ${fC && ader != null ? `<div><span>Planilha cumprida</span><b>${ader}<small>%</small></b><span class="rm-d">${feitosPl} de ${planoAte.length}${st.comp === compDe() ? ' até hoje' : ''}</span></div>` : ''}
        ${fC && paceM ? `<div><span>Ritmo médio</span><b>${fmtPace(paceM).replace('/km', '')}<small> /km</small></b>${paceA ? `<span class="rm-d ${paceA - paceM >= 3 ? 'up' : paceM - paceA >= 3 ? 'down' : ''}">${Math.abs(Math.round(paceA - paceM)) < 3 ? 'igual ao mês anterior' : `${paceA > paceM ? '▲' : '▼'} ${Math.abs(Math.round(paceA - paceM))} s/km vs. mês anterior`}</span>` : ''}</div>` : ''}
      </div>
      <div class="rx-sec"><h3>O mês, dia a dia</h3>
        <div class="rx-cal"><div class="rx-cal-h">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d) => `<span>${d}</span>`).join('')}</div>${cal.map((w) => `<div class="rx-cal-s">${w.map((c) => (c ? `<div class="rx-d ${c.futuro ? 'fut' : ''} ${c.perdido ? 'perd' : ''}" style="--k:${Math.min(1, c.km / Math.max(8, maxDiaKm)).toFixed(2)}"><small>${c.dia}</small>${c.km ? `<b>${f1(c.km)}</b>` : ''}${c.forca ? '<i class="rx-f"></i>' : ''}${c.dor ? '<i class="rx-dor"></i>' : ''}</div>` : '<div class="rx-d vazio"></div>')).join('')}</div>`).join('')}</div>
        <div class="rx-leg"><span><i class="l-c"></i>km corridos</span>${fM ? '<span><i class="l-f"></i>força</span>' : ''}<span><i class="l-p"></i>treino previsto não feito</span>${dores.length ? '<span><i class="l-d"></i>dor</span>' : ''}</div></div>
      ${
        fC && corrs.length
          ? `<div class="rx-sec"><h3>Volume e ritmo por semana</h3><div class="rm-barras rx-barras">${porSem.map((x) => `<div><i style="height:${Math.max(3, (x.km / maxKm) * 100)}%"></i><b>${f1(x.km)}</b><small>${dia(x.s0).getDate()}/${dia(x.s0).getMonth() + 1}</small><em>${x.pace ? fmtPace(x.pace).replace('/km', '') : '–'}</em></div>`).join('')}</div><p class="rx-nota">Barras: km da semana. Embaixo: ritmo médio nas corridas de 2,5 km ou mais.</p></div>`
          : ''
      }
      ${
        inten
          ? `<div class="rx-sec"><h3>Intensidade do treino</h3><div class="rx-int"><i class="i-leve" style="width:${inten.leve}%"></i><i class="i-mod" style="width:${inten.mod}%"></i><i class="i-forte" style="width:${inten.forte}%"></i><span class="rx-int-ref" style="left:80%"></span></div>
        <div class="rx-int-leg"><span><i class="i-leve"></i>Leve <b>${inten.leve}%</b></span><span><i class="i-mod"></i>Moderado <b>${inten.mod}%</b></span><span><i class="i-forte"></i>Forte <b>${inten.forte}%</b></span></div>
        <p class="rx-nota">Cada corrida conta inteira, pelo tipo do treino e pelo esforço relatado. A marca mostra os 80% leves que corredores de resistência bem treinados costumam fazer (Seiler, 2010).</p></div>`
          : ''
      }
      ${
        rec.longa || rec.sequencia > 1
          ? `<div class="rx-sec"><h3>Recordes do mês</h3><div class="rx-recs">
        ${rec.longa ? `<div><span>Mais longa</span><b>${f1(rec.longa.km)} km</b><small>${fmtCurto(rec.longa.data + 'T12:00:00')}</small></div>` : ''}
        ${rec.rapida ? `<div><span>Melhor ritmo (3 km ou mais)</span><b>${fmtPace(rec.rapida.pace)}</b><small>${f1(rec.rapida.km)} km · ${fmtCurto(rec.rapida.data + 'T12:00:00')}</small></div>` : ''}
        ${rec.semana ? `<div><span>Maior semana</span><b>${f1(rec.semana.km)} km</b><small>semana de ${fmtCurto(rec.semana.ini + 'T12:00:00')}</small></div>` : ''}
        ${rec.sequencia > 1 ? `<div><span>Dias seguidos treinando</span><b>${rec.sequencia}</b><small>maior sequência</small></div>` : ''}
        ${provas.map((p) => `<div><span>Prova</span><b>${esc(p.titulo)}</b><small>${p.distancia ? esc(p.distancia) + ' · ' : ''}${fmtCurto(p.data + 'T12:00:00')}</small></div>`).join('')}</div></div>`
          : ''
      }
      ${
        fC && perfilR.vdot
          ? `<div class="rx-sec"><h3>Previsão de tempos</h3><div class="rx-prev">${[
              [5000, '5 km'],
              [10000, '10 km'],
              [21097, 'Meia'],
              [42195, 'Maratona'],
            ]
              .map(
                ([d, t]) => `<div><span>${t}</span><b>${fmtDur(Math.round(tempoPorVdot(perfilR.vdot, d)))}</b></div>`,
              )
              .join(
                '',
              )}</div><p class="rx-nota">Pelo último teste (VDOT ${f1(perfilR.vdot)}), para uma prova com preparo específico (Daniels, Running Formula).</p></div>`
          : ''
      }
      ${fM && cargas.length ? `<div class="rx-sec"><h3>Força: cargas do mês</h3><div class="rm-cargas">${cargas.map(([n, e]) => `<div><span>${esc(n)}</span><b>${e.antes && e.antes !== e.mes ? `${fmtKg(e.antes)} → ` : ''}${fmtKg(e.mes)}</b>${!e.antes ? '<em class="nv">novo</em>' : e.mes > e.antes ? `<em>+${fmtKg(e.mes - e.antes)}</em>` : e.mes === e.antes ? '<em class="nv">mantida</em>' : ''}</div>`).join('')}</div></div>` : ''}
      ${
        corrs.length || sess.length
          ? `<div class="rx-sec"><h3>Recuperação e acompanhamento</h3><div class="rx-acomp">
        ${pront ? `<div><b>${f1(pront.media)}<small>/20</small></b><span>prontidão média · ${pront.dias} check-in${pront.dias === 1 ? '' : 's'}</span></div>` : ''}
        ${rpeM ? `<div><b>${f1(rpeM)}<small>/10</small></b><span>esforço médio relatado</span></div>` : ''}
        <div><b>${dores.length}</b><span>treino${dores.length === 1 ? '' : 's'} com dor</span></div>
        <div><b>${vistos}</b><span>treino${vistos === 1 ? '' : 's'} analisado${vistos === 1 ? '' : 's'} pelo treinador${coments.length ? ` · ${coments.length} comentado${coments.length === 1 ? '' : 's'}` : ''}</span></div></div>
        ${dores.length ? `<ul class="rx-dores">${dores.map((d) => `<li>${fmtCurto(d.data)}${d.local ? ` · ${esc(d.local)}` : ''}</li>`).join('')}</ul>` : ''}</div>`
          : ''
      }
      ${!corrs.length && !sess.length ? '<p class="small muted" style="margin:14px 0">Nenhum treino registrado neste mês.</p>' : ''}
      <div class="rx-ana">
        <div class="rm-sec rm-ana" id="rm-fortes" ${linhasTx(tx.fortes).length ? '' : 'hidden'}><h3>Pontos fortes</h3><ul class="rm-lista ok">${listaTx(tx.fortes)}</ul></div>
        <div class="rm-sec rm-ana" id="rm-melhorar" ${linhasTx(tx.melhorar).length ? '' : 'hidden'}><h3>O que melhorar</h3><ul class="rm-lista at">${listaTx(tx.melhorar)}</ul></div>
        <div class="rm-sec rm-ana" id="rm-metas" ${linhasTx(tx.metas).length ? '' : 'hidden'}><h3>Metas para ${nomeMes(somaMes(st.comp, 1)).split(' ')[0]}</h3><ol class="rx-metas">${listaTx(tx.metas)}</ol></div>
      </div>
      <div class="rm-msg" id="rm-msg-out" ${tx.recado ? '' : 'hidden'}><span>Mensagem do seu treinador</span><p>${esc(tx.recado)}</p>${treinador ? `<b>${esc(treinador.nome)}</b>` : ''}</div>
      ${fC ? '<div id="rc-box"></div>' : ''}
      <div class="rm-pe">Nexos Performance e Saúde · ${esc(CONTATO.insta)} · São Luís–MA<br><span>Índice Nexos: planilha cumprida (40%), semanas com 3 treinos ou mais (30%), prontidão (15%) e treinos sem dor (15%). Intensidade pelo tipo do treino, pela percepção de esforço ou pela FC média.</span></div>
    </div>`
        : `<div class="rm-folha rx rx-previa"><div class="rx-capa"><div class="rx-capa-l"><img class="rx-logo" src="icons/wordmark.svg" alt="Nexos Performance e Saúde"><span class="rx-ey">Resumo do mês</span><b class="rx-mes">${nomeMesTxt}</b></div></div>
      <div class="rx-kpis">${fC ? `<div><span>Distância</span><b>${f1(km)}<small> km</small></b></div>` : ''}<div><span>Treinos</span><b>${corrs.length + sess.length}</b></div><div><span>Dias ativos</span><b>${diasT}</b></div></div>
      <div class="rx-trava"><div class="rx-trava-ic">${I.ficha}</div><b>${relmesOn() ? 'O seu resumo completo chega com a análise do seu treinador' : 'O seu resumo completo chega depois da videochamada do mês'}</b><p>${relmesOn() ? 'Por videochamada ou por áudio e PDF, como você escolher. Depois disso, aparecem aqui:' : 'O seu treinador vai mostrar e explicar o mês com você. Depois disso, aparecem aqui:'}</p>
        <ul><li>Índice Nexos do mês</li><li>O mês dia a dia e a intensidade dos treinos</li><li>Recordes e previsão de tempos</li><li>Pontos fortes, o que melhorar e as metas do próximo mês</li><li>O PDF para baixar</li></ul>${relmesOn() && relmesCiclo(Date.now()) && relmesCiclo(Date.now()).mes === ini ? '<a class="btn sm" href="#/relatorio-mensal" style="margin-top:12px">Escolher como receber</a>' : ''}</div></div>`
    }`;
  const re = () => relatorioMes(alunoId, box, staff, m);
  // a parte detalhada de corrida entra na folha (e no PDF) assim que os dados chegam
  const rcPronto =
    fC && liberado ? relatorioCorridaEm(box.querySelector('#rc-box'), alunoId, m, ini, fim, iniAnt) : null;
  if (staff) {
    relmesAudioEditorLigar(box, alunoId, ini, res, re);
    box.querySelectorAll('[data-rm-mes]').forEach((b) => {
      b.onclick = () => {
        st.comp = b.dataset.rmMes;
        re();
      };
    });
    // PDF enxuto: os textos ficam só como roteiro de leitura e saem da folha
    const cx = box.querySelector('#rm-enxuto');
    const aplicarEnxuto = () => {
      ['#rm-fortes', '#rm-melhorar', '#rm-metas'].forEach((sel, i) => {
        const o = box.querySelector(sel);
        if (o) o.hidden = enxutoOn() || !linhasTx([tx.fortes, tx.melhorar, tx.metas][i]).length;
      });
    };
    if (cx) {
      cx.onchange = () => {
        st.enxuto[st.comp] = cx.checked;
        aplicarEnxuto();
      };
      aplicarEnxuto();
    }
  } else {
    // o próprio aluno abriu o relatório enviado: fica registrado para a equipe (uma vez por abertura da tela) e o
    // áudio passa a contar quanto foi ouvido
    if (res && res.id && res.enviado_em && !S.espiar && S.user && alunoId === S.user.id) {
      const ba = box.querySelector('.rmn-aud .b-audio');
      if (ba) ba.dataset.resumo = res.id;
      const ja = S.cache.relmesAberto || (S.cache.relmesAberto = new Set());
      if (!ja.has(res.id)) {
        ja.add(res.id);
        sb.rpc('nx_resumo_marcar', { p_id: res.id, p_evento: 'abrir' }).then(
          () => {},
          () => ja.delete(res.id),
        );
      }
    }
    carregarAudios(box);
  }
  box.querySelector('#rm-a').onclick = () => {
    st.comp = somaMes(st.comp, -1);
    re();
  };
  box.querySelector('#rm-p').onclick = () => {
    st.comp = somaMes(st.comp, 1);
    re();
  };
  // a folha muda junto enquanto o treinador escreve
  const ligaCampo = (id, chave, alvo) => {
    const el = box.querySelector(id);
    if (!el) return;
    el.oninput = () => {
      tx[chave] = el.value;
      const o = box.querySelector(alvo);
      if (chave === 'recado') {
        o.hidden = !tx.recado.trim();
        o.querySelector('p').textContent = tx.recado;
      } else {
        o.hidden = (staff && enxutoOn()) || !linhasTx(tx[chave]).length;
        o.querySelector('ul,ol').innerHTML = listaTx(tx[chave]);
      }
    };
  };
  ligaCampo('#rm-fortes-ed', 'fortes', '#rm-fortes');
  ligaCampo('#rm-melhorar-ed', 'melhorar', '#rm-melhorar');
  ligaCampo('#rm-metas-ed', 'metas', '#rm-metas');
  ligaCampo('#rm-msg', 'recado', '#rm-msg-out');
  const bSug = box.querySelector('#rm-sug');
  if (bSug)
    bSug.onclick = () => {
      st.txt[st.comp] = {
        fortes: sug.fortes.join('\n'),
        melhorar: sug.melhorar.join('\n'),
        metas: sug.metas.join('\n'),
        recado: tx.recado,
      };
      re();
    };
  // salvar o rascunho e enviar ao aluno (com notificação)
  const gravar = async (enviar, bt) => {
    bt.disabled = true;
    const t0 = bt.textContent;
    bt.textContent = enviar ? 'Enviando…' : 'Salvando…';
    const row = {
      org_id: S.org.id,
      aluno_id: alunoId,
      mes: ini,
      fortes: enxutoOn() ? null : tx.fortes.trim() || null,
      melhorar: enxutoOn() ? null : tx.melhorar.trim() || null,
      metas: enxutoOn() ? null : tx.metas.trim() || null,
      recado: tx.recado.trim() || null,
      dados: { km: +km.toFixed(2), corridas: corrs.length, forca: sess.length, ader, vistos, dores: dores.length },
      atualizado_em: new Date().toISOString(),
      ...(enviar ? { enviado_em: new Date().toISOString() } : {}),
    };
    const { data, error } = await sb
      .from('nx_resumos')
      .upsert(row, { onConflict: 'aluno_id,mes' })
      .select('id')
      .maybeSingle();
    if (error || !data) {
      bt.disabled = false;
      bt.textContent = t0;
      return toast('Não foi possível salvar. Tente de novo.', true);
    }
    if (enviar) notificar('resumo', data.id);
    toast(enviar ? `Resumo enviado! ${firstName(m.nome || 'O aluno')} recebeu o aviso no app.` : 'Salvo.');
    // no PDF enxuto o texto não foi gravado: ele continua na tela como roteiro enquanto o treinador estiver neste aluno
    if (!enxutoOn()) delete st.txt[st.comp];
    re();
  };
  const bSal = box.querySelector('#rm-salvar'),
    bEnv = box.querySelector('#rm-enviar');
  if (bSal) bSal.onclick = () => gravar(false, bSal);
  if (bEnv) bEnv.onclick = () => gravar(true, bEnv);
  // apresentar na videochamada: a folha em tela cheia, grande para compartilhar a tela
  const bAp = box.querySelector('#rm-apres');
  if (bAp)
    bAp.onclick = () => {
      const f = box.querySelector('#rm-folha');
      const sair = () => {
        f.classList.remove('rm-apres');
        document.body.classList.remove('rm-apres-on');
        document.removeEventListener('keydown', esc1);
        document.removeEventListener('fullscreenchange', aoFs);
        x.remove();
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      };
      const esc1 = (e) => e.key === 'Escape' && sair();
      const aoFs = () => !document.fullscreenElement && f.classList.contains('rm-apres') && sair();
      const x = document.createElement('button');
      x.className = 'rm-apres-x';
      x.type = 'button';
      x.textContent = 'Sair da apresentação';
      x.onclick = sair;
      f.classList.add('rm-apres');
      document.body.classList.add('rm-apres-on');
      document.body.appendChild(x);
      document.addEventListener('keydown', esc1);
      document.addEventListener('fullscreenchange', aoFs);
      document.documentElement.requestFullscreen?.().catch(() => {});
    };
  const bPdf = box.querySelector('#rm-pdf');
  if (bPdf)
    bPdf.onclick = async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      const txt = b.innerHTML;
      b.textContent = 'Gerando…';
      // o aluno pediu o PDF do relatório enviado: fica registrado para a equipe
      if (!staff && res && res.id && res.enviado_em && !S.espiar && S.user && alunoId === S.user.id)
        sb.rpc('nx_resumo_marcar', { p_id: res.id, p_evento: 'pdf' }).then(
          () => {},
          () => {},
        );
      try {
        // o PDF só sai depois que o relatório de corrida terminou de carregar (senão ele ficaria de fora)
        if (rcPronto) await rcPronto.catch(() => {});
        if (!window.html2pdf)
          await new Promise((ok, erro) => {
            const sc = document.createElement('script');
            sc.src =
              (window.NX_DEMO && window.NX_VENDOR) || new URL('vendor/html2pdf.bundle.min.js', document.baseURI).href;
            sc.onload = ok;
            sc.onerror = erro;
            document.head.appendChild(sc);
          });
        // o gerador de PDF não desenha SVG: troca a logo por PNG antes
        for (const im of box.querySelectorAll('#rm-folha img')) {
          if (!/svg/i.test(im.src)) {
            // foto do aluno: entra no PDF como dado embutido (endereço de outro servidor pode sair em branco)
            if (/^https?:/i.test(im.src) && !im.src.startsWith(location.origin))
              try {
                const bl = await (await fetch(im.src)).blob();
                const du = await new Promise((ok, erro) => {
                  const fr = new FileReader();
                  fr.onload = () => ok(fr.result);
                  fr.onerror = erro;
                  fr.readAsDataURL(bl);
                });
                await new Promise((ok) => {
                  im.onload = im.onerror = ok;
                  im.src = du;
                });
              } catch {}
            continue;
          }
          const w = im.clientWidth || 80,
            h = im.clientHeight || 34,
            cv = document.createElement('canvas');
          cv.width = w * 3;
          cv.height = h * 3;
          await new Promise((ok) => {
            const t = new Image();
            t.onload = () => {
              cv.getContext('2d').drawImage(t, 0, 0, cv.width, cv.height);
              ok();
            };
            t.onerror = ok;
            t.src = im.src;
          });
          im.style.width = w + 'px';
          im.style.height = h + 'px';
          im.src = cv.toDataURL('image/png');
        }
        const nomeArq = `Resumo-do-mes-Nexos-${firstName(m.nome || 'aluno')}-${st.comp}.pdf`;
        /* O PDF sai com a mesma cara da folha no celular: largura de tela de celular (as regras de tela pequena do
           app valem para o desenho) e cada parte numa página comprida, da altura do conteúdo, sem corte no meio.
           Cada parte é desenhada à parte porque um desenho único do relatório inteiro passa do tamanho que o celular
           aguenta (no iPhone, 16 milhões de pontos). */
        const LARG = 430,
          MM = 25.4 / 96;
        const caixa = document.createElement('div');
        caixa.style.cssText = `position:fixed;left:0;top:0;width:${LARG}px;z-index:-1;pointer-events:none;opacity:1`;
        const copia = box.querySelector('#rm-folha').cloneNode(true);
        copia.removeAttribute('id');
        copia.classList.add('rm-pdf');
        const partes = [copia];
        const rc = copia.querySelector('.rc');
        if (rc) {
          const grupos = [];
          [...rc.children].forEach((n) => {
            if (n.classList.contains('rc-abre') || !grupos.length) grupos.push([]);
            grupos[grupos.length - 1].push(n);
          });
          const pe = copia.querySelector('.rm-pe');
          grupos.forEach((g, k) => {
            const folha = copia.cloneNode(false),
              dentro = document.createElement('div');
            dentro.className = 'rc';
            g.forEach((n) => {
              n.classList.remove('rc-quebra');
              dentro.appendChild(n);
            });
            folha.appendChild(dentro);
            if (k === grupos.length - 1 && pe) folha.appendChild(pe);
            partes.push(folha);
          });
          rc.remove();
        }
        partes.forEach((x) => caixa.appendChild(x));
        document.body.appendChild(caixa);
        let blob;
        try {
          let pdf = null;
          for (const parte of partes) {
            // desenho mais fino quando a parte é curta; nas compridas a escala cai para caber no limite do aparelho
            const alt = Math.max(parte.offsetHeight, 400) * (innerWidth > 760 ? 1.8 : 1.1);
            const escala = Math.max(1.5, Math.min(3, Math.sqrt(13e6 / (LARG * alt))));
            const h2c = {
              scale: escala,
              useCORS: true,
              backgroundColor: '#ffffff',
              width: LARG,
              windowWidth: LARG,
              scrollX: 0,
              scrollY: 0,
            };
            const tela = await window
              .html2pdf()
              .set({
                margin: 0,
                html2canvas: h2c,
                // sem quebra automática: cada parte é uma página só, da altura do conteúdo
                pagebreak: { mode: 'legacy' },
                jsPDF: { unit: 'mm', format: [LARG * MM, 297], orientation: 'portrait' },
              })
              .from(parte)
              .toCanvas()
              .get('canvas');
            const w = LARG * MM,
              h = (tela.height / tela.width) * w;
            if (!pdf) {
              // a primeira parte cria o PDF (a biblioteca não entrega o construtor); meio milímetro de folga evita
              // que o arredondamento abra uma segunda página, e a conferência abaixo apaga se abrir
              pdf = await window
                .html2pdf()
                .set({
                  margin: 0,
                  image: { type: 'jpeg', quality: 0.93 },
                  jsPDF: { unit: 'mm', format: [w, h + 0.5], orientation: 'portrait' },
                })
                .from(tela, 'canvas')
                .toPdf()
                .get('pdf');
              while (pdf.getNumberOfPages() > 1) pdf.deletePage(pdf.getNumberOfPages());
            } else {
              pdf.addPage([w, h], 'portrait');
              pdf.addImage(tela.toDataURL('image/jpeg', 0.93), 'JPEG', 0, 0, w, h);
            }
          }
          blob = pdf.output('blob');
        } finally {
          caixa.remove();
        }
        const arq = new File([blob], nomeArq, { type: 'application/pdf' });
        if (staff) {
          const tel = telWa(m.telefone);
          openSheet(
            `<p class="eyebrow">Relatório de ${esc(nomeMesTxt)}</p><div class="h2" style="margin-top:4px">PDF pronto</div><p class="small muted" style="margin-top:6px">Compartilhe direto no WhatsApp do aluno ou baixe o arquivo.</p>
          <div class="stack" style="margin-top:16px">${navigator.canShare && navigator.canShare({ files: [arq] }) ? '<button class="btn block wa-btn" id="rm-share">Compartilhar o PDF (WhatsApp)</button>' : ''}
          <button class="btn ghost block" id="rm-down">Baixar o PDF</button>
          ${tel ? `<a class="btn ghost block" href="https://wa.me/${tel}?text=${encodeURIComponent(`Olá, ${firstName(m.nome || '')}! Segue o seu relatório de ${nomeMesTxt} da Nexos`)}" target="_blank" rel="noopener">Abrir a conversa no WhatsApp</a>` : ''}</div>
          <p class="tiny dim" style="margin-top:12px">No computador: baixe o PDF, abra a conversa e arraste o arquivo para o WhatsApp.</p>`,
            (r) => {
              const sh = r.querySelector('#rm-share');
              if (sh)
                sh.onclick = () =>
                  navigator
                    .share({ files: [arq], title: nomeArq, text: `Relatório de ${nomeMesTxt} · Nexos` })
                    .catch(() => {});
              r.querySelector('#rm-down').onclick = () => {
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = nomeArq;
                a.click();
              };
            },
          );
        } else {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = nomeArq;
          a.click();
          toast('PDF baixado!');
        }
      } catch (err) {
        console.error(err);
        toast('Não foi possível gerar o PDF. Tente de novo.', true);
      }
      b.disabled = false;
      b.innerHTML = txt;
    };
}

/* ---------- guia rápido da planilha (primeira vez) ---------- */
function guiaPlanilha() {
  const toque = matchMedia('(pointer:coarse)').matches;
  const passos = [
    [
      '1',
      'Arraste da Biblioteca',
      toque
        ? 'Segure um treino da Biblioteca por um instante, até ele “descolar”, e arraste até o dia. Solte e pronto.'
        : 'Clique num treino da Biblioteca, segure e arraste até o dia. Solte e pronto.',
      'mod',
    ],
    [
      '2',
      'Mude de dia ou exclua',
      `Arraste um treino de um dia para outro para mudar a data. Para excluir, arraste até “Solte aqui para excluir”, que aparece no topo.${toque ? '' : ' Segure Ctrl ou Alt para copiar em vez de mover.'}`,
      'mov',
    ],
    [
      '3',
      'Toque para editar',
      'O + de cada dia cria um treino do zero. Tocando num treino você muda os passos, distâncias e zonas. No fim, use “Avisar aluno” para ele receber a notificação.',
      'ed',
    ],
  ];
  let i = 0;
  const draw = (r) => {
    const [n, t, d, k] = passos[i];
    r.querySelector('#gp').innerHTML =
      `<div class="gp-ilu gp-${k}"><span class="gp-card"></span><span class="gp-dia"></span><span class="gp-mao"></span></div>
      <p class="eyebrow" style="margin-top:16px">Passo ${n} de ${passos.length}</p><div class="h2" style="margin-top:4px">${t}</div><p class="small muted" style="margin-top:6px">${d}</p>
      <div class="gp-dots">${passos.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="grid2" style="margin-top:16px"><button class="btn ghost" id="gp-a">${i ? 'Voltar' : 'Pular'}</button><button class="btn" id="gp-p">${i === passos.length - 1 ? 'Entendi' : 'Próximo'}</button></div>`;
    r.querySelector('#gp-a').onclick = () => {
      if (!i) {
        store.set('nx_guia_plan', true);
        return closeSheet();
      }
      i--;
      draw(r);
    };
    r.querySelector('#gp-p').onclick = () => {
      if (i === passos.length - 1) {
        store.set('nx_guia_plan', true);
        return closeSheet();
      }
      i++;
      draw(r);
    };
  };
  openSheet('<div id="gp"></div>', draw);
}

/* ---------- arrastar e soltar (mouse e dedo) ---------- */
// se a tela mudar no meio de um arrasto, não deixa a cópia do item presa
addEventListener('hashchange', () => {
  document.querySelectorAll('.fantasma').forEach((g) => g.remove());
  arrastoModo(false);
});
// liga e desliga o modo de arrasto mexendo só nos elementos que mudam (lixeira, barra de baixo e a área):
// trocar classe no <html> ou no <body> obrigava o celular a recalcular o estilo da página inteira
function arrastoModo(on, root) {
  document.querySelectorAll('.lixeira').forEach((l) => l.classList.toggle('ver', on));
  const dock = document.getElementById('dock');
  if (dock) dock.classList.toggle('some-arrasto', on);
  document.querySelectorAll('.arrastando-area').forEach((a) => a.classList.remove('arrastando-area'));
  if (on && root) root.classList.add('arrastando-area');
}
function arrastar(root, { item, alvo, soltar, handle }) {
  let st = null;
  let bloqueiaClique = false;
  const limpar = () => {
    if (!st) return;
    clearTimeout(st.timer);
    if (st.ghost) st.ghost.remove();
    if (st.alvoEl) st.alvoEl.classList.remove('alvo-on');
    if (st.el) st.el.classList.remove('arrastando-origem');
    arrastoModo(false);
    removeEventListener('scroll', segura);
    cancelAnimationFrame(st.raf);
    cancelAnimationFrame(st.rafAlvo);
    st = null;
  };
  // trava a página enquanto arrasta (no celular o dedo não pode rolar a tela)
  const segura = () => {
    if (st && st.ativo && Math.abs(scrollY - st.sy) > 1) scrollTo(scrollX, st.sy);
  };
  const comecar = () => {
    st.ativo = true;
    bloqueiaClique = true;
    st.sy = scrollY;
    addEventListener('scroll', segura, { passive: true });
    const r = st.el.getBoundingClientRect();
    const g = st.el.cloneNode(true);
    g.classList.add('fantasma');
    g.style.width = Math.min(r.width, 260) + 'px';
    g.style.left = '0px';
    g.style.top = '0px';
    document.body.appendChild(g);
    st.ghost = g;
    st.dx = Math.min(st.x - r.left, 240);
    st.dy = st.y - r.top;
    st.el.classList.add('arrastando-origem');
    arrastoModo(true, root);
    try {
      navigator.vibrate && navigator.vibrate(15);
    } catch {}
    mover(st.x, st.y);
    const sc = root.closest('.sheet');
    const auto = () => {
      if (!st) return;
      const dv = st.y < 70 ? -12 : st.y > innerHeight - 60 ? 12 : 0;
      if (dv) {
        if (sc) sc.scrollTop += dv;
        else {
          window.scrollBy(0, dv);
          st.sy = scrollY;
        }
      }
      st.raf = requestAnimationFrame(auto);
    };
    st.raf = requestAnimationFrame(auto);
  };
  const mover = (x, y) => {
    st.x = x;
    st.y = y;
    if (!st.ativo) return;
    st.ghost.style.transform = `translate(${x - st.dx}px, ${y - st.dy}px) rotate(-2deg)`;
    // descobrir o dia embaixo do dedo uma vez por quadro (o dedo manda mais eventos que a tela desenha)
    if (st.rafAlvo) return;
    st.rafAlvo = requestAnimationFrame(() => {
      if (!st) return;
      st.rafAlvo = 0;
      acharAlvo();
    });
  };
  const acharAlvo = () => {
    const el = document.elementFromPoint(st.x, st.y);
    const a = el && el.closest(alvo);
    if (a !== st.alvoEl) {
      if (st.alvoEl) st.alvoEl.classList.remove('alvo-on');
      if (a) a.classList.add('alvo-on');
      st.alvoEl = a;
    }
  };
  const terminar = () => {
    if (st && st.ativo) {
      cancelAnimationFrame(st.rafAlvo);
      acharAlvo();
    }
    if (st && st.ativo && st.alvoEl) {
      const el = st.el,
        a = st.alvoEl,
        ev = { copia: st.copia };
      limpar();
      soltar(el, a, ev);
    } else limpar();
    setTimeout(() => (bloqueiaClique = false), 50);
  };
  root.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    const el = e.target.closest(item);
    if (!el || !root.contains(el)) return;
    if (handle && !e.target.closest(handle)) return;
    if (e.target.closest('input,select,textarea')) return;
    st = { el, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, copia: e.altKey || e.ctrlKey || e.metaKey };
    const mv = (ev) => {
      if (!st) return;
      st.copia = ev.ctrlKey || ev.altKey || ev.metaKey;
      if (!st.ativo && Math.hypot(ev.clientX - st.x0, ev.clientY - st.y0) > 6) {
        st.x = ev.clientX;
        st.y = ev.clientY;
        comecar();
      }
      mover(ev.clientX, ev.clientY);
      if (st && st.ativo) ev.preventDefault();
    };
    const up = () => {
      document.removeEventListener('pointermove', mv);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      terminar();
    };
    document.addEventListener('pointermove', mv);
    document.addEventListener('pointerup', up);
    // o navegador pode cancelar o ponteiro (arrasto nativo de link, gesto do sistema): sem isso a cópia ficava presa na tela
    document.addEventListener('pointercancel', up);
  });
  // links e imagens dentro do item não podem iniciar o arrasto nativo do navegador
  root.addEventListener('dragstart', (e) => {
    if (e.target.closest && e.target.closest(item)) e.preventDefault();
  });

  root.addEventListener(
    'touchstart',
    (e) => {
      const el = e.target.closest(item);
      if (!el || !root.contains(el) || e.touches.length > 1) return;
      if (handle && !e.target.closest(handle)) return;
      if (e.target.closest('input,select,textarea')) return;
      const t = e.touches[0];
      st = { el, x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY, toque: true };
      st.timer = setTimeout(
        () => {
          if (st && !st.ativo) comecar();
        },
        handle ? 120 : 280,
      );
      const mv = (ev) => {
        if (!st) return;
        const tt = ev.touches[0];
        if (!st.ativo) {
          if (Math.hypot(tt.clientX - st.x0, tt.clientY - st.y0) > 10) {
            limpar();
            off();
          }
          return;
        }
        if (ev.cancelable) ev.preventDefault();
        mover(tt.clientX, tt.clientY);
      };
      const end = () => {
        off();
        terminar();
      };
      const off = () => {
        document.removeEventListener('touchmove', mv);
        document.removeEventListener('touchend', end);
        document.removeEventListener('touchcancel', end);
      };
      document.addEventListener('touchmove', mv, { passive: false });
      document.addEventListener('touchend', end);
      document.addEventListener('touchcancel', end);
    },
    { passive: true },
  );
  root.addEventListener(
    'click',
    (e) => {
      if (bloqueiaClique) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
  root.addEventListener('contextmenu', (e) => {
    if (st || e.target.closest(item)) e.preventDefault();
  });
}

/* ---------- planilha do treinador: o que o aluno fez naquele treino (aparece junto do editor) ---------- */
async function montarFeito(r, feitoBase, plano) {
  const plan = document.createElement('div');
  plan.id = 'ed-plan';
  plan.hidden = true;
  while (r.firstChild) plan.appendChild(r.firstChild);
  r.innerHTML = `<p class="eyebrow">${fmtDia(plano.data)} · ${esc(plano.titulo || nomeTipo(plano.tipo))}</p>
    <div class="seg ed-modo" style="margin-top:10px"><button type="button" data-modo="feito" class="on">${I.check} Feito pelo aluno</button><button type="button" data-modo="plan">Treino prescrito</button></div>
    <div id="ed-feito" style="margin-top:14px"><p class="small muted">Carregando o treino do aluno…</p></div>`;
  r.appendChild(plan);
  r.querySelector('.ed-modo').onclick = (e) => {
    const b = e.target.closest('[data-modo]');
    if (!b) return;
    r.querySelectorAll('.ed-modo button').forEach((x) => x.classList.toggle('on', x === b));
    r.querySelector('#ed-feito').hidden = b.dataset.modo !== 'feito';
    plan.hidden = b.dataset.modo !== 'plan';
  };
  const box = r.querySelector('#ed-feito');
  const [{ data: c }, { data: al }] = await Promise.all([
    sb.from('nx_corridas').select('*').eq('id', feitoBase.id).maybeSingle(),
    sb
      .from('nx_membros')
      .select('nome,corrida,nascimento,sexo')
      .eq('org_id', S.org.id)
      .eq('user_id', feitoBase.aluno_id || plano.aluno_id)
      .maybeSingle(),
  ]);
  const hist90 = c ? await buscarHist90(c.aluno_id, c.data) : [];
  if (!c) {
    box.innerHTML = '<p class="small muted">Não foi possível carregar o treino do aluno.</p>';
    return;
  }
  const pace = paceDe(c),
    parc = c.parciais || [];
  const pk = (x) => x.seg / (x.parcial ? x.km % 1 || 1 : 1);
  const pMin = parc.length ? Math.min(...parc.map(pk)) : 0,
    pMax = parc.length ? Math.max(...parc.map(pk)) : 0;
  const prevKm = plano.distancia_km ? Number(plano.distancia_km) : null;
  box.innerHTML = `
    <div class="row between" style="gap:8px;flex-wrap:wrap"><b>${fmtDia(c.data)} · ${fmtHora(c.data)}${c.fonte === 'garmin' ? ' · Garmin' : c.fonte === 'celular' ? ' · GPS do celular' : ''}</b>
      ${c.comentario_treinador ? `<span class="tag ok">${I.check} Comentado</span>` : c.visto_treinador ? `<span class="tag ok">${I.check} Visto</span>` : '<span class="tag warn">Ainda não visto</span>'}</div>
    <div class="metrics" style="margin-top:10px">
      ${comDist(c) ? `<div class="metric"><span>Distância</span><b>${fmtKm(c.distancia_m).replace(' km', '')}<small>km</small></b>${prevKm ? `<em>previsto ${String(prevKm).replace('.', ',')} km · ${Math.round((c.distancia_m / 1000 / prevKm) * 100)}%</em>` : ''}</div>` : ''}
      <div class="metric"><span>Tempo</span><b>${fmtDurLongo(c.duracao_s)}</b></div>
      ${comDist(c) ? `<div class="metric"><span>Pace médio</span><b>${fmtPace(pace).replace('/km', '')}<small>/km</small></b></div>` : ''}
      ${c.fc_media ? `<div class="metric"><span>FC média</span><b>${c.fc_media}<small>bpm</small></b>${c.fc_max ? `<em>máx ${c.fc_max}</em>` : ''}</div>` : ''}
      ${c.elevacao_m ? `<div class="metric"><span>Subida</span><b>${Math.round(c.elevacao_m)}<small>m</small></b></div>` : ''}
      ${c.rpe != null ? `<div class="metric"><span>Esforço</span><b>${c.rpe}<small>/10</small></b><em>${rpeTxt(c.rpe)}</em></div>` : ''}
    </div>
    ${nexosIntHTML(nexosInteligencia(c, { plano, perfil: perfilCorrida(al || {}), hist: hist90 }))}
    ${c.dor ? dor3dCardHTML(c.dor_local, (al || {}).sexo, 'equipe') : ''}
    ${corpoTags(c) ? `<div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap">${corpoTags(c)}</div>` : ''}
    ${c.comentario ? `<div class="card" style="margin-top:10px"><span class="eyebrow">Como foi, nas palavras do aluno</span><p style="margin-top:6px">“${esc(c.comentario)}”</p></div>` : ''}
    ${c.comentario_treinador ? `<div class="card coment-tr" data-reac="corrida:${c.id}" style="margin-top:10px"><span class="eyebrow">${I.feed} Seu comentário</span><p style="margin-top:6px;white-space:pre-line">${esc(c.comentario_treinador)}</p></div>` : ''}
    ${
      parc.length
        ? `<div class="card" style="margin-top:10px"><span class="eyebrow">Parciais</span><div class="splits" style="margin-top:8px">${parc
            .slice(0, 30)
            .map((x) => {
              const v = pk(x);
              const w = pMax > pMin ? 35 + (65 * (pMax - v)) / (pMax - pMin) : 100;
              return `<div><span>${x.parcial ? String(x.km).replace('.', ',') : 'km ' + x.km}</span><i style="width:${w.toFixed(0)}%"></i><b>${fmtPace(v).replace('/km', '')}</b><em>${x.fc ? x.fc + ' bpm' : ''}</em></div>`;
            })
            .join('')}</div></div>`
        : ''
    }
    <div class="grid2" style="margin-top:14px">${c.visto_treinador ? '' : `<button type="button" class="btn ghost" data-visto="corrida|${c.id}">${I.check} Visto</button>`}<button type="button" class="btn ghost" id="fe-coment">${I.feed} ${c.comentario_treinador ? 'Editar comentário' : 'Comentar'}</button></div>
    <a class="btn block" href="#/corrida/${c.id}" style="margin-top:8px">Ver análise completa (gráficos, mapa e voltas)</a>
    <button type="button" class="link-btn small" id="fe-editar" style="display:block;margin:12px auto 0">Editar o treino prescrito</button>`;
  const vb = box.querySelector('[data-visto]');
  if (vb) vb.onclick = () => marcarVisto(vb);
  box.querySelector('#fe-coment').onclick = () => comentarTreino(c, al || { nome: 'Aluno' });
  box.querySelector('#fe-editar').onclick = () => r.querySelector('[data-modo="plan"]').click();
  box.querySelector('a[href^="#/corrida/"]').onclick = () => closeSheet(true);
}

/* ---------- editor de treino estruturado ---------- */
function editorTreino({ alunoId, perfil, sessao, data, modelo, aoSalvar, modelos, feito }) {
  const base = sessao
    ? { ...sessao, estrutura: clone(estruturaDe(sessao)) }
    : {
        data,
        tipo: (modelo && modelo.tipo) || 'rodagem',
        titulo: modelo ? modelo.nome : '',
        estrutura: clone(modelo ? modelo.estrutura : [passo('co', 6, 'km', 'leve')]),
        descricao: '',
      };
  const t = base;
  const zonaSel = (z, cam) =>
    `<select class="input zsel" data-cam="${cam}" data-f="z" style="--zc:${(ZONAS_INFO[z] || ZONAS_INFO.leve).c}">${Object.entries(
      ZONAS_INFO,
    )
      .map(([k, i]) => `<option value="${k}" ${z === k ? 'selected' : ''}>${i.n}</option>`)
      .join('')}</select>`;
  const medSel = (m, cam) =>
    `<select class="input msel" data-cam="${cam}" data-f="med">${[
      ['km', 'km'],
      ['m', 'metros'],
      ['min', 'min'],
    ]
      .map(([k, l]) => `<option value="${k}" ${m === k ? 'selected' : ''}>${l}</option>`)
      .join('')}</select>`;
  const linhaPasso = (
    s,
    cam,
  ) => `<div class="passo" data-cam="${cam}" style="--zc:${(ZONAS_INFO[s.z] || ZONAS_INFO.leve).c}">
      <span class="alca" aria-label="Arrastar">⋮⋮</span>
      <select class="input ksel" data-cam="${cam}" data-f="k">${Object.entries(PASSOS)
        .map(([k, l]) => `<option value="${k}" ${s.k === k ? 'selected' : ''}>${l}</option>`)
        .join('')}</select>
      <input class="input vin" data-cam="${cam}" data-f="v" data-mask="dec" data-int="4" inputmode="decimal" value="${esc(String(s.v).replace('.', ','))}">
      ${s.k === 'dp' || s.k === 'es' ? '<select class="input" disabled><option>min</option></select>' : medSel(s.med, cam)}${s.k === 'es' ? `<input class="input" data-cam="${cam}" data-f="t" maxlength="60" placeholder="Ex.: 20 afundos" value="${esc(s.t || '')}">` : alvoLivre(s) ? '<span></span>' : temPc(s) ? `<label class="pc-campo"><input class="input pcin" data-cam="${cam}" data-f="pc" data-mask="pace" inputmode="numeric" placeholder="5:40" value="${paceCurto(s.pc)}"><span>/km</span></label>` : zonaSel(s.z, cam)}
      <em class="pace-dica">${alvoLivre(s) ? alvoLivre(s) : temPc(s) ? `ritmo próprio · ${s.med === 'min' ? 'dist.' : 'tempo'} ≈ ${s.med === 'min' ? kmTxt((s.v * 60) / s.pc) : tempoAsp((s.med === 'km' ? s.v : s.v / 1000) * s.pc)} · <button type="button" class="link-btn tiny" data-semPc="${cam}">usar zona</button>` : perfil.pse ? pseTxt(s.z, true) + ' <span>(modo adaptação)</span>' : `pace ${paceZonaTxt(s.z, perfil)}${perfil.paces && (perfil.paces[s.z] || s.z === 'rec') ? '' : ' <span>(média, sem teste)</span>'} · ${s.med === 'min' ? 'dist.' : 'tempo'} est. ≈ ${estimaPasso(s, perfil).txt}`}</em>
      <button type="button" class="x-passo" data-del="${cam}" aria-label="Remover">${I.x}</button></div>`;
  const desenhar = (r) => {
    r.querySelector('#passos').innerHTML =
      t.estrutura
        .map((s, i) =>
          s.k === 'rep'
            ? `<div class="serie" data-cam="${i}"><div class="serie-h"><span class="alca" aria-label="Arrastar">⋮⋮</span><b>Repetir</b><input class="input nin" data-cam="${i}" data-f="n" data-mask="num" data-max="2" inputmode="numeric" value="${s.n}"><b>vezes</b><button type="button" class="x-passo" data-del="${i}" aria-label="Remover série">${I.x}</button></div>
          <div class="serie-c">${(s.passos || []).map((p, j) => linhaPasso(p, i + '.' + j)).join('')}<button type="button" class="link-btn small" data-addin="${i}">+ passo na série</button></div></div>`
            : linhaPasso(s, String(i)),
        )
        .join('') || '<p class="small muted">Adicione os passos do treino abaixo.</p>';
    r.querySelector('#perf').innerHTML = perfilHTML(t.estrutura, perfil, true);
    r.querySelector('#tot').innerHTML = `${(() => {
      const tt = estimaTotal(t.estrutura, perfil);
      return `<b>${tt.soDist ? '' : '≈ '}${tt.km}</b> · ${tt.soTempo ? '' : '≈ '}${tt.tempo}`;
    })()}${perfil.paces ? '' : ' <span class="tiny dim">(estimativa com paces médios)</span>'}`;
    r.querySelector('#desc-auto').textContent = descreverEstrutura(t.estrutura, perfil);
    // aviso de salto ao vivo, enquanto o treinador mexe na distância
    const se = r.querySelector('#salto-ed'),
      sR = S.cache.saltoRefs;
    const sa =
      sR && sR.alunoId === alunoId && base.data >= hojeISO() && t.tipo !== 'prova' && !temCaminhada(t.estrutura)
        ? saltoAceito(
            saltoTreino(base.data, resumoEstrutura(t.estrutura, perfil).km, sR.refs, sessao && sessao.id),
            resumoEstrutura(t.estrutura, perfil).km,
          )
        : null;
    if (se) {
      se.hidden = !sa;
      se.innerHTML = sa
        ? `${icT(I.alerta)}<div class="grow"><span>${esc(saltoTxt(sa))}</span><div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn sm" id="salto-ok-ed">Ok, entendi</button><span class="tiny dim">Se o aluno já corre essa distância, confirme e o aviso some.</span></div></div>`
        : '';
      const bo = se.querySelector('#salto-ok-ed');
      if (bo)
        bo.onclick = async () => {
          bo.disabled = true;
          // confirma até este treino e até o maior treino planejado dele que já estava com aviso
          const km = resumoEstrutura(t.estrutura, perfil).km;
          const futuros = (sR.refs || []).filter((x) => !String(x.id).startsWith('c') && x.dia >= hojeISO());
          const okKm = Math.max(
            km,
            ...futuros.filter((x) => saltoAceito(saltoTreino(x.dia, x.km, sR.refs, x.id), x.km)).map((x) => x.km),
          );
          const { data: mm } = await sb
            .from('nx_membros')
            .select('corrida')
            .eq('org_id', S.org.id)
            .eq('user_id', alunoId)
            .maybeSingle();
          const salto_ok = { km: Math.round(okKm * 10) / 10, em: hojeISO() };
          const { error } = await sb
            .from('nx_membros')
            .update({ corrida: { ...((mm && mm.corrida) || {}), salto_ok } })
            .eq('org_id', S.org.id)
            .eq('user_id', alunoId);
          if (error) {
            bo.disabled = false;
            return toast('Não foi possível salvar.', true);
          }
          sR.ok = salto_ok;
          // guarda também fora do editor: ao salvar o treino a planilha recarrega com o aluno antigo (sem o salto_ok)
          (S.cache.saltoOk = S.cache.saltoOk || {})[alunoId] = salto_ok;
          toast(`Entendido. Sem aviso até ${f1(salto_ok.km)} km para este aluno.`);
          desenhar(r);
        };
    }
  };
  const pega = (cam) => {
    const [a, b] = String(cam).split('.').map(Number);
    return b == null ? { lista: t.estrutura, i: a } : { lista: t.estrutura[a].passos, i: b };
  };
  openSheet(
    `<p class="eyebrow">${sessao ? 'Editar treino' : 'Novo treino'} · ${fmtDia(base.data)}</p>
    <div class="grid2" style="margin-top:12px"><label class="field"><span>Nome do treino</span><input class="input" id="t-nome" value="${esc(t.titulo || '')}" placeholder="Ex.: 6 × 800 m"></label><label class="field"><span>Tipo</span><select class="input" id="t-tipo">${TIPOS_CORRIDA.map(([k, l]) => `<option value="${k}" ${t.tipo === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <label class="field sobre-ed-f" style="margin-top:10px"><span>Explicação do treino para o aluno</span><textarea class="textarea sobre-ed" id="t-sobre" rows="2" placeholder="Ex.: forte e contínuo, sem parar">${esc(sobreDoTreino(t))}</textarea><span class="tiny dim">Já vem com o texto padrão do tipo. Pode mudar só para este treino ou apagar.</span></label>
    <div class="card perf-card"><div id="perf"></div><div class="row between" style="margin-top:8px"><span class="small" id="tot"></span><span class="legenda">${Object.entries(
      ZONAS_INFO,
    )
      .map(([, z]) => `<i style="background:${z.c}" title="${z.n}"></i>`)
      .join(
        '',
      )}</span></div><p class="tiny dim" id="desc-auto" style="margin-top:6px"></p><p class="salto-ed" id="salto-ed" hidden></p></div>
    <div id="passos" class="passos"></div>
    <div class="add-passos">${Object.entries(PASSOS)
      .map(([k, l]) => `<button type="button" class="chip" data-add="${k}">+ ${l}</button>`)
      .join(
        '',
      )}<button type="button" class="chip" data-add="rep">+ Série (repetir)</button><button type="button" class="chip" id="kpk-abrir">+ Km por km</button></div>
    <div class="card kpk" id="kpk" hidden><b>Plano de prova km por km</b><p class="tiny dim" style="margin-top:4px">Cria um passo para cada quilômetro, com o ritmo de cada um. Depois é só ajustar km a km. Substitui os passos de corrida do treino (aquecimento e desaquecimento ficam).</p>
      <div class="kpk-dist">${[
        ['5', '5 km'],
        ['10', '10 km'],
        ['21.1', '21,1 km'],
        ['42.2', '42,2 km'],
      ]
        .map(([v, l]) => `<button type="button" class="chip" data-kpkd="${v}">${l}</button>`)
        .join('')}</div>
      <div class="grid3" style="margin-top:8px"><label class="field"><span>Distância (km)</span><input class="input" id="kpk-d" data-mask="dec" data-int="3" inputmode="decimal" placeholder="21,1"></label><label class="field"><span>Ritmo do 1º km</span><input class="input" id="kpk-a" data-mask="pace" inputmode="numeric" placeholder="5:40"></label><label class="field"><span>Ritmo do último (opcional)</span><input class="input" id="kpk-b" data-mask="pace" inputmode="numeric" placeholder="5:20"></label></div>
      <div class="row" style="gap:8px;margin-top:4px"><button type="button" class="btn sm" id="kpk-gerar">Criar os quilômetros</button><button type="button" class="btn ghost sm" id="kpk-fechar">Cancelar</button></div></div>
    <label class="field" style="margin-top:16px"><span>Sua observação para o aluno (opcional)</span><textarea class="textarea" id="t-desc" placeholder="Ex.: terreno plano, hidrate a cada 20 min">${esc(t.descricao || '')}</textarea></label>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn grow" id="t-salvar">Salvar treino ${I.check}</button>${sessao ? '<button class="btn ghost" id="t-dup">Duplicar</button>' : ''}</div><div id="t-escopo" class="card" style="margin-top:10px" hidden></div>
    <div class="row between" style="margin-top:12px"><button class="link-btn small" id="t-modelo">Salvar como modelo</button>${sessao ? '<button class="link-btn small" id="t-del" style="color:var(--err)">Excluir treino</button>' : ''}</div>`,
    (r) => {
      desenhar(r);
      if (feito && sessao) montarFeito(r, feito, sessao);
      const pc = r.querySelector('#passos');
      pc.addEventListener('change', (e) => {
        const el = e.target.closest('[data-cam]');
        if (!el || !el.dataset.f) return;
        if (el.dataset.f === 'n') {
          t.estrutura[+el.dataset.cam].n = Math.max(1, Math.round(num(el.value) || 1));
          desenhar(r);
          return;
        }
        const { lista, i } = pega(el.dataset.cam);
        const f = el.dataset.f;
        if (f === 'pc') {
          const pc = lerPace(el.value);
          if (!pc) {
            toast('Escreva o ritmo como 5:40.', true);
            return desenhar(r);
          }
          Object.assign(lista[i], { pc, z: zonaDoRitmo(pc, perfil) });
          return desenhar(r);
        }
        lista[i][f] = f === 'v' ? num(el.value) || 0 : el.value;
        if (f === 'k' && el.value === 'rc' && lista[i].z !== 'rec') lista[i].z = 'rec';
        if (f === 'k' && el.value === 'es')
          Object.assign(lista[i], {
            z: 'rec',
            med: 'min',
            v: lista[i].med === 'min' ? lista[i].v : 1,
            t: lista[i].t || '',
          });
        if (f === 'k' && el.value === 'dp')
          Object.assign(lista[i], { z: 'rec', med: 'min', v: lista[i].med === 'min' ? lista[i].v : 1 });
        if (f === 'k' && (el.value === 'aq' || el.value === 'dq')) lista[i].z = 'leve';
        desenhar(r);
      });
      pc.addEventListener('click', (e) => {
        const d = e.target.closest('[data-del]'),
          ai = e.target.closest('[data-addin]'),
          sp = e.target.closest('[data-sempc]');
        if (sp) {
          const { lista, i } = pega(sp.dataset.sempc);
          delete lista[i].pc;
          return desenhar(r);
        }
        if (d) {
          const { lista, i } = pega(d.dataset.del);
          lista.splice(i, 1);
          desenhar(r);
        }
        if (ai) {
          t.estrutura[+ai.dataset.addin].passos.push(passo('co', 400, 'm', 'intervalado'));
          desenhar(r);
        }
      });
      r.querySelector('.add-passos').onclick = (e) => {
        const b = e.target.closest('[data-add]');
        if (!b) return;
        const k = b.dataset.add;
        const novo =
          k === 'rep'
            ? serie(4, [passo('co', 400, 'm', 'intervalado'), passo('rc', 90, 'm', 'rec')])
            : k === 'aq'
              ? passo('aq', 2, 'km', 'leve')
              : k === 'dq'
                ? passo('dq', 1, 'km', 'leve')
                : k === 'rc'
                  ? passo('rc', 2, 'min', 'rec')
                  : k === 'ca'
                    ? passo('ca', 2, 'min', 'rec')
                    : k === 'dp'
                      ? passo('dp', 1, 'min', 'rec')
                      : k === 'lv'
                        ? passo('lv', 10, 'min', 'leve')
                        : k === 'es'
                          ? { ...passo('es', 1, 'min', 'rec'), t: '' }
                          : passo('co', 2, 'km', 'leve');
        const iDq = t.estrutura.findIndex((s) => s.k === 'dq');
        if (k === 'aq') t.estrutura.unshift(novo);
        else if (k !== 'dq' && iDq >= 0) t.estrutura.splice(iDq, 0, novo);
        else t.estrutura.push(novo);
        desenhar(r);
      };
      const kpk = r.querySelector('#kpk');
      r.querySelector('#kpk-abrir').onclick = () => {
        kpk.hidden = false;
        kpk.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
      r.querySelector('#kpk-fechar').onclick = () => (kpk.hidden = true);
      kpk.querySelector('.kpk-dist').onclick = (e) => {
        const b = e.target.closest('[data-kpkd]');
        if (b) r.querySelector('#kpk-d').value = b.dataset.kpkd.replace('.', ',');
      };
      r.querySelector('#kpk-gerar').onclick = () => {
        const dist = num(r.querySelector('#kpk-d').value),
          pa = lerPace(r.querySelector('#kpk-a').value),
          pbTxt = r.querySelector('#kpk-b').value.trim(),
          pb = pbTxt ? lerPace(pbTxt) : pa;
        if (!(dist > 0 && dist <= 100)) return toast('Informe a distância em km.', true);
        if (!pa || !pb) return toast('Escreva o ritmo como 5:40.', true);
        const aq = t.estrutura.filter((x) => x.k === 'aq'),
          dq = t.estrutura.filter((x) => x.k === 'dq');
        t.estrutura = [...aq, ...passosKmPorKm(dist, pa, pb, perfil), ...dq];
        if (!r.querySelector('#t-nome').value.trim()) r.querySelector('#t-nome').value = `Prova ${f1(dist)} km`;
        kpk.hidden = true;
        desenhar(r);
        toast('Pronto. Ajuste o ritmo de cada km se precisar.');
      };
      // reordenar passos arrastando pela alça
      arrastar(pc, {
        item: '.passo, .serie',
        handle: '.alca',
        alvo: '.passo, .serie',
        soltar: (el, alvoEl) => {
          const de = el.dataset.cam,
            para = alvoEl.dataset.cam;
          if (de === para || para.startsWith(de + '.')) return;
          const o = pega(de),
            d = pega(para);
          const mov = o.lista[o.i];
          if (mov.k === 'rep' && d.lista !== t.estrutura)
            return toast('Uma série não pode ficar dentro de outra.', true);
          const ref = d.lista[d.i],
            mesma = o.lista === d.lista,
            desce = mesma && o.i < d.i;
          o.lista.splice(o.i, 1);
          const idx = d.lista.indexOf(ref);
          d.lista.splice(desce ? idx + 1 : idx, 0, mov);
          desenhar(r);
        },
      });
      const lerTopo = () => {
        t.titulo = r.querySelector('#t-nome').value.trim();
        t.tipo = tipoDoPlano({ titulo: t.titulo, tipo: r.querySelector('#t-tipo').value });
        t.descricao = r.querySelector('#t-desc').value.trim();
        const sb_ = r.querySelector('#t-sobre').value.trim();
        t.sobre = sb_ === sobreTreino(t.tipo) ? null : sb_; // igual ao padrão: guarda vazio e segue o padrão
      };
      // ao trocar o tipo, a explicação acompanha, a não ser que o treinador já tenha escrito a dele
      let tipoAnt = r.querySelector('#t-tipo').value;
      // nome começando por "Prova": o tipo passa para Prova sozinho, se ainda estiver num tipo leve
      r.querySelector('#t-nome').addEventListener('input', (e) => {
        const sel = r.querySelector('#t-tipo');
        const novo = tipoDoPlano({ titulo: e.target.value, tipo: sel.value });
        if (novo !== sel.value) {
          sel.value = novo;
          sel.dispatchEvent(new Event('change'));
        }
      });
      r.querySelector('#t-tipo').addEventListener('change', (e) => {
        const ta = r.querySelector('#t-sobre');
        if (ta.value.trim() === sobreTreino(tipoAnt) || !ta.value.trim()) ta.value = sobreTreino(e.target.value);
        tipoAnt = e.target.value;
      });
      const linha = () => {
        lerTopo();
        const rs = resumoEstrutura(t.estrutura, perfil);
        const zs = achatar(t.estrutura, perfil)
          .filter((s) => s.k === 'co')
          .sort((a, b) => b.seg - a.seg);
        return {
          data: t.data,
          tipo: t.tipo,
          titulo: t.titulo || null,
          estrutura: t.estrutura,
          distancia_km: Math.round(rs.km * 10) / 10,
          duracao_min: Math.round(rs.seg / 60),
          zona: zs[0] ? (zs[0].z === 'rec' ? 'leve' : zs[0].z) : null,
          descricao: t.descricao || null,
          sobre: t.sobre,
        };
      };
      let escopoC = null; // 'dia' ou 'semanas'
      r.querySelector('#t-salvar').onclick = async (e) => {
        if (!t.estrutura.length) return toast('Adicione pelo menos um passo.', true);
        const btn = e.currentTarget;
        btn.disabled = true;
        const row = linha();
        const diaSem = dia(row.data).getDay();
        const NOME_DIA = ['domingos', 'segundas', 'terças', 'quartas', 'quintas', 'sextas', 'sábados'][diaSem];
        // onde mais isso pode valer: os próximos treinos iguais (mesmo dia da semana e mesmo tipo) ou, se for novo, toda semana até o fim da planilha
        let proximos = [],
          datasNovas = [];
        if (!escopoC) {
          if (sessao) {
            const { data: fut } = await sb
              .from('nx_plano_corrida')
              .select('id,data,tipo,liberado,garmin_workout_id')
              .eq('aluno_id', alunoId)
              .eq('tipo', sessao.tipo)
              .gt('data', sessao.data)
              .gte('data', hojeISO());
            proximos = (fut || []).filter((x) => dia(x.data).getDay() === diaSem);
          } else {
            const { data: ult } = await sb
              .from('nx_plano_corrida')
              .select('data')
              .eq('aluno_id', alunoId)
              .order('data', { ascending: false })
              .limit(1);
            const fimPlano = ult && ult[0] ? ult[0].data : null;
            for (let k = 1; fimPlano && k <= 52; k++) {
              const d = dia(row.data);
              d.setDate(d.getDate() + 7 * k);
              if (isoDia(d) > fimPlano) break;
              datasNovas.push(isoDia(d));
            }
          }
          if (proximos.length || datasNovas.length) {
            btn.disabled = false;
            const box = r.querySelector('#t-escopo');
            box.hidden = false;
            box.innerHTML = `<p class="small" style="margin:0 0 8px"><b>Aplicar onde?</b></p><div class="stack">
              <button type="button" class="list-item" data-escc="dia" style="width:100%;text-align:left"><div class="grow"><b>Só ${sessao ? 'neste treino' : 'neste dia'}</b><div class="small muted">${fmtDia(row.data)}</div></div></button>
              <button type="button" class="list-item" data-escc="semanas" style="width:100%;text-align:left"><div class="grow"><b>${sessao ? `Também nos próximos ${proximos.length} (${NOME_DIA} de ${esc(nomeTipo(sessao.tipo).toLowerCase())})` : `Toda semana, nas ${NOME_DIA}`}</b><div class="small muted">${
                sessao
                  ? `Até ${fmtDia(
                      proximos
                        .map((x) => x.data)
                        .sort()
                        .pop(),
                    )}. Esses treinos ficam iguais a este e perdem a progressão que tinham.`
                  : `${datasNovas.length + 1} semanas, até ${fmtDia(datasNovas[datasNovas.length - 1])}, quando termina a planilha.`
              }</div></div></button></div>`;
            box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            box.onclick = (ev) => {
              const b = ev.target.closest('[data-escc]');
              if (!b) return;
              escopoC = b.dataset.escc;
              r._escProx = proximos;
              r._escDatas = datasNovas;
              r.querySelector('#t-salvar').click();
            };
            return;
          }
          escopoC = 'dia';
        }
        if (escopoC === 'semanas') {
          proximos = r._escProx || [];
          datasNovas = r._escDatas || [];
        } else {
          proximos = [];
          datasNovas = [];
        }
        const { error } = sessao
          ? await sb.from('nx_plano_corrida').update(row).eq('id', sessao.id)
          : await sb.from('nx_plano_corrida').insert(
              [row.data, ...datasNovas].map((d) => ({
                ...row,
                data: d,
                org_id: S.org.id,
                aluno_id: alunoId,
                criado_por: S.user.id,
              })),
            );
        let erroProx = null;
        if (!error && proximos.length) {
          const { data: dt, ...igual } = row;
          ({ error: erroProx } = await sb
            .from('nx_plano_corrida')
            .update(igual)
            .in(
              'id',
              proximos.map((x) => x.id),
            ));
        }
        if (error || erroProx) {
          btn.disabled = false;
          escopoC = null;
          return toast('Não foi possível salvar.', true);
        }
        closeSheet();
        // aviso de salto: o treino salvo ficou mais de 10% acima do mais longo dos 30 dias anteriores
        const sR = S.cache.saltoRefs;
        const sa =
          sR && sR.alunoId === alunoId && row.data >= hojeISO() && row.tipo !== 'prova' && !temCaminhada(row.estrutura)
            ? saltoAceito(saltoTreino(row.data, row.distancia_km, sR.refs, sessao && sessao.id), row.distancia_km)
            : null;
        toast(
          (proximos.length
            ? `Treino salvo, e também nos próximos ${proximos.length}.`
            : datasNovas.length
              ? `Treino salvo em ${datasNovas.length + 1} semanas.`
              : 'Treino salvo!') +
            (sa
              ? ` Atenção, ele ficou ${sa.pct}% acima do treino mais longo dos últimos 30 dias (${f1(sa.mx)} km). Para ficar no limite, até ${f1(sa.lim)} km.`
              : ''),
        );
        aoSalvar();
        // próximos treinos que já estavam no relógio: manda a versão nova
        const noRel = proximos.filter((x) => x.liberado && x.garmin_workout_id);
        if (noRel.length && S.cache.garmOn)
          enviarGarmin(
            alunoId,
            noRel.map((x) => ({ ...row, id: x.id, data: x.data, liberado: true })),
            perfil,
          ).catch(() => {});
        // treino já liberado e enviado ao Garmin: manda a versão nova para o relógio
        if (sessao && sessao.liberado && S.cache.garmOn)
          enviarGarmin(alunoId, [{ ...sessao, ...row, id: sessao.id, liberado: true }], perfil)
            .then((r) => {
              if (r.enviados) toast(`Treino atualizado também no ${nomeRelogio(r)} do aluno ⌚`);
            })
            .catch(() => {});
      };
      const dup = r.querySelector('#t-dup');
      if (dup)
        dup.onclick = async () => {
          const row = linha();
          const d = dia(row.data);
          d.setDate(d.getDate() + 1);
          const { error } = await sb
            .from('nx_plano_corrida')
            .insert({ ...row, data: isoDia(d), org_id: S.org.id, aluno_id: alunoId, criado_por: S.user.id });
          if (error) return toast('Não foi possível duplicar.', true);
          closeSheet();
          toast('Duplicado no dia seguinte. Arraste para onde quiser.');
          aoSalvar();
        };
      const del = r.querySelector('#t-del');
      if (del)
        del.onclick = async () => {
          if (sessao.garmin_workout_id)
            await chamarGarmin({ acao: 'remover_treinos', aluno_id: alunoId, itens: [{ plano_id: sessao.id }] }).catch(
              () => {},
            );
          const { error } = await sb.from('nx_plano_corrida').delete().eq('id', sessao.id);
          if (error) return toast('Não foi possível excluir.', true);
          closeSheet();
          toast('Treino excluído.');
          aoSalvar();
        };
      r.querySelector('#t-modelo').onclick = async () => {
        lerTopo();
        const nome = t.titulo || nomeTipo(t.tipo);
        const { data: novo, error } = await sb
          .from('nx_modelos_corrida')
          .insert({ org_id: S.org.id, nome, tipo: t.tipo, estrutura: t.estrutura, criado_por: S.user.id })
          .select('*')
          .single();
        if (error) return toast('Não foi possível salvar o modelo.', true);
        if (modelos && novo) modelos.push(novo);
        toast(`Modelo “${nome}” salvo na biblioteca.`);
      };
    },
  );
}

// quem tem Garmin conectado treina com o relógio (o carro-chefe): o "Treinar pelo celular" perde o destaque
// e fica do mesmo tamanho do "Registrar"; para quem tem outro relógio ou nenhum, continua em destaque
let GARMIN_CONECTADO = null;
function gpsSemDestaqueGarmin(raiz) {
  const bts = raiz ? raiz.querySelectorAll('.gps-pri') : [];
  if (!bts.length || S.staff) return;
  if (!GARMIN_CONECTADO)
    GARMIN_CONECTADO = sb
      .from('nx_integracoes')
      .select('provedor')
      .eq('user_id', S.user.id)
      .eq('provedor', 'garmin')
      .limit(1)
      .then(
        ({ data }) => !!(data && data.length),
        () => false,
      );
  GARMIN_CONECTADO.then((tem) => tem && bts.forEach((b) => b.classList.add('ghost')));
}

/* ---------- detalhe do treino para o aluno ---------- */
function verTreinoPlanilha(p, perfil, feito) {
  const est = estruturaFazer(p);
  const cam = p.tipo === 'caminhada';
  const passoH = (s, extra = '', nKm = 0) => {
    if (alvoLivre(s))
      return `<div class="passo-v" style="--zc:#9aa8c0"><b>${PASSOS[s.k]}${extra}</b><span>${medTxt(s)} · <strong>${alvoLivre(s)}</strong></span></div>`;
    const z = ZONAS_INFO[s.z] || ZONAS_INFO.leve;
    if (temPc(s))
      return `<div class="passo-v" style="--zc:${z.c}"><b>${nKm === 'Final' ? 'Final' : nKm ? `Km ${nKm}` : PASSOS[s.k] + extra}</b><span>${medTxt(s)} · <strong>${fmtPace(s.pc)}</strong> <em class="alvo-t">${s.med === 'min' ? `dist. ≈ ${kmTxt((s.v * 60) / s.pc)}` : `em ${tempoAsp((s.med === 'km' ? s.v : s.v / 1000) * s.pc)}`}</em></span></div>`;
    const pzt = paceZonaTxt(s.z, perfil);
    const e = estimaPasso(s, perfil);
    const alvoT =
      perfil && perfil.pse
        ? ''
        : ` <em class="alvo-t">${e.tipo === 'dist' ? 'dist. est.' : 'tempo est.'} ≈ ${e.txt}</em>`;
    return `<div class="passo-v" style="--zc:${z.c}"><b>${PASSOS[s.k]}${extra}</b><span>${medTxt(s)} · ${z.n} · <strong>${pzt}</strong>${alvoT}</span></div>`;
  };
  openSheet(
    `<p class="eyebrow">${fmtDia(p.data)} · ${esc(nomeTipo(p.tipo))}</p><div class="h2" style="margin-top:4px">${esc(p.titulo || nomeTipo(p.tipo))}</div>
    ${sobreDoTreino(p) ? `<p class="small muted" style="margin-top:6px">${esc(sobreDoTreino(p))}</p>` : ''}
    ${!feito && !S.staff && est.length && !semCorrida(p) ? '<div data-preaq></div>' : ''}
    <div class="card perf-card" style="margin-top:12px">${perfilHTML(est, perfil, true)}<p class="small" style="margin-top:8px">${(() => {
      if (cam) return `<b>${(est[0] && est[0].med === 'min' && est[0].v) || p.duracao_min} min</b> de caminhada`;
      const t = estimaTotal(est, perfil);
      return `<b>${t.soDist ? '' : '≈ '}${t.km}</b> · ${t.soTempo ? '' : '≈ '}${t.tempo}`;
    })()}</p></div>
    <div class="stack" style="margin-top:12px">${(() => {
      let nKm = 0;
      return est
        .map((s) =>
          s.k === 'rep'
            ? `<div class="serie-v"><b>Repita ${s.n} vezes:</b>${(s.passos || []).map((x) => passoH(x)).join('')}</div>`
            : temPc(s)
              ? passoH(s, '', s.med === 'km' && s.v === 1 ? ++nKm : 'Final')
              : passoH(s),
        )
        .join('');
    })()}</div>
    ${p.descricao ? `<div class="card" style="margin-top:12px"><span class="eyebrow">Observação do treinador</span><p style="margin-top:6px;white-space:pre-line">${esc(p.descricao)}</p></div>` : ''}
    ${
      feito
        ? `<a class="btn ghost block" href="#/corrida/${feito.id}" style="margin-top:16px">✓ Feito: ${fmtKm(feito.distancia_m, 1)} · ${fmtPace(paceDe(feito))}</a>`
        : !S.staff && podeFazerNoCelular(p)
          ? `<p class="small muted" style="margin-top:16px;font-weight:700">${cam ? 'Caminhar com o celular' : 'Treinar pelo celular'}</p><div class="grid2 gps-onde" style="margin-top:8px"><a class="btn gps-pri" href="#/gps/${p.id}" data-close>${I.play} Na rua</a><a class="btn gps-pri" href="#/gps/${p.id}/esteira" data-close>${GPS_IC.esteira} Na esteira</a></div>
    ${p.data < hojeISO() ? '<p class="tiny dim" style="margin-top:6px;text-align:center">Treino de outro dia? Pode fazer agora: ele conta para este treino da planilha.</p>' : ''}
    <button class="btn ghost block" id="reg-agora" style="margin-top:8px">${I.plus} ${cam ? 'Já caminhei: registrar' : 'Já corri: registrar'}</button>`
          : `<button class="btn block" id="reg-agora" style="margin-top:16px">${I.plus} ${cam ? 'Registrar esta caminhada' : 'Registrar esta corrida'}</button>`
    }
    ${!feito && !S.staff && p.data >= hojeISO() && est.length ? `<button class="btn ghost block gar-btn" id="gar-env" style="margin-top:8px" hidden>${RELOGIO_IC} ${p.garmin_enviado_em ? 'Já está no seu relógio ✓ · reenviar' : 'Enviar para o meu relógio'}</button>` : ''}
    <button class="btn ghost block" data-close style="margin-top:8px">Fechar</button>`,
    (r) => {
      gpsSemDestaqueGarmin(r);
      mobAquecPreencher(r, { data: p.data, painel: true }).catch(() => {});
      const b = r.querySelector('#reg-agora');
      if (b)
        b.onclick = () =>
          registrarCorrida(S.user.id, (id) => {
            location.hash = '#/corrida/' + id;
          });
      const g = r.querySelector('#gar-env');
      if (g) {
        sb.from('nx_integracoes')
          .select('provedor,escopo')
          .eq('user_id', S.user.id)
          .in('provedor', ['garmin', 'intervals'])
          .then(
            ({ data }) => {
              if ((data || []).some((i) => i.provedor === 'garmin' || icuEscreve(i))) g.hidden = false;
            },
            () => {},
          );
        g.onclick = async () => {
          g.disabled = true;
          g.textContent = 'Enviando…';
          try {
            const res = await enviarGarmin(S.user.id, [p], perfil);
            if (res.enviados) {
              p.garmin_enviado_em = new Date().toISOString();
              g.innerHTML = `${RELOGIO_IC} No seu relógio ✓`;
              toast(
                res.via === 'intervals'
                  ? 'Treino enviado! Abra o app do relógio (Zepp, Coros, Huawei…) e sincronize para ele aparecer.'
                  : 'Treino enviado! Sincronize o relógio para ele aparecer.',
              );
            } else {
              g.disabled = false;
              g.textContent = 'Tentar de novo';
              toast(
                res.precisa_reconectar
                  ? 'Reconecte o relógio na aba Conexões para liberar o envio de treinos.'
                  : res.sem_garmin
                    ? 'Conecte o relógio na aba Conexões.'
                    : 'Não consegui enviar agora. Tente de novo.',
                true,
              );
            }
          } catch (er) {
            g.disabled = false;
            g.textContent = 'Tentar de novo';
            toast(er.message, true);
          }
        };
      }
    },
  );
}

/* ================= PROVAS NA PLANILHA + POLIMENTO ================= */
const kmDaProva = (txt) => {
  const m = String(txt || '')
    .replace(',', '.')
    .match(/\d+(\.\d+)?/);
  const v = m ? +m[0] : 10;
  return /mi(lha)?s?\b/i.test(txt || '') ? v * 1.609 : v;
};
const janelaPolimento = (km) => (km >= 30 ? 14 : km >= 15 ? 10 : 7);
const fatorPolimento = (diasAntes) => (diasAntes <= 2 ? 0.45 : diasAntes <= 7 ? 0.6 : 0.8);
const diasAte = (iso) => Math.round((dia(iso) - dia(hojeISO())) / 864e5);
function arredPasso(v, med) {
  if (med === 'km') return Math.max(1, Math.round(v * 2) / 2);
  if (med === 'm') return Math.max(100, Math.round(v / 100) * 100);
  return Math.max(5, Math.round(v / 5) * 5);
}
function reduzirEstrutura(est, f) {
  return est.map((s) =>
    s.k === 'rep'
      ? { ...s, n: Math.max(1, Math.round(s.n * f)) }
      : s.k === 'co'
        ? { ...s, v: arredPasso(s.v * f, s.med) }
        : clone(s),
  );
}
function tempoAteProva(iso) {
  const d = diasAte(iso);
  if (d <= 0) return { big: d === 0 ? 'Hoje' : '–', un: d === 0 ? '' : '', txt: d === 0 ? 'é hoje!' : 'já passou' };
  if (d < 7)
    return {
      big: String(d),
      un: d === 1 ? 'dia' : 'dias',
      txt: d === 1 ? 'é amanhã' : `é nesta semana · faltam ${d} dias`,
    };
  const s = Math.floor(d / 7),
    r = d % 7,
    sr = Math.round(d / 7);
  return {
    big: String(sr),
    un: sr === 1 ? 'semana' : 'semanas',
    txt: `faltam ${s} semana${s > 1 ? 's' : ''}${r ? ` e ${r} dia${r > 1 ? 's' : ''}` : ''} (${d} dias)`,
  };
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-pa-nav]');
  if (!b) return;
  const car = b.closest('.prova-alertas').querySelector('.pa-car');
  car.scrollBy({ left: +b.dataset.paNav * car.clientWidth, behavior: 'smooth' });
});
document.addEventListener(
  'scroll',
  (e) => {
    const car = e.target;
    if (!car.classList || !car.classList.contains('pa-car')) return;
    const box = car.closest('.prova-alertas');
    const n = car.children.length;
    const i = Math.round(car.scrollLeft / Math.max(1, car.clientWidth));
    const lab = box.querySelector('[data-pa-i]');
    if (lab) lab.textContent = i + 1;
    box.querySelectorAll('[data-pa-nav]').forEach((x) => {
      x.disabled = x.dataset.paNav === '-1' ? i <= 0 : i >= n - 1;
    });
  },
  true,
);
function provasBannerHTML(provas, staff, semPol) {
  if (!provas.length) return '';
  const varias = provas.length > 1;
  return `<div class="prova-alertas">${varias ? `<div class="pa-nav"><span class="pa-cont"><b data-pa-i>1</b> de ${provas.length} provas</span><button type="button" class="pa-seta" data-pa-nav="-1" aria-label="Prova anterior" disabled>${I.back}</button><button type="button" class="pa-seta" data-pa-nav="1" aria-label="Próxima prova">${I.chev}</button></div>` : ''}<div class="pa-car">${provas
    .map((p, i) => {
      const t = tempoAteProva(p.data);
      const km = kmDaProva(p.distancia);
      const jan = janelaPolimento(km);
      const d = diasAte(p.data);
      const outra = provas[i + 1] && Math.round((dia(provas[i + 1].data) - dia(p.data)) / 864e5);
      const fase =
        !staff || semPol
          ? ''
          : d <= jan
            ? '<span class="pa-fase">Janela de polimento</span>'
            : `<span class="pa-fase off">Janela de polimento a partir de ${fmtCurto(isoDia(dia(p.data).getTime() - jan * 864e5) + 'T12:00:00')}</span>`;
      return `<div class="prova-alerta"><div class="pa-n"><b>${t.big}</b><span>${t.un}</span></div>
      <div class="grow" style="min-width:0"><span class="pa-ey">${icT(I.flag)}${staff ? 'Aluno tem prova' : 'Você tem prova'}</span><b class="pa-t">${esc(p.titulo)}</b>
        <span class="pa-s">${fmtDiaSem(p.data)}${p.distancia ? ' · ' + esc(p.distancia) : ''}${p.meta ? ' · meta ' + esc(p.meta) : ''}</span>
        <span class="pa-s pa-falta">${t.txt}</span>
        ${staff && outra && outra <= 14 ? `<span class="pa-s" style="color:var(--prova);font-weight:700">Outra prova ${outra} dia${outra > 1 ? 's' : ''} depois</span>` : ''}${fase}
        ${staff && !semPol ? `<button class="btn sm pa-btn" data-pol="${p.id}">Ver sugestão de polimento</button>` : ''}</div></div>`;
    })
    .join('')}</div>
  ${staff ? `<p class="tiny dim" style="margin-top:2px">${semPol ? 'Sugestão de polimento desligada para este aluno (compete com frequência). <button class="link-btn tiny" data-semp="0">Ligar de novo</button>' : 'O polimento é só sugestão: nada muda na planilha sem você aplicar. <button class="link-btn tiny" data-semp="1">Não sugerir para este aluno</button>'}</p>` : ''}</div>`;
}
function semanaPolimentoPadrao(km) {
  const L = (n, k) => passo('co', n, 'km', k);
  const base = [
    [6, 'Rodagem leve', 'rodagem', [L(km >= 15 ? 7 : 5, 'leve')]],
    [
      4,
      'Ritmo de prova curto',
      'ritmo',
      [
        passo('aq', 2, 'km', 'leve'),
        serie(3, [passo('co', 1, 'km', km >= 15 ? 'maratona' : 'limiar'), passo('rc', 2, 'min', 'rec')]),
        passo('dq', 1, 'km', 'leve'),
      ],
    ],
    [
      2,
      'Soltura + acelerações',
      'regenerativo',
      [passo('co', 20, 'min', 'leve'), serie(4, [passo('co', 100, 'm', 'tiros'), passo('rc', 1, 'min', 'rec')])],
    ],
  ];
  if (km >= 15)
    base.unshift([9, 'Rodagem com ritmo de prova', 'ritmo', [L(3, 'leve'), L(4, 'maratona'), L(2, 'leve')]]);
  if (km >= 30)
    base.unshift(
      [13, 'Último longão (reduzido)', 'longao', [L(16, 'leve')]],
      [
        11,
        '3 × 3 km ritmo de prova',
        'ritmo',
        [
          passo('aq', 2, 'km', 'leve'),
          serie(3, [L(3, 'maratona'), passo('rc', 3, 'min', 'rec')]),
          passo('dq', 1, 'km', 'leve'),
        ],
      ],
    );
  return base.map(([d, titulo, tipo, estrutura]) => ({ d, titulo, tipo, estrutura }));
}
async function polimentoSheet(alunoId, prova, perfil, aoAplicar) {
  const km = kmDaProva(prova.distancia);
  const jan = janelaPolimento(km);
  const hoje = hojeISO();
  const ini = isoDia(dia(prova.data).getTime() - jan * 864e5);
  const fim = isoDia(dia(prova.data).getTime() - 864e5);
  const de = ini > hoje ? ini : hoje;
  const plano = de <= fim ? await buscarPlano(alunoId, de, fim) : [];
  const jaFeito = (p) => /polimento/i.test(p.titulo || '');
  const linhas = plano.map((p) => {
    const est = estruturaDe(p);
    const antes = resumoEstrutura(est, perfil).km;
    const da = Math.round((dia(prova.data) - dia(p.data)) / 864e5);
    const f = fatorPolimento(da);
    const nova = jaFeito(p) ? est : reduzirEstrutura(est, f);
    const depois = resumoEstrutura(nova, perfil).km;
    return { p, nova, antes, depois, da, f, ja: jaFeito(p) };
  });
  const totA = linhas.reduce((a, l) => a + l.antes, 0),
    totD = linhas.reduce((a, l) => a + (l.ja ? l.antes : l.depois), 0);
  const padrao = semanaPolimentoPadrao(km).filter((x) => isoDia(dia(prova.data).getTime() - x.d * 864e5) >= hoje);
  openSheet(
    `<p class="eyebrow">Sugestão de polimento · ${esc(prova.titulo)}</p><div class="h2" style="margin-top:4px">Semana${jan > 7 ? 's' : ''} mais leve${jan > 7 ? 's' : ''} antes da prova?</div><p class="small" style="margin-top:6px;color:var(--prova);font-weight:700">É só uma sugestão. Nada muda na planilha até você tocar em “Aplicar”.</p>
    <p class="small muted" style="margin-top:6px">Prova de ${f1(km)} km em ${fmtDiaSem(prova.data).toLowerCase()}. Sugestão: reduzir o <b>volume</b> nos ${jan} dias antes e manter a <b>intensidade</b> (os tiros e ritmos continuam no mesmo pace, só com menos repetições). Isso chega o aluno descansado sem perder o ritmo.</p>
    <div class="pol-regra"><span>8 a 14 dias antes</span><b>−20%</b><span>3 a 7 dias antes</span><b>−40%</b><span>1 e 2 dias antes</span><b>−55%</b></div>
    ${
      linhas.length
        ? `<div class="stack" style="margin-top:16px">${linhas.map((l) => `<div class="pol-l ${l.ja ? 'ja' : ''}"><div class="grow" style="min-width:0"><b class="ellip" style="display:block">${esc(l.p.titulo || nomeTipo(l.p.tipo))}</b><span class="small muted">${DIAS[dia(l.p.data).getDay()]} ${dia(l.p.data).getDate()} · ${l.da} dia${l.da > 1 ? 's' : ''} antes</span></div>${l.ja ? '<span class="tag ok">já ajustado</span>' : `<span class="pol-km"><s>${f1(l.antes)} km</s> → <b>${f1(l.depois)} km</b></span>`}</div>`).join('')}</div>
      <p class="small" style="margin-top:12px">Volume nesses dias: <b>${f1(totA)} km → ${f1(totD)} km</b></p>
      <label class="aceite" style="margin-top:12px"><input type="checkbox" id="pol-avisar" checked><span>Avisar o aluno que a planilha mudou</span></label>
      ${linhas.some((l) => !l.ja) ? '<button class="btn block" id="pol-ok" style="margin-top:12px">Aplicar polimento</button>' : '<p class="small muted" style="margin-top:12px">O polimento já está aplicado nesses treinos.</p>'}`
        : `<div class="card" style="margin-top:16px"><b>Ainda não há treinos nesses dias</b><p class="small muted" style="margin:4px 0 10px">Posso montar uma semana de polimento pronta para ${f1(km)} km. Depois é só ajustar arrastando.</p>
        ${padrao.length ? `<div class="stack">${padrao.map((x) => `<div class="pol-l"><div class="grow"><b>${esc(x.titulo)}</b><span class="small muted" style="display:block">${x.d} dias antes · ${f1(resumoEstrutura(x.estrutura, perfil).km)} km</span></div>${perfilHTML(x.estrutura, perfil)}</div>`).join('')}</div><button class="btn block" id="pol-criar" style="margin-top:12px">Montar semana de polimento</button>` : '<p class="small muted">A prova está muito próxima para montar treinos.</p>'}</div>`
    }
    <p class="tiny dim" style="margin-top:12px">Base: polimento com redução de volume de 40–60% e intensidade mantida (Bosquet e col., 2007; Mujika e Padilla, 2003).</p>`,
    (r) => {
      const ok = r.querySelector('#pol-ok');
      if (ok)
        ok.onclick = async () => {
          ok.disabled = true;
          for (const l of linhas.filter((x) => !x.ja)) {
            const rs = resumoEstrutura(l.nova, perfil);
            await sb
              .from('nx_plano_corrida')
              .update({
                estrutura: l.nova,
                titulo: `${l.p.titulo || nomeTipo(l.p.tipo)} · polimento`,
                distancia_km: Math.round(rs.km * 10) / 10,
                duracao_min: Math.round(rs.seg / 60),
              })
              .eq('id', l.p.id);
          }
          if (r.querySelector('#pol-avisar').checked) notificarAluno('planilha', alunoId);
          closeSheet();
          toast('Polimento aplicado!');
          aoAplicar();
        };
      const cr = r.querySelector('#pol-criar');
      if (cr)
        cr.onclick = async () => {
          cr.disabled = true;
          const novos = padrao.map((x) => {
            const rs = resumoEstrutura(x.estrutura, perfil);
            return {
              org_id: S.org.id,
              aluno_id: alunoId,
              data: isoDia(dia(prova.data).getTime() - x.d * 864e5),
              tipo: x.tipo,
              titulo: x.titulo + ' · polimento',
              estrutura: x.estrutura,
              distancia_km: Math.round(rs.km * 10) / 10,
              duracao_min: Math.round(rs.seg / 60),
              zona: null,
              criado_por: S.user.id,
            };
          });
          const { error } = await sb.from('nx_plano_corrida').insert(novos);
          if (error) {
            cr.disabled = false;
            return toast('Não foi possível montar.', true);
          }
          closeSheet();
          toast('Semana de polimento montada!');
          aoAplicar();
        };
    },
  );
}

/* ---------- calendário da planilha ---------- */
// dias sem corrida na planilha: day off e dias por conta do aluno (força, bike e caminhada)
const semCorrida = (p) =>
  !!p &&
  (p.tipo === 'folga' || p.tipo === 'forca' || p.tipo === 'bike' || p.tipo === 'caminhada' || p.tipo === 'alongamento');
const FORCA_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/></svg>';
const OFF_IC =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor" opacity=".5"><rect x="2" y="7.6" width="3.6" height="11" rx="1.7"/><rect x="2.6" y="14.8" width="14.6" height="3.8" rx="1.7"/><rect x="3.8" y="18.2" width="2.2" height="3.2" rx=".9"/><rect x="14.4" y="18.2" width="2.2" height="3.2" rx=".9"/></g><g fill="none" stroke="currentColor" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"><path d="M8.2 8.8 9.7 13.4h6.2l1.6 6.6h2.4"/><path d="M8.6 10.4l4.2 2"/></g><circle cx="8" cy="4.5" r="2.5" fill="currentColor"/></svg>'; // pessoa sentada na poltrona
const BIKE_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5 9 9h6l3.5 7.5M12 16.5 9 9M8 6h3M15 9l-1-3h2"/></svg>';
const CAMINHADA_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="4" r="2" fill="currentColor" stroke="none"/><path d="M10 21l2-6 2.5 2.5V21M12 15l1-6-3 1.5L8.5 13M13 9l2 3 2.5 1"/></svg>';
const ALONG_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="15.5" cy="4.2" r="2" fill="currentColor" stroke="none"/><path d="M3 20.5h18M6 20.5l5.5-5.5 3-4.5M14.5 10.5l4 3.5M11.5 15l4.5 5.5M14.5 10.5 9.5 8.5 6.5 10"/></svg>';
// dias por conta do aluno além da força: bike (minutos opcionais) e caminhada (com minutos);
// alongamento é uma sessão guiada (lista de alongamentos na estrutura), aberta em #/alongamento/<id>
const DIA_EXTRA = {
  alongamento: {
    nome: 'Alongamento',
    ic: ALONG_IC,
    cls: 'al',
    padrao: 'sessão guiada',
    min: 15,
    ex: 'Ex.: panturrilha e pernas',
    expl: 'Sessão guiada de alongamento, sem corrida.',
  },
  bike: {
    nome: 'Bike',
    ic: BIKE_IC,
    cls: 'bk',
    padrao: 'por conta do aluno',
    ex: 'Ex.: pedal leve, giro solto',
    expl: 'O aluno pedala por conta própria e não tem corrida nesse dia. Ele vê “Hoje é dia de bike” na tela inicial.',
  },
  caminhada: {
    nome: 'Caminhada',
    ic: CAMINHADA_IC,
    cls: 'cm',
    padrao: 'caminhada',
    min: 30,
    ex: 'Ex.: ritmo confortável, dá para conversar',
    expl: 'Dia de caminhada, sem corrida. O aluno vê “Hoje é dia de caminhada” na tela inicial, com os minutos.',
  },
};
const diaExtraTxt = (p) =>
  [p.duracao_min ? `${p.duracao_min} min` : '', p.descricao || ''].filter(Boolean).join(' · ') ||
  DIA_EXTRA[p.tipo].padrao;
// marcar ou editar um dia de bike ou caminhada (p = dia já marcado; sem p, cria no dia `data`)
function diaExtraSheet({ tipo, p, data, alunoId, aoSalvar }) {
  const x = DIA_EXTRA[tipo];
  const minIni = p ? p.duracao_min || '' : x.min || '';
  openSheet(
    `<p class="eyebrow">${fmtDia(p ? p.data : data)}</p><div class="h2" style="margin-top:4px">${x.nome}</div><p class="small muted" style="margin-top:6px">${x.expl}</p>
    <label class="field" style="margin-top:14px"><span>Minutos${tipo === 'bike' ? ' (opcional)' : ''}</span><input class="input" id="dx-min" type="number" inputmode="numeric" min="5" max="600" step="5" value="${minIni}" placeholder="${tipo === 'bike' ? 'Ex.: 45' : '30'}"></label>
    <label class="field"><span>Recado para o aluno (opcional)</span><input class="input" id="dx-obs" maxlength="120" placeholder="${x.ex}" value="${esc((p && p.descricao) || '')}"></label>
    <button class="btn block" id="dx-ok" style="margin-top:12px">${p ? 'Salvar' : 'Marcar ' + x.nome.toLowerCase()}</button>${p ? `<button class="btn ghost danger block" id="dx-del" style="margin-top:8px">Tirar ${tipo === 'bike' ? 'o dia de bike' : 'a caminhada'}</button>` : ''}`,
    (r) => {
      r.querySelector('#dx-ok').onclick = async (e) => {
        const min = parseInt(r.querySelector('#dx-min').value, 10);
        if (tipo === 'caminhada' && !(min >= 5)) return toast('Coloque os minutos da caminhada.', true);
        const row = {
          duracao_min: min > 0 ? Math.min(600, min) : 0,
          descricao: r.querySelector('#dx-obs').value.trim() || null,
        };
        e.target.disabled = true;
        const { error } = p
          ? await sb.from('nx_plano_corrida').update(row).eq('id', p.id)
          : await sb.from('nx_plano_corrida').insert({
              org_id: S.org.id,
              aluno_id: alunoId,
              data,
              tipo,
              titulo: x.nome,
              estrutura: [],
              distancia_km: 0,
              zona: null,
              criado_por: S.user.id,
              ...row,
            });
        closeSheet();
        if (error) return toast('Não foi possível salvar.', true);
        toast(
          tipo === 'bike'
            ? p
              ? 'Dia de bike salvo.'
              : 'Dia de bike marcado.'
            : p
              ? 'Caminhada salva.'
              : 'Caminhada marcada.',
        );
        aoSalvar && aoSalvar();
      };
      const del = r.querySelector('#dx-del');
      if (del)
        del.onclick = async () => {
          await sb.from('nx_plano_corrida').delete().eq('id', p.id);
          closeSheet();
          toast(tipo === 'bike' ? 'Dia de bike removido.' : 'Caminhada removida.');
          aoSalvar && aoSalvar();
        };
    },
  );
}
// treino feito em outro dia da semana: "Antecipado (feito na segunda)" ou "Feito depois, na quinta"
const DIA_LONGO = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
function diaFeitoTxt(c, p) {
  const k = isoDia(c.data);
  if (!p || k === p.data) return 'Treino concluído';
  const dia = DIA_LONGO[new Date(k + 'T12:00:00').getDay()];
  return k < p.data ? `Antecipado · feito na ${dia}` : `Feito depois · na ${dia}`;
}
/* aviso de salto na planilha (só a equipe vê): referências = corridas feitas e treinos planejados de hoje em diante */
function refsSalto(corridas, planos, perfil) {
  const hoje = hojeISO();
  return [
    ...corridas
      .filter((c) => ehCorr(c) && c.tipo !== 'caminhada' && c.distancia_m > 0)
      .map((c) => ({ id: 'c' + c.id, dia: isoDia(c.data), km: c.distancia_m / 1000 })),
    ...planos
      .filter((p) => p.data >= hoje && !semCorrida(p) && p.tipo !== 'prova')
      .map((p) => ({ id: p.id, dia: p.data, km: resumoEstrutura(estruturaDe(p), perfil).km })),
  ];
}
// corre e caminha tem progressão própria (por tempo) e a distância inclui a caminhada: fica fora do aviso
const temCaminhada = (est) => (est || []).some((x) => x.k === 'ca' || (x.passos || []).some((y) => y.k === 'ca'));
function saltoDe(p, perfil, refs, feito) {
  if (!refs || feito || p.data < hojeISO() || semCorrida(p) || p.tipo === 'prova' || temCaminhada(estruturaDe(p)))
    return null;
  const km = resumoEstrutura(estruturaDe(p), perfil).km;
  return saltoAceito(saltoTreino(p.data, km, refs, p.id), km);
}
/* "Ok, entendi": o treinador confirmou que o aluno aguenta até tal distância (corrida.salto_ok = { km, em }), por
   exemplo porque corre mais do que o app registrou. Até esse treino mais 10% o aviso não aparece; acima, a conta
   continua com o maior entre o confirmado e o feito nos 30 dias. */
// confirmação vale a mais nova: a gravada no aluno ou a que acabou de ser feita nesta sessão (o aluno da tela pode
// estar com os dados de antes do Ok)
function saltoOkDe(m) {
  const db = (m && m.corrida && m.corrida.salto_ok) || null,
    local = (S.cache.saltoOk || {})[m && m.user_id] || null;
  if (!local) return db;
  if (!db) return local;
  return local.em > db.em || (local.em === db.em && local.km > db.km) ? local : db;
}
const saltoAceito = (sa, km) => saltoComOk(sa, km, S.cache.saltoRefs && S.cache.saltoRefs.ok);
function saltoSheet(p, perfil, m, recarregar) {
  const sR = S.cache.saltoRefs;
  const sa = sR && saltoDe(p, perfil, sR.refs);
  if (!sa) return;
  const km = resumoEstrutura(estruturaDe(p), perfil).km;
  // vale para todos os treinos planejados dele que estão com o aviso: confirma até o maior deles
  const avisados = (sR.refs || []).filter((r) => !String(r.id).startsWith('c') && r.dia >= hojeISO());
  const okKm = Math.max(
    km,
    ...avisados.filter((r) => saltoAceito(saltoTreino(r.dia, r.km, sR.refs, r.id), r.km)).map((r) => r.km),
  );
  openSheet(`<p class="eyebrow">Aviso de volume</p><div class="h2" style="margin-top:4px">${esc(p.titulo || 'Treino')} · +${sa.pct}%</div>
    <p class="small" style="margin-top:10px">${esc(saltoTxt(sa))}</p>
    <p class="small muted" style="margin-top:10px">Se o aluno já corre essa distância, por exemplo em treinos que não entraram no app, confirme. Os avisos dele somem até ${f1(okKm)} km, que é o maior treino com aviso agora. Só volta a avisar se aparecer um treino mais de 10% acima disso.</p>
    <button class="btn block" id="salto-ok" style="margin-top:14px">Ok, entendi</button>
    <button class="btn ghost block" id="salto-manter" style="margin-top:8px">Manter o aviso</button>`);
  document.getElementById('salto-manter').onclick = closeSheet;
  document.getElementById('salto-ok').onclick = async (e) => {
    e.target.disabled = true;
    const corrida = { ...(m.corrida || {}), salto_ok: { km: Math.round(okKm * 10) / 10, em: hojeISO() } };
    const { error } = await sb.from('nx_membros').update({ corrida }).eq('org_id', S.org.id).eq('user_id', m.user_id);
    if (error) {
      e.target.disabled = false;
      return toast('Não foi possível salvar.', true);
    }
    m.corrida = corrida;
    (S.cache.saltoOk = S.cache.saltoOk || {})[m.user_id] = corrida.salto_ok;
    closeSheet();
    toast(`Entendido. Sem aviso até ${f1(corrida.salto_ok.km)} km.`);
    recarregar();
  };
}
const saltoTxt = (sa) =>
  `${sa.pct}% acima do treino mais longo dos últimos 30 dias (${f1(sa.mx)} km). Acima de 10% o risco de lesão aumenta (Frandsen et al., 2025). Para ficar no limite, até ${f1(sa.lim)} km.`;
function cartaoSessao(p, perfil, feito, staff, salto) {
  if (p.tipo === 'alongamento') {
    const n = alItens(p).length;
    return `<div class="ses forca-l extra-al ${staff && p.liberado === false ? 'rasc' : ''}" data-ses="${p.id}"><div class="ses-t"><span class="off-ic al">${ALONG_IC}</span><b>${esc(p.titulo || 'Alongamento')}</b></div><span class="ses-m">${n} alongamentos · ${alMinutos(alItens(p))} min</span></div>`;
  }
  if (DIA_EXTRA[p.tipo]) {
    const x = DIA_EXTRA[p.tipo];
    return `<div class="ses forca-l extra-${x.cls} ${staff && p.liberado === false ? 'rasc' : ''}" data-ses="${p.id}"><div class="ses-t"><span class="off-ic ${x.cls}">${x.ic}</span><b>${x.nome}</b></div><span class="ses-m">${esc(diaExtraTxt(p))}</span></div>`;
  }
  if (p.tipo === 'forca')
    return `<div class="ses forca-l ${staff && p.liberado === false ? 'rasc' : ''}" data-ses="${p.id}"><div class="ses-t"><span class="off-ic fo">${FORCA_IC}</span><b>Força</b></div><span class="ses-m">${p.descricao ? esc(p.descricao) : 'por conta do aluno'}</span></div>`;
  if (p.tipo === 'folga')
    return `<div class="ses folga ${staff && p.liberado === false ? 'rasc' : ''}" data-ses="${p.id}"><div class="ses-t"><span class="off-ic">${OFF_IC}</span><b>Day off</b></div><span class="ses-m">Descanso</span></div>`;
  const hoje = isoDia(new Date());
  const st = feito ? 'feito' : p.data < hoje ? 'perdido' : 'pend';
  const est = estruturaDe(p);
  const rs = resumoEstrutura(est, perfil);
  return `<div class="ses ${st} ${staff && p.liberado === false ? 'rasc' : ''}" data-ses="${p.id}" ${staff ? 'draggable="false"' : ''}>
    ${feito ? `<div class="ses-conc"><i>${I.check}</i>${diaFeitoTxt(feito, p)}</div>` : ''}
    <div class="ses-t"><b>${esc(p.titulo || nomeTipo(p.tipo))}</b>${!feito && st === 'perdido' ? '<span class="ses-x">!</span>' : ''}</div>
    ${perfilHTML(est, perfil)}
    ${feito ? `<div class="ses-res"><div><small>Distância</small><b>${fmtKm(feito.distancia_m, 1)}</b></div><div><small>Pace</small><b>${fmtPace(paceDe(feito)).replace('/km', '')}<em>/km</em></b></div></div>` : ''}
    <span class="ses-m">${feito ? 'Previsto ' : ''}${rs.km && rs.mostraKm ? f1(rs.km) + ' km' : ''}${rs.seg && rs.mostraSeg ? (rs.km && rs.mostraKm ? ' · ' : '') + fmtDur(rs.seg) : ''}</span>${staff && salto ? `<span class="ses-salto ${salto.nivel}" data-salto="${p.id}" role="button" title="${esc(saltoTxt(salto))}">${icT(I.alerta)}+${salto.pct}% do maior treino</span>` : ''}</div>`;
}
// etiqueta de força (Nexos) no dia da semana de corrida: prevista, feita ou rascunho (só o treinador vê)
function forcaDiaHTML(fc, k, semana, staff) {
  if (!fc) return '';
  const i = dsemIdx(k),
    lib = fc.lib.includes(semana),
    feitos = fc.se.filter((x) => isoDia(x.iniciado_em) === k);
  const prev =
    (lib || staff) && !fc.off.includes(i) ? fc.tr.filter((t) => treinoNoDia(t, i, fc.mov, semana, fc.avul)) : [];
  const itens = [
    ...prev.map((t) => ({ t: t.titulo, id: t.id, ok: feitos.some((x) => x.treino_id === t.id), rasc: !lib })),
    ...feitos
      .filter((x) => !prev.some((t) => t.id === x.treino_id))
      .map((x) => ({ t: x.treino_titulo || 'Treino', ok: true })),
  ];
  const hoje = hojeISO();
  // para o aluno, a etiqueta abre o treino de força
  return itens
    .map((x) => {
      const tag = !staff && x.id ? 'a' : 'div';
      return `<${tag} class="forca-tag ${x.ok ? 'ok' : k < hoje ? 'perdeu' : ''} ${x.rasc && !x.ok ? 'rasc' : ''}"${tag === 'a' ? ` href="#/treino/${x.id}" style="color:inherit;text-decoration:none"` : ''} title="Força · ${esc(x.t)}${x.ok ? ' (feito)' : x.rasc ? ' (semana de força ainda não liberada)' : ''}"><span class="ft-ic">${HALTER_S}</span><span class="ellip">${esc(x.t)}</span>${x.ok ? `<i class="ft-ok">${I.check}</i>` : ''}</${tag}>`;
    })
    .join('');
}
/** antes de liberar uma semana à frente: mostra qual semana é e avisa se uma semana anterior ainda está em rascunho */
async function confirmarLiberacao(alunoId, de, ate, dist, buscarAntes) {
  let antes = [];
  // força: quem diz quais semanas anteriores estão em rascunho é a própria tela (tabela de liberação da força)
  if (dist >= 1 && buscarAntes) antes = await buscarAntes().catch(() => []);
  else if (dist >= 1) {
    const { data } = await sb
      .from('nx_plano_corrida')
      .select('data')
      .eq('org_id', S.org.id)
      .eq('aluno_id', alunoId)
      .eq('liberado', false)
      .gte('data', hojeISO())
      .lt('data', de)
      .then(
        (r) => r,
        () => ({ data: [] }),
      );
    antes = [...new Set((data || []).map((p) => isoDia(inicioSemana(new Date(p.data + 'T12:00:00')))))].sort();
  }
  if (dist < 2 && !antes.length) return true;
  const fmt = (iso) => diaMes(new Date(iso + 'T12:00:00'));
  const fimDe = (iso) => {
    const d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() + 6);
    return diaMes(d);
  };
  return new Promise((ok) => {
    let resp = false;
    openSheet(
      `<p class="eyebrow">Liberar semana</p><div class="h2" style="margin-top:4px">${semRel(dist)}</div>
      <p class="muted" style="margin-top:4px">${fmt(de)} a ${fmt(ate)}</p>
      ${
        antes.length
          ? `<div class="lib-aviso"><b>Atenção: ${antes.length > 1 ? 'há semanas anteriores ainda em rascunho' : 'a semana anterior ainda está em rascunho'}</b>${antes.map((s0) => `<span>${semRel(semDist(new Date(s0 + 'T12:00:00')))} · ${fmt(s0)} a ${fimDe(s0)}</span>`).join('')}<p>O normal é liberar uma semana de cada vez, na ordem. Confira se é esta mesmo que o aluno deve ver agora.</p></div>`
          : `<div class="lib-aviso"><b>Esta semana ainda não chegou</b><p>Ela começa daqui a ${dist} semanas. Confira se é esta mesmo que o aluno deve ver agora.</p></div>`
      }
      <div class="grid2" style="margin-top:16px"><button class="btn ghost" data-close>Cancelar</button><button class="btn" id="lib-ok">Liberar mesmo assim</button></div>`,
      (r) => {
        document.addEventListener('nx:painel-fechado', () => ok(resp), { once: true });
        r.querySelector('#lib-ok').onclick = () => {
          resp = true;
          closeSheet();
        };
      },
    );
  });
}
/** quantas semanas a semana que começa em s0 está de distância desta semana (0 = esta, 1 = próxima, -1 = passada) */
const semDist = (s0) => Math.round((new Date(s0).setHours(12, 0, 0, 0) - inicioSemana().getTime()) / (7 * 864e5));
const semRel = (n) =>
  n === 0
    ? 'Esta semana'
    : n === 1
      ? 'Próxima semana'
      : n === -1
        ? 'Semana passada'
        : n > 1
          ? `Daqui a ${n} semanas`
          : `Há ${-n} semanas`;
const diaMes = (d) => `${d.getDate()}/${d.getMonth() + 1}`;
function calendarioHTML(
  ini,
  semanas,
  plano,
  ativs,
  perfil,
  staff,
  provas = [],
  m = null,
  fc = null,
  ciclo = null,
  planoAntes = [],
) {
  const corridas = ativs.filter(ehCorr),
    outras = ativs.filter((c) => !ehCorr(c));
  const refs = staff ? refsSalto(corridas, [...planoAntes, ...plano], perfil) : null;
  const hoje = isoDia(new Date());
  let h = '';
  for (let w = 0; w < semanas; w++) {
    const s0 = new Date(ini);
    s0.setDate(ini.getDate() + w * 7);
    const dias = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(s0);
      d.setDate(s0.getDate() + i);
      return d;
    });
    const doPlano = plano.filter((p) => p.data >= isoDia(dias[0]) && p.data <= isoDia(dias[6]));
    const km = doPlano.reduce((a, p) => a + resumoEstrutura(estruturaDe(p), perfil).km, 0);
    const feitoKm = corridas
      .filter((c) => {
        const k = isoDia(c.data);
        return k >= isoDia(dias[0]) && k <= isoDia(dias[6]);
      })
      .reduce((a, c) => a + c.distancia_m / 1000, 0);
    const prSem = provas.filter((p) => p.data >= isoDia(dias[0]) && p.data <= isoDia(dias[6]));
    const dist = semDist(dias[0]);
    const selo = staff
      ? `<span class="sem-rel ${dist === 0 ? 'atual' : dist === 1 ? 'prox' : dist > 1 ? 'futura' : 'passada'}">${dist === 0 ? '<i></i>' : ''}${semRel(dist)}</span>`
      : '';
    h += `<div class="cal-sem ${prSem.length ? 'sem-prova' : ''} ${staff && dist === 0 ? 'sem-atual' : ''}">${prSem.length ? `<div class="sem-prova-l">${icT(I.flag)}Semana da prova: ${prSem.map((p) => esc(p.titulo)).join(', ')}</div>` : ''}<div class="cal-sem-h"><div class="sem-tit">${selo}<b>${dias[0].getDate()}/${dias[0].getMonth() + 1} – ${dias[6].getDate()}/${dias[6].getMonth() + 1}</b></div><span>${km ? `previsto ${f1(km)} km` : 'sem treinos'}${feitoKm ? ` · feito ${f1(feitoKm)} km` : ''}</span></div>${
      staff && doPlano.length
        ? (() => {
            const nLib = doPlano.filter((p) => p.liberado !== false).length;
            const de = isoDia(dias[0]),
              ate = isoDia(dias[6]);
            return nLib === doPlano.length
              ? `<div class="lib-bar ok"><span>✓ Semana liberada: o aluno já vê estes treinos</span><button type="button" class="link-btn small" data-desliberar="${de}|${ate}">Cancelar liberação</button></div>${
                  S.cache.garmOn
                    ? (() => {
                        const tr = doPlano.filter(
                          (p) => p.tipo !== 'folga' && estruturaDe(p).length && p.data >= hojeISO(),
                        );
                        const env = tr.filter((p) => p.garmin_enviado_em).length;
                        const err = tr.some((p) => p.garmin_erro);
                        return tr.length
                          ? `<div class="gar-bar ${env === tr.length ? 'ok' : err ? 'err' : ''}"><span>${RELOGIO_IC} ${env === tr.length ? (S.cache.relNome === 'relógio' ? 'No relógio do aluno ✓' : 'No Garmin e no relógio do aluno ✓') : err ? `Não consegui enviar ao ${S.cache.relNome || 'Garmin'}` : `${tr.length - env} treino${tr.length - env > 1 ? 's' : ''} ainda não enviado${tr.length - env > 1 ? 's' : ''} ao ${S.cache.relNome || 'Garmin'}`}</span><button type="button" class="link-btn small" data-garmin="${de}|${ate}">${env ? 'Reenviar' : `Enviar ao ${S.cache.relNome || 'Garmin'}`}</button></div>`
                          : '';
                      })()
                    : ''
                }`
              : `<div class="lib-bar"><span>${nLib ? `${doPlano.length - nLib} treino${doPlano.length - nLib > 1 ? 's' : ''} ainda não liberado${doPlano.length - nLib > 1 ? 's' : ''}` : 'Rascunho: o aluno ainda não vê esta semana'}</span><button type="button" class="btn sm lib-btn" data-liberar="${de}|${ate}" data-dist="${dist}">Liberar ${dist === 0 ? 'esta semana' : dist === 1 ? 'a próxima semana' : 'semana'}</button></div>`;
          })()
        : ''
    }<div class="cal-dias">`;
    dias.forEach((d) => {
      const k = isoDia(d);
      const itens = plano.filter((p) => p.data === k);
      const av = corridas.filter((c) => !c.plano_id && isoDia(c.data) === k);
      // corrida deste dia que cumpriu o treino de outro dia da semana
      const outroDia = corridas.filter(
        (c) => c.plano_id && isoDia(c.data) === k && !itens.some((p) => p.id === c.plano_id),
      );
      const ou = outras.filter((c) => isoDia(c.data) === k);
      const pr = provas.filter((p) => p.data === k);
      const fTag = forcaDiaHTML(fc, k, isoDia(dias[0]), staff);
      h += `<div class="cal-dia ${k === hoje ? 'hoje' : ''} ${k < hoje ? 'passado' : ''}" data-dia="${k}"><div class="cal-dia-h"><b>${DIAS[d.getDay()]}</b><span>${d.getDate()}</span>${cicloSeloHTML(ciclo, k)}${staff ? `<span class="disp-cal">${dispIcones(m, (d.getDay() + 6) % 7)}</span>` : ''}${staff ? `<button class="cal-add" data-novo="${k}" aria-label="Novo treino">${I.plus}</button>` : ''}</div><div class="cal-dia-c">
        ${fTag}
        ${pr.map((p) => `<a class="ses prova" href="${staff ? '#/eventos/equipe' : '#/eventos/minhas'}"><div class="ses-t"><b>${icT(I.flag)}${esc(p.titulo)}</b></div><span class="ses-m">${esc(p.distancia || 'Prova')}${p.meta ? ' · meta ' + esc(p.meta) : ''}</span></a>`).join('')}
        ${itens
          .map((p) =>
            cartaoSessao(
              p,
              perfil,
              corridas.find((c) => c.plano_id === p.id),
              staff,
              saltoDe(
                p,
                perfil,
                refs,
                corridas.find((c) => c.plano_id === p.id),
              ),
            ),
          )
          .join('')}
        ${outroDia
          .map((c) => {
            const pl = plano.find((p) => p.id === c.plano_id);
            const dia = pl ? DIA_LONGO[new Date(pl.data + 'T12:00:00').getDay()] : '';
            return `<a class="ses-outro" href="#/corrida/${c.id}">${I.check} ${pl && pl.data > k ? 'Treino de ' + dia + ' antecipado' : 'Treino de ' + dia + ' feito aqui'} · ${fmtKm(c.distancia_m, 1)}</a>`;
          })
          .join('')}
        ${av.map((c) => `<a class="ses feito avulsa" href="#/corrida/${c.id}"><div class="ses-conc"><i>${I.check}</i>Treino extra</div><div class="ses-t"><b>${c.tipo === 'caminhada' ? 'Caminhada' : 'Corrida avulsa'}</b></div><div class="ses-res"><div><small>Distância</small><b>${fmtKm(c.distancia_m, 1)}</b></div><div><small>Pace</small><b>${fmtPace(paceDe(c)).replace('/km', '')}<em>/km</em></b></div></div></a>`).join('')}
        ${ou.map((c) => `<a class="ses feito ${c.tipo === 'forca' ? 'ativ-fo' : 'ativ-ou'}" href="#/corrida/${c.id}"><div class="ses-conc ${c.tipo === 'forca' ? 'fo' : ''}"><i>${I.check}</i>Do relógio</div><div class="ses-t"><b>${esc(nomeAtiv(c))}</b></div><div class="ses-res"><div><small>${comDist(c) ? 'Distância' : 'Duração'}</small><b>${comDist(c) ? fmtKm(c.distancia_m, 1) : fmtDur(c.duracao_s)}</b></div>${c.fc_media ? `<div><small>FC média</small><b>${c.fc_media}<em>bpm</em></b></div>` : ''}</div></a>`).join('')}
        ${!itens.length && !av.length && !outroDia.length && !pr.length && !ou.length && !fTag ? `<span class="cal-vazio">${staff ? 'solte um treino aqui' : 'descanso'}</span>` : ''}</div></div>`;
    });
    h += '</div></div>';
  }
  return h;
}

/* ---------- painel de corrida (aluno e treinador) ---------- */
async function viewCorridaPainel(alunoId, box, staff, m, subs, silencioso) {
  // silencioso: atualiza sem piscar a tela nem perder a rolagem (depois de arrastar, salvar etc.)
  const sv =
    silencioso && box.isConnected
      ? { y: scrollY, h: box.offsetHeight, bl: (box.querySelector('.biblio-l') || {}).scrollLeft || 0 }
      : null;
  if (sv) box.style.minHeight = sv.h + 'px';
  else box.innerHTML = esqBloco('cal');
  if (!m || m.user_id !== alunoId) {
    const { data } = await sb
      .from('nx_membros')
      .select('*')
      .eq('org_id', S.org.id)
      .eq('user_id', alunoId)
      .maybeSingle();
    m = data || {};
  }
  const st = S.cache.semCorr || (S.cache.semCorr = { off: 0, sub: 'planilha' });
  if (st.aluno !== alunoId) {
    st.aluno = alunoId;
    st.off = 0;
    st.sub = 'planilha';
    st.todas = false;
  }
  const SUBS = subs || ['planilha', 'evolucao', 'corridas', 'ritmos'];
  if (!SUBS.includes(st.sub)) st.sub = SUBS[0];
  const semanas = innerWidth >= 900 ? 2 : 1;
  const ini = inicioSemana();
  ini.setDate(ini.getDate() + st.off * 7);
  const fim = new Date(ini);
  fim.setDate(ini.getDate() + semanas * 7 - 1);
  const comForca = faz('musculacao', m);
  const comCiclo = (staff ? m.sexo : S.me.sexo) === 'F';
  const [ativsTodas, plano, integs, modelosOrg, provas, provasProx, forcaTr, forcaSe, forcaLib, ciclo] =
    await Promise.all([
      buscarCorridas(alunoId),
      buscarPlano(alunoId, isoDia(ini), isoDia(fim)),
      sb
        .from('nx_integracoes')
        .select('provedor,athlete_id,ultima_sync,erro,conectado_em,escopo')
        .eq('user_id', alunoId)
        .in('provedor', ['intervals', 'garmin'])
        .then((r) => r.data || [])
        .catch(() => []),
      staff
        ? sb
            .from('nx_modelos_corrida')
            .select('*')
            .eq('org_id', S.org.id)
            .order('criado_em')
            .then((r) => r.data || [])
            .catch(() => [])
        : Promise.resolve([]),
      sb
        .from('nx_participacoes')
        .select('*')
        .eq('aluno_id', alunoId)
        .gte('data', isoDia(ini))
        .lte('data', isoDia(fim))
        .then((r) => r.data || [])
        .catch(() => []),
      sb
        .from('nx_participacoes')
        .select('*')
        .eq('aluno_id', alunoId)
        .gte('data', hojeISO())
        .order('data')
        .limit(3)
        .then((r) => r.data || [])
        .catch(() => []),
      // força da Nexos no mesmo dia (etiqueta na semana de corrida)
      comForca
        ? sb
            .from('nx_treinos')
            .select('id,titulo,dias,inicio,fim')
            .eq('aluno_id', alunoId)
            .eq('ativo', true)
            .then(
              (r) => r.data || [],
              () => [],
            )
        : Promise.resolve([]),
      comForca
        ? sb
            .from('nx_sessoes')
            .select('id,treino_id,treino_titulo,iniciado_em')
            .eq('aluno_id', alunoId)
            .not('finalizado_em', 'is', null)
            .gte('iniciado_em', isoDia(ini))
            .lte('iniciado_em', isoDia(fim) + 'T23:59:59')
            .then(
              (r) => r.data || [],
              () => [],
            )
        : Promise.resolve([]),
      comForca
        ? sb
            .from('nx_forca_semanas')
            .select('semana')
            .eq('aluno_id', alunoId)
            .gte('semana', isoDia(ini))
            .lte('semana', isoDia(fim))
            .then(
              (r) => (r.data || []).map((x) => x.semana),
              () => [],
            )
        : Promise.resolve([]),
      comCiclo ? buscarCiclo(alunoId).catch(() => null) : Promise.resolve(null), // fase do ciclo em cada dia da planilha
    ]);
  // treinos planejados entre hoje e a semana mostrada: entram na conta do aviso de salto (só a equipe vê)
  const planoAntes =
    staff && isoDia(ini) > hojeISO()
      ? await buscarPlano(alunoId, hojeISO(), somaDias(isoDia(ini), -1)).catch(() => [])
      : [];
  const [forcaMov, forcaAvul] = comForca
    ? await Promise.all([
        buscarMovidos(alunoId, isoDia(inicioSemana(ini)), isoDia(fim)),
        buscarAvulsos(alunoId, isoDia(inicioSemana(ini)), isoDia(fim)),
      ])
    : [[], []];
  const forcaCal = comForca
    ? { tr: forcaTr, se: forcaSe, lib: forcaLib, off: dispDe(m).off_forca || [], mov: forcaMov, avul: forcaAvul }
    : null;
  const corridas = ativsTodas.filter(ehCorr); // força, pedal etc. do relógio aparecem na planilha e na lista, mas não entram nos km
  const integ = integs.find((x) => x.provedor === 'intervals') || null,
    garm = integs.find((x) => x.provedor === 'garmin') || null;
  S.cache.garmOn = !!garm || icuEscreve(integ);
  S.cache.relNome = garm ? 'Garmin' : 'relógio';
  const perfil = perfilCorrida(m);
  if (staff) {
    // Ok dado no editor nesta sessão: passa para o aluno da tela, para valer aqui e não sumir num salvamento seguinte
    const okAtual = saltoOkDe(m);
    if (okAtual && (!m.corrida || m.corrida.salto_ok !== okAtual))
      m.corrida = { ...(m.corrida || {}), salto_ok: okAtual };
    S.cache.saltoRefs = {
      alunoId,
      refs: refsSalto(ativsTodas, [...planoAntes, ...plano], perfil),
      ok: okAtual,
    };
  }
  const recarregar = () => viewCorridaPainel(alunoId, box, staff, m, subs, true);
  // testes da planilha que o aluno já correu: o treinador confere e confirma as zonas em Ritmos e zonas
  if (staff && st.testesDe !== alunoId) {
    st.testesDe = alunoId;
    st.testes = [];
    processarTestes(m)
      .then((r) => {
        st.testes = r || [];
        if (st.testes.length && S.cache.semCorr === st && st.aluno === alunoId) recarregar();
      })
      .catch((e) => console.error(e));
  }
  const sub = st.sub;
  const subTabs = `<div class="subtabs">${[
    ['planilha', 'Planilha'],
    ['evolucao', 'Evolução'],
    ['corridas', `Atividades${ativsTodas.length ? ' (' + ativsTodas.length + ')' : ''}`],
    ['ritmos', 'Ritmos e zonas'],
  ]
    .filter(([k]) => SUBS.includes(k))
    .map(([k, l]) => `<button class="${sub === k ? 'on' : ''}" data-sub="${k}">${l}</button>`)
    .join('')}</div>`;
  // o que está na tela, em relação a esta semana (para o treinador não liberar a semana errada)
  const rotulo =
    semanas > 1
      ? st.off === 0
        ? 'Esta semana e a próxima'
        : st.off === -1
          ? 'Semana passada e esta'
          : `${semRel(st.off)} e a seguinte`
      : semRel(st.off);
  const navSem = `<div class="sem-nav ${st.off === 0 ? '' : 'fora'}"><button class="icon-btn sm" id="sem-a" aria-label="Semana anterior">${I.back}</button><div class="sem-nav-t"><b>${rotulo}</b><span>${diaMes(ini)} a ${diaMes(fim)}</span></div><button class="icon-btn sm" id="sem-p" aria-label="Próxima semana" style="transform:scaleX(-1)">${I.back}</button>${st.off !== 0 ? `<button class="btn sm sem-volta" id="sem-h"><i></i>Voltar para esta semana</button>` : ''}</div>`;
  let corpo = '';
  if (sub === 'planilha') {
    const modelos = [...MODELOS_PADRAO, ...modelosOrg];
    corpo = `${staff ? '<div id="sug-ficha"></div>' : ''}${provasBannerHTML(provasProx, staff, !!(m.corrida && m.corrida.sem_polimento))}${staff ? cargaHTML3(cargaCorrida(corridas, perfil)).replace('class="card carga3"', 'class="card carga3 compacto"') : ''}
      <div class="pl-top">${navSem}
        ${
          staff
            ? (() => {
                const clip = store.get('nx_clip_corr', null);
                return `<div class="pl-tools">
          <div class="tool-grp" role="group" aria-label="${semanas > 1 ? 'Semanas' : 'Semana'}"><button type="button" id="copiar-sem" ${plano.length ? '' : 'disabled'} title="Copiar os treinos ${semanas > 1 ? 'destas semanas' : 'desta semana'}">${I.copy}<span>Copiar</span></button><button type="button" id="colar-sem" class="${clip ? 'pronto' : ''}" ${clip ? '' : 'disabled'} title="${clip ? esc('Colar: ' + clip.itens.length + ' treinos de ' + clip.origem) : 'Copie uma semana primeiro'}">${I.paste}<span>Colar</span>${clip ? '<i class="tool-dot"></i>' : ''}</button></div>
          <button type="button" class="tool-ic" id="avisar" title="Avisar aluno da planilha" aria-label="Avisar aluno">${I.bell}</button><button type="button" class="tool-ic" id="guia-plan" title="Como usar a planilha" aria-label="Como usar a planilha">?</button></div>`;
              })()
            : `<button class="btn sm" id="reg-c">${I.plus} Registrar corrida</button>`
        }</div>
      <div class="${staff ? 'pl-grid' : ''}">
        ${
          staff
            ? `<aside class="biblio ${store.get('nx_bib_aberta', false) ? 'aberta' : ''}"><div class="biblio-h"><b>Biblioteca</b><span class="tiny dim">arraste para um dia</span><button type="button" class="bib-tog" id="bib-tog" aria-label="Mostrar ou esconder a biblioteca"><span class="bt-abrir">Abrir</span><span class="bt-fechar">Fechar</span>${I.chev}</button></div><p class="bib-dica">Toque em <b>+</b> no dia para escolher um treino, ou abra a biblioteca para arrastar.</p>${chipsNivHTML(store.get('nx_bib_niv', 'todos'), 'bib-niv')}<div class="biblio-l"><button type="button" class="mod mod-novo" id="novo-kpk-pl"${store.get('nx_bib_niv', 'todos') === 'meus' ? '' : ' hidden'}><span class="mn-ic">${I.flag}</span><b>Novo plano de prova km por km</b><span>cada km com o seu ritmo</span></button>${modelos
                .slice()
                .sort((x, y) => ordemCat(x) - ordemCat(y))
                .map((md) =>
                  md.tipo === 'folga'
                    ? `<div class="mod mod-off" data-mod="${md.id}"><div class="off-faixa">${OFF_IC}</div><b>Day off</b><span>Descanso</span></div>`
                    : md.tipo === 'forca'
                      ? `<div class="mod mod-forca" data-mod="${md.id}"><div class="off-faixa">${FORCA_IC}</div><b>Força</b><span>por conta do aluno</span></div>`
                      : DIA_EXTRA[md.tipo]
                        ? `<div class="mod mod-forca mod-${DIA_EXTRA[md.tipo].cls}" data-mod="${md.id}"><div class="off-faixa">${DIA_EXTRA[md.tipo].ic}</div><b>${DIA_EXTRA[md.tipo].nome}</b><span>${md.tipo === 'bike' ? 'por conta do aluno' : 'com minutos'}</span></div>`
                        : `<div class="mod" data-mod="${md.id}" ${passaNiv(md, store.get('nx_bib_niv', 'todos')) ? '' : 'hidden'}>${perfilHTML(md.estrutura, perfil)}<b>${esc(md.nome)}</b><span>${f1(resumoEstrutura(md.estrutura, perfil).km)} km · ${md.org_id ? 'meu modelo' : esc((CATS_CORR.find((c) => c[0] === md.cat) || [])[1] || '')}</span>${md.org_id && (md.estrutura || []).some(temPc) ? `<button type="button" class="mod-ed" data-editkpk="${md.id}">Editar os km</button>` : ''}</div>`,
                )
                .join('')}</div></aside>`
            : ''
        }
        <div class="cal">${
          cicloFaseDia(ciclo, hojeISO())
            ? `<div class="cic-leg">${Object.entries(FASES_CICLO)
                .map(
                  ([k, [n, cor]]) =>
                    `<span><i class="cic-selo ${k === 'menstrual' ? 'gota' : ''}" style="--cf:${cor}">${k === 'menstrual' ? '<svg viewBox="0 0 24 24" width="12" height="12"><path fill="currentColor" d="M12 2.5S5.5 10 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z"/></svg>' : ''}</i>${n.replace('Fase ', '')}</span>`,
                )
                .join('')}<span class="dim">vazado = previsão</span></div>`
            : ''
        }${calendarioHTML(ini, semanas, plano, ativsTodas, perfil, staff, provas, m, forcaCal, ciclo, planoAntes)}</div>
      </div>
      ${staff ? '<div class="lixeira" id="lixeira">Solte aqui para excluir</div><p class="tiny dim" style="margin-top:12px">Dica: arraste os modelos da biblioteca para os dias. Arraste um treino de um dia para outro para mudar a data (segure Ctrl ou Alt no computador para copiar). Toque no treino para editar os passos.</p>' : ''}
      ${!staff && !plano.length ? '<p class="small muted" style="margin-top:12px">Quando o seu treinador montar a planilha de corrida, os treinos aparecem aqui.</p>' : ''}`;
  } else if (sub === 'evolucao') {
    const c3 = corridas.length ? '<div id="est-evo"></div>' : '';
    const c30 = corridas.filter((c) => diasDesde(c.data) < 30);
    const km30 = c30.reduce((a, c) => a + c.distancia_m, 0);
    const paceMed = c30.length ? c30.reduce((a, c) => a + c.duracao_s, 0) / (km30 / 1000) : null;
    const longa = corridas.reduce((a, c) => (!a || c.distancia_m > a.distancia_m ? c : a), null);
    const tend = corridas
      .filter((c) => c.distancia_m >= 3000 && c.tipo !== 'caminhada')
      .slice(0, 16)
      .reverse()
      .map((c) => ({ x: fmtCurto(c.data), y: +(paceDe(c) / 60).toFixed(2) }));
    corpo =
      c3 +
      `${staff ? `<div id="pv-evo" style="margin-top:${c3 ? 12 : 0}px"></div>` : ''}<div class="stats" style="margin-top:${c3 || staff ? 12 : 0}px"><div class="stat"><b>${f1(km30 / 1000)}</b><span>km em 30 dias</span></div><div class="stat"><b>${c30.length}</b><span>corridas em 30 dias</span></div><div class="stat"><b>${paceMed ? fmtPace(paceMed).replace('/km', '') : '–'}</b><span>pace médio (30 dias)</span></div></div>
      <div class="grid2 g-charts">
        ${tend.length > 1 ? `<div class="card" style="padding:12px 8px;margin-top:0"><span class="small muted" style="padding-left:6px;font-weight:700">Pace médio por corrida · menor é melhor</span>${grafico(tend, { fmt: (v) => fmtPace(v * 60).replace('/km', '') })}</div>` : ''}
      </div>
      ${longa ? `<p class="small muted" style="margin-top:12px">Corrida mais longa: <b style="color:var(--ink)">${fmtKm(longa.distancia_m, 1)}</b> em ${fmtDia(longa.data)}</p>` : ''}
      ${!corridas.length ? '<div class="empty" style="margin-top:12px"><div class="h3">Sem corridas ainda</div><p class="small">A evolução aparece conforme as corridas forem registradas.</p></div>' : ''}`;
  } else if (sub === 'corridas') {
    if (staff)
      relogiosDosAlunos([alunoId]).then(
        (R) => {
          const r = R[alunoId],
            el = document.getElementById('rel-staff');
          if (el && r && r.modelo) el.insertAdjacentHTML('beforeend', ` Modelo: <b>${esc(r.modelo)}</b>.`);
        },
        () => {},
      );
    corpo = `${staff ? '<div id="atv-feed"></div>' : `<button class="btn sm" id="reg-c">${I.plus} Registrar corrida</button>`}
      ${
        staff
          ? ''
          : ativsTodas.length
            ? `<div class="stack" style="margin-top:12px">${ativsTodas
                .slice(0, st.todas ? 300 : 12)
                .map(
                  (c) =>
                    `<a class="card tap corr-item" href="#/corrida/${c.id}"><div class="hist-date"><b>${new Date(c.data).getDate()}</b><span>${MESES[new Date(c.data).getMonth()]}</span></div><div class="grow"><div class="row" style="gap:8px">${staff && !c.visto_treinador ? '<i class="alert-dot"></i>' : ''}${ehCorr(c) ? `<b>${fmtKm(c.distancia_m, 1)}</b><span class="muted">· ${fmtDur(c.duracao_s)} · ${fmtPace(paceDe(c))}</span>` : `<b>${esc(nomeAtiv(c))}</b><span class="muted">· ${resumoAtiv(c)}</span>`}</div><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">${c.rpe != null ? `<span class="rpe" style="background:${rpeCor(c.rpe)}">Esforço ${c.rpe}</span>` : ''}${c.fc_media ? `<span class="tag">${c.fc_media} bpm</span>` : ''}${c.dor ? '<span class="tag warn">dor</span>' : ''}${c.plano_id ? '<span class="tag ok">da planilha</span>' : ''}<span class="tag">${c.fonte === 'arquivo' ? 'relógio' : c.fonte === 'intervals' ? 'Intervals' : c.fonte === 'garmin' ? 'Garmin' : 'digitada'}</span></div></div>${I.chev}</a>`,
                )
                .join(
                  '',
                )}</div>${ativsTodas.length > 12 && !st.todas ? `<button class="btn ghost block sm" id="ver-todas" style="margin-top:12px">Ver todas as ${corridas.length} corridas</button>` : ''}`
            : `<div class="empty" style="margin-top:12px"><div class="h3">Nenhuma corrida registrada</div><p class="small">${staff ? 'As corridas do aluno aparecem aqui.' : 'Depois de correr, toque em “Registrar corrida”. Dá para enviar o arquivo do relógio.'}</p></div>`
      }
      ${staff ? `<p class="small muted" style="margin-top:16px" id="rel-staff">${I.watch.replace('<svg', '<svg class="rel-ic"')} ${garm ? 'Garmin conectado: as corridas chegam sozinhas e os treinos liberados vão para o relógio.' : integ ? 'Relógio conectado pelo Intervals.icu.' : 'O aluno ainda não conectou um relógio (ele faz isso na aba Conexões).'}</p>` : `<a class="list-item" href="#/conexoes" style="margin-top:16px">${I.watch}<div class="grow"><b>${garm || integ ? 'Relógio conectado ✓' : 'Conectar o seu relógio'}</b><div class="small muted">${garm || integ ? 'Gerencie na aba Conexões' : 'Garmin, Coros, Polar e outros: as corridas chegam sozinhas'}</div></div>${I.chev}</a>`}`;
  } else {
    const ZT = [['rec', 'Z1 · Recuperação (trote)'], ...ZONAS_PACE];
    const faixaDe = (k) =>
      (perfil.paces && perfil.paces[k]) ||
      (k === 'rec' && perfil.paces && perfil.paces.leve
        ? [Math.round(perfil.paces.leve[1] * 1.08), Math.round(perfil.paces.leve[1] * 1.16)]
        : [ZONAS_INFO[k].pd - 10, ZONAS_INFO[k].pd + 10]);
    const mmss = (sg) => {
      const v = Math.round(sg);
      return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
    };
    const tileZ = ([k, l]) =>
      staff
        ? `<div class="pz-ed" style="border-left:4px solid ${ZONAS_INFO[k].c}"><span>${l}</span><div class="pz-in"><input class="input mono" data-pz="${k}" data-i="0" data-mask="pace" value="${mmss(faixaDe(k)[0])}" inputmode="numeric" aria-label="${l} de"><i>–</i><input class="input mono" data-pz="${k}" data-i="1" data-mask="pace" value="${mmss(faixaDe(k)[1])}" inputmode="numeric" aria-label="${l} até"><em>/km</em></div></div>`
        : `<div style="border-left:4px solid ${ZONAS_INFO[k].c}"><span>${l}</span><b>${paceZonaTxt(k, perfil)}</b></div>`;
    const pseCard = `<div class="card pse-card"><span class="eyebrow">Fase de adaptação · percepção de esforço</span>
      <p class="small" style="margin-top:6px">${staff ? 'Nesta fase o aluno não segue ritmo nem frequência cardíaca: cada zona aparece para ele como esforço de 0 a 10 e pelo teste da fala.' : 'Nesta fase você não precisa olhar o ritmo nem o relógio. Cada treino diz o esforço: siga a sensação do seu corpo e o quanto consegue falar.'}</p>
      <div class="pse-lista">${['rec', 'leve', 'maratona', 'limiar', 'intervalado', 'tiros'].map((k) => `<div style="--zc:${ZONAS_INFO[k].c}"><b>${ZONAS_INFO[k].z}</b><span>${pseTxt(k, true)}</span><em>${PSE_Z[k][2]}</em></div>`).join('')}</div>
      <p class="tiny dim" style="margin-top:8px">0 = parado · 10 = esforço máximo. O teste da fala e a escala de esforço acompanham bem a intensidade e são o método indicado para quem está começando (Foster et al. 2008; Reed & Pipe 2014). ${staff ? 'Quando você cadastrar o teste, os ritmos passam a aparecer e o modo desliga sozinho.' : 'Depois da adaptação, seu treinador faz um teste e os ritmos passam a aparecer aqui.'}</p></div>`;
    const pseBtn =
      staff && !perfil.vdot && !perfil.auto && !perfil.manual
        ? `<div class="card" style="margin-bottom:12px"><div class="row between" style="gap:10px"><div class="grow" style="min-width:0"><b>Modo adaptação por esforço</b><p class="small muted" style="margin-top:2px">${perfil.pse ? 'Ligado: o aluno vê esforço de 0 a 10, sem pace e sem FC.' : 'Para iniciantes sem teste: troca pace e FC estimados por esforço de 0 a 10.'}</p></div><button class="btn sm ${perfil.pse ? 'ghost' : ''}" id="pse-tg">${perfil.pse ? 'Desligar' : 'Ligar'}</button></div></div>`
        : '';
    const soDist = !!(m.corrida && m.corrida.so_distancia);
    const distBtn = staff
      ? `<div class="card" style="margin-bottom:12px"><div class="row between" style="gap:10px"><div class="grow" style="min-width:0"><b>Treinos só por distância</b><p class="small muted" style="margin-top:2px">${soDist ? 'Ligado. Todo passo por tempo vira distância pelo pace do aluno ao salvar, inclusive nos ciclos aplicados. O descanso parado e os testes continuam por tempo.' : 'Para quem tem relógio simples ou ruim de seguir por minutos. Converte os treinos de hoje em diante e os próximos.'}</p></div><button class="btn sm ${soDist ? 'ghost' : ''}" id="dist-tg">${soDist ? 'Desligar' : 'Ligar'}</button></div></div>`
      : '';
    const sOk = m.corrida && m.corrida.salto_ok;
    const saltoOkHTML =
      staff && sOk
        ? `<div class="card" style="margin-bottom:12px"><div class="row between" style="gap:10px"><div class="grow" style="min-width:0"><b>Aviso de volume confirmado</b><p class="small muted" style="margin-top:2px">Em ${fmtDia(sOk.em)} você confirmou que o aluno aguenta até ${f1(sOk.km)} km. Até ${f1(sOk.km * 1.1)} km a planilha não avisa.</p></div><button class="btn ghost sm" id="salto-volta">Voltar a avisar</button></div></div>`
        : '';
    corpo = `${pseBtn}${distBtn}${saltoOkHTML}${perfil.pse ? pseCard : ''}${
      perfil.paces || staff
        ? `<div class="card"><div class="row between" style="gap:8px;flex-wrap:wrap"><span class="small muted">${perfil.auto && !perfil.manual ? `Base: ${esc(TESTE_NOME[perfil.auto.tipo] || 'teste de campo')}${perfil.auto.data ? ' · ' + fmtDia(perfil.auto.data) : ''} · ${esc(perfil.auto.resumo || '')}` : perfil.vdot ? `Base: ${String(perfil.teste_km).replace('.', ',')} km em ${fmtDurLongo(perfil.teste_seg)}${perfil.teste_data ? ' · ' + fmtDia(perfil.teste_data) : ''}` : 'Sem teste cadastrado'}</span><span class="row" style="gap:6px">${perfil.manual ? '<span class="tag warn">ajustado pelo treinador</span>' : perfil.auto ? '<span class="tag ok">atualizado pelo teste</span>' : perfil.vdot ? '<span class="tag">automático</span>' : ''}${perfil.vdot ? `<span class="tag acc">VDOT ${f1(perfil.vdot)}</span>` : ''}</span></div>
        ${staff ? '<p class="tiny dim" style="margin-top:8px">Edite o pace de cada zona (minutos:segundos por km) e toque em “Salvar zonas”. É o que o aluno vê nos treinos.</p>' : ''}
        <div class="paces">${ZT.map(tileZ).join('')}</div>
        ${staff ? `<div class="${perfil.manual ? 'grid2' : ''}" style="margin-top:12px"><button class="btn block" id="pz-salvar">${I.check} Salvar zonas</button>${perfil.manual ? '<button class="btn ghost" id="pz-auto">Voltar ao automático</button>' : ''}</div>` : ''}
        ${
          perfil.vdot
            ? `<span class="small muted" style="display:block;margin-top:14px;font-weight:700">Previsão de provas</span>
        <div class="prev-prova">${[
          [5000, '5 km'],
          [10000, '10 km'],
          [21097, '21 km'],
          [42195, '42 km'],
        ]
          .map(
            ([d, l]) =>
              `<div><span>${l}</span><b>${fmtDurLongo(prever(perfil.teste_km * 1000, perfil.teste_seg, d))}</b></div>`,
          )
          .join('')}</div>
        <p class="tiny dim" style="margin-top:8px">${perfil.auto && !perfil.manual ? { t30: 'Zonas em % do pace e da FC de limiar (Friel, 2009)', vam: 'Zonas em % da VAM (Léger e Boucher, 1980; Billat, 2001)', vc: 'Zonas em % da velocidade crítica (Jones e Vanhatalo, 2017)' }[perfil.auto.tipo] || 'Zonas pelo teste de campo' : 'Paces automáticos pelo VDOT de Jack Daniels'}; previsões pela fórmula de Riegel. São estimativas para provas no plano e com treino específico.</p>`
            : ''
        }</div>`
        : perfil.pse
          ? ''
          : `<div class="empty"><div class="h3">Ritmos ainda não calculados</div><p class="small">Seu treinador vai cadastrar um teste para calcular os seus paces.</p></div>`
    }
      ${
        staff
          ? `<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn ${perfil.paces ? 'ghost' : ''} sm" id="ed-perfil">${perfil.paces ? 'Atualizar teste de prova' : 'Cadastrar teste'}</button><button class="btn ghost sm" id="ed-campo">Lançar teste de campo</button>${(m.corrida || {}).zonas_hist && (m.corrida || {}).zonas_hist.length ? '<button class="btn ghost sm" id="zn-volta">Voltar às zonas anteriores</button>' : ''}</div>
        <p class="tiny dim" style="margin-top:8px">Quando o aluno corre um teste da biblioteca (30 min de Friel, VAM, velocidade crítica, Cooper, 2.400 m, 10 km ou FC máxima), o resultado é calculado sozinho pelos dados do relógio e aparece aqui para você confirmar as zonas.</p>`
          : ''
      }
      ${
        perfil.fcMax || perfil.lthr
          ? `<div class="card" style="margin-top:12px"><span class="small muted">Zonas de FC · ${zonasOk(perfil.zonas_fc_manual) ? (S.staff ? 'definidas por você' : 'definidas pelo seu treinador') : perfil.lthr ? `pela FC de limiar ${perfil.lthr} bpm (teste de 30 min, Friel)` : `FC máx ${Math.round(perfil.fcMax)} bpm${perfil.fc_max ? ' (medida)' : ' (estimada)'}${perfil.fcRep ? ` · repouso ${perfil.fcRep}` : ''}`}</span><div class="zonas" style="margin-top:12px">${zonasFCPerfil(
              perfil,
            )
              .map(
                (z, i) => `<div class="zona z${i + 1}"><b>${z.z}</b><span>${z.n}</span><em>${z.de}–${z.ate}</em></div>`,
              )
              .join('')}</div></div>`
          : ''
      }`;
  }
  const tPend = staff && st.testesDe === alunoId ? st.testes || [] : [];
  const avisoTeste = tPend.length
    ? sub === 'ritmos' && SUBS.includes('ritmos')
      ? testesPendentesHTML(m, tPend)
      : SUBS.includes('ritmos')
        ? `<div class="card tst-aviso"><span class="tst-ic">${I.timer}</span><div class="tst-txt"><b>${tPend.length > 1 ? `${tPend.length} testes feitos` : esc(tPend[0].p.titulo || 'Teste') + ' feito'}</b><span>Resultado pronto. Confira e confirme as zonas.</span></div><button class="btn sm tst-ir" type="button">Revisar</button></div>`
        : ''
    : '';
  const sugTeste = staff && sub === 'ritmos' ? '<div id="sug-teste"></div>' : '';
  const thBox = sub === 'ritmos' ? '<div id="th-box"></div>' : '';
  const rzBox = staff && sub === 'ritmos' ? '<div id="rz-box" style="margin-top:12px"></div>' : '';
  box.innerHTML =
    (SUBS.length > 1 ? subTabs : '') + `<div class="sub-corpo">${avisoTeste}${sugTeste}${corpo}${rzBox}${thBox}</div>`;
  if (rzBox) rzMontar(box.querySelector('#rz-box'), m).catch((e) => console.error(e));
  if (thBox)
    thMontar(box.querySelector('#th-box'), { alunoId, staff, orgId: m.org_id || S.org.id }).catch((e) =>
      console.error(e),
    );
  if (sugTeste)
    montarSugTeste(box.querySelector('#sug-teste'), {
      m,
      perfil,
      pend: tPend,
      corridas,
      provas: provasProx,
      alunoId,
    }).catch((e) => console.error(e));
  box.querySelectorAll('.tst-ir').forEach(
    (b) =>
      (b.onclick = () => {
        st.sub = 'ritmos';
        recarregar();
      }),
  );
  box.querySelectorAll('[data-tst-ok],[data-tst-no],[data-tst-mao]').forEach((b) => {
    b.onclick = async () => {
      const x = tPend[+(b.dataset.tstOk || b.dataset.tstNo || b.dataset.tstMao)];
      if (!x) return;
      if (b.dataset.tstMao != null) return formTesteCampo(m, recarregar);
      b.disabled = true;
      const antesPf = perfilCorrida(m);
      try {
        if (b.dataset.tstOk != null) await confirmarTeste(m, x);
        else await descartarTeste(m, x);
      } catch (e) {
        console.error(e);
        b.disabled = false;
        return toast('Não foi possível salvar. Tente de novo.', true);
      }
      st.testes = tPend.filter((y) => y !== x);
      // depois de confirmar: sugestão de mensagem com o resultado e os ritmos novos
      if (b.dataset.tstOk != null && x.r)
        setTimeout(
          () =>
            openSheet(
              `<p class="eyebrow">Teste confirmado</p><div class="h2" style="margin-top:4px">Avisar ${esc(firstName(m.nome))}?</div><div id="sug-teste"></div><button class="btn ghost block" data-close style="margin-top:10px">Agora não</button>`,
              (r) =>
                cartaoSugestao(r.querySelector('#sug-teste'), {
                  chave: 'sug:teste:' + x.c.id,
                  titulo: 'Sugestão de mensagem para o aluno',
                  texto: sugestaoTeste(resumoTeste(x), antesPf, perfilCorrida(m), m.nome),
                  destino: 'Abre a conversa com o aluno com a mensagem no campo, para você editar e enviar.',
                  usar: (t) => {
                    closeSheet(true);
                    abrirConversaCom(m.user_id, t);
                  },
                }),
            ),
          400,
        );
      toast(
        b.dataset.tstOk != null
          ? 'Zonas confirmadas. O aluno já vê os novos ritmos.'
          : 'Teste descartado. As zonas continuam como estavam.',
      );
      recarregar();
    };
  });
  // sugestão de ciclo pela ficha de entrada (as zonas continuam vindo do teste), enquanto nenhum ciclo de corrida foi aplicado
  if (staff && sub === 'planilha')
    Promise.all([
      sb
        .from('nx_form_respostas')
        .select('dados')
        .eq('aluno_id', alunoId)
        .order('criado_em', { ascending: false })
        .limit(1)
        .then(
          (r) => (r.data || [])[0],
          () => null,
        ),
      sb
        .from('nx_ciclos_aplicados')
        .select('id')
        .eq('aluno_id', alunoId)
        .eq('tipo', 'corrida')
        .limit(1)
        .then(
          (r) => r.data || [],
          () => [1],
        ),
    ]).then(([fr, ja]) => {
      const el = document.getElementById('sug-ficha');
      const ds = fr && fr.dados && fr.dados.desemp;
      if (!el || !ds || ja.length) return;
      el.innerHTML = sugCicloHTML(analisarDesemp(ds), alunoId);
    });
  if (sv) {
    const bl = box.querySelector('.biblio-l');
    if (bl) bl.scrollLeft = sv.bl;
    scrollTo(scrollX, sv.y);
    requestAnimationFrame(() => {
      box.style.minHeight = '';
    });
  }
  if (SUBS.length > 1)
    box.querySelector('.subtabs').onclick = (e) => {
      const b = e.target.closest('[data-sub]');
      if (b) {
        st.sub = b.dataset.sub;
        recarregar();
      }
    };
  const q = (s) => box.querySelector(s);
  if (q('#pv-evo')) previsoesCard(q('#pv-evo'), corridas, perfil, { membro: m });
  if (q('#est-evo')) estEvolucao(q('#est-evo'), alunoId, corridas, perfil, m).catch((e) => console.error(e));
  if (q('#reg-c'))
    q('#reg-c').onclick = () =>
      registrarCorrida(alunoId, (id) => {
        location.hash = '#/corrida/' + id;
      });
  if (q('#ver-todas'))
    q('#ver-todas').onclick = () => {
      st.todas = true;
      recarregar();
    };
  if (q('#pse-tg'))
    q('#pse-tg').onclick = async () => {
      const corrida = { ...(m.corrida || {}), modo_pse: !perfil.pse };
      const { error } = await sb.from('nx_membros').update({ corrida }).eq('org_id', S.org.id).eq('user_id', alunoId);
      if (error) return toast('Não foi possível salvar.', true);
      m.corrida = corrida;
      toast(corrida.modo_pse ? 'Modo adaptação ligado: o aluno vê esforço, sem pace.' : 'Modo adaptação desligado.');
      recarregar();
    };
  if (q('#salto-volta'))
    q('#salto-volta').onclick = async () => {
      const { salto_ok: _x, ...corrida } = m.corrida || {};
      const { error } = await sb.from('nx_membros').update({ corrida }).eq('org_id', S.org.id).eq('user_id', alunoId);
      if (error) return toast('Não foi possível salvar.', true);
      m.corrida = corrida;
      if (S.cache.saltoOk) delete S.cache.saltoOk[alunoId];
      toast('Os avisos de volume voltaram.');
      recarregar();
    };
  if (q('#dist-tg')) {
    const ligado = !!(m.corrida && m.corrida.so_distancia);
    // mantém os paces usados na conversão iguais aos de hoje (depois de um teste novo ou de ajuste manual)
    if (ligado && perfil.paces && JSON.stringify(perfil.paces) !== JSON.stringify(m.corrida.paces_dist || null))
      sb.rpc('nx_so_distancia', { p_aluno: alunoId, p_org: S.org.id, p_ligar: true, p_paces: perfil.paces }).then(
        () => (m.corrida = { ...m.corrida, paces_dist: perfil.paces }),
        () => {},
      );
    q('#dist-tg').onclick = async () => {
      const { data: n, error } = await sb.rpc('nx_so_distancia', {
        p_aluno: alunoId,
        p_org: S.org.id,
        p_ligar: !ligado,
        p_paces: perfil.paces || null,
      });
      if (error) return toast('Não foi possível salvar.', true);
      m.corrida = {
        ...(m.corrida || {}),
        so_distancia: !ligado,
        ...(perfil.paces ? { paces_dist: perfil.paces } : {}),
      };
      toast(
        ligado
          ? 'Desligado. Os treinos já convertidos continuam por distância.'
          : `Ligado. ${n || 0} treino${n === 1 ? '' : 's'} de hoje em diante conferido${n === 1 ? '' : 's'} e passado${n === 1 ? '' : 's'} para distância.`,
      );
      recarregar();
    };
  }
  if (q('#pz-salvar'))
    q('#pz-salvar').onclick = async () => {
      const lerS = (v) => {
        const m2 =
          String(v || '')
            .trim()
            .match(/^(\d{1,2})[:.,](\d{1,2})$/) ||
          String(v || '')
            .trim()
            .match(/^(\d{1,2})$/);
        if (!m2) return null;
        const sg = +m2[1] * 60 + +(m2[2] || 0);
        return m2[2] && +m2[2] > 59 ? null : sg;
      };
      const man = {};
      let erro = '';
      [['rec'], ...ZONAS_PACE].forEach(([k]) => {
        const a2 = lerS(box.querySelector(`[data-pz="${k}"][data-i="0"]`).value),
          b2 = lerS(box.querySelector(`[data-pz="${k}"][data-i="1"]`).value);
        if (a2 == null || b2 == null || a2 < 150 || b2 > 1200) erro = ZONAS_INFO[k].z;
        else man[k] = [Math.min(a2, b2), Math.max(a2, b2)];
      });
      if (erro) return toast(`Confira o pace da ${erro} (use minutos:segundos, ex.: 5:30).`, true);
      const corrida = { ...(m.corrida || {}), paces_manual: man };
      const { error } = await sb.from('nx_membros').update({ corrida }).eq('org_id', S.org.id).eq('user_id', alunoId);
      if (error) return toast('Não foi possível salvar.', true);
      m.corrida = corrida;
      toast('Zonas salvas! O aluno já vê esses paces.');
      recarregar();
    };
  if (q('#pz-auto'))
    q('#pz-auto').onclick = async () => {
      const corrida = { ...(m.corrida || {}) };
      delete corrida.paces_manual;
      const { error } = await sb.from('nx_membros').update({ corrida }).eq('org_id', S.org.id).eq('user_id', alunoId);
      if (error) return toast('Não foi possível salvar.', true);
      m.corrida = corrida;
      toast('Zonas voltaram ao cálculo automático.');
      recarregar();
    };
  const recarregarM = async () => {
    const { data } = await sb
      .from('nx_membros')
      .select('*')
      .eq('org_id', S.org.id)
      .eq('user_id', alunoId)
      .maybeSingle();
    m = data || m;
    recarregar();
  };
  if (q('#ed-campo')) q('#ed-campo').onclick = () => formTesteCampo(m, recarregarM);
  if (q('#zn-volta'))
    q('#zn-volta').onclick = async () => {
      const h = ((m.corrida || {}).zonas_hist || [])[0];
      if (!h || !h.antes) return;
      const corrida = {
        ...h.antes,
        zonas_hist: ((m.corrida || {}).zonas_hist || []).slice(1),
        testes_proc: (m.corrida || {}).testes_proc || [],
      };
      const { error } = await sb.from('nx_membros').update({ corrida }).eq('org_id', S.org.id).eq('user_id', alunoId);
      if (error) return toast('Não foi possível voltar.', true);
      toast('Zonas anteriores restauradas.');
      recarregarM();
    };
  if (q('#ed-perfil'))
    q('#ed-perfil').onclick = () =>
      formPerfilCorrida(m, async () => {
        const { data } = await sb
          .from('nx_membros')
          .select('*')
          .eq('org_id', S.org.id)
          .eq('user_id', alunoId)
          .maybeSingle();
        m = data || m;
        recarregar();
      });
  if (q('#intervals-box')) bindIntervals(q('#intervals-box'), integ, staff, alunoId, recarregar);
  if (staff && sub === 'corridas' && q('#atv-feed')) feedAtividades(alunoId, q('#atv-feed'), true);
  if (q('#garmin-box')) bindGarmin(q('#garmin-box'), recarregar);
  // sincronização automática com o Garmin: todo treino liberado que ainda não está no relógio vai sozinho
  if (garm || icuEscreve(integ))
    sincronizarGarmin(alunoId, plano, perfil, staff).then((n) => {
      if (n) recarregar();
    });
  if (sub === 'planilha') {
    box.querySelectorAll('[data-pol]').forEach(
      (b) =>
        (b.onclick = () =>
          polimentoSheet(
            alunoId,
            provasProx.find((x) => x.id === b.dataset.pol),
            perfil,
            recarregar,
          )),
    );
    box.querySelectorAll('[data-semp]').forEach(
      (b) =>
        (b.onclick = async () => {
          const corrida = { ...(m.corrida || {}), sem_polimento: b.dataset.semp === '1' };
          const { error } = await sb
            .from('nx_membros')
            .update({ corrida })
            .eq('org_id', S.org.id)
            .eq('user_id', alunoId);
          if (error) return toast('Não foi possível salvar.', true);
          m.corrida = corrida;
          toast(
            corrida.sem_polimento
              ? 'Pronto: o app não sugere polimento para este aluno.'
              : 'Sugestão de polimento ligada.',
          );
          recarregar();
        }),
    );
    q('#sem-a').onclick = () => {
      st.off -= 1; // uma semana por vez, para não pular a próxima sem ver
      recarregar();
    };
    q('#sem-p').onclick = () => {
      st.off += 1;
      recarregar();
    };
    if (q('#sem-h'))
      q('#sem-h').onclick = () => {
        st.off = 0;
        recarregar();
      };
    const modelos = [...MODELOS_PADRAO, ...modelosOrg];
    const bt = q('#bib-tog');
    if (bt)
      bt.onclick = () => {
        const ab = bt.closest('.biblio').classList.toggle('aberta');
        store.set('nx_bib_aberta', ab);
      };
    // editar um plano km por km de Meus sem sair da planilha
    box.querySelectorAll('.mod-ed').forEach((b) => {
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
      b.onclick = (e) => {
        e.stopPropagation();
        novoPlanoKmPorKm(
          perfil,
          () => viewCorridaPainel(alunoId, box, staff, m, subs, true),
          modelos.find((x) => x.id === b.dataset.editkpk),
        );
      };
    });
    const nkp = q('#novo-kpk-pl');
    if (nkp) nkp.onclick = () => novoPlanoKmPorKm(perfil, () => viewCorridaPainel(alunoId, box, staff, m, subs, true));
    const bn = q('#bib-niv');
    if (bn)
      bn.onclick = (e) => {
        const b = e.target.closest('[data-niv]');
        if (!b) return;
        store.set('nx_bib_niv', b.dataset.niv);
        bn.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === b));
        const nk = q('#novo-kpk-pl');
        if (nk) nk.hidden = b.dataset.niv !== 'meus';
        box.querySelectorAll('.biblio-l .mod[data-mod]').forEach((el) => {
          const md = modelos.find((x) => x.id === el.dataset.mod);
          el.hidden = !!md && md.tipo !== 'folga' && !passaNiv(md, b.dataset.niv);
        });
      };
    const cal = q('.cal');
    cal.addEventListener('click', async (e) => {
      const lb = e.target.closest('[data-liberar],[data-desliberar]');
      if (lb) {
        const lib = !!lb.dataset.liberar;
        const [de, ate] = (lb.dataset.liberar || lb.dataset.desliberar).split('|');
        lb.disabled = true;
        if (lib && !(await confirmarLiberacao(alunoId, de, ate, +lb.dataset.dist || 0))) {
          lb.disabled = false;
          return;
        }
        if (!lib && !confirm('Cancelar a liberação? O aluno deixa de ver os treinos desta semana.')) {
          lb.disabled = false;
          return;
        }
        const { error } = await sb
          .from('nx_plano_corrida')
          .update({ liberado: lib })
          .eq('org_id', S.org.id)
          .eq('aluno_id', alunoId)
          .gte('data', de)
          .lte('data', ate);
        if (error) {
          lb.disabled = false;
          return toast('Não foi possível salvar.', true);
        }
        const daSemana = plano.filter((p) => p.data >= de && p.data <= ate).map((p) => ({ ...p, liberado: lib }));
        if (lib) {
          notificarAluno('planilha', alunoId);
          toast('Semana liberada! O aluno foi avisado.');
          if (S.cache.garmOn) {
            const k = 'garSync:' + alunoId;
            S.cache.garSync = S.cache.garSync || {};
            S.cache.garSync[k] = (S.cache.garSync[k] || []).filter((id) => !daSemana.some((p) => p.id === id));
            sincronizarGarmin(alunoId, daSemana, perfil, true).then((n) => {
              if (n) recarregar();
            });
          }
        } else {
          toast('Liberação cancelada. A semana voltou a ser rascunho.');
          const noG = daSemana.filter((p) => p.garmin_workout_id);
          if (noG.length)
            chamarGarmin({
              acao: 'remover_treinos',
              aluno_id: alunoId,
              itens: noG.map((p) => ({ plano_id: p.id })),
            }).catch(() => {});
        }
        return recarregar();
      }
      const gb = e.target.closest('[data-garmin]');
      if (gb) {
        const [de, ate] = gb.dataset.garmin.split('|');
        gb.disabled = true;
        gb.textContent = 'Enviando…';
        try {
          const r = await enviarGarmin(
            alunoId,
            plano.filter((p) => p.data >= de && p.data <= ate),
            perfil,
          );
          toast(
            r.precisa_reconectar
              ? 'O aluno precisa reconectar o relógio no app (aba Conexões) para receber os treinos.'
              : r.sem_garmin
                ? 'O aluno não está com relógio conectado.'
                : r.enviados
                  ? `${r.enviados} treino${r.enviados > 1 ? 's' : ''} no ${nomeRelogio(r)} do aluno ⌚`
                  : r.erros
                    ? `Não consegui enviar ao ${nomeRelogio(r)}. Tente de novo em instantes.`
                    : 'Nada para enviar nesta semana.',
            !r.enviados,
          );
        } catch (er) {
          toast(er.message, true);
        }
        return recarregar();
      }
      const sj = staff && e.target.closest('[data-salto]');
      if (sj) {
        const p = plano.find((x) => x.id === sj.dataset.salto);
        if (p) return saltoSheet(p, perfil, m, recarregar);
      }
      const nv = e.target.closest('[data-novo]'),
        se = e.target.closest('[data-ses]');
      if (nv) return escolherModelo(nv.dataset.novo);
      if (se) {
        const p = plano.find((x) => x.id === se.dataset.ses);
        if (!p) return;
        if (p.tipo === 'alongamento') return (location.hash = '#/alongamento/' + p.id);
        if (DIA_EXTRA[p.tipo])
          return staff
            ? diaExtraSheet({ tipo: p.tipo, p, alunoId, aoSalvar: recarregar })
            : caminhadaFazivel(p)
              ? // a caminhada abre como um treino: o aluno faz pelo celular (rua ou esteira) ou registra
                verTreinoPlanilha(
                  p,
                  perfil,
                  corridas.find((c) => c.plano_id === p.id),
                )
              : toast(`${DIA_EXTRA[p.tipo].nome}: ${diaExtraTxt(p)}.`);
        if (p.tipo === 'forca')
          return staff
            ? openSheet(
                `<p class="eyebrow">${fmtDia(p.data)}</p><div class="h2" style="margin-top:4px">Dia de força</div><p class="small muted" style="margin-top:6px">O aluno faz força por conta própria e não tem corrida nesse dia. Ele vê “Hoje é dia de força” na tela inicial.</p><label class="field" style="margin-top:14px"><span>Recado para o aluno (opcional)</span><input class="input" id="fo-obs" maxlength="120" placeholder="Ex.: academia às 18h, foco em pernas" value="${esc(p.descricao || '')}"></label><button class="btn block" id="fo-ok" style="margin-top:12px">Salvar</button><button class="btn ghost danger block" id="fo-del" style="margin-top:8px">Tirar o dia de força</button>`,
                (r) => {
                  r.querySelector('#fo-ok').onclick = async () => {
                    const { error } = await sb
                      .from('nx_plano_corrida')
                      .update({ descricao: r.querySelector('#fo-obs').value.trim() || null })
                      .eq('id', p.id);
                    closeSheet();
                    error ? toast('Não foi possível salvar.', true) : (toast('Dia de força salvo.'), recarregar());
                  };
                  r.querySelector('#fo-del').onclick = async () => {
                    await sb.from('nx_plano_corrida').delete().eq('id', p.id);
                    closeSheet();
                    toast('Dia de força removido.');
                    recarregar();
                  };
                },
              )
            : toast(
                p.descricao
                  ? `Dia de força: ${p.descricao}`
                  : 'Dia de força: treino de força por sua conta, sem corrida.',
              );
        if (p.tipo === 'folga')
          return staff
            ? openSheet(
                `<p class="eyebrow">${fmtDia(p.data)}</p><div class="h2" style="margin-top:4px">Day off</div><p class="small muted" style="margin-top:6px">Dia de descanso de corrida. O aluno vê “Hoje é day off” na tela inicial.</p><button class="btn danger block" id="off-del" style="margin-top:16px">Tirar o day off</button>`,
                (r) => {
                  r.querySelector('#off-del').onclick = async () => {
                    await sb.from('nx_plano_corrida').delete().eq('id', p.id);
                    closeSheet();
                    toast('Day off removido.');
                    recarregar();
                  };
                },
              )
            : toast('Day off: dia de descanso.');
        staff
          ? editorTreino({
              alunoId,
              perfil,
              sessao: p,
              aoSalvar: recarregar,
              modelos: modelosOrg,
              feito: corridas.find((c) => c.plano_id === p.id),
            })
          : verTreinoPlanilha(
              p,
              perfil,
              corridas.find((c) => c.plano_id === p.id),
            );
      }
    });
    const escolherModelo = (data) =>
      openSheet(
        `<p class="eyebrow">${fmtDia(data)}</p><div class="h2" style="margin-top:4px">Escolha um ponto de partida</div><div style="margin-top:12px">${chipsNivHTML(store.get('nx_bib_niv', 'todos'), 'pick-niv')}</div><div class="sheet-mods" id="pick-l"></div>`,
        (r) => {
          const desenhaPick = () => {
            const sel = store.get('nx_bib_niv', 'todos');
            const lst = modelos.filter((md) => !semCorrida(md) && passaNiv(md, sel));
            const grupos = CATS_CORR.filter((c) => c[0] !== 'off')
              .map(([k, l]) => [l, lst.filter((md) => (md.cat || (md.org_id ? '' : 'base')) === k)])
              .filter(([, l2]) => l2.length);
            const meus = lst.filter((md) => md.org_id);
            const card = (md) =>
              `<button class="mod" data-pick="${md.id}">${perfilHTML(md.estrutura, perfil)}<b>${esc(md.nome)}</b><span>${f1(resumoEstrutura(md.estrutura, perfil).km)} km</span></button>`;
            r.querySelector('#pick-l').innerHTML =
              `<div class="pick-g"><div class="biblio-l"><button class="mod mod-off" data-pick="p-off"><div class="off-faixa">${OFF_IC}</div><b>Day off</b><span>Descanso</span></button><button class="mod mod-forca" data-pick="p-forca"><div class="off-faixa">${FORCA_IC}</div><b>Força</b><span>por conta do aluno</span></button><button class="mod mod-forca mod-bk" data-pick="p-bike"><div class="off-faixa">${BIKE_IC}</div><b>Bike</b><span>por conta do aluno</span></button><button class="mod mod-forca mod-cm" data-pick="p-caminhada"><div class="off-faixa">${CAMINHADA_IC}</div><b>Caminhada</b><span>com minutos</span></button><button class="mod" data-pick=""><div class="perfil-int vazio"></div><b>Em branco</b><span>montar do zero</span></button></div></div>` +
              (meus.length
                ? `<p class="mes-rot">Meus modelos</p><div class="biblio-l">${meus.map(card).join('')}</div>`
                : '') +
              grupos
                .map(([l, l2]) => `<p class="mes-rot">${l}</p><div class="biblio-l">${l2.map(card).join('')}</div>`)
                .join('');
          };
          desenhaPick();
          r.querySelector('#pick-niv').onclick = (e) => {
            const b = e.target.closest('[data-niv]');
            if (!b) return;
            store.set('nx_bib_niv', b.dataset.niv);
            r.querySelectorAll('#pick-niv .chip').forEach((x) => x.classList.toggle('on', x === b));
            desenhaPick();
          };
          r.querySelector('.sheet-mods').onclick = async (e) => {
            const b = e.target.closest('[data-pick]');
            if (!b) return;
            const md = modelos.find((x) => x.id === b.dataset.pick);
            if (md && md.tipo === 'alongamento') {
              // sessão de alongamento da biblioteca: entra no dia com a lista de alongamentos
              const { error } = await sb.from('nx_plano_corrida').insert({
                org_id: S.org.id,
                aluno_id: alunoId,
                data,
                tipo: 'alongamento',
                titulo: md.nome,
                estrutura: md.estrutura,
                distancia_km: 0,
                duracao_min: alMinutos(alItens(md)),
                criado_por: S.user.id,
              });
              closeSheet();
              return error
                ? toast('Não foi possível adicionar.', true)
                : (toast(`${md.nome} na planilha.`), recarregar());
            }
            if (md && DIA_EXTRA[md.tipo]) return diaExtraSheet({ tipo: md.tipo, data, alunoId, aoSalvar: recarregar });
            if (md && semCorrida(md)) {
              const { error } = await sb.from('nx_plano_corrida').insert({
                org_id: S.org.id,
                aluno_id: alunoId,
                data,
                tipo: md.tipo,
                titulo: md.nome,
                estrutura: [],
                distancia_km: 0,
                duracao_min: 0,
                zona: null,
                criado_por: S.user.id,
              });
              closeSheet();
              return error
                ? toast('Não foi possível salvar.', true)
                : (toast(md.tipo === 'forca' ? 'Dia de força marcado.' : 'Day off marcado.'), recarregar());
            }
            editorTreino({
              alunoId,
              perfil,
              data,
              modelo: md || { nome: '', tipo: 'rodagem', estrutura: [] },
              aoSalvar: recarregar,
              modelos: modelosOrg,
            });
          };
        },
      );
    if (staff) {
      const area = q('.pl-grid');
      arrastar(area, {
        item: '.mod, .ses[data-ses]',
        alvo: '.cal-dia, .lixeira',
        soltar: async (el, alvoEl, ev) => {
          // mostra o resultado na hora, antes de salvar
          if (alvoEl.id === 'lixeira') {
            if (el.dataset.ses) el.remove();
          } else {
            const c = alvoEl.querySelector('.cal-dia-c');
            if (c) {
              c.querySelector('.cal-vazio')?.remove();
              const nv = el.dataset.mod
                ? Object.assign(document.createElement('div'), {
                    className: 'ses salvando',
                    innerHTML: `<div class="ses-t"><b>${esc(el.querySelector('b')?.textContent || 'Treino')}</b></div>${el.querySelector('.perfil-int')?.outerHTML || ''}<span class="ses-m">salvando…</span>`,
                  })
                : ev.copia
                  ? Object.assign(el.cloneNode(true), { className: el.className + ' salvando' })
                  : el;
              c.appendChild(nv);
            }
          }
          if (alvoEl.id === 'lixeira') {
            if (!el.dataset.ses) return;
            const pg = plano.find((x) => x.id === el.dataset.ses);
            if (pg && pg.garmin_workout_id)
              await chamarGarmin({ acao: 'remover_treinos', aluno_id: alunoId, itens: [{ plano_id: pg.id }] }).catch(
                () => {},
              );
            const { error } = await sb.from('nx_plano_corrida').delete().eq('id', el.dataset.ses);
            error ? toast('Não foi possível excluir.', true) : (toast('Treino excluído.'), recarregar());
            return;
          }
          const data = alvoEl.dataset.dia;
          if (el.dataset.mod) {
            const md = modelos.find((x) => x.id === el.dataset.mod);
            if (!md) return;
            const rs = semCorrida(md) ? { km: 0, seg: 0 } : resumoEstrutura(md.estrutura, perfil);
            const { error } = await sb.from('nx_plano_corrida').insert({
              org_id: S.org.id,
              aluno_id: alunoId,
              data,
              tipo: md.tipo,
              titulo: md.nome,
              estrutura: md.estrutura,
              distancia_km: Math.round(rs.km * 10) / 10,
              duracao_min:
                md.tipo === 'alongamento'
                  ? alMinutos(alItens(md))
                  : DIA_EXTRA[md.tipo]
                    ? DIA_EXTRA[md.tipo].min || 0
                    : Math.round(rs.seg / 60),
              zona: null,
              criado_por: S.user.id,
            });
            error
              ? toast('Não foi possível adicionar.', true)
              : (toast(`${md.nome} em ${DIAS[dia(data).getDay()]} ${dia(data).getDate()}`), recarregar());
          } else if (el.dataset.ses) {
            const p = plano.find((x) => x.id === el.dataset.ses);
            if (!p || (p.data === data && !ev.copia)) return;
            if (ev.copia) {
              const { id, criado_em, garmin_workout_id, garmin_schedule_id, garmin_enviado_em, garmin_erro, ...resto } =
                p;
              const { error } = await sb
                .from('nx_plano_corrida')
                .insert({ ...resto, data, liberado: false, criado_por: S.user.id });
              error ? toast('Não foi possível copiar.', true) : (toast('Treino copiado.'), recarregar());
            } else {
              const { error } = await sb.from('nx_plano_corrida').update({ data }).eq('id', p.id);
              error
                ? toast('Não foi possível mover.', true)
                : (toast(`Movido para ${DIAS[dia(data).getDay()]} ${dia(data).getDate()}`), recarregar());
              if (!error && p.garmin_workout_id && p.liberado && S.cache.garmOn)
                enviarGarmin(alunoId, [{ ...p, data }], perfil).catch(() => {});
            }
          }
        },
      });
      // copiar/colar semana: a cópia fica guardada e dá para colar em outra semana ou em outro aluno
      q('#copiar-sem').onclick = () => {
        if (!plano.length) return;
        const base = isoDia(ini);
        const itens = plano.map((p) => {
          const {
            id,
            criado_em,
            aluno_id,
            org_id,
            data,
            criado_por,
            garmin_workout_id,
            garmin_schedule_id,
            garmin_enviado_em,
            garmin_erro,
            ...resto
          } = p;
          return { ...resto, off: Math.round((dia(data) - dia(base)) / 864e5) };
        });
        store.set('nx_clip_corr', {
          origem: `${firstName(m.nome || 'aluno')} · ${ini.getDate()}/${ini.getMonth() + 1}`,
          semanas,
          itens,
        });
        toast(
          `${itens.length} treino${itens.length > 1 ? 's' : ''} copiado${itens.length > 1 ? 's' : ''}. Vá até a semana (ou outro aluno) e toque em “Colar”.`,
        );
        recarregar();
      };
      const colar = q('#colar-sem');
      if (colar)
        colar.onclick = () => {
          const clip = store.get('nx_clip_corr', null);
          if (!clip) return;
          const fimC = new Date(ini);
          fimC.setDate(ini.getDate() + clip.semanas * 7 - 1);
          const ja = plano.filter((p) => p.data >= isoDia(ini) && p.data <= isoDia(fimC)).length;
          openSheet(
            `<p class="eyebrow">Colar ${clip.semanas > 1 ? 'semanas' : 'semana'}</p><div class="h2" style="margin-top:4px">${clip.itens.length} treino${clip.itens.length > 1 ? 's' : ''} de ${esc(clip.origem)}</div>
          <p class="small muted" style="margin-top:6px">Vão para ${esc(firstName(m.nome || 'o aluno'))}, a partir de ${fmtDia(isoDia(ini))}, nos mesmos dias da semana.${ja ? ` Essa semana já tem ${ja} treino${ja > 1 ? 's' : ''}.` : ''}</p>
          <div class="stack" style="margin-top:16px">${ja ? `<button class="btn block" data-modo="trocar">Substituir os ${ja} treinos que já estão lá</button><button class="btn ghost block" data-modo="somar">Somar aos que já estão</button>` : '<button class="btn block" data-modo="somar">Colar aqui</button>'}
          <button class="link-btn small" data-modo="limpar" style="color:var(--err)">Descartar a cópia</button></div>`,
            (r) => {
              r.onclick = async (e) => {
                const b2 = e.target.closest('[data-modo]');
                if (!b2) return;
                const modo = b2.dataset.modo;
                if (modo === 'limpar') {
                  store.del('nx_clip_corr');
                  closeSheet();
                  toast('Cópia descartada.');
                  return recarregar();
                }
                b2.disabled = true;
                if (modo === 'trocar') {
                  const velhos = plano.filter((p) => p.data >= isoDia(ini) && p.data <= isoDia(fimC));
                  const ids = velhos.map((p) => p.id);
                  const noG = velhos.filter((p) => p.garmin_workout_id);
                  if (noG.length)
                    await chamarGarmin({
                      acao: 'remover_treinos',
                      aluno_id: alunoId,
                      itens: noG.map((p) => ({ plano_id: p.id })),
                    }).catch(() => {});
                  if (ids.length) await sb.from('nx_plano_corrida').delete().in('id', ids);
                }
                const novos = clip.itens.map(
                  ({ off, garmin_workout_id, garmin_schedule_id, garmin_enviado_em, garmin_erro, ...resto }) => {
                    const d = new Date(ini);
                    d.setDate(ini.getDate() + off);
                    return {
                      ...resto,
                      org_id: S.org.id,
                      aluno_id: alunoId,
                      data: isoDia(d),
                      liberado: false,
                      criado_por: S.user.id,
                    };
                  },
                );
                const { error } = await sb.from('nx_plano_corrida').insert(novos);
                closeSheet();
                if (error) return toast('Não foi possível colar.', true);
                toast('Treinos colados!');
                recarregar();
              };
            },
          );
        };
      q('#avisar').onclick = () => {
        notificarAluno('planilha', alunoId);
        toast('Aluno avisado da planilha.');
      };
      q('#guia-plan').onclick = () => guiaPlanilha();
      if (!store.get('nx_guia_plan', false))
        setTimeout(() => {
          if (box.isConnected) guiaPlanilha();
        }, 400);
    }
  }
  if (
    !staff &&
    integ &&
    (!integ.ultima_sync || Date.now() - new Date(integ.ultima_sync) > 30 * 60000) &&
    !st.syncTentado
  ) {
    st.syncTentado = true;
    sincronizarIntervals(alunoId)
      .then((n) => {
        if (n > 0) {
          toast(`${n} corrida${n > 1 ? 's' : ''} nova${n > 1 ? 's' : ''} do relógio`);
          recarregar();
        }
      })
      .catch(() => {});
  }
}

function notificarAluno(acao, alunoId) {
  try {
    sb.functions.invoke('nx-push', { body: { acao, aluno_id: alunoId } }).catch(() => {});
  } catch {}
}
