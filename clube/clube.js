/* Clube de Leitura Nexos: app de leitura (membros e mediadora). Arquivo único, sem build. */
'use strict';
const SUPABASE_URL = 'https://gbcshtmesawpokuwiaxb.supabase.co';
const SUPABASE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdiY3NodG1lc2F3cG9rdXdpYXhiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0MDg2MjYsImV4cCI6MjEwODk4NDYyNn0.ZR4vHBDAa_yMA8pSCWUriKAoh8OsEUKXO7WgZnR89Ak';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'nexos-clube-auth' },
});
const C = { user: null, eu: null, cache: {} };
const $app = document.getElementById('app');
const $nav = document.getElementById('nav');
const $folha = document.getElementById('folha');

/* ---------- utilidades ---------- */
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const guardar = {
  get: (k, d) => {
    try {
      const v = localStorage.getItem('clube-' + k);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem('clube-' + k, JSON.stringify(v));
    } catch {}
  },
};
let avisoT = 0;
function aviso(t, erro) {
  const a = document.getElementById('aviso');
  a.textContent = t;
  a.className = 'on' + (erro ? ' erro' : '');
  clearTimeout(avisoT);
  avisoT = setTimeout(() => (a.className = ''), 2800);
}
function abrirFolha(html, montar) {
  $folha.innerHTML = `<div role="dialog" aria-modal="true"><div class="alca"></div>${html}</div>`;
  $folha.hidden = false;
  $folha.onclick = (e) => {
    if (e.target === $folha || e.target.closest('[data-fechar]')) fecharFolha();
  };
  if (montar) montar($folha.firstElementChild);
}
function fecharFolha() {
  $folha.hidden = true;
  $folha.innerHTML = '';
}
const hojeISO = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // dia em Brasília
const mesISO = (d = hojeISO()) => d.slice(0, 7);
const MESES = 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ');
const nomeMes = (m) => MESES[+m.slice(5, 7) - 1];
const primeiroNome = (n) =>
  String(n || '')
    .trim()
    .split(/\s+/)[0] || '';
const fem = () => (C.eu && C.eu.prefs && C.eu.prefs.trato) === 'a';
const minTxt = (s) => {
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) : ''}`;
};
const ICONES = {
  inicio: '<path d="M4 10.5 12 4l8 6.5V20h-5v-6h-6v6H4z"/>',
  biblioteca: '<path d="M5 4h4v16H5zM10 4h4v16h-4zM15.5 5l3.5-.8 3 15.6-3.5.8z"/>',
  clube:
    '<circle cx="9" cy="9" r="3.2"/><circle cx="17" cy="10" r="2.6"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M14.5 15.4c.8-.6 1.6-.9 2.5-.9 2.2 0 3.7 1.5 4 4.5"/>',
  voce: '<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6"/>',
  voltar: '<path d="M15 5l-7 7 7 7"/>',
  aa: '<path d="M3 18 8 6l5 12M4.6 14h6.8M14.5 18l3.2-8 3.3 8M15.7 15.4h4"/>',
  lista: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONES[n]}</svg>`;
const marca = () => '<div class="marca"><img src="img/icone.png" alt="">Clube de Leitura Nexos</div>';

/* emoções do capítulo: emoji e cor de cada uma */
const EMOCOES = [
  ['impactado', 'Impactado', 'Impactada', '😮', '#e4572e'],
  ['emocionado', 'Emocionado', 'Emocionada', '🥹', '#f3a712'],
  ['angustiado', 'Angustiado', 'Angustiada', '😰', '#6c5b7b'],
  ['nervoso', 'Nervoso', 'Nervosa', '😬', '#c06c84'],
  ['com_raiva', 'Com raiva', 'Com raiva', '😤', '#b3261e'],
  ['triste', 'Triste', 'Triste', '😢', '#355c7d'],
  ['coracao_partido', 'De coração partido', 'De coração partido', '💔', '#8e2c48'],
  ['rindo', 'Rindo', 'Rindo', '😂', '#f9c80e'],
  ['feliz', 'Feliz', 'Feliz', '😊', '#ffb347'],
  ['apaixonado', 'Apaixonado', 'Apaixonada', '😍', '#e75480'],
  ['em_paz', 'Em paz', 'Em paz', '😌', '#7fb77e'],
  ['pensativo', 'Pensativo', 'Pensativa', '🤔', '#5c8aa8'],
  ['curioso', 'Curioso', 'Curiosa', '🧐', '#2a9d8f'],
  ['surpreso', 'Surpreso', 'Surpresa', '😲', '#ff8c42'],
  ['chocado', 'Chocado', 'Chocada', '😱', '#d1495b'],
  ['desconfiado', 'Desconfiado', 'Desconfiada', '🤨', '#8d6e63'],
  ['confuso', 'Confuso', 'Confusa', '😵‍💫', '#9e9e9e'],
  ['com_medo', 'Com medo', 'Com medo', '😨', '#4a4e69'],
  ['ansioso', 'Ansioso', 'Ansiosa', '😟', '#9a8c98'],
  ['empolgado', 'Empolgado', 'Empolgada', '🔥', '#ef6f2e'],
  ['inspirado', 'Inspirado', 'Inspirada', '✨', '#c9a227'],
  ['nostalgico', 'Nostálgico', 'Nostálgica', '🥲', '#a98467'],
  ['comovido', 'Comovido', 'Comovida', '🫶', '#d8829d'],
  ['indignado', 'Indignado', 'Indignada', '😠', '#9b2226'],
  ['aliviado', 'Aliviado', 'Aliviada', '😮‍💨', '#94d2bd'],
  ['revoltado', 'Revoltado', 'Revoltada', '🤬', '#6a040f'],
  ['encantado', 'Encantado', 'Encantada', '🤩', '#f4a261'],
  ['melancolico', 'Melancólico', 'Melancólica', '🌧️', '#577590'],
  ['entediado', 'Entediado', 'Entediada', '😴', '#adb5bd'],
  ['tenso', 'Tenso', 'Tensa', '😣', '#7b2cbf'],
];
const emoNome = (e) => (fem() ? e[2] : e[1]);
const EMO = Object.fromEntries(EMOCOES.map((e) => [e[0], e]));

