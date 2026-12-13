/* Nexos App · Estatísticas de corrida (no estilo das versões pagas dos apps de corrida, com o visual da Nexos).
   Parte 31zw: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo.
   Na corrida: esforço relativo da semana, comparação com corridas parecidas, melhores esforços, ritmo ajustado à
   subida e FC sobre as zonas. Na evolução: condicionamento em gráfico, tempo nas zonas por período e progresso
   semanal. Cada cartão traz a sua Leitura Nexos (com o símbolo da Nexos): para o aluno ela fala com ele ("você");
   para o treinador ela mostra o aluno ("a Ana fez…").
   Os melhores esforços e o tempo em cada faixa de FC vêm prontos do banco (coluna nx_corridas.est, calculada pela
   função nx_corrida_est a partir da série do relógio), para não baixar a série de todas as corridas. */
'use strict';

/* ---------- quem é o aluno nas frases ---------- */
function estQuem(m) {
  const nome = ((m && m.nome) || '').trim().split(/\s+/)[0] || 'O aluno';
  const F = m && m.sexo === 'F';
  return {
    staff: !!S.staff,
    nome: esc(nome),
    Nome: `${F ? 'A' : 'O'} ${esc(nome)}`, // "A Ana", para começo de frase
    F,
    // escolhe a frase do aluno (fala com ele) ou a do treinador (mostra o aluno)
    v: (eu, ele) => (S.staff ? ele : eu),
  };
}
const estLeitura = (html) => `<div class="est-lei">${NI_LOGO}<p>${html}</p></div>`;
const estCard = (titulo, corpo, extra = '') =>
  `<div class="card est-card"${extra}><span class="eyebrow">${titulo}</span>${corpo}</div>`;
const estChips = (grupo, ops, on) =>
  `<div class="est-chips" data-est-g="${grupo}">${ops.map(([k, l]) => `<button type="button" data-est-k="${k}" class="${k === on ? 'on' : ''}">${l}</button>`).join('')}</div>`;
// "1 min 12 s", "38 s"
const estDifTxt = (s) => {
  s = Math.round(Math.abs(s));
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`;
};
const estPct = (x) => `${Math.round(x)}%`;

/* ---------- esforço (carga) de uma corrida: a mesma conta do Fitness/Fadiga (rTSS, Coggan) ---------- */
function estLim(perfil) {
  return perfil && perfil.paces && perfil.paces.limiar ? (perfil.paces.limiar[0] + perfil.paces.limiar[1]) / 2 : null;
}
function estCarga(c, lim) {
  if (!c || !c.duracao_s || !c.distancia_m || !ehCorr(c)) return 0;
  const pace = c.duracao_s / (c.distancia_m / 1000);
  const IF = lim ? Math.min(1.25, Math.max(0.5, lim / pace)) : c.rpe != null ? 0.5 + c.rpe * 0.05 : 0.75;
  return (c.duracao_s / 3600) * IF * IF * 100;
}

/* ---------- desenho: eixos e linhas em SVG (escala própria, sem biblioteca) ---------- */
const EST_W = 340;
function estEscala(lo, hi, a, b) {
  const k = hi - lo || 1;
  return (v) => a + ((v - lo) / k) * (b - a);
}
function estLinha(pts) {
  let d = '',
    ab = false;
  pts.forEach((p) => {
    if (!p || p[1] == null || !isFinite(p[1])) return void (ab = false);
    d += `${ab ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    ab = true;
  });
  return d;
}
const estTxt = (x, y, t, a = 'start', cls = '') =>
  `<text x="${x}" y="${y}" text-anchor="${a}" class="est-tx ${cls}">${t}</text>`;
const estGrade = (y, x0 = 34, x1 = EST_W - 4) => `<line x1="${x0}" x2="${x1}" y1="${y}" y2="${y}" class="est-gr"/>`;
// marcas de pace no eixo (a cada 15 ou 30 s, conforme a faixa)
function estMarcasPace(lo, hi) {
  const passo = hi - lo > 120 ? 60 : hi - lo > 50 ? 30 : 15;
  const out = [];
  for (let v = Math.ceil(lo / passo) * passo; v <= hi; v += passo) out.push(v);
  return out;
}
const estPaceTx = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/* =====================================================================================================
   NA CORRIDA
   ===================================================================================================== */
async function estCorrida(box, c, pc, membro, plano) {
  if (!box || !c || !ehCorr(c) || c.tipo === 'caminhada' || !comDist(c)) return;
  const Q = estQuem(membro);
  const dt = Date.parse(c.data);
  const { data } = await sb
    .from('nx_corridas')
    .select('id,data,tipo,distancia_m,duracao_s,fc_media,rpe,parciais,m:est->m')
    .eq('aluno_id', c.aluno_id)
    .gte('data', new Date(dt - 400 * 864e5).toISOString())
    .lte('data', new Date(dt + 7 * 864e5).toISOString())
    .order('data')
    .limit(1000)
    .then(
      (r) => r,
      () => ({ data: null }),
    );
  if (!box.isConnected) return;
  const hist = (data || []).filter((h) => comDist(h) && ehCorrHist(h));
  const partes = [
    estRecorde(c, hist, Q),
    estEsforcoRel(c, hist, pc, Q),
    estParecidas(c, hist, Q),
    estMelhores(c, hist, Q),
    estSubida(c, Q),
    estFCZonas(c, pc, Q, plano),
  ].filter(Boolean);
  if (!partes.length) return;
  box.innerHTML = `<div class="section"><div class="section-h"><h2 class="h2">Estatísticas</h2>${slashes}</div>${partes.map((p) => p.html).join('')}</div>`;
  partes.forEach((p) => p.bind && p.bind(box));
}

