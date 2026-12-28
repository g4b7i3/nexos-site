/* Nexos App · Apresentação Nexos 2027: um card grande na abertura do app convida para o vídeo (origem do nome e tema
   novo). O vídeo toca deitado, em tela cheia, com os controles escondidos: um toque mostra voltar, pausar, 10 s para trás e para frente e a barra do tempo.
   Aparece para todos os alunos. Quem assiste até o fim sem pular recebe o tema novo na hora: a tela volta
   a ficar em pé, entra a abertura e o app abre no tema novo. Quem não assiste recebe o tema do mesmo jeito (liberado para todos em 28/12/2026)
   (n27EntradaTalvez, em 31zz21-orbita.js) e, daí em diante, o card não aparece mais sozinho: o vídeo fica em Mais. */
const APRES_VIDEO = 'video/nexos-2027.mp4';
function apresOn() {
  return !!(S.user && S.me && !S.staff && !S.espiar && !(typeof DEMO_ON !== 'undefined' && DEMO_ON));
}
let apresAberta = false;
/** card grande na tela Hoje, até a pessoa assistir ou o tema ser liberado */
function apresPopupTalvez(forcar) {
  // forcar: a pessoa chegou pelo aviso do sininho (#/apresentacao); o card abre mesmo para quem adiou ou já tem o tema
  if (!apresOn() || (!forcar && n27Liberado())) return;
  let adiado = false;
  try {
    adiado = sessionStorage.getItem('nx-apres-depois') === '1';
  } catch {}
  if ((adiado && !forcar) || document.querySelector('.ap-pop')) return;
  const el = document.createElement('div');
  el.className = 'ap-pop';
  // a marca rn-pop segura os outros avisos da Hoje enquanto este está na tela
  el.innerHTML = `<i class="rn-pop" hidden></i><div class="ap-card" role="dialog" aria-modal="true" aria-label="Apresentação Nexos 2027">
    <button type="button" class="ap-x" data-ap="depois" aria-label="Fechar">✕</button>
    <span class="ap-orb" aria-hidden="true"><i></i><img src="icons/simbolo.svg" alt=""></span>
    <p class="ap-eye">Novidade</p><h2>Apresentação<br>Nexos 2027</h2>
    <p class="ap-tx">A origem do nosso nome e as novidades do seu aplicativo. São 3 min 55 s, com som.</p>
    ${n27Liberado() ? '' : '<p class="ap-dica">Assista ao vídeo todo para descobrir o novo tema Nexos 2027.</p>'}
    <button type="button" class="ap-ver" data-ap="ver">Ver a apresentação</button>
    <button type="button" class="ap-nao" data-ap="depois">Agora não</button></div>`;
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ap]');
    if (!b) return;
    el.remove();
    if (b.dataset.ap === 'ver') return apresTocar();
    try {
      sessionStorage.setItem('nx-apres-depois', '1');
    } catch {}
  });
  document.body.appendChild(el);
}
const apresTempo = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** o vídeo: deitado, tela cheia, sem botões */
function apresTocar() {
  if (apresAberta) return;
  apresAberta = true;
  closeSheet(true);
  const t = document.createElement('div');
  t.className = 'ap-tela';
  t.innerHTML = `<div class="ap-palco"><video src="${APRES_VIDEO}" playsinline webkit-playsinline preload="auto" disablepictureinpicture disableremoteplayback controlslist="nodownload nofullscreen noremoteplayback"></video>
    <div class="ap-ctl" hidden><button type="button" class="ap-sair" data-ctl="sair">‹ Voltar</button>
      <div class="ap-meio"><button type="button" data-ctl="tras" aria-label="Voltar 10 segundos"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.600-5.900"/><path d="M4 4v5h5"/></svg><small>10 s</small></button><button type="button" class="ap-pp" data-ctl="pausa" aria-label="Pausar"></button><button type="button" data-ctl="frente" aria-label="Avançar 10 segundos"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.600-5.900"/><path d="M20 4v5h-5"/></svg><small>10 s</small></button></div>
      <div class="ap-linha"><span class="ap-t1">0:00</span><input type="range" class="ap-barra" min="0" max="1000" value="0" step="1" aria-label="Posição do vídeo"><span class="ap-t2">0:00</span></div></div><button type="button" class="ap-tocar" hidden>Tocar para começar</button><div class="ap-carga" hidden>Carregando o vídeo</div></div>`;
  document.body.appendChild(t);
  document.documentElement.classList.add('trava-scroll');
  const v = t.querySelector('video'),
    tocar = t.querySelector('.ap-tocar'),
    carga = t.querySelector('.ap-carga');
  let trava = null,
    tFalta = 0,
    fim = false;
  // deitado: trava a orientação onde o aparelho deixa; onde não deixa (iPhone), o vídeo é girado quando a tela está em pé
  const girar = () => t.classList.toggle('gira', innerHeight > innerWidth);
  girar();
  window.addEventListener('resize', girar);
  (async () => {
    try {
      if (t.requestFullscreen) await t.requestFullscreen({ navigationUI: 'hide' });
      if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape');
    } catch {}
    girar();
    try {
      if (navigator.wakeLock) trava = await navigator.wakeLock.request('screen');
    } catch {}
  })();
  // o botão de voltar do aparelho fecha o vídeo, igual ao Voltar da tela
  const segura = () => sair(false, 'saiu');
  history.pushState(null, '', location.href);
  window.addEventListener('popstate', segura);
  const voltou = () => {
    if (fim || document.hidden || pausado) return;
    v.play().catch(() => {});
    if (navigator.wakeLock)
      navigator.wakeLock.request('screen').then(
        (w) => (trava = w),
        () => {},
      );
  };
  document.addEventListener('visibilitychange', voltou);
  // só conta como assistido o que tocou de verdade: avançar pela barra não libera o tema
  let visto = 0,
    ultimo = 0;
  v.addEventListener('timeupdate', () => {
    const d = v.currentTime - ultimo;
    if (d > 0 && d < 1.5 * (v.playbackRate || 1) && !v.paused) visto += d;
    ultimo = v.currentTime;
  });
  const sair = (viu, motivo) => {
    if (fim) return;
    fim = true;
    window.removeEventListener('resize', girar);
    window.removeEventListener('popstate', segura);
    document.removeEventListener('visibilitychange', voltou);
    try {
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      if (trava) trava.release().catch(() => {});
    } catch {}
    v.pause();
    t.remove();
    document.documentElement.classList.remove('trava-scroll');
    apresAberta = false;
    // quem já tinha o tema (assistiu antes ou recebeu na liberação geral) só fecha o vídeo: a troca de tema acontece uma vez
    const tinha = n27Liberado();
    if (viu) {
      store.set(N27_LOCAL, 1);
      n27Marcar('apres27');
      n27Marcar('tema27');
      return tinha ? void 0 : apresAbertura();
    }
    try {
      sessionStorage.setItem('nx-apres-depois', '1');
    } catch {}
    if (motivo === 'erro') toast('Não foi possível carregar o vídeo. Verifique a internet e tente de novo.', true);
    else if (motivo === 'pulou' && !tinha)
      toast('Assista ao vídeo todo, sem pular, para descobrir o tema Nexos 2027. Ele continua em Mais.');
  };
  // um toque mostra os controles: voltar, 10 s para trás e para frente, pausar e a barra do tempo
  const ctl = t.querySelector('.ap-ctl'),
    pp = ctl.querySelector('.ap-pp'),
    barra = ctl.querySelector('.ap-barra'),
    t1 = ctl.querySelector('.ap-t1'),
    t2 = ctl.querySelector('.ap-t2');
  const IC_PAUSA =
      '<svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
    IC_TOCA =
      '<svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  let pausado = false,
    arrastando = false;
  const pinta = () => {
    const d = v.duration || 0;
    t1.textContent = apresTempo(v.currentTime);
    t2.textContent = apresTempo(d);
    if (!arrastando && d) barra.value = Math.round((v.currentTime / d) * 1000);
    pp.innerHTML = pausado ? IC_TOCA : IC_PAUSA;
    pp.setAttribute('aria-label', pausado ? 'Continuar' : 'Pausar');
  };
  v.addEventListener('timeupdate', () => !ctl.hidden && pinta());
  const some = () => {
    if (pausado || arrastando) return;
    ctl.hidden = true;
  };
  const mostra = () => {
    pinta();
    ctl.hidden = false;
    clearTimeout(tFalta);
    tFalta = setTimeout(some, 3600);
  };
  barra.addEventListener('input', () => {
    arrastando = true;
    if (v.duration) t1.textContent = apresTempo((barra.value / 1000) * v.duration);
    clearTimeout(tFalta);
  });
  barra.addEventListener('change', () => {
    if (v.duration) v.currentTime = (barra.value / 1000) * v.duration;
    arrastando = false;
    mostra();
  });
  t.addEventListener('click', (e) => {
    if (!tocar.hidden) return;
    if (e.target.closest('.ap-linha')) return;
    const b = e.target.closest('[data-ctl]');
    if (!b) return ctl.hidden ? mostra() : some();
    const c = b.dataset.ctl;
    if (c === 'sair') return sair(false, 'saiu');
    if (c === 'tras') v.currentTime = Math.max(0, v.currentTime - 10);
    else if (c === 'frente') v.currentTime = Math.min((v.duration || 0) - 0.5, v.currentTime + 10);
    else {
      pausado = !pausado;
      if (pausado) v.pause();
      else v.play().catch(() => {});
    }
    mostra();
  });
  tocar.addEventListener('click', (e) => {
    e.stopPropagation();
    tocar.hidden = true;
    v.play().catch(() => sair(false, 'erro'));
  });
  v.addEventListener('waiting', () => (carga.hidden = false));
  v.addEventListener('playing', () => (carga.hidden = true));
  v.addEventListener('ended', () => (visto >= (v.duration || 0) * 0.9 ? sair(true) : sair(false, 'pulou')));
  v.addEventListener('error', () => sair(false, 'erro'));
  v.play().catch(() => (tocar.hidden = false));
}
/** quando o vídeo acaba, todo mundo passa para o tema novo: sai o tema e o layout que a pessoa tinha escolhido
    (a paleta de cor e o claro ou escuro continuam como estavam). A escolha vale na conta, para os outros aparelhos também. */
