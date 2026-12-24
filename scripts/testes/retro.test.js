// Teste automático da Retrospectiva na Nexos: roda antes de cada publicação (scripts/versao.sh).
// Confere as contas que viram frase para o aluno: semanas seguidas, sequência de dias, provas, melhores marcas
// sem erro de GPS, título de atleta, atleta parecido só com 90% ou mais e os textos de Natal e Ano Novo.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const bloco = (arq, nome) => {
  const s = fs.readFileSync(path.join(__dirname, '../../app/js/' + arq), 'utf8');
  const m = s.match(new RegExp('/\\* ' + nome + ':puro:inicio[^]*?\\*/([^]*?)/\\* ' + nome + ':puro:fim \\*/'));
  if (!m) throw new Error(`Bloco ${nome} não encontrado em ${arq} (marcadores ${nome}:puro).`);
  return m[1];
};
const ctx = { estruturaDe: (p) => (p && p.estrutura) || [] };
vm.runInNewContext(
  bloco('15-leitura-nexos.js', 'voltas') +
    '\n' +
    bloco('14-corrida.js', 'serie') +
    '\n' +
    bloco('31zz20-retro-nexos.js', 'retro') +
    '\n;Object.assign(this, { retroCalc, retroCartoes, retroTexto, retroTitulo });',
  ctx,
);
const { retroCalc, retroCartoes, retroTexto } = ctx;
const erros = [];
const ok = (c, m) => c || erros.push(m);
const dt = (a, m, d, h = 6) => new Date(a, m - 1, d, h, 30).toISOString();
const corr = (a, m, d, km, pace, extra = {}) => ({
  id: `c${a}${m}${d}${km}`,
  data: dt(a, m, d, extra.h || 6),
  tipo: 'corrida',
  titulo: 'Rodagem',
  distancia_m: km * 1000,
  duracao_s: km * pace,
  ...extra,
});
const hoje = new Date(2026, 11, 24);
const base = (corridas, extra = {}) => ({
  membro: { nome: 'MARIA DA SILVA', sexo: 'F', criado_em: dt(2026, 11, 2, 10) },
  corridas,
  planos: [],
  sessoes: [],
  registros: [],
  prontidao: [],
  agua: [],
  tenis: [],
  mob: 0,
  parecido: null,
  ...extra,
});

// 1) pouco treino: não tem retrospectiva
ok(
  retroCalc(base([corr(2026, 11, 3, 5, 400), corr(2026, 11, 5, 5, 400)]), hoje) === null,
  'Com 2 treinos não deveria haver retrospectiva.',
);

// 2) semanas seguidas, sequência de dias e nome próprio
{
  const cs = [];
  for (let s = 0; s < 8; s++) [3, 5].forEach((d) => cs.push(corr(2026, 11, 2 + s * 7 + d - 2, 6, 400)));
  // dois dias a mais na semana de 16 de novembro: 17, 18, 19 e 20 seguidos
  cs.push(corr(2026, 11, 18, 5, 400), corr(2026, 11, 20, 5, 400));
  const R = retroCalc(base(cs), hoje);
  ok(R && R.nome === 'Maria', `Nome próprio: esperado Maria, veio ${R && R.nome}.`);
  ok(R.semTot === 8 && R.semCom === 8, `Semanas: esperado 8 de 8, veio ${R.semCom} de ${R.semTot}.`);
  ok(R.seq && R.seq.n === 4, `Sequência: esperado 4 dias (17 a 20 de novembro), veio ${R.seq && R.seq.n}.`);
  ok(R.titulo[0] === 'amanhecer', `Título: corridas às 6h30 deveriam dar Amanhecer, veio ${R.titulo[0]}.`);
  const cards = retroCartoes(R);
  ok(
    /Feliz Natal e um próspero Ano Novo/.test(retroTexto(cards[0])),
    'Em 24 de dezembro o primeiro cartão deseja Feliz Natal e um próspero Ano Novo.',
  );
  ok(/que 2027 traga/.test(retroTexto(cards[cards.length - 1])), 'Em dezembro de 2026 o último cartão fala de 2027.');
  const marco = retroCartoes(retroCalc(base(cs), new Date(2027, 2, 10)));
  ok(
    !/Natal|Ano Novo/.test(retroTexto(marco[0])),
    'Fora da época, o primeiro cartão não fala de Natal nem de Ano Novo.',
  );
  ok(/que venham saúde/.test(retroTexto(marco[marco.length - 1])), 'Fora da época, o último cartão não cita o ano.');
  // a semana atual sem treino não quebra a constância antes de acabar
  const seg = retroCalc(base(cs.filter((c) => new Date(c.data) < new Date(2026, 11, 21))), new Date(2026, 11, 22));
  ok(seg.semCom === seg.semTot, 'Semana em andamento sem treino não pode contar como semana em branco.');
}

