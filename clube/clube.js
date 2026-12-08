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
  lua: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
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
  if (modo === 'esqueci') {
    // a senha nova é gerada pela mediadora; aluno da Nexos usa a senha da assessoria
    $app.innerHTML = `<div style="padding-top:28px">${marca()}
      <h1 class="h1" style="margin-top:36px">Esqueci a senha</h1>
      <p style="margin-top:12px;color:var(--mid);line-height:1.6">Fale com a mediadora do Clube. Ela gera uma senha nova para você na hora.</p>
      <p style="margin-top:12px;color:var(--mid);line-height:1.6">Se você é aluno da Nexos, a senha é a mesma do app da assessoria. Nesse caso, peça a senha nova ao seu treinador.</p>
      <button class="btn bloco" data-m="entrar" style="margin-top:28px">Voltar para entrar</button></div>`;
    $app.querySelector('[data-m]').onclick = () => viewEntrar('entrar');
    return;
  }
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
      ${modo !== 'entrar' ? '<button class="link" data-m="entrar">Já tenho conta</button>' : '<a class="link" href="cadastro/">Quero entrar no Clube</a><button class="link" data-m="esqueci">Esqueci a senha</button>'}
    </div></div>`;
  $app.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => viewEntrar(b.dataset.m)));
  const f = document.getElementById('f-ent');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const b = f.querySelector('button');
    b.disabled = true;
    const email = f.email.value.trim().toLowerCase();
    let r;
    if (cad) {
      guardar.set('trato', f.trato.value);
      guardar.set('nome', f.nome.value.trim());
      // a conta já nasce confirmada (sem e-mail de confirmação) e a pessoa entra na hora
      const { data: cd, error: ce } = await sb.functions.invoke('clube-membros', {
        body: { acao: 'cadastrar', nome: f.nome.value.trim(), email, senha: f.senha.value },
      });
      let erro = cd && cd.erro;
      if (ce)
        try {
          erro = (await ce.context.json()).erro;
        } catch {
          erro = 'Não foi possível criar a conta agora. Tente de novo.';
        }
      if (erro) {
        b.disabled = false;
        return aviso(erro, true);
      }
    }
    r = await sb.auth.signInWithPassword({ email, password: f.senha.value });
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

/* ---------- assinatura (R$ 30 por mês): Pix com comprovante, como no app da Nexos ---------- */
const brl = (v) => (+v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const pixTexto = (t) =>
  String(t || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 .,@+\-_]/g, '')
    .trim();
function crc16(str) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
function chavePix(ch) {
  ch = String(ch || '').trim();
  if (ch.includes('@')) return ch.toLowerCase();
  const d = ch.replace(/\D/g, '');
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(ch)) return ch.toLowerCase();
  if (ch.startsWith('+')) return '+' + d;
  if (d.length === 11 && /^\d{2}9/.test(d) && !/^\d{3}\.\d{3}/.test(ch)) return '+55' + d;
  return d.length >= 11 ? d : ch;
}
function pixCopiaECola({ chave, nome, cidade, valor, txid }) {
  const f = (id, v) => id + String(v.length).padStart(2, '0') + v;
  let p =
    f('00', '01') + f('26', f('00', 'br.gov.bcb.pix') + f('01', chavePix(chave))) + f('52', '0000') + f('53', '986');
  if (valor) p += f('54', (+valor).toFixed(2));
  p +=
    f('58', 'BR') +
    f('59', pixTexto(nome).toUpperCase().slice(0, 25) || 'NEXOS') +
    f('60', pixTexto(cidade).toUpperCase().slice(0, 15) || 'SAO LUIS');
  p += f(
    '62',
    f(
      '05',
      String(txid || '***')
        .replace(/[^A-Za-z0-9]/g, '')
        .slice(0, 25) || '***',
    ),
  );
  p += '6304';
  return p + crc16(p);
}
async function viewPagar(c, trava) {
  document.body.classList.remove('lendo');
  $nav.hidden = true;
  const { data: pix } = await sb.rpc('clube_pix');
  const primeira = C.eu.status === 'pendente';
  if (c.status === 'informada') {
    $app.innerHTML = `<div style="padding-top:28px">${marca()}<h1 class="h1" style="margin-top:36px">Comprovante enviado</h1>
      <p style="margin-top:12px;color:var(--mid);line-height:1.6">Recebemos o seu comprovante de ${nomeMes(c.competencia)}. A confirmação aparece aqui em breve.</p>
      <button class="btn bloco" id="seguir" style="margin-top:28px">Continuar</button></div>`;
    document.getElementById('seguir').onclick = () => rota();
    return;
  }
  const codigo =
    pix && pix.chave ? pixCopiaECola({ ...pix, valor: c.valor, txid: 'CLUBE' + c.competencia.replace('-', '') }) : '';
  $app.innerHTML = `<div style="padding-top:28px">${marca()}
    <div class="lbl" style="margin-top:32px">${primeira ? 'Assinatura do aplicativo' : 'Mensalidade de ' + nomeMes(c.competencia)}</div>
    <h1 class="h1">${brl(c.valor)}<small class="lbl" style="font-family:Inter"> por mês</small></h1>
    <p style="margin-top:10px;color:var(--mid);line-height:1.6">${primeira ? 'Pague pelo Pix e envie o comprovante. O Clube abre para você assim que o comprovante chegar.' : trava ? 'A mensalidade está atrasada. Pague pelo Pix e envie o comprovante para continuar lendo.' : 'Pague pelo Pix e envie o comprovante aqui.'}</p>
    ${
      codigo
        ? `<div id="qr" style="width:220px;margin:22px auto 0"></div>
      <label class="campo"><span>Pix copia e cola</span><textarea readonly rows="3" style="font:12px/1.4 ui-monospace,monospace">${esc(codigo)}</textarea></label>
      <button class="btn bloco" id="copiar" style="margin-top:10px">Copiar código Pix</button>
      <p class="lbl" style="text-align:center;margin-top:8px">No app do banco: Pix, Pagar, Pix copia e cola.</p>${pix.nome ? `<p class="lbl" style="text-align:center;margin-top:4px">Para ${esc(pix.nome)}</p>` : ''}`
        : '<p class="vazio">O Pix ainda não foi configurado. Fale com a Nexos.</p>'
    }
    <div class="hr"></div>
    <b>Enviar o comprovante</b>
    <p class="lbl" style="margin-top:4px">Foto ou PDF do comprovante do Pix.</p>
    <input type="file" id="comp" accept="image/*,application/pdf" style="margin-top:12px;width:100%">
    <button class="btn bloco" id="enviar" style="margin-top:14px">Enviar comprovante</button>
    ${primeira ? '<p class="lbl" style="margin-top:16px">Se você é aluno da Nexos, saia e entre com o e-mail do app da assessoria. Para aluno, o Clube é de graça.</p>' : ''}
    <button class="btn claro bloco" id="sair" style="margin-top:14px">${trava || primeira ? 'Sair' : 'Voltar'}</button></div>`;
  if (codigo && window.qrcode) {
    const q = window.qrcode(0, 'M');
    q.addData(codigo);
    q.make();
    document.getElementById('qr').innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  }
  const cp = document.getElementById('copiar');
  if (cp)
    cp.onclick = () =>
      navigator.clipboard.writeText(codigo).then(
        () => aviso('Código Pix copiado.'),
        () => aviso('Não foi possível copiar.', true),
      );
  document.getElementById('sair').onclick = () => (trava || primeira ? sair() : rota());
  document.getElementById('enviar').onclick = async (e) => {
    const arq = document.getElementById('comp').files[0];
    if (!arq) return aviso('Escolha a foto ou o PDF do comprovante.', true);
    if (arq.size > 10 * 1024 * 1024) return aviso('O arquivo passa de 10 MB.', true);
    const b = e.currentTarget;
    b.disabled = true;
    b.textContent = 'Enviando…';
    const ext = (arq.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const cam = `${C.user.id}/${c.id}-${Date.now()}.${ext}`;
    const up = await sb.storage.from('clube-comprovantes').upload(cam, arq, { contentType: arq.type || undefined });
    const r = up.error ? up : await sb.rpc('clube_informar_pagamento', { p_id: c.id, p_comprovante: cam });
    if (r.error) {
      b.disabled = false;
      b.textContent = 'Enviar comprovante';
      return aviso('Não foi possível enviar agora. Tente de novo.', true);
    }
    aviso('Comprovante enviado. Obrigado!');
    iniciar();
  };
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
    ${C.cobranca && C.cobranca.status === 'aberta' && C.cobranca.vencimento <= new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10) ? `<button class="row" id="pagar" style="width:100%;margin-top:18px;border:1px solid var(--line);border-radius:14px;padding:14px;text-align:left"><div class="grow"><b>Mensalidade de ${nomeMes(C.cobranca.competencia)}</b><div class="lbl">${brl(C.cobranca.valor)} · vence em ${C.cobranca.vencimento.split('-').reverse().slice(0, 2).join('/')}</div></div><span class="link">Pagar</span></button>` : ''}
    ${lendoHTML}${mesHTML}<div class="hr"></div>
    <div class="row" style="justify-content:space-between;align-items:flex-start">
      <div><div class="num">${seq}</div><div class="lbl">${seq === 1 ? 'semana seguida' : 'semanas seguidas'}</div></div>
      <div><div class="num">${Math.round(hoje / 60)}<small> min</small></div><div class="lbl">lidos hoje</div></div>
      <div><div class="num">${lidos}${meta ? `<small>/${meta}</small>` : ''}</div><div class="lbl">${meta ? 'meta do ano' : 'livros no ano'}</div></div>
    </div>`;
  const pg = document.getElementById('pagar');
  if (pg) pg.onclick = () => viewPagar(C.cobranca, false);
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
    <div id="indicados"></div>
    <div class="row" style="justify-content:space-between;margin-top:26px"><div class="lbl">Livros físicos</div><button class="link" id="fisico">Adicionar pelo código</button></div>
    <div class="lista" id="fisicos"></div>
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
  indicadosHTML(document.getElementById('indicados'), acervo || []);
  fisicosHTML(document.getElementById('fisicos'));
  document.getElementById('fisico').onclick = folhaFisico;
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
    <div style="display:flex;gap:8px;justify-content:center;margin-top:20px;flex-wrap:wrap">${l.epub_url ? `<a class="btn" href="#/ler/clube/${l.id}">${minha ? 'Continuar' : 'Começar a ler'}</a>` : `<button class="btn" id="fis">${minha ? 'Atualizar meu progresso' : 'Estou lendo o meu exemplar'}</button>`}${(l.audio || []).length ? `<a class="btn claro" href="#/ouvir/${l.id}">Ouvir</a>` : ''}</div>
    ${!l.epub_url ? '<p class="lbl" style="text-align:center;margin-top:10px">O texto deste livro não fica no app. Leia o seu exemplar e marque aqui até onde chegou.</p>' : ''}
    ${l.sinopse ? `<div class="hr"></div><p class="serif" style="font-size:16px;line-height:1.6">${esc(l.sinopse)}</p>` : ''}
    ${l.contexto ? `<div class="hr"></div><div class="lbl">Época e lugar</div><p style="margin-top:8px;line-height:1.6">${esc(l.contexto)}</p>` : ''}
    ${(l.personagens || []).length ? `<div class="hr"></div><div class="lbl">Personagens</div><div class="lista" style="margin-top:4px">${l.personagens.map((p) => `<div><div class="grow"><b class="serif">${esc(p.nome)}</b><div class="lbl">${esc(p.quem || '')}</div></div></div>`).join('')}</div>` : ''}
    <div id="dupla"></div>
    ${minha ? `<div class="hr"></div><a class="row" href="#/jornada/${l.id}" style="text-decoration:none"><div class="grow"><b>Sua jornada com este livro</b><div class="lbl">Mapa das emoções e diário, capítulo por capítulo</div></div><span class="link">Ver</span></a>` : ''}
    ${l.epub_url || (l.audio || []).length ? `<div class="hr"></div><button class="row" id="baixar" style="width:100%;text-align:left"><div class="grow"><b>Ler sem internet</b><div class="lbl" id="baixar-st">${guardar.get('baixado-' + l.id, false) ? 'Já está no aparelho' : 'Baixa o livro' + ((l.audio || []).length ? ' e o audiobook' : '') + ' para ler e ouvir sem conexão'}</div></div><span class="link">Baixar</span></button>` : ''}
    <div id="top-trechos"></div>
    ${l.trilha_url ? `<div class="hr"></div><a class="row" href="${esc(l.trilha_url)}" target="_blank" rel="noopener" style="text-decoration:none"><div class="grow"><b>Trilha do livro</b><div class="lbl">Músicas da época e do lugar da história</div></div><span class="link">Ouvir</span></a>` : ''}
    ${l.adaptacao ? `<div class="hr"></div><div class="lbl">Livro e filme</div><p style="margin-top:8px;line-height:1.6">${esc(l.adaptacao)}</p>` : ''}`;
  sb.rpc('clube_trechos_top', { p_ref: l.id }).then(({ data }) => {
    const el = document.getElementById('top-trechos');
    if (el && (data || []).length)
      el.innerHTML = `<div class="hr"></div><div class="lbl">Trechos que a turma mais marcou</div>${data.map((t) => `<p class="serif" style="margin-top:14px;line-height:1.55;border-left:3px solid #f3d36b;padding-left:12px">${esc(t.texto)} <span class="lbl">· ${t.vezes} ${t.vezes == 1 ? 'pessoa' : 'pessoas'}</span></p>`).join('')}`;
  });
  duplaHTML(document.getElementById('dupla'), l);
  const bx = document.getElementById('baixar');
  if (bx) bx.onclick = () => baixarLivro(l);
  const fis = document.getElementById('fis');
  if (fis)
    fis.onclick = () =>
      abrirFolha(
        `<div class="h2">Até onde você leu?</div><label class="campo"><span id="fis-v">${Math.round(((minha && minha.progresso) || 0) * 100)}%</span><input id="fis-r" type="range" min="0" max="100" value="${Math.round(((minha && minha.progresso) || 0) * 100)}" style="width:100%"></label><button class="btn bloco" id="fis-ok" style="margin-top:18px">Salvar</button>`,
        (r) => {
          const rg = r.querySelector('#fis-r');
          rg.oninput = () => (r.querySelector('#fis-v').textContent = rg.value + '%');
          r.querySelector('#fis-ok').onclick = async () => {
            const pct = +rg.value / 100;
            const row = {
              ref: l.id,
              origem: 'clube',
              titulo: l.titulo,
              autor: l.autor,
              pais: l.pais,
              pais_cod: l.pais_cod,
              progresso: pct,
              status: pct >= 1 ? 'lido' : 'lendo',
              atualizado_em: new Date().toISOString(),
            };
            if (pct >= 1 && !(minha && minha.terminado_em)) row.terminado_em = new Date().toISOString();
            const { error } = await sb.from('clube_leituras').upsert(row);
            if (error) return aviso('Não foi possível salvar.', true);
            fecharFolha();
            aviso('Progresso guardado.');
            viewLivro(id);
          };
        },
      );
}

/* ---------- leitor ---------- */
const TEMAS = {
  branco: { bg: '#ffffff', fg: '#1d1d1f' },
  papel: { bg: '#f6f0e4', fg: '#2a2520' },
  noite: { bg: '#111214', fg: '#c9c9cc' },
};
let L = null; // leitura aberta
async function viewLer(origem, id) {
  const L0 = { audio: [] };
  document.body.classList.add('lendo');
  $nav.hidden = true;
  let titulo = '',
    autor = '',
    pais = null,
    pais_cod = null,
    fonte;
  if (origem === 'clube') {
    let { data: l } = await sb
      .from('clube_livros')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(
        (r) => r,
        () => ({ data: null }),
      );
    if (l) guardar.set('livro-' + id, l);
    else l = guardar.get('livro-' + id, null); // sem internet: os dados guardados da última vez
    if (!l || !l.epub_url) return (location.hash = '#/biblioteca');
    ({ titulo, autor, pais, pais_cod } = l);
    L0.audio = l.audio || [];
    fonte = l.epub_url;
  } else {
    let { data: l } = await sb
      .from('clube_meus_livros')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(
        (r) => r,
        () => ({ data: null }),
      );
    if (l) guardar.set('meu-' + id, l);
    else l = guardar.get('meu-' + id, null);
    if (!l) return (location.hash = '#/biblioteca');
    ({ titulo, autor } = l);
    // o arquivo fica guardado no aparelho depois da primeira vez (lê sem internet)
    const chaveCache = location.origin + '/clube/meus/' + id + '.epub';
    const cache = await caches.open('clube-baixados').catch(() => null);
    const guardado = cache && (await cache.match(chaveCache));
    if (guardado) fonte = await guardado.arrayBuffer();
    else {
      const { data: blob, error } = await sb.storage.from('clube-epub').download(l.caminho);
      if (error) {
        aviso('Não foi possível abrir o arquivo.', true);
        return (location.hash = '#/biblioteca');
      }
      fonte = await blob.arrayBuffer();
      if (cache) cache.put(chaveCache, new Response(blob)).catch(() => {});
    }
  }
  const { data: minha } = await sb
    .from('clube_leituras')
    .select('*')
    .eq('user_id', C.user.id)
    .eq('ref', id)
    .maybeSingle();
  const pref = Object.assign({ tema: 'branco', tam: 108, fonte: 'Literata', espaco: 1.6 }, guardar.get('leitor', {}));
  $app.innerHTML = `<div class="leitor" id="leitor">
    <div class="leitor-topo"><button id="l-volta" aria-label="Voltar">${ic('voltar')}</button><span class="tit-leitor">${esc(titulo)}</span>${origem === 'clube' && L0.audio.length ? `<button id="l-ouvir" aria-label="Ouvir daqui"><svg class="ic" viewBox="0 0 24 24"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><path d="M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z"/></svg></button>` : ''}<button id="l-foco" aria-label="Modo leitura">${ic('lua')}</button><button id="l-cap" aria-label="Capítulos">${ic('lista')}</button><button id="l-aa" aria-label="Aparência">${ic('aa')}</button></div>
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
    pais_cod,
    audio: L0.audio,
    minha,
    ativo: 0,
    ultimoToque: Date.now(),
    capAtual: null,
    toc: [],
  };
  aplicarPref(pref);
  const capDoAudio = guardar.get('ler-cap-' + id, null);
  if (capDoAudio != null) {
    guardar.set('ler-cap-' + id, null);
    const nav = await book.loaded.navigation.catch(() => null);
    const alvo = nav && nav.toc && nav.toc[capDoAudio];
    await rend.display(alvo ? alvo.href : undefined).catch(() => rend.display());
  } else await rend.display((minha && minha.posicao) || undefined).catch(() => rend.display());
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
  document.getElementById('l-foco').onclick = () => folhaModoLeitura(pref);
  const lo = document.getElementById('l-ouvir');
  if (lo)
    lo.onclick = () => {
      // a faixa do audiobook que corresponde ao capítulo aberto
      const idx = Math.max(0, (L.capAtual && L.capAtual.index) || 0);
      const cap = L.toc.findIndex(
        (t) => L.capAtual && String(t.href).split('#')[0] === String(L.capAtual.href).split('#')[0],
      );
      const f = Math.min(L.audio.length - 1, cap >= 0 ? cap : idx);
      guardar.set('ouvir-' + id, { f, t: 0 });
      location.hash = '#/ouvir/' + id;
    };
  // trechos marcados: aparecem grifados; selecionar um texto abre as opções
  sb.from('clube_marcas')
    .select('id,cfi,nota')
    .eq('user_id', C.user.id)
    .eq('ref', id)
    .then(({ data }) => (data || []).forEach((m) => grifar(m)));
  rend.on('selected', (cfi, contents) => {
    const texto = String(contents.window.getSelection() || '').trim();
    if (texto) setTimeout(() => folhaTrecho(cfi, texto), 250);
  });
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
    pais_cod: L.pais_cod,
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
  pararSom();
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

