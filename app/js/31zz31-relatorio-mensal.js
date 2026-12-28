/* Nexos App · Relatório mensal: no fim de cada mês o aluno escolhe como quer receber a análise do treinador.
   - videochamada: marca sozinho um horário na agenda aberta do treinador (vê os horários vagos e os já marcados);
   - áudio e PDF: o treinador grava a análise no Resumo do mês e envia; o relatório abre no app e baixa em PDF.
   O aviso aparece na Hoje por 5 dias (em dezembro de 2026 a partir do dia 27; depois, a partir do dia 30 ou do
   último dia do mês). A escolha fica em nx_relmes; a videochamada entra em nx_agenda (lembretes pela nx-agenda).
   Equipe: Mais › Relatórios do mês (quem escolheu o quê, horários abertos para videochamada).
   Parte do app; os arquivos de app/js dividem o mesmo escopo. */
'use strict';

/* relmes:puro:inicio */
const RELMES_DIAS = 5;
const RELMES_MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const relmesPad = (n) => String(n).padStart(2, '0');
const relmesIso = (d) => `${d.getFullYear()}-${relmesPad(d.getMonth() + 1)}-${relmesPad(d.getDate())}`;
/** dia em que o aviso do mês começa: 27 em dezembro de 2026 (o primeiro), depois dia 30 ou o último dia do mês */
function relmesComeco(ano, mes0) {
  const ultimo = new Date(ano, mes0 + 1, 0).getDate();
  const diaIni = ano === 2026 && mes0 === 11 ? 27 : Math.min(30, ultimo);
  return new Date(ano, mes0, diaIni, 0, 0, 0, 0);
}
/** ciclo em vigor: o do último aviso que já começou. Devolve { mes: 'AAAA-MM-01', nome, ini, fim, aberto }.
 *  aberto = hoje está dentro dos 5 dias do aviso. Antes de 27/12/2026 não há ciclo. */
function relmesCiclo(agora) {
  const d = new Date(agora);
  for (let k = 0; k < 3; k++) {
    const ano = d.getFullYear(),
      mes0 = d.getMonth() - k;
    const base = new Date(ano, mes0, 1);
    const ini = relmesComeco(base.getFullYear(), base.getMonth());
    if (ini.getTime() > d.getTime()) continue;
    if (base.getFullYear() < 2026 || (base.getFullYear() === 2026 && base.getMonth() < 11)) return null;
    const fim = new Date(ini);
    fim.setDate(fim.getDate() + RELMES_DIAS);
    return {
      mes: `${base.getFullYear()}-${relmesPad(base.getMonth() + 1)}-01`,
      nome: RELMES_MESES[base.getMonth()],
      ini: relmesIso(ini),
      fim: relmesIso(new Date(fim.getTime() - 864e5)),
      aberto: d.getTime() < fim.getTime(),
    };
  }
  return null;
}
/** junta os horários por dia: [{ dia: 'AAAA-MM-DD', itens: [...] }] na ordem */
function relmesPorDia(horarios) {
  const dias = [];
  (horarios || []).forEach((h) => {
    const k = relmesIso(new Date(h.inicio));
    let g = dias[dias.length - 1];
    if (!g || g.dia !== k) dias.push((g = { dia: k, itens: [] }));
    g.itens.push(h);
  });
  return dias;
}
// o acompanhamento (abriu, ouviu, baixou o PDF) começou a ser registrado nesta hora: relatório enviado antes disso e
// sem registro não entra como "não abriu"
const RELMES_ACOMP_DESDE = Date.parse('2026-12-28T18:00:00Z');
/** situação de um relatório enviado, para a equipe. res = linha de nx_resumos.
 *  Devolve { est, tag, cls, abriu, audio } — est: 'antigo' | 'fechado' | 'aberto' | 'parte' | 'ouvido' */
function relmesAcomp(res) {
  if (!res || !res.enviado_em) return null;
  const temAudio = !!res.audio_path,
    pct = Math.max(0, Math.min(100, +res.audio_pct || 0));
  if (!res.aberto_em) {
    if (Date.parse(res.enviado_em) < RELMES_ACOMP_DESDE)
      return { est: 'antigo', tag: 'Enviado', cls: 'ok', abriu: false, audio: null, pct: 0 };
    return { est: 'fechado', tag: 'Não abriu', cls: 'warn', abriu: false, audio: temAudio ? 'nao' : null, pct: 0 };
  }
  if (!temAudio) return { est: 'aberto', tag: 'Abriu', cls: 'ok', abriu: true, audio: null, pct: 0 };
  if (res.audio_fim_em || pct >= 90)
    return { est: 'ouvido', tag: 'Abriu e ouviu', cls: 'ok', abriu: true, audio: 'todo', pct: Math.max(pct, 90) };
  if (res.audio_ini_em) return { est: 'parte', tag: 'Ouviu parte', cls: 'acc', abriu: true, audio: 'parte', pct };
  return { est: 'aberto', tag: 'Não ouviu', cls: 'warn', abriu: true, audio: 'nao', pct: 0 };
}
/* relmes:puro:fim */

