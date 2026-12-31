// Vídeos dos exercícios: cada aparelho baixa cada vídeo uma vez só, guarda no próprio aparelho e toca dali.
// Antes o vídeo vinha da internet toda vez (o iPhone pedia de novo a cada volta do vídeo em loop e a cada lista
// redesenhada), e um aparelho chegou a puxar 36 GB num dia. Listas mostram só a capa (uma foto tirada do vídeo).
const EXV_CACHE = 'nx-exvideos-v1';
const exvMemo = new Map(); // endereço -> Promise do endereço local (blob)

// vídeo pesado: baixar inteiro antes de tocar deixava a pessoa esperando (há arquivos de 20 a 47 MB). Acima deste
// tamanho o vídeo toca direto da internet, que começa em segundos, e não fica guardado no aparelho.
const EXV_GRANDE = 4 * 1048576;
const exvGrandes = new Set();

function exvLocal(url, limite) {
  const ch = limite ? url + '#lim' : url;
  if (exvMemo.has(ch)) return exvMemo.get(ch);
  const p = (async () => {
    let c = null,
      r = null;
    try {
      c = await caches.open(EXV_CACHE);
      r = await c.match(url);
    } catch {
      c = null;
    }
    if (!r) {
      if (limite && exvGrandes.has(url)) throw Object.assign(new Error('vídeo grande'), { grande: true });
      const ctl = limite && window.AbortController ? new AbortController() : null;
      const rede = await fetch(url, ctl ? { cache: 'force-cache', signal: ctl.signal } : { cache: 'force-cache' });
      if (!rede.ok) throw new Error('vídeo ' + rede.status);
      // o tamanho chega junto com o começo da resposta: se for pesado, para aqui, antes de baixar o arquivo
      const tam = +rede.headers.get('content-length');
      if (limite && tam > limite) {
        exvGrandes.add(url);
        try {
          if (ctl) ctl.abort();
          else if (rede.body) rede.body.cancel();
        } catch {}
        throw Object.assign(new Error('vídeo grande'), { grande: true });
      }
      // guarda primeiro e lê da cópia guardada: no iPhone, ler a resposta duplicada (clone) às vezes dava arquivo
      // vazio, o app desistia e baixava o vídeo de novo da internet
      if (c) {
        const guardou = await c.put(url, rede).then(
          () => true,
          () => false,
        );
        r = guardou ? await c.match(url) : null;
        if (!r) throw new Error('vídeo não guardou');
      } else r = rede;
    }
    const b = await r.blob();
    if (!b.size) {
      if (c) await c.delete(url).catch(() => {});
      throw new Error('vídeo vazio');
    }
    return URL.createObjectURL(b.type && b.type.startsWith('video/') ? b : new Blob([b], { type: 'video/mp4' }));
  })();
  exvMemo.set(ch, p);
  p.catch(() => exvMemo.delete(ch));
  // guarda na memória só os mais recentes (o aparelho continua com todos no armazenamento)
  if (exvMemo.size > 16) {
    const [velho, pv] = exvMemo.entries().next().value;
    exvMemo.delete(velho);
    pv.then((u) => setTimeout(() => URL.revokeObjectURL(u), 60000)).catch(() => {});
  }
  return p;
}

// vídeo que não abre (arquivo vazio ou formato que o celular não lê): troca a tela preta por um aviso
function exvQuebrado(v) {
  if (!v.isConnected || v.dataset.exvErro) return;
  v.dataset.exvErro = '1';
  const d = document.createElement('div');
  d.className = 'exv-erro';
  d.innerHTML = `<b>Vídeo indisponível</b><span>${
    typeof S !== 'undefined' && S.staff
      ? 'O arquivo deste vídeo não abre neste celular. Envie o vídeo de novo em Editar.'
      : 'Siga as instruções abaixo enquanto o vídeo não volta.'
  }</span>`;
  v.replaceWith(d);
}

// botão de play por cima do vídeo: aparece sempre que o vídeo está parado (o celular às vezes não toca sozinho,
// e ninguém sabe que precisa tocar no vídeo); some enquanto o vídeo roda
function exvBotaoPlay(v) {
  if (v.dataset.exvBt || !v.parentNode) return;
  v.dataset.exvBt = '1';
  const caixa = document.createElement('div');
  caixa.className = 'exv-caixa';
  v.parentNode.insertBefore(caixa, v);
  caixa.appendChild(v);
  const bt = document.createElement('button');
  bt.type = 'button';
  bt.className = 'exv-play';
  bt.setAttribute('aria-label', 'Tocar o vídeo');
  bt.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>';
  caixa.appendChild(bt);
  const mostra = () => bt.classList.toggle('on', v.paused);
  bt.onclick = (e) => {
    e.stopPropagation();
    exvLigar(v)
      .then(() => v.play())
      .catch(() => {});
  };
  // vídeo em loop sem controles: tocar nele pausa e retoma
  if (!v.controls) v.addEventListener('click', () => (v.paused ? v.play().catch(() => {}) : v.pause()));
  ['play', 'playing', 'pause', 'ended', 'loadeddata'].forEach((ev) => v.addEventListener(ev, mostra));
  mostra();
}

