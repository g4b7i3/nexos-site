/* Nexos App · Hyrox Nexos: corrida para Hyrox (biblioteca de treinos e ciclos de 12 semanas por nível).
   Parte 31zu: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo.

   Base científica:
   · formato oficial: 8 × 1 km de corrida, cada um seguido de uma estação (SkiErg, sled push, sled pull, burpee com
     salto, remo, farmer's carry, afundo com sandbag e wall balls). A corrida é cerca de 50 a 60% do tempo de prova;
   · o que mais prevê o resultado é a capacidade aeróbia (VO₂máx, limiar e volume de treino de resistência), mais
     que a força máxima (Brandt et al., Frontiers in Physiology, 2025);
   · por isso: a maior parte do volume leve e o resto em limiar e VO₂ (Seiler 2010; Stöggl & Sperlich 2014); com 3 a 4
     corridas por semana a qualidade fica entre 25 e 40% da corrida, com o limiar
     controlado e pausas curtas no estilo norueguês (Casado et al. 2022; Haugen et al. 2022);
   · corrida comprometida: correr logo depois de um exercício que cansa as pernas, o mesmo que acontece na prova,
     onde os kms 5 a 8 concentram a maior perda de tempo. Treinada em dose pequena no fim das sessões de qualidade
     e em blocos de 1 km + estação na fase específica (princípio da especificidade);
   · treino concorrente: força e corrida em dias separados ou com pelo menos 6 h de intervalo, para reduzir a
     interferência (Wilson et al. 2012; Egan & Sharples 2023);
   · progressão do longo de no máximo ~10% por semana, semana de recuperação a cada 3 de carga e polimento de
     7 a 10 dias, com menos volume e a mesma intensidade (Bosquet et al. 2007). */
'use strict';

const HX_RP = { ini: 'maratona', int: 'maratona', ava: 'limiar', pro: 'limiar' }; // ritmo de prova de cada nível
// estações sem aparelho para o fim das corridas (dose de cada nível)
const HX_ST = {
  ini: [
    '12 afundos alternados',
    '6 burpees com salto à frente',
    '15 wall balls (ou agachamentos com braços para cima)',
  ],
  int: [
    '16 afundos alternados',
    '8 burpees com salto à frente',
    '20 wall balls (ou agachamentos com braços para cima)',
  ],
  ava: [
    '20 afundos alternados',
    '10 burpees com salto à frente',
    '25 wall balls (ou agachamentos com braços para cima)',
  ],
  pro: [
    '24 afundos alternados',
    '12 burpees com salto à frente',
    '30 wall balls (ou agachamentos com braços para cima)',
  ],
};
const HX_ST_MIN = { ini: 1.5, int: 1.5, ava: 1.5, pro: 1.5 };
// as 8 estações oficiais, na ordem, com o tempo médio esperado de cada nível (min)
const HX_PROVA = [
  ['SkiErg 1.000 m', [6, 5, 4.5, 3.5]],
  ['Sled push 50 m', [4, 3, 2.5, 2]],
  ['Sled pull 50 m', [5, 4, 3.5, 3]],
  ['Burpee com salto à frente 80 m', [6, 5, 4, 3]],
  ['Remo 1.000 m', [5, 4.5, 4, 3.5]],
  ["Farmer's carry 200 m", [2.5, 2, 2, 1.5]],
  ['Afundo com sandbag 100 m', [6, 5, 4, 3]],
  ['100 wall balls', [8, 6.5, 5, 4]],
];
const HX_IDX = { ini: 0, int: 1, ava: 2, pro: 3 };
const hxE = (t, min) => ({ k: 'es', v: min, med: 'min', z: 'rec', t });

