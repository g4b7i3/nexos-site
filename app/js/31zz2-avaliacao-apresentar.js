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
  const metas = avrMetas(av, r);
  return { av, ant, r, ra, nome, metodo, comp, saude, pa, perim, dobras, bio, hist, zonas, metas };
}

// faixa saudável de cada indicador e onde o aluno está hoje, com a meta de gordura (mesma lógica das metas do relatório)
function avrMetas(av, r) {
  const sx = av.sexo,
    idade = num(av.idade),
    peso = num(av.peso),
    cint = num((av.perimetros || {}).cintura);
  if (!sx) return null;
  const L = [];
  let meta = null;
  if (r.gordura != null && r.massa_magra && idade >= 18) {
    const [, gMin, gMax, gOb] = GALLAGHER[sx].find((x) => idade <= x[0]),
      g = r.gordura,
      mm = r.massa_magra,
      mid = Math.round((gMin + gMax) / 2),
      pesoCom = (pct) => mm / (1 - pct / 100);
    if (g > mid + 1) meta = mid;
    else if (g < gMin) meta = gMin;
    L.push([
      'Gordura corporal',
      `${gMin} a ${gMax}%`,
      `${fN(g)}%`,
      g >= gMin && g <= gMax,
      g > gOb ? 'Obesidade' : g > gMax ? 'Acima do ideal' : g < gMin ? 'Abaixo do ideal' : 'Saudável',
    ]);
    L.push([
      'Peso saudável mantendo a massa magra',
      `${fN(pesoCom(gMin))} a ${fN(pesoCom(gMax))} kg`,
      `${fN(peso)} kg`,
      peso >= pesoCom(gMin) - 0.5 && peso <= pesoCom(gMax) + 0.5,
    ]);
    L.push(['Massa magra', 'manter ou aumentar', `${fN(mm)} kg`, null, 'Proteger']);
    if (meta != null) meta = { g: meta, peso: pesoCom(meta), perde: Math.max(0, peso - pesoCom(meta)) };
  }
  if (r.imc != null) L.push(['IMC', '18,5 a 24,9', fN(r.imc), r.imc >= 18.5 && r.imc < 25]);
  if (cint != null)
    L.push(['Cintura', `abaixo de ${sx === 'M' ? 94 : 80} cm`, `${fN(cint)} cm`, cint < (sx === 'M' ? 94 : 80)]);
  if (r.rcq != null)
    L.push([
      'Cintura/quadril',
      `abaixo de ${sx === 'M' ? '0,90' : '0,85'}`,
      fN(r.rcq, 2),
      r.rcq < (sx === 'M' ? 0.9 : 0.85),
    ]);
  return L.length ? { linhas: L, meta } : null;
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
  slides.push(
    `<p class="avp-eyebrow">Seu corpo em 3D</p><h2>${D.perim.length ? 'As suas medidas no corpo' : 'O seu corpo'}</h2><div class="card av3d avp-3d"><div class="av3d-palco"><div class="av3d-rot" aria-hidden="true"></div></div><p class="tiny dim av3d-dica">Arraste para girar</p></div>`,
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
  if (D.metas)
    slides.push(
      `<p class="avp-eyebrow">${ant ? 'Metas' : 'Ponto de partida'}</p><h2>${ant ? 'Onde você está e aonde vamos' : 'Onde você está hoje e aonde vamos'}</h2><div class="avp-tab avp-metas">${D.metas.linhas.map(([l, ref, hoje, ok, st]) => `<div><span>${esc(l)}<small>Saudável: ${esc(ref)}</small></span><b>${hoje}</b><i class="avp-dif ${ok === true ? 'bom' : ok === false ? 'ruim' : ''}">${esc(st || (ok ? 'Dentro' : 'Fora'))}</i></div>`).join('')}</div>${D.metas.meta ? `<p class="avp-nota">Meta: <b>${D.metas.meta.g}% de gordura</b>, cerca de ${fN(D.metas.meta.peso)} kg mantendo a massa magra${D.metas.meta.perde >= 0.5 ? ` (${fN(D.metas.meta.perde)} kg de gordura a menos)` : ''}.</p>` : ''}`,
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
  const a3 = el.querySelector('.avp-3d');
  if (a3) av3dMontar(av, ant, a3, null).catch((e) => console.error(e));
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
// cor da classificação: verde (dentro), amarelo (atenção) ou vermelho (fora)
const avrTom = (c) =>
  /adequado|Dentro|^Normal/.test(c || '')
    ? 'ok'
    : /Obesidade|muito|Hipertensão/.test(c || '')
      ? 'mal'
      : /Sobrepeso|Risco aumentado|Pré|Acima|Abaixo/.test(c || '')
        ? 'at'
        : 'neutro';
// régua colorida com o marcador no valor (IMC, cintura, cintura/quadril)
const avrRegua = (v, min, max, cortes, rotulos) => {
  if (v == null) return '';
  const pc = (x) => Math.max(0, Math.min(100, ((x - min) / (max - min)) * 100));
  const fx = [min, ...cortes, max];
  const cores = ['#2fbf7a', '#f2b43c', '#e8734a', '#d64545', '#a62e5c'];
  return `<div class="avr-regua"><div class="avr-regua-b">${fx
    .slice(0, -1)
    .map((x, k) => `<i style="left:${pc(x)}%;width:${pc(fx[k + 1]) - pc(x)}%;background:${cores[k]}"></i>`)
    .join(
      '',
    )}<b style="left:${pc(v)}%"></b></div><div class="avr-regua-r">${rotulos.map((t, k) => `<span style="left:${(pc(fx[k]) + pc(fx[k + 1])) / 2}%">${t}</span>`).join('')}</div></div>`;
};
// gráfico de linha desenhado em canvas (o gerador de PDF não desenha SVG)
function avrGrafico(pts, cor, unid) {
  if (pts.length < 2) return '';
  const W = 640,
    H = 230,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const ys = pts.map((p) => p.y),
    lo = Math.min(...ys),
    hi = Math.max(...ys),
    pad = Math.max(0.5, (hi - lo) * 0.25),
    y0 = lo - pad,
    y1 = hi + pad;
  const X = (k) => 40 + (k * (W - 80)) / (pts.length - 1),
    Y = (y) => 30 + (1 - (y - y0) / (y1 - y0)) * (H - 70);
  const gr = g.createLinearGradient(0, 30, 0, H - 40);
  gr.addColorStop(0, cor + '55');
  gr.addColorStop(1, cor + '00');
  g.beginPath();
  pts.forEach((p, k) => (k ? g.lineTo(X(k), Y(p.y)) : g.moveTo(X(k), Y(p.y))));
  g.lineTo(X(pts.length - 1), H - 40);
  g.lineTo(X(0), H - 40);
  g.closePath();
  g.fillStyle = gr;
  g.fill();
  g.beginPath();
  pts.forEach((p, k) => (k ? g.lineTo(X(k), Y(p.y)) : g.moveTo(X(k), Y(p.y))));
  g.strokeStyle = cor;
  g.lineWidth = 5;
  g.lineJoin = 'round';
  g.stroke();
  g.font = '700 22px Manrope, sans-serif';
  g.textAlign = 'center';
  pts.forEach((p, k) => {
    g.beginPath();
    g.arc(X(k), Y(p.y), 8, 0, 7);
    g.fillStyle = '#fff';
    g.fill();
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = '#0b1834';
    g.fillText(fN(p.y) + unid, X(k), Y(p.y) - 18);
    g.fillStyle = '#7a879f';
    g.font = '600 19px Manrope, sans-serif';
    g.fillText(p.x, X(k), H - 12);
    g.font = '700 22px Manrope, sans-serif';
  });
  return c.toDataURL('image/png');
}
function avrFolhaHTML(D, logo, ex = {}) {
  const { av, ant, nome, r } = D;
  const pill = (cur, prev, bom, unid, dec = 1) => {
    const x = avrDif(cur, prev, bom, dec);
    return x.txt && x.txt !== '='
      ? `<i class="avr-pill ${x.cls}">${x.txt}${unid ? ' ' + unid : ''}</i>`
      : x.txt
        ? '<i class="avr-pill">=</i>'
        : '';
  };
  const kpi = ([l, v, p, u, bom], k) =>
    `<div class="avr-kpi k${k}"><span>${esc(l)}</span><b>${fN(v)}<small>${u}</small></b>${pill(v, p, bom, u)}</div>`;
  const sx = av.sexo,
    cint = num((av.perimetros || {}).cintura);
  const indicador = ([l, v, p, u, bom, dec = 1, cls = '']) =>
    `<div class="avr-ind"><div class="avr-ind-t"><span>${esc(l)}</span>${cls ? `<em class="${avrTom(cls)}">${esc(cls)}</em>` : ''}</div><b>${typeof v === 'string' ? v : fN(v, dec)}<small>${u}</small></b>${p != null ? `<div class="avr-ind-d">${pill(v, p, bom, u, dec)}<span>desde a última</span></div>` : ''}${
      l === 'IMC'
        ? avrRegua(v, 15, 40, [18.5, 25, 30], ['baixo', 'adequado', 'sobrepeso', 'obesidade'])
        : l === 'Cintura' && sx
          ? avrRegua(v, sx === 'M' ? 70 : 60, sx === 'M' ? 120 : 110, sx === 'M' ? [94, 102] : [80, 88], [
              'referência',
              'aumentado',
              'muito aum.',
            ])
          : l === 'Cintura/quadril' && sx
            ? avrRegua(v, 0.6, 1.1, [sx === 'M' ? 0.9 : 0.85], ['referência', 'acima'])
            : ''
    }</div>`;
  const saude = [...D.saude];
  if (D.pa) saude.push(['Pressão arterial', D.pa.txt, null, 'mmHg', null, 0, D.pa.cls]);
  const linhas = (rows, unid) =>
    `<table class="avr-tab"><thead><tr><th></th><th>Atual</th>${ant ? '<th>Anterior</th><th>Diferença</th>' : ''}</tr></thead><tbody>${rows
      .map(
        ([l, v, p, k, bom]) =>
          `<tr><td>${esc(l)}</td><td><b>${fN(v)}</b> ${unid}</td>${ant ? `<td>${p != null ? fN(p) + ' ' + unid : '–'}</td><td>${pill(v, p, bom === undefined ? AVR_BOM[k] || null : bom, '')}</td>` : ''}</tr>`,
      )
      .join('')}</tbody></table>`;
  const mg = r.massa_gorda,
    mm = r.massa_magra,
    tot = mg != null && mm != null ? mg + mm : null;
  const zc = ['#7fb3ff', '#2fbf7a', '#f2b43c', '#e8734a', '#d64545'];
  const fotos = ex.fotos || [];
  let nSec = 0;
  const sec = (t) => `<h3><i>${String(++nSec).padStart(2, '0')}</i>${t}</h3>`;
  const metas = () =>
    D.metas
      ? `<div class="avr-sec avr-sec-inteira">${sec(ant ? 'Metas e valores de referência' : 'Ponto de partida e metas')}<table class="avr-tab avr-metas"><thead><tr><th></th><th>Faixa saudável</th><th>Você hoje</th><th></th></tr></thead><tbody>${D.metas.linhas.map(([l, ref, hoje, ok, st]) => `<tr><td>${esc(l)}</td><td>${esc(ref)}</td><td><b>${hoje}</b></td><td><em class="avr-st ${ok === true ? 'ok' : ok === false ? 'at' : 'neutro'}">${esc(st || (ok ? 'Dentro' : 'Fora'))}</em></td></tr>`).join('')}</tbody></table>${D.metas.meta ? `<div class="avr-meta"><b>${D.metas.meta.g}%</b><span>Meta de gordura corporal: cerca de <b>${fN(D.metas.meta.peso)} kg</b> mantendo a massa magra${D.metas.meta.perde >= 0.5 ? `, ou seja, ${fN(D.metas.meta.perde)} kg de gordura a menos` : ''}. Faixas de gordura por idade e sexo (Gallagher e colegas, 2000).</span></div>` : ''}</div>`
      : '';
  return `<div class="avr-folha">
    <div class="avr-capa">
      <div class="avr-capa-txt"><img class="avr-logo" src="${logo}" alt=""><p class="avr-sob">Relatório de avaliação física</p><h1>${esc(nome)}</h1>
        <div class="avr-chips"><span>${fmtDia(av.data)}</span>${av.idade ? `<span>${av.idade} anos</span>` : ''}${av.altura ? `<span>${altM(av.altura)} m</span>` : ''}${av.sexo ? `<span>${av.sexo === 'M' ? 'Masculino' : 'Feminino'}</span>` : ''}<span>${esc(D.metodo)}</span></div>
        ${ant ? `<p class="avr-comp">Comparado à avaliação de ${fmtDia(ant.data)}</p>` : '<p class="avr-comp">Primeira avaliação: o ponto de partida da sua evolução</p>'}
        ${r.gordura != null ? `<div class="avr-capa-big"><b>${fN(r.gordura)}<small>%</small></b><div class="avr-capa-big-t"><span>de gordura corporal</span>${ant && D.ra.gordura != null ? pill(r.gordura, D.ra.gordura, 'down', 'pontos desde a última') : '<span class="avr-capa-ini">ponto de partida</span>'}</div></div>` : ''}
      </div>
      ${fotos.length ? `<div class="avr-capa-3d">${fotos.map((u, k) => `<figure><img src="${u}" alt=""><figcaption>${k ? 'Costas' : 'Frente'}</figcaption></figure>`).join('')}</div>` : ''}
    </div>
    ${
      D.comp.length
        ? `<div class="avr-sec">${sec('Composição corporal')}<div class="avr-kpis">${D.comp.slice(0, 4).map(kpi).join('')}</div>
      ${tot ? `<div class="avr-barra"><div style="width:${(mm / tot) * 100}%"><span>Massa magra ${fN(mm)} kg</span></div><div style="width:${(mg / tot) * 100}%"><span>Gordura ${fN(mg)} kg</span></div></div>` : ''}</div>`
        : ''
    }
    ${saude.length ? `<div class="avr-sec">${sec('Indicadores de saúde')}<div class="avr-inds">${saude.map(indicador).join('')}</div></div>` : ''}
    <div class="html2pdf__page-break"></div>${metas()}
    ${
      D.perim.length
        ? `<div class="avr-sec">${sec('Perímetros')}${linhas(
            D.perim.map(([l, v, p, k]) => [l, v, p, k]),
            'cm',
          )}</div>`
        : ''
    }
    ${
      D.dobras.length
        ? `<div class="avr-sec">${sec(esc(D.metodo))}${linhas(
            D.dobras.map(([l, v, p, k]) => [l, v, p, k, 'down']),
            'mm',
          )}${r.soma_dobras != null ? `<p class="avr-nota">Soma do protocolo: <b>${f1(r.soma_dobras)} mm</b>${D.ra.soma_dobras != null ? ' ' + pill(r.soma_dobras, D.ra.soma_dobras, 'down', 'mm') : ''}</p>` : ''}</div>`
        : ''
    }
    ${D.bio.length ? `<div class="avr-sec">${sec('Bioimpedância')}<table class="avr-tab"><tbody>${D.bio.map(([l, v, p, u]) => `<tr><td>${esc(l)}</td><td><b>${fN(v)}</b> ${u}</td><td>${p != null ? pill(v, p, null, '') : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${ex.gPeso || ex.gGord ? `<div class="avr-sec avr-sec-inteira">${sec('Evolução')}<div class="avr-grafs">${ex.gPeso ? `<figure><figcaption>Peso</figcaption><img src="${ex.gPeso}" alt=""></figure>` : ''}${ex.gGord ? `<figure><figcaption>Gordura corporal</figcaption><img src="${ex.gGord}" alt=""></figure>` : ''}</div></div>` : ''}
    ${D.zonas.length ? `<div class="avr-sec avr-sec-inteira">${sec('Zonas de frequência cardíaca')}<div class="avr-zonas">${D.zonas.map((z, k) => `<div><i style="background:${zc[k]};width:${34 + k * 11}%"><b>${z.z}</b> ${esc(z.n)}</i><span>${z.de} a ${z.ate} bpm</span></div>`).join('')}</div><p class="avr-nota">FC máxima estimada ${Math.round(r.fc_max)} bpm (Tanaka)${av.fc_rep ? `; zonas pela FC de reserva (Karvonen), repouso ${av.fc_rep} bpm` : ''}.</p></div>` : ''}
    ${av.observacoes || av.proxima ? `<div class="avr-sec avr-fim">${av.observacoes ? `<div class="avr-recado"><span>“</span><p>${esc(av.observacoes)}</p><small>Recado do avaliador</small></div>` : ''}${av.proxima ? `<div class="avr-prox"><small>Próxima avaliação</small><b>${fmtDia(av.proxima)}</b></div>` : ''}</div>` : ''}
    <p class="avr-ref">Percentuais de gordura estimados por equações de referência (Jackson e Pollock, Petroski, Faulkner, conversão de Siri), pelas medidas de fita (Hodgdon e Beckett) ou pela bioimpedância. Servem para acompanhar a evolução e não são diagnóstico. IMC, cintura e cintura/quadril pela OMS; pressão arterial pela Diretriz Brasileira de Hipertensão Arterial (2025); FC máxima por Tanaka (2001); zonas por Karvonen.</p>
    <div class="avr-rod"><img src="${logo}" alt=""><span>Nexos Performance e Saúde · São Luís–MA</span></div>
  </div>`;
}
// recorta a foto do avatar no centro (no computador o palco é largo e o boneco fica pequeno na foto)
function avrRecorte(u) {
  return new Promise((ok) => {
    const im = new Image();
    im.onload = () => {
      const h = im.height,
        w = Math.min(im.width, Math.round(h * 0.62)),
        c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      c.getContext('2d').drawImage(im, (im.width - w) / 2, 0, w, h, 0, 0, w, h);
      ok(c.toDataURL('image/png'));
    };
    im.onerror = () => ok(u);
    im.src = u;
  });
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
    const logo = await avrLogoPng('icons/simbolo.svg', 54, 54);
    const pP = D.hist.filter((h) => h.peso != null).map((h) => ({ x: fmtCurto(h.data), y: h.peso })),
      pG = D.hist.filter((h) => h.gordura != null).map((h) => ({ x: fmtCurto(h.data), y: h.gordura }));
    const ex = {
      fotos: await Promise.all((av3dFotos[D.av.id] || []).map(avrRecorte)),
      gPeso: avrGrafico(pP, '#2f6bff', ' kg'),
      gGord: avrGrafico(pG, '#0aa5c8', '%'),
    };
    const caixa = document.createElement('div');
    caixa.style.cssText = 'position:fixed;left:0;top:0;width:760px;z-index:-1;pointer-events:none';
    caixa.innerHTML = avrFolhaHTML(D, logo, ex);
    document.body.appendChild(caixa);
    const nomeArq = `Avaliacao-Nexos-${firstName(D.nome || 'aluno')}-${D.av.data}.pdf`;
    let blob;
    try {
      blob = await window
        .html2pdf()
        .set({
          margin: [0, 0, 6, 0],
          filename: nomeArq,
          image: { type: 'jpeg', quality: 0.95 },
          html2canvas: { scale: 2, backgroundColor: '#ffffff', width: 760, windowWidth: 760, scrollX: 0, scrollY: 0 },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: {
            mode: ['css', 'legacy'],
            avoid: [
              '.avr-sec-inteira',
              '.avr-kpis',
              '.avr-ind',
              'tr',
              '.avr-capa',
              '.avr-grafs',
              '.avr-zonas',
              '.avr-fim',
              '.avr-barra',
              'h3',
            ],
          },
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