// 2b) entrou e só começou a treinar duas semanas depois: a frase fala do primeiro treino, não da chegada
{
  const cs = [];
  for (let s = 2; s < 8; s++) [3, 5].forEach((d) => cs.push(corr(2026, 11, 2 + s * 7 + d - 2, 6, 400)));
  const R = retroCalc(base(cs), hoje);
  const txt = retroCartoes(R).map(retroTexto).join(' | ');
  ok(
    R.semTot === 6 && R.semCom === 6,
    `Semanas contam do primeiro treino: esperado 6 de 6, veio ${R.semCom} de ${R.semTot}.`,
  );
  ok(
    /Desde o seu primeiro treino, em 17 de novembro, nenhuma semana/.test(txt),
    'A constância deve dizer "Desde o seu primeiro treino", com a data.',
  );
  ok(
    !/Desde que você chegou, nenhuma semana/.test(txt),
    'Não pode dizer "desde que você chegou" para semanas contadas do primeiro treino.',
  );
}

// 3) semana em branco no meio: sem "semanas seguidas", e o cartão de constância não mente
{
  const cs = [];
  [0, 1, 2, 4, 5, 6, 7].forEach((s) =>
    [3, 5].forEach((d) => cs.push(corr(2026, 11, 2 + s * 7 + d - 2, 6, 400, { h: 12 }))),
  );
  const R = retroCalc(base(cs), hoje);
  ok(R.semCom === 7 && R.semTot === 8, `Semana em branco: esperado 7 de 8, veio ${R.semCom} de ${R.semTot}.`);
  ok(
    !retroCartoes(R).some((c) => /semanas seguidas/.test(retroTexto(c))),
    'Com semana em branco não pode aparecer "semanas seguidas".',
  );
  ok(R.titulo[0] === 'disciplina', `Título: 7 de 8 semanas deveria dar Disciplina, veio ${R.titulo[0]}.`);
}

// 4) provas pela planilha (sem contar o aquecimento) e título de Competição
{
  const planos = [1, 2, 3].map((n) => ({
    id: 'p' + n,
    data: `2026-11-${String(n * 7 + 1).padStart(2, '0')}`,
    tipo: 'prova',
    titulo: 'Prova',
  }));
  const cs = [];
  [1, 2, 3].forEach((n) => {
    cs.push(corr(2026, 11, n * 7 + 1, 2.5, 420, { plano_id: 'p' + n, titulo: 'Morros - Aquecimento', h: 5 }));
    cs.push(
      corr(2026, 11, n * 7 + 1, 5, 240 + n, {
        plano_id: 'p' + n,
        titulo: n === 2 ? 'Corrida de Bacabeira' : 'Morros - Prova',
        h: 6,
      }),
    );
  });
  cs.push(corr(2026, 11, 3, 8, 300, { titulo: 'Icatu - Ritmo de prova curto' }));
  const R = retroCalc(base(cs, { planos }), hoje);
  ok(R.provas.length === 3, `Provas: esperado 3 (aquecimento e "ritmo de prova" não contam), veio ${R.provas.length}.`);
  ok(
    R.provas[0].nome === 'Prova em Morros' && R.provas[1].nome === 'Corrida de Bacabeira',
    `Nome das provas: veio ${R.provas.map((p) => p.nome).join(' | ')}.`,
  );
  ok(
    R.titulo[0] === 'competicao' && /todas abaixo de 4:10/.test(R.titulo[3]),
    `Título de competição: veio ${R.titulo[0]} / ${R.titulo[3]}.`,
  );
}

// 5) melhores marcas: 1 km impossível para a pessoa (erro de GPS) cai e vale a seguinte
{
  const cs = [];
  for (let i = 0; i < 8; i++)
    cs.push(corr(2026, 11, 3 + i * 3, 6, 400, { est: { m: { 1000: 370 + i, 5000: 1950 + i } } }));
  cs[3].est.m['1000'] = 150; // 2:30 num dia de GPS ruim, para quem faz 5 km em 32:30
  const R = retroCalc(base(cs), hoje);
  const m1 = R.marcas.find((x) => x[0] === '1 km');
  ok(m1 && m1[1].seg === 370, `Melhor km: esperado 370 s (o 150 s é erro de GPS), veio ${m1 && m1[1].seg}.`);
}

