/* Formulário para entrar no Clube de Leitura Nexos (link próprio, separado do login).
   A pessoa preenche o perfil de leitor, cria o e-mail e a senha, e o pedido vai para a mediadora aceitar. */
'use strict';
const SUPABASE_URL = 'https://gbcshtmesawpokuwiaxb.supabase.co';
const SUPABASE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdiY3NodG1lc2F3cG9rdXdpYXhiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0MDg2MjYsImV4cCI6MjEwODk4NDYyNn0.ZR4vHBDAa_yMA8pSCWUriKAoh8OsEUKXO7WgZnR89Ak';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'nexos-clube-auth' },
});
const $app = document.getElementById('app');
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
let avisoT = 0;
function aviso(t, erro) {
  const a = document.getElementById('aviso');
  a.textContent = t;
  a.className = 'on' + (erro ? ' erro' : '');
  clearTimeout(avisoT);
  avisoT = setTimeout(() => (a.className = ''), 3200);
}
const GENEROS = [
  'Romance',
  'Clássicos',
  'Literatura brasileira',
  'Suspense e mistério',
  'Fantasia',
  'Ficção científica',
  'Terror',
  'Poesia',
  'Contos',
  'Biografias',
  'História',
  'Filosofia',
  'Psicologia',
  'Desenvolvimento pessoal',
  'Esporte e saúde',
  'Não ficção',
];
const marca = '<div class="marca"><img src="../img/icone.png" alt="">Clube de Leitura Nexos</div>';
const campo = (rot, html, dica) =>
  `<label class="campo"><span>${rot}</span>${html}${dica ? `<small class="lbl" style="display:block;margin-top:6px">${dica}</small>` : ''}</label>`;

