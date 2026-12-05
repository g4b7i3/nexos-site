/* Nexos App · Fotos das análises: zoom e conferência manual dos pontos (só a equipe).
   - fotoZoom: abre a foto em tela cheia (celular e computador) com pinça, roda do mouse, arrasto, toque duplo e botões.
     Quando a análise guardou a foto limpa e os pontos, troca entre Completo, Sem etiquetas e Foto limpa (e volta).
   - fpEditor: tela de conferir os pontos à mão, usada no scan corporal e na avaliação do movimento. A análise da
     corrida tem a conferência dela, quadro a quadro (psConferir).
   As fotos da avaliação postural ganham o zoom com e sem a grade. */

/* ---------- zoom ---------- */
// fontes extras de cada foto (pelo endereço da imagem na tela): { legenda, modos: [{ nome, obter }] }
const FOTO_MODOS = new Map();
function fotoModos(src, cfg) {
  if (src) FOTO_MODOS.set(src, cfg);
}
const fotoUrlBlob = async (path) => {
  const { data, error } = await sb.storage.from('nx-fotos').download(path);
  if (error || !data) throw error || new Error('sem foto');
  return data;
};
async function fotoCanvas(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((ok, erro) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => erro(new Error('Não foi possível abrir a foto.'));
      im.src = url;
    });
    const cv = document.createElement('canvas');
    cv.width = img.naturalWidth;
    cv.height = img.naturalHeight;
    cv.getContext('2d').drawImage(img, 0, 0);
    return cv;
  } finally {
    URL.revokeObjectURL(url);
  }
}
// grade de 5 em 5% e linha de prumo no meio, por cima da foto (avaliação postural)
function fotoComGrade(img) {
  const cv = document.createElement('canvas');
  cv.width = img.naturalWidth || img.width;
  cv.height = img.naturalHeight || img.height;
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0, cv.width, cv.height);
  ctx.strokeStyle = 'rgba(255,255,255,.45)';
  ctx.lineWidth = Math.max(1, cv.width / 720);
  const passo = cv.width / 20;
  for (let x = passo; x < cv.width; x += passo) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, cv.height);
    ctx.stroke();
  }
  for (let y = passo; y < cv.height; y += passo) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(cv.width, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(56,189,248,.95)';
  ctx.lineWidth = Math.max(2, cv.width / 360);
  ctx.setLineDash([cv.width / 60, cv.width / 90]);
  ctx.beginPath();
  ctx.moveTo(cv.width / 2, 0);
  ctx.lineTo(cv.width / 2, cv.height);
  ctx.stroke();
  return cv;
}

