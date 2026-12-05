/* Nexos App · Feedback dos treinos: há quantos dias cada treinador não responde os treinos de cada aluno dele.
   Conta como feedback o Visto ou o comentário num treino de corrida ou de força (a data fica em visto_em).
   Parte do app do treinador; os arquivos de app/js dividem o mesmo escopo. */
'use strict';

/* contato:puro:inicio */
// dias para o aviso: a partir de CONTATO_ATENCAO fica amarelo, a partir de CONTATO_LIMITE fica vermelho
const CONTATO_ATENCAO = 5,
  CONTATO_LIMITE = 7;
// a data do Visto passou a ser gravada em 05/12/2026: antes disso só os comentários de corrida têm data
const CONTATO_INICIO = Date.parse('2026-12-05T00:00:00-03:00');
const CONTATO_TIPO = { corrida: 'corrida', forca: 'força' };
/** alunos [{id, desde (ms, entrada), pend (treinos esperando resposta)}], eventos [{aluno_id, quando (ms), tipo}]
 *  dias = desde o último feedback de treino; só fica amarelo ou vermelho quem tem treino esperando */
function contatoMontar(agora, alunos, eventos) {
  const dia = (ms) => {
    const d = new Date(ms);
    d.setHours(12, 0, 0, 0);
    return d.getTime();
  };
  const ult = {};
  (eventos || []).forEach((e) => {
    if (!e || !e.aluno_id || !(e.quando > 0) || e.quando > agora + 6e4) return;
    if (!ult[e.aluno_id] || e.quando > ult[e.aluno_id].quando) ult[e.aluno_id] = e;
  });
  return (alunos || [])
    .map((a) => {
      const u = ult[a.id],
        pend = a.pend || 0;
      const base = u ? u.quando : Math.max(a.desde || agora, CONTATO_INICIO);
      const dias = Math.max(0, Math.round((dia(agora) - dia(base)) / 864e5));
      const nivel = !pend ? 'ok' : dias >= CONTATO_LIMITE ? 'atrasado' : dias >= CONTATO_ATENCAO ? 'atencao' : 'ok';
      return { id: a.id, nunca: !u, ultimo: u ? u.quando : null, tipo: u ? u.tipo : null, dias, pend, nivel };
    })
    .sort(
      (a, b) =>
        (b.nivel === 'atrasado') - (a.nivel === 'atrasado') ||
        (b.nivel === 'atencao') - (a.nivel === 'atencao') ||
        b.dias - a.dias ||
        b.pend - a.pend,
    );
}
function contatoFrase(c) {
  if (!c) return '';
  const p = c.pend ? `${c.pend} treino${c.pend > 1 ? 's' : ''} esperando` : 'Nenhum treino esperando';
  return (c.nunca ? 'Ainda sem feedback seu' : 'Último feedback: ' + CONTATO_TIPO[c.tipo]) + ' · ' + p;
}
/* contato:puro:fim */

const ehMinhaForca = (m) => !!m && (m.treinador_forca_id ? m.treinador_forca_id === S.user.id : ehMeuResponsavel(m));

// busca os feedbacks de treino do treinador logado (Visto ou comentário) e os treinos que esperam resposta
async function contatoBuscar() {
  const eu = S.user.id,
    desde = new Date(Date.now() - 120 * 864e5).toISOString(),
    janela = Date.now() - 14 * 864e5;
  const nada = () => [];
  const [{ data: memT }, corrs, sess] = await Promise.all([
    sb
      .from('nx_membros')
      .select(
        'user_id,nome,email,foto_url,ativo,aprovacao,criado_em,treinador_id,treinador_forca_id,treinador_corrida_id',
      )
      .eq('org_id', S.org.id)
      .eq('papel', 'aluno'),
    sb
      .from('nx_corridas')
      .select('aluno_id,data,visto_treinador,visto_em,visto_por,comentario_treinador_em')
      .eq('org_id', S.org.id)
      .gte('data', desde)
      .limit(5000)
      .then((r) => r.data || [], nada),
    sb
      .from('nx_sessoes')
      .select('aluno_id,iniciado_em,visto_treinador,visto_em,visto_por')
      .eq('org_id', S.org.id)
      .not('finalizado_em', 'is', null)
      .gte('iniciado_em', desde)
      .limit(5000)
      .then((r) => r.data || [], nada),
  ]);
  const membros = (memT || []).filter(
    (m) =>
      m.ativo &&
      m.aprovacao !== 'pendente' &&
      m.user_id !== eu &&
      !dashTeste(m) &&
      !/teste@nexosperformanceesaude/i.test(m.email || '') &&
      ehMeuAluno(m) &&
      (ehMinhaCorrida(m) || ehMinhaForca(m)),
  );
  const porId = Object.fromEntries(membros.map((m) => [m.user_id, m]));
  const ev = [],
    pend = {};
  corrs.forEach((x) => {
    const m = porId[x.aluno_id];
    if (!m) return;
    const ms = (v) => (v ? Date.parse(v) || 0 : 0);
    const quando = Math.max(ms(x.visto_em), ms(x.comentario_treinador_em));
    // quem deu o Visto fica gravado; nos comentários antigos, sem autor, conta para quem treina a corrida
    if (quando && (x.visto_por ? x.visto_por === eu : ehMinhaCorrida(m)))
      ev.push({ aluno_id: x.aluno_id, quando, tipo: 'corrida' });
    if (!x.visto_treinador && ehMinhaCorrida(m) && Date.parse(x.data) >= janela)
      pend[x.aluno_id] = (pend[x.aluno_id] || 0) + 1;
  });
  sess.forEach((x) => {
    const m = porId[x.aluno_id];
    if (!m) return;
    if (x.visto_em && (x.visto_por ? x.visto_por === eu : ehMinhaForca(m)))
      ev.push({ aluno_id: x.aluno_id, quando: Date.parse(x.visto_em), tipo: 'forca' });
    if (!x.visto_treinador && ehMinhaForca(m) && Date.parse(x.iniciado_em) >= janela)
      pend[x.aluno_id] = (pend[x.aluno_id] || 0) + 1;
  });
  const lista = contatoMontar(
    Date.now(),
    membros.map((m) => ({ id: m.user_id, desde: Date.parse(m.criado_em) || Date.now(), pend: pend[m.user_id] || 0 })),
    ev,
  ).map((c) => ({ ...c, m: porId[c.id] }));
  S.cache.contato = { em: Date.now(), lista };
  S.cache.contatoAtrasados = lista.filter((c) => c.nivel === 'atrasado').length;
  return lista;
}
// para a Hoje e a lista de Mensagens: usa o que foi buscado há menos de 2 minutos
async function contatoLista() {
  const c = S.cache.contato;
  if (c && Date.now() - c.em < 120000) return c.lista;
  return contatoBuscar().catch(() => []);
}