// lista vazia = aberto a todos os alunos (liberado em 27/12/2026). Para testar só com algumas contas, ponha os ids aqui
const RELMES_TESTE = [];
const relmesOn = () =>
  !!(S.user && S.me && !S.staff && !S.espiar && (!RELMES_TESTE.length || RELMES_TESTE.includes(S.user.id)));
const RELMES_IC = {
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="12" height="12" rx="3"/><path d="M15 10l6-3v10l-6-3"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/></svg>',
};
const RELMES_ERROS = {
  horario_ocupado: 'Esse horário acabou de ser marcado por outra pessoa. Escolha outro.',
  horario_fechado: 'Esse horário não está mais aberto. Escolha outro.',
  horario_passou: 'Esse horário já passou ou está muito em cima. Escolha outro.',
  sem_treinador: 'Não encontrei o seu treinador. Fale com a equipe pela conversa.',
};
const relmesQuando = (iso) => {
  const d = new Date(iso);
  return `${AG_SEM[d.getDay()]}, ${relmesPad(d.getDate())}/${relmesPad(d.getMonth() + 1)}, às ${agHora(d)}`;
};
const relmesOpcoes = (cls = '') =>
  `<div class="rmn-ops ${cls}"><button type="button" class="rmn-op p" data-rmn="video"><i>${RELMES_IC.cam}</i><span><b>Marcar uma videochamada</b><small>Você escolhe o dia e o horário na agenda do seu treinador.</small></span></button>
   <button type="button" class="rmn-op" data-rmn="audio"><i>${RELMES_IC.mic}</i><span><b>Receber por áudio e PDF</b><small>Sem reunião: o treinador grava a análise e o relatório chega aqui no app.</small></span></button></div>`;

/** o que o aluno já decidiu no ciclo: { escolha, agendas (videochamadas do relatório que ainda vão acontecer, uma por
 *  treinador, com o nome dele), enviado (o resumo já chegou) } */
async function relmesEstado(c) {
  const [r, res, ag, equipe] = await Promise.all([
    sb.from('nx_relmes').select('escolha,escolhido_em').eq('aluno_id', S.user.id).eq('mes', c.mes).maybeSingle(),
    sb.from('nx_resumos').select('enviado_em,audio_path').eq('aluno_id', S.user.id).eq('mes', c.mes).maybeSingle(),
    sb
      .from('nx_agenda')
      .select('id,inicio,status,treinador_id')
      .eq('aluno_id', S.user.id)
      .eq('relmes', c.mes)
      .eq('status', 'agendada')
      .order('inicio'),
    carregarEquipe().catch(() => []),
  ]);
  if (r.error) throw r.error;
  const nomes = Object.fromEntries((equipe || []).map((p) => [p.user_id, p.nome]));
  const agendas = (ag.data || [])
    .filter((a) => Date.parse(a.inicio) + 30 * 6e4 > Date.now())
    .map((a) => ({ ...a, nome: nomes[a.treinador_id] || 'seu treinador' }));
  return { escolha: r.data ? r.data.escolha : null, agendas, enviado: !!(res.data && res.data.enviado_em) };
}

/* "Decidir depois" vale só para a abertura atual do app: fica na memória, não no aparelho. Ao abrir o app de novo
   (ou voltar a ele depois de 5 minutos fora), o aviso reaparece, até a pessoa escolher ou o ciclo fechar. */
let relmesAdiado = '';
let relmesSaiu = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) relmesSaiu = Date.now();
  else if (relmesSaiu && Date.now() - relmesSaiu > 5 * 6e4) relmesAdiado = '';
});

/** aviso na Hoje: nos 5 dias do ciclo, toda vez que a pessoa abre o app, até ela escolher */
async function relmesPopupTalvez() {
  if (!relmesOn()) return;
  const c = relmesCiclo(Date.now());
  if (!c || !c.aberto) return;
  if (relmesAdiado === c.mes) return;
  let e;
  try {
    e = await relmesEstado(c);
  } catch {
    return;
  }
  // já escolheu, o relatório já chegou, ou outro aviso está na tela: não abre
  if (e.escolha || e.enviado || document.querySelector('.rn-pop,.ap-pop,.an-tela,.rmn-pop')) return;
  if ((location.hash || '#/') !== '#/' && location.hash !== '') return;
  const el = document.createElement('div');
  el.className = 'ap-pop rmn-pop';
  el.innerHTML = `<i class="rn-pop" hidden></i><div class="ap-card rmn-card" role="dialog" aria-modal="true" aria-label="Relatório de ${c.nome}">
    <button type="button" class="ap-x" data-rmn="depois" aria-label="Fechar">✕</button>
    <p class="ap-eye">Relatório de ${c.nome}</p><h2>${esc(firstName(S.me.nome))}, chegou a hora de olhar para o seu mês.</h2>
    <p class="ap-tx">Sabemos que o seu cotidiano é corrido. Por isso, você decide como prefere receber a análise do seu treinador.</p>
    ${relmesOpcoes()}
    <button type="button" class="ap-nao" data-rmn="depois">Decidir depois</button></div>`;
  el.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-rmn]');
    if (!b) return;
    el.remove();
    if (b.dataset.rmn === 'depois') {
      relmesAdiado = c.mes;
      return;
    }
    location.hash = '#/relatorio-mensal/' + (b.dataset.rmn === 'video' ? 'agenda' : 'audio');
  });
  document.body.appendChild(el);
}