function fotoZoom(cfg) {
  const modos = cfg.modos && cfg.modos.length ? cfg.modos : [{ nome: 'Foto', obter: async () => cfg.src }];
  const velho = document.getElementById('foto-zoom');
  if (velho) velho.remove();
  const d = document.createElement('div');
  d.id = 'foto-zoom';
  d.className = 'foto-zoom';
  d.setAttribute('role', 'dialog');
  d.setAttribute('aria-modal', 'true');
  d.setAttribute('aria-label', cfg.legenda || 'Foto');
  d.innerHTML = `<div class="fz-palco"><div class="fz-cont"></div><div class="fz-carr" hidden><span class="ps-spin"></span></div></div>
    <div class="fz-topo"><span class="fz-leg">${esc(cfg.legenda || '')}</span><button type="button" class="fz-x" aria-label="Fechar">${I.x}</button></div>
    ${modos.length > 1 ? `<div class="fz-modos">${modos.map((mo, i) => `<button type="button" data-m="${i}">${esc(mo.nome)}</button>`).join('')}</div>` : ''}
    ${cfg.aviso ? `<p class="fz-aviso">${esc(cfg.aviso)}</p>` : ''}
    <div class="fz-bts"><button type="button" data-z="-1" aria-label="Afastar">−</button><button type="button" data-z="0" aria-label="Foto inteira">1x</button><button type="button" data-z="1" aria-label="Aproximar">+</button></div>
    <p class="fz-dica">${matchMedia('(pointer:fine)').matches ? 'Roda do mouse ou + para aproximar · arraste para mover · clique duplo para 2,5x · Esc fecha' : 'Pinça para aproximar · arraste para mover · toque duplo para 2,5x'}</p>`;
  const palco = d.querySelector('.fz-palco'),
    cont = d.querySelector('.fz-cont');
  let el = null,
    s = 1,
    x = 0,
    y = 0;
  const MAX = 8;
  const limita = () => {
    s = Math.min(MAX, Math.max(1, s));
    const r = palco.getBoundingClientRect();
    const mx = ((s - 1) * r.width) / 2,
      my = ((s - 1) * r.height) / 2;
    x = Math.min(mx, Math.max(-mx, x));
    y = Math.min(my, Math.max(-my, y));
    if (el) el.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    d.querySelector('[data-z="0"]').textContent = s > 1.05 ? `${s.toFixed(1).replace('.', ',')}x` : '1x';
  };
  const zoomEm = (ns, cx, cy) => {
    const r = palco.getBoundingClientRect();
    const px = cx - (r.left + r.width / 2),
      py = cy - (r.top + r.height / 2);
    const k = Math.min(MAX, Math.max(1, ns)) / s;
    x = px - (px - x) * k;
    y = py - (py - y) * k;
    s *= k;
    limita();
  };
  let atual = -1;
  const mostra = async (i) => {
    if (i === atual) return;
    atual = i;
    d.querySelectorAll('[data-m]').forEach((b) => b.classList.toggle('on', +b.dataset.m === i));
    const carr = d.querySelector('.fz-carr');
    carr.hidden = false;
    try {
      const fonte = await modos[i].obter();
      if (atual !== i) return;
      let novo;
      if (typeof fonte === 'string') {
        novo = new Image();
        novo.alt = cfg.legenda || '';
        novo.draggable = false;
        await new Promise((ok) => {
          novo.onload = ok;
          novo.onerror = ok;
          novo.src = fonte;
        });
      } else novo = fonte;
      novo.classList.add('fz-img');
      cont.replaceChildren(novo);
      el = novo;
      limita();
    } catch (e) {
      console.error(e);
      toast('Não foi possível abrir esta versão da foto.', true);
    } finally {
      if (atual === i) carr.hidden = true;
    }
  };
  d.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => mostra(+b.dataset.m)));
  const dedos = new Map();
  let pinca = null,
    arrasto = null,
    ultimoToque = 0;
  palco.addEventListener('pointerdown', (e) => {
    palco.setPointerCapture(e.pointerId);
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 2) {
      const [a, b] = [...dedos.values()];
      pinca = { dist: Math.hypot(a[0] - b[0], a[1] - b[1]), s };
      arrasto = null;
    } else if (dedos.size === 1) {
      const agora = Date.now();
      if (agora - ultimoToque < 300) {
        zoomEm(s > 1.05 ? 1 : 2.5, e.clientX, e.clientY);
        ultimoToque = 0;
      } else ultimoToque = agora;
      arrasto = { x0: e.clientX - x, y0: e.clientY - y };
    }
  });
  palco.addEventListener('pointermove', (e) => {
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinca && dedos.size === 2) {
      const [a, b] = [...dedos.values()];
      const dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinca.dist > 0) zoomEm((pinca.s * dist) / pinca.dist, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    } else if (arrasto && s > 1) {
      x = e.clientX - arrasto.x0;
      y = e.clientY - arrasto.y0;
      limita();
    }
  });
  const solta = (e) => {
    dedos.delete(e.pointerId);
    if (dedos.size < 2) pinca = null;
    if (dedos.size === 1) {
      const [a] = [...dedos.values()];
      arrasto = { x0: a[0] - x, y0: a[1] - y };
    }
    if (!dedos.size) arrasto = null;
  };
  palco.addEventListener('pointerup', solta);
  palco.addEventListener('pointercancel', solta);
  palco.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoomEm(s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY);
    },
    { passive: false },
  );
  d.querySelectorAll('[data-z]').forEach(
    (b) =>
      (b.onclick = () => {
        const r = palco.getBoundingClientRect();
        const z = +b.dataset.z;
        if (!z) {
          s = 1;
          x = y = 0;
          limita();
        } else zoomEm(s * (z > 0 ? 1.6 : 1 / 1.6), r.left + r.width / 2, r.top + r.height / 2);
      }),
  );
  const fechar = () => {
    d.remove();
    document.removeEventListener('keydown', tecla);
    window.removeEventListener('popstate', fechar);
    window.removeEventListener('resize', limita);
  };
  const sair = () => (history.state && history.state.nxZoom ? history.back() : fechar());
  const tecla = (e) => {
    if (e.key === 'Escape') sair();
    else if (e.key === '+' || e.key === '=') d.querySelector('[data-z="1"]').click();
    else if (e.key === '-') d.querySelector('[data-z="-1"]').click();
    else if (e.key === '0') d.querySelector('[data-z="0"]').click();
  };
  d.querySelector('.fz-x').onclick = sair;
  document.addEventListener('keydown', tecla);
  window.addEventListener('resize', limita);
  // o "voltar" do celular fecha o zoom, sem sair da tela
  try {
    history.pushState({ ...(history.state || {}), nxZoom: 1 }, '');
  } catch {}
  window.addEventListener('popstate', fechar);
  document.body.append(d);
  mostra(cfg.inicial || 0);
}
// as fotos das análises abrem no zoom (só a equipe): scan, movimento, corrida e avaliação postural
const FOTO_SELETOR = '.sc-rel-fotos img, .mv-quadro img, .ps-q, .post-fotos figure img';
document.addEventListener(
  'click',
  (e) => {
    if (!S.staff || !e.target.closest) return;
    const alvo = e.target.closest(FOTO_SELETOR);
    if (!alvo) return;
    const img = alvo.tagName === 'IMG' ? alvo : alvo.querySelector('img');
    const src = img && img.getAttribute('src');
    if (!src) return;
    e.preventDefault();
    e.stopPropagation();
    const fig = alvo.closest('figure, .ps-q');
    const leg = fig && fig.querySelector('figcaption, span');
    const cfg = FOTO_MODOS.get(src);
    // análise salva antes desta versão: a foto já veio com as marcações gravadas, não dá para tirar
    const antiga =
      !alvo.closest('.post-fotos') && (!cfg || !cfg.modos)
        ? 'Esta análise foi salva antes desta versão, com os pontos e as etiquetas já gravados na foto. Nas próximas dá para trocar para Sem etiquetas e Foto limpa.'
        : null;
    if (cfg) return fotoZoom({ ...cfg, src, aviso: antiga });
    // avaliação postural: foto com e sem a grade
    if (alvo.closest('.post-fotos'))
      return fotoZoom({
        legenda: leg ? leg.textContent : '',
        modos: [
          { nome: 'Foto', obter: async () => src },
          { nome: 'Com grade', obter: async () => fotoComGrade(img) },
        ],
      });
    fotoZoom({ legenda: leg ? leg.textContent : '', src, aviso: antiga });
  },
  true,
);

/* ---------- conferir os pontos à mão ---------- */
const FP_OLHO =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
/** cfg: { voltar, titulo, intro, vistas: [{ id, aba, img, p, pegaveis: [{ ids, nome }], linhas(p) → [[A, B]...],
 *  prumo(p) → [x] | null, guia }], medidas(ed, vistaId) → html, salvar(ed) (assíncrona), rodape }
 *  ed[vistaId] = { p, w, h }: os pontos editados (cada ponto arrastado vale com confiança 1). */