/* ---------- modo leitura: tela escura, sem nada em volta, com som ambiente opcional ---------- */
const SONS = [
  ['', 'Sem som'],
  ['chuva-janela', 'Chuva na janela'],
  ['chuva-leve', 'Chuva leve'],
  ['fogueira', 'Lareira'],
  ['floresta', 'Floresta'],
  ['riacho', 'Riacho'],
  ['mar', 'Mar'],
  ['noite-vila', 'Noite na vila'],
  ['ruido-marrom', 'Ruído suave'],
];
let somAmb = null;
function pararSom() {
  if (somAmb) {
    somAmb.pause();
    somAmb = null;
  }
}
function tocarSom(k) {
  pararSom();
  if (!k) return;
  somAmb = new Audio('../app/sons/' + k + '.mp3');
  somAmb.loop = true;
  somAmb.volume = 0.35;
  somAmb.play().catch(() => {});
}
function folhaModoLeitura(p) {
  const atual = guardar.get('som', '');
  abrirFolha(
    `<div class="h2">Modo leitura</div><p class="lbl" style="margin-top:6px">A tela fica escura, os menus somem e o celular fica só com o livro. Toque no meio da página para os menus voltarem.</p>
    <div class="lbl" style="margin-top:18px">Som ambiente</div><div class="chips" style="margin-top:10px" id="sons">${SONS.map(([k, t]) => `<button class="chip ${atual === k ? 'on' : ''}" data-s="${k}">${t}</button>`).join('')}</div>
    <button class="btn bloco" id="foco-ok" style="margin-top:22px">Começar</button>`,
    (r) => {
      let esc0 = atual;
      r.querySelector('#sons').onclick = (e) => {
        const b = e.target.closest('[data-s]');
        if (!b) return;
        esc0 = b.dataset.s;
        r.querySelectorAll('[data-s]').forEach((x) => x.classList.toggle('on', x === b));
        tocarSom(esc0);
      };
      r.querySelector('#foco-ok').onclick = () => {
        guardar.set('som', esc0);
        fecharFolha();
        p.tema = 'noite';
        aplicarPref(p);
        tocarSom(esc0);
        const el = document.getElementById('leitor');
        el.classList.add('foco');
        if (!el.querySelector('#l-meio')) {
          el.querySelector('.leitor-area').insertAdjacentHTML(
            'beforeend',
            '<button id="l-meio" aria-label="Mostrar menus" style="position:absolute;left:22%;right:22%;top:0;bottom:0;z-index:4"></button>',
          );
          el.querySelector('#l-meio').onclick = () => el.classList.toggle('foco');
        }
        try {
          document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
        } catch {}
      };
    },
  );
}

/* ---------- trechos: grifar, anotar, palavra nova e card para o story ---------- */
function grifar(m) {
  try {
    L.rend.annotations.highlight(m.cfi, { id: m.id }, () => {}, 'grifo', {
      fill: '#f3d36b',
      'fill-opacity': '0.35',
      'mix-blend-mode': 'multiply',
    });
  } catch {}
}
async function significado(palavra) {
  try {
    const r = await fetch(
      `https://pt.wiktionary.org/w/api.php?action=query&prop=extracts&explaintext=1&redirects=1&format=json&origin=*&titles=${encodeURIComponent(palavra.toLowerCase())}`,
    );
    const j = await r.json();
    const pg = Object.values((j.query || {}).pages || {})[0] || {};
    const txt = String(pg.extract || '');
    const pt = txt.split(/\n=+ *Português *=+\n/)[1] || txt;
    const linhas = pt
      .split('\n')
      .map((x) => x.trim())
      .filter((x) => x && !/^=|^\(|^Etimologia|^Pronúncia|^Tradução|^Sinônimo|^Ver também/i.test(x) && x.length > 12);
    return linhas.slice(0, 2).join(' ') || null;
  } catch {
    return null;
  }
}
function folhaTrecho(cfi, texto) {
  if (!L || !$folha.hidden) return;
  const umaPalavra = !/\s/.test(texto) && texto.length <= 40;
  const cap = L.pos && L.pos.cap;
  abrirFolha(
    `<p class="serif" style="font-size:17px;line-height:1.55;border-left:3px solid #f3d36b;padding-left:12px">${esc(texto.slice(0, 400))}${texto.length > 400 ? '…' : ''}</p>
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:18px">
      ${umaPalavra ? '<button class="btn claro bloco" id="t-pal">O que significa?</button><div id="t-sig"></div>' : ''}
      <button class="btn bloco" id="t-grifo">Marcar trecho</button>
      <button class="btn claro bloco" id="t-nota">Escrever uma anotação</button>
      <button class="btn claro bloco" id="t-card">Card para o story</button>
    </div>`,
    (r) => {
      const salvar = async (nota, publica) => {
        const { data, error } = await sb
          .from('clube_marcas')
          .insert({
            ref: L.ref,
            cfi,
            texto: texto.slice(0, 1500),
            nota: nota || null,
            publica: !!publica,
            capitulo: cap || null,
          })
          .select('id,cfi')
          .single();
        if (error) return aviso('Não foi possível guardar.', true);
        grifar(data);
        fecharFolha();
        aviso(nota ? 'Anotação guardada.' : 'Trecho marcado.');
      };
      r.querySelector('#t-grifo').onclick = () => salvar(null, false);
      r.querySelector('#t-nota').onclick = () => {
        r.innerHTML = `<div class="alca"></div><div class="h2">Anotação</div><label class="campo"><span>O que você pensou aqui?</span><textarea id="nt" rows="4" maxlength="1000"></textarea></label>
          <label class="row" style="margin-top:12px;gap:10px"><input type="checkbox" id="nt-pub"> <span>A turma pode ver quando chegar neste trecho</span></label>
          <button class="btn bloco" id="nt-ok" style="margin-top:16px">Salvar</button>`;
        r.querySelector('#nt-ok').onclick = () =>
          salvar(r.querySelector('#nt').value.trim(), r.querySelector('#nt-pub').checked);
      };
      r.querySelector('#t-card').onclick = () => cardStory(texto);
      const bp = r.querySelector('#t-pal');
      if (bp)
        bp.onclick = async () => {
          const pal = texto.replace(/[^\p{L}-]/gu, '');
          bp.disabled = true;
          const sig = await significado(pal);
          r.querySelector('#t-sig').innerHTML =
            `<div style="border:1px solid var(--line);border-radius:12px;padding:12px;margin-top:4px"><b class="serif">${esc(pal)}</b><p style="margin-top:4px;line-height:1.5">${sig ? esc(sig) : 'Não achamos o significado agora. Escreva o seu:'}</p>${sig ? '' : '<input id="sig-man" style="width:100%;margin-top:8px;border:1px solid var(--line);border-radius:10px;padding:10px">'}<button class="btn claro" id="sig-ok" style="margin-top:10px">Guardar no meu caderno</button></div>`;
          r.querySelector('#sig-ok').onclick = async () => {
            const sg = sig || (r.querySelector('#sig-man') || {}).value || null;
            const { error } = await sb
              .from('clube_palavras')
              .upsert(
                { palavra: pal.toLowerCase(), significado: sg, ref: L.ref, livro: L.titulo },
                { onConflict: 'user_id,palavra' },
              );
            if (error) return aviso('Não foi possível guardar.', true);
            fecharFolha();
            aviso('Guardada no caderno de palavras.');
          };
        };
    },
  );
}
// card 1080 × 1920 com o trecho, o livro e a marca do Clube
async function cardStory(texto, titulo, autor) {
  titulo = titulo || (L && L.titulo) || '';
  autor = autor || (L && L.autor) || '';
  await document.fonts.ready;
  const cv = document.createElement('canvas');
  cv.width = 1080;
  cv.height = 1920;
  const g = cv.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 1080, 1920);
  const logo = await new Promise((ok) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => ok(null);
    im.src = 'img/icone.png';
  });
  if (logo) g.drawImage(logo, 120, 200, 70, (70 * logo.height) / logo.width);
  g.fillStyle = '#0b2352';
  g.font = '600 34px Inter';
  g.fillText('Clube de Leitura Nexos', 210, 232);
  let tam = texto.length > 300 ? 44 : texto.length > 160 ? 52 : 62;
  g.font = `400 ${tam}px Literata`;
  const linhas = [];
  let lin = '';
  for (const w of texto.replace(/\s+/g, ' ').slice(0, 600).split(' ')) {
    const t = lin ? lin + ' ' + w : w;
    if (g.measureText(t).width > 840) {
      linhas.push(lin);
      lin = w;
    } else lin = t;
  }
  linhas.push(lin);
  // o bloco (aspas, trecho e livro) fica no meio do card
  const n = Math.min(18, linhas.length);
  let y = Math.max(560, Math.round((1920 - (n * tam * 1.45 + 300)) / 2) + 100);
  g.fillStyle = '#16181d';
  g.font = '400 120px Literata';
  g.fillText('“', 110, y - 100);
  g.font = `400 ${tam}px Literata`;
  linhas.slice(0, 18).forEach((l) => {
    g.fillText(l, 120, y);
    y += tam * 1.45;
  });
  g.fillStyle = '#e8e8ea';
  g.fillRect(120, y + 30, 120, 3);
  g.fillStyle = '#16181d';
  g.font = '600 40px Literata';
  g.fillText(titulo.slice(0, 40), 120, y + 110);
  g.fillStyle = '#5f636b';
  g.font = '500 32px Inter';
  g.fillText(autor.slice(0, 50), 120, y + 160);
  const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
  const arq = new File([blob], 'trecho-clube-nexos.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [arq] })) {
    try {
      await navigator.share({ files: [arq] });
      return;
    } catch {}
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = arq.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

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
        location.hash = '#/jornada/' + ref;
      };
    },
  );
}

