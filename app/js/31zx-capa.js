/* Nexos App · Foto de capa do aluno no cartão do topo da tela Hoje.
   Parte 31zx: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo.
   A foto vai para o bucket nx-avatares (pasta do próprio aluno), reduzida a no máximo 1600 px de largura.
   O endereço e a posição vertical escolhida (0 = topo da foto, 100 = base) ficam em nx_membros.capa_url e capa_pos,
   gravados pela função nx_definir_capa (o aluno só grava a própria capa). Foto deitada fica melhor; em pé também
   funciona, porque o aluno arrasta para escolher a parte que aparece. */
'use strict';

const capaEstilo = (m) =>
  m && m.capa_url ? ` style="--capa:url('${esc(m.capa_url)}');--capa-y:${m.capa_pos != null ? m.capa_pos : 50}%"` : '';

// reduz para no máximo 1600 px de largura, sem cortar (o corte é feito na tela, pela posição)
function capaReduzir(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1600 / img.width, 2400 / img.height);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(
        (b) => (b ? res({ blob: b, deitada: img.width >= img.height }) : rej(new Error('img'))),
        'image/jpeg',
        0.84,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rej(new Error('img'));
    };
    img.src = url;
  });
}

function abrirCapa() {
  if (S.staff || !S.me) return;
  let arquivo = null,
    previa = S.me.capa_url || null,
    pos = S.me.capa_pos != null ? S.me.capa_pos : 50;
  openSheet(
    `<p class="eyebrow">Foto de capa</p><div class="h2" style="margin-top:4px">O topo da sua tela Hoje</div>
    <p class="small muted" style="margin-top:6px">De preferência uma foto deitada (horizontal). Depois de escolher, arraste a foto para cima ou para baixo para acertar o que aparece.</p>
    <div class="capa-prev${previa ? '' : ' vazia'}" id="capa-prev"><span>${I.cam} Nenhuma foto escolhida</span></div>
    <p class="tiny dim" id="capa-dica" style="margin-top:6px"${previa ? '' : ' hidden'}>Arraste a foto para ajustar.</p>
    <p class="small" id="capa-aviso" style="color:var(--warn);margin-top:6px" hidden>Essa foto está em pé. Ela funciona, mas uma foto deitada aparece melhor.</p>
    <div class="grid2" style="margin-top:14px"><button type="button" class="btn ghost" id="capa-escolher">${previa ? 'Trocar' : 'Escolher'}</button><button type="button" class="btn" id="capa-salvar"${previa ? '' : ' disabled'}>Salvar</button></div>
    ${S.me.capa_url ? '<button type="button" class="link-btn small" id="capa-tirar" style="margin-top:12px;color:var(--err)">Tirar a foto de capa</button>' : ''}`,
    (r) => {
      const pv = r.querySelector('#capa-prev');
      const desenhar = () => {
        pv.classList.toggle('vazia', !previa);
        pv.style.backgroundImage = previa ? `url('${previa}')` : '';
        pv.style.backgroundPosition = `center ${pos}%`;
        r.querySelector('#capa-dica').hidden = !previa;
      };
      desenhar();
      // arrastar para cima ou para baixo muda a parte da foto que aparece
      let y0 = null,
        p0 = pos;
      pv.addEventListener('pointerdown', (e) => {
        if (!previa) return;
        y0 = e.clientY;
        p0 = pos;
        pv.setPointerCapture(e.pointerId);
      });
      pv.addEventListener('pointermove', (e) => {
        if (y0 == null) return;
        pos = Math.max(0, Math.min(100, Math.round(p0 - ((e.clientY - y0) / pv.offsetHeight) * 100)));
        pv.style.backgroundPosition = `center ${pos}%`;
      });
      const solta = () => (y0 = null);
      pv.addEventListener('pointerup', solta);
      pv.addEventListener('pointercancel', solta);
      r.querySelector('#capa-escolher').onclick = () => {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = 'image/*';
        inp.onchange = async () => {
          const f = inp.files && inp.files[0];
          if (!f) return;
          try {
            const red = await capaReduzir(f);
            arquivo = red.blob;
            if (previa && previa.startsWith('blob:')) URL.revokeObjectURL(previa);
            previa = URL.createObjectURL(arquivo);
            pos = 50;
            r.querySelector('#capa-aviso').hidden = red.deitada;
            r.querySelector('#capa-salvar').disabled = false;
            desenhar();
          } catch {
            toast('Não consegui ler essa imagem. Tente outra foto (JPG ou PNG).', true);
          }
        };
        inp.click();
      };
      r.querySelector('#capa-salvar').onclick = async (e) => {
        const b = e.currentTarget;
        b.disabled = true;
        b.textContent = 'Salvando…';
        try {
          let url = S.me.capa_url;
          if (arquivo) {
            const caminho = `${S.user.id}/capa-${Date.now()}.jpg`;
            const { error } = await sb.storage
              .from('nx-avatares')
              .upload(caminho, arquivo, { contentType: 'image/jpeg', cacheControl: '31536000' });
            if (error) throw error;
            url = sb.storage.from('nx-avatares').getPublicUrl(caminho).data.publicUrl;
          }
          const { error: e2 } = await sb.rpc('nx_definir_capa', { p_url: url, p_pos: pos });
          if (e2) throw e2;
          S.me.capa_url = url;
          S.me.capa_pos = pos;
          closeSheet();
          toast('Foto de capa salva!');
          capaAtualizar();
        } catch (er) {
          console.error(er);
          b.disabled = false;
          b.textContent = 'Salvar';
          toast('Não foi possível salvar a foto. Verifique a internet e tente de novo.', true);
        }
      };
      const tirar = r.querySelector('#capa-tirar');
      if (tirar)
        tirar.onclick = async () => {
          const { error } = await sb.rpc('nx_definir_capa', { p_url: '', p_pos: 50 });
          if (error) return toast('Não foi possível tirar a foto agora.', true);
          S.me.capa_url = null;
          closeSheet();
          toast('Foto de capa retirada.');
          capaAtualizar();
        };
    },
  );
}
// aplica a capa no cartão que já está na tela (sem recarregar a tela Hoje)
function capaAtualizar() {
  const h = document.querySelector('.hoje-hero');
  if (h) {
    h.classList.toggle('com-capa', !!S.me.capa_url);
    if (S.me.capa_url) {
      h.style.setProperty('--capa', `url('${S.me.capa_url}')`);
      h.style.setProperty('--capa-y', (S.me.capa_pos != null ? S.me.capa_pos : 50) + '%');
    } else {
      h.style.removeProperty('--capa');
    }
  }
  if (location.hash.startsWith('#/perfil')) viewPerfil();
}
document.addEventListener('click', (e) => {
  if (e.target.closest('#hh-capa, #trocar-capa')) abrirCapa();
});