/* ---------- entrar ---------- */
function viewEntrar(modo = 'entrar') {
  document.body.classList.remove('lendo');
  $nav.hidden = true;
  const cad = modo === 'criar';
  $app.innerHTML = `<div style="padding-top:28px">${marca()}
    <h1 class="h1" style="margin-top:36px">${cad ? 'Criar conta' : modo === 'esqueci' ? 'Esqueci a senha' : 'Entrar'}</h1>
    <p class="lbl" style="margin-top:8px">${cad ? 'Aluno da Nexos entra de graça com o e-mail que usa no app da assessoria.' : modo === 'esqueci' ? 'Mandamos um link para você criar uma senha nova.' : 'Aluno da Nexos usa o mesmo e-mail e senha do app da assessoria.'}</p>
    <form id="f-ent" style="margin-top:12px">
      ${cad ? '<label class="campo"><span>Seu nome</span><input name="nome" autocomplete="name" required minlength="2"></label>' : ''}
      <label class="campo"><span>E-mail</span><input name="email" type="email" autocomplete="email" required></label>
      ${modo === 'esqueci' ? '' : `<label class="campo"><span>Senha</span><input name="senha" type="password" autocomplete="${cad ? 'new-password' : 'current-password'}" required minlength="8"></label>`}
      ${cad ? '<label class="campo"><span>Como prefere ser chamado no app</span><select name="trato"><option value="a">Leitora</option><option value="o">Leitor</option></select></label>' : ''}
      <button class="btn bloco" style="margin-top:22px">${cad ? 'Criar conta' : modo === 'esqueci' ? 'Mandar o link' : 'Entrar'}</button>
    </form>
    <div style="margin-top:22px;display:flex;flex-direction:column;gap:14px;align-items:flex-start">
      ${modo !== 'entrar' ? '<button class="link" data-m="entrar">Já tenho conta</button>' : '<button class="link" data-m="criar">Criar conta</button><button class="link" data-m="esqueci">Esqueci a senha</button>'}
    </div></div>`;
  $app.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => viewEntrar(b.dataset.m)));
  const f = document.getElementById('f-ent');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const b = f.querySelector('button');
    b.disabled = true;
    const email = f.email.value.trim().toLowerCase();
    let r;
    if (modo === 'esqueci') {
      r = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/clube/' });
      b.disabled = false;
      if (r.error) return aviso('Não foi possível mandar agora. Tente de novo.', true);
      return aviso('Pronto. Confira o seu e-mail.');
    }
    if (cad) {
      guardar.set('trato', f.trato.value);
      guardar.set('nome', f.nome.value.trim());
      r = await sb.auth.signUp({
        email,
        password: f.senha.value,
        options: { data: { nome: f.nome.value.trim() }, emailRedirectTo: location.origin + '/clube/' },
      });
      if (!r.error && !r.data.session) {
        b.disabled = false;
        return aviso('Conta criada. Confirme pelo link que chegou no seu e-mail.');
      }
    } else r = await sb.auth.signInWithPassword({ email, password: f.senha.value });
    b.disabled = false;
    if (r.error)
      return aviso(
        /registered|already/i.test(r.error.message)
          ? 'Esse e-mail já tem conta. Toque em "Já tenho conta".'
          : /Invalid login/i.test(r.error.message)
            ? 'E-mail ou senha não conferem.'
            : 'Não foi possível entrar agora. Tente de novo.',
        true,
      );
    iniciar();
  };
}

function viewPendente() {
  $nav.hidden = true;
  $app.innerHTML = `<div style="padding-top:28px">${marca()}
    <h1 class="h1" style="margin-top:36px">Sua conta está criada</h1>
    <p style="margin-top:12px;color:var(--mid)">Para quem não é aluno da Nexos, o Clube funciona com a assinatura do aplicativo, de R$ 30 por mês. O pagamento abre aqui mesmo a partir de 10 de janeiro.</p>
    <p style="margin-top:12px;color:var(--mid)">Se você é aluno da Nexos, entre com o mesmo e-mail do app da assessoria.</p>
    <button class="btn claro" id="sair" style="margin-top:28px">Sair</button></div>`;
  document.getElementById('sair').onclick = sair;
}
async function sair() {
  await sb.auth.signOut();
  C.user = C.eu = null;
  C.cache = {};
  viewEntrar();
}

/* ---------- dados ---------- */
async function livroDoMes() {
  if (C.cache.mes !== undefined) return C.cache.mes;
  const { data } = await sb
    .from('clube_livro_mes')
    .select('mes,encontro_em,nota,livro:clube_livros(*)')
    .gte('mes', mesISO())
    .order('mes')
    .limit(1);
  return (C.cache.mes = (data || [])[0] || null);
}
async function minhasSessoes(desde) {
  const { data } = await sb
    .from('clube_sessoes')
    .select('dia,segundos,modo,metros,ref')
    .eq('user_id', C.user.id)
    .gte('dia', desde)
    .order('dia');
  return data || [];
}
async function estante() {
  const { data } = await sb
    .from('clube_leituras')
    .select('*')
    .eq('user_id', C.user.id)
    .order('atualizado_em', { ascending: false });
  return data || [];
}
// semanas seguidas com leitura (a semana começa no domingo); vale até a semana passada se esta ainda não teve leitura
function semanasSeguidas(dias) {
  const sem = new Set(
    dias.map((d) => {
      const t = new Date(d + 'T12:00:00Z');
      t.setUTCDate(t.getUTCDate() - t.getUTCDay());
      return t.toISOString().slice(0, 10);
    }),
  );
  const t = new Date(hojeISO() + 'T12:00:00Z');
  t.setUTCDate(t.getUTCDate() - t.getUTCDay());
  let n = 0;
  if (!sem.has(t.toISOString().slice(0, 10))) t.setUTCDate(t.getUTCDate() - 7);
  while (sem.has(t.toISOString().slice(0, 10))) {
    n++;
    t.setUTCDate(t.getUTCDate() - 7);
  }
  return n;
}
// título pela frequência: dias com leitura nos últimos 30 dias
function tituloLeitor(diasNoMes) {
  const a = fem();
  if (diasNoMes >= 20) return a ? 'Leitora voraz' : 'Leitor voraz';
  if (diasNoMes >= 12) return a ? 'Leitora constante' : 'Leitor constante';
  if (diasNoMes >= 5) return 'Pegando o ritmo';
  return 'Começando o hábito';
}
const capaHTML = (l, w = 104) => {
  const h = Math.round(w * 1.5);
  if (l.capa_url)
    return `<div class="capa foto" style="width:${w}px;height:${h}px;background-image:url('${esc(l.capa_url)}')"></div>`;
  return `<div class="capa" style="width:${w}px;height:${h}px;background-color:${esc(l.cor || '#3b2a20')};${w < 70 ? 'padding:6px 5px' : ''}"><b style="${w < 70 ? 'font-size:9px' : ''}">${esc(l.titulo)}</b><span style="${w < 70 ? 'font-size:6px' : ''}">${esc(l.autor)}</span></div>`;
};

/* ---------- telas ---------- */
function navegar(aba) {
  $nav.hidden = false;
  $nav.innerHTML = [
    ['inicio', '#/', 'Início'],
    ['biblioteca', '#/biblioteca', 'Biblioteca'],
    ['clube', '#/clube', 'Clube'],
    ['voce', '#/voce', 'Você'],
  ]
    .map(([k, h, t]) => `<a href="${h}" class="${k === aba ? 'on' : ''}">${ic(k)}${t}</a>`)
    .join('');
}
const saudacao = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
};

