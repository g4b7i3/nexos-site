/* Nexos App · Conferência dos registros (só a equipe).
   O app e o banco fazem a mesma conta, cada um do seu lado, para cada aluno: corridas, km, outras atividades,
   treinos de força, treinos de corrida previstos e cumpridos. Se algum número diferir, a tela mostra qual.
   Mostra também os registros fora do lugar: treino feito sem ligação com a planilha, corrida em dobro,
   treino de força não finalizado, corrida sem distância ou tempo e ligação errada.
   Parte do app do treinador; os arquivos de app/js dividem o mesmo escopo. */
'use strict';

/* conferencia:puro:inicio */
const CFR_CAMPOS = [
  ['corridas', 'corridas'],
  ['metros', 'km'],
  ['outras', 'outras atividades'],
  ['sessoes', 'treinos de força'],
  ['previstos', 'treinos previstos'],
  ['feitos', 'treinos cumpridos'],
];
const CFR_TIPOS = {
  sem_ligar: 'Treino feito sem ligação',
  duplicada: 'Corrida em dobro',
  sessao_aberta: 'Força não finalizada',
  sem_numero: 'Corrida sem números',
  ligacao_errada: 'Ligação errada',
};
/** as contas do app para um aluno. dados já filtrados por aluno; diaDe(data) devolve AAAA-MM-DD; ini e fim inclusive */
function cfrContar(alunoId, d, ini, fim, diaDe) {
  const corr = (c) => !c.tipo || ['corrida', 'trail', 'esteira', 'caminhada'].includes(c.tipo);
  const noPer = (dia) => dia >= ini && dia <= fim;
  const ativ = d.corridas.filter((c) => c.aluno_id === alunoId);
  const doPer = ativ.filter((c) => noPer(diaDe(c.data)));
  const planos = d.planos.filter(
    (p) =>
      p.aluno_id === alunoId &&
      noPer(p.data) &&
      p.liberado !== false &&
      !['folga', 'forca', 'bike', 'caminhada', 'alongamento'].includes(p.tipo || ''),
  );
  const lig = new Set(ativ.map((c) => c.plano_id).filter(Boolean)),
    dias = new Set(ativ.filter((c) => !c.plano_id && !c.avulsa && corr(c)).map((c) => diaDe(c.data)));
  return {
    corridas: doPer.filter(corr).length,
    metros: Math.round(doPer.filter(corr).reduce((s, c) => s + (+c.distancia_m || 0), 0)),
    outras: doPer.filter((c) => !corr(c)).length,
    sessoes: d.sessoes.filter((s) => s.aluno_id === alunoId && noPer(diaDe(s.iniciado_em))).length,
    previstos: planos.length,
    feitos: planos.filter((p) => lig.has(p.id) || dias.has(p.data)).length,
  };
}
/** compara as contas do banco com as do app. devolve { total, iguais, dif: [{aluno_id, campos: [{nome, banco, app}]}] } */
function cfrComparar(banco, app) {
  const dif = [];
  let total = 0;
  (banco || []).forEach((b) => {
    const a = app[b.aluno_id];
    if (!a) return;
    total++;
    const campos = CFR_CAMPOS.filter(([k]) => Math.abs((+b[k] || 0) - (+a[k] || 0)) > (k === 'metros' ? 2 : 0)).map(
      ([k, nome]) => ({ nome, banco: +b[k] || 0, app: +a[k] || 0 }),
    );
    if (campos.length) dif.push({ aluno_id: b.aluno_id, campos });
  });
  return { total, iguais: total - dif.length, dif };
}
/* conferencia:puro:fim */

const CFR_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.700-7-5.500-7-10V6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/></svg>';

