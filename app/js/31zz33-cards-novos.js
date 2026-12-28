/* ---------- 14 modelos novos do card da corrida (carimbo, mostrador, bilhete, percurso pelo ritmo, sol no globo,
   planilha cumprida, meu ano, placa, constelação, telemetria, capítulo, créditos, na pista, meu pódio) ----------
   Encaixe: desenharCard (14-corrida.js) chama cnCardDesenhar quando o modelo começa com "n_". */

// em teste: por enquanto só a conta de aluno do Gabriel Vinícius vê os modelos novos. Lista vazia = todos.
const CN_TESTE = ['9a921ee2-7964-4a2b-aaa7-cb3d65fd38b8'];
const cnLigado = () => {
  try {
    if (localStorage.getItem('nx-cn') === '1') return true;
  } catch {}
  // a demonstração pública usa uma cópia da conta de teste: enquanto os modelos estão em teste, ela não mostra
  return !CN_TESTE.length || (!window.NX_DEMO && !!(S.user && CN_TESTE.includes(S.user.id)));
};
const CN_LAYOUTS = [
  ['n_globo', 'Sol no globo'],
  ['n_planilha', 'Planilha cumprida'],
  ['n_podio', 'Meu pódio'],
  ['n_mostrador', 'Mostrador'],
  ['n_percurso', 'Percurso pelo ritmo'],
  ['n_constel', 'Constelação'],
  ['n_bilhete', 'Bilhete'],
  ['n_carimbo', 'Carimbo'],
  ['n_ano', 'Meu ano'],
  ['n_capitulo', 'Capítulo'],
  ['n_creditos', 'Créditos'],
  ['n_telem', 'Telemetria'],
  ['n_pista', 'Na pista'],
  ['n_placa', 'Placa'],
];
// opções de "O que aparece" que só valem nos modelos novos
const CN_CHAVES = ['nome', 'treino', 'faixa', 'slogan'];

/* cardsnovos:puro:inicio — contas dos modelos novos (testadas em scripts/testes/cards-novos.test.js) */
const CN_RAD = Math.PI / 180;
/** ponto da Terra em que o sol está a pino no instante ms (UTC). Fórmula do almanaque (erro abaixo de 0,02°) */
function cnSol(ms) {
  const n = (ms - Date.UTC(2000, 0, 1, 12)) / 864e5;
  const L = (((280.46 + 0.9856474 * n) % 360) + 360) % 360,
    g = (((357.528 + 0.9856003 * n) % 360) + 360) % 360;
  const lam = (L + 1.915 * Math.sin(g * CN_RAD) + 0.02 * Math.sin(2 * g * CN_RAD)) * CN_RAD,
    eps = (23.439 - 4e-7 * n) * CN_RAD;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) / CN_RAD;
  const eot = ((((L - ra) % 360) + 540) % 360) - 180;
  const d = new Date(ms),
    h = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600;
  let lon = -((h - 12) * 15 + eot);
  lon = ((((lon + 180) % 360) + 360) % 360) - 180;
  return { lat: dec / CN_RAD, lon };
}
/** distância angular (graus) entre dois pontos da Terra */
function cnAng(lat1, lon1, lat2, lon2) {
  const a =
    Math.sin(lat1 * CN_RAD) * Math.sin(lat2 * CN_RAD) +
    Math.cos(lat1 * CN_RAD) * Math.cos(lat2 * CN_RAD) * Math.cos((lon1 - lon2) * CN_RAD);
  return Math.acos(Math.max(-1, Math.min(1, a))) / CN_RAD;
}
/** altura do sol (graus acima do horizonte) num lugar e instante */
function cnAltSol(lat, lon, ms) {
  const s = cnSol(ms);
  return 90 - cnAng(lat, lon, s.lat, s.lon);
}
/** nascer ou pôr do sol entre t0 e t1 (ms) no lugar: { tipo: 'nascer' | 'por', t } ou null.
    Usa a altura de -0,833° (refração e raio do sol), a convenção dos almanaques. */
function cnSolEvento(lat, lon, t0, t1) {
  if (!(t1 > t0) || !isFinite(lat) || !isFinite(lon)) return null;
  const H = -0.833,
    passo = 60000;
  let a = t0,
    fa = cnAltSol(lat, lon, a) - H;
  for (let t = t0 + passo; ; t += passo) {
    const b = Math.min(t, t1),
      fb = cnAltSol(lat, lon, b) - H;
    if (fa < 0 !== fb < 0) {
      let x = a,
        y = b;
      const sobe = fa < 0;
      for (let i = 0; i < 24; i++) {
        const m = (x + y) / 2;
        if (cnAltSol(lat, lon, m) - H < 0 === sobe) x = m;
        else y = m;
      }
      return { tipo: sobe ? 'nascer' : 'por', t: Math.round((x + y) / 2) };
    }
    if (b >= t1) return null;
    a = b;
    fa = fb;
  }
}
/** em que quilômetro o atleta estava depois de seg segundos de corrida (1 = primeiro quilômetro) */
function cnKmNoTempo(c, seg) {
  const km = (c.distancia_m || 0) / 1000;
  if (!km || !c.duracao_s || seg < 0) return null;
  const max = Math.max(1, Math.ceil(km - 0.001));
  const ps = (c.parciais || []).filter((p) => p && p.seg > 0);
  let ac = 0;
  for (let i = 0; i < ps.length; i++) {
    ac += ps[i].seg;
    if (seg <= ac) return Math.min(max, i + 1);
  }
  return Math.min(max, Math.floor((seg / c.duracao_s) * km) + 1);
}
/** o ano do atleta até esta corrida: total de km, km por mês e a ordem desta corrida no ano.
    corridas = lista com { id, data, distancia_m } já filtrada (só corrida); ano e mes(d) vêm de quem chama */
function cnAno(corridas, c, anoDe, mesDe) {
  const ano = anoDe(c.data),
    lim = Date.parse(c.data);
  const meses = Array(12).fill(0);
  let total = 0,
    n = 0;
  const vistas = new Set();
  [...corridas, c].forEach((h) => {
    if (!h || !h.distancia_m || vistas.has(h.id) || anoDe(h.data) !== ano || Date.parse(h.data) > lim) return;
    vistas.add(h.id);
    meses[mesDe(h.data)] += h.distancia_m / 1000;
    total += h.distancia_m / 1000;
    n++;
  });
  return { ano, total, meses, n, mes: mesDe(c.data) };
}
/** pódio pessoal: tempos = [{ t, data }] das corridas anteriores na distância; t = tempo desta corrida.
    Devolve os 3 melhores (com esta marcada) quando ela entra entre eles e já existem 2 anteriores; senão null */