async function relmesEscolher(c, escolha, inicio, treinador) {
  const { data, error } = await sb.rpc('nx_relmes_escolher', {
    p_org: S.org.id,
    p_mes: c.mes,
    p_escolha: escolha,
    p_inicio: inicio || null,
    p_treinador: treinador || null,
  });
  if (error || !data) return { erro: 'falhou' };
  return data;
}

/** telas do aluno: #/relatorio-mensal (situação), /agenda (marcar), /audio (confirmar o pedido) */
async function viewRelatorioMensal(sub) {
  if (S.staff) return void (location.hash = '#/relatorios-mes');
  if (!relmesOn()) return void (location.hash = '#/historico/relatorio');
  const c = relmesCiclo(Date.now());
  const back = `<a class="back" href="#/">${I.back} Hoje</a>`;
  if (!c) return void (location.hash = '#/historico/relatorio');
  loading();
  let e;
  try {
    e = await relmesEstado(c);
  } catch (err) {
    console.error(err);
    $app.innerHTML = `${back}<div class="empty" style="margin-top:30px"><div class="h3">Não foi possível abrir agora</div><p class="small">Confira a internet e tente de novo.</p><button type="button" class="btn sm" id="rmn-de-novo" style="margin-top:12px">Tentar de novo</button></div>`;
    document.getElementById('rmn-de-novo').onclick = () => viewRelatorioMensal(sub);
    return;
  }
  const cab = `${back}<p class="eyebrow">Relatório de ${c.nome}</p>`;
  const ligar = () => {
    $app.querySelectorAll('[data-rmn]').forEach((b) => {
      b.onclick = () => (location.hash = '#/relatorio-mensal/' + (b.dataset.rmn === 'video' ? 'agenda' : 'audio'));
    });
  };

  if (sub === 'audio') {
    $app.innerHTML = `${cab}<h1 class="h1">Receber por áudio e PDF</h1>
      <div class="card rmn-bloco"><p class="small">O seu treinador grava a análise do seu mês e envia com o relatório completo. Tudo chega aqui no aplicativo, com aviso no sininho, e o relatório pode ser baixado em PDF.</p>
      ${e.agendas.length ? `<p class="small" style="margin-top:8px">${e.agendas.length === 1 ? `A videochamada marcada para ${relmesQuando(e.agendas[0].inicio)} será cancelada, e o horário volta a ficar vago.` : `As ${e.agendas.length} videochamadas marcadas serão canceladas, e os horários voltam a ficar vagos.`}</p>` : ''}
      <button type="button" class="btn block" id="rmn-ok" style="margin-top:14px">Confirmar: quero por áudio e PDF</button>
      <a class="btn ghost block" href="#/relatorio-mensal" style="margin-top:8px">Voltar</a></div>`;
    document.getElementById('rmn-ok').onclick = async (ev) => {
      ev.currentTarget.disabled = true;
      const r = await relmesEscolher(c, 'audio');
      if (!r.ok) {
        ev.target.disabled = false;
        return toast(RELMES_ERROS[r.erro] || 'Não foi possível registrar o pedido. Tente de novo.', true);
      }
      toast('Pedido feito. O seu treinador foi avisado.');
      location.hash = '#/relatorio-mensal';
    };
    return;
  }

  if (sub === 'agenda') {
    const de = hojeISO(),
      ate = somaDias(de, 14);
    // quem tem mais de um treinador (corrida com um, força com outro) escolhe com quem quer falar
    const st = S.cache.relmesAg || (S.cache.relmesAg = { tr: null, dia: null });
    const { data: H, error } = await sb.rpc('nx_relmes_horarios', {
      p_org: S.org.id,
      p_de: de,
      p_ate: ate,
      p_treinador: st.tr || null,
    });
    if (error || !H) {
      $app.innerHTML = `${cab}<div class="empty" style="margin-top:30px"><div class="h3">Não foi possível abrir a agenda</div><p class="small">Confira a internet e tente de novo.</p></div>`;
      return;
    }
    const trId = H.treinador ? H.treinador.id : null,
      tr = H.treinador ? esc(H.treinador.nome) : 'seu treinador';
    const varios = (H.treinadores || []).length > 1;
    const quem = varios
      ? `<p class="sec-lbl" style="margin:14px 0 0">Com quem você quer falar?</p><div class="rmn-trs">${H.treinadores.map((t) => `<button type="button" data-tr="${t.id}" class="${t.id === trId ? 'on' : ''}"><b>${esc(firstName(t.nome))}</b><small>${esc(t.papel)}</small></button>`).join('')}</div>`
      : '';
    const ligarQuem = () =>
      $app.querySelectorAll('[data-tr]').forEach((bt) => {
        bt.onclick = () => {
          if (bt.dataset.tr === trId) return;
          st.tr = bt.dataset.tr;
          st.dia = null;
          viewRelatorioMensal('agenda');
        };
      });
    const jaCom = e.agendas.find((x) => x.treinador_id === trId);
    const dias = relmesPorDia(H.horarios);
    if (!dias.length) {
      $app.innerHTML = `${cab}<h1 class="h1">Escolha o seu horário</h1>${quem}
        <div class="card rmn-bloco"><b>${H.abertos ? 'Sem horário vago nos próximos 14 dias' : 'A agenda ainda não tem horários abertos'}</b>
        <p class="small" style="margin-top:6px">${H.abertos ? `Todos os horários de ${tr} neste período já foram marcados.` : `${tr} ainda não abriu os horários de videochamada.`} Você pode pedir o relatório por áudio e PDF ou combinar um horário pela conversa.</p>
        <button type="button" class="btn block" data-rmn="audio" style="margin-top:14px">Receber por áudio e PDF</button>
        <a class="btn ghost block" href="#/conversa" style="margin-top:8px">Falar com o treinador</a></div>`;
      ligar();
      ligarQuem();
      return;
    }
    if (!st.dia || !dias.some((d) => d.dia === st.dia))
      st.dia = (dias.find((d) => d.itens.some((h) => h.livre)) || dias[0]).dia;
    const desenhar = () => {
      const g = dias.find((d) => d.dia === st.dia);
      const dt = dia(st.dia);
      $app.innerHTML = `${cab}<h1 class="h1">Escolha o seu horário</h1>
        <p class="small muted" style="margin-top:6px">Videochamada de 30 minutos com ${tr}. A agenda é aberta: você vê os horários já marcados e os que estão vagos.</p>${quem}
        <div class="rmn-dias">${dias
          .map((d) => {
            const x = dia(d.dia),
              vagos = d.itens.filter((h) => h.livre).length;
            return `<button type="button" class="rmn-dia ${d.dia === st.dia ? 'on' : ''} ${vagos ? '' : 'cheio'}" data-dia="${d.dia}">${AG_SEM[x.getDay()].slice(0, 3)}<b>${x.getDate()}</b>${RELMES_MESES[x.getMonth()].slice(0, 3)}</button>`;
          })
          .join('')}</div>
        <p class="sec-lbl" style="margin:16px 0 0">${AG_SEM[dt.getDay()]}, ${dt.getDate()} de ${RELMES_MESES[dt.getMonth()]}</p>
        ${g.itens
          .map(
            (h) =>
              `<div class="rmn-h ${h.livre ? 'livre' : 'oc'}"><time>${agHora(new Date(h.inicio))}</time><div class="grow"><b>${h.livre ? 'Horário vago' : h.meu ? 'Você' : esc(h.nome || 'Aluno')}</b><small>com ${tr}</small></div>${h.livre ? `<button type="button" class="btn sm" data-marcar="${esc(h.inicio)}">Marcar</button>` : `<span class="tag ${h.meu ? 'ok' : ''}">${h.meu ? 'Seu horário' : 'Marcado'}</span>`}</div>`,
          )
          .join('')}
        <p class="tiny dim" style="margin-top:12px">Ao marcar, você e o treinador recebem o aviso, e o lembrete chega na manhã do dia e 15 minutos antes. A videochamada acontece aqui no app.</p>`;
      ligarQuem();
      $app.querySelectorAll('[data-dia]').forEach((bt) => {
        bt.onclick = () => {
          st.dia = bt.dataset.dia;
          desenhar();
        };
      });
      $app.querySelectorAll('[data-marcar]').forEach((bt) => {
        bt.onclick = () => {
          const ini = bt.dataset.marcar;
          openSheet(
            `<p class="eyebrow">Relatório de ${c.nome}</p><div class="h2" style="margin-top:4px">Marcar a videochamada?</div>
            <p class="small" style="margin-top:8px">${relmesQuando(ini)}, com ${tr}. Duração de 30 minutos.</p>
            ${jaCom ? `<p class="small muted" style="margin-top:6px">O horário que você tinha com ${tr} (${relmesQuando(jaCom.inicio)}) será liberado.</p>` : ''}
            <button type="button" class="btn block" id="rmn-conf" style="margin-top:14px">Confirmar o horário</button>
            <button type="button" class="btn ghost block" data-close style="margin-top:8px">Voltar</button>`,
            (r) => {
              r.querySelector('#rmn-conf').onclick = async (ev) => {
                ev.currentTarget.disabled = true;
                const res = await relmesEscolher(c, 'video', ini, trId);
                // sem o "voltar" do painel: ele desfaria a troca de tela logo abaixo
                closeSheet(true);
                if (!res.ok) {
                  toast(RELMES_ERROS[res.erro] || 'Não foi possível marcar. Tente de novo.', true);
                  return viewRelatorioMensal('agenda');
                }
                if (S.cache) S.cache.agenda = null;
                toast(
                  `Videochamada marcada. ${H.treinador ? firstName(H.treinador.nome) : 'O seu treinador'} foi avisado.`,
                );
                location.replace('#/relatorio-mensal');
              };
            },
          );
        };
      });
    };
    desenhar();
    return;
  }

  // situação
  const chamadas = e.agendas
    .map((x) => `<div class="rmn-ch"><b>${relmesQuando(x.inicio)}</b><small>com ${esc(x.nome)}</small></div>`)
    .join('');
  let corpo;
  if (e.enviado)
    corpo = `<h1 class="h1">O seu relatório chegou.</h1><div class="card rmn-bloco"><p class="small">A análise do seu treinador está no Resumo do mês, com o relatório completo e o PDF para baixar.</p>
      <a class="btn block" href="#/historico/relatorio" style="margin-top:14px">Abrir o relatório</a>${e.agendas.length ? '' : '<button type="button" class="btn ghost block" data-rmn="video" style="margin-top:8px">Quero conversar: marcar videochamada</button>'}</div>
      ${e.agendas.length ? `<div class="card rmn-bloco"><b>${e.agendas.length === 1 ? 'Videochamada marcada' : 'Videochamadas marcadas'}</b>${chamadas}<a class="btn ghost block" href="#/agenda" style="margin-top:12px">Abrir a agenda</a></div>` : ''}`;
  else if (e.escolha === 'video' && e.agendas.length)
    corpo = `<h1 class="h1">${e.agendas.length === 1 ? 'Videochamada marcada.' : 'Videochamadas marcadas.'}</h1><div class="card rmn-bloco">${chamadas}
      <p class="small" style="margin-top:10px">O treinador apresenta o relatório de ${c.nome} e conversa com você sobre o mês. O lembrete chega na manhã do dia e 15 minutos antes.</p>
      <a class="btn block" href="#/agenda" style="margin-top:14px">Abrir a agenda</a><button type="button" class="btn ghost block" data-rmn="video" style="margin-top:8px">Trocar o horário ou marcar com outro treinador</button></div>
      <div class="card rmn-bloco"><b>Ficou sem tempo?</b><p class="small" style="margin-top:6px">Você pode trocar a videochamada pelo relatório por áudio e PDF.</p><button type="button" class="btn ghost block" data-rmn="audio" style="margin-top:12px">Receber por áudio e PDF</button></div>`;
  else if (e.escolha === 'audio')
    corpo = `<h1 class="h1">Combinado, ${esc(firstName(S.me.nome))}.</h1><div class="card rmn-bloco"><b>Você vai receber por áudio e PDF</b>
      <p class="small" style="margin-top:6px">O seu treinador grava a análise do seu mês e envia com o relatório completo. Tudo chega aqui no aplicativo, com aviso no sininho.</p></div>
      <div class="card rmn-bloco"><b>Mudou de ideia?</b><p class="small" style="margin-top:6px">Enquanto o relatório não chega, você ainda pode trocar por uma conversa ao vivo.</p><button type="button" class="btn ghost block" data-rmn="video" style="margin-top:12px">Marcar uma videochamada</button></div>`;
  else
    corpo = `<h1 class="h1">Como você prefere receber?</h1><p class="small muted" style="margin-top:6px">Sabemos que o seu cotidiano é corrido. Por isso, você decide como prefere receber a análise do seu treinador sobre ${c.nome}.</p>${relmesOpcoes('tela')}`;
  $app.innerHTML = cab + corpo;
  ligar();
}

