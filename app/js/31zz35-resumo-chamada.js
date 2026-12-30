/* Nexos App · Resumo do mês dentro da videochamada.
   O treinador toca num botão da chamada e o resumo do mês do aluno entra como mais um quadro, igual a uma tela
   compartilhada: o aluno vê a folha em destaque, com as câmeras embaixo. O treinador arrasta para rolar e toca para
   apontar; o aluno acompanha. A folha é a mesma do PDF (com o texto que o treinador ainda está escrevendo), desenhada
   em imagem neste aparelho e enviada como vídeo, então funciona também no celular e o aluno não precisa de nada novo. */
'use strict';

const VSR_W = 720,
  VSR_H = 1280,
  VSR_LARG = 430,
  VSR_VAO = 14;
const VSR = { on: false, ocupado: false };

/* resumochamada:puro:inicio */
// até onde a folha rola: a soma das partes (já na largura do quadro) menos a altura do quadro
function vsrLimite(alturas, vao, altQuadro) {
  const total = alturas.reduce((s, h) => s + h, 0) + Math.max(0, alturas.length - 1) * vao;
  return Math.max(0, Math.round(total - altQuadro));
}
// ponto tocado no quadro (que aparece inteiro, com tarja nas sobras) convertido para o desenho de 720 x 1280
function vsrPonto(r, x, y, W, H) {
  const k = Math.min(r.width / W, r.height / H) || 1;
  const ox = r.left + (r.width - W * k) / 2,
    oy = r.top + (r.height - H * k) / 2;
  return { x: (x - ox) / k, y: (y - oy) / k, k };
}
/* resumochamada:puro:fim */

function vsResumoBotaoHTML(staff, equipe, outro) {
  if (!staff || equipe || !outro || !outro.user_id) return '';
  if (!HTMLCanvasElement.prototype.captureStream) return '';
  return `<button type="button" class="vs-bt" id="vs-b-res" aria-label="Mostrar o resumo do mês">${I.ficha}</button>`;
}

