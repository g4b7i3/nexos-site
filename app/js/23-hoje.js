/* Nexos App · Tela Hoje (aluno e treinador).
   Parte 23 de 31: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo. */
'use strict';

/* ================= HOJE: o que pede atenção ================= */
/** treinador marca o treino como visto: o aluno recebe "Seu treinador analisou seu treino" */
// sugestão pronta para o treinador (só a equipe vê): Usar abre o espaço de resposta já preenchido, para editar e enviar;
// Ignorar some com ela só para quem ignorou (fica em nx_ocultos, como o "Já vi")
const SUG_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2V16h5v-.2c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z"/></svg>';
async function cartaoSugestao(box, { chave, texto, destino, usar, titulo }) {
  if (!box || !S.staff || !texto) return;
  const vistos = await jaViCarregar();
  if (vistos.has(chave) || !document.body.contains(box)) return;
  box.innerHTML = `<div class="sug-card"><div class="sug-h"><span class="sug-ic">${SUG_IC}</span><b>${esc(titulo || 'Sugestão para o aluno')}</b><span class="sug-tag">Só a equipe vê</span></div>
    <p class="sug-txt">${esc(texto)}</p>
    <div class="sug-acoes"><button type="button" class="btn ghost sm" data-sug-ig>Ignorar</button><button type="button" class="btn sm" data-sug-usa>Usar e editar</button></div>
    ${destino ? `<p class="tiny dim" style="margin-top:8px">${esc(destino)} A última palavra é sua.</p>` : ''}</div>`;
  box.querySelector('[data-sug-usa]').onclick = () => usar(texto);
  box.querySelector('[data-sug-ig]').onclick = () => {
    vistos.add(chave);
    const card = box.firstElementChild;
    card.classList.add('javi-saindo');
    setTimeout(() => (box.innerHTML = ''), 240);
    sb.from('nx_ocultos')
      .insert({ user_id: S.user.id, org_id: S.org.id, chave })
      .then(
        () => {},
        () => {},
      );
  };
}

// abre a conversa com o aluno já com o texto no campo, para o treinador editar e enviar
function abrirConversaCom(alunoId, texto) {
  try {
    sessionStorage.setItem('nx-rasc-' + alunoId, texto);
  } catch {}
  location.hash = '#/aluno/' + alunoId + '/conversa';
}
// sugestão a partir do check-in de prontidão (escala de Hooper e McLean: 1 pior, 5 melhor)
function sugestaoProntidao(x, nomeAluno) {
  const nome = nomeAluno ? firstName(nomeAluno) : '';
  const oi = `Oi${nome ? ', ' + nome : ''}!`;
  const baixos = ['sono', 'energia', 'dor', 'estresse'].filter((k) => x[k] <= 2);
  const locs = (x.dor_locais || []).map((d) =>
    (typeof nomeRegDor === 'function' ? nomeRegDor(d) : d).replace(/\s*\((.*?)\)/, ' $1').toLowerCase(),
  );
  const dorLoc = locs.length > 1 ? locs.slice(0, -1).join(', ') + ' e ' + locs[locs.length - 1] : locs[0] || '';
  const p = [];
  if (!baixos.length && x.total >= PRONT_BOA)
    return `${oi} Vi seu check-in: corpo pronto. Pode fazer o treino como está na planilha. Bom treino!`;
  p.push(`${oi} Vi seu check-in.`);
  if (x.dor <= 2 || dorLoc) {
    p.push(
      `Você marcou dor${dorLoc ? `: ${dorLoc}` : ''}${x.dor_int != null ? `, intensidade ${x.dor_int} de 10` : ''}.`,
    );
    p.push(
      x.dor_int >= 7
        ? 'Hoje é melhor não forçar essa região. Me conta como começou que eu ajusto o treino.'
        : 'Se a dor aumentar no aquecimento, para e me avisa. Vou deixar o treino mais leve para não piorar.',
    );
  }
  if (x.sono <= 2 && x.energia <= 2)
    p.push('Sono ruim e energia baixa derrubam o rendimento: hoje faz o treino mais leve e tenta dormir mais cedo.');
  else if (x.sono <= 2) p.push('Sono ruim derruba o rendimento: hoje faz o treino mais leve e tenta dormir mais cedo.');
  else if (x.energia <= 2)
    p.push('Com a energia baixa, vale reduzir um pouco a intensidade hoje. Treino bem feito, mesmo mais leve, conta.');
  if (x.estresse <= 2) p.push('Com o estresse alto, um treino leve ajuda a aliviar. Sem cobrança de ritmo hoje.');
  if (p.length === 1) p.push('Faz o treino com atenção: se sentir pesado, reduz um pouco a intensidade e me avisa.');
  p.push('Como você está se sentindo?');
  return p.join(' ');
}
// sugestão de resposta para o treino não feito, pelo motivo que o aluno escolheu
function sugestaoFalta(f, nomeAluno) {
  const nome = nomeAluno ? firstName(nomeAluno) : '';
  const n = nome ? ', ' + nome : '';
  if (!f.respondido_em)
    return `Oi${n}! Vi que o treino de ${diaSemDe(f.dia)} ficou para trás. Está tudo bem? Se precisar, a gente ajusta a semana.`;
  const m = (f.motivo || '').toLowerCase();
  if (m.startsWith('dor'))
    return `Obrigado por avisar${n}. Onde está doendo e desde quando? Vou ajustar a semana para não forçar essa região.`;
  if (m.startsWith('cansaço') || m.startsWith('dormi'))
    return `Tudo bem${n}. Descanso também é treino. Vou ajustar a semana para você recuperar bem e voltar com tudo.`;
  if (m.startsWith('doença'))
    return `Melhoras${n}! Foca em se recuperar. Quando estiver melhor, a gente volta com calma.`;
  if (m.startsWith('trabalho') || m.startsWith('compromisso'))
    return `Tranquilo${n}, acontece. Vou reorganizar a semana para encaixar o treino num dia melhor para você.`;
  if (m.startsWith('chuva'))
    return `Tranquilo${n}! Quando chover, uma opção é a esteira ou trocar o dia. Vou ajustar a semana.`;
  if (m.startsWith('esqueci'))
    return `Acontece${n}! Que tal deixar um lembrete no celular no horário do treino? Bora retomar.`;
  if (m.startsWith('fiz')) return `Boa${n}! Registra no app para o treino contar na sua evolução.`;
  return `Tudo bem${n}. Quando quiser conversar, estou por aqui. Bora retomar a semana.`;
}

// sugestão para o treino de força: exercícios feitos, esforço (PSE 0-10, Foster), recuperação de chegada (PSR) e dor
function sugestaoForca(x, nomeAluno) {
  const nome = nomeAluno ? firstName(nomeAluno) : '';
  const T = x.treino_titulo || 'Treino';
  const p = [];
  const tot = x.total_itens || 0,
    feitos = (x.itens_feitos || []).length;
  if (x.dor)
    p.push(
      `vi que você sentiu dor${x.dor_local ? ` (${String(x.dor_local).toLowerCase()})` : ''} no ${T}. Me conta: foi em algum exercício específico? Vou ajustar para não forçar essa região.`,
    );
  else if (tot && feitos >= tot) p.push(`${T} completo, todos os exercícios feitos!`);
  else if (tot)
    p.push(
      `você fez ${feitos} de ${tot} exercícios do ${T}. Se faltou tempo ou algum exercício incomodou, me avisa que eu ajusto.`,
    );
  else p.push(`${T} registrado, boa!`);
  if (x.psr != null && x.psr <= 4)
    p.push('Você chegou com a recuperação baixa e fez bem em treinar com as cargas mais leves de hoje.');
  else if (x.esforco != null) {
    if (x.esforco >= 9) p.push('O esforço foi muito alto: capricha no sono e na alimentação para recuperar bem.');
    else if (x.esforco >= 7) p.push('Esforço na medida certa para evoluir.');
    else if (x.esforco <= 4)
      p.push('Pelo esforço que você marcou, o treino ficou leve. Na próxima a gente pode subir um pouco a carga.');
  }
  if (!x.dor) p.push('Segue firme!');
  const t = p.join(' ');
  if (!nome) return t.charAt(0).toUpperCase() + t.slice(1);
  return /^(você|vi) /.test(t) ? `${nome}, ${t}` : `Boa, ${nome}! ${t}`;
}
// sugestão depois de confirmar um teste de corrida: o resultado e os ritmos novos (zona leve e limiar)
function sugestaoTeste(resumo, antes, depois, nomeAluno) {
  const nome = nomeAluno ? firstName(nomeAluno) : '';
  const fx = (pf, k) => {
    const f = pf && pf.paces && pf.paces[k];
    return f ? `${fmtPace(f[0]).replace('/km', '')} a ${fmtPace(f[1])}` : '';
  };
  const lv = fx(depois, 'leve'),
    lm = fx(depois, 'limiar');
  const melhorou =
    antes && antes.paces && antes.paces.limiar && depois && depois.paces && depois.paces.limiar
      ? antes.paces.limiar[0] - depois.paces.limiar[0]
      : null;
  let t = `Oi${nome ? ', ' + nome : ''}! Analisei o seu teste${resumo ? ` (${resumo})` : ''} e já atualizei os seus ritmos na planilha.`;
  if (melhorou != null && melhorou >= 3)
    t += ` Seu ritmo de limiar melhorou ${fmtSeg(melhorou)} por km: é a evolução aparecendo!`;
  else if (melhorou != null && melhorou <= -3)
    t +=
      ' Os ritmos ficaram um pouco mais leves que antes: isso acontece em fases de mais cansaço, e treinar no ritmo certo é o que faz voltar a evoluir.';
  if (lv || lm)
    t += ` A partir de agora:${lv ? ` treinos leves em ${lv}` : ''}${lv && lm ? ';' : ''}${lm ? ` limiar em ${lm}` : ''}.`;
  return t + ' Qualquer dúvida, me chama.';
}
// sugestão de recado de evolução (antes e depois): compara o primeiro mês com os últimos 30 dias
function sugestaoEvolucao(A, B, r0, r1, meses, nomeAluno) {
  const nome = nomeAluno ? firstName(nomeAluno) : '';
  const bons = [];
  const pct = (a, b) => Math.round(((b - a) / a) * 100);
  if (A.kmSem && B.kmSem && B.kmSem > A.kmSem * 1.1)
    bons.push(`o volume subiu de ${fN(A.kmSem)} para ${fN(B.kmSem)} km por semana`);
  if (A.pace && B.pace && A.pace - B.pace >= 5) bons.push(`o pace médio melhorou ${fmtSeg(A.pace - B.pace)} por km`);
  if (A.ef && B.ef && pct(A.ef, B.ef) >= 3)
    bons.push(
      `a eficiência aeróbia subiu ${pct(A.ef, B.ef)}%, ou seja, corre mais rápido com o mesmo esforço do coração`,
    );
  if (A.forcaSem != null && B.forcaSem > A.forcaSem + 0.4)
    bons.push(`a frequência na força subiu para ${fN(B.forcaSem)} treinos por semana`);
  if (r1 && r0.gordura != null && r1.gordura != null && r0.gordura - r1.gordura >= 0.5)
    bons.push(`a gordura corporal caiu de ${fN(r0.gordura)}% para ${fN(r1.gordura)}%`);
  if (r1 && r0.massa_magra != null && r1.massa_magra != null && r1.massa_magra - r0.massa_magra >= 0.5)
    bons.push(`ganhou ${fN(r1.massa_magra - r0.massa_magra)} kg de massa magra`);
  const lista = (l) => (l.length > 1 ? l.slice(0, -1).join('; ') + '; e ' + l[l.length - 1] : l[0]);
  let t = `${nome ? nome + ', ' : ''}${meses} ${meses === 1 ? 'mês' : 'meses'} de Nexos!`;
  t += bons.length
    ? ` Comparando o seu primeiro mês com agora: ${lista(bons)}. Isso é resultado da sua constância.`
    : ' Os números ainda estão parecidos com o início, e isso é normal: evolução de verdade leva tempo e vem com constância.';
  t += ' Próximo objetivo: seguir firme no plano e a gente compara de novo no próximo mês.';
  return t;
}

