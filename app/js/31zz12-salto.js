/* Nexos App · Salto vertical (CMJ) por vídeo
   Método dos apps validados contra plataforma de força (My Jump e My Jump Lab): altura pelo tempo de voo,
   h = g·t²/8, com decolagem e pouso achados quadro a quadro (o app sugere, a pessoa confere e ajusta).
   A partir da altura: velocidade de decolagem (g·t/2), potência pico pela equação de Sayers (1999),
   força, velocidade e potência médias da impulsão pelo método de Samozino (2008) e RSI modificado
   (altura / tempo até decolar), como nas plataformas de força. A pose do corpo vem do mesmo detector da
   análise da corrida (31p-passada.js). Os arquivos de app/js dividem o mesmo escopo e carregam em ordem. */
'use strict';

/* cmj:puro:inicio (contas conferidas por scripts/testes/cmj.test.js) */
const SL_G = 9.81;
// altura do salto (m) pelo tempo de voo (s)
const slAltura = (t) => (SL_G * t * t) / 8;
// velocidade na decolagem (m/s)
const slVelDec = (t) => (SL_G * t) / 2;
// potência pico (W), equação de Sayers et al. 1999, com a altura em cm e a massa em kg
const slSayers = (hcm, kg) => 60.7 * hcm + 45.3 * kg - 2055;
// força, velocidade e potência médias da fase de impulsão (Samozino et al. 2008); h e hpo em metros
function slSamozino(h, hpo, kg) {
  if (!(h > 0 && hpo > 0 && kg > 0)) return null;
  const F = kg * SL_G * (h / hpo + 1);
  const V = Math.sqrt((SL_G * h) / 2);
  return { F, V, P: F * V, Fkg: F / kg, Pkg: (F * V) / kg };
}
// margem da altura (cm) por errar um quadro na decolagem ou no pouso
const slMargem = (t, fps) =>
  fps > 0 ? ((slAltura(t + 1 / fps) - slAltura(Math.max(0, t - 1 / fps))) / 2) * 100 : null;
const slMed = (a) => {
  const b = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y);
  if (!b.length) return null;
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};
const slPct = (a, q) => {
  const b = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y);
  if (!b.length) return null;
  return b[Math.min(b.length - 1, Math.max(0, Math.round(q * (b.length - 1))))];
};
// pontos usados (MediaPipe): 11/12 ombros, 23/24 quadris, 25/26 joelhos, 27/28 tornozelos, 29/30 calcanhares, 31/32 pontas dos pés
const slVis = (p, k) => p && p[k] && (p[k][2] == null || p[k][2] >= 0.5);
function slPeY(p) {
  // ponta do pé primeiro: é a última parte a sair do chão e a primeira a tocar
  const ks = [31, 32].filter((k) => slVis(p, k));
  if (ks.length) return ks.reduce((s, k) => s + p[k][1], 0) / ks.length;
  const ks2 = [29, 30, 27, 28].filter((k) => slVis(p, k));
  return ks2.length ? ks2.reduce((s, k) => s + p[k][1], 0) / ks2.length : null;
}
function slQuadrilY(p) {
  const ks = [23, 24].filter((k) => slVis(p, k));
  return ks.length ? ks.reduce((s, k) => s + p[k][1], 0) / ks.length : null;
}
function slAngJoelho(p, lado) {
  const [q, j, t] = lado === 'E' ? [23, 25, 27] : [24, 26, 28];
  if (!slVis(p, q) || !slVis(p, j) || !slVis(p, t)) return null;
  const a = [p[q][0] - p[j][0], p[q][1] - p[j][1]],
    b = [p[t][0] - p[j][0], p[t][1] - p[j][1]];
  const c = (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b) || 1);
  return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
}
// vista de lado: quadris quase um atrás do outro (de frente o ângulo do joelho não vale)
function slDeLado(p, L) {
  return slVis(p, 23) && slVis(p, 24) && Math.abs(p[23][0] - p[24][0]) < 0.12 * L;
}
// tamanho do corpo no vídeo (px): ombro ao tornozelo, mediana
function slTamanho(fr) {
  return slMed(
    fr.map((f) => {
      const p = f.p;
      if (!p) return null;
      const o = [11, 12].filter((k) => slVis(p, k)),
        t = [27, 28].filter((k) => slVis(p, k));
      if (!o.length || !t.length) return null;
      return t.reduce((s, k) => s + p[k][1], 0) / t.length - o.reduce((s, k) => s + p[k][1], 0) / o.length;
    }),
  );
}
/* acha os saltos: trechos com a ponta do pé acima do chão. fr = [{t, p}] em ordem de tempo.
   Convenção dos apps validados: decolagem = primeiro quadro com os pés no ar; pouso = primeiro quadro tocando o chão. */
