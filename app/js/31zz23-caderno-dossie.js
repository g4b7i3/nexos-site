/* Nexos App · Dossiê do caderno: a equipe acompanha o que os alunos registram no caderno do atleta.
   Parte 31zz23: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo.
   A equipe lê os hábitos (com as marcações) e só as anotações do diário que o aluno abriu. Das tarefas, do foco e
   das anotações fechadas chegam apenas números, pela função nx_cad_dossie. Cada treinador vê os alunos dele. */
'use strict';

const CADD = { per: 7, fil: 'todos', busca: '', d: null };
// lê uma tabela inteira em páginas de 1000 linhas (o banco corta em 1000 por pedido)
async function cadTudo(montar) {
  const tudo = [];
  for (let i = 0; i < 20; i++) {
    const { data, error } = await montar().range(i * 1000, i * 1000 + 999);
    if (error) throw error;
    tudo.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return tudo;
}
async function cadDossieCarregar() {
  const hj = hojeISO(),
    org = S.org.id;
  const [al, habs, marcas, diario, n7, n30] = await Promise.all([
    sb
      .from('nx_membros')
      .select('user_id,nome,foto_url,ativo,treinador_id,treinador_forca_id,treinador_corrida_id')
      .eq('org_id', org)
      .eq('papel', 'aluno')
      .order('nome'),
    cadTudo(() => sb.from('nx_cad_habitos').select('*').eq('org_id', org).order('criado_em')),
    cadTudo(() =>
      sb
        .from('nx_cad_marcas')
        .select('habito_id,dia,valor')
        .eq('org_id', org)
        .gte('dia', cadSoma(hj, -45))
        .order('dia', { ascending: false }),
    ),
    sb
      .from('nx_cad_diario')
      .select('id,user_id,dia,hora,titulo,texto,treino,lida_em,criado_em')
      .eq('org_id', org)
      .eq('visivel', 'treinador')
      .order('dia', { ascending: false })
      .order('hora', { ascending: false })
      .limit(1000),
    sb.rpc('nx_cad_dossie', { p_org: org, p_de: cadSoma(hj, -6) }),
    sb.rpc('nx_cad_dossie', { p_org: org, p_de: cadSoma(hj, -29) }),
  ]);
  const er = [al, diario, n7, n30].find((x) => x.error);
  if (er) throw er.error;
  const mar = {};
  marcas.forEach((m) => ((mar[m.habito_id] = mar[m.habito_id] || {})[m.dia] = +m.valor));
  const porAluno = (l) => Object.fromEntries((l || []).map((x) => [x.aluno_id, x]));
  CADD.d = {
    alunos: (al.data || []).filter((a) => a.ativo && ehMeuAluno(a)),
    habs,
    mar,
    diario: diario.data || [],
    num: { 7: porAluno(n7.data), 30: porAluno(n30.data) },
  };
}
const cadDoAluno = (id) => {
  const d = CADD.d;
  return {
    hab: d.habs.filter((h) => h.user_id === id),
    di: d.diario.filter((x) => x.user_id === id),
    n: d.num[CADD.per][id] || {},
    n7: d.num[7][id] || {},
  };
};
// sinais que pedem atenção ('a'), bons ('b') ou neutros ('c'), no máximo três por aluno
function cadSinais(id) {
  const hj = hojeISO(),
    x = cadDoAluno(id),
    s = [];
  if (!x.n7.ultimo) return [['c', 'ainda não usou o caderno']];
  const parado = Math.round((cadData(hj) - cadData(x.n7.ultimo)) / 864e5);
  if (parado >= 5) s.push(['a', `sem usar há ${parado} dias`]);
  x.hab.forEach((h) => {
    const t = cadTaxa(h, CADD.d.mar, hj, 7),
      q = cadSeq(h, CADD.d.mar, hj);
    if (t != null && t < 50) s.push(['a', `${h.nome}: ${t}% na semana`]);
    else if (q >= 5) s.push(['b', `${h.nome}: ${q} dias seguidos`]);
  });
  const tr = (x.n7.tar_cat || {}).treino;
  if (tr && tr[1] < tr[0]) s.push(['a', cadPl(tr[0] - tr[1], 'tarefa de treino aberta', 'tarefas de treino abertas')]);
  return s.sort((a, b) => a[0].localeCompare(b[0])).slice(0, 3);
}
const cadSinaisHTML = (l) =>
  l.map(([c, t]) => `<span class="tag ${c === 'a' ? 'warn' : c === 'b' ? 'ok' : ''} cd-si">${esc(t)}</span>`).join('');
const cadNovasDe = (id) => CADD.d.diario.filter((x) => x.user_id === id && !x.lida_em).length;

async function staffCaderno(alunoId, aba) {
  if (!S.staff) return void (location.hash = '#/');
  loading();
  try {
    await cadDossieCarregar();
  } catch (e) {
    console.error(e);
    $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a><section class="card" style="margin-top:12px"><b>Não foi possível abrir o dossiê.</b><p class="small muted" style="margin-top:6px">Verifique a internet e tente de novo.</p><button class="btn" style="margin-top:12px" onclick="location.reload()">Tentar de novo</button></section>`;
    return;
  }
  const a = alunoId && CADD.d.alunos.find((x) => x.user_id === alunoId);
  if (alunoId && !a) return void (location.hash = '#/caderno');
  if (a) cadDossieAluno(a, ['resumo', 'diario', 'habitos', 'tarefas'].includes(aba) ? aba : 'resumo');
  else cadDossieLista();
}
function cadDossieLista() {
  const hj = hojeISO(),
    d = CADD.d;
  const desenhar = () => {
    const usa = (a) => !!(d.num[7][a.user_id] || {}).ultimo,
      atencao = (a) => cadSinais(a.user_id).some((x) => x[0] === 'a');
    const l = d.alunos.filter(
      (a) =>
        (CADD.fil === 'todos' ||
          (CADD.fil === 'novas' ? cadNovasDe(a.user_id) : CADD.fil === 'atencao' ? atencao(a) : !usa(a))) &&
        (a.nome || '').toLowerCase().includes(CADD.busca.toLowerCase()),
    );
    // primeiro quem tem anotação nova, depois quem usou por último
    l.sort(
      (x, y) =>
        cadNovasDe(y.user_id) - cadNovasDe(x.user_id) ||
        ((d.num[7][y.user_id] || {}).ultimo || '').localeCompare((d.num[7][x.user_id] || {}).ultimo || '') ||
        (x.nome || '').localeCompare(y.nome || ''),
    );
    const tn = d.alunos.reduce((s, a) => s + cadNovasDe(a.user_id), 0),
      semana = d.alunos.filter((a) => ((d.num[7][a.user_id] || {}).ultimo || '') >= cadSoma(hj, -6)).length;
    document.getElementById('cdd-corpo').innerHTML =
      `<div class="cd-kp"><div><b>${tn}</b><span>${tn === 1 ? 'anotação nova' : 'anotações novas'}</span></div><div><b>${semana} de ${d.alunos.length}</b><span>usaram na semana</span></div><div><b>${d.alunos.filter(atencao).length}</b><span>pedem atenção</span></div></div>
      <div class="cd-tags" style="margin-top:12px">${[
        ['todos', 'Todos'],
        ['novas', 'Com anotação nova'],
        ['atencao', 'Pedem atenção'],
        ['nunca', 'Não usam'],
      ]
        .map(
          ([k, n]) =>
            `<button type="button" class="cd-chip" data-fil="${k}" aria-pressed="${CADD.fil === k}">${n}</button>`,
        )
        .join('')}</div>
      <div style="margin-top:8px">${
        l
          .map((a) => {
            const n = d.num[7][a.user_id] || {},
              th = cadTaxaMedia(cadDoAluno(a.user_id).hab, d.mar, hj, 7),
              nv = cadNovasDe(a.user_id);
            return `<a class="cdd-al" href="#/caderno/${a.user_id}">${fotoHTML(a, 'md')}<span class="cdd-ac"><b>${esc(a.nome || '')}</b><span class="small muted">${n.ultimo ? 'último registro ' + cadRot(n.ultimo) : 'sem registro'}${th != null ? ' · hábitos ' + th + '%' : ''}</span><span>${cadSinaisHTML(cadSinais(a.user_id))}</span></span>${nv ? `<span class="cdd-nv" aria-label="${cadPl(nv, 'anotação nova', 'anotações novas')}">${nv}</span>` : '<span></span>'}</a>`;
          })
          .join('') || '<p class="small muted" style="margin-top:8px">Nenhum aluno neste filtro.</p>'
      }</div>`;
  };
  $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a>
    <h1 class="h1" style="margin-top:6px">Dossiê do caderno</h1>
    <p class="small muted" style="margin-top:6px">O que os alunos registram no caderno do atleta: hábitos, tarefas, foco e as anotações do diário que eles abriram para você. Anotação fechada e texto de tarefa ficam só com o aluno.</p>
    <section class="card cd" style="margin-top:14px"><input class="input" id="cdd-bus" type="search" placeholder="Procurar aluno" aria-label="Procurar aluno" value="${esc(CADD.busca)}" style="margin-bottom:12px"><div id="cdd-corpo"></div></section>`;
  desenhar();
  document.getElementById('cdd-bus').oninput = (e) => {
    CADD.busca = e.target.value;
    desenhar();
  };
  document.getElementById('cdd-corpo').onclick = (e) => {
    const b = e.target.closest('[data-fil]');
    if (!b) return;
    CADD.fil = b.dataset.fil;
    desenhar();
  };
}
function cadDossieAluno(a, aba) {
  const hj = hojeISO(),
    id = a.user_id,
    mar = CADD.d.mar;
  const desenhar = () => {
    const x = cadDoAluno(id),
      dd = CADD.per,
      n = x.n,
      nv = cadNovasDe(id);
    const th = cadTaxaMedia(x.hab, mar, hj, dd);
    let corpo = '';
    if (!x.n7.ultimo && !x.hab.length && !x.di.length)
      corpo =
        '<p style="margin:0">Este aluno ainda não registrou nada no caderno. Quando ele começar, os dados aparecem aqui.</p>';
    else if (aba === 'resumo') {
      const escr = x.di.filter((y) => y.dia >= cadSoma(hj, 1 - dd)).length,
        sg = cadSinais(id),
        comT = x.hab.map((h) => [h, cadTaxa(h, mar, hj, dd)]).filter((y) => y[1] != null);
      corpo = `<div class="cd-kp"><div><b>${th == null ? '–' : th + '%'}</b><span>hábitos cumpridos</span></div><div><b>${n.tar_total ? Math.round((n.tar_feitas / n.tar_total) * 100) + '%' : '–'}</b><span>tarefas feitas</span></div><div><b>${escr}</b><span>${escr === 1 ? 'anotação aberta' : 'anotações abertas'}</span></div></div>
        <p class="cd-sec">Sinais</p>${cadSinaisHTML(sg) || '<span class="small muted">Nada fora do esperado.</span>'}
        <p class="cd-sec">Hábitos</p>${comT.map(([h, t]) => `<div class="cd-bar"><span>${esc(h.nome)}</span><div class="cd-prog"><i style="width:${t}%;background:${h.cor}"></i></div><b>${t}%</b></div>`).join('') || '<span class="small muted">Nenhum hábito valendo neste período.</span>'}
        <p class="cd-sec">Foco</p><span>${n.foco_blocos ? `${cadPl(n.foco_blocos, 'bloco', 'blocos')}, ${n.foco_min} min no total.` : 'Nenhum bloco de foco neste período.'}</span>
        ${nv ? `<div class="cd-aviso"><span><b>${nv}</b> ${nv === 1 ? 'anotação nova' : 'anotações novas'} para ler.</span><button type="button" class="cd-bt" data-aba="diario">Ler</button></div>` : ''}`;
    } else if (aba === 'diario') {
      corpo = `<p class="small muted" style="margin:0">Só aparecem aqui as anotações que o aluno abriu para o treinador.${n.diario_fechadas ? ` No período ele tem mais ${cadPl(n.diario_fechadas, 'anotação fechada, que fica', 'anotações fechadas, que ficam')} só com ele.` : ''}</p>
        ${
          x.di
            .map((y) => {
              const dt = cadData(y.dia);
              return `<div class="cdd-an"><div class="cd-rw"><span><b class="cdd-dn">${dt.getDate()}</b> <span class="small muted">${CAD_DS[cadDow(y.dia)]} · ${CAD_MES[dt.getMonth()]}${y.hora ? ' · ' + y.hora : ''}${y.treino ? ' · ' + esc(y.treino) : ''}</span></span>${y.lida_em ? '<span class="small muted">lida</span>' : '<span class="tag acc">nova</span>'}</div>${y.titulo ? `<b class="cdd-ti">${esc(y.titulo)}</b>` : ''}<p>${esc(y.texto)}</p><div class="cd-rw" style="justify-content:flex-start">${y.lida_em ? '' : `<button type="button" class="cd-bt s" data-lida="${y.id}">Marcar como lida</button>`}<a class="cd-bt" href="#/aluno/${id}/conversa" data-resp="${y.id}">Responder na conversa</a></div></div>`;
            })
            .join('') || '<p style="margin:10px 0 0">Nenhuma anotação aberta até agora.</p>'
        }`;
    } else if (aba === 'habitos') {
      corpo =
        x.hab
          .map((h) => {
            const q = cadSeq(h, mar, hj),
              t = cadTaxa(h, mar, hj, dd);
            return `<div class="cdd-an"><div class="cd-rw"><b>${esc(h.nome)}</b><span class="cd-fg">${CAD_FOGO}${cadPl(q, 'dia', 'dias')}</span></div><span class="small muted">${h.tipo === 'qtd' ? 'meta ' + cadNum(+h.meta) + ' ' + esc(h.unidade) : 'sim ou não'} · ${
              h.dias === '1111111'
                ? 'todos os dias'
                : [...h.dias]
                    .map((v, i) => (v === '1' ? CAD_DS[i] : ''))
                    .filter(Boolean)
                    .join(', ')
            }</span>
            <div class="cd-sem">${[-6, -5, -4, -3, -2, -1, 0]
              .map((k) => {
                const dia = cadSoma(hj, k),
                  on = cadFeito(h, mar, dia);
                return `<button type="button" disabled class="${on ? 'on' : ''}${cadDevido(h, dia) ? '' : ' nd'}" style="${on ? 'background:' + h.cor : ''}">${CAD_DS[cadDow(dia)]}</button>`;
              })
              .join('')}</div>
            <div class="cd-bar"><span>últimos ${dd} dias</span><div class="cd-prog"><i style="width:${t || 0}%;background:${h.cor}"></i></div><b>${t == null ? '–' : t + '%'}</b></div></div>`;
          })
          .join('') || '<p style="margin:0">Nenhum hábito criado.</p>';
    } else {
      corpo = `<p class="small muted" style="margin:0">Aparecem só os números. O texto de cada tarefa fica com o aluno.</p>
        <div class="cd-kp" style="margin-top:10px"><div><b>${n.tar_total || 0}</b><span>criadas</span></div><div><b>${n.tar_feitas || 0}</b><span>feitas</span></div><div><b>${n.foco_min || 0} min</b><span>em foco</span></div></div>
        <p class="cd-sec">Por categoria</p>${
          Object.entries(n.tar_cat || {})
            .filter(([k]) => CAD_CATS[k])
            .map(
              ([k, [t, f]]) =>
                `<div class="cd-bar"><span>${CAD_CATS[k][0]}</span><div class="cd-prog"><i style="width:${(f / t) * 100}%;background:${CAD_CATS[k][1]}"></i></div><b>${f}/${t}</b></div>`,
            )
            .join('') || '<span class="small muted">Nenhuma tarefa criada neste período.</span>'
        }`;
    }
    document.getElementById('cdd-corpo').innerHTML = `<div class="cd-seg cdd-abas" role="tablist">${[
      ['resumo', 'Resumo'],
      ['diario', 'Diário'],
      ['habitos', 'Hábitos'],
      ['tarefas', 'Tarefas'],
    ]
      .map(
        ([k, nm]) =>
          `<button type="button" role="tab" data-aba="${k}" aria-pressed="${aba === k}">${nm}${k === 'diario' && nv ? ' · ' + nv : ''}</button>`,
      )
      .join('')}</div><div style="margin-top:14px">${corpo}</div>`;
    document.querySelectorAll('[data-per]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.per === CADD.per));
  };
  const ult = (CADD.d.num[7][id] || {}).ultimo;
  $app.innerHTML = `<a class="back" href="#/caderno">${I.back} Dossiê do caderno</a>
    <div class="cd"><div class="cd-rw" style="margin-top:10px;justify-content:flex-start">${fotoHTML(a, 'md')}<div style="min-width:0"><h1 class="h2" style="overflow-wrap:anywhere">${esc(a.nome || '')}</h1><span class="small muted">${ult ? 'último registro ' + cadRot(ult) : 'ainda não usou o caderno'}</span></div></div>
    <div class="cd-seg" role="group" aria-label="Período"><button type="button" data-per="7">Últimos 7 dias</button><button type="button" data-per="30">Últimos 30 dias</button></div>
    <section class="card" id="cdd-corpo"></section>
    <a class="small" href="#/aluno/${id}" style="display:inline-block;margin-top:12px">Abrir a ficha do aluno</a></div>`;
  desenhar();
  const marcar = async (nid) => {
    const y = CADD.d.diario.find((z) => z.id === nid);
    if (!y || y.lida_em) return;
    y.lida_em = new Date().toISOString();
    const { error } = await sb.rpc('nx_cad_marcar_lida', { p_id: nid });
    if (error) {
      console.error(error);
      y.lida_em = null;
      toast('Não foi possível marcar como lida. Tente de novo.', true);
    }
  };
  $app.querySelector('.cd').onclick = (e) => {
    const b = e.target.closest('[data-aba],[data-per],[data-lida],[data-resp]');
    if (!b) return;
    if (b.dataset.resp) return void marcar(b.dataset.resp);
    if (b.dataset.aba) {
      aba = b.dataset.aba;
      try {
        history.replaceState(history.state, '', `#/caderno/${id}/${aba}`);
      } catch {}
    } else if (b.dataset.per) CADD.per = +b.dataset.per;
    else return void marcar(b.dataset.lida).then(desenhar);
    desenhar();
  };
}
// número de anotações novas dos meus alunos, ao lado do item no Mais
async function cadNovasMais() {
  const el = document.getElementById('cad-novas');
  if (!el || !S.staff) return;
  const [n, al] = await Promise.all([
    sb.from('nx_cad_diario').select('user_id').eq('org_id', S.org.id).eq('visivel', 'treinador').is('lida_em', null),
    sb
      .from('nx_membros')
      .select('user_id,ativo,treinador_id,treinador_forca_id,treinador_corrida_id')
      .eq('org_id', S.org.id)
      .eq('papel', 'aluno'),
  ]);
  if (n.error || al.error || !n.data.length) return;
  const meus = new Set(al.data.filter((a) => a.ativo && ehMeuAluno(a)).map((a) => a.user_id));
  const q = n.data.filter((x) => meus.has(x.user_id)).length;
  const alvo = document.getElementById('cad-novas');
  if (q && alvo) alvo.innerHTML = `<span class="tag acc">${q}</span>`;
}
