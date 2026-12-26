/* Nexos App · Card de Hyrox para compartilhar (dez/2026). Qualquer treino (corrida, força ou treino do relógio) pode
   ser compartilhado como Hyrox: na tela do card entra a escolha "Compartilhar como" (Treino ou Hyrox). O app já abre em
   Hyrox quando a atividade virou um simulado (nx_hyrox_simulados.corrida_id) ou tem "Hyrox" no nome.

   Três modelos: Treino de Hyrox (tempo, números e as estações que o aluno marcou), Parte a parte (só com as 16 partes
   de um simulado ou prova: cada km e a estação seguinte) e Só o tempo. Data, logo e slogan são opcionais.
   O nome Hyrox sai escrito com a letra da Nexos, sem o logotipo da marca Hyrox. O desenho é chamado por desenharCard
   (14-corrida.js), que entrega as ferramentas de texto já com a cor e a sombra do card. */
'use strict';

// nomes curtos das 8 estações, na ordem da prova (os completos estão em HXA_EST)
const HXC_EST = ['SkiErg', 'Sled push', 'Sled pull', 'Burpee', 'Remo', "Farmer's carry", 'Afundo', 'Wall balls'];
const HXC_MODELOS = [
  ['hx_treino', 'Treino de Hyrox'],
  ['hx_partes', 'Parte a parte'],
  ['hx_tempo', 'Só o tempo'],
];
const HXC_SLOGAN = 'TREINE PARA A VIDA';

/* hxcard:puro:inicio */
/** 1:24:35 ou 33:06 a partir de segundos */
function hxcTempo(s) {
  const t = Math.max(0, Math.round(+s || 0)),
    h = Math.floor(t / 3600),
    m = Math.floor((t % 3600) / 60),
    ss = String(t % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
/** resumo das 16 partes: corrida (posições pares), estações (ímpares), transições e total; null se não forem 16 */
function hxcResumo(partes, rox) {
  if (!Array.isArray(partes) || partes.length !== 16) return null;
  const n = partes.map((x) => Math.max(0, +x || 0));
  if (!n.some((x) => x > 0)) return null;
  const corrida = n.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0),
    estacoes = n.filter((_, i) => i % 2 === 1).reduce((a, b) => a + b, 0),
    r = Math.max(0, +rox || 0);
  return {
    corrida,
    estacoes,
    rox: r,
    total: corrida + estacoes + r,
    linhas: Array.from({ length: 8 }, (_, i) => ({ km: n[2 * i], est: n[2 * i + 1] })),
  };
}
/** o treino abre em Hyrox? a escolha guardada vence; sem escolha, simulado ou "hyrox" no nome */
function hxcAuto(escolha, titulo, temSimulado) {
  if (escolha === 'hyrox') return true;
  if (escolha === 'treino') return false;
  return !!temSimulado || /hyrox/i.test(String(titulo || ''));
}
/** lista de estações marcadas, sem repetição, só de 0 a 7 e em ordem */
function hxcEstLimpa(lista) {
  return [
    ...new Set(
      (Array.isArray(lista) ? lista : []).map((x) => +x).filter((x) => Number.isInteger(x) && x >= 0 && x < 8),
    ),
  ].sort((a, b) => a - b);
}
/* hxcard:puro:fim */

const hxcLer = (k, padrao) => {
  try {
    const v = JSON.parse(localStorage.getItem(k) || 'null');
    return v == null ? padrao : v;
  } catch {
    return padrao;
  }
};
const hxcGravar = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};