const HX_OBS = {
  rp: 'Ritmo de prova: o ritmo que você aguenta por mais de uma hora, uns 20 a 40 s/km mais lento que o seu ritmo de 5 km. Todos os km iguais.',
  lim: 'Limiar controlado no estilo norueguês: todas as repetições no mesmo ritmo, esforço 7 de 10. No Hyrox a corrida é mais da metade da prova e a capacidade aeróbia é o que mais pesa no resultado.',
  vo2: 'Forte (Z5), com todas as repetições iguais. Sobe o teto aeróbio (VO₂máx), que ajuda a correr e a recuperar entre as estações.',
  fart: 'Fartlek: 1 min um pouco mais rápido (Z3) e 2 min leve. Prepara o corpo para o limiar das próximas semanas.',
  fin: 'No fim, faça a estação sem pausa e saia correndo direto para o último km no ritmo de prova. É a corrida comprometida: treina correr com as pernas cansadas, onde mais se perde tempo na prova.',
  comp: 'Corrida comprometida: 1 km no ritmo de prova e, sem parar, a estação. O objetivo é manter o mesmo ritmo em todos os km, mesmo com as pernas cansadas.',
  longo:
    'Longo leve (Z2), ritmo de conversa. Constrói a base aeróbia, o maior preditor de resultado no Hyrox. Não precisa ser muito longo.',
  leve: 'Rodagem leve (Z2), ritmo de conversa. Ajuda a recuperar e soma volume aeróbio sem cansar.',
  sim: 'Simulação: 1 km no ritmo de prova e a estação, sem parar. Use para testar o ritmo, a hidratação e a transição. Com acesso a SkiErg, remo e trenó, faça as estações oficiais.',
  pol: 'Polimento: menos volume e a mesma intensidade, para chegar descansado e afiado na prova.',
  prova:
    'Prova Hyrox: 8 × 1 km, cada um seguido de uma estação. Saia no ritmo de prova, nunca mais rápido no primeiro km: quem começa forte quebra na metade.',
};

// ---------- blocos de sessão ----------
const hxAq = () => _A(12, 'min'),
  hxDq = () => _D(8, 'min');
