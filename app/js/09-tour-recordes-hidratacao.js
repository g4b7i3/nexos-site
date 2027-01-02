/* Nexos App · Tour de boas-vindas, recordes pessoais e hidratação.
   Parte 9 de 31: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo. */
'use strict';

/* ---------- tour de boas-vindas pelo app (aluno) ---------- */
// tour completo: cada passo aponta uma parte do app (passos sem a parte na tela do aluno são pulados)
const TOUR_PASSOS = [
  // tela Hoje
  {
    rota: '#/',
    sel: '.hoje-hero',
    t: 'Seu dia em um lugar só',
    d: () =>
      `Saudação, o que tem de treino hoje, a sua hidratação e quantas semanas seguidas você está treinando${faz('corrida') ? ', além dos km da semana' : ''}.`,
  },
  {
    rota: '#/',
    sel: '#hh-agua',
    t: 'Hidratação no topo',
    d: 'Quanto você já bebeu e quanto falta para a meta do dia.',
  },
  {
    rota: '#/',
    sel: '#momentos .card',
    t: 'Momentos',
    d: () =>
      `Aqui aparecem as novidades na hora certa: nova medalha, retrospectiva do mês${faz('corrida') ? ', modo prova na semana da sua prova' : ''} e o antes e depois aos 3 meses.`,
  },
  {
    rota: '#/',
    sel: '#pend-sec:not([hidden])',
    t: 'A preencher',
    d: 'O que está esperando por você. Responda e o card some.',
  },
  {
    rota: '#/',
    sel: '#pront-abrir',
    t: 'Check-in da manhã',
    d: 'De manhã, 20 segundos: sono, energia, dor e estresse. Se marcar dor, um boneco mostra onde dói. Seu treinador recebe e ajusta o treino.',
  },
  {
    rota: '#/',
    sel: '.hoje-main > .stack',
    t: 'Treino de hoje',
    d: () =>
      faz('corrida') && faz('musculacao')
        ? 'O treino do dia: na corrida, o passo a passo com os ritmos de cada trecho; na força, os exercícios. E o recado do treinador.'
        : faz('corrida')
          ? 'O treino do dia com o passo a passo, os ritmos de cada trecho e o recado do treinador.'
          : 'O treino de força do dia, com os exercícios e o recado do treinador.',
  },
  {
    so: 'corrida',
    rota: '#/',
    sel: '.corr-home a[href^="#/gps"]',
    t: 'Treinar pelo celular',
    d: 'Sem relógio? O app marca distância, pace e voz a cada trecho, na rua (GPS) ou na esteira.',
  },
  {
    rota: '#/',
    sel: '#agua-box',
    t: 'Copo de água',
    d: 'Toque a cada água que beber. A meta é calculada pelo seu peso e pelo treino do dia. Você recebe lembretes até bater a meta, no intervalo que escolher ali embaixo (ou nenhum).',
  },
  {
    rota: '#/',
    sel: '.hoje-tiles',
    t: 'Seus números',
    d: () => {
      const c = faz('corrida'),
        m = faz('musculacao');
      const it = [
        c && 'contagem para a próxima prova',
        c && 'previsão do seu tempo nos 5 km',
        c && 'quantas corridas e km você fez na semana',
        m && 'a fase do seu treino de força',
      ].filter(Boolean);
      return (
        it
          .join(', ')
          .replace(/, ([^,]*)$/, ' e $1')
          .replace(/^./, (x) => x.toUpperCase()) + '.'
      );
    },
  },
  { rota: '#/', sel: '.semana-comp', t: 'Sua semana', d: 'Os dias em que você treinou nesta semana.' },
  {
    rota: '#/',
    sel: '#fab-reg',
    t: 'Botão +',
    d: () =>
      faz('corrida')
        ? 'Treinar pelo celular, registrar uma corrida feita sem relógio ou falar com o treinador.'
        : 'Atalho para falar com o seu treinador: dor, dúvida ou recado.',
  },
  // planilha
  {
    rota: '#/planilha',
    sel: '#pl-c',
    t: 'Planilha',
    d: () =>
      `A sua semana de treinos. Toque em um dia para ver o treino completo.${faz('corrida') ? ' Treinos de corrida liberados pelo treinador vão sozinhos para o relógio Garmin.' : ''}`,
  },
  {
    so: 'musculacao',
    rota: '#/planilha',
    sel: '#pl-f .section,#pl-c .tr-card',
    t: 'Treinos de força',
    d: 'Seus treinos de força com vídeos dos exercícios. No treino, marque cada série e a carga: o app guarda a sua evolução.',
  },
  // evolução
  {
    rota: '#/historico',
    sel: '.freq-sem,.sec-grid',
    t: 'Evolução',
    d: 'Sua frequência e a constância nas últimas semanas.',
  },
  {
    rota: '#/historico',
    sel: '.sec-mom',
    t: 'Seus momentos',
    d: 'Medalhas das suas conquistas, retrospectiva de cada mês e o seu antes e depois. Tudo vira card para o story.',
  },
  {
    rota: '#/historico',
    sel: '.sec-det',
    t: 'Detalhes da evolução',
    d: () => {
      const c = faz('corrida'),
        m = faz('musculacao');
      return `${c ? 'Previsões de prova, r' : 'R'}elatório do mês em PDF, histórico de treinos${c ? ', corridas' : ''}${m ? ', cargas' : ''}, avaliações físicas e fotos.`;
    },
  },
  {
    rota: '#/medalhas',
    sel: '.med-hero',
    t: 'Medalhas',
    d: 'Quantas conquistas você já tem. Toque numa medalha conquistada para gerar o card do story.',
  },
  {
    rota: '#/medalhas',
    sel: '.med-sec',
    t: 'Próximas conquistas',
    d: 'As medalhas apagadas mostram quanto falta para conquistar.',
  },
  {
    so: 'corrida',
    rota: '#/historico/corrida',
    sel: '.corr-item,.card.tap',
    t: 'Cada corrida',
    d: 'Abra uma corrida para ver mapa, parciais, frequência cardíaca, análise do treino, o replay do percurso em vídeo e a comparação com você mesmo semanas atrás.',
  },
  // treinador
  {
    rota: '#/conversa',
    sel: '#f-msg',
    t: 'Treinador',
    d: 'Conversa direta com o seu treinador. Ele pode mandar recados de voz.',
  },
  // mais
  {
    rota: '#/mais',
    sel: '#mais-treino',
    t: 'Mais: treino e desempenho',
    d: () =>
      faz('corrida')
        ? 'Sua meta, seus recordes, os testes com previsões e zonas de treino, seus tênis e o metrônomo. As avaliações e as fotos de evolução ficam em Avaliações; mural, agenda e provas ficam em Equipe e agenda.'
        : 'Sua meta com data e barra de progresso. As avaliações e as fotos de evolução ficam em Avaliações; mural e agenda ficam em Equipe e agenda.',
  },
  {
    rota: '#/mais',
    sel: '#mais-saude',
    t: 'Mais: saúde',
    d: 'Hidratação da semana, histórico de check-ins e dores, ciclo menstrual (para quem ativar) e a sua ficha de saúde. Em Avaliações dá também para registrar as suas medidas em casa.',
  },
  {
    rota: '#/mais',
    sel: 'a[href="#/conexoes"]',
    t: 'Conecte o seu relógio',
    d: () =>
      faz('corrida')
        ? 'Garmin e outras marcas: as corridas chegam sozinhas e os treinos vão para o relógio.'
        : 'Garmin e outras marcas: suas atividades chegam sozinhas ao app.',
  },
  { rota: '#/mais', sel: 'a[href="#/pagamentos"]', t: 'Pagamentos', d: 'Suas mensalidades e as formas de pagamento.' },
  {
    rota: '#/mais',
    sel: '#mais-notif',
    t: 'Notificações',
    d: 'Ative para receber o treino do dia, os lembretes de água e as mensagens do treinador.',
  },
  {
    rota: '#/mais',
    sel: 'a[href="#/perfil"]',
    t: 'Seu perfil',
    d: 'Foto, dados, tema claro ou escuro e sair da conta.',
  },
  {
    rota: '#/mais',
    sel: '#mais-tour',
    t: 'Pronto!',
    d: 'Você viu tudo. Para rever este tour, é só vir aqui em Mais > Tour pelo app. Bons treinos!',
  },
];
// tour do painel do treinador
const TOUR_STAFF = [
  {
    rota: '#/',
    sel: 'h1.h1',
    t: 'Seu dia de treinador',
    d: 'A tela Hoje junta tudo o que pede a sua atenção. Aqui em cima, quantos alunos seus precisam de você hoje.',
  },
  {
    rota: '#/',
    sel: '.stats',
    t: 'Números da assessoria',
    d: 'Alunos ativos, treinos feitos nos últimos 7 dias e quanto há a receber no mês.',
  },
  {
    rota: '#/',
    sel: '#pront-eq',
    t: 'Prontidão de hoje',
    d: 'Quantos alunos responderam o check-in da manhã, quem pede atenção e quem está pronto para treinar. Toque para abrir o painel completo.',
  },
  {
    rota: '#/',
    sel: '#alertas',
    t: 'Alunos que pedem atenção',
    d: 'Dor relatada, prontidão baixa, alerta de carga, dias sem treinar, planilha acabando, mensagens e pagamentos. Toque no aluno e o app leva direto ao ponto certo.',
  },
  {
    rota: '#/',
    sel: '#sug-hoje .section',
    t: 'Sugestões do app',
    d: 'Quando um aluno marca dor no check-in, o app monta um ajuste pronto para a corrida e a força. Você revisa, aplica, desfaz ou descarta.',
  },
  {
    rota: '#/',
    sel: '.rs-grid',
    t: 'Resumo da semana',
    d: 'Quem treinou, quem faltou, provas nos próximos 14 dias e quem ainda está com a semana sem liberar.',
  },
  {
    rota: '#/',
    sel: '#ativ-corpo,.empty',
    t: 'Atividade da semana',
    d: 'Cada treino que chega dos alunos. Marque como visto e o aluno recebe o aviso de que você analisou.',
  },
  {
    rota: '#/prontidao-equipe',
    sel: '.pe-resumo',
    t: 'Painel de prontidão',
    d: 'O check-in de todos em uma tela: quem pede atenção, quem está moderado, quem está pronto para treinar forte e quem ainda não respondeu. Dá para voltar aos dias anteriores.',
  },
  {
    rota: '#/prontidao-equipe',
    sel: '#pe-carga',
    t: 'Alerta de carga',
    d: 'Avisa quando um aluno aumenta a carga rápido demais em relação às semanas anteriores, o que eleva o risco de lesão. Você também recebe uma notificação.',
  },
  {
    rota: '#/alunos',
    sel: 'h1.h1',
    t: 'Atletas',
    d: 'Todos os seus alunos, com ícones de alerta. Abra um aluno para montar a planilha de corrida, os treinos de força, ver avaliações, saúde, check-ins e conversar.',
  },
  {
    rota: '#/mensagens',
    sel: '#cv-lista,h1.h1',
    t: 'Mensagens',
    d: 'As conversas com todos os alunos em um lugar. Você pode mandar texto ou recado de voz.',
  },
  {
    rota: '#/treinos',
    sel: 'h1.h1',
    t: 'Treinos',
    d: 'Sua biblioteca de modelos de corrida e força por nível, para montar planilhas mais rápido.',
  },
  {
    rota: '#/laboratorio',
    sel: '.lab-cards',
    t: 'Laboratório Nexos',
    d: 'Só a equipe vê. O dossiê completo de cada atleta (com PDF e o seu parecer), a visão da assessoria mês a mês e a evolução de todos os alunos lado a lado.',
  },
  { rota: '#/mais', sel: 'a[href="#/financeiro"]', t: 'Financeiro', d: 'Mensalidades, Pix e quem está em dia.' },
  {
    rota: '#/mais',
    sel: 'a[href="#/formularios"]',
    t: 'Formulários',
    d: 'Gere o link da ficha de entrada e mande no WhatsApp. Quem preencher aparece no Hoje para você aprovar.',
  },
  {
    rota: '#/mais',
    sel: 'a[href="#/eventos"]',
    t: 'Eventos',
    d: 'Treinões da Nexos e os alunos inscritos em cada prova.',
  },
  {
    rota: '#/mais',
    sel: 'a[href="#/saude-sistema"]',
    t: 'Saúde do sistema',
    d: 'Erros do app, conexões do Garmin, notificações e avisos automáticos, com botões para resolver.',
  },
  {
    rota: '#/mais',
    sel: 'a[href="#/perfil"]',
    t: 'Perfil e equipe',
    d: 'Sua conta, os treinadores da equipe e as notificações. Ative as notificações para receber os avisos no celular.',
  },
  {
    rota: '#/mais',
    sel: '#mais-tour',
    t: 'Pronto!',
    d: 'Você viu o painel todo. Para rever este tour, é só vir aqui em Mais > Tour pelo painel.',
  },
];
function esperarEl(sel, ms = 2000) {
  return new Promise((ok) => {
    const t0 = Date.now();
    const f = () => {
      const e = document.querySelector(sel);
      if (e && e.getBoundingClientRect().height > 0) return ok(e);
      if (Date.now() - t0 > ms) return ok(null);
      setTimeout(f, 120);
    };
    f();
  });
}
/* tour da demonstração (/demonstracao): quem ainda não é aluno abre e já vê, em poucos passos, como o app funciona.
   Passo sem "sel" aparece no meio da tela, sem destacar nada */