/* ---------- clube (turma): livro do mês, grupo e resenhas ---------- */
let grupoCanal = null;
async function nomesMembros() {
  if (C.cache.nomes) return C.cache.nomes;
  const { data } = await sb.from('clube_membros').select('user_id,nome,papel');
  return (C.cache.nomes = Object.fromEntries((data || []).map((m) => [m.user_id, m])));
}
async function viewClube(aba = 'grupo') {
  navegar('clube');
  $app.innerHTML = `${marca()}<h1 class="h1" style="margin-top:18px">Clube</h1><div class="carregando" style="position:static;padding:40px 0">Carregando…</div>`;
  const [mes, nomes] = await Promise.all([livroDoMes(), nomesMembros()]);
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
    turmaHTML = `<a class="row" href="#/livro/${mes.livro.id}" style="text-decoration:none">${capaHTML(mes.livro, 58)}<div class="grow"><div class="lbl">Livro do mês · ${nomeMes(mes.mes)}</div><div class="serif" style="font-weight:600;font-size:16px;margin-top:2px">${esc(mes.livro.titulo)}</div><div class="lbl">${esc(mes.livro.autor)}</div></div></a>
      <div class="grid2" style="margin-top:20px"><div><div class="num">${n}</div><div class="lbl">${n === 1 ? 'pessoa lendo' : 'pessoas lendo'}</div></div><div><div class="num">${media}%</div><div class="lbl">média da turma</div></div></div>
      ${top.length ? `<div class="chips" style="margin-top:16px">${top.map(([k, q]) => `<span class="chip">${EMO[k] ? EMO[k][3] + ' ' + esc(emoNome(EMO[k])) : esc(k)} <b>${q}</b></span>`).join('')}</div>` : ''}`;
  }
  $app.innerHTML = `${marca()}<h1 class="h1" style="margin-top:18px">Clube</h1><div id="sala"></div><div id="maratona"></div><div style="margin-top:20px">${turmaHTML}</div>
    <div class="hr"></div>
    <div class="seg" id="cl-aba"><button data-a="grupo" class="${aba === 'grupo' ? 'on' : ''}">Grupo</button><button data-a="resenhas" class="${aba === 'resenhas' ? 'on' : ''}">Resenhas</button><button data-a="trocas" class="${aba === 'trocas' ? 'on' : ''}">Trocas</button></div>
    <div id="cl-corpo" style="margin-top:16px"></div>`;
  $app.querySelector('#cl-aba').onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (b) viewClube(b.dataset.a);
  };
  const corpo = document.getElementById('cl-corpo');
  salaHTML(document.getElementById('sala'));
  maratonaHTML(document.getElementById('maratona'));
  if (aba === 'resenhas') return resenhasHTML(corpo, nomes);
  if (aba === 'trocas') return trocasHTML(corpo, nomes);
  grupoHTML(corpo, nomes);
}
const horaCurta = (iso) => {
  const d = new Date(iso);
  const hoje = new Date().toDateString() === d.toDateString();
  return hoje
    ? d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
};
async function grupoHTML(el, nomes) {
  const { data } = await sb.from('clube_grupo').select('*').order('criado_em', { ascending: false }).limit(80);
  const msgs = (data || []).reverse();
  const linha = (m) => {
    const p = nomes[m.user_id] || {};
    const meu = m.user_id === C.user.id;
    return `<div data-gm="${m.id}" style="padding:12px 0;border-bottom:1px solid var(--line)"><div class="row" style="justify-content:space-between;gap:8px"><b style="font-size:14px"><a href="#/perfil/${m.user_id}" style="text-decoration:none">${esc(p.nome || 'Membro')}</a>${p.papel === 'mediadora' ? ' <span class="lbl">· mediadora</span>' : ''}</b><span class="lbl" style="font-size:12px">${horaCurta(m.criado_em)}${meu || C.eu.papel === 'mediadora' ? ` · <button class="lbl" data-apaga="${m.id}" style="font-size:12px">apagar</button>` : ''}</span></div><p style="margin-top:4px;white-space:pre-wrap;line-height:1.5">${esc(m.texto)}</p></div>`;
  };
  el.innerHTML = `<div id="gr-lista">${msgs.map(linha).join('') || '<p class="vazio">O grupo do Clube começa aqui. Diga oi para a turma.</p>'}</div>
    <form id="gr-f" style="display:flex;gap:8px;margin-top:14px;align-items:flex-end"><label class="campo grow" style="margin:0"><span class="sr" style="position:absolute;left:-9999px">Mensagem</span><textarea name="t" rows="1" maxlength="2000" placeholder="Escreva para a turma" style="resize:none"></textarea></label><button class="btn">Enviar</button></form>`;
  const lista = el.querySelector('#gr-lista');
  const f = el.querySelector('#gr-f');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const t = f.t.value.trim();
    if (!t) return;
    f.querySelector('button').disabled = true;
    const { error } = await sb.from('clube_grupo').insert({ texto: t });
    f.querySelector('button').disabled = false;
    if (error) return aviso('Não foi possível enviar.', true);
    f.t.value = '';
  };
  el.onclick = async (e) => {
    const b = e.target.closest('[data-apaga]');
    if (!b || !confirm('Apagar esta mensagem?')) return;
    await sb.from('clube_grupo').delete().eq('id', b.dataset.apaga);
    const x = lista.querySelector(`[data-gm="${b.dataset.apaga}"]`);
    if (x) x.remove();
  };
  // mensagens novas chegam na hora
  if (grupoCanal) sb.removeChannel(grupoCanal);
  grupoCanal = sb
    .channel('clube-grupo')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'clube_grupo' }, async (ev) => {
      if (!document.body.contains(lista)) return;
      if (!nomes[ev.new.user_id]) Object.assign(nomes, (C.cache.nomes = null) || (await nomesMembros()));
      const vz = lista.querySelector('.vazio');
      if (vz) vz.remove();
      lista.insertAdjacentHTML('beforeend', linha(ev.new));
      lista.lastElementChild.scrollIntoView({ block: 'nearest' });
    })
    .subscribe();
}
async function resenhasHTML(el, nomes) {
  const { data } = await sb
    .from('clube_leituras')
    .select('user_id,titulo,autor,nota,resenha,terminado_em')
    .eq('origem', 'clube')
    .not('resenha', 'is', null)
    .order('terminado_em', { ascending: false })
    .limit(50);
  el.innerHTML =
    (data || [])
      .map(
        (r) =>
          `<div style="padding:14px 0;border-bottom:1px solid var(--line)"><div class="row" style="justify-content:space-between"><b class="serif">${esc(r.titulo)}</b><span class="lbl">${r.nota ? '★'.repeat(r.nota) : ''}</span></div><div class="lbl">${esc((nomes[r.user_id] || {}).nome || 'Membro')}</div><p style="margin-top:8px;line-height:1.6;white-space:pre-wrap">${esc(r.resenha)}</p></div>`,
      )
      .join('') || '<p class="vazio">Quando alguém terminar um livro e escrever a resenha, ela aparece aqui.</p>';
}

/* ---------- mapa do mundo e selos ---------- */
const nomePais = (() => {
  let dn = null;
  try {
    dn = new Intl.DisplayNames(['pt-BR'], { type: 'region' });
  } catch {}
  return (cod) => (dn && cod ? dn.of(cod) : cod) || '';
})();
async function mapaDados() {
  if (!C.cache.mapa) C.cache.mapa = fetch('mapa.json').then((r) => r.json());
  return C.cache.mapa;
}
async function desenharMapa(el, est) {
  if (!el) return;
  const lidos = est.filter((l) => l.status === 'lido' && l.pais_cod);
  const vis = new Set(lidos.map((l) => l.pais_cod));
  const m = await mapaDados().catch(() => null);
  if (!m || !document.body.contains(el)) return;
  el.innerHTML = `<svg viewBox="0 0 1000 500" style="width:100%;height:auto;display:block" role="img" aria-label="Mapa do mundo com ${vis.size} ${vis.size === 1 ? 'país lido' : 'países lidos'}">${Object.entries(
    m,
  )
    .map(
      ([k, d]) =>
        `<path d="${d}" fill="${vis.has(k) ? 'var(--acc)' : '#e9eaec'}" stroke="#fff" stroke-width=".6"><title>${esc(nomePais(k.length === 2 ? k : ''))}</title></path>`,
    )
    .join('')}</svg>
    <p class="lbl" style="margin-top:10px">${vis.size ? [...vis].map(nomePais).join(', ') : 'Cada livro que você terminar acende o país de onde ele veio.'}</p>`;
}
async function desenharSelos(el, est, dias) {
  if (!el) return;
  const [{ count: nEmo }, ses] = await Promise.all([
    sb.from('clube_emocoes').select('id', { count: 'exact', head: true }).eq('user_id', C.user.id),
    minhasSessoes('2000-01-01'),
  ]);
  const lidos = est.filter((l) => l.status === 'lido');
  const paises = new Set(lidos.map((l) => l.pais_cod).filter(Boolean)).size;
  const resenhas = est.filter((l) => l.resenha).length;
  const ouvir = ses.filter((s) => s.modo === 'ouvir').reduce((a, s) => a + s.segundos, 0);
  const km = ses.reduce((a, s) => a + (s.metros || 0), 0) / 1000;
  const seq = semanasSeguidas(dias);
  const SELOS = [
    ['Primeiro livro', 'Terminou o primeiro livro no Clube', lidos.length >= 1],
    ['Estante cheia', 'Terminou 5 livros', lidos.length >= 5],
    ['Biblioteca viva', 'Terminou 12 livros', lidos.length >= 12],
    ['Viajante', 'Leu livros de 3 países', paises >= 3],
    ['Volta ao mundo', 'Leu livros de 10 países', paises >= 10],
    ['Hábito firme', '4 semanas seguidas lendo', seq >= 4],
    ['Fôlego de maratonista', '12 semanas seguidas lendo', seq >= 12],
    ['Coração aberto', 'Marcou as emoções de 20 capítulos', (nEmo || 0) >= 20],
    ['Crítico', 'Escreveu 3 resenhas', resenhas >= 3],
    ['Bom de ouvido', '5 horas de audiobook', ouvir >= 5 * 3600],
    ['Leitura em movimento', '10 km ouvindo um livro', km >= 10],
  ];
  el.innerHTML = `<div class="grid2" style="row-gap:16px">${SELOS.map(
    ([t, d, ok]) =>
      `<div style="${ok ? '' : 'opacity:.38'}"><div class="row" style="gap:8px"><svg viewBox="0 0 24 24" width="22" height="22" fill="${ok ? 'var(--acc)' : 'none'}" stroke="var(--acc)" stroke-width="1.5"><path d="M12 2.8l2.7 5.5 6 .9-4.35 4.25 1 6L12 16.6l-5.35 2.85 1-6L3.3 9.2l6-.9z"/></svg><b style="font-size:14px">${t}</b></div><div class="lbl" style="margin-top:4px;font-size:12px">${d}</div></div>`,
  ).join('')}</div>`;
}

