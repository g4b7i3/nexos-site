/* Nexos App · Atlas do corpo humano (telas), dentro do Aprimoramento intelectual (só a equipe).
   Parte 31zz4: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo.
   Rotas: #/atlas, #/atlas/sistemas/<id>, #/atlas/musculos/<id>, #/atlas/lesoes/<região>, #/atlas/desafio.
   Usa a cena do Corpo 3D (c3dCena) para mostrar o modelo de cada sistema e acender cada músculo. */
'use strict';

const ATL_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.5" r="2"/><path d="M12 7v6m0 0-3 8m3-8 3 8M7 9.5l5-1 5 1"/><path d="M4 4h3M17 4h3M4 20h3M17 20h3" opacity=".55"/></svg>';
// músculos de cada região do mapa (para ir da lesão à ficha do músculo)
const ATL_REG_MUSC = {
  pescoco: ['ecm', 'escalenos', 'levantador-escapula', 'trapezio'],
  ombro: ['deltoide', 'supraespinal', 'infraespinal', 'subescapular', 'redondo-maior'],
  braco: ['biceps', 'braquial'],
  triceps: ['triceps'],
  antebraco: ['extensores-punho', 'flexores-punho'],
  mao: ['extensores-punho', 'flexores-punho'],
  peito: ['peitoral-maior', 'peitoral-menor', 'serratil'],
  abdomen: ['reto-abdome', 'obliquos', 'transverso', 'diafragma'],
  quadril: ['iliopsoas', 'adutores', 'sartorio'],
  gluteo: ['gluteo-maximo', 'gluteo-medio', 'piriforme'],
  coxa_f: ['quadriceps', 'sartorio'],
  coxa_t: ['isquiotibiais'],
  joelho: ['quadriceps', 'isquiotibiais', 'popliteo'],
  canela: ['tibial-anterior', 'tibial-posterior'],
  panturrilha: ['gastrocnemio', 'soleo'],
  aquiles: ['gastrocnemio', 'soleo'],
  tornozelo: ['fibulares', 'tibial-posterior', 'tibial-anterior'],
  pe: ['intrinsecos-pe'],
  calcanhar: ['intrinsecos-pe', 'soleo'],
  costas: ['trapezio', 'romboides', 'latissimo'],
  lombar: ['eretores', 'multifido', 'quadrado-lombar'],
};

// músculos que se veem melhor de costas: a ficha já abre o modelo virado
const ATL_ATRAS = [
  'infraespinal',
  'redondo-maior',
  'trapezio',
  'romboides',
  'latissimo',
  'eretores',
  'multifido',
  'quadrado-lombar',
  'triceps',
  'extensores-punho',
  'gluteo-maximo',
  'gluteo-medio',
  'piriforme',
  'isquiotibiais',
  'gastrocnemio',
  'soleo',
  'popliteo',
  'levantador-escapula',
];

