/* Nexos App · Avaliação física: apresentar na hora e baixar o relatório em PDF.
   Parte 31zz2: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo.
   Apresentar: tela cheia, um assunto por vez (capa, composição, saúde, medidas, evolução, zonas, recado), com setas,
   teclado e arrastar. Baixar: folha A4 clara montada com os mesmos dados (sem o avatar 3D, que o gerador não desenha). */
'use strict';

// sentido bom de cada medida, para colorir a diferença (o resto fica neutro: depende do objetivo do aluno)
const AVR_BOM = { cintura: 'down', abdomen: 'down', gordura: 'down', massa_gorda: 'down', massa_magra: 'up' };
const avrDif = (cur, prev, bom, dec = 1) => {
  if (cur == null || prev == null) return { txt: '', cls: '' };
  const d = cur - prev;
  if (Math.abs(d) < 0.05) return { txt: '=', cls: '' };
  const cls = bom === 'up' ? (d > 0 ? 'bom' : 'ruim') : bom === 'down' ? (d < 0 ? 'bom' : 'ruim') : '';
  return { txt: (d > 0 ? '+' : '−') + fN(Math.abs(d), dec), cls };
};

// dados prontos do relatório (o relatório chama ao desenhar a tela)
function avrDados(av, ant, ate, nome) {
  const r = calcAval(av),
    ra = ant ? calcAval(ant) : {},
    sx = av.sexo,
    per = av.perimetros || {},
    pAnt = (ant && ant.perimetros) || {};
  const metodo =
    av.metodo === 'bioimpedancia'
      ? 'Bioimpedância'
      : av.metodo === 'perimetros'
        ? 'Perímetros (Marinha americana)'
        : (PROTOCOLOS[av.protocolo] || {}).nome || 'Dobras cutâneas';
  const comp = [
    ['Peso', num(av.peso), ant ? num(ant.peso) : null, 'kg', null],
    ['Gordura corporal', r.gordura, ra.gordura, '%', 'down'],
    ['Massa magra', r.massa_magra, ra.massa_magra, 'kg', 'up'],
    ['Massa gorda', r.massa_gorda, ra.massa_gorda, 'kg', 'down'],
    ['Massa muscular', r.massa_muscular, ra.massa_muscular, 'kg', 'up'],
  ].filter((x) => x[1] != null);
  const saude = [
    ['IMC', r.imc, ra.imc, '', null, 1, clsIMC(r.imc)],
    ['Cintura', num(per.cintura), num(pAnt.cintura), 'cm', 'down', 1, clsCint(num(per.cintura), sx)],
    ['Cintura/quadril', r.rcq, ra.rcq, '', 'down', 2, clsRCQ(r.rcq, sx)],
    ['FC de repouso', num(av.fc_rep), ant ? num(ant.fc_rep) : null, 'bpm', 'down', 0, ''],
    ['Flexibilidade (Wells)', num(av.flexibilidade), ant ? num(ant.flexibilidade) : null, 'cm', 'up', 1, ''],
    ['Metabolismo basal', r.tmb ? Math.round(r.tmb) : null, null, 'kcal/dia', null, 0, r.tmb_metodo || ''],
  ].filter((x) => x[1] != null);
  const pa = av.pa_sis ? { txt: `${av.pa_sis}/${av.pa_dia || '–'}`, cls: clsPA(av.pa_sis, av.pa_dia) } : null;
  const linhas = (lista, cur, prev) =>
    lista.filter(([k]) => (cur || {})[k] != null).map(([k, l]) => [l, num(cur[k]), prev ? num(prev[k]) : null, k]);
  const perim = linhas(PERIM, per, ant && pAnt);
  const dobras =
    av.metodo === 'dobras' ? linhas(DOBRAS, av.dobras, ant && ant.metodo === 'dobras' ? ant.dobras : null) : [];
  const bio =
    av.metodo === 'bioimpedancia'
      ? BIO.filter(([k]) => (av.bio || {})[k] != null).map(([k, l, u]) => [
          l,
          num(av.bio[k]),
          ant && ant.bio ? num(ant.bio[k]) : null,
          u,
        ])
      : [];
  const hist = ate.map((a) => {
    const x = calcAval(a);
    return { data: a.data, peso: num(a.peso), gordura: x.gordura ?? null, cintura: num((a.perimetros || {}).cintura) };
  });
  const zonas = r.fc_max ? zonasFC(r.fc_max, av.fc_rep) : [];
  return { av, ant, r, ra, nome, metodo, comp, saude, pa, perim, dobras, bio, hist, zonas };
}