// tela cheia da Nexos (análise do treino, boletim de prontidão): fecha pelo X, pelo "voltar" do celular ou pelo Esc
function telaCheia(cls, rotulo, html) {
  document.querySelectorAll('.fb-tela').forEach((x) => x.remove());
  const el = document.createElement('div');
  el.className = 'fb-tela ' + cls;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', rotulo);
  el.innerHTML = html;
  document.body.appendChild(el);
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => el.classList.add('on'));
  try {
    history.pushState({ ...(history.state || {}), nxTela: 1 }, '');
  } catch {}
  let fechada = false;
  const fechar = (semVoltar) => {
    if (fechada) return;
    fechada = true;
    window.removeEventListener('popstate', aoVoltar);
    document.removeEventListener('keydown', aoTecla);
    el.classList.remove('on');
    document.body.style.overflow = '';
    setTimeout(() => el.remove(), 220);
    if (!semVoltar && history.state && history.state.nxTela) history.back();
  };
  const aoVoltar = () => fechar(true);
  const aoTecla = (e) => e.key === 'Escape' && fechar();
  window.addEventListener('popstate', aoVoltar);
  document.addEventListener('keydown', aoTecla);
  const x = el.querySelector('.fb-x');
  if (x) x.onclick = () => fechar();
  el.fechar = fechar;
  return el;
}
// comentário do treinador sobre um treino (fica no treino, não vai para o chat)
// abre em tela cheia com a identidade da Nexos: pronto para virar print e ir para o Instagram
function comentarTreino(c, al, sugerido) {
  const tinha = !!c.comentario_treinador;
  const nome = (al && al.nome) || 'Aluno';
  const titulo =
    c.titulo || (typeof nomeTipo === 'function' && c.tipo && c.tipo !== 'livre' ? nomeTipo(c.tipo) : 'Corrida');
  const dia = c.data || c.inicio;
  const pace = typeof ehCorr === 'function' && ehCorr(c) && c.distancia_m > 0 && c.duracao_s ? fmtPace(paceDe(c)) : '';
  const stats = [
    c.distancia_m > 0 ? [fmtKm(c.distancia_m, 1), 'distância'] : null,
    c.duracao_s ? [fmtDur(c.duracao_s), 'tempo'] : null,
    pace ? [pace.replace('/km', ''), 'pace /km'] : null,
    c.fc_media ? [`${Math.round(c.fc_media)}`, 'FC média'] : null,
  ].filter(Boolean);
  const assina = S.me && S.me.nome ? S.me.nome.split(' ').slice(0, 2).join(' ') : 'Treinador Nexos';
  document.querySelector('.fb-tela')?.remove();
  const el = document.createElement('div');
  el.className = 'fb-tela';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Comentário sobre o treino');
  el.innerHTML = `<div class="fb-fundo" aria-hidden="true">
      <div class="fb-grade"></div><div class="fb-luz a"></div><div class="fb-luz b"></div>
      <img class="fb-marca" src="icons/simbolo.svg" alt="">
      <div class="fb-ecg"><svg viewBox="0 0 800 120" preserveAspectRatio="none"><path d="M0 70 L40 70 L52 62 L60 70 L74 70 L80 78 L88 20 L96 96 L104 70 L130 70 L142 58 L156 70 L200 70 L200 70 L240 70 L252 62 L260 70 L274 70 L280 78 L288 20 L296 96 L304 70 L330 70 L342 58 L356 70 L400 70 L400 70 L440 70 L452 62 L460 70 L474 70 L480 78 L488 20 L496 96 L504 70 L530 70 L542 58 L556 70 L600 70 L600 70 L640 70 L652 62 L660 70 L674 70 L680 78 L688 20 L696 96 L704 70 L730 70 L742 58 L756 70 L800 70"/></svg></div>
      <div class="fb-ecg b"><svg viewBox="0 0 800 120" preserveAspectRatio="none"><path d="M0 70 L40 70 L52 62 L60 70 L74 70 L80 78 L88 20 L96 96 L104 70 L130 70 L142 58 L156 70 L200 70 L200 70 L240 70 L252 62 L260 70 L274 70 L280 78 L288 20 L296 96 L304 70 L330 70 L342 58 L356 70 L400 70 L400 70 L440 70 L452 62 L460 70 L474 70 L480 78 L488 20 L496 96 L504 70 L530 70 L542 58 L556 70 L600 70 L600 70 L640 70 L652 62 L660 70 L674 70 L680 78 L688 20 L696 96 L704 70 L730 70 L742 58 L756 70 L800 70"/></svg></div>
      <div class="fb-scan"></div>
      ${Array.from({ length: 16 }, (_, k) => `<i class="fb-pt" style="left:${(k * 37 + 11) % 100}%;animation-delay:-${(k * 1.7) % 12}s;animation-duration:${9 + (k % 5) * 2}s"></i>`).join('')}
      <span class="fb-dado d3"><b class="fb-vivo"></b>${c.distancia_m > 0 ? esc(fmtKm(c.distancia_m, 1)) : 'Nexos'}${pace ? ` · ${esc(pace)}` : ''}${c.fc_media ? ` · ${Math.round(c.fc_media)} bpm` : ''}</span>
    </div>
    <button class="fb-x" aria-label="Fechar">${I.x || '×'}</button>
    <div class="fb-conteudo">
      <header class="fb-topo"><img src="icons/wordmark.svg" alt="Nexos Performance e Saúde"></header>
      <div class="fb-card">
        <p class="fb-eyebrow">Análise do treinador</p>
        <div class="fb-nome">${esc(nome)}</div>
        <div class="fb-treino">${esc(titulo)}${dia ? ` · ${esc(fmtDia(dia))}` : ''}</div>
        ${stats.length ? `<div class="fb-stats">${stats.map(([v, l]) => `<div><b>${esc(v)}</b><span>${l}</span></div>`).join('')}</div>` : ''}
        <div class="fb-texto"><span class="fb-aspas" aria-hidden="true">“</span>
          <textarea id="ct-txt" rows="5" placeholder="Escreva a sua análise sobre o treino" autofocus>${esc(c.comentario_treinador || sugerido || '')}</textarea></div>
        <div class="fb-assina"><img src="icons/simbolo.svg" alt=""><div><b>${esc(assina)}</b><span>Treinador · Nexos Performance e Saúde</span></div></div>
      </div>
      <div class="fb-acoes"><button class="btn block" id="ct-salvar">${tinha ? 'Salvar comentário' : 'Enviar comentário'}</button>
      ${tinha ? '<button class="fb-apagar" id="ct-apagar">Remover comentário</button>' : ''}</div>
    </div>`;
  document.body.appendChild(el);
  document.body.style.overflow = 'hidden';
  const ta = el.querySelector('#ct-txt');
  // a caixa cresce com o texto: o print mostra o comentário inteiro, sem barra de rolagem
  const ajustar = () => {
    ta.style.height = 'auto';
    ta.style.height = ta.scrollHeight + 'px';
  };
  ta.addEventListener('input', ajustar);
  requestAnimationFrame(() => {
    el.classList.add('on');
    ajustar();
  });
  setTimeout(() => ta.focus({ preventScroll: true }), 300);
  // o "voltar" do celular fecha a tela, como os outros painéis
  try {
    history.pushState({ ...(history.state || {}), nxFeedback: 1 }, '');
  } catch {}
  let fechada = false;
  const fechar = (semVoltar) => {
    if (fechada) return;
    fechada = true;
    window.removeEventListener('popstate', aoVoltar);
    document.removeEventListener('keydown', aoTecla);
    el.classList.remove('on');
    document.body.style.overflow = '';
    setTimeout(() => el.remove(), 220);
    if (!semVoltar && history.state && history.state.nxFeedback) history.back();
  };
  const aoVoltar = () => fechar(true);
  const aoTecla = (e) => e.key === 'Escape' && fechar();
  window.addEventListener('popstate', aoVoltar);
  document.addEventListener('keydown', aoTecla);
  el.querySelector('.fb-x').onclick = () => fechar();
  const enviar = async (texto) => {
    const bt = el.querySelector('#ct-salvar');
    bt.disabled = true;
    bt.textContent = 'Enviando…';
    const { data, error } = await sb.functions.invoke('nx-push', {
      body: { acao: 'visto', tipo: 'corrida', id: c.id, comentario: texto },
    });
    if (error || (data && data.erro)) {
      bt.disabled = false;
      bt.textContent = 'Tentar de novo';
      return toast((data && data.erro) || 'Não foi possível salvar agora.', true);
    }
    fechar();
    toast(texto ? 'Comentário enviado! O aluno vê no treino.' : 'Comentário removido.');
    contarNaoVistos()
      .then(dockStaff)
      .catch(() => {});
    setTimeout(router, 60);
  };
  el.querySelector('#ct-salvar').onclick = () => {
    const t = ta.value.trim();
    if (!t) return toast('Escreva o comentário.', true);
    enviar(t);
  };
  const ap = el.querySelector('#ct-apagar');
  if (ap) ap.onclick = () => confirm('Remover o comentário deste treino?') && enviar('');
}
async function marcarVisto(b) {
  const [tipo, id] = b.dataset.visto.split('|');
  b.disabled = true;
  b.textContent = '…';
  const { data, error } = await sb.functions.invoke('nx-push', { body: { acao: 'visto', tipo, id } });
  if (error || (data && data.erro)) {
    b.disabled = false;
    b.innerHTML = `${I.check} Visto`;
    return toast((data && data.erro) || 'Não foi possível marcar agora.', true);
  }
  const linha = b.closest('.ativ-row'),
    guard = document.getElementById('ativ-vistos-l');
  b.outerHTML = `<span class="visto-ok" title="Você já viu">${I.check}</span>`;
  // na Hoje, o treino visto sai da lista principal e vai para os já vistos
  if (linha && linha.closest('.card.ativ') && !linha.closest('#ativ-vistos-l')) {
    linha.classList.add('javi-saindo');
    setTimeout(() => {
      if (guard) guard.prepend(linha);
      else linha.remove();
      linha.classList.remove('javi-saindo');
    }, 220);
  }
  toast('Visto! O aluno foi avisado que você analisou o treino.');
  contarNaoVistos()
    .then(dockStaff)
    .catch(() => {});
}
// separação por treinador: cada um vê só os próprios alunos (e os que ainda estão sem treinador, para alguém assumir)
const formMeu = (f) => !f.criado_por || f.criado_por === S.user.id;
// regra do responsável fixo: o responsável (treinador_id) fica com o plano, a cobrança e o contato principal e não muda
// quando o aluno ganha uma modalidade; cada modalidade pode ter o seu treinador (vazio = o próprio responsável)
// alunos do treinador: os que ele é o responsável e os que ele treina na força ou na corrida
const podeAprovar = (m) => !!m && (!m.treinador_id || m.treinador_id === S.user.id);
const ehMeuAluno = (m) =>
  !!m &&
  (!m.treinador_id ||
    m.treinador_id === S.user.id ||
    m.treinador_forca_id === S.user.id ||
    m.treinador_corrida_id === S.user.id);
// só o responsável: plano, mensalidades e financeiro ficam com ele
const ehMeuResponsavel = (m) => !!m && (!m.treinador_id || m.treinador_id === S.user.id);
// a corrida do aluno é comigo: sou o treinador de corrida ou, sem um, o responsável
const ehMinhaCorrida = (m) =>
  !!m && (m.treinador_corrida_id ? m.treinador_corrida_id === S.user.id : ehMeuResponsavel(m));