// desenha a folha do resumo do aluno em imagens (uma por parte, como no PDF)
async function vsrFolhas(outro) {
  const { data: m } = await sb
    .from('nx_membros')
    .select('*')
    .eq('org_id', S.org.id)
    .eq('user_id', outro.user_id)
    .maybeSingle();
  if (!m) throw new Error('Não encontrei o cadastro do aluno.');
  if (!window.html2pdf)
    await new Promise((ok, erro) => {
      const sc = document.createElement('script');
      sc.src = new URL('vendor/html2pdf.bundle.min.js', document.baseURI).href;
      sc.onload = ok;
      sc.onerror = erro;
      document.head.appendChild(sc);
    });
  const oc = document.createElement('div');
  oc.style.cssText = `position:fixed;left:0;top:0;width:${VSR_LARG}px;height:1px;overflow:hidden;z-index:-1;pointer-events:none`;
  oc.innerHTML = '<div></div>';
  document.body.appendChild(oc);
  const caixa = document.createElement('div');
  caixa.style.cssText = `position:fixed;left:0;top:0;width:${VSR_LARG}px;z-index:-1;pointer-events:none;opacity:1`;
  try {
    await relatorioMes(m.user_id, oc.firstChild, true, m);
    const folha = oc.querySelector('.rm-folha');
    if (!folha) throw new Error('O resumo deste mês ainda não tem o que mostrar.');
    // a parte de corrida entra depois: espera o conteúdo parar de crescer (no máximo 10 segundos)
    const rc = oc.querySelector('#rc-box');
    if (rc) {
      let ult = -1,
        igual = 0;
      for (let i = 0; i < 25 && igual < 2; i++) {
        await new Promise((r) => setTimeout(r, 400));
        const n = rc.innerHTML.length;
        igual = n && n === ult ? igual + 1 : 0;
        ult = n;
      }
    }
    // o desenhista não lê SVG em <img> nem foto de outro servidor: troca por imagem embutida (igual ao PDF)
    for (const im of folha.querySelectorAll('img')) {
      try {
        if (!/svg/i.test(im.src)) {
          if (/^https?:/i.test(im.src) && !im.src.startsWith(location.origin)) {
            const bl = await (await fetch(im.src)).blob();
            const du = await new Promise((ok, erro) => {
              const fr = new FileReader();
              fr.onload = () => ok(fr.result);
              fr.onerror = erro;
              fr.readAsDataURL(bl);
            });
            await new Promise((ok) => {
              im.onload = im.onerror = ok;
              im.src = du;
            });
          }
          continue;
        }
        const w = im.clientWidth || 80,
          h = im.clientHeight || 34,
          cv = document.createElement('canvas');
        cv.width = w * 3;
        cv.height = h * 3;
        await new Promise((ok) => {
          const t = new Image();
          t.onload = () => {
            cv.getContext('2d').drawImage(t, 0, 0, cv.width, cv.height);
            ok();
          };
          t.onerror = ok;
          t.src = im.src;
        });
        im.style.width = w + 'px';
        im.style.height = h + 'px';
        im.src = cv.toDataURL('image/png');
      } catch {}
    }
    const copia = folha.cloneNode(true);
    copia.removeAttribute('id');
    copia.classList.add('rm-pdf');
    const partes = [copia];
    const rcC = copia.querySelector('.rc');
    if (rcC) {
      const grupos = [];
      [...rcC.children].forEach((n) => {
        if (n.classList.contains('rc-abre') || !grupos.length) grupos.push([]);
        grupos[grupos.length - 1].push(n);
      });
      const pe = copia.querySelector('.rm-pe');
      grupos.forEach((g, k) => {
        const f2 = copia.cloneNode(false),
          dentro = document.createElement('div');
        dentro.className = 'rc';
        g.forEach((n) => {
          n.classList.remove('rc-quebra');
          dentro.appendChild(n);
        });
        f2.appendChild(dentro);
        if (k === grupos.length - 1 && pe) f2.appendChild(pe);
        partes.push(f2);
      });
      rcC.remove();
    }
    partes.forEach((x) => caixa.appendChild(x));
    document.body.appendChild(caixa);
    const telas = [];
    for (const parte of partes) {
      if (!parte.offsetHeight) continue;
      // já sai na largura do quadro; parte muito comprida desce a escala para caber no limite do aparelho
      const escala = Math.min(VSR_W / VSR_LARG, Math.sqrt(13e6 / (VSR_LARG * Math.max(parte.offsetHeight, 400))));
      const tela = await window
        .html2pdf()
        .set({
          margin: 0,
          html2canvas: {
            scale: escala,
            useCORS: true,
            backgroundColor: '#ffffff',
            width: VSR_LARG,
            windowWidth: VSR_LARG,
            scrollX: 0,
            scrollY: 0,
          },
          pagebreak: { mode: 'legacy' },
          jsPDF: { unit: 'mm', format: [VSR_LARG * (25.4 / 96), 297], orientation: 'portrait' },
        })
        .from(parte)
        .toCanvas()
        .get('canvas');
      if (tela && tela.width && tela.height) telas.push(tela);
    }
    if (!telas.length) throw new Error('Não consegui desenhar o resumo.');
    return telas;
  } finally {
    oc.remove();
    caixa.remove();
  }
}