/* ---------- exercícios: nome da biblioteca → link para o vídeo, ou só o nome ---------- */
let atlExP = null;
function atlExercicios() {
  if (atlExP) return atlExP;
  const nomes = new Set();
  ATL_MUSC.forEach((m) => m.ex.forEach((n) => nomes.add(n)));
  Object.values(ATL_LES).forEach((ls) => ls.forEach((l) => l.ex.forEach((n) => nomes.add(n))));
  atlExP = sb
    .from('nx_exercicios')
    .select('id,nome,video_url')
    .in('nome', [...nomes])
    .then(({ data, error }) => {
      if (error) throw error;
      const mapa = {};
      // nome repetido na biblioteca: fica o que tem vídeo
      (data || []).forEach((e) => {
        const k = e.nome.trim().toLowerCase();
        if (!mapa[k] || (!mapa[k].video_url && e.video_url)) mapa[k] = e;
      });
      return mapa;
    })
    .catch((e) => {
      atlExP = null;
      console.error(e);
      return {};
    });
  return atlExP;
}
function atlExHTML(lista, mapa) {
  if (!lista.length) return '';
  return `<div class="atl-ex">${lista
    .map((n) => {
      const e = mapa[n.trim().toLowerCase()];
      if (e && e.video_url)
        return `<button type="button" class="atl-chip vid" data-vervid="${e.id}" aria-label="Ver o vídeo de ${esc(n)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>${esc(n)}</button>`;
      if (e) return `<span class="atl-chip app" title="Na biblioteca do app">${esc(n)}</span>`;
      return `<span class="atl-chip">${esc(n)}</span>`;
    })
    .join('')}</div>`;
}

/* ---------- visor 3D reaproveitado ---------- */
function atlVisorHTML(id = 'atl-vp') {
  return `<div class="c3d-vp atl-vp" id="${id}"><div class="c3d-carga"><span class="c3d-spin"></span><span class="small muted">Carregando o modelo 3D</span></div>
    <div class="c3d-rot" hidden></div>
    <div class="c3d-ferr"><button type="button" class="c3d-fb" data-atl="cam" aria-label="Camadas">${C3D_IC_CAM}</button><button type="button" class="c3d-fb" data-atl="centro" aria-label="Centralizar">${C3D_IC_CENTRO}</button></div>
    <div class="c3d-camadas" hidden></div></div>`;
}
async function atlVisor(vp, reg = 'musculos', aoTocar = null, atras = false) {
  let cena;
  try {
    cena = await c3dCena(vp, reg, 'd', atras);
  } catch (e) {
    console.error(e);
    const c = vp.querySelector('.c3d-carga');
    if (c)
      c.innerHTML = `<span class="small muted" style="text-align:center;padding:0 20px">${e && e.message === 'sem-webgl' ? 'Este aparelho não consegue mostrar 3D (WebGL desligado).' : 'Não foi possível carregar o modelo. Confira a internet e tente de novo.'}</span>`;
    return null;
  }
  const carga = vp.querySelector('.c3d-carga');
  if (carga) carga.remove();
  const rot = vp.querySelector('.c3d-rot');
  cena.aoRotulo = (txt, x, y) => {
    rot.hidden = !txt;
    if (txt) {
      rot.textContent = txt;
      rot.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-130%)`;
    }
  };
  if (aoTocar) cena.aoTocar = aoTocar;
  const cams = [...new Set(cena.malhas.map((m) => C3D_CAMADA[m.userData.tipo]))].filter(Boolean);
  const box = vp.querySelector('.c3d-camadas');
  box.innerHTML = Object.keys(C3D_CAMADA_T)
    .filter((t) => cams.includes(t))
    .map((t) => `<label><input type="checkbox" data-camada="${t}" checked> ${C3D_CAMADA_T[t]}</label>`)
    .join('');
  box.querySelectorAll('[data-camada]').forEach((i) => (i.onchange = () => cena.camada(i.dataset.camada, i.checked)));
  vp.querySelector('[data-atl="cam"]').onclick = () => (box.hidden = !box.hidden);
  vp.querySelector('[data-atl="centro"]').onclick = () => cena.enquadrar();
  return cena;
}

/* ---------- roteamento ---------- */
async function viewAtlas(aba, id) {
  layout('wide');
  if (aba === 'sistemas') return id ? atlSistema(id) : atlListaSistemas();
  if (aba === 'musculos') return id ? atlMusculo(id) : atlListaMusculos();
  if (aba === 'lesoes') return id ? atlLesoesRegiao(id) : atlMapaLesoes();
  if (aba === 'desafio') return atlDesafio();
  return atlHub();
}
const atlVolta = (href, txt) => `<a class="back" href="${href}">${I.back} ${txt}</a>`;
const atlNLes = () => Object.values(ATL_LES).reduce((t, l) => t + l.length, 0);
// card de entrada na tela inicial do Aprimoramento
function atlCardHTML() {
  return `<a class="card atl-hero" href="#/atlas" style="color:inherit"><span class="atl-hero-ic">${ATL_IC}</span><div class="grow" style="min-width:0"><span class="apr-mod">Novo · 3D interativo</span><b class="h3" style="display:block">Atlas do corpo humano</b><p class="small muted" style="margin-top:4px">${ATL_SIS.length} sistemas, ${ATL_MUSC.length} músculos em detalhe e ${atlNLes()} lesões por região, ligadas aos exercícios do app.</p></div>${I.chev}</a>`;
}

