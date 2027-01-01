/* Nexos App · Feliz Ano Novo 2027: a partir da meia-noite de 1º/1/2027 (no relógio do aparelho), a primeira vez que o
   aluno abre o app mostra a tela de Feliz Ano Novo com fogos. Aparece uma vez por pessoa (fica marcado na conta, então
   não repete em outro aparelho) e vale até o fim de janeiro, para quem só abrir o app dias depois. Só para quem já era
   aluno antes da virada. Para conferir como ficou a qualquer momento: #/anonovo. */
const ANO27_INI = new Date(2027, 0, 1).getTime();
const ANO27_FIM = new Date(2027, 1, 1).getTime();
// A tela só conta como vista quando a pessoa fecha (Começar 2027 ou X). Na virada ela era marcada ao aparecer, e o app,
// ao se atualizar sozinho logo depois de abrir, recarregava e a tela sumia sem voltar. Por isso a marca mudou de nome
// (ano27b): quem perdeu a tela na primeira hora vê de novo.
const ANO27_LOCAL = 'nx-ano-2027b';
const ANO27_VISTO = 'ano27b';
/** chamado na tela Hoje; devolve true enquanto a tela está aberta, para segurar os outros avisos */
function anoNovoTalvez() {
  if (document.querySelector('.an-tela')) return true;
  if (!S.user || !S.me || S.staff || S.espiar || (typeof DEMO_ON !== 'undefined' && DEMO_ON)) return false;
  const agora = Date.now();
  if (agora < ANO27_INI || agora >= ANO27_FIM) return false;
  if ((S.me.vistos || {})[ANO27_VISTO] || store.get(ANO27_LOCAL)) return false;
  if (new Date(S.me.criado_em).getTime() >= ANO27_INI) return false;
  anoNovoMostrar(true);
  return true;
}
/** marcar = true quando é a abertura de verdade (não a prévia em #/anonovo): fechar a tela grava que a pessoa viu */
function anoNovoMostrar(marcar) {
  if (document.querySelector('.an-tela')) return;
  const nome = S.me ? S.me.apelido || firstName(S.me.nome) : '';
  const el = document.createElement('div');
  el.className = 'an-tela';
  // a marca rn-pop segura os outros avisos da Hoje enquanto esta tela está aberta
  el.innerHTML = `<i class="rn-pop" hidden></i><canvas class="an-ceu" aria-hidden="true"></canvas>
    <button type="button" class="an-x" data-an aria-label="Fechar">✕</button>
    <div class="an-c" role="dialog" aria-modal="true" aria-label="Feliz Ano Novo">
      <img class="an-simb" src="icons/simbolo.svg" alt="">
      <p class="an-ano" aria-hidden="true">2027</p>
      <h2>Feliz Ano Novo${nome ? `,<br>${esc(nome)}` : ''}</h2>
      <p class="an-tx">Que este seja o ano das maiores conquistas da sua vida até aqui.</p>
      <p class="an-lema">Treine para a vida.</p>
      <button type="button" class="an-ir" data-an>Começar 2027</button>
      <button type="button" class="an-vid">Baixar vídeo</button></div>`;
  document.body.appendChild(el);
  document.documentElement.classList.add('trava-scroll');
  const cv = el.querySelector('canvas'),
    cx = cv.getContext('2d'),
    cs = getComputedStyle(document.documentElement);
  // os fogos saem nas cores da paleta que a pessoa escolheu, com branco e dourado
  const cores = [
    cs.getPropertyValue('--p1').trim() || '#46d6ff',
    cs.getPropertyValue('--p3').trim() || '#2f6bff',
    '#ffffff',
    '#ffd27a',
  ];
  let W = 0,
    H = 0,
    raf = 0,
    antes = 0,
    espera = 0,
    foguetes = [],
    brasas = [];
  const medir = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = cv.clientWidth;
    H = cv.clientHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const estourar = (x, y, cor) => {
    const n = 64 + Math.floor(Math.random() * 30),
      forca = Math.min(Math.min(W, H), 620) * (0.0095 + Math.random() * 0.007);
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + Math.random() * 0.25,
        v = forca * (0.45 + Math.random() * 0.6);
      brasas.push({
        x,
        y,
        vx: Math.cos(ang) * v,
        vy: Math.sin(ang) * v,
        vida: 1,
        gasto: 0.011 + Math.random() * 0.009,
        r: 1.3 + Math.random() * 1.3,
        cor: Math.random() < 0.2 ? '#ffffff' : cor,
      });
    }
  };
  const subir = () =>
    foguetes.push({
      x: W * (0.12 + Math.random() * 0.76),
      y: H + 8,
      vy: -H * (0.013 + Math.random() * 0.004),
      alvo: H * (0.1 + Math.random() * 0.3),
      cor: cores[Math.floor(Math.random() * cores.length)],
    });
  const passo = (k) => {
    foguetes = foguetes.filter((f) => {
      f.y += f.vy * k;
      f.vy *= Math.pow(0.985, k);
      if (f.y > f.alvo && f.vy < -1.2) return true;
      estourar(f.x, f.y, f.cor);
      return false;
    });
    brasas = brasas.filter((b) => {
      b.x += b.vx * k;
      b.y += b.vy * k;
      b.vx *= Math.pow(0.972, k);
      b.vy = b.vy * Math.pow(0.972, k) + 0.045 * k;
      b.vida -= b.gasto * k;
      return b.vida > 0;
    });
  };
  const pintar = (rastro) => {
    // apaga aos poucos o quadro anterior: é o que desenha o rastro, e o fundo da tela continua aparecendo
    cx.globalCompositeOperation = 'destination-out';
    cx.globalAlpha = 1;
    cx.fillStyle = `rgba(0,0,0,${rastro})`;
    cx.fillRect(0, 0, W, H);
    cx.globalCompositeOperation = 'lighter';
    foguetes.forEach((f) => {
      cx.globalAlpha = 0.9;
      cx.fillStyle = f.cor;
      cx.fillRect(f.x - 1, f.y, 2, 9);
    });
    brasas.forEach((b) => {
      cx.globalAlpha = Math.max(0, Math.min(1, b.vida * 1.4));
      cx.fillStyle = b.cor;
      cx.beginPath();
      cx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      cx.fill();
    });
  };
  const quadro = (agora) => {
    const k = Math.min(2.5, (agora - (antes || agora)) / 16.67) || 1;
    antes = agora;
    espera -= k;
    if (espera <= 0 && foguetes.length < 5) {
      subir();
      if (Math.random() < 0.5) subir();
      espera = 20 + Math.random() * 28;
    }
    passo(k);
    pintar(0.2);
    raf = requestAnimationFrame(quadro);
  };
  medir();
  const parado = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (parado) {
    // quem pediu menos movimento no aparelho vê os fogos já abertos, parados
    [
      [0.24, 0.2],
      [0.72, 0.14],
      [0.5, 0.34],
    ].forEach(([x, y], i) => estourar(W * x, H * y, cores[i % cores.length]));
    for (let i = 0; i < 22; i++) passo(1);
    pintar(1);
  } else raf = requestAnimationFrame(quadro);
  const reMedir = () => {
    medir();
    if (parado) pintar(0);
  };
  const tecla = (e) => e.key === 'Escape' && fechar();
  // com o app em segundo plano os fogos param; quando volta, recomeçam sem o salto do tempo parado
  const visivel = () => {
    antes = 0;
  };
  function fechar() {
    if (marcar) {
      marcar = false;
      try {
        store.set(ANO27_LOCAL, 1);
        n27Marcar(ANO27_VISTO);
      } catch (e) {
        console.error(e);
      }
    }
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', reMedir);
    document.removeEventListener('keydown', tecla);
    document.removeEventListener('visibilitychange', visivel);
    document.documentElement.classList.remove('trava-scroll');
    el.classList.add('saindo');
    setTimeout(() => {
      el.remove();
      // os avisos que ficaram esperando (apresentação, loja) entram agora
      if (['', '#', '#/'].includes(location.hash) && S.me && !S.staff) {
        apresPopupTalvez();
        lojaPopupTalvez();
      }
    }, 320);
  }
  window.addEventListener('resize', reMedir);
  document.addEventListener('keydown', tecla);
  document.addEventListener('visibilitychange', visivel);
  el.addEventListener('click', (e) => e.target.closest('[data-an]') && fechar());
  // o vídeo é um extra: se algo nele falhar, a tela de Ano Novo continua igual
  try {
    an27VideoLigar(el.querySelector('.an-vid'), nome);
  } catch (e) {
    console.error(e);
    const bv = el.querySelector('.an-vid');
    if (bv) bv.hidden = true;
  }
}