function cnPodio(tempos, t, data) {
  const ant = (tempos || []).filter((x) => x && x.t > 0);
  if (!(t > 0) || ant.length < 2) return null;
  const lista = [...ant.map((x) => ({ t: x.t, data: x.data, hoje: false })), { t, data, hoje: true }].sort(
    (a, b) => a.t - b.t || (a.hoje ? 1 : -1),
  );
  const pos = lista.findIndex((x) => x.hoje) + 1;
  return pos <= 3 ? { pos, lista: lista.slice(0, 3) } : null;
}
/** voltas de pista de 400 m que a distância daria */
const cnVoltas = (m) => (m >= 400 ? Math.round(m / 400) : 0);
/** para cada ponto do percurso, o índice do quilômetro em que ele está (0 = primeiro km) */
function cnKmDosPontos(rota, nKm) {
  const d = [0];
  for (let i = 1; i < rota.length; i++) {
    const a = rota[i - 1],
      b = rota[i],
      k = Math.cos(((a[0] + b[0]) / 2) * CN_RAD);
    d.push(d[i - 1] + Math.hypot((b[1] - a[1]) * k, b[0] - a[0]));
  }
  const tot = d[d.length - 1] || 1;
  return d.map((x) => Math.min(nKm - 1, Math.floor((x / tot) * nKm)));
}
/* cardsnovos:puro:fim */

/** dados de outras corridas para Meu ano, Capítulo e Meu pódio (chamado dentro de cardContexto) */
function cnContexto(c, hist, corre) {
  const X = {};
  try {
    if (!corre(c)) return X;
    const dt = new Date(c.data);
    X.ano = cnAno(
      hist.filter(corre),
      c,
      (d) => new Date(d).getFullYear(),
      (d) => new Date(d).getMonth(),
    );
    const m = melhoresDaCorrida(c);
    const antes = hist.filter((h) => h.id !== c.id && corre(h) && new Date(h.data) < dt);
    for (let i = DIST_REC.length - 1; i >= 0 && !X.podio; i--) {
      const [d, nome] = DIST_REC[i];
      if (m[d] == null) continue;
      const tempos = antes.map((h) => ({ t: melhoresDaCorrida(h)[d], data: h.data })).filter((x) => x.t > 0);
      const p = cnPodio(tempos, m[d], c.data);
      if (p) X.podio = { ...p, d, nome };
    }
  } catch {}
  return X;
}
/** leitura do treino da planilha (só para a corrida do próprio atleta, que é quem tem as faixas no perfil) */
function cnPreparar(c, plano) {
  c._cn = {};
  try {
    if (!cnLigado() || !plano || !S.user || c.aluno_id !== S.user.id) return;
    const perfil = typeof perfilCorrida === 'function' ? perfilCorrida(S.me) : null;
    if (!perfil || !perfil.paces) return;
    const L = rcLeituraTreino({ ...c, voltas: c.voltas || (c.analise && c.analise.voltas) || null }, plano, {
      paces: perfil.paces,
      etapas: typeof etapasDasSeries === 'function' ? etapasDasSeries : null,
    });
    if (L && L.otimo === true && L.faixa) c._cn.leit = { ...L, titulo: plano.titulo || '' };
  } catch {}
}
const cnPonto = (c) => {
  const r = c.rota;
  if (!r || r.length < 2) return null;
  const p = r[Math.floor(r.length / 2)];
  return p && isFinite(p[0]) && isFinite(p[1]) ? { lat: +p[0], lon: +p[1] } : null;
};
/** modelos novos que esta corrida pode usar */
function cnModelos(c, V) {
  if (!cnLigado() || c._bike || c._ativ || c._forca || c._hxm || !V.dist || !c.duracao_s) return [];
  const X = c._x || {},
    ps = parcKm(c).length >= 3,
    rota = c.rota && c.rota.length > 1 && c.tipo !== 'esteira',
    km = c.distancia_m / 1000;
  const pode = {
    n_globo: rota && !!cnPonto(c),
    n_planilha: !!(c._cn && c._cn.leit),
    n_podio: !!X.podio,
    n_mostrador: ps,
    n_percurso: rota && ps,
    n_constel: rota && ps,
    n_bilhete: true,
    n_carimbo: true,
    n_ano: !!(X.ano && X.ano.n >= 2),
    n_capitulo: !!X.ano,
    n_creditos: true,
    n_telem: true,
    n_pista: km >= 0.4,
    n_placa: km >= 1,
  };
  return CN_LAYOUTS.filter(([k]) => pode[k]);
}
const cnDisp = (k, c) =>
  k === 'slogan'
    ? true
    : k === 'nome'
      ? !!(S.me && S.me.nome && S.user && c.aluno_id === S.user.id)
      : !!(c._cn && c._cn.leit);

// continentes: os contornos (app/dados/terra.json) são pintados uma vez numa folha plana de 1440 × 720
// (4 pontos por grau) e consultados ponto a ponto na hora de desenhar o globo
let cnTerraP = null,
  cnGloboMemo = null;
const cnTerra = () =>
  (cnTerraP =
    cnTerraP ||
    fetch('/app/dados/terra.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((aneis) => {
        const Wm = 1440,
          Hm = 720,
          cv = document.createElement('canvas');
        cv.width = Wm;
        cv.height = Hm;
        const g = cv.getContext('2d', { willReadFrequently: true });
        g.fillStyle = '#fff';
        aneis.forEach((an) => {
          g.beginPath();
          for (let i = 0; i < an.length; i += 2) {
            const x = (an[i] + 180) * 4,
              y = (90 - an[i + 1]) * 4;
            i ? g.lineTo(x, y) : g.moveTo(x, y);
          }
          g.closePath();
          g.fill();
        });
        const d = g.getImageData(0, 0, Wm, Hm).data;
        return {
          vazio: !aneis.length,
          tem: (lon, lat) => {
            const x = Math.floor(((((lon + 180) % 360) + 360) % 360) * 4) % Wm,
              y = Math.max(0, Math.min(Hm - 1, Math.floor((90 - lat) * 4)));
            return d[(y * Wm + x) * 4 + 3] > 127;
          },
        };
      })
      .catch(() => {
        cnTerraP = null;
        return { vazio: true, tem: () => false };
      }));