// aluno de outro treinador que treina força comigo
const soForcaComigo = (m) => !!m && m.treinador_forca_id === S.user.id && !ehMeuResponsavel(m);
// aluno de outro treinador que treina corrida comigo
const soCorridaComigo = (m) => !!m && m.treinador_corrida_id === S.user.id && !ehMeuResponsavel(m);
async function idsMeusAlunos() {
  const { data } = await sb
    .from('nx_membros')
    .select('user_id,treinador_id,treinador_forca_id,treinador_corrida_id')
    .eq('org_id', S.org.id)
    .eq('papel', 'aluno');
  return new Set((data || []).filter(ehMeuAluno).map((m) => m.user_id));
}
async function staffHoje() {
  loading();
  // as buscas que não dependem de nada saem juntas, logo no começo (menos espera para abrir a tela)
  const jaViP = jaViCarregar();
  const fimPlP = fimPlanilhas();
  const seteDias = new Date(Date.now() - 7 * 864e5).toISOString();
  // a Hoje mostra só a semana atual (de segunda a domingo); na segunda tudo zera e o que passou fica em Semanas anteriores
  const semIni = (() => {
    const d = inicioSemana();
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  })();
  const segAtual = isoDia(inicioSemana()),
    segPass = somaDias(segAtual, -7),
    segProx = somaDias(segAtual, 7);
  const prontP = sb
    .from('nx_prontidao')
    .select('aluno_id,dia,total,dor,dor_locais,alerta')
    .eq('org_id', S.org.id)
    .eq('dia', hojeISO())
    .then(
      (r) => r.data || [],
      () => [],
    );
  const resgP = sb
    .from('nx_resgates')
    .select('aluno_id,enviado_em')
    .eq('org_id', S.org.id)
    .gte('enviado_em', new Date(Date.now() - 7 * 864e5).toISOString())
    .then(
      (r) => r.data || [],
      () => [],
    );
  const satP = sb
    .from('nx_satisfacao')
    .select('aluno_id,nota,criado_em')
    .eq('org_id', S.org.id)
    .eq('adiada', false)
    .lte('nota', 6)
    .gte('criado_em', new Date(Date.now() - 14 * 864e5).toISOString())
    .then(
      (r) => r.data || [],
      () => [],
    );
  const cicP = sb
    .from('nx_ciclo_dias')
    .select('aluno_id,colica_int,fluxo')
    .eq('org_id', S.org.id)
    .eq('dia', hojeISO())
    .then(
      (r) => r.data || [],
      () => [],
    );
  const cargasP = buscarCargas(null).catch(() => ({}));
  // scans corporais que ainda esperam a análise do treinador
  const contatoP = contatoLista();
  const scanP = sb
    .from('nx_scan')
    .select('id,aluno_id,criado_em,pontuacao')
    .eq('org_id', S.org.id)
    .is('enviado_em', null)
    .order('criado_em', { ascending: false })
    .then(
      (r) => r.data || [],
      () => [],
    );
  const [{ data: membrosT }, sessT, corrT, anamsT, avsT, cobsT, provasEqT, planoResT, treinosResT, libsResT] =
    await Promise.all([
      sb
        .from('nx_membros')
        .select(
          'user_id,nome,email,ativo,aprovacao,pedido_em,objetivo,criado_em,sexo,treinador_id,treinador_forca_id,treinador_corrida_id,foto_url,nascimento,telefone,modalidades,disponibilidade,corrida',
        )
        .eq('org_id', S.org.id)
        .eq('papel', 'aluno')
        .order('nome'),
      buscarSessoes(null, 300),
      sb
        .from('nx_corridas')
        .select('id,aluno_id,data,tipo,distancia_m,duracao_s,rpe,dor,dor_local,cansaco,sono,visto_treinador,plano_id')
        .eq('org_id', S.org.id)
        .order('data', { ascending: false })
        .limit(300)
        .then((r) => r.data || []),
      sb
        .from('nx_anamneses')
        .select('aluno_id,parq_positivo,visto_treinador,atestado_path')
        .eq('org_id', S.org.id)
        .then((r) => r.data || []),
      sb
        .from('nx_avaliacoes')
        .select('aluno_id,data,proxima')
        .eq('org_id', S.org.id)
        .order('data', { ascending: false })
        .then((r) => r.data || []),
      sb
        .from('nx_cobrancas')
        .select('id,aluno_id,valor,vencimento,status,competencia,repasse_para,repasse_valor')
        .eq('org_id', S.org.id)
        .in('status', ['aberta', 'informada'])
        .then((r) => r.data || []),
      sb
        .from('nx_participacoes')
        .select('aluno_id,titulo,data,distancia')
        .eq('org_id', S.org.id)
        .gte('data', hojeISO())
        .lte('data', isoDia(Date.now() + 21 * 864e5))
        .order('data')
        .then((r) => r.data || [])
        .catch(() => []),
      sb
        .from('nx_plano_corrida')
        .select('id,aluno_id,data,tipo,liberado')
        .eq('org_id', S.org.id)
        .gte('data', segPass)
        .lte('data', somaDias(segProx, 6))
        .then((r) => r.data || [])
        .catch(() => []),
      sb
        .from('nx_treinos')
        .select('aluno_id,dias,ativo')
        .eq('org_id', S.org.id)
        .eq('ativo', true)
        .then((r) => r.data || [])
        .catch(() => []),
      sb
        .from('nx_forca_semanas')
        .select('aluno_id,semana')
        .eq('org_id', S.org.id)
        .gte('semana', segPass)
        .then((r) => r.data || [])
        .catch(() => []),
      contarNaoVistos(),
      contarMsgNovas(),
    ]);
  const membros = (membrosT || []).filter(ehMeuAluno),
    vis = new Set(membros.map((m) => m.user_id)),
    soMeus = (l) => (l || []).filter((x) => vis.has(x.aluno_id));
  // as mensalidades ficam com o responsável; a corrida e as provas, com quem treina a corrida do aluno
  const visResp = new Set(membros.filter(ehMeuResponsavel).map((m) => m.user_id)),
    soResp = (l) => (l || []).filter((x) => visResp.has(x.aluno_id));
  const visCorr = new Set(membros.filter(ehMinhaCorrida).map((m) => m.user_id)),
    soCorr = (l) => (l || []).filter((x) => visCorr.has(x.aluno_id));
  const [sess, anams, avs, treinosRes, libsRes] = [sessT, anamsT, avsT, treinosResT, libsResT].map(soMeus);
  const [corr, provasEq, planoRes] = [corrT, provasEqT, planoResT].map(soCorr);
  const cobs = soResp(cobsT);
  dockStaff();
  const [fimPl] = await Promise.all([fimPlP, jaViP]);
  const ativos = (membros || []).filter((m) => m.ativo);
  // só quem gerou o link aprova (pedido sem dono, de link antigo, aparece para a equipe toda)
  const pendentes = (membros || [])
    .filter((m) => m.aprovacao === 'pendente' && podeAprovar(m))
    .sort((a, b) => ((a.pedido_em || '') < (b.pedido_em || '') ? 1 : -1));
  S.cache.pendentes = pendentes.length;
  dockStaff();
  const hoje = hojeISO();
  const ultimoTreino = {};
  sess.forEach((s) => {
    if (!ultimoTreino[s.aluno_id] || s.iniciado_em > ultimoTreino[s.aluno_id]) ultimoTreino[s.aluno_id] = s.iniciado_em;
  });
  corr.forEach((c) => {
    if (!ultimoTreino[c.aluno_id] || c.data > ultimoTreino[c.aluno_id]) ultimoTreino[c.aluno_id] = c.data;
  });
  const ultAval = {};
  avs.forEach((a) => {
    if (!ultAval[a.aluno_id]) ultAval[a.aluno_id] = a;
  });
  const [pronts, cargas, cicH, satB, resgs, scans, contatos] = await Promise.all([
    prontP,
    cargasP,
    cicP,
    satP,
    resgP,
    scanP,
    contatoP,
  ]);
  const contatoDe = Object.fromEntries((contatos || []).map((c) => [c.id, c]));
  const alertas = ativos
    .map((m) => {
      const id = m.user_id,
        l = [];
      const ch = cicH.find((x) => x.aluno_id === id);
      if (ch && ((ch.colica_int != null && ch.colica_int >= 7) || ch.fluxo === 'intenso'))
        l.push({
          p: 2,
          k: 'ciclo:' + hoje,
          t:
            ch.colica_int != null && ch.colica_int >= 7
              ? `Cólica forte hoje (${ch.colica_int}/10)`
              : 'Fluxo menstrual intenso hoje',
          cls: 'warn',
          ir: '#/prontidao-equipe',
        });
      const sb_ = satB.find((x) => x.aluno_id === id);
      if (sb_)
        l.push({
          p: 2,
          k: 'satisf',
          t: `Nota ${sb_.nota} na pesquisa de satisfação`,
          cls: 'warn',
          ir: `#/laboratorio/assessoria`,
        });
      const cg = cargas[id];
      if (cg && cg.nivel)
        l.push({
          p: cg.nivel === 'alto' ? 1 : 2,
          k: 'carga:' + cg.nivel,
          t: cg.curto,
          cls: cg.nivel === 'alto' ? 'err' : 'warn',
          ir: `#/aluno/${id}/${faz('corrida', m) && ehMinhaCorrida(m) ? 'corrida' : 'forca'}`,
        });
      const pr = pronts.find((x) => x.aluno_id === id && x.alerta);
      if (pr)
        l.push({
          p: 1,
          k: 'pront:' + hoje,
          t: `Prontidão baixa hoje (${pr.total}/20)${pr.dor_locais && pr.dor_locais.length ? ' · dor: ' + pr.dor_locais.map(nomeRegDor).join(', ') : ''}`,
          cls: 'err',
          ir: `#/aluno/${id}/saude`,
        });
      const dorS = sess.find((s) => s.aluno_id === id && s.dor && !s.visto_treinador && s.iniciado_em > seteDias);
      const dorC = corr.find((c) => c.aluno_id === id && c.dor && !c.visto_treinador && c.data > seteDias);
      if (dorS || dorC)
        l.push({
          p: 1,
          k: 'dor:' + (dorS ? dorS.id : dorC.id),
          t: dorS && dorS.dor_local ? `Dor: ${dorS.dor_local}` : 'Relatou dor',
          cls: 'err',
          ir: dorS ? `#/aluno/${id}/historico` : `#/corrida/${dorC.id}`,
        });
      // termômetro dos últimos 7 dias (check-ins de força e corrida)
      const ck = [
        ...sess
          .filter((s) => s.aluno_id === id && s.iniciado_em > semIni)
          .map((s) => ({ e: s.esforco, dor: s.dor, c: s.cansaco, so: s.sono })),
        ...corr
          .filter((c) => c.aluno_id === id && c.data > semIni)
          .map((c) => ({ e: c.rpe, dor: c.dor, c: c.cansaco, so: c.sono })),
      ];
      const esf = ck.filter((x) => x.e != null).map((x) => x.e);
      const ir = `#/aluno/${id}/historico`;
      if (!dorS && !dorC && ck.filter((x) => x.dor).length >= 2)
        l.push({ p: 1, k: 'dor-rep', t: 'Dor repetida na semana', cls: 'err', ir });
      if (
        esf.filter((e) => e >= 8).length >= 3 ||
        (esf.length >= 3 && esf.reduce((a, b) => a + b, 0) / esf.length >= 7.5)
      )
        l.push({ p: 1, k: 'sobrecarga', t: 'Sobrecarga: esforço alto', cls: 'err', ir });
      if (ck.filter((x) => x.c === 2).length >= 2) l.push({ p: 2, k: 'cansaco', t: 'Muito cansado', cls: 'warn', ir });
      if (ck.filter((x) => x.so === 2).length >= 2) l.push({ p: 2, k: 'sono', t: 'Dormindo mal', cls: 'warn', ir });
      const an = anams.find((a) => a.aluno_id === id);
      if (an && an.parq_positivo && !an.visto_treinador)
        l.push({ p: 1, k: 'parq', t: 'PAR-Q com “sim”', cls: 'err', ir: `#/aluno/${id}/saude` });
      else if (an && an.parq_positivo && !an.atestado_path)
        l.push({ p: 3, k: 'atestado', t: 'Sem atestado médico', cls: 'warn', ir: `#/aluno/${id}/saude` });
      const pv = provasEq.find((x) => x.aluno_id === id);
      if (pv) {
        const dd = diasAte(pv.data);
        l.push({
          p: 2,
          k: 'prova:' + pv.data,
          t: `Prova ${dd === 0 ? 'hoje' : dd === 1 ? 'amanhã' : dd < 7 ? `em ${dd} dias` : `em ${dd} dias`}`,
          cls: 'prova',
          ir: `#/aluno/${id}/corrida`,
        });
      }
      const scn = scans.find((x) => x.aluno_id === id);
      if (scn)
        l.push({
          p: 2,
          k: 'scan:' + scn.id,
          t: `Fez o scan corporal${(scn.pontuacao || {}).total != null ? ' · nota ' + scn.pontuacao.total : ''}`,
          cls: 'acc',
          ir: `#/aluno/${id}/scan/${scn.id}`,
        });
      const msgs = (S.cache.msgPorAluno || {})[id];
      if (msgs)
        l.push({
          p: 2,
          k: 'msg:' + msgs,
          t: `${msgs} mensage${msgs > 1 ? 'ns' : 'm'}`,
          cls: 'acc',
          ir: `#/aluno/${id}/conversa`,
        });
      // há muitos dias sem Visto ou comentário seu nos treinos dele: some quando você responde um treino
      const ct = contatoDe[id];
      if (ct && ct.nivel === 'atrasado')
        l.push({
          p: 3,
          k: 'contato:' + (ct.ultimo || 'nunca'),
          t: `Sem feedback de treino há ${ct.dias} dias · ${ct.pend} esperando`,
          cls: 'warn',
          ir: `#/aluno/${id}/historico`,
        });
      const inf = cobs.find((c) => c.aluno_id === id && c.status === 'informada');
      if (inf)
        l.push({ p: 2, k: 'pagou:' + inf.id, t: 'Avisou que pagou', cls: 'acc', ir: '#/financeiro', cob: inf.id });
      const atr = cobs.find((c) => c.aluno_id === id && c.status === 'aberta' && c.vencimento < hoje);
      if (atr) l.push({ p: 3, k: 'atraso:' + atr.id, t: 'Mensalidade atrasada', cls: 'warn', ir: '#/financeiro' });
      const ult = ultimoTreino[id];
      const dd = ult ? diasDesde(ult) : diasDesde(m.criado_em);
      const rsg = resgs.find((x) => x.aluno_id === id);
      if (dd >= 7)
        l.push({
          p: rsg ? 4 : dd >= 21 ? 1 : 3,
          k: ult ? 'sem-treino' + (rsg ? ':msg' : '') : 'nunca-treinou',
          t: ult
            ? `Sem treinar há ${dd} dias${rsg ? ` · mensagem enviada ${fmtCurto(rsg.enviado_em)}` : ''}`
            : 'Ainda não treinou',
          cls: rsg ? '' : dd >= 21 ? 'err' : 'warn',
          ir: `#/aluno/${id}/conversa`,
          resg: ult && dd >= RESGATE_DIAS && !rsg ? dd : 0,
        });
      if (faz('corrida', m) && ehMinhaCorrida(m)) {
        const sp = statusPlanilha(fimPl[id]);
        if (sp.d < 0)
          l.push({
            p: 1,
            k: fimPl[id] ? 'planilha-acabou' : 'sem-planilha',
            t: fimPl[id] ? 'Planilha acabou, sem a próxima' : 'Sem planilha de corrida',
            cls: 'err',
            ir: `#/aluno/${id}/corrida`,
            cic: true,
          });
        else if (sp.d <= 4)
          l.push({
            p: 2,
            k: 'planilha-acaba',
            t: `Planilha acaba ${sp.d === 0 ? 'hoje' : sp.d === 1 ? 'amanhã' : `em ${sp.d} dias`}`,
            cls: 'warn',
            ir: `#/aluno/${id}/corrida`,
          });
      }
      const av = ultAval[id];
      if (av && av.proxima && av.proxima < hoje) {
        const dd = Math.round((dia(hoje) - dia(av.proxima)) / 864e5);
        l.push({
          p: dd > 30 ? 2 : 3,
          k: 'reaval:' + av.proxima,
          t: `Reavaliação vencida desde ${fmtCurto(av.proxima)}${dd > 30 ? ` (${dd} dias)` : ''}`,
          cls: 'warn',
          ir: `#/aluno/${id}/avaliacoes`,
        });
      }
      l.sort((a, b) => a.p - b.p);
      return { m, l };
    })
    .filter((x) => x.l.length)
    .sort((a, b) => a.l[0].p - b.l[0].p || a.m.nome.localeCompare(b.m.nome));
  const nomes = Object.fromEntries((membros || []).map((m) => [m.user_id, m.nome]));
  const alMeus = alertas;
  const recentes = [
    ...sess
      .filter((s) => s.iniciado_em > semIni)
      .map((s) => ({
        id: s.id,
        tp: 'sessao',
        t: s.iniciado_em,
        novo: !s.visto_treinador,
        h: `#/aluno/${s.aluno_id}/historico`,
        n: nomes[s.aluno_id],
        m: (membros || []).find((x) => x.user_id === s.aluno_id),
        d: `${esc(s.treino_titulo || 'Treino')}${s.esforco != null ? ` · esforço ${s.esforco}` : ''}`,
        dor: s.dor,
        ic: I.lib,
      })),
    ...corr
      .filter((c) => c.data > semIni)
      .map((c) => ({
        id: c.id,
        tp: 'corrida',
        t: c.data,
        novo: !c.visto_treinador,
        h: `#/corrida/${c.id}`,
        n: nomes[c.aluno_id],
        m: (membros || []).find((x) => x.user_id === c.aluno_id),
        d: ehCorr(c) ? `${fmtKm(c.distancia_m, 1)} · ${fmtPace(paceDe(c))}` : `${nomeAtiv(c)} · ${resumoAtiv(c)}`,
        dor: c.dor,
        ic: icCorr((membros || []).find((x) => x.user_id === c.aluno_id)),
      })),
  ].sort((a, b) => (a.t < b.t ? 1 : -1));
  const treinosSemana = recentes.length;
  // ---- resumo da semana (alunos do treinador) ----
  const meus = ativos;
  const naSem = (d, s0) => {
    const x = String(d).length === 10 ? String(d) : isoDia(d);
    return x >= s0 && x <= somaDias(s0, 6);
  };
  const alvoLib = new Date().getDay() >= 1 && new Date().getDay() <= 4 ? segAtual : segProx; // seg–qui: esta semana · sex–dom: a próxima
  const rs = { treinaram: [], faltaram: [], provas: [], semLib: [] };
  meus.forEach((m) => {
    const id = m.user_id;
    const sP = sess.filter((s) => s.aluno_id === id && naSem(s.iniciado_em, segPass)),
      cP = corr.filter((c) => c.aluno_id === id && naSem(c.data, segPass));
    if (sP.length || cP.length)
      rs.treinaram.push({
        m,
        d: [cP.length ? `${cP.length} corrida${cP.length > 1 ? 's' : ''}` : '', sP.length ? `${sP.length} força` : '']
          .filter(Boolean)
          .join(' · '),
      });
    let prev = 0,
      fez = 0;
    if (faz('corrida', m) && ehMinhaCorrida(m)) {
      const pl = planoRes.filter((p) => p.aluno_id === id && !semCorrida(p) && p.liberado && naSem(p.data, segPass));
      prev += pl.length;
      fez += pl.filter((p) => cP.some((c) => c.plano_id === p.id || (ehCorr(c) && isoDia(c.data) === p.data))).length;
    }
    if (faz('musculacao', m) && libsRes.some((l) => l.aluno_id === id && l.semana === segPass)) {
      const off = dispDe(m).off_forca || [];
      const pf = treinosRes
        .filter((t) => t.aluno_id === id)
        .reduce((a, t) => a + (t.dias || []).filter((d) => !off.includes(d)).length, 0);
      prev += pf;
      fez += Math.min(pf, sP.length);
    }
    if (prev && fez < prev) rs.faltaram.push({ m, d: `fez ${fez} de ${prev}`, f: prev - fez });
    const pv = provasEq.find((x) => x.aluno_id === id && diasAte(x.data) <= 14);
    if (pv) {
      const dd = diasAte(pv.data);
      rs.provas.push({
        m,
        d: `${esc(pv.titulo)} · ${dd === 0 ? 'hoje' : dd === 1 ? 'amanhã' : `em ${dd} dias`}`,
        h: `#/aluno/${id}/corrida`,
      });
    }
    const falta = [];
    if (faz('corrida', m) && ehMinhaCorrida(m)) {
      const pl = planoRes.filter((p) => p.aluno_id === id && naSem(p.data, alvoLib));
      if (!pl.length) falta.push('corrida vazia');
      else if (pl.some((p) => !p.liberado)) falta.push('corrida');
    }
    if (
      faz('musculacao', m) &&
      treinosRes.some((t) => t.aluno_id === id && (t.dias || []).length) &&
      !libsRes.some((l) => l.aluno_id === id && l.semana === alvoLib)
    )
      falta.push('força');
    if (falta.length)
      rs.semLib.push({ m, d: falta.join(' · '), h: `#/aluno/${id}/${falta[0] === 'força' ? 'forca' : 'corrida'}` });
  });
  rs.faltaram.sort((a, b) => b.f - a.f);
  const ehSeg = new Date().getDay() === 1;
  const resumoHTML = meus.length
    ? `<div class="section"><div class="section-h"><h2 class="h2">${ehSeg ? 'Resumo da semana' : 'Semana passada'}</h2><span class="small muted">${fmtCurto(segPass)} a ${fmtCurto(somaDias(segPass, 6))}</span></div>
    <div class="rs-grid">${[
      ['treinaram', rs.treinaram.length, `de ${meus.length} treinaram`, 'ok'],
      ['faltaram', rs.faltaram.length, 'faltaram treino', rs.faltaram.length ? 'warn' : ''],
      ['provas', rs.provas.length, 'provas em 14 dias', ''],
      [
        'semLib',
        rs.semLib.length,
        `sem liberar ${alvoLib === segAtual ? 'esta semana' : 'a próxima'}`,
        rs.semLib.length ? 'err' : '',
      ],
    ]
      .map(
        ([k, n, t, c]) =>
          `<button class="rs-t ${c}" data-rs="${k}" ${n ? '' : 'disabled'}><b>${n}</b><span>${t}</span></button>`,
      )
      .join('')}</div>
    ${Object.entries(rs)
      .filter(([, l]) => l.length)
      .map(
        ([k, l]) =>
          `<div class="card rs-lista" data-rsl="${k}" hidden>${l.map((x) => `<a class="ativ-l" href="${x.h || `#/aluno/${x.m.user_id}/historico`}">${avAluno(x.m, 'sm')}<b class="grow ellip">${esc(x.m.nome)}</b><span class="small muted">${x.d}</span></a>`).join('')}</div>`,
      )
      .join('')}</div>`
    : '';
  const comp = compDe();
  // a receber: a parte que fica comigo (sem a metade repassada) e os repasses que vêm para mim
  const repEu = await sb.rpc('nx_meus_repasses', { p_org: S.org.id, p_comp: comp }).then(
    (r) => r.data || [],
    () => [],
  );
  const aReceber =
    cobs.filter((c) => c.competencia === comp).reduce((a, c) => a + liquidoDe(c), 0) +
    repEu.filter((r) => ['aberta', 'informada'].includes(r.status)).reduce((a, r) => a + +r.repasse_valor, 0);
  const h = new Date().getHours();
  const saud = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const st = S.cache.hoje || (S.cache.hoje = { tudo: false });
  $app.innerHTML = `
    <div class="top"><div class="top-brand"><img src="${LOGO.s()}" alt=""><span class="eyebrow">${esc(S.org.nome)}</span></div><div class="top-acoes">${sinoHTML()}<a class="top-foto" href="#/perfil" aria-label="Meu perfil" title="Meu perfil">${fotoHTML(S.me)}</a></div></div>
    ${demoFaixaHTML()}<h1 class="h1">${saud}, ${esc(firstName(S.me.nome))}</h1>
    <p class="muted" id="al-cont" style="margin-top:6px">${alMeus.length ? `${alMeus.length} aluno${alMeus.length > 1 ? 's seus pedem' : ' seu pede'} atenção hoje.` : 'Seus alunos estão em dia.'}</p><div id="agenda-hoje" style="margin-top:12px"></div><div id="ct-hoje"></div>
    <div id="tarefas-hoje"></div>
    <div id="cic-term"></div>
    <div id="testes-eq"></div>
    <div id="energia-eq"></div>
    <div id="faltas-eq"></div>
    <div id="calor-sug"></div>
    ${
      pendentes.length
        ? `<div class="section"><div class="section-h"><h2 class="h2">Novos alunos para aprovar</h2><span class="tag acc">${pendentes.length}</span></div><div class="stack">${pendentes
            .map(
              (m) => `<div class="card aprovar" data-pend="${m.user_id}">
      <div class="row" style="gap:12px">${avAluno(m)}<div class="grow" style="min-width:0"><b class="ellip" style="display:block">${esc(m.nome)}</b><span class="small muted ellip" style="display:block">${esc(m.email || '')}</span></div><span class="tiny dim">${m.pedido_em ? quando(m.pedido_em) : ''}</span></div>
      ${(() => {
        const md = m.modalidades || [],
          c = md.includes('corrida'),
          f = md.includes('musculacao');
        const ic = (c ? selo('corrida', 'sm') : '') + (f ? selo('forca', 'sm') : '');
        const t =
          (ic ? `<span class="pend-ic">${ic}</span>` : '') +
          `<span>${c && f ? 'Este aluno é de <b>corrida e musculação</b>' : c ? 'Este aluno é <b>só de corrida</b>' : f ? 'Este aluno é <b>só de musculação</b>' : 'Não marcou a modalidade'}</span>`;
        return `<div class="pend-mod">${t}</div>`;
      })()}
      ${m.objetivo ? `<p class="small muted" style="margin-top:6px">Objetivo: ${esc(String(m.objetivo).slice(0, 90))}</p>` : ''}
      <p class="small muted" style="margin-top:8px">Preencheu a ficha de entrada e pediu acesso ao app.</p>
      <div class="row" style="gap:8px;margin-top:10px"><button class="btn sm" data-aprovar="${m.user_id}">${I.check} Aprovar</button><button class="btn sm ghost" data-recusar="${m.user_id}">Recusar</button><a class="link-btn small" href="#/aluno/${m.user_id}/saude" style="margin-left:auto">Ver ficha</a></div></div>`,
            )
            .join('')}</div></div>`
        : ''
    }
    ${cartaoPushHTML()}
    <div class="stats"><a class="stat" href="#/alunos" style="color:inherit"><b>${ativos.length}</b><span>alunos ativos</span></a><div class="stat"><b>${treinosSemana}</b><span>treinos na semana</span></div><a class="stat" href="#/financeiro" style="color:inherit"><b>${aReceber ? brl(aReceber).replace(',00', '') : 'R$ 0'}</b><span>a receber no mês</span></a></div>
    ${(() => {
      const resp = ativos.filter((m) => pronts.some((p) => p.aluno_id === m.user_id));
      const at = pronts.filter((p) => p.alerta && vis.has(p.aluno_id)).length;
      const ok = pronts.filter((p) => !p.alerta && p.total >= PRONT_BOA && vis.has(p.aluno_id)).length;
      const cgN = ativos.filter((m) => cargas[m.user_id] && cargas[m.user_id].nivel).length;
      return ativos.length
        ? `<a class="card pe-card" id="pront-eq" href="#/prontidao-equipe" style="color:inherit"><span class="ativ-ic">${PRONT_IC}</span><div class="grow" style="min-width:0"><b>Prontidão de hoje</b><div class="small muted">${resp.length} de ${ativos.length} responderam o check-in${at ? ` · <span style="color:var(--err)">${at} pede${at > 1 ? 'm' : ''} atenção</span>` : ''}${ok ? ` · ${ok} pronto${ok > 1 ? 's' : ''} para treinar` : ''}${cgN ? ` · <span style="color:var(--warn)">${cgN} com alerta de carga</span>` : ''}</div></div>${I.chev}</a>`
        : '';
    })()}
    ${ehSeg ? resumoHTML : ''}
    <div id="lib-prox"></div>
    <div id="datas-esp"></div>
    ${(() => {
      const card = ({ m, l }) =>
        `<a class="list-item alerta" href="${l[0].ir}" data-javi="${jaViChave(
          'al',
          m.user_id,
          l
            .map((x) => x.k || x.t)
            .sort()
            .join('|'),
        )}" style="color:inherit">${avAluno(m)}<div class="grow" style="min-width:0"><b class="ellip" style="display:block">${esc(m.nome)} ${modSelos(m)}${!m.treinador_id ? ' <span class="tag warn" style="vertical-align:2px">sem treinador</span>' : ''}</b><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:4px">${l
          .slice(0, 3)
          .map((x) => `<span class="tag ${x.cls}">${esc(x.t)}</span>`)
          .join(
            '',
          )}${l.length > 3 ? `<span class="tag">+${l.length - 3}</span>` : ''}</div>${l.some((x) => x.cic) ? `<button type="button" class="alerta-cic" data-cicsug="${m.user_id}">${I.run} Ver ciclo sugerido</button>` : ''}</div>${(() => {
          const rr = l.find((x) => x.resg);
          return rr
            ? `<button type="button" class="alerta-wa" data-resgate="${m.user_id}" data-dias="${rr.resg}" aria-label="Mandar mensagem de resgate">${I.wa}</button>`
            : '';
        })()}${(() => {
          const p = l[0].p;
          const n = p === 1 ? ['Alta', 'n-alta'] : p <= 3 ? ['Média', 'n-media'] : ['Baixa', 'n-baixa'];
          return `<span class="nivel ${n[1]}">${n[0]}</span>`;
        })()}</a>`;
      return alMeus.length
        ? `<div class="section"><div class="section-h"><h2 class="h2">Seus alunos pedem atenção</h2>${slashes}</div><div class="stack" id="alertas">${alMeus.map(card).join('')}</div></div>`
        : '';
    })()}
    <div id="aj-dia"></div>
    <div id="sug-hoje"></div>
    ${ehSeg ? '' : resumoHTML}
    <div class="section"><div class="section-h"><h2 class="h2">Atividade da semana</h2><div class="row" style="gap:6px;align-items:center"><a class="link-btn" href="#/feed">Retornos</a><a class="link-btn" href="#/semanas">Anteriores</a><button type="button" class="ocultar-btn ${store.get('nx_ativ_oculta', false) ? 'fechado' : ''}" id="ocultar-ativ" aria-label="${store.get('nx_ativ_oculta', false) ? 'Mostrar' : 'Ocultar'} atividade da semana" title="${store.get('nx_ativ_oculta', false) ? 'Mostrar' : 'Ocultar'}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg></button></div></div>
      <div id="ativ-corpo" ${store.get('nx_ativ_oculta', false) ? 'hidden' : ''}>${
        recentes.length
          ? (() => {
              // os que você ainda não viu ficam à vista; os já vistos ficam guardados embaixo
              const linha = (x) =>
                `<div class="ativ-row"><a class="ativ-l" href="${x.h}"><span class="ativ-av">${avAluno(x.m || { nome: x.n }, 'sm')}<i class="ativ-tipo" title="${x.tp === 'sessao' ? 'Força' : 'Corrida'}">${x.ic}</i></span><div class="grow" style="min-width:0"><b class="ellip">${esc(firstName(x.n))}</b><span class="small muted ellip">${x.d}</span></div>${x.dor ? '<span class="tag err">dor</span>' : ''}<span class="tiny dim">${quando(x.t)}</span></a>${x.novo ? `<button type="button" class="visto-btn" data-visto="${x.tp}|${x.id}">${I.check} Visto</button>` : `<span class="visto-ok" title="Você já viu">${I.check}</span>`}</div>`;
              const naoV = recentes.filter((x) => x.novo),
                jaV = recentes.filter((x) => !x.novo);
              return `<div class="card ativ">${
                naoV.length
                  ? naoV
                      .slice(0, st.tudo ? 60 : 6)
                      .map(linha)
                      .join('')
                  : '<p class="small muted" style="padding:6px 2px">Tudo visto nesta semana.</p>'
              }
        ${naoV.length > 6 ? `<button class="link-btn small" id="mais-ativ" style="margin-top:8px">${st.tudo ? 'Mostrar menos' : `Mostrar mais ${naoV.length - 6}`}</button>` : ''}
        ${jaV.length ? `<button class="link-btn small" id="ativ-vistos" style="margin-top:8px;display:block">${st.vistos ? 'Esconder' : 'Mostrar'} os ${jaV.length} já vistos</button><div id="ativ-vistos-l" ${st.vistos ? '' : 'hidden'}>${jaV.map(linha).join('')}</div>` : ''}</div>`;
            })()
          : '<div class="empty"><div class="h3">Nenhum treino nesta semana ainda</div><p class="small">A semana começa na segunda. As anteriores ficam em <a href="#/semanas">Semanas anteriores</a>.</p></div>'
      }</div>
      ${store.get('nx_ativ_oculta', false) ? `<p class="small muted" id="ativ-oculta-txt">${recentes.length} ${recentes.length === 1 ? 'atividade oculta' : 'atividades ocultas'}. Toque na seta para mostrar.</p>` : ''}
    </div>
    <div id="agenda-equipe"></div>`;
  encaixarNumeros($app);
  orbitaStaffHoje(alMeus.length);
  tarefasHoje(document.getElementById('tarefas-hoje')).catch(() => {});
  ajusteDiaEquipe(document.getElementById('aj-dia'), ativos).catch((e) => console.error(e));
  dadosSugestoes(
    ativos.map((m) => m.user_id),
    1,
  )
    .then((sg) => {
      const bx = document.getElementById('sug-hoje');
      if (!bx || !sg.length) return;
      bx.innerHTML = `<div class="section"><div class="section-h"><h2 class="h2">Sugestões do app</h2><span class="tag acc">${sg.length}</span></div><div class="stack">${sg.map((x) => sugCardHTML(x)).join('')}</div></div>`;
      bindSugestoes(bx, sg, () => {
        if (!bx.querySelector('.sug-card')) bx.innerHTML = '';
      });
    })
    .catch((e) => console.error(e));
  ciclosTerminandoHTML(vis, Object.fromEntries(membros.map((m) => [m.user_id, m.nome]))).then(
    (h) => {
      const el = document.getElementById('cic-term');
      if (el) el.innerHTML = h;
    },
    () => {},
  );
  faltasEquipe([...vis], Object.fromEntries(membros.map((m) => [m.user_id, m])));
  calorSugEquipe([...vis], Object.fromEntries(membros.map((m) => [m.user_id, m]))).catch((e) => console.error(e));
  energiaEquipe([...vis], Object.fromEntries(membros.map((m) => [m.user_id, m]))).catch((e) => console.error(e));
  testesPendentesEquipe([...vis])
    .then((ts) => {
      const box = document.getElementById('testes-eq');
      if (!box || !ts.length) return;
      const porId = Object.fromEntries(membros.map((m) => [m.user_id, m]));
      box.innerHTML = `<div class="section"><div class="section-h"><h2 class="h2">Testes para confirmar</h2><span class="tag acc">${ts.length}</span></div><div class="stack">${ts
        .map((x) => {
          const m = porId[x.c.aluno_id] || { nome: 'Aluno' };
          return `<button class="list-item" data-javi="teste:${x.c.id || x.c.aluno_id}" data-tst-aluno="${x.c.aluno_id}" style="color:inherit;text-align:left;width:100%">${avAluno(m)}<div class="grow" style="min-width:0"><b class="ellip" style="display:block">${esc(firstName(m.nome))} fez o ${esc(x.p.titulo || 'teste')}</b><div class="small muted">${diaSemDe(isoDia(x.c.data))} · confira o resultado e confirme as zonas</div></div>${I.chev}</button>`;
        })
        .join('')}</div></div>`;
      box.querySelectorAll('[data-tst-aluno]').forEach((b) => (b.onclick = () => abrirRitmosAluno(b.dataset.tstAluno)));
    })
    .catch((e) => console.error(e));
  vigiarRecolhiveis();
  bindCartaoPush();
  convidarTour();
  datasEspeciais(document.getElementById('datas-esp'), ativos);
  cartaoLiberarProxima(document.getElementById('lib-prox'), ativos).catch((e) => console.error(e));
  cartaoAgenda().catch(() => {});
  // mensagens novas dos alunos nas conversas dos treinos
  ctNaoLidasEquipe()
    .then((l) => {
      const el = document.getElementById('ct-hoje');
      if (!el || !l.length) return;
      const n = l.reduce((a, x) => a + x.n, 0);
      el.innerHTML = `<a class="list-item msg-row" href="#/feed"><span class="ativ-ic">${CT_IC}</span><div class="grow"><b>${n === 1 ? '1 mensagem nova' : n + ' mensagens novas'} nos treinos</b><div class="small muted">${l.length === 1 ? 'Em 1 treino' : 'Em ' + l.length + ' treinos'}. Toque para responder.</div></div>${I.chev}</a>`;
    })
    .catch(() => {});
  atualizarSino();
  $app.querySelectorAll('[data-visto]').forEach(
    (b) =>
      (b.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        marcarVisto(b);
      }),
  );
  $app.querySelectorAll('[data-cicsug]').forEach(
    (b) =>
      (b.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        sugestaoCicloSheet(b.dataset.cicsug);
      }),
  );
  $app.querySelectorAll('[data-resgate]').forEach(
    (b) =>
      (b.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const m = ativos.find((x) => x.user_id === b.dataset.resgate);
        if (m) abrirResgate(m, +b.dataset.dias, () => staffHoje());
      }),
  );
  $app.querySelectorAll('[data-aprovar]').forEach(
    (b) =>
      (b.onclick = async () => {
        const m = pendentes.find((x) => x.user_id === b.dataset.aprovar);
        if (!m) return;
        // primeiro quem cuida da força (se fechar sem escolher, nada é aprovado), depois aprova
        perguntarTreinadorForca(m.user_id, m.nome, () => aprovarPendente(b, m));
      }),
  );
  const aprovarPendente = async (b, m) => {
    b.disabled = true;
    b.textContent = 'Aprovando…';
    const { data: r, error } = await sb.functions.invoke('nx-email', {
      body: { org_id: S.org.id, acao: 'aprovar', aluno_id: m.user_id },
    });
    if (error || !r || r.erro) {
      b.disabled = false;
      b.innerHTML = `${I.check} Aprovar`;
      return toast((r && r.erro) || 'Não foi possível aprovar agora.', true);
    }
    S.cache.nomes = null;
    if (r.enviado) {
      toast(`${firstName(m.nome)} aprovado! O acesso foi para ${r.email}.`);
      return staffHoje();
    }
    if (r.senha)
      return (
        mostrarCredenciais(
          { nome: m.nome, telefone: m.telefone, email: r.email, senha: r.senha },
          false,
          true,
          'acesso',
        ),
        staffHoje()
      );
    toast(`${firstName(m.nome)} aprovado! Já pode entrar no app com a senha que criou.`);
    staffHoje();
  };
  $app.querySelectorAll('[data-recusar]').forEach(
    (b) =>
      (b.onclick = async () => {
        const m = pendentes.find((x) => x.user_id === b.dataset.recusar);
        if (!m) return;
        if (!confirm(`Recusar o pedido de ${m.nome}? Ele não vai ter acesso ao app.`)) return;
        b.disabled = true;
        const { data: r, error } = await sb.functions.invoke('nx-email', {
          body: { org_id: S.org.id, acao: 'recusar', aluno_id: m.user_id },
        });
        if (error || !r || r.erro) {
          b.disabled = false;
          return toast((r && r.erro) || 'Não foi possível recusar agora.', true);
        }
        toast('Pedido recusado.');
        staffHoje();
      }),
  );
  const av = document.getElementById('ativ-vistos');
  if (av)
    av.onclick = () => {
      st.vistos = !st.vistos;
      staffHoje();
    };
  const ma = document.getElementById('mais-ativ');
  if (ma)
    ma.onclick = () => {
      st.tudo = !st.tudo;
      staffHoje();
    };
  const oa = document.getElementById('ocultar-ativ');
  if (oa)
    oa.onclick = () => {
      const fechar = !store.get('nx_ativ_oculta', false);
      store.set('nx_ativ_oculta', fechar);
      const corpo = document.getElementById('ativ-corpo');
      if (corpo) corpo.hidden = fechar;
      const tx = document.getElementById('ativ-oculta-txt');
      if (tx) tx.hidden = !fechar;
      else if (fechar)
        corpo.insertAdjacentHTML(
          'afterend',
          `<p class="small muted" id="ativ-oculta-txt">${recentes.length} ${recentes.length === 1 ? 'atividade oculta' : 'atividades ocultas'}. Toque na seta para mostrar.</p>`,
        );
      oa.classList.toggle('fechado', fechar);
      oa.setAttribute('aria-label', `${fechar ? 'Mostrar' : 'Ocultar'} atividade da semana`);
      oa.title = fechar ? 'Mostrar' : 'Ocultar';
    };
  $app.querySelectorAll('[data-rs]').forEach(
    (b) =>
      (b.onclick = () => {
        const abrir = !b.classList.contains('on');
        $app.querySelectorAll('[data-rs]').forEach((x) => x.classList.toggle('on', abrir && x === b));
        $app.querySelectorAll('[data-rsl]').forEach((x) => {
          x.hidden = !(abrir && x.dataset.rsl === b.dataset.rs);
        });
      }),
  );
}

/* ---------- ciclo sugerido para quem está sem planilha de corrida ----------
   Abre a sugestão com o motivo; nada é aplicado sozinho: o treinador confere e aplica na tela do ciclo.
   Ordem: o próximo do último ciclo (sequência da Nexos) > o teste (VDOT, últimos 45 dias) > a ficha de entrada. */
// ciclo de corrida indicado para o aluno: o próximo da sequência do último ciclo, ou pelo teste recente, ou pela ficha de entrada
async function cicloSugeridoDe(alunoId) {
  const vazio = (r) => r.data || [];
  const [{ data: m }, ults, corridas, provas, fichas] = await Promise.all([
    sb.from('nx_membros').select('*').eq('org_id', S.org.id).eq('user_id', alunoId).maybeSingle(),
    sb
      .from('nx_ciclos_aplicados')
      .select('ciclo_id,nome,inicio,fim')
      .eq('aluno_id', alunoId)
      .eq('tipo', 'corrida')
      .order('fim', { ascending: false })
      .limit(6)
      .then(vazio, () => []),
    sb
      .from('nx_corridas')
      .select('data,distancia_m,duracao_s,tipo,titulo,dor')
      .eq('aluno_id', alunoId)
      .gte('data', somaDias(hojeISO(), -60))
      .then(vazio, () => []),
    sb
      .from('nx_participacoes')
      .select('titulo,distancia,data')
      .eq('aluno_id', alunoId)
      .gte('data', hojeISO())
      .order('data')
      .then(vazio, () => []),
    sb
      .from('nx_form_respostas')
      .select('dados')
      .eq('aluno_id', alunoId)
      .order('criado_em', { ascending: false })
      .limit(1)
      .then(vazio, () => []),
  ]).catch(() => [{}, [], [], [], []]);
  const nome = firstName((m && m.nome) || 'Aluno');
  const proxSeg = isoDia(new Date(inicioSemana().getTime() + 7 * 864e5));
  let ciclo = null,
    motivos = [],
    ini = proxSeg,
    origem = '';
  const ult = ults[0];
  const cUlt = ult && CICLOS_CORR.find((c) => c.id === ult.ciclo_id);
  const ultNexos = await resultadoUltNexos(alunoId, ults);
  if (cUlt) {
    const nx = proximosCorr(cUlt)[0];
    if (nx) {
      ciclo = nx[0];
      origem = 'pelo último ciclo';
      motivos.push(`Último ciclo: ${cUlt.nome}, terminou em ${fmtCurto(ult.fim + 'T12:00:00')}.`);
      if (SEQ_POR[nx[1]]) motivos.push(SEQ_POR[nx[1]]);
      const depois = somaDias(ult.fim, 1);
      if (depois > ini) ini = depois;
    }
  }
  if (!ciclo && m) {
    const perfil = perfilCorrida(m);
    const recente =
      perfil.vdot && perfil.teste_data && Date.now() - Date.parse(perfil.teste_data + 'T12:00:00') < 45 * 864e5;
    const ds = fichas[0] && fichas[0].dados && fichas[0].dados.desemp;
    if (recente) {
      const s = sugerirCicloTeste({
        vdot: perfil.vdot,
        corridas,
        prova: provas[0],
        alvoFicha: ds && ds.alvo,
        ultNexos,
      });
      if (s) {
        ciclo = s.ciclo;
        motivos = s.motivos;
        origem = 'pelo teste';
      }
    }
    if (!ciclo && ds) {
      const A = analisarDesemp(ds);
      if (A && A.ciclo) {
        ciclo = A.ciclo;
        motivos = A.motivos;
        origem = 'pela ficha de entrada';
      }
    }
  }
  if (ciclo && origem !== 'pelo teste') {
    const est = estiloDoCiclo(ciclo, { corridas, ultNexos });
    ciclo = est.ciclo;
    if (est.motivo) motivos.push(est.motivo);
  }
  return { m, nome, ciclo, motivos, ini, origem };
}
// como foi o último ciclo de prova, se foi Treinamento Nexos: treinos de qualidade feitos (com corrida ligada) e dores
async function resultadoUltNexos(alunoId, ults) {
  const u = (ults || []).find((x) => {
    const c = CICLOS_CORR.find((y) => y.id === x.ciclo_id);
    return c && c.modo === 'prova';
  });
  if (!u || !/-tn$/.test(u.ciclo_id) || !u.inicio || !u.fim) return null;
  // VDOT antes e depois do ciclo pelo histórico de testes: o último até a 1ª semana do ciclo e o último a partir das
  // 3 semanas finais (o teste ou a prova do fim do ciclo)
  let vAntes = null,
    vDepois = null;
  try {
    const { data: ts } = await sb
      .from('nx_testes')
      .select('data,km,seg,vdot,criado_em')
      .eq('aluno_id', alunoId)
      .order('data', { ascending: false })
      .order('criado_em', { ascending: false });
    const lista = (ts || []).filter((t) => thVdot(t));
    const a = lista.find((t) => t.data <= somaDias(u.inicio, 7));
    const d = lista.find((t) => t.data >= somaDias(u.fim, -21) && (!a || t.data > a.data));
    if (a && d) {
      vAntes = thVdot(a);
      vDepois = thVdot(d);
    }
  } catch {
    /* sem histórico, segue só pela adesão */
  }
  const dv = vAntes && vDepois ? vDepois - vAntes : null;
  try {
    const { data: pls } = await sb
      .from('nx_plano_corrida')
      .select('id,data')
      .eq('aluno_id', alunoId)
      .gte('data', u.inicio)
      .lte('data', u.fim < hojeISO() ? u.fim : hojeISO())
      .in('tipo', QUALIDADE_TIPOS);
    const ids = (pls || []).map((p) => p.id);
    if (!ids.length) return dv != null ? { total: 0, feitas: 0, dores: 0, dv, vAntes, vDepois } : null;
    const { data: cs } = await sb.from('nx_corridas').select('plano_id,dor').in('plano_id', ids);
    const feitos = new Set((cs || []).map((c) => c.plano_id));
    return {
      total: ids.length,
      feitas: feitos.size,
      dores: (cs || []).filter((c) => c.dor).length,
      dv,
      vAntes,
      vDepois,
    };
  } catch {
    return dv != null ? { total: 0, feitas: 0, dores: 0, dv, vAntes, vDepois } : null;
  }
}
async function sugestaoCicloSheet(alunoId) {
  openSheet('<div class="sk-wrap">' + skLinha(3) + '</div>');
  const { nome, ciclo, motivos, ini, origem } = await cicloSugeridoDe(alunoId);
  if ($sheet.hidden) return;
  const sem = ciclo ? cicSem(ciclo) : 0;
  $sheetBody.innerHTML = ciclo
    ? `<p class="eyebrow">Ciclo sugerido para ${esc(nome)} · ${origem}</p><div class="h2" style="margin-top:4px">${esc(ciclo.nome)}</div>
      <div class="sug-chips" style="margin-top:8px"><span>${sem} semanas</span><span>${CIC_NIV[ciclo.niv] || ''}</span><span>começa ${fmtCurto(ini + 'T12:00:00')}</span></div>
      <ul class="sug-lista">${motivos.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      ${origem === 'pela ficha de entrada' ? '<p class="small" style="margin-top:8px"><b>Antes de aplicar:</b> o ideal é o aluno fazer o teste de entrada. É ele que define as zonas e os ritmos.</p>' : ''}
      <a class="btn block" style="margin-top:14px" href="#/treinos/ciclos/${ciclo.id}" data-sugini="${ini}" data-sugal="${alunoId}">Conferir e aplicar ${I.arrow}</a>
      <a class="btn ghost block" style="margin-top:8px" href="#/treinos/ciclos" data-sugal="${alunoId}">Escolher outro ciclo</a>
      <p class="tiny dim" style="margin-top:10px">Nada muda na planilha até você aplicar.</p>`
    : `<p class="eyebrow">Ciclo para ${esc(nome)}</p><div class="h2" style="margin-top:4px">Sem dados para sugerir</div>
      <p class="small muted" style="margin-top:6px">${esc(nome)} ainda não tem ciclo anterior, teste recente nem ficha de entrada com os tempos. Peça o teste de entrada no Check-up ou escolha o ciclo na biblioteca.</p>
      <a class="btn block" style="margin-top:14px" href="#/checkup">Pedir o teste no Check-up</a>
      <a class="btn ghost block" style="margin-top:8px" href="#/treinos/ciclos" data-sugal="${alunoId}">Escolher o ciclo</a>`;
  $sheetBody
    .querySelectorAll('[data-sugini]')
    .forEach(
      (a) => (a.onclick = () => setTimeout(() => (S.cache.cicPre = { aluno: alunoId, ini: a.dataset.sugini }), 0)),
    );
}

// "Sugestão de ciclo" na planilha do aluno: o ciclo indicado no topo e, embaixo, todos os ciclos prontos para aplicar
async function sugestaoCiclosPlanilha(alunoId, tipo) {
  openSheet('<div class="sk-wrap">' + skLinha(4) + '</div>');
  const forca = tipo === 'forca';
  const [sug, ultF] = await Promise.all([
    forca ? Promise.resolve(null) : cicloSugeridoDe(alunoId).catch(() => null),
    forca
      ? sb
          .from('nx_ciclos_aplicados')
          .select('ciclo_id,nome,fim')
          .eq('aluno_id', alunoId)
          .eq('tipo', 'forca')
          .order('fim', { ascending: false })
          .limit(1)
          .then(
            (r) => (r.data || [])[0] || null,
            () => null,
          )
      : Promise.resolve(null),
  ]);
  if ($sheet.hidden) return;
  const lista = forca ? CICLOS_FORCA : CICLOS_CORR;
  const grupos = forca ? CF_OBJ : CIC_OBJ;
  const rota = forca ? '#/treinos/ciclos-forca/' : '#/treinos/ciclos/';
  const item = (c, marca) =>
    `<a class="list-item" href="${rota}${c.id}" data-sugal="${alunoId}" style="color:inherit"><span class="ativ-ic">${forca ? I.lib : I.run}</span><div class="grow" style="min-width:0"><b>${esc(c.nome)}</b><div class="small muted">${cicSem(c)} semana${cicSem(c) === 1 ? '' : 's'} · ${CIC_NIV[c.niv] || ''}${marca ? ` · <span style="color:var(--acc);font-weight:700">${marca}</span>` : ''}</div></div>${I.chev}</a>`;
  const usados = new Set();
  const blocos = grupos
    .map(([k, t]) => {
      const cs = lista.filter((c) => c.obj === k);
      cs.forEach((c) => usados.add(c.id));
      return cs.length
        ? `<p class="sec-lbl" style="margin-top:16px">${esc(t)}</p><div class="stack">${cs.map((c) => item(c, ultF && ultF.ciclo_id === c.id ? 'último aplicado' : sug && sug.ciclo && sug.ciclo.id === c.id ? 'sugerido' : '')).join('')}</div>`
        : '';
    })
    .join('');
  const resto = lista.filter((c) => !usados.has(c.id));
  const nome = firstName((sug && sug.nome) || '') || 'o aluno';
  const topo =
    sug && sug.ciclo
      ? `<div class="card sug-ciclo-top" style="margin-top:12px"><p class="eyebrow">Indicado para ${esc(nome)} · ${esc(sug.origem)}</p><div class="h3" style="margin-top:4px">${esc(sug.ciclo.nome)}</div>
        <div class="sug-chips" style="margin-top:8px"><span>${cicSem(sug.ciclo)} semanas</span><span>${CIC_NIV[sug.ciclo.niv] || ''}</span><span>começa ${fmtCurto(sug.ini + 'T12:00:00')}</span></div>
        <ul class="sug-lista">${sug.motivos.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <a class="btn block" style="margin-top:12px" href="#/treinos/ciclos/${sug.ciclo.id}" data-sugini="${sug.ini}" data-sugal="${alunoId}">Conferir e aplicar ${I.arrow}</a></div>`
      : forca && ultF
        ? `<p class="small muted" style="margin-top:8px">Último ciclo de força: <b>${esc(ultF.nome || '')}</b>, até ${fmtCurto(ultF.fim + 'T12:00:00')}.</p>`
        : !forca
          ? '<p class="small muted" style="margin-top:8px">Sem ciclo anterior, teste recente ou ficha de entrada com tempos para indicar um ciclo. Escolha abaixo.</p>'
          : '';
  $sheetBody.innerHTML = `<p class="eyebrow">Sugestão de ciclo · ${forca ? 'força' : 'corrida'}</p><div class="h2" style="margin-top:4px">Ciclos prontos</div>
    ${topo}${blocos}${resto.length ? `<p class="sec-lbl" style="margin-top:16px">Outros</p><div class="stack">${resto.map((c) => item(c)).join('')}</div>` : ''}
    <p class="tiny dim" style="margin-top:12px">Toque num ciclo para ver as semanas e aplicar. Nada muda na planilha até você aplicar.</p>`;
  $sheetBody
    .querySelectorAll('[data-sugini]')
    .forEach(
      (a) => (a.onclick = () => setTimeout(() => (S.cache.cicPre = { aluno: alunoId, ini: a.dataset.sugini }), 0)),
    );
}

/* ---------- liberar a próxima semana de todos de uma vez ----------
   Na Hoje: quem tem treinos da próxima semana prontos e ainda não liberados (corrida ou força).
   Um toque abre a lista já marcada; confirmar libera tudo, avisa cada aluno e manda a corrida para o relógio. */
async function cartaoLiberarProxima(el, ativos) {
  if (!el || !ativos.length) return;
  const seg = isoDia(new Date(inicioSemana().getTime() + 7 * 864e5)),
    dom = somaDias(seg, 6);
  const ids = ativos.map((m) => m.user_id);
  const vazio = (r) => r.data || [];
  const [pl, trs, libs] = await Promise.all([
    sb
      .from('nx_plano_corrida')
      .select('aluno_id')
      .eq('org_id', S.org.id)
      .in('aluno_id', ids)
      .gte('data', seg)
      .lte('data', dom)
      .eq('liberado', false)
      .neq('tipo', 'folga')
      .then(vazio, () => []),
    sb
      .from('nx_treinos')
      .select('aluno_id,dias,inicio,fim,ativo')
      .in('aluno_id', ids)
      .eq('ativo', true)
      .then(vazio, () => []),
    sb
      .from('nx_forca_semanas')
      .select('aluno_id')
      .in('aluno_id', ids)
      .eq('semana', seg)
      .then(vazio, () => []),
  ]);
  const corr = new Set(pl.map((x) => x.aluno_id));
  const jaF = new Set(libs.map((x) => x.aluno_id));
  const forca = new Set(
    trs.filter((t) => (t.dias || []).length && treinoVale(t, seg) && !jaF.has(t.aluno_id)).map((t) => t.aluno_id),
  );
  const lista = ativos
    .filter((m) => corr.has(m.user_id) || forca.has(m.user_id))
    .map((m) => ({ m, c: corr.has(m.user_id), f: forca.has(m.user_id) }));
  if (!el.isConnected) return;
  if (!lista.length) {
    el.innerHTML = '';
    return;
  }
  el.innerHTML = `<button type="button" class="card tap lib-prox" id="lib-prox-b" style="width:100%;text-align:left;color:inherit"><span class="ativ-ic">${I.check}</span><div class="grow" style="min-width:0"><b>Liberar a próxima semana (${lista.length} aluno${lista.length > 1 ? 's' : ''})</b><div class="small muted ellip">${fmtCurto(seg + 'T12:00:00')} a ${fmtCurto(dom + 'T12:00:00')} · ${esc(lista.map((x) => firstName(x.m.nome)).join(', '))}</div></div>${I.chev}</button>`;
  el.querySelector('#lib-prox-b').onclick = () =>
    openSheet(
      `<p class="eyebrow">Próxima semana · ${fmtCurto(seg + 'T12:00:00')} a ${fmtCurto(dom + 'T12:00:00')}</p><div class="h2" style="margin-top:4px">Liberar para todos de uma vez</div>
      <p class="small muted" style="margin-top:6px">Estes alunos têm treinos prontos ainda não liberados. Desmarque quem você ainda quer revisar.</p>
      <form id="f-libp" style="margin-top:12px"><div class="stack" style="gap:6px">${lista
        .map(
          (x) =>
            `<label class="ck-check"><input type="checkbox" name="al" value="${x.m.user_id}" checked><span>${esc(x.m.nome)} ${x.c ? selo('corrida', 'sm') : ''}${x.f ? selo('forca', 'sm') : ''}</span></label>`,
        )
        .join('')}</div>
      <p class="tiny dim" style="margin-top:10px">Cada aluno recebe o aviso de planilha liberada, e a corrida vai para o relógio de quem tiver conectado.</p>
      <button class="btn block" type="submit" style="margin-top:12px">Liberar a semana</button></form>`,
      (r) => {
        const f = r.querySelector('#f-libp');
        f.onsubmit = async (e) => {
          e.preventDefault();
          const marcados = new Set([...f.querySelectorAll('input[name=al]:checked')].map((x) => x.value));
          const sel = lista.filter((x) => marcados.has(x.m.user_id));
          if (!sel.length) return toast('Marque pelo menos um aluno.', true);
          const b = f.querySelector('button[type=submit]');
          b.disabled = true;
          b.textContent = 'Liberando…';
          const idsC = sel.filter((x) => x.c).map((x) => x.m.user_id),
            idsF = sel.filter((x) => x.f).map((x) => x.m.user_id);
          try {
            if (idsC.length) {
              const { error } = await sb
                .from('nx_plano_corrida')
                .update({ liberado: true })
                .eq('org_id', S.org.id)
                .in('aluno_id', idsC)
                .gte('data', seg)
                .lte('data', dom);
              if (error) throw error;
              idsC.forEach((id) => notificarAluno('planilha', id));
              // a corrida liberada vai para o relógio de quem tiver
              sb.from('nx_plano_corrida')
                .select('*')
                .eq('org_id', S.org.id)
                .in('aluno_id', idsC)
                .gte('data', seg)
                .lte('data', dom)
                .then(({ data: pls }) =>
                  idsC.forEach((id) => {
                    const l = (pls || []).filter((p) => p.aluno_id === id);
                    const m = ativos.find((x) => x.user_id === id);
                    if (l.length) enviarGarmin(id, l, perfilCorrida(m)).catch(() => {});
                  }),
                )
                .catch(() => {});
            }
            if (idsF.length) {
              const { error } = await sb
                .from('nx_forca_semanas')
                .insert(idsF.map((id) => ({ org_id: S.org.id, aluno_id: id, semana: seg, liberado_por: S.user.id })));
              if (error && !/duplicate/i.test(error.message || '')) throw error;
              idsF.forEach((id) => notificarAluno('planilha_forca', id));
            }
          } catch (er) {
            console.error(er);
            b.disabled = false;
            b.textContent = 'Tentar de novo';
            return toast('Não foi possível liberar agora.', true);
          }
          closeSheet();
          toast(`Próxima semana liberada para ${sel.length} aluno${sel.length > 1 ? 's' : ''}. Eles foram avisados.`);
          cartaoLiberarProxima(el, ativos).catch(() => {});
        };
      },
    );
}

/* ---------- semanas anteriores: o que saiu da Hoje fica guardado aqui, semana por semana (segunda a domingo) ---------- */
async function staffSemanas() {
  loading();
  const N = 12;
  const segAtual = isoDia(inicioSemana()),
    ini = somaDias(segAtual, -7 * (N - 1));
  const iniTs = new Date(ini + 'T00:00:00').toISOString();
  const [{ data: membrosT }, { data: sessT }, { data: corrT }, { data: faltT }] = await Promise.all([
    sb
      .from('nx_membros')
      .select('user_id,nome,treinador_id,treinador_forca_id,treinador_corrida_id,foto_url,papel')
      .eq('org_id', S.org.id)
      .eq('papel', 'aluno'),
    sb
      .from('nx_sessoes')
      .select('id,aluno_id,iniciado_em,treino_titulo,esforco,dor')
      .eq('org_id', S.org.id)
      .not('finalizado_em', 'is', null)
      .gte('iniciado_em', iniTs)
      .order('iniciado_em', { ascending: false })
      .limit(2000),
    sb
      .from('nx_corridas')
      .select('id,aluno_id,data,tipo,distancia_m,duracao_s,dor')
      .eq('org_id', S.org.id)
      .gte('data', iniTs)
      .order('data', { ascending: false })
      .limit(2000),
    sb
      .from('nx_faltas')
      .select('id,aluno_id,dia,treinos,motivo,detalhe,respondido_em')
      .eq('org_id', S.org.id)
      .gte('dia', ini)
      .order('dia', { ascending: false })
      .limit(1000),
  ]);
  const meus = (membrosT || []).filter(ehMeuAluno),
    vis = new Set(meus.map((m) => m.user_id)),
    porId = Object.fromEntries(meus.map((m) => [m.user_id, m]));
  const semDe = (ts) => isoDia(inicioSemana(new Date(ts)));
  const semanas = {};
  const sem = (k) => (semanas[k] = semanas[k] || { ativ: [], faltas: [] });
  (sessT || [])
    .filter((x) => vis.has(x.aluno_id))
    .forEach((x) =>
      sem(semDe(x.iniciado_em)).ativ.push({
        t: x.iniciado_em,
        al: x.aluno_id,
        h: `#/aluno/${x.aluno_id}/historico`,
        ic: I.lib,
        d: `${esc(x.treino_titulo || 'Treino de força')}${x.esforco != null ? ` · esforço ${x.esforco}` : ''}`,
        dor: x.dor,
        forca: true,
      }),
    );
  (corrT || [])
    .filter((x) => vis.has(x.aluno_id))
    .forEach((x) =>
      sem(semDe(x.data)).ativ.push({
        t: x.data,
        al: x.aluno_id,
        h: `#/corrida/${x.id}`,
        ic: I.run,
        d: ehCorr(x) ? `${fmtKm(x.distancia_m, 1)} · ${fmtPace(paceDe(x))}` : `${nomeAtiv(x)} · ${resumoAtiv(x)}`,
        dor: x.dor,
        km: ehCorr(x) ? (x.distancia_m || 0) / 1000 : 0,
      }),
    );
  (faltT || [])
    .filter((x) => vis.has(x.aluno_id))
    .forEach((x) => sem(isoDia(inicioSemana(new Date(x.dia + 'T12:00:00')))).faltas.push(x));
  const chaves = [];
  for (let i = 0; i < N; i++) chaves.push(somaDias(segAtual, -7 * i));
  const nome = (id) => esc(firstName((porId[id] || {}).nome || 'Aluno'));
  dockStaff();
  $app.innerHTML = `<a class="back" href="#/">${I.back} Hoje</a><p class="eyebrow">Histórico da equipe</p><h1 class="h1">Semanas anteriores</h1>
    <p class="muted small" style="margin-top:6px">A tela Hoje mostra só a semana atual e zera toda segunda. Tudo o que passou fica guardado aqui, semana por semana. Toque numa semana para abrir.</p>
    <div class="stack" style="margin-top:16px">${chaves
      .filter((k, i) => i === 0 || (semanas[k] && (semanas[k].ativ.length || semanas[k].faltas.length)))
      .map((k) => {
        const i = chaves.indexOf(k);
        const w = semanas[k] || { ativ: [], faltas: [] };
        w.ativ.sort((a, b) => (a.t < b.t ? 1 : -1));
        const forca = w.ativ.filter((x) => x.forca).length,
          corr = w.ativ.length - forca,
          km = w.ativ.reduce((a, x) => a + (x.km || 0), 0),
          alunos = new Set(w.ativ.map((x) => x.al)).size,
          dores = w.ativ.filter((x) => x.dor).length;
        const tit =
          i === 0
            ? 'Esta semana'
            : i === 1
              ? 'Semana passada'
              : `${fmtCurto(k + 'T12:00:00')} a ${fmtCurto(somaDias(k, 6) + 'T12:00:00')}`;
        return `<details class="card sem-it"${i === 1 ? ' open' : ''}><summary><div class="grow" style="min-width:0"><b>${tit}</b><div class="small muted">${i < 2 ? `${fmtCurto(k + 'T12:00:00')} a ${fmtCurto(somaDias(k, 6) + 'T12:00:00')} · ` : ''}${w.ativ.length} treino${w.ativ.length === 1 ? '' : 's'} · ${alunos} aluno${alunos === 1 ? '' : 's'}${km ? ` · ${fmtNum(km, 1)} km` : ''}${w.faltas.length ? ` · ${w.faltas.length} não feito${w.faltas.length > 1 ? 's' : ''}` : ''}</div></div>${I.chev}</summary>
          <div class="sem-chips">${forca ? `<span class="tag">${forca} de força</span>` : ''}${corr ? `<span class="tag">${corr} de corrida</span>` : ''}${dores ? `<span class="tag err">${dores} com dor</span>` : ''}</div>
          ${w.ativ.length ? `<div class="sem-lista">${w.ativ.map((x) => `<a class="ativ-row" href="${x.h}"><span class="ativ-av">${avAluno(porId[x.al] || { nome: 'Aluno' }, 'sm')}</span><div class="grow" style="min-width:0"><b>${nome(x.al)}</b> <span class="small muted">· ${esc(DIA_SEM[new Date(x.t).getDay()])}</span><div class="small muted ellip">${x.d}${x.dor ? ' · <span style="color:var(--err)">dor</span>' : ''}</div></div></a>`).join('')}</div>` : '<p class="small muted" style="margin-top:8px">Nenhum treino registrado nesta semana.</p>'}
          ${w.faltas.length ? `<p class="sec-lbl" style="margin-top:12px">Treinos não feitos</p><div class="sem-lista">${w.faltas.map((f) => `<a class="ativ-row" href="#/aluno/${f.aluno_id}"><span class="ativ-av">${avAluno(porId[f.aluno_id] || { nome: 'Aluno' }, 'sm')}</span><div class="grow" style="min-width:0"><b>${nome(f.aluno_id)}</b> <span class="small muted">· ${diaSemDe(f.dia)}</span><div class="small muted">${esc((f.treinos || []).join(' e '))}${f.respondido_em ? ` · ${esc(f.motivo || '')}${f.detalhe ? `: ${esc(f.detalhe)}` : ''}` : ' · sem resposta'}</div></div></a>`).join('')}</div>` : ''}
        </details>`;
      })
      .join('')}</div>
    <p class="small muted" style="margin-top:14px">Mostrando as últimas ${N} semanas. O histórico completo de cada aluno continua na ficha dele.</p>`;
}