function atlHub() {
  const it = (href, t, d, n) =>
    `<a class="card atl-sec" href="${href}" style="color:inherit"><span class="atl-n">${n}</span><div class="grow" style="min-width:0"><b class="h3">${t}</b><p class="small muted" style="margin-top:4px">${d}</p></div>${I.chev}</a>`;
  $app.innerHTML = `${atlVolta('#/aprimoramento', 'Aprimoramento Intelectual')}<p class="eyebrow">Aprimoramento Intelectual</p><h1 class="h1">Atlas do corpo humano</h1>
    <p class="muted" style="margin-top:6px">Como o corpo funciona, o que muda com o treino e onde ele costuma se machucar. Tudo em 3D, com base científica e ligado aos exercícios da biblioteca.</p>
    <div class="atl-grid" style="margin-top:16px">
      ${it('#/atlas/sistemas', 'Sistemas do corpo', 'Esquelético, muscular, nervoso, cardiovascular, respiratório e mais. Como funciona, o que muda com o treino e os números que importam.', ATL_SIS.length)}
      ${it('#/atlas/musculos', 'Músculos em detalhe', 'Origem, inserção, inervação e ação de cada músculo, aceso no modelo 3D, com os exercícios que o trabalham.', ATL_MUSC.length)}
      ${it('#/atlas/lesoes', 'Lesões por região', 'Toque numa parte do corpo e veja as lesões comuns e as menos comuns, como prevenir, sinais de alerta e exercícios.', atlNLes())}
      ${it('#/atlas/desafio', 'Desafio 3D', 'Um músculo acende no modelo e você diz qual é. Bom para fixar a anatomia em poucos minutos.', '?')}
    </div>
    <p class="tiny dim c3d-pe">${C3D_AVISO}</p>`;
  c3dLib().catch(() => {});
}

/* ---------- sistemas ---------- */
function atlListaSistemas() {
  $app.innerHTML = `${atlVolta('#/atlas', 'Atlas do corpo humano')}<p class="eyebrow">Atlas</p><h1 class="h1">Sistemas do corpo</h1>
    <div class="stack" style="margin-top:14px">${ATL_SIS.map(
      (s) =>
        `<a class="list-item" href="#/atlas/sistemas/${s.id}" style="color:inherit"><span class="ativ-ic">${s.m ? C3D_IC : ATL_IC}</span><div class="grow"><b>${esc(s.t)}</b><div class="small muted">${esc(s.r)}</div></div>${I.chev}</a>`,
    ).join('')}</div>`;
}
async function atlSistema(id) {
  const s = ATL_SIS.find((x) => x.id === id);
  if (!s) return atlListaSistemas();
  const k = ATL_SIS.indexOf(s),
    ant = ATL_SIS[k - 1],
    prox = ATL_SIS[k + 1];
  $app.innerHTML = `${atlVolta('#/atlas/sistemas', 'Sistemas do corpo')}<p class="eyebrow">Sistema ${k + 1} de ${ATL_SIS.length}</p><h1 class="h1">${esc(s.t)}</h1>
    <p class="muted" style="margin-top:6px">${esc(s.r)}</p>
    <div class="atl-duo">
      <div>${s.m ? atlVisorHTML() + '<p class="tiny dim" style="margin-top:6px">Toque numa estrutura para ver o nome. As camadas ficam no botão de cima.</p><div id="atl-est"></div>' : ''}
        <div class="atl-nums">${s.nums.map(([v, t]) => `<div class="atl-num"><b>${esc(v)}</b><span>${esc(t)}</span></div>`).join('')}</div></div>
      <div>${s.sec.map(([t, x]) => `<section class="card atl-txt"><h2 class="h3">${esc(t)}</h2><p class="small">${esc(x)}</p></section>`).join('')}
        <p class="tiny dim atl-ref"><b>Referências.</b> ${esc(s.ref)} Base: Guyton & Hall (14ª ed.) e McArdle, Katch & Katch (8ª ed.).</p></div>
    </div>
    <div class="grid2" style="gap:8px;margin-top:14px">${ant ? `<a class="btn ghost sm" href="#/atlas/sistemas/${ant.id}">${I.back} ${esc(ant.t)}</a>` : '<span></span>'}${prox ? `<a class="btn ghost sm" href="#/atlas/sistemas/${prox.id}">${esc(prox.t)} ${I.chev}</a>` : ''}</div>`;
  if (!s.m) return;
  const est = $app.querySelector('#atl-est');
  await atlVisor($app.querySelector('#atl-vp'), s.m, (m) => {
    if (!est.isConnected) return;
    const n = m ? c3dBase(m.userData.nx) : null;
    est.innerHTML = m
      ? `<div class="card atl-est"><p class="eyebrow">${C3D_TIPO[m.userData.tipo] || ''}</p><b>${esc(c3dNome(n))}</b>${c3dFunc(n) ? `<p class="small muted" style="margin-top:4px">${esc(c3dFunc(n))}</p>` : ''}${atlMuscDaMalha(n)}</div>`
      : '';
  });
}
// a malha tocada pertence a um músculo do atlas? mostra o link para a ficha
function atlMuscDaMalha(n) {
  const m = ATL_MUSC.find((x) => x.k.includes(n));
  return m
    ? `<a class="btn ghost sm" href="#/atlas/musculos/${m.id}" style="margin-top:10px">Ficha do músculo ${I.chev}</a>`
    : '';
}