/* ---------- apresentar na hora ---------- */
function avalApresentar(D) {
  const { av, ant, nome } = D;
  const dif = (cur, prev, bom, unid, dec) => {
    const x = avrDif(cur, prev, bom, dec);
    return x.txt ? `<i class="avp-dif ${x.cls}">${x.txt}${x.txt !== '=' && unid ? ' ' + unid : ''}</i>` : '';
  };
  const big = ([l, v, p, u, bom, dec = 1, cls = '']) =>
    `<div class="avp-num"><span>${l}</span><b>${fN(v, dec)}<small>${u}</small></b>${dif(v, p, bom, u, dec)}${cls ? `<em>${esc(cls)}</em>` : ''}</div>`;
  const tab = (rows, unid, dec = 1) =>
    `<div class="avp-tab">${rows.map(([l, v, p, u, k]) => `<div><span>${esc(l)}</span><b>${fN(v, dec)} ${u || unid}</b>${dif(v, p, AVR_BOM[k] || null, '', dec)}</div>`).join('')}</div>`;
  const slides = [];
  slides.push(
    `<div class="avp-capa"><img src="icons/simbolo.svg" alt=""><p class="avp-eyebrow">Avaliação física</p><h1>${esc(firstName(nome))}</h1><p>${fmtDia(av.data)}${av.idade ? ` · ${av.idade} anos` : ''}${av.altura ? ` · ${altM(av.altura)} m` : ''}</p><p class="avp-sub">${esc(D.metodo)}${ant ? ` · comparado a ${fmtDia(ant.data)}` : ''}</p></div>`,
  );
  if (D.comp.length)
    slides.push(
      `<p class="avp-eyebrow">Composição corporal</p><h2>Do que o seu corpo é feito</h2><div class="avp-grid">${D.comp.map(big).join('')}</div>`,
    );
  if (D.saude.length || D.pa)
    slides.push(
      `<p class="avp-eyebrow">Saúde</p><h2>Indicadores de saúde</h2><div class="avp-grid">${D.saude.map(big).join('')}${D.pa ? `<div class="avp-num"><span>Pressão arterial</span><b>${D.pa.txt}<small>mmHg</small></b>${D.pa.cls ? `<em>${esc(D.pa.cls)}</em>` : ''}</div>` : ''}</div>`,
    );
  if (D.perim.length)
    slides.push(
      `<p class="avp-eyebrow">Perímetros</p><h2>Suas medidas</h2>${tab(
        D.perim.map(([l, v, p, k]) => [l, v, p, 'cm', k]),
        'cm',
      )}`,
    );
  if (D.dobras.length)
    slides.push(
      `<p class="avp-eyebrow">Dobras cutâneas</p><h2>${esc(D.metodo)}</h2>${tab(
        D.dobras.map(([l, v, p, k]) => [l, v, p, 'mm', k]),
        'mm',
      )}${D.r.soma_dobras != null ? `<p class="avp-nota">Soma do protocolo: <b>${f1(D.r.soma_dobras)} mm</b></p>` : ''}`,
    );
  if (D.bio.length)
    slides.push(
      `<p class="avp-eyebrow">Bioimpedância</p><h2>Dados da balança</h2>${tab(
        D.bio.map(([l, v, p, u]) => [l, v, p, u, '']),
        '',
      )}`,
    );
  const pP = D.hist.filter((h) => h.peso != null).map((h) => ({ x: fmtCurto(h.data), y: h.peso })),
    pG = D.hist.filter((h) => h.gordura != null).map((h) => ({ x: fmtCurto(h.data), y: h.gordura }));
  if (pP.length > 1 || pG.length > 1)
    slides.push(
      `<p class="avp-eyebrow">Evolução</p><h2>Desde a primeira avaliação</h2><div class="avp-graf">${pP.length > 1 ? `<div><span>Peso (kg)</span>${grafico(pP)}</div>` : ''}${pG.length > 1 ? `<div><span>% de gordura</span>${grafico(pG, { unid: '%' })}</div>` : ''}</div>`,
    );
  if (D.zonas.length)
    slides.push(
      `<p class="avp-eyebrow">Frequência cardíaca</p><h2>Suas zonas de treino</h2><div class="zonas avp-zonas">${D.zonas.map((z, i) => `<div class="zona z${i + 1}"><b>${z.z}</b><span>${z.n}</span><em>${z.de}–${z.ate} bpm</em></div>`).join('')}</div><p class="avp-nota">FC máxima estimada ${Math.round(D.r.fc_max)} bpm${av.fc_rep ? `, repouso ${av.fc_rep} bpm` : ''}.</p>`,
    );
  slides.push(
    `<p class="avp-eyebrow">Próximos passos</p><h2>${av.observacoes ? 'Recado do avaliador' : 'Seguimos juntos'}</h2>${av.observacoes ? `<p class="avp-recado">${esc(av.observacoes)}</p>` : '<p class="avp-recado">Seguimos o plano e medimos de novo na próxima avaliação.</p>'}${av.proxima ? `<p class="avp-nota">Próxima avaliação: <b>${fmtDia(av.proxima)}</b></p>` : ''}<img class="avp-logo-fim" src="icons/wordmark.svg" alt="Nexos">`,
  );
  let i = 0;
  const el = document.createElement('div');
  el.className = 'avp';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Apresentação da avaliação');
  el.innerHTML = `<div class="avp-palco">${slides.map((s, k) => `<section class="avp-slide${k ? '' : ' on'}">${s}</section>`).join('')}</div>
    <div class="avp-barra"><button type="button" class="avp-bt" data-avp="-1" aria-label="Anterior">${I.back}</button><div class="avp-pontos">${slides.map((_, k) => `<i class="${k ? '' : 'on'}"></i>`).join('')}</div><button type="button" class="avp-bt" data-avp="1" aria-label="Próximo" style="transform:scaleX(-1)">${I.back}</button></div>
    <button type="button" class="avp-x" data-avp="x">Sair</button>`;
  const ir = (n) => {
    i = Math.max(0, Math.min(slides.length - 1, n));
    el.querySelectorAll('.avp-slide').forEach((s, k) => s.classList.toggle('on', k === i));
    el.querySelectorAll('.avp-pontos i').forEach((s, k) => s.classList.toggle('on', k === i));
    el.querySelector('[data-avp="-1"]').disabled = i === 0;
    el.querySelector('[data-avp="1"]').disabled = i === slides.length - 1;
  };
  const sair = () => {
    document.removeEventListener('keydown', tecla);
    document.body.classList.remove('avp-on');
    el.remove();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  const tecla = (e) => {
    if (e.key === 'Escape') sair();
    else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') ir(i + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') ir(i - 1);
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-avp]');
    if (!b) return;
    if (b.dataset.avp === 'x') sair();
    else ir(i + +b.dataset.avp);
  });
  let x0 = null;
  el.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true });
  el.addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) ir(i + (dx < 0 ? 1 : -1));
    x0 = null;
  });
  document.addEventListener('keydown', tecla);
  document.body.classList.add('avp-on');
  document.body.appendChild(el);
  ir(0);
  document.documentElement.requestFullscreen?.().catch(() => {});
}