const TOUR_DEMO = [
  {
    rota: '#/',
    t: 'Este é o app da Nexos',
    d: 'Você está vendo o app como o aluno vê, com dados de exemplo. Em um minuto eu mostro onde fica cada coisa. Pode tocar em tudo: nada é salvo.',
  },
  {
    rota: '#/',
    sel: '.hoje-hero',
    t: 'O seu dia',
    d: 'Ao abrir, você vê o treino de hoje, quanto já bebeu de água, há quantas semanas treina sem falhar e os quilômetros do mês.',
  },
  {
    rota: '#/',
    sel: '.hoje-main > .stack',
    t: 'O treino chega pronto',
    d: 'O treinador monta o treino para o seu condicionamento: aquecimento, cada trecho com o ritmo certo e a volta à calma. Terminou, você conta como foi e ele lê no mesmo dia.',
  },
  {
    rota: '#/planilha',
    sel: '#pl-c',
    t: 'Planilha',
    d: 'A semana e o mês inteiros, corrida e força no mesmo lugar. Toque em um dia para abrir o treino.',
  },
  {
    rota: '#/historico',
    sel: '.ov-card,.sec-grid',
    t: 'Evolução',
    d: 'Volume, ritmo, recordes e medalhas. Todo mês sai um relatório com o que você fez e o que vem a seguir.',
  },
  {
    rota: '#/conversa',
    sel: '#f-msg',
    t: 'Treinador',
    d: 'Conversa direta com quem monta o seu treino. Dúvida, dor ou imprevisto na agenda: você escreve aqui e o treino é ajustado.',
  },
  {
    rota: '#/mais',
    sel: '.ob-arco',
    t: 'E muito mais',
    d: 'Mobilidade, yoga para corredores, avaliações, previsão dos seus tempos de prova, conexão com o relógio e a loja da equipe.',
  },
  {
    rota: '#/',
    t: 'Agora é com você',
    d: 'Explore à vontade. Para rever este tour, toque em "Tour" na faixa do alto. Quando quiser começar, é só chamar a gente.',
    fim: true,
  },
];
async function iniciarTour() {
  closeSheet(true);
  let i = 0;
  const ov = document.createElement('div');
  ov.className = 'tour';
  ov.innerHTML = '<div class="tour-luz"></div><div class="tour-box" role="dialog" aria-live="polite"></div>';
  document.body.append(ov);
  const luz = ov.querySelector('.tour-luz'),
    box = ov.querySelector('.tour-box');
  const sair = (feito) => {
    ov.remove();
    window.removeEventListener('resize', pos);
    window.removeEventListener('scroll', pos);
    if (feito && !demo) {
      sb.rpc('nx_tour', { p_estado: 'feito' }).then(
        () => {},
        () => {},
      );
      S.me.tour = 'feito';
    }
    if (location.hash !== '#/') location.hash = '#/';
  };
  // só o que o aluno assinou: passos de corrida ou de força ficam de fora para quem não tem
  const demo = !!window.NX_DEMO && !S.staff;
  if (demo) ov.classList.add('tour-demo');
  const passos = (demo ? TOUR_DEMO : S.staff ? TOUR_STAFF : TOUR_PASSOS)
    .filter((p) => !p.so || faz(p.so))
    .map((p) => ({ ...p, d: typeof p.d === 'function' ? p.d() : p.d }));
  let alvo = null;
  function pos() {
    if (!alvo) {
      // passo sem alvo: escurece a tela toda e deixa a caixa no meio
      if (!passos[i] || passos[i].sel) return;
      Object.assign(luz.style, { left: '50%', top: '50%', width: '0px', height: '0px' });
      box.style.top = Math.max(12, (innerHeight - box.offsetHeight) / 2) + 'px';
      return;
    }
    const r = alvo.getBoundingClientRect(),
      m = 8;
    Object.assign(luz.style, {
      left: r.left - m + 'px',
      top: r.top - m + 'px',
      width: r.width + m * 2 + 'px',
      height: r.height + m * 2 + 'px',
    });
    const bh = box.offsetHeight,
      emBaixo = r.bottom + bh + 24 < innerHeight || r.top < bh + 24;
    box.style.top = (emBaixo ? Math.min(innerHeight - bh - 12, r.bottom + 16) : Math.max(12, r.top - bh - 16)) + 'px';
  }
  async function vai(n) {
    i = n;
    const p = passos[i];
    if (!p) return sair(true);
    if (location.hash !== p.rota && !(p.rota === '#/' && (location.hash === '' || location.hash === '#'))) {
      location.hash = p.rota;
      await new Promise((r) => setTimeout(r, 450));
    }
    box.innerHTML = '<p class="small muted">Carregando…</p>';
    luz.style.opacity = '0';
    alvo = p.sel ? await esperarEl(p.sel) : null;
    if (alvo) orbitaRevelar(alvo);
    if (!alvo && p.sel) {
      if (i < passos.length - 1) return vai(i + 1);
    }
    if (alvo) {
      // alvo mais alto que meia tela: mostra o começo dele (a caixa do tour fica embaixo), em vez do meio
      alvo.scrollIntoView({
        block: alvo.getBoundingClientRect().height > innerHeight * 0.55 ? 'start' : 'center',
        behavior: 'auto',
      });
      await new Promise((r) => setTimeout(r, 380));
    }
    box.innerHTML = `<div class="tour-top"><span class="tour-n">${i + 1} de ${passos.length}</span><button type="button" class="link-btn small" data-t="sair">${p.fim ? 'Explorar o app' : demo ? 'Pular' : 'Sair do tour'}</button></div>
      <b>${p.t}</b><p>${p.d}</p>
      <div class="tour-bts">${i ? '<button type="button" class="btn ghost sm" data-t="volta">Voltar</button>' : '<span></span>'}${p.fim ? '<a class="btn sm" href="/planos/">Quero treinar</a>' : `<button type="button" class="btn sm" data-t="prox">${i === passos.length - 1 ? 'Concluir' : i || !demo ? 'Próximo' : 'Começar'}</button>`}</div>
      <div class="tour-pts">${passos.map((_, j) => `<i class="${j === i ? 'on' : j < i ? 'ok' : ''}"></i>`).join('')}</div>`;
    luz.style.opacity = alvo || !p.sel ? '1' : '0';
    pos();
  }
  window.addEventListener('resize', pos);
  window.addEventListener('scroll', pos, { passive: true });
  ov.onclick = (e) => {
    const b = e.target.closest('[data-t]');
    if (!b) return;
    if (b.dataset.t === 'sair') return sair(false);
    if (b.dataset.t === 'volta') return vai(Math.max(0, i - 1));
    if (b.dataset.t === 'prox') return vai(i + 1);
  };
  vai(0);
}
// convite: aparece uma vez por sessão para quem ainda não fez nem recusou
function convidarTour() {
  if (window.NX_DEMO) {
    if (S.staff || sessionStorage.getItem('nx-demo-tour')) return;
    try {
      sessionStorage.setItem('nx-demo-tour', '1');
    } catch {}
    setTimeout(() => {
      if (!document.querySelector('.tour') && !location.hash.replace('#', '').replace('/', '')) iniciarTour();
    }, 500);
    return;
  }
  if (!S.me || S.me.tour || sessionStorage.getItem('nx-tour-conv')) return; // tour null = ainda não viu esta versão
  setTimeout(() => {
    if (
      !$sheet.hidden ||
      document.querySelector('.tour,.retro,.replay') ||
      location.hash.replace('#', '').replace('/', '')
    )
      return;
    try {
      sessionStorage.setItem('nx-tour-conv', '1');
    } catch {}
    openSheet(
      `<div class="tour-conv"><div class="tour-conv-ic">${I.play}</div><p class="eyebrow">${S.staff ? 'Painel do treinador' : 'Bem-vindo ao app da Nexos'}</p><div class="h2" style="margin-top:4px">${S.staff ? 'Quer conhecer tudo o que o painel faz?' : 'Quer conhecer tudo o que o app faz?'}</div>
      <p class="muted" style="margin-top:8px">${S.staff ? 'Um tour rápido mostrando cada parte: alertas, prontidão da equipe, alerta de carga, sugestões, atletas, mensagens, relatórios e gestão.' : 'Um tour rápido, de 1 minuto, mostrando cada parte: treino do dia, check-in, hidratação, planilha, medalhas, conexão com o relógio e mais.'}</p>
      <button class="btn block" id="tr-sim" style="margin-top:16px">Fazer o tour</button>
      <div class="row" style="gap:8px;margin-top:8px"><button class="btn ghost grow" id="tr-depois">Agora não</button><button class="btn ghost grow" id="tr-nao">Não quero</button></div>
      <p class="tiny dim center" style="margin-top:10px">Você pode fazer o tour quando quiser em Mais > ${S.staff ? 'Tour pelo painel' : 'Tour pelo app'}.</p></div>`,
      (r) => {
        r.querySelector('#tr-sim').onclick = () => iniciarTour();
        r.querySelector('#tr-depois').onclick = () => closeSheet();
        r.querySelector('#tr-nao').onclick = () => {
          sb.rpc('nx_tour', { p_estado: 'recusado' }).then(
            () => {},
            () => {},
          );
          S.me.tour = 'recusado';
          closeSheet();
          toast(`Tudo bem. O tour fica em Mais > ${S.staff ? 'Tour pelo painel' : 'Tour pelo app'}.`);
        };
      },
    );
  }, 1500);
}

/* ---------- recordes pessoais de corrida ---------- */
const DIST_REC = [
  [1, '1 km'],
  [5, '5 km'],
  [10, '10 km'],
  [15, '15 km'],
  [21.0975, 'Meia maratona'],
  [30, '30 km'],
  [42.195, 'Maratona'],
  [50, '50 km'],
  [100, '100 km'],
];
function melhoresDaCorrida(c) {
  const out = {};
  if (!c || c.tipo === 'esteira' || !c.distancia_m || !c.duracao_s) return out;
  // km marcado com salto de GPS ("gps": o relógio devolveu distância de uma vez) não entra em recorde: vira um buraco,
  // e nenhuma soma de km passa por ele
  const sp = (c.parciais || []).filter((p) => !p.parcial && p.seg > 0).map((p) => (p.gps ? null : p.seg));
  DIST_REC.forEach(([d]) => {
    let best = null;
    // distância quebrada (meia, maratona): soma os km inteiros e ajusta pela fração
    const n = Math.floor(d);
    for (let i = 0; i + n <= sp.length; i++) {
      const trecho = sp.slice(i, i + n);
      if (trecho.includes(null)) continue;
      const soma = trecho.reduce((a, b) => a + b, 0);
      if (best == null || soma < best) best = soma;
    }
    if (best != null && n !== d) best = (best * d) / n;
    const dm = d * 1000;
    if (best == null && c.distancia_m >= dm * 0.995 && c.distancia_m <= dm * 1.03)
      best = (c.duracao_s * dm) / c.distancia_m;
    if (best && best / d >= 150) out[d] = Math.round(best); // descarta erro de GPS (mais rápido que 2:30/km)
  });
  return out;
}
/* ---------- card de conquista para os stories: recorde pessoal ou melhor tempo do ano, no dia da corrida ---------- */
// por distância: o melhor de hoje contra o melhor de antes (de sempre e do ano). Recorde pessoal vem antes do melhor do ano.
function conquistasDoDia(corridas, dia_) {
  const ano = dia_.slice(0, 4),
    hoje = {},
    antes = {},
    anoAntes = {};
  corridas.forEach((c) => {
    if (c.tipo === 'esteira' || !ehCorrHist(c)) return;
    const d = isoDia(c.data),
      m = estMeus(c) || {};
    Object.entries(m).forEach(([k, t]) => {
      if (k === '400' || !(t > 0)) return;
      if (d === dia_) {
        if (!hoje[k] || t < hoje[k].t) hoje[k] = { t, id: c.id, data: c.data };
      } else if (d < dia_) {
        if (antes[k] == null || t < antes[k]) antes[k] = t;
        if (d.slice(0, 4) === ano && (anoAntes[k] == null || t < anoAntes[k])) anoAntes[k] = t;
      }
    });
  });
  const out = [];
  EST_DIST.forEach(([k, nome]) => {
    const h = hoje[k];
    if (!h) return;
    if (antes[k] != null && h.t < antes[k])
      out.push({ tipo: 'rp', k, nome, t: h.t, antes: antes[k], id: h.id, data: h.data });
    else if (anoAntes[k] != null && h.t < anoAntes[k])
      out.push({ tipo: 'ano', k, nome, t: h.t, antes: anoAntes[k], id: h.id, data: h.data });
  });
  // a distância mais longa primeiro, e recorde pessoal na frente do melhor do ano
  return out.reverse().sort((a, b) => (a.tipo === b.tipo ? 0 : a.tipo === 'rp' ? -1 : 1));
}
const rpcRelogio = (s) => {
  s = Math.round(s);
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    x = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0');
};
const rpcChave = (r) => `nx-rpc-${r.id}-${r.k}`;
function rpcFechado(r) {
  try {
    return localStorage.getItem(rpcChave(r)) === '1';
  } catch {
    return false;
  }
}
// a imagem do story: sem fundo (PNG transparente, para colar por cima da foto), tempo grande, anterior contra hoje
// cores da fonte do card (a escolha fica guardada no celular)
const RPC_CORES = [
  ['branco', '#ffffff'],
  ['preto', '#0b0d12'],
  ['azul', '#2f6bff'],
  ['dourado', '#f5c451'],
];
function rpcCorSalva() {
  try {
    const c = localStorage.getItem('nx-rpc-cor');
    return RPC_CORES.some(([k]) => k === c) ? c : 'branco';
  } catch {
    return 'branco';
  }
}
async function rpcImagem(r, corNome = 'branco') {
  const cor = (RPC_CORES.find(([k]) => k === corNome) || RPC_CORES[0])[1],
    escuro = corNome === 'preto',
    tom = (a) => {
      const n = parseInt(cor.slice(1), 16);
      return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
    };
  const W = 1080,
    X = 60,
    L = W - 2 * X;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = 1400;
  const g = cv.getContext('2d');
  const rp = r.tipo === 'rp',
    AC = escuro ? (rp ? '#b77a00' : '#2b5bdb') : rp ? '#f5c451' : '#7ea6ff',
    MONO = '"JetBrains Mono", ui-monospace, monospace';
  await Promise.all(
    ['800 100px Unbounded', '600 100px Unbounded', `500 40px ${MONO}`, `700 40px ${MONO}`].map((f) =>
      document.fonts.load(f).catch(() => {}),
    ),
  );
  // sombra leve para ler em cima de qualquer foto
  g.shadowColor = escuro ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.45)';
  g.shadowBlur = 16;
  let y = 40,
    wH = 40;
  try {
    const wm = await new Promise((ok, no) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = no;
      im.src = 'icons/wordmark.svg';
    });
    wH = (wm.height / wm.width) * 230 || 40;
    // a marca na cor escolhida
    const mc = document.createElement('canvas');
    mc.width = 460;
    mc.height = Math.ceil(wH * 2);
    const mg = mc.getContext('2d');
    mg.drawImage(wm, 0, 0, mc.width, mc.height);
    mg.globalCompositeOperation = 'source-in';
    mg.fillStyle = cor;
    mg.fillRect(0, 0, mc.width, mc.height);
    g.drawImage(mc, X, y, 230, wH);
  } catch {}
  const quando = new Date(r.data || Date.now());
  g.fillStyle = tom(0.8);
  g.font = `500 28px ${MONO}`;
  g.textAlign = 'right';
  g.fillText(
    [quando.getDate(), quando.getMonth() + 1].map((n) => String(n).padStart(2, '0')).join('.') +
      '.' +
      quando.getFullYear(),
    W - X,
    y + wH - 4,
  );
  g.textAlign = 'left';
  // rótulo
  y += wH + 120;
  g.fillStyle = AC;
  g.fillRect(X, y - 16, 16, 16);
  g.font = `700 32px ${MONO}`;
  let px = X + 34;
  for (const ch of rp ? 'NOVO RECORDE PESSOAL' : 'MELHOR TEMPO DO ANO') {
    g.fillText(ch, px, y);
    px += g.measureText(ch).width + 4;
  }
  // distância e tempo
  y += 122;
  g.fillStyle = cor;
  g.font = '600 76px Unbounded';
  g.fillText(r.nome.toUpperCase(), X - 4, y);
  const tempo = rpcRelogio(r.t);
  let fs = 300;
  g.font = `800 ${fs}px Unbounded`;
  while (g.measureText(tempo).width > L && fs > 140) g.font = `800 ${(fs -= 10)}px Unbounded`;
  g.fillText(tempo, X - 10, y + fs * 0.92);
  y += fs * 0.92 + 90;
  // barras: anterior contra hoje
  const barra = (yy, frac, cor, rot, val) => {
    g.fillStyle = tom(0.28);
    g.fillRect(X, yy, L, 6);
    g.fillStyle = cor;
    g.fillRect(X, yy, L * frac, 6);
    g.font = `500 26px ${MONO}`;
    g.fillStyle = tom(0.8);
    g.fillText(rot, X, yy - 18);
    g.textAlign = 'right';
    g.fillStyle = cor;
    g.fillText(val, X + L, yy - 18);
    g.textAlign = 'left';
  };
  barra(y, 1, tom(0.7), rp ? 'ANTERIOR' : 'MELHOR DO ANO ANTES', rpcRelogio(r.antes));
  barra(y + 96, r.t / r.antes, AC, 'HOJE', tempo);
  y += 206;
  // linhas de dados
  g.strokeStyle = tom(0.4);
  g.lineWidth = 2;
  const regua = () => {
    g.beginPath();
    g.moveTo(X, y);
    g.lineTo(W - X, y);
    g.stroke();
  };
  const linha = (rot, val, cor) => {
    regua();
    g.font = `500 30px ${MONO}`;
    g.fillStyle = tom(0.8);
    g.fillText(rot, X, y + 62);
    g.font = `700 34px ${MONO}`;
    g.fillStyle = cor || cor;
    g.textAlign = 'right';
    g.fillText(val, W - X, y + 62);
    g.textAlign = 'left';
    y += 96;
  };
  linha('DIFERENÇA', '−' + rpcRelogio(r.antes - r.t), '#5cf09c');
  linha('RITMO', fmtPace(r.t / (+r.k / 1000)).replace('/km', ' /KM'));
  regua();
  // corta a sobra de baixo
  const out = document.createElement('canvas');
  out.width = W;
  out.height = Math.ceil(y + 40);
  out.getContext('2d').drawImage(cv, 0, 0);
  return out;
}
// o card no Hoje: prévia da imagem, compartilhar, baixar, copiar e o X para fechar
function rpcMostrar(box, lista) {
  if (!box) return;
  const vis = lista.filter((r) => !rpcFechado(r));
  if (!vis.length) return (box.innerHTML = '');
  const r = vis[0];
  const rp = r.tipo === 'rp',
    arq = `nexos-${rp ? 'recorde' : 'melhor-do-ano'}-${r.nome.toLowerCase().replace(/\s+/g, '-')}.png`;
  box.innerHTML = `<div class="rpc ${rp ? '' : 'rpc-ano'}">
    <button class="rpc-x" aria-label="Fechar">${I.x || '×'}</button>
    <div class="rpc-prev"><canvas></canvas></div>
    <div class="rpc-txt">
      <span class="rpc-ey"><i></i>${rp ? 'Novo recorde pessoal' : 'Melhor tempo do ano'}</span>
      <b>${esc(r.nome)} em ${rpcRelogio(r.t)}</b>
      <small>${rp ? 'Antes' : 'Melhor do ano antes'} ${rpcRelogio(r.antes)}, ${fmtDurLongo(r.antes - r.t)} mais rápido. Parabéns!</small>
      <div class="rpc-cores" role="radiogroup" aria-label="Cor da fonte"><span>Cor</span>${RPC_CORES.map(([k, c]) => `<button type="button" data-cor="${k}" style="--c:${c}" aria-label="${k}"></button>`).join('')}</div>
      <div class="rpc-bts">
        <button class="btn sm" data-a="share">Compartilhar</button>
        <button class="btn sm ghost" data-a="copy">Copiar</button>
        <button class="btn sm ghost" data-a="down">Baixar</button>
      </div>
      ${vis.length > 1 ? `<p class="rpc-mais">Mais ${vis.length - 1} ${vis.length > 2 ? 'conquistas' : 'conquista'} hoje. Feche este card para ver.</p>` : ''}
    </div>
  </div>`;
  let corNome = rpcCorSalva(),
    pronto;
  const desenhar = () => {
    box.querySelectorAll('[data-cor]').forEach((b) => b.classList.toggle('on', b.dataset.cor === corNome));
    box.querySelector('.rpc-prev').classList.toggle('claro', corNome === 'preto');
    pronto = rpcImagem(r, corNome).then((cv) => {
      const p = box.querySelector('.rpc-prev canvas');
      if (p) {
        p.width = 360;
        p.height = Math.round((360 * cv.height) / cv.width);
        const pg = p.getContext('2d');
        pg.clearRect(0, 0, p.width, p.height);
        pg.drawImage(cv, 0, 0, p.width, p.height);
      }
      return cv;
    });
  };
  desenhar();
  box.querySelectorAll('[data-cor]').forEach(
    (b) =>
      (b.onclick = () => {
        corNome = b.dataset.cor;
        try {
          localStorage.setItem('nx-rpc-cor', corNome);
        } catch {}
        desenhar();
      }),
  );
  const blob = () => pronto.then((cv) => new Promise((ok) => cv.toBlob(ok, 'image/png')));
  box.querySelector('.rpc-x').onclick = () => {
    try {
      localStorage.setItem(rpcChave(r), '1');
    } catch {}
    rpcMostrar(box, lista);
  };
  const baixar = async () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await blob());
    a.download = arq;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  box.querySelector('[data-a="down"]').onclick = () => baixar().catch(() => toast('Não foi possível baixar.', true));
  box.querySelector('[data-a="share"]').onclick = async () => {
    try {
      const file = new File([await blob()], arq, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) return await navigator.share({ files: [file] });
      await baixar();
    } catch (e) {
      if (e.name !== 'AbortError') toast('Não foi possível compartilhar. Use “Baixar”.', true);
    }
  };
  box.querySelector('[data-a="copy"]').onclick = async () => {
    if (!(navigator.clipboard && navigator.clipboard.write && window.ClipboardItem))
      return toast('Este celular não deixa copiar imagem. Use “Compartilhar” ou “Baixar”.', true);
    try {
      // o ClipboardItem nasce na hora do toque (exigência do iPhone); a imagem chega logo depois
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob() })]);
      toast(
        /Android/i.test(navigator.userAgent)
          ? 'Card copiado! No story, abra o texto (Aa) e cole pelo teclado. Se não aparecer, use “Baixar”.'
          : 'Card copiado! No story do Instagram, toque na tela e escolha “Colar”.',
      );
    } catch {
      toast('Não foi possível copiar. Use “Compartilhar” ou “Baixar”.', true);
    }
  };
}

