/* ---------- Volume de corrida (equipe): quilômetros por semana da equipe e de cada aluno (#/volume) ---------- */

/* volume:puro:inicio — contas do volume (testadas em scripts/testes/volume.test.js) */
/** separa as corridas em semanas. corridas = [{ aluno_id, data, distancia_m }]; ini0 = começo (ms) da primeira semana;
    n = número de semanas. Devolve { porAluno: { id: [km, ...] }, equipe: [km, ...] } */
function volSemanas(corridas, ini0, n) {
  const porAluno = {},
    equipe = Array(n).fill(0);
  (corridas || []).forEach((c) => {
    if (!c || !(c.distancia_m > 0)) return;
    const i = Math.floor((Date.parse(c.data) - ini0) / (7 * 864e5));
    if (i < 0 || i >= n) return;
    const km = c.distancia_m / 1000;
    (porAluno[c.aluno_id] || (porAluno[c.aluno_id] = Array(n).fill(0)))[i] += km;
    equipe[i] += km;
  });
  return { porAluno, equipe };
}
/** resumo de um aluno. sem = km de cada semana, a última é a semana em andamento.
    media4 = média das 4 semanas completas mais recentes; ant4 = média das 4 anteriores a elas;
    var = variação entre as duas (em %), só quando as duas existem */
function volResumo(sem) {
  const n = sem.length,
    med = (a) => (a.length ? a.reduce((p, q) => p + q, 0) / a.length : 0);
  const rec = sem.slice(Math.max(0, n - 5), n - 1),
    ant = sem.slice(Math.max(0, n - 9), Math.max(0, n - 5));
  const media4 = med(rec),
    ant4 = med(ant);
  return {
    atual: sem[n - 1] || 0,
    media4,
    ant4,
    var: ant.length === 4 && ant4 >= 1 ? Math.round((media4 / ant4 - 1) * 100) : null,
    maior: Math.max(0, ...sem),
    total: sem.reduce((p, q) => p + q, 0),
  };
}
/* volume:puro:fim */