async function viewInicio() {
  navegar('inicio');
  $app.innerHTML = `${marca()}<div class="carregando" style="position:static;padding:60px 0">Carregando…</div>`;
  const ano = hojeISO().slice(0, 4);
  const [mes, est, ses] = await Promise.all([livroDoMes(), estante(), minhasSessoes(`${ano}-01-01`)]);
  const lendo = est.find((l) => l.status === 'lendo');
  const hoje = ses.filter((s) => s.dia === hojeISO()).reduce((a, s) => a + s.segundos, 0);
  const seq = semanasSeguidas([...new Set(ses.map((s) => s.dia))]);
  const lidos = est.filter((l) => l.status === 'lido' && (l.terminado_em || '').startsWith(ano)).length;
  const meta = C.eu.meta_ano;
  let lendoHTML = '';
  if (lendo) {
    const cat =
      lendo.origem === 'clube'
        ? (await sb.from('clube_livros').select('*').eq('id', lendo.ref).maybeSingle()).data
        : null;
    const temAudio = cat && (cat.audio || []).length;
    lendoHTML = `<div class="row" style="margin-top:20px;align-items:flex-start">${capaHTML(cat || lendo)}
      <div class="grow" style="padding-top:4px"><div class="serif" style="font-weight:600;font-size:17px">${esc(lendo.titulo)}</div><div class="lbl" style="margin-top:2px">${esc(lendo.autor)}</div>
      <div class="bar" style="margin-top:20px"><i style="width:${Math.round(lendo.progresso * 100)}%"></i></div>
      <div class="lbl" style="margin-top:8px">${lendo.capitulo ? esc(lendo.capitulo) + ' · ' : ''}${Math.round(lendo.progresso * 100)}%</div>
      <div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap"><a class="btn" href="#/ler/${lendo.origem}/${lendo.ref}">Ler</a>${temAudio ? `<a class="btn claro" href="#/ouvir/${lendo.ref}">Ouvir</a>` : ''}</div></div></div>`;
  } else
    lendoHTML = `<p class="lbl" style="margin-top:14px">Você ainda não começou nenhum livro.</p><a class="btn" href="#/biblioteca" style="margin-top:16px">Escolher um livro</a>`;
  const mesHTML = mes
    ? `<div class="hr"></div><div class="lbl">Livro do mês · ${nomeMes(mes.mes)}</div>
      <a class="row" href="#/livro/${mes.livro.id}" style="margin-top:12px;text-decoration:none">${capaHTML(mes.livro, 58)}
      <div class="grow"><div class="serif" style="font-weight:600;font-size:16px">${esc(mes.livro.titulo)}</div><div class="lbl" style="margin-top:2px">${esc(mes.livro.autor)}${mes.livro.pais ? ' · ' + esc(mes.livro.pais) : ''}</div>
      ${mes.encontro_em ? `<div class="lbl" style="margin-top:8px;color:var(--ink)">Encontro em ${new Date(mes.encontro_em).toLocaleString('pt-BR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</div>` : ''}</div></a>`
    : '';
  $app.innerHTML = `${marca()}<div style="margin-top:18px"><div class="lbl">${saudacao()}, ${esc(primeiroNome(C.eu.nome))}</div><h1 class="h1">${lendo ? 'Continuar lendo' : 'Bem-vindo ao Clube'.replace('vindo', fem() ? 'vinda' : 'vindo')}</h1></div>
    ${lendoHTML}${mesHTML}<div class="hr"></div>
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <div><div class="num">${seq}</div><div class="lbl">${seq === 1 ? 'semana seguida' : 'semanas seguidas'}</div></div>
      <div><div class="num">${Math.round(hoje / 60)}<small> min</small></div><div class="lbl">lidos hoje</div></div>
      <div><div class="num">${lidos}${meta ? `<small>/${meta}</small>` : ''}</div><div class="lbl">${meta ? 'meta do ano' : 'livros no ano'}</div></div>
    </div>`;
}

async function viewBiblioteca() {
  navegar('biblioteca');
  $app.innerHTML = `${marca()}<h1 class="h1" style="margin-top:18px">Biblioteca</h1><div class="carregando" style="position:static;padding:40px 0">Carregando…</div>`;
  const [mes, { data: acervo }, { data: meus }] = await Promise.all([
    livroDoMes(),
    sb.from('clube_livros').select('*').order('titulo'),
    sb.from('clube_meus_livros').select('*').order('criado_em', { ascending: false }),
  ]);
  const item = (l, href, sub) =>
    `<a href="${href}">${capaHTML(l, 46)}<div class="grow"><div class="serif" style="font-weight:600">${esc(l.titulo)}</div><div class="lbl">${esc(sub)}</div></div></a>`;
  $app.innerHTML = `${marca()}<h1 class="h1" style="margin-top:18px">Biblioteca</h1>
    ${mes ? `<div class="lbl" style="margin-top:22px">Livro do mês · ${nomeMes(mes.mes)}</div><div class="lista">${item(mes.livro, '#/livro/' + mes.livro.id, mes.livro.autor)}</div>` : ''}
    <div class="row" style="justify-content:space-between;margin-top:26px"><div class="lbl">Meus livros</div><button class="link" id="imp">Importar EPUB</button></div>
    <input type="file" id="arq" accept=".epub,application/epub+zip" hidden>
    <div class="lista">${(meus || []).length ? meus.map((l) => item(l, '#/ler/meu/' + l.id, l.autor || 'Importado por você')).join('') : '<p class="vazio">Os livros que você importar ficam aqui, só para você.</p>'}</div>
    <div class="lbl" style="margin-top:26px">Domínio público</div>
    <div class="lista">${
      (acervo || []).filter((l) => l.dominio_publico && l.epub_url).length
        ? acervo
            .filter((l) => l.dominio_publico && l.epub_url)
            .map((l) => item(l, '#/livro/' + l.id, [l.autor, l.pais].filter(Boolean).join(' · ')))
            .join('')
        : '<p class="vazio">Os clássicos chegam aqui em breve.</p>'
    }</div>`;
  const arq = document.getElementById('arq');
  document.getElementById('imp').onclick = () => arq.click();
  arq.onchange = () => arq.files[0] && importarEpub(arq.files[0]);
}
async function importarEpub(file) {
  if (!/\.epub$/i.test(file.name)) return aviso('Escolha um arquivo .epub.', true);
  if (file.size > 50 * 1024 * 1024) return aviso('O arquivo passa de 50 MB.', true);
  aviso('Importando…');
  let titulo = file.name.replace(/\.epub$/i, ''),
    autor = '';
  try {
    const buf = await file.arrayBuffer();
    const bk = ePub(buf);
    const md = await bk.loaded.metadata;
    titulo = md.title || titulo;
    autor = md.creator || '';
    bk.destroy();
  } catch {
    return aviso('Esse arquivo não abriu como EPUB.', true);
  }
  const caminho = `${C.user.id}/${crypto.randomUUID()}.epub`;
  const up = await sb.storage.from('clube-epub').upload(caminho, file, { contentType: 'application/epub+zip' });
  if (up.error) return aviso('Não foi possível importar agora.', true);
  const { data, error } = await sb.from('clube_meus_livros').insert({ titulo, autor, caminho }).select('id').single();
  if (error) return aviso('Não foi possível importar agora.', true);
  aviso('Livro importado.');
  location.hash = '#/ler/meu/' + data.id;
}

async function viewLivro(id) {
  navegar('biblioteca');
  const { data: l } = await sb.from('clube_livros').select('*').eq('id', id).maybeSingle();
  if (!l) return ($app.innerHTML = '<p class="vazio">Livro não encontrado.</p>');
  const { data: minha } = await sb
    .from('clube_leituras')
    .select('*')
    .eq('user_id', C.user.id)
    .eq('ref', id)
    .maybeSingle();
  $app.innerHTML = `<a href="#/biblioteca" class="lbl row" style="gap:4px;text-decoration:none">${ic('voltar')} Biblioteca</a>
    <div style="display:flex;justify-content:center;margin-top:20px">${capaHTML(l, 140)}</div>
    <h1 class="h1" style="text-align:center;margin-top:20px">${esc(l.titulo)}</h1>
    <p class="lbl" style="text-align:center;margin-top:4px">${esc([l.autor, l.pais, l.ano].filter(Boolean).join(' · '))}</p>
    <div style="display:flex;gap:8px;justify-content:center;margin-top:20px">${l.epub_url ? `<a class="btn" href="#/ler/clube/${l.id}">${minha ? 'Continuar' : 'Começar a ler'}</a>` : '<span class="lbl">O texto deste livro não fica no app. Leia o seu exemplar e registre o progresso aqui.</span>'}</div>
    ${l.sinopse ? `<div class="hr"></div><p class="serif" style="font-size:16px;line-height:1.6">${esc(l.sinopse)}</p>` : ''}
    ${l.contexto ? `<div class="hr"></div><div class="lbl">Época e lugar</div><p style="margin-top:8px;line-height:1.6">${esc(l.contexto)}</p>` : ''}
    ${(l.personagens || []).length ? `<div class="hr"></div><div class="lbl">Personagens</div><div class="lista" style="margin-top:4px">${l.personagens.map((p) => `<div><div class="grow"><b class="serif">${esc(p.nome)}</b><div class="lbl">${esc(p.quem || '')}</div></div></div>`).join('')}</div>` : ''}`;
}

/* ---------- leitor ---------- */
const TEMAS = {
  branco: { bg: '#ffffff', fg: '#1d1d1f' },
  papel: { bg: '#f6f0e4', fg: '#2a2520' },
  noite: { bg: '#111214', fg: '#c9c9cc' },
};
let L = null; // leitura aberta
async function viewLer(origem, id) {
  document.body.classList.add('lendo');
  $nav.hidden = true;
  let titulo = '',
    autor = '',
    pais = null,
    fonte;
  if (origem === 'clube') {
    const { data: l } = await sb.from('clube_livros').select('*').eq('id', id).maybeSingle();
    if (!l || !l.epub_url) return (location.hash = '#/biblioteca');
    ({ titulo, autor, pais } = l);
    fonte = l.epub_url;
  } else {
    const { data: l } = await sb.from('clube_meus_livros').select('*').eq('id', id).maybeSingle();
    if (!l) return (location.hash = '#/biblioteca');
    ({ titulo, autor } = l);
    const { data: blob, error } = await sb.storage.from('clube-epub').download(l.caminho);
    if (error) {
      aviso('Não foi possível abrir o arquivo.', true);
      return (location.hash = '#/biblioteca');
    }
    fonte = await blob.arrayBuffer();
  }
  const { data: minha } = await sb
    .from('clube_leituras')
    .select('*')
    .eq('user_id', C.user.id)
    .eq('ref', id)
    .maybeSingle();
  const pref = Object.assign({ tema: 'branco', tam: 108, fonte: 'Literata', espaco: 1.6 }, guardar.get('leitor', {}));
  $app.innerHTML = `<div class="leitor" id="leitor">
    <div class="leitor-topo"><button id="l-volta" aria-label="Voltar">${ic('voltar')}</button><span class="tit-leitor">${esc(titulo)}</span><button id="l-cap" aria-label="Capítulos">${ic('lista')}</button><button id="l-aa" aria-label="Aparência">${ic('aa')}</button></div>
    <div class="leitor-area"><div id="l-livro" style="position:absolute;inset:0"></div><div class="carregando" id="l-carr">Abrindo o livro…</div>
      <button class="zona" style="left:0" id="l-ant" aria-label="Página anterior"></button><button class="zona" style="right:0" id="l-prox" aria-label="Próxima página"></button></div>
    <div class="leitor-pe"><span id="l-capn"></span><span id="l-pct"></span></div></div>`;
  const book = ePub(fonte, origem === 'clube' ? { openAs: 'epub' } : undefined);
  const rend = book.renderTo('l-livro', {
    width: '100%',
    height: '100%',
    flow: 'paginated',
    spread: 'none',
    allowScriptedContent: false,
  });
  // a letra do app também dentro do livro
  rend.hooks.content.register((ct) => ct.addStylesheet(new URL('leitor-fontes.css', location.href).href));
  L = {
    book,
    rend,
    ref: id,
    origem,
    titulo,
    autor,
    pais,
    minha,
    ativo: 0,
    ultimoToque: Date.now(),
    capAtual: null,
    toc: [],
  };
  aplicarPref(pref);
  await rend.display((minha && minha.posicao) || undefined).catch(() => rend.display());
  document.getElementById('l-carr').remove();
  book.loaded.navigation.then((n) => (L.toc = n.toc || []));
  // posições para a porcentagem: gera aos poucos, sem travar a leitura
  book.ready
    .then(() => book.locations.generate(1600))
    .then(() => mostrarPosicao(rend.currentLocation()))
    .catch(() => {});
  rend.on('relocated', (loc) => {
    L.ultimoToque = Date.now();
    mostrarPosicao(loc);
  });
  rend.on('keyup', teclas);
  document.addEventListener('keyup', teclas);
  document.getElementById('l-ant').onclick = () => rend.prev();
  document.getElementById('l-prox').onclick = () => rend.next();
  document.getElementById('l-volta').onclick = () =>
    fecharLeitor().then(() => (history.length > 1 ? history.back() : (location.hash = '#/')));
  document.getElementById('l-aa').onclick = () => folhaAparencia(pref);
  document.getElementById('l-cap').onclick = folhaCapitulos;
  // cronômetro: conta só com a tela aberta e com algum toque nos últimos 3 minutos
  L.timer = setInterval(() => {
    if (document.visibilityState === 'visible' && Date.now() - L.ultimoToque < 180000) L.ativo++;
    if (L.ativo >= 60) salvarSessao();
  }, 1000);
}
function teclas(e) {
  if (!L) return;
  if (e.key === 'ArrowRight') L.rend.next();
  if (e.key === 'ArrowLeft') L.rend.prev();
}
function aplicarPref(p) {
  const t = TEMAS[p.tema] || TEMAS.branco;
  const el = document.getElementById('leitor');
  el.style.setProperty('--lbg', t.bg);
  el.style.setProperty('--lfg', t.fg);
  document.querySelector('meta[name=theme-color]').content = t.bg;
  L.rend.themes.default({
    body: {
      background: t.bg + ' !important',
      color: t.fg + ' !important',
      'font-family':
        (p.fonte === 'dislexia' ? 'Verdana, Tahoma, sans-serif' : "'Literata', Georgia, serif") + ' !important',
      'line-height': p.espaco + ' !important',
      padding: '0 6px !important',
    },
    'p,div,span,li': { 'line-height': p.espaco + ' !important', color: t.fg + ' !important' },
    a: { color: t.fg + ' !important' },
  });
  L.rend.themes.fontSize(p.tam + '%');
}
function folhaAparencia(p) {
  abrirFolha(
    `<div class="h2">Aparência</div>
    <div class="lbl" style="margin-top:18px">Fundo</div><div class="seg" style="margin-top:8px" data-k="tema">${[
      ['branco', 'Branco'],
      ['papel', 'Papel'],
      ['noite', 'Noite'],
    ]
      .map(([v, t]) => `<button data-v="${v}" class="${p.tema === v ? 'on' : ''}">${t}</button>`)
      .join('')}</div>
    <div class="lbl" style="margin-top:18px">Letra</div><div class="seg" style="margin-top:8px" data-k="fonte">${[
      ['Literata', 'Literata'],
      ['dislexia', 'Mais legível'],
    ]
      .map(([v, t]) => `<button data-v="${v}" class="${p.fonte === v ? 'on' : ''}">${t}</button>`)
      .join('')}</div>
    <div class="lbl" style="margin-top:18px">Tamanho</div><div class="row" style="margin-top:8px"><button class="btn claro" data-tam="-8">A−</button><span class="grow" style="text-align:center" id="tam">${p.tam}%</span><button class="btn claro" data-tam="8">A+</button></div>
    <div class="lbl" style="margin-top:18px">Espaço entre linhas</div><div class="seg" style="margin-top:8px" data-k="espaco">${[
      [1.4, 'Justo'],
      [1.6, 'Normal'],
      [1.9, 'Amplo'],
    ]
      .map(([v, t]) => `<button data-v="${v}" class="${+p.espaco === v ? 'on' : ''}">${t}</button>`)
      .join('')}</div>
    <button class="btn bloco" data-fechar style="margin-top:24px">Pronto</button>`,
    (r) => {
      r.querySelectorAll('.seg').forEach((s) =>
        s.addEventListener('click', (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          p[s.dataset.k] = s.dataset.k === 'espaco' ? +b.dataset.v : b.dataset.v;
          s.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
          aplicarPref(p);
          guardar.set('leitor', p);
        }),
      );
      r.querySelectorAll('[data-tam]').forEach(
        (b) =>
          (b.onclick = () => {
            p.tam = Math.max(80, Math.min(180, p.tam + +b.dataset.tam));
            r.querySelector('#tam').textContent = p.tam + '%';
            aplicarPref(p);
            guardar.set('leitor', p);
          }),
      );
    },
  );
}
function folhaCapitulos() {
  const lin = (it, n = 0) =>
    `<button style="display:block;width:100%;text-align:left;padding:12px 0 12px ${n * 16}px;border-bottom:1px solid var(--line)" data-h="${esc(it.href)}">${esc(it.label.trim())}</button>${(it.subitems || []).map((s) => lin(s, n + 1)).join('')}`;
  abrirFolha(
    `<div class="h2">Capítulos</div><div style="margin-top:10px">${L.toc.map((t) => lin(t)).join('') || '<p class="vazio">Este livro não tem sumário.</p>'}</div>`,
    (r) =>
      r.querySelectorAll('[data-h]').forEach(
        (b) =>
          (b.onclick = () => {
            fecharFolha();
            L.rend.display(b.dataset.h);
          }),
      ),
  );
}
function nomeCapitulo(href) {
  const base = String(href || '').split('#')[0];
  let achou = null;
  const busca = (lista) =>
    lista.forEach((t) => {
      if (String(t.href).split('#')[0] === base && !achou) achou = t.label.trim();
      busca(t.subitems || []);
    });
  busca(L.toc);
  return achou;
}
function mostrarPosicao(loc) {
  if (!L || !loc || !loc.start) return;
  const pct = L.book.locations.length() ? L.book.locations.percentageFromCfi(loc.start.cfi) : null;
  const cap = nomeCapitulo(loc.start.href);
  const capEl = document.getElementById('l-capn'),
    pctEl = document.getElementById('l-pct');
  if (capEl) capEl.textContent = cap || '';
  if (pctEl && pct != null) pctEl.textContent = Math.round(pct * 100) + '%';
  // terminou um capítulo indo para a frente: pergunta como a pessoa ficou
  if (L.capAtual && L.capAtual.href !== loc.start.href && loc.start.index > L.capAtual.index && L.capAtual.nome)
    folhaEmocoes(L.capAtual.nome);
  L.capAtual = { href: loc.start.href, index: loc.start.index, nome: cap };
  L.pos = { cfi: loc.start.cfi, pct, cap };
  clearTimeout(L.salvaT);
  L.salvaT = setTimeout(salvarProgresso, 1500);
}
async function salvarProgresso() {
  if (!L || !L.pos) return;
  const fim = L.pos.pct != null && L.pos.pct >= 0.995;
  const row = {
    ref: L.ref,
    origem: L.origem,
    titulo: L.titulo,
    autor: L.autor,
    pais: L.pais,
    posicao: L.pos.cfi,
    capitulo: L.pos.cap,
    atualizado_em: new Date().toISOString(),
    status: fim ? 'lido' : 'lendo',
  };
  if (L.pos.pct != null) row.progresso = Math.round(L.pos.pct * 1000) / 1000;
  if (fim && !(L.minha && L.minha.terminado_em)) row.terminado_em = new Date().toISOString();
  if (L.minha && L.minha.status === 'lido') row.status = 'lido';
  const { data } = await sb.from('clube_leituras').upsert(row).select('*').single();
  if (data) {
    const acabou = fim && !(L.minha && L.minha.status === 'lido');
    L.minha = data;
    if (acabou) setTimeout(() => folhaTerminou(), 600);
  }
}
async function salvarSessao() {
  if (!L || L.ativo < 20) return;
  const s = L.ativo;
  L.ativo = 0;
  await sb.from('clube_sessoes').insert({ ref: L.ref, segundos: s, modo: 'ler' });
}
async function fecharLeitor() {
  if (!L) return;
  clearInterval(L.timer);
  document.removeEventListener('keyup', teclas);
  await Promise.all([salvarSessao(), salvarProgresso()]).catch(() => {});
  try {
    L.book.destroy();
  } catch {}
  L = null;
  document.body.classList.remove('lendo');
  document.querySelector('meta[name=theme-color]').content = '#ffffff';
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && L) {
    salvarSessao();
    salvarProgresso();
  }
});

