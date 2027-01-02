/* ---------- modelos novos do card da corrida (etiquetas, régua e faixa para foto, carimbo, mostrador, bilhete, percurso pelo ritmo, sol no globo,
   planilha cumprida, meu ano, placa, constelação, telemetria, capítulo, créditos, na pista, meu pódio) ----------
   Encaixe: desenharCard (14-corrida.js) chama cnCardDesenhar quando o modelo começa com "n_". */

// em teste: por enquanto só a conta de aluno do Gabriel Vinícius vê os modelos novos. Lista vazia = todos.
const CN_TESTE = ['9a921ee2-7964-4a2b-aaa7-cb3d65fd38b8'];
// liberação para todos: 2 de janeiro de 2027 (meia-noite do aparelho). A partir daí a lista de teste não vale mais.
const CN_DIA = new Date(2027, 0, 2).getTime();
const cnLigado = () => {
  try {
    if (localStorage.getItem('nx-cn') === '1') return true;
  } catch {}
  if (Date.now() >= CN_DIA) return true;
  // a demonstração pública usa uma cópia da conta de teste: enquanto os modelos estão em teste, ela não mostra
  return !CN_TESTE.length || (!window.NX_DEMO && !!(S.user && CN_TESTE.includes(S.user.id)));
};
const CN_LAYOUTS = [
  ['n_capitulo', 'Capítulo'],
  ['n_etiquetas', 'Etiquetas'],
  ['n_regua', 'Régua'],
  ['n_faixa', 'Faixa diagonal'],
  ['n_globo', 'Sol no globo'],
  ['n_planilha', 'Planilha cumprida'],
  ['n_podio', 'Meu pódio'],
  ['n_mostrador', 'Mostrador'],
  ['n_percurso', 'Percurso pelo ritmo'],
  ['n_constel', 'Constelação'],
  ['n_bilhete', 'Bilhete'],
  ['n_carimbo', 'Carimbo'],
  ['n_ano', 'Meu ano'],
  ['n_creditos', 'Créditos'],
  ['n_telem', 'Telemetria'],
  ['n_pista', 'Na pista'],
  ['n_placa', 'Placa'],
  ['n_marco', 'Marco na Nexos'],
  ['n_mes', 'Mês fechado'],
  ['n_antes', 'Antes e agora'],
  ['n_metade', 'Segunda metade mais forte'],
  ['n_semana', 'Semana da planilha'],
  ['n_faltam', 'Faltam tantos dias'],
  ['n_clube5', 'Clube das 5'],
  ['n_chuva', 'Na chuva'],
  ['n_tenis', 'Meu tênis'],
  ['n_andares', 'Subida em andares'],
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
/** duas metades da corrida: vs = ritmo de cada km (s/km). Devolve { a, b, dif, desde } quando a segunda metade foi
    pelo menos 3 s/km mais rápida; senão null. Com número ímpar de km, o do meio fica fora das duas. */
function cnMetades(vs) {
  const n = (vs || []).length;
  if (n < 4) return null;
  const m = Math.floor(n / 2),
    med = (x) => x.reduce((p, q) => p + q, 0) / x.length,
    a = med(vs.slice(0, m)),
    b = med(vs.slice(n - m));
  const dif = Math.round(a) - Math.round(b);
  return dif >= 3 ? { a: Math.round(a), b: Math.round(b), dif, desde: n - m + 1 } : null;
}
/** antes e agora: a corrida mais antiga de distância parecida (até 10% de diferença), feita pelo menos 60 dias antes
    e mais lenta que a de agora por 3 s/km ou mais. corridas = [{ data, distancia_m, duracao_s }] */
function cnAntes(corridas, c) {
  if (!c || !c.distancia_m || !c.duracao_s) return null;
  const t = Date.parse(c.data),
    agora = c.duracao_s / (c.distancia_m / 1000);
  const cand = (corridas || [])
    .filter(
      (h) =>
        h &&
        h.distancia_m > 0 &&
        h.duracao_s > 0 &&
        Math.abs(h.distancia_m / c.distancia_m - 1) <= 0.1 &&
        t - Date.parse(h.data) >= 60 * 864e5,
    )
    .sort((x, y) => Date.parse(x.data) - Date.parse(y.data));
  if (!cand.length) return null;
  const h = cand[0],
    antes = h.duracao_s / (h.distancia_m / 1000);
  // ritmo impossível (erro de GPS) não serve de comparação
  if (antes < 150 || antes > 900) return null;
  const dif = Math.round(antes) - Math.round(agora);
  return dif >= 3
    ? {
        antes: Math.round(antes),
        agora: Math.round(agora),
        dif,
        data: h.data,
        meses: Math.max(2, Math.round((t - Date.parse(h.data)) / (30.44 * 864e5))),
      }
    : null;
}
/** o mês da corrida até ela: só nos 3 últimos dias do mês e com 4 corridas ou mais.
    corridas = [{ id, data, distancia_m, duracao_s }]; P(data) devolve { ano, mes, dia } na hora do atleta */
function cnMes(corridas, c, P) {
  const eu = P(c.data),
    ult = new Date(eu.ano, eu.mes + 1, 0).getDate(),
    lim = Date.parse(c.data);
  if (eu.dia < ult - 2) return null;
  const dias = new Set(),
    vistas = new Set();
  let km = 0,
    seg = 0,
    n = 0,
    longa = 0;
  [...(corridas || []), c].forEach((h) => {
    if (!h || !h.distancia_m || vistas.has(h.id) || Date.parse(h.data) > lim) return;
    const q = P(h.data);
    if (q.ano !== eu.ano || q.mes !== eu.mes) return;
    vistas.add(h.id);
    dias.add(q.dia);
    km += h.distancia_m / 1000;
    seg += h.duracao_s || 0;
    longa = Math.max(longa, h.distancia_m / 1000);
    n++;
  });
  if (n < 4) return null;
  return {
    ano: eu.ano,
    mes: eu.mes,
    dia: eu.dia,
    ult,
    km,
    seg,
    n,
    longa,
    dias: [...dias].sort((x, y) => x - y),
    sem0: (new Date(eu.ano, eu.mes, 1).getDay() + 6) % 7,
  };
}
/** marco de quilômetros: o maior marco (100, 250, 500, 1.000 e depois a cada 500) cruzado nesta corrida, ou null */
function cnMarco(kmAntes, kmDepois) {
  if (!(kmDepois > kmAntes)) return null;
  const marcos = [100, 250, 500];
  for (let m = 1000; m <= kmDepois; m += 500) marcos.push(m);
  const ok = marcos.filter((m) => kmAntes < m && kmDepois >= m);
  return ok.length ? ok[ok.length - 1] : null;
}
/** chuva pelo código do tempo (padrão da Organização Meteorológica): devolve o nome da chuva ou null.
    Garoa fraca (51) fica de fora: é o caso em que o registro mais erra. */
function cnChuva(cod) {
  if (cod == null) return null;
  const T = {
    53: 'garoa',
    55: 'garoa forte',
    61: 'chuva fraca',
    63: 'chuva moderada',
    65: 'chuva forte',
    80: 'pancadas de chuva',
    81: 'pancadas de chuva',
    82: 'pancadas fortes',
    95: 'chuva com trovoada',
    96: 'chuva com trovoada',
    99: 'chuva com trovoada',
  };
  return T[cod] || null;
}
/** subida em andares de prédio (3 m por andar); menos de 5 andares não vira card */
function cnAndares(m) {
  const n = Math.round((+m || 0) / 3);
  return n >= 5 ? n : 0;
}
/** semana da planilha: planos = treinos de corrida da semana [{ id, data: 'AAAA-MM-DD', titulo }],
    corridas = corridas da semana [{ id, data, plano_id, avulsa }], diaDe(data) = 'AAAA-MM-DD'.
    Um treino conta como feito com corrida ligada a ele ou com corrida no dia, sem ser avulsa (a regra do app). */
function cnSemanaPl(planos, corridas, c, diaDe) {
  const lig = new Set(),
    dias = new Set();
  [...(corridas || []), c].forEach((h) => {
    if (!h) return;
    if (h.plano_id) lig.add(h.plano_id);
    else if (!h.avulsa) dias.add(diaDe(h.data));
  });
  const itens = (planos || [])
    .slice()
    .sort((x, y) => (x.data < y.data ? -1 : x.data > y.data ? 1 : 0))
    .map((p) => ({
      data: p.data,
      titulo: p.titulo || '',
      feito: lig.has(p.id) || dias.has(p.data),
      hoje: !!c.plano_id && p.id === c.plano_id,
    }));
  if (itens.length < 2 || !itens.some((i) => i.hoje)) return null;
  return { itens, total: itens.length, feitos: itens.filter((i) => i.feito).length, hoje: itens.find((i) => i.hoje) };
}
/** dias que faltam para a próxima prova da planilha (até 200 dias à frente).
    provas = [{ data: 'AAAA-MM-DD', titulo, distancia_km }]; dia = dia da corrida 'AAAA-MM-DD' */
function cnFaltam(provas, dia) {
  const d0 = Date.parse(dia + 'T12:00:00Z');
  const prox = (provas || [])
    .map((p) => ({ ...p, dias: Math.round((Date.parse(p.data + 'T12:00:00Z') - d0) / 864e5) }))
    .filter((p) => p.dias >= 1 && p.dias <= 200)
    .sort((x, y) => x.dias - y.dias)[0];
  return prox ? { dias: prox.dias, titulo: prox.titulo || '', km: +prox.distancia_km || 0, data: prox.data } : null;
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
    const lim = dt.getTime(),
      todas = hist.filter(corre);
    X.antes = cnAntes(
      todas.filter((h) => h.id !== c.id),
      c,
    );
    X.mes = cnMes(todas, c, (d) => {
      const x = new Date(d);
      return { ano: x.getFullYear(), mes: x.getMonth(), dia: x.getDate() };
    });
    // marco: quilômetros somados no app até antes desta corrida e depois dela
    const kmAntes = todas
      .filter((h) => h.id !== c.id && new Date(h.data).getTime() < lim)
      .reduce((p, h) => p + h.distancia_m / 1000, 0);
    // com o histórico cortado no limite da busca, a soma ficaria menor que a real: sem marco
    if (hist.length < 800) X.marco = cnMarco(kmAntes, kmAntes + c.distancia_m / 1000);
  } catch {}
  return X;
}
/** dados que pedem outras buscas: a semana da planilha, a próxima prova e o tênis da corrida */
async function cnContextoMais(c, hist, corre) {
  const X = {};
  if (!cnLigado() || !corre(c)) return X;
  const dt = new Date(c.data),
    ini = inicioSemana(dt);
  ini.setHours(0, 0, 0, 0);
  const dia = isoDia(dt),
    fimS = isoDia(new Date(ini.getTime() + 6 * 864e5)),
    ate = isoDia(new Date(dt.getTime() + 200 * 864e5));
  const [pl, tn] = await Promise.all([
    sb
      .from('nx_plano_corrida')
      .select('id,data,tipo,titulo,distancia_km,liberado')
      .eq('aluno_id', c.aluno_id)
      .gte('data', isoDia(ini))
      .lte('data', ate)
      .then(
        (r) => r.data || [],
        () => [],
      ),
    c.tenis_id && typeof tnCarregar === 'function' ? tnCarregar(c.aluno_id).catch(() => []) : Promise.resolve([]),
  ]);
  try {
    const libs = pl.filter((p) => p.liberado !== false);
    // treinos de corrida da semana (folga, força e os extras ficam de fora)
    const FORA = ['folga', 'forca', 'alongamento', 'mobilidade', 'descanso', 'yoga', 'caminhada'];
    const sem = libs.filter((p) => p.data >= isoDia(ini) && p.data <= fimS && !FORA.includes(p.tipo));
    const corrS = hist.filter((h) => corre(h) && new Date(h.data) >= ini && isoDia(h.data) <= fimS);
    X.semPl = cnSemanaPl(sem, corrS, c, isoDia);
    X.faltam = cnFaltam(
      libs.filter((p) => p.tipo === 'prova'),
      dia,
    );
    const t = tn.find((x) => x.id === c.tenis_id);
    if (t && t.km > 0) X.tenis = { nome: t.nome || '', km: t.km };
  } catch {}
  return X;
}
/** resposta do atleta à pergunta "estava chovendo mesmo?" nesta corrida: 's', 'n' ou '' (ainda não respondeu) */
const cnChuvaResp = (c) => {
  try {
    return localStorage.getItem('nx-card-chuva-' + c.id) || '';
  } catch {
    return '';
  }
};
/** o card Na chuva só é escolhido depois de o atleta confirmar que choveu: o registro do tempo pode errar */
function cnChuvaPerguntar(r, c, depois) {
  const gal = r.querySelector('#cd-gal');
  let q = r.querySelector('#cd-chuva-q');
  if (!q) {
    q = document.createElement('div');
    q.id = 'cd-chuva-q';
    q.className = 'cd-chuva-q';
    gal.after(q);
  }
  q.innerHTML = `<b>Estava chovendo mesmo?</b><p class="small">O registro do tempo marcou ${esc(c._cn.chuva)} na hora e no lugar da sua corrida. Ele pode errar, então confirme antes de usar este card.</p><div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn sm grow" data-ch="s">Sim, estava</button><button type="button" class="btn ghost sm grow" data-ch="n">Não estava</button></div>`;
  q.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  q.onclick = (e) => {
    const b = e.target.closest('[data-ch]');
    if (!b) return;
    try {
      localStorage.setItem('nx-card-chuva-' + c.id, b.dataset.ch);
    } catch {}
    q.remove();
    if (b.dataset.ch === 's') return depois();
    const bt = gal.querySelector('[data-lay="n_chuva"]');
    if (bt) bt.remove();
    toast('Certo. Tirei o card Na chuva desta corrida.');
  };
}
/** leitura do treino da planilha (só para a corrida do próprio atleta, que é quem tem as faixas no perfil)
    e o tempo na hora da corrida (para o card Na chuva) */
