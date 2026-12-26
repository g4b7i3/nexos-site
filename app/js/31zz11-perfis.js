/* Nexos App · Perfis dos alunos (só o dono do aplicativo)
   Lista de alunos; ao tocar num aluno, abre a página Hoje dele do jeito que ele vê, só para olhar,
   com a foto de perfil e a capa em tamanho grande (ampliar com zoom) e a edição de foto, capa, nome e apelido.
   Os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo. */
'use strict';

const DONO_APP_ID = '5ded98d7-0c4f-4044-ba0c-98ae7eee62d9';
const souDonoApp = () => !!(S.staff && S.user && S.user.id === DONO_APP_ID);

async function viewPerfis(id) {
  if (!souDonoApp()) {
    $app.innerHTML = `<a class="back" href="#/mais">${I.back} Voltar</a><div class="empty" style="margin-top:30px"><div class="h3">Área do dono do aplicativo</div><p class="small">Só o dono do aplicativo abre os perfis dos alunos.</p></div>`;
    return;
  }
  return id ? perfilAlunoHoje(id) : perfisLista();
}

async function perfisLista() {
  loading();
  const { data, error } = await sb
    .from('nx_membros')
    .select('user_id,nome,apelido,foto_url,capa_url,capa_pos,ativo,aprovacao')
    .eq('org_id', S.org.id)
    .eq('papel', 'aluno')
    .order('nome');
  if (error) {
    $app.innerHTML = `<a class="back" href="#/mais">${I.back} Voltar</a><div class="empty"><div class="h3">Não foi possível carregar</div><p class="small">${esc(error.message)}</p></div>`;
    return;
  }
  const lista = (data || []).filter((m) => m.ativo !== false);
  const card = (m) =>
    `<a class="pf-card" href="#/perfis/${m.user_id}" data-busca="${esc(semAcentos((m.nome || '') + ' ' + (m.apelido || '')).toLowerCase())}"><span class="pf-capa"${m.capa_url ? ` style="background-image:url('${esc(m.capa_url)}');background-position:center ${Number(m.capa_pos) || 50}%"` : ''}></span><span class="pf-foto">${fotoHTML(m, 'lg')}</span><b class="ellip">${esc(m.nome || 'Aluno')}</b>${m.aprovacao === 'pendente' ? '<span class="tag warn">aguardando aprovação</span>' : ''}</a>`;
  $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a>
    <p class="eyebrow">Só você vê esta área</p><h1 class="h1">Perfis dos alunos</h1>
    <p class="small muted" style="margin-top:6px">Toque num aluno para ver a página Hoje dele como ele vê, ampliar a foto e a capa e editar o perfil.</p>
    <input class="input" id="pf-busca" type="search" placeholder="Buscar aluno" style="margin-top:14px">
    <div class="pf-grade" id="pf-grade">${lista.map(card).join('') || '<div class="empty"><div class="h3">Nenhum aluno</div></div>'}</div>`;
  const busca = document.getElementById('pf-busca');
  busca.oninput = () => {
    const q = semAcentos(busca.value).toLowerCase().trim();
    document.querySelectorAll('#pf-grade .pf-card').forEach((c) => (c.hidden = !!q && !c.dataset.busca.includes(q)));
  };
}
function semAcentos(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

async function perfilAlunoHoje(id) {
  loading();
  const { data: m } = await sb.from('nx_membros').select('*').eq('user_id', id).eq('papel', 'aluno').maybeSingle();
  if (!m) {
    $app.innerHTML = `<a class="back" href="#/perfis">${I.back} Perfis</a><div class="empty"><div class="h3">Aluno não encontrado</div></div>`;
    return;
  }
  // monta a Hoje com os dados do aluno e devolve tudo como estava; a tela fica só para olhar
  const antes = { user: S.user, me: S.me, staff: S.staff, cache: S.cache };
  S.user = Object.assign({}, S.user, { id, email: m.email || '' });
  S.me = Object.assign({}, m, { nx_orgs: S.me.nx_orgs });
  S.staff = false;
  S.cache = Object.assign({}, S.cache, { msgNovas: 0 });
  S.espiar = true;
  let falhou = null;
  try {
    await alunoHoje();
  } catch (e) {
    falhou = e;
  } finally {
    S.user = antes.user;
    S.me = antes.me;
    S.staff = antes.staff;
    S.cache = antes.cache;
    S.espiar = false;
    dockStaff();
  }
  if (location.hash !== '#/perfis/' + id) return;
  const hojeHTML = falhou
    ? `<div class="empty"><div class="h3">Não consegui montar a página Hoje</div><p class="small">${esc(falhou.message || String(falhou))}</p></div>`
    : $app.innerHTML;
  $app.innerHTML = `<a class="back" href="#/perfis">${I.back} Perfis</a>
    <div class="pf-topo card">
      <button type="button" class="pf-capa-g" id="pf-capa" aria-label="Ampliar a capa"${m.capa_url ? ` style="background-image:url('${esc(m.capa_url)}');background-position:center ${Number(m.capa_pos) || 50}%"` : ''}>${m.capa_url ? '' : '<span class="small muted">Sem capa</span>'}</button>
      <div class="pf-id"><button type="button" class="pf-foto-g" id="pf-foto" aria-label="Ampliar a foto">${fotoHTML(m, 'lg')}</button>
        <div class="grow" style="min-width:0"><div class="h2 ellip">${esc(m.nome || 'Aluno')}</div><div class="small muted ellip">${esc(m.apelido ? 'Apelido: ' + m.apelido : 'Sem apelido')}${m.email ? ' · ' + esc(m.email) : ''}</div></div></div>
      <div class="pf-acoes">
        <button type="button" class="btn ghost sm" id="pf-tfoto">${I.cam} Trocar foto</button>
        <button type="button" class="btn ghost sm" id="pf-tcapa">${I.cam} Trocar capa</button>
        ${m.capa_url ? `<button type="button" class="btn ghost sm" id="pf-rcapa">Tirar capa</button>` : ''}
        <button type="button" class="btn ghost sm" id="pf-nome">Editar nome e apelido</button>
        <a class="btn ghost sm" href="#/aluno/${id}">Ficha do aluno</a>
      </div>
    </div>
    <p class="sec-lbl" style="margin-top:18px">A página Hoje como ${esc(firstName(m.nome) || 'o aluno')} vê</p>
    <div class="pf-hoje" aria-label="Página Hoje do aluno, só para ver">${hojeHTML}</div>`;
  const recarregar = () => perfilAlunoHoje(id);
  const zoom = (url, leg) => url && fotoZoom({ src: url, legenda: leg });
  document.getElementById('pf-foto').onclick = () =>
    m.foto_url ? zoom(m.foto_url, `Foto de ${m.nome}`) : toast('Este aluno ainda não tem foto.');
  document.getElementById('pf-capa').onclick = () =>
    m.capa_url ? zoom(m.capa_url, `Capa de ${m.nome}`) : toast('Este aluno ainda não tem capa.');
  document.getElementById('pf-tfoto').onclick = () => pfEnviarImagem(m, 'foto', recarregar);
  document.getElementById('pf-tcapa').onclick = () => pfEnviarImagem(m, 'capa', recarregar);
  const rc = document.getElementById('pf-rcapa');
  if (rc)
    rc.onclick = async () => {
      const { error } = await sb.from('nx_membros').update({ capa_url: null }).eq('user_id', id).eq('papel', 'aluno');
      if (error) return toast('Não foi possível tirar a capa.', true);
      toast('Capa retirada.');
      recarregar();
    };
  document.getElementById('pf-nome').onclick = () => pfEditarNome(m, recarregar);
}

// reduz mantendo a proporção (capa) ou recorta quadrado (foto)
function pfReduzir(file, maior) {
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, maior / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? res(b) : rej(new Error('img'))), 'image/jpeg', 0.88);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rej(new Error('img'));
    };
    img.src = url;
  });
}
function pfEnviarImagem(m, tipo, depois) {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'image/*';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    try {
      let blob;
      try {
        blob = tipo === 'foto' ? await reduzirImagem(f, 640) : await pfReduzir(f, 1800);
      } catch (er) {
        if (er && er.message === 'cancelado') return;
        return toast('Não consegui ler essa imagem. Tente outra (JPG ou PNG).', true);
      }
      toast(tipo === 'foto' ? 'Enviando a foto…' : 'Enviando a capa…');
      // a pasta do envio é a de quem está logado (regra do armazenamento); o endereço fica público como o das outras fotos
      const caminho = `${S.user.id}/aluno-${m.user_id}-${tipo}-${Date.now()}.jpg`;
      const { error } = await sb.storage
        .from('nx-avatares')
        .upload(caminho, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
      if (error) throw error;
      const url = sb.storage.from('nx-avatares').getPublicUrl(caminho).data.publicUrl;
      const campos = tipo === 'foto' ? { foto_url: url } : { capa_url: url, capa_pos: 50 };
      const { error: e2 } = await sb.from('nx_membros').update(campos).eq('user_id', m.user_id).eq('papel', 'aluno');
      if (e2) throw e2;
      S.cache.equipe = null;
      toast(tipo === 'foto' ? 'Foto do aluno atualizada.' : 'Capa do aluno atualizada.');
      depois();
    } catch (e) {
      console.error(e);
      toast('Não foi possível enviar. Verifique a internet e tente de novo.', true);
    }
  };
  inp.click();
}
function pfEditarNome(m, depois) {
  openSheet(
    `<div class="h2">Nome e apelido</div>
    <label class="field" style="margin-top:12px"><span>Nome completo</span><input class="input" id="pf-n" value="${esc(m.nome || '')}"></label>
    <label class="field"><span>Apelido (como o app chama o aluno nos avisos)</span><input class="input" id="pf-a" value="${esc(m.apelido || '')}" placeholder="Opcional"></label>
    <button class="btn block" id="pf-ok" style="margin-top:14px">Salvar</button>`,
    (r) => {
      r.querySelector('#pf-ok').onclick = async () => {
        const nome = r.querySelector('#pf-n').value.trim();
        const apelido = r.querySelector('#pf-a').value.trim() || null;
        if (!nome) return toast('O nome não pode ficar vazio.', true);
        const { error } = await sb
          .from('nx_membros')
          .update({ nome, apelido })
          .eq('user_id', m.user_id)
          .eq('papel', 'aluno');
        if (error) return toast('Não foi possível salvar.', true);
        S.cache.equipe = null;
        closeSheet();
        toast('Perfil do aluno atualizado.');
        depois();
      };
    },
  );
}