/* emoções no fim do capítulo: por emoji ou por cor, com comentário opcional */
async function folhaEmocoes(capitulo) {
  const ref = L.ref;
  const { data: ja } = await sb
    .from('clube_emocoes')
    .select('id')
    .eq('user_id', C.user.id)
    .eq('ref', ref)
    .eq('capitulo', capitulo)
    .maybeSingle();
  if (ja || !$folha.hidden) return;
  let modo = guardar.get('modo-emo', 'emoji');
  const sel = new Set();
  const chips = () =>
    EMOCOES.map(
      (e) =>
        `<button class="chip ${sel.has(e[0]) ? 'on' : ''}" data-e="${e[0]}">${modo === 'emoji' ? e[3] : `<span class="dot" style="background:${e[4]}"></span>`} ${esc(emoNome(e))}</button>`,
    ).join('');
  abrirFolha(
    `<div class="lbl">Fim de ${esc(capitulo)}</div><div class="h2" style="font-size:24px;margin-top:4px">Como você ficou?</div>
    <div class="seg" style="margin:16px 0" id="em-modo"><button data-v="emoji" class="${modo === 'emoji' ? 'on' : ''}">Emoji</button><button data-v="cor" class="${modo === 'cor' ? 'on' : ''}">Cor</button></div>
    <div class="chips" id="em-chips">${chips()}</div>
    <label class="campo"><span>Quer escrever algo sobre o capítulo?</span><textarea id="em-txt" rows="3" maxlength="600"></textarea></label>
    <div style="display:flex;gap:10px;margin-top:18px"><button class="btn grow" id="em-ok">Salvar</button><button class="btn claro" data-fechar>Agora não</button></div>`,
    (r) => {
      r.querySelector('#em-modo').onclick = (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        modo = b.dataset.v;
        guardar.set('modo-emo', modo);
        r.querySelectorAll('#em-modo button').forEach((x) => x.classList.toggle('on', x === b));
        r.querySelector('#em-chips').innerHTML = chips();
      };
      r.querySelector('#em-chips').onclick = (e) => {
        const b = e.target.closest('[data-e]');
        if (!b) return;
        sel.has(b.dataset.e) ? sel.delete(b.dataset.e) : sel.add(b.dataset.e);
        b.classList.toggle('on');
      };
      r.querySelector('#em-ok').onclick = async () => {
        if (!sel.size) return aviso('Escolha pelo menos uma emoção.', true);
        const { error } = await sb
          .from('clube_emocoes')
          .upsert(
            { ref, capitulo, emocoes: [...sel], comentario: r.querySelector('#em-txt').value.trim() || null },
            { onConflict: 'user_id,ref,capitulo' },
          );
        if (error) return aviso('Não foi possível salvar agora.', true);
        fecharFolha();
        aviso('Guardado no seu mapa de emoções.');
      };
    },
  );
}
function folhaTerminou() {
  abrirFolha(
    `<div class="h2" style="font-size:24px">Você terminou ${esc(L ? L.titulo : 'o livro')}</div>
    <p class="lbl" style="margin-top:6px">Que nota você dá?</p>
    <div class="row" style="margin-top:12px;gap:6px" id="nota">${[1, 2, 3, 4, 5].map((n) => `<button class="btn claro" data-n="${n}" style="min-width:46px">${n}</button>`).join('')}</div>
    <label class="campo"><span>Sua resenha (a turma vê)</span><textarea id="res" rows="4" maxlength="2000"></textarea></label>
    <button class="btn bloco" id="res-ok" style="margin-top:18px">Salvar</button>`,
    (r) => {
      let nota = null;
      r.querySelector('#nota').onclick = (e) => {
        const b = e.target.closest('[data-n]');
        if (!b) return;
        nota = +b.dataset.n;
        r.querySelectorAll('[data-n]').forEach((x) => {
          const on = +x.dataset.n <= nota;
          x.style.background = on ? 'var(--ink)' : '#fff';
          x.style.color = on ? '#fff' : 'var(--ink)';
        });
      };
      r.querySelector('#res-ok').onclick = async () => {
        const ref = L ? L.ref : null;
        if (!ref) return fecharFolha();
        await sb
          .from('clube_leituras')
          .update({ nota, resenha: r.querySelector('#res').value.trim() || null })
          .eq('user_id', C.user.id)
          .eq('ref', ref);
        fecharFolha();
        aviso('Resenha guardada.');
      };
    },
  );
}