/* ---------- "Já vi": o treinador tira um aviso da Hoje (só para ele; o aluno não recebe nada) ----------
   Cada aviso tem uma chave. Avisos que dependem da situação (alertas, saúde, datas) levam a semana na chave:
   se o problema continuar na semana seguinte, ou surgir um alerta de outro tipo, o aviso volta a aparecer.
   Nos alertas, a chave usa o tipo de cada um (campo k), nunca o texto: o texto muda sozinho todo dia ("há 8 dias",
   "em 3 dias") e fazia o aviso voltar depois do Já vi. */
const jaViChave = (tipo, id, extra = '') => {
  let h = 0;
  for (const ch of String(extra)) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return `${tipo}:${id}:${isoDia(inicioSemana())}${extra ? ':' + (h >>> 0).toString(36) : ''}`;
};
async function jaViCarregar(force) {
  if (S.cache.jaVi && !force) return S.cache.jaVi;
  const { data } = await sb
    .from('nx_ocultos')
    .select('chave')
    .eq('user_id', S.user.id)
    .then(
      (r) => r,
      () => ({ data: [] }),
    );
  S.cache.jaVi = new Set((data || []).map((x) => x.chave));
  return S.cache.jaVi;
}
const JAVI_IC =
  '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
// tira um item da tela e, se a lista ficar vazia, a seção inteira
function jaViTirar(el) {
  const sec = el.closest('.section');
  el.classList.add('javi-saindo');
  setTimeout(() => {
    const lista = el.parentElement;
    el.remove();
    if (!sec) return;
    const resta = sec.querySelectorAll('[data-javi]').length;
    if (!resta) return sec.remove();
    const tag = sec.querySelector('.section-h .tag');
    if (tag && /^\d+$/.test(tag.textContent.trim()) && tag.textContent.trim() !== String(resta))
      tag.textContent = resta;
    if (lista && !lista.children.length && lista.classList.contains('stack')) lista.remove();
  }, 220);
}
// frase do topo da Hoje: conta só os alertas que ainda estão na tela
function jaViContar() {
  const el = document.getElementById('al-cont');
  if (!el) return;
  const n = document.querySelectorAll('[data-javi^="al:"]:not(.javi-saindo)').length;
  const txt = n ? `${n} aluno${n > 1 ? 's seus pedem' : ' seu pede'} atenção hoje.` : 'Seus alunos estão em dia.';
  // só escreve se mudou: reescrever o mesmo texto avisava o vigia da tela, que chamava esta função de novo, sem fim
  if (el.textContent !== txt) el.textContent = txt;
}
function jaViAplicar(raiz) {
  const vistos = S.cache.jaVi || new Set();
  raiz.querySelectorAll('[data-javi]:not([data-javi-ok])').forEach((el) => {
    el.dataset.javiOk = '1';
    if (vistos.has(el.dataset.javi)) {
      const sec = el.closest('.section');
      el.remove();
      if (sec && !sec.querySelector('[data-javi]')) sec.remove();
      return;
    }
    const b = document.createElement('span');
    b.className = 'javi-bt';
    b.setAttribute('role', 'button');
    b.tabIndex = 0;
    b.title = 'Já vi: tirar da tela';
    b.innerHTML = `${JAVI_IC}<span>Já vi</span>`;
    el.classList.add('com-javi');
    el.appendChild(b);
  });
  jaViContar();
}
// toque no "Já vi": não abre o item, guarda a escolha e tira da tela
document.addEventListener(
  'click',
  (e) => {
    const b = e.target.closest('.javi-bt');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    const el = b.closest('[data-javi]');
    if (!el) return;
    const chave = el.dataset.javi;
    (S.cache.jaVi = S.cache.jaVi || new Set()).add(chave);
    jaViTirar(el);
    setTimeout(jaViContar, 260);
    sb.from('nx_ocultos')
      .insert({ user_id: S.user.id, org_id: S.org.id, chave })
      .then(
        () => {},
        () => {},
      );
    // treino não feito: marca como visto também (não avisa o aluno)
    if (chave.startsWith('falta:'))
      sb.from('nx_faltas')
        .update({ visto_treinador: true })
        .eq('id', chave.slice(6))
        .then(
          () => {},
          () => {},
        );
    toast('Pronto, saiu da tela.');
  },
  true,
);

