/* Nexos App · Temas e layouts (Perfil › Aparência).
   Parte 31zy: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo.
   Tema (data-estilo no <html>): muda fonte, cores, cartões e efeitos; o visual de cada um fica em app/temas.css.
   Com um tema escolhido, as cores dele valem no lugar da paleta. "Nexos" (vazio) é o visual de sempre.
   Layout (data-layout): muda a ordem e a montagem da tela Hoje no celular. "Padrão" (vazio) é a tela de sempre.
   A escolha fica no aparelho (para abrir já certo) e na conta (nx_membros.estilo e layout), para valer em todos. */
'use strict';

// [chave, nome, descrição, fundo, cartão, destaque, cor do texto, fonte do título]
const ESTILOS = [
  ['', 'Nexos', 'O visual de sempre', '#050c1c', '#10224a', '#46d6ff', '#eef3ff', 'Unbounded'],
  // o visual de antes do tema 2027, sem a decoração de Natal: só aparece para quem já tem o tema novo
  ['n2026', 'Nexos 2026', 'O visual de antes', '#050c1c', '#10224a', '#46d6ff', '#eef3ff', 'Unbounded'],
  ['placar', 'Placar', 'Preto, letra de placar e luz', '#000', '#16191f', '#3d8bff', '#fff', 'Barlow Condensed'],
  ['nativo', 'Nativo', 'Limpo, cara de iPhone', '#05080f', '#111827', '#4d8dff', '#f5f7fb', 'Inter'],
  ['pista', 'Pista', 'Grafite e laranja de pista', '#121314', '#1d2023', '#ff5a1f', '#f4f1ec', 'Barlow Condensed'],
  ['noite', 'Noite', 'Preto e verde-limão neon', '#07070c', '#1a1a27', '#c6ff3d', '#f1f1f7', 'Inter'],
  ['grafite', 'Grafite', 'Preto e branco minimalista', '#0c0c0c', '#151515', '#fafafa', '#fafafa', 'Inter'],
  ['brisa', 'Brisa', 'Claro e turquesa', '#eef5f6', '#ffffff', '#0aa5a5', '#0b2b33', 'Inter'],
  ['gibi', 'Gibi', 'Desenho, contorno grosso', '#fff6d6', '#ff5da2', '#3a86ff', '#161616', 'Fredoka'],
  ['doce', 'Doce', 'Pastel, rosa e lilás', '#fdeef4', '#ffb3d1', '#e85d9c', '#4a2340', 'Fredoka'],
  ['sonho', 'Sonho', 'Céu roxo com estrelas', '#3b2a8f', '#5b3fb8', '#ff9ad5', '#fff', 'Fredoka'],
];
const LAYOUTS = [
  ['', 'Padrão', 'A tela Hoje de sempre'],
  ['bento', 'Bento', 'Grade de blocos, treino logo no começo'],
  ['linha', 'Linha do dia', 'Tudo numa linha do tempo, na ordem do dia'],
  ['trilho', 'Trilho', 'Menu na lateral esquerda'],
  ['cartaz', 'Cartaz', 'O dia gigante na primeira tela, o resto desliza para o lado'],
  ['placar', 'Placar no topo', 'Seus números grandes abrindo a tela'],
];

function aplicarEstilo(k, salvar) {
  if (!ESTILOS.some((x) => x[0] === k)) k = '';
  const d = document.documentElement.dataset;
  if (k) d.estilo = k;
  else delete d.estilo;
  store.set('nx-estilo', k);
  if (salvar) estiloSalvar();
  aplicarTema(store.get('nx-tema') === 'escuro' ? 'escuro' : 'claro');
}
function aplicarLayout(k, salvar) {
  if (!LAYOUTS.some((x) => x[0] === k)) k = '';
  const d = document.documentElement.dataset;
  if (k) d.layout = k;
  else delete d.layout;
  store.set('nx-layout', k);
  if (salvar) estiloSalvar();
  layoutMontar();
}
function estiloSalvar() {
  const d = document.documentElement.dataset;
  if (S.me) {
    S.me.estilo = d.estilo || null;
    S.me.layout = d.layout || null;
  }
  sb.rpc('nx_definir_estilo', { p_estilo: d.estilo || '', p_layout: d.layout || '' }).then(
    () => {},
    () => {},
  );
}
// a escolha salva na conta acompanha a pessoa em qualquer aparelho (chamado depois do login)
function estiloDaConta(m) {
  if (!m) return;
  const d = document.documentElement.dataset;
  if ((m.estilo || '') !== (d.estilo || '')) aplicarEstilo(m.estilo || '');
  if ((m.layout || '') !== (d.layout || '')) aplicarLayout(m.layout || '');
}