/* ---------- vídeo do Feliz Ano Novo para o aluno baixar e postar ----------
   Formato de story (720 × 1280), 15 segundos, sem som. Onde o aparelho tem codificador de vídeo (a maioria dos celulares
   atuais) o vídeo sai com o nome do aluno; onde não tem, o aluno recebe o vídeo pronto, sem nome
   (app/img/ano-novo-2027.mp4). */
const AN27_VID = { W: 720, H: 1280, SEG: 15, PRONTO: 'img/ano-novo-2027.mp4', ARQ: 'feliz-ano-novo-nexos.mp4' };
const AN27_FRASE = 'Que este seja o ano das maiores conquistas da sua vida até aqui.';
/** sorteio com semente: a mesma semente desenha sempre os mesmos fogos (é assim que o vídeo pronto foi gerado) */
function an27Sorteio(s) {
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}
/** quebra um texto em linhas que cabem na largura dada */
function an27Linhas(cx, texto, larg) {
  const linhas = [];
  let atual = '';
  texto.split(' ').forEach((p) => {
    const t = atual ? atual + ' ' + p : p;
    if (atual && cx.measureText(t).width > larg) {
      linhas.push(atual);
      atual = p;
    } else atual = t;
  });
  if (atual) linhas.push(atual);
  return linhas;
}
/** monta a cena do vídeo em um canvas; devolve avancar(k), com k em quadros de 1/60 s */
function an27Cena(cv, o) {
  const { W, H } = AN27_VID;
  cv.width = W;
  cv.height = H;
  const cx = cv.getContext('2d');
  const ceu = document.createElement('canvas');
  ceu.width = W;
  ceu.height = H;
  const cc = ceu.getContext('2d');
  const rnd = an27Sorteio(o.semente || 2027);
  const cores = [o.p1, o.p3, '#ffffff', '#ffd27a'];
  let foguetes = [],
    brasas = [],
    espera = 0;
  const estourar = (x, y, cor) => {
    const n = 70 + Math.floor(rnd() * 34),
      forca = 620 * (0.0125 + rnd() * 0.009);
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + rnd() * 0.25,
        v = forca * (0.45 + rnd() * 0.6);
      brasas.push({
        x,
        y,
        vx: Math.cos(ang) * v,
        vy: Math.sin(ang) * v,
        vida: 1,
        gasto: 0.011 + rnd() * 0.009,
        r: 2.4 + rnd() * 2.4,
        cor: rnd() < 0.2 ? '#ffffff' : cor,
      });
    }
  };
  const subir = () =>
    foguetes.push({
      x: W * (0.12 + rnd() * 0.76),
      y: H + 8,
      vy: -H * (0.013 + rnd() * 0.004),
      alvo: H * (0.08 + rnd() * 0.26),
      cor: cores[Math.floor(rnd() * cores.length)],
    });
  const fundo = cx.createRadialGradient(W / 2, H * 1.08, 0, W / 2, H * 1.08, H * 0.75);
  fundo.addColorStop(0, o.fundo || '#12306f');
  fundo.addColorStop(1, '#030816');
  const texto = () => {
    cx.textAlign = 'center';
    cx.textBaseline = 'alphabetic';
    if (o.simb) {
      const lw = 190,
        lh = (lw * o.simb.naturalHeight) / (o.simb.naturalWidth || 1) || 100;
      cx.globalAlpha = 0.92;
      cx.drawImage(o.simb, (W - lw) / 2, 372 - lh, lw, lh);
      cx.globalAlpha = 1;
    }
    // o "2027" ocupa quase toda a largura, sem passar dela
    let t27 = 216;
    cx.font = `800 ${t27}px ${o.fH}`;
    while (cx.measureText('2027').width > W - 70 && t27 > 90) cx.font = `800 ${(t27 -= 4)}px ${o.fH}`;
    const g = cx.createLinearGradient(0, 570 - t27 * 0.78, 0, 570);
    g.addColorStop(0.3, '#ffffff');
    g.addColorStop(1, o.p1);
    cx.shadowColor = o.brilho || 'rgba(70,214,255,.45)';
    cx.shadowBlur = 70;
    cx.fillStyle = g;
    cx.fillText('2027', W / 2, 570);
    cx.shadowBlur = 0;
    cx.fillStyle = '#ffffff';
    cx.font = `800 58px ${o.fH}`;
    let y = 682;
    if (o.nome) {
      cx.fillText('Feliz Ano Novo,', W / 2, y);
      y += 74;
      let tam = 58;
      cx.font = `800 ${tam}px ${o.fH}`;
      while (cx.measureText(o.nome).width > W - 90 && tam > 30) cx.font = `800 ${(tam -= 2)}px ${o.fH}`;
      cx.fillText(o.nome, W / 2, y);
    } else cx.fillText('Feliz Ano Novo', W / 2, (y += 30));
    cx.font = `500 33px ${o.fB}`;
    cx.fillStyle = 'rgba(255,255,255,.84)';
    y += 76;
    an27Linhas(cx, AN27_FRASE, 560).forEach((l) => {
      cx.fillText(l, W / 2, y);
      y += 50;
    });
    cx.font = `700 31px ${o.fB}`;
    cx.fillStyle = o.p1;
    cx.fillText('Treine para a vida.', W / 2, y + 22);
    cx.font = `600 24px ${o.fB}`;
    cx.fillStyle = 'rgba(255,255,255,.55)';
    cx.fillText('Nexos Performance e Saúde', W / 2, H - 84);
  };
  return (k) => {
    espera -= k;
    if (espera <= 0 && foguetes.length < 5) {
      subir();
      if (rnd() < 0.5) subir();
      espera = 18 + rnd() * 26;
    }
    foguetes = foguetes.filter((f) => {
      f.y += f.vy * k;
      f.vy *= Math.pow(0.985, k);
      if (f.y > f.alvo && f.vy < -1.2) return true;
      estourar(f.x, f.y, f.cor);
      return false;
    });
    brasas = brasas.filter((b) => {
      b.x += b.vx * k;
      b.y += b.vy * k;
      b.vx *= Math.pow(0.972, k);
      b.vy = b.vy * Math.pow(0.972, k) + 0.08 * k;
      b.vida -= b.gasto * k;
      return b.vida > 0;
    });
    cc.globalCompositeOperation = 'destination-out';
    cc.globalAlpha = 1;
    cc.fillStyle = `rgba(0,0,0,${Math.min(1, 0.2 * k)})`;
    cc.fillRect(0, 0, W, H);
    cc.globalCompositeOperation = 'lighter';
    foguetes.forEach((f) => {
      cc.globalAlpha = 0.9;
      cc.fillStyle = f.cor;
      cc.fillRect(f.x - 2, f.y, 4, 18);
    });
    brasas.forEach((b) => {
      cc.globalAlpha = Math.max(0, Math.min(1, b.vida * 1.4));
      cc.fillStyle = b.cor;
      cc.beginPath();
      cc.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      cc.fill();
    });
    cx.globalCompositeOperation = 'source-over';
    cx.globalAlpha = 1;
    cx.fillStyle = '#030816';
    cx.fillRect(0, 0, W, H);
    cx.fillStyle = fundo;
    cx.fillRect(0, 0, W, H);
    cx.drawImage(ceu, 0, 0);
    texto();
  };
}
/** cores, fontes e símbolo que a cena usa, tirados da tela */
async function an27Opcoes(nome) {
  const cs = getComputedStyle(document.documentElement);
  const fH = cs.getPropertyValue('--f-h').trim() || 'system-ui, sans-serif',
    fB = cs.getPropertyValue('--f-b').trim() || 'system-ui, sans-serif';
  const simb = await new Promise((ok) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => ok(null);
    im.src = 'icons/simbolo.svg';
  });
  if (document.fonts && document.fonts.load)
    await Promise.all([
      document.fonts.load(`800 58px ${fH}`),
      document.fonts.load(`500 33px ${fB}`),
      document.fonts.load(`700 31px ${fB}`),
    ]).catch(() => {});
  return {
    nome,
    simb,
    fH,
    fB,
    p1: cs.getPropertyValue('--p1').trim() || '#46d6ff',
    p3: cs.getPropertyValue('--p3').trim() || '#2f6bff',
  };
}
/** carrega a biblioteca que monta o arquivo MP4 (app/lib/mp4-muxer.js, licença MIT), só na hora de usar */
let an27LibP = null;
function an27Lib() {
  if (window.Mp4Muxer) return Promise.resolve();
  if (!an27LibP)
    an27LibP = new Promise((ok, erro) => {
      const sc = document.createElement('script');
      sc.src = 'lib/mp4-muxer.js';
      sc.onload = () => (window.Mp4Muxer ? ok() : erro(new Error('biblioteca de vídeo não abriu')));
      sc.onerror = () => {
        an27LibP = null;
        erro(new Error('biblioteca de vídeo não carregou'));
      };
      document.head.appendChild(sc);
    });
  return an27LibP;
}
/** monta o vídeo com o nome do aluno, quadro a quadro, em MP4 comum (o que Instagram e WhatsApp aceitam).
    Não depende do relógio: são sempre 15 s exatos, e costuma ficar pronto em menos tempo que isso.
    Rejeita se o navegador não tiver o codificador; aí entra o vídeo pronto. */