/* ---------- hidratação: copo que enche a cada registro ---------- */
async function aguaStaffHTML(m, doAluno = false) {
  const ini = isoDia(Date.now() - 6 * 864e5);
  const [rows, corr, ses, peso] = await Promise.all([
    sb
      .from('nx_hidratacao')
      .select('dia,ml,meta')
      .eq('aluno_id', m.user_id)
      .gte('dia', ini)
      .then(
        (r) => r.data || [],
        () => [],
      ),
    sb
      .from('nx_corridas')
      .select('data')
      .eq('aluno_id', m.user_id)
      .gte('data', ini)
      .then(
        (r) => r.data || [],
        () => [],
      ),
    sb
      .from('nx_sessoes')
      .select('iniciado_em')
      .eq('aluno_id', m.user_id)
      .gte('iniciado_em', ini)
      .then(
        (r) => r.data || [],
        () => [],
      ),
    m.meta_agua_ml ? Promise.resolve(null) : pesoDoAluno(m.user_id),
  ]);
  const treinou = new Set([...corr.map((c) => isoDia(c.data)), ...ses.map((x) => isoDia(x.iniciado_em))]);
  const dias = Array.from({ length: 7 }, (_, i) => isoDia(Date.now() - (6 - i) * 864e5));
  const metaPadrao = metaAgua(peso, 0, m.meta_agua_ml).ml;
  const D = dias.map((d) => {
    const r = rows.find((x) => x.dia === d);
    const meta = (r && r.meta) || metaPadrao;
    return { d, ml: r ? r.ml : 0, meta, pct: r ? r.ml / meta : 0, t: treinou.has(d) };
  });
  const comReg = D.filter((x) => x.ml > 0),
    media = comReg.length ? comReg.reduce((a, x) => a + Math.min(1.3, x.pct), 0) / comReg.length : null;
  return `<div class="card agua-staff"><div class="row between" style="gap:8px"><b>${AGUA_IC} Hidratação</b><span class="tiny dim">últimos 7 dias</span></div>
    <div class="as-cols">${D.map((x) => `<div class="as-col" title="${fmtCurto(x.d)}: ${fmtL(x.ml)} de ${fmtL(x.meta)}"><div class="as-bar"><i style="height:${Math.min(100, x.pct * 100)}%" class="${x.pct >= 1 ? 'ok' : x.pct >= 0.6 ? '' : 'baixo'}"></i></div><small>${DSEM[dsemIdx(x.d)].slice(0, 3)}</small>${x.t ? '<em title="treinou">•</em>' : '<em></em>'}</div>`).join('')}</div>
    <p class="small muted" style="margin-top:8px">${media == null ? (doAluno ? 'Nenhum registro de água nesta semana.' : 'O aluno ainda não registrou água nesta semana.') : `Média de <b>${Math.round(media * 100)}%</b> da meta nos dias com registro · ${comReg.filter((x) => x.pct >= 1).length} de 7 dias com meta batida.`} O ponto marca os dias com treino.</p>
    ${
      doAluno
        ? '</div>'
        : `<form id="f-agua-meta" class="row" style="gap:8px;margin-top:10px;align-items:flex-end"><label class="field grow" style="margin:0"><span>Meta diária (litros)</span><input class="input" name="l" data-mask="dec" data-int="2" data-casas="1" inputmode="decimal" value="${m.meta_agua_ml ? String(m.meta_agua_ml / 1000).replace('.', ',') : ''}" placeholder="automática: ${fmtL(metaPadrao)} + treino"></label><button class="btn ghost sm">Salvar</button></form>
    <p class="tiny dim" style="margin-top:6px">Automática: ~35 ml por kg, mais ~600 ml por hora de treino do dia. Deixe vazio para usar a automática.</p></div>`
    }`;
}
function bindAguaStaff(m) {
  const f = document.getElementById('f-agua-meta');
  if (!f) return;
  aplicarMascaras(f);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const l = num(f.l.value);
    const ml = l ? Math.round(l * 1000) : null;
    if (ml != null && (ml < 500 || ml > 10000)) return toast('Use uma meta entre 0,5 e 10 litros.', true);
    const { error } = await sb
      .from('nx_membros')
      .update({ meta_agua_ml: ml })
      .eq('org_id', S.org.id)
      .eq('user_id', m.user_id);
    if (error) return toast('Não foi possível salvar.', true);
    m.meta_agua_ml = ml;
    toast(ml ? `Meta de ${fmtL(ml)} salva.` : 'Meta automática.');
  };
}
const PRONT_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h4l3-7 4 14 3-7h4"/></svg>';
const TROFEU_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/></svg>';
const AGUA_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8s6.5 7.2 6.5 11.7a6.5 6.5 0 0 1-13 0C5.5 10 12 2.8 12 2.8z"/></svg>';
const FOGO_IC =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c.6 3.2 3.6 5 4.9 7.9 1.6 3.6.2 8.4-3.4 9.8 1.3-1.6 1.4-3.9.1-5.6-.5 1.4-1.6 2.3-2.9 2.6.8-2.5-.4-5-2.6-6.3.2 2.2-1.4 3.4-2.1 5.1-1 2.4.1 4.8 2 5.9C4.6 19.7 3.6 15 5.7 11.3 7.5 8.2 11.1 6.5 12 2z"/></svg>';
const COPO_SVG = (
  pct,
) => `<svg viewBox="0 0 120 150" class="copo" aria-hidden="true"><defs><linearGradient id="agG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cc8ff"/><stop offset="1" stop-color="#1f6fe0"/></linearGradient><clipPath id="agC"><path d="M15 9H105L95.5 140.5Q95 145 90 145H30Q25 145 24.5 140.5Z"/></clipPath></defs>
  <g clip-path="url(#agC)"><rect width="120" height="150" class="copo-fundo"/><g class="agua-nivel" style="transform:translateY(${(146 - Math.min(1, pct) * 137).toFixed(1)}px)"><path class="onda o2" d="M0 7Q15 1 30 7T60 7T90 7T120 7T150 7T180 7T210 7T240 7V170H0Z"/><path class="onda" d="M0 6Q15 0 30 6T60 6T90 6T120 6T150 6T180 6T210 6T240 6V170H0Z" fill="url(#agG)"/></g></g>
  <path d="M15 9H105L95.5 140.5Q95 145 90 145H30Q25 145 24.5 140.5Z" fill="none" class="copo-borda" stroke-width="3" stroke-linejoin="round"/><path d="M27 22 31 120" class="copo-brilho" stroke-width="4" stroke-linecap="round"/></svg>`;
const fmtL = (ml) => (ml / 1000).toFixed(ml % 1000 === 0 ? 0 : ml % 100 === 0 ? 1 : 2).replace('.', ',') + ' L';
async function pesoDoAluno(alunoId) {
  const av = await sb
    .from('nx_avaliacoes')
    .select('peso')
    .eq('aluno_id', alunoId)
    .not('peso', 'is', null)
    .order('data', { ascending: false })
    .limit(1)
    .then(
      (r) => (r.data || [])[0],
      () => null,
    );
  if (av && +av.peso) return +av.peso;
  const an = await sb
    .from('nx_anamneses')
    .select('respostas')
    .eq('aluno_id', alunoId)
    .order('criado_em', { ascending: false })
    .limit(1)
    .then(
      (r) => (r.data || [])[0],
      () => null,
    );
  const p = an && an.respostas && num(String(an.respostas.peso || ''));
  return p && p > 30 && p < 250 ? p : null;
}
// meta diária: ~35 ml por kg (dia comum) + ~600 ml por hora de treino planejado; o treinador pode fixar a meta
function metaAgua(peso, minTreino, manual) {
  if (manual) return { ml: manual, fonte: 'definida pelo treinador' };
  const base = (peso || 70) * 35,
    extra = ((minTreino || 0) / 60) * 600;
  return {
    ml: Math.round((base + extra) / 50) * 50,
    fonte: `${peso ? Math.round(peso) + ' kg' : 'peso médio'}${minTreino ? ` + treino de ${Math.round(minTreino)} min` : ''}`,
  };
}
async function montarAgua(box, minTreino) {
  if (!box) return;
  const dia_ = isoDia(new Date());
  const [row, peso] = await Promise.all([
    sb
      .from('nx_hidratacao')
      .select('*')
      .eq('aluno_id', S.user.id)
      .eq('dia', dia_)
      .maybeSingle()
      .then(
        (r) => r.data,
        () => null,
      ),
    S.me.meta_agua_ml ? Promise.resolve(null) : pesoDoAluno(S.user.id),
  ]);
  const meta = metaAgua(peso, minTreino, S.me.meta_agua_ml);
  const st = { ml: row ? row.ml : 0, reg: row ? row.registros || [] : [] };
  let salvando = Promise.resolve();
  const desenha = (anim) => {
    const pct = st.ml / meta.ml,
      ok = pct >= 1;
    box.innerHTML = `<div class="agua-card ${ok ? 'cheio' : ''}"><div class="agua-top"><span class="eyebrow">${AGUA_IC} Hidratação</span><span class="tiny dim">${Math.round(pct * 100)}%</span></div>
      <div class="agua-corpo"><div class="copo-wrap">${COPO_SVG(anim ? Math.max(0, pct - 0.0001) : pct)}</div>
        <div class="agua-info"><b>${fmtL(st.ml)}</b><span>de ${fmtL(meta.ml)}</span><small>${ok ? 'Meta batida hoje!' : `Faltam ${fmtL(meta.ml - st.ml)}`}</small><small class="dim">Meta: ${esc(meta.fonte)}</small></div></div>
      <div class="agua-bts"><button type="button" data-ml="200">${AGUA_IC}<b>+200 ml</b><small>copo</small></button><button type="button" data-ml="500">${AGUA_IC}<b>+500 ml</b><small>garrafa</small></button><button type="button" data-ml="outro"><b>Outro</b><small>valor</small></button></div>
      <div class="agua-pe">${st.reg.length ? `<button type="button" class="link-btn tiny agua-desf" id="agua-desf">Desfazer (${st.reg[st.reg.length - 1].ml} ml)</button>` : '<span></span>'}<button type="button" class="link-btn tiny agua-lemb" id="agua-lemb">${S.me.lembrete_agua === false ? 'Lembretes desligados' : `Lembretes: ${AGUA_INT_TXT(S.me.agua_intervalo_min || 60)}`}</button></div></div>`;
    const hh = document.getElementById('hh-agua');
    if (hh) {
      hh.hidden = false;
      hh.innerHTML = `${AGUA_IC}<span>Hidratação: ${ok ? `meta do dia atingida (${fmtL(st.ml)})` : `${fmtL(st.ml)} de ${fmtL(meta.ml)} · ${Math.round(pct * 100)}% da meta`}</span>`;
    }
    if (anim)
      requestAnimationFrame(() => {
        const n = box.querySelector('.agua-nivel');
        if (n) n.style.transform = `translateY(${(146 - Math.min(1, pct) * 137).toFixed(1)}px)`;
      });
  };
  const salvar = () => {
    salvando = salvando.then(() =>
      sb
        .from('nx_hidratacao')
        .upsert(
          {
            org_id: S.org.id,
            aluno_id: S.user.id,
            dia: dia_,
            ml: st.ml,
            meta: meta.ml,
            registros: st.reg.slice(-60),
            atualizado_em: new Date().toISOString(),
          },
          { onConflict: 'aluno_id,dia' },
        )
        .then(({ error }) => {
          if (error) {
            console.error(error);
            toast('Não foi possível salvar a água. Tente de novo.', true);
          }
        }),
    );
  };
  const somar = (ml) => {
    const antes = st.ml / meta.ml;
    st.ml = Math.min(20000, st.ml + ml);
    st.reg.push({ ml, t: new Date().toISOString() });
    const nivel = box.querySelector('.agua-nivel'),
      antesT = nivel ? nivel.style.transform : null;
    desenha(false);
    const n2 = box.querySelector('.agua-nivel');
    if (n2 && antesT) {
      n2.style.transform = antesT;
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          n2.style.transform = `translateY(${(146 - Math.min(1, st.ml / meta.ml) * 137).toFixed(1)}px)`;
        }),
      );
    }
    try {
      navigator.vibrate && navigator.vibrate(12);
    } catch {}
    if (antes < 1 && st.ml / meta.ml >= 1) toast('Meta de água batida! Seu corpo agradece.');
    salvar();
  };
  box.onclick = (e) => {
    const b = e.target.closest('[data-ml]');
    if (b) {
      if (b.dataset.ml !== 'outro') return somar(+b.dataset.ml);
      return openSheet(
        `<div class="h2">Quanto você bebeu?</div><form id="f-agua" style="margin-top:12px"><label class="field"><span>Quantidade (ml)</span><input class="input" name="ml" inputmode="numeric" data-mask="num" data-max="4" placeholder="Ex.: 350" autofocus required></label><div class="chips" style="margin-bottom:12px">${[150, 250, 300, 750, 1000].map((v) => `<button type="button" class="chip" data-v="${v}">${v} ml</button>`).join('')}</div><button class="btn block">Adicionar</button></form>`,
        (r) => {
          const f = r.querySelector('#f-agua');
          aplicarMascaras(f);
          r.querySelectorAll('[data-v]').forEach(
            (c) =>
              (c.onclick = () => {
                closeSheet();
                somar(+c.dataset.v);
              }),
          );
          f.onsubmit = (ev) => {
            ev.preventDefault();
            const v = Math.round(num(f.ml.value) || 0);
            if (v < 20 || v > 3000) return toast('Use de 20 a 3.000 ml.', true);
            closeSheet();
            somar(v);
          };
        },
      );
    }
    if (e.target.closest('#agua-lemb')) return lembretesAguaSheet(() => desenha(false));
    if (e.target.closest('#agua-desf')) {
      const u = st.reg.pop();
      if (u) {
        st.ml = Math.max(0, st.ml - u.ml);
        desenha(false);
        salvar();
      }
    }
  };
  desenha(false);
  S.cache.aguaSomar = somar;
}
// sequência de semanas com pelo menos um treino (a semana atual só conta a favor)
function semanasSeguidas(datas) {
  const sem = new Set(datas.filter(Boolean).map((d) => isoDia(inicioSemana(new Date(d)))));
  let k = isoDia(inicioSemana()),
    n = 0;
  if (!sem.has(k)) k = somaDias(k, -7);
  while (sem.has(k)) {
    n++;
    k = somaDias(k, -7);
  }
  return n;
}

/* relógio pequeno embaixo da data no topo do Hoje: atualiza a cada segundo enquanto a tela está aberta */
const horaRelogio = () =>
  new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