/* ---------- ouvir (audiobook), com quilômetros de caminhada ou corrida ---------- */
let O = null;
function pararOuvir() {
  if (!O) return;
  clearInterval(O.timer);
  if (O.geo != null) navigator.geolocation.clearWatch(O.geo);
  salvarOuvir();
  O.audio.pause();
  O = null;
}
async function salvarOuvir() {
  if (!O || O.seg < 20) return;
  const seg = O.seg,
    metros = Math.round(O.metros);
  O.seg = 0;
  O.metros = 0;
  await sb.from('clube_sessoes').insert({ ref: O.ref, segundos: seg, modo: 'ouvir', metros: metros || null });
}
function distM(a, b) {
  const R = 6371000,
    r = Math.PI / 180;
  const dLa = (b.latitude - a.latitude) * r,
    dLo = (b.longitude - a.longitude) * r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
async function viewOuvir(id) {
  navegar('inicio');
  const { data: l } = await sb.from('clube_livros').select('*').eq('id', id).maybeSingle();
  const faixas = (l && l.audio) || [];
  if (!faixas.length) return (location.hash = '#/livro/' + id);
  const pos = guardar.get('ouvir-' + id, { f: 0, t: 0 });
  $app.innerHTML = `<a href="#/" class="lbl row" style="gap:4px;text-decoration:none">${ic('voltar')} Início</a>
    <div style="display:flex;justify-content:center;margin-top:20px">${capaHTML(l, 150)}</div>
    <h1 class="h1" style="text-align:center;margin-top:18px">${esc(l.titulo)}</h1>
    <p class="lbl" style="text-align:center;margin-top:4px" id="o-faixa"></p>
    <audio id="o-audio" preload="metadata" style="width:100%;margin-top:18px" controls></audio>
    <div class="row" style="justify-content:center;gap:10px;margin-top:14px"><button class="btn claro" id="o-ant">Anterior</button><button class="btn claro" id="o-vel">1×</button><button class="btn claro" id="o-prox">Próxima</button></div>
    <div class="hr"></div>
    <div class="row" style="justify-content:space-between"><div><b>Ouvir andando</b><div class="lbl">Conta os quilômetros da caminhada ou da corrida</div></div><button class="btn claro" id="o-km">Começar</button></div>
    <div class="num" style="margin-top:14px" id="o-dist" hidden>0,00<small> km</small></div>
    <div class="hr"></div><div class="lbl">Faixas</div>
    ${l.epub_url ? '<button class="btn claro bloco" id="o-ler" style="margin-top:14px">Continuar lendo deste capítulo</button>' : ''}
    <div class="lista" id="o-lista">${faixas.map((f, i) => `<button data-f="${i}"><div class="grow" style="text-align:left">${esc(f.titulo || 'Parte ' + (i + 1))}</div></button>`).join('')}</div>`;
  const audio = document.getElementById('o-audio');
  O = { ref: id, audio, seg: 0, metros: 0, metrosTot: 0, geo: null, ult: null, f: pos.f };
  const tocar = (i, t = 0) => {
    O.f = i;
    audio.src = faixas[i].url;
    audio.currentTime = t;
    document.getElementById('o-faixa').textContent = faixas[i].titulo || `Parte ${i + 1} de ${faixas.length}`;
    $app.querySelectorAll('[data-f]').forEach((b) => (b.style.fontWeight = +b.dataset.f === i ? '700' : '400'));
  };
  tocar(Math.min(pos.f, faixas.length - 1), pos.t);
  audio.addEventListener('loadedmetadata', () => pos.t && (audio.currentTime = pos.t), { once: true });
  audio.onended = () => O && O.f < faixas.length - 1 && (tocar(O.f + 1), audio.play());
  O.timer = setInterval(() => {
    if (!O || audio.paused) return;
    O.seg++;
    guardar.set('ouvir-' + id, { f: O.f, t: Math.floor(audio.currentTime) });
    if (O.seg >= 60) salvarOuvir();
  }, 1000);
  const ol = document.getElementById('o-ler');
  if (ol)
    ol.onclick = () => {
      guardar.set('ler-cap-' + id, O.f);
      location.hash = '#/ler/clube/' + id;
    };
  const vels = [1, 1.25, 1.5, 0.75];
  document.getElementById('o-vel').onclick = (e) => {
    const v = vels[(vels.indexOf(audio.playbackRate) + 1) % vels.length];
    audio.playbackRate = v;
    e.currentTarget.textContent = String(v).replace('.', ',') + '×';
  };
  document.getElementById('o-ant').onclick = () => O.f > 0 && (tocar(O.f - 1), audio.play());
  document.getElementById('o-prox').onclick = () => O.f < faixas.length - 1 && (tocar(O.f + 1), audio.play());
  document.getElementById('o-lista').onclick = (e) => {
    const b = e.target.closest('[data-f]');
    if (b) (tocar(+b.dataset.f), audio.play());
  };
  document.getElementById('o-km').onclick = (e) => {
    const b = e.currentTarget,
      dist = document.getElementById('o-dist');
    if (O.geo != null) {
      navigator.geolocation.clearWatch(O.geo);
      O.geo = null;
      b.textContent = 'Começar';
      salvarOuvir();
      return;
    }
    if (!navigator.geolocation) return aviso('Este aparelho não informa a localização.', true);
    O.ult = null;
    O.geo = navigator.geolocation.watchPosition(
      (p) => {
        if (!O) return;
        // só soma pontos com boa precisão e passos plausíveis (até 25 km/h)
        if (p.coords.accuracy > 35) return;
        if (O.ult) {
          const d = distM(O.ult.coords, p.coords),
            dt = (p.timestamp - O.ult.timestamp) / 1000;
          if (d > 2 && dt > 0 && d / dt < 7) {
            O.metros += d;
            O.metrosTot += d;
          }
        }
        O.ult = p;
        dist.hidden = false;
        dist.innerHTML = (O.metrosTot / 1000).toFixed(2).replace('.', ',') + '<small> km</small>';
      },
      () => aviso('Permita a localização para contar os quilômetros.', true),
      { enableHighAccuracy: true, maximumAge: 2000 },
    );
    b.textContent = 'Parar';
    if (audio.paused) audio.play().catch(() => {});
  };
}

/* ---------- pagamentos do Clube: quem confirma é o administrador da Nexos (o Pix cai na conta da Nexos) ---------- */
async function painelPagamentos(el, membros) {
  const { data: adm } = await sb.rpc('clube_eh_admin_nexos');
  if (!adm || !el) return;
  const { data } = await sb
    .from('clube_cobrancas')
    .select('*')
    .neq('status', 'cancelada')
    .order('vencimento', { ascending: false })
    .limit(60);
  const nome = (id) => (membros.find((m) => m.user_id === id) || {}).nome || 'Membro';
  const ST = { aberta: 'Em aberto', informada: 'Enviou comprovante', paga: 'Paga' };
  const l = data || [];
  const ordem = { informada: 0, aberta: 1, paga: 2 };
  l.sort((a, b) => ordem[a.status] - ordem[b.status] || (a.vencimento < b.vencimento ? 1 : -1));
  const mes = mesISO();
  const recebido = l.filter((c) => c.status === 'paga' && c.competencia === mes).reduce((a, c) => a + +c.valor, 0);
  el.innerHTML = `<div class="row" style="justify-content:space-between;margin-top:26px"><div class="lbl">Assinaturas do Clube</div><span class="lbl">${brl(recebido)} recebidos em ${nomeMes(mes)}</span></div>
    <div class="lista">${
      l
        .map(
          (c) =>
            `<div><div class="grow"><b>${esc(nome(c.user_id))}</b><div class="lbl">${nomeMes(c.competencia)} · ${brl(c.valor)} · ${ST[c.status]}</div></div>${c.comprovante_path ? `<button class="link" data-ver="${c.id}">Ver</button>` : ''}${c.status === 'informada' || c.status === 'aberta' ? `<button class="btn" data-conf="${c.id}" style="min-height:34px;padding:7px 14px">Confirmar</button>` : ''}</div>`,
        )
        .join('') || '<p class="vazio">Nenhuma assinatura ainda.</p>'
    }</div>`;
  el.onclick = async (e) => {
    const v = e.target.closest('[data-ver]'),
      cf = e.target.closest('[data-conf]');
    if (v) {
      const c = l.find((x) => x.id === v.dataset.ver);
      const { data: u } = await sb.storage.from('clube-comprovantes').createSignedUrl(c.comprovante_path, 600);
      if (u && u.signedUrl) window.open(u.signedUrl, '_blank', 'noopener');
      else aviso('Não foi possível abrir o comprovante.', true);
    }
    if (cf) {
      const c = l.find((x) => x.id === cf.dataset.conf);
      if (!confirm(`Confirmar o pagamento de ${nome(c.user_id)} (${brl(c.valor)}, ${nomeMes(c.competencia)})?`)) return;
      const { error } = await sb.rpc('clube_confirmar_pagamento', { p_id: c.id });
      if (error) return aviso('Não foi possível confirmar.', true);
      aviso('Pagamento confirmado.');
      painelPagamentos(el, membros);
    }
  };
}

/* ---------- meus trechos e caderno de palavras ---------- */
async function viewTrechos() {
  navegar('voce');
  const [{ data }, est] = await Promise.all([
    sb.from('clube_marcas').select('*').eq('user_id', C.user.id).order('criado_em', { ascending: false }),
    estante(),
  ]);
  const tit = Object.fromEntries(est.map((l) => [l.ref, l]));
  $app.innerHTML = `<a href="#/voce" class="lbl row" style="gap:4px;text-decoration:none">${ic('voltar')} Você</a><h1 class="h1" style="margin-top:14px">Meus trechos</h1>
    <div id="tr">${
      (data || [])
        .map(
          (m) =>
            `<div style="padding:16px 0;border-bottom:1px solid var(--line)"><p class="serif" style="line-height:1.55;border-left:3px solid #f3d36b;padding-left:12px">${esc(m.texto)}</p>${m.nota ? `<p style="margin-top:8px;line-height:1.5">${esc(m.nota)}</p>` : ''}<div class="row" style="justify-content:space-between;margin-top:8px"><span class="lbl">${esc((tit[m.ref] || {}).titulo || '')}${m.capitulo ? ' · ' + esc(m.capitulo) : ''}</span><span><button class="link" data-card="${m.id}">Card</button>&nbsp;&nbsp;<button class="link" data-del="${m.id}" style="color:var(--err)">Apagar</button></span></div></div>`,
        )
        .join('') || '<p class="vazio">Selecione um trecho no livro para marcar ou anotar.</p>'
    }</div>`;
  document.getElementById('tr').onclick = async (e) => {
    const c = e.target.closest('[data-card]'),
      d = e.target.closest('[data-del]');
    if (c) {
      const m = data.find((x) => String(x.id) === c.dataset.card);
      cardStory(m.texto, (tit[m.ref] || {}).titulo, (tit[m.ref] || {}).autor);
    }
    if (d && confirm('Apagar este trecho?')) {
      await sb.from('clube_marcas').delete().eq('id', d.dataset.del);
      viewTrechos();
    }
  };
}
async function viewPalavras() {
  navegar('voce');
  const { data } = await sb.from('clube_palavras').select('*').eq('user_id', C.user.id).order('palavra');
  $app.innerHTML = `<a href="#/voce" class="lbl row" style="gap:4px;text-decoration:none">${ic('voltar')} Você</a><h1 class="h1" style="margin-top:14px">Caderno de palavras</h1>
    <p class="lbl" style="margin-top:6px">${(data || []).length} ${(data || []).length === 1 ? 'palavra' : 'palavras'}. No livro, selecione uma palavra e toque em "O que significa?".</p>
    <div class="lista" style="margin-top:8px">${(data || []).map((w) => `<div style="display:block"><b class="serif">${esc(w.palavra)}</b><p style="margin-top:4px;line-height:1.5">${esc(w.significado || 'Sem significado guardado')}</p>${w.livro ? `<div class="lbl" style="margin-top:4px">${esc(w.livro)}</div>` : ''}</div>`).join('')}</div>`;
}

/* ---------- sala de encontros (chamada de vídeo do Clube) ---------- */
const dataHora = (iso) =>
  new Date(iso).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
async function chamarSala(acao) {
  const { data, error } = await sb.functions.invoke('clube-sala', { body: { acao } });
  let erro = data && data.erro;
  if (error)
    try {
      erro = (await error.context.json()).erro;
    } catch {
      erro = 'Não foi possível agora. Tente de novo.';
    }
  if (erro) throw new Error(erro);
  return data;
}
async function salaHTML(el) {
  if (!el) return;
  const { data: s } = await sb
    .from('clube_salas')
    .select('*')
    .is('encerrada_em', null)
    .gt('expira_em', new Date().toISOString())
    .order('aberta_em', { ascending: false })
    .limit(1)
    .maybeSingle();
  const med = C.eu.papel === 'mediadora';
  if (!s && !med) return;
  el.innerHTML = `<div style="margin-top:18px;border:1px solid var(--line);border-radius:14px;padding:16px"><div class="row" style="justify-content:space-between;gap:10px"><div class="grow"><b>Sala de Encontros</b><div class="lbl">${s ? 'A sala está aberta agora' : 'Abra a sala na hora do encontro'}</div></div>
    ${s ? '<button class="btn" id="sala-entrar">Entrar</button>' : '<button class="btn" id="sala-abrir">Abrir a sala</button>'}</div>
    ${s && med ? '<button class="link" id="sala-fim" style="margin-top:10px;color:var(--err)">Encerrar a sala para todos</button>' : ''}</div>`;
  const ab = el.querySelector('#sala-abrir'),
    en = el.querySelector('#sala-entrar'),
    fim = el.querySelector('#sala-fim');
  if (ab)
    ab.onclick = async () => {
      ab.disabled = true;
      try {
        await chamarSala('abrir');
        aviso('Sala aberta. A turma já pode entrar.');
        salaHTML(el);
      } catch (e) {
        ab.disabled = false;
        aviso(e.message, true);
      }
    };
  if (fim)
    fim.onclick = async () => {
      if (!confirm('Encerrar a sala para todos?')) return;
      await chamarSala('encerrar').catch((e) => aviso(e.message, true));
      salaHTML(el);
    };
  if (en) en.onclick = entrarSala;
}
let DailyP = null;
const carregarDaily = () =>
  (DailyP =
    DailyP ||
    new Promise((ok, erro) => {
      if (window.DailyIframe) return ok(window.DailyIframe);
      const sc = document.createElement('script');
      sc.src = 'https://unpkg.com/@daily-co/daily-js@0.93.0/dist/daily.js';
      sc.onload = () => (window.DailyIframe ? ok(window.DailyIframe) : erro(new Error('vazio')));
      sc.onerror = () => {
        DailyP = null;
        erro(new Error('Não foi possível carregar a chamada.'));
      };
      document.head.appendChild(sc);
    }));
async function entrarSala() {
  try {
    const [d, DI] = await Promise.all([chamarSala('entrar'), carregarDaily()]);
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:80;background:#111';
    box.innerHTML =
      '<button id="sala-sai" class="btn" style="position:absolute;top:calc(10px + var(--safe-t));right:12px;z-index:2;background:#b3261e">Sair da sala</button>';
    document.body.appendChild(box);
    const call = DI.createFrame(box, {
      showLeaveButton: false,
      iframeStyle: { position: 'absolute', inset: '0', width: '100%', height: '100%', border: '0' },
    });
    const sair = () => {
      call.leave().finally(() => {
        call.destroy();
        box.remove();
      });
    };
    box.querySelector('#sala-sai').onclick = sair;
    call.on('left-meeting', () => box.isConnected && (call.destroy(), box.remove()));
    await call.join({ url: d.url, token: d.token });
  } catch (e) {
    aviso(e.message, true);
  }
}

/* ---------- maratona de leitura (só o total da turma, sem ranking) ---------- */
async function maratonaHTML(el) {
  if (!el) return;
  const agora = new Date().toISOString();
  const { data: m } = await sb
    .from('clube_maratonas')
    .select('*')
    .gte('fim', agora)
    .order('inicio')
    .limit(1)
    .maybeSingle();
  if (!m) return;
  const ativa = m.inicio <= agora;
  const desenhar = async () => {
    if (!document.body.contains(el)) return clearInterval(t);
    const { data: p } = ativa ? await sb.rpc('clube_maratona_placar', { p_id: m.id }) : { data: null };
    el.innerHTML = `<div style="margin-top:18px;border:1px solid var(--line);border-radius:14px;padding:16px"><b>${esc(m.titulo)}</b><div class="lbl">${ativa ? 'Acontecendo agora, até ' + dataHora(m.fim) : 'Começa ' + dataHora(m.inicio)}</div>
      ${p ? `<div class="grid2" style="margin-top:14px"><div><div class="num">${p.minutos}<small> min</small></div><div class="lbl">a turma já leu</div></div><div><div class="num">${p.pessoas}</div><div class="lbl">${p.pessoas === 1 ? 'pessoa lendo' : 'pessoas lendo'}</div></div></div><div class="lbl" style="margin-top:10px">Você: ${p.eu} min</div>` : ''}</div>`;
  };
  const t = ativa ? setInterval(desenhar, 30000) : 0;
  desenhar();
}

/* ---------- troca de livros físicos ---------- */
async function trocasHTML(el, nomes) {
  const { data } = await sb.from('clube_trocas').select('*').eq('ativo', true).order('criado_em', { ascending: false });
  const TIPO = { emprestar: 'Para emprestar', trocar: 'Para trocar', doar: 'Para doar' };
  el.innerHTML = `<button class="btn bloco" id="tr-novo">Oferecer um livro</button>
    <div class="lista" style="margin-top:8px">${
      (data || [])
        .map((t) => {
          const meu = t.user_id === C.user.id;
          return `<div><div class="grow"><b class="serif">${esc(t.titulo)}</b><div class="lbl">${esc(t.autor)}${t.autor ? ' · ' : ''}${TIPO[t.tipo]} · ${esc((nomes[t.user_id] || {}).nome || 'Membro')}</div>${t.obs ? `<div class="lbl" style="margin-top:4px">${esc(t.obs)}</div>` : ''}</div>${meu ? `<button class="link" data-tira="${t.id}" style="color:var(--err)">Tirar</button>` : `<button class="link" data-quero="${t.id}">Tenho interesse</button>`}</div>`;
        })
        .join('') || '<p class="vazio">Ninguém ofereceu livros ainda. Comece pela sua estante.</p>'
    }</div>`;
  el.querySelector('#tr-novo').onclick = () =>
    abrirFolha(
      `<div class="h2">Oferecer um livro</div><form id="ftr"><label class="campo"><span>Título</span><input name="t" required></label><label class="campo"><span>Autor</span><input name="a"></label>
      <label class="campo"><span>Quero</span><select name="tipo"><option value="emprestar">Emprestar</option><option value="trocar">Trocar</option><option value="doar">Doar</option></select></label>
      <label class="campo"><span>Observação (bairro, estado do livro)</span><input name="o" maxlength="200"></label><button class="btn bloco" style="margin-top:18px">Publicar</button></form>`,
      (r) =>
        (r.querySelector('#ftr').onsubmit = async (e) => {
          e.preventDefault();
          const f = e.target;
          const { error } = await sb.from('clube_trocas').insert({
            titulo: f.t.value.trim(),
            autor: f.a.value.trim(),
            tipo: f.tipo.value,
            obs: f.o.value.trim() || null,
          });
          if (error) return aviso('Não foi possível publicar.', true);
          fecharFolha();
          viewClube('trocas');
        }),
    );
  el.onclick = async (e) => {
    const q = e.target.closest('[data-quero]'),
      x = e.target.closest('[data-tira]');
    if (x && confirm('Tirar este livro da lista?')) {
      await sb.from('clube_trocas').update({ ativo: false }).eq('id', x.dataset.tira);
      return viewClube('trocas');
    }
    if (q) {
      const t = data.find((y) => String(y.id) === q.dataset.quero);
      const dono = primeiroNome((nomes[t.user_id] || {}).nome) || 'pessoal';
      const { error } = await sb
        .from('clube_grupo')
        .insert({ texto: `${dono}, tenho interesse no livro "${t.titulo}" que você colocou na Troca de livros.` });
      if (error) return aviso('Não foi possível avisar.', true);
      aviso(`Avisamos ${dono} no grupo.`);
    }
  };
}

/* ---------- dupla de leitura ---------- */
async function duplaHTML(el, l) {
  if (!el) return;
  const { data: ds } = await sb.from('clube_duplas').select('*').eq('ref', l.id);
  const nomes = await nomesMembros();
  const par = (ds || []).map((d) => (d.a === C.user.id ? d.b : d.a));
  let corpo = '';
  if (par.length) {
    const { data: lt } = await sb
      .from('clube_leituras')
      .select('user_id,progresso,capitulo,status')
      .eq('ref', l.id)
      .in('user_id', par);
    corpo = par
      .map((u) => {
        const x = (lt || []).find((y) => y.user_id === u);
        return `<div class="row" style="margin-top:12px"><div class="grow"><b>${esc((nomes[u] || {}).nome || 'Membro')}</b><div class="lbl">${x ? (x.status === 'lido' ? 'Terminou o livro' : `${Math.round(x.progresso * 100)}%${x.capitulo ? ' · ' + esc(x.capitulo) : ''}`) : 'Ainda não começou'}</div></div></div><div class="bar" style="margin-top:8px"><i style="width:${x ? Math.round(x.progresso * 100) : 0}%"></i></div>`;
      })
      .join('');
  }
  el.innerHTML = `<div class="hr"></div><div class="row" style="justify-content:space-between"><div class="lbl">Dupla de leitura</div><button class="link" id="dp-conv">${par.length ? 'Chamar mais alguém' : 'Ler com alguém'}</button></div>${corpo || '<p class="lbl" style="margin-top:8px">Chame alguém do Clube para ler junto e acompanhar onde cada um está.</p>'}`;
  el.querySelector('#dp-conv').onclick = () => {
    const lista = Object.values(nomes).filter((m) => m.user_id !== C.user.id && !par.includes(m.user_id));
    abrirFolha(
      `<div class="h2">Ler em dupla</div><div class="lista" style="margin-top:8px">${lista.map((m) => `<button data-p="${m.user_id}"><div class="grow" style="text-align:left">${esc(m.nome || 'Membro')}</div></button>`).join('') || '<p class="vazio">Ainda não há outras pessoas no Clube.</p>'}</div>`,
      (r) =>
        r.querySelectorAll('[data-p]').forEach(
          (b) =>
            (b.onclick = async () => {
              const { error } = await sb.from('clube_duplas').insert({ ref: l.id, b: b.dataset.p });
              if (error) return aviso('Não foi possível chamar.', true);
              sb.from('clube_grupo').insert({
                texto: `${primeiroNome(nomes[b.dataset.p].nome)}, bora ler "${l.titulo}" em dupla comigo?`,
              });
              fecharFolha();
              aviso('Dupla criada. Avisamos no grupo.');
              duplaHTML(el, l);
            }),
        ),
    );
  };
}

/* ---------- baixar para ler e ouvir sem internet ---------- */
async function baixarLivro(l) {
  const st = document.getElementById('baixar-st');
  const urls = [l.epub_url, l.capa_url, ...(l.audio || []).map((a) => a.url)].filter(Boolean);
  try {
    const c = await caches.open('clube-baixados');
    let n = 0;
    for (const u of urls) {
      if (st) st.textContent = `Baixando ${++n} de ${urls.length}…`;
      const r = await fetch(u, { mode: u.startsWith(location.origin) || /supabase\.co/.test(u) ? 'cors' : 'no-cors' });
      await c.put(u, r);
    }
    guardar.set('baixado-' + l.id, true);
    guardar.set('livro-' + l.id, l);
    if (st) st.textContent = 'Já está no aparelho';
    aviso('Pronto. Dá para ler sem internet.');
  } catch {
    if (st) st.textContent = 'Não foi possível baixar agora';
    aviso('Não foi possível baixar. Confira a internet.', true);
  }
}

/* ---------- lembrete de leitura (aviso no celular no horário escolhido) ---------- */
const VAPID_PUB = 'BJaMy5iaiHmB1quf2fmZe0m8IabwKFr98xYW9N4y-3yGtQKNTg-CIU9kvt5NwKGsyVFBq-shuTEkVcgDz78gRBo';
const b64u = (s) => {
  const p = '='.repeat((4 - (s.length % 4)) % 4);
  const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...r].map((c) => c.charCodeAt(0)));
};
function folhaLembrete(mes) {
  const atual = (C.eu.prefs || {}).lembrete || '21:00';
  abrirFolha(
    `<div class="h2">Lembrete de leitura</div><p class="lbl" style="margin-top:6px">Todo dia, no horário escolhido, o celular avisa. Se você já tiver lido no dia, o aviso não vem.</p>
    <label class="campo"><span>Horário</span><input id="lb-h" type="time" value="${atual}"></label>
    <button class="btn bloco" id="lb-ok" style="margin-top:18px">Ligar o lembrete</button>
    ${(C.eu.prefs || {}).lembrete ? '<button class="btn claro bloco" id="lb-off" style="margin-top:8px">Desligar</button>' : ''}
    <p class="lbl" style="margin-top:12px">No iPhone, o aviso só funciona com o Clube adicionado à tela de início (Compartilhar, Adicionar à Tela de Início).</p>`,
    (r) => {
      const salvar = async (h) => {
        const prefs = { ...(C.eu.prefs || {}) };
        if (h) prefs.lembrete = h;
        else delete prefs.lembrete;
        const { error } = await sb.from('clube_membros').update({ prefs }).eq('user_id', C.user.id);
        if (error) return aviso('Não foi possível salvar.', true);
        C.eu.prefs = prefs;
        fecharFolha();
        viewVoce(mes);
      };
      r.querySelector('#lb-ok').onclick = async () => {
        try {
          if (!('serviceWorker' in navigator) || !('PushManager' in window))
            throw new Error('Este navegador não recebe avisos.');
          if ((await Notification.requestPermission()) !== 'granted')
            throw new Error('Permita as notificações para receber o lembrete.');
          const reg = await navigator.serviceWorker.register('sw.js');
          await navigator.serviceWorker.ready;
          let sub = await reg.pushManager.getSubscription();
          if (!sub)
            sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID_PUB) });
          const j = sub.toJSON();
          await sb
            .from('clube_push')
            .upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'endpoint' });
          salvar(r.querySelector('#lb-h').value || '21:00');
        } catch (e) {
          aviso(e.message || 'Não foi possível ligar o lembrete.', true);
        }
      };
      const off = r.querySelector('#lb-off');
      if (off) off.onclick = () => salvar(null);
    },
  );
}

