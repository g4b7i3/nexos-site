/* ---------- Loja oficial Nexos: camisetas (aluno e equipe) e Administração da loja (só equipe) ----------
   O estoque, o preço, o presente do plano (anual 2, semestral 1) e os pedidos ficam no banco, atrás de funções
   (nx_loja_ver, nx_loja_pedir, nx_loja_avisar com o comprovante, nx_loja_adm, nx_loja_status, nx_loja_estoque_ajustar).
   O pedido reserva a camiseta na hora; sem pagamento em 48 horas, o banco cancela e devolve ao estoque. */
const LJ_ZAP = '5598984334880'; // avisos da loja vão só para o Gabriel Vinícius
const LJ_IMG = '/app/img/loja/';
const LJ_CORES = [
  ['marinho', 'Azul-marinho'],
  ['branca', 'Branca'],
];
const LJ_MODS = [
  ['trad', 'Tradicional', 'Corte reto'],
  ['baby', 'Baby look', 'Corte acinturado'],
];
const LJ_TAMS = ['P', 'M', 'G'];
const LJ_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3 3 6l2 4 2-1v11h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0z"/></svg>';
const LJ_WA_IC =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 21l1.6-4.8A8.5 8.5 0 1 1 8 19.6z"/></svg>';
const LJ = { dados: null, cor: 'marinho', mod: 'trad', tam: null, qtd: 1, sacola: [], entrega: 'retirar', cep: '' };

const ljImg = (m, c, v) => `${LJ_IMG}${c}-${m}-${v}.webp`;
const ljNome = (i) =>
  `${(LJ_MODS.find((m) => m[0] === (i.mod || i.modelo)) || [])[1] || ''} ${((LJ_CORES.find((c) => c[0] === i.cor) || [])[1] || '').toLowerCase()}`;
const ljCam = (n) => (n === 1 ? '1 camiseta' : `${n} camisetas`);
const ljWa = (t) => `https://wa.me/${LJ_ZAP}?text=${encodeURIComponent(t)}`;
const ljEstoque = (m, c, t) => {
  const e = ((LJ.dados && LJ.dados.estoque) || []).find((x) => x.modelo === m && x.cor === c && x.tam === t);
  return e ? e.qtd : 0;
};
const ljResta = (m, c, t) =>
  ljEstoque(m, c, t) - LJ.sacola.filter((i) => i.mod === m && i.cor === c && i.tam === t).length;
/** presentes do plano que ainda dá para escolher (fora o que já está na sacola) */
const ljLivres = () => {
  const d = (LJ.dados && LJ.dados.direito) || {};
  return Math.max(0, (d.total || 0) - (d.usados || 0));
};
const ljNum = (p) => `NX-${p.numero}`;
const LJ_STATUS = {
  aguarda: ['Aguardando Pix', 'warn'],
  avisou: ['Aguardando confirmação', 'warn'],
  separar: ['Em separação', 'acc'],
  separado: ['Separado', 'acc'],
  entregue: ['Entregue', 'ok'],
  cancelado: ['Cancelado', ''],
};

async function ljCarregar() {
  const { data, error } = await sb.rpc('nx_loja_ver', { p_org: S.org.id });
  if (error) throw error;
  LJ.dados = data || { ativa: false };
  S.cache.loja = LJ.dados;
  return LJ.dados;
}

/* ---------- card da loja no Mais (aluno e equipe) ---------- */
function lojaBannerHTML() {
  return `<a class="lj-banner" href="#/loja"><span class="lj-banner-tx"><small>Novo</small><b>Loja oficial</b><span>Camisetas Nexos em azul-marinho e branca, tradicional e baby look</span><em>Visitar a loja</em></span><img src="${ljImg('trad', 'marinho', 'frente')}" alt="" loading="lazy"></a>`;
}
/** linha da Administração da loja no Mais do treinador, com quantos pagamentos esperam confirmação */
function lojaAdmLinhaHTML() {
  if (S.cache.lojaConf == null)
    sb.rpc('nx_loja_adm', { p_org: S.org.id }).then(
      (r) => {
        const n = ((r.data && r.data.pedidos) || []).filter((p) =>
          ['aguarda', 'avisou', 'separar'].includes(p.status),
        ).length;
        S.cache.lojaConf = n;
        const el = document.getElementById('lj-adm-n');
        if (el && n) {
          el.hidden = false;
          el.textContent = n;
        }
      },
      () => {},
    );
  const n = S.cache.lojaConf || 0;
  return `<div class="stack" style="margin-top:10px"><a class="list-item" href="#/loja-adm" style="color:inherit"><span class="ativ-ic">${LJ_IC}</span><div class="grow"><b>Administração da loja <span class="tag warn" id="lj-adm-n" ${n ? '' : 'hidden'}>${n}</span></b><div class="small muted">Pagamentos a confirmar, pedidos e estoque das camisetas</div></div>${I.chev}</a></div>`;
}

/* ---------- cartão de abertura: uma vez por pessoa ---------- */
function lojaPopupTalvez() {
  if (typeof DEMO_ON !== 'undefined' && DEMO_ON) return;
  if (store.get('nx-loja-visto')) return void lojaPresenteTalvez();
  setTimeout(async () => {
    if (!['', '#', '#/'].includes(location.hash) || document.querySelector('.lj-pop')) return;
    let d;
    try {
      d = await ljCarregar();
    } catch {
      return;
    }
    if (!d.ativa || !['', '#', '#/'].includes(location.hash)) return;
    const livres = ljLivres();
    const el = document.createElement('div');
    el.className = 'lj-pop';
    el.innerHTML = `<div class="lj-popc" role="dialog" aria-modal="true" aria-label="Loja oficial da Nexos">
      <button class="lj-x" data-f aria-label="Fechar">✕</button>
      <div class="lj-pop-ft"><img src="${ljImg('trad', 'marinho', 'frente')}" alt=""><img src="${ljImg('trad', 'branca', 'frente')}" alt=""></div>
      <div class="lj-pop-tx"><h3>Chegou a loja oficial da Nexos</h3>
      <p>${livres ? `O seu plano dá direito a ${ljCam(livres)} de presente. Escolha cor, modelo e tamanho.` : 'Camisetas oficiais em azul-marinho e branca, tradicional e baby look.'}</p>
      <a class="lj-pill" href="#/loja" data-f>Visitar a loja</a><button class="lj-nao" data-f>Agora não</button></div></div>`;
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('[data-f]')) {
        store.set('nx-loja-visto', 1);
        el.remove();
      }
    });
    document.body.appendChild(el);
  }, 1400);
}