async function cnPreparar(c, plano) {
  c._cn = {};
  try {
    if (cnLigado() && cnChuvaResp(c) !== 'n' && !c._bike && !c._ativ && !c._forca) {
      // no máximo 2,5 s de espera pelo registro do tempo (corrida vinda da Garmin não consulta o tempo fora do app)
      const cl = await Promise.race([
        climaDe(c).catch(() => null),
        new Promise((res) => setTimeout(() => res(null), 2500)),
      ]);
      const ch = cl && cl.fonte === 'clima' ? cnChuva(cl.cod) : null;
      if (ch) {
        c._cn.chuva = ch;
        c._cn.temp = cl.temp;
      }
    }
  } catch {}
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
    n_etiquetas: true,
    n_regua: true,
    n_faixa: true,
    n_carimbo: true,
    n_ano: !!(X.ano && X.ano.n >= 2),
    n_capitulo: !!X.ano,
    n_creditos: true,
    n_telem: true,
    n_pista: km >= 0.4,
    n_placa: km >= 1,
    n_marco: !!X.marco,
    n_mes: !!X.mes,
    n_antes: !!X.antes,
    n_metade: !!cnMetades(parcKm(c).map((p) => p.v)),
    n_semana: !!X.semPl,
    n_faltam: !!X.faltam,
    n_clube5: (() => {
      const h = new Date(c.data).getHours();
      return h === 4 || h === 5;
    })(),
    n_chuva: !!(c._cn && c._cn.chuva),
    n_tenis: !!X.tenis,
    n_andares: c.tipo !== 'esteira' && cnAndares(c.elevacao_m) > 0,
  };
  return CN_LAYOUTS.filter(([k]) => pode[k]);
}
const cnDisp = (k, c) =>
  k === 'slogan'
    ? true
    : k === 'nome'
      ? !!(S.me && S.me.nome && S.user && c.aluno_id === S.user.id)
      : k === 'treino'
        ? !!((c._cn && c._cn.leit) || (c._x && c._x.semPl))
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
  } else if (L === 'n_etiquetas' || L === 'n_regua' || L === 'n_faixa') {
    // três modelos pensados para ir em cima de uma foto: os números ficam num canto e a foto aparece inteira
    const AZ1 = '#2f6bff',
      AZ2 = '#46d6ff';
    const dataC = `${diaMes} ${dt.getFullYear()}`;
    // o que o atleta deixou ligado em "O que aparece", na ordem em que entra no card
    const itens = [
      ['pace', 'ritmo'],
      ['tempo', 'tempo'],
      ['elev', 'subida'],
      ['fc', 'fc média'],
      ['cad', 'cadência'],
      ['kcal', 'calorias'],
    ]
      .filter(([q]) => st[q] && V[q] && V[q].v)
      .map(([q, r]) => [
        r,
        q === 'tempo' ? String(V[q].v) : `${V[q].v}${V[q].u ? (q === 'pace' ? '' : ' ') + V[q].u : ''}`,
      ])
      .slice(0, 5);
    const comDist = st.dist !== false;
    // no post (mais baixo) o desenho sobe um pouco para não encostar na borda de baixo
    if (post) ctx.translate(0, -12);
    if (L === 'n_etiquetas') {
      // placa inclinada: o canto de cima anda para a direita
      const incl = (x, y, w, h, cor, borda) => {
        const d = h * 0.26;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x + d, y);
        ctx.lineTo(x + w + d, y);
        ctx.lineTo(x + w, y + h);
        ctx.lineTo(x, y + h);
        ctx.closePath();
        ctx.fillStyle = cor;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x + d, y);
        ctx.lineTo(x + d + 4, y);
        ctx.lineTo(x + 4, y + h);
        ctx.lineTo(x, y + h);
        ctx.closePath();
        ctx.fillStyle = borda;
        ctx.fill();
        ctx.restore();
      };
      const peq = [...itens, ...(st.data ? [['', dataC]] : [])];
      const hG = 50,
        hP = 34,
        vao = 8,
        alt = (comDist ? hG + vao : 0) + peq.length * (hP + vao) - vao;
      let y = 594 - alt,
        x = 22;
      if (comDist) {
        const fn = fh(cabeF(dist, fh, 30, 150)),
          wn = larg(dist, fn, -0.5),
          w = wn + larg('km', fb(12, 700)) + 40;
        const g = ctx.createLinearGradient(x, 0, x + w, 0);
        g.addColorStop(0, AZ1);
        g.addColorStop(1, AZ2);
        incl(x, y, w, hG, g, '#fff');
        txt(dist, x + 22, y + 36, fn, '#fff', 'left', -0.5);
        txt('km', x + 28 + wn, y + 36, fb(12, 700), '#fff', 'left');
        y += hG + vao;
        x += 16;
      }
      peq.forEach(([r, v]) => {
        const fv = r ? fh(16) : fb(13, 800),
          wr = r ? larg(r, fb(11, 600)) + 8 : 0,
          w = wr + larg(v, fv) + 34;
        incl(x, y, w, hP, branco ? 'rgba(10,22,54,.66)' : 'rgba(255,255,255,.82)', AZ2);
        if (r) txt(r, x + 18, y + 22, fb(11, 600), al(0.75), 'left');
        txt(v, x + 18 + wr, y + 23, fv, tx, 'left');
        y += hP + vao;
        x += 16;
      });
      logo(336, 580, 84, 'right');
    } else if (L === 'n_regua') {
      const lista = [...itens, ...(st.data || cidade ? [[st.data ? dataC : '', cidade || '', true]] : [])];
      const y0 = 150,
        y1 = 520,
        passo = lista.length ? Math.min(72, (y1 - y0 - (comDist ? 96 : 20)) / lista.length) : 0;
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, AZ2);
      g.addColorStop(1, AZ1);
      const fim2 = y0 + (comDist ? 96 : 20) + (lista.length ? (lista.length - 1) * passo + 34 : 0);
      linha(30, y0, 30, Math.min(y1, fim2), g, 2, 'butt');
      let y = y0 + 22;
      if (comDist) {
        linha(30, y + 30, 44, y + 30, AZ2, 2, 'butt');
        txt('distância', 54, y + 6, fb(11, 600), al(0.85), 'left');
        const fn = fh(cabeF(dist, fh, 44, 190)),
          wn = larg(dist, fn, -1.5);
        txt(dist, 52, y + 48, fn, tx, 'left', -1.5);
        txt('km', 58 + wn, y + 48, fh(15, 600), branco ? AZ2 : AZ1, 'left');
        y += 96;
      }
      lista.forEach(([r, v, ult]) => {
        linha(30, y + 14, 44, y + 14, AZ2, 2, 'butt');
        if (ult) {
          // última marca: data e cidade, em letra menor
          if (r) txt(r, 54, v ? y + 6 : y + 19, fb(v ? 11 : 13, v ? 600 : 800), v ? al(0.85) : tx, 'left');
          if (v) txt(K.corta(v, fh(14), 260), 54, r ? y + 24 : y + 19, fh(14), tx, 'left');
        } else {
          txt(r, 54, y + 2, fb(11, 600), al(0.85), 'left');
          txt(v, 54, y + 24, fh(cabeF(v, fh, 21, 250)), tx, 'left');
        }
        y += passo;
      });
      if (st.slogan !== false) {
        ctx.save();
        ctx.translate(334, y0 + 4);
        ctx.rotate(Math.PI / 2);
        txt('TREINE PARA A VIDA', 0, 0, fh(11, 600), al(0.9), 'left', 2);
        ctx.restore();
      }
      logo(30, 580, 84, 'left');
    } else {
      // faixa cortada na diagonal no pé do card; passa das bordas da folha para fechar também no formato post
      const yE = 474,
        yD = 438;
      const fita = (dy, esp, cor) => {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-80, yE + dy + ((yE - yD) * 80) / 360);
        ctx.lineTo(440, yD + dy - ((yE - yD) * 80) / 360);
        ctx.lineTo(440, esp ? yD + dy + esp - ((yE - yD) * 80) / 360 : 760);
        ctx.lineTo(-80, esp ? yE + dy + esp + ((yE - yD) * 80) / 360 : 760);
        ctx.closePath();
        ctx.fillStyle = cor;
        ctx.fill();
        ctx.restore();
      };
      const g = ctx.createLinearGradient(0, 0, 360, 0);
      g.addColorStop(0, AZ1);
      g.addColorStop(1, AZ2);
      fita(-10, 4, g);
      fita(0, 0, branco ? 'rgba(8,18,46,.84)' : 'rgba(255,255,255,.9)');
      let yT = 590;
      if (comDist) {
        const fn = fh(cabeF(dist, fh, 60, 230)),
          wn = larg(dist, fn, -3);
        txt(dist, 20, 552, fn, tx, 'left', -3);
        txt('km', 28 + wn, 552, fh(17, 600), branco ? AZ2 : AZ1, 'left');
      } else yT = 548;
      if (itens.length) {
        // tudo numa linha só, separada pelas barras da marca; a letra encolhe até caber
        let pv = 15;
        const lg = (pp) =>
          itens.reduce(
            (sm, [r, v], i) => sm + larg(r, fb(pp * 0.72, 600)) + 5 + larg(v, fh(pp)) + (i ? pp * 1.9 : 0),
            0,
          );
        while (pv > 8 && lg(pv) > 320) pv -= 0.5;
        let x = 20;
        itens.forEach(([r, v], i) => {
          if (i) {
            txt('//', x + pv * 0.95, yT, fh(pv), AZ1, 'center');
            x += pv * 1.9;
          }
          txt(r, x, yT, fb(pv * 0.72, 600), al(0.75), 'left');
          x += larg(r, fb(pv * 0.72, 600)) + 5;
          txt(v, x, yT, fh(pv), tx, 'left');
          x += larg(v, fh(pv));
        });
      }
      const et = [cidade, st.data ? dataC : ''].filter(Boolean);
      if (et.length) {
        // etiqueta branca logo acima da faixa
        const f = fb(11.5, 800),
          ws = et.map((t) => larg(t, f)),
          wB = larg('//', f) + 12,
          w = ws.reduce((a2, b2) => a2 + b2, 0) + (et.length - 1) * wB + 20;
        caixa(20, 428, w, 24, 3, '#fff');
        let x = 30;
        et.forEach((t, i) => {
          if (i) {
            txt('//', x + wB / 2, 444.5, f, AZ1, 'center');
            x += wB;
          }
          txt(t, x, 444.5, f, '#0a1636', 'left');
          x += ws[i];
        });
      }
      logo(338, 414, 78, 'right');
    }
    if (post) ctx.translate(0, 12);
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
  // texto em arco, centrado no alto de um círculo
  const arcoTxt = (str, cx, cy, R, f, cor, esp) => {
    const ws = [...str].map((ch) => larg(ch, f) + esp),
      tot = ws.reduce((p, q) => p + q, 0);
    let ang = -tot / 2 / R;
    [...str].forEach((ch, i) => {
      ang += ws[i] / 2 / R;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      txt(ch, 0, -R, f, cor, 'center');
      ctx.restore();
      ang += ws[i] / 2 / R;
    });
  };
  const pilula = (rot, x, y) => {
    const wr = larg(rot, fb(10), 2.2) + 26;
    caixa(x, y, wr, 28, 14, branco ? 'rgba(70,214,255,.2)' : 'rgba(11,98,214,.12)', AC, 1.2);
    txt(rot, x + wr / 2 + 1, y + 18.5, fb(10), AC, 'center', 2.2);
  };
  const tracoP = (d, cor, lw, fill) => {
    if (!window.Path2D) return;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const pp = new Path2D(d);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(pp);
    }
    ctx.strokeStyle = cor;
    ctx.lineWidth = lw;
    ctx.stroke(pp);
    ctx.restore();
  };
  const MESES = [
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
  if (L === 'n_metade') {
    const M = cnMetades(vs);
    pilula('SEGUNDA METADE MAIS FORTE', 40, 206);
    txt('1ª METADE', 40, 276, fb(10), al(0.7), 'left', 2);
    txt(paceTxt(M.a), 40, 310, fh(28, 700), al(0.75), 'left');
    txt('2ª METADE', 200, 276, fb(10), AC, 'left', 2);
    txt(paceTxt(M.b), 200, 316, fh(40), AC, 'left');
    tracoP('M150,298 h30 m-8,-7 l8,7 l-8,7', tx, 2.2);
    const h1 = 20,
      h2 = Math.min(44, 20 + M.dif * 1.4);
    caixa(40, 392 - h1, 136, h1, 5, al(0.4));
    caixa(184, 392 - h2, 136, h2, 5, AC);
    txt(`${M.dif} s por km mais rápido`, 40, 426, fh(15, 700), tx, 'left');
    txt(`do quilômetro ${M.desde} até o fim`, 40, 446, fb(12, 600), al(0.8), 'left');
    const r2 = resumo();
    if (r2) txt(r2, 40, 486, fb(12.5, 700), al(0.9), 'left');
    marca();
  } else if (L === 'n_tenis') {
    const T = X.tenis;
    ctx.save();
    ctx.translate(52, 196);
    tracoP('M8,74 C6,58 10,40 20,28 L44,34 C56,52 78,62 104,68 L150,78 C170,82 184,92 186,106 L8,106 Z', tx, 3);
    tracoP('M8,92 H184', AC, 3);
    tracoP('M58,44 l14,-8 M72,52 l14,-8 M88,59 l13,-8', tx, 2.2);
    ctx.restore();
    txt('MEU TÊNIS', 40, 340, fb(10.5), al(0.8), 'left', 3);
    if (T.nome) txt(K.corta(T.nome, fb(17), 280), 40, 364, fb(17), tx, 'left');
    const kmT = Math.round(T.km).toLocaleString('pt-BR'),
      fk = fh(cabeF(kmT, fh, 50, 200));
    txt(kmT, 38, 424, fk, tx, 'left');
    txt('km', 38 + larg(kmT, fk) + 8, 424, fh(18), tx, 'left');
    txt('com este par', 40, 450, fb(13, 700), al(0.85), 'left');
    txt(`+ ${dist} km hoje`, 40, 486, fh(14, 700), AC, 'left');
    const r2 = resumo(true);
    if (r2) txt(r2, 320, 486, fb(12, 700), al(0.85), 'right');
    marca(556);
  } else if (L === 'n_antes') {
    const A = X.antes,
      d0 = new Date(A.data),
      kmR = String(Math.round(c.distancia_m / 1000));
    txt(`ANTES E AGORA · ${kmR} KM`, 40, 218, fb(10.5), al(0.85), 'left', 3);
    txt(
      `${d0.getDate()} DE ${MESES[d0.getMonth()].toUpperCase()}${d0.getFullYear() !== dt.getFullYear() ? ' DE ' + d0.getFullYear() : ''}`,
      40,
      262,
      fb(10),
      al(0.7),
      'left',
      2,
    );
    const fa = fh(30, 700);
    txt(paceTxt(A.antes), 40, 298, fa, al(0.7), 'left');
    txt('/km', 40 + larg(paceTxt(A.antes), fa) + 5, 298, fh(12, 700), al(0.7), 'left');
    ctx.save();
    ctx.setLineDash([4, 5]);
    tracoP('M52,318 C52,352 70,366 110,366', al(0.6), 2);
    ctx.restore();
    tracoP('M102,359 l9,7 l-9,7', AC, 2.4);
    txt('HOJE', 124, 346, fb(10), AC, 'left', 2);
    const fg = fh(46);
    txt(paceTxt(A.agora), 122, 392, fg, AC, 'left');
    txt('/km', 122 + larg(paceTxt(A.agora), fg) + 6, 392, fh(15), AC, 'left');
    txt(`${A.dif} s por km mais rápido`, 40, 440, fh(15, 700), tx, 'left');
    txt(`na mesma distância, ${A.meses} meses depois`, 40, 460, fb(12, 600), al(0.8), 'left');
    const r2 = [st.dist !== false ? `${dist} km` : '', st.tempo !== false ? tempo : ''].filter(Boolean).join(' · ');
    if (r2) txt(r2, 40, 492, fb(12.5, 700), al(0.9), 'left');
    marca(556);
  } else if (L === 'n_semana') {
    const W2 = X.semPl,
      n = W2.itens.length,
      DS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
    txt('SEMANA DA PLANILHA', 40, 218, fb(10.5), al(0.85), 'left', 3);
    const tit = `${W2.feitos} de ${W2.total} treinos`;
    txt(tit, 40, 266, fh(cabeF(tit, fh, 30, 284)), tx, 'left');
    const passo = Math.min(73.3, 250 / Math.max(1, n - 1)),
      rr = Math.min(26, passo * 0.36),
      x0 = 180 - ((n - 1) * passo) / 2;
    W2.itens.forEach((it, i) => {
      const x = x0 + i * passo;
      if (i < n - 1) linha(x + rr + 4, 330, x + passo - rr - 4, 330, al(0.4), 2, 'butt');
      if (it.feito) {
        bola(x, 330, rr, it.hoje ? AC : branco ? 'rgba(255,255,255,.9)' : 'rgba(11,24,52,.85)');
        tracoP(
          `M${x - rr * 0.38},${330} l${rr * 0.27},${rr * 0.31} l${rr * 0.5},${-rr * 0.58}`,
          it.hoje || branco ? '#061021' : '#fff',
          Math.max(2, rr * 0.13),
        );
      } else {
        ctx.save();
        ctx.setLineDash([5, 6]);
        bola(x, 330, rr - 1, null, al(0.6), 2);
        ctx.restore();
      }
      txt(
        DS[new Date(it.data + 'T12:00:00').getDay()],
        x + 0.7,
        330 + rr + 22,
        fb(n > 5 ? 8.5 : 10),
        it.hoje ? AC : al(it.feito ? 1 : 0.6),
        'center',
        1.5,
      );
    });
    if (st.treino !== false && W2.hoje.titulo) {
      const ht = `Hoje: ${W2.hoje.titulo}`;
      txt(K.corta(ht, fh(15, 700), 284), 40, 430, fh(15, 700), tx, 'left');
    }
    const r2 = resumo();
    if (r2) txt(r2, 40, 486, fb(12.5, 700), al(0.9), 'left');
    marca();
  } else if (L === 'n_faltam') {
    const F = X.faltam,
      dp = new Date(F.data + 'T12:00:00'),
      // os pontos são os dias: acesos os que já passaram numa janela de até 60 dias antes da prova
      totalP = 60,
      passados = Math.max(0, totalP - Math.min(totalP, F.dias));
    for (let i = 0; i < totalP; i++) {
      const a = (i / totalP) * Math.PI * 2,
        on = i < passados;
      bola(180 + 118 * Math.sin(a), 292 - 118 * Math.cos(a), on ? 3 : 2.2, on ? AC : al(0.35));
    }
    txt(F.dias === 1 ? 'FALTA' : 'FALTAM', 181.5, 262, fb(10.5), al(0.85), 'center', 3);
    txt(String(F.dias), 180, 322, fh(cabeF(String(F.dias), fh, 58, 170)), tx, 'center');
    txt(F.dias === 1 ? 'DIA' : 'DIAS', 182.5, 346, fb(13), AC, 'center', 5);
    const nomeP = st.treino !== false && F.titulo ? `para ${F.titulo}` : 'para a minha prova';
    txt(K.corta(nomeP, fh(15, 700), 300), 180, 452, fh(15, 700), tx, 'center');
    txt(
      [F.km ? `${fmtNum(F.km, F.km % 1 ? 1 : 0)} km` : '', `${dp.getDate()} de ${MESES[dp.getMonth()]}`]
        .filter(Boolean)
        .join(' · '),
      180,
      472,
      fb(12, 600),
      al(0.8),
      'center',
    );
    const r2 = resumo();
    if (r2) txt(r2, 180, 500, fb(12.5, 700), al(0.9), 'center');
    marca(556);
  } else if (L === 'n_clube5') {
    bola(180, 300, 118, placa, tx, 3);
    bola(180, 300, 108, null, al(0.5), 1);
    arcoTxt('CLUBE DAS 5', 180, 300, 78, fb(15), tx, 6);
    txt(hm(dt), 180, 286, fh(38), tx, 'center');
    const sol2 = branco ? '#ffd9a8' : AC;
    ctx.save();
    ctx.beginPath();
    ctx.rect(100, 290, 160, 62);
    ctx.clip();
    bola(180, 352, 34, null, sol2, 2.6);
    ctx.restore();
    for (let a = 20; a <= 160; a += 28) {
      const q = (a * Math.PI) / 180;
      linha(180 + 46 * Math.cos(q), 352 - 46 * Math.sin(q), 180 + 58 * Math.cos(q), 352 - 58 * Math.sin(q), sol2, 2.4);
    }
    linha(112, 352, 248, 352, tx, 2.4);
    // a frase só entra quando o sol ainda não tinha nascido no lugar, na hora da largada
    const P = c.tipo !== 'esteira' ? cnPonto(c) : null;
    if (P && cnAltSol(P.lat, P.lon, dt.getTime()) < -0.833)
      txt('LARGADA ANTES DO SOL', 181.5, 448, fb(10.5), AC, 'center', 3);
    const r2 = resumo();
    if (r2) txt(r2, 180, 470, fb(12.5, 700), al(0.9), 'center');
    marca();
  } else if (L === 'n_mes') {
    const M = X.mes,
      kmM = Math.round(M.km).toLocaleString('pt-BR');
    txt(`MEU ${MESES[M.mes].toUpperCase()}`, 40, 218, fb(10.5), al(0.85), 'left', 3);
    txt(kmM, 38, 288, fh(cabeF(kmM, fh, 50, 160)), tx, 'left');
    txt('QUILÔMETROS', 40, 312, fb(13), tx, 'left', 3);
    'STQQSSD'.split('').forEach((l, i) => txt(l, 214 + i * 17.5, 246, fb(7.5), al(0.6), 'center'));
    const tem = new Set(M.dias);
    for (let d = 1; d <= M.ult; d++) {
      const i = d - 1 + M.sem0,
        x = 214 + (i % 7) * 17.5,
        y = 262 + Math.floor(i / 7) * 17.5;
      if (tem.has(d)) bola(x, y, 5.6, d === M.dia ? AC : tx);
      else bola(x, y, 2, al(d <= M.dia ? 0.45 : 0.2));
    }
    linha(40, 372, 320, 372, al(0.3), 1, 'butt');
    [
      ['CORRIDAS', String(M.n), 40, 'left'],
      ['CORRENDO', fmtHM(M.seg), 150, 'left'],
      ['MAIS LONGA', `${fmtNum(M.longa, M.longa >= 10 ? 0 : 1)} km`, 320, 'right'],
    ].forEach(([r, v, x, a]) => {
      txt(r, x, 398, fb(9.5), al(0.7), a, 2);
      txt(
        v,
        x,
        424,
        fh(
          cabeF(v, (q) => fh(q, 700), 20, 104),
          700,
        ),
        tx,
        a,
      );
    });
    txt(`+ ${dist} km hoje`, 40, 486, fh(14, 700), AC, 'left');
    const r2 = resumo(true);
    if (r2) txt(r2, 320, 486, fb(12, 700), al(0.85), 'right');
    marca(556);
  } else if (L === 'n_marco') {
    for (let a = 0; a < 360; a += 6) {
      const q = (a * Math.PI) / 180,
        g = a % 30 === 0;
      linha(
        180 + 104 * Math.sin(q),
        296 - 104 * Math.cos(q),
        180 + (g ? 118 : 112) * Math.sin(q),
        296 - (g ? 118 : 112) * Math.cos(q),
        g ? AC : al(0.5),
        g ? 2.4 : 1.2,
      );
    }
    bola(180, 296, 94, placa, tx, 2.5);
    txt('MARCO', 181.7, 262, fb(10.5), AC, 'center', 3.5);
    const mt = X.marco.toLocaleString('pt-BR');
    txt(mt, 180, 318, fh(cabeF(mt, fh, 52, 164)), tx, 'center');
    txt('KM DE NEXOS', 182, 344, fb(12), tx, 'center', 4);
    const r2 = resumo();
    if (r2) txt(r2, 180, 462, fb(13, 700), al(0.9), 'center');
    marca();
  } else if (L === 'n_chuva') {
    ctx.save();
    ctx.translate(0, -46);
    tracoP(
      'M112,252 a34,34 0 0 1 62,-22 a44,44 0 0 1 82,10 a28,28 0 0 1 -8,56 h-128 a30,30 0 0 1 -8,-44 z',
      tx,
      3,
      placa,
    );
    ctx.restore();
    let sd = 7;
    String(c.id || c.data)
      .split('')
      .forEach((ch) => (sd = (sd * 31 + ch.charCodeAt(0)) >>> 0));
    const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0), sd / 4294967296);
    for (let i = 0; i < 44; i++) {
      const x = 40 + rnd() * 290,
        y = 262 + rnd() * 110;
      linha(x, y, x - 5, y + 15, rnd() < 0.25 ? AC : al([0.35, 0.55, 0.8][Math.floor(rnd() * 3)]), 2);
    }
    txt('Na chuva', 180, 424, fh(34), tx, 'center');
    txt(`${dist} km debaixo de chuva`, 180, 452, fb(14, 700), tx, 'center');
    txt(
      [c._cn.temp != null ? `${c._cn.temp} °C` : '', String(c._cn.chuva || '').toUpperCase()]
        .filter(Boolean)
        .join(' · '),
      181,
      474,
      fb(10),
      AC,
      'center',
      2.5,
    );
    const r2 = resumo(true);
    if (r2) txt(r2, 180, 500, fb(12.5, 700), al(0.9), 'center');
    marca(556);
  } else if (L === 'n_andares') {
    const n = cnAndares(c.elevacao_m),
      vis = Math.min(14, n),
      alt = 240,
      passoA = (alt - 22) / 14;
    caixa(56, 196, 94, alt, 6, placa, tx, 2.5);
    for (let a = 0; a < vis; a++)
      for (let j = 0; j < 4; j++) caixa(66 + j * 19, 418 - a * passoA, 11, 8.5, 1.5, a === vis - 1 ? AC : al(0.85));
    linha(40, 436, 320, 436, tx, 2.5);
    tracoP('M166,418 V214 m-6,8 l6,-8 l6,8', AC, 2.2);
    txt('SUBIDA', 186, 262, fb(10.5), al(0.85), 'left', 3);
    txt(String(n), 184, 322, fh(cabeF(String(n), fh, 54, 130)), tx, 'left');
    txt('ANDARES', 186, 346, fb(13), AC, 'left', 4);
    txt(`${Math.round(c.elevacao_m)} m de subida`, 186, 384, fb(13, 700), tx, 'left');
    txt('somados no percurso', 186, 402, fb(12, 600), al(0.8), 'left');
    const r2 = resumo();
    if (r2) txt(r2, 180, 486, fb(12.5, 700), al(0.9), 'center');
    marca();
  }
  ctx.restore();
}

