/* Nexos App · Base Nexos 2027 (ciclo de base de corrida da temporada).
   Parte 27b: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo.
   Base com estímulo moderado (Z3, esforço 6 a 7 de 10) em repetições que vão crescendo, rodagem leve de verdade e longão
   crescendo até o alvo da prova. Três escolhas montam o ciclo:
   · nível: experiente (6 semanas, até meados de janeiro), intermediário (9, até o começo de fevereiro), iniciante (12, até o fim de fevereiro);
   · prova: 5, 10, 21 ou 42 km (dá o volume da semana e o tamanho do longão no fim da base);
   · dias por semana: 3, 4 ou 5 (como o volume se divide; maratona a partir de 4).
   Começando em 07/12, a 3ª semana cai no Natal e é mais leve; depois, uma mais leve a cada 3, e a última termina com teste de 5 km.
   Base: distribuição piramidal, com quase tudo leve e o resto moderado (Casado et al. 2022; Seiler 2010); sublimiar com pausas curtas no
   estilo norueguês (Haugen et al. 2022); volume crescendo aos poucos (Frandsen et al. 2025; Nielsen et al. 2014); três corridas por
   semana bem distribuídas (FIRST, Furman University). */
'use strict';

CIC_OBJ.unshift(['basenx', 'Base Nexos 2027']);

const BNX_NIV = [
  ['exp', 'Experiente', 'ava', 6, 'até meados de janeiro'],
  ['int', 'Intermediário', 'int', 9, 'até o começo de fevereiro'],
  ['ini', 'Iniciante', 'ini', 12, 'até o fim de fevereiro'],
];
const BNX_PROVA = [
  ['5k', '5 km'],
  ['10k', '10 km'],
  ['21k', '21 km'],
  ['42k', '42 km'],
];
// no fim da base: km da semana com 4 dias [iniciante, intermediário, experiente] e longão
const BNX_ALVO = {
  '5k': { km: [20, 25, 30], lon: [8, 9, 10] },
  '10k': { km: [30, 35, 40], lon: [12, 13, 14] },
  '21k': { km: [40, 47, 55], lon: [16, 17, 18] },
  '42k': { km: [50, 60, 70], lon: [20, 22, 24] },
};
const BNX_DIAS = { 3: 0.8, 4: 0.92, 5: 1 };
// dias da semana (0 = segunda): longão no domingo, moderado na terça
const BNX_SLOTS = {
  3: { mod: 1, meio: 3, lon: 6, leves: [] },
  4: { mod: 1, meio: 4, lon: 6, leves: [2] },
  5: { mod: 1, meio: 3, lon: 6, leves: [0, 4] },
};
const BNX_OBS =
  'Moderado (Z3, esforço 6 a 7 de 10): todas as repetições no mesmo ritmo, terminando com a sensação de que dava para mais 3 ou 4. Guie pelo ritmo e pela sensação: em repetições curtas a frequência cardíaca demora a subir e marca menos que o esforço real.';
const bnxDist = (m) => (m >= 1000 ? String(m / 1000).replace('.', ',') + ' km' : m + ' m');
const sModNx = (n, m, pausa, aq) =>
  cT(
    'ritmo',
    `Moderado ${n} × ${bnxDist(m)}`,
    [_A(aq), serie(n, [_C(m, 'm', 'maratona'), _R(pausa, 'min')]), _D(1)],
    BNX_OBS,
  );
const sProgNx = (km, fim) =>
  cT(
    'fartlek',
    `Progressivo ${String(r05(km)).replace('.', ',')} km`,
    [_C(r05(km - fim), 'km', 'leve'), _C(fim, 'km', 'maratona')],
    `Comece leve (ritmo de conversa) e faça os últimos ${fim} km no moderado, sem passar do esforço 7 de 10.`,
  );
const sLeveNx = (km) =>
  cT('longao', `Longão ${String(r05(km)).replace('.', ',')} km leve`, [_C(r05(km), 'km', 'leve')], OBS.lon);