/* ---------- lembrete do presente do plano: o aviso "loja-presente" do sininho abre também em cartão, uma vez ---------- */
function lojaPresenteTalvez() {
  if (S.staff) return;
  setTimeout(async () => {
    if (!['', '#', '#/'].includes(location.hash) || document.querySelector('.lj-pop') || !$sheet.hidden) return;
    let aviso, d;
    try {
      const r = await sb
        .from('nx_notificacoes')
        .select('id,titulo,corpo')
        .eq('user_id', S.user.id)
        .eq('tag', 'loja-presente')
        .order('criado_em', { ascending: false })
        .limit(1);
      aviso = (r.data || [])[0];
      if (!aviso || store.get('nx-loja-presente-visto') === aviso.id) return;
      d = await ljCarregar();
    } catch {
      return;
    }
    const livres = ljLivres();
    if (!d.ativa || !livres || !['', '#', '#/'].includes(location.hash) || document.querySelector('.lj-pop')) return;
    const el = document.createElement('div');
    el.className = 'lj-pop';
    el.innerHTML = `<div class="lj-popc" role="dialog" aria-modal="true" aria-label="Presente do seu plano">
      <button class="lj-x" data-f aria-label="Fechar">✕</button>
      <div class="lj-pop-ft"><img src="${ljImg('trad', 'marinho', 'frente')}" alt=""><img src="${ljImg('trad', 'branca', 'frente')}" alt=""></div>
      <div class="lj-pop-tx"><h3>${esc(aviso.titulo)}</h3>
      <p>${esc(aviso.corpo)}</p>
      <a class="lj-pill" href="#/loja" data-f>Visitar a loja</a><button class="lj-nao" data-f>Agora não</button></div></div>`;
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('[data-f]')) {
        store.set('nx-loja-presente-visto', aviso.id);
        el.remove();
      }
    });
    document.body.appendChild(el);
  }, 1400);
}

/* ---------- a loja ---------- */
async function viewLoja() {
  $app.innerHTML = `<div class="lj"><a class="lj-volta" href="#/mais">${I.back} Sair da loja</a><p class="lj-mute" style="padding:30px 0">Abrindo a loja…</p></div>`;
  try {
    await ljCarregar();
  } catch {
    $app.innerHTML = `<div class="lj"><a class="lj-volta" href="#/mais">${I.back} Sair da loja</a><p class="lj-mute" style="padding:30px 0">Não foi possível abrir a loja agora. Confira a internet e tente de novo.</p></div>`;
    return;
  }
  store.set('nx-loja-visto', 1);
  ljPintar();
}

function ljDireitoHTML() {
  const d = LJ.dados.direito || {},
    tot = d.total || 0;
  if (!tot) return '';
  const naS = LJ.sacola.slice(0, ljLivres()),
    feitos = (d.usados || 0) + naS.length,
    falta = tot - feitos;
  const slots = Array.from({ length: tot }, (_, i) => {
    const it = i < d.usados ? null : naS[i - d.usados];
    return i < d.usados
      ? '<span class="ok">✓</span>'
      : it
        ? `<span class="ok"><img src="${ljImg(it.mod, it.cor, 'frente')}" alt=""></span>`
        : `<span>${i + 1}</span>`;
  }).join('');
  const t =
    d.usados >= tot
      ? 'Você já escolheu o seu presente'
      : !feitos
        ? `Você tem direito a escolher ${ljCam(tot)} de presente`
        : falta
          ? `Você escolheu ${feitos} de ${tot}. Falta escolher ${falta === 1 && tot > 1 ? 'a outra' : ljCam(falta)}`
          : 'Presente completo';
  const s =
    d.usados >= tot
      ? 'As próximas camisetas são compra.'
      : falta
        ? `Presente do plano ${COMPROMISSO_NOME[d.compromisso] || ''}. Escolha cor, modelo e tamanho abaixo.`
        : 'Abra a sacola para confirmar o pedido.';
  return `<div class="lj-dir" id="lj-dir"><div class="lj-slots">${slots}</div><p><b>${t}</b>${s}</p></div>`;
}

function ljPedidosHTML() {
  const l = (LJ.dados.pedidos || []).filter((p) => p.status !== 'cancelado');
  if (!l.length) return '';
  return `<div class="lj-peds"><h2>Seus pedidos</h2>${l
    .map((p) => {
      const [tx, cls] = LJ_STATUS[p.status] || ['', ''];
      return `<div class="lj-ped"><div><b>${ljNum(p)}</b> <span class="lj-chip ${cls}">${p.status === 'entregue' && p.entrega === 'correios' ? 'Postado' : tx}</span><small>${esc(p.itens.map((i) => `${ljNome(i)} ${i.tam}`).join(', '))}</small><small>${p.entrega === 'retirar' ? 'Marcar local com o treinador' : +p.frete ? `${esc(p.frete_servico || 'Correios')}, frete de ${brl(p.frete)} no valor` : 'Correios, frete a combinar'}${p.presentes ? ` · ${ljCam(p.presentes)} de presente` : ''}</small></div><b class="lj-ped-v">${+p.valor ? brl(p.valor) : 'Presente'}</b>${
        p.status === 'aguarda'
          ? `<div class="lj-ped-ac"><button class="lj-pill" data-pagar="${p.id}">Pagar com Pix</button><button class="lj-pill sec" data-desistir="${p.id}">Cancelar pedido</button></div>`
          : ['separar', 'separado'].includes(p.status)
            ? `<div class="lj-ped-ac"><a class="lj-pill wa" target="_blank" rel="noopener" href="${ljWa(ljMsgCombinar(p))}">${LJ_WA_IC}${p.entrega === 'retirar' ? 'Marcar local com o treinador' : +p.frete ? 'Falar com o treinador' : 'Ver o frete com o treinador'}</a></div>`
            : ''
      }</div>`;
    })
    .join('')}</div>`;
}

const ljItensTxt = (p) => p.itens.map((i) => `${ljNome(i)} ${i.tam}`).join(', ');
const ljMsgCombinar = (p) =>
  `Olá, Gabriel Vinícius! Sou ${firstName(S.me.nome)}. Meu pedido ${ljNum(p)} na loja da Nexos: ${ljItensTxt(p)}. ${p.entrega === 'retirar' ? 'Quero combinar o local para receber.' : +p.frete ? `Vou receber em casa, no CEP ${p.cep}, por ${p.frete_servico || 'Correios'}. O frete de ${brl(p.frete)} já está no pedido.` : `Quero receber em casa, no CEP ${p.cep}. Qual o valor do frete?`}`;

const ljMsgPaguei = (p) =>
  `Olá, Gabriel Vinícius! Sou ${firstName(S.me.nome)}. Fiz o pedido ${ljNum(p)} na loja da Nexos (${ljItensTxt(p)}), já paguei ${brl(p.valor)} por Pix${+p.frete ? `, com o frete de ${brl(p.frete)} (${p.frete_servico || 'Correios'}) incluído,` : ''} e enviei o comprovante pelo app. ${p.entrega === 'retirar' ? 'Quero combinar o local para receber.' : +p.frete ? `Vou receber em casa, no CEP ${p.cep}.` : `Quero receber em casa, no CEP ${p.cep}. Qual o valor do frete?`}`;