async function an27Gravar(nome, aoAndar) {
  if (!window.VideoEncoder || !window.VideoFrame) throw new Error('sem codificador de vídeo');
  const { W, H, SEG } = AN27_VID,
    FPS = 30,
    total = SEG * FPS;
  const cfgs = ['avc1.42001f', 'avc1.42E01F', 'avc1.4d001f', 'avc1.640028'].map((codec) => ({
    codec,
    width: W,
    height: H,
    bitrate: 3500000,
    framerate: FPS,
  }));
  let cfg = null;
  for (const c of cfgs) {
    const r = await VideoEncoder.isConfigSupported(c).catch(() => null);
    if (r && r.supported) {
      cfg = c;
      break;
    }
  }
  if (!cfg) throw new Error('este aparelho não codifica H.264');
  await an27Lib();
  const cv = document.createElement('canvas');
  const avancar = an27Cena(cv, await an27Opcoes(nome));
  const alvo = new window.Mp4Muxer.ArrayBufferTarget();
  const mux = new window.Mp4Muxer.Muxer({
    target: alvo,
    video: { codec: 'avc', width: W, height: H, frameRate: FPS },
    fastStart: 'in-memory',
  });
  let falha = null;
  const enc = new VideoEncoder({
    output: (pedaco, meta) => mux.addVideoChunk(pedaco, meta),
    error: (e) => (falha = e),
  });
  enc.configure(cfg);
  const ini = Date.now();
  for (let i = 0; i < total; i++) {
    if (falha) throw falha;
    if (Date.now() - ini > 90000) throw new Error('vídeo demorou demais');
    avancar(60 / FPS);
    const q = new VideoFrame(cv, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
    enc.encode(q, { keyFrame: i % 60 === 0 });
    q.close();
    // dá fôlego ao codificador e à tela (o botão mostra o andamento)
    if (enc.encodeQueueSize > 6 || i % 10 === 0) {
      if (aoAndar) aoAndar(Math.round((i / total) * 100));
      await new Promise((r) => setTimeout(r, enc.encodeQueueSize > 6 ? 30 : 0));
    }
  }
  await enc.flush();
  if (falha) throw falha;
  enc.close();
  mux.finalize();
  const blob = new Blob([alvo.buffer], { type: 'video/mp4' });
  if (blob.size < 50000) throw new Error('vídeo vazio');
  return blob;
}
/** o vídeo pronto, sem nome, para o navegador que não grava MP4 */
async function an27Pronto() {
  const r = await fetch(AN27_VID.PRONTO);
  if (!r.ok) throw new Error('vídeo pronto não carregou');
  const b = await r.blob();
  return new Blob([b], { type: 'video/mp4' });
}
function an27VideoLigar(bt, nome) {
  if (!bt) return;
  let blob = null,
    ocupado = false;
  const entregar = async () => {
    const file = new File([blob], AN27_VID.ARQ, { type: 'video/mp4' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return; // a pessoa fechou a tela de compartilhar
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = AN27_VID.ARQ;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  bt.onclick = async () => {
    if (ocupado) return;
    // o segundo toque entrega: compartilhar precisa de um toque recente, e gerar o vídeo leva alguns segundos
    if (blob) return entregar().catch((e) => console.error(e));
    ocupado = true;
    bt.disabled = true;
    bt.textContent = 'Gerando vídeo…';
    try {
      try {
        blob = await an27Gravar(nome, (p) => (bt.textContent = `Gerando vídeo… ${p}%`));
      } catch (e) {
        console.warn('Ano Novo: vídeo com nome não saiu, usando o pronto.', e);
        blob = await an27Pronto();
      }
      bt.textContent = 'Salvar ou compartilhar vídeo';
      bt.classList.add('pronto');
    } catch (e) {
      console.error(e);
      bt.textContent = 'Baixar vídeo';
      toast('Não deu para gerar o vídeo agora. Tente de novo.', true);
    }
    bt.disabled = false;
    ocupado = false;
  };
}