/** números dos quadros (.stat): se um valor longo (até R$ 1.000.000.000) não cabe, ele ganha a linha inteira
    embaixo dos outros; e a letra diminui só o necessário para caber */
function encaixarNumeros(raiz = document) {
  raiz.querySelectorAll('.stats').forEach((g) => {
    const bs = [...g.querySelectorAll('.stat b')];
    if (!bs.length) return;
    g.style.gridTemplateColumns = '';
    bs.forEach((b) => {
      b.style.fontSize = '';
      b.closest('.stat').style.gridColumn = '';
    });
    const falta = (b) => (b.clientWidth ? b.scrollWidth / b.clientWidth : 1);
    const pior = bs.reduce((m, b) => (falta(b) > falta(m) ? b : m), bs[0]);
    if (falta(pior) > 1.3 && bs.length > 1) {
      g.style.gridTemplateColumns = 'repeat(' + Math.min(2, bs.length - 1) + ', minmax(0, 1fr))';
      pior.closest('.stat').style.gridColumn = '1 / -1';
      g.appendChild(pior.closest('.stat'));
    }
    bs.forEach((b) => {
      const w = b.clientWidth;
      if (!w || b.scrollWidth <= w) return;
      const f = parseFloat(getComputedStyle(b).fontSize);
      b.style.fontSize = Math.max(10, Math.floor((f * w * 0.97) / b.scrollWidth)) + 'px';
    });
  });
  // quadros do Financeiro: a letra do valor diminui até caber; na mesma fileira, todos ficam do mesmo tamanho
  raiz.querySelectorAll('.fin-tot').forEach((g) => {
    const bs = [...g.querySelectorAll(':scope > div > b')];
    bs.forEach((b) => (b.style.fontSize = ''));
    let menor = Infinity;
    bs.forEach((b) => {
      const w = b.clientWidth,
        f = parseFloat(getComputedStyle(b).fontSize);
      menor = Math.min(menor, w && b.scrollWidth > w ? Math.max(10, Math.floor((f * w * 0.97) / b.scrollWidth)) : f);
    });
    if (menor !== Infinity) bs.forEach((b) => (b.style.fontSize = menor + 'px'));
  });
}
window.addEventListener('resize', () => encaixarNumeros());