/* ---------- esforço relativo: a semana dentro da faixa das 3 semanas anteriores ---------- */
function estEsforcoRel(c, hist, pc, Q) {
  const lim = estLim(pc);
  const eu = estCarga(c, lim);
  if (!eu) return null;
  const seg = inicioSemana(new Date(c.data));
  const diaDe = (h) => Math.floor((dia(isoDia(h.data)) - seg) / 864e5);
  // carga acumulada por dia da semana (0 = segunda) de uma semana que começa em "ini"
  const acum = (ini, ateDia = 6) => {
    const L = Array(7).fill(0);
    hist.forEach((h) => {
      const k = Math.floor((dia(isoDia(h.data)) - ini) / 864e5);
      if (k >= 0 && k <= 6) L[k] += estCarga(h, lim);
    });
    for (let i = 1; i < 7; i++) L[i] += L[i - 1];
    return L.map((v, i) => (i <= ateDia ? v : null));
  };
  const hoje = new Date();
  // dias contados pelo calendário (meio-dia a meio-dia), para não errar antes do meio-dia de segunda
  const diaHoje = Math.round((dia(isoDia(hoje)) - seg) / 864e5);
  const semanaAtual = diaHoje >= 0 && diaHoje < 7;
  const ateDia = semanaAtual ? Math.max(0, Math.min(6, diaHoje)) : 6;
  const esta = acum(seg, ateDia);
  const ant = [1, 2, 3].map((w) => acum(new Date(seg.getTime() - w * 7 * 864e5)));
  const temAnt = ant.some((a) => a[6] > 0);
  const lo = Array(7)
    .fill(0)
    .map((_, i) => Math.min(...ant.map((a) => a[i])));
  const hi = Array(7)
    .fill(0)
    .map((_, i) => Math.max(...ant.map((a) => a[i])));
  const med = Array(7)
    .fill(0)
    .map((_, i) => ant.reduce((s, a) => s + a[i], 0) / 3);
  const semana = esta[ateDia];
  // corridas das 3 semanas anteriores, para comparar esta corrida com a média delas
  const cAnt = hist.filter((h) => h.id !== c.id && diaDe(h) < 0 && diaDe(h) >= -21).map((h) => estCarga(h, lim));
  const mediaC = cAnt.length ? cAnt.reduce((a, b) => a + b, 0) / cAnt.length : null;
  // gráfico
  const H = 120,
    top = Math.max(10, ...hi, ...esta.filter((v) => v != null)) * 1.12;
  const x = (i) => 40 + i * 48,
    y = estEscala(0, top, H - 22, 8);
  let g = '';
  if (temAnt) {
    g += `<path d="${estLinha(hi.map((v, i) => [x(i), y(v)]))} ${estLinha(
      lo.map((v, i) => [x(i), y(v)]).reverse(),
    ).replace(/^M/, 'L')}Z" class="est-faixa"/>`;
    g += `<path d="${estLinha(med.map((v, i) => [x(i), y(v)]))}" class="est-med"/>`;
  }
  g += `<path d="${estLinha(esta.map((v, i) => (v == null ? null : [x(i), y(v)])))}" class="est-l1"/>`;
  esta.forEach((v, i) => {
    if (v == null) return;
    g += `<circle cx="${x(i)}" cy="${y(v)}" r="${i === ateDia ? 5 : 3}" class="${i === ateDia ? 'est-pt-on' : 'est-pt'}"/>`;
  });
  ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].forEach((d, i) => (g += estTxt(x(i), H - 4, d, 'middle')));
  // leitura
  let txt;
  const sv = Q.v('Sua semana', `A semana d${Q.F ? 'a' : 'o'} ${Q.nome}`);
  if (!temAnt)
    txt = `${sv} é a primeira com registro de corridas em 4 semanas. A faixa de comparação aparece a partir da próxima.`;
  else if (semana > hi[ateDia] * 1.05)
    txt = `${sv} já passou da faixa das últimas 3 semanas (${Math.round(semana)} contra no máximo ${Math.round(hi[ateDia])} até ${['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'][ateDia]}). ${Q.v('Vale segurar a intensidade nos próximos treinos e caprichar no sono.', `Vale conferir se foi planejado e como ${Q.F ? 'ela' : 'ele'} está se recuperando.`)}`;
  else if (semana < lo[ateDia] * 0.95 && ateDia >= 3)
    txt = `${sv} está abaixo da faixa das últimas 3 semanas. ${Q.v('Se foi uma semana de descanso planejada, ótimo; se não, ainda dá para completar os treinos que faltam.', `Pode ser semana de recuperação ou treino que ficou para trás.`)}`;
  else
    txt = `${sv} está dentro da faixa das últimas 3 semanas. ${Q.v('A carga está subindo no ritmo certo para evoluir sem passar do ponto.', 'A carga está sob controle.')}`;
  if (mediaC) {
    const r = eu / mediaC - 1;
    txt +=
      Math.abs(r) < 0.1
        ? ` Esta corrida exigiu o mesmo que a média ${Q.v('das suas', Q.F ? 'das corridas dela' : 'das corridas dele')} nas últimas 3 semanas.`
        : ` Esta corrida exigiu ${estPct(Math.abs(r) * 100)} ${r > 0 ? 'mais' : 'menos'} que a média ${Q.v('das suas', Q.F ? 'das corridas dela' : 'das corridas dele')} nas últimas 3 semanas.`;
  }
  const html = estCard(
    'Esforço relativo',
    `<div class="est-top"><div><b class="est-big">${Math.round(eu)}</b><span>esforço desta corrida</span></div><div class="est-dir"><b>${Math.round(semana)}</b><span>na semana</span></div></div>
    <svg viewBox="0 0 ${EST_W} ${H}" class="est-svg">${g}</svg>
    <div class="est-leg">${temAnt ? '<span><i class="lg-faixa"></i>Faixa das 3 semanas anteriores</span>' : ''}<span><i class="lg-l1"></i>${semanaAtual ? 'Esta semana' : 'A semana desta corrida'}</span></div>
    ${estLeitura(txt)}
    <details class="ajuda"><summary>Como é calculado?</summary><p>O esforço junta duração e intensidade de cada corrida (a mesma conta do condicionamento, pelo ritmo de limiar do perfil de corrida ou pelo esforço marcado). A faixa mostra o menor e o maior acumulado de cada dia nas 3 semanas anteriores; a linha tracejada é a média delas.</p></details>`,
  );
  return { html };
}