function hxQ1(niv, reps, rec, z, fin, w = 0) {
  const st = HX_ST[niv][w % 3];
  const est = [hxAq(), serie(reps, [_C(1, 'km', z), _R(rec, 'min')])];
  if (fin) est.push(hxE(st, HX_ST_MIN[niv]), _C(1, 'km', HX_RP[niv]));
  est.push(hxDq());
  const nome = z === 'limiar' ? 'no limiar' : 'ritmo de prova';
  return cT(
    'ritmo',
    `Hyrox · ${reps} × 1 km ${nome}${fin ? ' + estação' : ''}`,
    est,
    `${z === 'limiar' ? HX_OBS.lim : HX_OBS.rp}${fin ? ' ' + HX_OBS.fin : ''}`,
  );
}
function hxQ2(niv, tipo, reps, fin, w = 0) {
  const st = HX_ST[niv][(w + 1) % 3];
  let bloco, nome, obs, t;
  if (tipo === 'fart') {
    bloco = serie(reps, [_C(1, 'min', 'maratona'), _R(2, 'min')]);
    nome = `fartlek ${reps} × 1 min`;
    obs = HX_OBS.fart;
    t = 'fartlek';
  } else if (tipo === 'lim3') {
    bloco = serie(reps, [_C(3, 'min', 'limiar'), _R(2, 'min')]);
    nome = `${reps} × 3 min no limiar`;
    obs = HX_OBS.lim;
    t = 'ritmo';
  } else if (tipo === 'lim2k') {
    bloco = serie(reps, [_C(2, 'km', 'limiar'), _R(1, 'min')]);
    nome = `${reps} × 2 km no limiar`;
    obs = HX_OBS.lim;
    t = 'ritmo';
  } else if (tipo === 'vo1k') {
    bloco = serie(reps, [_C(1, 'km', 'intervalado'), _R(2, 'min')]);
    nome = `${reps} × 1 km forte`;
    obs = HX_OBS.vo2;
    t = 'intervalado';
  } else {
    const m = tipo === 'vo2m' ? 2 : 3;
    bloco = serie(reps, [_C(m, 'min', 'intervalado'), _R(2, 'min')]);
    nome = `${reps} × ${m} min forte`;
    obs = HX_OBS.vo2;
    t = 'intervalado';
  }
  const est = [hxAq(), bloco];
  if (fin) est.push(hxE(st, HX_ST_MIN[niv]), _C(1, 'km', HX_RP[niv]));
  est.push(hxDq());
  return cT(t, `Hyrox · ${nome}${fin ? ' + estação' : ''}`, est, obs + (fin ? ' ' + HX_OBS.fin : ''));
}
function hxComp(niv, n, estMin, sim) {
  const z = HX_RP[niv],
    st = HX_ST[niv];
  const est = [hxAq()];
  for (let i = 0; i < n; i++) est.push(_C(1, 'km', z), hxE(st[i % 3], estMin || HX_ST_MIN[niv]));
  est.push(hxDq());
  return cT(
    'ritmo',
    sim ? `Simulação Hyrox · ${n} × (1 km + estação)` : `Hyrox · corrida comprometida ${n} × (1 km + estação)`,
    est,
    sim ? HX_OBS.sim : HX_OBS.comp,
  );
}
function hxLongo(min, fimZ3 = 0) {
  const est = fimZ3 ? [_C(min - fimZ3, 'min', 'leve'), _C(fimZ3, 'min', 'maratona')] : [_C(min, 'min', 'leve')];
  return cT(
    'longao',
    `Longo ${min} min${fimZ3 ? ` com ${fimZ3} min moderado no fim` : ''}`,
    est,
    HX_OBS.longo + (fimZ3 ? ' Os últimos minutos em Z3 ensinam a sustentar ritmo já cansado.' : ''),
  );
}
const hxLeve = (min) => cT('rodagem', `Rodagem leve ${min} min`, [_C(min, 'min', 'leve')], HX_OBS.leve);
function hxProva(niv) {
  const i = HX_IDX[niv],
    z = HX_RP[niv];
  const est = [_A(10, 'min')];
  HX_PROVA.forEach(([nome, t]) => est.push(_C(1, 'km', z), hxE(nome, t[i])));
  return cT('prova', 'Prova Hyrox · 8 km + 8 estações', est, HX_OBS.prova);
}
// simulado completo sem aquecimento dentro do treino: cada uma das 16 partes termina no botão de volta (bt), e os tempos
// voltam sozinhos para a seção Hyrox do aluno (gatilho nx_corridas_hyrox). Aquecer antes de iniciar o treino no relógio.
function hxSimRel(niv) {
  const i = HX_IDX[niv],
    z = HX_RP[niv];
  const est = [];
  HX_PROVA.forEach(([nome, t]) => est.push({ ..._C(1, 'km', z), bt: 1 }, { ...hxE(nome, t[i]), bt: 1 }));
  return cT(
    'ritmo',
    'Simulado Hyrox · 16 partes no botão de volta',
    est,
    'Aqueça antes de iniciar o treino no relógio. Aperte o botão de volta ao terminar cada parte: 8 corridas de 1 km e 8 estações, na ordem da prova. A troca entre uma e outra conta junto da corrida. Os tempos de cada parte chegam sozinhos na seção Hyrox.',
  );
}
function hxSoltura(niv, reps) {
  return cT(
    'ritmo',
    `Soltura · ${reps} × 1 km ritmo de prova`,
    [_A(10, 'min'), serie(reps, [_C(1, 'km', HX_RP[niv]), _R(2, 'min')]), _D(5, 'min')],
    'Semana da prova: poucos km no ritmo de prova só para lembrar o corpo, sem cansar.',
  );
}