function formulario() {
  $app.innerHTML = `<div style="padding-top:28px">${marca}
    <h1 class="h1" style="margin-top:32px">Entrar no Clube</h1>
    <p style="margin-top:10px;color:var(--mid);line-height:1.6">Conte um pouco sobre você e a sua leitura. Isso forma o seu perfil de leitor no app. Depois de enviar, a mediadora aceita o seu pedido.</p>
    <form id="f" novalidate>
      <div class="lbl" style="margin-top:28px;color:var(--ink);font-weight:600">Quem é você</div>
      <div class="grid2" style="row-gap:0">${campo('Nome', '<input name="nome" autocomplete="given-name" required minlength="2">')}${campo('Sobrenome', '<input name="sobrenome" autocomplete="family-name" required>')}</div>
      ${campo('Como prefere ser chamado no app', '<select name="trato"><option value="a">Leitora</option><option value="o">Leitor</option></select>')}
      <div class="grid2" style="row-gap:0">${campo('Data de nascimento', '<input name="nascimento" type="date" max="2020-12-31">')}${campo('Cidade', '<input name="cidade" autocomplete="address-level2" placeholder="São Luís">')}</div>
      ${campo('WhatsApp', '<input name="telefone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(98) 9 0000-0000">', 'Só a mediadora vê.')}

      <div class="lbl" style="margin-top:28px;color:var(--ink);font-weight:600">Você e os livros</div>
      ${campo('A melhor leitura que você já fez', '<input name="melhor_livro" required placeholder="Título do livro">')}${campo('De quem é', '<input name="melhor_autor" placeholder="Autor">')}
      ${campo('Autor ou autora favorita', '<input name="autor_favorito">')}
      ${campo('Que livro está lendo agora', '<input name="lendo" placeholder="Pode deixar em branco">')}
      <div class="campo"><span>Gêneros que você mais gosta</span><div class="chips" id="generos">${GENEROS.map((g) => `<button type="button" class="chip" data-g="${esc(g)}">${esc(g)}</button>`).join('')}</div></div>
      ${campo('Quantos livros você leu nos últimos 12 meses', '<select name="livros_ano"><option value="0">Nenhum</option><option value="1-3">De 1 a 3</option><option value="4-10">De 4 a 10</option><option value="11-24">De 11 a 24</option><option value="25+">25 ou mais</option></select>')}
      ${campo('Uma frase sobre você como leitor', '<textarea name="sobre" rows="2" maxlength="200" placeholder="Ex.: leio antes de dormir e adoro um final que me pega de surpresa"></textarea>', 'Aparece no seu perfil para a turma.')}
      ${campo('O que você espera do Clube', '<textarea name="espera" rows="2" maxlength="400"></textarea>')}

      <div class="lbl" style="margin-top:28px;color:var(--ink);font-weight:600">Seu acesso</div>
      ${campo('E-mail', '<input name="email" type="email" autocomplete="email" required>', 'Aluno da Nexos usa o mesmo e-mail do app da assessoria.')}
      ${campo('Crie uma senha', '<input name="senha" type="password" autocomplete="new-password" required minlength="8">', 'Pelo menos 8 caracteres. Aluno da Nexos usa a senha do app da assessoria.')}
      ${campo('Repita a senha', '<input name="senha2" type="password" autocomplete="new-password" required minlength="8">')}
      <label class="row" style="margin-top:18px;gap:10px;align-items:flex-start"><input type="checkbox" name="aceite" style="margin-top:4px"><span class="lbl" style="line-height:1.5">Concordo em usar o Clube com respeito à turma e em importar para o app só livros que eu tenho o direito de ler.</span></label>
      <button class="btn bloco" style="margin-top:22px">Enviar pedido</button>
    </form>
    <p class="lbl" style="margin-top:22px">Já faz parte do Clube? <a class="link" href="../">Entrar</a></p></div>`;
  const gen = new Set();
  document.getElementById('generos').onclick = (e) => {
    const b = e.target.closest('[data-g]');
    if (!b) return;
    gen.has(b.dataset.g) ? gen.delete(b.dataset.g) : gen.add(b.dataset.g);
    b.classList.toggle('on');
  };
  const f = document.getElementById('f');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const v = (k) => (f[k].value || '').trim();
    if (v('nome').length < 2 || !v('sobrenome')) return aviso('Escreva o seu nome e sobrenome.', true);
    if (!v('melhor_livro')) return aviso('Conte qual foi a melhor leitura que você já fez.', true);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) return aviso('Confira o seu e-mail.', true);
    if (f.senha.value.length < 8) return aviso('A senha precisa ter pelo menos 8 caracteres.', true);
    if (f.senha.value !== f.senha2.value) return aviso('As duas senhas não são iguais.', true);
    if (!f.aceite.checked) return aviso('Marque que você concorda para enviar.', true);
    const b = f.querySelector('button.btn');
    b.disabled = true;
    b.textContent = 'Enviando…';
    const nome = `${v('nome')} ${v('sobrenome')}`.replace(/\s+/g, ' ');
    const email = v('email').toLowerCase();
    const senha = f.senha.value;
    try {
      // 1) cria a conta (já confirmada); se o e-mail já existe (aluno da Nexos), segue para entrar com a senha dele
      const { data: cd, error: ce } = await sb.functions.invoke('clube-membros', {
        body: { acao: 'cadastrar', nome, email, senha },
      });
      let erro = cd && cd.erro,
        existe = false;
      if (ce) {
        let j = {};
        try {
          j = await ce.context.json();
        } catch {}
        existe = ce.context && ce.context.status === 409;
        erro = existe ? null : j.erro || 'Não foi possível enviar agora. Tente de novo.';
      }
      if (erro) throw new Error(erro);
      // 2) entra
      const { error: le } = await sb.auth.signInWithPassword({ email, password: senha });
      if (le)
        throw new Error(
          existe
            ? 'Esse e-mail já tem conta. Se você é aluno da Nexos, use a senha do app da assessoria.'
            : 'Não foi possível entrar agora. Tente de novo.',
        );
      // 3) guarda o perfil e entra na fila da mediadora
      const perfil = {
        melhor_livro: v('melhor_livro'),
        melhor_autor: v('melhor_autor') || null,
        autor_favorito: v('autor_favorito') || null,
        lendo: v('lendo') || null,
        generos: [...gen],
        livros_ano: f.livros_ano.value,
        sobre: v('sobre') || null,
        espera: v('espera') || null,
      };
      const { data: m, error: pe } = await sb.rpc('clube_salvar_perfil', {
        p_nome: nome,
        p_perfil: perfil,
        p_trato: f.trato.value,
        p_telefone: v('telefone') || null,
        p_nascimento: f.nascimento.value || null,
        p_cidade: v('cidade') || null,
      });
      if (pe) throw new Error('Não foi possível guardar o seu perfil. Tente de novo.');
      pronto(m && m.status === 'ativo');
    } catch (er) {
      b.disabled = false;
      b.textContent = 'Enviar pedido';
      aviso(er.message, true);
    }
  };
}
function pronto(jaAtivo) {
  window.scrollTo(0, 0);
  $app.innerHTML = `<div style="padding-top:28px">${marca}
    <h1 class="h1" style="margin-top:36px">${jaAtivo ? 'Perfil atualizado' : 'Pedido enviado'}</h1>
    <p style="margin-top:12px;color:var(--mid);line-height:1.6">${jaAtivo ? 'Você já faz parte do Clube. O seu perfil de leitor foi atualizado.' : 'Recebemos o seu pedido. Assim que a mediadora aceitar, o app do Clube abre para você com o e-mail e a senha que você criou.'}</p>
    <a class="btn bloco" href="../" style="margin-top:28px">Abrir o app do Clube</a></div>`;
}
formulario();