const CONTATO_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M12 8v4l2.5 1.5"/></svg>';

// faixa no alto da lista de Mensagens
function contatoFaixaHTML(lista) {
  const atr = lista.filter((c) => c.nivel === 'atrasado').length,
    ate = lista.filter((c) => c.nivel === 'atencao').length;
  const txt = atr
    ? `${atr} aluno${atr > 1 ? 's' : ''} há ${CONTATO_LIMITE} dias ou mais sem feedback de treino`
    : ate
      ? `${ate} aluno${ate > 1 ? 's' : ''} perto de ${CONTATO_LIMITE} dias sem feedback`
      : 'Feedback dos treinos em dia';
  return `<a class="ct-faixa ${atr ? 'atr' : ate ? 'ate' : 'ok'}" href="#/contato"><span class="ct-faixa-ic">${CONTATO_IC}</span><span class="grow"><b>Feedback dos treinos</b><small>${txt}</small></span>${I.chev}</a>`;
}

async function staffContato() {
  loading();
  const lista = await contatoBuscar();
  dockStaff();
  const st = S.cache.contatoSt || (S.cache.contatoSt = { f: 'atrasado' });
  const n = (nv) => lista.filter((c) => c.nivel === nv).length;
  const linha = (c) => {
    const m = c.m;
    const quando = c.ultimo ? new Date(c.ultimo).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '';
    return `<div class="ct-l ${c.nivel}"><a class="ct-al" href="#/aluno/${c.id}">${avAluno(m)}<span class="grow" style="min-width:0"><b class="ellip">${esc(m.nome)}</b><small>${esc(contatoFrase(c)).replace(' · ', quando ? `, ${quando}<br>` : '<br>')}</small></span></a>
      <span class="ct-d"><b>${c.dias}</b><small>${c.dias === 1 ? 'dia' : 'dias'}</small></span>
      <a class="btn sm ${c.nivel === 'ok' ? 'ghost' : ''}" href="#/aluno/${c.id}/historico">Ver treinos</a></div>`;
  };
  const desenhar = () => {
    const l = st.f === 'todos' ? lista : lista.filter((c) => c.nivel !== 'ok');
    $app.innerHTML = `<a class="back" href="#/mensagens">${I.back} Mensagens</a>
      <h1 class="h1" style="margin-top:6px">Feedback dos treinos</h1>
      <p class="small muted" style="margin-top:4px">Dias desde o seu último Visto ou comentário num treino de cada aluno. Só fica amarelo (${CONTATO_ATENCAO} dias) ou vermelho (${CONTATO_LIMITE} dias) quem tem treino esperando a sua resposta.</p>
      <div class="ct-k"><div class="atr"><b>${n('atrasado')}</b><small>${CONTATO_LIMITE}+ dias</small></div><div class="ate"><b>${n('atencao')}</b><small>${CONTATO_ATENCAO} a ${CONTATO_LIMITE - 1} dias</small></div><div class="ok"><b>${n('ok')}</b><small>em dia</small></div></div>
      <div class="seg ct-f"><button data-f="atrasado" class="${st.f !== 'todos' ? 'on' : ''}">Precisam de feedback</button><button data-f="todos" class="${st.f === 'todos' ? 'on' : ''}">Todos (${lista.length})</button></div>
      <div class="ct-lista">${l.length ? l.map(linha).join('') : `<div class="empty" style="margin-top:12px"><div class="h3">Tudo em dia</div><p class="small">Nenhum aluno com treino esperando há ${CONTATO_ATENCAO} dias ou mais.</p></div>`}</div>`;
    $app.querySelectorAll('[data-f]').forEach((b) =>
      b.addEventListener('click', () => {
        st.f = b.dataset.f;
        desenhar();
      }),
    );
  };
  desenhar();
}