// moderado da semana: 500 m que vão aumentando, depois 1 km e, no fim, blocos maiores conforme a prova
function bnxMod(n, prova, p, f = 1) {
  const k = { ini: 0, int: 1, exp: 2 }[n],
    ini = n === 'ini',
    aq = ini ? 2 : 3;
  const reps = (a, b) => Math.max(ini ? 3 : 4, Math.round(lerp(a, b, p) * f));
  if (p <= 0.45) {
    const q = p / 0.45;
    return sModNx(Math.max(ini ? 3 : 4, Math.round(lerp([4, 5, 6][k], [8, 10, 10][k], q) * f)), 500, ini ? 1.5 : 1, aq);
  }
  if (p <= 0.75) {
    const q = (p - 0.45) / 0.3;
    return sModNx(Math.max(2, Math.round(lerp([3, 4, 4][k], [5, 5, 6][k], q) * f)), 1000, ini ? 1.5 : 1, aq);
  }
  const fim = {
    '5k': [5, 6, 6].map((x) => [x, 1000]),
    '10k': [
      [2, 2000],
      [3, 2000],
      [3, 2000],
    ],
    '21k': [
      [2, 2000],
      [3, 2000],
      [2, 3000],
    ],
    '42k': [
      [2, 2000],
      [2, 3000],
      [2, 4000],
    ],
  }[prova][k];
  const [nr, m] = fim;
  return sModNx(m === 1000 ? reps(nr - 1, nr) : Math.max(2, Math.round(nr * f)), m, ini ? 2 : 1.5, aq);
}

function gerarBaseNx(c) {
  const { bn: n, prova, dias } = c,
    k = { ini: 0, int: 1, exp: 2 }[n],
    perfil = perfilNiv(c.niv),
    sem = c.sem,
    sl = BNX_SLOTS[dias];
  // iniciante mirando maratona: a base segue o volume da meia (o específico de maratona vem depois)
  const alvo = BNX_ALVO[n === 'ini' && prova === '42k' ? '21k' : prova];
  const V1 = alvo.km[k] * BNX_DIAS[dias],
    L1 = alvo.lon[k],
    V0 = V1 * [0.55, 0.62, 0.7][k],
    L0 = L1 * [0.5, 0.58, 0.65][k];
  // semanas mais leves: a 3ª (Natal, começando em 07/12) e depois uma a cada 3; a última é a do teste
  const rec = (i) => i < sem - 1 && i % 3 === 2;
  const cargas = Array.from({ length: sem }, (_, i) => i).filter((i) => !rec(i) && i < sem - 1);
  const pDe = (i) => {
    const j = cargas.filter((x) => x <= i).length - 1;
    return cargas.length > 1 ? Math.max(0, j) / (cargas.length - 1) : 1;
  };
  const leve = (km, acel) => sRod(Math.max(n === 'ini' ? 3 : 4, km), acel);
  return Array.from({ length: sem }, (_, i) => {
    const teste = i === sem - 1,
      r = rec(i),
      p = pDe(i),
      f = teste ? 0.7 : r ? 0.72 : 1;
    const V = lerp(V0, V1, p) * f,
      L = teste ? 0 : lerp(L0, L1, p) * (r ? 0.75 : 1);
    // semana do teste: terça leve com acelerações, para chegar inteiro no teste de domingo
    const mod = teste ? sRod(n === 'ini' ? 4 : 6, true) : bnxMod(n, prova, p, r ? 0.6 : 1);
    const S = [[sl.mod, mod]];
    if (teste) S.push([sl.lon, sTesteK(5)]);
    else S.push([sl.lon, sLeveNx(L)]);
    const usado = S.reduce((a, [, t]) => a + kmDe(t, perfil), 0);
    const slotsLeves = [sl.meio, ...sl.leves],
      cada = Math.max(0, V - usado) / slotsLeves.length,
      teto = Math.max(5, (L || L1 * 0.6) * 0.75);
    slotsLeves.forEach((d, j) => {
      const km = Math.min(teto, cada);
      // dia do meio: progressivo para intermediário e experiente (com 3 ou 5 dias), leve com acelerações para o iniciante
      if (j === 0 && n !== 'ini' && dias !== 4 && !r && !teste && p > 0) S.push([d, sProgNx(Math.max(5, km), 2)]);
      else S.push([d, leve(km, j === slotsLeves.length - 1 && !teste)]);
    });
    return { fase: teste ? 'Teste' : 'Base', rec: r, sess: S.sort((a, b) => a[0] - b[0]) };
  });
}

