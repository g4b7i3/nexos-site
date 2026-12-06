/* Nexos App · Salto vertical (CMJ) por vídeo
   Método dos apps validados contra plataforma de força (My Jump e My Jump Lab): altura pelo tempo de voo,
   h = g·t²/8, com decolagem e pouso achados quadro a quadro (o app sugere, a pessoa confere e ajusta).
   A partir da altura: velocidade de decolagem (g·t/2), potência pico pela equação de Sayers (1999),
   força, velocidade e potência médias da impulsão pelo método de Samozino (2008) e RSI modificado
   (altura / tempo até decolar), como nas plataformas de força. A pose do corpo vem do mesmo detector da
   análise da corrida (31p-passada.js). Os arquivos de app/js dividem o mesmo escopo e carregam em ordem. */
'use strict';

/* cmj:puro:inicio (contas conferidas por scripts/testes/cmj.test.js) */
const SL_G = 9.81;
// altura do salto (m) pelo tempo de voo (s)
const slAltura = (t) => (SL_G * t * t) / 8;
// velocidade na decolagem (m/s)
const slVelDec = (t) => (SL_G * t) / 2;
// potência pico (W), equação de Sayers et al. 1999, com a altura em cm e a massa em kg
const slSayers = (hcm, kg) => 60.7 * hcm + 45.3 * kg - 2055;
// força, velocidade e potência médias da fase de impulsão (Samozino et al. 2008); h e hpo em metros
function slSamozino(h, hpo, kg) {
  if (!(h > 0 && hpo > 0 && kg > 0)) return null;
  const F = kg * SL_G * (h / hpo + 1);
  const V = Math.sqrt((SL_G * h) / 2);
  return { F, V, P: F * V, Fkg: F / kg, Pkg: (F * V) / kg };
}
// margem da altura (cm) por errar um quadro na decolagem ou no pouso
const slMargem = (t, fps) =>
  fps > 0 ? ((slAltura(t + 1 / fps) - slAltura(Math.max(0, t - 1 / fps))) / 2) * 100 : null;
const slMed = (a) => {
  const b = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y);
  if (!b.length) return null;
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};
const slPct = (a, q) => {
  const b = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y);
  if (!b.length) return null;
  return b[Math.min(b.length - 1, Math.max(0, Math.round(q * (b.length - 1))))];
};
// pontos usados (MediaPipe): 11/12 ombros, 23/24 quadris, 25/26 joelhos, 27/28 tornozelos, 29/30 calcanhares, 31/32 pontas dos pés
const slVis = (p, k) => p && p[k] && (p[k][2] == null || p[k][2] >= 0.5);
function slPeY(p) {
  // ponta do pé primeiro: é a última parte a sair do chão e a primeira a tocar
  const ks = [31, 32].filter((k) => slVis(p, k));
  if (ks.length) return ks.reduce((s, k) => s + p[k][1], 0) / ks.length;
  const ks2 = [29, 30, 27, 28].filter((k) => slVis(p, k));
  return ks2.length ? ks2.reduce((s, k) => s + p[k][1], 0) / ks2.length : null;
}
function slQuadrilY(p) {
  const ks = [23, 24].filter((k) => slVis(p, k));
  return ks.length ? ks.reduce((s, k) => s + p[k][1], 0) / ks.length : null;
}
function slAngJoelho(p, lado) {
  const [q, j, t] = lado === 'E' ? [23, 25, 27] : [24, 26, 28];
  if (!slVis(p, q) || !slVis(p, j) || !slVis(p, t)) return null;
  const a = [p[q][0] - p[j][0], p[q][1] - p[j][1]],
    b = [p[t][0] - p[j][0], p[t][1] - p[j][1]];
  const c = (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b) || 1);
  return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
}
// vista de lado: quadris quase um atrás do outro (de frente o ângulo do joelho não vale)
function slDeLado(p, L) {
  return slVis(p, 23) && slVis(p, 24) && Math.abs(p[23][0] - p[24][0]) < 0.12 * L;
}
// tamanho do corpo no vídeo (px): ombro ao tornozelo, mediana
function slTamanho(fr) {
  return slMed(
    fr.map((f) => {
      const p = f.p;
      if (!p) return null;
      const o = [11, 12].filter((k) => slVis(p, k)),
        t = [27, 28].filter((k) => slVis(p, k));
      if (!o.length || !t.length) return null;
      return t.reduce((s, k) => s + p[k][1], 0) / t.length - o.reduce((s, k) => s + p[k][1], 0) / o.length;
    }),
  );
}
/* acha os saltos: trechos com a ponta do pé acima do chão. fr = [{t, p}] em ordem de tempo.
   Convenção dos apps validados: decolagem = primeiro quadro com os pés no ar; pouso = primeiro quadro tocando o chão. */
