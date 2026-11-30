/* Nexos App · Vídeo do exercício em janela flutuante.
   Parte 31zz: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo.
   Toda miniatura de exercício com vídeo ganha um botão de play (exFig, em 01-base). Ele abre o vídeo numa janela
   pequena no canto da tela, que dá para arrastar, ampliar e fechar, sem sair da tela onde se está: dá para ver o
   vídeo enquanto escreve o treino, na planilha do aluno, na biblioteca ou no treino do aluno. */
'use strict';

let vfJanela = null;
async function vfExercicio(id) {
  const c = (S.cache.ex || []).find((e) => e.id === id);
  if (c) return c;
  const { data } = await sb
    .from('nx_exercicios')
    .select('id,nome,grupo,video_url,capa_url,video_credito,com_audio,imagens')
    .eq('id', id)
    .maybeSingle();
  return data;
}
function vfFechar() {
  if (!vfJanela) return;
  const v = vfJanela.querySelector('video');
  if (v) v.pause();
  vfJanela.remove();
  vfJanela = null;
}
async function abrirVideoFlutuante(id) {
  const ex = await vfExercicio(id);
  if (!ex || !ex.video_url) return toast('Este exercício ainda não tem vídeo.', true);
  if (!ehVideoArquivo(ex.video_url)) return window.open(ex.video_url, '_blank', 'noopener');
  vfFechar();
  const w = document.createElement('div');
  w.className = 'vf-jan';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-label', 'Vídeo do exercício ' + ex.nome);
  // abre sempre o vídeo com controles e já tocando (o da biblioteca em loop vira com controles aqui)
  const exC = { ...ex, video_url: ex.video_url.split('#')[0] };
  w.innerHTML = `<div class="vf-top"><span class="vf-alca" aria-hidden="true">⋮⋮</span><b class="ellip">${esc(ex.nome)}</b><button type="button" class="vf-bt" data-vf="maior" aria-label="Aumentar ou diminuir">${I.max || '⤢'}</button><button type="button" class="vf-bt" data-vf="fechar" aria-label="Fechar o vídeo">${I.x}</button></div>${exVideoHTML(exC)}`;
  document.body.appendChild(w);
  vfJanela = w;
  const v = w.querySelector('video');
  if (v) {
    v.loop = true;
    exvLigar(v).then(() => v.play().catch(() => {}));
  }
  w.addEventListener('click', (e) => {
    const b = e.target.closest('[data-vf]');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.vf === 'fechar') vfFechar();
    else w.classList.toggle('grande');
  });
  // arrastar pela barra de cima para tirar da frente do que se está escrevendo
  const top = w.querySelector('.vf-top');
  let p0 = null;
  top.addEventListener('pointerdown', (e) => {
    if (e.target.closest('[data-vf]')) return;
    const r = w.getBoundingClientRect();
    p0 = { x: e.clientX - r.left, y: e.clientY - r.top };
    top.setPointerCapture(e.pointerId);
  });
  top.addEventListener('pointermove', (e) => {
    if (!p0) return;
    const x = Math.max(4, Math.min(innerWidth - w.offsetWidth - 4, e.clientX - p0.x)),
      y = Math.max(4, Math.min(innerHeight - w.offsetHeight - 4, e.clientY - p0.y));
    Object.assign(w.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
  });
  const solta = () => (p0 = null);
  top.addEventListener('pointerup', solta);
  top.addEventListener('pointercancel', solta);
}
// o play da miniatura vem antes de qualquer outro toque da tela (abrir o exercício, escolher, arrastar)
document.addEventListener(
  'click',
  (e) => {
    const b = e.target.closest('[data-vervid]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    abrirVideoFlutuante(b.dataset.vervid);
  },
  true,
);
['pointerdown', 'touchstart', 'mousedown'].forEach((ev) =>
  document.addEventListener(
    ev,
    (e) => {
      if (e.target.closest && e.target.closest('[data-vervid]')) e.stopPropagation();
    },
    { capture: true, passive: true },
  ),
);