function ljPintar() {
  const d = LJ.dados;
  if (!d.ativa) {
    $app.innerHTML = `<div class="lj"><a class="lj-volta" href="#/mais">${I.back} Sair da loja</a><p class="lj-mute" style="padding:30px 0">A loja está fechada no momento.</p></div>`;
    return;
  }
  if (LJ.tam && ljResta(LJ.mod, LJ.cor, LJ.tam) <= 0) LJ.tam = null;
  const livres = Math.max(0, ljLivres() - LJ.sacola.length),
    gratis = livres > 0,
    max = LJ.tam ? ljResta(LJ.mod, LJ.cor, LJ.tam) : 1;
  if (LJ.qtd > max) LJ.qtd = Math.max(1, max);
  const corNome = LJ_CORES.find((c) => c[0] === LJ.cor)[1];
  $app.innerHTML = `<div class="lj">
    <div class="lj-top"><a class="lj-volta" href="#/mais">${I.back} Sair da loja</a><button class="lj-sac" id="lj-sac" aria-label="Abrir sacola">Sacola <b>${LJ.sacola.length}</b></button></div>
    <p class="lj-cat">Camisetas · Nexos Performance e Saúde</p><h1>Camiseta oficial Atleta</h1>
    <div class="lj-preco">${gratis ? `<strong>Grátis</strong><s>${brl(d.preco)}</s><em>Presente do plano</em>` : `<strong>${brl(d.preco)}</strong>`}</div>
    <p class="lj-mute lj-p">${gratis ? 'Entrega após o segundo pagamento do plano.' : 'Pagamento por Pix.'}</p>
    ${ljDireitoHTML()}
    <div class="lj-palco" id="lj-palco"><figure><img src="${ljImg(LJ.mod, LJ.cor, 'frente')}" alt="Camiseta ${esc(ljNome(LJ))}, frente"><figcaption>Frente</figcaption></figure><figure><img src="${ljImg(LJ.mod, LJ.cor, 'costas')}" alt="Camiseta ${esc(ljNome(LJ))}, costas" loading="lazy"><figcaption>Costas</figcaption></figure></div>
    <div class="lj-sob"><div class="lj-cores">${LJ_CORES.map(([id, n]) => `<button data-cor="${id}" aria-pressed="${id === LJ.cor}" aria-label="${n}"><img src="${ljImg(LJ.mod, id, 'frente')}" alt=""></button>`).join('')}</div><p><small>Cor</small>${corNome}</p>
      <div class="lj-seg"><button data-foto="0" aria-pressed="true">Frente</button><button data-foto="1" aria-pressed="false">Costas</button></div></div>
    <p class="lj-rot">Modelo</p><div class="lj-mods">${LJ_MODS.map(([id, n, dsc]) => `<button data-mod="${id}" aria-pressed="${id === LJ.mod}"><b>${n}</b><small>${dsc}</small></button>`).join('')}</div>
    <div id="lj-gtam"><p class="lj-rot" id="lj-tamrot">${LJ.tam ? `Tamanho ${LJ.tam}` : 'Selecione o tamanho'}</p><div class="lj-tams">${LJ_TAMS.map(
      (t) => {
        const r = ljResta(LJ.mod, LJ.cor, t),
          tx = r <= 0 ? 'Esgotado' : r === 1 ? 'Última' : r <= 2 ? `Últimas ${r}` : `${r} disponíveis`;
        return `<button data-tam="${t}" aria-pressed="${t === LJ.tam}" ${r <= 0 ? 'disabled' : ''} aria-label="Tamanho ${t}, ${tx}"><b>${t}</b><small class="${r > 0 && r <= 2 ? 'pouco' : ''}">${tx}</small></button>`;
      },
    ).join('')}</div></div>
    <div class="lj-compra"><div class="lj-qtd"><button id="lj-menos" aria-label="Diminuir">−</button><output>${LJ.qtd}</output><button id="lj-mais" aria-label="Aumentar">+</button></div>
      <button class="lj-pill" id="lj-add">${livres ? (LJ.qtd <= livres ? 'Escolher como presente' : `Escolher ${livres} de presente e comprar ${LJ.qtd - livres}`) : 'Adicionar à sacola'}</button></div>
    <p class="lj-aviso" id="lj-aviso" role="status"></p>
    <ul class="lj-vant">
      <li><b>Retirada grátis</b><span>Você combina o local com o treinador pelo WhatsApp.</span></li>
      <li><b>Entrega pelos Correios</b><span>O treinador passa o frete pelo WhatsApp. Pago por quem recebe, também no presente.</span></li>
      <li><b>Pagamento por Pix</b><span>Você paga, anexa o comprovante aqui no app e o treinador confirma.</span></li>
    </ul>
    <p class="lj-desc">Símbolo Nexos no peito, Atleta nas costas e a frase Treine para a vida perto da barra. No plano anual, 2 camisetas de presente; no semestral, 1. As fotos do baby look são uma simulação do caimento.</p>
    ${ljPedidosHTML()}
    <p class="lj-rodape"><b>Nexos Performance e Saúde</b>CNPJ 66.401.426/0001-65</p>
  </div>`;
  ljLigar();
}

function ljAviso(t, erro) {
  const el = document.getElementById('lj-aviso');
  if (!el) return;
  el.textContent = t;
  el.classList.toggle('erro', !!erro);
}

