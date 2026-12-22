/* Nexos App · Reações (❤️ 👍 👏) em mensagens, áudios e comentários, no estilo do Instagram.
   Parte 31zv: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo.
   Onde dá para reagir: conversa com o treinador (msg), conversa dentro do treino (tmsg), áudio do treinador no treino
   (audio) e comentário do treinador na corrida (corrida). Cada tela só marca o elemento com data-reac="alvo:id";
   este arquivo carrega as reações, desenha as bolinhas e cuida dos gestos:
   · tocar duas vezes curte com ❤️ (tocar duas vezes de novo tira);
   · segurar abre a barra com os três emojis (na conversa, a barra vem no menu que já abre ao segurar);
   · nos cartões (áudio e comentário) há também o botão de reagir, para quem não conhece os gestos.
   Cada pessoa tem uma reação por item; escolher outra troca, escolher a mesma tira. Quem escreveu recebe o aviso. */
'use strict';

const REAC = ['❤️', '👍', '👏'];
const REAC_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/></svg>';
const reacCache = {}; // "alvo:id" -> [{ user_id, emoji }]
const reacLido = {}; // "alvo:id" -> quando foi buscado
const reacCartao = (el) => el.matches('.ta-card, .coment-tr');

function reacBolhasHTML(chave, cartao) {
  const l = reacCache[chave] || [];
  const meu = (l.find((r) => r.user_id === S.user.id) || {}).emoji;
  const cont = REAC.map((e) => [e, l.filter((r) => r.emoji === e).length]).filter(([, n]) => n);
  const bol = cont.length
    ? `<button type="button" class="reac-bol${meu ? ' minha' : ''}" data-reac-abre aria-label="Reações">${cont
        .map(([e, n]) => `<span>${e}${n > 1 ? `<i>${n}</i>` : ''}</span>`)
        .join('')}</button>`
    : '';
  const bt = cartao
    ? `<button type="button" class="reac-bt${meu ? ' on' : ''}" data-reac-abre aria-label="Reagir">${meu || REAC_IC}<span>${meu ? 'Você reagiu' : 'Reagir'}</span></button>`
    : '';
  return bol || bt ? `<div class="reac-row${cartao ? ' cartao' : ''}">${bt}${bol}</div>` : '';
}
function reacDesenhar(chave) {
  document.querySelectorAll(`[data-reac="${chave}"]`).forEach((el) => {
    const velho = el.querySelector(':scope > .reac-row');
    const html = reacBolhasHTML(chave, reacCartao(el));
    if (velho) velho.outerHTML = html || '';
    else if (html) el.insertAdjacentHTML('beforeend', html);
    el.classList.toggle('com-reac', !!(reacCache[chave] || []).length);
  });
}

// busca as reações do que apareceu na tela (de uma vez por tipo), no máximo a cada 15 s por item
let reacT = 0,
  reacBuscando = false;
async function reacCarregar() {
  if (!S.user) return;
  // ainda buscando o lote anterior: tenta de novo daqui a pouco, para não perder o que acabou de aparecer
  if (reacBuscando) {
    clearTimeout(reacT);
    reacT = setTimeout(reacCarregar, 300);
    return;
  }
  const els = [...document.querySelectorAll('[data-reac]:not([data-reac-ok])')];
  if (!els.length) return;
  els.forEach((el) => (el.dataset.reacOk = '1'));
  const agora = Date.now();
  const falta = {};
  els.forEach((el) => {
    const ch = el.dataset.reac;
    if (reacCache[ch] && agora - (reacLido[ch] || 0) < 15000) return reacDesenhar(ch);
    const [alvo, id] = ch.split(':');
    // só item já salvo tem reações (a prévia do áudio, antes de enviar, ainda não tem código no banco)
    if (!/^[0-9a-f-]{36}$/i.test(id || '')) return;
    (falta[alvo] = falta[alvo] || new Set()).add(id);
    // o botão de reagir dos cartões já aparece enquanto as reações carregam
    if (reacCartao(el) && !el.querySelector(':scope > .reac-row'))
      el.insertAdjacentHTML('beforeend', reacBolhasHTML(ch, true));
  });
  const alvos = Object.keys(falta);
  if (!alvos.length) return;
  reacBuscando = true;
  try {
    await Promise.all(
      alvos.map(async (alvo) => {
        const ids = [...falta[alvo]];
        for (let i = 0; i < ids.length; i += 150) {
          const parte = ids.slice(i, i + 150);
          const { data, error } = await sb
            .from('nx_reacoes')
            .select('alvo_id,user_id,emoji')
            .eq('alvo', alvo)
            .in('alvo_id', parte);
          if (error) continue;
          parte.forEach((id) => {
            reacCache[alvo + ':' + id] = [];
            reacLido[alvo + ':' + id] = agora;
          });
          (data || []).forEach((r) => reacCache[alvo + ':' + r.alvo_id].push({ user_id: r.user_id, emoji: r.emoji }));
          parte.forEach((id) => reacDesenhar(alvo + ':' + id));
        }
      }),
    );
  } finally {
    reacBuscando = false;
  }
}
new MutationObserver(() => {
  clearTimeout(reacT);
  reacT = setTimeout(reacCarregar, 250);
}).observe(document.body, { childList: true, subtree: true });