function slDetectar(fr) {
  const L = slTamanho(fr);
  if (!L || L < 40) return { L: null, saltos: [] };
  const pe = fr.map((f) => slPeY(f.p)),
    qd = fr.map((f) => slQuadrilY(f.p));
  const eps = Math.max(3, 0.012 * L);
  const n = fr.length;
  // chão local: mediana do pé num trecho antes do instante (a câmera pode mexer um pouco)
  const chaoEm = (i) => {
    const t0 = fr[i].t;
    const vals = [];
    for (let k = i; k >= 0 && t0 - fr[k].t < 1.2; k--) if (pe[k] != null) vals.push(pe[k]);
    return slPct(vals, 0.7);
  };
  const ar = pe.map((y, i) => {
    if (y == null) return false;
    const c = chaoEm(i);
    return c != null && y < c - eps * 2.5;
  });
  const saltos = [];
  let i = 0;
  while (i < n) {
    if (!ar[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < n && (ar[j + 1] || (j + 2 < n && ar[j + 2] && pe[j + 1] == null))) j++;
    const dur = fr[Math.min(n - 1, j + 1)].t - fr[i].t;
    if (dur >= 0.12 && dur <= 1.1) {
      // chão de antes do salto e refinamento: decolagem = primeiro quadro com o pé acima do chão por mais que a folga
      let a0 = i;
      const ch = chaoEm(Math.max(0, i - Math.round(0.25 / ((fr[1] && fr[1].t - fr[0].t) || 1 / 30))));
      // refinamento com folga menor (só o ruído do detector): o pé sai e volta ao chão bem devagar no começo e no fim do voo
      const fina = Math.max(2, 0.005 * L);
      while (a0 - 1 >= 0 && pe[a0 - 1] != null && pe[a0 - 1] < ch - fina) a0--;
      let b0 = j + 1;
      while (b0 < n && (pe[b0] == null || pe[b0] < ch - fina)) b0++;
      if (b0 < n) {
        const q = qd.slice(a0, b0).filter((x) => x != null);
        const subiu = q.length && qd[a0] != null ? qd[a0] - Math.min(...q) : 0;
        if (subiu > 0.03 * L) saltos.push({ dec: a0, pouso: b0, chao: ch });
      }
    }
    i = j + 1;
  }
  return { L, saltos };
}
// medidas de um salto, com a decolagem e o pouso (índices) já conferidos
function slMedir(fr, s, L, fps) {
  const voo = fr[s.pouso].t - fr[s.dec].t;
  const h = slAltura(voo);
  const r = { voo, h, cm: h * 100, v: slVelDec(voo), margem: slMargem(voo, fps) };
  const qd = fr.map((f) => slQuadrilY(f.p));
  // ápice: quadril mais alto no ar; escala (m/px) pela subida do quadril da decolagem ao ápice, que é a própria altura do salto
  let ap = s.dec;
  for (let k = s.dec; k < s.pouso; k++) if (qd[k] != null && (qd[ap] == null || qd[k] < qd[ap])) ap = k;
  const subidaPx = qd[s.dec] != null && qd[ap] != null ? qd[s.dec] - qd[ap] : 0;
  const esc = subidaPx > 0.03 * L ? h / subidaPx : null;
  // em pé antes do salto e ponto mais baixo do contramovimento
  const tDec = fr[s.dec].t;
  let baixo = s.dec;
  for (let k = s.dec; k >= 0 && tDec - fr[k].t < 1.6; k--)
    if (qd[k] != null && (qd[baixo] == null || qd[k] > qd[baixo])) baixo = k;
  const pe0 = [];
  for (let k = baixo; k >= 0 && fr[baixo].t - fr[k].t < 2.5; k--) if (qd[k] != null) pe0.push(qd[k]);
  const emPe = slPct(pe0, 0.2);
  let ini = null;
  if (emPe != null)
    for (let k = baixo; k >= 0; k--) {
      if (qd[k] != null && qd[k] <= emPe + 0.015 * L) {
        ini = k;
        break;
      }
    }
  if (ini != null && ini < baixo) {
    r.tMov = tDec - fr[ini].t;
    if (r.tMov > 0.3 && r.tMov < 2) r.rsimod = h / r.tMov;
    else delete r.tMov;
  }
  if (esc && emPe != null && qd[baixo] != null) {
    const prof = (qd[baixo] - emPe) * esc,
      hpo = qd[s.dec] != null ? (qd[baixo] - qd[s.dec]) * esc : null;
    if (prof > 0.08 && prof < 0.8) r.prof = prof;
    if (hpo > 0.15 && hpo < 0.7) r.hpo = hpo;
  }
  // joelhos no pouso (só de lado): pousar com o joelho dobrado aumenta o tempo de voo e a altura
  const p1 = fr[s.pouso].p;
  if (p1 && slDeLado(p1, L)) {
    const ang = [slAngJoelho(p1, 'E'), slAngJoelho(p1, 'D')].filter((x) => x != null);
    if (ang.length) r.joelhoPouso = Math.min(...ang);
  }
  return r;
}
// resumo do teste: melhor salto, média, consistência e as medidas derivadas
function slResumo(medidas, kg) {
  const ok = medidas.filter(Boolean);
  if (!ok.length) return null;
  const hs = ok.map((m) => m.cm);
  const melhor = ok.reduce((a, b) => (b.cm > a.cm ? b : a));
  const media = hs.reduce((s, x) => s + x, 0) / hs.length;
  const dp = hs.length > 1 ? Math.sqrt(hs.reduce((s, x) => s + (x - media) ** 2, 0) / (hs.length - 1)) : 0;
  const r = {
    melhor_cm: melhor.cm,
    media_cm: media,
    cv: hs.length > 1 ? (dp / media) * 100 : null,
    voo: melhor.voo,
    v: melhor.v,
    margem: melhor.margem,
    tMov: melhor.tMov ?? null,
    rsimod: melhor.rsimod ?? null,
    prof: melhor.prof ?? null,
    hpo: melhor.hpo ?? null,
  };
  if (kg > 0) {
    r.sayers = slSayers(melhor.cm, kg);
    r.sayersKg = r.sayers / kg;
    const sz = melhor.hpo ? slSamozino(melhor.h, melhor.hpo, kg) : null;
    if (sz) Object.assign(r, { F: sz.F, Fkg: sz.Fkg, Vm: sz.V, P: sz.P, Pkg: sz.Pkg });
  }
  return r;
}
// mudança entre dois testes: só conta como real se passar da variação normal do teste e da margem da câmera
function slMudanca(antes, depois, margem = 0) {
  if (!(antes > 0 && depois > 0)) return null;
  const d = depois - antes;
  const limite = Math.max(antes * 0.05, 2 * (margem || 0));
  return { d, pct: (d / antes) * 100, real: Math.abs(d) > limite, limite };
}
/* cmj:puro:fim */

const SL_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v10"/><path d="m8 7 4-4 4 4"/><path d="M5 21h14"/><path d="M8 17h8"/></svg>';
const f1s = (x, n = 1) => (x == null || !isFinite(x) ? '–' : x.toFixed(n).replace('.', ','));

async function slUltimoPeso(alunoId) {
  try {
    const { data } = await sb
      .from('nx_avaliacoes')
      .select('peso,data')
      .eq('aluno_id', alunoId)
      .not('peso', 'is', null)
      .order('data', { ascending: false })
      .limit(1);
    return data && data[0] ? Number(data[0].peso) : null;
  } catch {
    return null;
  }
}

/* rotas: #/salto, #/salto/novo[/aluno], #/salto/r/<id> */
async function viewSalto(a, b) {
  loading();
  if (!S.staff) dockAluno();
  if (a === 'novo') return slNovo(S.staff ? b : S.user.id);
  if (a === 'r' && b) return slResultado(b);
  return slLista();
}

async function slLista() {
  let q = sb
    .from('nx_saltos')
    .select('id,aluno_id,criado_em,melhor_cm,media_cm,saltos')
    .order('criado_em', { ascending: false })
    .limit(80);
  if (!S.staff) q = q.eq('aluno_id', S.user.id);
  else q = q.eq('org_id', S.org.id);
  const { data, error } = await q;
  let nomes = {};
  if (S.staff && data && data.length) {
    const { data: ms } = await sb
      .from('nx_membros')
      .select('user_id,nome')
      .in('user_id', [...new Set(data.map((x) => x.aluno_id))]);
    (ms || []).forEach((m) => (nomes[m.user_id] = m.nome));
  }
  const itens = (data || [])
    .map(
      (x) =>
        `<a class="list-item" href="#/salto/r/${x.id}" style="color:inherit"><span class="ativ-ic">${SL_IC}</span><div class="grow"><b>${f1s(Number(x.melhor_cm))} cm${S.staff ? ' · ' + esc(nomes[x.aluno_id] || 'Aluno') : ''}</b><div class="small muted">${fmtDia(x.criado_em)} · ${(x.saltos || []).length} ${(x.saltos || []).length === 1 ? 'salto' : 'saltos'} · média ${f1s(Number(x.media_cm))} cm</div></div>${I.chev}</a>`,
    )
    .join('');
  $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a>
    <p class="eyebrow">Teste de potência das pernas</p><h1 class="h1">Salto vertical (CMJ)</h1>
    <p class="small muted" style="margin-top:6px">A altura sai do tempo que você fica no ar, quadro a quadro no vídeo, o mesmo método dos apps comparados com plataforma de força. Com o seu peso, o app calcula também a potência e a força das pernas.</p>
    <button class="btn block" id="sl-novo" style="margin-top:16px">${I.plus} Novo teste</button>
    ${error ? `<p class="small muted" style="margin-top:12px">${esc(error.message)}</p>` : ''}
    <div class="stack" style="margin-top:16px">${itens || '<div class="empty"><div class="h3">Nenhum teste ainda</div><p class="small">Faça o primeiro: 3 saltos num vídeo só.</p></div>'}</div>`;
  document.getElementById('sl-novo').onclick = () => {
    if (!S.staff) return (location.hash = '#/salto/novo');
    slEscolherAluno();
  };
}

async function slEscolherAluno() {
  const { data } = await sb
    .from('nx_membros')
    .select('user_id,nome')
    .eq('org_id', S.org.id)
    .eq('papel', 'aluno')
    .eq('ativo', true)
    .order('nome');
  openSheet(
    `<div class="h2">De quem é o teste?</div><input class="input" id="sl-b" type="search" placeholder="Buscar aluno" style="margin-top:12px"><div class="stack" id="sl-al" style="margin-top:10px;max-height:55vh;overflow:auto">${(
      data || []
    )
      .map(
        (m) =>
          `<button class="list-item" data-id="${m.user_id}" data-n="${esc((m.nome || '').toLowerCase())}" style="width:100%;text-align:left">${esc(m.nome)}</button>`,
      )
      .join('')}</div>`,
    (r) => {
      r.querySelector('#sl-b').oninput = (e) => {
        const q = e.target.value.toLowerCase();
        r.querySelectorAll('[data-id]').forEach((b) => (b.hidden = !!q && !b.dataset.n.includes(q)));
      };
      r.querySelectorAll('[data-id]').forEach(
        (b) =>
          (b.onclick = () => {
            // fechar a janela volta um passo no histórico e desfaria a navegação: a tela nova ocupa o lugar da janela
            const h = '#/salto/novo/' + b.dataset.id;
            closeSheet(true);
            if (history.state && history.state.nxPainel) trocarRota(h);
            else location.hash = h;
          }),
      );
    },
  );
}

async function slNovo(alunoId) {
  if (!alunoId) return (location.hash = '#/salto');
  const peso0 = await slUltimoPeso(alunoId);
  $app.innerHTML = `<a class="back" href="#/salto">${I.back} Salto vertical</a>
    <p class="eyebrow">Novo teste</p><h1 class="h1">Como gravar</h1>
    <div class="card" style="margin-top:12px"><ol class="sl-passos">
      <li>Celular parado (apoiado ou num tripé) na altura do quadril, a uns 2 a 3 metros, com <b>o corpo inteiro e os pés</b> aparecendo o tempo todo. De lado é o melhor ângulo.</li>
      <li><b>Mãos na cintura</b> durante todo o salto. É assim que o teste é padronizado e comparável.</li>
      <li>De pé, parado, desça rápido até onde achar melhor e salte o mais alto que puder. Faça <b>3 saltos</b> no mesmo vídeo, com uns 10 segundos parado entre eles.</li>
      <li>No ar, pernas e pés esticados. <b>Pouse com as pernas esticadas</b>, no mesmo lugar, e só depois dobre os joelhos. Pousar já com o joelho dobrado aumenta a altura de mentira.</li>
      <li>Se o celular tiver câmera lenta (120 ou 240 quadros), use. Quanto mais quadros, menor a margem de erro.</li>
    </ol></div>
    <div class="card" style="margin-top:12px">
      <label class="field"><span>Velocidade do vídeo</span><select class="input" id="sl-fator"><option value="1">Normal</option><option value="2">Câmera lenta 60 (2x)</option><option value="4">Câmera lenta 120 (4x)</option><option value="8">Câmera lenta 240 (8x)</option></select></label>
      <label class="field"><span>Peso (kg), para a potência e a força</span><input class="input" id="sl-peso" type="number" inputmode="decimal" step="0.1" min="25" max="250" value="${peso0 ? peso0 : ''}" placeholder="Ex.: 68,5"></label>
      ${peso0 ? '<p class="tiny dim">Peso da última avaliação física. Corrija se mudou.</p>' : ''}
    </div>
    <div class="row" style="gap:10px;margin-top:14px"><label class="btn grow" style="text-align:center">${I.cam} Gravar<input type="file" accept="video/*" capture="environment" id="sl-cam" hidden></label><label class="btn ghost grow" style="text-align:center">Escolher vídeo<input type="file" accept="video/*" id="sl-arq" hidden></label></div>
    <div id="sl-proc"></div>`;
  const usar = (inp) => () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    const peso = parseFloat(String(document.getElementById('sl-peso').value).replace(',', '.')) || null;
    const fator = Number(document.getElementById('sl-fator').value) || 1;
    slProcessar(alunoId, f, fator, peso);
  };
  ['sl-cam', 'sl-arq'].forEach((id) => {
    const inp = document.getElementById(id);
    inp.onchange = usar(inp);
  });
}

let slEstado = null;
async function slProcessar(alunoId, file, fator, peso) {
  const box = document.getElementById('sl-proc');
  box.innerHTML = `<div class="card" style="margin-top:14px"><span class="eyebrow">Lendo o vídeo</span><canvas id="sl-prev" class="sl-prev"></canvas><div class="ps-barra"><i id="sl-bar"></i></div><p class="small muted" id="sl-msg" style="margin-top:6px">Preparando o detector de movimento…</p></div>`;
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  v.src = URL.createObjectURL(file);
  await new Promise((ok, err) => {
    v.onloadedmetadata = ok;
    v.onerror = err;
  }).catch(() => null);
  if (!v.duration || !isFinite(v.duration)) {
    box.innerHTML =
      '<div class="card" style="margin-top:14px"><p>Não consegui abrir esse vídeo. Tente gravar de novo pelo botão Gravar.</p></div>';
    return;
  }
  const dur = Math.min(v.duration, fator > 1 ? 120 : 40);
  const cv = document.getElementById('sl-prev'),
    ctx = cv.getContext('2d');
  const bar = document.getElementById('sl-bar'),
    msg = document.getElementById('sl-msg');
  try {
    await psMotor((x) => (msg.textContent = `Baixando o detector… ${Math.round(x * 100)}%`));
  } catch {
    box.innerHTML =
      '<div class="card" style="margin-top:14px"><p>Não consegui carregar o detector de movimento. Confira a internet e tente de novo.</p></div>';
    return;
  }
  msg.textContent = 'Medindo quadro a quadro…';
  // em partes de 5 s de vídeo (o leitor da passada limita o trecho em vídeo rápido); guarda as fotos de cada quadro
  const fr = [];
  const imgs = new Map();
  let fpsReal = null,
    Wv = null;
  const parte = 5;
  for (let ini = 0; ini < dur - 0.05; ini += parte) {
    const fim = Math.min(dur, ini + parte);
    const r = await psProcessar(
      v,
      ini,
      fim,
      (x, p, W, H) => {
        bar.style.width = Math.round(((ini + x * (fim - ini)) / dur) * 100) + '%';
        try {
          cv.width = 240;
          cv.height = Math.round((H * 240) / W);
          ctx.drawImage(v, 0, 0, cv.width, cv.height);
          if (p) {
            ctx.fillStyle = '#5fd0ff';
            [23, 24, 25, 26, 27, 28, 29, 30, 31, 32].forEach(
              (k) => p[k] && ctx.fillRect((p[k][0] * 240) / W - 2, (p[k][1] * cv.height) / H - 2, 4, 4),
            );
          }
        } catch {}
      },
      fator,
    );
    if (!r || !r.fr) continue;
    fpsReal = r.fps;
    Wv = r.W;
    const off = ini / fator;
    r.fr.forEach((f) => fr.push({ t: +(f.t + off).toFixed(5), tv: f.tv, p: f.p }));
    try {
      psImgs.forEach((val, key) => imgs.set(key, val));
    } catch {}
  }
  fr.sort((a, b) => a.t - b.t);
  // emendas das partes podem repetir o mesmo instante
  for (let k = fr.length - 1; k > 0; k--) if (Math.abs(fr[k].t - fr[k - 1].t) < 1e-4) fr.splice(k, 1);
  const det = slDetectar(fr);
  if (!det.saltos.length) {
    box.innerHTML = `<div class="card" style="margin-top:14px"><b>Não achei nenhum salto</b><p class="small muted" style="margin-top:6px">Confira se os pés aparecem o tempo todo, se o celular ficou parado e se a velocidade do vídeo está certa. Depois grave de novo.</p></div>`;
    return;
  }
  slEstado = {
    alunoId,
    fr,
    imgs,
    W: Wv,
    L: det.L,
    fps: fpsReal || 30,
    fator,
    peso,
    saltos: det.saltos.slice(0, 6).map((s) => ({ ...s, usar: true })),
  };
  slConferir();
}

// tela de conferência: decolagem e pouso de cada salto, com ajuste quadro a quadro
async function slConferir() {
  const st = slEstado;
  const blobUrl = new Map();
  const urlDe = async (i) => {
    const tv = st.fr[i] && st.fr[i].tv;
    if (tv == null) return null;
    if (blobUrl.has(tv)) return blobUrl.get(tv);
    const b = await st.imgs.get(+tv.toFixed(4));
    const u = b ? URL.createObjectURL(b) : null;
    blobUrl.set(tv, u);
    return u;
  };
  const desenhar = async (cvs, i, chao) => {
    const u = await urlDe(i);
    const ctx = cvs.getContext('2d');
    const p = st.fr[i] && st.fr[i].p;
    if (!u) {
      ctx.fillStyle = '#222';
      ctx.fillRect(0, 0, cvs.width, cvs.height);
      return;
    }
    const img = await new Promise((ok) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => ok(null);
      im.src = u;
    });
    if (!img) return;
    // recorte nos pés (zoom), com a linha do chão; as fotos são menores que o vídeo (sx converte)
    const sx = img.width / (st.W || img.width);
    const peX = p
      ? [31, 32, 29, 30].filter((k) => slVis(p, k)).reduce((s, k, _, a) => s + p[k][0] / a.length, 0) ||
        img.width / 2 / sx
      : img.width / 2 / sx;
    const lado = Math.min(img.width, img.height) * 0.55;
    const cx = Math.max(lado / 2, Math.min(img.width - lado / 2, peX * sx));
    const cy = Math.max(lado / 2, Math.min(img.height - lado / 2, chao * sx - lado * 0.25));
    ctx.drawImage(img, cx - lado / 2, cy - lado / 2, lado, lado, 0, 0, cvs.width, cvs.height);
    const yC = ((chao * sx - (cy - lado / 2)) / lado) * cvs.height;
    ctx.strokeStyle = 'rgba(95,208,255,.9)';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, yC);
    ctx.lineTo(cvs.width, yC);
    ctx.stroke();
  };
  const render = async () => {
    const meds = st.saltos.map((s) => (s.usar ? slMedir(st.fr, s, st.L, st.fps) : null));
    const res = slResumo(meds, st.peso);
    $app.innerHTML = `<a class="back" href="#/salto">${I.back} Salto vertical</a>
      <p class="eyebrow">Confira cada salto</p><h1 class="h1">${st.saltos.length} ${st.saltos.length === 1 ? 'salto achado' : 'saltos achados'}</h1>
      <p class="small muted" style="margin-top:6px">Em cada salto, a foto da esquerda deve ser o <b>primeiro quadro com os dois pés no ar</b> e a da direita o <b>primeiro quadro em que o pé toca o chão</b>. Se não for, ande um quadro com as setas. A linha tracejada é o chão.</p>
      <p class="tiny dim" style="margin-top:4px">${Math.round(st.fps)} quadros por segundo${st.fator > 1 ? ` (câmera lenta ${st.fator}x)` : ''} · cada quadro vale ${f1s(1000 / st.fps, 1)} ms${st.fps < 60 ? ' · com 30 quadros a margem é maior; se puder, use câmera lenta' : ''}</p>
      <div class="stack" style="margin-top:12px">${st.saltos
        .map(
          (s, k) => `<div class="card sl-salto${s.usar ? '' : ' off'}" data-k="${k}">
          <div class="row between"><b>Salto ${k + 1}${meds[k] ? ` · ${f1s(meds[k].cm)} cm` : ''}</b><label class="small"><input type="checkbox" data-usar="${k}" ${s.usar ? 'checked' : ''}> usar</label></div>
          ${meds[k] ? `<p class="tiny dim">tempo de voo ${f1s(meds[k].voo * 1000, 0)} ms · margem ±${f1s(meds[k].margem)} cm${meds[k].joelhoPouso && meds[k].joelhoPouso < 150 ? ' · <b style="color:var(--warn)">pousou com o joelho dobrado</b>' : ''}</p>` : ''}
          <div class="sl-par"><figure><canvas width="260" height="260" data-cv="dec-${k}"></canvas><figcaption>Decolagem<span class="sl-nav"><button class="icon-btn sm" data-q="dec" data-k="${k}" data-d="-1" aria-label="Quadro anterior">‹</button><button class="icon-btn sm" data-q="dec" data-k="${k}" data-d="1" aria-label="Próximo quadro">›</button></span></figcaption></figure>
          <figure><canvas width="260" height="260" data-cv="pouso-${k}"></canvas><figcaption>Pouso<span class="sl-nav"><button class="icon-btn sm" data-q="pouso" data-k="${k}" data-d="-1" aria-label="Quadro anterior">‹</button><button class="icon-btn sm" data-q="pouso" data-k="${k}" data-d="1" aria-label="Próximo quadro">›</button></span></figcaption></figure></div>
        </div>`,
        )
        .join('')}</div>
      ${res ? `<div class="card ps-rel pronto" style="margin-top:14px"><span class="eyebrow">Resultado</span><div class="sl-num">${f1s(res.melhor_cm)}<small>cm</small></div><p class="small muted">melhor salto · média ${f1s(res.media_cm)} cm</p></div>` : ''}
      <button class="btn block" id="sl-salvar" style="margin-top:14px" ${res ? '' : 'disabled'}>Salvar o teste</button>
      <button class="link-btn small" id="sl-refazer" style="margin-top:10px">Gravar de novo</button>`;
    for (const [k, s] of st.saltos.entries()) {
      desenhar($app.querySelector(`[data-cv="dec-${k}"]`), s.dec, s.chao);
      desenhar($app.querySelector(`[data-cv="pouso-${k}"]`), s.pouso, s.chao);
    }
    $app.querySelectorAll('[data-q]').forEach(
      (b) =>
        (b.onclick = () => {
          const qual = b.dataset.q,
            k = b.dataset.k,
            d = b.dataset.d;
          const s = st.saltos[Number(k)];
          const novo = s[qual] + Number(d);
          if (novo < 0 || novo >= st.fr.length) return;
          if (qual === 'dec' && novo >= s.pouso) return;
          if (qual === 'pouso' && novo <= s.dec) return;
          s[qual] = novo;
          render();
        }),
    );
    $app.querySelectorAll('[data-usar]').forEach(
      (c) =>
        (c.onchange = () => {
          st.saltos[Number(c.dataset.usar)].usar = c.checked;
          render();
        }),
    );
    document.getElementById('sl-refazer').onclick = () => slNovo(st.alunoId);
    const bs = document.getElementById('sl-salvar');
    bs.onclick = async () => {
      bs.disabled = true;
      bs.textContent = 'Salvando…';
      try {
        const id = await slSalvar(meds, res);
        location.hash = '#/salto/r/' + id;
      } catch (e) {
        console.error(e);
        toast('Não foi possível salvar. Verifique a internet e tente de novo.', true);
        bs.disabled = false;
        bs.textContent = 'Salvar o teste';
      }
    };
  };
  render();
}

async function slSalvar(meds, res) {
  const st = slEstado;
  const id = crypto.randomUUID();
  const saltos = [];
  for (const [k, s] of st.saltos.entries()) {
    if (!s.usar || !meds[k]) continue;
    const m = meds[k];
    const fotos = {};
    for (const qual of ['dec', 'pouso']) {
      try {
        const b = await st.imgs.get(+st.fr[s[qual]].tv.toFixed(4));
        if (!b) continue;
        const path = `${S.org.id}/${st.alunoId}/salto/${id}-${k}-${qual}.jpg`;
        const up = await sb.storage.from('nx-fotos').upload(path, b, { contentType: 'image/jpeg' });
        if (!up.error) fotos[qual] = path;
      } catch {}
    }
    const r = (x, n = 3) => (x == null ? null : Math.round(x * 10 ** n) / 10 ** n);
    saltos.push({
      cm: r(m.cm, 1),
      voo: r(m.voo, 4),
      v: r(m.v, 3),
      margem: r(m.margem, 1),
      tMov: r(m.tMov),
      rsimod: r(m.rsimod),
      prof: r(m.prof),
      hpo: r(m.hpo),
      joelhoPouso: r(m.joelhoPouso, 0),
      t: [r(st.fr[s.dec].t, 4), r(st.fr[s.pouso].t, 4)],
      fotos,
    });
  }
  const avisos = [];
  if (st.fps < 60)
    avisos.push(
      'Vídeo com 30 quadros por segundo: a margem de erro é maior. Na próxima, use câmera lenta se o celular tiver.',
    );
  if (saltos.some((x) => x.joelhoPouso && x.joelhoPouso < 150))
    avisos.push('Em pelo menos um salto o pouso foi com o joelho dobrado, o que aumenta o tempo de voo e a altura.');
  if (res.cv != null && res.cv > 10)
    avisos.push(
      `Os saltos variaram bastante entre si (${f1s(res.cv, 0)}%). Vale repetir o teste descansado, com a mesma técnica nos três.`,
    );
  const met = {};
  Object.entries(res).forEach(([k, x]) => (met[k] = x == null ? null : Math.round(x * 1000) / 1000));
  const { error } = await sb.from('nx_saltos').insert({
    id,
    org_id: S.org.id,
    aluno_id: st.alunoId,
    fps: Math.round(st.fps),
    fator: st.fator,
    peso_kg: st.peso,
    saltos,
    melhor_cm: Math.round(res.melhor_cm * 10) / 10,
    media_cm: Math.round(res.media_cm * 10) / 10,
    metricas: met,
    avisos,
  });
  if (error) throw error;
  return id;
}

async function slResultado(id) {
  const { data: x } = await sb.from('nx_saltos').select('*').eq('id', id).maybeSingle();
  if (!x) {
    $app.innerHTML = `<a class="back" href="#/salto">${I.back} Salto vertical</a><div class="empty"><div class="h3">Teste não encontrado</div></div>`;
    return;
  }
  const [{ data: hist }, nome] = await Promise.all([
    sb.from('nx_saltos').select('id,criado_em,melhor_cm,metricas').eq('aluno_id', x.aluno_id).order('criado_em'),
    S.staff
      ? sb
          .from('nx_membros')
          .select('nome')
          .eq('user_id', x.aluno_id)
          .maybeSingle()
          .then((r) => (r.data && r.data.nome) || '')
      : Promise.resolve(''),
  ]);
  const m = x.metricas || {};
  const lista = hist || [];
  const idx = lista.findIndex((h) => h.id === x.id);
  const ant = idx > 0 ? lista[idx - 1] : null;
  const mud = ant
    ? slMudanca(
        Number(ant.melhor_cm),
        Number(x.melhor_cm),
        Math.max(Number((ant.metricas || {}).margem) || 0, Number(m.margem) || 0),
      )
    : null;
  const maxH = Math.max(...x.saltos.map((s) => s.cm || 0), 1);
  const linha = (t, val, d) =>
    val ? `<div class="sl-m"><span>${t}${d ? `<small>${d}</small>` : ''}</span><b>${val}</b></div>` : '';
  $app.innerHTML = `<a class="back" href="#/salto">${I.back} Salto vertical</a>
    <p class="eyebrow">${fmtDia(x.criado_em)}${nome ? ' · ' + esc(nome) : ''}</p><h1 class="h1">Salto vertical (CMJ)</h1>
    <div class="card sl-hero"><div class="sl-num">${f1s(Number(x.melhor_cm))}<small>cm</small></div><p class="small">melhor salto · margem ±${f1s(m.margem)} cm</p>
      ${mud ? `<p class="small" style="margin-top:6px">${mud.d >= 0 ? '+' : ''}${f1s(mud.d)} cm (${mud.pct >= 0 ? '+' : ''}${f1s(mud.pct, 0)}%) desde ${fmtDia(ant.criado_em)}. ${mud.real ? (mud.d > 0 ? 'Melhora real, maior que a variação normal do teste.' : 'Queda real, maior que a variação normal do teste.') : 'Dentro da variação normal do teste.'}</p>` : ''}
      <div class="sl-barras">${x.saltos.map((s, k) => `<button type="button" class="sl-b${s.cm === Number(x.melhor_cm) ? ' sl-top' : ''}" data-s="${k}" style="--hf:${((s.cm || 0) / maxH).toFixed(3)}"><i></i><span>${f1s(s.cm)}</span><small>${k + 1}º</small></button>`).join('')}</div>
      <p class="tiny dim">Toque numa barra para ver a decolagem e o pouso daquele salto.</p></div>
    <div class="card" style="margin-top:12px"><span class="eyebrow">Salto</span>
      ${linha('Melhor salto', f1s(Number(x.melhor_cm)) + ' cm')}
      ${linha('Média dos saltos', f1s(Number(x.media_cm)) + ' cm')}
      ${linha('Tempo de voo', f1s(m.voo * 1000, 0) + ' ms')}
      ${linha('Velocidade de decolagem', f1s(m.v, 2) + ' m/s')}
      ${m.cv != null ? linha('Consistência', f1s(m.cv, 1) + '%', 'quanto os saltos variaram entre si; abaixo de 5% é bom') : ''}
      ${m.prof ? linha('Profundidade do contramovimento', f1s(m.prof * 100, 0) + ' cm', 'quanto o quadril desceu antes de saltar') : ''}
      ${m.tMov ? linha('Tempo até decolar', f1s(m.tMov * 1000, 0) + ' ms', 'do início da descida até sair do chão') : ''}
      ${m.rsimod ? linha('RSI modificado', f1s(m.rsimod, 2), 'altura ÷ tempo até decolar: quanto mais alto e mais rápido, maior') : ''}
    </div>
    ${
      x.peso_kg
        ? `<div class="card" style="margin-top:12px"><span class="eyebrow">Potência e força (${f1s(Number(x.peso_kg))} kg)</span>
      ${linha('Potência pico', f1s(m.sayers, 0) + ' W', 'equação de Sayers')}
      ${linha('Potência pico relativa', f1s(m.sayersKg, 1) + ' W/kg')}
      ${m.F ? linha('Força média da impulsão', f1s(m.F, 0) + ' N', `${f1s(m.Fkg, 1)} N/kg · método de Samozino`) : ''}
      ${m.Vm ? linha('Velocidade média da impulsão', f1s(m.Vm, 2) + ' m/s') : ''}
      ${m.P ? linha('Potência média da impulsão', f1s(m.P, 0) + ' W', `${f1s(m.Pkg, 1)} W/kg`) : ''}
      ${!m.F ? '<p class="tiny dim">Força e potência médias precisam do vídeo de lado com o quadril bem visível na descida e no ar.</p>' : ''}
    </div>`
        : `<div class="card" style="margin-top:12px"><p class="small muted">Sem o peso, o app não calcula potência e força. No próximo teste, preencha o peso.</p></div>`
    }
    ${(x.avisos || []).length ? `<div class="card" style="margin-top:12px;border-color:rgba(214,120,0,.35)">${x.avisos.map((a) => `<p class="small">${esc(a)}</p>`).join('')}</div>` : ''}
    ${
      lista.length > 1
        ? `<div class="card" style="margin-top:12px"><span class="eyebrow">Evolução</span><div class="stack" style="margin-top:8px">${lista
            .slice()
            .reverse()
            .map(
              (h) =>
                `<a class="sl-hist${h.id === x.id ? ' on' : ''}" href="#/salto/r/${h.id}"><span>${fmtDia(h.criado_em)}</span><b>${f1s(Number(h.melhor_cm))} cm</b></a>`,
            )
            .join('')}</div></div>`
        : ''
    }
    <p class="tiny dim" style="margin-top:12px">Altura pelo tempo de voo (g·t²/8), o método dos apps validados contra plataforma de força. A margem vem da câmera: errar um quadro na decolagem ou no pouso muda a altura nesse valor.</p>
    ${S.staff ? '<button class="link-btn small" id="sl-apagar" style="margin-top:10px;color:var(--err)">Apagar este teste</button>' : ''}`;
  $app.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => slVerSalto(x, Number(b.dataset.s))));
  const ap = document.getElementById('sl-apagar');
  if (ap)
    ap.onclick = async () => {
      if (!confirm('Apagar este teste de salto?')) return;
      const { error } = await sb.from('nx_saltos').delete().eq('id', x.id);
      if (error) return toast('Não foi possível apagar.', true);
      toast('Teste apagado.');
      location.hash = '#/salto';
    };
}

async function slVerSalto(x, k) {
  const s = x.saltos[k];
  const url = async (p) => (p ? (await sb.storage.from('nx-fotos').createSignedUrl(p, 3600)).data?.signedUrl : null);
  const [ud, up] = await Promise.all([url(s.fotos && s.fotos.dec), url(s.fotos && s.fotos.pouso)]);
  openSheet(
    `<div class="h2">Salto ${k + 1} · ${f1s(s.cm)} cm</div><p class="small muted">Tempo de voo ${f1s(s.voo * 1000, 0)} ms · margem ±${f1s(s.margem)} cm${s.joelhoPouso ? ` · joelho no pouso ${s.joelhoPouso}°` : ''}</p>
    <div class="sl-par" style="margin-top:10px"><figure>${ud ? `<img src="${ud}" alt="Decolagem" data-z="${ud}">` : '<div class="empty small">Sem foto</div>'}<figcaption>Decolagem</figcaption></figure><figure>${up ? `<img src="${up}" alt="Pouso" data-z="${up}">` : '<div class="empty small">Sem foto</div>'}<figcaption>Pouso</figcaption></figure></div>`,
    (r) =>
      r
        .querySelectorAll('[data-z]')
        .forEach((im) => (im.onclick = () => fotoZoom({ src: im.dataset.z, legenda: im.alt }))),
  );
}