/* ---------- clube (turma) ---------- */
async function viewClube() {
  navegar('clube');
  $app.innerHTML = `${marca()}<h1 class="h1" style="margin-top:18px">Clube</h1><div class="carregando" style="position:static;padding:40px 0">Carregando…</div>`;
  const mes = await livroDoMes();
  let turmaHTML = '<p class="vazio">O livro do mês aparece aqui assim que a mediadora escolher.</p>';
  if (mes) {
    const [{ data: leit }, { data: emos }] = await Promise.all([
      sb.from('clube_leituras').select('user_id,progresso,status').eq('ref', mes.livro.id),
      sb.from('clube_emocoes').select('emocoes').eq('ref', mes.livro.id),
    ]);
    const n = (leit || []).length;
    const media = n ? Math.round(((leit || []).reduce((a, l) => a + (l.progresso || 0), 0) / n) * 100) : 0;
    const cont = {};
    (emos || []).forEach((e) => e.emocoes.forEach((k) => (cont[k] = (cont[k] || 0) + 1)));
    const top = Object.entries(cont)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    turmaHTML = `<div class="lbl">Livro do mês · ${nomeMes(mes.mes)}</div>
      <div class="row" style="margin-top:12px">${capaHTML(mes.livro, 58)}<div class="grow"><div class="serif" style="font-weight:600;font-size:16px">${esc(mes.livro.titulo)}</div><div class="lbl">${esc(mes.livro.autor)}</div></div></div>
      <div class="grid2" style="margin-top:22px"><div><div class="num">${n}</div><div class="lbl">${n === 1 ? 'pessoa lendo' : 'pessoas lendo'}</div></div><div><div class="num">${media}%</div><div class="lbl">média da turma</div></div></div>
      ${top.length ? `<div class="hr"></div><div class="lbl">O que a turma está sentindo</div><div class="chips" style="margin-top:12px">${top.map(([k, q]) => `<span class="chip">${EMO[k] ? EMO[k][3] + ' ' + esc(emoNome(EMO[k])) : esc(k)} <b>${q}</b></span>`).join('')}</div>` : ''}`;
  }
  $app.innerHTML = `${marca()}<h1 class="h1" style="margin-top:18px">Clube</h1><div style="margin-top:22px">${turmaHTML}</div>`;
}

