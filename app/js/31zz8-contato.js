/* Nexos App · Contato com os alunos: há quantos dias cada treinador não fala com cada aluno dele.
   Conta como contato: mensagem do treinador na conversa (inclusive comentário de treino de força),
   comentário em treino de corrida, comentário na análise da passada e videochamada atendida.
   Parte do app do treinador; os arquivos de app/js dividem o mesmo escopo. */
'use strict';

/* contato:puro:inicio */
// dias para o aviso: a partir de CONTATO_ATENCAO fica amarelo, a partir de CONTATO_LIMITE fica vermelho
const CONTATO_ATENCAO = 5,
  CONTATO_LIMITE = 7;
const CONTATO_TIPO = {
  msg: 'mensagem',
  corrida: 'feedback de corrida',
  passada: 'feedback da passada',
  video: 'videochamada',
};
/** alunos [{id, desde (ms, entrada na assessoria)}], eventos [{aluno_id, quando (ms), tipo}]
 *  devolve um item por aluno, do que está há mais tempo sem contato para o mais recente */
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
      const u = ult[a.id];
      const base = u ? u.quando : a.desde || agora;
      const dias = Math.max(0, Math.round((dia(agora) - dia(base)) / 864e5));
      const nivel = dias >= CONTATO_LIMITE ? 'atrasado' : dias >= CONTATO_ATENCAO ? 'atencao' : 'ok';
      return { id: a.id, nunca: !u, ultimo: u ? u.quando : null, tipo: u ? u.tipo : null, dias, nivel };
    })
    .sort((a, b) => b.dias - a.dias || (a.nunca === b.nunca ? 0 : a.nunca ? -1 : 1));
}
function contatoFrase(c) {
  if (!c) return '';
  if (c.nunca) return c.dias === 0 ? 'Entrou hoje' : 'Ainda sem contato seu desde que entrou';
  return 'Último: ' + CONTATO_TIPO[c.tipo];
}
/* contato:puro:fim */