function fpEditor(box, cfg) {
  const orig = {},
    ed = {};
  cfg.vistas.forEach((v) => {
    orig[v.id] = v.p.map((q) => (q ? q.slice() : q));
    ed[v.id] = { p: v.p.map((q) => (q ? q.slice() : q)), w: v.img.width, h: v.img.height };
  });
  const mudou = (id) =>
    ed[id].p.some((q, i) => q && orig[id][i] && (q[0] !== orig[id][i][0] || q[1] !== orig[id][i][1]));
  let vi = 0;
  const V = () => cfg.vistas[vi];
  const abas = cfg.vistas.length > 1;
  box.innerHTML = `<a class="back" href="${cfg.voltar}">${I.back} Voltar</a>
    <h1 class="h1" style="margin-top:6px">${esc(cfg.titulo || 'Conferir os pontos')}</h1>
    <p class="small muted" style="margin-top:4px">${cfg.intro || ''}</p>
    <div class="fp-grade">
      <div class="fp-col">
        ${abas ? `<div class="seg fp-abas" id="fp-abas" style="grid-template-columns:repeat(${cfg.vistas.length},1fr)">${cfg.vistas.map((v, i) => `<button type="button" data-i="${i}">${esc(v.aba)}<i></i></button>`).join('')}</div>` : ''}
        <div class="fp-palco" id="fp-palco"><canvas id="fp-cv"></canvas>
          <div class="fp-bts"><button type="button" id="fp-olho" aria-label="Esconder os pontos" title="Esconder ou mostrar os pontos">${FP_OLHO}</button><button type="button" data-z="-1" aria-label="Afastar">−</button><button type="button" data-z="0" id="fp-z">1x</button><button type="button" data-z="1" aria-label="Aproximar">+</button></div></div>
        <p class="tiny dim" style="margin-top:6px">${matchMedia('(pointer:fine)').matches ? 'Roda do mouse ou + para aproximar · arraste o ponto · arraste a foto para mover · clique duplo para 2,5x · o olho esconde os pontos' : 'Pinça ou + para aproximar · arraste o ponto · arraste a foto aproximada para mover · toque duplo para 2,5x · o olho esconde os pontos'}</p>
      </div>
      <div class="fp-col">
        <div class="card" id="fp-med"></div>
        <div class="card fp-guia" style="margin-top:12px" id="fp-guia"></div>
        <button class="link-btn small" id="fp-desf" style="margin-top:10px">Desfazer as mudanças desta foto</button>
        <button class="btn block" id="fp-salvar" style="margin-top:14px">Salvar a conferência</button>
        <p class="tiny dim" style="margin-top:6px">${cfg.rodape || ''}</p>
      </div>
    </div>`;
  const palco = document.getElementById('fp-palco'),
    cv = document.getElementById('fp-cv'),
    ctx = cv.getContext('2d');
  let s = 1,
    ox = 0,
    oy = 0,
    sel = null,
    arrastando = null,
    pontosVisiveis = true;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const medida = () => {
    const img = V().img;
    const W = palco.clientWidth;
    const H = Math.min(
      window.innerHeight * (matchMedia('(min-width: 900px)').matches ? 0.8 : 0.66),
      (W * img.height) / img.width,
    );
    return { W, H, base: Math.min(W / img.width, H / img.height) };
  };
  const pegaveis = () =>
    V().pegaveis.map(({ ids, nome }) => {
      const ps = ids.map((i) => ed[V().id].p[i]).filter((q) => q && (q[2] == null || q[2] >= 0.3));
      const q =
        ps.length > 1
          ? [ps.reduce((a, b) => a + b[0], 0) / ps.length, ps.reduce((a, b) => a + b[1], 0) / ps.length]
          : ps[0] || ed[V().id].p[ids[0]] || null;
      return { ids, nome, q };
    });
  const tela = (q, M) => [
    ox + (M.W - V().img.width * M.base * s) / 2 + q[0] * M.base * s,
    oy + (M.H - V().img.height * M.base * s) / 2 + q[1] * M.base * s,
  ];
  const foto = (sx, sy, M) => [
    (sx - ox - (M.W - V().img.width * M.base * s) / 2) / (M.base * s),
    (sy - oy - (M.H - V().img.height * M.base * s) / 2) / (M.base * s),
  ];
  const limita = () => {
    const M = medida();
    s = Math.min(8, Math.max(1, s));
    const mx = Math.max(0, (V().img.width * M.base * s - M.W) / 2),
      my = Math.max(0, (V().img.height * M.base * s - M.H) / 2);
    ox = Math.min(mx, Math.max(-mx, ox));
    oy = Math.min(my, Math.max(-my, oy));
    document.getElementById('fp-z').textContent = s > 1.05 ? `${s.toFixed(1).replace('.', ',')}x` : '1x';
  };
  const desenha = () => {
    const M = medida();
    cv.width = Math.round(M.W * dpr);
    cv.height = Math.round(M.H * dpr);
    cv.style.width = M.W + 'px';
    cv.style.height = M.H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#05070d';
    ctx.fillRect(0, 0, M.W, M.H);
    const img = V().img;
    const [x0, y0] = tela([0, 0], M);
    ctx.drawImage(img, x0, y0, img.width * M.base * s, img.height * M.base * s);
    if (!pontosVisiveis) return;
    const p = ed[V().id].p;
    const pr = V().prumo ? V().prumo(p) : null;
    if (pr) {
      const [tx] = tela(pr, M);
      ctx.strokeStyle = 'rgba(56,189,248,.75)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tx, 0);
      ctx.lineTo(tx, M.H);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 2;
    (V().linhas ? V().linhas(p) : []).forEach(([A, B]) => {
      if (!A || !B) return;
      const [ax, ay] = tela(A, M),
        [bx, by] = tela(B, M);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    });
    const ps = pegaveis();
    ps.forEach((o) => {
      if (!o.q) return;
      const [px, py] = tela(o.q, M);
      const on = sel === o.ids.join(',');
      ctx.beginPath();
      ctx.arc(px, py, on ? 11 : 8, 0, Math.PI * 2);
      ctx.fillStyle = on ? '#fbbf24' : 'rgba(30,59,255,.9)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px - 4, py);
      ctx.lineTo(px + 4, py);
      ctx.moveTo(px, py - 4);
      ctx.lineTo(px, py + 4);
      ctx.stroke();
    });
    // nome do ponto escolhido
    const o = ps.find((z) => z.ids.join(',') === sel);
    if (o && o.q) {
      const [px, py] = tela(o.q, M);
      ctx.font = "800 13px 'Manrope', system-ui, sans-serif";
      const tw = ctx.measureText(o.nome).width + 14;
      const bx = Math.min(M.W - tw - 4, Math.max(4, px + 14)),
        by = Math.max(4, py - 30);
      ctx.fillStyle = 'rgba(5,12,28,.86)';
      ctx.fillRect(bx, by, tw, 22);
      ctx.fillStyle = '#fff';
      ctx.fillText(o.nome, bx + 7, by + 15);
    }
    // lupa enquanto arrasta: o dedo cobre o ponto
    if (arrastando && o && o.q) {
      const R = 62,
        Z = Math.max(3, s * 2) * M.base;
      const [px] = tela(o.q, M);
      const cx = px < M.W / 2 ? M.W - R - 10 : R + 10,
        cy = R + 10;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#000';
      ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      ctx.drawImage(img, cx - o.q[0] * Z, cy - o.q[1] * Z, img.width * Z, img.height * Z);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - R, cy);
      ctx.lineTo(cx + R, cy);
      ctx.moveTo(cx, cy - R);
      ctx.lineTo(cx, cy + R);
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  };
  const medidas = () => {
    document.getElementById('fp-med').innerHTML = cfg.medidas(ed, V().id);
    document.querySelectorAll('#fp-abas button').forEach((b) => {
      b.classList.toggle('on', +b.dataset.i === vi);
      b.classList.toggle('mexeu', mudou(cfg.vistas[+b.dataset.i].id));
    });
  };
  const tudo = () => {
    limita();
    desenha();
  };
  const troca = (i) => {
    vi = i;
    s = 1;
    ox = oy = 0;
    sel = null;
    tudo();
    medidas();
    document.getElementById('fp-guia').innerHTML = V().guia || '';
  };
  const ab = document.getElementById('fp-abas');
  if (ab)
    ab.onclick = (e) => {
      const b = e.target.closest('[data-i]');
      if (b) troca(+b.dataset.i);
    };
  const zoomEm = (ns, sx, sy) => {
    const M = medida();
    const k = Math.min(8, Math.max(1, ns)) / s;
    const cx = sx - M.W / 2,
      cy = sy - M.H / 2;
    ox = cx - (cx - ox) * k;
    oy = cy - (cy - oy) * k;
    s *= k;
    tudo();
  };
  palco.querySelectorAll('[data-z]').forEach(
    (b) =>
      (b.onclick = () => {
        const M = medida();
        const z = +b.dataset.z;
        if (!z) {
          s = 1;
          ox = oy = 0;
          tudo();
        } else zoomEm(s * (z > 0 ? 1.6 : 1 / 1.6), M.W / 2, M.H / 2);
      }),
  );
  const olho = document.getElementById('fp-olho');
  olho.onclick = () => {
    pontosVisiveis = !pontosVisiveis;
    olho.classList.toggle('off', !pontosVisiveis);
    olho.setAttribute('aria-label', pontosVisiveis ? 'Esconder os pontos' : 'Mostrar os pontos');
    sel = null;
    desenha();
  };
  const dedos = new Map();
  let pinca = null,
    pan = null,
    ultimo = 0;
  const local = (e) => {
    const r = cv.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture(e.pointerId);
    const [sx, sy] = local(e);
    dedos.set(e.pointerId, [sx, sy]);
    if (dedos.size === 2) {
      const [a, b] = [...dedos.values()];
      pinca = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s };
      arrastando = null;
      pan = null;
      desenha();
      return;
    }
    const M = medida();
    let melhor = null;
    if (pontosVisiveis)
      pegaveis().forEach((o) => {
        if (!o.q) return;
        const [px, py] = tela(o.q, M);
        const d = Math.hypot(px - sx, py - sy);
        if (d < (e.pointerType === 'mouse' ? 16 : 26) && (!melhor || d < melhor.d)) melhor = { d, o };
      });
    if (melhor) {
      const [px, py] = tela(melhor.o.q, M);
      arrastando = { ids: melhor.o.ids, dx: px - sx, dy: py - sy };
      sel = melhor.o.ids.join(',');
      desenha();
      return;
    }
    const agora = Date.now();
    if (agora - ultimo < 300) {
      zoomEm(s > 1.05 ? 1 : 2.5, sx, sy);
      ultimo = 0;
      return;
    }
    ultimo = agora;
    pan = { x0: sx - ox, y0: sy - oy };
  });
  let rq = 0;
  cv.addEventListener('pointermove', (e) => {
    const [sx, sy] = local(e);
    if (!dedos.has(e.pointerId)) {
      // mouse passando por cima de um ponto: cursor de arrastar
      if (e.pointerType === 'mouse' && pontosVisiveis) {
        const M = medida();
        const perto = pegaveis().some((o) => o.q && Math.hypot(tela(o.q, M)[0] - sx, tela(o.q, M)[1] - sy) < 16);
        cv.style.cursor = perto ? 'grab' : s > 1 ? 'move' : 'zoom-in';
      }
      return;
    }
    dedos.set(e.pointerId, [sx, sy]);
    if (pinca && dedos.size === 2) {
      const [a, b] = [...dedos.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinca.d > 0) zoomEm((pinca.s * d) / pinca.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      return;
    }
    if (arrastando) {
      const M = medida();
      const [fx, fy] = foto(sx + arrastando.dx, sy + arrastando.dy, M);
      const nx = Math.min(ed[V().id].w, Math.max(0, fx)),
        ny = Math.min(ed[V().id].h, Math.max(0, fy));
      arrastando.ids.forEach((i) => (ed[V().id].p[i] = [nx, ny, 1]));
      if (!rq)
        rq = requestAnimationFrame(() => {
          rq = 0;
          desenha();
          medidas();
        });
      return;
    }
    if (pan && s > 1) {
      ox = sx - pan.x0;
      oy = sy - pan.y0;
      tudo();
    }
  });
  const solta = (e) => {
    dedos.delete(e.pointerId);
    if (dedos.size < 2) pinca = null;
    if (!dedos.size) {
      const tinha = !!arrastando;
      arrastando = null;
      pan = null;
      if (tinha) {
        desenha();
        medidas();
      }
    }
  };
  cv.addEventListener('pointerup', solta);
  cv.addEventListener('pointercancel', solta);
  cv.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const [sx, sy] = local(e);
      zoomEm(s * (e.deltaY < 0 ? 1.15 : 1 / 1.15), sx, sy);
    },
    { passive: false },
  );
  const redim = () => (document.body.contains(cv) ? tudo() : window.removeEventListener('resize', redim));
  window.addEventListener('resize', redim);
  document.getElementById('fp-desf').onclick = () => {
    ed[V().id].p = orig[V().id].map((q) => (q ? q.slice() : q));
    tudo();
    medidas();
  };
  document.getElementById('fp-salvar').onclick = async (e) => {
    const bt = e.currentTarget;
    bt.disabled = true;
    bt.textContent = 'Salvando…';
    try {
      await cfg.salvar(ed);
      window.removeEventListener('resize', redim);
    } catch (err) {
      console.error(err);
      if (typeof reportarErro === 'function') reportarErro(err, 'conferir pontos');
      bt.disabled = false;
      bt.textContent = 'Salvar a conferência';
      toast('Não foi possível salvar. Verifique a internet e tente de novo.', true);
    }
  };
  troca(0);
}
const fpLinha = (k, v, nivel, fmt) =>
  `<div class="sc-cf-l"><span>${esc(k)}</span><b class="sc-${v == null ? '' : nivel}">${v == null ? '–' : esc(fmt)}</b></div>`;