/* ---------- equipe ---------- */
const RELMES_HORAS = Array.from({ length: 34 }, (_, i) => `${relmesPad(5 + Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`);

async function staffRelatoriosMes() {
  if (!S.staff) return void (location.hash = '#/');
  loading();
  dockStaff();
  const back = `<a class="back" href="#/mais">${I.back} Mais</a>`;
  const c = relmesCiclo(Date.now());
  if (!c) {
    $app.innerHTML = `${back}<p class="eyebrow">Só a equipe vê</p><h1 class="h1">Relatórios do mês</h1><p class="small muted" style="margin-top:8px">O primeiro aviso sai em 27 de dezembro de 2026.</p>`;
    return;
  }
  const [mem, rel, ags, res, hor] = await Promise.all([
    sb
      .from('nx_membros')
      .select('user_id,nome,foto_url,ativo,aprovacao,treinador_id,treinador_forca_id,treinador_corrida_id')
      .eq('org_id', S.org.id)
      .eq('papel', 'aluno')
      .order('nome')
      .then((r) => r.data || []),
    sb
      .from('nx_relmes')
      .select('aluno_id,escolha,agenda_id,escolhido_em')
      .eq('org_id', S.org.id)
      .eq('mes', c.mes)
      .then((r) => r.data || []),
    sb
      .from('nx_agenda')
      .select('id,aluno_id,treinador_id,inicio,status')
      .eq('org_id', S.org.id)
      .eq('relmes', c.mes)
      .eq('status', 'agendada')
      .order('inicio')
      .then((r) => r.data || []),
    sb
      .from('nx_resumos')
      .select(
        'aluno_id,enviado_em,audio_path,aberto_em,aberto_ult_em,aberto_n,audio_ini_em,audio_fim_em,audio_pct,pdf_em',
      )
      .eq('org_id', S.org.id)
      .eq('mes', c.mes)
      .then((r) => r.data || []),
    sb
      .from('nx_agenda_horarios')
      .select('dsem,hora')
      .eq('org_id', S.org.id)
      .eq('treinador_id', S.user.id)
      .then((r) => r.data || []),
  ]);
  // entram todos os alunos que eu atendo: como responsável, na corrida ou na força
  const alunos = mem.filter(
    (m) => m.ativo && m.aprovacao !== 'pendente' && m.aprovacao !== 'recusado' && ehMeuAluno(m),
  );
  const equipe = await carregarEquipe().catch(() => []);
  const nomeEq = Object.fromEntries((equipe || []).map((p) => [p.user_id, firstName(p.nome)]));
  const porAl = Object.fromEntries(rel.map((r) => [r.aluno_id, r])),
    agDe = (id) => ags.filter((a) => a.aluno_id === id),
    porRes = Object.fromEntries(res.map((r) => [r.aluno_id, r]));
  const linha = (m) => {
    const r = porAl[m.user_id],
      rs = porRes[m.user_id],
      minhas = agDe(m.user_id).filter((a) => a.treinador_id === S.user.id),
      outras = agDe(m.user_id).filter((a) => a.treinador_id !== S.user.id);
    let tag,
      sub,
      ord,
      ac = null;
    if (rs && rs.enviado_em) {
      // enviado: mostra se o aluno já abriu e quanto do áudio ouviu
      ac = relmesAcomp(rs);
      tag = `<span class="tag ${ac.cls}">${ac.tag}</span>`;
      sub = `Enviado ${quando(rs.enviado_em)}${rs.audio_path ? ', com áudio' : ''}. ${relmesAcompFrases(rs).join('. ')}.`;
      ord = 3;
    } else if (r && r.escolha === 'audio') {
      tag = `<span class="tag warn">${rs && rs.audio_path ? 'Falta enviar' : 'Falta gravar'}</span>`;
      sub = 'Pediu áudio e PDF ' + quando(r.escolhido_em);
      ord = 0;
    } else if (minhas.length) {
      tag = '<span class="tag acc">Videochamada</span>';
      sub =
        relmesQuando(minhas[0].inicio) +
        (outras.length ? ` (e com ${nomeEq[outras[0].treinador_id] || 'outro treinador'})` : '');
      ord = 1;
    } else if (outras.length) {
      tag = `<span class="tag">Com ${esc(nomeEq[outras[0].treinador_id] || 'outro treinador')}</span>`;
      sub = 'Videochamada: ' + relmesQuando(outras[0].inicio);
      ord = 2;
    } else {
      tag = '<span class="tag">Sem resposta</span>';
      sub = r ? 'A videochamada foi cancelada' : 'Ainda não escolheu';
      ord = 2.5;
    }
    return {
      m,
      ord,
      ac,
      // entre os enviados, quem ainda não abriu ou não ouviu aparece primeiro
      o2: ac ? { fechado: 0, aberto: ac.audio === 'nao' ? 1 : 4, parte: 2, ouvido: 4, antigo: 5 }[ac.est] : 0,
      html: `<a class="list-item" href="#/aluno/${m.user_id}/relmes" data-al="${m.user_id}" style="color:inherit">${avAluno(m)}<div class="grow" style="min-width:0"><b class="ellip" style="display:block">${esc(m.nome)}</b><span class="small muted rmn-sub">${sub}</span></div>${tag}</a>`,
    };
  };
  const ls = alunos.map(linha).sort((a, b) => a.ord - b.ord || a.o2 - b.o2 || a.m.nome.localeCompare(b.m.nome, 'pt'));
  const n = (o) => ls.filter((l) => l.ord === o).length;
  // acompanhamento dos enviados (os de antes do registro ficam fora da conta)
  const env = ls.filter((l) => l.ac && l.ac.est !== 'antigo'),
    comAud = env.filter((l) => l.ac.audio),
    acompHTML = env.length
      ? `<div class="cfr-bloco card rmn-nums rmn-acomp"><div><b>${env.filter((l) => l.ac.abriu).length}<small> de ${env.length}</small></b><span>abriram o relatório</span></div><div><b>${comAud.filter((l) => l.ac.audio === 'todo').length}<small> de ${comAud.length}</small></b><span>ouviram o áudio até o fim</span></div><div><b>${comAud.filter((l) => l.ac.audio === 'parte').length}</b><span>ouviram só uma parte</span></div><div><b>${env.filter((l) => !l.ac.abriu).length}</b><span>ainda não abriram</span></div></div>`
      : '';
  const st = S.cache.relmesSt || (S.cache.relmesSt = { dsem: 1 });
  const abertos = new Set(hor.map((h) => h.dsem + '|' + String(h.hora).slice(0, 5)));
  const DS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  $app.innerHTML = `${back}<p class="eyebrow">Só a equipe vê</p><h1 class="h1">Relatórios do mês</h1>
    <p class="small muted" style="margin-top:6px">Relatório de ${c.nome}. O aviso aparece para o aluno de ${fmtCurto(c.ini)} a ${fmtCurto(c.fim)}, toda vez que ele abrir o app, até escolher.${RELMES_TESTE.length ? ' <b>Em teste:</b> por enquanto só a conta de aluno do Gabriel recebe o aviso.' : ''}</p>
    <div class="cfr-bloco card rmn-nums"><div><b>${n(0)}</b><span>pediram áudio e PDF</span></div><div><b>${n(1)}</b><span>videochamadas com você</span></div><div><b>${n(2.5)}</b><span>sem resposta</span></div><div><b>${n(3)}</b><span>enviados</span></div></div>
    ${acompHTML}
    <div class="section"><div class="section-h"><h2 class="h2">Seus horários de videochamada</h2></div>
      ${abertos.size ? '' : '<p class="rel-aviso">Você ainda não abriu horários. Sem isso, o aluno que escolher videochamada não encontra vaga e a tela sugere áudio e PDF.</p>'}
      <p class="small muted">Toque nos horários em que você atende em cada dia da semana. Cada horário vale 30 minutos e se repete toda semana. O aluno vê os vagos e os já marcados.</p>
      <div class="rmn-ds">${DS.map((d, i) => `<button type="button" data-ds="${i}" class="${st.dsem === i ? 'on' : ''}">${d}${[...abertos].some((k) => k.startsWith(i + '|')) ? '<i></i>' : ''}</button>`).join('')}</div>
      <div class="rmn-horas">${RELMES_HORAS.map((h) => `<button type="button" data-hora="${h}" class="${abertos.has(st.dsem + '|' + h) ? 'on' : ''}">${h}</button>`).join('')}</div></div>
    <div class="section"><div class="section-h"><h2 class="h2">Aluno por aluno</h2></div>
      <p class="small muted">Todos os alunos que você atende, como responsável, na corrida ou na força. Toque no aluno para abrir o Resumo do mês dele: lá você escreve a análise, grava o áudio e envia.</p>
      <div class="stack" style="margin-top:10px" id="rmn-l">${ls.map((l) => l.html).join('') || '<p class="small muted">Nenhum aluno sob a sua responsabilidade.</p>'}</div></div>`;
  // abrir o Resumo do mês já no mês do ciclo
  document.getElementById('rmn-l').onclick = (ev) => {
    if (!ev.target.closest('[data-al]')) return;
    S.cache.relM = { comp: c.mes.slice(0, 7), msg: '' };
  };
  $app.querySelector('.rmn-ds').onclick = (ev) => {
    const b = ev.target.closest('[data-ds]');
    if (!b) return;
    st.dsem = +b.dataset.ds;
    staffRelatoriosMes();
  };
  $app.querySelector('.rmn-horas').onclick = async (ev) => {
    const b = ev.target.closest('[data-hora]');
    if (!b || b.disabled) return;
    b.disabled = true;
    const ligado = b.classList.contains('on');
    const q = ligado
      ? sb
          .from('nx_agenda_horarios')
          .delete()
          .eq('org_id', S.org.id)
          .eq('treinador_id', S.user.id)
          .eq('dsem', st.dsem)
          .eq('hora', b.dataset.hora)
      : sb
          .from('nx_agenda_horarios')
          .insert({ org_id: S.org.id, treinador_id: S.user.id, dsem: st.dsem, hora: b.dataset.hora });
    const { error } = await q;
    b.disabled = false;
    if (error) return toast('Não foi possível salvar o horário.', true);
    b.classList.toggle('on', !ligado);
    const pt = $app.querySelector(`.rmn-ds [data-ds="${st.dsem}"]`);
    const tem = !!$app.querySelector('.rmn-horas .on');
    if (pt) pt.innerHTML = DS[st.dsem] + (tem ? '<i></i>' : '');
    const av = $app.querySelector('.rel-aviso');
    if (av && tem) av.remove();
  };
}