function slDetectar(fr) {
  const L = slTamanho(fr);
  if (!L || L < 40) return { L: null, saltos: [] };
  const pe = fr.map((f) => slPeY(f.p)),
    qd = fr.map((f) => slQuadrilY(f.p));
  const eps = Math.max(3, 0.012 * L);
  const n = fr.length;
  // chão local: mediana do pé num trecho antes do instante (a câmera pode mexer um pouco)
  const chaoEm = (i) => {
    const t0 = fr[i].t;
    const vals = [];
    for (let k = i; k >= 0 && t0 - fr[k].t < 1.2; k--) if (pe[k] != null) vals.push(pe[k]);
    return slPct(vals, 0.7);
  };
  const ar = pe.map((y, i) => {
    if (y == null) return false;
    const c = chaoEm(i);
    return c != null && y < c - eps * 2.5;
  });
  const saltos = [];
  let i = 0;
  while (i < n) {
    if (!ar[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < n && (ar[j + 1] || (j + 2 < n && ar[j + 2] && pe[j + 1] == null))) j++;
    const dur = fr[Math.min(n - 1, j + 1)].t - fr[i].t;
    if (dur >= 0.12 && dur <= 1.1) {
      // chão de antes do salto e refinamento: decolagem = primeiro quadro com o pé acima do chão por mais que a folga
      let a0 = i;
      const ch = chaoEm(Math.max(0, i - Math.round(0.25 / ((fr[1] && fr[1].t - fr[0].t) || 1 / 30))));
      // refinamento com folga menor (só o ruído do detector): o pé sai e volta ao chão bem devagar no começo e no fim do voo
      const fina = Math.max(2, 0.005 * L);
      while (a0 - 1 >= 0 && pe[a0 - 1] != null && pe[a0 - 1] < ch - fina) a0--;
      let b0 = j + 1;
      while (b0 < n && (pe[b0] == null || pe[b0] < ch - fina)) b0++;
      if (b0 < n) {
        const q = qd.slice(a0, b0).filter((x) => x != null);
        const subiu = q.length && qd[a0] != null ? qd[a0] - Math.min(...q) : 0;
        if (subiu > 0.03 * L) saltos.push({ dec: a0, pouso: b0, chao: ch });
      }
    }
    i = j + 1;
  }
  return { L, saltos };
}
/* tempo de voo com fração de quadro: a ponta do pé sobe e desce quase em linha reta perto do chão, então o instante em
   que ela sai (ou toca) é estimado pelos dois primeiros (ou dois últimos) quadros no ar, voltando a reta até a altura do
   chão. O resultado fica sempre entre o último quadro no chão e o primeiro no ar. Com 30 quadros por segundo isso tira
   boa parte do erro de arredondar para o quadro inteiro; com câmera lenta a diferença é mínima. */
function slVooFino(fr, s) {
  const z = (i) => {
    const y = fr[i] && slPeY(fr[i].p);
    return y == null || s.chao == null ? null : s.chao - y;
  };
  const a = s.dec,
    b = s.pouso;
  if (a < 1 || b - a < 3 || b >= fr.length) return null;
  // vizinho com altura diferente (vídeo convertido pode repetir o mesmo quadro)
  const viz = (i, d) => {
    for (let j = i + d, c = 0; c < 3 && j > a - 1 && j < b; j += d, c++) if (z(j) != null && z(j) !== z(i)) return j;
    return null;
  };
  const a1 = viz(a, 1),
    b1 = viz(b - 1, -1);
  const za = z(a),
    zb = z(b - 1);
  if (za == null || zb == null || a1 == null || b1 == null) return null;
  const va = (z(a1) - za) / (fr[a1].t - fr[a].t),
    vb = (z(b1) - zb) / (fr[b - 1].t - fr[b1].t);
  if (!(va > 0 && vb > 0)) return null;
  const cl = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const tD = cl(fr[a].t - Math.max(0, za) / va, fr[a - 1].t, fr[a].t),
    tP = cl(fr[b - 1].t + Math.max(0, zb) / vb, fr[b - 1].t, fr[b].t);
  return tP - tD;
}
// medidas de um salto, com a decolagem e o pouso (índices) já conferidos
function slMedir(fr, s, L, fps) {
  const voo = slVooFino(fr, s) ?? fr[s.pouso].t - fr[s.dec].t;
  const h = slAltura(voo);
  const r = { voo, h, cm: h * 100, v: slVelDec(voo), margem: slMargem(voo, fps) };
  const qd = fr.map((f) => slQuadrilY(f.p));
  // ápice: quadril mais alto no ar; escala (m/px) pela subida do quadril da decolagem ao ápice, que é a própria altura do salto
  let ap = s.dec;
  for (let k = s.dec; k < s.pouso; k++) if (qd[k] != null && (qd[ap] == null || qd[k] < qd[ap])) ap = k;
  const subidaPx = qd[s.dec] != null && qd[ap] != null ? qd[s.dec] - qd[ap] : 0;
  const esc = subidaPx > 0.03 * L ? h / subidaPx : null;
  // em pé antes do salto e ponto mais baixo do contramovimento
  const tDec = fr[s.dec].t;
  let baixo = s.dec;
  for (let k = s.dec; k >= 0 && tDec - fr[k].t < 1.6; k--)
    if (qd[k] != null && (qd[baixo] == null || qd[k] > qd[baixo])) baixo = k;
  const pe0 = [];
  for (let k = baixo; k >= 0 && fr[baixo].t - fr[k].t < 2.5; k--) if (qd[k] != null) pe0.push(qd[k]);
  const emPe = slPct(pe0, 0.2);
  let ini = null;
  if (emPe != null)
    for (let k = baixo; k >= 0; k--) {
      if (qd[k] != null && qd[k] <= emPe + 0.015 * L) {
        ini = k;
        break;
      }
    }
  r.iBaixo = baixo;
  if (ini != null && ini < baixo) {
    r.tMov = tDec - fr[ini].t;
    if (r.tMov > 0.3 && r.tMov < 2) {
      r.iIni = ini;
      r.rsimod = h / r.tMov;
      // fases como nas plataformas de força: descida (excêntrica) e subida (concêntrica) até sair do chão
      r.tExc = fr[baixo].t - fr[ini].t;
      r.tCon = tDec - fr[baixo].t;
      // tempo de voo ÷ tempo de contração (FT:CT), a medida de "mola" usada pela Hawkin e pela VALD
      r.ftct = voo / r.tMov;
    } else delete r.tMov;
  }
  if (esc && emPe != null && qd[baixo] != null) {
    const prof = (qd[baixo] - emPe) * esc,
      hpo = qd[s.dec] != null ? (qd[baixo] - qd[s.dec]) * esc : null;
    if (prof > 0.08 && prof < 0.8) r.prof = prof;
    if (hpo > 0.15 && hpo < 0.7) {
      r.hpo = hpo;
      if (r.tCon) r.vCon = hpo / r.tCon;
    }
  }
  // joelhos no pouso (só de lado): pousar com o joelho dobrado aumenta o tempo de voo e a altura
  const p1 = fr[s.pouso].p;
  if (p1 && slDeLado(p1, L)) {
    const ang = [slAngJoelho(p1, 'E'), slAngJoelho(p1, 'D')].filter((x) => x != null);
    if (ang.length) r.joelhoPouso = Math.min(...ang);
  }
  return r;
}
// resumo do teste: melhor salto, média, consistência e as medidas derivadas
function slResumo(medidas, kg) {
  const ok = medidas.filter(Boolean);
  if (!ok.length) return null;
  const hs = ok.map((m) => m.cm);
  const melhor = ok.reduce((a, b) => (b.cm > a.cm ? b : a));
  const media = hs.reduce((s, x) => s + x, 0) / hs.length;
  const dp = hs.length > 1 ? Math.sqrt(hs.reduce((s, x) => s + (x - media) ** 2, 0) / (hs.length - 1)) : 0;
  const r = {
    melhor_cm: melhor.cm,
    media_cm: media,
    cv: hs.length > 1 ? (dp / media) * 100 : null,
    voo: melhor.voo,
    v: melhor.v,
    margem: melhor.margem,
    tMov: melhor.tMov ?? null,
    tExc: melhor.tExc ?? null,
    tCon: melhor.tCon ?? null,
    ftct: melhor.ftct ?? null,
    vCon: melhor.vCon ?? null,
    rsimod: melhor.rsimod ?? null,
    prof: melhor.prof ?? null,
    hpo: melhor.hpo ?? null,
  };
  if (kg > 0) {
    r.sayers = slSayers(melhor.cm, kg);
    r.sayersKg = r.sayers / kg;
    const sz = melhor.hpo ? slSamozino(melhor.h, melhor.hpo, kg) : null;
    if (sz) Object.assign(r, { F: sz.F, Fkg: sz.Fkg, Vm: sz.V, P: sz.P, Pkg: sz.Pkg });
  }
  return r;
}
// mudança entre dois testes: só conta como real se passar da variação normal do teste e da margem da câmera
function slMudanca(antes, depois, margem = 0) {
  if (!(antes > 0 && depois > 0)) return null;
  const d = depois - antes;
  const limite = Math.max(antes * 0.05, 2 * (margem || 0));
  return { d, pct: (d / antes) * 100, real: Math.abs(d) > limite, limite };
}
/* câmera ao vivo: um passo da máquina do salto a cada quadro novo. E guarda o estado entre os quadros.
   Devolve 'corpo' (corpo incompleto), 'parado' (esperando ficar parado), 'pronto' (pode saltar), 'ar' (saltando)
   ou { fechar: instante da decolagem } quando o salto terminou e já pode ser medido. */
function slVivoPasso(E, fr, L) {
  const n = fr.length;
  const f = fr[n - 1],
    t = f.t,
    p = f.p;
  const corpo = (q) => q && [11, 12, 23, 24, 27, 28].every((k) => slVis(q, k)) && slPeY(q) != null;
  const ultimos = (seg) => {
    const o = [];
    for (let i = n - 1; i >= 0 && t - fr[i].t <= seg; i--) o.push(fr[i]);
    return o;
  };
  const eps = Math.max(3, 0.012 * (L || 300));
  const pe = p ? slPeY(p) : null;
  if (E.noAr == null && E.pousou == null) {
    const parado = ultimos(0.7);
    const qs = parado.map((x) => slQuadrilY(x.p)).filter((x) => x != null);
    const quieto =
      parado.length >= 5 &&
      parado.every((x) => corpo(x.p)) &&
      qs.length >= 5 &&
      Math.max(...qs) - Math.min(...qs) < 0.02 * (L || 300) &&
      t - (E.ultimoPouso ?? -9) > 1.2;
    if (quieto) {
      E.chao = slMed(parado.map((x) => slPeY(x.p)));
      E.tChao = t;
    }
    // o chão vale enquanto a pessoa esteve parada há pouco (a descida do salto dura menos de 1,5 s)
    if (E.chao != null && t - E.tChao > 1.5) E.chao = null;
    if (E.chao != null && pe != null && pe < E.chao - eps * 2.5 && corpo(p)) {
      let i = n - 1;
      while (i > 0 && slPeY(fr[i - 1].p) != null && slPeY(fr[i - 1].p) < E.chao - eps) i--;
      E.noAr = fr[i].t;
      return 'ar';
    }
    if (!corpo(p)) return 'corpo';
    return E.chao != null ? 'pronto' : 'parado';
  }
  if (E.noAr != null && E.pousou == null) {
    if (pe != null && pe >= E.chao - eps) E.pousou = t;
    else if (t - E.noAr > 1.3) {
      E.noAr = null;
      E.chao = null;
      return 'parado';
    }
    return 'ar';
  }
  if (E.pousou != null && t - E.pousou > 0.45) {
    const tAr = E.noAr;
    E.noAr = null;
    E.pousou = null;
    E.chao = null;
    E.ultimoPouso = t;
    return { fechar: tAr };
  }
  return 'ar';
}
// mede o salto que acabou (mesmas contas do vídeo enviado); só vale salto com contramovimento achado
function slVivoFechar(fr, tAr, fps) {
  let i0 = fr.length - 1;
  while (i0 > 0 && fr[i0 - 1].t >= tAr - 2.8) i0--;
  const sub = fr.slice(i0);
  const det = slDetectar(sub);
  const s0 = det.saltos.find((x) => Math.abs(sub[x.dec].t - tAr) < 0.25);
  if (!s0) return null;
  const s = { dec: s0.dec + i0, pouso: s0.pouso + i0, chao: s0.chao, usar: true };
  const m = slMedir(fr, s, det.L, fps);
  if (!(m.cm > 3 && m.cm < 95) || m.tMov == null) return null;
  s.cm = m.cm;
  return { s, m, L: det.L };
}
/* cmj:puro:fim */

const SL_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v10"/><path d="m8 7 4-4 4 4"/><path d="M5 21h14"/><path d="M8 17h8"/></svg>';
const f1s = (x, n = 1) => (x == null || !isFinite(x) ? '–' : x.toFixed(n).replace('.', ','));

async function slUltimoPeso(alunoId) {
  try {
    const { data } = await sb
      .from('nx_avaliacoes')
      .select('peso,data')
      .eq('aluno_id', alunoId)
      .not('peso', 'is', null)
      .order('data', { ascending: false })
      .limit(1);
    return data && data[0] ? Number(data[0].peso) : null;
  } catch {
    return null;
  }
}

/* rotas: #/salto, #/salto/novo[/aluno], #/salto/r/<id> */
async function viewSalto(a, b) {
  slFecharCamera();
  loading();
  if (!S.staff) dockAluno();
  if (a === 'novo') return slNovo(S.staff ? b : S.user.id);
  if (a === 'r' && b) return slResultado(b);
  return slLista();
}

/* referência de altura (mãos na cintura, plataforma de força): atletas jovens, McMahon et al. 2018 (PMC5969005),
   mulheres 24,3 ± 4,7 cm e homens 32,1 ± 5,1 cm */
const SL_REF = { F: { cm: 24.3, txt: 'mulheres atletas jovens' }, M: { cm: 32.1, txt: 'homens atletas jovens' } };
const slKmh = (v) => v * 3.6;
const slData = (d) => {
  const x = new Date(d);
  return `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()} · ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`;
};
async function slMembro(alunoId) {
  try {
    const { data } = await sb.from('nx_membros').select('nome,sexo').eq('user_id', alunoId).limit(1).maybeSingle();
    return data || {};
  } catch {
    return {};
  }
}
// imagem guardada de um quadro: pode ser arquivo (vídeo enviado) ou bitmap (câmera ao vivo)
async function slFonte(x) {
  const v = await x;
  if (!v) return null;
  if (typeof Blob !== 'undefined' && v instanceof Blob) return await createImageBitmap(v);
  return v;
}
async function slBlob(x) {
  const v = await x;
  if (!v) return null;
  if (typeof Blob !== 'undefined' && v instanceof Blob) return v;
  const c = document.createElement('canvas');
  c.width = v.width;
  c.height = v.height;
  c.getContext('2d').drawImage(v, 0, 0);
  return await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
}

async function slNovo(alunoId) {
  if (!alunoId) return (location.hash = '#/salto');
  const [peso0, mb] = await Promise.all([slUltimoPeso(alunoId), slMembro(alunoId)]);
  $app.innerHTML = `<a class="back" href="#/salto">${I.back} Salto vertical</a>
    <p class="eyebrow">Novo teste${S.staff && mb.nome ? ' · ' + esc(mb.nome) : ''}</p><h1 class="h1">Salto vertical (CMJ)</h1>
    <div class="card" style="margin-top:12px"><ol class="sl-passos">
      <li>Celular parado (apoiado ou num tripé), a uns 2 a 3 metros, com <b>o corpo inteiro e os pés</b> aparecendo o tempo todo.</li>
      <li><b>Mãos na cintura</b> durante todo o salto. É assim que o teste é padronizado e comparável.</li>
      <li>Fique parado até aparecer <b>Pode saltar</b>. Desça rápido e salte o mais alto que puder. Faça pelo menos <b>3 saltos</b>, parando entre eles.</li>
      <li><b>Pouse com as pernas esticadas</b>, no mesmo lugar, e só depois dobre os joelhos. Pousar já com o joelho dobrado aumenta a altura de mentira.</li>
    </ol></div>
    <div class="card" style="margin-top:12px">
      <label class="field"><span>Peso (kg), para a potência e o impulso</span><input class="input" id="sl-peso" type="number" inputmode="decimal" step="0.1" min="25" max="250" value="${peso0 || ''}" placeholder="Ex.: 68,5"></label>
      ${peso0 ? '<p class="tiny dim">Peso da última avaliação física. Corrija se mudou.</p>' : ''}
    </div>
    <button class="btn block" id="sl-cam" style="margin-top:14px">${I.cam} Abrir a câmera</button>
    <details class="sl-alt" style="margin-top:12px"><summary class="small">Prefere gravar em câmera lenta e enviar o vídeo?</summary>
      <p class="small muted" style="margin-top:8px">Com 120 ou 240 quadros por segundo a margem de erro cai para menos de 1 cm. Grave pela câmera do celular e envie aqui.</p>
      <label class="field"><span>Velocidade do vídeo</span><select class="input" id="sl-fator"><option value="1">Normal</option><option value="2">Câmera lenta 60 (2x)</option><option value="4">Câmera lenta 120 (4x)</option><option value="8">Câmera lenta 240 (8x)</option></select></label>
      <label class="btn ghost block" style="text-align:center;margin-top:8px">Escolher vídeo<input type="file" accept="video/*" id="sl-arq" hidden></label>
    </details>
    <div id="sl-proc"></div>`;
  const peso = () => parseFloat(String(document.getElementById('sl-peso').value).replace(',', '.')) || null;
  document.getElementById('sl-cam').onclick = () =>
    slAoVivo({ alunoId, peso: peso(), sexo: mb.sexo || null, nome: mb.nome || '' });
  const arq = document.getElementById('sl-arq');
  arq.onchange = () => {
    const f = arq.files && arq.files[0];
    if (!f) return;
    slProcessar(alunoId, f, Number(document.getElementById('sl-fator').value) || 1, peso(), mb);
  };
}

/* ===== câmera ao vivo =====
   O esqueleto acompanha o corpo na tela; com a pessoa parada e inteira aparece "Pode saltar". Cada salto é achado
   pelo mesmo detector do vídeo enviado (slDetectar e slMedir) e o número aparece na hora, grande, como nos apps de
   análise. De cada salto fica o filme curto com os pontos, para conferir depois. */
let slSessao = null;
let slCam = null;
function slFecharCamera() {
  if (!slCam) return;
  slCam.vivo = false;
  try {
    slCam.stream && slCam.stream.getTracks().forEach((t) => t.stop());
  } catch {}
  try {
    slCam.el && slCam.el.remove();
  } catch {}
  document.body.style.overflow = '';
  slCam = null;
}
async function slAoVivo(base) {
  // continua a sessão (Saltar mais) ou começa uma nova
  const ss =
    base && base.fr
      ? base
      : {
          ...base,
          modo: 'vivo',
          fr: [],
          imgs: new Map(),
          saltos: [],
          clips: {},
          inicio: new Date(),
          fps: 30,
          fator: 1,
          L: null,
          W: null,
          H: null,
        };
  slSessao = ss;
  slFecharCamera();
  const el = document.createElement('div');
  el.className = 'sl-vivo';
  el.innerHTML = `<video playsinline muted autoplay></video><canvas></canvas>
    <div class="sl-v-top"><button type="button" class="sl-v-x" aria-label="Fechar">✕</button><b>Salto vertical (CMJ)</b><button type="button" class="sl-v-vira" aria-label="Trocar de câmera">⟲</button></div>
    <div class="sl-v-st"></div>
    <div class="sl-v-pe"><p class="sl-v-info"></p><button type="button" class="sl-v-ok" disabled>Concluir</button></div>`;
  document.body.appendChild(el);
  document.body.style.overflow = 'hidden';
  const v = el.querySelector('video'),
    cv = el.querySelector('canvas'),
    ctx = cv.getContext('2d'),
    st = el.querySelector('.sl-v-st'),
    info = el.querySelector('.sl-v-info'),
    bOk = el.querySelector('.sl-v-ok');
  const cam = { el, vivo: true, frente: !!ss.frente, stream: null };
  slCam = cam;
  const status = (html) => {
    if (st.dataset.h !== html) {
      st.innerHTML = html;
      st.dataset.h = html;
    }
  };
  const listaSaltos = () =>
    ss.saltos.length
      ? `<p class="sl-v-lista">${ss.saltos.map((s, k) => `${k + 1}: ${f1s(s.cm)} cm`).join('&nbsp;&nbsp;&nbsp;')}</p>`
      : '';
  status('<p class="sl-v-msg">Abrindo a câmera…</p>');
  el.querySelector('.sl-v-x').onclick = () => {
    if (ss.saltos.length && !confirm('Sair sem salvar os saltos?')) return;
    slFecharCamera();
  };
  bOk.onclick = () => {
    slFecharCamera();
    slRevisao(ss);
  };
  let motor;
  try {
    motor = await psMotor((x) => status(`<p class="sl-v-msg">Preparando o detector… ${Math.round(x * 100)}%</p>`));
  } catch {
    status(
      '<p class="sl-v-msg">Não consegui carregar o detector de movimento. Confira a internet e tente de novo.</p>',
    );
    return;
  }
  const abrir = async () => {
    try {
      cam.stream && cam.stream.getTracks().forEach((t) => t.stop());
      cam.stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: cam.frente ? 'user' : 'environment',
          width: { ideal: 720 },
          height: { ideal: 1280 },
          frameRate: { ideal: 60 },
        },
      });
      v.srcObject = cam.stream;
      await v.play().catch(() => {});
      el.classList.toggle('espelho', cam.frente);
    } catch (e) {
      status(
        `<p class="sl-v-msg">Não consegui abrir a câmera. Libere a câmera para a Nexos nas permissões do navegador e tente de novo.</p>`,
      );
      throw e;
    }
  };
  el.querySelector('.sl-v-vira').onclick = async () => {
    cam.frente = !cam.frente;
    ss.frente = cam.frente;
    try {
      await abrir();
    } catch {}
  };
  try {
    await abrir();
  } catch {
    return;
  }
  // estado do salto ao vivo
  // relógio dos quadros: o instante em que a câmera fez o quadro (não a hora em que o detector terminou)
  const tBase = ss.fr.length ? ss.fr[ss.fr.length - 1].t + 2 : 0;
  let mt0 = null,
    ts = 0,
    ultT = -1,
    mostrar = null;
  const E = {};
  const anel = []; // tempos com bitmap guardado (últimos segundos)
  const guardar = new Set(); // quadros que ficam (decolagem e pouso de cada salto, para conferir)
  const larg = () => cv.clientWidth,
    alt = () => cv.clientHeight;
  const ultimos = (seg) => {
    const out = [];
    for (let i = ss.fr.length - 1; i >= 0 && ss.fr[ss.fr.length - 1].t - ss.fr[i].t <= seg; i--) out.push(ss.fr[i]);
    return out;
  };
  const fechar = async (tAr) => {
    const r = slVivoFechar(ss.fr, tAr, ss.fps);
    if (!r) return;
    const { s, m } = r;
    ss.L = r.L || ss.L;
    const k = ss.saltos.push(s) - 1;
    [s.dec, s.pouso].forEach((c) => {
      for (let d = -5; d <= 5; d++) ss.fr[c + d] && guardar.add(ss.fr[c + d].tv);
    });
    const melhor = ss.saltos.every((x, j) => j === k || x.cm < s.cm) && ss.saltos.length > 1;
    mostrar = { cm: m.cm, k, melhor, ate: performance.now() / 1000 + 3.2 };
    bOk.disabled = false;
    try {
      ss.clips[k] = await slClipe(ss, s, m);
    } catch (e) {
      console.warn('filme do salto', e);
    }
  };
  const quadro = async (agora, meta) => {
    if (!cam.vivo) return;
    const W = v.videoWidth,
      H = v.videoHeight;
    if (W && H) {
      ss.W = W;
      ss.H = H;
      // (window.__slEscala só existe nos testes automáticos, com a câmera de mentira tocando mais devagar)
      const mt = meta && meta.mediaTime != null ? meta.mediaTime : performance.now() / 1000;
      if (mt0 == null) mt0 = mt;
      const t = +(tBase + (mt - mt0) / (window.__slEscala || 1)).toFixed(4);
      if (t > ultT + 0.004) {
        ultT = t;
        let p = null;
        try {
          ts = Math.max(ts + 1, Math.round(performance.now()));
          const r = motor.detectForVideo(v, ts);
          const lm = r && r.landmarks && r.landmarks[0];
          if (lm) p = lm.map((q) => [q.x * W, q.y * H, q.visibility ?? 1]);
        } catch {}
        const tv = +t.toFixed(4);
        ss.fr.push({ t, tv, p });
        try {
          const fw = 300;
          ss.imgs.set(tv, createImageBitmap(v, { resizeWidth: fw, resizeHeight: Math.round((fw * H) / W) }));
          anel.push(tv);
        } catch {}
        // solta as fotos antigas que não fazem parte de um salto
        const lim = t - (E.noAr != null || E.pousou != null ? 4.5 : 3.2);
        while (anel.length && anel[0] < lim) {
          const x = anel.shift();
          if (guardar.has(x)) continue;
          const b = ss.imgs.get(x);
          ss.imgs.delete(x);
          Promise.resolve(b).then((bm) => bm && bm.close && bm.close());
        }
        // quadros por segundo de verdade (os últimos 2 s)
        const ult = ultimos(2);
        if (ult.length > 10) ss.fps = (ult.length - 1) / (ult[0].t - ult[ult.length - 1].t);
        // desenha o esqueleto por cima da câmera (o vídeo está "cover": mesma conta para os pontos)
        const cw = larg(),
          ch = alt();
        if (cv.width !== cw * 2) {
          cv.width = cw * 2;
          cv.height = ch * 2;
        }
        ctx.clearRect(0, 0, cv.width, cv.height);
        if (p) {
          const esc2 = Math.max(cw / W, ch / H);
          const ox = (cw - W * esc2) / 2,
            oy = (ch - H * esc2) / 2;
          const pts = new Map();
          SL_K.forEach(
            (k) =>
              slVis(p, k) &&
              pts.set(k, [((p[k][0] * esc2 + ox) * 2) / cv.width, ((p[k][1] * esc2 + oy) * 2) / cv.height]),
          );
          slDesenharCorpo(ctx, pts, cv.width, cv.height, '#46d6ff', true);
        }
        // máquina do salto (contas em slVivoPasso, testadas com saltos de verdade)
        const L = slTamanho(ultimos(1)) || ss.L;
        if (L) ss.L = L;
        const ev = slVivoPasso(E, ss.fr, ss.L);
        if (ev && ev.fechar != null) fechar(ev.fechar);
        const mostrando = mostrar && performance.now() / 1000 < mostrar.ate;
        if (ev === 'ar') status('');
        else if (mostrando)
          status(
            `<div class="sl-v-num">${f1s(mostrar.cm)}<small>cm</small></div><p class="sl-v-pill">Salto ${mostrar.k + 1}${mostrar.melhor ? ' · melhor da sessão' : ''}</p>${listaSaltos()}`,
          );
        else if (ev === 'corpo') status(`<p class="sl-v-msg">Mostre o corpo inteiro, com os pés</p>${listaSaltos()}`);
        else if (ev === 'pronto')
          status(`<p class="sl-v-pode">Pode saltar</p><p class="sl-v-qq">Quando quiser</p>${listaSaltos()}`);
        else if (ev === 'parado') status(`<p class="sl-v-msg">Fique parado</p>${listaSaltos()}`);
        info.textContent =
          ss.fps < 24
            ? `${Math.round(ss.fps)} quadros por segundo neste celular: a medida fica menos precisa`
            : `${Math.round(ss.fps)} quadros por segundo`;
      }
    }
    if (cam.vivo) pedir();
  };
  const pedir = () =>
    'requestVideoFrameCallback' in v
      ? v.requestVideoFrameCallback(quadro)
      : requestAnimationFrame((a) => quadro(a, null));
  pedir();
}