/* ---------- músculos ---------- */
function atlListaMusculos() {
  $app.innerHTML = `${atlVolta('#/atlas', 'Atlas do corpo humano')}<p class="eyebrow">Atlas</p><h1 class="h1">Músculos em detalhe</h1>
    <input class="input" id="atl-busca" placeholder="Buscar (ex.: glúteo, manguito, panturrilha)" style="margin-top:12px">
    <div id="atl-lm">${ATL_GRUPOS.map((g) => {
      const ms = ATL_MUSC.filter((m) => m.g === g);
      return ms.length
        ? `<p class="sec-lbl" data-g="${g}">${g}</p><div class="stack" data-g="${g}">${ms
            .map(
              (m) =>
                `<a class="list-item atl-li" href="#/atlas/musculos/${m.id}" style="color:inherit" data-q="${esc(semAcento((m.t + ' ' + m.a + ' ' + m.g).toLowerCase()))}"><div class="grow"><b>${esc(m.t)}</b><div class="small muted ellip">${esc(m.a)}</div></div>${I.chev}</a>`,
            )
            .join('')}</div>`
        : '';
    }).join('')}</div>`;
  $app.querySelector('#atl-busca').oninput = (e) => {
    const q = semAcento(e.target.value.toLowerCase().trim());
    $app.querySelectorAll('.atl-li').forEach((a) => (a.hidden = q && !a.dataset.q.includes(q)));
    $app.querySelectorAll('.stack[data-g]').forEach((st) => {
      const vazio = ![...st.children].some((a) => !a.hidden);
      st.hidden = vazio;
      $app.querySelector(`.sec-lbl[data-g="${st.dataset.g}"]`).hidden = vazio;
    });
  };
}
async function atlMusculo(id) {
  const m = ATL_MUSC.find((x) => x.id === id);
  if (!m) return atlListaMusculos();
  const regs = Object.keys(ATL_REG_MUSC).filter((r) => ATL_REG_MUSC[r].includes(m.id) && ATL_LES[r]);
  const lin = (t, v) => `<div class="atl-ficha-l"><span>${t}</span><p>${esc(v)}</p></div>`;
  $app.innerHTML = `${atlVolta('#/atlas/musculos', 'Músculos em detalhe')}<p class="eyebrow">${esc(m.g)}</p><h1 class="h1">${esc(m.t)}</h1>
    <div class="atl-duo">
      <div>${atlVisorHTML()}<div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn ghost sm" id="atl-acende">Acender de novo</button><button type="button" class="btn ghost sm" id="atl-todos">Ver o corpo todo</button></div></div>
      <div><div class="card atl-ficha">${lin('Origem', m.o)}${lin('Inserção', m.i)}${lin('Inervação', m.n)}${lin('Ação', m.a)}${lin('Na prática', m.p)}</div>
        ${m.ex.length ? `<p class="sec-lbl" style="margin-top:14px">Exercícios que trabalham</p><div id="atl-ex"><span class="small muted">Carregando…</span></div><p class="tiny dim" style="margin-top:6px">Com o play, abre o vídeo. Sem o play, ainda não tem vídeo ou não está na biblioteca do app.</p>` : ''}
        ${regs.length ? `<p class="sec-lbl" style="margin-top:14px">Lesões da região</p><div class="row" style="gap:8px;flex-wrap:wrap">${regs.map((r) => `<a class="btn ghost sm" href="#/atlas/lesoes/${r}">${esc(REG_DOR[r])}</a>`).join('')}</div>` : ''}
        <p class="tiny dim atl-ref"><b>Referências.</b> Gray's Anatomy (42ª ed.); Kendall, Músculos: provas e funções (5ª ed.); Netter, Atlas de Anatomia Humana.</p></div>
    </div>`;
  if (m.ex.length)
    atlExercicios().then((mapa) => {
      const el = document.getElementById('atl-ex');
      if (el) el.innerHTML = atlExHTML(m.ex, mapa);
    });
  const cena = await atlVisor($app.querySelector('#atl-vp'), 'musculos', null, ATL_ATRAS.includes(m.id));
  if (!cena) return;
  cena.exercicio(m.k);
  $app.querySelector('#atl-acende').onclick = () => cena.exercicio(m.k);
  $app.querySelector('#atl-todos').onclick = () => {
    cena.limpar();
    cena.enquadrar();
  };
}