/* ---------- aviso em slides: os cards novos de 2027 (#/novidade-cards) ---------- */
const NVC = {
  capitulo: ['Capítulo', 'Cada corrida do ano é um capítulo.'],
  globo: [
    'Sol no globo',
    'O globo no instante em que o sol nasceu ou se pôs na sua corrida, com os fusos e a linha entre a noite e o dia.',
  ],
  planilha: ['Planilha cumprida', 'O treino da planilha e o seu ritmo dentro da faixa pedida.'],
  podio: ['Meu pódio', 'Os seus três melhores tempos na distância.'],
  antes: ['Antes e agora', 'O ritmo da primeira vez naquela distância ao lado do de hoje.'],
  metade: ['Segunda metade mais forte', 'Para o dia em que você terminou mais rápido do que começou.'],
  mostrador: ['Mostrador', 'Um traço por quilômetro, mais forte onde você foi mais rápido.'],
  percurso: ['Percurso pelo ritmo', 'O desenho do percurso engrossa nos trechos mais fortes.'],
  constel: ['Constelação', 'O percurso vira constelação, uma estrela por quilômetro.'],
  semana: ['Semana da planilha', 'Um ponto para cada treino da semana.'],
  faltam: ['Faltam tantos dias', 'A contagem para a prova que está na sua planilha.'],
  mes: ['Mês fechado', 'O mês inteiro em um card, nos últimos dias dele.'],
  ano: ['Meu ano', 'Os quilômetros do ano, mês a mês.'],
  marco: ['Marco na Nexos', 'A corrida em que você cruza 100, 250, 500 ou 1.000 km.'],
  clube5: ['Clube das 5', 'Para quem larga antes das 6 da manhã.'],
  chuva: ['Na chuva', 'Para a corrida feita debaixo de chuva.'],
  andares: ['Subida em andares', 'A subida do percurso em andares de prédio.'],
  tenis: ['Meu tênis', 'A quilometragem do tênis que você usou.'],
  telem: ['Telemetria', 'Os números em letra de painel, como num visor.'],
  bilhete: ['Bilhete', 'A hora em que você saiu e a hora em que chegou.'],
  carimbo: ['Carimbo', 'A corrida carimbada com a data.'],
  creditos: ['Créditos', 'Os números como créditos de filme.'],
  pista: ['Na pista', 'A distância em voltas de pista.'],
  placa: ['Placa', 'A placa do quilômetro.'],
  etiquetas: ['Etiquetas', 'Para ir em cima da sua foto: os números em placas inclinadas, num canto.'],
  regua: ['Régua', 'Os números pendurados numa linha na lateral, com a foto quase toda livre.'],
  faixa: ['Faixa diagonal', 'Uma faixa cortada na diagonal no pé da foto, com a distância em letra grande.'],
};
const NVC_GRUPOS = [
  ['globo'],
  ['etiquetas', 'regua', 'faixa'],
  ['capitulo', 'planilha'],
  ['podio', 'antes'],
  ['metade', 'mostrador'],
  ['percurso', 'constel'],
  ['semana', 'faltam'],
  ['mes', 'ano'],
  ['marco', 'clube5'],
  ['chuva', 'andares'],
  ['tenis', 'telem'],
  ['bilhete', 'carimbo'],
  ['creditos', 'pista', 'placa'],
];
/* ---------- novidade ao abrir o app: os cards de 2027 chegaram ----------
   Aparece uma vez por aluno, na tela Hoje, a partir do dia da liberação (CN_DIA) e até 31 de janeiro. Mostra três dos
   modelos e onde eles ficam. Só conta como vista quando a pessoa fecha a janela (a marca vai para a conta, chave cards27). */