/* ===== vídeo enviado (câmera lenta) ===== */
async function slProcessar(alunoId, file, fator, peso, mb) {
  const box = document.getElementById('sl-proc');
  box.innerHTML = `<div class="card" style="margin-top:14px"><span class="eyebrow">Lendo o vídeo</span><canvas id="sl-prev" class="sl-prev"></canvas><div class="ps-barra"><i id="sl-bar"></i></div><p class="small muted" id="sl-msg" style="margin-top:6px">Preparando o detector de movimento…</p></div>`;
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  v.src = URL.createObjectURL(file);
  await new Promise((ok, err) => {
    v.onloadedmetadata = ok;
    v.onerror = err;
  }).catch(() => null);
  if (!v.duration || !isFinite(v.duration)) {
    box.innerHTML =
      '<div class="card" style="margin-top:14px"><p>Não consegui abrir esse vídeo. Tente gravar de novo.</p></div>';
    return;
  }
  const dur = Math.min(v.duration, fator > 1 ? 120 : 40);
  const cv = document.getElementById('sl-prev'),
    ctx = cv.getContext('2d');
  const bar = document.getElementById('sl-bar'),
    msg = document.getElementById('sl-msg');
  try {
    await psMotor((x) => (msg.textContent = `Baixando o detector… ${Math.round(x * 100)}%`));
  } catch {
    box.innerHTML =
      '<div class="card" style="margin-top:14px"><p>Não consegui carregar o detector de movimento. Confira a internet e tente de novo.</p></div>';
    return;
  }
  msg.textContent = 'Medindo quadro a quadro…';
  // em partes de 5 s de vídeo (o leitor da passada limita o trecho em vídeo rápido); guarda as fotos de cada quadro
  const fr = [];
  const imgs = new Map();
  let fpsReal = null,
    Wv = null,
    Hv = null;
  const parte = 5;
  for (let ini = 0; ini < dur - 0.05; ini += parte) {
    const fim = Math.min(dur, ini + parte);
    const r = await psProcessar(
      v,
      ini,
      fim,
      (x, p, W, H) => {
        bar.style.width = Math.round(((ini + x * (fim - ini)) / dur) * 100) + '%';
        try {
          cv.width = 240;
          cv.height = Math.round((H * 240) / W);
          ctx.drawImage(v, 0, 0, cv.width, cv.height);
          if (p) {
            const pts = new Map();
            SL_K.forEach((k) => slVis(p, k) && pts.set(k, [p[k][0] / W, p[k][1] / H]));
            slDesenharCorpo(ctx, pts, cv.width, cv.height, '#46d6ff', true);
          }
        } catch {}
      },
      fator,
    );
    if (!r || !r.fr) continue;
    fpsReal = r.fps;
    Wv = r.W;
    Hv = r.H;
    const off = ini / fator;
    r.fr.forEach((f) => fr.push({ t: +(f.t + off).toFixed(5), tv: f.tv, p: f.p }));
    try {
      psImgs.forEach((val, key) => imgs.set(key, val));
    } catch {}
  }
  fr.sort((a, b) => a.t - b.t);
  // emendas das partes podem repetir o mesmo instante
  for (let k = fr.length - 1; k > 0; k--) if (Math.abs(fr[k].t - fr[k - 1].t) < 1e-4) fr.splice(k, 1);
  const det = slDetectar(fr);
  if (!det.saltos.length) {
    box.innerHTML = `<div class="card" style="margin-top:14px"><b>Não achei nenhum salto</b><p class="small muted" style="margin-top:6px">Confira se os pés aparecem o tempo todo, se o celular ficou parado e se a velocidade do vídeo está certa. Depois grave de novo.</p></div>`;
    return;
  }
  slSessao = {
    alunoId,
    peso,
    sexo: (mb && mb.sexo) || null,
    nome: (mb && mb.nome) || '',
    modo: 'video',
    fr,
    imgs,
    W: Wv,
    H: Hv,
    clips: {},
    L: det.L,
    fps: fpsReal || 30,
    fator,
    inicio: new Date(),
    // salto sem contramovimento achado (o começo do vídeo, por exemplo) entra desmarcado
    saltos: det.saltos.slice(0, 8).map((s) => ({ ...s, usar: slMedir(fr, s, det.L, fpsReal || 30).tMov != null })),
  };
  if (!slSessao.saltos.some((x) => x.usar)) slSessao.saltos.forEach((x) => (x.usar = true));
  slRevisao(slSessao);
}