/* ---------- lesões por região ---------- */
let atlSexo = 'M';
function atlMapaLesoes() {
  const nR = (r) => (ATL_LES[r] || []).length;
  $app.innerHTML = `${atlVolta('#/atlas', 'Atlas do corpo humano')}<p class="eyebrow">Atlas</p><h1 class="h1">Lesões por região</h1>
    <p class="muted" style="margin-top:6px">Toque numa parte do corpo para ver as lesões comuns e as menos comuns, como prevenir e os exercícios.</p>
    <div class="row between" style="margin-top:12px;gap:10px;align-items:center"><span class="small muted">Modelo do corpo</span><div class="c3d-lado" role="group" aria-label="Sexo"><button type="button" data-sx="M" class="${atlSexo === 'M' ? 'on' : ''}">Masculino</button><button type="button" data-sx="F" class="${atlSexo === 'F' ? 'on' : ''}">Feminino</button></div></div>
    <div class="atl-duo"><div><div class="corpo-map atl-mapa"><div class="corpo-v"><span>Frente</span>${corpoSVG(atlSexo, 'frente')}</div><div class="corpo-v"><span>Costas</span>${corpoSVG(atlSexo, 'costas')}</div></div></div>
      <div><p class="sec-lbl">Ou escolha da lista</p><div class="stack">${Object.keys(REG_DOR)
        .filter((r) => nR(r))
        .map(
          (r) =>
            `<a class="list-item" href="#/atlas/lesoes/${r}" style="color:inherit" data-reg="${r}"><div class="grow"><b>${esc(REG_DOR[r])}</b><div class="small muted">${nR(r)} ${nR(r) === 1 ? 'lesão' : 'lesões'}</div></div>${I.chev}</a>`,
        )
        .join('')}</div></div></div>`;
  $app.querySelectorAll('[data-sx]').forEach(
    (b) =>
      (b.onclick = () => {
        atlSexo = b.dataset.sx;
        atlMapaLesoes();
      }),
  );
  // passar o dedo acende a região e a linha da lista; tocar abre
  const base = (k) => k.replace(/_(d|e)$/, '');
  $app.querySelectorAll('.atl-mapa .cp-reg [data-r]').forEach((p) => {
    const r = base(p.dataset.r);
    if (!ATL_LES[r]) return p.classList.add('fora');
    p.addEventListener('pointerenter', () => atlAcende(r));
    p.addEventListener('pointerleave', () => atlAcende(null));
    p.addEventListener('click', () => (location.hash = '#/atlas/lesoes/' + r));
  });
}
function atlAcende(r) {
  $app
    .querySelectorAll('.atl-mapa .cp-reg [data-r]')
    .forEach((p) => p.classList.toggle('on', !!r && p.dataset.r.replace(/_(d|e)$/, '') === r));
  $app.querySelectorAll('[data-reg]').forEach((a) => a.classList.toggle('atl-on', a.dataset.reg === r));
}
async function atlLesoesRegiao(r) {
  const ls = ATL_LES[r];
  if (!ls) return atlMapaLesoes();
  const musc = (ATL_REG_MUSC[r] || []).map((id) => ATL_MUSC.find((m) => m.id === id)).filter(Boolean);
  const rota3d = typeof c3dRotaDor === 'function' ? c3dRotaDor(r + '_d') : null;
  const card = (
    l,
    i,
  ) => `<details class="card atl-les"${i === 0 ? ' open' : ''}><summary><div class="grow"><b>${esc(l.t)}</b><span class="atl-tag ${l.c ? 'com' : 'rara'}">${l.c ? 'Comum' : 'Menos comum'}</span></div>${I.chev}</summary>
      <div class="atl-les-c"><div class="atl-ficha-l"><span>O que é</span><p>${esc(l.o)}</p></div><div class="atl-ficha-l"><span>Como costuma aparecer</span><p>${esc(l.s)}</p></div><div class="atl-ficha-l"><span>Como prevenir</span><p>${esc(l.pv)}</p></div>
      ${l.ex.length ? `<div class="atl-ficha-l"><span>Exercícios</span><div class="atl-ex-l" data-i="${i}"><span class="small muted">Carregando…</span></div></div>` : ''}</div></details>`;
  const com = ls.filter((l) => l.c),
    rara = ls.filter((l) => !l.c);
  $app.innerHTML = `${atlVolta('#/atlas/lesoes', 'Lesões por região')}<p class="eyebrow">Lesões por região</p><h1 class="h1">${esc(REG_DOR[r])}</h1>
    <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">${rota3d ? `<a class="btn ghost sm c3d-bt" href="${rota3d}">${C3D_IC}Ver a região em 3D</a>` : ''}${musc.map((m) => `<a class="btn ghost sm" href="#/atlas/musculos/${m.id}">${esc(m.t)}</a>`).join('')}</div>
    ${com.length ? `<p class="sec-lbl" style="margin-top:16px">Comuns</p><div class="stack">${com.map((l) => card(l, ls.indexOf(l))).join('')}</div>` : ''}
    ${rara.length ? `<p class="sec-lbl" style="margin-top:16px">Menos comuns</p><div class="stack">${rara.map((l) => card(l, ls.indexOf(l))).join('')}</div>` : ''}
    <div class="card atl-alerta" style="margin-top:16px"><b>Quando encaminhar</b><p class="small" style="margin-top:4px">Dor que não melhora em 2 semanas de carga ajustada, dor à noite ou em repouso, inchaço rápido, estalo com perda de função, formigamento ou perda de força, febre ou perda de peso sem motivo. Nesses casos, parar e encaminhar para avaliação.</p></div>
    <p class="tiny dim atl-ref"><b>Referências.</b> ${esc(ATL_LES_REF)}</p>
    <p class="tiny dim c3d-pe">${C3D_AVISO}</p>`;
  const mapa = await atlExercicios();
  $app.querySelectorAll('.atl-ex-l').forEach((el) => (el.innerHTML = atlExHTML(ls[+el.dataset.i].ex, mapa)));
}