/** simulado ou prova ligado a esta atividade (as 16 partes chegam pelo relógio); null se não houver */
async function hxCardSimulado(corridaId) {
  if (!corridaId || !/^[0-9a-f-]{36}$/i.test(String(corridaId))) return null;
  try {
    const { data } = await sb
      .from('nx_hyrox_simulados')
      .select('partes,roxzone_s,tipo,data')
      .eq('corrida_id', corridaId)
      .limit(1);
    const s = data && data[0];
    return s && hxcResumo(s.partes, s.roxzone_s) ? s : null;
  } catch {
    return null;
  }
}
function hxCardModo(c) {
  return hxcAuto(hxcLer('nx-card-como-' + c.id, null), c.titulo, !!c._hx);
}
function hxCardModelos(c) {
  return HXC_MODELOS.filter(([k]) => k !== 'hx_partes' || !!c._hx);
}
/** o que dá para ligar e desligar no card de Hyrox */
function hxCardDisp(k, V) {
  return ['data', 'logo', 'slogan'].includes(k) || (['tempo', 'fc', 'kcal', 'dist'].includes(k) && !!V[k]);
}
/** prepara as opções do card de Hyrox (não mexe nas preferências dos outros cards) */
function hxCardPreparar(c, o, V) {
  const st = hxcLer('nx-card-hx', {}) || {};
  o.stats = {
    ...o.stats,
    dist: !!V.dist,
    pace: false,
    oficial: false,
    elev: false,
    cad: false,
    passos: false,
    pot: false,
    rota: false,
    tempo: true,
    fc: !!V.fc,
    kcal: false,
    data: false,
    logo: true,
    slogan: true,
    ...(st.stats || {}),
  };
  const mods = hxCardModelos(c);
  o.layout = c._hx ? 'hx_partes' : mods.some(([k]) => k === st.layout) ? st.layout : 'hx_treino';
  if (c._hx && st.layout && st.layout !== 'hx_partes' && mods.some(([k]) => k === st.layout) && st.fixo)
    o.layout = st.layout;
  o.hxEst = hxcEstLimpa(hxcLer('nx-card-hx-est-' + c.id, c._hx ? [0, 1, 2, 3, 4, 5, 6, 7] : []));
}
function hxCardSalvar(c, o) {
  // o que este treino não tem (distância, FC) fica como estava guardado, para não desligar nos outros treinos
  const ant = (hxcLer('nx-card-hx', {}) || {}).stats || {},
    s = { ...ant };
  ['tempo', 'kcal', 'data', 'logo', 'slogan'].forEach((k) => (s[k] = !!o.stats[k]));
  if (+c.distancia_m > 0) s.dist = !!o.stats.dist;
  if (+c.fc_media > 0) s.fc = !!o.stats.fc;
  hxcGravar('nx-card-hx', { layout: o.layout, stats: s, fixo: !!c._hx && o.layout !== 'hx_partes' });
}
/** a escolha "Compartilhar como" (aparece em todo card de treino) */
function hxCardComoHTML(c) {
  return `<div class="field"><span>Compartilhar como</span><div class="seg" id="cd-como"><button type="button" data-v="treino" class="${c._hxm ? '' : 'on'}">Treino</button><button type="button" data-v="hyrox" class="${c._hxm ? 'on' : ''}">Hyrox</button></div></div>`;
}
function hxCardEstHTML(o) {
  const m = new Set(o.hxEst || []);
  return `<div class="field" id="cd-hx-f"${o.layout === 'hx_treino' ? '' : ' hidden'}><span>Estações que você fez</span><p class="tiny dim" style="margin:2px 0 6px">Toque nas estações do treino. Só as marcadas aparecem no card.</p><div class="chips wrap" id="cd-hx-est">${HXC_EST.map((n, i) => `<button type="button" class="chip${m.has(i) ? ' on' : ''}" data-e="${i}">${n}</button>`).join('')}</div></div>`;
}
/** liga os toques do que é do Hyrox na tela do card; refaz = guardar e redesenhar */
function hxCardMontar(r, c, o, plano, refaz) {
  const como = r.querySelector('#cd-como');
  if (como)
    como.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b || b.classList.contains('on')) return;
      hxcGravar('nx-card-como-' + c.id, b.dataset.v);
      abrirCardCorrida(c, plano);
    };
  if (!c._hxm) return;
  // no Hyrox não entram os músculos nem o nome do treino
  const mf = r.querySelector('#cd-musc-f');
  if (mf) mf.hidden = true;
  const nm = r.querySelector('#cd-nome');
  if (nm && nm.closest('.field')) nm.closest('.field').hidden = true;
  const est = r.querySelector('#cd-hx-est'),
    campo = r.querySelector('#cd-hx-f');
  if (est)
    est.onclick = (e) => {
      const b = e.target.closest('[data-e]');
      if (!b) return;
      const i = +b.dataset.e,
        s = new Set(o.hxEst || []);
      s.has(i) ? s.delete(i) : s.add(i);
      o.hxEst = hxcEstLimpa([...s]);
      b.classList.toggle('on', s.has(i));
      hxcGravar('nx-card-hx-est-' + c.id, o.hxEst);
      refaz();
    };
  const gal = r.querySelector('#cd-gal');
  if (gal && campo) gal.addEventListener('click', () => setTimeout(() => (campo.hidden = o.layout !== 'hx_treino'), 0));
}