/** mês em que o aluno pediu o relatório e ainda não recebeu ('AAAA-MM'), ou null */
async function relmesMesPendente(alunoId) {
  const { data: r } = await sb
    .from('nx_relmes')
    .select('mes')
    .eq('aluno_id', alunoId)
    .order('mes', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!r) return null;
  const { data: res } = await sb
    .from('nx_resumos')
    .select('enviado_em')
    .eq('aluno_id', alunoId)
    .eq('mes', r.mes)
    .maybeSingle();
  return res && res.enviado_em ? null : String(r.mes).slice(0, 7);
}
/** atalhos de mês no Resumo do aluno (equipe): todos os meses desde a entrada dele na Nexos */
function relmesMesesHTML(m, comp) {
  const fim = new Date(),
    ini = m && m.criado_em ? new Date(m.criado_em) : new Date(fim.getFullYear(), fim.getMonth(), 1);
  const ms = [];
  for (let d = new Date(fim.getFullYear(), fim.getMonth(), 1); ms.length < 12; d.setMonth(d.getMonth() - 1)) {
    ms.push(`${d.getFullYear()}-${relmesPad(d.getMonth() + 1)}`);
    if (
      d.getFullYear() < ini.getFullYear() ||
      (d.getFullYear() === ini.getFullYear() && d.getMonth() <= ini.getMonth())
    )
      break;
  }
  if (ms.length < 2) return '';
  return `<div class="rmn-meses" aria-label="Meses do aluno">${ms
    .reverse()
    .map((k) => {
      const [a, b] = k.split('-').map(Number);
      return `<button type="button" data-rm-mes="${k}" class="${k === comp ? 'on' : ''}">${RELMES_MESES[b - 1].slice(0, 3)}${a === fim.getFullYear() ? '' : ' ' + String(a).slice(2)}</button>`;
    })
    .join('')}</div>`;
}
/** o que o aluno já fez com o relatório enviado, em frases curtas (para a lista e para o editor) */
function relmesAcompFrases(res) {
  const a = relmesAcomp(res);
  if (!a) return [];
  const q = (d) => `${fmtCurto(isoDia(d))} às ${fmtHora(d)}`,
    fr = [];
  if (a.est === 'antigo') return ['Enviado antes de o app começar a registrar a abertura'];
  fr.push(
    a.abriu
      ? `Abriu ${q(res.aberto_em)}${res.aberto_n > 1 ? ` (${res.aberto_n} vezes, a última ${q(res.aberto_ult_em || res.aberto_em)})` : ''}`
      : 'Ainda não abriu o relatório',
  );
  if (a.audio === 'todo') fr.push(`Ouviu o áudio até o fim${res.audio_fim_em ? ` (${q(res.audio_fim_em)})` : ''}`);
  else if (a.audio === 'parte') fr.push(`Ouviu ${a.pct}% do áudio`);
  else if (a.audio === 'nao') fr.push('Ainda não ouviu o áudio');
  if (res.pdf_em) fr.push(`Baixou o PDF ${q(res.pdf_em)}`);
  return fr;
}
/** bloco do áudio no editor do Resumo do mês (equipe): gravar lendo o relatório, ouvir, apagar e escolher o PDF enxuto.
 *  res = linha de nx_resumos (ou null); enxuto = caixa marcada */