/* ---------- você (estatísticas) ---------- */
async function viewVoce(mesVer) {
  navegar('voce');
  const mes = mesVer || mesISO();
  const ano = mes.slice(0, 4);
  const [ses, est] = await Promise.all([minhasSessoes(`${+ano - 1}-12-01`), estante()]);
  const porDia = {};
  ses.forEach((s) => (porDia[s.dia] = (porDia[s.dia] || 0) + s.segundos));
  const dias = Object.keys(porDia);
  const [y, m] = mes.split('-').map(Number);
  const nDias = new Date(y, m, 0).getDate();
  const ini = new Date(y, m - 1, 1).getDay();
  const doMes = dias.filter((d) => d.startsWith(mes));
  const segMes = doMes.reduce((a, d) => a + porDia[d], 0);
  const ult30 = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const titulo = tituloLeitor(dias.filter((d) => d >= ult30).length);
  const lidosAno = est.filter((l) => l.status === 'lido' && (l.terminado_em || '').startsWith(ano));
  const paises = new Set(est.filter((l) => l.status === 'lido' && l.pais).map((l) => l.pais));
  const maxDia = Math.max(1800, ...doMes.map((d) => porDia[d]));
  let cal = '';
  for (let i = 0; i < ini; i++) cal += '<i style="background:none"></i>';
  for (let d = 1; d <= nDias; d++) {
    const k = `${mes}-${String(d).padStart(2, '0')}`;
    const s = porDia[k] || 0;
    const a = s ? 0.25 + 0.75 * Math.min(1, s / maxDia) : 0;
    cal += `<i title="${d}: ${s ? minTxt(s) : 'sem leitura'}" style="background:${s ? `rgba(11,35,82,${a.toFixed(2)})` : 'var(--wash)'};${k === hojeISO() ? 'outline:1.5px solid var(--ink);outline-offset:1px' : ''}"></i>`;
  }
  const mAnt = new Date(y, m - 2, 1),
    mProx = new Date(y, m, 1);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  $app.innerHTML = `${marca()}<div style="margin-top:18px"><div class="lbl">Suas estatísticas</div><h1 class="h1">${titulo}</h1>
    <div class="lbl" style="margin-top:6px">Você leu em ${doMes.length} ${doMes.length === 1 ? 'dia' : 'dos ' + nDias + ' dias'} de ${nomeMes(mes)}.</div></div>
    <div style="margin-top:22px"><div class="row" style="justify-content:space-between"><b>${nomeMes(mes).replace(/^./, (c) => c.toUpperCase())} ${y}</b><span><button class="link" data-mes="${iso(mAnt)}" aria-label="Mês anterior">‹</button>&nbsp;&nbsp;${mes < mesISO() ? `<button class="link" data-mes="${iso(mProx)}" aria-label="Próximo mês">›</button>` : ''}</span></div>
    <div class="cal" style="margin-top:12px">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => `<span>${d}</span>`).join('')}</div>
    <div class="cal" style="margin-top:8px">${cal}</div></div>
    <div class="hr"></div>
    <div class="grid2">
      <div><div class="num">${semanasSeguidas(dias)}</div><div class="lbl">semanas seguidas</div></div>
      <div><div class="num">${minTxt(segMes)}</div><div class="lbl">de leitura no mês</div></div>
      <div><div class="num">${lidosAno.length}${C.eu.meta_ano ? `<small>/${C.eu.meta_ano}</small>` : ''}</div><div class="lbl">livros em ${ano}</div></div>
      <div><div class="num">${paises.size}</div><div class="lbl">${paises.size === 1 ? 'país visitado' : 'países visitados'}</div></div>
    </div>
    <div class="hr"></div>
    <div class="lista">
      <button id="meta"><div class="grow" style="text-align:left">Meta do ano</div><span class="lbl">${C.eu.meta_ano ? C.eu.meta_ano + ' livros' : 'Definir'}</span></button>
      <button id="trato"><div class="grow" style="text-align:left">Tratamento no app</div><span class="lbl">${fem() ? 'Leitora' : 'Leitor'}</span></button>
      ${C.eu.papel === 'mediadora' ? '<a href="#/mediadora"><div class="grow">Painel da mediadora</div></a>' : ''}
      <button id="sair"><div class="grow" style="text-align:left;color:var(--err)">Sair</div></button>
    </div>`;
  $app.querySelectorAll('[data-mes]').forEach((b) => (b.onclick = () => viewVoce(b.dataset.mes)));
  document.getElementById('sair').onclick = sair;
  document.getElementById('trato').onclick = async () => {
    const prefs = { ...(C.eu.prefs || {}), trato: fem() ? 'o' : 'a' };
    await sb.from('clube_membros').update({ prefs }).eq('user_id', C.user.id);
    C.eu.prefs = prefs;
    viewVoce(mes);
  };
  document.getElementById('meta').onclick = () =>
    abrirFolha(
      `<div class="h2">Meta de ${ano}</div><label class="campo"><span>Quantos livros você quer ler no ano?</span><input id="mt" type="number" inputmode="numeric" min="1" max="365" value="${C.eu.meta_ano || ''}"></label><button class="btn bloco" id="mt-ok" style="margin-top:18px">Salvar</button>`,
      (r) =>
        (r.querySelector('#mt-ok').onclick = async () => {
          const v = Math.round(+r.querySelector('#mt').value) || null;
          await sb.from('clube_membros').update({ meta_ano: v }).eq('user_id', C.user.id);
          C.eu.meta_ano = v;
          fecharFolha();
          viewVoce(mes);
        }),
    );
}

