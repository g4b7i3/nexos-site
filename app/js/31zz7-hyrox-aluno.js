/* Nexos App · Seção Hyrox do aluno (dez/2026): a prova, o plano de prova (tempo de cada km e de cada estação), as
   estações com os pesos da categoria e os simulados, com a comparação parte a parte. Aparece só para quem a equipe
   ativou (linha em nx_hyrox). O ciclo de corrida de 12 semanas continua em 31zu-hyrox.js.

   Formato oficial: 8 × 1 km de corrida, cada um seguido de uma estação. Pesos por categoria conforme o regulamento
   publicado da temporada 2025/26 (Red Bull, visão geral dos pesos do Hyrox). A corrida passa da metade do tempo de
   prova e as transições (roxzone) ficam perto de 1/10 (análises de resultados de prova). */
'use strict';

// [nome, distância ou repetições, dica curta de técnica]
const HXA_EST = [
  [
    'SkiErg',
    '1000 m',
    'Puxe com o corpo inteiro: quadril e tronco descem juntos com os braços. Ritmo constante, sem sprint no começo.',
  ],
  [
    'Sled push',
    '50 m',
    'Braços quase estendidos, tronco inclinado e passos curtos e rápidos. Não pare no meio: recomeçar custa caro.',
  ],
  [
    'Sled pull',
    '50 m',
    'Corda puxada mão a mão com o corpo baixo e o peso para trás. Use as pernas e a corda arrumada ao lado.',
  ],
  [
    'Burpee com salto à frente',
    '80 m',
    'Ritmo que dá para manter até o fim. Salto curto e regular, peito no chão e levantar sem pausa.',
  ],
  [
    'Remo',
    '1000 m',
    'Pernas, tronco e braços, nessa ordem. Puxada longa, volta sem pressa; não force o ritmo do braço.',
  ],
  [
    "Farmer's carry",
    '200 m',
    'Pegada firme, ombros para trás e passos rápidos. Sem largar os pesos: cada parada custa segundos.',
  ],
  [
    'Afundo com sandbag',
    '100 m',
    'Saco apoiado nos ombros, joelho de trás encosta no chão e tronco em pé. Passos médios e constantes.',
  ],
  [
    'Wall balls',
    '100 repetições',
    'Agachamento completo e a bola sai com o impulso das pernas. Divida em blocos antes de cansar de vez.',
  ],
];
// pesos por categoria e sexo: [sled push, sled pull, farmer (cada mão), sandbag, wall ball] (com o trenó)
const HXA_PESOS = {
  'open-f': ['102 kg', '78 kg', '2 × 16 kg', '10 kg', '4 kg'],
  'open-m': ['152 kg', '103 kg', '2 × 24 kg', '20 kg', '6 kg'],
  'pro-f': ['152 kg', '103 kg', '2 × 24 kg', '20 kg', '6 kg'],
  'pro-m': ['202 kg', '153 kg', '2 × 32 kg', '30 kg', '9 kg'],
};
const HXA_CAT = { open: 'Open', pro: 'Pro', doubles: 'Duplas', relay: 'Revezamento' };
// 16 partes da prova, na ordem
const HXA_PARTES = HXA_EST.flatMap((e, i) => [`Corrida ${i + 1}`, e[0]]);
// divisão típica do tempo sem transições: corrida ~57%, estações ~43%; os kms ficam mais lentos no fim
const HXA_RUN_F = [0.96, 0.98, 1, 1, 1.01, 1.01, 1.03, 1.01];
const HXA_EST_F = [0.14, 0.1, 0.135, 0.13, 0.14, 0.06, 0.13, 0.165];
const HXA_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18h16M6 18V9l6-4 6 4v9"/><path d="M10 18v-4h4v4"/></svg>';

const hxaMMSS = (s) => {
  if (s == null || !isFinite(s)) return '–';
  s = Math.round(s);
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
};
// "1:25:00", "85:00" ou "5:20" viram segundos
const hxaSeg = (t) => {
  const p = String(t || '')
    .trim()
    .split(':')
    .map((x) => parseInt(x, 10));
  if (!p.length || p.some((x) => isNaN(x) || x < 0)) return null;
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : p[0] * 60;
};
const hxaSoma = (a) => a.reduce((x, y) => x + (+y || 0), 0);

async function hxaCarregar(alunoId) {
  const [cfg, sims] = await Promise.all([
    sb
      .from('nx_hyrox')
      .select('*')
      .eq('aluno_id', alunoId)
      .maybeSingle()
      .then(
        (r) => r.data,
        () => null,
      ),
    sb
      .from('nx_hyrox_simulados')
      .select('*')
      .eq('aluno_id', alunoId)
      .order('data', { ascending: false })
      .order('criado_em', { ascending: false })
      .limit(50)
      .then(
        (r) => r.data || [],
        () => [],
      ),
  ]);
  return { cfg, sims };
}
/** plano de prova: a meta dividida nas 16 partes e nas transições. Com simulado, usa a proporção dele (o jeito de
    correr do próprio aluno); sem, a divisão típica */