/* ===== relatório (o mesmo na revisão antes de salvar e no teste salvo) ===== */
function slMediaDe(lista, campo) {
  const v = lista.map((m) => m && m[campo]).filter((x) => x != null && isFinite(x));
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
}
// métricas da média dos saltos usados, no padrão dos apps de salto
function slMetricasMedia(ms) {
  const hs = ms.map((m) => m.cm);
  const media = hs.reduce((s, x) => s + x, 0) / hs.length;
  const dp = hs.length > 1 ? Math.sqrt(hs.reduce((s, x) => s + (x - media) ** 2, 0) / (hs.length - 1)) : null;
  const vooM = slMediaDe(ms, 'voo');
  const o = {
    cm: media,
    voo: vooM,
    v: vooM != null ? slVelDec(vooM) : null,
    cv: dp != null ? (dp / media) * 100 : null,
  };
  ['tExc', 'tCon', 'tMov', 'rsimod', 'ftct', 'prof', 'vCon', 'hpo', 'margem'].forEach((c) => (o[c] = slMediaDe(ms, c)));
  o.melhor = Math.max(...hs);
  return o;
}
function slLinhasHTML(m, kg, media, n) {
  const l = (t, d, val) =>
    val ? `<div class="sl-m"><span>${t}${d ? `<small>${d}</small>` : ''}</span><b>${val}</b></div>` : '';
  const say = kg > 0 && m.cm ? slSayers(m.cm, kg) : null;
  const sz = kg > 0 && m.hpo && m.cm ? slSamozino(m.cm / 100, m.hpo, kg) : null;
  const s = media ? ' média' : '';
  return [
    l(media ? 'Altura média' : 'Altura', 'pelo tempo de voo', f1s(m.cm) + ' cm'),
    l(`Tempo de voo${media ? ' médio' : ''}`, '', m.voo != null ? f1s(m.voo, 2) + ' s' : ''),
    l(
      `Velocidade de decolagem${s}`,
      m.v != null ? `${f1s(m.v, 2)} m/s · v = g·t/2${media ? ', do tempo de voo médio' : ''}` : '',
      m.v != null ? f1s(slKmh(m.v), 1) + ' km/h' : '',
    ),
    media && n > 1
      ? l('Variação entre tentativas', 'coeficiente de variação; abaixo de 5% é bom', f1s(m.cv, 1) + '%')
      : '',
    media ? l('Melhor salto', '', f1s(m.melhor) + ' cm') : '',
    say ? l(`Potência de pico${s}`, `equação de Sayers · ${f1s(say / kg, 1)} W/kg`, f1s(say, 0) + ' W') : '',
    kg > 0 && m.v ? l(`Impulso${s}`, 'massa × velocidade de decolagem', f1s(kg * m.v, 0) + ' N·s') : '',
    m.tExc ? l('Descida', 'fase excêntrica, até o ponto mais baixo', f1s(m.tExc, 2) + ' s') : '',
    m.tCon ? l('Impulsão', 'fase concêntrica, do ponto mais baixo até sair do chão', f1s(m.tCon, 2) + ' s') : '',
    m.tMov ? l('Tempo até decolar', 'descida e impulsão somadas', f1s(m.tMov, 2) + ' s') : '',
    m.rsimod ? l('RSI modificado', 'altura ÷ tempo até decolar; maior é mais explosivo', f1s(m.rsimod, 2)) : '',
    m.ftct ? l('Voo ÷ contração (FT:CT)', 'tempo no ar ÷ tempo até decolar', f1s(m.ftct, 2)) : '',
    m.prof ? l('Profundidade', 'quanto o quadril desceu', f1s(m.prof * 100, 0) + ' cm') : '',
    m.vCon ? l('Velocidade da impulsão', 'média da subida, pelo vídeo', f1s(m.vCon, 2) + ' m/s') : '',
    sz ? l('Força média da impulsão', `método de Samozino · ${f1s(sz.Fkg, 1)} N/kg`, f1s(sz.F, 0) + ' N') : '',
    sz ? l('Potência média da impulsão', `método de Samozino · ${f1s(sz.Pkg, 1)} W/kg`, f1s(sz.P, 0) + ' W') : '',
    !media && m.joelhoPouso
      ? l(
          'Joelho no pouso',
          m.joelhoPouso < 150 ? 'dobrado, a altura sai maior que a real' : 'pernas esticadas',
          f1s(m.joelhoPouso, 0) + '°',
        )
      : '',
    m.margem != null ? l('Margem de erro', 'pela câmera usada', '±' + f1s(m.margem) + ' cm') : '',
  ].join('');
}
// gráfico "Pés fora do chão": a linha do tempo da sessão com um pico em cada salto
function slPesForaHTML(itens, sel) {
  const us = itens.filter((x) => x.m && x.tD != null);
  if (!us.length) return '';
  const a = Math.min(...us.map((x) => x.tD)) - 2,
    b = Math.max(...us.map((x) => x.tD + x.m.voo)) + 2;
  const W = 340,
    H = 110,
    base = 92;
  const X = (t) => ((t - a) / (b - a)) * W;
  const maxV = Math.max(...us.map((x) => x.m.voo));
  const picos = us
    .map((x) => {
      const k = itens.indexOf(x);
      const x0 = X(x.tD),
        x1 = X(x.tD + x.m.voo),
        top = base - (x.m.voo / maxV) * 62;
      const on = sel === -1 || sel === k;
      return `<path d="M${x0.toFixed(1)} ${base} L${((x0 + x1) / 2).toFixed(1)} ${top.toFixed(1)} L${x1.toFixed(1)} ${base}" class="${on ? 'on' : ''}"/><text x="${((x0 + x1) / 2).toFixed(1)}" y="${(top - 8).toFixed(1)}">${f1s(x.m.voo, 2)} s</text>`;
    })
    .join('');
  return `<div class="card sl-card"><span class="sl-tit">Pés fora do chão</span><svg class="sl-pes" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><line x1="0" y1="${base}" x2="${W}" y2="${base}"/>${picos}</svg><p class="tiny dim">Cada pico é um salto; a largura é o tempo no ar.</p></div>`;
}
function slRefHTML(cm, sexo) {
  const r = SL_REF[sexo];
  if (!r || !cm) return '';
  const max = Math.max(r.cm * 1.7, cm * 1.12);
  const pct = ((cm - r.cm) / r.cm) * 100;
  return `<div class="card sl-card sl-ref"><div><span class="sl-tit">Referência</span><b>CMJ ${f1s(r.cm)} cm</b><small>${r.txt}, mãos na cintura</small></div>
    <div class="sl-ref-trilho"><i class="sl-ref-alvo" style="left:${((r.cm / max) * 100).toFixed(1)}%"></i><i class="sl-ref-voce" style="left:${((cm / max) * 100).toFixed(1)}%"></i></div>
    <p class="tiny dim">${Math.abs(pct) < 3 ? 'Na referência' : `${f1s(Math.abs(pct), 0)}% ${pct > 0 ? 'acima' : 'abaixo'} da referência`} (McMahon e colegas, 2018).</p></div>`;
}
function slBarrasHTML(itens, mediaCm, sel) {
  const us = itens.map((x) => (x.usar && x.m ? x.m.cm : null));
  const max = Math.max(...us.filter((x) => x != null), mediaCm || 0, 1);
  const topo = Math.ceil(max / 5) * 5;
  const barra = (k, cm, rot, cls) =>
    `<button type="button" class="sl-b ${cls}${sel === k ? ' sel' : ''}" data-sel="${k}" style="--hf:${cm == null ? 0.04 : (cm / topo).toFixed(3)}"><span>${cm == null ? '–' : f1s(cm)}</span><i></i><small>${rot}</small></button>`;
  return `<div class="card sl-card"><span class="sl-tit">Tentativas</span>
    <div class="sl-barras"><div class="sl-eixo"><small>${topo}</small><small>${f1s(topo / 2, topo % 2 ? 1 : 0)}</small><small>0</small></div>${itens
      .map((x, k) => barra(k, us[k], `${k + 1}º`, x.usar ? '' : 'fora'))
      .join('')}${mediaCm != null ? barra(-1, mediaCm, 'Média', 'media') : ''}</div>
    <p class="tiny dim">Toque numa barra para ver as métricas daquele salto, ou na média.</p></div>`;
}