function relmesAudioEditorHTML(res, enxuto) {
  const tem = res && res.audio_path;
  const ac = relmesAcompFrases(res);
  return `${ac.length ? `<div class="rmn-acomp-l"><b class="small">O que o aluno já fez</b><ul>${ac.map((f) => `<li>${f}</li>`).join('')}</ul></div>` : ''}<div class="rmn-aud-ed"><div class="row between" style="gap:8px"><b class="small">Áudio da análise</b>${tem ? '<button type="button" class="link-btn small" id="rm-aud-del">Apagar o áudio</button>' : ''}</div>
    ${tem ? audioBolhaHTML({ audio_path: res.audio_path, audio_seg: res.audio_seg }, true) : '<p class="tiny dim" style="margin-top:4px">Para quem pediu áudio e PDF. Enquanto grava, a tela continua livre: role e leia o relatório abaixo, com os números e os textos acima como roteiro. O aluno só ouve depois que você tocar em Enviar ao aluno.</p>'}
    <button type="button" class="btn ghost sm" id="rm-aud-gravar" style="margin-top:8px">${RELMES_IC.mic} ${tem ? 'Gravar de novo' : 'Gravar lendo o relatório'}</button>
    ${tem ? `<label class="rmn-enx"><input type="checkbox" id="rm-enxuto" ${enxuto ? 'checked' : ''}><span><b>PDF enxuto</b><small>Vão só os números e os gráficos. Pontos fortes, o que melhorar e metas ficam como o seu roteiro e não entram no PDF, para não repetir o que você disse no áudio.</small></span></label>` : ''}</div>`;
}
function relmesAudioEditorLigar(box, alunoId, mesIni, res, depois) {
  const bg = box.querySelector('#rm-aud-gravar');
  const gravarLinha = async (campos) => {
    const { error } = await sb
      .from('nx_resumos')
      .upsert(
        { org_id: S.org.id, aluno_id: alunoId, mes: mesIni, atualizado_em: new Date().toISOString(), ...campos },
        { onConflict: 'aluno_id,mes' },
      );
    if (error) throw error;
  };
  if (bg)
    bg.onclick = () =>
      audioGravar({
        alunoId,
        limite: 180,
        limiteM4a: 300,
        livre: true,
        salvar: async (pronto) => {
          // áudio novo: o que o aluno ouviu do áudio antigo não vale para este
          await gravarLinha({
            audio_path: pronto.path,
            audio_seg: pronto.seg,
            audio_ini_em: null,
            audio_fim_em: null,
            audio_pct: 0,
          });
          if (res && res.audio_path && res.audio_path !== pronto.path)
            sb.storage
              .from('nx-audios')
              .remove([res.audio_path])
              .then(
                () => {},
                () => {},
              );
        },
        depois: () => {
          toast('Áudio gravado. Ele vai junto quando você enviar ao aluno.');
          depois();
        },
      });
  const bd = box.querySelector('#rm-aud-del');
  if (bd)
    bd.onclick = async () => {
      if (!confirm('Apagar o áudio da análise?')) return;
      try {
        await gravarLinha({ audio_path: null, audio_seg: null, audio_ini_em: null, audio_fim_em: null, audio_pct: 0 });
      } catch {
        return toast('Não foi possível apagar.', true);
      }
      sb.storage
        .from('nx-audios')
        .remove([res.audio_path])
        .then(
          () => {},
          () => {},
        );
      depois();
    };
  carregarAudios(box);
}