/* ---------- comparar com corridas parecidas (distância até 25% diferente, últimos 3 meses) ---------- */
function estParecidas(c, hist, Q) {
  const dt = Date.parse(c.data);
  const par = hist.filter(
    (h) =>
      h.id !== c.id &&
      Date.parse(h.data) < dt &&
      Date.parse(h.data) >= dt - 92 * 864e5 &&
      h.tipo === c.tipo &&
      Math.abs(h.distancia_m - c.distancia_m) <= c.distancia_m * 0.25,
  );
  if (par.length < 3) return null;
  const km = (x) => f1(x / 1000).replace(',0', '');
  const metr = [
    ['pace', 'Ritmo', (h) => paceDe(h), true],
    ['fc', 'FC', (h) => h.fc_media || null, false],
    ['rpe', 'Esforço', (h) => (h.rpe != null ? h.rpe : null), false],
  ].filter(([k, , f]) => f(c) != null && par.filter((h) => f(h) != null).length >= 3);
  if (!metr.length) return null;
  const desenhar = (k) => {
    const [, , f, inv] = metr.find((m) => m[0] === k);
    const pts = par.filter((h) => f(h) != null);
    const vals = pts.map(f).concat(f(c));
    let lo = Math.min(...vals),
      hi = Math.max(...vals);
    const pad = Math.max((hi - lo) * 0.15, k === 'pace' ? 8 : 2);
    lo -= pad;
    hi += pad;
    const H = 140,
      t0 = dt - 92 * 864e5;
    const x = (t) => 40 + ((t - t0) / (dt - t0)) * (EST_W - 52);
    const y = inv ? estEscala(lo, hi, 10, H - 24) : estEscala(lo, hi, H - 24, 10);
    const media = pts.map(f).reduce((a, b) => a + b, 0) / pts.length;
    let g = '';
    const marcas = k === 'pace' ? estMarcasPace(lo, hi) : null;
    (marcas || [lo + (hi - lo) * 0.2, (lo + hi) / 2, hi - (hi - lo) * 0.2]).forEach((v) => {
      g += estGrade(y(v)) + estTxt(30, y(v) + 3, k === 'pace' ? estPaceTx(v) : Math.round(v), 'end');
    });
    g += `<line x1="34" x2="${EST_W - 4}" y1="${y(media)}" y2="${y(media)}" class="est-med"/>`;
    pts.forEach((h) => (g += `<circle cx="${x(Date.parse(h.data))}" cy="${y(f(h))}" r="4.5" class="est-pt-cinza"/>`));
    g += `<circle cx="${x(dt)}" cy="${y(f(c))}" r="7.5" class="est-pt-on"/>`;
    const m0 = new Date(t0);
    for (let i = 0; i <= 3; i++) {
      const d = new Date(m0.getFullYear(), m0.getMonth() + i, 1).getTime();
      if (d > t0 && d < dt)
        g += estTxt(
          x(d),
          H - 4,
          new Date(d).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
          'middle',
        );
    }
    g += estTxt(x(dt), H - 4, 'hoje', 'end', 'on');
    const dif = f(c) - media;
    const tit =
      k === 'pace'
        ? Math.abs(dif) < 3
          ? 'No ritmo de sempre'
          : `${Math.round(Math.abs(dif))} s/km mais ${dif < 0 ? 'rápida' : 'lenta'} que a média`
        : k === 'fc'
          ? Math.abs(dif) < 2
            ? 'FC igual à média'
            : `FC ${Math.round(Math.abs(dif))} bpm ${dif < 0 ? 'menor' : 'maior'} que a média`
          : Math.abs(dif) < 0.5
            ? 'Esforço igual ao de sempre'
            : `Esforço ${f1(Math.abs(dif))} ${dif < 0 ? 'abaixo' : 'acima'} da média`;
    return { g, H, tit, media };
  };
  // leitura: junta ritmo e FC quando os dois existem
  const pM = par.map(paceDe).reduce((a, b) => a + b, 0) / par.length;
  const dP = paceDe(c) - pM;
  const comFC = par.filter((h) => h.fc_media);
  const dF =
    c.fc_media && comFC.length >= 3 ? c.fc_media - comFC.reduce((a, h) => a + h.fc_media, 0) / comFC.length : null;
  const voce = Q.v('Você', Q.Nome);
  let txt;
  if (dF != null && dP < -3 && dF <= 1)
    txt = `${voce} correu mais rápido que nas corridas parecidas com a FC ${dF < -1 ? `${Math.round(-dF)} bpm menor` : 'igual'}. É sinal claro de condicionamento subindo.`;
  else if (dF != null && Math.abs(dP) <= 3 && dF < -2)
    txt = `Mesmo ritmo das corridas parecidas com a FC ${Math.round(-dF)} bpm menor. O coração está trabalhando menos para o mesmo esforço, e isso é evolução.`;
  else if (dF != null && dP > 3 && dF > 2)
    txt = `Ritmo mais lento e FC mais alta que nas corridas parecidas. Calor, sono ou cansaço acumulado costumam explicar dias assim${Q.v('; um dia só não muda nada.', '; vale ver como ' + (Q.F ? 'ela' : 'ele') + ' está.')}`;
  else if (dP < -3)
    txt = `${voce} foi ${Math.round(-dP)} s/km mais rápid${Q.F ? 'a' : 'o'} que a média das ${par.length} corridas parecidas dos últimos 3 meses.`;
  else if (dP > 3)
    txt = `${Math.round(dP)} s/km mais lenta que a média das corridas parecidas. ${Q.v('Se era um treino leve, está certo assim.', 'Confira se era um treino leve.')}`;
  else
    txt = `Dentro do padrão das ${par.length} corridas parecidas dos últimos 3 meses. Constância é o que constrói resultado.`;
  let k0 = metr[0][0];
  const corpo = () => {
    const d = desenhar(k0);
    return `<h3 class="est-h">${d.tit}</h3><p class="est-sub">${par.length} corridas de ${km(c.distancia_m * 0.75)} a ${km(c.distancia_m * 1.25)} km nos últimos 3 meses</p>
      <svg viewBox="0 0 ${EST_W} ${d.H}" class="est-svg">${d.g}</svg>
      ${
        metr.length > 1
          ? estChips(
              'par',
              metr.map(([k, l]) => [k, l]),
              k0,
            )
          : ''
      }`;
  };
  const html = estCard(
    'Comparar com corridas parecidas',
    `<div class="est-par">${corpo()}</div>${estLeitura(txt)}`,
    ' data-est="par"',
  );
  const bind = (root) => {
    const el = root.querySelector('[data-est="par"]');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-est-g="par"] [data-est-k]');
      if (!b) return;
      k0 = b.dataset.estK;
      el.querySelector('.est-par').innerHTML = corpo();
    });
  };
  return { html, bind };
}

/* ---------- melhores esforços dentro da corrida, com a posição no ano ---------- */
const EST_DIST = [
  ['400', '400 m'],
  ['1000', '1 km'],
  ['5000', '5 km'],
  ['10000', '10 km'],
  ['15000', '15 km'],
  ['21098', 'Meia maratona'],
  ['30000', '30 km'],
  ['42195', 'Maratona'],
  ['50000', '50 km'],
  ['100000', '100 km'],
];
// melhores de uma corrida antiga: os do relógio (coluna est) ou, sem a série, os das parciais
function estMelhoresDe(h) {
  if (h.m && Object.keys(h.m).length) return h.m;
  const out = {};
  Object.entries(melhoresDaCorrida(h)).forEach(([d, t]) => (out[String(Math.round(+d * 1000))] = t));
  if (out['21098'] == null && out['21097'] != null) out['21098'] = out['21097'];
  return out;
}
// melhores desta corrida: os do relógio e os das parciais (o que for mais rápido em cada distância)
function estMeus(c) {
  const out = { ...((c.est && c.est.m) || {}) };
  Object.entries(estMelhoresDe({ ...c, m: null })).forEach(([k, t]) => {
    if (out[k] == null || t < out[k]) out[k] = t;
  });
  return Object.keys(out).length ? out : null;
}