/* cfg: { editavel, ss, itens:[{m, usar, clip (objeto ou promessa), fotos, tD}], peso, sexo, quando, nome, fps, avisos,
   anterior, lista, id } */
async function slTela(cfg) {
  let sel = cfg.sel != null ? cfg.sel : -1;
  const desenhar = () => {
    const itens = cfg.itens;
    const usados = itens.filter((x) => x.usar && x.m).map((x) => x.m);
    const med = usados.length ? slMetricasMedia(usados) : null;
    if (sel >= itens.length || (sel >= 0 && !itens[sel].m)) sel = -1;
    const mSel = sel === -1 ? med : itens[sel].m;
    const melhorK = itens.reduce((b, x, k) => (x.usar && x.m && (b < 0 || x.m.cm > itens[b].m.cm) ? k : b), -1);
    const kVideo = sel === -1 ? melhorK : sel;
    const kg = Number(cfg.peso) || 0;
    const nU = usados.length;
    const ant = cfg.anterior;
    const editHTML =
      cfg.editavel && sel >= 0
        ? `<div class="card sl-card"><div class="row between"><span class="sl-tit">Conferir o salto ${sel + 1} de perto</span><label class="small"><input type="checkbox" id="sl-usar" ${itens[sel].usar ? 'checked' : ''}> usar</label></div>
          <p class="tiny dim">A foto da esquerda deve ser o primeiro quadro com os dois pés no ar e a da direita o primeiro quadro em que o pé toca o chão. Se não for, ande um quadro com as setas. A linha tracejada é o chão.</p>
          <div class="sl-par"><figure><canvas width="260" height="260" data-cv="dec"></canvas><figcaption>Decolagem<span class="sl-nav"><button class="icon-btn sm" data-q="dec" data-d="-1" aria-label="Quadro anterior">‹</button><button class="icon-btn sm" data-q="dec" data-d="1" aria-label="Próximo quadro">›</button></span></figcaption></figure>
          <figure><canvas width="260" height="260" data-cv="pouso"></canvas><figcaption>Pouso<span class="sl-nav"><button class="icon-btn sm" data-q="pouso" data-d="-1" aria-label="Quadro anterior">‹</button><button class="icon-btn sm" data-q="pouso" data-d="1" aria-label="Próximo quadro">›</button></span></figcaption></figure></div></div>`
        : '';
    const y = window.scrollY;
    $app.innerHTML = `<a class="back" href="#/salto">${I.back} Salto vertical</a>
      <div class="sl-cab"><h1 class="h1">Salto vertical (CMJ)</h1><p class="small muted">Gravado em ${slData(cfg.quando)}${cfg.nome && S.staff ? ' · ' + esc(cfg.nome) : ''}</p></div>
      ${kVideo >= 0 ? `<div class="sl-plw" id="sl-pl"><div class="sl-pl-vazio">Montando o vídeo do salto…</div></div>` : ''}
      ${
        mSel
          ? `<div class="sl-hero"><span class="sl-chip">${sel === -1 ? `Média de ${nU} ${nU === 1 ? 'salto' : 'saltos'}` : `Salto ${sel + 1}${sel === melhorK ? ' · melhor' : ''}`}</span>
        <div class="sl-hero-l"><div class="sl-hero-n">${f1s(mSel.cm)}<small>cm</small></div>${ant ? '<button type="button" class="sl-comp" id="sl-comp">▥ Comparar</button>' : ''}</div></div>`
          : '<div class="card"><p class="small muted">Nenhum salto marcado para usar.</p></div>'
      }
      ${slRefHTML(mSel && mSel.cm, cfg.sexo)}
      ${slBarrasHTML(itens, med && med.cm, sel)}
      ${mSel ? `<div class="card sl-card"><span class="sl-tit">${sel === -1 ? `Métricas da média (${nU} ${nU === 1 ? 'salto' : 'saltos'})` : `Métricas do salto ${sel + 1}`}</span>${slLinhasHTML(mSel, kg, sel === -1, nU)}${!kg ? '<p class="tiny dim" style="margin-top:8px">Com o peso, o relatório mostra também a potência e o impulso.</p>' : ''}</div>` : ''}
      ${editHTML}
      ${slPesForaHTML(itens, sel)}
      ${(cfg.avisos || []).length ? `<div class="card sl-card sl-aviso">${cfg.avisos.map((a) => `<p class="small">${esc(a)}</p>`).join('')}</div>` : ''}
      ${
        cfg.lista && cfg.lista.length > 1
          ? `<div class="card sl-card"><span class="sl-tit">Evolução</span><div class="stack" style="margin-top:8px">${cfg.lista
              .slice()
              .reverse()
              .map(
                (h) =>
                  `<a class="sl-hist${h.id === cfg.id ? ' on' : ''}" href="#/salto/r/${h.id}"><span>${fmtDia(h.criado_em)}</span><b>${f1s(Number(h.media_cm))} cm<small> média · melhor ${f1s(Number(h.melhor_cm))}</small></b></a>`,
              )
              .join('')}</div></div>`
          : ''
      }
      <p class="tiny dim" style="margin-top:12px">Altura pelo tempo de voo (g·t²/8), o método dos apps validados contra plataforma de força, com o instante de sair e de tocar o chão estimado entre os quadros. Potência pela equação de Sayers; força e potência médias pelo método de Samozino.</p>
      ${
        cfg.editavel
          ? `<div class="sl-acoes">${cfg.ss.modo === 'vivo' ? '<button class="btn ghost grow" id="sl-mais">Saltar mais</button>' : ''}<button class="btn grow" id="sl-salvar" ${nU ? '' : 'disabled'}>Salvar</button></div>
             <div class="row" style="justify-content:space-between;margin-top:10px"><button class="link-btn small" id="sl-recomecar">↺ Recomeçar</button><button class="link-btn small" id="sl-descartar" style="color:var(--err)">✕ Descartar</button></div>`
          : S.staff && cfg.id
            ? '<button class="link-btn small" id="sl-apagar" style="margin-top:10px;color:var(--err)">Apagar este teste</button>'
            : ''
      }`;
    window.scrollTo(0, y);
    // vídeo do salto escolhido
    if (kVideo >= 0) {
      const it = itens[kVideo];
      Promise.resolve(it.clip).then((cl) => {
        const el = document.getElementById('sl-pl');
        if (!el) return;
        if (!cl) {
          el.innerHTML = '<div class="sl-pl-vazio">Sem vídeo deste salto.</div>';
          return;
        }
        slTocador(el, cl, {
          faseDe: it.faseDe,
          voo: it.m.voo,
          cm: it.m.cm,
          rotulo: `Salto ${kVideo + 1}`,
        });
      });
    }
    $app.querySelectorAll('[data-sel]').forEach(
      (b) =>
        (b.onclick = () => {
          sel = Number(b.dataset.sel);
          desenhar();
        }),
    );
    const comp = document.getElementById('sl-comp');
    if (comp) comp.onclick = () => slComparar(ant, med, cfg);
    if (cfg.editavel) slLigarEdicao(cfg, sel, desenhar);
    const ap = document.getElementById('sl-apagar');
    if (ap)
      ap.onclick = async () => {
        if (!confirm('Apagar este teste de salto?')) return;
        const { error } = await sb.from('nx_saltos').delete().eq('id', cfg.id);
        if (error) return toast('Não foi possível apagar.', true);
        toast('Teste apagado.');
        location.hash = '#/salto';
      };
    // dica das barras, uma vez
    try {
      if (!localStorage.getItem('nx-sl-dica')) {
        localStorage.setItem('nx-sl-dica', '1');
        openSheet(
          `<div class="sl-dica"><div class="sl-dica-ic">i</div><div class="h2">Dica: as barras são tocáveis</div><p class="small muted">Toque numa barra de Tentativas para ver aquele salto, com o vídeo e as métricas dele.</p><div class="sl-dica-b"><i></i><i class="on"></i><i></i></div><button class="btn block" data-close>Entendi</button></div>`,
        );
      }
    } catch {}
  };
  desenhar();
}
function slComparar(ant, med, cfg) {
  if (!ant || !med) return;
  const am = ant.metricas || {};
  const lin = (t, a, b, un, n = 1) =>
    a != null && b != null
      ? `<div class="sl-cmp"><span>${t}</span><b>${f1s(a, n)}${un}</b><b>${f1s(b, n)}${un}</b></div>`
      : '';
  const mu = slMudanca(Number(ant.media_cm), med.cm, Math.max(Number(am.margem) || 0, med.margem || 0));
  openSheet(`<div class="h2">Comparar com o teste anterior</div>
    <div class="sl-cmp sl-cmp-cab"><span></span><small>${fmtDia(ant.criado_em)}</small><small>${cfg.editavel ? 'Agora' : fmtDia(cfg.quando)}</small></div>
    ${lin('Altura média', Number(ant.media_cm), med.cm, ' cm')}
    ${lin('Melhor salto', Number(ant.melhor_cm), med.melhor, ' cm')}
    ${lin('Tempo de voo', am.vooMedio ?? am.voo, med.voo, ' s', 2)}
    ${lin('Tempo até decolar', am.tMovMedio ?? am.tMov, med.tMov, ' s', 2)}
    ${lin('RSI modificado', am.rsimodMedio ?? am.rsimod, med.rsimod, '', 2)}
    ${mu ? `<p class="small" style="margin-top:12px">${mu.d >= 0 ? '+' : ''}${f1s(mu.d)} cm (${mu.pct >= 0 ? '+' : ''}${f1s(mu.pct, 0)}%) na altura média. ${mu.real ? (mu.d > 0 ? 'Melhora real, maior que a variação normal do teste.' : 'Queda real, maior que a variação normal do teste.') : 'Dentro da variação normal do teste.'}</p>` : ''}
    <button class="btn block" data-close style="margin-top:14px">Fechar</button>`);
}
// conferência quadro a quadro, só antes de salvar
function slLigarEdicao(cfg, sel, desenhar) {
  const ss = cfg.ss;
  const refazer = () => {
    slItensDaSessao(cfg);
    cfg.sel = sel;
    desenhar();
  };
  if (sel >= 0) {
    const s = ss.saltos[sel];
    const foto = async (cvs, i) => {
      const ctx = cvs.getContext('2d');
      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, cvs.width, cvs.height);
      const f = ss.fr[i];
      const img = f ? await slFonte(ss.imgs.get(f.tv)) : null;
      if (!img) {
        ctx.fillStyle = '#8fa1c4';
        ctx.font = '600 15px Manrope, sans-serif';
        ctx.fillText('Sem foto deste quadro', 40, cvs.height / 2);
        return;
      }
      const sx = img.width / (ss.W || img.width);
      const p = f.p;
      const pes = p ? [31, 32, 29, 30].filter((k) => slVis(p, k)) : [];
      const peX = pes.length ? pes.reduce((a, k) => a + p[k][0], 0) / pes.length : (ss.W || img.width) / 2;
      const lado = Math.min(img.width, img.height) * 0.55;
      const cx = Math.max(lado / 2, Math.min(img.width - lado / 2, peX * sx));
      const cy = Math.max(lado / 2, Math.min(img.height - lado / 2, s.chao * sx - lado * 0.25));
      ctx.drawImage(img, cx - lado / 2, cy - lado / 2, lado, lado, 0, 0, cvs.width, cvs.height);
      const yC = ((s.chao * sx - (cy - lado / 2)) / lado) * cvs.height;
      ctx.strokeStyle = 'rgba(70,214,255,.95)';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, yC);
      ctx.lineTo(cvs.width, yC);
      ctx.stroke();
    };
    const cd = $app.querySelector('[data-cv="dec"]'),
      cp = $app.querySelector('[data-cv="pouso"]');
    if (cd) foto(cd, s.dec);
    if (cp) foto(cp, s.pouso);
    $app.querySelectorAll('[data-q]').forEach(
      (b) =>
        (b.onclick = () => {
          const qual = b.dataset.q,
            novo = s[qual] + Number(b.dataset.d);
          if (novo < 1 || novo >= ss.fr.length) return;
          if (qual === 'dec' && novo >= s.pouso - 2) return;
          if (qual === 'pouso' && novo <= s.dec + 2) return;
          s[qual] = novo;
          refazer();
        }),
    );
    const u = document.getElementById('sl-usar');
    if (u)
      u.onchange = () => {
        s.usar = u.checked;
        refazer();
      };
  }
  const bm = document.getElementById('sl-mais');
  if (bm) bm.onclick = () => slAoVivo(ss);
  document.getElementById('sl-recomecar').onclick = () => {
    if (!confirm('Apagar estes saltos e começar de novo?')) return;
    slSessao = null;
    slNovo(ss.alunoId);
  };
  document.getElementById('sl-descartar').onclick = () => {
    if (!confirm('Descartar este teste?')) return;
    slSessao = null;
    location.hash = '#/salto';
  };
  const bs = document.getElementById('sl-salvar');
  if (bs)
    bs.onclick = async () => {
      bs.disabled = true;
      bs.textContent = 'Salvando…';
      try {
        const id = await slSalvar(ss);
        slSessao = null;
        location.hash = '#/salto/r/' + id;
      } catch (e) {
        console.error(e);
        toast('Não foi possível salvar. Verifique a internet e tente de novo.', true);
        bs.disabled = false;
        bs.textContent = 'Salvar';
      }
    };
}
// itens do relatório a partir da sessão (medidas refeitas a cada ajuste)
function slItensDaSessao(cfg) {
  const ss = cfg.ss;
  cfg.itens = ss.saltos.map((s, k) => {
    const m = slMedir(ss.fr, s, ss.L, ss.fps);
    s.cm = m.cm;
    if (!ss.clips[k]) ss.clips[k] = slClipe(ss, s, m).catch(() => null);
    return { m, usar: s.usar, clip: ss.clips[k], tD: ss.fr[s.dec].t, faseDe: (i) => slFaseDe(i, s, m) };
  });
  const usados = cfg.itens.filter((x) => x.usar).map((x) => x.m);
  const av = [];
  if (ss.fps < 50)
    av.push(
      `Vídeo com ${Math.round(ss.fps)} quadros por segundo: a margem de erro é maior. Se o celular gravar em câmera lenta, envie o vídeo em câmera lenta.`,
    );
  if (usados.some((m) => m.joelhoPouso && m.joelhoPouso < 150))
    av.push('Em pelo menos um salto o pouso foi com o joelho dobrado, o que aumenta o tempo de voo e a altura.');
  if (usados.length > 1) {
    const md = slMetricasMedia(usados);
    if (md.cv > 10)
      av.push(
        `Os saltos variaram bastante entre si (${f1s(md.cv, 0)}%). Vale repetir descansado, com a mesma técnica em todos.`,
      );
  }
  if (usados.length < 3) av.push('O teste padrão tem 3 saltos. Toque em Saltar mais para completar.');
  cfg.avisos = av;
}
async function slRevisao(ss) {
  if (!ss.saltos.length) {
    toast('Nenhum salto foi achado. Tente de novo.', true);
    return slNovo(ss.alunoId);
  }
  loading();
  const { data: ant } = await sb
    .from('nx_saltos')
    .select('criado_em,melhor_cm,media_cm,metricas')
    .eq('aluno_id', ss.alunoId)
    .order('criado_em', { ascending: false })
    .limit(1);
  const cfg = {
    editavel: true,
    ss,
    peso: ss.peso,
    sexo: ss.sexo,
    nome: ss.nome,
    quando: ss.inicio,
    anterior: (ant && ant[0]) || null,
  };
  slItensDaSessao(cfg);
  slTela(cfg);
}