function vsrPintar() {
  const g = VSR.g;
  if (!g) return;
  g.fillStyle = '#dfe6f1';
  g.fillRect(0, 0, VSR_W, VSR_H);
  let y = -VSR.y;
  VSR.partes.forEach((c, i) => {
    const h = VSR.alt[i];
    if (y + h > 0 && y < VSR_H) g.drawImage(c, 0, Math.round(y), VSR_W, h);
    y += h + VSR_VAO;
  });
  // barrinha de posição
  if (VSR.max > 0) {
    const tot = VSR.max + VSR_H,
      hb = Math.max(60, (VSR_H / tot) * (VSR_H - 24));
    g.fillStyle = 'rgba(10,22,54,.28)';
    g.fillRect(VSR_W - 9, 12 + (VSR.y / VSR.max) * (VSR_H - 24 - hb), 5, hb);
  }
  // ponteiro: onde o treinador tocou, por dois segundos
  const p = VSR.ponto;
  if (p && Date.now() - p.t < 2000) {
    const a = 1 - (Date.now() - p.t) / 2000;
    g.beginPath();
    g.arc(p.x, p.y - (VSR.y - p.y0), 34, 0, 7);
    g.fillStyle = `rgba(47,107,255,${0.28 * a + 0.12})`;
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = `rgba(47,107,255,${0.7 * a + 0.2})`;
    g.stroke();
  }
  // um ponto que alterna garante quadro novo no vídeo mesmo com a folha parada
  VSR.pisca = !VSR.pisca;
  g.fillStyle = VSR.pisca ? '#dfe6f1' : '#dee5f0';
  g.fillRect(0, 0, 2, 2);
}
function vsrRolar(dy) {
  if (!VSR.on) return;
  VSR.y = Math.max(0, Math.min(VSR.max, VSR.y + dy));
  if (!VSR.raf)
    VSR.raf = requestAnimationFrame(() => {
      VSR.raf = 0;
      vsrPintar();
    });
}

function vsResumoParar(semChamada) {
  if (!VSR.on && !VSR.ocupado) return;
  const v = { ...VSR };
  VSR.on = false;
  VSR.ocupado = false;
  clearInterval(v.timer);
  if (v.raf) cancelAnimationFrame(v.raf);
  try {
    if (v.fluxo) v.fluxo.getTracks().forEach((t) => t.stop());
  } catch {}
  try {
    if (!semChamada && v.call) v.call.stopScreenShare();
  } catch {}
  if (v.tecla) window.removeEventListener('keydown', v.tecla);
  if (v.cv) v.cv.remove();
  if (v.box) {
    v.box.querySelectorAll('.vs-res-dica,.vs-res-msg').forEach((x) => x.remove());
    const b = v.box.querySelector('#vs-b-res');
    if (b) b.classList.remove('on');
    const pl = v.box.querySelector('#vs-palco');
    if (pl) delete pl.dataset.res;
  }
  VSR.g = VSR.cv = VSR.fluxo = VSR.partes = VSR.call = VSR.box = null;
}

async function vsResumoComecar(box, call, outro) {
  if (VSR.on || VSR.ocupado) return;
  VSR.ocupado = true;
  VSR.box = box;
  VSR.call = call;
  const bt = box.querySelector('#vs-b-res');
  if (bt) bt.disabled = true;
  const msg = document.createElement('div');
  msg.className = 'vs-res-msg';
  msg.textContent = `Preparando o resumo de ${firstName(outro.nome)}…`;
  box.appendChild(msg);
  try {
    const partes = await vsrFolhas(outro);
    // a chamada pode ter acabado enquanto a folha era desenhada
    if (!VSR.ocupado || !box.isConnected) return;
    const cv = document.createElement('canvas');
    cv.width = VSR_W;
    cv.height = VSR_H;
    // fica na página, quase invisível: alguns celulares só enviam o desenho de um quadro que está na tela
    cv.style.cssText = 'position:absolute;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none';
    box.appendChild(cv);
    VSR.cv = cv;
    VSR.g = cv.getContext('2d');
    VSR.partes = partes;
    VSR.alt = partes.map((c) => Math.round(c.height * (VSR_W / c.width)));
    VSR.max = vsrLimite(VSR.alt, VSR_VAO, VSR_H);
    VSR.y = 0;
    VSR.ponto = null;
    vsrPintar();
    VSR.fluxo = cv.captureStream(12);
    try {
      const loc = call.participants().local;
      if (loc && loc.tracks && loc.tracks.screenVideo && loc.tracks.screenVideo.state === 'playable')
        call.stopScreenShare();
    } catch {}
    VSR.on = true;
    VSR.ocupado = false;
    VSR.desde = Date.now();
    call.startScreenShare({ mediaStream: VSR.fluxo });
    VSR.timer = setInterval(vsrPintar, 250);
    VSR.tecla = (e) => {
      const d = { ArrowDown: 90, ArrowUp: -90, PageDown: 900, PageUp: -900, ' ': 900 }[e.key];
      if (d && !/INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) {
        e.preventDefault();
        vsrRolar(d);
      }
    };
    window.addEventListener('keydown', VSR.tecla);
    if (bt) bt.classList.add('on');
    const pl = box.querySelector('#vs-palco');
    // atributo, e não classe: a sala reescreve as classes do palco a cada atualização
    if (pl) pl.dataset.res = '1';
    const dica = document.createElement('div');
    dica.className = 'vs-res-dica';
    let sozinho = true;
    try {
      sozinho = Object.keys(call.participants() || {}).length < 2;
    } catch {}
    dica.textContent = sozinho
      ? `${firstName(outro.nome)} vai ver o resumo assim que entrar. Arraste para rolar e toque para apontar.`
      : `${firstName(outro.nome)} está vendo o resumo. Arraste para rolar e toque para apontar.`;
    box.appendChild(dica);
    setTimeout(() => dica.remove(), 7000);
  } catch (e) {
    vsResumoParar();
    toast((e && e.message) || 'Não foi possível abrir o resumo agora.', true);
  } finally {
    msg.remove();
    if (bt) bt.disabled = false;
  }
}