/** aluno novo que faz força: pergunta quem cuida dela (sem isso, a força fica com o responsável
    e o aluno não aparece para o treinador de força) */
async function perguntarTreinadorForca(alunoId, nome, depois) {
  const { data: al } = await sb
    .from('nx_membros')
    .select('modalidades,treinador_id,treinador_forca_id')
    .eq('org_id', S.org.id)
    .eq('user_id', alunoId)
    .maybeSingle();
  if (!al || al.treinador_forca_id || !(al.modalidades || []).includes('musculacao')) return depois();
  const eq = await carregarEquipe();
  if (eq.length < 2) return depois();
  const resp = al.treinador_id || S.user.id;
  openSheet(
    `<p class="eyebrow">Treino de força</p><div class="h2" style="margin-top:4px">Quem cuida da força de ${esc(firstName(nome))}?</div>
    <p class="small muted" style="margin:6px 0 14px">O aluno aparece para esse treinador, com os treinos de força. Depois de escolher, a aprovação continua. Dá para trocar depois na ficha do aluno, em Dados.</p>
    <div class="stack">${eq.map((p) => `<button class="btn ${p.user_id === resp ? 'ghost' : ''} block" data-forca="${p.user_id}">${esc(p.nome)}${p.user_id === S.user.id ? ' (você)' : ''}</button>`).join('')}</div>`,
    (r) =>
      r.querySelectorAll('[data-forca]').forEach(
        (b) =>
          (b.onclick = async () => {
            const v = b.dataset.forca === resp ? null : b.dataset.forca;
            b.disabled = true;
            if (v) {
              const { error } = await sb
                .from('nx_membros')
                .update({ treinador_forca_id: v })
                .eq('org_id', S.org.id)
                .eq('user_id', alunoId);
              if (error) {
                b.disabled = false;
                return toast('Não foi possível salvar.', true);
              }
            }
            closeSheet(true);
            depois();
          }),
      ),
  );
}