// prepara o vídeo e devolve uma promessa que termina quando ele pode tocar. Quem manda tocar espera por ela:
// antes, o primeiro toque em "Vídeo" chamava o play com o vídeo ainda sem arquivo e nada acontecia.
function exvLigar(v) {
  exvBotaoPlay(v);
  if (v._exvP) return v._exvP;
  v.dataset.exvOk = '1';
  const url = v.dataset.exv;
  const gira = (on) => {
    const cx = v.closest('.exv-caixa');
    if (cx) cx.classList.toggle('carregando', !!on);
  };
  v.addEventListener('error', () => {
    gira(false);
    exvQuebrado(v);
  });
  v.addEventListener('play', () => v.readyState < 3 && gira(true));
  v.addEventListener('waiting', () => !v.paused && gira(true));
  ['playing', 'canplay', 'loadeddata', 'pause', 'ended'].forEach((ev) => v.addEventListener(ev, () => gira(false)));
  v._exvP = (async () => {
    gira(true);
    try {
      v.src = await exvLocal(url, EXV_GRANDE);
      v.preload = 'auto'; // já está no aparelho: mostra o primeiro quadro sem gastar internet
      if (v.autoplay) v.play().catch(() => {});
    } catch {
      // vídeo pesado, ou aparelho sem armazenamento: toca direto da internet. Sem repetir em loop e sem começar
      // sozinho, para não gastar os dados de quem só passou pela tela; a pessoa toca no vídeo para ver.
      v.loop = false;
      v.autoplay = false;
      v.removeAttribute('autoplay');
      v.preload = 'none';
      v.src = url;
      gira(false);
    }
  })();
  return v._exvP;
}

const exvVisto =
  'IntersectionObserver' in window
    ? new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (!e.isIntersecting) return;
            exvVisto.unobserve(e.target);
            exvLigar(e.target);
          }),
        { rootMargin: '200px' },
      )
    : null;

function exvProcurar(raiz) {
  if (!raiz || !raiz.querySelectorAll) return;
  const vs = raiz.matches && raiz.matches('video[data-exv]') ? [raiz] : [...raiz.querySelectorAll('video[data-exv]')];
  vs.forEach((v) => {
    if (v.dataset.exvOk || v.dataset.exvVisto) return;
    v.dataset.exvVisto = '1';
    exvBotaoPlay(v);
    if (exvVisto) exvVisto.observe(v);
    else exvLigar(v);
  });
}

if (window.MutationObserver)
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach(exvProcurar))).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

// capa de um vídeo da biblioteca: só pelo botão Gerar capas (baixa o vídeo uma vez); os vídeos novos já sobem com capa
async function exvCapaDe(url) {
  return exvCapaDoLocal(await exvLocal(url));
}
// capa do arquivo escolhido no celular, na hora do envio: não baixa nada da internet
async function exvCapaDoArquivo(file) {
  const local = URL.createObjectURL(file);
  try {
    return await exvCapaDoLocal(local);
  } finally {
    URL.revokeObjectURL(local);
  }
}
async function exvCapaDoLocal(local) {
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  v.src = local;
  const espera = (ev, ms) =>
    new Promise((ok, erro) => {
      const t = setTimeout(() => erro(new Error('tempo')), ms);
      v.addEventListener(ev, () => (clearTimeout(t), ok()), { once: true });
    });
  await espera('loadeddata', 15000);
  await v
    .play()
    .then(() => v.pause())
    .catch(() => {});
  // um quadro do meio do movimento (perto do início a pessoa costuma estar parada se preparando)
  const alvo = (isFinite(v.duration) && v.duration > 0 ? v.duration : 1) * 0.4;
  if (Math.abs(v.currentTime - alvo) > 0.05) {
    v.currentTime = alvo;
    await espera('seeked', 8000);
  }
  const w = 480,
    h = Math.round((w * (v.videoHeight || 270)) / (v.videoWidth || 480));
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const cx = cv.getContext('2d');
  cx.drawImage(v, 0, 0, w, h);
  v.removeAttribute('src');
  v.load();
  // quadro todo preto (alguns celulares não desenham o vídeo): não vira capa
  const px = cx.getImageData(0, 0, w, h).data;
  let soma = 0;
  for (let i = 0; i < px.length; i += 400) soma += px[i] + px[i + 1] + px[i + 2];
  if (soma / (px.length / 400) / 3 < 10) return null;
  // quadro de uma cor só (o iPhone às vezes entrega o quadro vazio): também não vira capa
  let mn = 255,
    mx = 0;
  for (let i = 0; i < px.length; i += 400) {
    const l = (px[i] + px[i + 1] + px[i + 2]) / 3;
    if (l < mn) mn = l;
    if (l > mx) mx = l;
  }
  if (mx - mn < 12) return null;
  return await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.8));
}

