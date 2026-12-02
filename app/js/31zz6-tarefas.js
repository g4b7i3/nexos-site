/* Nexos App · Tarefas da equipe: lista do que cada treinador tem para fazer (ex.: avaliações), com Para fazer,
   Realizadas e Não realizadas. Cada treinador vê as dele e as que passou para outro. Pedido do Orlando (dez/2026). */
'use strict';

const TAREFA_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="m8 9 2 2 4-4M8 15h8"/></svg>';
const TAREFA_LIXO =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
const TAREFA_ST = {
  fazer: 'Para fazer',
  feito: 'Realizadas',
  nao: 'Não realizadas',
};

async function tarefasCarregar() {
  const { data, error } = await sb
    .from('nx_tarefas')
    .select('*')
    .eq('org_id', S.org.id)
    .order('criado_em', { ascending: false })
    .limit(500);
  if (error) throw error;
  return data || [];
}
// prazo: hoje, amanhã, atrasada ou a data
function tarefaPrazoTxt(t) {
  if (!t.prazo) return '';
  const hj = hojeISO();
  if (t.status === 'fazer' && t.prazo < hj) return `<span class="tag err">atrasada · ${fmtDia(t.prazo)}</span>`;
  if (t.prazo === hj) return '<span class="tag warn">hoje</span>';
  return `<span class="tag">${fmtDia(t.prazo)}</span>`;
}

/** Hoje da equipe: as tarefas para fazer, logo abaixo da saudação */
async function tarefasHoje(box) {
  if (!box || !S.staff) return;
  const l = (await tarefasCarregar()).filter((t) => t.status === 'fazer' && t.responsavel === S.user.id);
  S.cache.tarefasFazer = l.length;
  if (!l.length || !document.body.contains(box)) return;
  const hj = hojeISO();
  l.sort((a, b) => (a.prazo || '9999').localeCompare(b.prazo || '9999'));
  const atras = l.filter((t) => t.prazo && t.prazo < hj).length;
  box.innerHTML = `<a class="card tap tar-hoje" href="#/tarefas"><span class="tar-hoje-ic">${TAREFA_IC}</span><div class="grow" style="min-width:0"><b>${l.length} ${l.length === 1 ? 'tarefa para fazer' : 'tarefas para fazer'}</b><div class="small muted ellip">${l
    .slice(0, 3)
    .map((t) => esc(t.titulo))
    .join(
      ' · ',
    )}</div>${atras ? `<span class="tag err" style="margin-top:4px">${atras} atrasada${atras > 1 ? 's' : ''}</span>` : ''}</div>${I.chev}</a>`;
}