async function slSalvar(ss) {
  const id = crypto.randomUUID();
  const r = (x, n = 3) => (x == null || !isFinite(x) ? null : Math.round(x * 10 ** n) / 10 ** n);
  const saltos = [];
  const meds = [];
  for (const [k, s] of ss.saltos.entries()) {
    if (!s.usar) continue;
    const m = slMedir(ss.fr, s, ss.L, ss.fps);
    meds.push(m);
    const fotos = {};
    for (const qual of ['dec', 'pouso']) {
      try {
        const b = await slBlob(ss.imgs.get(ss.fr[s[qual]].tv));
        if (!b) continue;
        const path = `${S.org.id}/${ss.alunoId}/salto/${id}-${k}-${qual}.jpg`;
        const up = await sb.storage.from('nx-fotos').upload(path, b, { contentType: 'image/jpeg' });
        if (!up.error) fotos[qual] = path;
      } catch {}
    }
    let clip = null;
    try {
      const cl = await (ss.clips[k] || slClipe(ss, s, m));
      const b = cl && (await new Promise((ok) => cl.img.toBlob(ok, 'image/jpeg', 0.72)));
      const path = `${S.org.id}/${ss.alunoId}/salto/${id}-${k}-filme.jpg`;
      const up = b ? await sb.storage.from('nx-fotos').upload(path, b, { contentType: 'image/jpeg' }) : { error: 1 };
      if (!up.error)
        clip = {
          path,
          fw: cl.fw,
          fh: cl.fh,
          cols: cl.cols,
          fr: cl.fr.map((q) => ({ t: r(q.t, 4), f: slFaseDe(q.i, s, m), pts: q.pts })),
        };
    } catch (e) {
      console.warn('filme do salto', e);
    }
    saltos.push({
      n: k + 1,
      cm: r(m.cm, 1),
      voo: r(m.voo, 4),
      v: r(m.v, 3),
      margem: r(m.margem, 1),
      tMov: r(m.tMov),
      tExc: r(m.tExc),
      tCon: r(m.tCon),
      ftct: r(m.ftct),
      rsimod: r(m.rsimod),
      vCon: r(m.vCon),
      prof: r(m.prof),
      hpo: r(m.hpo),
      joelhoPouso: r(m.joelhoPouso, 0),
      t: [r(ss.fr[s.dec].t, 4), r(ss.fr[s.pouso].t, 4)],
      fotos,
      clip,
    });
  }
  const res = slResumo(meds, ss.peso);
  const md = slMetricasMedia(meds);
  const cfg = { ss };
  slItensDaSessao(cfg);
  const met = {};
  Object.entries(res).forEach(([k, x]) => (met[k] = r(x)));
  Object.assign(met, {
    vooMedio: r(md.voo, 4),
    vMedio: r(md.v),
    tMovMedio: r(md.tMov),
    rsimodMedio: r(md.rsimod),
    cvMedio: r(md.cv, 2),
    margem: r(md.margem, 2),
  });
  const { error } = await sb.from('nx_saltos').insert({
    id,
    org_id: S.org.id,
    aluno_id: ss.alunoId,
    fps: Math.round(ss.fps),
    fator: ss.fator || 1,
    peso_kg: ss.peso,
    saltos,
    melhor_cm: r(res.melhor_cm, 1),
    media_cm: r(res.media_cm, 1),
    metricas: met,
    avisos: cfg.avisos.filter((a) => !a.includes('Saltar mais')),
  });
  if (error) throw error;
  return id;
}