async function staffVolume() {
  if (!S.staff) return void (location.hash = '#/');
  loading();
  dockStaff();
  const st = S.cache.volSt || (S.cache.volSt = { n: 12, ord: 'media' });
  const n = st.n;
  const seg = inicioSemana(new Date());
  seg.setHours(0, 0, 0, 0);
  const ini0 = seg.getTime() - (n - 1) * 7 * 864e5;
  const [mem, corr] = await Promise.all([
    sb
      .from('nx_membros')
      .select('user_id,nome,foto_url,ativo,aprovacao,treinador_id,treinador_forca_id,treinador_corrida_id')
      .eq('org_id', S.org.id)
      .eq('papel', 'aluno')
      .order('nome')
      .then((r) => r.data || []),
    sb
      .from('nx_corridas')
      .select('aluno_id,data,distancia_m,tipo')
      .eq('org_id', S.org.id)
      .gte('data', new Date(ini0).toISOString())
      .limit(5000)
      .then(
        (r) => r.data || [],
        () => [],
      ),
  ]);
  const alunos = mem.filter(
    (m) => m.ativo && m.aprovacao !== 'pendente' && m.aprovacao !== 'recusado' && ehMeuAluno(m),
  );
  const ids = new Set(alunos.map((m) => m.user_id));
  // só corrida (rua, trilha e esteira); caminhada e pedal ficam fora do volume de corrida
  const V = volSemanas(
    corr.filter((c) => ids.has(c.aluno_id) && comDist(c) && ehCorrHist(c)),
    ini0,
    n,
  );
  const f1 = (v) => fmtNum(v, v >= 100 ? 0 : 1),
    semIni = (i) => new Date(ini0 + i * 7 * 864e5),
    rot = (i) => fmtCurto(isoDia(semIni(i)));
  const barras = (sem, cls = '') => {
    const mx = Math.max(1, ...sem);
    return `<div class="vol-bar ${cls}">${sem
      .map(
        (k, i) =>
          `<i class="${i === n - 1 ? 'hoje' : ''}${k ? '' : ' zero'}" style="height:${k ? Math.max(4, (k / mx) * 100) : 0}%" title="Semana de ${rot(i)}: ${f1(k)} km"></i>`,
      )
      .join('')}</div>`;
  };
  const linhas = alunos
    .map((m) => {
      const sem = V.porAluno[m.user_id] || Array(n).fill(0);
      return { m, sem, r: volResumo(sem) };
    })
    .filter((l) => l.r.total > 0);
  const semCorr = alunos.length - linhas.length;
  linhas.sort((a, b) =>
    st.ord === 'nome'
      ? a.m.nome.localeCompare(b.m.nome, 'pt')
      : st.ord === 'var'
        ? (b.r.var ?? -999) - (a.r.var ?? -999)
        : b.r.media4 - a.r.media4,
  );
  const E = volResumo(V.equipe);
  const varTxt = (v) =>
    v == null ? '' : `<span class="vol-var ${v > 0 ? 'sobe' : v < 0 ? 'desce' : ''}">${v > 0 ? '+' : ''}${v}%</span>`;
  $app.innerHTML = `<a class="back" href="#/">${I.back} Hoje</a><p class="eyebrow">Só a equipe vê</p><h1 class="h1">Volume de corrida</h1>
    <p class="small muted" style="margin-top:6px">Quilômetros de corrida por semana, de segunda a domingo. A última barra é a semana em andamento.</p>
    <div class="seg card-seg" id="vol-n" style="margin-top:12px">${[
      [8, '8 semanas'],
      [12, '12 semanas'],
      [24, '24 semanas'],
    ]
      .map(([v, l]) => `<button type="button" data-n="${v}" class="${v === n ? 'on' : ''}">${l}</button>`)
      .join('')}</div>
    <div class="card vol-eq"><div class="row between"><b class="small">Equipe inteira</b><span class="tiny dim">${linhas.length} ${linhas.length === 1 ? 'aluno correu' : 'alunos correram'} no período</span></div>
      ${barras(V.equipe, 'gde')}
      <div class="vol-eixo"><span>${rot(0)}</span><span>${rot(Math.floor((n - 1) / 2))}</span><span>${rot(n - 1)}</span></div>
      <div class="vol-nums"><div><span>Esta semana</span><b>${f1(E.atual)} km</b></div><div><span>Média das 4 últimas completas</span><b>${f1(E.media4)} km</b></div><div><span>Contra as 4 anteriores</span><b>${E.var == null ? '–' : (E.var > 0 ? '+' : '') + E.var + '%'}</b></div></div></div>
    <div class="section"><div class="section-h"><h2 class="h2">Por aluno</h2></div>
      <div class="seg card-seg" id="vol-ord">${[
        ['media', 'Maior volume'],
        ['var', 'Maior aumento'],
        ['nome', 'Nome'],
      ]
        .map(([v, l]) => `<button type="button" data-o="${v}" class="${v === st.ord ? 'on' : ''}">${l}</button>`)
        .join('')}</div>
      <div class="vol-lista">${
        linhas
          .map(
            (l) =>
              `<a class="card vol-al" href="#/laboratorio/dossie/${l.m.user_id}">${avAluno(l.m)}<div class="grow" style="min-width:0"><div class="row between" style="gap:8px"><b class="ellip">${esc(l.m.nome)}</b>${varTxt(l.r.var)}</div>${barras(l.sem)}<span class="small muted">Média de ${f1(l.r.media4)} km por semana · esta semana ${f1(l.r.atual)} km · maior semana ${f1(l.r.maior)} km</span></div></a>`,
          )
          .join('') || '<p class="small muted" style="margin-top:10px">Nenhuma corrida registrada no período.</p>'
      }</div>
      ${semCorr ? `<p class="tiny dim" style="margin-top:10px">${semCorr} ${semCorr === 1 ? 'aluno não tem' : 'alunos não têm'} corrida registrada no período e ${semCorr === 1 ? 'ficou' : 'ficaram'} fora da lista.</p>` : ''}
      <p class="tiny dim" style="margin-top:10px">A variação compara a média das 4 últimas semanas completas com a das 4 anteriores, e só aparece quando as duas existem. As barras de cada aluno usam a escala dele: a mais alta é a maior semana dele no período. Toque num aluno para abrir o dossiê.</p></div>`;
  $app.querySelector('#vol-n').onclick = (e) => {
    const b = e.target.closest('[data-n]');
    if (!b) return;
    st.n = +b.dataset.n;
    staffVolume();
  };
  $app.querySelector('#vol-ord').onclick = (e) => {
    const b = e.target.closest('[data-o]');
    if (!b) return;
    st.ord = b.dataset.o;
    staffVolume();
  };
}