/* ---------- desafio 3D ---------- */
async function atlDesafio() {
  $app.innerHTML = `${atlVolta('#/atlas', 'Atlas do corpo humano')}<p class="eyebrow">Atlas</p><h1 class="h1">Desafio 3D</h1>
    <p class="muted" style="margin-top:6px">Um músculo acende no modelo. Gire para ver melhor e escolha o nome certo.</p>
    <div class="atl-duo"><div>${atlVisorHTML()}</div><div><div class="card" id="atl-q"><span class="small muted">Preparando o desafio…</span></div></div></div>`;
  const cena = await atlVisor($app.querySelector('#atl-vp'));
  if (!cena) return;
  cena.aoTocar = () => {}; // no desafio, tocar no modelo não entrega o nome
  cena.aoRotulo = () => {};
  const tem = new Set(cena.malhas.map((m) => c3dBase(m.userData.nx)));
  const pool = ATL_MUSC.filter((m) => m.k.some((n) => tem.has(n)));
  const box = $app.querySelector('#atl-q');
  let pts = 0,
    n = 0,
    ult = null;
  const TOTAL = 10;
  const embaralha = (a) =>
    a
      .map((x) => [Math.random(), x])
      .sort((p, q) => p[0] - q[0])
      .map((p) => p[1]);
  const rodada = () => {
    if (!box.isConnected) return;
    if (n >= TOTAL) {
      cena.limpar();
      cena.enquadrar();
      box.innerHTML = `<p class="eyebrow">Resultado</p><b class="h2">${pts} de ${TOTAL}</b><p class="small muted" style="margin-top:6px">${pts >= 9 ? 'Excelente. Anatomia em dia.' : pts >= 6 ? 'Bom resultado. Reveja as fichas dos que errou.' : 'Vale rever as fichas dos músculos e tentar de novo.'}</p><button type="button" class="btn block" id="atl-de-novo" style="margin-top:12px">Jogar de novo</button>`;
      box.querySelector('#atl-de-novo').onclick = () => {
        pts = 0;
        n = 0;
        rodada();
      };
      return;
    }
    let m;
    do m = pool[Math.floor(Math.random() * pool.length)];
    while (pool.length > 1 && m === ult);
    ult = m;
    // as opções erradas vêm de preferência do mesmo grupo, que é o que mais confunde
    const mesmo = embaralha(pool.filter((x) => x !== m && x.g === m.g));
    const outros = embaralha(pool.filter((x) => x !== m && x.g !== m.g));
    const ops = embaralha([m, ...mesmo.concat(outros).slice(0, 3)]);
    cena.exercicio(m.k);
    box.innerHTML = `<p class="eyebrow">Pergunta ${n + 1} de ${TOTAL} · ${pts} ${pts === 1 ? 'acerto' : 'acertos'}</p><b class="h3">Qual músculo está aceso?</b>
      <div class="stack" style="margin-top:12px">${ops.map((o) => `<button type="button" class="opcao atl-op" data-id="${o.id}">${esc(o.t)}</button>`).join('')}</div><div id="atl-fb"></div>`;
    box.querySelectorAll('.atl-op').forEach(
      (b) =>
        (b.onclick = () => {
          const ok = b.dataset.id === m.id;
          if (ok) pts++;
          n++;
          box.querySelectorAll('.atl-op').forEach((x) => {
            x.disabled = true;
            if (x.dataset.id === m.id) x.classList.add('certo');
            else if (x === b) x.classList.add('errado');
          });
          box.querySelector('#atl-fb').innerHTML =
            `<p class="small" style="margin-top:12px"><b>${ok ? 'Isso.' : 'Era ' + esc(m.t) + '.'}</b> ${esc(m.a)}</p>
            <div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn sm" id="atl-prox">${n >= TOTAL ? 'Ver resultado' : 'Próximo'}</button><a class="btn ghost sm" href="#/atlas/musculos/${m.id}">Ficha</a></div>`;
          box.querySelector('#atl-prox').onclick = rodada;
        }),
    );
  };
  rodada();
}
