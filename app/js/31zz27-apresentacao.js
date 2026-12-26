/* Nexos App · Apresentação Nexos 2027: um card grande na abertura do app convida para o vídeo (origem do nome e tema
   novo). O vídeo toca deitado, em tela cheia, sem botões: um toque mostra só quanto falta. Quando termina, a tela volta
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
    <div class="ap-falta" aria-live="polite"></div><button type="button" class="ap-tocar" hidden>Tocar para começar</button><div class="ap-carga" hidden>Carregando o vídeo</div></div>`;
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
    if (fim || document.hidden) return;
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
  t.addEventListener('click', () => {
    if (!tocar.hidden) return;
    const r = (v.duration || 0) - v.currentTime;
    if (!(r > 0)) return;
    falta.textContent = r < 60 ? `Faltam ${Math.ceil(r)} s` : `Faltam ${apresTempo(r)}`;
    falta.classList.add('on');
    clearTimeout(tFalta);
    tFalta = setTimeout(() => falta.classList.remove('on'), 2600);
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
/** depois do vídeo, com a tela em pé: a abertura de sempre do app (logo sem o gorro, brilho e barra carregando) e o tema novo */
function apresAbertura() {
  const a = document.createElement('div');
  a.className = 'nx-splash on';
  a.setAttribute('aria-hidden', 'true');
  a.innerHTML = `<div class="splash-c"><div class="splash-logo"><span class="splash-ring"></span><img src="/img/nexos-logo.png" alt=""><span class="splash-shine"></span></div><div class="splash-t">Abrindo o tema Nexos 2027</div><div class="splash-bar"><i></i></div></div>`;
  document.body.appendChild(a);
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