function ligarRelogio() {
  clearInterval(ligarRelogio.t);
  ligarRelogio.t = setInterval(() => {
    const els = document.querySelectorAll('[data-relogio]');
    if (!els.length) return clearInterval(ligarRelogio.t);
    const h = horaRelogio();
    els.forEach((el) => (el.textContent = h));
  }, 1000);
}
/* dayoff:puro:inicio */
// Dicas do Day off do aluno. Mudam conforme a distância até a prova; fora da semana de prova, giram pelo dia.
const DAYOFF_VESPERA = [
  [
    'Coma o que você já conhece',
    'Priorize carboidratos de fácil digestão, como arroz, massa, pão e frutas. Evite comida nova, muita fibra e muita gordura.',
  ],
  ['Beba água ao longo do dia', 'Aos poucos, sem exagerar à noite. Urina clara é um bom sinal.'],
  ['Deixe tudo separado', 'Número, chip, roupa e tênis já usados em treino, e o que vai comer antes da largada.'],
  [
    'Deite cedo',
    'Ansiedade na véspera é normal. Uma noite mais curta hoje pesa pouco, o sono dos dias anteriores é o que mais conta.',
  ],
];
const DAYOFF_PROVA = [
  [
    'Capriche no carboidrato',
    'Aumente um pouco arroz, massa, batata, pão e frutas nas refeições. É a energia que vai para o músculo no dia da prova.',
  ],
  ['Beba água ao longo do dia', 'Aos poucos, com a garrafa por perto.'],
  ['Durma bem', 'As noites antes da véspera são as que mais contam para a prova.'],
  ['Pernas descansadas', 'Nada de treino extra nem caminhada longa. Guarde para a prova.'],
];
const DAYOFF_GERAL = [
  ['Descanso também é treino', 'É no descanso que o corpo se adapta ao que você treinou.'],
  ['Durma bem', 'De 7 a 9 horas de sono. É quando o corpo mais se recupera.'],
  ['Proteína nas refeições', 'Ovo, carne, frango, peixe, feijão ou iogurte ajudam a reparar o músculo.'],
  ['Beba água ao longo do dia', 'Aos poucos, com a garrafa por perto.'],
  [
    'Repõe a energia',
    'Carboidrato nas refeições, como arroz, massa, batata e frutas, repõe o que os treinos gastaram.',
  ],
  ['Se quiser se mexer, bem leve', 'Uma caminhada tranquila ou alongamento, sem cansar.'],
];
function dicasDayOff(diasProva, n) {
  if (diasProva === 1) return DAYOFF_VESPERA.slice();
  if (diasProva === 2 || diasProva === 3) return DAYOFF_PROVA.slice();
  const k = Math.abs(Math.floor(n || 0));
  return [0, 1, 2].map((i) => DAYOFF_GERAL[(k + i * 2) % DAYOFF_GERAL.length]);
}
/* dayoff:puro:fim */