/** desenha um dos modelos novos. K = ferramentas de desenharCard */
async function cnCardDesenhar(K) {
  const { ctx, W, H, post, o, c, V, txt, larg, tx, sub, AC, branco, FB, FH, FM, logo } = K;
  const L = o.layout,
    X = c._x || {},
    st = o.stats || {};
  // tudo é desenhado numa folha de 360 × 640 (a do esboço), ampliada para o tamanho do card
  const k = post ? (o.local ? 2.5 : 2.7) : 3;
  ctx.save();
  // no post (mais baixo), o meio do desenho (e não o da folha) fica no meio do card, para a marca caber embaixo
  ctx.translate(W / 2 - 180 * k, H / 2 - (post ? 354 : 320) * k + (post && o.local ? 55 : 0));
  ctx.scale(k, k);
  const al = (op) => (branco ? `rgba(255,255,255,${op})` : `rgba(11,24,52,${op})`),
    placa = branco ? 'rgba(6,16,33,.42)' : 'rgba(255,255,255,.62)';
  const fh = (px, peso = 800) => `${peso} ${px}px ${FH}`,
    fb = (px, peso = 800) => `${peso} ${px}px ${FB}`,
    fm = (px, peso = 700) => `${peso} ${px}px ${FM}`;
  const cabeF = (t, f, px, max, esp = 0) => {
    let p = px;
    while (p > 8 && larg(t, f(p), esp) > max) p -= 0.5;
    return p;
  };
  const dt = new Date(c.data),
    fim = new Date(dt.getTime() + c.duracao_s * 1000);
  const hm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const DIAS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
  const diaMes = `${dt.getDate()} ${MES_CURTO[dt.getMonth()]}`;
  const cidade = o.local ? locPartes(o.local).cidade : '';
  const dist = V.dist.v,
    tempo = V.tempo ? V.tempo.v : '',
    pace = V.pace ? V.pace.v : '';
  // linha de resumo com o que o atleta deixou ligado em "O que aparece"
  const resumo = (semDist) =>
    [
      !semDist && st.dist !== false ? `${dist} km` : '',
      st.tempo !== false ? tempo : '',
      st.pace !== false && pace ? `${pace}/km` : '',
    ]
      .filter(Boolean)
      .join(' · ');
  const marca = (y = 548) => logo(180, y, 86);
  const ps = parcKm(c),
    vs = ps.map((p) => p.v),
    vmin = vs.length ? Math.min(...vs) : 0,
    vmax = vs.length ? Math.max(...vs) : 0,
    forca = (v) => (vmax > vmin ? (vmax - v) / (vmax - vmin) : 0.5),
    iMelhor = vs.indexOf(vmin);
  const paceTxt = (s) => fmtPace(s).replace('/km', '');
  const linha = (x1, y1, x2, y2, cor, lw, cap = 'round') => {
    ctx.save();
    ctx.strokeStyle = cor;
    ctx.lineWidth = lw;
    ctx.lineCap = cap;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  };
  const bola = (x, y, r, cor, borda, lw = 0) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (cor) {
      ctx.fillStyle = cor;
      ctx.fill();
    }
    if (borda) {
      ctx.strokeStyle = borda;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
    ctx.restore();
  };
  const caixa = (x, y, w, h, r, cor, borda, lw = 0) => {
    ctx.save();
    ret(ctx, x, y, w, h, r);
    if (cor) {
      ctx.fillStyle = cor;
      ctx.fill();
    }
    if (borda) {
      ctx.strokeStyle = borda;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
    ctx.restore();
  };
  // percurso encaixado numa caixa: devolve os pontos na folha
  const rotaPts = (x, y, w, h) => {
    const r = c.rota,
      lats = r.map((p) => p[0]),
      lons = r.map((p) => p[1]);
    const la0 = Math.min(...lats),
      la1 = Math.max(...lats),
      lo0 = Math.min(...lons),
      lo1 = Math.max(...lons);
    const kk = Math.cos((((la0 + la1) / 2) * Math.PI) / 180),
      rw = Math.max((lo1 - lo0) * kk, 1e-6),
      rh = Math.max(la1 - la0, 1e-6),
      s = Math.min(w / rw, h / rh),
      ox = x + (w - rw * s) / 2,
      oy = y + (h - rh * s) / 2;
    return r.map((p) => [ox + (p[1] - lo0) * kk * s, oy + rh * s - (p[0] - la0) * s]);
  };

  if (L === 'n_carimbo') {
    ctx.save();
    ctx.translate(180, 300);
    ctx.rotate((-9 * Math.PI) / 180);
    ctx.translate(-180, -300);
    bola(180, 300, 120, null, tx, 3.5);
    bola(180, 300, 82, null, tx, 1.5);
    // texto em volta do círculo
    const volta = ['NEXOS PERFORMANCE E SAÚDE', cidade.toUpperCase(), `${diaMes} ${dt.getFullYear()}`.toUpperCase()]
      .filter(Boolean)
      .map((s) => s + '  ·  ')
      .join('');
    const f = fb(12.5),
      ws = [...volta].map((ch) => larg(ch, f)),
      soma = ws.reduce((a, b) => a + b, 0),
      R = 96,
      esp = Math.max(0, (2 * Math.PI * R - soma) / volta.length);
    let ang = -Math.PI / 2 - (ws[0] + esp) / 2 / R;
    [...volta].forEach((ch, i) => {
      ang += (ws[i] + esp) / 2 / R;
      ctx.save();
      ctx.translate(180, 300);
      ctx.rotate(ang + Math.PI / 2);
      txt(ch, 0, -R + 4.5, f, tx, 'center');
      ctx.restore();
      ang += (ws[i] + esp) / 2 / R;
    });
    txt(dist, 180, 304, fh(cabeF(dist, fh, 40, 140)), tx, 'center');
    txt('KM', 182, 326, fb(13), AC, 'center', 4);
    const r2 = resumo(true);
    if (r2)
      txt(
        r2,
        180,
        350,
        fb(
          cabeF(r2, (p) => fb(p, 700), 11.5, 120),
          700,
        ),
        tx,
        'center',
      );
    ctx.save();
    ctx.strokeStyle = al(0.9);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    [262, 282, 302, 322, 342].forEach((y, i) => {
      const x0 = 298 + [0, 3, 4, 3, 0][i];
      ctx.beginPath();
      ctx.moveTo(x0, y);
      for (let j = 0; j < 3; j++) ctx.quadraticCurveTo(x0 + 10 + j * 20, y + (j % 2 ? 8 : -8), x0 + 20 + j * 20, y);
      ctx.stroke();
    });
    ctx.restore();
    ctx.restore();
    marca();
  } else if (L === 'n_mostrador') {
    const n = vs.length,
      seg = (Math.PI * 2) / n,
      vao = Math.min(0.06, seg * 0.2);
    ctx.save();
    ctx.lineWidth = 14;
    vs.forEach((v, i) => {
      ctx.beginPath();
      ctx.strokeStyle = i === iMelhor ? AC : al(0.35 + 0.65 * forca(v));
      ctx.arc(180, 285, 112, -Math.PI / 2 + i * seg + vao / 2, -Math.PI / 2 + (i + 1) * seg - vao / 2);
      ctx.stroke();
    });
    ctx.restore();
    txt(dist, 180, 292, fh(cabeF(dist, fh, 46, 180)), tx, 'center');
    txt('KM', 182, 318, fb(13), al(0.8), 'center', 4);
    const cols = [
      st.tempo !== false && tempo ? ['TEMPO', tempo, tx] : null,
      st.pace !== false && pace ? ['RITMO', pace, tx] : null,
      [`KM ${ps[iMelhor].rot}`, paceTxt(vmin), AC],
    ].filter(Boolean);
    cols.forEach(([r, v, cor], i) => {
      const x = 180 + (i - (cols.length - 1) / 2) * 100;
      txt(r, x + 1, 452, fb(10), cor === AC ? AC : al(0.7), 'center', 2);
      txt(
        v,
        x,
        476,
        fh(
          cabeF(v, (p) => fh(p, 700), 19, 92),
          700,
        ),
        cor,
        'center',
      );
    });
    marca();
  } else if (L === 'n_bilhete') {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(44, 196);
    ctx.lineTo(316, 196);
    ctx.arcTo(330, 196, 330, 210, 14);
    ctx.lineTo(330, 328);
    ctx.arc(330, 340, 12, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(330, 430);
    ctx.arcTo(330, 444, 316, 444, 14);
    ctx.lineTo(44, 444);
    ctx.arcTo(30, 444, 30, 430, 14);
    ctx.lineTo(30, 352);
    ctx.arc(30, 340, 12, Math.PI / 2, -Math.PI / 2, true);
    ctx.lineTo(30, 210);
    ctx.arcTo(30, 196, 44, 196, 14);
    ctx.closePath();
    ctx.fillStyle = placa;
    ctx.fill();
    ctx.strokeStyle = tx;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = al(0.6);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(46, 340);
    ctx.lineTo(314, 340);
    ctx.stroke();
    ctx.restore();
    const topo = [cidade, `${DIAS[dt.getDay()]} ${diaMes}`].filter(Boolean).join(' · ').toUpperCase();
    txt(topo, 52, 226, fb(10), al(0.75), 'left', 2.5);
    txt(hm(dt), 52, 270, fh(26), tx, 'left');
    txt(hm(fim), 308, 270, fh(26), tx, 'right');
    ctx.save();
    ctx.strokeStyle = AC;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(166, 260);
    ctx.lineTo(194, 260);
    ctx.moveTo(186, 253);
    ctx.lineTo(194, 260);
    ctx.lineTo(186, 267);
    ctx.stroke();
    ctx.restore();
    const campos = [
      ['DISTÂNCIA', `${dist} km`],
      st.tempo !== false && tempo ? ['TEMPO', tempo] : null,
      st.pace !== false && pace ? ['RITMO', pace] : null,
    ].filter(Boolean);
    campos.forEach(([r, v], i) => {
      const fimL = i === campos.length - 1 && campos.length > 1,
        x = fimL ? 308 : i ? 180 : 52,
        a = fimL ? 'right' : 'left';
      txt(r, x, 298, fb(9.5), al(0.7), a, 2);
      txt(
        v,
        x,
        320,
        fh(
          cabeF(v, (p) => fh(p, 700), 17, 110),
          700,
        ),
        tx,
        a,
      );
    });
    if (vs.length >= 2) {
      txt('QUILÔMETRO A QUILÔMETRO', 52, 366, fb(9.5), al(0.7), 'left', 2);
      const n = vs.length,
        passo = 256 / n,
        bw = Math.min(22, passo * 0.7);
      vs.forEach((v, i) => {
        const h = 8 + forca(v) * 28;
        caixa(52 + i * passo, 424 - h, bw, h, Math.min(2, bw / 3), i === iMelhor ? AC : al(0.85));
      });
    } else if (st.data !== false)
      txt(`${diaMes} de ${dt.getFullYear()}`.toUpperCase(), 52, 396, fb(10), al(0.7), 'left', 2);
    marca();
  } else if (L === 'n_percurso' || L === 'n_constel') {
    const pts = rotaPts(46, 196, 268, 214),
      n = vs.length,
      idx = cnKmDosPontos(c.rota, n);
    if (L === 'n_percurso') {
      const mist = (t) =>
        branco
          ? `rgb(${Math.round(255 - 185 * t)},${Math.round(255 - 41 * t)},255)`
          : `rgb(${Math.round(11 + 0 * t)},${Math.round(24 + 74 * t)},${Math.round(52 + 162 * t)})`;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let q = 0; q < n; q++) {
        const t = forca(vs[q]);
        ctx.beginPath();
        let prim = true;
        pts.forEach((p, i) => {
          if (idx[i] !== q && !(i > 0 && idx[i - 1] === q)) return;
          prim ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]);
          prim = false;
        });
        ctx.strokeStyle = mist(t);
        ctx.lineWidth = 6 + 7 * t;
        ctx.stroke();
      }
      ctx.restore();
      bola(pts[0][0], pts[0][1], 7, placa, tx, 3);
      bola(pts[pts.length - 1][0], pts[pts.length - 1][1], 7, AC, tx, 3);
      const fd = fh(cabeF(dist, fh, 34, 150));
      txt(dist, 40, 478, fd, tx, 'left');
      txt('km', 40 + larg(dist, fd) + 6, 478, fh(14), tx, 'left');
      const r2 = resumo(true);
      if (r2) txt(r2, 320, 462, fb(12, 700), tx, 'right');
      linha(214, 476, 236, 476, branco ? '#fff' : '#0b1834', 5);
      linha(248, 476, 272, 476, AC, 9);
      txt('FORTE', 321, 480, fb(10), AC, 'right', 1.5);
    } else {
      // céu: estrelas pequenas em posições fixas para a mesma corrida
      let s = 0;
      String(c.id || c.data)
        .split('')
        .forEach((ch) => (s = (s * 31 + ch.charCodeAt(0)) >>> 0));
      const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 4294967296);
      for (let i = 0; i < 46; i++)
        bola(20 + rnd() * 320, 150 + rnd() * 300, 0.7 + rnd() * 0.5, al(0.35 + rnd() * 0.35));
      // uma estrela no fim de cada quilômetro
      const est = [];
      for (let q = 0; q < n; q++) {
        let u = -1;
        idx.forEach((v, i) => {
          if (v === q) u = i;
        });
        if (u >= 0) est.push([pts[u][0], pts[u][1], q]);
      }
      ctx.save();
      ctx.strokeStyle = al(0.45);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      est.forEach((e) => ctx.lineTo(e[0], e[1]));
      ctx.stroke();
      ctx.restore();
      bola(pts[0][0], pts[0][1], 3, null, tx, 1.4);
      const numera = n <= 21;
      est.forEach(([x, y, q]) => {
        const t = forca(vs[q]),
          R = (n > 21 ? 2 : 3) + (n > 21 ? 2.5 : 4) * t;
        if (q === iMelhor) {
          ctx.save();
          ctx.fillStyle = AC;
          ctx.beginPath();
          [
            [0, -17],
            [3.4, -3.4],
            [17, 0],
            [3.4, 3.4],
            [0, 17],
            [-3.4, 3.4],
            [-17, 0],
            [-3.4, -3.4],
          ].forEach(([a, b], i) => (i ? ctx.lineTo(x + a, y + b) : ctx.moveTo(x + a, y + b)));
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          bola(x, y, 4, '#fff');
        } else {
          bola(x, y, R + 3, al(0.16));
          bola(x, y, R, tx);
        }
        if (numera) txt(ps[q].rot, x + (x > 180 ? 14 : -14), y + (y < 300 ? -10 : 18), fb(9), al(0.8), 'center');
      });
      txt(`${dist} km`, 180, 462, fh(cabeF(`${dist} km`, fh, 24, 280)), tx, 'center');
      const r2 = [resumo(true), cidade].filter(Boolean).join(' · ');
      if (r2) txt(r2, 180, 486, fb(12.5, 700), al(0.9), 'center');
    }
    marca();
  } else if (L === 'n_globo') {
    const P = cnPonto(c),
      ev = cnSolEvento(P.lat, P.lon, dt.getTime(), fim.getTime()),
      inst = ev ? ev.t : (dt.getTime() + fim.getTime()) / 2,
      sol = cnSol(inst),
      anti = { lat: -sol.lat, lon: ((sol.lon + 360) % 360) - 180 };
    const terra = await cnTerra();
    const cx = 180,
      cy = 296,
      R = 120;
    // o globo vira para mostrar o lugar da corrida, um pouco deslocado para o lado em que o sol está
    const lon0 = P.lon + (ev ? (ev.tipo === 'nascer' ? 13 : -13) : 0),
      lat0 = Math.max(-55, Math.min(55, P.lat)) * CN_RAD;
    const pr = (lon, lat) => {
      const f = lat * CN_RAD,
        l = (lon - lon0) * CN_RAD,
        x = Math.cos(f) * Math.sin(l),
        y = Math.cos(lat0) * Math.sin(f) - Math.sin(lat0) * Math.cos(f) * Math.cos(l),
        z = Math.sin(lat0) * Math.sin(f) + Math.cos(lat0) * Math.cos(f) * Math.cos(l);
      return [x, y, z];
    };
    const tela = (p) => [cx + R * p[0], cy - R * p[1]];
    const tracar = (pts, cor, lw) => {
      ctx.save();
      ctx.strokeStyle = cor;
      ctx.lineWidth = lw;
      ctx.beginPath();
      let on = false;
      pts.forEach(([lo, la]) => {
        const p = pr(lo, la);
        if (p[2] < 0) return (on = false);
        const t = tela(p);
        on ? ctx.lineTo(t[0], t[1]) : ctx.moveTo(t[0], t[1]);
        on = true;
      });
      ctx.stroke();
      ctx.restore();
    };
    // círculo em volta de um centro (raio em graus): a linha entre o dia e a noite
    const circulo = (cen, raio, n = 180) => {
      const f1 = cen.lat * CN_RAD,
        l1 = cen.lon * CN_RAD,
        dl = raio * CN_RAD,
        out = [];
      for (let i = 0; i <= n; i++) {
        const b = (i / n) * Math.PI * 2;
        const f2 = Math.asin(Math.sin(f1) * Math.cos(dl) + Math.cos(f1) * Math.sin(dl) * Math.cos(b)),
          l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(dl) * Math.cos(f1), Math.cos(dl) - Math.sin(f1) * Math.sin(f2));
        out.push([l2 / CN_RAD, f2 / CN_RAD]);
      }
      return out;
    };
    const z0 = Math.round(P.lon / 15),
      mer = (lo) => Array.from({ length: 37 }, (_, i) => [lo, -90 + i * 5]);
    // o disco é pintado ponto a ponto: mar, continentes, o fuso do lugar em azul e a noite, que escurece aos poucos
    // conforme o sol desce abaixo do horizonte (a mesma conta do nascer do sol)
    const chave = [lon0.toFixed(2), lat0.toFixed(3), Math.round(inst / 1000), z0, terra.vazio ? 0 : 1].join('|');
    if (!cnGloboMemo || cnGloboMemo.chave !== chave) {
      const N = 480,
        cvG = document.createElement('canvas');
      cvG.width = cvG.height = N;
      const g = cvG.getContext('2d'),
        im = g.createImageData(N, N),
        D = im.data;
      const sv = pr(sol.lon, sol.lat),
        c0 = Math.cos(lat0),
        s0 = Math.sin(lat0);
      for (let j = 0; j < N; j++) {
        const y = 1 - ((j + 0.5) / N) * 2;
        for (let i = 0; i < N; i++) {
          const x = ((i + 0.5) / N) * 2 - 1,
            r2 = x * x + y * y;
          if (r2 > 1) continue;
          const z = Math.sqrt(1 - r2);
          const lat = Math.asin(Math.max(-1, Math.min(1, y * c0 + z * s0))) / CN_RAD,
            lon = lon0 + Math.atan2(x, z * c0 - y * s0) / CN_RAD;
          // mar
          let r = 10,
            gg = 26,
            bb = 56,
            a = 0.6;
          const sobre = (r1, g1, b1, a1) => {
            const na = a1 + a * (1 - a1);
            r = (r1 * a1 + r * a * (1 - a1)) / na;
            gg = (g1 * a1 + gg * a * (1 - a1)) / na;
            bb = (b1 * a1 + bb * a * (1 - a1)) / na;
            a = na;
          };
          if (terra.tem(lon, lat)) sobre(255, 255, 255, 0.62);
          if (Math.abs(((((lon - z0 * 15) % 360) + 540) % 360) - 180) < 7.5) sobre(70, 214, 255, 0.24);
          const alt = Math.asin(Math.max(-1, Math.min(1, x * sv[0] + y * sv[1] + z * sv[2]))) / CN_RAD;
          if (alt < -0.833) sobre(3, 8, 20, 0.36 + 0.5 * Math.min(1, (-0.833 - alt) / 17));
          const k4 = (j * N + i) * 4;
          D[k4] = r;
          D[k4 + 1] = gg;
          D[k4 + 2] = bb;
          D[k4 + 3] = a * 255;
        }
      }
      g.putImageData(im, 0, 0);
      cnGloboMemo = { chave, cv: cvG };
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(cnGloboMemo.cv, cx - R - 0.4, cy - R - 0.4, 2 * R + 0.8, 2 * R + 0.8);
    // limites dos 24 fusos e a linha do equador
    for (let lo = -172.5; lo < 180; lo += 15) tracar(mer(lo), 'rgba(255,255,255,.28)', 0.8);
    tracar(
      Array.from({ length: 73 }, (_, i) => [-180 + i * 5, 0]),
      'rgba(255,255,255,.28)',
      0.8,
    );
    tracar(circulo(anti, 90.833), ev ? '#ffd9a8' : 'rgba(255,217,168,.7)', ev ? 1.6 : 1.1);
    ctx.restore();
    bola(cx, cy, R, null, tx, 1.6);
    // a hora de cada fuso naquele instante
    const hUTC = new Date(inst).getUTCHours() + new Date(inst).getUTCMinutes() / 60;
    const latRot = lat0 / CN_RAD - 40 < -75 ? lat0 / CN_RAD + 40 : lat0 / CN_RAD - 40;
    for (let z = z0 - 4; z <= z0 + 4; z++) {
      const p = pr(z * 15, latRot);
      if (p[2] < 0.42) continue;
      const t = tela(p),
        h = Math.floor((((hUTC + z) % 24) + 24) % 24);
      ctx.save();
      ctx.font = fb(7.5);
      ctx.textAlign = 'center';
      ctx.fillStyle = z === z0 ? '#46d6ff' : 'rgba(255,255,255,.82)';
      ctx.fillText(`${h}h`, t[0], t[1] + 3);
      ctx.restore();
    }
    const q = tela(pr(P.lon, P.lat));
    bola(q[0], q[1], 11, null, 'rgba(70,214,255,.6)', 1.2);
    bola(q[0], q[1], 4.5, '#46d6ff', '#fff', 1.8);
    const topo = [cidade, `${DIAS[dt.getDay()]} ${diaMes}`].filter(Boolean).join(' · ').toUpperCase();
    txt(topo, 180, 138, fb(10.5), al(0.85), 'center', 3);
    if (ev) {
      const lado = q[0] > 180 ? 1 : -1;
      linha(q[0] + lado * 9, q[1] - 9, q[0] + lado * 38, q[1] - 58, '#fff', 1, 'butt');
      ctx.save();
      ctx.font = fb(10);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.fillText(`você, às ${hm(new Date(ev.t))}`, q[0] + lado * 40, q[1] - 64);
      ctx.restore();
      // de que lado do desenho está a noite
      const noiteEsq = ev.tipo === 'nascer';
      txt('NOITE', noiteEsq ? 72 : 288, 436, fb(9), al(0.8), noiteEsq ? 'left' : 'right', 2);
      txt('DIA', noiteEsq ? 288 : 72, 436, fb(9), branco ? '#ffd9a8' : AC, noiteEsq ? 'right' : 'left', 2);
      const km = cnKmNoTempo(c, (ev.t - dt.getTime()) / 1000);
      const frase = `O sol ${ev.tipo === 'nascer' ? 'nasceu' : 'se pôs'} no seu km ${km}`;
      txt(frase, 180, 468, fh(cabeF(frase, fh, 16.5, 300)), tx, 'center');
    } else {
      const frase = cnAltSol(P.lat, P.lon, inst) > -0.833 ? 'Corrida com o sol no céu' : 'Corrida no lado da noite';
      txt(frase, 180, 468, fh(cabeF(frase, fh, 16.5, 300)), tx, 'center');
    }
    const r2 = [`${hm(dt)} → ${hm(fim)}`, resumo()].filter(Boolean).join(' · ');
    txt(
      r2,
      180,
      492,
      fb(
        cabeF(r2, (p) => fb(p, 700), 12.5, 300),
        700,
      ),
      al(0.9),
      'center',
    );
    marca(552);
  } else if (L === 'n_planilha') {
    const T = c._cn.leit,
      a = Math.min(T.faixa[0], T.faixa[1]),
      b = Math.max(T.faixa[0], T.faixa[1]);
    const rot = 'TREINO DA PLANILHA',
      wr = larg(rot, fb(10), 2.2) + 26;
    caixa(40, 214, wr, 28, 14, branco ? 'rgba(70,214,255,.2)' : 'rgba(11,98,214,.12)', AC, 1.2);
    txt(rot, 40 + wr / 2 + 1, 232.5, fb(10), AC, 'center', 2.2);
    txt('Feito.', 40, 300, fh(46), tx, 'left');
    let y = 332;
    if (st.treino !== false && T.titulo) {
      txt(K.corta(T.titulo, fb(15, 700), 280), 40, y, fb(15, 700), tx, 'left');
      y += 8;
    } else y -= 14;
    if (st.faixa !== false) {
      const meu = T.modo === 'tiros' && T.med ? T.med : c.duracao_s / (c.distancia_m / 1000);
      // a barra mostra a faixa pedida no meio, com folga igual dos dois lados
      const folga = Math.max(10, (b - a) * 0.5),
        e0 = a - folga,
        e1 = b + folga,
        xDe = (v) => 40 + 280 * Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
      caixa(40, y + 32, 280, 8, 4, al(0.28));
      caixa(xDe(a), y + 32, xDe(b) - xDe(a), 8, 4, AC);
      bola(xDe(meu), y + 36, 9, '#fff', 'rgba(6,16,33,.5)', 2);
      txt(paceTxt(a), xDe(a), y + 60, fb(10), al(0.75), 'center');
      txt(paceTxt(b), xDe(b), y + 60, fb(10), al(0.75), 'center');
      txt(`${paceTxt(meu)}/km`, Math.max(64, Math.min(296, xDe(meu))), y + 20, fb(10), tx, 'center');
      y += 106;
    } else y += 30;
    const r1 = [st.dist !== false ? `${dist} km` : '', st.tempo !== false ? tempo : ''].filter(Boolean).join(' · ');
    if (r1) txt(r1, 40, y, fb(13, 700), tx, 'left');
    const un = T.modo === 'tiros' ? 'tiros' : 'quilômetros';
    const como =
      T.total > 1 && T.dentro != null
        ? `${T.dentro} de ${T.total} ${un} dentro da faixa do treino`
        : 'Dentro da faixa do treino';
    txt(como, 40, y + 20, fb(12, 600), al(0.8), 'left');
    marca();
  } else if (L === 'n_ano') {
    const A = X.ano,
      tot = Math.round(A.total).toLocaleString('pt-BR');
    txt(`MEU ${A.ano} ATÉ AQUI`, 40, 218, fb(11), al(0.8), 'left', 3);
    txt(tot, 38, 280, fh(cabeF(tot, fh, 54, 284)), tx, 'left');
    txt('QUILÔMETROS', 40, 306, fb(13), tx, 'left', 3);
    const mx = Math.max(...A.meses, 1);
    A.meses.forEach((m, i) => {
      if (i > A.mes) return;
      const h = Math.max(m > 0 ? 3 : 0, (m / mx) * 96);
      if (h) caixa(42 + i * 23.6, 430 - h, 15, h, 3, i === A.mes ? AC : al(0.5));
    });
    'JFMAMJJASOND'
      .split('')
      .forEach((l, i) => txt(l, 49.5 + i * 23.6, 446, fb(8.5), al(i > A.mes ? 0.35 : 0.7), 'center'));
    txt(`+ ${dist} km hoje`, 40, 486, fh(15, 700), AC, 'left');
    const r2 = resumo(true);
    if (r2) txt(r2, 320, 486, fb(12, 700), al(0.85), 'right');
    marca(556);
  } else if (L === 'n_placa') {
    const n = String(Math.round(c.distancia_m / 1000));
    caixa(110, 196, 140, 196, 18, placa, tx, 5);
    caixa(120, 206, 120, 176, 11, null, al(0.5), 1.2);
    txt('KM', 183.5, 246, fb(18), AC, 'center', 7);
    const pn = cabeF(n, fh, 104, 108);
    txt(n, 180, 300 + pn * 0.5, fh(pn), tx, 'center');
    ctx.save();
    ctx.fillStyle = al(0.85);
    ctx.fillRect(174, 394.5, 12, 54);
    ctx.restore();
    const r2 = resumo();
    if (r2) txt(r2, 180, 486, fb(13, 700), tx, 'center');
    marca();
  } else if (L === 'n_telem') {
    ctx.save();
    ctx.strokeStyle = tx;
    ctx.lineWidth = 2.2;
    [
      [40, 214, 40, 190, 64, 190],
      [296, 190, 320, 190, 320, 214],
      [320, 426, 320, 450, 296, 450],
      [64, 450, 40, 450, 40, 426],
    ].forEach(([a, b, c2, d, e, f]) => {
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.lineTo(c2, d);
      ctx.lineTo(e, f);
      ctx.stroke();
    });
    ctx.restore();
    linha(170, 320, 190, 320, AC, 1.4, 'butt');
    linha(180, 310, 180, 330, AC, 1.4, 'butt');
    bola(58, 213, 4, AC);
    txt('NEXOS · CORRIDA', 68, 217, fm(10.5), tx, 'left', 1.5);
    const d2 = (v) => String(v).padStart(2, '0');
    txt(
      `${d2(dt.getDate())}.${d2(dt.getMonth() + 1)}.${dt.getFullYear()} ${hm(dt)}`,
      304,
      217,
      fm(10.5, 500),
      al(0.85),
      'right',
    );
    txt('DISTÂNCIA', 56, 268, fm(10, 500), al(0.7), 'left', 2);
    const fd = fm(cabeF(dist, fm, 30, 96));
    txt(dist, 56, 298, fd, tx, 'left');
    txt('KM', 56 + larg(dist, fd) + 6, 298, fm(13), tx, 'left');
    if (tempo) {
      txt('TEMPO', 304, 268, fm(10, 500), al(0.7), 'right', 2);
      txt(tempo, 304, 298, fm(cabeF(tempo, fm, 30, 124)), tx, 'right');
    }
    if (pace) {
      txt('RITMO', 56, 372, fm(10, 500), al(0.7), 'left', 2);
      txt(pace, 56, 398, fm(22), AC, 'left');
      txt('/KM', 56 + larg(pace, fm(22)) + 5, 398, fm(11), AC, 'left');
    }
    if (vs.length >= 2) {
      txt('MELHOR KM', 304, 372, fm(10, 500), al(0.7), 'right', 2);
      txt(paceTxt(vmin), 304, 398, fm(22), tx, 'right');
    }
    const P = c.tipo !== 'esteira' ? cnPonto(c) : null;
    if (P) {
      // só graus e minutos (cerca de 2 km), nunca o ponto exato
      const gm = (v, pos, neg) => {
        const a = Math.abs(v),
          g = Math.floor(a),
          m = Math.floor((a - g) * 60);
        return `${d2(g)}°${d2(m)}'${v >= 0 ? pos : neg}`;
      };
      txt(`${gm(P.lat, 'N', 'S')}  ${gm(P.lon, 'L', 'O')}`, 56, 436, fm(10.5, 500), al(0.85), 'left');
    }
    if (cidade) txt(K.corta(cidade.toUpperCase(), fm(10.5, 500), 130), 304, 436, fm(10.5, 500), al(0.85), 'right');
    marca();
  } else if (L === 'n_capitulo') {
    try {
      await document.fonts.load("italic 500 60px 'Fraunces'");
    } catch {}
    const fs = (px) => `italic 500 ${px}px 'Fraunces', Georgia, serif`;
    const A = X.ano,
      DL = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'],
      ML = [
        'janeiro',
        'fevereiro',
        'março',
        'abril',
        'maio',
        'junho',
        'julho',
        'agosto',
        'setembro',
        'outubro',
        'novembro',
        'dezembro',
      ];
    txt(`MEU ${A.ano}`, 182, 236, fb(10.5), al(0.85), 'center', 4);
    const cap = `Capítulo ${A.n}`;
    txt(cap, 180, 296, fs(cabeF(cap, fs, 44, 300)), tx, 'center');
    linha(150, 322, 210, 322, AC, 2, 'butt');
    const l1 = [`${dist} km`, st.tempo !== false && tempo ? `em ${tempo}` : ''].filter(Boolean).join(' ');
    txt(l1, 180, 362, fs(21), tx, 'center');
    const l2 = `${DL[dt.getDay()]}, ${dt.getDate()} de ${ML[dt.getMonth()]}, às ${hm(dt)}`;
    txt(l2, 180, 390, fs(cabeF(l2, fs, 15, 300)), al(0.9), 'center');
    txt(`${A.n}ª CORRIDA DO ANO`, 181, 452, fb(10.5), al(0.8), 'center', 2.5);
    marca();
  } else if (L === 'n_creditos') {
    const nome = st.nome !== false && cnDisp('nome', c) ? S.me.nome : '';
    if (nome) {
      txt('UMA CORRIDA DE', 182, 208, fb(10), al(0.8), 'center', 3.5);
      txt(nome, 180, 240, fh(cabeF(nome, fh, 20, 300)), tx, 'center');
    }
    const cr = [
      ['DISTÂNCIA', `${dist} km`],
      st.tempo !== false && tempo ? ['TEMPO', tempo] : null,
      st.pace !== false && pace ? ['RITMO', `${pace}/km`] : null,
      cidade ? ['LOCAÇÃO', cidade] : null,
      ['ESTREIA', `${diaMes}, ${hm(dt)}`],
    ].filter(Boolean);
    const y0 = (nome ? 296 : 262) + (5 - cr.length) * 16;
    cr.forEach(([a, b], i) => {
      txt(a, 170, y0 + i * 32, fb(10), al(0.75), 'right', 2.5);
      txt(K.corta(b, fb(15.5, 700), 150), 190, y0 + 1 + i * 32, fb(15.5, 700), tx, 'left');
    });
    if (st.slogan !== false) txt('TREINE PARA A VIDA', 182, 482, fb(10), AC, 'center', 3.5);
    marca();
  } else if (L === 'n_pista') {
    const v = cnVoltas(c.distancia_m);
    [0, 1, 2, 3].forEach((i) =>
      caixa(
        50 + i * 9,
        214 + i * 9,
        260 - i * 18,
        150 - i * 18,
        75 - i * 9,
        null,
        al(i === 0 || i === 3 ? 0.95 : 0.45),
        i === 0 || i === 3 ? 2.2 : 1,
      ),
    );
    linha(180, 337, 180, 364, AC, 3, 'butt');
    txt(String(v), 180, 298, fh(cabeF(String(v), fh, 40, 150)), tx, 'center');
    txt(v === 1 ? 'VOLTA' : 'VOLTAS', 182, 318, fb(11), AC, 'center', 3.5);
    const fr = `${dist} km dariam ${v} ${v === 1 ? 'volta' : 'voltas'} na pista`;
    txt(
      fr,
      180,
      412,
      fb(
        cabeF(fr, (p) => fb(p, 700), 13.5, 300),
        700,
      ),
      tx,
      'center',
    );
    const r2 = resumo(true);
    if (r2) txt(r2, 180, 482, fb(12.5, 700), al(0.9), 'center');
    marca();
  } else if (L === 'n_podio') {
    const Pd = X.podio,
      nomeD = Pd.nome.toUpperCase();
    txt(/^\d/.test(nomeD) ? `MEUS ${nomeD}` : `MINHA ${nomeD}`, 40, 222, fb(10.5), al(0.85), 'left', 3);
    const tit = Pd.pos === 1 ? 'Melhor tempo' : `${Pd.pos}º melhor tempo`;
    txt(tit, 40, 270, fh(cabeF(tit, fh, 27, 284)), tx, 'left');
    Pd.lista.forEach((it, i) => {
      const y = 300 + i * 46;
      if (it.hoje) caixa(40, y, 280, 38, 10, branco ? 'rgba(70,214,255,.22)' : 'rgba(11,98,214,.14)', AC, 1.4);
      else caixa(40, y, 280, 38, 10, al(0.1));
      txt(`${i + 1}º`, 56, y + 25, fh(14, 700), it.hoje ? AC : tx, 'left');
      txt(fmtDurLongo(it.t), 104, y + 25, fh(17, 700), tx, 'left');
      txt(
        it.hoje
          ? 'esta corrida'
          : dataCurta(it.data) +
              (new Date(it.data).getFullYear() !== dt.getFullYear() ? ` ${new Date(it.data).getFullYear()}` : ''),
        304,
        y + 24,
        fb(12, 700),
        al(it.hoje ? 1 : 0.75),
        'right',
      );
    });
    // corrida mais longa que a distância do pódio: o tempo é o do melhor trecho dela
    const trecho = c.distancia_m > Pd.d * 1030;
    const r2 = trecho
      ? `Melhor trecho de ${Pd.nome.toLowerCase()} dentro dos ${dist} km`
      : [st.dist !== false ? `${dist} km` : '', st.pace !== false && pace ? `${pace}/km` : '']
          .filter(Boolean)
          .join(' · ');
    if (r2)
      txt(
        r2,
        40,
        474,
        fb(
          cabeF(r2, (p) => fb(p, 700), 12.5, 280),
          700,
        ),
        al(0.9),
        'left',
      );
    marca();
  }
  ctx.restore();
}