BNX_NIV.forEach(([bn, nivNome, niv, sem, ate]) =>
  BNX_PROVA.forEach(([prova, provaNome]) =>
    [3, 4, 5].forEach((dias) => {
      if (prova === '42k' && dias === 3) return;
      CICLOS_CORR.push({
        id: `bnx-${bn}-${prova}-${dias}`,
        obj: 'basenx',
        niv,
        bn,
        prova,
        dias,
        sem,
        nome: `Base Nexos 2027 · ${nivNome} · ${provaNome} · ${dias} dias`,
        modo: 'basenx',
        gen: gerarBaseNx,
        desc: `${sem} semanas, começando em 07/12 e indo ${ate}. Moderado no Z3 em repetições que vão crescendo, rodagem leve e longão crescendo até o alvo da prova. A 3ª semana (Natal) é mais leve, e a última fecha com teste de 5 km.${bn === 'ini' && prova === '42k' ? ' Iniciante mirando maratona: a base segue o volume da meia, e o específico de maratona vem depois.' : ''}`,
      });
    }),
  ),
);
const bnxSel = () => store.get('nx-bnx', { n: 'int', p: '21k', d: 4 });
const bnxId = (s) => `bnx-${s.n}-${s.p}-${s.p === '42k' && s.d === 3 ? 4 : s.d}`;
// escolha de nível, prova e dias (na biblioteca e no próprio ciclo)
function bnxPickerHTML(c) {
  const s = c ? { n: c.bn, p: c.prova, d: c.dias } : bnxSel();
  const lk = (o) => '#/treinos/ciclos/' + bnxId({ ...s, ...o });
  const chip = (on, href, txt, off) =>
    off
      ? `<span class="chip" style="opacity:.4" title="Maratona a partir de 4 dias por semana">${txt}</span>`
      : `<a class="chip ${on ? 'on' : ''}" href="${href}" style="text-decoration:none">${txt}</a>`;
  return `<div class="card bnx-pick" style="margin-top:12px">
    <p class="small muted">Nível</p><div class="chips wrap" style="margin-top:6px">${BNX_NIV.map(([k, nome, , sem]) => chip(s.n === k, lk({ n: k }), `${nome} · ${sem} sem`)).join('')}</div>
    <p class="small muted" style="margin-top:10px">Prova</p><div class="chips wrap" style="margin-top:6px">${BNX_PROVA.map(([k, nome]) => chip(s.p === k, lk({ p: k, d: k === '42k' && s.d === 3 ? 4 : s.d }), nome)).join('')}</div>
    <p class="small muted" style="margin-top:10px">Dias de corrida por semana</p><div class="chips wrap" style="margin-top:6px">${[3, 4, 5].map((d) => chip(s.d === d, lk({ d }), `${d} dias`, s.p === '42k' && d === 3)).join('')}</div>
    ${s.p === '42k' ? '<p class="tiny dim" style="margin-top:8px">Maratona a partir de 4 dias: com 3, o longão carregaria peso demais.</p>' : ''}
  </div>`;
}
const BNX_INFO = `<div class="card cic-macro" style="margin-top:12px"><span class="eyebrow">Base Nexos 2027</span><p class="small" style="margin-top:6px">A base da temporada: o estímulo da semana é moderado, no Z3, em repetições que vão crescendo (500 m, depois 1 km e, no fim, blocos maiores para quem vai de meia ou maratona). O resto é leve de verdade, e o longão cresce até o alvo da prova. Escolha o nível, a prova e quantos dias o aluno corre por semana.</p></div>`;