async function alunoHoje() {
  // S.espiar: o dono está vendo a Hoje de um aluno pelos Perfis; não abre avisos nem mexe no relógio
  const espiando = !!S.espiar;
  loading();
  const hoje = isoDia(new Date());
  // tudo o que a tela precisa sai junto numa leva só (antes eram três idas e voltas ao servidor)
  const iniMes = hoje.slice(0, 8) + '01';
  const [treinos, sessoes, , planoSem, cobP, corrSem, provaProx, semNota, histDatas, forcaLib, corrMes] =
    await Promise.all([
      buscarTreinosDoAluno(S.user.id),
      buscarSessoes(S.user.id, 40),
      contarMsgNovas(),
      buscarPlano(S.user.id, hoje, isoDia(Date.now() + 13 * 864e5)).catch(() => []),
      minhaCobrancaPendente().catch(() => null),
      sb
        .from('nx_corridas')
        .select('id,data,tipo,distancia_m,duracao_s,plano_id,titulo,elevacao_m,fc_media,cadencia,rota')
        .eq('aluno_id', S.user.id)
        .gte('data', isoDia(Date.now() - 8 * 864e5))
        .then((r) => (r.data || []).filter(ehCorr))
        .catch(() => []),
      sb
        .from('nx_participacoes')
        .select('*')
        .eq('aluno_id', S.user.id)
        .gte('data', hoje)
        .order('data')
        .limit(1)
        .then((r) => (r.data || [])[0] || null)
        .catch(() => null),
      // corridas que chegaram do relógio sem o check-in (esforço/dor)
      sb
        .from('nx_corridas')
        .select('id,data,tipo,distancia_m,duracao_s,fonte,titulo,comentario')
        .eq('aluno_id', S.user.id)
        .is('rpe', null)
        .gte('data', isoDia(Date.now() - 3 * 864e5))
        .order('data', { ascending: false })
        .limit(1)
        .then((r) => (r.data || [])[0] || null)
        .catch(() => null),
      sb
        .from('nx_corridas')
        .select('data')
        .eq('aluno_id', S.user.id)
        .gte('data', isoDia(Date.now() - 120 * 864e5))
        .then(
          (r) => (r.data || []).map((x) => x.data),
          () => [],
        ),
      sb
        .from('nx_forca_semanas')
        .select('id')
        .eq('aluno_id', S.user.id)
        .eq('semana', isoDia(inicioSemana()))
        .maybeSingle()
        .then((r) => !!r.data)
        .catch(() => false),
      // km do mês, para o card de cima
      sb
        .from('nx_corridas')
        .select('data,tipo,distancia_m')
        .eq('aluno_id', S.user.id)
        .gte('data', iniMes)
        .then((r) => (r.data || []).filter(ehCorr))
        .catch(() => []),
    ]);
  const corrNova = corrSem
    .filter(
      (c) =>
        c.distancia_m &&
        Date.now() - new Date(c.data) < 864e5 &&
        !(() => {
          try {
            return localStorage.getItem('nx-card-' + c.id);
          } catch {
            return 1;
          }
        })(),
    )
    .sort((a, b) => (a.data < b.data ? 1 : -1))[0];
  corrSem.splice(0, corrSem.length, ...corrSem.filter((c) => isoDia(c.data) >= isoDia(inicioSemana())));
  const perfC = perfilCorrida(S.me);
  dockAluno();
  const ativos = treinos.filter((t) => t.ativo);
  const ativSem = [...sessoes, ...corrSem.map((c) => ({ iniciado_em: c.data }))];
  let prox = null;
  const [movHj, avulHj] = forcaLib
    ? await Promise.all([
        buscarMovidos(S.user.id, isoDia(inicioSemana())),
        buscarAvulsos(S.user.id, isoDia(inicioSemana())),
      ])
    : [[], []];
  const doDiaM = forcaLib
    ? ativos.filter((t) => treinoNoDia(t, dsemIdx(hoje), movHj, isoDia(inicioSemana()), avulHj))
    : [];
  let fixoHoje = false;
  if (doDiaM.length) {
    prox =
      doDiaM.find((t) => !sessoes.some((s) => s.treino_id === t.id && isoDia(s.iniciado_em) === hoje)) || doDiaM[0];
    fixoHoje = true;
  }
  // só mostra musculação no Hoje quando há treino marcado para este dia (sem “próximo da sequência”)
  const fC = faz('corrida'),
    fM = faz('musculacao');
  if (!fM) prox = null;
  const muscHoje = sessoes.find((s) => isoDia(s.iniciado_em) === hoje);
  const offCorr = fC && planoSem.some((p) => p.data === hoje && p.tipo === 'folga');
  const offForca = fM && forcaLib && (dispDe(S.me).off_forca || []).includes(dsemIdx(hoje));
  if (offForca) prox = null;
  const corrDoDia = fC ? planoSem.filter((p) => p.data === hoje && !semCorrida(p)) : [];
  const forcaHoje = fC ? planoSem.find((p) => p.data === hoje && p.tipo === 'forca') : null;
  const extraHoje = fC ? planoSem.filter((p) => p.data === hoje && DIA_EXTRA[p.tipo]) : [];
  const proxCorr = fC ? planoSem.find((p) => p.data > hoje && !semCorrida(p)) : null;
  const h = new Date().getHours();
  const saud = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const cardCorr = (p) => {
    const feito = corrSem.find((c) => c.plano_id === p.id);
    const est = estruturaDe(p);
    // o aluno pode recolher o treino; ao abrir o app de novo ele volta a aparecer inteiro
    let oculto = false;
    try {
      oculto = sessionStorage.getItem('nx-hoje-oculto-' + p.id) === '1';
    } catch {}
    return `<div class="card corr-home ${feito ? 'feito' : ''} ${oculto ? 'recolhido' : ''}"><div class="row between" style="gap:8px"><span class="eyebrow">${icCorr(S.me)} Corrida</span><div class="row" style="gap:6px">${feito ? `<span class="tag ok">✓ ${isoDia(feito.data) < p.data ? 'antecipada' : 'feita'}</span>` : ''}<button type="button" class="corr-ocultar" data-ocultar="${p.id}" aria-expanded="${!oculto}">${oculto ? 'Mostrar' : 'Ocultar'}</button></div></div>
      <div class="h3" style="margin-top:4px">${esc(p.titulo || nomeTipo(p.tipo))}</div>
      ${feito ? '' : '<div data-preaq></div>'}
      <div class="corr-det">
      <div style="margin:8px 0 6px">${perfilHTML(est, perfC, true)}</div>
      ${
        est.length
          ? (() => {
              const t = estimaTotal(est, perfC);
              return `<div class="kv-t"><div><span>Tipo</span><b>${esc(nomeTipo(p.tipo))}</b></div><div><span>Distância</span><b>${t.soDist ? '' : '≈ '}${t.km.replace('–', ' a ')}</b></div><div><span>Duração</span><b>${(() => {
                const tt = estimaTotalSeg(est, perfC);
                return tt[0] === tt[1] ? tempoAsp(tt[0]) : `${tempoAsp(tt[0])} a ${tempoAsp(tt[1])}`;
              })()}</b></div></div>
      <ul class="linhas-t">${linhasTreino(est, perfC)}</ul>`;
            })()
          : ''
      }
      ${p.descricao ? `<p class="obs-t"><b>Obs. do treinador:</b> ${esc(p.descricao)}</p>` : ''}
      <div data-sugcalor="${p.id}" data-est="${esc(JSON.stringify(est))}"></div>
      </div>
      <div class="row corr-acoes" style="gap:8px;margin-top:12px;flex-wrap:wrap">${ctBotaoHTML('plano:' + p.id, S.user.id, p.titulo || nomeTipo(p.tipo))}${feito ? `<a class="btn ghost sm" href="#/corrida/${feito.id}">Ver minha corrida</a>` : `<a class="btn sm gps-pri" href="#/gps/${p.id}">${I.play} Treinar pelo celular</a><button class="btn ghost sm" data-reg="${p.id}">${I.plus} Registrar</button>`}<button class="btn ghost sm" data-ver="${p.id}">Ver passos</button></div></div>`;
  };
  const cardMusc = prox
    ? muscHoje
      ? `<div class="card wcard feito" style="display:flex"><div class="wletter">✓</div><div class="grow"><span class="eyebrow">Musculação</span><div class="h3" style="margin-top:2px">${esc(muscHoje.treino_titulo || 'Treino')} feito</div><div class="small muted">${fixoHoje ? 'Bom trabalho! Treino do dia concluído.' : 'Próximo da sequência: ' + esc(prox.titulo)}</div></div></div>`
      : `<a class="card tap wcard" href="#/treino/${prox.id}" style="display:flex"><div class="wletter">${esc(letraTreino(prox, ativos.indexOf(prox)))}</div><div class="grow"><span class="eyebrow">Musculação · ${fixoHoje ? 'treino de hoje' : 'próximo da sequência'}</span><div class="h3" style="margin-top:2px">${esc(prox.titulo)}</div>${prox.foco ? `<div class="small muted">${esc(prox.foco)}</div>` : ''}<div class="meta"><span class="tag">${prox.nx_treino_itens.length} exercícios</span></div></div><span class="go">${I.play}</span></a>`
    : '';
  const descanso = !corrDoDia.length && !cardMusc && !forcaHoje && !extraHoje.length;
  // dias até a próxima prova (marcada nos eventos ou na planilha), para as dicas do Day off
  const provaPlan = fC ? planoSem.find((p) => p.tipo === 'prova' && p.data > hoje) : null;
  const diasProvaHoje = [provaProx && provaProx.data, provaPlan && provaPlan.data]
    .filter((d) => d && d > hoje)
    .map((d) => Math.round((dia(d) - dia(hoje)) / 864e5))
    .sort((a, b) => a - b)[0];
  const offPlano = fC ? planoSem.find((p) => p.data === hoje && p.tipo === 'folga') : null;
  const offObs = offPlano && offPlano.descricao ? offPlano.descricao : '';
  const dicasOffHTML = `<ol class="dayoff-l">${dicasDayOff(diasProvaHoje, Math.round(dia(hoje) / 864e5))
    .map(([t, x]) => `<li><b>${esc(t)}</b><span>${esc(x)}</span></li>`)
    .join('')}</ol>`;
  const resumoDia = (() => {
    if (descanso) return 'Dia de descanso.';
    const itens = [
      ...corrDoDia.map((p) => ({ n: p.titulo || nomeTipo(p.tipo), ok: !!corrSem.find((c) => c.plano_id === p.id) })),
      ...(prox && fixoHoje ? [{ n: prox.titulo + ' (força)', ok: !!muscHoje }] : []),
      ...(forcaHoje ? [{ n: 'força', ok: false }] : []),
    ];
    if (!itens.length) return 'Sem treino marcado para hoje.';
    if (itens.every((x) => x.ok)) return itens.length > 1 ? 'Treinos do dia concluídos.' : 'Treino do dia concluído.';
    const falta = itens.filter((x) => !x.ok).map((x) => x.n);
    return (itens.some((x) => x.ok) ? 'Falta hoje: ' : 'Hoje: ') + falta.join(' + ') + '.';
  })();
  const seq = semanasSeguidas([...sessoes.map((x) => x.iniciado_em), ...histDatas]);
  const kmSem = corrSem.reduce((a, c) => a + (+c.distancia_m || 0), 0) / 1000;
  const kmMes = corrMes.reduce((a, c) => a + (+c.distancia_m || 0), 0) / 1000;
  const nTreinosMes = sessoes.filter((x) => isoDia(x.iniciado_em) >= iniMes).length;
  const minTreinoHoje =
    (corrDoDia.length
      ? corrDoDia.reduce((a, p) => {
          const tt = estimaTotalSeg(estruturaDe(p), perfC);
          return a + (tt[0] + tt[1]) / 2 / 60;
        }, 0)
      : 0) + (prox ? 60 : 0);
  const prev5 = fC && perfC.vdot ? tempoPorVdot(perfC.vdot, 5000) : null;
  const pend = [
    cartaoCobrancaHTML(cobP),
    semNota
      ? `<button class="list-item msg-row termo-row" id="termo-corr" style="width:100%;text-align:left"><span class="ativ-ic">${icCorr(S.me)}</span><div class="grow"><b>Como foi ${comArtigo(semNota)} de ${isoDia(semNota.data) === hoje ? 'hoje' : isoDia(semNota.data) === isoDia(Date.now() - 864e5) ? 'ontem' : fmtDiaSem(isoDia(semNota.data)).split(',')[0].toLowerCase()}?</b><div class="small muted">${resumoAtiv(semNota)} · leva 10 segundos responder</div></div>${I.chev}</button>`
      : '',
    S.cache.msgNovas
      ? `<a class="list-item msg-row" href="#/conversa"><span class="ativ-ic">${I.feed}</span><div class="grow"><b>${S.cache.msgNovas === 1 ? 'Nova mensagem' : S.cache.msgNovas + ' novas mensagens'} do treinador</b><div class="small muted">Toque para ler e responder</div></div><i class="cv-n">${S.cache.msgNovas}</i></a>`
      : '',
    cartaoPushHTML(),
    !S.me.foto_url && !(Date.now() < (+store.get('nx-foto-adiada') || 0))
      ? `<div class="list-item" id="foto-pend" style="align-items:flex-start"><span class="ativ-ic">${I.cam}</span><div class="grow"><b>Coloque sua foto</b><div class="small muted">Assim seu treinador e a equipe reconhecem você.</div><div class="row" style="gap:12px;margin-top:10px"><button class="btn sm" id="foto-env">Enviar foto</button><button class="link-btn small" id="foto-x">Agora não</button></div></div></div>`
      : '',
  ]
    .filter(Boolean)
    .join('');
  $app.innerHTML = `
    <div class="top"><div class="top-brand"><img src="${LOGO.s()}" alt=""></div><div class="top-acoes">${sinoHTML()}<a class="perfil-btn" href="#/perfil">${I.user}<span>Editar perfil</span></a></div></div>
    <div id="cham-ativa"></div><div id="agenda-hoje"></div><div id="mural-hoje"></div>
    <section class="hoje-hero${S.me.capa_url ? ' com-capa' : ''}"${capaEstilo(S.me)}>
      <div class="hh-top"><span class="hh-quando"><span class="hh-data">${fmtDiaSem(hoje)}</span><span class="hh-relogio" data-relogio>${horaRelogio()}</span></span><div class="row" style="gap:8px"><button type="button" class="hh-btn hh-capa" id="hh-capa" aria-label="Foto de capa">${I.cam}</button><a class="hh-btn" href="#/conversa" aria-label="Falar com o treinador">${I.feed}${S.cache.msgNovas ? `<i>${S.cache.msgNovas}</i>` : ''}</a><a class="top-foto" href="#/perfil" aria-label="Meu perfil">${fotoHTML(S.me)}</a></div></div>
      <h1>${saud}, ${esc(firstName(S.me.nome) || 'atleta')}</h1>
      <p>${resumoDia}</p><p class="hh-agua" id="hh-agua" hidden></p>
      <div class="hh-stats">
        <div><span class="hh-ic fogo vivo">${FOGO_IC}</span><span><b>${seq}</b> ${seq === 1 ? 'semana' : 'semanas'}<small>em sequência</small></span></div>
        ${fC ? `<div class="hh-mes"><span class="hh-pista${kmMes ? '' : ' parado'}" aria-hidden="true">${bonecoCorre(S.me.sexo === 'F')}</span><span><b>${kmMes ? f1(kmMes) : '0'}</b> km<small>neste mês</small></span></div>` : `<div><span class="hh-ic">${FORCA_IC}</span><span><b>${nTreinosMes}</b> ${nTreinosMes === 1 ? 'treino' : 'treinos'}<small>neste mês</small></span></div>`}
      </div>
    </section>
    <div id="gps-pend"></div>
    <div id="atend-hoje" class="atend-hoje"></div>
    <div class="hoje-grid"><div class="hoje-main">
    ${S.me.sexo === 'F' ? faseVidaCardHTML(S.me, false) : ''}
    ${fC ? '<div id="calor-hoje"></div>' : ''}
    <div id="hx-hoje"></div>
    <div id="momentos" class="stack mom-box"></div>
    <div id="pend-sec" ${pend ? '' : 'hidden'}><p class="sec-lbl">A preencher <i></i></p><div class="stack" id="pend"><div id="falta-pend"></div><div id="pront-pend"></div><div id="ck-pend"></div><div id="sm-pend"></div>${pend}<div id="auto-hoje"></div><div id="rel-pend"></div><div id="reav-pend"></div><div id="sat-pend"></div></div></div>
    <div id="desafio-box"></div>
    <div id="meta-hoje"></div>
    ${fC ? '<div id="tenis-hoje"></div>' : ''}
    <p class="sec-lbl" id="hoje-treino-lbl">${descanso ? 'Hoje' : 'Treino de hoje'}</p>
    <div class="stack">
      ${forcaHoje ? `<div class="card wcard dia-forca" style="display:flex"><div class="wletter fo">${FORCA_IC}</div><div class="grow"><span class="eyebrow">Definido pelo treinador</span><div class="h3" style="margin-top:2px">Hoje é dia de força</div><div class="small">${forcaHoje.descricao ? esc(forcaHoje.descricao) : 'Treino de força por sua conta. Hoje não tem corrida.'}</div></div></div>` : ''}
      ${extraHoje
        .map((p) => {
          const x = DIA_EXTRA[p.tipo];
          if (p.tipo === 'alongamento')
            return `<a class="card wcard dia-forca dia-al tap" href="#/alongamento/${p.id}" style="display:flex;color:inherit"><div class="wletter fo al">${x.ic}</div><div class="grow"><span class="eyebrow">Definido pelo treinador</span><div class="h3" style="margin-top:2px">${esc(p.titulo || 'Sessão de alongamento')}</div><div class="small">${alItens(p).length} alongamentos guiados · cerca de ${alMinutos(alItens(p))} min${p.descricao ? '. ' + esc(p.descricao) : ''}</div><span class="btn sm" style="margin-top:10px;display:inline-flex">Começar a sessão</span></div></a>`;
          const txt =
            p.tipo === 'caminhada'
              ? `${p.duracao_min ? `${p.duracao_min} min de caminhada.` : 'Caminhada.'} ${p.descricao ? esc(p.descricao) : 'Hoje não tem corrida.'}`
              : `${p.duracao_min ? `${p.duracao_min} min de pedal. ` : ''}${p.descricao ? esc(p.descricao) : 'Pedal por sua conta. Hoje não tem corrida.'}`;
          // caminhada: o aluno faz pelo celular (cronômetro dos minutos, na rua ou na esteira) ou registra
          const feitoC = p.tipo === 'caminhada' && corrSem.find((c) => c.plano_id === p.id);
          const acoesC =
            p.tipo === 'caminhada' && caminhadaFazivel(p)
              ? `<div class="row corr-acoes" style="gap:8px;margin-top:10px;flex-wrap:wrap">${
                  feitoC
                    ? `<a class="btn ghost sm" href="#/corrida/${feitoC.id}">${I.check} Feita · ver</a>`
                    : `<a class="btn sm gps-pri" href="#/gps/${p.id}/esteira">${GPS_IC.esteira} Na esteira</a><a class="btn sm gps-pri" href="#/gps/${p.id}">${I.play} Na rua</a><button class="btn ghost sm" data-reg="${p.id}">${I.plus} Registrar</button>`
                }</div>`
              : '';
          return `<div class="card wcard dia-forca dia-${x.cls}" style="display:flex"><div class="wletter fo ${x.cls}">${x.ic}</div><div class="grow"><span class="eyebrow">Definido pelo treinador</span><div class="h3" style="margin-top:2px">Hoje é dia de ${x.nome.toLowerCase()}</div><div class="small">${txt}</div>${acoesC}</div></div>`;
        })
        .join('')}
      ${corrDoDia.map(cardCorr).join('')}
      ${cardMusc}
      ${
        descanso
          ? `<div class="card wcard dayoff" style="display:flex"><div class="wletter off">${OFF_IC}</div><div class="grow"><span class="eyebrow">Day off${offCorr || offForca ? ' · definido pelo treinador' : ''}</span><div class="h3" style="margin-top:2px">${diasProvaHoje === 1 ? 'Descanso na véspera da prova' : 'Hoje é dia de descanso'}</div>${proxCorr ? `<div class="meta"><span class="tag">Próximo: ${esc(proxCorr.titulo || nomeTipo(proxCorr.tipo))}</span></div>` : ''}</div>${offObs ? `<p class="obs-t dayoff-obs"><b>Obs. do treinador:</b> ${esc(offObs)}</p>` : ''}${dicasOffHTML}</div>`
          : ''
      }
    </div>
    <div id="rec-box"></div>
    <div id="agua-slot-m" class="agua-slot-m"></div>
    <div id="medit-hoje"></div>
    ${corrNova ? `<button class="card-cta" id="card-nova" style="margin-top:12px"><span class="card-cta-ic">${I.cam}</span><div class="grow" style="text-align:left"><b>Corrida de ${fmtKm(corrNova.distancia_m, 1)} registrada!</b><span class="small">Gere o card e poste no seu story</span></div>${I.chev}</button>` : ''}
    <div id="ciclo-box"></div>
    </div><div class="hoje-side">
    <p class="sec-lbl hide-desk">Seus números</p>
    <div id="agua-box" class="agua-box"></div>
    <div class="hoje-tiles">
      ${fC && provaProx ? `<a class="tile tap" href="#/eventos/minhas"><span class="tile-l">${icT(I.flag)}Próxima prova</span><b>${provaProx.data === hoje ? 'Hoje!' : `${Math.round((dia(provaProx.data) - dia(hoje)) / 864e5)} <small>${Math.round((dia(provaProx.data) - dia(hoje)) / 864e5) === 1 ? 'dia' : 'dias'}</small>`}</b><small class="ellip">${esc(provaProx.titulo)}</small></a>` : ''}
      ${prev5 ? `<a class="tile tap" href="#/historico/previsoes"><span class="tile-l">${I.hist}Previsão 5 km</span><b>${fmtDurLongo(Math.round(prev5))}</b><small>pelo seu último teste</small></a>` : ''}
      ${fM ? '<div class="tile" id="fase-tile" hidden></div>' : ''}
      ${fC ? `<a class="tile tap" href="#/planilha"><span class="tile-l">${icCorr(S.me)}Semana</span><b>${corrSem.length} <small>${corrSem.length === 1 ? 'corrida' : 'corridas'}</small></b><small>${kmSem ? f1(kmSem) + ' km' : 'nenhuma ainda'}</small></a>` : ''}
    </div>
    <div class="semana-comp" style="margin-top:12px">${freqSemanaHTML(
      ativSem.map((x) => x.iniciado_em),
      'Sua semana',
    )}</div>
    </div></div>
    <button class="fab-reg mini" id="fab-reg" aria-label="Registrar">${I.plus}</button>`;
  orbitaHoje({
    planoSem,
    corrSem,
    corrDoDia,
    prox,
    descanso,
    sessoes,
    // musculação marcada para um dia (desta semana com as trocas de dia; das próximas, pelos dias fixos)
    forcaDia: (d) => {
      if (!fM || !forcaLib || (dispDe(S.me).off_forca || []).includes(dsemIdx(d))) return null;
      const sem = isoDia(inicioSemana(dia(d))),
        esta = sem === isoDia(inicioSemana());
      return ativos.find((t) => treinoNoDia(t, dsemIdx(d), esta ? movHj : [], sem, esta ? avulHj : [])) || null;
    },
  });
  ligarRelogio();
  cartaoChamadaAtiva();
  cartaoAgenda().catch(() => {});
  cartaoMural().catch(() => {});
  atendimentoHoje().catch(() => {});
  mobAquecPreencher($app).catch(() => {});
  hxaFaixas($app).catch(() => {});
  gpsPendenteCard(document.getElementById('gps-pend')).catch(() => {});
  gpsSemDestaqueGarmin($app);
  const pendSec = document.getElementById('pend-sec');
  const mostrarPend = () => {
    if (pendSec) pendSec.hidden = !document.querySelector('#pend .card,#pend .list-item,#pend .auto-aluno');
  };
  // Check-up do Corredor enviado pelo treinador e ainda não respondido
  sb.from('nx_checkups')
    .select('id,ciclo,fase')
    .eq('aluno_id', S.user.id)
    .eq('status', 'pedido')
    .then(
      ({ data }) => {
        const b = document.getElementById('ck-pend');
        if (!b || !data || !data.length) return;
        b.innerHTML = data
          .map(
            (r) =>
              `<a class="list-item" href="#/checkup/responder/${r.id}" style="color:inherit"><span class="ativ-ic">${I.check}</span><div class="grow"><b>Check-up do Corredor</b><div class="small muted">Seu treinador enviou os testes de ${CK_NOME_FASE[r.fase]} (${esc(r.ciclo)}). Toque para ver como fazer.</div></div>${I.chev}</a>`,
          )
          .join('');
        const ps = document.getElementById('pend-sec');
        if (ps) ps.hidden = false;
      },
      () => {},
    );
  // Saúde da mulher: pede a triagem de energia até ela responder (e de novo depois de 90 dias)
  if (!S.staff && S.me.sexo === 'F')
    smBuscar(S.user.id).then((row) => {
      const en = row && row.energia;
      if (en && smDiasDesde(en.em) <= 90) return;
      const b = document.getElementById('sm-pend');
      if (!b) return;
      b.innerHTML = `<a class="list-item" href="#/mulher/energia" style="color:inherit"><span class="ativ-ic">${FV_IC}</span><div class="grow"><b>${en ? 'Hora de refazer a triagem de saúde da mulher' : 'Triagem de saúde da mulher'}</b><div class="small muted">8 perguntas rápidas sobre energia, ciclo e alimentação. Leva 2 minutos e ajuda seu treinador a cuidar melhor de você.</div></div>${I.chev}</a>`;
      const ps = document.getElementById('pend-sec');
      if (ps) ps.hidden = false;
    });
  {
    const ab = document.getElementById('agua-box'),
      sm = document.getElementById('agua-slot-m');
    if (ab && sm && !matchMedia('(min-width:900px)').matches) sm.appendChild(ab);
  }
  // meditação: convite do dia (fecha até amanhã)
  meditHojeCard(document.getElementById('medit-hoje'));
  // check-in do dia: aparece o dia todo, até a pessoa responder (o mesmo vale para os lembretes)
  {
    if (!S.staff)
      sb.from('nx_prontidao')
        .select('id')
        .eq('aluno_id', S.user.id)
        .eq('dia', hoje)
        .maybeSingle()
        .then(({ data }) => {
          const b = document.getElementById('pront-pend');
          if (!b || data) return;
          b.innerHTML = prontCardHTML();
          const ps = document.getElementById('pend-sec');
          if (ps) ps.hidden = false;
          b.querySelector('#pront-abrir').onclick = () =>
            abrirProntidao(() => {
              b.innerHTML = '';
              mostrarPend();
            });
        })
        .catch(() => {});
  }
  if (fC)
    sb.from('nx_corridas')
      .select('id,data,tipo,distancia_m,duracao_s,parciais,est')
      .eq('aluno_id', S.user.id)
      .lte('data', new Date(Date.now() + 864e5).toISOString())
      .order('data', { ascending: false })
      .limit(600)
      .then(({ data }) => rpcMostrar(document.getElementById('rec-box'), conquistasDoDia(data || [], hoje)))
      .catch((e) => console.error(e));
  momentosHoje(document.getElementById('momentos'), perfC, provaProx).catch((e) => console.error(e));
  // a leitura do tempo sugere o treino só enquanto ele não foi feito; com todas as corridas do dia feitas, não sugere mais
  if (fC) {
    const corrPend = corrDoDia.filter((p) => !corrSem.find((c) => c.plano_id === p.id));
    calorHoje(document.getElementById('calor-hoje'), corrPend[0], corrDoDia.length > 0 && !corrPend.length);
    calorSugAluno(
      corrPend.map((p) => p.id),
      perfC,
    ).catch((e) => console.error(e));
  }
  convidarTour();
  if (fC)
    processarTestes(S.me)
      .then((r) => {
        // o teste chegou: as zonas mudam quando o treinador conferir e confirmar
        const x = (r || []).find((y) => y.r);
        if (!x) return;
        try {
          if (localStorage.getItem('nx-teste-' + x.c.id)) return;
          localStorage.setItem('nx-teste-' + x.c.id, '1');
        } catch {}
        toast(`Seu ${TESTE_NOME[x.tipo] || 'teste'} chegou. Seu treinador vai conferir e atualizar as suas zonas.`);
      })
      .catch(() => {});
  montarAgua(document.getElementById('agua-box'), minTreinoHoje).catch((e) => console.error(e));
  if (fM)
    faseDaSemana(S.user.id, isoDia(inicioSemana()))
      .then((f) => {
        const t = document.getElementById('fase-tile');
        if (!t || !FASES_F[f]) return;
        const x = FASES_F[f];
        t.hidden = false;
        t.style.setProperty('--fc', x.cor);
        t.classList.add('tile-fase');
        t.innerHTML = `<span class="tile-l">${FORCA_IC}Força</span><b>${x.n}</b><small>${x.reps}</small>`;
      })
      .catch(() => {});
  if (fC)
    sb.from('nx_integracoes')
      .select('id')
      .eq('user_id', S.user.id)
      .limit(1)
      .then(({ data }) => {
        if (data && data.length) return;
        const b = document.getElementById('rel-pend');
        if (!b || store.get('nx-rel-pend-off', false)) return;
        b.innerHTML = `<a class="list-item msg-row" href="#/conexoes"><span class="ativ-ic">${I.hist}</span><div class="grow"><b>Conecte o seu relógio</b><div class="small muted">Garmin e outras marcas: as corridas chegam sozinhas</div></div>${I.chev}</a>`;
        mostrarPend();
      })
      .catch(() => {});
  document.getElementById('fab-reg').onclick = () =>
    openSheet(
      `<p class="eyebrow">Registrar</p><div class="stack" style="margin-top:12px">
      ${
        fC
          ? `<a class="pag-op" href="#/gps" data-close><span class="ativ-ic">${I.play}</span><div class="grow"><b>Treinar pelo celular</b><small>Na rua (GPS) ou na esteira</small></div>${I.chev}</a>
      <button class="pag-op" data-r="corr"><span class="ativ-ic">${icCorr(S.me)}</span><div class="grow"><b>Registrar uma corrida</b><small>Distância, tempo e como foi</small></div>${I.chev}</button>`
          : ''
      }
      <a class="pag-op" href="#/conversa" data-close><span class="ativ-ic">${I.feed}</span><div class="grow"><b>Falar com o treinador</b><small>Dor, dúvida ou recado</small></div>${I.chev}</a></div>`,
      (r) => {
        r.onclick = (e) => {
          if (e.target.closest('a[data-close]')) return closeSheet(true);
          const b = e.target.closest('[data-r]');
          if (!b) return;
          if (b.dataset.r === 'corr') {
            closeSheet();
            registrarCorrida(S.user.id, () => alunoHoje());
          }
        };
      },
    );
  bindCartaoPush();
  const fEnv = document.getElementById('foto-env');
  desafioCard(document.getElementById('desafio-box'));
  atualizarSino();
  metaAtual(S.user.id, S.me).then(
    (dm) => {
      const bx = document.getElementById('meta-hoje');
      if (bx && dm.meta) bx.innerHTML = metaCardHTML(dm, { compacto: true });
    },
    () => {},
  );
  pesquisaSatisfacao(document.getElementById('sat-pend'));
  tnAvisoHoje().catch(() => {});
  // reavaliação física: avisa o aluno quando a data marcada já passou e ainda não houve avaliação nova
  sb.from('nx_avaliacoes')
    .select('data,proxima')
    .eq('aluno_id', S.user.id)
    .order('data', { ascending: false })
    .limit(1)
    .then(
      (r) => {
        const av = (r.data || [])[0],
          bx = document.getElementById('reav-pend');
        if (!bx || !av || !av.proxima || av.proxima >= hojeISO()) return;
        bx.innerHTML = `<a class="list-item" href="#/conversa" style="color:inherit"><span class="ativ-ic">${I.cal}</span><div class="grow"><b>Hora da reavaliação física</b><div class="small muted">Estava marcada para ${fmtCurto(av.proxima)}. Combine o dia com seu treinador.</div></div>${I.chev}</a>`;
        const sec = document.getElementById('pend-sec');
        if (sec) sec.hidden = false;
      },
      () => {},
    );
  faltasPendentes();
  if (fEnv) {
    fEnv.onclick = () =>
      trocarFoto(() => {
        const c = document.getElementById('foto-pend');
        if (c) c.remove();
      });
    document.getElementById('foto-x').onclick = () => {
      store.set('nx-foto-adiada', Date.now() + 7 * 864e5);
      document.getElementById('foto-pend').remove();
    };
  }
  $app.onclick = (e) => {
    const oc = e.target.closest('[data-ocultar]');
    if (oc) {
      const card = oc.closest('.corr-home'),
        fecha = !card.classList.contains('recolhido');
      card.classList.toggle('recolhido', fecha);
      oc.textContent = fecha ? 'Mostrar' : 'Ocultar';
      oc.setAttribute('aria-expanded', String(!fecha));
      try {
        if (fecha) sessionStorage.setItem('nx-hoje-oculto-' + oc.dataset.ocultar, '1');
        else sessionStorage.removeItem('nx-hoje-oculto-' + oc.dataset.ocultar);
      } catch {}
      return;
    }
    const r = e.target.closest('[data-reg]');
    if (r) return registrarCorrida(S.user.id, () => alunoHoje());
    const v = e.target.closest('[data-ver]');
    if (v) {
      const p = corrDoDia.find((x) => x.id === v.dataset.ver);
      return verTreinoPlanilha(
        p,
        perfC,
        corrSem.find((c) => c.plano_id === p.id),
      );
    }
  };
  const rh = document.getElementById('reg-home');
  if (rh) rh.onclick = () => registrarCorrida(S.user.id, () => alunoHoje());
  const cn = document.getElementById('card-nova');
  if (cn)
    cn.onclick = async () => {
      let c = corrNova,
        plano = null;
      try {
        const { data: full } = await sb.from('nx_corridas').select('*').eq('id', corrNova.id).maybeSingle();
        if (full) c = full;
        if (c.plano_id)
          plano = (await sb.from('nx_plano_corrida').select('*').eq('id', c.plano_id).maybeSingle()).data || null;
      } catch {}
      abrirCardCorrida(c, plano);
    };
  const tc = document.getElementById('termo-corr');
  if (tc) tc.onclick = () => termometroCorrida(semNota, () => alunoHoje());
  let jaAvisou = true;
  try {
    jaAvisou = !!(
      semNota &&
      (localStorage.getItem('nx-pop-' + semNota.id) || sessionStorage.getItem('nx-pop-' + semNota.id))
    );
  } catch {}
  if (semNota && !jaAvisou && !espiando)
    setTimeout(() => {
      if (location.hash && location.hash !== '#/') return;
      try {
        sessionStorage.setItem('nx-pop-' + semNota.id, '1');
      } catch {}
      const c = semNota;
      const quandoC =
        isoDia(c.data) === hoje
          ? 'hoje'
          : isoDia(c.data) === isoDia(Date.now() - 864e5)
            ? 'ontem'
            : fmtDiaSem(isoDia(c.data)).split(',')[0].toLowerCase();
      openSheet(
        `<div class="center"><div class="chegou-ic">${I.check}</div>
      <p class="eyebrow" style="margin-top:12px">${c.fonte === 'garmin' ? 'Treino carregado do Garmin' : 'Treino registrado'}</p>
      <div class="h2" style="margin-top:4px">${ehCorr(c) && c.tipo !== 'caminhada' ? 'Sua corrida' : c.tipo === 'caminhada' ? 'Sua caminhada' : c.tipo === 'forca' ? 'Seu treino de força' : c.tipo === 'bike' ? 'Seu pedal' : c.tipo === 'natacao' ? 'Sua natação' : 'Sua atividade'} de ${quandoC} foi concluída</div></div>
      <div class="mini-stats" style="margin-top:16px">${comDist(c) ? `<div><b>${fmtKm(c.distancia_m, 1)}</b><span>distância</span></div>` : ''}${c.duracao_s ? `<div><b>${fmtDur(c.duracao_s)}</b><span>tempo</span></div>` : ''}${comDist(c) && ehCorr(c) && c.duracao_s ? `<div><b>${fmtPace(paceDe(c))}</b><span>pace</span></div>` : ''}</div>
      <p class="small muted center" style="margin-top:16px">Quer comentar como foi o treino? Seu treinador usa isso para ajustar os próximos.</p>
      <button class="btn block" id="pop-sim" style="margin-top:16px">Comentar o treino</button>
      <button class="btn ghost block" id="pop-nao" style="margin-top:8px">Agora não</button>`,
        (r) => {
          r.querySelector('#pop-sim').onclick = () => {
            closeSheet();
            termometroCorrida(c, () => alunoHoje());
          };
          r.querySelector('#pop-nao').onclick = () => {
            try {
              localStorage.setItem('nx-pop-' + c.id, '1');
            } catch {}
            closeSheet();
          };
        },
      );
    }, 500);
  if (S.me.sexo === 'F')
    buscarCiclo(S.user.id)
      .then((c) => {
        const bx = document.getElementById('ciclo-box');
        if (!bx) return;
        if (!c) {
          if (store.get('nx_ciclo_conv', false)) return;
          bx.innerHTML = `<div class="ciclo-l ciclo-conv" style="--cf:#e85d75"><i></i><span class="grow"><b>Ciclo menstrual</b> · ajuste o treino a cada fase</span><button type="button" class="link-btn small" id="cic-at">Ativar</button><button type="button" class="link-btn small" id="cic-nao" style="color:var(--dim)">Agora não</button></div>`;
          bx.querySelector('#cic-at').onclick = () => ativarCiclo(() => alunoHoje());
          bx.querySelector('#cic-nao').onclick = () => {
            store.set('nx_ciclo_conv', true);
            bx.innerHTML = '';
          };
          return;
        }
        bx.innerHTML = cicloLinhaHTML(c, false);
        const b = bx.querySelector('.btn-ciclo');
        if (b)
          b.onclick = () => {
            location.hash = '#/ciclo';
          };
      })
      .catch(() => {});
  if (fC && planoSem.length && !espiando)
    sb.from('nx_integracoes')
      .select('provedor,escopo')
      .eq('user_id', S.user.id)
      .in('provedor', ['garmin', 'intervals'])
      .then(
        ({ data }) => {
          if ((data || []).some((i) => i.provedor === 'garmin' || icuEscreve(i)))
            sincronizarGarmin(S.user.id, planoSem, perfC, false);
        },
        () => {},
      );
  const pp = document.getElementById('pagar-pix');
  if (pp) pp.onclick = () => pagarComPix(cobP);
  const mc = document.getElementById('mandar-comp');
  if (mc) mc.onclick = () => enviarComprovanteDepois(cobP);
  // oferta de cobrança automática feita pelo treinador
  assinaturaDoAluno(S.user.id)
    .then((a) => {
      const box = document.getElementById('auto-hoje');
      if (box && a) {
        box.innerHTML = autoAlunoHTML(a);
        bindAutoAluno(a);
        const ps = document.getElementById('pend-sec');
        if (ps && box.innerHTML.trim()) ps.hidden = false;
      }
    })
    .catch(() => {});
}