/* ---------- scan corporal ---------- */
const SC_ED_FRONTAL = [
  [[7], 'Orelha'],
  [[8], 'Orelha'],
  [[11], 'Ombro'],
  [[12], 'Ombro'],
  [[23], 'Quadril'],
  [[24], 'Quadril'],
  [[25], 'Joelho'],
  [[26], 'Joelho'],
  [[27], 'Tornozelo'],
  [[28], 'Tornozelo'],
];
// de lado vale um ponto por articulação (o app usa o meio dos dois lados): mexer nele leva os dois juntos
const SC_ED_LATERAL = [
  [[7, 8], 'Orelha (trago)'],
  [[11, 12], 'Ombro (acrômio)'],
  [[23, 24], 'Quadril (trocânter)'],
  [[25, 26], 'Joelho'],
  [[27, 28], 'Tornozelo (maléolo)'],
];
const SC_VISTA_CURTA = { frente: 'Frente', costas: 'Costas', esq: 'Lado esq.', dir: 'Lado dir.' };
const SC_GUIA_FRONTAL =
  '<span class="eyebrow">Onde fica cada ponto</span><p class="small" style="margin-top:6px"><b>Ombro:</b> no acrômio, a ponta óssea no alto do ombro. <b>Quadril:</b> o app marca o centro da articulação do quadril, uns dois dedos abaixo da crista ilíaca e um pouco para dentro; o que conta é a altura dos dois lados. <b>Joelho:</b> no meio da patela (de frente) ou da dobra (de costas). <b>Tornozelo:</b> no meio dos maléolos.</p>';
