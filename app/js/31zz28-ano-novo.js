/* Nexos App · Feliz Ano Novo 2027: a partir da meia-noite de 1º/1/2027 (no relógio do aparelho), a primeira vez que o
   aluno abre o app mostra a tela de Feliz Ano Novo com fogos. Aparece uma vez por pessoa (fica marcado na conta, então
   não repete em outro aparelho) e vale até o fim de janeiro, para quem só abrir o app dias depois. Só para quem já era
   aluno antes da virada. Para conferir como ficou a qualquer momento: #/anonovo. */
const ANO27_INI = new Date(2027, 0, 1).getTime();
const ANO27_FIM = new Date(2027, 1, 1).getTime();
const ANO27_LOCAL = 'nx-ano-2027';
/** chamado na tela Hoje; devolve true enquanto a tela está aberta, para segurar os outros avisos */
function anoNovoTalvez() {
  if (document.querySelector('.an-tela')) return true;
  if (!S.user || !S.me || S.staff || S.espiar || (typeof DEMO_ON !== 'undefined' && DEMO_ON)) return false;
  const agora = Date.now();
  if (agora < ANO27_INI || agora >= ANO27_FIM) return false;
  if ((S.me.vistos || {}).ano27 || store.get(ANO27_LOCAL)) return false;
  if (new Date(S.me.criado_em).getTime() >= ANO27_INI) return false;
  store.set(ANO27_LOCAL, 1);
  n27Marcar('ano27');
  anoNovoMostrar();
  return true;
}
function anoNovoMostrar() {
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
      <p class="an-tx">Que 2027 seja o ano das maiores conquistas da sua vida até aqui.</p>
      <p class="an-lema">Treine para a vida.</p>
      <button type="button" class="an-ir" data-an>Começar 2027</button></div>`;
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
}