// check-in em dois passos: primeiro o esforço (tela cheia), depois dor, corpo e recado
function passosCheckin(root, valor) {
  const vai = (n) => {
    root.querySelector('#ck-1').hidden = n !== 1;
    root.querySelector('#ck-2').hidden = n !== 2;
    try {
      $sheet.scrollTop = 0;
      root.scrollTop = 0;
    } catch {}
  };
  root.querySelector('#ck-prox').onclick = () => {
    if (valor() == null) return toast('Arraste a barra para marcar o esforço.', true);
    vai(2);
  };
  root.querySelector('#ck-volta').onclick = () => vai(1);
}
/* check-in rápido de uma corrida que veio do relógio */
function termometroCorrida(c, depois) {
  let rpe = null,
    dor = false;
  const corpo = {};
  openSheet(
    `<div id="ck-1"><p class="eyebrow center">${resumoAtiv(c)}</p><div class="h2 center" style="margin-top:4px">Qual foi o esforço ${comArtigo(c).replace(/^a /, 'da ').replace(/^o /, 'do ')}?</div>
      ${esforcoHTML(c.rpe ?? null)}
      <button class="btn block" id="ck-prox">Próximo</button></div>
    <div id="ck-2" hidden><button type="button" class="back" id="ck-volta" style="background:none;border:0;padding:0">${I.back} Esforço</button>
    <p class="eyebrow" style="margin-top:8px">Check-in</p><div class="h2" style="margin-top:4px">E o corpo, como está?</div>
    <div style="margin-top:16px"><span class="small muted" style="font-weight:700">Sentiu alguma dor?</span>
      <div class="seg" style="margin-top:8px"><button type="button" class="on" data-dor="0">Não</button><button type="button" data-dor="1">Sim</button></div>
      <input class="input" id="dor-local" placeholder="Onde? Ex.: joelho direito" style="margin-top:12px" hidden></div>
    ${corpoHTML()}
    <label class="field" style="margin-top:16px"><span>Comentário para o treinador (opcional)</span><textarea class="textarea" id="t-coment" placeholder="Ex.: senti as pernas pesadas no fim, o calor atrapalhou">${esc(c.comentario || '')}</textarea></label>
    <button class="btn block" id="t-salvar" style="margin-top:12px">Enviar ${I.check}</button></div>`,
    (root) => {
      bindEsforco(root, (n) => {
        rpe = n;
      });
      passosCheckin(root, () => rpe);
      root.querySelectorAll('[data-dor]').forEach(
        (b) =>
          (b.onclick = () => {
            dor = b.dataset.dor === '1';
            root.querySelectorAll('[data-dor]').forEach((x) => {
              x.classList.toggle('on', x === b);
              x.classList.toggle('alert', x === b && dor);
            });
            root.querySelector('#dor-local').hidden = !dor;
          }),
      );
      bindCorpo(root, corpo);
      root.querySelector('#t-salvar').onclick = async (e) => {
        if (rpe == null) return toast('Escolha o esforço de 0 a 10.', true);
        e.currentTarget.disabled = true;
        const { error } = await sb
          .from('nx_corridas')
          .update({
            rpe,
            dor,
            dor_local: dor ? root.querySelector('#dor-local').value.trim() || null : null,
            cansaco: corpo.cansaco ?? null,
            sono: corpo.sono ?? null,
            comentario: root.querySelector('#t-coment').value.trim() || null,
            // o que o treinador já marcou como visto continua visto; só volta para a lista se o aluno relatar dor
            ...(dor ? { visto_treinador: false } : {}),
          })
          .eq('id', c.id);
        if (error) {
          e.currentTarget.disabled = false;
          return toast('Não foi possível salvar. Verifique a internet.', true);
        }
        try {
          localStorage.setItem('nx-pop-' + c.id, '1');
        } catch {}
        closeSheet();
        toast('Valeu! Seu treinador já vê como você está.');
        depois && depois();
      };
    },
  );
}

function sessaoCard(s, nome) {
  const d = new Date(s.iniciado_em);
  return `<div class="card hist" ${nome !== undefined ? `data-sessao="${s.id}" style="cursor:pointer"` : ''}>
    <div class="hist-date"><b>${d.getDate()}</b><span>${MESES[d.getMonth()]}</span></div>
    <div class="grow">
      ${nome ? `<div class="row" style="gap:8px">${!s.visto_treinador ? '<i class="alert-dot" title="Novo"></i>' : ''}<b class="ellip">${esc(nome)}</b></div>` : ''}
      <div class="${nome ? 'small muted' : 'h3'}">${esc(s.treino_titulo || 'Treino')}</div>
      <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:8px">
        ${s.psr != null ? `<span class="rpe" style="background:${psrCor(s.psr)}">PSR ${s.psr}</span>` : ''}
        ${s.esforco != null ? `<span class="rpe" style="background:${rpeCor(s.esforco)}">Esforço ${s.esforco}</span>` : ''}
        ${minutosSessao(s) ? `<span class="tag">${minutosSessao(s)} min</span>` : ''}
        ${minutosSessao(s) && s.esforco != null ? `<span class="tag">${cargaSessao(s.esforco, minutosSessao(s))} UA</span>` : ''}
        ${FASES_F[s.fase] ? `<span class="tag" style="color:${FASES_F[s.fase].cor}">${FASES_F[s.fase].n}</span>` : ''}
        ${s.total_itens ? `<span class="tag">${s.itens_feitos.length}/${s.total_itens} exercícios</span>` : ''}
        ${s.dor ? (typeof dor3dTagHTML === 'function' ? dor3dTagHTML(s.dor_local, s.aluno_id) : `<span class="tag warn">Dor${s.dor_local ? ': ' + esc(s.dor_local) : ''}</span>`) : ''}
        ${corpoTags(s)}
        <span class="tag">${quando(s.iniciado_em)} · ${fmtHora(s.iniciado_em)}</span>
      </div>
      ${s.comentario ? `<p class="small muted" style="margin-top:8px">“${esc(s.comentario)}”</p>` : ''}
      ${taHTML('sessao:' + s.id, s.aluno_id || S.user.id, s.treino_titulo || 'Treino de força')}
    </div></div>`;
}