async function cfrRodar() {
  const fim = hojeISO(),
    ini = somaDias(fim, -27);
  const desde = new Date(Date.parse(ini + 'T00:00:00') - 90 * 864e5).toISOString();
  const [rb, membros, corridas, sessoes, planos] = await Promise.all([
    sb.rpc('nx_conferencia', { p_org: S.org.id, p_ini: ini, p_fim: fim }),
    sb
      .from('nx_membros')
      .select('user_id,nome,foto_url')
      .eq('org_id', S.org.id)
      .eq('papel', 'aluno')
      .then((r) => r.data || []),
    todasAsLinhas(() =>
      sb
        .from('nx_corridas')
        .select('id,aluno_id,data,tipo,distancia_m,plano_id,avulsa')
        .eq('org_id', S.org.id)
        .gte('data', desde)
        .order('data'),
    ),
    todasAsLinhas(() =>
      sb
        .from('nx_sessoes')
        .select('aluno_id,iniciado_em')
        .eq('org_id', S.org.id)
        .not('finalizado_em', 'is', null)
        .gte('iniciado_em', desde)
        .order('iniciado_em'),
    ),
    todasAsLinhas(() =>
      sb
        .from('nx_plano_corrida')
        .select('id,aluno_id,data,tipo,liberado')
        .eq('org_id', S.org.id)
        .gte('data', ini)
        .lte('data', fim)
        .order('data'),
    ),
  ]);
  if (rb.error || !rb.data) throw rb.error || new Error('sem resposta');
  const B = rb.data,
    app = {};
  (B.contas || []).forEach((b) => {
    app[b.aluno_id] = cfrContar(b.aluno_id, { corridas, sessoes, planos }, ini, fim, isoDia);
  });
  const comp = cfrComparar(B.contas, app);
  const r = { em: Date.now(), ini, fim, comp, pend: B.pendencias || [], B, membros };
  S.cache.cfr = r;
  return r;
}
/** número de pontos para olhar (para o item do Mais); usa o que foi conferido há menos de 10 minutos */
async function cfrContarPontos() {
  const c = S.cache.cfr;
  const r = c && Date.now() - c.em < 6e5 ? c : await cfrRodar().catch(() => null);
  return r ? r.pend.length + r.comp.dif.length : null;
}