function hxaPlano(meta, sims) {
  if (!meta) return null;
  const base = (sims || []).find((s) => (s.partes || []).length === 16);
  if (base) {
    const tot = hxaSoma(base.partes) + (base.roxzone_s || 0);
    const k = meta / tot;
    return { partes: base.partes.map((x) => x * k), rox: (base.roxzone_s || 0) * k, deSimulado: base.data };
  }
  const rox = meta * 0.09,
    resto = meta - rox,
    run = resto * 0.57,
    est = resto - run;
  const fr = hxaSoma(HXA_RUN_F),
    fe = hxaSoma(HXA_EST_F);
  const partes = [];
  for (let i = 0; i < 8; i++) partes.push((run * HXA_RUN_F[i]) / fr, (est * HXA_EST_F[i]) / fe);
  return { partes, rox, deSimulado: null };
}
const hxaDias = (data) => (data ? Math.ceil((dia(data) - dia(hojeISO())) / 864e5) : null);

/** Hoje e Mais do aluno: a faixa da prova (só para quem tem a seção ativa) */
async function hxaFaixas(raiz) {
  if (S.staff || !raiz) return;
  const boxH = raiz.querySelector('#hx-hoje'),
    boxM = raiz.querySelector('#hx-mais');
  if (!boxH && !boxM) return;
  const { cfg } = await hxaCarregar(S.user.id);
  if (!cfg || !cfg.ativo) return;
  const d = hxaDias(cfg.prova_data);
  const prova =
    cfg.prova_data && d >= 0
      ? d === 0
        ? 'É hoje!'
        : `Faltam ${d} ${d === 1 ? 'dia' : 'dias'}`
      : 'Cadastre a sua prova';
  if (boxH)
    boxH.innerHTML = `<a class="hxa-faixa" href="#/hyrox"><span class="hxa-faixa-ic">${HXA_IC}</span><span class="grow"><b>Hyrox · ${esc(prova)}</b><small>${cfg.meta_s ? `Meta ${hxaMMSS(cfg.meta_s)} · ` : ''}plano de prova e simulados</small></span>${I.chev}</a>`;
  if (boxM)
    boxM.innerHTML = `<p class="sec-lbl">Hyrox</p><a class="hxa-banner" href="#/hyrox"><span class="hxa-faixa-ic">${HXA_IC}</span><span class="grow"><b>Hyrox Nexos</b><small>${esc(prova)} · plano de prova, estações e simulados</small></span>${I.chev}</a>`;
}