// ---------- ciclos de 12 semanas ----------
const HX_FASES = [
  'Base',
  'Base',
  'Base',
  'Recuperação',
  'Construção',
  'Construção',
  'Construção',
  'Recuperação',
  'Específica',
  'Específica',
  'Polimento',
  'Prova',
];
// dias: 0 = seg … 6 = dom
function gerarHyrox(c) {
  const n = c.niv,
    L = HX_RP[n];
  const S = {
    ini: [
      [
        [1, hxQ1(n, 4, 2, L, false, 0)],
        [3, hxQ2(n, 'fart', 6, false, 0)],
        [5, hxLongo(35)],
      ],
      [
        [1, hxQ1(n, 4, 2, L, true, 1)],
        [3, hxQ2(n, 'fart', 7, false, 1)],
        [5, hxLongo(40)],
      ],
      [
        [1, hxQ1(n, 5, 2, L, true, 2)],
        [3, hxQ2(n, 'fart', 8, false, 2)],
        [5, hxLongo(45)],
      ],
      [
        [1, hxQ1(n, 3, 2, L, false, 0)],
        [3, hxLeve(25)],
        [5, hxLongo(35)],
      ],
      [
        [1, hxQ1(n, 5, 1.5, L, true, 0)],
        [3, hxQ2(n, 'lim3', 4, false, 0)],
        [5, hxLongo(45)],
      ],
      [
        [1, hxQ1(n, 6, 1.5, L, true, 1)],
        [3, hxQ2(n, 'lim3', 5, false, 1)],
        [5, hxLongo(50)],
      ],
      [
        [1, hxQ1(n, 6, 1.5, L, true, 2)],
        [3, hxQ2(n, 'lim3', 5, true, 2)],
        [5, hxLongo(55)],
      ],
      [
        [1, hxQ1(n, 4, 2, L, false, 0)],
        [3, hxLeve(30)],
        [5, hxLongo(40)],
      ],
      [
        [1, hxComp(n, 4)],
        [3, hxQ2(n, 'lim3', 5, true, 0)],
        [5, hxLongo(55)],
      ],
      [
        [1, hxQ1(n, 5, 1.5, L, false, 1)],
        [3, hxQ2(n, 'lim3', 4, false, 1)],
        [5, hxComp(n, 6, 2, true)],
      ],
      [
        [1, hxQ1(n, 4, 2, L, false, 0)],
        [3, hxQ2(n, 'lim3', 3, false, 0)],
        [5, hxLongo(35)],
      ],
      [
        [1, hxSoltura(n, 3)],
        [3, hxLeve(20)],
        [5, hxProva(n)],
      ],
    ],
    int: [
      [
        [1, hxQ1(n, 5, 1.5, 'limiar', false, 0)],
        [2, hxLeve(30)],
        [3, hxQ2(n, 'vo2m', 5, false, 0)],
        [5, hxLongo(45)],
      ],
      [
        [1, hxQ1(n, 6, 1.5, 'limiar', true, 1)],
        [2, hxLeve(30)],
        [3, hxQ2(n, 'vo3', 5, false, 1)],
        [5, hxLongo(50)],
      ],
      [
        [1, hxQ1(n, 7, 1, 'limiar', true, 2)],
        [2, hxLeve(35)],
        [3, hxQ2(n, 'vo3', 6, false, 2)],
        [5, hxLongo(55)],
      ],
      [
        [1, hxQ1(n, 4, 1.5, 'limiar', false, 0)],
        [2, hxLeve(30)],
        [3, hxQ2(n, 'vo2m', 4, false, 0)],
        [5, hxLongo(45)],
      ],
      [
        [1, hxQ1(n, 7, 1, 'limiar', true, 0)],
        [2, hxLeve(35)],
        [3, hxQ2(n, 'vo3', 5, true, 0)],
        [5, hxLongo(60, 10)],
      ],
      [
        [1, hxQ1(n, 8, 1, 'limiar', true, 1)],
        [2, hxLeve(35)],
        [3, hxQ2(n, 'vo3', 6, true, 1)],
        [5, hxLongo(65, 10)],
      ],
      [
        [1, hxComp(n, 5)],
        [2, hxLeve(40)],
        [3, hxQ2(n, 'vo3', 6, true, 2)],
        [5, hxLongo(70, 15)],
      ],
      [
        [1, hxQ1(n, 5, 1.5, 'limiar', false, 0)],
        [2, hxLeve(30)],
        [3, hxQ2(n, 'vo3', 4, false, 0)],
        [5, hxLongo(50)],
      ],
      [
        [1, hxComp(n, 6)],
        [2, hxLeve(40)],
        [3, hxQ2(n, 'vo3', 5, true, 1)],
        [5, hxLongo(65, 15)],
      ],
      [
        [1, hxQ1(n, 6, 1, 'limiar', false, 2)],
        [2, hxLeve(30)],
        [3, hxQ2(n, 'vo3', 5, false, 2)],
        [5, hxComp(n, 8, 2, true)],
      ],
      [
        [1, hxQ1(n, 4, 1.5, 'limiar', false, 0)],
        [2, hxLeve(25)],
        [3, hxQ2(n, 'vo2m', 4, false, 0)],
        [5, hxLongo(40)],
      ],
      [
        [1, hxSoltura(n, 4)],
        [3, hxLeve(25)],
        [5, hxProva(n)],
      ],
    ],
    ava: [
      [
        [1, hxQ1(n, 6, 1, 'limiar', false, 0)],
        [2, hxLeve(40)],
        [3, hxQ2(n, 'vo3', 5, false, 0)],
        [4, hxLeve(30)],
        [5, hxLongo(60)],
      ],
      [
        [1, hxQ1(n, 8, 1, 'limiar', true, 1)],
        [2, hxLeve(40)],
        [3, hxQ2(n, 'vo3', 6, false, 1)],
        [4, hxLeve(30)],
        [5, hxLongo(65)],
      ],
      [
        [1, hxQ1(n, 8, 1, 'limiar', true, 2)],
        [2, hxLeve(45)],
        [3, hxQ2(n, 'vo1k', 5, true, 2)],
        [4, hxLeve(30)],
        [5, hxLongo(70)],
      ],
      [
        [1, hxQ1(n, 5, 1, 'limiar', false, 0)],
        [2, hxLeve(35)],
        [3, hxQ2(n, 'vo3', 4, false, 0)],
        [4, hxLeve(25)],
        [5, hxLongo(55)],
      ],
      [
        [1, hxQ1(n, 10, 1, 'limiar', true, 0)],
        [2, hxLeve(45)],
        [3, hxQ2(n, 'vo1k', 6, true, 0)],
        [4, hxLeve(30)],
        [5, hxLongo(75, 10)],
      ],
      [
        [1, hxComp(n, 6)],
        [2, hxLeve(45)],
        [3, hxQ2(n, 'vo1k', 6, true, 1)],
        [4, hxLeve(30)],
        [5, hxLongo(80, 15)],
      ],
      [
        [1, hxComp(n, 7)],
        [2, hxLeve(45)],
        [3, hxQ2(n, 'vo1k', 6, true, 2)],
        [4, hxLeve(35)],
        [5, hxLongo(80, 15)],
      ],
      [
        [1, hxQ1(n, 6, 1, 'limiar', false, 0)],
        [2, hxLeve(35)],
        [3, hxQ2(n, 'vo3', 4, false, 0)],
        [4, hxLeve(25)],
        [5, hxLongo(60)],
      ],
      [
        [1, hxComp(n, 8)],
        [2, hxLeve(45)],
        [3, hxQ2(n, 'vo1k', 5, true, 1)],
        [4, hxLeve(30)],
        [5, hxLongo(75, 15)],
      ],
      [
        [1, hxQ1(n, 8, 1, 'limiar', false, 2)],
        [2, hxLeve(40)],
        [3, hxQ2(n, 'vo3', 5, false, 2)],
        [4, hxLeve(30)],
        [5, hxComp(n, 8, 2, true)],
      ],
      [
        [1, hxQ1(n, 5, 1, 'limiar', false, 0)],
        [2, hxLeve(30)],
        [3, hxQ2(n, 'vo3', 4, false, 0)],
        [5, hxLongo(45)],
      ],
      [
        [1, hxSoltura(n, 4)],
        [2, hxLeve(25)],
        [3, hxLeve(20)],
        [5, hxProva(n)],
      ],
    ],
    pro: [
      [
        [0, hxLeve(50)],
        [1, hxQ1(n, 8, 1, 'limiar', false, 0)],
        [2, hxLeve(50)],
        [3, hxQ2(n, 'lim2k', 5, false, 0)],
        [4, hxLeve(40)],
        [5, hxComp(n, 6)],
        [6, hxLongo(75)],
      ],
      [
        [0, hxLeve(50)],
        [1, hxQ1(n, 10, 1, 'limiar', false, 1)],
        [2, hxLeve(50)],
        [3, hxQ2(n, 'vo1k', 6, false, 1)],
        [4, hxLeve(40)],
        [5, hxComp(n, 6)],
        [6, hxLongo(80)],
      ],
      [
        [0, hxLeve(55)],
        [1, hxQ1(n, 10, 1, 'limiar', true, 2)],
        [2, hxLeve(55)],
        [3, hxQ2(n, 'lim2k', 5, false, 2)],
        [4, hxLeve(40)],
        [5, hxComp(n, 7)],
        [6, hxLongo(85)],
      ],
      [
        [0, hxLeve(40)],
        [1, hxQ1(n, 6, 1, 'limiar', false, 0)],
        [2, hxLeve(40)],
        [3, hxQ2(n, 'lim2k', 4, false, 0)],
        [4, hxLeve(30)],
        [5, hxLeve(40)],
        [6, hxLongo(70)],
      ],
      [
        [0, hxLeve(55)],
        [1, hxQ1(n, 12, 1, 'limiar', true, 0)],
        [2, hxLeve(55)],
        [3, hxQ2(n, 'vo1k', 6, true, 0)],
        [4, hxLeve(40)],
        [5, hxComp(n, 8)],
        [6, hxLongo(90)],
      ],
      [
        [0, hxLeve(55)],
        [1, hxQ1(n, 10, 0.75, 'limiar', true, 1)],
        [2, hxLeve(55)],
        [3, hxQ2(n, 'lim2k', 5, true, 1)],
        [4, hxLeve(40)],
        [5, hxComp(n, 8, 2)],
        [6, hxLongo(90, 15)],
      ],
      [
        [0, hxLeve(60)],
        [1, hxQ1(n, 12, 0.75, 'limiar', true, 2)],
        [2, hxLeve(55)],
        [3, hxQ2(n, 'vo1k', 6, true, 2)],
        [4, hxLeve(40)],
        [5, hxComp(n, 8, 2)],
        [6, hxLongo(95, 15)],
      ],
      [
        [0, hxLeve(40)],
        [1, hxQ1(n, 6, 1, 'limiar', false, 0)],
        [2, hxLeve(45)],
        [3, hxQ2(n, 'lim2k', 4, false, 0)],
        [4, hxLeve(30)],
        [5, hxLeve(40)],
        [6, hxLongo(75)],
      ],
      [
        [0, hxLeve(55)],
        [1, hxQ1(n, 10, 0.75, 'limiar', true, 1)],
        [2, hxLeve(55)],
        [3, hxQ2(n, 'vo1k', 6, true, 1)],
        [4, hxLeve(40)],
        [5, hxComp(n, 8, 2)],
        [6, hxLongo(90, 15)],
      ],
      [
        [0, hxLeve(50)],
        [1, hxQ1(n, 10, 1, 'limiar', false, 2)],
        [2, hxLeve(50)],
        [3, hxQ2(n, 'lim2k', 4, false, 2)],
        [4, hxLeve(35)],
        [5, hxComp(n, 8, 3, true)],
        [6, hxLongo(75)],
      ],
      [
        [0, hxLeve(40)],
        [1, hxQ1(n, 6, 1, 'limiar', false, 0)],
        [2, hxLeve(40)],
        [3, hxQ2(n, 'vo1k', 4, false, 0)],
        [4, hxLeve(30)],
        [5, hxLeve(40)],
        [6, hxLongo(60)],
      ],
      [
        [0, hxLeve(40)],
        [1, hxSoltura(n, 5)],
        [2, hxLeve(30)],
        [3, hxLeve(25)],
        [5, hxProva(n)],
      ],
    ],
  }[n];
  return S.map((sess, i) => ({ fase: HX_FASES[i], rec: HX_FASES[i] === 'Recuperação', sess }));
}