async function staffConferencia() {
  if (!S.staff) return void (location.hash = '#/');
  loading();
  dockStaff();
  const back = `<a class="back" href="#/mais">${I.back} Mais</a>`;
  let r;
  try {
    r = await cfrRodar();
  } catch (e) {
    console.error(e);
    $app.innerHTML = `${back}<p class="eyebrow">Só a equipe vê</p><h1 class="h1">Conferência dos registros</h1>
      <div class="card cfr-st ruim" style="margin-top:14px"><b>Não foi possível conferir agora</b><p class="small">Sem a resposta do banco não dá para afirmar nada. Tente de novo em instantes.</p></div>
      <button type="button" class="btn block" id="cfr-de-novo" style="margin-top:12px">Conferir de novo</button>`;
    document.getElementById('cfr-de-novo').onclick = () => staffConferencia();
    return;
  }
  const nomes = Object.fromEntries(r.membros.map((m) => [m.user_id, m]));
  const nm = (id) => esc((nomes[id] && firstName(nomes[id].nome)) || 'Aluno');
  const pontos = r.pend.length + r.comp.dif.length;
  const ult = r.B.relogio_ultimo ? Date.parse(r.B.relogio_ultimo) : 0,
    erros = +r.B.relogio_erros_7d || 0,
    horasSem = ult ? (Date.now() - ult) / 36e5 : null;
  const relOk = !erros && horasSem != null && horasSem < 48;
  const val = (c, v) => (c.nome === 'km' ? f1(v / 1000) : v);
  $app.innerHTML = `${back}<p class="eyebrow">Só a equipe vê</p><h1 class="h1">Conferência dos registros</h1>
    <p class="small muted" style="margin-top:6px">O app e o banco fazem a mesma conta, cada um do seu lado, e esta tela compara as duas. Vale para as últimas 4 semanas (${fmtCurto(r.ini + 'T12:00:00')} a ${fmtCurto(r.fim + 'T12:00:00')}).</p>
    <div class="card cfr-st ${pontos ? 'olhar' : 'ok'}"><span class="cfr-ic">${CFR_IC}</span><div><b>${pontos ? `${pontos} ponto${pontos === 1 ? '' : 's'} para olhar` : 'Tudo certo'}</b>
      <p class="small">${pontos ? 'O resto bateu. Veja abaixo o que ficou fora do lugar.' : 'As contas bateram para todos os alunos e não há registro fora do lugar.'}</p>
      <span class="tiny">Conferido agora, às ${fmtHora(r.em)}</span></div></div>
    <div class="section"><div class="section-h"><h2 class="h2">As contas batem?</h2></div>
      <div class="card cfr-bloco"><b class="cfr-n ${r.comp.dif.length ? 'ruim' : 'ok'}">${r.comp.iguais} de ${r.comp.total}</b>
        <p class="small">alunos com os mesmos números no app e no banco: corridas, km, outras atividades, treinos de força, treinos de corrida previstos e cumpridos.</p>
        ${r.comp.dif
          .map(
            (d) =>
              `<div class="cfr-dif"><b>${nm(d.aluno_id)}</b>${d.campos.map((c) => `<span>${c.nome}: app ${val(c, c.app)}, banco ${val(c, c.banco)}</span>`).join('')}</div>`,
          )
          .join('')}</div></div>
    <div class="section"><div class="section-h"><h2 class="h2">Registros fora do lugar</h2></div>
      ${
        r.pend.length
          ? `<div class="stack">${r.pend
              .map(
                (p) =>
                  `<div class="card cfr-it"><div class="row between" style="gap:8px"><b>${nm(p.aluno_id)}</b><span class="tag warn">${CFR_TIPOS[p.tipo] || 'Conferir'}</span></div>
                  <p class="small" style="margin-top:6px">${esc(p.texto || '')}</p>
                  ${p.corrida_id ? `<a class="btn ghost sm" href="#/corrida/${p.corrida_id}" style="margin-top:10px">Abrir a atividade</a>` : `<a class="btn ghost sm" href="#/aluno/${p.aluno_id}" style="margin-top:10px">Abrir o aluno</a>`}</div>`,
              )
              .join('')}</div>`
          : '<div class="card cfr-bloco"><b class="cfr-n ok">Nenhum</b><p class="small">Nenhum treino feito sem ligação com a planilha, nenhuma corrida em dobro, nenhum treino de força sem finalizar, nenhuma corrida sem distância ou tempo e nenhuma ligação errada.</p></div>'
      }</div>
    <div class="section"><div class="section-h"><h2 class="h2">Relógios</h2></div>
      <div class="card cfr-bloco"><b class="cfr-n ${relOk ? 'ok' : 'ruim'}">${ult ? `Último dado ${quando(new Date(ult).toISOString())}` : 'Nenhum dado recebido'}</b>
        <p class="small">${erros ? `${erros} erro${erros === 1 ? '' : 's'} na chegada de dados da Garmin nos últimos 7 dias.` : 'Nenhum erro na chegada de dados da Garmin nos últimos 7 dias.'}${horasSem != null && horasSem >= 48 ? ' Faz mais de 2 dias que não chega nada: vale conferir a conexão.' : ''}</p></div></div>
    <button type="button" class="btn block" id="cfr-de-novo" style="margin-top:16px">Conferir de novo</button>
    <p class="tiny dim" style="margin-top:12px">Planilha cumprida: treino de corrida liberado com corrida ligada ou com corrida no mesmo dia (a marcada como "por fora" não conta). A tela confere o que está registrado; treino que o aluno fez e não registrou em lugar nenhum não tem como aparecer.</p>`;
  document.getElementById('cfr-de-novo').onclick = () => staffConferencia();
}