/* ---------- Perfil › Aparência ---------- */
// quem já recebeu o tema novo (por enquanto as contas de teste) escolhe entre Nexos 2027 e Nexos 2026
const tema2027On = () => !!(S.user && !S.staff && typeof ORBITA_IDS !== 'undefined' && ORBITA_IDS.includes(S.user.id));
function estilosHTML() {
  const d = document.documentElement.dataset;
  return `<p class="small muted" style="margin-top:16px">Temas</p>
    <div class="ap-estilos" id="estilos">${ESTILOS.filter((x) => x[0] !== 'n2026' || tema2027On())
      .map((x) =>
        x[0] === '' && tema2027On()
          ? ['', 'Nexos 2027', 'O visual novo, em órbita', '#071230', '#17337a', '#7fd4ff', '#ffffff', 'Unbounded']
          : x,
      )
      .map(
        ([k, n, desc, bg, cartao, acc, ink, fonte]) =>
          `<button type="button" data-estilo-k="${k}" class="${(d.estilo || '') === k ? 'on' : ''}"><span class="ape-prev" style="background:${bg};color:${ink}"><i style="background:${cartao}"></i><b style="font-family:'${fonte}',system-ui;color:${ink}">Aa</b><em style="background:${acc}"></em></span><strong>${n}</strong><small>${desc}</small></button>`,
      )
      .join('')}</div>
    <p class="tiny dim" style="margin-top:8px">O tema muda a letra, os cartões e as cores do app inteiro. Com um tema escolhido, as cores dele valem no lugar da paleta.</p>
    <p class="small muted" style="margin-top:16px">Layout da tela Hoje</p>
    <div class="ap-layouts" id="layouts">${LAYOUTS.map(
      ([k, n, desc]) =>
        `<button type="button" data-layout-k="${k}" class="${(d.layout || '') === k ? 'on' : ''}"><span class="apl-ic apl-${k || 'padrao'}"><i></i><i></i><i></i></span><span class="grow"><b>${n}</b><small>${desc}</small></span></button>`,
    ).join('')}</div>`;
}
document.addEventListener('click', (e) => {
  const es = e.target.closest('[data-estilo-k]');
  if (es) {
    aplicarEstilo(es.dataset.estiloK, true);
    // Nexos 2027 liga o visual em órbita; qualquer outro tema (o Nexos 2026 também) volta ao visual de antes
    orbitaAplicar();
    sazonalAplicar();
    document.querySelectorAll('[data-estilo-k]').forEach((x) => x.classList.toggle('on', x === es));
    return;
  }
  const la = e.target.closest('[data-layout-k]');
  if (la) {
    aplicarLayout(la.dataset.layoutK, true);
    document.querySelectorAll('[data-layout-k]').forEach((x) => x.classList.toggle('on', x === la));
    toast(la.dataset.layoutK ? 'Layout trocado. Veja na tela Hoje.' : 'A tela Hoje voltou ao padrão.');
  }
});

/* ---------- layout Cartaz: o que vem depois do treino desliza para o lado ---------- */
function layoutMontar() {
  const app = document.getElementById('app');
  if (!app || !app.querySelector(':scope > .hoje-hero')) return;
  const car = app.querySelector(':scope > .nx-car');
  if (document.documentElement.dataset.layout !== 'cartaz' || innerWidth > 760) {
    // saiu do Cartaz: devolve os cartões para a tela de sempre na próxima abertura da tela Hoje
    if (car) {
      car.remove();
      const l = app.querySelector(':scope > .nx-car-lbl');
      if (l) l.remove();
      if (location.hash === '#/' || location.hash === '' || location.hash === '#/hoje') router();
    }
    return;
  }
  if (car) return;
  const c = document.createElement('div');
  c.className = 'nx-car';
  ['#calor-hoje', '#agua-slot-m', '#medit-hoje', '#meta-hoje', '#rec-box', '.hoje-tiles > a', '.semana-comp'].forEach(
    (s) => app.querySelectorAll(s).forEach((el) => c.appendChild(el)),
  );
  const l = document.createElement('p');
  l.className = 'sec-lbl nx-car-lbl';
  l.textContent = 'Seu dia';
  app.appendChild(l);
  app.appendChild(c);
}

/* ---------- título que encolhe no topo ao rolar e fundo em outra velocidade (só com tema) ---------- */
let nxMini = null,
  nxAlvo = null;
function estiloRolar() {
  const d = document.documentElement;
  const y = scrollY;
  // no computador o tema muda só cor e letra: nada de efeito de rolagem
  // o Nexos 2026 é o visual de antes, sem efeito de rolagem
  if (!d.dataset.estilo || d.dataset.estilo === 'n2026' || innerWidth >= 1100) {
    d.style.removeProperty('--py');
    // sem tema, o título pequeno sai da página (senão ficava solto no topo depois de trocar de tema)
    if (nxMini) {
      nxMini.remove();
      nxMini = null;
    }
    if (nxAlvo) nxAlvo.style.cssText = '';
    return;
  }
  d.style.setProperty('--py', Math.min(600, y).toFixed(0));
  if (!nxMini) {
    nxMini = document.createElement('div');
    nxMini.className = 'nx-mini';
    nxMini.setAttribute('aria-hidden', 'true');
    document.body.appendChild(nxMini);
  }
  if (!nxAlvo || !nxAlvo.isConnected) {
    nxAlvo = document.querySelector('#app .hoje-hero h1, #app > .h1, #app .sec-tit .h2');
    if (nxAlvo) nxMini.textContent = nxAlvo.textContent.replace(/\s+/g, ' ').trim();
  }
  if (!nxAlvo) return nxMini.classList.remove('on');
  const k = Math.min(1, y / 90);
  nxAlvo.style.transform = `translate3d(0,${(y * 0.25).toFixed(1)}px,0) scale(${(1 - k * 0.06).toFixed(3)})`;
  nxAlvo.style.transformOrigin = 'left center';
  nxAlvo.style.opacity = (1 - k).toFixed(2);
  nxMini.classList.toggle('on', y > 70);
}
// um cálculo por quadro, no máximo (rolar não pode pesar no aparelho)
let estiloQ = 0;
addEventListener(
  'scroll',
  () => {
    if (estiloQ) return;
    estiloQ = requestAnimationFrame(() => {
      estiloQ = 0;
      estiloRolar();
    });
  },
  { passive: true },
);
addEventListener('resize', () => estiloRolar(), { passive: true });
let estiloT = 0;
new MutationObserver(() => {
  clearTimeout(estiloT);
  estiloT = setTimeout(() => {
    nxAlvo = null;
    estiloRolar();
    layoutMontar();
  }, 60);
}).observe(document.getElementById('app') || document.body, { childList: true });