// 6) tiros: média dos fortes sem o trecho fora do normal, e o trecho mais rápido
{
  const V = (l) => l.map(([d, seg]) => ({ d, seg }));
  const voltas = V([
    [1000, 330],
    [1000, 325],
    [400, 88],
    [200, 80],
    [400, 90],
    [200, 82],
    [400, 30],
    [200, 81],
    [400, 89],
    [200, 80],
    [400, 87],
    [200, 83],
    [1000, 340],
  ]);
  const cs = [
    corr(2026, 11, 3, 6, 400),
    corr(2026, 11, 5, 6, 400),
    corr(2026, 11, 7, 6.6, 300, { titulo: 'Tiros 5 × 400 m', voltas }),
  ];
  const R = retroCalc(base(cs), hoje);
  ok(
    R.ritmos.forte > 215 && R.ritmos.forte < 228,
    `Média dos tiros: esperado perto de 3:41 por km sem o tiro de 30 s, veio ${R.ritmos.forte}.`,
  );
  ok(
    R.ritmos.extremo && Math.round(R.ritmos.extremo.pace) === 218,
    `Trecho mais rápido: esperado 400 m em 87 s (3:38), veio ${R.ritmos.extremo && R.ritmos.extremo.pace}.`,
  );
}

// 6b) coerência dos ritmos: "moderado" mais rápido que "forte" vira uma linha só, e o trecho mais rápido
// não aparece quando o melhor quilômetro é mais rápido que ele
{
  const V = (l) => l.map(([d, seg]) => ({ d, seg }));
  const tiros = V([
    [1000, 400],
    [1000, 395],
    ...Array.from({ length: 6 }, () => [
      [400, 128],
      [200, 95],
    ]).flat(),
    [1000, 410],
  ]);
  const sub = V([
    [1000, 400],
    [1000, 395],
    ...Array.from({ length: 4 }, () => [
      [1200, 360],
      [200, 95],
    ]).flat(),
    [1000, 410],
  ]);
  const cs = [
    corr(2026, 11, 3, 6, 400, { est: { m: { 1000: 290, 5000: 1700 } } }),
    corr(2026, 11, 5, 6, 400),
    corr(2026, 11, 7, 6.6, 380, { titulo: 'Tiros 6 × 400 m', voltas: tiros }),
    corr(2026, 11, 9, 8, 370, { titulo: 'Sublimiar 4 × 6 min', voltas: sub }),
  ];
  const R = retroCalc(base(cs), hoje);
  ok(
    R.ritmos.forte && !R.ritmos.mod,
    `Moderado (5:00) mais rápido que forte (5:20) deveria virar uma média só; veio forte ${R.ritmos.forte} e mod ${R.ritmos.mod}.`,
  );
  ok(!R.ritmos.extremo, 'Melhor km em 4:50 e tiro mais rápido a 5:00: o "trecho mais rápido" não pode aparecer.');
}

// 7) atleta parecido: só entra com 90% ou mais
{
  const cs = [];
  for (let i = 0; i < 8; i++) cs.push(corr(2026, 11, 3 + i * 3, 6, 400));
  const com = retroCalc(base(cs, { parecido: { nome: 'ODEON', pct: 92, sexo: 'M', foto_url: null } }), hoje);
  const sem = retroCalc(base(cs, { parecido: { nome: 'Odeon', pct: 89, sexo: 'M' } }), hoje);
  ok(
    com.parecido && com.parecido.nome === 'Odeon',
    'Com 92% de semelhança o atleta parecido deveria aparecer, com o nome em formato próprio.',
  );
  ok(
    !sem.parecido && !retroCartoes(sem).some((c) => /semelhança/.test(retroTexto(c))),
    'Com 89% de semelhança o cartão do atleta parecido não pode aparecer.',
  );
}

// 8) força: carga que subiu e título Completo (corrida e força toda semana)
{
  const cs = [],
    sessoes = [],
    registros = [];
  for (let s = 0; s < 5; s++) {
    cs.push(corr(2026, 11, 3 + s * 7, 5, 420, { h: 12 }));
    sessoes.push({ id: 's' + s, finalizado_em: dt(2026, 11, 4 + s * 7, 19) });
    registros.push({
      exercicio_nome: 'Agachamento',
      carga_kg: 20 + s * 2,
      criado_em: dt(2026, 11, 4 + s * 7, 19),
      feito: true,
    });
  }
  const R = retroCalc(
    base(cs, { membro: { nome: 'Carla', sexo: 'F', criado_em: dt(2026, 11, 2) }, sessoes, registros }),
    hoje,
  );
  ok(
    R.forca && R.forca.sub[0] && R.forca.sub[0].de === 20 && R.forca.sub[0].para === 28,
    'Força: o agachamento deveria ir de 20 para 28 kg.',
  );
  ok(
    R.titulo[0] === 'completo' && R.titulo[2] === 'Completa',
    `Título: corrida e força toda semana, para aluna, deveria ser Atleta Completa; veio ${R.titulo[1]} ${R.titulo[2]}.`,
  );
}

if (erros.length) {
  console.error('Retrospectiva: ' + erros.length + ' erro(s):\n- ' + erros.join('\n- '));
  process.exit(1);
}
console.log('Retrospectiva: contas conferidas.');