/* ---------- recorde pessoal: esta corrida bateu a melhor marca de antes (anterior, novo e a diferença) ---------- */
function estRecorde(c, hist, Q) {
  const meu = c.tipo === 'esteira' ? null : estMeus(c);
  if (!meu) return null;
  const antes = hist.filter((h) => h.id !== c.id && Date.parse(h.data) < Date.parse(c.data) && h.tipo !== 'esteira');
  const recs = EST_DIST.map(([k, nome]) => {
    if (meu[k] == null) return null;
    let melhor = null,
      quando = null;
    antes.forEach((h) => {
      const t = estMelhoresDe(h)[k];
      if (t != null && (melhor == null || t < melhor)) {
        melhor = t;
        quando = h.data;
      }
    });
    return melhor != null && meu[k] < melhor ? { k, nome, t: meu[k], antes: melhor, quando } : null;
  }).filter(Boolean);
  if (!recs.length) return null;
  const maior = recs[recs.length - 1];
  const dist = (n) => (n === 'Meia maratona' ? 'na meia maratona' : n === 'Maratona' ? 'na maratona' : `nos ${n}`);
  const txt = Q.v(
    `Parabéns! Você baixou a sua melhor marca ${dist(maior.nome)} em ${estDifTxt(maior.antes - maior.t)}. É o resultado da constância nos treinos.`,
    `${Q.Nome} baixou a melhor marca ${dist(maior.nome)} em ${estDifTxt(maior.antes - maior.t)}. Vale dar os parabéns.`,
  );
  const html = `<div class="card est-card est-rp"><div class="est-rp-cab"><span class="rec-ic">${TROFEU_IC}</span><div><span class="eyebrow">${recs.length > 1 ? 'Novos recordes pessoais' : 'Novo recorde pessoal'}</span><b class="est-rp-tit">${Q.v('Parabéns!', `Parabéns, ${Q.nome}!`)}</b></div></div>${recs
    .map(
      (r) =>
        `<div class="est-rp-l"><span class="est-rp-d">${r.nome}</span><div class="est-rp-v"><div><small>Anterior</small><s>${fmtDurLongo(r.antes)}</s><em>${r.quando ? fmtDia(r.quando) : ''}</em></div><span class="est-rp-seta">→</span><div><small>Novo</small><b>${fmtDurLongo(r.t)}</b><em>${fmtPace(r.t / (+r.k / 1000))}</em></div></div><span class="est-rp-dif">${estDifTxt(r.antes - r.t)} mais rápido</span></div>`,
    )
    .join('')}${estLeitura(txt)}</div>`;
  return { html };
}
function estMelhores(c, hist, Q) {
  const meu = estMeus(c);
  if (!meu || c.tipo === 'esteira') return null;
  const ano = new Date(c.data).getFullYear();
  const doAno = hist.filter(
    (h) =>
      h.id !== c.id &&
      new Date(h.data).getFullYear() === ano &&
      Date.parse(h.data) < Date.parse(c.data) &&
      h.tipo !== 'esteira',
  );
  const linhas = EST_DIST.filter(([k]) => meu[k] != null).map(([k, nome]) => {
    const t = meu[k];
    const outros = doAno.map((h) => estMelhoresDe(h)[k]).filter((x) => x != null);
    const pos = outros.filter((x) => x < t).length + 1;
    return { k, nome, t, pos, n: outros.length + 1 };
  });
  if (!linhas.length) return null;
  const rot = (l) =>
    l.n < 2
      ? 'primeiro registro do ano'
      : l.pos === 1
        ? 'melhor do ano'
        : l.pos <= 3
          ? `${l.pos}º melhor do ano`
          : `${l.pos}º de ${l.n} no ano`;
  const top = linhas.filter((l) => l.pos === 1 && l.n >= 2);
  const quase = linhas.filter((l) => l.pos > 1 && l.pos <= 3);
  let txt;
  if (top.length) {
    const l = top[top.length - 1];
    txt = Q.v(
      `${/maratona/i.test(l.nome) ? `Sua melhor ${l.nome.toLowerCase()}` : `Seu melhor ${l.nome}`} do ano saiu dentro desta corrida, em ${fmtDurLongo(l.t)}.`,
      `${Q.Nome} fez ${/maratona/i.test(l.nome) ? `a melhor ${l.nome.toLowerCase()}` : `o melhor ${l.nome}`} do ano dentro desta corrida, em ${fmtDurLongo(l.t)}.`,
    );
    if (top.length > 1)
      txt += ` E ${top.length === 2 ? 'mais uma marca' : `mais ${top.length - 1} marcas`} do ano junto.`;
  } else if (quase.length) {
    const l = quase[0];
    txt = `${l.nome} em ${fmtDurLongo(l.t)}, o ${l.pos}º melhor do ano. ${Q.v('O recorde está perto.', 'O recorde do ano está perto.')}`;
  } else
    txt = Q.v(
      'Nenhuma marca do ano hoje, e tudo bem. Treino leve existe para construir a base que faz as marcas aparecerem depois.',
      `Sem marca do ano nesta corrida, normal em treino leve. A melhor marca do ano segue de outra corrida.`,
    );
  const html = estCard(
    'Melhores esforços nesta corrida',
    `<div class="est-be">${linhas
      .map(
        (l) =>
          `<div class="est-be-l"><span>${l.nome}</span><em>${rot(l)}</em><b>${fmtDurLongo(l.t)}</b>${l.pos <= 3 && l.n >= 2 ? `<i class="est-med-${l.pos}">${l.pos}</i>` : '<i class="est-med-0"></i>'}</div>`,
      )
      .join('')}</div>${estLeitura(txt)}`,
  );
  return { html };
}