/* ---------- indicação pelo gosto ---------- */
async function indicadosHTML(el, acervo) {
  if (!el || !acervo.length) return;
  const [est, { data: turma }, { data: minhasEmo }, { data: emoTurma }] = await Promise.all([
    estante(),
    sb.from('clube_leituras').select('user_id,ref,nota').eq('origem', 'clube').not('nota', 'is', null),
    sb.from('clube_emocoes').select('emocoes').eq('user_id', C.user.id),
    sb.from('clube_emocoes').select('user_id,emocoes'),
  ]);
  const lidos = new Set(est.map((l) => l.ref));
  const paisesLidos = new Set(est.map((l) => l.pais_cod).filter(Boolean));
  // pessoas que sentem parecido: dividem as emoções que eu mais marco
  const meu = {};
  (minhasEmo || []).forEach((e) => e.emocoes.forEach((k) => (meu[k] = (meu[k] || 0) + 1)));
  const afin = {};
  (emoTurma || []).forEach(
    (e) =>
      e.user_id !== C.user.id &&
      e.emocoes.forEach((k) => meu[k] && (afin[e.user_id] = (afin[e.user_id] || 0) + meu[k])),
  );
  const pts = {};
  (turma || []).forEach((t) => {
    if (lidos.has(t.ref) || t.user_id === C.user.id) return;
    pts[t.ref] = (pts[t.ref] || 0) + (t.nota - 2.5) * (1 + (afin[t.user_id] || 0) / 5);
  });
  const lista = acervo
    .filter((l) => !lidos.has(l.id))
    .map((l) => [l, (pts[l.id] || 0) + (l.pais_cod && !paisesLidos.has(l.pais_cod) ? 1 : 0) + (l.epub_url ? 0.5 : 0)])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([l]) => l);
  if (!lista.length) return;
  el.innerHTML = `<div class="lbl" style="margin-top:26px">Indicados para você</div><div class="lista">${lista.map((l) => `<a href="#/livro/${l.id}">${capaHTML(l, 46)}<div class="grow"><div class="serif" style="font-weight:600">${esc(l.titulo)}</div><div class="lbl">${esc([l.autor, l.pais].filter(Boolean).join(' · '))}</div></div></a>`).join('')}</div>`;
}