// busca os contatos do treinador logado com os alunos dele
async function contatoBuscar() {
  const eu = S.user.id,
    desde = new Date(Date.now() - 120 * 864e5).toISOString();
  const nada = () => [];
  const [{ data: memT }, msgs, corrs, pass, chams] = await Promise.all([
    sb
      .from('nx_membros')
      .select(
        'user_id,nome,email,foto_url,ativo,aprovacao,criado_em,treinador_id,treinador_forca_id,treinador_corrida_id',
      )
      .eq('org_id', S.org.id)
      .eq('papel', 'aluno'),
    sb
      .from('nx_mensagens')
      .select('aluno_id,criado_em')
      .eq('org_id', S.org.id)
      .eq('autor_id', eu)
      .gte('criado_em', desde)
      .order('criado_em', { ascending: false })
      .limit(5000)
      .then((r) => r.data || [], nada),
    sb
      .from('nx_corridas')
      .select('aluno_id,comentario_treinador_em')
      .eq('org_id', S.org.id)
      .gte('comentario_treinador_em', desde)
      .limit(5000)
      .then((r) => r.data || [], nada),
    sb
      .from('nx_passadas')
      .select('aluno_id,comentado_em')
      .eq('org_id', S.org.id)
      .eq('comentado_por', eu)
      .gte('comentado_em', desde)
      .then((r) => r.data || [], nada),
    sb
      .from('nx_chamadas')
      .select('aluno_id,treinador_id,convidado_id,atendida_em')
      .eq('org_id', S.org.id)
      .not('atendida_em', 'is', null)
      .gte('atendida_em', desde)
      .then((r) => r.data || [], nada),
  ]);
  const membros = (memT || []).filter(
    (m) =>
      m.ativo &&
      m.aprovacao !== 'pendente' &&
      m.user_id !== eu &&
      !dashTeste(m) &&
      !/teste@nexosperformanceesaude/i.test(m.email || '') &&
      ehMeuAluno(m),
  );
  const porId = Object.fromEntries(membros.map((m) => [m.user_id, m]));
  const ev = [
    ...msgs.map((x) => ({ aluno_id: x.aluno_id, quando: Date.parse(x.criado_em), tipo: 'msg' })),
    // o comentário do treino de corrida não guarda o autor: conta para quem treina a corrida do aluno
    ...corrs
      .filter((x) => ehMinhaCorrida(porId[x.aluno_id]))
      .map((x) => ({ aluno_id: x.aluno_id, quando: Date.parse(x.comentario_treinador_em), tipo: 'corrida' })),
    ...pass.map((x) => ({ aluno_id: x.aluno_id, quando: Date.parse(x.comentado_em), tipo: 'passada' })),
    ...chams
      .filter((x) => x.aluno_id && (x.treinador_id === eu || x.convidado_id === eu))
      .map((x) => ({ aluno_id: x.aluno_id, quando: Date.parse(x.atendida_em), tipo: 'video' })),
  ].filter((e) => porId[e.aluno_id]);
  const lista = contatoMontar(
    Date.now(),
    membros.map((m) => ({ id: m.user_id, desde: Date.parse(m.criado_em) || Date.now() })),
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
    ? `${atr} aluno${atr > 1 ? 's' : ''} há ${CONTATO_LIMITE} dias ou mais sem contato`
    : ate
      ? `${ate} aluno${ate > 1 ? 's' : ''} perto de ${CONTATO_LIMITE} dias sem contato`
      : 'Contato em dia com todos os seus alunos';
  return `<a class="ct-faixa ${atr ? 'atr' : ate ? 'ate' : 'ok'}" href="#/contato"><span class="ct-faixa-ic">${CONTATO_IC}</span><span class="grow"><b>Contato com os alunos</b><small>${txt}</small></span>${I.chev}</a>`;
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
    return `<div class="ct-l ${c.nivel}"><a class="ct-al" href="#/aluno/${c.id}">${avAluno(m)}<span class="grow" style="min-width:0"><b class="ellip">${esc(m.nome)}</b><small>${esc(contatoFrase(c))}${quando ? ` · ${quando}` : ''}</small></span></a>
      <span class="ct-d"><b>${c.dias}</b><small>${c.dias === 1 ? 'dia' : 'dias'}</small></span>
      <a class="btn sm ${c.nivel === 'ok' ? 'ghost' : ''}" href="#/mensagens/${c.id}">Mensagem</a></div>`;
  };
  const desenhar = () => {
    const l = st.f === 'todos' ? lista : lista.filter((c) => c.nivel !== 'ok');
    $app.innerHTML = `<a class="back" href="#/mensagens">${I.back} Mensagens</a>
      <h1 class="h1" style="margin-top:6px">Contato com os alunos</h1>
      <p class="small muted" style="margin-top:4px">Dias desde a sua última mensagem, feedback de treino ou videochamada com cada aluno. Fica amarelo com ${CONTATO_ATENCAO} dias e vermelho com ${CONTATO_LIMITE}.</p>
      <div class="ct-k"><div class="atr"><b>${n('atrasado')}</b><small>${CONTATO_LIMITE}+ dias</small></div><div class="ate"><b>${n('atencao')}</b><small>${CONTATO_ATENCAO} a ${CONTATO_LIMITE - 1} dias</small></div><div class="ok"><b>${n('ok')}</b><small>em dia</small></div></div>
      <div class="seg ct-f"><button data-f="atrasado" class="${st.f !== 'todos' ? 'on' : ''}">Precisam de contato</button><button data-f="todos" class="${st.f === 'todos' ? 'on' : ''}">Todos (${lista.length})</button></div>
      <div class="ct-lista">${l.length ? l.map(linha).join('') : `<div class="empty" style="margin-top:12px"><div class="h3">Tudo em dia</div><p class="small">Você falou com todos os seus alunos nos últimos ${CONTATO_ATENCAO} dias.</p></div>`}</div>`;
    $app.querySelectorAll('[data-f]').forEach((b) =>
      b.addEventListener('click', () => {
        st.f = b.dataset.f;
        desenhar();
      }),
    );
  };
  desenhar();
}