const SC_GUIA_LATERAL =
  '<span class="eyebrow">Onde fica cada ponto</span><p class="small" style="margin-top:6px"><b>Orelha:</b> no trago. <b>Ombro:</b> no acrômio. <b>Quadril:</b> no trocânter maior, a saliência na lateral do quadril. <b>Joelho:</b> no meio da lateral, na linha da articulação. <b>Tornozelo:</b> no maléolo lateral.</p>';
// pontos guardados (na escala da foto da análise) passados para a escala da foto baixada
function scPontosDe(x, v, cv) {
  const q0 = x.qualidade || {};
  const [w, h] = (q0.dims || {})[v] || [cv.width, cv.height];
  const kx = cv.width / w,
    ky = cv.height / h;
  return (q0.pontos[v] || []).map((q) => (q ? [q[0] * kx, q[1] * ky, q[2]] : q));
}
async function scConferir(box, m, scanId, base) {
  box.innerHTML = '<div class="skel" style="height:320px;margin-top:20px"></div>';
  const { data: x } = await sb.from('nx_scan').select('*').eq('id', scanId).maybeSingle();
  if (!x) return (box.innerHTML = '<p class="muted">Scan não encontrado.</p>');
  const q0 = x.qualidade || {};
  if (!((x.fotos || []).length === 4 && x.fotos.every((f) => f.orig) && q0.pontos)) {
    box.innerHTML = `<a class="back" href="${base}/${x.id}">${I.back} Scan</a><h1 class="h1" style="margin-top:6px">Conferir os pontos</h1>
      <div class="card" style="margin-top:12px"><p class="small">Este scan foi feito antes de o app guardar a foto original, sem as marcações. Sem ela não dá para mexer nos pontos.</p><p class="small" style="margin-top:8px">Para conferir, faça um scan novo. Os próximos já ficam prontos para isso.</p></div>`;
    return;
  }
  const cvs = {};
  try {
    await Promise.all(x.fotos.map(async (f) => (cvs[f.vista] = await scImagem(await fotoUrlBlob(f.orig)))));
  } catch (e) {
    console.error(e);
    box.innerHTML = `<a class="back" href="${base}/${x.id}">${I.back} Scan</a><p class="muted" style="margin-top:12px">Não foi possível abrir as fotos. Verifique a internet e tente de novo.</p>`;
    return;
  }
  const corpo = x.metricas && x.metricas.corpo;
  const LIG = [
    [7, 11],
    [8, 12],
    [11, 12],
    [11, 23],
    [12, 24],
    [23, 24],
    [23, 25],
    [24, 26],
    [25, 27],
    [26, 28],
  ];
  const meio = (p, a, b) => (p[a] && p[b] ? [(p[a][0] + p[b][0]) / 2, (p[a][1] + p[b][1]) / 2] : p[a] || p[b] || null);
  fpEditor(box, {
    voltar: `${base}/${x.id}`,
    titulo: 'Conferir os pontos',
    intro: `Aproxime a foto e arraste o ponto que o app marcou fora do lugar. As medidas mudam na hora. Nada muda para ${esc(firstName(m.nome || 'o aluno'))} até você salvar.`,
    rodape:
      'Ao salvar, as fotos marcadas, as medidas e a nota do scan são refeitas com os seus pontos, para você e para o aluno.',
    vistas: SC_FOTOS.map((v) => {
      const frontal = v === 'frente' || v === 'costas';
      return {
        id: v,
        aba: SC_VISTA_CURTA[v],
        img: cvs[v],
        p: scPontosDe(x, v, cvs[v]),
        pegaveis: (frontal ? SC_ED_FRONTAL : SC_ED_LATERAL).map(([ids, nome]) => ({ ids, nome })),
        linhas: (p) =>
          frontal
            ? LIG.map(([a, b]) => [p[a], p[b]])
            : [
                [meio(p, 7, 8), meio(p, 11, 12)],
                [meio(p, 11, 12), meio(p, 23, 24)],
                [meio(p, 23, 24), meio(p, 25, 26)],
                [meio(p, 25, 26), meio(p, 27, 28)],
              ],
        prumo: (p) => meio(p, 27, 28),
        guia: frontal ? SC_GUIA_FRONTAL : SC_GUIA_LATERAL,
      };
    }),
    medidas: (ed, v) => {
      const an = scAnalisar(ed);
      const frontal = v === 'frente' || v === 'costas';
      const por = an.por[v] || {};
      const notas = scNotas({ ...an.m, corpo });
      const ks = frontal
        ? ['ombros', 'pelve', 'cabecaLat', 'desvio', 'joelhoE', 'joelhoD']
        : ['cabecaFrente', 'tronco', 'quadrilFrente', 'joelhoLado'];
      return `<span class="eyebrow">${frontal ? 'De frente e de costas (juntas)' : 'Nesta foto de lado'}</span>
        <div style="margin-top:6px">${ks
          .map((k) => {
            const val = frontal ? an.m[k] : por[k] != null ? Math.round(por[k] * 10) / 10 : null;
            return fpLinha(SC_REF[k].nome, val, val == null ? '' : scNivel(k, val), val == null ? '' : scFmt(k, val));
          })
          .join('')}</div>
        <p class="small" style="margin-top:8px">Nota do scan: <b>${notas.total ?? '–'}</b>${x.pontuacao && x.pontuacao.total != null && notas.total !== x.pontuacao.total ? ` <span class="dim">(era ${x.pontuacao.total})</span>` : ''}</p>
        ${an.avisos.map((a) => `<p class="tiny dim" style="margin-top:4px">${esc(a)}</p>`).join('')}`;
    },
    salvar: async (ed) => {
      const an = scAnalisar(ed);
      if (corpo) an.m.corpo = corpo;
      // avisos da composição continuam; os da postura são refeitos com os pontos conferidos
      const avisos = [...an.avisos, ...(q0.avisos || []).filter((a) => /cintura|composi/i.test(a))];
      const notas = scNotas(an.m);
      const ts = Date.now();
      const fotos = [];
      for (const f of x.fotos) {
        const marcada = scDesenha(cvs[f.vista], ed[f.vista], f.vista, an);
        const path = `${x.org_id}/${x.aluno_id}/scan/${x.id}-${f.vista}-c${ts}.jpg`;
        const up = await sb.storage.from('nx-fotos').upload(path, await scBlob(marcada), { contentType: 'image/jpeg' });
        if (up.error) throw up.error;
        fotos.push({ ...f, path });
      }
      const pontos = {},
        dims = {};
      SC_FOTOS.forEach((v) => {
        pontos[v] = ed[v].p.map((q) => (q ? q.map((n) => Math.round(n * 100) / 100) : q));
        dims[v] = [ed[v].w, ed[v].h];
      });
      const { error } = await sb
        .from('nx_scan')
        .update({
          metricas: an.m,
          pontuacao: notas,
          fotos,
          qualidade: {
            ...q0,
            avisos,
            cam: an.cam,
            por: an.por,
            pontos,
            dims,
            pontos_app: q0.pontos_app || q0.pontos,
            conferido_em: new Date().toISOString(),
            conferido_por: S.user.id,
          },
        })
        .eq('id', x.id);
      if (error) throw error;
      const velhas = x.fotos.map((f) => f.path).filter((pth) => !fotos.some((f) => f.path === pth));
      if (velhas.length)
        sb.storage
          .from('nx-fotos')
          .remove(velhas)
          .catch(() => {});
      toast('Conferência salva. Fotos, medidas e nota refeitas.');
      location.hash = `${base}/${x.id}`;
    },
  });
}
// zoom das fotos do scan (equipe): completo, sem etiquetas e foto limpa
function scRegistrarZoom(x, urls) {
  const q0 = x.qualidade || {};
  const an = { m: x.metricas || {}, por: q0.por || {} };
  (x.fotos || []).forEach((f) => {
    const src = urls[f.path];
    if (!src) return;
    const leg = (SC_FOTO_INFO[f.vista] || {}).nome || '';
    if (!f.orig || !q0.pontos) return fotoModos(src, { legenda: leg });
    let cv = null;
    const limpa = async () => (cv = cv || (await scImagem(await fotoUrlBlob(f.orig))));
    fotoModos(src, {
      legenda: leg,
      modos: [
        { nome: 'Completo', obter: async () => src },
        {
          nome: 'Sem etiquetas',
          obter: async () => {
            const c = await limpa();
            return scDesenha(c, { p: scPontosDe(x, f.vista, c), w: c.width, h: c.height }, f.vista, an, {
              etiquetas: false,
            });
          },
        },
        { nome: 'Foto limpa', obter: limpa },
      ],
    });
  });
}