/* ---------- livros físicos (código de barras ou ISBN) ---------- */
async function fisicosHTML(el) {
  if (!el) return;
  const est = (await estante()).filter((l) => l.origem === 'fisico');
  el.innerHTML =
    est
      .map(
        (l) =>
          `<button data-fis="${l.ref}"><div class="grow" style="text-align:left"><div class="serif" style="font-weight:600">${esc(l.titulo)}</div><div class="lbl">${esc(l.autor)} · ${l.status === 'lido' ? 'lido' : Math.round(l.progresso * 100) + '%'}</div></div></button>`,
      )
      .join('') || '<p class="vazio">Aponte a câmera para o código de barras do livro para colocar na sua estante.</p>';
  el.onclick = (e) => {
    const b = e.target.closest('[data-fis]');
    if (!b) return;
    const l = est.find((x) => x.ref === b.dataset.fis);
    abrirFolha(
      `<div class="h2">${esc(l.titulo)}</div><label class="campo"><span id="pf-v">${Math.round(l.progresso * 100)}%</span><input id="pf" type="range" min="0" max="100" value="${Math.round(l.progresso * 100)}" style="width:100%"></label><button class="btn bloco" id="pf-ok" style="margin-top:18px">Salvar</button><button class="btn claro bloco" id="pf-del" style="margin-top:8px">Tirar da estante</button>`,
      (r) => {
        const rg = r.querySelector('#pf');
        rg.oninput = () => (r.querySelector('#pf-v').textContent = rg.value + '%');
        r.querySelector('#pf-ok').onclick = async () => {
          const pct = +rg.value / 100;
          await sb
            .from('clube_leituras')
            .update({
              progresso: pct,
              status: pct >= 1 ? 'lido' : 'lendo',
              terminado_em: pct >= 1 ? new Date().toISOString() : null,
              atualizado_em: new Date().toISOString(),
            })
            .eq('user_id', C.user.id)
            .eq('ref', l.ref);
          fecharFolha();
          fisicosHTML(el);
        };
        r.querySelector('#pf-del').onclick = async () => {
          await sb.from('clube_leituras').delete().eq('user_id', C.user.id).eq('ref', l.ref);
          fecharFolha();
          fisicosHTML(el);
        };
      },
    );
  };
}
async function buscarIsbn(isbn) {
  try {
    const r = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`);
    const j = await r.json();
    const v = j.items && j.items[0] && j.items[0].volumeInfo;
    if (v) return { titulo: v.title + (v.subtitle ? ': ' + v.subtitle : ''), autor: (v.authors || []).join(', ') };
  } catch {}
  try {
    const r = await fetch(`https://openlibrary.org/isbn/${isbn}.json`);
    if (r.ok) {
      const j = await r.json();
      return { titulo: j.title, autor: '' };
    }
  } catch {}
  return null;
}
function folhaFisico() {
  const temCamera = 'BarcodeDetector' in window && navigator.mediaDevices;
  abrirFolha(
    `<div class="h2">Adicionar livro físico</div>
    ${temCamera ? '<video id="cam" playsinline muted style="width:100%;border-radius:14px;margin-top:12px;background:#111;aspect-ratio:4/3;object-fit:cover"></video><p class="lbl" style="margin-top:8px">Aponte para o código de barras atrás do livro.</p>' : ''}
    <label class="campo"><span>Ou digite o ISBN</span><input id="isbn" inputmode="numeric" placeholder="978…"></label>
    <div id="isbn-res"></div>
    <button class="btn bloco" id="isbn-ok" style="margin-top:14px">Buscar</button>`,
    async (r) => {
      let stream = null,
        parar = false;
      const mostrar = async (isbn) => {
        parar = true;
        if (stream) stream.getTracks().forEach((t) => t.stop());
        r.querySelector('#isbn').value = isbn;
        r.querySelector('#isbn-res').innerHTML = '<p class="lbl" style="margin-top:12px">Buscando…</p>';
        const d = await buscarIsbn(isbn);
        r.querySelector('#isbn-res').innerHTML =
          `<label class="campo"><span>Título</span><input id="fx-t" value="${esc((d && d.titulo) || '')}"></label><label class="campo"><span>Autor</span><input id="fx-a" value="${esc((d && d.autor) || '')}"></label><button class="btn bloco" id="fx-ok" style="margin-top:14px">Pôr na estante</button>`;
        r.querySelector('#fx-ok').onclick = async () => {
          const titulo = r.querySelector('#fx-t').value.trim();
          if (!titulo) return aviso('Escreva o título.', true);
          const { error } = await sb.from('clube_leituras').insert({
            ref: crypto.randomUUID(),
            origem: 'fisico',
            titulo,
            autor: r.querySelector('#fx-a').value.trim(),
            status: 'lendo',
            progresso: 0,
          });
          if (error) return aviso('Não foi possível salvar.', true);
          fecharFolha();
          aviso('Livro na estante.');
          fisicosHTML(document.getElementById('fisicos'));
        };
      };
      r.querySelector('#isbn-ok').onclick = () => {
        const v = r.querySelector('#isbn').value.replace(/\D/g, '');
        if (v.length !== 10 && v.length !== 13) return aviso('O ISBN tem 10 ou 13 números.', true);
        mostrar(v);
      };
      const obs = new MutationObserver(() => {
        if (!r.isConnected) {
          parar = true;
          if (stream) stream.getTracks().forEach((t) => t.stop());
          obs.disconnect();
        }
      });
      obs.observe($folha, { childList: true });
      if (!temCamera) return;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        const v = r.querySelector('#cam');
        v.srcObject = stream;
        await v.play();
        const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a'] });
        const ler = async () => {
          if (parar) return;
          const cs = await det.detect(v).catch(() => []);
          const c = cs.find((x) => /^97[89]\d{10}$/.test(x.rawValue)) || cs[0];
          if (c) return mostrar(c.rawValue);
          setTimeout(ler, 300);
        };
        ler();
      } catch {
        const v = r.querySelector('#cam');
        if (v) v.remove();
      }
    },
  );
}

/* ---------- jornada: mapa das emoções, diário e cartão do livro ---------- */
async function viewJornada(ref) {
  navegar('voce');
  const [{ data: emos }, { data: lt }, { data: ses }] = await Promise.all([
    sb.from('clube_emocoes').select('*').eq('user_id', C.user.id).eq('ref', ref).order('criado_em'),
    sb.from('clube_leituras').select('*').eq('user_id', C.user.id).eq('ref', ref).maybeSingle(),
    sb.from('clube_sessoes').select('segundos').eq('user_id', C.user.id).eq('ref', ref),
  ]);
  const l = lt || { titulo: 'Livro', autor: '' };
  const seg = (ses || []).reduce((a, s) => a + s.segundos, 0);
  const cont = {};
  (emos || []).forEach((e) => e.emocoes.forEach((k) => (cont[k] = (cont[k] || 0) + 1)));
  const top = Object.entries(cont).sort((a, b) => b[1] - a[1]);
  const modo = guardar.get('modo-emo', 'emoji');
  const marcaEmo = (k) =>
    EMO[k]
      ? modo === 'cor'
        ? `<span class="dot" style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${EMO[k][4]}" title="${esc(emoNome(EMO[k]))}"></span>`
        : `<span title="${esc(emoNome(EMO[k]))}">${EMO[k][3]}</span>`
      : '';
  $app.innerHTML = `<a href="#/voce" class="lbl row" style="gap:4px;text-decoration:none">${ic('voltar')} Você</a>
    <div class="lbl" style="margin-top:14px">Sua jornada</div><h1 class="h1">${esc(l.titulo)}</h1>
    <div class="grid2" style="margin-top:20px"><div><div class="num">${minTxt(seg)}</div><div class="lbl">de leitura</div></div><div><div class="num">${(emos || []).length}</div><div class="lbl">capítulos sentidos</div></div></div>
    ${
      top.length
        ? `<div class="hr"></div><div class="lbl">O que este livro mais fez você sentir</div><div class="chips" style="margin-top:10px">${top
            .slice(0, 5)
            .map(
              ([k, n]) => `<span class="chip">${marcaEmo(k)} ${esc(EMO[k] ? emoNome(EMO[k]) : k)} <b>${n}</b></span>`,
            )
            .join('')}</div>`
        : ''
    }
    <div class="hr"></div><div class="lbl">Mapa das emoções, capítulo por capítulo</div>
    <div style="margin-top:6px">${(emos || []).map((e) => `<div style="padding:12px 0;border-bottom:1px solid var(--line)"><div class="row" style="justify-content:space-between"><b style="font-size:14px">${esc(e.capitulo)}</b><span style="font-size:18px;letter-spacing:2px">${e.emocoes.map(marcaEmo).join(' ')}</span></div>${e.comentario ? `<p class="serif" style="margin-top:6px;line-height:1.55;color:var(--mid)">${esc(e.comentario)}</p>` : ''}</div>`).join('') || '<p class="vazio">No fim de cada capítulo, marque como você ficou. O mapa e o diário aparecem aqui.</p>'}</div>
    <button class="btn bloco" id="cartao" style="margin-top:22px">Cartão do livro para o story</button>`;
  document.getElementById('cartao').onclick = () => cartaoLivro(l, seg, top[0] && top[0][0]);
}
async function cartaoLivro(l, seg, emo) {
  await document.fonts.ready;
  const cv = document.createElement('canvas');
  cv.width = 1080;
  cv.height = 1920;
  const g = cv.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 1080, 1920);
  const { data: liv } =
    l.origem === 'clube'
      ? await sb.from('clube_livros').select('cor,capa_url').eq('id', l.ref).maybeSingle()
      : { data: null };
  // capa: a imagem quando existe, senão o bloco de cor com o título
  const cx = 340,
    cy = 300,
    cw = 400,
    ch = 600;
  let desenhou = false;
  if (liv && liv.capa_url)
    desenhou = await new Promise((ok) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => {
        g.drawImage(im, cx, cy, cw, ch);
        ok(true);
      };
      im.onerror = () => ok(false);
      im.src = liv.capa_url;
    });
  if (!desenhou) {
    g.fillStyle = (liv && liv.cor) || '#3b2a20';
    g.fillRect(cx, cy, cw, ch);
    g.fillStyle = '#fff';
    g.font = '600 44px Literata';
    String(l.titulo)
      .split(' ')
      .reduce((ls, w) => {
        const t = (ls[ls.length - 1] || '') + ' ' + w;
        if (g.measureText(t.trim()).width > 330 && ls[ls.length - 1]) ls.push(w);
        else ls[ls.length - 1 >= 0 ? ls.length - 1 : 0] = t.trim();
        return ls;
      }, [])
      .slice(0, 5)
      .forEach((t, i) => g.fillText(t, cx + 34, cy + 80 + i * 56));
  }
  g.textAlign = 'center';
  g.fillStyle = '#16181d';
  g.font = '600 56px Literata';
  g.fillText('Terminei', 540, 1030);
  g.font = '400 44px Literata';
  g.fillText(String(l.titulo).slice(0, 36), 540, 1100);
  g.fillStyle = '#5f636b';
  g.font = '500 32px Inter';
  g.fillText(String(l.autor || '').slice(0, 50), 540, 1150);
  g.fillStyle = '#0b2352';
  g.font = '400 64px Inter';
  if (l.nota) g.fillText('★'.repeat(l.nota) + '☆'.repeat(5 - l.nota), 540, 1270);
  g.fillStyle = '#16181d';
  g.font = '500 36px Inter';
  g.fillText(`${minTxt(seg)} de leitura`, 540, 1380);
  if (emo && EMO[emo]) g.fillText(`O que mais senti: ${emoNome(EMO[emo]).toLowerCase()} ${EMO[emo][3]}`, 540, 1440);
  g.fillStyle = '#0b2352';
  g.font = '600 32px Inter';
  g.fillText('Clube de Leitura Nexos', 540, 1760);
  const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
  const arq = new File([blob], 'livro-terminado-clube-nexos.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [arq] }))
    try {
      await navigator.share({ files: [arq] });
      return;
    } catch {}
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = arq.name;
  a.click();
}