/* ---------- ritmo ajustado à subida (custo energético da corrida em rampa, Minetti et al. 2002) ---------- */
/* gap:puro:inicio */
const estCustoRampa = (i) => {
  i = Math.max(-0.45, Math.min(0.45, i));
  return 155.4 * i ** 5 - 30.4 * i ** 4 - 43.3 * i ** 3 + 46.3 * i ** 2 + 19.5 * i + 3.6;
};
function estGAP(S) {
  const n = (S.t || []).length;
  if (n < 30 || !S.alt || !S.d || !S.vel) return null;
  const alt = S.alt.slice();
  for (let i = 1; i < n; i++) if (alt[i] == null) alt[i] = alt[i - 1];
  if (alt[0] == null) return null;
  // subida total (com uma folga de 2 m para não somar ruído do barômetro)
  let sub = 0,
    ref = alt[0];
  for (let i = 1; i < n; i++) {
    if (alt[i] > ref + 2) {
      sub += alt[i] - ref;
      ref = alt[i];
    } else if (alt[i] < ref - 2) ref = alt[i];
  }
  // rampa em janelas de ~60 m
  const gap = Array(n).fill(null),
    grade = Array(n).fill(0);
  let a = 0,
    b = 0;
  for (let i = 0; i < n; i++) {
    while (a < i && S.d[i] - S.d[a] > 30) a++;
    while (b < n - 1 && S.d[b] - S.d[i] < 30) b++;
    const dd = S.d[b] - S.d[a];
    grade[i] = dd > 15 ? (alt[b] - alt[a]) / dd : 0;
    const v = S.vel[i];
    if (v > 0.8) gap[i] = (v * estCustoRampa(grade[i])) / 3.6;
  }
  let seg = 0,
    dist = 0,
    distA = 0;
  for (let i = 1; i < n; i++) {
    const dt = S.t[i] - S.t[i - 1];
    if (!(dt > 0) || dt > 60 || !(S.vel[i] > 0.8)) continue;
    seg += dt;
    dist += S.vel[i] * dt;
    distA += gap[i] * dt;
  }
  if (!seg || !dist) return null;
  return { sub, gap, grade, alt, pace: seg / (dist / 1000), paceA: seg / (distA / 1000) };
}
/* gap:puro:fim */
function estSubida(c, Q) {
  const S = c.analise && c.analise.serie;
  if (!S || c.tipo === 'esteira') return null;
  const G = estGAP(S);
  if (!G || G.sub < 15) return null;
  const n = S.t.length,
    porDist = S.d[n - 1] > 300;
  const X = porDist ? S.d : S.t;
  // média móvel de ~20 pontos para o pace não serrilhar
  const suav = (Y) =>
    Y.map((_, i) => {
      let s = 0,
        k = 0;
      for (let j = Math.max(0, i - 6); j <= Math.min(n - 1, i + 6); j++)
        if (Y[j] > 0.8) {
          s += Y[j];
          k++;
        }
      return k ? s / k : null;
    });
  const pv = suav(S.vel).map((v) => (v ? 1000 / v : null)),
    pg = suav(G.gap).map((v) => (v ? 1000 / v : null));
  const todos = pv.concat(pg).filter((v) => v),
    srt = todos.slice().sort((a, b) => a - b);
  let lo = srt[Math.floor(srt.length * 0.02)],
    hi = srt[Math.ceil(srt.length * 0.98) - 1];
  const pad = Math.max(10, (hi - lo) * 0.1);
  lo -= pad;
  hi += pad;
  const H = 160;
  const x = estEscala(X[0], X[n - 1], 38, EST_W - 4);
  const y = estEscala(lo, hi, 8, H - 40); // para cima = mais rápido
  const aMin = Math.min(...G.alt),
    aMax = Math.max(...G.alt);
  const ya = estEscala(aMin, aMin + Math.max(aMax - aMin, 20), H - 18, H - 70);
  let g = `<path d="${estLinha(G.alt.map((v, i) => [x(X[i]), ya(v)]))} L${x(X[n - 1])} ${H - 18} L${x(X[0])} ${H - 18}Z" class="est-alt"/>`;
  estMarcasPace(lo, hi).forEach((v) => (g += estGrade(y(v), 38) + estTxt(32, y(v) + 3, estPaceTx(v), 'end')));
  const pClip = (v) => (v == null ? null : Math.max(lo, Math.min(hi, v)));
  g += `<path d="${estLinha(pv.map((v, i) => [x(X[i]), v == null ? null : y(pClip(v))]))}" class="est-l1"/>`;
  g += `<path d="${estLinha(pg.map((v, i) => [x(X[i]), v == null ? null : y(pClip(v))]))}" class="est-l2"/>`;
  g +=
    estTxt(38, H - 2, '0') +
    estTxt(EST_W - 4, H - 2, porDist ? f1(S.d[n - 1] / 1000) + ' km' : Math.round(S.t[n - 1] / 60) + ' min', 'end');
  // o km com mais subida
  let txt = '';
  if (porDist) {
    const kms = Math.floor(S.d[n - 1] / 1000);
    let melhor = null;
    for (let k = 0; k < kms; k++) {
      const ia = S.d.findIndex((d) => d >= k * 1000),
        ib = S.d.findIndex((d) => d >= (k + 1) * 1000);
      if (ia < 0 || ib < 0) break;
      const ganho = G.alt[ib] - G.alt[ia];
      if (!melhor || ganho > melhor.ganho) melhor = { k: k + 1, ganho, ia, ib };
    }
    if (melhor && melhor.ganho >= 8) {
      const t = S.t[melhor.ib] - S.t[melhor.ia];
      let dA = 0;
      for (let i = melhor.ia + 1; i <= melhor.ib; i++) dA += (G.gap[i] || 0) * (S.t[i] - S.t[i - 1]);
      const pA = dA ? t / (dA / 1000) : null;
      if (pA)
        txt = `O km ${melhor.k} subiu ${Math.round(melhor.ganho)} m e saiu em ${fmtPace(t).replace('/km', '')}; ajustado ao terreno, equivale a ${fmtPace(pA).replace('/km', '')} no plano. `;
    }
  }
  const dif = G.pace - G.paceA;
  txt +=
    dif >= 3
      ? Q.v(
          `No geral, a subida custou ${Math.round(dif)} s/km. Seu esforço real foi de quem corre a ${fmtPace(G.paceA)} no plano.`,
          `No geral, a subida custou ${Math.round(dif)} s/km a ${Q.F ? 'ela' : 'ele'}. O esforço real foi de ${fmtPace(G.paceA)} no plano.`,
        )
      : 'O percurso quase não pesou no ritmo: o que o relógio marcou é bem próximo do esforço real.';
  const html = estCard(
    'Ritmo e subida',
    `<div class="est-tri"><div><b>${fmtPace(G.pace).replace('/km', '')}</b><span>ritmo médio</span></div><div><b class="c-l2">${fmtPace(G.paceA).replace('/km', '')}</b><span>ajustado à subida</span></div><div><b>+${Math.round(G.sub)} m</b><span>subida</span></div></div>
    <svg viewBox="0 0 ${EST_W} ${H}" class="est-svg">${g}</svg>
    <div class="est-leg"><span><i class="lg-l1"></i>Ritmo</span><span><i class="lg-l2"></i>Ajustado à subida</span><span><i class="lg-alt"></i>Altimetria</span></div>
    ${estLeitura(txt)}
    <details class="ajuda"><summary>O que é o ritmo ajustado?</summary><p>É o ritmo que daria o mesmo esforço no plano. Correr na subida custa mais energia e na descida custa menos; a conta usa o custo energético da corrida em cada inclinação medido por Minetti e colegas (2002).</p></details>`,
  );
  return { html };
}

/* ---------- FC sobre as zonas do aluno ---------- */
function estFCZonas(c, pc, Q, plano) {
  const S = c.analise && c.analise.serie;
  if (!S || !S.fc || S.fc.filter((v) => v).length < 20) return null;
  const fm = pc.fcMax && (!c.fc_max || pc.fcMax >= c.fc_max) ? pc.fcMax : c.fc_max;
  const zs = zonasDaAnalise(pc, fm);
  if (!zs) return null;
  const n = S.t.length,
    porDist = S.d[n - 1] > 300,
    X = porDist ? S.d : S.t;
  const fv = S.fc.filter((v) => v > 40);
  const lo = Math.min(zs[0].de, Math.min(...fv) - 5),
    hi = Math.max(zs[4].de + 8, Math.max(...fv) + 5);
  const H = 150;
  const x = estEscala(X[0], X[n - 1], 34, EST_W - 22),
    y = estEscala(lo, hi, H - 18, 6);
  const cores = ZONAS_FC.map((z) => z[4]);
  let g = '';
  zs.forEach((z, i) => {
    const a = Math.max(lo, i ? z.de : lo),
      b = i < 4 ? Math.min(hi, zs[i + 1].de) : hi;
    if (b <= a) return;
    g += `<rect x="34" y="${y(b)}" width="${EST_W - 56}" height="${y(a) - y(b)}" fill="${cores[i]}" opacity=".10"/>`;
    g += estTxt(EST_W - 2, (y(a) + y(b)) / 2 + 3, z.z, 'end', 'z" style="fill:' + cores[i]);
  });
  const lim = [lo, (lo + hi) / 2, hi].map((v) => Math.round(v / 10) * 10).filter((v) => v > lo && v < hi);
  lim.forEach((v) => (g += estTxt(28, y(v) + 3, v, 'end')));
  g += `<path d="${estLinha(S.fc.map((v, i) => [x(X[i]), v > 40 ? y(v) : null]))}" class="est-fc"/>`;
  // tempo por zona e deriva entre as metades
  const tz = [0, 0, 0, 0, 0];
  for (let i = 1; i < n; i++) {
    const v = S.fc[i],
      dt = S.t[i] - S.t[i - 1];
    if (v > 40 && dt > 0 && dt <= 120) tz[zonaFCIdx(zs, v)] += dt;
  }
  const tot = tz.reduce((a, b) => a + b, 0);
  if (!tot) return null;
  const dom = tz.indexOf(Math.max(...tz));
  const pd = (tz[dom] / tot) * 100;
  const meio = Math.floor(n / 2);
  const med = (a, b) => {
    const v = S.fc.slice(a, b).filter((x) => x > 40);
    return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
  };
  const f1a = med(0, meio),
    f2a = med(meio, n);
  const tipo = plano && plano.tipo;
  const leve = ['leve', 'regenerativo', 'longao', 'rodagem'].includes(tipo);
  let txt = `${estPct(pd)} do tempo em ${zs[dom].z} (${(zs[dom].n || '').toLowerCase()})`;
  if (leve) {
    const baixo = ((tz[0] + tz[1]) / tot) * 100;
    txt +=
      baixo >= 70
        ? `, como pedia ${Q.v('a planilha', 'o treino')}.`
        : `. Para um treino leve o ideal é ficar mais em Z1 e Z2 (${estPct(baixo)} hoje). ${Q.v('Pode diminuir o ritmo sem medo: é ali que a base aeróbica cresce.', 'Vale lembrar de segurar o ritmo nos leves.')}`;
  } else txt += '.';
  if (f1a && f2a && n > 60) {
    const d = f2a - f1a;
    txt +=
      d > 8
        ? ` A FC subiu ${Math.round(d)} bpm da primeira para a segunda metade; calor e hidratação pesam nisso.`
        : ` A FC ${d > 1 ? `subiu só ${Math.round(d)} bpm` : 'ficou estável'} da primeira para a segunda metade, sinal de boa resistência aeróbica.`;
  }
  const html = estCard('FC por zona', `<svg viewBox="0 0 ${EST_W} ${H}" class="est-svg">${g}</svg>${estLeitura(txt)}`);
  return { html };
}

