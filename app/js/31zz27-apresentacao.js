/* Nexos App · Apresentação Nexos 2027: um card grande na abertura do app convida para o vídeo (origem do nome e tema
   novo). O vídeo toca deitado, em tela cheia, sem botão de sair: um toque mostra quanto falta, pausar e voltar 10 s. Quando termina, a tela volta
   a ficar em pé, entra a abertura nova e o app abre no tema novo. Por enquanto só nas contas de teste. */
const APRES_VIDEO = 'video/nexos-2027.mp4';
const APRES_VISTO = 'nx-apres-2027';
function apresOn() {
  return !!(S.user && S.me && !S.staff && !S.espiar && ORBITA_IDS.includes(S.user.id));
}
let apresAberta = false;
/** card grande na tela Hoje, até a pessoa assistir */
function apresPopupTalvez() {
  if (!apresOn() || store.get(APRES_VISTO) || (typeof DEMO_ON !== 'undefined' && DEMO_ON)) return;
  let adiado = false;
  try {
    adiado = sessionStorage.getItem('nx-apres-depois') === '1';
  } catch {}
  if (adiado || document.querySelector('.ap-pop')) return;
  const el = document.createElement('div');
  el.className = 'ap-pop';
  // a marca rn-pop segura os outros avisos da Hoje enquanto este está na tela
  el.innerHTML = `<i class="rn-pop" hidden></i><div class="ap-card" role="dialog" aria-modal="true" aria-label="Apresentação Nexos 2027">
    <button type="button" class="ap-x" data-ap="depois" aria-label="Fechar">✕</button>
    <span class="ap-orb" aria-hidden="true"><i></i><img src="icons/simbolo.svg" alt=""></span>
    <p class="ap-eye">Novidade</p><h2>Apresentação<br>Nexos 2027</h2>
    <p class="ap-tx">A origem do nosso nome e o novo visual do seu aplicativo. São 3 min 55 s, com som.</p>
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
    <div class="ap-falta" aria-live="polite"></div><div class="ap-ctl" hidden><button type="button" data-ctl="voltar" aria-label="Voltar 10 segundos"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.600-5.900"/><path d="M4 4v5h5"/></svg><small>10 s</small></button><button type="button" class="ap-pp" data-ctl="pausa" aria-label="Pausar"></button></div><button type="button" class="ap-tocar" hidden>Tocar para começar</button><div class="ap-carga" hidden>Carregando o vídeo</div></div>`;
  document.body.appendChild(t);
  document.documentElement.classList.add('trava-scroll');
  const v = t.querySelector('video'),
    falta = t.querySelector('.ap-falta'),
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
  // o botão de voltar do aparelho não tira do vídeo: só fechando o app
  const segura = () => !fim && history.pushState(null, '', location.href);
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
  const sair = (viu) => {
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
    if (!viu) return toast('Não foi possível carregar o vídeo. Verifique a internet e tente de novo.', true);
    store.set(APRES_VISTO, 1);
    apresAbertura();
  };
  // um toque mostra quanto falta, o botão de pausar e o de voltar 10 s; somem sozinhos enquanto o vídeo toca
  const ctl = t.querySelector('.ap-ctl'),
    pp = ctl.querySelector('.ap-pp');
  const IC_PAUSA =
      '<svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
    IC_TOCA =
      '<svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  let pausado = false;
  const pinta = () => {
    const r = (v.duration || 0) - v.currentTime;
    falta.textContent = r > 0 ? (r < 60 ? `Faltam ${Math.ceil(r)} s` : `Faltam ${apresTempo(r)}`) : '';
    pp.innerHTML = pausado ? IC_TOCA : IC_PAUSA;
    pp.setAttribute('aria-label', pausado ? 'Continuar' : 'Pausar');
  };
  const some = () => {
    if (pausado) return;
    falta.classList.remove('on');
    ctl.hidden = true;
  };
  const mostra = () => {
    pinta();
    falta.classList.add('on');
    ctl.hidden = false;
    clearTimeout(tFalta);
    tFalta = setTimeout(some, 3200);
  };
  t.addEventListener('click', (e) => {
    if (!tocar.hidden) return;
    const b = e.target.closest('[data-ctl]');
    if (!b) return ctl.hidden ? mostra() : some();
    if (b.dataset.ctl === 'voltar') v.currentTime = Math.max(0, v.currentTime - 10);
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
    v.play().catch(() => sair(false));
  });
  v.addEventListener('waiting', () => (carga.hidden = false));
  v.addEventListener('playing', () => (carga.hidden = true));
  v.addEventListener('ended', () => sair(true));
  v.addEventListener('error', () => sair(false));
  v.play().catch(() => (tocar.hidden = false));
}
/** quando o vídeo acaba, todo mundo passa para o tema novo: sai o tema, a paleta e o layout que a pessoa tinha escolhido
    (claro ou escuro continua como estava). A escolha vale na conta, para os outros aparelhos também. */
function apresTemaNovo() {
  const d = document.documentElement.dataset;
  if (d.layout && d.layout !== 'orbita') aplicarLayout('');
  if (d.estilo || S.me.estilo || S.me.layout) aplicarEstilo('', true);
  if ((d.paleta || 'nexos') !== 'nexos' || (S.me.paleta && S.me.paleta !== 'nexos')) {
    aplicarPaleta('nexos');
    S.me.paleta = 'nexos';
    if (typeof salvarAparencia === 'function') salvarAparencia();
  }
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