function freqSemanaHTML(datas, titulo = 'Frequência da semana') {
  const hoje = isoDia(new Date());
  const seg = inicioSemana();
  const set = new Set(datas.map((d) => isoDia(d)));
  const circ = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(seg);
    d.setDate(seg.getDate() + i);
    const k = isoDia(d);
    return `<div class="fq-d ${set.has(k) ? 'ok' : ''} ${k === hoje ? 'hoje' : ''} ${k > hoje ? 'fut' : ''}"><i>${set.has(k) ? I.check : ''}</i><span>${'STQQSSD'[i]}</span></div>`;
  }).join('');
  const n = [...set].filter((k) => k >= isoDia(seg) && k <= hoje).length;
  return `<div class="card ov-card"><div class="row between"><b>${titulo}</b><span class="tag acc">${n} ${n === 1 ? 'dia' : 'dias'} treinados</span></div><div class="fq">${circ}</div></div>`;
}
function constanciaHTML(datas, titulo = 'Sua constância') {
  const ord = datas.map((d) => isoDia(d)).sort();
  const ult = ord[ord.length - 1];
  const dias = ult ? Math.round((dia(isoDia(new Date())) - dia(ult)) / 864e5) : null;
  const media = datas.filter((d) => diasDesde(d) < 28).length / 4;
  const st =
    dias == null
      ? ['Comece hoje', 'acc']
      : dias > 21
        ? ['Hora de voltar', 'err']
        : dias > 7
          ? ['Bora retomar', 'warn']
          : ['Em dia', 'ok'];
  return `<div class="card ov-card"><div class="row between"><b>${titulo}</b><span class="tag ${st[1]}">${st[0]}</span></div>
    <div class="ov-num"><div><span>Último treino</span><b>${dias == null ? '–' : dias === 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`}</b></div><div><span>Média</span><b>${media.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}x por semana</b></div></div></div>`;
}

/* ================= LEITURA DO TEMPO (aluno que corre) =================
   Uma leitura calma do tempo, como a Leitura Nexos: mostra o calor de agora, o melhor horário e uma sugestão.
   Só pede cuidado de verdade quando o calor está alto para a região.
   - Índice de calor: WBGT estimado (o índice usado no esporte) = 0,7 × bulbo úmido + 0,2 × globo + 0,1 × temperatura.
     Bulbo úmido pela fórmula de Stull (2011); o globo soma o efeito do sol pela radiação prevista da hora.
   - Faixas pela adaptação de quem vive na região (Grundstein et al. 2015, guias regionais de WBGT usados no esporte):
     quem mora em lugar quente e úmido, como São Luís, está adaptado e tem limites mais altos que quem mora em BH.
   - Lugar: a cidade do celular ou a do início da última corrida com GPS (o banco acha o município do IBGE).
     A previsão é pedida para um ponto arredondado a cerca de 1 km de onde a pessoa está ou corre (assim a altitude
     fica certa, e o local exato nunca sai do aparelho/banco); sem esse ponto, vale o centro do município.
   - Previsão: a média de 4 modelos do Open-Meteo (o padrão, o europeu ECMWF, o americano GFS e o alemão ICON).
     A média de vários modelos erra menos que qualquer um sozinho; a chuva vem da chance média e de quantos modelos
     preveem chuva na hora. */
const CALOR_PADRAO = { nome: 'São Luís', uf: 'MA', lat: -2.53874, lon: -44.2825, origem: 'padrao' };
/* calor:puro:inicio (conferido pelo teste automático scripts/testes/calor.test.js antes de cada publicação) */
const CALOR_NIVEIS = [
  { k: 'baixo', nome: 'Tranquilo' },
  { k: 'atencao', nome: 'Atenção' },
  { k: 'moderado', nome: 'Moderado' },
  { k: 'alto', nome: 'Alto' },
  { k: 'extremo', nome: 'Extremo' },
];
// limites (°C de WBGT) de cada nível por categoria de clima da região (1 mais fresca, 3 quente e úmida)
const CALOR_LIMITES = { 1: [24.5, 27.3, 29, 30.1], 2: [26.5, 29.3, 31, 32.1], 3: [27.8, 30.6, 32.3, 33.4] };
// clima da região pela latitude (vale também fora do Brasil): tropical quente 3, intermediário 2, mais frio 1
const categoriaCalor = (lat) => {
  const a = Math.abs(lat);
  return a < 16 ? 3 : a < 25 ? 2 : 1;
};
// abaixo do 1º limite = Tranquilo, abaixo do 2º = Atenção... acima do último = Extremo
const nivelCalor = (w, cat) => {
  const i = CALOR_LIMITES[cat].findIndex((l) => w < l);
  return CALOR_NIVEIS[i < 0 ? CALOR_NIVEIS.length - 1 : i];
};
const TIPOS_FORTES = ['ritmo', 'intervalado', 'tiros', 'fartlek', 'longao', 'prova', 'teste'];
function bulboUmido(t, ur) {
  return (
    t * Math.atan(0.151977 * Math.sqrt(ur + 8.313659)) +
    Math.atan(t + ur) -
    Math.atan(ur - 1.676331) +
    0.00391838 * Math.pow(ur, 1.5) * Math.atan(0.023101 * ur) -
    4.686035
  );
}
function wbgtDe(t, ur, sol) {
  const tw = bulboUmido(t, Math.min(99, Math.max(5, ur)));
  const tg = t + Math.min(12, Math.max(0, sol || 0) * 0.0125); // globo: o sol esquenta o corpo além do ar
  return 0.7 * tw + 0.2 * tg + 0.1 * t;
}
const CALOR_MODELOS = ['best_match', 'ecmwf_ifs025', 'gfs_seamless', 'icon_seamless'];
// média dos modelos que têm o valor naquela hora (null se nenhum tem)
function mediaModelos(h, chave, i) {
  const vs = CALOR_MODELOS.map((m) => (h[`${chave}_${m}`] || [])[i]).filter((v) => v != null && isFinite(v));
  if (!vs.length && h[chave] && h[chave][i] != null) return +h[chave][i];
  return vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : null;
}
// condição da hora: chuva quando pelo menos 2 modelos preveem 0,1 mm ou mais; senão, pelas nuvens
function condicaoHora(h, i) {
  const chuvas = CALOR_MODELOS.map((m) => (h[`precipitation_${m}`] || [])[i]).filter((v) => v != null && isFinite(v));
  const codes = CALOR_MODELOS.map((m) => (h[`weather_code_${m}`] || [])[i]).filter((v) => v != null);
  const comChuva = chuvas.filter((v) => v >= 0.1);
  const raios = codes.filter((c) => c >= 95).length >= 2;
  if (comChuva.length >= 2) {
    const mm = comChuva.reduce((a, b) => a + b, 0) / comChuva.length;
    return {
      k: 'chuva',
      nome: raios ? 'Chuva com raios' : mm < 0.5 ? 'Garoa' : mm < 2.5 ? 'Chuva' : 'Chuva forte',
      mm,
    };
  }
  const nuv = mediaModelos(h, 'cloud_cover', i);
  if (nuv == null) return { k: 'seco', nome: '' };
  return { k: 'seco', nome: nuv < 25 ? 'Céu limpo' : nuv < 70 ? 'Parcialmente nublado' : 'Nublado' };
}
// valor de agora entre duas horas (a previsão é de hora em hora)
const entreHoras = (a, b, frac) => (a == null ? b : b == null ? a : a + (b - a) * frac);
/* calor:puro:fim */
/* vespera:puro:inicio (aviso da véspera, enviado pelo servidor às 20h30 pela função nx-vespera; conferido por scripts/testes/vespera.test.js) */
// hora em que o aluno costuma correr: a mediana das últimas corridas (6h se ainda não há histórico)
function horaHabitual(horas) {
  const h = (horas || []).filter((x) => Number.isFinite(x) && x >= 0 && x <= 23).sort((a, b) => a - b);
  return h.length ? h[Math.floor((h.length - 1) / 2)] : 6;
}
const CALOR_FRASE = {
  atencao: 'um pouco mais quente que o ideal',
  moderado: 'calor moderado',
  alto: 'calor alto',
  extremo: 'calor muito alto',
};
// aviso da noite anterior: só sai quando amanhã tem treino forte ou prova (lembra do sono) ou quando o calor na hora
// em que o aluno costuma correr pede cuidado (moderado ou mais; atenção já conta em treino forte). Senão, nada.
// prev: horas de amanhã [{ h, temp, w }] na hora local da cidade; cat: categoria do clima (categoriaCalor)
// prova marcada só na planilha (treino do tipo prova, sem estar na agenda de provas): o nome sai do título do treino.
// "Prova 42,2 km · Maratona do Rio" → "Maratona do Rio"; "Prova 5,0 km · km por km" → "sua prova de 5 km"; "Prova" → "sua prova".
// Teste de 5 km não é prova: fica de fora.
function nomeProvaPlanilha(treino) {
  if (!treino || treino.tipo !== 'prova') return null;
  const t = String(treino.titulo || '').trim();
  if (/^teste/i.test(t)) return null;
  const partes = t.split('·').map((x) => x.trim());
  const nome = partes.slice(1).find((x) => x && !/^km por km$/i.test(x) && !/^\d/.test(x));
  if (nome) return nome;
  const km = t.match(/(\d+(?:[.,]\d+)?)\s*km/i);
  if (!km) return 'sua prova';
  const n = Number(km[1].replace(',', '.'));
  return `sua prova de ${String(n).replace('.', ',')} km`;
}
// sexo: 'F' muda o "tranquilo" do texto da prova para "tranquila"
function avisoVespera({ apelido, treino, prova, prev, cat, hora, sexo }) {
  // dia de alongamento não é treino de corrida: não gera aviso de véspera
  if (treino && treino.tipo === 'alongamento') treino = null;
  if (!treino && !prova) return null;
  // corre e caminha é treino de iniciante, mesmo quando vem como intervalado: não conta como forte
  const forte =
    !!prova || !!(treino && TIPOS_FORTES.includes(treino.tipo) && !/corre e caminha/i.test(treino.titulo || ''));
  const idx = (w) => CALOR_NIVEIS.indexOf(nivelCalor(w, cat));
  const validas = (prev || []).filter((x) => x && x.w != null && x.temp != null);
  const naHora = validas.find((x) => x.h === hora);
  let calor = '';
  if (naHora) {
    const n = idx(naHora.w);
    if (n >= 2 || (forte && n >= 1)) {
      const jan = validas.filter((x) => x.h >= 5 && x.h <= 20 && Math.abs(x.h - hora) <= 3);
      const melhor = jan.reduce(
        (a, b) => (idx(b.w) < idx(a.w) || (idx(b.w) === idx(a.w) && b.w < a.w) ? b : a),
        naHora,
      );
      calor =
        `Às ${hora}h a previsão é de ${Math.round(naHora.temp)} °C, ${CALOR_FRASE[CALOR_NIVEIS[n].k]}.` +
        (idx(melhor.w) < n ? ` O horário mais fresco perto disso é ${melhor.h}h.` : '') +
        ' Leve água e respeite o esforço combinado, mesmo que o ritmo saia mais lento.';
    }
  }
  if (!forte && !calor) return null;
  // véspera de prova: texto aprovado pelo treinador (o sono das noites anteriores pesa mais que o da última)
  if (prova) {
    const tranq = String(sexo || '').toUpperCase() === 'F' ? 'tranquila' : 'tranquilo';
    return {
      title: `${apelido}, amanhã é dia de prova`,
      body:
        `Boa noite, ${apelido}. Amanhã é dia ${/^sua /.test(prova) ? 'da' : 'de'} ${prova}.${calor ? ' ' + calor : ''}` +
        ' Se puder, deixe tudo separado hoje e procure dormir um pouco mais cedo.' +
        ` Se o sono demorar a vir por causa da ansiedade, fique ${tranq}, o descanso das últimas noites é o que mais conta.` +
        ' Boa prova, estamos torcendo por você.',
    };
  }
  const qual = `Amanhã tem ${treino.titulo || 'treino'}.`;
  const sono = forte ? ' Tente dormir de 7 a 9 horas hoje, o sono é o que mais ajuda na recuperação.' : '';
  const title = forte ? `${apelido}, amanhã tem treino forte` : `${apelido}, atenção ao calor amanhã`;
  return { title, body: `${qual}${calor ? ' ' + calor : ''}${sono}` };
}
/* vespera:puro:fim */
/* ritmocalor:puro:inicio (sugestão de ritmo no calor para o treinador aplicar ou dispensar; gerada pelo servidor na véspera
   pela função nx-vespera; conferida por scripts/testes/ritmocalor.test.js). A planilha nunca muda: é só sugestão. */
// zonas fortes: nelas o ritmo do tiro se mantém e a pausa aumenta (no calor, a recuperação demora mais)
const ZONAS_FORTES_CALOR = ['limiar', 'intervalado', 'tiros'];
// quanto mais lento no contínuo, por nível de calor (fração do ritmo). Base: Ely e col., Med Sci Sports Exerc 2007
// (o tempo de prova piora conforme o WBGT sobe, mais nos corredores não elite) e o consenso de calor de Racinais e col.,
// Br J Sports Med 2015 (no calor, reduzir a intensidade ou alongar a recuperação)
const CALOR_PCT = { 1: [0.02, 0.04], 2: [0.04, 0.06], 3: [0.06, 0.09] };
// quanto a recuperação entre os tiros aumenta, por nível (0,25 = 25% a mais)
const CALOR_PAUSA = { 1: 0.25, 2: 0.5, 3: 1 };
function temTirosFortes(estrutura) {
  return (estrutura || []).some(
    (s) => s && s.k === 'rep' && (s.passos || []).some((x) => x && x.k === 'co' && ZONAS_FORTES_CALOR.includes(x.z)),
  );
}
// treino: { tipo, titulo, estrutura }; prev: horas do dia [{ h, temp, w }]; cat: categoriaCalor; hora: hora habitual
function sugestaoCalor({ treino, prev, cat, hora }) {
  if (!treino || treino.tipo === 'alongamento') return null;
  const validas = (prev || []).filter((x) => x && x.w != null && x.temp != null);
  const naHora = validas.find((x) => x.h === hora);
  if (!naHora) return null;
  const idx = (w) => CALOR_NIVEIS.indexOf(nivelCalor(w, cat));
  const n = idx(naHora.w);
  if (n < 1) return null;
  const jan = validas.filter((x) => x.h >= 5 && x.h <= 20 && Math.abs(x.h - hora) <= 3);
  const melhor = jan.reduce((a, b) => (idx(b.w) < idx(a.w) || (idx(b.w) === idx(a.w) && b.w < a.w) ? b : a), naHora);
  const base = {
    nivel: CALOR_NIVEIS[n].k,
    hora,
    temp: Math.round(naHora.temp),
    w: Math.round(naHora.w * 10) / 10,
    melhor: idx(melhor.w) < n ? melhor.h : null,
  };
  const abre = `Às ${hora}h a previsão é de ${base.temp} °C, ${CALOR_FRASE[base.nivel]}.`;
  const mais = base.melhor != null ? ` O horário mais fresco perto disso é ${base.melhor}h.` : '';
  if (n >= 4)
    return {
      ...base,
      modo: 'mover',
      texto: `${abre}${mais} Sugestão: fazer o treino num horário mais fresco ou em outro dia. Se mantiver, que seja leve e curto.`,
    };
  const tiros =
    !/corre e caminha/i.test(treino.titulo || '') &&
    ['intervalado', 'tiros', 'fartlek', 'ritmo'].includes(treino.tipo) &&
    temTirosFortes(treino.estrutura);
  if (tiros) {
    const p = CALOR_PAUSA[n];
    return {
      ...base,
      modo: 'pausa',
      pausa: p,
      pct: CALOR_PCT[n],
      texto: `${abre}${mais} Sugestão: manter o ritmo dos tiros e aumentar a recuperação entre eles em ${Math.round(p * 100)}%. Aquecimento e desaquecimento mais leves.`,
    };
  }
  const [lo, hi] = CALOR_PCT[n];
  return {
    ...base,
    modo: 'ritmo',
    pct: [lo, hi],
    texto: `${abre}${mais} Sugestão: correr de ${Math.round(lo * 100)}% a ${Math.round(hi * 100)}% mais lento que o ritmo da planilha, ou pela frequência cardíaca da zona.`,
  };
}
/* ritmocalor:puro:fim */
// posição do celular (só para achar a cidade da previsão; fica no próprio celular, arredondada a ~100 m, por até 12 h).
// Ao abrir o app nunca aparece o pedido de localização: o iPhone não guarda a permissão de app da tela inicial e
// perguntava toda vez. Sem permissão já dada, usa a última posição guardada (ou a última cidade, no servidor).
const POS_CEL = 'nx-pos-cel';
function guardarPosCelular(c) {
  try {
    localStorage.setItem(
      POS_CEL,
      JSON.stringify({ lat: +c.latitude.toFixed(3), lon: +c.longitude.toFixed(3), t: Date.now() }),
    );
  } catch {}
}
function posGuardada() {
  try {
    const p = JSON.parse(localStorage.getItem(POS_CEL) || 'null');
    return p && Date.now() - p.t < 12 * 3600e3 ? { latitude: p.lat, longitude: p.lon } : null;
  } catch {
    return null;
  }
}
async function posicaoCelular(pedir) {
  if (!navigator.geolocation) return null;
  if (!pedir) {
    const g = posGuardada();
    if (g) return g;
    // só pega a posição se a permissão já estiver dada (sem abrir a janela de pedido)
    const estado = await (navigator.permissions && navigator.permissions.query
      ? navigator.permissions.query({ name: 'geolocation' }).then(
          (r) => r.state,
          () => 'prompt',
        )
      : Promise.resolve('prompt'));
    if (estado !== 'granted') return null;
  }
  return new Promise((res) =>
    navigator.geolocation.getCurrentPosition(
      (p) => {
        guardarPosCelular(p.coords);
        res(p.coords);
      },
      () => res(null),
      { maximumAge: pedir ? 0 : 30 * 60e3, timeout: pedir ? 20000 : 8000, enableHighAccuracy: false },
    ),
  );
}
async function localCalor() {
  const modo = (S.me && S.me.local_clima && S.me.local_clima.modo) || 'auto';
  let data = null;
  let c = null;
  if (modo === 'celular') {
    c = await posicaoCelular(false);
    ({ data } = await sb
      .rpc('nx_local_clima_modo', { p_modo: 'celular', p_lat: c ? c.latitude : null, p_lon: c ? c.longitude : null })
      .then(
        (r) => r,
        () => ({ data: null }),
      ));
  } else
    ({ data } = await sb.rpc('nx_cidade_calor').then(
      (r) => r,
      () => ({ data: null }),
    ));
  if (data && c && !data.fora) data = { ...data, ponto: [+c.latitude.toFixed(2), +c.longitude.toFixed(2)] };
  return data && data.lat != null ? data : { ...CALOR_PADRAO, modo };
}
// ponto da previsão: o aproximado (cerca de 1 km) de onde a pessoa está ou corre; senão o centro do município
const pontoCalor = (loc) =>
  Array.isArray(loc.ponto) && loc.ponto.length === 2 && isFinite(loc.ponto[0]) ? loc.ponto : [loc.lat, loc.lon];
// previsão da cidade; se o serviço do tempo falhar, usa a última previsão boa (até 30 h) e avisa que não está atualizada
async function previsaoCalor(loc) {
  const [plat, plon] = pontoCalor(loc);
  const chave = `${plat},${plon}`;
  const ch = `nx-calor2-${chave}-${new Date().toISOString().slice(0, 13)}`;
  try {
    const c = JSON.parse(sessionStorage.getItem(ch) || 'null');
    if (c && c.horas) return c;
  } catch {}
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${plat}&longitude=${plon}&hourly=temperature_2m,relative_humidity_2m,apparent_temperature,uv_index,wind_speed_10m,shortwave_radiation,precipitation,precipitation_probability,weather_code,cloud_cover&models=${CALOR_MODELOS.join(',')}&forecast_days=2&timezone=auto`;
    let r = await fetch(url);
    // o serviço do tempo às vezes fica fora por alguns segundos: tenta de novo uma vez antes de desistir
    if (r.status >= 500 || r.status === 429) {
      await new Promise((ok) => setTimeout(ok, 1500));
      r = await fetch(url);
    }
    if (!r.ok) {
      const er = new Error('Leitura do tempo: o serviço do tempo respondeu ' + r.status);
      er.foraDoAr = r.status >= 500 || r.status === 429;
      throw er;
    }
    const h = (await r.json()).hourly || {};
    const horas = (h.time || []).map((t, i) => {
      const temp = mediaModelos(h, 'temperature_2m', i),
        ur = mediaModelos(h, 'relative_humidity_2m', i);
      const prob = mediaModelos(h, 'precipitation_probability', i);
      return {
        t, // hora local da cidade, "AAAA-MM-DDTHH:00"
        temp,
        ur,
        sens: mediaModelos(h, 'apparent_temperature', i),
        uv: mediaModelos(h, 'uv_index', i),
        vento: mediaModelos(h, 'wind_speed_10m', i),
        prob: prob == null ? null : Math.round(prob),
        cond: condicaoHora(h, i),
        w: temp != null && ur != null ? wbgtDe(temp, ur, mediaModelos(h, 'shortwave_radiation', i)) : null,
      };
    });
    // confere se os dados fazem sentido antes de mostrar
    const bons = horas.filter((x) => x.w != null && x.temp > -40 && x.temp < 60 && x.ur >= 0 && x.ur <= 100);
    if (horas.length < 24 || bons.length < horas.length * 0.8)
      throw new Error('Leitura do tempo: previsão incompleta ou fora do normal');
    const res = { horas, em: new Date().toISOString() };
    try {
      sessionStorage.setItem(ch, JSON.stringify(res));
      localStorage.setItem('nx-calor-ultimo2', JSON.stringify({ chave, ...res }));
    } catch {}
    return res;
  } catch (e) {
    // serviço do tempo fora do ar não é erro do app: o agendador já acompanha isso na Saúde do app (Leitura do tempo)
    if (!e.foraDoAr && !/Failed to fetch|NetworkError|Load failed/i.test(e.message || ''))
      reportarErro(e, 'Leitura do tempo');
    try {
      const u = JSON.parse(localStorage.getItem('nx-calor-ultimo2') || 'null');
      if (u && u.chave === chave && Date.now() - new Date(u.em).getTime() < 30 * 3600e3)
        return { horas: u.horas, em: u.em, velho: true };
    } catch {}
    throw e;
  }
}
// guia de intensidade no calor: zona de frequência cardíaca do teste (quem tem) ou percepção de esforço (quem não tem)
function guiaCalor() {
  const c = (S.me && S.me.corrida) || {};
  const fc = (c.teste_km || c.vdot) && (c.lthr || c.fc_max);
  return fc
    ? {
        frase: 'Corra pela frequência cardíaca da zona do seu teste',
        acao: 'siga a frequência cardíaca da zona',
        manter: 'a frequência cardíaca da zona',
      }
    : {
        frase: 'Corra pela percepção de esforço, e não pelo ritmo (no treino leve, você deve conseguir conversar)',
        acao: 'guie-se pela percepção de esforço, e não pelo ritmo',
        manter: 'o esforço combinado para o treino, pela sua percepção',
      };
}
const CALOR_LEITURA = {
  baixo: () => 'Tempo bom para treinar. Hidratação de sempre.',
  atencao: (g) =>
    `Um pouco mais quente que o ideal. ${g.frase}: o ritmo pode sair alguns segundos mais lento, e isso é normal no calor. Em treino de mais de 1 hora, leve água.`,
  moderado: (g) => `Calor moderado. Se puder, prefira o horário mais fresco e ${g.acao}. Em treino longo, leve água.`,
  alto: (g) =>
    `Calor alto para treino forte. O ideal é treinar no horário mais fresco; se não der, mantenha ${g.manter}, aceite o ritmo mais lento e faça pausas para beber água.`,
  extremo: () =>
    'Calor muito alto. Treino forte fica melhor em outro horário ou outro dia; se for correr, que seja leve e curto. Se tiver dúvida, fale com o seu treinador.',
};
function calorCardHTML(loc, prev, treino, feito) {
  const horas = prev.horas;
  const cat = categoriaCalor(loc.lat);
  // dia de hoje na cidade (a previsão começa à meia-noite de lá)
  const hojeL = horas[0] ? horas[0].t.slice(0, 10) : '';
  const hm = (d) => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const aviso = prev.velho
    ? `<p class="cal-velho">Leitura do tempo ainda não atualizada. Mostrando a previsão de ${hm(prev.em)}${new Date(prev.em).toDateString() !== new Date().toDateString() ? ' de ontem' : ''}.</p>`
    : '';
  const agoraH = new Date().getHours();
  const hora = (x) => +x.t.slice(11, 13);
  const doDia = horas.filter((x) => x.t.slice(0, 10) === hojeL && x.w != null);
  const janela = doDia.filter((x) => hora(x) >= 5 && hora(x) <= 20);
  const agora0 = doDia.find((x) => hora(x) === agoraH) || janela[0];
  if (!agora0) return '';
  // agora de verdade: entre esta hora e a próxima, pelos minutos
  const prox = doDia.find((x) => hora(x) === hora(agora0) + 1);
  const frac = hora(agora0) === agoraH ? new Date().getMinutes() / 60 : 0;
  const agora = prox
    ? {
        ...agora0,
        temp: entreHoras(agora0.temp, prox.temp, frac),
        sens: entreHoras(agora0.sens, prox.sens, frac),
        ur: entreHoras(agora0.ur, prox.ur, frac),
        w: entreHoras(agora0.w, prox.w, frac),
      }
    : agora0;
  const resto = janela.filter((x) => hora(x) >= agoraH);
  const base = resto.length ? resto : janela;
  // melhor horário: o menos quente; entre horários do mesmo nível, o sem chuva e com menos chance de chuva
  const idxN = (x) => CALOR_NIVEIS.indexOf(nivelCalor(x.w, cat));
  const nMin = Math.min(...base.map(idxN));
  const nota = (x) => [x.cond && x.cond.k === 'chuva' ? 1 : 0, x.prob ?? 0, x.w];
  const antes = (a, b) => {
    const [na, nb] = [nota(a), nota(b)];
    return na[0] - nb[0] || na[1] - nb[1] || na[2] - nb[2];
  };
  const melhor = base.filter((x) => idxN(x) === nMin).reduce((a, b) => (antes(b, a) < 0 ? b : a));
  const nv = nivelCalor(agora.w, cat),
    nvM = nivelCalor(melhor.w, cat);
  const hh = (x) => `${hora(x)}h`;
  const cidade = `${loc.nome}${loc.uf ? ` (${loc.uf})` : ''}`;
  const forte = treino && TIPOS_FORTES.includes(treino.tipo);
  // a leitura parte do melhor horário que ainda dá para treinar (é quando a pessoa deve correr)
  const nvLeitura = resto.length ? nvM : nv;
  if (store.get('nx-calor-oculto', '') === hojeL)
    return `<div class="card calor-card calor-${nv.k} cal-mini"><div class="grow" style="min-width:0"><span class="eyebrow">Leitura do tempo · ${esc(cidade)}</span><b>${prev.velho ? 'Ainda não atualizada · ' : ''}${nv.nome} agora${resto.length && !feito ? ` · melhor horário ${hh(melhor)}` : feito ? ' · treino de hoje feito' : ''}</b></div><button type="button" class="link-btn small" data-cal-tg="mostrar">Mostrar</button></div>`;
  const barras = janela
    .map((x) => {
      const n = nivelCalor(x.w, cat),
        h = hora(x);
      const chove = (x.cond && x.cond.k === 'chuva') || (x.prob != null && x.prob >= 60);
      return `<div class="cal-h${h === agoraH ? ' ag' : ''}${h < agoraH ? ' pas' : ''}">${chove ? '<em class="cal-gota" aria-label="chuva"></em>' : ''}<i class="cal-${n.k}" style="height:${Math.max(16, Math.min(100, ((x.w - 18) / 17) * 100))}%"></i><span>${h % 3 === 2 ? h + 'h' : ''}</span></div>`;
    })
    .join('');
  // chuva: o que está acontecendo agora e quando melhora (só informa, sem alarme)
  const condA = agora0.cond || { k: 'seco', nome: '' };
  const chuvaAgora = condA.k === 'chuva';
  const proxChuva = resto.find((x) => x !== agora0 && x.cond && x.cond.k === 'chuva');
  const fimChuva = chuvaAgora ? resto.find((x) => hora(x) > agoraH && !(x.cond && x.cond.k === 'chuva')) : null;
  const linhaChuva = chuvaAgora
    ? `${condA.nome} agora${fimChuva ? `, deve parar perto das ${hh(fimChuva)}` : ''}.`
    : `${condA.nome || 'Sem chuva agora'}${agora0.prob != null ? ` · chance de chuva ${agora0.prob}%` : ''}${proxChuva ? ` · chuva prevista perto das ${hh(proxChuva)}` : ''}.`;
  const dicaChuva =
    chuvaAgora || (melhor.cond && melhor.cond.k === 'chuva')
      ? ' Com chuva, o chão fica escorregadio: cuidado nas descidas, faixas pintadas e tampas de bueiro. Se tiver raio, espere passar.'
      : '';
  const avisoTreino =
    forte && ['alto', 'extremo'].includes(nvLeitura.k)
      ? ` É um treino forte num dia de calor alto: faça no horário mais fresco e ${guiaCalor().acao}.`
      : '';
  return `<div class="card calor-card calor-${nv.k}"><div class="cal-top"><span class="eyebrow">Leitura do tempo · ${esc(cidade)}</span><button type="button" class="link-btn small" data-cal-tg="ocultar">Ocultar</button></div>${aviso}
    <div class="cal-main"><div class="cal-sel cal-${nv.k}"><small>Calor agora</small><b>${nv.nome}</b></div>
      <div class="cal-num"><div><span>Temperatura</span><b>${Math.round(agora.temp)}°</b></div><div><span>Sensação</span><b>${Math.round(agora.sens)}°</b></div><div><span>Umidade</span><b>${Math.round(agora.ur)}%</b></div></div></div>
    <p class="cal-chuva${chuvaAgora ? ' on' : ''}">${linhaChuva}</p>
    ${feito ? '' : resto.length ? `<p class="cal-melhor">Melhor horário para correr hoje: <b>${hh(melhor)}</b> (${nvM.nome.toLowerCase()})</p>` : '<p class="cal-melhor">Amanhã cedo costuma ser o horário mais fresco.</p>'}
    <div class="cal-graf" aria-label="Calor por hora, das 5h às 20h">${barras}</div>
    <p class="small cal-dica">${feito ? '<b>Treino de hoje feito.</b> Beba água ao longo do dia para repor o que perdeu no treino.' : `${treino ? `<b>${esc(treino.titulo || 'Treino de hoje')}:</b> ` : ''}${CALOR_LEITURA[nvLeitura.k](guiaCalor())}${dicaChuva}${avisoTreino}`}</p>
    <details class="cal-mais"><summary>Ver mais</summary>
      <div class="cal-det" style="margin-top:8px"><div><span>Índice de calor</span><b>${f1(agora.w)}°</b></div><div><span>Índice UV</span><b>${agora.uv != null ? f1(agora.uv) : '–'}</b></div><div><span>Vento</span><b>${agora.vento != null ? Math.round(agora.vento) + ' km/h' : '–'}</b></div></div>
      <p class="sec-lbl">No calor</p><ul class="cal-lista"><li>Beba água ao longo do dia e leve água em treinos de mais de 1 hora.</li><li>Roupa clara e leve; boné e protetor solar se houver sol.</li><li>Tontura, náusea, dor de cabeça forte ou arrepio no calor: pare, vá para a sombra e se refresque.</li><li>Teste da fala: no treino leve dá para conversar em frases inteiras. Se só sai uma palavra por vez, o esforço está alto demais para o calor.</li><li>O corpo se adapta ao calor em cerca de 10 a 14 dias treinando nele. Se você viajou de um lugar mais frio, vá com mais calma.</li></ul>
      <p class="sec-lbl">Como é feita esta leitura</p><p class="tiny dim">O índice de calor estima o WBGT, a medida usada no esporte, a partir da temperatura, da umidade e do sol previstos para cada hora. Os níveis levam em conta que quem mora na região já está adaptado ao clima dela (guias regionais de calor para o esporte, Grundstein e colegas, 2015). A previsão é a média de 4 modelos meteorológicos (o padrão do Open-Meteo, o europeu, o americano e o alemão), que erra menos que um só. É calculada para um ponto arredondado a cerca de 1 km de onde você ${loc.origem === 'celular' ? 'está' : 'corre'}, para pegar a altitude certa, nunca o local exato. Previsão ${prev.velho ? 'de' : 'atualizada às'} ${hm(prev.em)}.</p>
      <div class="cal-cidade"><div class="grow" style="min-width:0"><span class="tiny dim">Cidade da leitura</span><b class="ellip" style="display:block">${esc(cidade)}</b><span class="tiny dim">${loc.origem === 'celular' ? 'Pela localização do celular' : loc.origem === 'corrida' ? 'Pela sua última corrida com GPS' : 'Padrão, até a sua primeira corrida com GPS'}</span></div><button type="button" class="btn ghost sm" data-cal-loc="trocar">Trocar</button></div>
    </details></div>`;
}
async function calorHoje(el, treino, feito) {
  if (!el) return;
  let loc = null;
  try {
    loc = await localCalor();
    const prev = await previsaoCalor(loc);
    if (!document.body.contains(el)) return;
    el.innerHTML = calorCardHTML(loc, prev, treino, feito);
    el.onclick = (e) => {
      const tg = e.target.closest('[data-cal-tg]');
      if (tg) {
        store.set('nx-calor-oculto', tg.dataset.calTg === 'ocultar' ? (prev.horas[0] || { t: '' }).t.slice(0, 10) : '');
        el.innerHTML = calorCardHTML(loc, prev, treino, feito);
        return;
      }
      const lb = e.target.closest('[data-cal-loc]');
      if (lb) trocarCidadeCalor(loc, () => calorHoje(el, treino, feito));
    };
  } catch {
    // sem previsão nenhuma: o aluno vê que não atualizou (em vez do card sumir) e pode tentar de novo
    if (!document.body.contains(el)) return;
    el.innerHTML = `<div class="card calor-card calor-sem cal-mini"><div class="grow" style="min-width:0"><span class="eyebrow">Leitura do tempo${loc ? ' · ' + esc(loc.nome) : ''}</span><b>Ainda não atualizada</b><span class="tiny dim" style="display:block">O serviço do tempo não respondeu agora. Tentamos de novo quando você abrir o app.</span></div><button type="button" class="link-btn small" id="cal-tenta">Tentar de novo</button></div>`;
    document.getElementById('cal-tenta').onclick = () => {
      try {
        Object.keys(sessionStorage)
          .filter((k) => k.startsWith('nx-calor'))
          .forEach((k) => sessionStorage.removeItem(k));
      } catch {}
      calorHoje(el, treino, feito);
    };
  }
}