/* =====================================================================================================
   NA EVOLUÇÃO (aba de corrida do aluno e do treinador)
   ===================================================================================================== */
async function estEvolucao(box, alunoId, corridas, perfil, membro) {
  if (!box) return;
  const Q = estQuem(membro);
  const corr = (corridas || []).filter((c) => comDist(c) && ehCorrHist(c));
  const partes = [estCondic(corr, perfil, Q), estSemanal(corr, perfil, Q)].filter(Boolean);
  box.innerHTML = partes.map((p) => p.html).join('') + '<div id="est-zon"></div>';
  partes.forEach((p) => p.bind && p.bind(box));
  // tempo nas zonas: busca só o resumo de FC de cada corrida do último ano
  const { data } = await sb
    .from('nx_corridas')
    .select('data,tipo,h:est->h')
    .eq('aluno_id', alunoId)
    .gte('data', new Date(Date.now() - 366 * 864e5).toISOString())
    .not('est', 'is', null)
    .limit(1000)
    .then(
      (r) => r,
      () => ({ data: null }),
    );
  const zb = box.querySelector('#est-zon');
  if (!zb || !zb.isConnected) return;
  const z = estZonasPeriodo(
    (data || []).filter((h) => ehCorrHist(h) && h.h),
    perfil,
    Q,
  );
  if (z) {
    zb.innerHTML = z.html;
    z.bind(zb);
  }
}

/* ---------- condicionamento (CTL) e cansaço (ATL) em gráfico ---------- */
const EST_PER = [
  ['1m', '1M', 30],
  ['3m', '3M', 90],
  ['6m', '6M', 180],
  ['1a', '1A', 365],
];
function estSerieCarga(corr, perfil) {
  const lim = estLim(perfil);
  const N = 365 + 84;
  const d0 = new Date();
  d0.setHours(12, 0, 0, 0);
  const L = Array(N + 1).fill(0);
  corr.forEach((c) => {
    const k = Math.round((d0 - dia(isoDia(c.data))) / 864e5);
    if (k >= 0 && k <= N) L[N - k] += estCarga(c, lim);
  });
  let ctl = 0,
    atl = 0;
  return L.map((l, i) => {
    ctl += (l - ctl) / 42;
    atl += (l - atl) / 7;
    return { t: d0.getTime() - (N - i) * 864e5, ctl, atl };
  });
}
function estCondic(corr, perfil, Q) {
  if (!corr.length) return null;
  const serie = estSerieCarga(corr, perfil);
  let per = '3m';
  const atual = serie[serie.length - 1];
  const s42 = serie[serie.length - 43];
  const forma = atual.ctl - atual.atl;
  const est =
    forma > 5
      ? ['Descansado', 'ok']
      : forma >= -10
        ? ['Equilibrado', 'ok']
        : forma >= -30
          ? ['Treinando forte', 'warn']
          : ['Carga alta', 'err'];
  const desenhar = () => {
    const dias = EST_PER.find((p) => p[0] === per)[2];
    const pts = serie.slice(-dias - 1);
    const vals = pts.flatMap((p) => [p.ctl, p.atl]);
    const hi = Math.max(10, ...vals) * 1.1;
    const H = 150;
    const x = estEscala(pts[0].t, pts[pts.length - 1].t, 34, EST_W - 8),
      y = estEscala(0, hi, H - 20, 8);
    let g = '';
    const passo = hi > 80 ? 30 : hi > 40 ? 20 : 10;
    for (let v = passo; v < hi; v += passo) g += estGrade(y(v)) + estTxt(28, y(v) + 3, v, 'end');
    g += `<path d="${estLinha(pts.map((p) => [x(p.t), y(p.atl)]))}" class="est-fad"/>`;
    g += `<path d="${estLinha(pts.map((p) => [x(p.t), y(p.ctl)]))} L${x(pts[pts.length - 1].t)} ${H - 20} L${x(pts[0].t)} ${H - 20}Z" class="est-area"/>`;
    g += `<path d="${estLinha(pts.map((p) => [x(p.t), y(p.ctl)]))}" class="est-l1 grosso"/>`;
    g += `<circle cx="${x(pts[pts.length - 1].t)}" cy="${y(atual.ctl)}" r="5" class="est-pt-on"/>`;
    const marcas = dias <= 30 ? 4 : dias <= 90 ? 3 : dias <= 180 ? 6 : 12;
    for (let i = 0; i <= marcas; i++) {
      const t = pts[0].t + ((pts[pts.length - 1].t - pts[0].t) * i) / marcas;
      if (i === 0 || i === marcas || dias > 30)
        g += estTxt(
          x(t),
          H - 4,
          dias <= 30
            ? fmtCurto(new Date(t).toISOString())
            : new Date(t).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
          i === 0 ? 'start' : i === marcas ? 'end' : 'middle',
        );
    }
    return `<svg viewBox="0 0 ${EST_W} ${H}" class="est-svg">${g}</svg>`;
  };
  const dC = atual.ctl - s42.ctl;
  const voce = Q.v('Seu condicionamento', `O condicionamento d${Q.F ? 'a' : 'o'} ${Q.nome}`);
  let txt =
    Math.abs(dC) < 2
      ? `${voce} está estável nas últimas 6 semanas.`
      : dC > 0
        ? `${voce} subiu ${Math.round(dC)} pontos nas últimas 6 semanas.`
        : `${voce} caiu ${Math.round(-dC)} pontos nas últimas 6 semanas.`;
  // picos de cansaço: a fadiga passou muito do condicionamento em algum momento das 6 semanas
  const pico = serie.slice(-42).some((p) => p.atl - p.ctl > 30);
  if (dC > 0 && dC / Math.max(atual.ctl, 1) > 0.5 && atual.ctl > 15)
    txt += ` Subiu rápido; ${Q.v('segure um pouco o aumento para o corpo assimilar.', 'vale segurar o aumento para o corpo assimilar.')}`;
  else if (pico)
    txt += ` Houve pico de cansaço no período; ${Q.v('respeite os dias leves depois das semanas fortes.', 'vale conferir a recuperação depois das semanas fortes.')}`;
  else if (dC >= 2) txt += ' Subindo de forma constante e sem picos de cansaço, que é o jeito certo de evoluir.';
  else if (dC <= -2)
    txt += Q.v(
      ' Normal depois de pausa ou semana de descanso; com os treinos em dia ele volta a subir.',
      ' Pode ser pausa, descanso planejado ou treinos que ficaram para trás.',
    );
  const html = estCard(
    'Condicionamento',
    `<div class="est-top"><div><b class="est-big">${Math.round(atual.ctl)}</b><span>${dC >= 0 ? '+' : '−'}${Math.round(Math.abs(dC))} nas últimas 6 semanas</span></div><span class="tag ${est[1]}">${est[0]}</span></div>
    <div class="est-mini3"><span>Cansaço <b>${Math.round(atual.atl)}</b></span><span>Forma <b>${Math.round(forma)}</b></span></div>
    ${estChips(
      'cond',
      EST_PER.map(([k, l]) => [k, l]),
      per,
    )}
    <div class="est-cond">${desenhar()}</div>
    <div class="est-leg"><span><i class="lg-l1"></i>Condicionamento</span><span><i class="lg-fad"></i>Cansaço</span></div>
    ${estLeitura(txt)}
    <details class="ajuda"><summary>O que são esses números?</summary><p><b>Condicionamento</b> é a média da carga das corridas nas últimas 6 semanas: sobe devagar conforme ${Q.v('você treina', 'o aluno treina')}. <b>Cansaço</b> é a média dos últimos 7 dias. <b>Forma</b> é a diferença entre os dois: negativa em semana forte, positiva quando ${Q.v('você está', 'ele está')} descansado. Modelo de Banister, usado também por TrainingPeaks e Garmin.</p></details>`,
    ' data-est="cond"',
  );
  const bind = (root) => {
    const el = root.querySelector('[data-est="cond"]');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-est-g="cond"] [data-est-k]');
      if (!b) return;
      per = b.dataset.estK;
      el.querySelectorAll('[data-est-g="cond"] button').forEach((x) => x.classList.toggle('on', x === b));
      el.querySelector('.est-cond').innerHTML = desenhar();
    });
  };
  return { html, bind };
}