function ljLigar() {
  const r = $app.querySelector('.lj');
  const palco = document.getElementById('lj-palco');
  const marca = (i) =>
    r.querySelectorAll('[data-foto]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.foto === i));
  palco.addEventListener('scroll', () => marca(Math.round(palco.scrollLeft / palco.clientWidth)), { passive: true });
  r.onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.foto) return palco.scrollTo({ left: +d.foto * palco.clientWidth, behavior: 'smooth' });
    if (d.cor) {
      LJ.cor = d.cor;
      return ljPintar();
    }
    if (d.mod) {
      LJ.mod = d.mod;
      return ljPintar();
    }
    if (d.tam) {
      LJ.tam = d.tam;
      LJ.qtd = 1;
      const y = scrollY;
      ljPintar();
      return scrollTo(0, y);
    }
    if (d.pagar) return ljPagar((LJ.dados.pedidos || []).find((p) => p.id === d.pagar));
    if (d.desistir) {
      b.disabled = true;
      const { error } = await sb.rpc('nx_loja_desistir', { p_pedido: d.desistir });
      if (error) {
        b.disabled = false;
        return toast(error.message || 'Não foi possível cancelar.', true);
      }
      toast('Pedido cancelado.');
      await ljCarregar().catch(() => {});
      return ljPintar();
    }
    if (b.id === 'lj-sac') return ljSacola();
    if (b.id === 'lj-menos' || b.id === 'lj-mais') {
      const max = LJ.tam ? ljResta(LJ.mod, LJ.cor, LJ.tam) : 1;
      LJ.qtd = Math.min(Math.max(1, LJ.qtd + (b.id === 'lj-mais' ? 1 : -1)), Math.max(1, max));
      const y = scrollY;
      ljPintar();
      return scrollTo(0, y);
    }
    if (b.id === 'lj-add') {
      if (!LJ.tam) {
        document.getElementById('lj-gtam').classList.add('erro');
        ljAviso('Selecione um tamanho para continuar.', true);
        return document.getElementById('lj-gtam').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      const n = LJ.qtd;
      for (let i = 0; i < n; i++) LJ.sacola.push({ mod: LJ.mod, cor: LJ.cor, tam: LJ.tam });
      LJ.tam = null;
      LJ.qtd = 1;
      const falta = Math.max(0, ljLivres() - LJ.sacola.length);
      ljPintar();
      if (falta) {
        ljAviso(`Presente escolhido. Falta escolher mais ${ljCam(falta)}.`);
        const dir = document.getElementById('lj-dir');
        if (dir) dir.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else ljSacola();
    }
  };
}

/* ---------- folha de baixo da loja (sacola, Pix, pedido recebido) ---------- */
function ljFolha(html, aoFechar) {
  document.querySelectorAll('.lj-folha-bg').forEach((x) => x.remove());
  const bg = document.createElement('div');
  bg.className = 'lj-folha-bg';
  bg.innerHTML = `<div class="lj-folha" role="dialog" aria-modal="true"><button class="lj-x" data-fechar aria-label="Fechar">✕</button>${html}</div>`;
  const fechar = () => {
    bg.remove();
    if (aoFechar) aoFechar();
  };
  bg.addEventListener('click', (e) => {
    if (e.target === bg || e.target.closest('[data-fechar]')) fechar();
  });
  document.body.appendChild(bg);
  return { el: bg.firstElementChild, fechar };
}

function ljSacola() {
  const d = LJ.dados,
    livres = ljLivres(),
    n = LJ.sacola.length,
    g = Math.min(livres, n),
    total = (n - g) * d.preco;
  if (!n) {
    ljFolha(
      '<h2>Sacola</h2><p class="lj-mute" style="padding:24px 0">Sua sacola está vazia. Escolha cor, modelo e tamanho para começar.</p>',
    );
    return;
  }
  const cepOk = () => LJ.entrega === 'retirar' || LJ.cep.replace(/\D/g, '').length === 8;
  const f = ljFolha(`<h2>Sacola</h2>
    ${LJ.sacola
      .map(
        (i, k) =>
          `<div class="lj-item"><span class="lj-item-ft"><img src="${ljImg(i.mod, i.cor, 'frente')}" alt=""></span><div><b>${esc(ljNome(i))}</b><small>Tamanho ${i.tam}</small>${k < g ? '<span class="lj-chip ok">Presente do plano</span>' : ''}<button class="lj-rm" data-rm="${k}">Remover</button></div><b>${k < g ? 'Grátis' : brl(d.preco)}</b></div>`,
      )
      .join('')}
    ${livres > n ? `<div class="lj-falta">Você ainda tem ${ljCam(livres - n)} de presente para escolher.<button data-fechar>Escolher agora</button></div>` : ''}
    <p class="lj-rot" style="margin-top:18px">Entrega</p>
    <label class="lj-opc"><input type="radio" name="lj-ent" value="retirar" ${LJ.entrega === 'retirar' ? 'checked' : ''}><span><b>Marcar local com o treinador</b><small>Para quem mora em São Luís e região. Você combina a entrega pelo WhatsApp.</small></span><b>Grátis</b></label>
    <label class="lj-opc"><input type="radio" name="lj-ent" value="correios" ${LJ.entrega === 'correios' ? 'checked' : ''}><span><b>Receber em casa</b><small>Pelos Correios, para outras cidades e estados. Digite o CEP para calcular o frete, que é pago junto no Pix, também no presente.</small></span><b>Frete</b></label>
    <input class="lj-cep" id="lj-cep" inputmode="numeric" autocomplete="postal-code" placeholder="Seu CEP" maxlength="9" value="${esc(LJ.cep)}" aria-label="CEP" ${LJ.entrega === 'correios' ? '' : 'hidden'}>
    <div id="lj-frete-ops" ${LJ.entrega === 'correios' ? '' : 'hidden'}></div>
    <div class="lj-tot"><span id="lj-tot-tx">${g ? `${ljCam(g)} de presente${n - g ? ` e ${ljCam(n - g)} de compra` : ''}` : ljCam(n)}</span><b id="lj-tot-v">${brl(total)}</b></div>
    <button class="lj-pill" id="lj-fim" disabled>Confirmar pedido</button>`);
  // frete pelos Correios: calculado pelo CEP, escolhido pelo aluno e somado ao Pix
  // fr.est: '' (sem CEP), 'calc', 'ok' (com opções), 'local' (São Luís e região) ou 'falha' (frete a combinar)
  const fr = { est: '', ops: [], sel: null, cotacao: null };
  let freteT = 0;
  const elOps = f.el.querySelector('#lj-frete-ops'),
    elFim = f.el.querySelector('#lj-fim'),
    baseTx = f.el.querySelector('#lj-tot-tx').textContent;
  const freteV = () => (LJ.entrega === 'correios' && fr.est === 'ok' && fr.sel ? fr.sel.preco : 0);
  const pode = () => LJ.entrega === 'retirar' || (cepOk() && ((fr.est === 'ok' && !!fr.sel) || fr.est === 'falha'));
  const pintarFrete = () => {
    const tot = total + freteV();
    elOps.innerHTML =
      LJ.entrega !== 'correios' || !fr.est
        ? ''
        : fr.est === 'calc'
          ? '<p class="small muted" style="margin:8px 2px 0">Calculando o frete…</p>'
          : fr.est === 'local'
            ? '<p class="small" style="margin:8px 2px 0">Esse CEP é de São Luís e região. A entrega é combinada com o treinador, sem Correios: escolha <b>Marcar local com o treinador</b>.</p>'
            : fr.est === 'falha'
              ? '<p class="small muted" style="margin:8px 2px 0">Não foi possível calcular o frete agora. Você pode confirmar o pedido, e o treinador passa o valor do frete pelo WhatsApp.</p>'
              : `<p class="lj-rot" style="margin-top:14px">Frete pelos Correios</p>${fr.ops.map((o) => `<label class="lj-opc"><input type="radio" name="lj-frete" value="${o.id}" ${fr.sel && fr.sel.id === o.id ? 'checked' : ''}><span><b>${esc(o.nome)}</b><small>${o.prazo ? `Chega em até ${o.prazo} ${o.prazo === 1 ? 'dia útil' : 'dias úteis'} depois da postagem.` : 'Prazo informado na postagem.'}</small></span><b>${brl(o.preco)}</b></label>`).join('')}`;
    f.el.querySelector('#lj-tot-tx').textContent = freteV() ? `${baseTx} e frete` : baseTx;
    f.el.querySelector('#lj-tot-v').textContent = brl(tot);
    elFim.disabled = !pode();
    elFim.textContent =
      tot > 0
        ? 'Ir para o pagamento por Pix'
        : LJ.entrega === 'correios' && fr.est === 'falha'
          ? 'Confirmar e ver o frete'
          : 'Confirmar pedido';
  };
  const calcular = () => {
    clearTimeout(freteT);
    const cep = LJ.cep.replace(/\D/g, '');
    Object.assign(fr, { est: '', ops: [], sel: null, cotacao: null });
    if (LJ.entrega !== 'correios' || cep.length !== 8) return pintarFrete();
    fr.est = 'calc';
    pintarFrete();
    freteT = setTimeout(async () => {
      const r = await ljFrete(cep, n);
      if (LJ.cep.replace(/\D/g, '') !== cep || LJ.entrega !== 'correios' || !elOps.isConnected) return;
      const co = ((r && r.opcoes) || []).filter((o) => o.empresa === 'Correios');
      if (r && r.local) fr.est = 'local';
      else if (co.length && r.cotacao) Object.assign(fr, { est: 'ok', ops: co, sel: co[0], cotacao: r.cotacao });
      else fr.est = 'falha';
      pintarFrete();
    }, 500);
  };
  calcular();
  f.el.addEventListener('change', (e) => {
    if (e.target.name === 'lj-ent') {
      LJ.entrega = e.target.value;
      ljSacola();
    }
    if (e.target.name === 'lj-frete') {
      fr.sel = fr.ops.find((o) => String(o.id) === e.target.value) || fr.sel;
      pintarFrete();
    }
  });
  f.el.addEventListener('input', (e) => {
    if (e.target.id !== 'lj-cep') return;
    const v = e.target.value.replace(/\D/g, '').slice(0, 8);
    e.target.value = v.length > 5 ? `${v.slice(0, 5)}-${v.slice(5)}` : v;
    LJ.cep = e.target.value;
    calcular();
  });
  f.el.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.rm != null) {
      LJ.sacola.splice(+b.dataset.rm, 1);
      ljPintar();
      return ljSacola();
    }
    if (b.id !== 'lj-fim') return;
    b.disabled = true;
    b.textContent = 'Enviando…';
    const { data, error } = await sb.rpc('nx_loja_pedir', {
      p_org: S.org.id,
      p_itens: LJ.sacola.map((i) => ({ modelo: i.mod, cor: i.cor, tam: i.tam })),
      p_entrega: LJ.entrega,
      p_cep: LJ.entrega === 'correios' ? LJ.cep : null,
      p_cotacao: freteV() ? fr.cotacao : null,
      p_servico: freteV() ? fr.sel.id : null,
    });
    if (error) {
      toast((error.message || 'Não foi possível fazer o pedido.').replace(/^.*?:\s*(?=[A-ZÁÉ])/, ''), true);
      await ljCarregar().catch(() => {});
      // tira da sacola o que esgotou nesse meio tempo
      LJ.sacola = LJ.sacola.filter(
        (i, k, a) =>
          a.slice(0, k + 1).filter((x) => x.mod === i.mod && x.cor === i.cor && x.tam === i.tam).length <=
          ljEstoque(i.mod, i.cor, i.tam),
      );
      f.fechar();
      return ljPintar();
    }
    LJ.sacola = [];
    LJ.entrega = 'retirar';
    S.cache.lojaConf = null;
    await ljCarregar().catch(() => {});
    ljPintar();
    if (+data.valor > 0) ljPagar(data);
    else ljRecebido(data);
  });
}