/** escolhe (ou tira) a minha reação */
async function reacDefinir(chave, emoji) {
  const [alvo, id] = chave.split(':');
  const l = (reacCache[chave] = reacCache[chave] || []);
  const antes = l.find((r) => r.user_id === S.user.id);
  const tirar = antes && antes.emoji === emoji;
  const volta = l.slice();
  reacCache[chave] = l.filter((r) => r.user_id !== S.user.id).concat(tirar ? [] : [{ user_id: S.user.id, emoji }]);
  reacDesenhar(chave);
  try {
    navigator.vibrate && navigator.vibrate(12);
  } catch {}
  const q = tirar
    ? sb.from('nx_reacoes').delete().eq('alvo', alvo).eq('alvo_id', id).eq('user_id', S.user.id)
    : sb
        .from('nx_reacoes')
        .upsert({ alvo, alvo_id: id, user_id: S.user.id, emoji }, { onConflict: 'alvo,alvo_id,user_id' });
  const { error } = await q;
  if (error) {
    reacCache[chave] = volta;
    reacDesenhar(chave);
    return toast('Não foi possível reagir agora.', true);
  }
  reacLido[chave] = Date.now();
  if (!tirar) sb.functions.invoke('nx-comunicado', { body: { acao: 'reacao', alvo, id } }).catch(() => {});
}

/** a barra com os três emojis (HTML usado também no menu da conversa) */
function reacBarraHTML(chave) {
  const meu = ((reacCache[chave] || []).find((r) => r.user_id === S.user.id) || {}).emoji;
  return `<div class="reac-barra" data-reac-barra="${chave}">${REAC.map(
    (e, i) =>
      `<button type="button" class="${e === meu ? 'on' : ''}" data-reac-e="${e}" style="animation-delay:${i * 40}ms" aria-label="Reagir com ${e}">${e}</button>`,
  ).join('')}</div>`;
}
function reacAbrirBarra(el) {
  reacFecharBarra();
  const chave = el.dataset.reac;
  const r = el.getBoundingClientRect();
  const w = document.createElement('div');
  w.className = 'reac-flut';
  w.innerHTML = reacBarraHTML(chave);
  document.body.appendChild(w);
  const bw = w.offsetWidth,
    bh = w.offsetHeight;
  const meu = el.classList.contains('me');
  let x = meu ? r.right - bw : r.left;
  x = Math.max(10, Math.min(window.innerWidth - bw - 10, x));
  let y = r.top - bh - 8;
  if (y < 60) y = r.bottom + 8;
  w.style.left = x + 'px';
  w.style.top = y + 'px';
  el.classList.add('reac-foco');
  setTimeout(() => document.addEventListener('pointerdown', reacFora, true), 0);
}
function reacFora(e) {
  if (e.target.closest('.reac-flut')) return;
  reacFecharBarra();
}
function reacFecharBarra() {
  document.removeEventListener('pointerdown', reacFora, true);
  document.querySelectorAll('.reac-flut').forEach((b) => b.remove());
  document.querySelectorAll('.reac-foco').forEach((b) => b.classList.remove('reac-foco'));
}
// coração que estoura no meio do item ao tocar duas vezes
function reacCoracao(el, x, y) {
  const r = el.getBoundingClientRect();
  const h = document.createElement('span');
  h.className = 'reac-pop';
  h.textContent = '❤️';
  h.style.left = (x != null ? x : r.left + r.width / 2) + 'px';
  h.style.top = (y != null ? y : r.top + r.height / 2) + 'px';
  document.body.appendChild(h);
  setTimeout(() => h.remove(), 750);
}

// gestos: toque duplo curte, segurar abre a barra (fora da conversa principal, que tem o próprio menu)
let reacUlt = { t: 0, ch: '' },
  reacPress = null,
  reacXY = null;
const reacIgnora = (t) =>
  t.closest('button, a, input, textarea, audio, .ta-onda, .ta-player, .ta-resp-area, .ta-tr-area');
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-reac-e]');
  if (b) {
    const bar = b.closest('[data-reac-barra]');
    reacDefinir(bar.dataset.reacBarra, b.dataset.reacE);
    reacFecharBarra();
    if (bar.closest('#sheet') && !bar.closest('.reac-flut')) closeSheet();
    return;
  }
  const ab = e.target.closest('[data-reac-abre]');
  if (ab) {
    e.preventDefault();
    e.stopPropagation();
    const el = ab.closest('[data-reac]');
    if (el) reacAbrirBarra(el);
  }
});
document.addEventListener('pointerup', (e) => {
  const el = e.target.closest('[data-reac]');
  if (!el || reacIgnora(e.target) || el.closest('.selecionando')) return;
  const agora = Date.now(),
    ch = el.dataset.reac;
  if (reacUlt.ch === ch && agora - reacUlt.t < 320) {
    reacUlt = { t: 0, ch: '' };
    const meu = ((reacCache[ch] || []).find((r) => r.user_id === S.user.id) || {}).emoji;
    if (meu !== '❤️') reacCoracao(el, e.clientX, e.clientY);
    reacDefinir(ch, '❤️');
    return;
  }
  reacUlt = { t: agora, ch };
});
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('[data-reac]');
  if (!el || e.button > 0 || el.closest('#chat') || reacIgnora(e.target)) return;
  reacXY = [e.clientX, e.clientY];
  reacPress = setTimeout(() => {
    reacPress = null;
    reacAbrirBarra(el);
  }, 450);
});
const reacSolta = () => {
  if (reacPress) clearTimeout(reacPress);
  reacPress = null;
};
document.addEventListener('pointerup', reacSolta);
document.addEventListener('pointercancel', reacSolta);
document.addEventListener('pointermove', (e) => {
  if (reacPress && reacXY && Math.hypot(e.clientX - reacXY[0], e.clientY - reacXY[1]) > 10) reacSolta();
});
document.addEventListener('scroll', reacFecharBarra, true);