/* ---------- avaliação do movimento ---------- */
// pontos que o treinador mexe em cada teste (S = perna medida)
function mvPegaveis(teste, ladoMedido) {
  const P = PS_P,
    S = PS_LADO[ladoMedido || 'E'];
  const ambos = [
    [[P.quadrilE], 'Quadril'],
    [[P.quadrilD], 'Quadril'],
    [[P.joelhoE], 'Joelho'],
    [[P.joelhoD], 'Joelho'],
    [[P.tornE], 'Tornozelo'],
    [[P.tornD], 'Tornozelo'],
  ];
  if (teste === 'agach_frente' || teste === 'salto') return ambos;
  if (teste === 'unipodal')
    return [
      [[P.ombroE], 'Ombro'],
      [[P.ombroD], 'Ombro'],
      [[P.quadrilE], 'Quadril'],
      [[P.quadrilD], 'Quadril'],
      [[S.j], 'Joelho de apoio'],
      [[S.t], 'Tornozelo de apoio'],
    ];
  if (teste === 'agach_lado')
    return [
      [[S.pu], 'Punho'],
      [[S.o], 'Ombro'],
      [[S.q], 'Quadril'],
      [[S.j], 'Joelho'],
      [[S.t], 'Tornozelo'],
      [[S.c], 'Calcanhar'],
    ];
  return [
    [[S.j], 'Joelho'],
    [[S.t], 'Tornozelo'],
    [[S.c], 'Calcanhar'],
  ];
}
const MV_GUIA = {
  frontal:
    '<span class="eyebrow">Onde fica cada ponto</span><p class="small" style="margin-top:6px"><b>Quadril:</b> centro da articulação, um pouco abaixo e para dentro da crista ilíaca. <b>Joelho:</b> no meio da patela. <b>Tornozelo:</b> no meio dos maléolos. O ângulo do joelho visto de frente só vale com a coxa aparecendo inteira: se a coxa estiver apontada para a câmera, o app não mede.</p>',
  lado: '<span class="eyebrow">Onde fica cada ponto</span><p class="small" style="margin-top:6px"><b>Ombro:</b> no acrômio. <b>Quadril:</b> no trocânter maior. <b>Joelho:</b> no meio da lateral, na linha da articulação. <b>Tornozelo:</b> no maléolo lateral. <b>Calcanhar:</b> no ponto mais de trás do calcanhar. <b>Punho:</b> no meio do punho.</p>',
};
async function mvConferir(box, m, movId, base) {
  box.innerHTML = '<div class="skel" style="height:320px;margin-top:20px"></div>';
  const { data: x0 } = await sb.from('nx_movimento').select('*').eq('id', movId).maybeSingle();
  if (!x0) return (box.innerHTML = '<p class="muted">Avaliação não encontrada.</p>');
  const x = x0;
  const q0 = x.qualidade || {};
  const qd = (x.quadros || [])[0];
  if (!qd || !qd.limpo || !q0.pontos) {
    box.innerHTML = `<a class="back" href="${base}/${x.id}">${I.back} Avaliação</a><h1 class="h1" style="margin-top:6px">Conferir os pontos</h1>
      <div class="card" style="margin-top:12px"><p class="small">Esta avaliação foi feita antes de o app guardar o quadro sem as marcações e os pontos. Sem eles não dá para mexer nos pontos.</p><p class="small" style="margin-top:8px">Para conferir, grave o teste de novo. Os próximos já ficam prontos para isso.</p></div>`;
    return;
  }
  let img;
  try {
    img = await fotoCanvas(await fotoUrlBlob(qd.limpo));
  } catch (e) {
    console.error(e);
    box.innerHTML = `<a class="back" href="${base}/${x.id}">${I.back} Avaliação</a><p class="muted" style="margin-top:12px">Não foi possível abrir o quadro. Verifique a internet e tente de novo.</p>`;
    return;
  }
  const [w, h] = q0.dims || [img.width, img.height];
  const kx = img.width / w,
    ky = img.height / h;
  const p = q0.pontos.map((q) => (q ? [q[0] * kx, q[1] * ky, q[2]] : q));
  const lado = q0.lado_medido || x.lado || (x.metricas && x.metricas.ladoFilmado) || 'E';
  const mAntes = q0.metricas_app || x.metricas || {};
  const frontal = ['agach_frente', 'salto', 'unipodal'].includes(x.teste);
  const pegs = mvPegaveis(x.teste, lado);
  const liga = (pp) => {
    const ids = new Set(pegs.flatMap(([i]) => i));
    return PS_LIG.map(([a, b]) => [PS_P[a], PS_P[b]])
      .filter(([a, b]) => ids.has(a) && ids.has(b))
      .map(([a, b]) => [pp[a], pp[b]]);
  };
  fpEditor(box, {
    voltar: `${base}/${x.id}`,
    titulo: `Conferir os pontos · ${mvTitulo(x)}`,
    intro: `Aproxime o quadro e arraste o ponto que o app marcou fora do lugar. As medidas mudam na hora. Ao salvar, as medidas passam a ser as deste quadro, conferido por você. Nada muda para ${esc(firstName(m.nome || 'o aluno'))} até você salvar.`,
    rodape: 'Ao salvar, o quadro marcado e as medidas são refeitos com os seus pontos, para você e para o aluno.',
    vistas: [
      {
        id: 'q',
        aba: 'Quadro',
        img,
        p,
        pegaveis: pegs.map(([ids, nome]) => ({ ids, nome })),
        linhas: liga,
        prumo: null,
        guia: frontal ? MV_GUIA.frontal : MV_GUIA.lado,
      },
    ],
    medidas: (ed) => {
      const mm = mvMedirQuadro(x.teste, { p: ed.q.p }, lado, mAntes);
      return `<span class="eyebrow">Neste quadro</span><div style="margin-top:6px">${(MV_ORDEM[x.teste] || [])
        .map((k) => fpLinha(MV_REF[k].nome, mm[k], mvNivel(x.teste, k, mm[k]), mm[k] == null ? '' : mvFmt(k, mm[k])))
        .join('')}</div>
        <p class="tiny dim" style="margin-top:8px">Medida que aparece com traço: com estes pontos ela não pode ser medida (no joelho visto de frente, a coxa precisa aparecer inteira).</p>`;
    },
    salvar: async (ed) => {
      const mm = mvMedirQuadro(x.teste, { p: ed.q.p }, lado, mAntes);
      const marcada = mvDesenhaSobre(img, ed.q.p, x.teste, { m: mm, ladoMedido: lado }, x.lado);
      const path = `${x.org_id}/${x.aluno_id}/movimento/${x.id}-0-c${Date.now().toString(36)}.jpg`;
      const up = await sb.storage.from('nx-fotos').upload(path, await mvBlob(marcada), { contentType: 'image/jpeg' });
      if (up.error) throw up.error;
      const quadros = (x.quadros || []).slice();
      const velho = quadros[0].path;
      quadros[0] = { ...quadros[0], path };
      const pontos = ed.q.p.map((q) => (q ? q.map((n) => Math.round(n * 100) / 100) : q));
      const { error } = await sb
        .from('nx_movimento')
        .update({
          metricas: mm,
          quadros,
          qualidade: {
            ...q0,
            pontos,
            dims: [ed.q.w, ed.q.h],
            metricas_app: q0.metricas_app || x.metricas,
            pontos_app: q0.pontos_app || q0.pontos,
            conferido_em: new Date().toISOString(),
            conferido_por: S.user.id,
          },
        })
        .eq('id', x.id);
      if (error) throw error;
      if (velho && velho !== path)
        sb.storage
          .from('nx-fotos')
          .remove([velho])
          .catch(() => {});
      toast('Conferência salva. Quadro e medidas refeitos.');
      location.hash = `${base}/${x.id}`;
    },
  });
}
// zoom do quadro do movimento (equipe): completo, sem etiquetas e foto limpa
function mvRegistrarZoom(x, urls) {
  const q0 = x.qualidade || {};
  (x.quadros || []).forEach((qd) => {
    const src = urls[qd.path];
    if (!src) return;
    if (!qd.limpo || !q0.pontos) return fotoModos(src, { legenda: qd.legenda || '' });
    let cv = null;
    const limpa = async () => (cv = cv || (await fotoCanvas(await fotoUrlBlob(qd.limpo))));
    fotoModos(src, {
      legenda: qd.legenda || '',
      modos: [
        { nome: 'Completo', obter: async () => src },
        {
          nome: 'Sem etiquetas',
          obter: async () => {
            const c = await limpa();
            const [w, h] = q0.dims || [c.width, c.height];
            const p = q0.pontos.map((q) => (q ? [(q[0] * c.width) / w, (q[1] * c.height) / h, q[2]] : q));
            return mvDesenhaSobre(c, p, x.teste, { m: x.metricas || {}, ladoMedido: q0.lado_medido }, x.lado, {
              etiquetas: false,
            });
          },
        },
        { nome: 'Foto limpa', obter: limpa },
      ],
    });
  });
}