async function ljPagar(p) {
  if (!p) return;
  const px = LJ.dados.pix;
  const payload = px ? pixCopiaECola({ ...px, valor: p.valor, txid: `LJ${p.numero}` }) : '';
  const f =
    ljFolha(`<h2>Pague com Pix</h2><p class="lj-mute">Pedido ${ljNum(p)}. ${esc(ljItensTxt(p))}.${+p.frete ? ` O valor já inclui o frete de ${brl(p.frete)} (${esc(p.frete_servico || 'Correios')}).` : ''}</p>
    <div class="lj-pix"><small>Valor</small><span class="lj-vl">${brl(p.valor)}</span>
      ${payload ? `<div class="lj-qr" id="lj-qr"></div><small>Pix copia e cola</small><code>${esc(payload)}</code><button id="lj-copiar">Copiar código Pix</button>` : '<p class="lj-mute">A chave Pix não está disponível agora. Fale com o treinador pelo WhatsApp.</p>'}</div>
    <p class="lj-rot" style="margin-top:4px">Depois de pagar</p>
    <label class="lj-anexo" id="lj-anexo"><input type="file" id="lj-arq" accept="image/*,application/pdf" hidden><span><b id="lj-arq-t">Anexar o comprovante</b><small id="lj-arq-s">Print ou PDF do Pix</small></span></label>
    <button class="lj-pill" id="lj-paguei" disabled>Enviar comprovante e avisar que paguei</button>
    <button class="lj-pill sec" data-fechar>Pagar depois</button>
    <p class="lj-mute" style="margin-top:10px">O pedido fica reservado por 48 horas. O aviso de pagamento vai junto com o comprovante, e o treinador confirma.</p>`);
  if (payload)
    qrSVG(payload).then(
      (svg) => {
        const q = f.el.querySelector('#lj-qr');
        if (q) q.innerHTML = svg;
      },
      () => {},
    );
  const cp = f.el.querySelector('#lj-copiar');
  if (cp)
    cp.onclick = () =>
      navigator.clipboard.writeText(payload).then(
        () => (cp.textContent = 'Código copiado'),
        () => toast('Não foi possível copiar. Selecione o código e copie.', true),
      );
  const inp = f.el.querySelector('#lj-arq'),
    env = f.el.querySelector('#lj-paguei');
  let arq = null;
  inp.onchange = () => {
    arq = inp.files && inp.files[0];
    if (!arq) return;
    f.el.querySelector('#lj-anexo').classList.add('ok');
    f.el.querySelector('#lj-arq-t').textContent = arq.name.length > 30 ? `${arq.name.slice(0, 27)}…` : arq.name;
    f.el.querySelector('#lj-arq-s').textContent = 'Toque para trocar o arquivo';
    env.disabled = false;
  };
  env.onclick = async () => {
    if (!arq) return;
    env.disabled = true;
    env.textContent = 'Enviando…';
    try {
      const c = await prepararComprovante(arq);
      const path = `${S.org.id}/${S.user.id}/comprovantes/loja-${p.id}-${Date.now()}.${c.ext}`;
      const up = await sb.storage.from('nx-fotos').upload(path, c.blob, { contentType: c.tipo });
      if (up.error) throw new Error('Não foi possível enviar o arquivo. Tente de novo.');
      const r = await sb.rpc('nx_loja_avisar', { p_pedido: p.id, p_comprovante: path });
      if (r.error) throw new Error('Não foi possível avisar agora. Tente de novo.');
      await ljCarregar().catch(() => {});
      if (location.hash === '#/loja') ljPintar();
      ljFolha(`<h2>Comprovante enviado</h2><p class="lj-mute">Pedido ${ljNum(p)}. O treinador vai confirmar o pagamento e você recebe o aviso no app.</p>
        <ol class="lj-pass"><li class="f">Pedido reservado</li><li class="f">Comprovante enviado</li><li>O treinador confirma o pagamento</li><li>${p.entrega === 'retirar' ? 'Vocês combinam o local da entrega' : 'O treinador passa o frete e posta nos Correios'}</li></ol>
        <a class="lj-pill wa" target="_blank" rel="noopener" href="${ljWa(ljMsgPaguei(p))}" data-fechar>${LJ_WA_IC}Avisar também no WhatsApp</a>
        <button class="lj-pill sec" data-fechar>Voltar à loja</button>`);
    } catch (e) {
      env.disabled = false;
      env.textContent = 'Tentar de novo';
      toast(e.message || 'Não foi possível enviar.', true);
    }
  };
}

function ljRecebido(p) {
  ljFolha(`<h2>Pedido recebido</h2><p class="lj-mute">Pedido ${ljNum(p)}. ${esc(ljItensTxt(p))}.</p>
    <ol class="lj-pass"><li class="f">Presente reservado no estoque</li><li>Liberação após o segundo pagamento do plano</li><li>${p.entrega === 'retirar' ? 'Vocês combinam o local da entrega' : 'O treinador passa o frete e posta nos Correios'}</li></ol>
    <a class="lj-pill wa" target="_blank" rel="noopener" href="${ljWa(ljMsgCombinar(p))}" data-fechar>${LJ_WA_IC}${p.entrega === 'retirar' ? 'Marcar local com o treinador' : +p.frete ? 'Falar com o treinador' : 'Ver o frete com o treinador'}</a>
    <button class="lj-pill sec" data-fechar>Voltar à loja</button>`);
}