const HX_CIENCIA =
  'No Hyrox a corrida é cerca de metade do tempo de prova, e o que mais prevê o resultado é a capacidade aeróbia (VO₂máx, limiar e volume de resistência). Por isso o ciclo tem base aeróbia, limiar controlado no estilo norueguês e VO₂, e a corrida comprometida (1 km logo depois de uma estação) entra aos poucos e cresce na fase específica. Com 3 a 4 corridas por semana, a parte de qualidade fica entre 25 e 40% da corrida. A força é feita em outros dias ou com pelo menos 6 h de intervalo, para reduzir a interferência. Recuperação a cada 3 semanas de carga, simulação na semana 10 e polimento de 7 a 10 dias.';
CIC_OBJ.splice(CIC_OBJ.findIndex((x) => x[0] === 'trail') + 1, 0, ['hyrox', 'Hyrox Nexos']);
CICLOS_CORR.push(
  {
    id: 'hx-ini',
    obj: 'hyrox',
    niv: 'ini',
    sem: 12,
    nome: 'Hyrox Nexos · iniciante',
    modo: 'hyrox',
    gen: gerarHyrox,
    hyrox: true,
    dias: 3,
    desc: 'Para a primeira prova de Hyrox. 3 corridas por semana (2 de qualidade e 1 longo leve), sem limiar nas 3 primeiras semanas. A estação no fim das corridas entra aos poucos. Força com o Orlando em outros dias.',
  },
  {
    id: 'hx-int',
    obj: 'hyrox',
    niv: 'int',
    sem: 12,
    nome: 'Hyrox Nexos · intermediário',
    modo: 'hyrox',
    gen: gerarHyrox,
    hyrox: true,
    dias: 4,
    desc: 'Para quem já corre 5 km bem e quer baixar o tempo de prova. Limiar norueguês, VO₂, longo com final moderado e blocos de 1 km + estação na fase específica.',
  },
  {
    id: 'hx-ava',
    obj: 'hyrox',
    niv: 'ava',
    sem: 12,
    nome: 'Hyrox Nexos · avançado',
    modo: 'hyrox',
    gen: gerarHyrox,
    hyrox: true,
    dias: 5,
    desc: 'Para quem já fez Hyrox e mira um tempo forte. Cinco corridas, ritmo de prova no limiar e corrida comprometida de 6 a 8 × (1 km + estação).',
  },
  {
    id: 'hx-pro',
    obj: 'hyrox',
    niv: 'pro',
    sem: 12,
    nome: 'Hyrox Nexos · profissional',
    modo: 'hyrox',
    gen: gerarHyrox,
    hyrox: true,
    dias: 7,
    desc: 'Para atletas de elite e Pro. Sete corridas, dois dias de limiar, corrida comprometida todo sábado e simulação completa com as estações oficiais na semana 10.',
  },
);