const CNV_LOCAL = 'nx-cards27-visto';
const CNV_FIM = new Date(2027, 1, 1).getTime();
/** decide se a novidade aparece agora (regra pura, para o teste) */
function cnvDeve(o) {
  return !!(
    o.aluno &&
    !o.demo &&
    o.agora >= o.inicio &&
    o.agora < o.fim &&
    !o.vistoConta &&
    !o.vistoLocal &&
    !o.aberta
  );
}
function cnNovidadeTalvez() {
  let local = null;
  try {
    local = store.get(CNV_LOCAL);
  } catch {}
  if (
    !cnvDeve({
      aluno: !!(S.user && S.me && !S.staff && !S.espiar),
      demo: !!window.NX_DEMO,
      agora: Date.now(),
      inicio: CN_DIA,
      fim: CNV_FIM,
      vistoConta: !!(S.me && (S.me.vistos || {}).cards27),
      vistoLocal: !!local,
      aberta: !!document.querySelector('.cnv-pop, .an-tela'),
    })
  )
    return false;
  try {
    cnNovidadeMostrar();
  } catch (e) {
    console.error(e);
    return false;
  }
  return true;
}
function cnNovidadeMostrar() {
  const total = Object.keys(NVC).length;
  const el = document.createElement('div');
  el.className = 'cnv-pop';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Novidade: cards novos para a sua corrida');
  el.innerHTML = `<div class="cnv-c">
    <button type="button" class="cnv-x" data-cnv="fechar" aria-label="Fechar">✕</button>
    <div class="cnv-leque" aria-hidden="true">${['constel', 'capitulo', 'globo'].map((k) => `<img src="/app/img/cards27/${k}.jpg" alt="" width="432" height="576">`).join('')}</div>
    <p class="cnv-sobre">Novidade no app</p>
    <h2>${total} cards novos para a sua corrida</h2>
    <div class="cnv-onde"><b>Onde ficam</b><div class="cnv-passos"><span>Termine a corrida</span><i>›</i><span>Toque em Compartilhar</span><i>›</i><span>Modelos 2027</span></div></div>
    <div class="cnv-bts"><button type="button" class="cnv-bt sec" data-cnv="fechar">Agora não</button><button type="button" class="cnv-bt" data-cnv="ver">Ver os modelos</button></div>
  </div>`;
  document.body.appendChild(el);
  const fechar = (ver) => {
    try {
      store.set(CNV_LOCAL, 1);
      n27Marcar('cards27');
    } catch (e) {
      console.error(e);
    }
    el.remove();
    if (ver) location.hash = '#/novidade-cards';
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cnv]');
    if (b) return fechar(b.dataset.cnv === 'ver');
    if (e.target === el) fechar(false);
  });
  const bt = el.querySelector('[data-cnv="ver"]');
  if (bt) bt.focus({ preventScroll: true });
}
function viewNovidadeCards() {
  const fig = (k) =>
    `<figure><img src="/app/img/cards27/${k}.jpg?v=2" alt="Card ${NVC[k][0]}" loading="lazy" width="432" height="576"><figcaption><b>${NVC[k][0]}</b><span>${NVC[k][1]}</span></figcaption></figure>`;
  const total = Object.keys(NVC).length;
  const ja = Date.now() >= CN_DIA;
  const slides = [
    `<section class="nvc-sl nvc-capa"><div class="nvc-leque"><img src="/app/img/cards27/constel.jpg" alt=""><img src="/app/img/cards27/globo.jpg" alt=""><img src="/app/img/cards27/capitulo.jpg" alt=""></div><p class="nvc-sobre">Novidade no app</p><h1>${total} cards novos para a sua corrida</h1><p class="nvc-lead">${ja ? 'Já estão na tela de compartilhar, em Modelos 2027.' : 'Chegam no dia 2 de janeiro, na tela de compartilhar.'}</p><p class="nvc-passe">Passe para o lado para ver</p></section>`,
    ...NVC_GRUPOS.map(
      (g) => `<section class="nvc-sl"><div class="nvc-g nvc-g${g.length}">${g.map(fig).join('')}</div></section>`,
    ),
    `<section class="nvc-sl nvc-fim"><p class="nvc-sobre">${ja ? 'Já no app' : 'A partir de'}</p><h1>${ja ? 'Modelos 2027' : '2 de janeiro'}</h1><p class="nvc-lead">Termine a corrida, toque em compartilhar e escolha Modelos 2027. Todos saem sem fundo, para pôr por cima da sua foto, em story ou em post.</p><p class="nvc-lead nvc-peq">Alguns só aparecem quando a corrida tem o dado que eles mostram, como o percurso gravado, o treino da planilha ou a chuva. Os modelos de 2026 continuam lá.</p><a class="btn" href="#/" style="margin-top:22px;align-self:flex-start">Voltar para a Hoje</a></section>`,
  ];
  $app.innerHTML = `<div class="nvc"><a class="nvc-x" href="#/" aria-label="Fechar">✕</a><div class="nvc-barras">${slides.map(() => '<i></i>').join('')}</div><div class="nvc-trilho" tabindex="0" aria-label="Cards novos">${slides.join('')}</div><div class="nvc-nav"><button type="button" data-nvc="-1">Voltar</button><button type="button" data-nvc="1">Avançar</button></div></div>`;
  const t = $app.querySelector('.nvc-trilho'),
    bs = [...$app.querySelectorAll('.nvc-barras i')],
    [ant, prox] = $app.querySelectorAll('.nvc-nav button');
  const n = bs.length,
    at = () => Math.round(t.scrollLeft / t.clientWidth),
    ir = (i) => t.scrollTo({ left: Math.max(0, Math.min(n - 1, i)) * t.clientWidth, behavior: 'smooth' });
  const pinta = () => {
    const i = at();
    bs.forEach((b, k) => b.classList.toggle('on', k <= i));
    ant.disabled = i === 0;
    prox.disabled = i === n - 1;
  };
  t.addEventListener('scroll', pinta, { passive: true });
  ant.onclick = () => ir(at() - 1);
  prox.onclick = () => ir(at() + 1);
  t.onkeydown = (e) => {
    if (e.key === 'ArrowRight') ir(at() + 1);
    if (e.key === 'ArrowLeft') ir(at() - 1);
  };
  pinta();
}