/* ---------- cotação de frete (Melhor Envio, pela função nx-loja-frete) ---------- */
const LJ_FRETE = {};
/** opções de frete para um CEP e uma quantidade de camisetas; null quando não deu para cotar */
async function ljFrete(cep, qtd) {
  const c = String(cep || '').replace(/\D/g, '');
  if (c.length !== 8) return null;
  const k = `${c}|${qtd}`;
  if (LJ_FRETE[k]) return LJ_FRETE[k];
  try {
    const { data } = await sb.functions.invoke('nx-loja-frete', { body: { org: S.org.id, cep: c, qtd } });
    if (!data || !data.ok) return data && data.motivo ? { motivo: data.motivo, opcoes: [] } : null;
    // a cotação é usada no pedido e vence: só guarda por alguns minutos
    setTimeout(() => delete LJ_FRETE[k], 20 * 60000);
    return (LJ_FRETE[k] = data);
  } catch {
    return null;
  }
}

/* ---------- Administração da loja (só equipe) ---------- */
/** saldo das vendas das camisetas (só a equipe): o que já entrou com pagamento confirmado e o que falta receber */
async function ljSaldoPintar() {
  const r = await sb.rpc('nx_loja_saldo', { p_org: S.org.id }).then(
    (x) => x,
    () => ({ data: null }),
  );
  const el = document.getElementById('lj-saldo'),
    v = r && r.data;
  if (!el || !v) return;
  const cam = +v.recebido - +v.frete;
  el.innerHTML = `<div class="card lj-saldo"><div class="row between" style="gap:10px;align-items:baseline"><span class="small muted">Saldo das vendas</span><b class="lj-saldo-v">${brl(+v.recebido)}</b></div>
    <p class="small muted">${ljCam(+v.pecas_vendidas)} ${+v.pecas_vendidas === 1 ? 'vendida' : 'vendidas'} com pagamento confirmado${+v.frete ? `: ${brl(cam)} de camisetas e ${brl(+v.frete)} de frete` : ''}.</p>
    ${+v.a_receber ? `<p class="small" style="color:var(--warn)">A receber: ${brl(+v.a_receber)} em ${+v.pedidos_a_receber} pedido${+v.pedidos_a_receber === 1 ? '' : 's'} sem pagamento confirmado.</p>` : ''}
    ${+v.pecas_presente ? `<p class="small muted">${ljCam(+v.pecas_presente)} de presente do plano em pedidos, sem valor.</p>` : ''}</div>`;
}
async function viewLojaAdm(dadosProntos) {
  if (!S.staff) return trocarRota(location.pathname + '#/loja');
  let d = dadosProntos;
  if (!d) {
    $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a><p class="eyebrow">Loja</p><h1 class="h1">Administração da loja</h1><p class="small muted" style="margin-top:16px">Carregando…</p>`;
    const r = await sb.rpc('nx_loja_adm', { p_org: S.org.id });
    if (r.error || !r.data) {
      $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a><h1 class="h1">Administração da loja</h1><p class="small muted" style="margin-top:16px">Não foi possível carregar. Tente de novo.</p>`;
      return;
    }
    d = r.data;
  }
  const P = d.pedidos || [],
    f = (...s) => P.filter((p) => s.includes(p.status)),
    tot = (d.estoque || []).reduce((s, e) => s + e.qtd, 0);
  S.cache.lojaConf = f('aguarda', 'avisou', 'separar').length;
  const card = (p, ac) => {
    const [tx, cls] = p.status === 'avisou' ? ['Disse que pagou', 'warn'] : LJ_STATUS[p.status] || ['', ''];
    const tel = p.telefone ? telWa(p.telefone) : '';
    return `<div class="card lj-adm-ped"><div class="row between" style="gap:10px;align-items:flex-start"><div class="grow"><b>${esc(p.nome || 'Aluno')}</b> <span class="tag ${cls}">${p.status === 'entregue' && p.entrega === 'correios' ? 'Postado' : tx}</span><div class="small muted">${ljNum(p)} · ${esc(ljItensTxt(p))}</div><div class="small muted">${p.entrega === 'retirar' ? 'Marcar local' : `${+p.frete ? `${esc(p.frete_servico || 'Correios')}, frete de ${brl(p.frete)} no valor` : 'Correios, frete a combinar'} · CEP ${esc(p.cep || '')}`} · ${fmtData(p.criado_em)}</div>${
      p.presentes && !['entregue', 'cancelado'].includes(p.status)
        ? `<div class="small ${p.pagas >= 2 ? 'muted' : ''}" ${p.pagas >= 2 ? '' : 'style="color:var(--warn)"'}>${ljCam(p.presentes)} de presente (${COMPROMISSO_NOME[p.compromisso] || 'plano'}): ${p.pagas >= 2 ? 'já pagou o segundo mês, pode entregar' : `${p.pagas} mensalidade${p.pagas === 1 ? '' : 's'} paga${p.pagas === 1 ? '' : 's'}, entrega só depois da segunda`}</div>`
        : ''
    }</div><b style="white-space:nowrap">${+p.valor ? brl(p.valor) : 'Presente'}</b></div>${ac || tel || p.comprovante_path || p.entrega === 'correios' ? `<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">${ac || ''}${p.comprovante_path ? `<button class="btn ghost sm" data-comp="${p.id}">Ver comprovante</button>` : ''}${p.entrega === 'correios' && p.cep && !['entregue', 'cancelado'].includes(p.status) ? `<button class="btn ghost sm" data-frete="${esc(p.cep)}|${Math.min(10, p.qtd || 1)}">Calcular frete</button>` : ''}${tel ? `<a class="btn ghost sm" target="_blank" rel="noopener" href="https://wa.me/${tel}">WhatsApp</a>` : ''}</div>` : ''}</div>`;
  };
  /** presente do plano de um aluno: o que falta escolher, o que falta entregar e o que já foi entregue */
  const presente = (a) => {
    const tot = a.direito.total,
      maos = a.maos || 0,
      peds = a.pedidos || [],
      emPed = (st) => peds.filter((q) => st(q.status)).reduce((n, q) => n + q.presentes, 0),
      entregues = Math.min(tot, maos + emPed((x) => x === 'entregue')),
      aEntregar = emPed((x) => x !== 'entregue'),
      falta = Math.max(0, tot - a.direito.usados);
    const [tx, cls] =
      entregues >= tot
        ? [tot === 1 ? 'Entregue' : 'Entregues', 'ok']
        : aEntregar
          ? [`Falta entregar ${aEntregar}`, 'warn']
          : [`Falta escolher ${falta}`, 'warn'];
    const linhas = [];
    if (maos)
      linhas.push(
        `Em mãos: ${(a.itens || []).length ? a.itens.map((i) => `${ljNome(i)} ${i.tam}`).join(', ') : ljCam(maos)}${a.obs && !(a.itens || []).length ? ` (${esc(a.obs)})` : ''}`,
      );
    peds.forEach((q) =>
      linhas.push(
        `Pedido ${ljNum(q)}: ${esc(ljItensTxt(q))}, ${q.status === 'entregue' ? 'entregue' : 'falta entregar, em Separar e entregar'}`,
      ),
    );
    if (falta && entregues + aEntregar < tot)
      linhas.push(
        a.pagas >= 2
          ? `Falta escolher ${ljCam(falta)}. Já pagou o segundo mês.`
          : `Falta escolher ${ljCam(falta)}. ${a.pagas} mensalidade${a.pagas === 1 ? '' : 's'} paga${a.pagas === 1 ? '' : 's'}; a entrega é depois da segunda.`,
      );
    return `<div class="card lj-adm-ped"><div class="row between" style="gap:10px;align-items:flex-start"><div class="grow"><b>${esc(a.nome)}</b><div class="small muted">Plano ${COMPROMISSO_NOME[a.direito.compromisso] || ''}: ${ljCam(tot)} de presente · ${entregues} de ${tot} entregue${tot === 1 ? '' : 's'}</div></div><span class="tag ${cls}" style="white-space:nowrap">${tx}</span></div>${linhas.map((l) => `<div class="small muted">${l}</div>`).join('')}${
      falta || (a.itens || []).length
        ? `<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">${falta ? `<button class="btn sm" data-maos="${a.aluno_id}">Entregar em mãos</button>` : ''}${(a.itens || []).length ? `<button class="btn ghost sm" data-desf="${a.aluno_id}">Desfazer a última entrega em mãos</button>` : ''}</div>`
        : ''
    }</div>`;
  };
  const lista = (a, ac, vz) =>
    a.length ? a.map((p) => card(p, ac(p))).join('') : `<p class="small muted lj-adm-vz">${vz}</p>`;
  const bt = (p, acao, t, cls = '') => `<button class="btn sm ${cls}" data-lj="${p.id}|${acao}">${t}</button>`;
  $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a><p class="eyebrow">Loja</p><h1 class="h1">Administração da loja</h1>
    <div class="fin-tot" style="margin-top:14px"><div class="${f('aguarda', 'avisou').length ? 'err' : ''}"><span>A confirmar</span><b>${f('aguarda', 'avisou').length}</b></div><div><span>A separar</span><b>${f('separar', 'separado').length}</b></div><div class="ok"><span>Em estoque</span><b>${tot}</b></div></div>
    <div id="lj-saldo"></div>
    <a class="btn ghost block" href="#/loja" style="margin-top:12px">Ver a loja como os alunos veem</a>
    <p class="sec-lbl">Pagamentos a confirmar</p><div class="stack">${lista(
      [...f('avisou'), ...f('aguarda')],
      (p) =>
        bt(p, 'confirmar', 'Confirmar pagamento') +
        (p.status === 'avisou'
          ? bt(p, 'nao_recebi', 'Não recebi', 'ghost')
          : bt(p, 'cancelar', 'Cancelar pedido', 'ghost')),
      'Nenhum pagamento esperando confirmação.',
    )}</div>
    <p class="sec-lbl">Separar e entregar</p><div class="stack">${lista(
      f('separar', 'separado'),
      (p) =>
        (p.status === 'separar'
          ? bt(p, 'separado', 'Marcar como separado')
          : bt(p, 'entregue', p.entrega === 'correios' ? 'Marcar como postado' : 'Marcar como entregue')) +
        bt(p, 'cancelar', 'Cancelar', 'ghost'),
      'Nada para separar.',
    )}</div>
    <p class="sec-lbl">Presentes do plano</p><div class="stack">${
      (d.presentes || []).length
        ? d.presentes.map(presente).join('')
        : '<p class="small muted lj-adm-vz">Nenhum aluno semestral ou anual.</p>'
    }</div>
    <p class="sec-lbl">Estoque</p>
    <div class="card"><table class="lj-est"><thead><tr><th>Modelo e cor</th>${LJ_TAMS.map((t) => `<th>${t}</th>`).join('')}</tr></thead><tbody>${LJ_MODS.flatMap(
      ([m, mn]) =>
        LJ_CORES.map(
          ([c, cn]) =>
            `<tr><td>${mn} ${cn.toLowerCase()}</td>${LJ_TAMS.map((t) => {
              const q = ((d.estoque || []).find((e) => e.modelo === m && e.cor === c && e.tam === t) || {}).qtd || 0;
              return `<td><span class="lj-stp"><button data-est="${m}|${c}|${t}|-1" aria-label="Tirar uma">−</button><b class="${q <= 2 ? 'pouco' : ''}">${q}</b><button data-est="${m}|${c}|${t}|1" aria-label="Somar uma">+</button></span></td>`;
            }).join('')}</tr>`,
        ),
    ).join('')}</tbody></table>
    <p class="tiny dim" style="margin-top:10px">Use os botões quando sair ou chegar camiseta fora da loja. Os pedidos da loja descontam sozinhos, e pedido sem pagamento em 48 horas é cancelado e volta ao estoque.</p></div>
    <p class="sec-lbl">Cálculo de frete</p>
    <div class="card" id="lj-frete"><b>Melhor Envio</b><p class="small muted" id="lj-frete-st" style="margin:4px 0 10px">Conferindo…</p>
    <div class="row" style="gap:8px;align-items:flex-end"><label class="field grow"><span>CEP de destino</span><input class="input" id="lj-fr-cep" inputmode="numeric" maxlength="9" placeholder="00000-000"></label><label class="field" style="width:92px"><span>Camisetas</span><select class="input" id="lj-fr-qtd">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((q) => `<option>${q}</option>`).join('')}</select></label></div>
    <button class="btn block" id="lj-fr-calc" style="margin-top:10px">Calcular frete</button>
    <div id="lj-fr-res" class="small" style="margin-top:10px"></div>
    <p class="tiny dim" style="margin:10px 0 14px">Saindo do CEP ${esc(((d.frete || {}).cep || '').replace(/^(\d{5})(\d{3})$/, '$1-$2') || 'não definido')}, com ${(d.frete || {}).peso_g || 200} g por camiseta. É o preço da etiqueta comprada no Melhor Envio; no balcão dos Correios o valor pode ser outro.</p>
    <label class="field"><span>Token de acesso</span><input class="input" id="lj-frete-tk" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Cole o token aqui"></label>
    <button class="btn block" id="lj-frete-ok" style="margin-top:10px">Guardar o token</button>
    <p class="tiny dim" style="margin-top:10px">Gere no Melhor Envio, em Integrações, Permissões de Acesso, marcando só "shipping-calculate". O token fica guardado no servidor e não aparece mais em nenhuma tela.</p></div>
    <p class="sec-lbl">Concluídos</p><div class="stack">${lista(f('entregue'), () => '', 'Nenhum pedido concluído.')}</div>`;
  ljSaldoPintar();
  $app.querySelectorAll('[data-lj]').forEach(
    (b) =>
      (b.onclick = async () => {
        const [id, acao] = b.dataset.lj.split('|');
        // cancelar pede um segundo toque, porque devolve o estoque e avisa o aluno
        if (acao === 'cancelar' && !b.dataset.ok) {
          b.dataset.ok = 1;
          b.textContent = 'Toque de novo para cancelar';
          return;
        }
        b.disabled = true;
        const r = await sb.rpc('nx_loja_status', { p_pedido: id, p_acao: acao });
        if (r.error) {
          b.disabled = false;
          return toast(r.error.message || 'Não foi possível salvar.', true);
        }
        toast(
          {
            confirmar: 'Pagamento confirmado.',
            nao_recebi: 'O aluno foi avisado.',
            separado: 'Marcado como separado. O aluno foi avisado.',
            entregue: 'Pedido concluído.',
            cancelar: 'Pedido cancelado e estoque devolvido.',
          }[acao],
        );
        viewLojaAdm(r.data);
      }),
  );
  $app
    .querySelectorAll('[data-comp]')
    .forEach((b) => (b.onclick = () => verComprovante(P.find((p) => p.id === b.dataset.comp))));
  // presente entregue em mãos: escolhe a camiseta, desconta do estoque e conta no direito do plano
  $app.querySelectorAll('[data-maos]').forEach(
    (b) =>
      (b.onclick = () => {
        const a = d.presentes.find((x) => x.aluno_id === b.dataset.maos),
          est = (m, c, t) =>
            ((d.estoque || []).find((e) => e.modelo === m && e.cor === c && e.tam === t) || {}).qtd || 0,
          ops = LJ_MODS.flatMap(([m, mn]) =>
            LJ_CORES.flatMap(([c, cn]) =>
              LJ_TAMS.filter((t) => est(m, c, t) > 0).map(
                (t) => `<option value="${m}|${c}|${t}">${mn} ${cn.toLowerCase()} ${t} (${est(m, c, t)})</option>`,
              ),
            ),
          );
        openSheet(
          `<div class="h2">Entregar presente em mãos</div><p class="small muted" style="margin:6px 0 14px">${esc(a.nome)}. A camiseta sai do estoque e conta como presente entregue. O número entre parênteses é o estoque. O aluno não recebe aviso.</p>
          ${ops.length ? `<label class="field"><span>Qual camiseta</span><select id="lj-maos-sel" class="input">${ops.join('')}</select></label><button class="btn block" id="lj-maos-ok">Registrar a entrega</button>` : '<p class="small">Não há camiseta em estoque.</p>'}`,
          (el) => {
            const ok = el.querySelector('#lj-maos-ok');
            if (!ok) return;
            ok.onclick = async () => {
              const [m, c, t] = el.querySelector('#lj-maos-sel').value.split('|');
              ok.disabled = true;
              const r = await sb.rpc('nx_loja_presente_maos', {
                p_org: S.org.id,
                p_aluno: a.aluno_id,
                p_modelo: m,
                p_cor: c,
                p_tam: t,
              });
              if (r.error) {
                ok.disabled = false;
                return toast(r.error.message || 'Não foi possível registrar.', true);
              }
              closeSheet();
              toast('Presente registrado como entregue.');
              const y = scrollY;
              await viewLojaAdm(r.data);
              scrollTo(0, y);
            };
          },
        );
      }),
  );
  $app.querySelectorAll('[data-desf]').forEach(
    (b) =>
      (b.onclick = async () => {
        // pede um segundo toque, porque devolve a camiseta ao estoque
        if (!b.dataset.ok) {
          b.dataset.ok = 1;
          b.textContent = 'Toque de novo para desfazer';
          return;
        }
        b.disabled = true;
        const r = await sb.rpc('nx_loja_presente_desfazer', { p_org: S.org.id, p_aluno: b.dataset.desf });
        if (r.error) {
          b.disabled = false;
          return toast(r.error.message || 'Não foi possível desfazer.', true);
        }
        toast('Entrega desfeita. A camiseta voltou ao estoque.');
        const y = scrollY;
        await viewLojaAdm(r.data);
        scrollTo(0, y);
      }),
  );
  // token do Melhor Envio: a equipe cola aqui e o servidor guarda; o valor nunca volta para o aparelho
  const frSt = $app.querySelector('#lj-frete-st'),
    frTk = $app.querySelector('#lj-frete-tk'),
    frOk = $app.querySelector('#lj-frete-ok');
  const frEstado = (tem) =>
    (frSt.textContent = tem
      ? 'Token guardado. Para trocar, cole o novo e guarde de novo.'
      : 'Nenhum token guardado. Sem ele, o frete continua sendo combinado por WhatsApp.');
  sb.rpc('nx_loja_frete_ok', { p_org: S.org.id }).then(
    (r) => frEstado(!r.error && r.data === true),
    () => frEstado(false),
  );
  const frCep = $app.querySelector('#lj-fr-cep'),
    frQtd = $app.querySelector('#lj-fr-qtd'),
    frRes = $app.querySelector('#lj-fr-res'),
    frCalc = $app.querySelector('#lj-fr-calc');
  frCep.oninput = () => {
    const v = frCep.value.replace(/\D/g, '').slice(0, 8);
    frCep.value = v.length > 5 ? `${v.slice(0, 5)}-${v.slice(5)}` : v;
  };
  frCalc.onclick = async () => {
    if (frCep.value.replace(/\D/g, '').length !== 8) return toast('Informe o CEP com 8 números.', true);
    frCalc.disabled = true;
    frRes.textContent = 'Calculando…';
    const r = await ljFrete(frCep.value, +frQtd.value);
    frCalc.disabled = false;
    const ops = (r && r.opcoes) || [];
    frRes.innerHTML = ops.length
      ? `<table class="lj-est"><tbody>${ops.map((o) => `<tr><td>${esc(o.empresa)} ${esc(o.nome)}<div class="tiny dim">${o.prazo ? `${o.prazo} dia${o.prazo === 1 ? '' : 's'} ${o.prazo === 1 ? 'útil' : 'úteis'}` : 'prazo não informado'}</div></td><td style="text-align:right;white-space:nowrap"><b>${brl(o.preco)}</b></td></tr>`).join('')}</tbody></table>`
      : r && r.motivo === 'sem_config'
        ? 'Guarde o token abaixo para calcular.'
        : r && r.motivo === 'token_invalido'
          ? 'O Melhor Envio recusou o token. Gere outro e guarde de novo.'
          : 'Não foi possível calcular agora. Confira o CEP e tente de novo.';
  };
  // pedido pelos Correios: um toque leva o CEP e a quantidade para a calculadora
  $app.querySelectorAll('[data-frete]').forEach(
    (b) =>
      (b.onclick = () => {
        const [cep, q] = b.dataset.frete.split('|');
        frCep.value = cep;
        frCep.oninput();
        frQtd.value = q;
        $app.querySelector('#lj-frete').scrollIntoView({ block: 'center' });
        frCalc.onclick();
      }),
  );
  frOk.onclick = async () => {
    const t = frTk.value.trim();
    if (!t) return toast('Cole o token antes de guardar.', true);
    frOk.disabled = true;
    const r = await sb.rpc('nx_loja_frete_token', { p_org: S.org.id, p_token: t });
    frOk.disabled = false;
    if (r.error) return toast(r.error.message || 'Não foi possível guardar.', true);
    frTk.value = '';
    frEstado(true);
    toast('Token guardado.');
  };
  $app.querySelectorAll('[data-est]').forEach(
    (b) =>
      (b.onclick = async () => {
        const [m, c, t, dv] = b.dataset.est.split('|');
        b.disabled = true;
        const r = await sb.rpc('nx_loja_estoque_ajustar', {
          p_org: S.org.id,
          p_modelo: m,
          p_cor: c,
          p_tam: t,
          p_delta: +dv,
        });
        if (r.error) {
          b.disabled = false;
          return toast('Não foi possível ajustar.', true);
        }
        const y = scrollY;
        await viewLojaAdm(r.data);
        scrollTo(0, y);
      }),
  );
}
