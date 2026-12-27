/* Nexos App · Agentes (só equipe): relatórios que os agentes da Nexos preparam lendo os dados do app.
   Parte 31zz29: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo.
   Os agentes rodam fora do app, em horários marcados, e gravam em nx_agente_relatos e nx_agente_itens (função
   privado.nx_agente_relatar). Eles só leem e escrevem o relatório: não mandam mensagem, não mexem em planilha e o aluno
   não vê nada daqui. Cada item pode trazer um rascunho; "Usar na conversa" abre a conversa com o aluno com o texto no
   campo, para o treinador editar e enviar. */
'use strict';

const AGT_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4M9 13h.01M15 13h.01M9.500 16h5M3 13v2M21 13v2"/></svg>';
const AGT_NOMES = {
  treinos: ['Leitor de treinos', 'Lê os treinos da véspera e prepara o feedback de cada aluno'],
  semana: ['Revisor da semana', 'Compara a semana feita com a planilha da semana seguinte e aponta o que ajustar'],
  faltas: ['Faltas e sumidos', 'Quem faltou ao treino e quem está sem abrir o app'],
  chat: ['Leitor do Dossiê do chat', 'Perguntas que o chat não soube, com a resposta sugerida'],
  financeiro: ['Financeiro', 'Vencimentos da semana e pagamentos em atraso'],
  relatorio: ['Dados do relatório', 'O que falta nos dados de cada aluno para o relatório do mês sair completo'],
};
const agtNome = (k) => (AGT_NOMES[k] || [k])[0];
const AGT = { fil: 'todos', pend: true };