// chamado pela sala de vídeo depois de montar a barra de botões
function vsResumoLigar({ box, call, palco, outro }) {
  const bt = box.querySelector('#vs-b-res');
  if (!bt) return;
  bt.onclick = () => (VSR.on ? vsResumoParar() : vsResumoComecar(box, call, outro));
  // parou por fora (botão de tela, queda da chamada): limpa o que ficou
  try {
    call.on('local-screen-share-stopped', () => VSR.on && Date.now() - (VSR.desde || 0) > 1500 && vsResumoParar(true));
  } catch {}
  // arrastar no quadro do resumo rola a folha; toque parado aponta
  let pega = null;
  const noQuadro = (e) => VSR.on && e.target && e.target.closest && e.target.closest('.vt-tela');
  palco.addEventListener('pointerdown', (e) => {
    const q = noQuadro(e);
    if (!q) return;
    pega = { id: e.pointerId, y: e.clientY, x: e.clientX, andou: 0, q };
    try {
      q.setPointerCapture(e.pointerId);
    } catch {}
    e.preventDefault();
  });
  palco.addEventListener('pointermove', (e) => {
    if (!pega || e.pointerId !== pega.id || !VSR.on) return;
    const k = vsrPonto(pega.q.getBoundingClientRect(), 0, 0, VSR_W, VSR_H).k;
    const dy = pega.y - e.clientY;
    pega.andou += Math.abs(dy) + Math.abs(e.clientX - pega.x);
    pega.y = e.clientY;
    pega.x = e.clientX;
    vsrRolar(dy / k);
  });
  const solta = (e) => {
    if (!pega || e.pointerId !== pega.id) return;
    if (VSR.on && pega.andou < 8) {
      const p = vsrPonto(pega.q.getBoundingClientRect(), e.clientX, e.clientY, VSR_W, VSR_H);
      if (p.x >= 0 && p.x <= VSR_W && p.y >= 0 && p.y <= VSR_H) {
        VSR.ponto = { x: p.x, y: p.y, y0: VSR.y, t: Date.now() };
        vsrPintar();
      }
    }
    pega = null;
  };
  palco.addEventListener('pointerup', solta);
  palco.addEventListener('pointercancel', solta);
  palco.addEventListener(
    'wheel',
    (e) => {
      if (!noQuadro(e)) return;
      e.preventDefault();
      vsrRolar(e.deltaY * 1.6);
    },
    { passive: false },
  );
}