/* ---------- progresso semanal: 12 semanas de distância, tempo ou esforço ---------- */
function estSemanal(corr, perfil, Q) {
  if (!corr.length) return null;
  const lim = estLim(perfil);
  const base = inicioSemana();
  const W = Array(12)
    .fill(0)
    .map(() => ({ km: 0, seg: 0, esf: 0, n: 0 }));
  corr.forEach((c) => {
    const w = Math.floor((base - inicioSemana(new Date(c.data))) / (7 * 864e5));
    if (w < 0 || w > 11) return;
    const s = W[11 - w];
    s.km += c.distancia_m / 1000;
    s.seg += c.duracao_s || 0;
    s.esf += estCarga(c, lim);
    s.n++;
  });
  let met = 'km';
  const M = {
    km: ['Distância', (v) => `${f1(v)} km`, (s) => s.km],
    seg: ['Tempo', (v) => fmtDur(v), (s) => s.seg],
    esf: ['Esforço', (v) => String(Math.round(v)), (s) => s.esf],
  };
  const desenhar = () => {
    const f = M[met][2];
    const vals = W.map(f);
    const hi = Math.max(1, ...vals) * 1.12;
    const H = 140;
    const y = estEscala(0, hi, H - 20, 8);
    let g = '';
    const bw = 20,
      x = (i) => 36 + i * 25.5;
    const med4 = vals.slice(7, 11).reduce((a, b) => a + b, 0) / 4;
    if (med4) g += `<line x1="34" x2="${EST_W - 4}" y1="${y(med4)}" y2="${y(med4)}" class="est-med"/>`;
    vals.forEach((v, i) => {
      g += `<rect x="${x(i)}" y="${y(v)}" width="${bw}" height="${Math.max(2, H - 20 - y(v))}" rx="5" class="${i === 11 ? 'est-bar-on' : 'est-bar'}"/>`;
    });
    g +=
      estTxt(x(0), H - 4, fmtCurto(new Date(base.getTime() - 11 * 7 * 864e5).toISOString())) +
      estTxt(x(11) + bw, H - 4, 'esta', 'end', 'on');
    const ag = vals[11];
    return {
      svg: `<svg viewBox="0 0 ${EST_W} ${H}" class="est-svg">${g}</svg>`,
      topo: `<div class="est-top"><div><b class="est-big md">${M[met][1](ag)}</b><span>esta semana, ${W[11].n} ${W[11].n === 1 ? 'corrida' : 'corridas'}</span></div>${med4 ? `<span class="tag ${ag > med4 * 1.3 ? 'warn' : 'ok'}">${estPct((Math.abs(ag - med4) / med4) * 100)} ${ag >= med4 ? 'acima' : 'abaixo'} da média</span>` : ''}</div>`,
      med4,
    };
  };
  // leitura: a semana passada (completa) contra a média das 4 anteriores (relação aguda:crônica)
  const kmS = W.map((s) => s.km);
  const ult = kmS[10],
    med = kmS.slice(6, 10).reduce((a, b) => a + b, 0) / 4;
  const sv = Q.v('Na semana passada você correu', `Na semana passada ${Q.F ? 'a' : 'o'} ${Q.nome} correu`);
  let txt;
  if (!med && !ult) txt = `${Q.v('Você', Q.Nome)} ainda não tem semanas completas suficientes para comparar.`;
  else if (!med) txt = `${sv} ${f1(ult)} km. A comparação aparece com mais semanas registradas.`;
  else {
    const r = ult / med;
    txt = `${sv} ${f1(ult)} km, ${r >= 1 ? `${estPct((r - 1) * 100)} acima` : `${estPct((1 - r) * 100)} abaixo`} da média das 4 semanas anteriores (${f1(med)} km).`;
    txt +=
      r > 1.3
        ? Q.v(
            ' Aumento grande de uma vez; o corpo se adapta melhor com subidas de até 10% por semana.',
            ' Aumento grande de uma vez, acima do que costuma ser seguro.',
          )
        : r >= 0.9
          ? ' Volume consistente, que é o que mais pesa para evoluir.'
          : r >= 0.6
            ? ' Semana mais leve; se foi descanso planejado, faz parte.'
            : Q.v(
                ' Volume bem abaixo do normal. Se aconteceu algo, conta pro seu treinador.',
                ' Volume bem abaixo do normal; vale perguntar o que houve.',
              );
  }
  const html = estCard(
    'Progresso semanal',
    `<div class="est-sem">${(() => {
      const d = desenhar();
      return (
        d.topo +
        estChips(
          'sem',
          Object.entries(M).map(([k, v]) => [k, v[0]]),
          met,
        ) +
        d.svg
      );
    })()}</div><div class="est-leg"><span><i class="lg-med"></i>Média das 4 semanas anteriores</span></div>${estLeitura(txt)}`,
    ' data-est="sem"',
  );
  const bind = (root) => {
    const el = root.querySelector('[data-est="sem"]');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-est-g="sem"] [data-est-k]');
      if (!b) return;
      met = b.dataset.estK;
      const d = desenhar();
      el.querySelector('.est-sem').innerHTML =
        d.topo +
        estChips(
          'sem',
          Object.entries(M).map(([k, v]) => [k, v[0]]),
          met,
        ) +
        d.svg;
    });
  };
  return { html, bind };
}