async function staffAgentes() {
  if (!S.staff) return void (location.hash = '#/');
  loading();
  const back = `<a class="back" href="#/mais">${I.back} Mais</a>`;
  const desde = new Date(Date.now() - 30 * 864e5).toISOString();
  const rr = await sb
    .from('nx_agente_relatos')
    .select('id,agente,titulo,resumo,criado_em')
    .eq('org_id', S.org.id)
    .gte('criado_em', desde)
    .order('criado_em', { ascending: false })
    .limit(150);
  if (rr.error) {
    console.error(rr.error);
    $app.innerHTML = `${back}<section class="card" style="margin-top:12px"><b>Não foi possível abrir os relatórios.</b><p class="small muted" style="margin-top:6px">Verifique a internet e tente de novo.</p></section>`;
    return;
  }
  const rel = rr.data || [];
  const [ri, rm] = await Promise.all([
    rel.length
      ? sb
          .from('nx_agente_itens')
          .select('id,relato_id,aluno_id,titulo,texto,rascunho,rota,estado')
          .in(
            'relato_id',
            rel.map((r) => r.id),
          )
          .order('id')
          .limit(2000)
      : Promise.resolve({ data: [] }),
    sb.from('nx_membros').select('user_id,nome,apelido').eq('org_id', S.org.id),
  ]);
  const itens = ri.data || [],
    nomes = {};
  (rm.data || []).forEach((m) => (nomes[m.user_id] = m.apelido || m.nome || 'Aluno'));
  const resolver = async (it, estado) => {
    const antes = it.estado;
    it.estado = estado;
    const { error } = await sb
      .from('nx_agente_itens')
      .update({ estado, resolvido_por: S.user.id, resolvido_em: new Date().toISOString() })
      .eq('id', it.id);
    if (error) {
      it.estado = antes;
      toast('Não foi possível gravar. Tente de novo.', true);
      return false;
    }
    return true;
  };
  const desenhar = () => {
    const usados = [...new Set(rel.map((r) => r.agente))];
    const chips = [['todos', 'Todos']].concat(
      Object.keys(AGT_NOMES)
        .concat(usados.filter((k) => !AGT_NOMES[k]))
        .map((k) => [k, agtNome(k)]),
    );
    const pendentes = itens.filter((i) => i.estado === 'novo').length;
    const lista = rel.filter((r) => AGT.fil === 'todos' || r.agente === AGT.fil);
    const cartoes = lista
      .map((r) => {
        const meus = itens.filter((i) => i.relato_id === r.id),
          vis = meus.filter((i) => !AGT.pend || i.estado === 'novo'),
          dt = new Date(r.criado_em);
        if (AGT.pend && meus.length && !vis.length) return '';
        return `<section class="card agt-rel"><div class="row between" style="gap:8px"><span class="tag acc">${esc(agtNome(r.agente))}</span><span class="small muted">${dt.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}, ${dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span></div>
          <b class="agt-t">${esc(r.titulo)}</b>${r.resumo ? `<p class="agt-res">${esc(r.resumo)}</p>` : ''}
          ${vis
            .map(
              (i) => `<div class="agt-it${i.estado === 'novo' ? '' : ' feito'}" data-it="${i.id}">
            <div class="agt-it-t">${i.aluno_id ? `<a href="#/aluno/${i.aluno_id}">${esc(nomes[i.aluno_id] || 'Aluno')}</a> · ` : ''}${esc(i.titulo)}${i.estado === 'novo' ? '' : ` <span class="tag">${i.estado === 'usado' ? 'usado' : 'dispensado'}</span>`}</div>
            ${i.texto ? `<p class="agt-tx">${esc(i.texto)}</p>` : ''}
            ${i.rascunho ? `<div class="agt-rasc"><small>Rascunho, para você editar</small><p>${esc(i.rascunho)}</p></div>` : ''}
            <div class="agt-bts">${i.aluno_id && i.rascunho ? '<button type="button" class="btn sm" data-a="usar">Usar na conversa</button>' : ''}${i.rascunho ? '<button type="button" class="btn ghost sm" data-a="copiar">Copiar</button>' : ''}${i.rota ? '<button type="button" class="btn ghost sm" data-a="abrir">Abrir</button>' : ''}${i.estado === 'novo' ? '<button type="button" class="btn ghost sm" data-a="dispensar">Dispensar</button>' : ''}</div></div>`,
            )
            .join('')}</section>`;
      })
      .join('');
    $app.innerHTML = `${back}<p class="eyebrow">Equipe</p><h1 class="h1">Agentes</h1>
      <p class="small muted" style="margin-top:6px">O que os agentes prepararam lendo os dados do app. Eles só leem e escrevem aqui: nada é enviado ao aluno nem alterado sem a sua ordem.</p>
      <div class="chd-nums"><div><b>${pendentes}</b><span>${pendentes === 1 ? 'item esperando você' : 'itens esperando você'}</span></div><div><b>${rel.filter((r) => new Date(r.criado_em) >= Date.now() - 7 * 864e5).length}</b><span>relatórios em 7 dias</span></div></div>
      <div class="chd-chips" role="group" aria-label="Filtrar por agente">${chips.map(([k, n]) => `<button type="button" data-f="${esc(k)}" aria-pressed="${AGT.fil === k}">${esc(n)}</button>`).join('')}</div>
      <label class="agt-pend"><input type="checkbox" id="agt-pend"${AGT.pend ? ' checked' : ''}> Mostrar só o que ainda espera você</label>
      <div class="stack" style="margin-top:12px">${
        cartoes ||
        `<div class="empty"><p class="small">${rel.length ? 'Nada esperando você aqui.' : 'Ainda não há relatórios. Cada agente escreve aqui no horário dele.'}</p></div>`
      }</div>
      <details class="agt-quem"><summary>O que cada agente faz</summary>${Object.values(AGT_NOMES)
        .map(([n, d]) => `<p><b>${n}</b><br><span class="small muted">${d}</span></p>`)
        .join('')}</details>`;
    $app.querySelector('.chd-chips').onclick = (e) => {
      const b = e.target.closest('[data-f]');
      if (!b) return;
      AGT.fil = b.dataset.f;
      desenhar();
    };
    $app.querySelector('#agt-pend').onchange = (e) => {
      AGT.pend = e.target.checked;
      desenhar();
    };
  };
  desenhar();
  // um ouvinte só, que vale para todas as vezes que a lista é redesenhada
  $app.onclick = async (e) => {
    const b = e.target.closest('.agt-bts [data-a]');
    if (!b) return;
    const it = itens.find((i) => String(i.id) === b.closest('[data-it]').dataset.it);
    if (!it) return;
    const a = b.dataset.a;
    if (a === 'copiar') {
      try {
        await navigator.clipboard.writeText(it.rascunho);
        toast('Rascunho copiado.');
      } catch {
        toast('Não consegui copiar. Selecione o texto e copie.', true);
      }
      return;
    }
    if (a === 'abrir') return void (location.hash = it.rota);
    if (a === 'dispensar') {
      if (await resolver(it, 'dispensado')) desenhar();
      return;
    }
    if (a === 'usar') {
      b.disabled = true;
      await resolver(it, 'usado');
      $app.onclick = null;
      abrirConversaCom(it.aluno_id, it.rascunho);
    }
  };
}
// número de itens esperando, para o item do Mais
async function agentesContar() {
  const el = document.getElementById('agt-novos');
  if (!el || !S.staff) return;
  const { count } = await sb
    .from('nx_agente_itens')
    .select('id', { count: 'exact', head: true })
    .eq('org_id', S.org.id)
    .eq('estado', 'novo');
  if (count && document.body.contains(el)) el.innerHTML = `<span class="tag acc">${count}</span>`;
}