/* ---------- análise da corrida ---------- */
// cada quadro marcado tem a tira de quadros limpos da conferência: dá para ver sem etiquetas e a foto limpa
function psRegistrarZoom(x, urls) {
  const ex = x.extra || {};
  const an = ex.an || {};
  (x.quadros || []).forEach((qd, qi) => {
    const src = urls[qd.path];
    if (!src) return;
    const it = (ex.conferir || []).find((c) => c.quadro === qi);
    if (!it) return fotoModos(src, { legenda: qd.legenda || '' });
    const fi = it.editado ? it.editado.quadro : it.centro;
    const P = (it.editado && it.editado.pts) || (it.pts || [])[fi] || {};
    let tira = null;
    const carrega = async () => (tira = tira || (await fotoCanvas(await fotoUrlBlob(it.path))));
    fotoModos(src, {
      legenda: qd.legenda || '',
      modos: [
        { nome: 'Completo', obter: async () => src },
        {
          nome: 'Sem etiquetas',
          obter: async () =>
            psDesenhaQuadro(await carrega(), 0, fi * it.h, it.w, it.h, P, it.tipo, an, { etiquetas: false }),
        },
        {
          nome: 'Foto limpa',
          obter: async () => {
            const t = await carrega();
            const c = document.createElement('canvas');
            c.width = it.w;
            c.height = it.h;
            c.getContext('2d').drawImage(t, 0, fi * it.h, it.w, it.h, 0, 0, it.w, it.h);
            return c;
          },
        },
      ],
    });
  });
}