async function slResultado(id) {
  const { data: x } = await sb.from('nx_saltos').select('*').eq('id', id).maybeSingle();
  if (!x) {
    $app.innerHTML = `<a class="back" href="#/salto">${I.back} Salto vertical</a><div class="empty"><div class="h3">Teste não encontrado</div></div>`;
    return;
  }
  const [{ data: hist }, mb] = await Promise.all([
    sb
      .from('nx_saltos')
      .select('id,criado_em,melhor_cm,media_cm,metricas')
      .eq('aluno_id', x.aluno_id)
      .order('criado_em'),
    slMembro(x.aluno_id),
  ]);
  const lista = hist || [];
  const idx = lista.findIndex((h) => h.id === x.id);
  const carregar = async (cl) => {
    if (!cl || !cl.path) return null;
    try {
      const { data } = await sb.storage.from('nx-fotos').createSignedUrl(cl.path, 3600);
      const img = await new Promise((ok, err) => {
        const im = new Image();
        im.onload = () => ok(im);
        im.onerror = err;
        im.src = data.signedUrl;
      });
      return { ...cl, img };
    } catch {
      return null;
    }
  };
  const itens = (x.saltos || []).map((sj) => ({
    m: { ...sj, h: sj.cm / 100 },
    usar: true,
    clip: sj.clip ? carregar(sj.clip) : null,
    tD: sj.t ? sj.t[0] : null,
  }));
  slTela({
    editavel: false,
    itens,
    peso: x.peso_kg,
    sexo: mb.sexo,
    nome: mb.nome,
    quando: x.criado_em,
    avisos: x.avisos || [],
    anterior: idx > 0 ? lista[idx - 1] : null,
    lista,
    id: x.id,
  });
}

async function slLista() {
  let q = sb
    .from('nx_saltos')
    .select('id,aluno_id,criado_em,melhor_cm,media_cm,saltos')
    .order('criado_em', { ascending: false })
    .limit(80);
  if (!S.staff) q = q.eq('aluno_id', S.user.id);
  else q = q.eq('org_id', S.org.id);
  const { data, error } = await q;
  let nomes = {};
  if (S.staff && data && data.length) {
    const { data: ms } = await sb
      .from('nx_membros')
      .select('user_id,nome')
      .in('user_id', [...new Set(data.map((x) => x.aluno_id))]);
    (ms || []).forEach((m) => (nomes[m.user_id] = m.nome));
  }
  const itens = (data || [])
    .map(
      (x) =>
        `<a class="list-item" href="#/salto/r/${x.id}" style="color:inherit"><span class="ativ-ic">${SL_IC}</span><div class="grow"><b>${f1s(Number(x.melhor_cm))} cm${S.staff ? ' · ' + esc(nomes[x.aluno_id] || 'Aluno') : ''}</b><div class="small muted">${fmtDia(x.criado_em)} · ${(x.saltos || []).length} ${(x.saltos || []).length === 1 ? 'salto' : 'saltos'} · média ${f1s(Number(x.media_cm))} cm</div></div>${I.chev}</a>`,
    )
    .join('');
  $app.innerHTML = `<a class="back" href="#/mais">${I.back} Mais</a>
    <p class="eyebrow">Teste de potência das pernas</p><h1 class="h1">Salto vertical (CMJ)</h1>
    <p class="small muted" style="margin-top:6px">A altura sai do tempo que você fica no ar, quadro a quadro no vídeo, o mesmo método dos apps comparados com plataforma de força. Com o seu peso, o app calcula também a potência e a força das pernas.</p>
    <button class="btn block" id="sl-novo" style="margin-top:16px">${I.plus} Novo teste</button>
    ${error ? `<p class="small muted" style="margin-top:12px">${esc(error.message)}</p>` : ''}
    <div class="stack" style="margin-top:16px">${itens || '<div class="empty"><div class="h3">Nenhum teste ainda</div><p class="small">Faça o primeiro: 3 saltos num vídeo só.</p></div>'}</div>`;
  document.getElementById('sl-novo').onclick = () => {
    if (!S.staff) return (location.hash = '#/salto/novo');
    slEscolherAluno();
  };
}

async function slEscolherAluno() {
  const { data } = await sb
    .from('nx_membros')
    .select('user_id,nome')
    .eq('org_id', S.org.id)
    .eq('papel', 'aluno')
    .eq('ativo', true)
    .order('nome');
  openSheet(
    `<div class="h2">De quem é o teste?</div><input class="input" id="sl-b" type="search" placeholder="Buscar aluno" style="margin-top:12px"><div class="stack" id="sl-al" style="margin-top:10px;max-height:55vh;overflow:auto">${(
      data || []
    )
      .map(
        (m) =>
          `<button class="list-item" data-id="${m.user_id}" data-n="${esc((m.nome || '').toLowerCase())}" style="width:100%;text-align:left">${esc(m.nome)}</button>`,
      )
      .join('')}</div>`,
    (r) => {
      r.querySelector('#sl-b').oninput = (e) => {
        const q = e.target.value.toLowerCase();
        r.querySelectorAll('[data-id]').forEach((b) => (b.hidden = !!q && !b.dataset.n.includes(q)));
      };
      r.querySelectorAll('[data-id]').forEach(
        (b) =>
          (b.onclick = () => {
            // fechar a janela volta um passo no histórico e desfaria a navegação: a tela nova ocupa o lugar da janela
            const h = '#/salto/novo/' + b.dataset.id;
            closeSheet(true);
            if (history.state && history.state.nxPainel) trocarRota(h);
            else location.hash = h;
          }),
      );
    },
  );
}

/* Vídeo do salto com o esqueleto por cima, como nos apps de análise: cada quadro guardado com os pontos do corpo,
   a fase do movimento (parado, descida, impulsão, voo, pouso), o tempo no ar e a altura subindo ao vivo. */