/** rotas: aluno #/hyrox[/plano|estacoes|simulados|novo|prova]; equipe #/hyrox/<aluno>[/...] */
async function viewHyrox(b, c) {
  const staff = S.staff;
  const alunoId = staff ? b : S.user.id;
  const sub = staff ? c : b;
  if (staff && !alunoId) return void (location.hash = '#/alunos');
  loading();
  const { cfg, sims } = await hxaCarregar(alunoId);
  let nome = '';
  if (staff) {
    const { data: m } = await sb.from('nx_membros').select('nome,sexo').eq('user_id', alunoId).maybeSingle();
    nome = (m && m.nome) || 'Aluno';
    if (!cfg) return hxaAtivar(alunoId, nome, m && m.sexo);
  } else if (!cfg || !cfg.ativo) return void (location.hash = '#/mais');
  const raiz = staff ? `#/hyrox/${alunoId}` : '#/hyrox';
  const volta = (tx = 'Hyrox') => `<a class="back" href="${raiz}">${I.back} ${tx}</a>`;
  if (sub === 'prova') return hxaProvaForm(cfg, raiz, volta);
  if (sub === 'plano') return hxaPlanoView(cfg, sims, raiz, volta);
  if (sub === 'estacoes') return hxaEstacoes(cfg, volta);
  if (sub === 'novo') return hxaNovo(cfg, alunoId, raiz, volta);
  if (sub === 'simulados') return hxaSimulados(cfg, sims, raiz, volta);
  if (sub === 'relogio' && staff) return hxaRelogio(cfg, alunoId, nome, raiz, volta);
  // início
  const d = hxaDias(cfg.prova_data);
  const ult = sims[0];
  $app.innerHTML = `<a class="back" href="${staff ? '#/aluno/' + alunoId : '#/mais'}">${I.back} ${staff ? esc(firstName(nome)) : 'Mais'}</a>
    <div class="hxa-hero"><small>${staff ? esc(nome.toUpperCase()) : 'MINHA PROVA'}</small><h1>${esc(cfg.prova_nome || 'Hyrox')} · ${HXA_CAT[cfg.categoria] || 'Open'}</h1>
      ${
        cfg.prova_data && d >= 0
          ? `<div class="hxa-cd"><div><b>${d}</b><span>${d === 1 ? 'dia' : 'dias'}</span></div><div><b>${Math.floor(d / 7)}</b><span>semanas</span></div><div><b>${fmtDia(cfg.prova_data)}</b><span>data da prova</span></div></div>`
          : '<p class="small" style="margin-top:10px;opacity:.85">Ainda sem data de prova.</p>'
      }
      <a class="hxa-meta" href="${raiz}/prova"><span>Meta de tempo</span><b>${cfg.meta_s ? hxaMMSS(cfg.meta_s) : 'Definir'}</b></a></div>
    <div class="hxa-grade">
      <a class="hxa-it" href="${raiz}/plano"><i>${I.clock || '⏱'}</i><b>Plano de prova</b><span>Tempo de cada km e de cada estação</span></a>
      <a class="hxa-it" href="${raiz}/estacoes"><i>8</i><b>Estações</b><span>Técnica e pesos da categoria</span></a>
      <a class="hxa-it" href="${raiz}/simulados"><i>${I.chart || '↗'}</i><b>Simulados</b><span>${sims.length ? `${sims.length} ${sims.length === 1 ? 'registrado' : 'registrados'}` : 'Registre e compare cada parte'}</span></a>
      <a class="hxa-it" href="${raiz}/prova"><i>${I.flag || '⚑'}</i><b>Minha prova</b><span>Data, categoria e meta</span></a>
    </div>
    ${
      ult
        ? `<a class="card tap hxa-ult" href="${raiz}/simulados"><span class="small muted">Último ${ult.tipo === 'prova' ? 'resultado de prova' : 'simulado'} · ${fmtDia(ult.data)}</span><b>${hxaMMSS(hxaSoma(ult.partes) + (ult.roxzone_s || 0))}</b></a>`
        : ''
    }
    ${staff ? `<a class="btn block" href="${raiz}/relogio" style="margin-top:14px">${RELOGIO_IC} Mandar simulado para o relógio</a><div id="hxa-env"></div>` : ''}
    <a class="btn ${staff ? 'ghost ' : ''}block" href="${raiz}/novo" style="margin-top:${staff ? 10 : 14}px">${I.plus} Registrar ${staff ? 'tempos à mão' : 'simulado'}</a>
    ${staff ? `<button class="btn ghost block sm" id="hxa-desat" style="margin-top:10px">${cfg.ativo ? 'Esconder a seção Hyrox do aluno' : 'Mostrar a seção Hyrox para o aluno'}</button>` : ''}`;
  if (staff) hxaEnviados(alunoId);
  const bd = document.getElementById('hxa-desat');
  if (bd)
    bd.onclick = async () => {
      const { error } = await sb.from('nx_hyrox').update({ ativo: !cfg.ativo }).eq('aluno_id', alunoId);
      if (error) return toast('Não foi possível salvar.', true);
      toast(cfg.ativo ? 'A seção não aparece mais para o aluno.' : 'A seção Hyrox aparece para o aluno.');
      viewHyrox(b, c);
    };
}
/* ---------- simulado pelo relógio: a equipe manda, o aluno faz e os tempos voltam sozinhos ----------
   Treino com 16 partes que terminam no botão de volta (8 corridas e 8 estações, na ordem da prova). Quando a atividade
   chega do Garmin, o banco (gatilho nx_corridas_hyrox) separa as 16 voltas em nx_hyrox_simulados e a função do Garmin
   avisa o aluno e a equipe. */
function hxaEstrutura(paces, perfil) {
  return HXA_EST.flatMap(([n, dist], i) => {
    const [v, u] = dist.split(' ');
    const pc = paces && paces[i] > 0 ? Math.round(paces[i]) : null;
    return [
      pc
        ? { k: 'co', v: 1, med: 'km', z: zonaDoRitmo(pc, perfil), pc, bt: 1 }
        : { k: 'co', v: 1, med: 'km', z: 'limiar', bt: 1 },
      { k: 'es', v: +v, med: u === 'm' ? 'm' : 'rep', z: 'rec', t: n, bt: 1 },
    ];
  });
}
// ritmos das 8 corridas de um treino já montado (para editar)
const hxaPacesDe = (est) => (est || []).filter((x) => x.k === 'co').map((x) => (x.pc > 0 ? x.pc : null));
const HXA_TREINO_DESC =
  'Aperte o botão de volta ao terminar cada parte: 8 corridas de 1 km e 8 estações, na ordem da prova. A troca entre uma e outra conta junto da corrida. Os tempos de cada parte chegam sozinhos na seção Hyrox.';