/** tela das tarefas */
async function viewTarefas(aba) {
  if (!S.staff) return void (location.hash = '#/');
  loading();
  const [lista, equipe, alunos] = await Promise.all([
    tarefasCarregar(),
    carregarEquipe(),
    sb
      .from('nx_membros')
      .select('user_id,nome,foto_url,ativo,treinador_id,treinador_forca_id,treinador_corrida_id')
      .eq('org_id', S.org.id)
      .eq('papel', 'aluno')
      .order('nome')
      .then((r) => (r.data || []).filter((a) => a.ativo && ehMeuAluno(a))),
  ]);
  const st = { aba: TAREFA_ST[aba] ? aba : 'fazer', lista };
  const nomeAluno = (id) => {
    const a = alunos.find((x) => x.user_id === id);
    return a ? a.nome : '';
  };
  const colegas = (equipe || []).filter((p) => p.user_id !== S.user.id);
  const desenhar = () => {
    const daAba = st.lista.filter((t) => t.status === st.aba);
    if (st.aba === 'fazer') daAba.sort((a, b) => (a.prazo || '9999').localeCompare(b.prazo || '9999'));
    const n = (k) => st.lista.filter((t) => t.status === k).length;
    $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a>
      <h1 class="h1" style="margin-top:6px">Tarefas</h1>
      <p class="small muted" style="margin-top:6px">O que você tem para fazer, como as avaliações dos alunos. Só você vê as suas; a que você passar para um colega aparece para ele também.</p>
      <form class="card tar-nova" id="tar-form" autocomplete="off" style="margin-top:14px">
        <input class="input" name="titulo" maxlength="200" placeholder="Nova tarefa, ex.: avaliação da Janaina" required>
        <div class="tar-campos">
          <select class="input sm" name="aluno"><option value="">Aluno (opcional)</option>${alunos.map((a) => `<option value="${a.user_id}">${esc(a.nome)}</option>`).join('')}</select>
          <input class="input sm" type="date" name="prazo" aria-label="Prazo">
          ${colegas.length ? `<select class="input sm" name="resp"><option value="${S.user.id}">Para mim</option>${colegas.map((p) => `<option value="${p.user_id}">Para ${esc(firstName(p.nome))}</option>`).join('')}</select>` : ''}
        </div>
        <button class="btn block" type="submit">${I.plus} Adicionar</button>
      </form>
      <div class="seg tar-abas" style="margin-top:14px">${Object.entries(TAREFA_ST)
        .map(
          ([k, l]) =>
            `<button type="button" data-aba="${k}" class="${st.aba === k ? 'on' : ''}">${l}${n(k) ? ` <span class="tar-n">${n(k)}</span>` : ''}</button>`,
        )
        .join('')}</div>
      <div class="stack" style="margin-top:12px">${
        daAba
          .map((t) => {
            const quemFaz =
              t.responsavel !== S.user.id
                ? `<span class="tag">com ${esc(nomeEquipe(t.responsavel))}</span>`
                : t.criado_por !== S.user.id
                  ? `<span class="tag">de ${esc(nomeEquipe(t.criado_por))}</span>`
                  : '';
            const al = t.aluno_id && nomeAluno(t.aluno_id);
            const acoes =
              t.status === 'fazer'
                ? `<button class="tar-b ok" data-st="feito" aria-label="Realizada">${I.check}</button><button class="tar-b nao" data-st="nao" aria-label="Não realizada">×</button>`
                : `<button class="btn ghost sm" data-st="fazer">Voltar para fazer</button>`;
            return `<div class="card tar-it ${t.status}" data-id="${t.id}"><div class="grow" style="min-width:0"><b>${esc(t.titulo)}</b>
              <div class="tar-meta">${al ? `<span class="tag acc">${esc(firstName(al))}</span>` : ''}${tarefaPrazoTxt(t)}${quemFaz}${t.concluido_em && t.status !== 'fazer' ? `<span class="tiny dim">${t.status === 'feito' ? 'feita' : 'marcada'} em ${fmtDia(t.concluido_em)}</span>` : ''}</div></div>
              <div class="tar-acoes">${acoes}<button class="icon-btn sm" data-apagar aria-label="Apagar">${TAREFA_LIXO}</button></div></div>`;
          })
          .join('') ||
        `<div class="empty"><div class="h3">${st.aba === 'fazer' ? 'Nada para fazer' : st.aba === 'feito' ? 'Nenhuma realizada ainda' : 'Nenhuma não realizada'}</div><p class="small">${st.aba === 'fazer' ? 'Escreva uma tarefa acima e toque em Adicionar.' : 'As tarefas marcadas aparecem aqui.'}</p></div>`
      }</div>`;
    $app.querySelectorAll('[data-aba]').forEach(
      (b) =>
        (b.onclick = () => {
          st.aba = b.dataset.aba;
          history.replaceState(null, '', '#/tarefas/' + st.aba);
          desenhar();
        }),
    );
    $app.querySelector('#tar-form').onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      const titulo = f.titulo.value.trim();
      if (!titulo) return;
      const bt = f.querySelector('button[type=submit]');
      bt.disabled = true;
      const { data, error } = await sb
        .from('nx_tarefas')
        .insert({
          org_id: S.org.id,
          titulo,
          aluno_id: f.aluno.value || null,
          prazo: f.prazo.value || null,
          responsavel: (f.resp && f.resp.value) || S.user.id,
        })
        .select()
        .single();
      bt.disabled = false;
      if (error) return toast('Não foi possível adicionar.', true);
      st.lista.unshift(data);
      st.aba = 'fazer';
      desenhar();
      toast(
        data.responsavel === S.user.id ? 'Tarefa adicionada.' : `Tarefa passada para ${nomeEquipe(data.responsavel)}.`,
      );
    };
    $app.querySelectorAll('.tar-it').forEach((el) => {
      const t = st.lista.find((x) => x.id === el.dataset.id);
      el.querySelectorAll('[data-st]').forEach(
        (b) =>
          (b.onclick = async () => {
            const novo = b.dataset.st;
            const upd = { status: novo, concluido_em: novo === 'fazer' ? null : new Date().toISOString() };
            const { error } = await sb.from('nx_tarefas').update(upd).eq('id', t.id);
            if (error) return toast('Não foi possível salvar.', true);
            Object.assign(t, upd);
            if (novo === 'fazer') S.cache.tarefasFazer = null;
            desenhar();
            toast(
              novo === 'feito'
                ? 'Marcada como realizada.'
                : novo === 'nao'
                  ? 'Marcada como não realizada.'
                  : 'Voltou para fazer.',
            );
          }),
      );
      el.querySelector('[data-apagar]').onclick = async () => {
        if (!confirm(`Apagar a tarefa "${t.titulo}"?`)) return;
        const { error } = await sb.from('nx_tarefas').delete().eq('id', t.id);
        if (error) return toast('Não foi possível apagar.', true);
        st.lista = st.lista.filter((x) => x.id !== t.id);
        desenhar();
      };
    });
  };
  desenhar();
}