function apresTemaNovo() {
  const d = document.documentElement.dataset;
  if (d.layout && d.layout !== 'orbita') aplicarLayout('');
  if (d.estilo || S.me.estilo || S.me.layout) aplicarEstilo('', true);
}
/** depois do vídeo, com a tela em pé: a abertura de sempre do app (logo sem o gorro, brilho e barra carregando) e o tema novo */
function apresAbertura() {
  const a = document.createElement('div');
  a.className = 'nx-splash on';
  a.setAttribute('aria-hidden', 'true');
  a.innerHTML = `<div class="splash-c"><div class="splash-logo"><span class="splash-ring"></span><img src="/img/nexos-logo.png" alt=""><span class="splash-shine"></span></div><div class="splash-t">Abrindo o tema Nexos 2027</div><div class="splash-bar"><i></i></div></div>`;
  document.body.appendChild(a);
  apresTemaNovo();
  orbitaAplicar();
  if (location.hash && location.hash !== '#/') location.hash = '#/';
  else router();
  setTimeout(() => {
    a.classList.add('saindo');
    setTimeout(() => a.remove(), 450);
  }, 3200);
}
const apresLinhaHTML = () =>
  apresOn()
    ? `<button type="button" class="list-item" id="mais-apres" style="width:100%;text-align:left;color:inherit"><span class="ativ-ic">${I.play}</span><div class="grow"><b>Apresentação Nexos 2027</b><div class="small muted">A origem do nosso nome e o novo visual, em vídeo</div></div>${I.chev}</button>`
    : '';