// janela para escolher de onde vem a cidade da leitura do tempo
function trocarCidadeCalor(loc, depois) {
  const modo = (S.me.local_clima && S.me.local_clima.modo) || 'auto';
  openSheet(
    `<p class="eyebrow">Leitura do tempo</p><h2 class="h2" style="margin-top:4px">Cidade da leitura</h2>
    <div class="stack" style="margin-top:14px">
      <label class="list-item cal-op"><input type="radio" name="cal-modo" value="auto" ${modo !== 'celular' ? 'checked' : ''}><div class="grow"><b>Automático, pela última corrida</b><div class="small muted">Usa a cidade da corrida com GPS mais recente. Bom para quem corre sempre no mesmo lugar.</div></div></label>
      <label class="list-item cal-op"><input type="radio" name="cal-modo" value="celular" ${modo === 'celular' ? 'checked' : ''}><div class="grow"><b>Pela localização do celular</b><div class="small muted">Usa a cidade onde você está ao abrir o app, mesmo antes de correr. Bom para quem viaja. Vale também fora do Brasil.</div></div></label>
    </div>
    <p class="tiny dim" style="margin-top:10px">Nos dois casos vale a informação mais recente. A previsão usa um ponto arredondado a cerca de 1 km, nunca o local exato.</p>
    <button class="btn block" id="cal-salvar" style="margin-top:14px">Salvar</button>`,
    () => {
      document.getElementById('cal-salvar').onclick = async (e) => {
        const b = e.currentTarget,
          novo = (document.querySelector('[name="cal-modo"]:checked') || {}).value || 'auto';
        b.disabled = true;
        let c = null;
        if (novo === 'celular') {
          b.textContent = 'Pegando a localização…';
          c = await posicaoCelular(true);
          if (!c)
            toast(
              'O celular não liberou a localização. Libere para o app nas configurações; até lá vale a última corrida.',
              true,
            );
        }
        const { data, error } = await sb.rpc('nx_local_clima_modo', {
          p_modo: novo,
          p_lat: c ? c.latitude : null,
          p_lon: c ? c.longitude : null,
        });
        if (error) {
          b.disabled = false;
          b.textContent = 'Salvar';
          return toast('Não foi possível salvar. Tente de novo.', true);
        }
        S.me.local_clima = novo === 'celular' ? { modo: 'celular' } : null;
        closeSheet();
        toast(data && data.nome ? `Leitura do tempo: ${data.nome}${data.uf ? ` (${data.uf})` : ''}.` : 'Pronto.');
        depois();
      };
    },
  );
}

// bonequinho correndo sobre a onda da Nexos (card de km do mês no Hoje); para aluna, com rabo de cavalo. A animação é só CSS (.hh-pista em app.css).
const bonecoCorre = (fem) =>
  `<span class="hp-risco"></span><span class="hp-risco r2"></span><svg class="hp-ondas" viewBox="0 0 184 16" preserveAspectRatio="none"><defs><linearGradient id="hp-g" x1="0" x2="1"><stop offset="0" stop-color="#1f6feb"/><stop offset="1" stop-color="#46d6ff"/></linearGradient></defs><path d="M0 9 Q11.5 3 23 9 T46 9 T69 9 T92 9 T115 9 T138 9 T161 9 T184 9" fill="none" stroke="url(#hp-g)" stroke-width="2.2" stroke-linecap="round"/><path d="M0 13 Q11.5 8 23 13 T46 13 T69 13 T92 13 T115 13 T138 13 T161 13 T184 13" fill="none" stroke="#1f6feb" stroke-opacity=".55" stroke-width="1.6"/></svg><svg class="hp-boneco" viewBox="0 0 36 36"><g class="hp-corpo" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><g class="hp-coxa l2"><line x1="16" y1="19" x2="16" y2="25.5"/><g class="hp-canela l2"><line x1="16" y1="25.5" x2="16" y2="32"/></g></g><g class="hp-braco l2"><line x1="19.5" y1="11" x2="19.5" y2="16.5"/><line x1="19.5" y1="16.5" x2="23.5" y2="15"/></g><line x1="20" y1="10" x2="16" y2="19" stroke="#46d6ff"/>${fem ? '<path class="hp-rabo" d="M20.4 3.2 Q16.6 2.4 14.6 6.2" stroke="#46d6ff" stroke-width="2.6"/>' : ''}<circle cx="22.3" cy="5.4" r="3.1" fill="#46d6ff" stroke="none"/><g class="hp-coxa"><line x1="16" y1="19" x2="16" y2="25.5"/><g class="hp-canela"><line x1="16" y1="25.5" x2="16" y2="32"/></g></g><g class="hp-braco"><line x1="19.5" y1="11" x2="19.5" y2="16.5"/><line x1="19.5" y1="16.5" x2="23.5" y2="15"/></g></g></svg>`;