/* ---------- painel da mediadora ---------- */
async function viewMediadora() {
  navegar('voce');
  if (C.eu.papel !== 'mediadora') return (location.hash = '#/');
  const [{ data: membros }, { data: livros }, { data: meses }] = await Promise.all([
    sb.from('clube_membros').select('*').order('criado_em', { ascending: false }),
    sb.from('clube_livros').select('id,titulo,autor').order('titulo'),
    sb
      .from('clube_livro_mes')
      .select('mes,encontro_em,livro:clube_livros(titulo)')
      .order('mes', { ascending: false })
      .limit(12),
  ]);
  const PL = { aluno_nexos: 'Aluno Nexos', assinatura: 'Assinatura', cortesia: 'Cortesia' };
  const ST = { ativo: 'Ativo', pendente: 'Pagamento pendente', inativo: 'Inativo' };
  $app.innerHTML = `<a href="#/voce" class="lbl row" style="gap:4px;text-decoration:none">${ic('voltar')} Você</a>
    <h1 class="h1" style="margin-top:14px">Painel da mediadora</h1>
    <div class="row" style="justify-content:space-between;margin-top:26px"><div class="lbl">Livro do mês</div><button class="link" id="novo-mes">Definir</button></div>
    <div class="lista">${(meses || []).map((x) => `<div><div class="grow"><b class="serif">${esc(x.livro.titulo)}</b><div class="lbl">${nomeMes(x.mes)} de ${x.mes.slice(0, 4)}${x.encontro_em ? ' · encontro em ' + new Date(x.encontro_em).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</div></div></div>`).join('') || '<p class="vazio">Nenhum livro do mês ainda.</p>'}</div>
    <div class="row" style="justify-content:space-between;margin-top:26px"><div class="lbl">Livros do clube</div><button class="link" id="novo-livro">Adicionar</button></div>
    <div class="lista">${(livros || []).map((l) => `<div><div class="grow"><b class="serif">${esc(l.titulo)}</b><div class="lbl">${esc(l.autor)}</div></div></div>`).join('') || '<p class="vazio">Nenhum livro cadastrado.</p>'}</div>
    <div class="lbl" style="margin-top:26px">Membros (${(membros || []).length})</div>
    <div class="lista">${(membros || []).map((x) => `<button data-u="${x.user_id}"><div class="grow" style="text-align:left"><b>${esc(x.nome || 'Sem nome')}</b><div class="lbl">${PL[x.plano]} · ${ST[x.status]}${x.papel === 'mediadora' ? ' · mediadora' : ''}</div></div></button>`).join('')}</div>`;
  document.getElementById('novo-livro').onclick = () =>
    abrirFolha(
      `<div class="h2">Adicionar livro</div><form id="fl">
      <label class="campo"><span>Título</span><input name="titulo" required></label>
      <label class="campo"><span>Autor</span><input name="autor" required></label>
      <div class="grid2" style="row-gap:0"><label class="campo"><span>País</span><input name="pais"></label><label class="campo"><span>Ano</span><input name="ano" type="number" inputmode="numeric"></label></div>
      <label class="campo"><span>Endereço do EPUB (só domínio público)</span><input name="epub_url" type="url" placeholder="https://…"></label>
      <label class="campo"><span>Endereço da capa (opcional)</span><input name="capa_url" type="url"></label>
      <label class="campo"><span>Sinopse</span><textarea name="sinopse" rows="3"></textarea></label>
      <label class="campo"><span>Época e lugar da história</span><textarea name="contexto" rows="3"></textarea></label>
      <label class="row" style="margin-top:14px;gap:10px"><input type="checkbox" name="dp" checked> <span>É de domínio público</span></label>
      <button class="btn bloco" style="margin-top:18px">Salvar</button></form>`,
      (r) =>
        (r.querySelector('#fl').onsubmit = async (e) => {
          e.preventDefault();
          const f = e.target;
          const v = (k) => f[k].value.trim() || null;
          const { error } = await sb.from('clube_livros').insert({
            titulo: v('titulo'),
            autor: v('autor'),
            pais: v('pais'),
            ano: +f.ano.value || null,
            epub_url: f.dp.checked ? v('epub_url') : null,
            capa_url: v('capa_url'),
            sinopse: v('sinopse'),
            contexto: v('contexto'),
            dominio_publico: f.dp.checked,
            cor: ['#3b2a20', '#5a6b4a', '#2f3e5c', '#6b3a3a', '#4b4453'][Math.floor(Math.random() * 5)],
          });
          if (error) return aviso('Não foi possível salvar.', true);
          fecharFolha();
          C.cache = {};
          viewMediadora();
        }),
    );
  document.getElementById('novo-mes').onclick = () =>
    abrirFolha(
      `<div class="h2">Livro do mês</div><form id="fm">
      <label class="campo"><span>Mês</span><input name="mes" type="month" required value="${mesISO()}"></label>
      <label class="campo"><span>Livro</span><select name="livro" required>${(livros || []).map((l) => `<option value="${l.id}">${esc(l.titulo)}</option>`).join('')}</select></label>
      <label class="campo"><span>Data e hora do encontro</span><input name="enc" type="datetime-local"></label>
      <button class="btn bloco" style="margin-top:18px">Salvar</button></form>`,
      (r) =>
        (r.querySelector('#fm').onsubmit = async (e) => {
          e.preventDefault();
          const f = e.target;
          if (!f.livro.value) return aviso('Adicione um livro primeiro.', true);
          const { error } = await sb.from('clube_livro_mes').upsert({
            mes: f.mes.value,
            livro_id: f.livro.value,
            encontro_em: f.enc.value ? new Date(f.enc.value + ':00-03:00').toISOString() : null,
          });
          if (error) return aviso('Não foi possível salvar.', true);
          fecharFolha();
          C.cache = {};
          viewMediadora();
        }),
    );
  $app.querySelectorAll('[data-u]').forEach(
    (b) =>
      (b.onclick = () => {
        const x = membros.find((y) => y.user_id === b.dataset.u);
        abrirFolha(
          `<div class="h2">${esc(x.nome || 'Membro')}</div>
          <label class="campo"><span>Plano</span><select id="pl">${Object.entries(PL)
            .map(([k, t]) => `<option value="${k}" ${x.plano === k ? 'selected' : ''}>${t}</option>`)
            .join('')}</select></label>
          <label class="campo"><span>Situação</span><select id="st">${Object.entries(ST)
            .map(([k, t]) => `<option value="${k}" ${x.status === k ? 'selected' : ''}>${t}</option>`)
            .join('')}</select></label>
          <button class="btn bloco" id="ok" style="margin-top:18px">Salvar</button>`,
          (r) =>
            (r.querySelector('#ok').onclick = async () => {
              const { error } = await sb
                .from('clube_membros')
                .update({ plano: r.querySelector('#pl').value, status: r.querySelector('#st').value })
                .eq('user_id', x.user_id);
              if (error) return aviso('Não foi possível salvar.', true);
              fecharFolha();
              viewMediadora();
            }),
        );
      }),
  );
}

/* ---------- rotas ---------- */
async function rota() {
  if (!C.eu) return;
  fecharFolha();
  if (L) await fecharLeitor();
  window.scrollTo(0, 0);
  const [a, b, c] = location.hash.replace(/^#\/?/, '').split('/');
  try {
    if (a === 'biblioteca') return await viewBiblioteca();
    if (a === 'livro' && b) return await viewLivro(b);
    if (a === 'ler' && b && c) return await viewLer(b, c);
    if (a === 'clube') return await viewClube();
    if (a === 'voce') return await viewVoce();
    if (a === 'mediadora') return await viewMediadora();
    return await viewInicio();
  } catch (e) {
    console.error(e);
    $app.innerHTML = `<p class="vazio">Não foi possível carregar agora. Verifique a internet e tente de novo.</p><button class="btn claro" onclick="location.reload()">Tentar de novo</button>`;
  }
}
window.addEventListener('hashchange', rota);

async function iniciar() {
  const { data } = await sb.auth.getSession();
  C.user = data.session && data.session.user;
  if (!C.user) return viewEntrar();
  const { data: eu, error } = await sb.rpc('clube_entrar', {
    p_nome: guardar.get('nome', null) || (C.user.user_metadata || {}).nome || null,
  });
  if (error || !eu) {
    $app.innerHTML = `<p class="vazio">Não foi possível entrar agora.</p><button class="btn claro" onclick="location.reload()">Tentar de novo</button>`;
    return;
  }
  C.eu = eu;
  const tr = guardar.get('trato', null);
  if (tr && !(eu.prefs || {}).trato) {
    C.eu.prefs = { ...(eu.prefs || {}), trato: tr };
    sb.from('clube_membros').update({ prefs: C.eu.prefs }).eq('user_id', C.user.id);
  }
  if (eu.status !== 'ativo') return viewPendente();
  rota();
}
sb.auth.onAuthStateChange((ev) => {
  if (ev === 'PASSWORD_RECOVERY')
    abrirFolha(
      `<div class="h2">Nova senha</div><label class="campo"><span>Digite a nova senha</span><input id="ns" type="password" minlength="8" autocomplete="new-password"></label><button class="btn bloco" id="ns-ok" style="margin-top:18px">Salvar</button>`,
      (r) =>
        (r.querySelector('#ns-ok').onclick = async () => {
          const { error } = await sb.auth.updateUser({ password: r.querySelector('#ns').value });
          if (error) return aviso('Use pelo menos 8 caracteres.', true);
          fecharFolha();
          aviso('Senha trocada.');
          iniciar();
        }),
    );
});
iniciar();