/* ---------- retrospectiva do ano ---------- */
async function viewRetro() {
  navegar('voce');
  const ano = hojeISO().slice(0, 4);
  const [ses, est, { data: emos }, { count: nPal }] = await Promise.all([
    minhasSessoes(`${ano}-01-01`),
    estante(),
    sb.from('clube_emocoes').select('emocoes,criado_em').eq('user_id', C.user.id).gte('criado_em', `${ano}-01-01`),
    sb
      .from('clube_palavras')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', C.user.id)
      .gte('criado_em', `${ano}-01-01`),
  ]);
  const lidos = est.filter((l) => l.status === 'lido' && (l.terminado_em || '').startsWith(ano));
  const seg = ses.reduce((a, s) => a + s.segundos, 0);
  const ouvir = ses.filter((s) => s.modo === 'ouvir').reduce((a, s) => a + s.segundos, 0);
  const km = ses.reduce((a, s) => a + (s.metros || 0), 0) / 1000;
  const dias = new Set(ses.map((s) => s.dia)).size;
  const porMes = {};
  ses.forEach((s) => (porMes[s.dia.slice(5, 7)] = (porMes[s.dia.slice(5, 7)] || 0) + s.segundos));
  const melhorMes = Object.entries(porMes).sort((a, b) => b[1] - a[1])[0];
  const cont = {};
  (emos || []).forEach((e) => e.emocoes.forEach((k) => (cont[k] = (cont[k] || 0) + 1)));
  const topEmo = Object.entries(cont).sort((a, b) => b[1] - a[1])[0];
  const paises = new Set(lidos.map((l) => l.pais_cod).filter(Boolean));
  const melhor = lidos.filter((l) => l.nota).sort((a, b) => b.nota - a.nota)[0];
  const item = (n, t) => `<div><div class="num">${n}</div><div class="lbl">${t}</div></div>`;
  $app.innerHTML = `<a href="#/voce" class="lbl row" style="gap:4px;text-decoration:none">${ic('voltar')} Você</a>
    <div class="lbl" style="margin-top:14px">Retrospectiva</div><h1 class="h1">Seu ano de leitura em ${ano}</h1>
    ${hojeISO().slice(5, 7) !== '12' ? '<p class="lbl" style="margin-top:6px">A retrospectiva completa sai em dezembro. Até lá, ela vai se formando aqui.</p>' : ''}
    <div class="grid2" style="margin-top:22px">${item(lidos.length, lidos.length === 1 ? 'livro terminado' : 'livros terminados')}${item(minTxt(seg), 'de leitura')}${item(dias, dias === 1 ? 'dia com leitura' : 'dias com leitura')}${item(paises.size, paises.size === 1 ? 'país visitado' : 'países visitados')}${ouvir ? item(minTxt(ouvir), 'de audiobook') : ''}${km >= 0.1 ? item(km.toFixed(1).replace('.', ',') + ' km', 'ouvindo e andando') : ''}${nPal ? item(nPal, nPal === 1 ? 'palavra nova' : 'palavras novas') : ''}</div>
    ${melhorMes ? `<div class="hr"></div><div class="lbl">Seu mês de mais leitura</div><p class="serif" style="font-size:22px;margin-top:6px">${MESES[+melhorMes[0] - 1]}, com ${minTxt(melhorMes[1])}</p>` : ''}
    ${topEmo && EMO[topEmo[0]] ? `<div class="hr"></div><div class="lbl">A emoção do seu ano</div><p class="serif" style="font-size:22px;margin-top:6px">${EMO[topEmo[0]][3]} ${esc(emoNome(EMO[topEmo[0]]))}</p>` : ''}
    ${melhor ? `<div class="hr"></div><div class="lbl">O livro que você mais gostou</div><p class="serif" style="font-size:22px;margin-top:6px">${esc(melhor.titulo)}</p>` : ''}
    ${lidos.length ? `<div class="hr"></div><div class="lbl">Tudo o que você leu</div><div class="lista">${lidos.map((l) => `<div><div class="grow"><b class="serif">${esc(l.titulo)}</b><div class="lbl">${esc(l.autor)}</div></div><span class="lbl">${l.nota ? '★'.repeat(l.nota) : ''}</span></div>`).join('')}</div>` : ''}
    <div class="hr"></div><div class="lbl">Seu mapa de ${ano}</div><div id="retro-mapa" style="margin-top:12px"></div>`;
  desenharMapa(document.getElementById('retro-mapa'), lidos);
}

/* ---------- perfil do leitor ---------- */
async function viewPerfil(uid) {
  navegar('voce');
  const nomes = await nomesMembros();
  const { data: pm } = await sb.from('clube_membros').select('nome,papel,perfil').eq('user_id', uid).maybeSingle();
  const p = pm || nomes[uid] || {};
  const pf = p.perfil || {};
  const { data } = await sb
    .from('clube_leituras')
    .select('*')
    .eq('user_id', uid)
    .eq('origem', 'clube')
    .order('atualizado_em', { ascending: false });
  const l = data || [];
  const lidos = l.filter((x) => x.status === 'lido');
  const lendo = l.filter((x) => x.status === 'lendo');
  $app.innerHTML = `<a href="javascript:history.back()" class="lbl row" style="gap:4px;text-decoration:none">${ic('voltar')} Voltar</a>
    <div class="lbl" style="margin-top:14px">${p.papel === 'mediadora' ? 'Mediadora do Clube' : 'Membro do Clube'}</div><h1 class="h1">${esc(p.nome || 'Membro')}</h1>
    ${pf.sobre ? `<p class="serif" style="margin-top:10px;font-size:17px;line-height:1.55;color:var(--mid)">“${esc(pf.sobre)}”</p>` : ''}
    ${pf.melhor_livro ? `<div class="hr"></div><div class="lbl">A melhor leitura que já fez</div><p class="serif" style="font-size:20px;margin-top:6px">${esc(pf.melhor_livro)}${pf.melhor_autor ? `<span class="lbl" style="font-family:Inter"> · ${esc(pf.melhor_autor)}</span>` : ''}</p>` : ''}
    ${pf.autor_favorito ? `<div class="lbl" style="margin-top:14px">Autor favorito</div><p style="margin-top:4px">${esc(pf.autor_favorito)}</p>` : ''}
    ${(pf.generos || []).length ? `<div class="chips" style="margin-top:14px">${pf.generos.map((g) => `<span class="chip">${esc(g)}</span>`).join('')}</div>` : ''}
    <div class="grid2" style="margin-top:20px"><div><div class="num">${lidos.length}</div><div class="lbl">${lidos.length === 1 ? 'livro lido' : 'livros lidos'}</div></div><div><div class="num">${new Set(lidos.map((x) => x.pais_cod).filter(Boolean)).size}</div><div class="lbl">países</div></div></div>
    ${lendo.length ? `<div class="hr"></div><div class="lbl">Lendo agora</div><div class="lista">${lendo.map((x) => `<div><div class="grow"><b class="serif">${esc(x.titulo)}</b><div class="lbl">${Math.round(x.progresso * 100)}%</div></div></div>`).join('')}</div>` : ''}
    <div class="hr"></div><div class="lbl">Estante</div><div class="lista">${lidos.map((x) => `<div><div class="grow"><b class="serif">${esc(x.titulo)}</b><div class="lbl">${esc(x.autor)}</div>${x.resenha ? `<p style="margin-top:6px;line-height:1.5">${esc(x.resenha)}</p>` : ''}</div><span class="lbl">${x.nota ? '★'.repeat(x.nota) : ''}</span></div>`).join('') || '<p class="vazio">Nenhum livro terminado ainda.</p>'}</div>
    <div class="hr"></div><div class="lbl">Mapa</div><div id="pf-mapa" style="margin-top:12px"></div>`;
  desenharMapa(document.getElementById('pf-mapa'), lidos);
}