let exvCapasRodando = false;
// exercícios com vídeo próprio e ainda sem capa
const exvSemCapa = (exs) =>
  (exs || []).filter((e) => !e.capa_url && e.video_url && /\/storage\/v1\/object\//.test(e.video_url));
async function exvGerarCapas({ limite = 30, aoProgresso } = {}) {
  if (exvCapasRodando || !S.staff || !S.org) return null;
  exvCapasRodando = true;
  const res = { feitas: 0, falhas: 0, total: 0 };
  try {
    const { data } = await sb
      .from('nx_exercicios')
      .select('id,video_url')
      .eq('org_id', S.org.id)
      .is('capa_url', null)
      .like('video_url', '%/storage/v1/object/%')
      .limit(limite);
    // o mesmo vídeo pode servir a mais de um exercício: tira a capa uma vez só
    const porVideo = new Map();
    const lista = exvSemCapa(data);
    for (const ex of lista) {
      const u = ex.video_url.split('#')[0];
      if (!porVideo.has(u)) porVideo.set(u, []);
      porVideo.get(u).push(ex.id);
    }
    res.total = lista.length;
    let k = 0;
    for (const [u, ids] of porVideo) {
      if (aoProgresso) aoProgresso(k, porVideo.size);
      k++;
      try {
        const jpg = await exvCapaDe(u);
        if (!jpg) {
          res.falhas += ids.length;
          continue;
        }
        const path = `${S.org.id}/capa-${ids[0]}-${Date.now().toString(36)}.jpg`;
        // sem upsert: substituir arquivo pede permissão de leitura no armazenamento, que a equipe não tem
        const up = await sb.storage
          .from('nx-exvideos')
          .upload(path, jpg, { cacheControl: '31536000', contentType: 'image/jpeg' });
        if (up.error) {
          res.falhas += ids.length;
          continue;
        }
        const capa = sb.storage.from('nx-exvideos').getPublicUrl(path).data.publicUrl;
        const { error } = await sb.from('nx_exercicios').update({ capa_url: capa }).in('id', ids);
        if (error) {
          res.falhas += ids.length;
          continue;
        }
        res.feitas += ids.length;
        ids.forEach((id) => {
          const c = S.cache && S.cache.ex && S.cache.ex.find && S.cache.ex.find((e) => e.id === id);
          if (c) c.capa_url = capa;
        });
      } catch {
        res.falhas += ids.length; // tenta de novo na próxima vez
      }
    }
    if (aoProgresso) aoProgresso(porVideo.size, porVideo.size);
  } finally {
    exvCapasRodando = false;
  }
  return res;
}
// botão da biblioteca: gera todas as capas que faltam, mostrando o andamento
function exvBotaoCapas(box, exs, aoTerminar) {
  const falta = exvSemCapa(exs).length;
  if (!box || !falta || !S.staff) return;
  box.innerHTML = `<div class="card exv-capas"><div class="grow"><b>${falta} ${falta === 1 ? 'vídeo sem capa' : 'vídeos sem capa'}</b><p class="small muted">A capa é um quadro do próprio vídeo e aparece na lista e para o aluno. Use o Wi-Fi: o app baixa cada vídeo uma vez.</p><p class="small" data-capas-st hidden></p></div><button type="button" class="btn sm" data-capas>Gerar capas</button></div>`;
  const bt = box.querySelector('[data-capas]'),
    st = box.querySelector('[data-capas-st]');
  bt.onclick = async () => {
    bt.disabled = true;
    st.hidden = false;
    st.textContent = 'Começando…';
    const r = await exvGerarCapas({
      limite: 500,
      aoProgresso: (k, n) => (st.textContent = `Gerando ${Math.min(k + 1, n)} de ${n}… deixe esta tela aberta.`),
    });
    if (!r) {
      st.textContent = 'As capas já estão sendo geradas. Tente de novo em instantes.';
      bt.disabled = false;
      return;
    }
    const prontas = `${r.feitas} ${r.feitas === 1 ? 'capa pronta' : 'capas prontas'}.`;
    toast(
      r.falhas
        ? `${prontas} ${r.falhas} ${r.falhas === 1 ? 'vídeo não abriu' : 'vídeos não abriram'} neste celular; envie de novo em Editar.`
        : prontas,
      !!r.falhas,
    );
    if (aoTerminar) aoTerminar();
  };
}
// Não gera capa sozinha em segundo plano: isso baixava os vídeos inteiros de volta (até 70 MB cada) no celular da
// equipe a cada abertura do app. Vídeo novo já sobe com capa; os antigos sem capa só pelo botão da biblioteca.