/* ---------- baixar o relatório em PDF ---------- */
async function avrLogoPng(src, w, h) {
  const cv = document.createElement('canvas');
  cv.width = w * 3;
  cv.height = h * 3;
  await new Promise((ok) => {
    const t = new Image();
    t.onload = () => {
      cv.getContext('2d').drawImage(t, 0, 0, cv.width, cv.height);
      ok();
    };
    t.onerror = ok;
    t.src = src;
  });
  return cv.toDataURL('image/png');
}
function avrFolhaHTML(D, logo) {
  const { av, ant, nome } = D;
  const dif = (cur, prev, bom, dec) => {
    const x = avrDif(cur, prev, bom, dec);
    return `<td class="${x.cls}">${x.txt}</td>`;
  };
  const tabela = (tit, rows, cab = true) =>
    rows.length
      ? `<div class="avr-sec"><h3>${tit}</h3><table><thead><tr><th></th><th>Atual</th>${ant && cab ? '<th>Anterior</th><th>Diferença</th>' : ''}</tr></thead><tbody>${rows
          .map(
            ([l, v, p, u, bom, dec = 1, cls = '']) =>
              `<tr><td>${esc(l)}${cls ? `<small>${esc(cls)}</small>` : ''}</td><td><b>${typeof v === 'string' ? v : fN(v, dec)}</b> ${u}</td>${ant && cab ? `<td>${p != null ? fN(p, dec) + ' ' + u : '–'}</td>${dif(v, p, bom, dec)}` : ''}</tr>`,
          )
          .join('')}</tbody></table></div>`
      : '';
  const saude = [...D.saude];
  if (D.pa) saude.push(['Pressão arterial', D.pa.txt, null, 'mmHg', null, 0, D.pa.cls]);
  return `<div class="avr-folha">
    <div class="avr-cab"><img src="${logo}" alt=""><div><p>Relatório de avaliação física</p><h1>${esc(nome)}</h1><span>${fmtDia(av.data)}${av.idade ? ` · ${av.idade} anos` : ''}${av.altura ? ` · ${altM(av.altura)} m` : ''}${av.sexo ? ` · ${av.sexo === 'M' ? 'masculino' : 'feminino'}` : ''} · ${esc(D.metodo)}${ant ? ` · comparado a ${fmtDia(ant.data)}` : ''}</span></div></div>
    ${tabela('Composição corporal', D.comp)}
    ${tabela('Indicadores de saúde', saude)}
    ${tabela(
      'Perímetros',
      D.perim.map(([l, v, p, k]) => [l, v, p, 'cm', AVR_BOM[k] || null]),
    )}
    ${tabela(
      D.metodo,
      D.dobras.map(([l, v, p, k]) => [l, v, p, 'mm', 'down']),
    )}${D.dobras.length && D.r.soma_dobras != null ? `<p class="avr-nota">Soma do protocolo: <b>${f1(D.r.soma_dobras)} mm</b></p>` : ''}
    ${tabela(
      'Bioimpedância',
      D.bio.map(([l, v, p, u]) => [l, v, p, u, null]),
    )}
    ${
      D.hist.length > 1
        ? `<div class="avr-sec"><h3>Evolução</h3><table><thead><tr><th>Data</th><th>Peso</th><th>% gordura</th><th>Cintura</th></tr></thead><tbody>${D.hist.map((h) => `<tr><td>${fmtDia(h.data)}</td><td>${h.peso != null ? fN(h.peso) + ' kg' : '–'}</td><td>${h.gordura != null ? fN(h.gordura) + '%' : '–'}</td><td>${h.cintura != null ? fN(h.cintura) + ' cm' : '–'}</td></tr>`).join('')}</tbody></table></div>`
        : ''
    }
    ${
      D.zonas.length
        ? `<div class="avr-sec"><h3>Zonas de frequência cardíaca</h3><table><tbody>${D.zonas.map((z) => `<tr><td><b>${z.z}</b> ${esc(z.n)}</td><td>${z.de} a ${z.ate} bpm</td></tr>`).join('')}</tbody></table><p class="avr-nota">FC máxima estimada ${Math.round(D.r.fc_max)} bpm (Tanaka)${av.fc_rep ? `; zonas pela FC de reserva (Karvonen), repouso ${av.fc_rep} bpm` : ''}.</p></div>`
        : ''
    }
    ${av.observacoes ? `<div class="avr-sec avr-recado"><h3>Recado do avaliador</h3><p>${esc(av.observacoes)}</p></div>` : ''}
    ${av.proxima ? `<p class="avr-nota"><b>Próxima avaliação:</b> ${fmtDia(av.proxima)}</p>` : ''}
    <p class="avr-ref">Percentuais de gordura estimados por equações de referência (Jackson e Pollock, Petroski, Faulkner, conversão de Siri), pelas medidas de fita (Hodgdon e Beckett) ou pela bioimpedância. Servem para acompanhar a evolução e não são diagnóstico. IMC, cintura e cintura/quadril pela OMS; pressão arterial pela Diretriz Brasileira de Hipertensão Arterial (2025); FC máxima por Tanaka (2001); zonas por Karvonen.</p>
    <p class="avr-rod">Nexos Performance e Saúde · São Luís–MA</p>
  </div>`;
}
async function avalBaixarPDF(D, botao) {
  const txt = botao.innerHTML;
  botao.disabled = true;
  botao.textContent = 'Gerando…';
  try {
    if (!window.html2pdf)
      await new Promise((ok, erro) => {
        const sc = document.createElement('script');
        sc.src =
          (window.NX_DEMO && window.NX_VENDOR) || new URL('vendor/html2pdf.bundle.min.js', document.baseURI).href;
        sc.onload = ok;
        sc.onerror = erro;
        document.head.appendChild(sc);
      });
    const logo = await avrLogoPng('icons/simbolo-escuro.svg', 54, 54);
    const caixa = document.createElement('div');
    caixa.style.cssText = 'position:fixed;left:0;top:0;width:760px;z-index:-1;pointer-events:none';
    caixa.innerHTML = avrFolhaHTML(D, logo);
    document.body.appendChild(caixa);
    const nomeArq = `Avaliacao-Nexos-${firstName(D.nome || 'aluno')}-${D.av.data}.pdf`;
    let blob;
    try {
      blob = await window
        .html2pdf()
        .set({
          margin: [8, 0, 8, 0],
          filename: nomeArq,
          image: { type: 'jpeg', quality: 0.95 },
          html2canvas: { scale: 2, backgroundColor: '#ffffff', width: 760, windowWidth: 760, scrollX: 0, scrollY: 0 },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['css'], avoid: ['.avr-sec', 'tr', '.avr-cab'] },
        })
        .from(caixa.firstElementChild)
        .outputPdf('blob');
    } finally {
      caixa.remove();
    }
    const arq = new File([blob], nomeArq, { type: 'application/pdf' });
    const baixar = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = nomeArq;
      a.click();
    };
    if (S.staff && navigator.canShare && navigator.canShare({ files: [arq] })) {
      openSheet(
        `<p class="eyebrow">Avaliação de ${esc(firstName(D.nome))}</p><div class="h2" style="margin-top:4px">PDF pronto</div>
        <div class="stack" style="margin-top:16px"><button class="btn block wa-btn" id="avr-share">Compartilhar o PDF (WhatsApp)</button><button class="btn ghost block" id="avr-down">Baixar o PDF</button></div>`,
        (r) => {
          r.querySelector('#avr-share').onclick = () =>
            navigator
              .share({ files: [arq], title: nomeArq, text: 'Relatório da avaliação física · Nexos' })
              .catch(() => {});
          r.querySelector('#avr-down').onclick = baixar;
        },
      );
    } else {
      baixar();
      toast('Relatório baixado!');
    }
  } catch (e) {
    console.error(e);
    toast('Não foi possível gerar o PDF. Tente de novo.', true);
  }
  botao.disabled = false;
  botao.innerHTML = txt;
}