const SL_K = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
const SL_OSSOS = [
  [11, 12],
  [11, 23],
  [12, 24],
  [23, 24],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
  [27, 29],
  [29, 31],
  [27, 31],
  [28, 30],
  [30, 32],
  [28, 32],
];
const SL_FASES = [
  ['Parado', '#cfe3ff'],
  ['Descida', '#8fd8ff'],
  ['Impulsão', '#46d6ff'],
  ['No ar', '#46d6ff'],
  ['Pouso', '#2f6bff'],
];
function slFaseDe(i, s, m) {
  if (i >= s.pouso) return 4;
  if (i >= s.dec) return 3;
  if (m && m.iBaixo != null && i >= m.iBaixo && m.iIni != null) return 2;
  if (m && m.iIni != null && i >= m.iIni) return 1;
  return 0;
}
// esqueleto: linhas e juntas em círculo vazado; ao vivo em azul da Nexos, no vídeo em branco
function slDesenharCorpo(ctx, pts, w, h, cor, vivo) {
  const lw = Math.max(2, w / 150);
  const linha = vivo ? cor : 'rgba(255,255,255,.95)';
  ctx.lineCap = 'round';
  ctx.lineWidth = lw;
  ctx.strokeStyle = linha;
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = 3;
  ctx.beginPath();
  SL_OSSOS.forEach(([a, b]) => {
    const pa = pts.get(a),
      pb = pts.get(b);
    if (!pa || !pb) return;
    ctx.moveTo(pa[0] * w, pa[1] * h);
    ctx.lineTo(pb[0] * w, pb[1] * h);
  });
  // tronco: do meio dos quadris ao meio dos ombros e à cabeça
  const m = (a, b) =>
    pts.get(a) && pts.get(b) ? [(pts.get(a)[0] + pts.get(b)[0]) / 2, (pts.get(a)[1] + pts.get(b)[1]) / 2] : null;
  const mq = m(23, 24),
    mo = m(11, 12),
    cab = pts.get(0);
  if (mq && mo) {
    ctx.moveTo(mq[0] * w, mq[1] * h);
    ctx.lineTo(mo[0] * w, mo[1] * h);
    if (cab) ctx.lineTo(cab[0] * w, cab[1] * h);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  const r = Math.max(3.5, w / 70);
  const junta = (q, grande) => {
    ctx.beginPath();
    ctx.arc(q[0] * w, q[1] * h, grande ? r * 1.6 : r, 0, 7);
    ctx.fillStyle = vivo ? 'rgba(4,18,43,.55)' : 'rgba(0,0,0,.25)';
    ctx.fill();
    ctx.lineWidth = lw * 0.9;
    ctx.strokeStyle = vivo ? cor : '#fff';
    ctx.stroke();
  };
  pts.forEach((q, k) => k !== 0 && junta(q));
  if (cab) junta(cab);
  if (mq) junta(mq, true);
  if (mo) junta(mo);
}
// monta o filme do salto: uma imagem só (os quadros em grade) e a lista de pontos de cada quadro
async function slClipe(st, s, m) {
  const fr = st.fr;
  const tt = (i) => fr[i] && fr[i].t;
  const t0 = (m && m.iIni != null ? tt(m.iIni) : tt(s.dec) - 1) - 0.4,
    t1 = tt(s.pouso) + 0.6;
  let a = s.dec,
    b = s.pouso;
  while (a > 0 && fr[a - 1].t >= t0) a--;
  while (b < fr.length - 1 && fr[b + 1].t <= t1) b++;
  const passo = Math.max(1, Math.ceil((b - a + 1) / 90));
  const idx = new Set();
  for (let i = a; i <= b; i += passo) idx.add(i);
  [s.dec, s.dec - 1, s.pouso, s.pouso - 1, m && m.iIni, m && m.iBaixo].forEach(
    (i) => i != null && i >= a && i <= b && idx.add(i),
  );
  const lista = [...idx].sort((x, y) => x - y);
  const fw = 300,
    fh = Math.round((fw * (st.H || 1920)) / (st.W || 1080)),
    cols = 8;
  const cv = document.createElement('canvas');
  cv.width = fw * cols;
  cv.height = fh * Math.ceil(lista.length / cols);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#0b1834';
  ctx.fillRect(0, 0, cv.width, cv.height);
  for (const [n, i] of lista.entries()) {
    try {
      const bruto = await (st.imgs.get(+fr[i].tv.toFixed(4)) || st.imgs.get(fr[i].tv));
      const bm = await slFonte(bruto);
      if (!bm) continue;
      ctx.drawImage(bm, (n % cols) * fw, Math.floor(n / cols) * fh, fw, fh);
      // o bitmap feito aqui (vídeo enviado) é solto; o da câmera ao vivo é solto pela própria câmera
      if (bruto instanceof Blob && bm.close) bm.close();
    } catch {}
  }
  const W = st.W || 1,
    H = st.H || 1;
  return {
    img: cv,
    fw,
    fh,
    cols,
    fr: lista.map((i) => {
      const p = fr[i].p;
      const pts = [];
      SL_K.forEach((k) => {
        if (slVis(p, k)) pts.push(k, +(p[k][0] / W).toFixed(4), +(p[k][1] / H).toFixed(4));
      });
      return { i, t: fr[i].t, pts };
    }),
  };
}
/* tocador no jeito dos apps de análise: o vídeo com o esqueleto, o botão de tocar e o tempo em cima do vídeo,
   e a régua embaixo para arrastar quadro a quadro. cl = {img, fw, fh, cols, fr:[{t, f, pts}]} */
function slTocador(el, cl, info) {
  const n = cl.fr.length;
  el.innerHTML = `<div class="sl-pl"><canvas></canvas>
    <button type="button" class="sl-pl-play" aria-label="Tocar ou pausar">❚❚</button><span class="sl-pl-t"></span>
    <button type="button" class="sl-pl-vel">0,25x</button><button type="button" class="sl-pl-tela" aria-label="Tela cheia">⛶</button></div>
    <div class="sl-regua"><div class="sl-regua-m"></div><input type="range" min="0" max="${n - 1}" value="0" aria-label="Quadro do vídeo"></div>`;
  const box = el.querySelector('.sl-pl'),
    cv = el.querySelector('canvas'),
    ctx = cv.getContext('2d'),
    rg = el.querySelector('input'),
    bp = el.querySelector('.sl-pl-play'),
    bv = el.querySelector('.sl-pl-vel'),
    tx = el.querySelector('.sl-pl-t');
  const esc = 2;
  cv.width = cl.fw * esc;
  cv.height = cl.fh * esc;
  const fase = (q) => (q.f != null ? q.f : info.faseDe ? info.faseDe(q.i) : 0);
  const kDec = cl.fr.findIndex((q) => fase(q) >= 3);
  const kPouso = cl.fr.findIndex((q) => fase(q) >= 4);
  const tDec = kDec >= 0 ? cl.fr[kDec].t : null;
  // marcas da decolagem e do pouso na régua
  const mk = el.querySelector('.sl-regua-m');
  [kDec, kPouso].forEach((k) => {
    if (k < 0) return;
    const i = document.createElement('i');
    i.style.left = (k / Math.max(1, n - 1)) * 100 + '%';
    mk.appendChild(i);
  });
  const pontos = (q) => {
    const m = new Map();
    for (let j = 0; j < q.pts.length; j += 3) m.set(q.pts[j], [q.pts[j + 1], q.pts[j + 2]]);
    return m;
  };
  const yDec = (() => {
    if (kDec < 0) return null;
    const m = pontos(cl.fr[kDec]);
    const h = [23, 24].filter((k) => m.has(k)).map((k) => m.get(k)[1]);
    return h.length ? h.reduce((s, x) => s + x, 0) / h.length : null;
  })();
  let k = 0,
    tocando = true,
    vel = 0.25,
    ultimo = performance.now(),
    tempo = cl.fr[0].t,
    espera = 0.4;
  const W = cv.width,
    H = cv.height;
  const fs = Math.round(W / 18);
  const pill = (txt, x, y, bg, fg, dir) => {
    ctx.font = `800 ${fs}px Manrope, system-ui, sans-serif`;
    const tw = ctx.measureText(txt).width + fs * 1.2;
    const x0 = dir === 'd' ? x - tw : dir === 'c' ? x - tw / 2 : x;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x0, y, tw, fs * 1.75, fs * 0.88);
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.fillText(txt, x0 + fs * 0.6, y + fs * 1.22);
  };
  const desenhar = () => {
    const q = cl.fr[k];
    ctx.drawImage(cl.img, (k % cl.cols) * cl.fw, Math.floor(k / cl.cols) * cl.fh, cl.fw, cl.fh, 0, 0, W, H);
    const f = fase(q);
    const [nome, cor] = SL_FASES[f];
    if (f >= 3 && yDec != null) {
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = 'rgba(70,214,255,.95)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, yDec * H);
      ctx.lineTo(W, yDec * H);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    slDesenharCorpo(ctx, pontos(q), W, H, cor, false);
    pill(nome, fs * 0.7, fs * 0.7, cor, '#04122b');
    if (f >= 3 && tDec != null) {
      const dt = Math.max(0, f === 4 ? info.voo : q.t - tDec);
      pill(`${f1s(dt, 2)} s no ar`, W - fs * 0.7, fs * 0.7, 'rgba(4,18,43,.8)', '#fff', 'd');
      // altura pela física do voo (a mesma conta do resultado)
      const v0 = (SL_G * info.voo) / 2;
      const z = f === 4 ? info.cm : Math.max(0, (v0 * dt - (SL_G * dt * dt) / 2) * 100);
      ctx.font = `800 ${Math.round(fs * 3)}px Manrope, system-ui, sans-serif`;
      const txt = f1s(z);
      const tw = ctx.measureText(txt).width;
      ctx.shadowColor = 'rgba(0,0,0,.55)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#fff';
      ctx.fillText(txt, W / 2 - tw / 2 - fs * 0.6, H * 0.42);
      ctx.font = `700 ${Math.round(fs * 1.2)}px Manrope, system-ui, sans-serif`;
      ctx.fillText('cm', W / 2 + tw / 2 - fs * 0.4, H * 0.42);
      ctx.shadowBlur = 0;
      if (f === 4 && info.rotulo)
        pill(info.rotulo, W / 2, H * 0.42 + fs * 0.9, 'rgba(255,255,255,.92)', '#04122b', 'c');
    }
    rg.value = k;
    const tt = q.t;
    tx.textContent = `${Math.floor(tt / 60)}:${(tt % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;
  };
  const passo = (agora) => {
    if (!el.isConnected) return;
    const dt = Math.min(0.1, (agora - ultimo) / 1000);
    ultimo = agora;
    if (tocando) {
      if (espera > 0) espera -= dt;
      else {
        tempo += dt * vel;
        while (k < n - 1 && cl.fr[k + 1].t <= tempo) k++;
        if (k >= n - 1) {
          k = 0;
          tempo = cl.fr[0].t;
          espera = 0.9;
        }
        desenhar();
      }
    }
    requestAnimationFrame(passo);
  };
  const pausar = () => {
    tocando = false;
    bp.textContent = '▶';
  };
  bp.onclick = () => {
    tocando = !tocando;
    bp.textContent = tocando ? '❚❚' : '▶';
    tempo = cl.fr[k].t;
  };
  const vels = [0.1, 0.25, 1];
  bv.onclick = () => {
    vel = vels[(vels.indexOf(vel) + 1) % vels.length];
    bv.textContent = String(vel).replace('.', ',') + 'x';
  };
  rg.oninput = () => {
    pausar();
    k = Number(rg.value);
    tempo = cl.fr[k].t;
    desenhar();
  };
  el.querySelector('.sl-pl-tela').onclick = () => {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else (box.requestFullscreen || box.webkitRequestFullscreen).call(box);
    } catch {}
  };
  desenhar();
  requestAnimationFrame(passo);
}