// ---------- biblioteca de corrida: categoria Hyrox Nexos ----------
CATS_CORR.splice(
  CATS_CORR.findIndex((x) => x[0] === 'rec'),
  0,
  ['hyrox', 'Hyrox Nexos'],
);
MODELOS_PADRAO.push(
  { id: 'hx-rp-ini', niv: ['ini'], cat: 'hyrox', ...hxQ1('ini', 5, 2, 'maratona', true, 0) },
  { id: 'hx-far-ini', niv: ['ini'], cat: 'hyrox', ...hxQ2('ini', 'fart', 8, false, 0) },
  { id: 'hx-comp-ini', niv: ['ini'], cat: 'hyrox', ...hxComp('ini', 4) },
  { id: 'hx-lim-int', niv: ['int', 'ava'], cat: 'hyrox', ...hxQ1('int', 8, 1, 'limiar', true, 0) },
  { id: 'hx-vo2-int', niv: ['int', 'ava'], cat: 'hyrox', ...hxQ2('int', 'vo3', 6, true, 1) },
  { id: 'hx-comp-int', niv: ['int', 'ava'], cat: 'hyrox', ...hxComp('int', 6) },
  { id: 'hx-lim-pro', niv: ['pro'], cat: 'hyrox', ...hxQ1('pro', 12, 0.75, 'limiar', true, 0) },
  { id: 'hx-2k-pro', niv: ['pro'], cat: 'hyrox', ...hxQ2('pro', 'lim2k', 5, false, 0) },
  { id: 'hx-comp-pro', niv: ['ava', 'pro'], cat: 'hyrox', ...hxComp('pro', 8, 2) },
  { id: 'hx-sim', niv: ['int', 'ava', 'pro'], cat: 'hyrox', ...hxComp('int', 8, 2, true) },
  { id: 'hx-longo', niv: TODOS_NIV, cat: 'hyrox', ...hxLongo(60, 10) },
  { id: 'hx-sim-rel', niv: TODOS_NIV, cat: 'hyrox', ...hxSimRel('int') },
  { id: 'hx-prova', niv: TODOS_NIV, cat: 'hyrox', ...hxProva('int') },
);
// o modelo usa "nome" e "info" (a biblioteca) e o ciclo usa "titulo" e "obs": os dois ficam preenchidos
MODELOS_PADRAO.filter((m) => m.cat === 'hyrox' && !m.nome).forEach((m) => {
  m.nome = m.titulo;
  m.info = m.obs;
});