/** desenha o card de Hyrox. K = ferramentas de desenharCard (texto com a cor e a sombra do card, logo, medidas) */
function hxCardDesenhar(K) {
  const { ctx, W, H, post, o, c, V, txt, larg, tx, AC, branco, FB, FH, logoTexto, dataTxt, yTopo, cabe } = K;
  const F = post ? 0.74 : 1,
    x0 = 90,
    x1 = W - 90,
    lw = x1 - x0,
    L = o.layout;
  const R = c._hx ? hxcResumo(c._hx.partes, c._hx.roxzone_s) : null;
  // placa escura (letra branca) ou clara (letra escura): segura a leitura em cima de qualquer foto
  const placaCor = branco ? 'rgba(4,14,36,.72)' : 'rgba(255,255,255,.82)';
  const placa = (x, y, w, h, r) => {
    ctx.save();
    ret(ctx, x, y, w, h, r);
    ctx.fillStyle = placaCor;
    ctx.fill();
    ctx.restore();
  };
  // texto dentro de placa: sem sombra
  const tp = (t, x, y, font, cor, al = 'left', esp = 0) => {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = cor;
    ctx.textAlign = al;
    ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) ctx.letterSpacing = esp + 'px';
    ctx.fillText(t, x, y);
    ctx.restore();
  };
  const rot = (t, x, y, px, al = 'left') => txt(t, x, y, `800 ${Math.round(px)}px ${FB}`, tx, al, px * 0.22);
  // HYRO em cor de texto e o X no azul da marca
  const palavra = (x, y, px, al = 'left') => {
    const f = `800 ${Math.round(px)}px ${FH}`,
      w1 = larg('HYRO', f, -px * 0.02),
      w2 = larg('X', f),
      xi = al === 'center' ? x - (w1 + w2) / 2 : x;
    txt('HYRO', xi, y, f, tx, 'left', -px * 0.02);
    txt('X', xi + w1, y, f, AC, 'left');
  };
  const tempoTot = R ? hxcTempo(R.total) : V.tempo ? V.tempo.v : c.duracao_s ? hxcTempo(c.duracao_s) : '';
  const rodape = (y, al = 'left') => {
    const partes = [o.stats.slogan ? HXC_SLOGAN : '', dataTxt].filter(Boolean);
    if (!partes.length) return y;
    if (al === 'center') {
      partes.forEach((t, i) => rot(t, W / 2, y + i * 50 * F, 26 * F, 'center'));
      return y + partes.length * 50 * F;
    }
    rot(partes[0], x0, y, 26 * F);
    if (partes[1]) rot(partes[1], x1, y, 26 * F, 'right');
    return y + 50 * F;
  };

  if (L === 'hx_tempo') {
    // só o tempo: tudo no centro
    let y = yTopo(post ? H * 0.3 : H * 0.36);
    if (o.stats.logo) {
      logoTexto(W / 2, y - 230 * F, 300 * F, 'center');
    }
    palavra(W / 2, y, 120 * F, 'center');
    const pt = cabe(tempoTot, 800, 250 * F, lw, FH, -6);
    y += pt * 1.08;
    txt(tempoTot, W / 2, y, `800 ${pt}px ${FH}`, tx, 'center', -6);
    y += 70 * F;
    rot('TEMPO TOTAL', W / 2, y, 30 * F, 'center');
    rodape(y + 90 * F, 'center');
    return;
  }

  if (L === 'hx_partes' && R) {
    let y = yTopo(post ? 150 : 300);
    if (o.stats.logo) {
      logoTexto(x0, y - 44 * F, 280 * F, 'left');
      y += 100 * F;
    }
    rot(c._hx.tipo === 'prova' ? 'PROVA DE HYROX' : 'SIMULADO DE HYROX', x0, y, 32 * F);
    const pt = cabe(tempoTot, 800, 190 * F, lw, FH, -5);
    y += pt * 1.02 + 16 * F;
    txt(tempoTot, x0, y, `800 ${pt}px ${FH}`, tx, 'left', -5);
    y += 56 * F;
    rot('TEMPO TOTAL', x0, y, 28 * F);
    y += 44 * F;
    // três quadros: corrida, estações e transições
    const quadros = [['CORRIDA', R.corrida], ['ESTAÇÕES', R.estacoes], ...(R.rox > 0 ? [['ROXZONE', R.rox]] : [])];
    const gp = 18 * F,
      qw = (lw - gp * (quadros.length - 1)) / quadros.length,
      qh = 132 * F;
    const corP = branco ? '#ffffff' : '#0b1834',
      corS = branco ? '#9fd4ff' : '#0b62d6';
    quadros.forEach(([l, v], i) => {
      const qx = x0 + i * (qw + gp);
      placa(qx, y, qw, qh, 24 * F);
      tp(hxcTempo(v), qx + 26 * F, y + 66 * F, `800 ${Math.round(48 * F)}px ${FH}`, corP);
      tp(l, qx + 26 * F, y + 106 * F, `800 ${Math.round(22 * F)}px ${FB}`, corS, 'left', 4 * F);
    });
    y += qh + 24 * F;
    // a tabela: cada km com a estação que vem em seguida
    const lh = 76 * F,
      th = 70 * F + lh * 8 + 20 * F;
    placa(x0, y, lw, th, 34 * F);
    const cN = x0 + 34 * F,
      cK = x0 + 96 * F,
      cE = x0 + 250 * F,
      cT = x1 - 34 * F;
    const fc = `800 ${Math.round(21 * F)}px ${FB}`;
    tp('1 KM', cK, y + 50 * F, fc, corS, 'left', 4 * F);
    tp('ESTAÇÃO', cE, y + 50 * F, fc, corS, 'left', 4 * F);
    tp('TEMPO', cT, y + 50 * F, fc, corS, 'right', 4 * F);
    R.linhas.forEach((l, i) => {
      const yy = y + 70 * F + lh * i + lh * 0.66;
      if (i) {
        ctx.save();
        ctx.fillStyle = branco ? 'rgba(159,212,255,.18)' : 'rgba(11,24,52,.12)';
        ctx.fillRect(x0 + 28 * F, y + 70 * F + lh * i, lw - 56 * F, 2);
        ctx.restore();
      }
      tp(String(i + 1), cN, yy, `800 ${Math.round(28 * F)}px ${FH}`, branco ? '#46d6ff' : '#0b62d6');
      tp(l.km ? hxcTempo(l.km) : '-', cK, yy, `800 ${Math.round(32 * F)}px ${FB}`, branco ? '#cfe4ff' : '#33415c');
      tp(HXC_EST[i], cE, yy, `800 ${Math.round(32 * F)}px ${FB}`, corP);
      tp(l.est ? hxcTempo(l.est) : '-', cT, yy, `800 ${Math.round(32 * F)}px ${FH}`, corP, 'right');
    });
    rodape(y + th + 64 * F);
    return;
  }

  // Treino de Hyrox: o do dia a dia
  let y = yTopo(post ? 150 : 320);
  if (o.stats.logo) {
    logoTexto(x0, y - 44 * F, 280 * F, 'left');
    y += 110 * F;
  }
  rot('TREINO DE', x0, y, 32 * F);
  y += 168 * F;
  palavra(x0, y, 176 * F);
  if (o.stats.tempo && tempoTot) {
    const pt = cabe(tempoTot, 800, 210 * F, lw, FH, -5);
    y += pt * 1.02 + 40 * F;
    txt(tempoTot, x0, y, `800 ${pt}px ${FH}`, tx, 'left', -5);
    y += 56 * F;
    rot('TEMPO TOTAL', x0, y, 28 * F);
  }
  const est = hxcEstLimpa(o.hxEst);
  const nums = [
    o.stats.fc && V.fc ? [V.fc.v, 'FC MÉDIA'] : null,
    o.stats.dist && V.dist ? [`${V.dist.v} ${V.dist.u || ''}`.trim(), 'CORRIDA'] : null,
    est.length ? [String(est.length), est.length === 1 ? 'ESTAÇÃO' : 'ESTAÇÕES'] : null,
    o.stats.kcal && V.kcal ? [V.kcal.v, 'CALORIAS'] : null,
  ]
    .filter(Boolean)
    .slice(0, 3);
  if (nums.length) {
    y += 110 * F;
    let x = x0;
    nums.forEach(([v, l]) => {
      const fv = `800 ${Math.round(70 * F)}px ${FH}`,
        w = Math.max(larg(v, fv, -2), larg(l, `800 ${Math.round(24 * F)}px ${FB}`, 24 * F * 0.22));
      txt(v, x, y, fv, tx, 'left', -2);
      rot(l, x, y + 44 * F, 24 * F);
      x += w + 60 * F;
    });
    y += 44 * F;
  }
  if (est.length) {
    y += 84 * F;
    rot('ESTAÇÕES', x0, y, 26 * F);
    y += 26 * F;
    const gp = 16 * F,
      pw = (lw - gp) / 2,
      ph = 82 * F,
      corP = branco ? '#ffffff' : '#0b1834',
      borda = branco ? '#46d6ff' : '#0b62d6';
    est.forEach((e, i) => {
      const px = x0 + (i % 2) * (pw + gp),
        py = y + Math.floor(i / 2) * (ph + gp);
      placa(px, py, pw, ph, 22 * F);
      ctx.save();
      ret(ctx, px, py, pw, ph, 22 * F);
      ctx.lineWidth = 3;
      ctx.strokeStyle = borda;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px + 46 * F, py + ph / 2, 20 * F, 0, Math.PI * 2);
      ctx.fillStyle = borda;
      ctx.fill();
      ctx.restore();
      tp(
        String(e + 1),
        px + 46 * F,
        py + ph / 2 + 8 * F,
        `800 ${Math.round(22 * F)}px ${FH}`,
        branco ? '#04122b' : '#ffffff',
        'center',
      );
      tp(HXC_EST[e], px + 82 * F, py + ph / 2 + 12 * F, `800 ${Math.round(34 * F)}px ${FB}`, corP);
    });
    y += Math.ceil(est.length / 2) * (ph + gp) - gp;
  }
  rodape(y + 86 * F);
}