/* ---------- tempo nas zonas de FC por período (7D a 1 ano) ---------- */
const EST_ZPER = [
  ['7d', '7D', 7],
  ['1m', '1M', 30],
  ['3m', '3M', 90],
  ['6m', '6M', 180],
  ['1a', '1A', 365],
];
function estZonasPeriodo(lista, perfil, Q) {
  const zs = zonasDaAnalise(perfil, perfil.fcMax);
  if (!lista.length) return null;
  if (!zs)
    return {
      html: estCard(
        'Tempo nas zonas de FC',
        estLeitura(
          Q.v(
            'Para ver o tempo em cada zona, falta a FC máxima no seu perfil de corrida. Peça ao seu treinador ou faça o teste.',
            `Falta a FC máxima no perfil de corrida d${Q.F ? 'a' : 'o'} ${Q.nome} para separar as zonas.`,
          ),
        ),
      ),
      bind: () => {},
    };
  const cores = ZONAS_FC.map((z) => z[4]);
  let per = '1m';
  const somar = (dias) => {
    const t0 = Date.now() - dias * 864e5;
    const tz = [0, 0, 0, 0, 0];
    let n = 0;
    lista.forEach((h) => {
      if (Date.parse(h.data) < t0) return;
      n++;
      Object.entries(h.h).forEach(([b, s]) => (tz[zonaFCIdx(zs, +b + 2.5)] += s));
    });
    return { tz, n, tot: tz.reduce((a, b) => a + b, 0) };
  };
  const leitura = ({ tz, tot, n }, dias) => {
    if (!tot) return `Nenhuma corrida com frequência cardíaca nos últimos ${dias} dias.`;
    const baixo = ((tz[0] + tz[1]) / tot) * 100,
      meio = (tz[2] / tot) * 100,
      alto = ((tz[3] + tz[4]) / tot) * 100;
    let t = `Em ${n} ${n === 1 ? 'corrida' : 'corridas'}, ${estPct(baixo)} do tempo em Z1 e Z2, ${estPct(meio)} em Z3 e ${estPct(alto)} em Z4 e Z5.`;
    if (baixo >= 70 && alto >= 5 && alto <= 20)
      t +=
        ' É a distribuição que a ciência indica para evoluir sem se machucar: muito treino leve e pouco treino forte, bem feito.';
    else if (baixo >= 70)
      t +=
        ' Base aeróbica bem construída.' +
        (alto < 5 ? ' Falta um pouco de estímulo forte para ganhar velocidade.' : '');
    else if (meio > 25)
      t += Q.v(
        ' Muito tempo na zona moderada: cansa quase como treino forte e rende menos. Deixe os leves mais leves.',
        ' Muito tempo na zona moderada, que cansa quase como treino forte e rende menos. Os leves estão saindo fortes.',
      );
    else if (alto > 25) t += ' Intensidade alta demais para o período; o risco de cansaço acumulado e lesão aumenta.';
    else
      t += Q.v(
        ' Para evoluir, o ideal é chegar perto de 80% do tempo em Z1 e Z2.',
        ' O ideal é chegar perto de 80% do tempo em Z1 e Z2.',
      );
    return t;
  };
  const corpo = () => {
    const dias = EST_ZPER.find((p) => p[0] === per)[2];
    const r = somar(dias);
    const mx = Math.max(1, ...r.tz);
    return `${estChips(
      'zon',
      EST_ZPER.map(([k, l]) => [k, l]),
      per,
    )}
      <div class="est-zon">${zs
        .map((z, i) => {
          const pc = r.tot ? (r.tz[i] / r.tot) * 100 : 0;
          return `<div class="est-zr"><b style="color:${cores[i]}">${z.z}</b><span class="est-zb"><i style="width:${((r.tz[i] / mx) * 100).toFixed(1)}%;background:${cores[i]}"></i></span><em>${fmtDur(r.tz[i])}<small>${Math.round(pc)}%</small></em></div>`;
        })
        .join('')}</div>${estLeitura(leitura(r, dias))}`;
  };
  const html = estCard(
    'Tempo nas zonas de FC',
    `<div class="est-zcorpo">${corpo()}</div><p class="tiny dim" style="margin-top:8px">${esc(zs.base || 'Zonas do perfil de corrida')}. Só entram corridas com relógio.</p>`,
    ' data-est="zon"',
  );
  const bind = (root) => {
    const el = root.querySelector('[data-est="zon"]');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-est-g="zon"] [data-est-k]');
      if (!b) return;
      per = b.dataset.estK;
      el.querySelector('.est-zcorpo').innerHTML = corpo();
    });
  };
  return { html, bind };
}

/* ---------- Leitura Nexos das previsões (vai dentro do cartão de previsões) ---------- */
function estLeituraPrev(at, an, membro) {
  if (!at || !an) return '';
  const Q = estQuem(membro || (S.staff ? null : S.me));
  const d10 = at.tempos[1] - an.tempos[1],
    d5 = at.tempos[0] - an.tempos[0];
  const quem = Q.v('Sua previsão', `A previsão d${Q.F ? 'a' : 'o'} ${Q.nome}`);
  let txt;
  if (Math.abs(d10) < 5)
    txt = `${quem} para os 10 km está estável no último mês. Normal em fase de base ou de manutenção.`;
  else if (d10 < 0)
    txt = `${quem} para os 10 km melhorou ${estDifTxt(d10)} no último mês${d5 < -1 ? `, e a dos 5 km, ${estDifTxt(d5)}` : ''}. ${Q.v('O treino está aparecendo no relógio.', 'O treino está dando resultado.')}`;
  else
    txt = `${quem} para os 10 km piorou ${estDifTxt(d10)} no último mês. Costuma acontecer com menos treinos fortes registrados, calor ou pausa; ${Q.v('com a sequência de volta, ela melhora.', 'vale ver a sequência de treinos.')}`;
  return estLeitura(txt);
}
