/* Nexos App · Envio rápido de vídeos de exercício (só a equipe, em Mais)
   Escolhe vários vídeos de uma vez; em cada um, o nome e o grupo muscular (toques nos chips). Ao enviar, um por um:
   o vídeo fica leve (MP4 720p, sem som) quando precisa, sobe para a biblioteca e já entra no exercício. Se o nome bate
   com um exercício que já existe, o vídeo vai para ele (sem criar repetido); se não, cria o exercício novo. */

const VE_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="14" height="14" rx="2"/><path d="m16 10 6-3v10l-6-3"/><path d="M9 9v6M6 12h6"/></svg>';
// nome do arquivo vira sugestão de nome; os nomes automáticos da câmera ficam em branco
function veNomeDoArquivo(n) {
  const b = String(n || '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_\-.]+/g, ' ')
    .trim();
  if (!b || /^(img|vid|pxl|mov|dsc|video|whatsapp|screenrecorder|gravacao)\b/i.test(b) || /^[\d\s]+$/.test(b))
    return '';
  return b.charAt(0).toUpperCase() + b.slice(1);
}
const veNorm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const VE_CATS_GRUPO = {
  Mobilidade: 'Mobilidade',
  Alongamento: 'Alongamento',
  'Corrida/Educativo': 'Educativo de corrida',
  Pliometria: 'Pliometria',
  Cardio: 'Cardio',
  Funcional: 'Funcional',
};

// troca o grupo; o tipo que veio sozinho do grupo anterior acompanha a troca
function veGrupo(it, g) {
  it.grupo = g;
  if (!it.cat || it.catAuto) {
    it.cat = VE_CATS_GRUPO[g] || '';
    it.catAuto = !!it.cat;
  }
}
async function viewVideosEnvio() {
  loading();
  let exs = [];
  try {
    exs = await carregarExercicios(true);
  } catch {}
  const porNome = new Map(exs.map((e) => [veNorm(e.nome), e]));
  const grupos = ordenaPt([...GRUPOS_MUSC, ...exs.map((e) => e.grupo)]);
  const itens = []; // { id, file, nome, grupo, cat, estado, msg, url }
  let enviando = false;
  $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a><p class="eyebrow">Biblioteca de exercícios</p><h1 class="h1">Enviar vídeos</h1>
    <p class="muted" style="margin-top:6px">Escolha vários vídeos de uma vez, dê o nome e toque no grupo muscular de cada um. Ao enviar, eles entram direto na biblioteca. Se o nome já existir, o vídeo vai para aquele exercício.</p>
    <input type="file" id="ve-arq" accept="video/*" multiple hidden>
    <button class="btn block" id="ve-escolher" style="margin-top:14px">${VE_IC} Escolher vídeos</button>
    <div id="ve-todos" hidden></div>
    <div id="ve-lista" class="stack" style="margin-top:14px"></div>
    <div id="ve-rodape"></div>
    <datalist id="ve-nomes">${exs.map((e) => `<option value="${esc(e.nome)}">`).join('')}</datalist>`;
  const lista = document.getElementById('ve-lista'),
    arq = document.getElementById('ve-arq');
  document.getElementById('ve-escolher').onclick = () => !enviando && arq.click();
  arq.onchange = () => {
    [...(arq.files || [])].forEach((f) =>
      itens.push({
        id: Math.random().toString(36).slice(2),
        file: f,
        nome: veNomeDoArquivo(f.name),
        grupo: '',
        cat: '',
        estado: 'novo',
      }),
    );
    arq.value = '';
    desenhar();
  };
  const chips = (sel, ops, attr) =>
    // o escolhido vai para o começo da fila, para aparecer sem rolar
    `<div class="ve-chips">${[...ops.filter((g) => g === sel), ...ops.filter((g) => g !== sel)].map((g) => `<button type="button" class="ve-chip${g === sel ? ' on' : ''}" data-${attr}="${esc(g)}">${esc(g)}</button>`).join('')}</div>`;
  const destino = (it) => {
    const e = it.nome.trim().length > 1 ? porNome.get(veNorm(it.nome)) : null;
    return e || null;
  };
  const cartao = (it, i) => {
    const e = destino(it);
    const est =
      it.estado === 'ok'
        ? `<span class="tag ok">Enviado</span>`
        : it.estado === 'erro'
          ? `<span class="tag err">Não enviou</span>`
          : it.estado === 'indo'
            ? `<span class="tag acc">${esc(it.msg || 'Enviando…')}</span>`
            : e
              ? `<span class="tag">Vai para “${esc(e.nome)}”</span>`
              : it.nome.trim().length > 1
                ? `<span class="tag acc">Exercício novo</span>`
                : '';
    const trava = it.estado === 'ok' || it.estado === 'indo' || enviando;
    return `<div class="card ve-item${it.estado === 'ok' ? ' feito' : ''}" data-id="${it.id}">
      <div class="ve-topo"><button type="button" class="ve-prevb" data-ver="1" aria-label="Ver e cortar o vídeo" ${trava ? 'disabled' : ''}><video class="ve-prev" muted playsinline preload="metadata" src="${it.prev || (it.prev = URL.createObjectURL(it.file))}#t=${((it.corte ? it.corte.ini : 0) + 0.5).toFixed(1)}"></video><span class="ve-play">${I.play}</span>${trava ? '' : '<span class="ve-prevt">Ver e cortar</span>'}</button>
        <div class="ve-info"><span class="tiny dim">${i + 1} · ${(it.file.size / 1048576).toFixed(1).replace('.', ',')} MB</span>
          <input class="input ve-nome" list="ve-nomes" placeholder="Nome do exercício" value="${esc(it.nome)}" ${trava ? 'disabled' : ''}>
          <div class="ve-est">${est}${it.corte ? `<span class="tag">Cortado de ${mmssC(it.corte.ini)} a ${mmssC(it.corte.fim)}</span>` : ''}</div></div>
        ${trava ? '' : `<button type="button" class="ve-x" data-tirar="1" aria-label="Tirar">${I.x || '×'}</button>`}</div>
      ${
        it.estado === 'ok'
          ? ''
          : `<p class="ve-lbl">Grupo muscular${it.grupo || e ? '' : ' <span class="ve-falta">escolha um</span>'}</p>${chips(it.grupo || (e && e.grupo) || '', grupos, 'g')}
             <p class="ve-lbl">Tipo <span class="tiny dim">(opcional)</span></p>${chips(it.cat || (e && e.categoria) || '', CATS_EX, 'c')}`
      }
      ${it.estado === 'erro' ? `<p class="small" style="color:var(--err,#dc2626);margin-top:8px">${esc(it.msg || '')}</p>` : ''}
    </div>`;
  };
  const desenhar = () => {
    const pend = itens.filter((x) => x.estado !== 'ok');
    lista.innerHTML = itens.map(cartao).join('');
    const tds = document.getElementById('ve-todos');
    tds.hidden = pend.length < 2 || enviando;
    if (!tds.hidden)
      tds.innerHTML = `<div class="card" style="margin-top:14px"><b>Mesmo grupo para todos</b><p class="tiny dim" style="margin-top:2px">Marca em todos os vídeos de exercício novo que ainda não têm grupo.</p>${chips('', grupos, 'todos')}</div>`;
    rodape();
  };
  const rodape = () => {
    const pend = itens.filter((x) => x.estado !== 'ok');
    const prontos = pend.filter((x) => x.nome.trim().length > 1 && (x.grupo || destino(x)));
    const feitos = itens.filter((x) => x.estado === 'ok').length;
    document.getElementById('ve-rodape').innerHTML = itens.length
      ? `<div class="ve-barra">${
          enviando
            ? `<p class="small"><b>Enviando ${feitos + 1} de ${itens.length}.</b> Deixe esta tela aberta até terminar.</p>`
            : pend.length
              ? `<button class="btn block" id="ve-enviar" ${prontos.length ? '' : 'disabled'}>Enviar ${prontos.length} vídeo${prontos.length === 1 ? '' : 's'}</button>${
                  prontos.length < pend.length
                    ? `<p class="tiny dim" style="margin-top:6px;text-align:center">${pend.length - prontos.length} ainda sem nome ou sem grupo</p>`
                    : ''
                }`
              : `<p class="small" style="text-align:center"><b>Pronto.</b> ${feitos} vídeo${feitos === 1 ? '' : 's'} na biblioteca.</p><a class="btn ghost block" href="#/biblioteca" style="margin-top:8px">Abrir a biblioteca</a>`
        }</div>`
      : '';
    const bt = document.getElementById('ve-enviar');
    if (bt) bt.onclick = enviarTodos;
  };
  // nome: atualiza sem redesenhar (para não perder o foco do teclado), só a etiqueta e o botão
  lista.addEventListener('input', (e) => {
    const inp = e.target.closest('.ve-nome');
    if (!inp) return;
    const it = itens.find((x) => x.id === inp.closest('.ve-item').dataset.id);
    it.nome = inp.value;
    clearTimeout(it.tm);
    it.tm = setTimeout(() => {
      const card = inp.closest('.ve-item');
      if (!card) return;
      const tmp = document.createElement('div');
      tmp.innerHTML = cartao(it, itens.indexOf(it));
      card.querySelector('.ve-est').innerHTML = tmp.querySelector('.ve-est').innerHTML;
      // sem grupo escolhido, os chips mostram o grupo do exercício que já existe
      const e = destino(it);
      if (!it.grupo)
        card.querySelectorAll('[data-g]').forEach((b) => b.classList.toggle('on', !!e && b.dataset.g === e.grupo));
      rodape();
    }, 250);
  });
  lista.addEventListener('click', (e) => {
    if (enviando) return;
    const card = e.target.closest('.ve-item');
    if (!card) return;
    const it = itens.find((x) => x.id === card.dataset.id);
    if (e.target.closest('[data-tirar]')) {
      URL.revokeObjectURL(it.prev);
      itens.splice(itens.indexOf(it), 1);
      return desenhar();
    }
    if (e.target.closest('[data-ver]')) {
      return veCorteSheet(it, () => {
        const y = window.scrollY;
        desenhar();
        window.scrollTo(0, y);
      });
    }
    const g = e.target.closest('[data-g]'),
      c = e.target.closest('[data-c]');
    if (g) veGrupo(it, g.dataset.g);
    if (c) {
      it.cat = it.cat === c.dataset.c ? '' : c.dataset.c;
      it.catAuto = false;
    }
    if (g || c) {
      const y = window.scrollY;
      desenhar();
      window.scrollTo(0, y);
    }
  });
  document.getElementById('ve-todos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-todos]');
    if (!b) return;
    itens.forEach((x) => {
      if (x.estado !== 'ok' && !x.grupo && !destino(x)) {
        veGrupo(x, b.dataset.todos);
      }
    });
    desenhar();
  });
  const enviarTodos = async () => {
    const fila = itens.filter((x) => x.estado !== 'ok' && x.nome.trim().length > 1 && (x.grupo || destino(x)));
    if (!fila.length) return;
    enviando = true;
    let trava = null;
    try {
      if (navigator.wakeLock) trava = await navigator.wakeLock.request('screen');
    } catch {}
    const sair = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', sair);
    desenhar();
    for (const it of fila) {
      it.estado = 'indo';
      it.msg = 'Preparando…';
      desenhar();
      const passo = (m) => {
        it.msg = m;
        const t = lista.querySelector(`[data-id="${it.id}"] .ve-est`);
        if (t) t.innerHTML = `<span class="tag acc">${esc(m)}</span>`;
      };
      try {
        await veEnviarUm(it, destino(it), passo);
        it.estado = 'ok';
        S.cache.ex = null;
      } catch (err) {
        console.error(err);
        if (typeof reportarErro === 'function') reportarErro(err, 'envio de vídeo de exercício');
        it.estado = 'erro';
        it.msg = err && err.aviso ? err.aviso : 'Confira a internet e toque em Enviar de novo.';
      }
      desenhar();
    }
    enviando = false;
    window.removeEventListener('beforeunload', sair);
    try {
      if (trava) await trava.release();
    } catch {}
    // as capas das listas saem dos vídeos novos, em segundo plano
    if (typeof exvGerarCapas === 'function') exvGerarCapas({ limite: 40 }).catch(() => {});
    const ok = fila.filter((x) => x.estado === 'ok').length;
    toast(
      ok === fila.length ? 'Vídeos enviados para a biblioteca.' : `${ok} de ${fila.length} enviados.`,
      ok < fila.length,
    );
    // atualiza a lista de nomes (os novos passam a existir)
    try {
      (await carregarExercicios(true)).forEach((e) => porNome.set(veNorm(e.nome), e));
    } catch {}
    desenhar();
  };
  desenhar();
}

/** prepara e envia um vídeo e grava no exercício (o que já existe ou um novo) */
async function veEnviarUm(it, existente, passo) {
  let arq = it.file;
  const ehMp4 = /mp4/i.test(arq.type || '') || /\.mp4$/i.test(arq.name || '');
  // com corte, só o trecho escolhido vai (já em 720p leve); sem corte, todo vídeo pesado vira 720p leve
  // antes de subir (o do celular vem com 15 a 20 Mbps) e só vai como está o MP4 que já é leve (até 2 Mbps)
  const dur = await duracaoVideo(arq);
  const c = it.corte;
  const ini = c ? c.ini : 0;
  const fim = c ? c.fim : dur;
  const pesado = !!c || !ehMp4 || !(dur > 0) || (arq.size * 8) / dur > 2000000;
  if (pesado && fim > ini && fim - ini <= 300) {
    try {
      const leve = await cortarVideo(arq, ini, fim, (p) =>
        passo(`${c ? 'Cortando' : 'Deixando leve'}… ${Math.round(p * 100)}%`),
      );
      if (leve && leve.size > 50000 && (c || leve.size < arq.size)) arq = leve;
      else if (c) throw new Error('corte');
    } catch (e) {
      console.error(e);
      if (c) {
        const er = new Error('corte');
        er.aviso = 'Não deu para cortar este vídeo neste celular. Toque nele, escolha Vídeo inteiro e envie de novo.';
        throw er;
      }
    }
  }
  if (arq.size > 50 * 1048576) {
    const e = new Error('grande');
    e.aviso =
      'O vídeo passa de 50 MB mesmo depois de ficar leve. Corte o vídeo no celular (deixe só o trecho do exercício) e escolha de novo.';
    throw e;
  }
  const url = await enviarMidiaEx(arq, (p) => passo(`Enviando… ${Math.round(p * 100)}%`));
  passo('Salvando…');
  const d = { video_url: url, com_audio: false, capa_url: null };
  let r;
  if (existente) {
    // o vídeo novo substitui a foto da biblioteca externa (as próprias ficam guardadas no storage)
    const daBib = (existente.imagens || []).filter((p) => !/nx-exvideos/.test(p));
    if (it.grupo) d.grupo = it.grupo;
    if (it.cat) d.categoria = it.cat;
    r = await sb
      .from('nx_exercicios')
      .update({ ...d, imagens: daBib })
      .eq('id', existente.id)
      .select('id')
      .single();
  } else {
    r = await sb
      .from('nx_exercicios')
      .insert({
        ...d,
        nome: it.nome.trim(),
        grupo: it.grupo,
        categoria: it.cat || null,
        imagens: [],
        instrucoes: [],
        org_id: S.org.id,
        criado_por: S.user.id,
      })
      .select('id')
      .single();
  }
  if (r.error) throw r.error;
}

/** tela grande do vídeo: assiste rodando e escolhe onde começa e onde termina */
function veCorteSheet(it, aoSalvar) {
  const url = it.prev || (it.prev = URL.createObjectURL(it.file));
  const st = { ini: it.corte ? it.corte.ini : 0, fim: it.corte ? it.corte.fim : 0, dur: 0 };
  openSheet(
    `<h2 class="h2" style="margin-right:44px">${esc(it.nome.trim() || 'Vídeo')}</h2>
    <p class="tiny dim" style="margin-top:2px">Toque no vídeo para pausar. Arraste as pontas da faixa para escolher o trecho.</p>
    <div class="vc-v"><video src="${esc(url)}" muted playsinline autoplay preload="auto"></video><span class="vc-pausa" hidden>${I.play}</span></div>
    <div class="vc-trilho"><div class="vc-tiras"></div><i class="vc-fora vc-fl"></i><i class="vc-fora vc-fr"></i><i class="vc-sel"></i><i class="vc-cab"></i>
      <input type="range" class="vc-r" data-r="ini" min="0" step="0.05" value="0" aria-label="Começo do trecho">
      <input type="range" class="vc-r" data-r="fim" min="0" step="0.05" value="0" aria-label="Fim do trecho"></div>
    <div class="vc-tempos"><span>Começa <b data-t="ini">0:00</b></span><span>Trecho <b data-t="dur">0 s</b></span><span>Termina <b data-t="fim">0:00</b></span></div>
    <div class="vc-marca"><button type="button" class="btn ghost sm" data-m="ini">Começar aqui</button><button type="button" class="btn ghost sm" data-m="fim">Terminar aqui</button></div>
    <p class="tiny dim" style="margin-top:8px">Pause no ponto certo e toque em Começar aqui ou Terminar aqui para acertar no detalhe.</p>
    <button type="button" class="btn block" data-ok style="margin-top:14px">Usar este trecho</button>
    <button type="button" class="btn ghost block" data-todo style="margin-top:8px">Vídeo inteiro</button>`,
    (b) => {
      const v = b.querySelector('video'),
        q = (k) => b.querySelector(k),
        ri = q('[data-r="ini"]'),
        rf = q('[data-r="fim"]');
      const pct = (t) => (st.dur ? (t / st.dur) * 100 : 0) + '%';
      const desenha = () => {
        ri.value = st.ini;
        rf.value = st.fim;
        q('.vc-fl').style.width = pct(st.ini);
        q('.vc-fr').style.left = pct(st.fim);
        q('.vc-sel').style.left = pct(st.ini);
        q('.vc-sel').style.width = pct(st.fim - st.ini);
        q('[data-t="ini"]').textContent = mmssC(st.ini);
        q('[data-t="fim"]').textContent = mmssC(st.fim);
        q('[data-t="dur"]').textContent = String(Math.round((st.fim - st.ini) * 10) / 10).replace('.', ',') + ' s';
      };
      let mexendo = false;
      // roda em loop só dentro do trecho e mostra onde está na faixa
      const roda = () => {
        if (!v.isConnected) return;
        if (st.dur && !mexendo) {
          if (v.currentTime >= st.fim - 0.04 || v.currentTime < st.ini - 0.25) {
            v.currentTime = st.ini;
            if (!v.paused) v.play().catch(() => {});
          }
          q('.vc-cab').style.left = pct(v.currentTime);
        }
        requestAnimationFrame(roda);
      };
      v.onloadedmetadata = () => {
        st.dur = isFinite(v.duration) ? v.duration : 0;
        if (!st.dur) return;
        ri.max = rf.max = st.dur;
        if (!(st.fim > st.ini) || st.fim > st.dur) {
          st.ini = 0;
          st.fim = st.dur;
        }
        v.currentTime = st.ini;
        desenha();
        v.play().catch(() => {});
        roda();
        veTiras(url, st.dur, q('.vc-tiras'));
      };
      v.onplay = v.onpause = () => {
        const ic = q('.vc-pausa');
        if (ic) ic.hidden = !v.paused;
      };
      v.onclick = () => (v.paused ? v.play().catch(() => {}) : v.pause());
      const solta = () => {
        mexendo = false;
        v.currentTime = st.ini;
      };
      ri.oninput = () => {
        mexendo = true;
        st.ini = Math.min(+ri.value, st.fim - 0.5);
        v.currentTime = st.ini;
        desenha();
      };
      rf.oninput = () => {
        mexendo = true;
        st.fim = Math.max(+rf.value, st.ini + 0.5);
        v.currentTime = st.fim;
        desenha();
      };
      ri.onchange = rf.onchange = solta;
      ['pointerup', 'touchend'].forEach((ev) => {
        ri.addEventListener(ev, solta);
        rf.addEventListener(ev, solta);
      });
      b.onclick = (e) => {
        const m = e.target.closest('[data-m]');
        if (m && st.dur) {
          const t = v.currentTime;
          if (m.dataset.m === 'ini') {
            st.ini = Math.min(t, st.fim - 0.5);
          } else {
            st.fim = Math.max(t, st.ini + 0.5);
          }
          desenha();
          if (m.dataset.m === 'fim') v.currentTime = st.ini;
          return;
        }
        if (e.target.closest('[data-ok]')) {
          // trecho quase do tamanho do vídeo conta como vídeo inteiro
          it.corte = st.dur && (st.ini > 0.15 || st.fim < st.dur - 0.15) ? { ini: st.ini, fim: st.fim } : null;
          closeSheet();
          return aoSalvar();
        }
        if (e.target.closest('[data-todo]')) {
          it.corte = null;
          closeSheet();
          aoSalvar();
        }
      };
    },
  );
}

/** quadros pequenos do vídeo ao longo da faixa de corte (se o celular não deixar, a faixa fica lisa) */
async function veTiras(url, dur, box) {
  const n = 8;
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  v.src = url;
  try {
    await new Promise((ok, erro) => {
      v.onloadeddata = ok;
      v.onerror = erro;
      setTimeout(erro, 6000);
    });
    const cv = document.createElement('canvas');
    const k = 96 / Math.max(v.videoWidth || 96, v.videoHeight || 96);
    cv.width = Math.max(1, Math.round((v.videoWidth || 54) * k));
    cv.height = Math.max(1, Math.round((v.videoHeight || 96) * k));
    const ctx = cv.getContext('2d');
    for (let i = 0; i < n && box.isConnected; i++) {
      await new Promise((ok) => {
        const tm = setTimeout(ok, 1500);
        v.onseeked = () => {
          clearTimeout(tm);
          ok();
        };
        v.currentTime = Math.min(dur - 0.05, (dur * (i + 0.5)) / n);
      });
      ctx.drawImage(v, 0, 0, cv.width, cv.height);
      const im = document.createElement('img');
      im.src = cv.toDataURL('image/jpeg', 0.6);
      im.alt = '';
      box.appendChild(im);
    }
  } catch {
    // sem quadros: a faixa continua funcionando
  }
  v.removeAttribute('src');
  v.load();
}