/* ---------- editor de livros (mediadora) ---------- */
function folhaLivro(l) {
  l = l || { dominio_publico: true, audio: [], personagens: [] };
  const paises = Object.keys(C.cache.mapaChaves || {});
  const opcoesPais = (lista) =>
    '<option value="">Escolha</option>' +
    lista
      .map((k) => [k, nomePais(k)])
      .sort((a, b) => a[1].localeCompare(b[1], 'pt'))
      .map(([k, n]) => `<option value="${k}" ${l.pais_cod === k ? 'selected' : ''}>${esc(n)}</option>`)
      .join('');
  abrirFolha(
    `<div class="h2">${l.id ? 'Editar livro' : 'Adicionar livro'}</div><form id="fl">
    <label class="campo"><span>Título</span><input name="titulo" required value="${esc(l.titulo || '')}"></label>
    <label class="campo"><span>Autor</span><input name="autor" required value="${esc(l.autor || '')}"></label>
    <div class="grid2" style="row-gap:0"><label class="campo"><span>País</span><select name="pais_cod" id="fl-pais">${opcoesPais(paises)}</select></label><label class="campo"><span>Ano</span><input name="ano" type="number" inputmode="numeric" value="${l.ano || ''}"></label></div>
    <label class="row" style="margin-top:14px;gap:10px"><input type="checkbox" name="dp" ${l.dominio_publico ? 'checked' : ''}> <span>É de domínio público (o texto pode ficar no app)</span></label>
    <label class="campo"><span>Arquivo EPUB ${l.epub_url ? '(já tem; envie outro para trocar)' : ''}</span><input name="epub" type="file" accept=".epub,application/epub+zip"></label>
    <label class="campo"><span>Capa (imagem)</span><input name="capa" type="file" accept="image/*"></label>
    <label class="campo"><span>Sinopse</span><textarea name="sinopse" rows="3">${esc(l.sinopse || '')}</textarea></label>
    <label class="campo"><span>Época e lugar da história</span><textarea name="contexto" rows="3">${esc(l.contexto || '')}</textarea></label>
    <label class="campo"><span>Personagens (um por linha: Nome | quem é)</span><textarea name="pers" rows="4">${esc((l.personagens || []).map((p) => `${p.nome} | ${p.quem || ''}`).join('\n'))}</textarea></label>
    <label class="campo"><span>Audiobook (uma faixa por linha: Título | endereço do áudio)</span><textarea name="audio" rows="4" placeholder="Capítulo 1 | https://archive.org/…mp3">${esc((l.audio || []).map((a) => `${a.titulo || ''} | ${a.url}`).join('\n'))}</textarea></label>
    <label class="campo"><span>Trilha do livro (link da playlist)</span><input name="trilha_url" type="url" value="${esc(l.trilha_url || '')}"></label>
    <label class="campo"><span>Livro e filme (onde assistir a adaptação)</span><input name="adaptacao" value="${esc(l.adaptacao || '')}"></label>
    <button class="btn bloco" style="margin-top:18px">Salvar</button></form>`,
    (r) => {
      if (!paises.length)
        mapaDados().then((m) => {
          C.cache.mapaChaves = m;
          r.querySelector('#fl-pais').innerHTML = opcoesPais(Object.keys(m).filter((k) => k.length === 2));
        });
      r.querySelector('#fl').onsubmit = async (e) => {
        e.preventDefault();
        const f = e.target;
        const b = f.querySelector('button');
        b.disabled = true;
        b.textContent = 'Salvando…';
        const v = (k) => f[k].value.trim() || null;
        const subir = async (arq, pasta) => {
          const ext = (arq.name.split('.').pop() || 'bin').toLowerCase();
          const cam = `${pasta}/${crypto.randomUUID()}.${ext}`;
          const { error } = await sb.storage
            .from('clube-livros')
            .upload(cam, arq, { contentType: arq.type || undefined });
          if (error) throw error;
          return sb.storage.from('clube-livros').getPublicUrl(cam).data.publicUrl;
        };
        try {
          const row = {
            titulo: v('titulo'),
            autor: v('autor'),
            pais_cod: f.pais_cod.value || null,
            pais: f.pais_cod.value ? nomePais(f.pais_cod.value) : null,
            ano: +f.ano.value || null,
            dominio_publico: f.dp.checked,
            sinopse: v('sinopse'),
            contexto: v('contexto'),
            trilha_url: v('trilha_url'),
            adaptacao: v('adaptacao'),
            personagens: f.pers.value
              .split('\n')
              .map((x) => x.split('|').map((y) => y.trim()))
              .filter((x) => x[0])
              .map(([nome, quem]) => ({ nome, quem: quem || '' })),
            audio: f.audio.value
              .split('\n')
              .map((x) => x.split('|').map((y) => y.trim()))
              .filter((x) => /^https:\/\//.test(x[x.length - 1]))
              .map((x) => ({ titulo: x.length > 1 ? x[0] : '', url: x[x.length - 1] })),
          };
          if (!l.id) row.cor = ['#3b2a20', '#5a6b4a', '#2f3e5c', '#6b3a3a', '#4b4453'][Math.floor(Math.random() * 5)];
          if (f.epub.files[0]) {
            if (!f.dp.checked) throw new Error('Só livros de domínio público podem ter o texto no app.');
            row.epub_url = await subir(f.epub.files[0], 'epub');
          }
          if (!f.dp.checked) row.epub_url = null;
          if (f.capa.files[0]) row.capa_url = await subir(f.capa.files[0], 'capas');
          const q = l.id ? sb.from('clube_livros').update(row).eq('id', l.id) : sb.from('clube_livros').insert(row);
          const { error } = await q;
          if (error) throw error;
          fecharFolha();
          C.cache = {};
          aviso('Livro salvo.');
          viewMediadora();
        } catch (er) {
          b.disabled = false;
          b.textContent = 'Salvar';
          aviso(er.message && /domínio/.test(er.message) ? er.message : 'Não foi possível salvar.', true);
        }
      };
    },
  );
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
  const paises = new Set(
    est.filter((l) => l.status === 'lido' && (l.pais_cod || l.pais)).map((l) => l.pais_cod || l.pais),
  );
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
    <div class="hr"></div><div class="lbl">Mapa das suas leituras</div><div id="mapa" style="margin-top:12px;min-height:120px"></div>
    <div class="hr"></div><div class="lbl">Selos</div><div id="selos" style="margin-top:12px"></div>
    <div class="hr"></div>
    <div class="lista">
      <a href="#/retro"><div class="grow">Retrospectiva de ${ano}</div></a>
      <a href="#/perfil/${C.user.id}"><div class="grow">Meu perfil de ${fem() ? 'leitora' : 'leitor'}</div></a>
      <a href="#/trechos"><div class="grow">Meus trechos e anotações</div></a>
      <button id="lembrete"><div class="grow" style="text-align:left">Lembrete de leitura</div><span class="lbl">${(C.eu.prefs || {}).lembrete || 'Desligado'}</span></button>
      <a href="#/palavras"><div class="grow">Caderno de palavras</div></a>
      <button id="meta"><div class="grow" style="text-align:left">Meta do ano</div><span class="lbl">${C.eu.meta_ano ? C.eu.meta_ano + ' livros' : 'Definir'}</span></button>
      <button id="trato"><div class="grow" style="text-align:left">Tratamento no app</div><span class="lbl">${fem() ? 'Leitora' : 'Leitor'}</span></button>
      ${C.eu.papel === 'mediadora' ? '<a href="#/mediadora"><div class="grow">Painel da mediadora</div></a>' : ''}
      <button id="sair"><div class="grow" style="text-align:left;color:var(--err)">Sair</div></button>
    </div>`;
  $app.querySelectorAll('[data-mes]').forEach((b) => (b.onclick = () => viewVoce(b.dataset.mes)));
  desenharMapa(document.getElementById('mapa'), est);
  desenharSelos(document.getElementById('selos'), est, dias);
  document.getElementById('sair').onclick = sair;
  document.getElementById('lembrete').onclick = () => folhaLembrete(mes);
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
  const ST = { aguardando: 'Aguardando aprovação', ativo: 'Ativo', pendente: 'Pagamento pendente', inativo: 'Inativo' };
  const pedidos = (membros || []).filter((x) => x.status === 'aguardando');
  $app.innerHTML = `<a href="#/voce" class="lbl row" style="gap:4px;text-decoration:none">${ic('voltar')} Você</a>
    <h1 class="h1" style="margin-top:14px">Painel da mediadora</h1>
    ${
      pedidos.length
        ? `<div class="lbl" style="margin-top:26px">Pedidos para entrar (${pedidos.length})</div><div class="lista" id="pedidos">${pedidos
            .map(
              (x) =>
                `<div style="flex-wrap:wrap"><div class="grow"><b>${esc(x.nome || 'Sem nome')}</b><div class="lbl">${x.plano === 'aluno_nexos' ? 'Aluno da Nexos (de graça)' : 'De fora (assinatura de R$ 30)'} · pediu em ${new Date(x.criado_em).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}</div><div class="lbl" data-mail="${x.user_id}"></div>${x.perfil && x.perfil.melhor_livro ? `<div class="lbl" style="margin-top:4px">Melhor leitura: ${esc(x.perfil.melhor_livro)}${x.perfil.melhor_autor ? ' (' + esc(x.perfil.melhor_autor) + ')' : ''}${x.perfil.livros_ano ? ' · lê ' + esc(x.perfil.livros_ano) + ' livros por ano' : ''}</div>` : ''}<div class="lbl" data-contato="${x.user_id}"></div></div><button class="btn" data-ok="${x.user_id}" style="min-height:36px;padding:8px 16px">Aceitar</button><button class="link" data-nao="${x.user_id}" style="color:var(--err)">Recusar</button></div>`,
            )
            .join('')}</div>`
        : ''
    }
    <div class="row" style="justify-content:space-between;margin-top:26px"><div class="lbl">Livro do mês</div><button class="link" id="novo-mes">Definir</button></div>
    <div class="lista">${(meses || []).map((x) => `<div><div class="grow"><b class="serif">${esc(x.livro.titulo)}</b><div class="lbl">${nomeMes(x.mes)} de ${x.mes.slice(0, 4)}${x.encontro_em ? ' · encontro em ' + new Date(x.encontro_em).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</div></div></div>`).join('') || '<p class="vazio">Nenhum livro do mês ainda.</p>'}</div>
    <div class="row" style="justify-content:space-between;margin-top:26px"><div class="lbl">Livros do clube</div><button class="link" id="novo-livro">Adicionar</button></div>
    <div class="lista">${(livros || []).map((l) => `<button data-livro="${l.id}"><div class="grow" style="text-align:left"><b class="serif">${esc(l.titulo)}</b><div class="lbl">${esc(l.autor)}</div></div></button>`).join('') || '<p class="vazio">Nenhum livro cadastrado.</p>'}</div>
    <div id="pagamentos"></div>
    <div class="row" style="justify-content:space-between;margin-top:26px"><div class="lbl">Maratonas de leitura</div><button class="link" id="nova-mar">Criar</button></div>
    <div class="lista" id="mar-l"></div>
    <div class="lbl" style="margin-top:26px">Membros (${(membros || []).length})</div>
    <div class="lista">${(membros || []).map((x) => `<button data-u="${x.user_id}"><div class="grow" style="text-align:left"><b>${esc(x.nome || 'Sem nome')}</b><div class="lbl">${PL[x.plano]} · ${ST[x.status]}${x.papel === 'mediadora' ? ' · mediadora' : ''}</div></div></button>`).join('')}</div>`;
  document.getElementById('novo-livro').onclick = () => folhaLivro(null);
  painelPagamentos(document.getElementById('pagamentos'), membros || []);
  sb.from('clube_maratonas')
    .select('*')
    .order('inicio', { ascending: false })
    .limit(10)
    .then(({ data }) => {
      const el = document.getElementById('mar-l');
      if (el)
        el.innerHTML =
          (data || [])
            .map(
              (m) =>
                `<div><div class="grow"><b>${esc(m.titulo)}</b><div class="lbl">${dataHora(m.inicio)} até ${dataHora(m.fim)}</div></div></div>`,
            )
            .join('') || '<p class="vazio">Nenhuma maratona ainda.</p>';
    });
  document.getElementById('nova-mar').onclick = () =>
    abrirFolha(
      `<div class="h2">Maratona de leitura</div><form id="fmar"><label class="campo"><span>Nome</span><input name="t" required value="Maratona de fim de semana"></label>
      <label class="campo"><span>Começa</span><input name="i" type="datetime-local" required></label><label class="campo"><span>Termina</span><input name="f" type="datetime-local" required></label>
      <button class="btn bloco" style="margin-top:18px">Criar</button></form>`,
      (r) =>
        (r.querySelector('#fmar').onsubmit = async (e) => {
          e.preventDefault();
          const f = e.target;
          const iso = (v) => new Date(v + ':00-03:00').toISOString();
          if (f.f.value <= f.i.value) return aviso('O fim precisa ser depois do começo.', true);
          const { error } = await sb
            .from('clube_maratonas')
            .insert({ titulo: f.t.value.trim(), inicio: iso(f.i.value), fim: iso(f.f.value) });
          if (error) return aviso('Não foi possível criar.', true);
          fecharFolha();
          viewMediadora();
        }),
    );
  $app.querySelectorAll('[data-livro]').forEach(
    (b) =>
      (b.onclick = async () => {
        const { data } = await sb.from('clube_livros').select('*').eq('id', b.dataset.livro).maybeSingle();
        if (data) folhaLivro(data);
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
  // pedidos: o e-mail ajuda a reconhecer a pessoa; aceitar ou recusar vale para todas as mediadoras
  const ped = document.getElementById('pedidos');
  if (ped) {
    sb.functions.invoke('clube-membros', { body: { acao: 'emails' } }).then(({ data }) => {
      const em = (data && data.emails) || {};
      ped.querySelectorAll('[data-mail]').forEach((d) => (d.textContent = em[d.dataset.mail] || ''));
    });
    sb.from('clube_membros_priv')
      .select('*')
      .in(
        'user_id',
        pedidos.map((x) => x.user_id),
      )
      .then(({ data }) =>
        (data || []).forEach((c) => {
          const d = ped.querySelector(`[data-contato="${c.user_id}"]`);
          if (d) d.textContent = [c.telefone, c.cidade].filter(Boolean).join(' · ');
        }),
      );
    ped.onclick = async (e) => {
      const ok = e.target.closest('[data-ok]'),
        nao = e.target.closest('[data-nao]');
      if (!ok && !nao) return;
      const uid = (ok || nao).dataset[ok ? 'ok' : 'nao'];
      const x = membros.find((m) => m.user_id === uid);
      if (nao && !confirm(`Recusar o pedido de ${x.nome || 'esta pessoa'}?`)) return;
      const { error } = await sb.rpc('clube_aprovar', { p_user: uid, p_aceitar: !!ok });
      if (error) return aviso('Não foi possível agora.', true);
      aviso(ok ? `${primeiroNome(x.nome) || 'Pessoa'} aceita no Clube.` : 'Pedido recusado.');
      C.cache = {};
      viewMediadora();
    };
  }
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
          <button class="btn bloco" id="ok" style="margin-top:18px">Salvar</button>
          ${x.user_id !== C.user.id && x.plano !== 'aluno_nexos' && x.papel !== 'mediadora' ? '<button class="btn claro bloco" id="senha" style="margin-top:10px">Gerar nova senha</button>' : ''}
          ${x.plano === 'aluno_nexos' ? '<p class="lbl" style="margin-top:14px">Aluno da Nexos usa a senha do app da assessoria. A senha nova é com o treinador.</p>' : ''}
          <div id="senha-res"></div>`,
          (r) => {
            r.querySelector('#ok').onclick = async () => {
              const { error } = await sb
                .from('clube_membros')
                .update({ plano: r.querySelector('#pl').value, status: r.querySelector('#st').value })
                .eq('user_id', x.user_id);
              if (error) return aviso('Não foi possível salvar.', true);
              fecharFolha();
              viewMediadora();
            };
            const bs = r.querySelector('#senha');
            if (bs)
              bs.onclick = async () => {
                if (!confirm(`Gerar uma senha nova para ${x.nome || 'este membro'}? A senha antiga deixa de valer.`))
                  return;
                bs.disabled = true;
                const { data, error } = await sb.functions.invoke('clube-membros', {
                  body: { acao: 'senha', user_id: x.user_id },
                });
                let erro = data && data.erro;
                if (error)
                  try {
                    erro = (await error.context.json()).erro;
                  } catch {
                    erro = 'Não foi possível gerar agora.';
                  }
                bs.disabled = false;
                if (erro) return aviso(erro, true);
                const msg = `Olá, ${primeiroNome(data.nome)}. Sua senha nova do Clube de Leitura Nexos é ${data.senha}. Entre em ${location.origin}/clube com o e-mail ${data.email}.`;
                r.querySelector('#senha-res').innerHTML =
                  `<div style="margin-top:16px;border:1px solid var(--line);border-radius:14px;padding:16px">
                  <div class="lbl">Senha nova de ${esc(primeiroNome(data.nome))}</div>
                  <div class="serif" style="font-size:26px;font-weight:600;letter-spacing:.04em;margin-top:6px">${esc(data.senha)}</div>
                  <div class="lbl" style="margin-top:4px">${esc(data.email)}</div>
                  <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn" id="cop">Copiar mensagem</button><a class="btn claro" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">WhatsApp</a></div></div>`;
                r.querySelector('#cop').onclick = () =>
                  navigator.clipboard.writeText(msg).then(
                    () => aviso('Mensagem copiada.'),
                    () => aviso('Não foi possível copiar.', true),
                  );
              };
          },
        );
      }),
  );
}

/* ---------- rotas ---------- */
async function rota() {
  if (!C.eu) return;
  fecharFolha();
  if (L) await fecharLeitor();
  pararOuvir();
  if (grupoCanal) {
    sb.removeChannel(grupoCanal);
    grupoCanal = null;
  }
  window.scrollTo(0, 0);
  const [a, b, c] = location.hash.replace(/^#\/?/, '').split('/');
  try {
    if (a === 'biblioteca') return await viewBiblioteca();
    if (a === 'livro' && b) return await viewLivro(b);
    if (a === 'ler' && b && c) return await viewLer(b, c);
    if (a === 'ouvir' && b) return await viewOuvir(b);
    if (a === 'trechos') return await viewTrechos();
    if (a === 'retro') return await viewRetro();
    if (a === 'perfil' && b) return await viewPerfil(b);
    if (a === 'jornada' && b) return await viewJornada(b);
    if (a === 'palavras') return await viewPalavras();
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
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const tr = guardar.get('trato', null);
  if (tr && !(eu.prefs || {}).trato) {
    C.eu.prefs = { ...(eu.prefs || {}), trato: tr };
    sb.from('clube_membros').update({ prefs: C.eu.prefs }).eq('user_id', C.user.id);
  }
  // conta nova: espera uma mediadora aceitar
  if (eu.status === 'aguardando') {
    $nav.hidden = true;
    $app.innerHTML = `<div style="padding-top:28px">${marca()}<h1 class="h1" style="margin-top:36px">Pedido enviado</h1>
      <p style="margin-top:12px;color:var(--mid);line-height:1.6">Recebemos o seu pedido para entrar no Clube de Leitura. Assim que a mediadora aceitar, o app abre para você.</p>
      <button class="btn bloco" id="atualizar" style="margin-top:28px">Já fui aceito? Conferir</button>
      <button class="btn claro bloco" id="sair" style="margin-top:10px">Sair</button></div>`;
    document.getElementById('atualizar').onclick = () => iniciar();
    document.getElementById('sair').onclick = sair;
    return;
  }
  if (eu.plano === 'assinatura' && eu.status !== 'inativo') {
    const { data: cob } = await sb.rpc('clube_minha_cobranca');
    C.cobranca = cob || null;
    if (eu.status === 'pendente' && cob) return viewPagar(cob, false);
    // atrasada há mais de 5 dias e sem comprovante: só volta a ler depois de pagar
    if (
      cob &&
      cob.status === 'aberta' &&
      cob.vencimento < new Date(Date.now() - 3 * 3600e3 - 5 * 864e5).toISOString().slice(0, 10)
    )
      return viewPagar(cob, true);
  }
  if (eu.status !== 'ativo') {
    $nav.hidden = true;
    $app.innerHTML = `<div style="padding-top:28px">${marca()}<h1 class="h1" style="margin-top:36px">Acesso pausado</h1><p style="margin-top:12px;color:var(--mid)">Fale com a mediadora do Clube para voltar.</p><button class="btn claro" id="sair" style="margin-top:28px">Sair</button></div>`;
    document.getElementById('sair').onclick = sair;
    return;
  }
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