async function hxaEnviados(alunoId) {
  const box = document.getElementById('hxa-env');
  if (!box) return;
  const { data } = await sb
    .from('nx_plano_corrida')
    .select('id,data,titulo,hyrox,estrutura,garmin_workout_id,garmin_erro')
    .eq('aluno_id', alunoId)
    .not('hyrox', 'is', null)
    .gte('data', hojeISO())
    .order('data');
  if (!data || !data.length) return;
  box.innerHTML = `<div class="card hxa-env">${data
    .map(
      (p, i) =>
        `<button type="button" class="hxa-env-it" data-i="${i}"><span>${esc(p.titulo)} · ${fmtDia(p.data)}<small>Editar ritmos e dia</small></span><b class="${p.garmin_workout_id ? 'ok' : p.garmin_erro ? 'erro' : ''}">${p.garmin_workout_id ? 'No relógio' : p.garmin_erro ? 'Não foi' : 'Aguardando'}</b></button>`,
    )
    .join('')}</div>`;
  box.querySelectorAll('[data-i]').forEach(
    (bt) =>
      (bt.onclick = () => {
        S.cache.hxaEditar = data[+bt.dataset.i];
        location.hash = `#/hyrox/${alunoId}/relogio`;
      }),
  );
}
async function hxaRelogio(cfg, alunoId, nome, raiz, volta) {
  const [{ data: m }, { data: g }] = await Promise.all([
    sb.from('nx_membros').select('corrida,nascimento').eq('user_id', alunoId).eq('papel', 'aluno').maybeSingle(),
    sb.from('nx_integracoes').select('id').eq('user_id', alunoId).eq('provedor', 'garmin').maybeSingle(),
  ]);
  const ehProva = cfg.prova_data && cfg.prova_data >= hojeISO();
  const perfil = perfilCorrida(m);
  // editando um que já foi: abre com o dia e os ritmos dele; novo: os ritmos do plano de prova, se houver meta
  const ed = S.cache.hxaEditar || null;
  S.cache.hxaEditar = null;
  const plProva = hxaPlano(cfg.meta_s, (await hxaCarregar(alunoId)).sims);
  const paces0 = ed ? hxaPacesDe(ed.estrutura) : plProva ? plProva.partes.filter((_, i) => i % 2 === 0) : [];
  const pTxt = (x) => (x > 0 ? hxaMMSS(x) : '');
  $app.innerHTML = `${volta()}<h1 class="h1" style="margin-top:6px">Mandar para o relógio</h1>
    <p class="small muted" style="margin-top:6px">${esc(firstName(nome))} recebe no relógio um treino com as 16 partes da prova. Em cada uma, aperta o botão de volta ao terminar. Quando a atividade chegar, os tempos entram sozinhos em Simulados e vocês dois recebem o aviso.</p>
    ${g ? '' : `<div class="hxa-alerta" style="margin-top:12px"><b>Sem Garmin conectado</b><span>${esc(firstName(nome))} precisa conectar o Garmin no app antes. O treino fica salvo na planilha e vai para o relógio assim que conectar.</span></div>`}
    <form class="card" id="hxa-r" style="margin-top:14px" autocomplete="off">
      <div class="tar-campos">
        <label class="field" style="flex:1"><span>Dia</span><input class="input" type="date" name="data" min="${hojeISO()}" value="${ed ? ed.data : hojeISO()}" required></label>
        <label class="field" style="flex:1"><span>É</span><select class="input" name="tipo"><option value="simulado">Simulado</option><option value="prova" ${(ed ? ed.hyrox === 'prova' : ehProva && cfg.prova_data === hojeISO()) ? 'selected' : ''}>A prova</option></select></label>
      </div>
      <p class="sec-lbl" style="margin-top:6px">Ritmo das corridas</p>
      <label class="hxa-r-todos"><span>Todos os km</span><input class="input sm" name="ptodos" inputmode="numeric" placeholder="5:20"><em>/km</em></label>
      <p class="tiny dim">${plProva && !ed ? 'Já vem com os ritmos do plano de prova. ' : ''}Mude qualquer km. Km em branco vai sem ritmo, pela sensação (Z4 limiar), sem alerta no relógio.</p>
      <div class="hxa-r-lista">${HXA_PARTES.map((p, i) =>
        i % 2
          ? `<div class="hxa-r-est">${esc(p)} · ${HXA_EST[(i - 1) / 2][1]}</div>`
          : `<label class="hxa-r-km"><span>${esc(p)} · 1 km</span><input class="input sm" name="pk${i / 2}" inputmode="numeric" placeholder="–" value="${pTxt(paces0[i / 2])}"><em>/km</em></label>`,
      ).join('')}</div>
      <div class="hxa-tot"><span>Corrida (8 km)</span><b id="hxa-r-tot">–</b></div>
      <button class="btn block" type="submit">${ed ? 'Salvar e mandar de novo' : 'Mandar'}</button>
    </form>`;
  const f = document.getElementById('hxa-r');
  f.data.onchange = () => {
    if (cfg.prova_data && f.data.value === cfg.prova_data) f.tipo.value = 'prova';
  };
  const lerPaces = () =>
    [0, 1, 2, 3, 4, 5, 6, 7].map((k) => (f[`pk${k}`].value.trim() ? hxaSeg(f[`pk${k}`].value) : null));
  const somar = () => {
    const ps = lerPaces();
    document.getElementById('hxa-r-tot').textContent = ps.some((x) => x)
      ? `${hxaMMSS(hxaSoma(ps.filter((x) => x)))}${ps.every((x) => x) ? '' : ' (só os km com ritmo)'}`
      : '–';
  };
  f.ptodos.oninput = () => {
    for (let k = 0; k < 8; k++) f[`pk${k}`].value = f.ptodos.value;
    somar();
  };
  f.querySelectorAll('[name^=pk]').forEach((x) => (x.oninput = somar));
  somar();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const paces = lerPaces();
    if (paces.some((x) => x != null && !(x >= 150 && x <= 900)))
      return toast('Confira os ritmos: minutos e segundos por km, como 5:20.', true);
    const bt = f.querySelector('button[type=submit]');
    bt.disabled = true;
    const tipo = f.tipo.value;
    const row = {
      org_id: S.org.id,
      aluno_id: alunoId,
      data: f.data.value || hojeISO(),
      tipo: 'ritmo',
      titulo: tipo === 'prova' ? 'Prova Hyrox' : 'Simulado Hyrox',
      zona: 'limiar',
      distancia_km: 8,
      estrutura: hxaEstrutura(paces, perfil),
      descricao: HXA_TREINO_DESC,
      liberado: true,
      hyrox: tipo,
      criado_por: S.user.id,
    };
    const { data: pl, error } = ed
      ? await sb.from('nx_plano_corrida').update(row).eq('id', ed.id).select().single()
      : await sb.from('nx_plano_corrida').insert(row).select().single();
    if (error) {
      bt.disabled = false;
      return toast('Não foi possível salvar.', true);
    }
    if (!g) {
      toast('Salvo na planilha. Vai para o relógio quando o Garmin for conectado.');
      return void (location.hash = raiz);
    }
    try {
      const r = await enviarGarmin(alunoId, [pl], perfil);
      if (r.enviados) toast(`Enviado ao ${nomeRelogio(r)} de ${firstName(nome)}.`);
      else
        toast(
          r.sem_permissao
            ? 'O Garmin não deu permissão de treinos. Peça para reconectar.'
            : 'Salvo, mas o envio ao relógio falhou. Tente de novo pela planilha.',
          true,
        );
    } catch {
      toast('Salvo, mas o envio ao relógio falhou. Tente de novo pela planilha.', true);
    }
    location.hash = raiz;
  };
}
// equipe: ativa a seção para o aluno
function hxaAtivar(alunoId, nome, sexo) {
  $app.innerHTML = `<a class="back" href="#/aluno/${alunoId}">${I.back} ${esc(firstName(nome))}</a>
    <h1 class="h1" style="margin-top:6px">Hyrox</h1>
    <p class="small muted" style="margin-top:6px">Ative para ${esc(firstName(nome))} ver no app a seção Hyrox: a prova, o plano de prova, as estações com os pesos da categoria e os simulados. A corrida e a musculação continuam como estão.</p>
    <button class="btn block" id="hxa-on" style="margin-top:16px">Ativar a seção Hyrox</button>`;
  document.getElementById('hxa-on').onclick = async (e) => {
    e.target.disabled = true;
    const { error } = await sb.from('nx_hyrox').insert({
      aluno_id: alunoId,
      org_id: S.org.id,
      sexo: sexo === 'M' ? 'm' : sexo === 'F' ? 'f' : null,
    });
    if (error) {
      e.target.disabled = false;
      return toast('Não foi possível ativar.', true);
    }
    toast('Seção Hyrox ativada.');
    location.hash = `#/hyrox/${alunoId}/prova`;
  };
}
function hxaProvaForm(cfg, raiz, volta) {
  $app.innerHTML = `${volta()}<h1 class="h1" style="margin-top:6px">Minha prova</h1>
    <form class="card" id="hxa-f" style="margin-top:14px" autocomplete="off">
      <label class="field"><span>Prova</span><input class="input" name="nome" maxlength="80" placeholder="Ex.: Hyrox Rio de Janeiro" value="${esc(cfg.prova_nome || '')}"></label>
      <label class="field"><span>Data</span><input class="input" type="date" name="data" value="${cfg.prova_data || ''}"></label>
      <div class="tar-campos">
        <label class="field" style="flex:1"><span>Categoria</span><select class="input" name="cat">${Object.entries(
          HXA_CAT,
        )
          .map(([k, l]) => `<option value="${k}" ${cfg.categoria === k ? 'selected' : ''}>${l}</option>`)
          .join('')}</select></label>
        <label class="field" style="flex:1"><span>Pesos de</span><select class="input" name="sexo"><option value="f" ${cfg.sexo === 'f' ? 'selected' : ''}>Mulheres</option><option value="m" ${cfg.sexo === 'm' ? 'selected' : ''}>Homens</option></select></label>
      </div>
      <label class="field"><span>Meta de tempo (h:mm:ss)</span><input class="input" name="meta" inputmode="numeric" placeholder="1:25:00" value="${cfg.meta_s ? hxaMMSS(cfg.meta_s) : ''}"></label>
      <button class="btn block" type="submit">Salvar</button>
    </form>`;
  document.getElementById('hxa-f').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const meta = f.meta.value.trim() ? hxaSeg(f.meta.value) : null;
    if (f.meta.value.trim() && !(meta >= 1800 && meta <= 14400))
      return toast('A meta fica entre 30 min e 4 h. Escreva assim: 1:25:00.', true);
    const { error } = await sb
      .from('nx_hyrox')
      .update({
        prova_nome: f.nome.value.trim() || null,
        prova_data: f.data.value || null,
        categoria: f.cat.value,
        sexo: f.sexo.value,
        meta_s: meta,
        atualizado_em: new Date().toISOString(),
      })
      .eq('aluno_id', cfg.aluno_id);
    if (error) return toast('Não foi possível salvar.', true);
    toast('Prova salva.');
    location.hash = raiz;
  };
}
function hxaPlanoView(cfg, sims, raiz, volta) {
  const pl = hxaPlano(cfg.meta_s, sims);
  if (!pl) {
    $app.innerHTML = `${volta()}<h1 class="h1" style="margin-top:6px">Plano de prova</h1><div class="empty" style="margin-top:14px"><div class="h3">Defina a meta de tempo</div><p class="small">O plano divide a meta em cada km e cada estação.</p><a class="btn" href="${raiz}/prova" style="margin-top:10px">Definir a meta</a></div>`;
    return;
  }
  const runs = pl.partes.filter((_, i) => i % 2 === 0);
  const ritmo = hxaSoma(runs) / 8;
  $app.innerHTML = `${volta()}<h1 class="h1" style="margin-top:6px">Plano de prova</h1>
    <p class="small muted" style="margin-top:6px">${pl.deSimulado ? `A meta dividida no mesmo jeito do seu simulado de ${fmtDia(pl.deSimulado)}.` : 'A meta dividida no jeito típico de prova. Com um simulado registrado, o plano passa a seguir o seu jeito de correr.'}</p>
    <div class="hxa-alvo"><div class="on"><span>Meta</span><b>${hxaMMSS(cfg.meta_s)}</b></div><div><span>Ritmo dos kms</span><b>${hxaMMSS(ritmo)}/km</b></div><div><span>Transições</span><b>${hxaMMSS(pl.rox)}</b></div></div>
    <div class="hxa-linha">${pl.partes
      .map((t, i) => {
        const est = i % 2 === 1,
          e = HXA_EST[(i - 1) / 2];
        return `<div class="hxa-seg ${est ? 'est' : ''}"><span>${esc(HXA_PARTES[i])}${est ? ` <em>${e[1]}</em>` : ''}</span><b>${hxaMMSS(t)}</b></div>`;
      })
      .join('')}</div>
    <div class="hxa-tot"><span>Total com transições</span><b>${hxaMMSS(hxaSoma(pl.partes) + pl.rox)}</b></div>`;
}
function hxaEstacoes(cfg, volta) {
  const ps = HXA_PESOS[`${cfg.categoria === 'pro' ? 'pro' : 'open'}-${cfg.sexo === 'm' ? 'm' : 'f'}`];
  const pesoDe = [null, ps[0], ps[1], null, null, ps[2], ps[3], ps[4]];
  $app.innerHTML = `${volta()}<h1 class="h1" style="margin-top:6px">Estações</h1>
    <p class="small muted" style="margin-top:6px">Pesos da categoria ${HXA_CAT[cfg.categoria] || 'Open'}, ${cfg.sexo === 'm' ? 'homens' : 'mulheres'}${cfg.categoria === 'doubles' || cfg.categoria === 'relay' ? ' (nas duplas e no revezamento os pesos seguem a divisão escolhida na inscrição)' : ''}. Os trenós já contam com o peso do próprio trenó.</p>
    <div class="stack" style="margin-top:12px">${HXA_EST.map(
      ([n, dist, dica], i) =>
        `<div class="card hxa-est"><div class="row between"><b>${i + 1}. ${esc(n)}</b><span class="tag">${dist}${pesoDe[i] ? ` · ${pesoDe[i]}` : ''}</span></div><p class="small muted" style="margin-top:6px">${esc(dica)}</p></div>`,
    ).join('')}</div>`;
}
function hxaNovo(cfg, alunoId, raiz, volta) {
  $app.innerHTML = `${volta()}<h1 class="h1" style="margin-top:6px">Registrar simulado</h1>
    <p class="small muted" style="margin-top:6px">Escreva o tempo de cada parte em minutos e segundos, como 5:12. A troca de uma estação para a corrida pode ir no campo de transições ou junto da estação.</p>
    <form id="hxa-n" autocomplete="off" style="margin-top:12px">
      <div class="card"><div class="tar-campos">
        <label class="field" style="flex:1"><span>Data</span><input class="input" type="date" name="data" value="${hojeISO()}"></label>
        <label class="field" style="flex:1"><span>Tipo</span><select class="input" name="tipo"><option value="simulado">Simulado</option><option value="prova">Prova oficial</option></select></label>
      </div></div>
      <div class="card hxa-campos" style="margin-top:10px">${HXA_PARTES.map(
        (p, i) =>
          `<label class="hxa-campo ${i % 2 ? 'est' : ''}"><span>${esc(p)}</span><input class="input sm" name="p${i}" inputmode="numeric" placeholder="${i % 2 ? '4:30' : '5:10'}" required></label>`,
      ).join('')}
        <label class="hxa-campo"><span>Transições (total)</span><input class="input sm" name="rox" inputmode="numeric" placeholder="0:00"></label></div>
      <label class="field" style="margin-top:10px"><span>Como foi (opcional)</span><textarea class="input" name="obs" rows="2" maxlength="400"></textarea></label>
      <div class="hxa-tot"><span>Total</span><b id="hxa-total">–</b></div>
      <button class="btn block" type="submit" style="margin-top:10px">Salvar</button>
    </form>`;
  const f = document.getElementById('hxa-n');
  const ler = () => HXA_PARTES.map((_, i) => hxaSeg(f[`p${i}`].value));
  f.oninput = () => {
    const ps = ler();
    const tot = hxaSoma(ps.filter((x) => x)) + (hxaSeg(f.rox.value) || 0);
    document.getElementById('hxa-total').textContent = tot ? hxaMMSS(tot) : '–';
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const ps = ler();
    if (ps.some((x) => !x || x > 3600))
      return toast('Confira os tempos: cada parte em minutos e segundos, como 5:12.', true);
    const bt = f.querySelector('button[type=submit]');
    bt.disabled = true;
    const { error } = await sb.from('nx_hyrox_simulados').insert({
      org_id: S.org.id,
      aluno_id: alunoId,
      data: f.data.value || hojeISO(),
      tipo: f.tipo.value,
      partes: ps,
      roxzone_s: hxaSeg(f.rox.value) || 0,
      obs: f.obs.value.trim() || null,
    });
    if (error) {
      bt.disabled = false;
      return toast('Não foi possível salvar.', true);
    }
    toast('Simulado salvo.');
    location.hash = raiz + '/simulados';
  };
}
function hxaSimulados(cfg, sims, raiz, volta) {
  if (!sims.length) {
    $app.innerHTML = `${volta()}<h1 class="h1" style="margin-top:6px">Simulados</h1><div class="empty" style="margin-top:14px"><div class="h3">Nenhum simulado ainda</div><p class="small">Registre o tempo de cada parte para comparar a evolução.</p><a class="btn" href="${raiz}/novo" style="margin-top:10px">Registrar simulado</a></div>`;
    return;
  }
  const [a, b] = sims;
  const tot = (s) => hxaSoma(s.partes) + (s.roxzone_s || 0);
  // grupos para comparar: kms 1 a 4, kms 5 a 8 e cada estação
  const grupos = (s) => [
    ['Kms 1 a 4', s.partes[0] + s.partes[2] + s.partes[4] + s.partes[6]],
    ['Kms 5 a 8', s.partes[8] + s.partes[10] + s.partes[12] + s.partes[14]],
    ...HXA_EST.map((e, i) => [e[0], s.partes[2 * i + 1]]),
    ['Transições', s.roxzone_s || 0],
  ];
  const ga = grupos(a),
    gb = b ? grupos(b) : null;
  const max = Math.max(...ga.map((g) => g[1]), ...(gb ? gb.map((g) => g[1]) : []));
  const piores = gb
    ? ga
        .map((g, i) => [g[0], g[1] - gb[i][1]])
        .filter((x) => x[1] > 0)
        .sort((x, y) => y[1] - x[1])
    : [];
  const pl = hxaPlano(cfg.meta_s, sims);
  const longe =
    !gb && pl
      ? HXA_PARTES.map((p, i) => [p, a.partes[i] - pl.partes[i]])
          .sort((x, y) => y[1] - x[1])
          .slice(0, 2)
      : [];
  $app.innerHTML = `${volta()}<h1 class="h1" style="margin-top:6px">Simulados</h1>
    <p class="small muted" style="margin-top:6px">${b ? `${a.tipo === 'prova' ? 'Prova' : 'Simulado'} de ${fmtDia(a.data)} comparado ao de ${fmtDia(b.data)}.` : `${a.tipo === 'prova' ? 'Prova' : 'Simulado'} de ${fmtDia(a.data)}.`}</p>
    <div class="hxa-alvo">${b ? `<div><span>${fmtDia(b.data)}</span><b>${hxaMMSS(tot(b))}</b></div>` : ''}<div class="on"><span>${fmtDia(a.data)}</span><b>${hxaMMSS(tot(a))}</b></div>${b ? `<div class="${tot(a) <= tot(b) ? 'ganho' : 'perda'}"><span>${tot(a) <= tot(b) ? 'Ganho' : 'Diferença'}</span><b>${tot(a) <= tot(b) ? '−' : '+'}${hxaMMSS(Math.abs(tot(a) - tot(b)))}</b></div>` : cfg.meta_s ? `<div><span>Meta</span><b>${hxaMMSS(cfg.meta_s)}</b></div>` : ''}</div>
    <div class="hxa-bars">${ga
      .map((g, i) => {
        const d = gb ? g[1] - gb[i][1] : 0;
        return `<div class="hxa-bar ${d > 0 ? 'pior' : ''}"><span>${esc(g[0])}</span><div class="tr">${gb ? `<i class="a" style="width:${((gb[i][1] / max) * 100).toFixed(1)}%"></i>` : ''}<i class="b" style="width:${((g[1] / max) * 100).toFixed(1)}%"></i></div><em>${gb ? (d > 0 ? '+' : d < 0 ? '−' : '') + hxaMMSS(Math.abs(d)) : hxaMMSS(g[1])}</em></div>`;
      })
      .join('')}</div>
    ${
      piores.length
        ? `<div class="hxa-alerta"><b>Onde focar agora</b><span>${esc(
            piores
              .slice(0, 2)
              .map((x) => x[0])
              .join(' e '),
          )} ${piores.length === 1 ? 'piorou' : 'pioraram'} em relação ao simulado anterior.</span></div>`
        : gb
          ? '<div class="hxa-alerta ok"><b>Melhorou em todas as partes</b><span>Bom sinal de que o treino está no caminho certo.</span></div>'
          : longe.length && longe[0][1] > 0
            ? `<div class="hxa-alerta"><b>Mais longe da meta</b><span>${esc(longe.map((x) => x[0]).join(' e '))}, comparando com o plano de prova.</span></div>`
            : ''
    }
    <a class="btn block" href="${raiz}/novo" style="margin-top:14px">${I.plus} Registrar simulado</a>
    <p class="sec-lbl" style="margin-top:18px">Todos</p>
    <div class="stack">${sims
      .map(
        (s) =>
          `<div class="card hxa-lin" data-id="${s.id}"><div class="grow"><b>${hxaMMSS(tot(s))}</b><div class="small muted">${s.tipo === 'prova' ? 'Prova oficial' : 'Simulado'} · ${fmtDia(s.data)}${s.obs ? ` · ${esc(s.obs)}` : ''}</div>${s.corrida_id ? `<a class="small link-btn" href="#/corrida/${s.corrida_id}">Ver a atividade</a>` : ''}</div><button class="icon-btn sm" data-apagar aria-label="Apagar">×</button></div>`,
      )
      .join('')}</div>`;
  $app.querySelectorAll('.hxa-lin [data-apagar]').forEach(
    (bt) =>
      (bt.onclick = async () => {
        const id = bt.closest('[data-id]').dataset.id;
        if (!confirm('Apagar este registro?')) return;
        const { error } = await sb.from('nx_hyrox_simulados').delete().eq('id', id);
        if (error) return toast('Não foi possível apagar.', true);
        location.hash = raiz + '/simulados';
        viewHyrox(...location.hash.replace(/^#\/?/, '').split('/').slice(1, 3));
      }),
  );
}
