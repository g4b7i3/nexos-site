// Teste automático do Relatório de corrida: as contas que viram texto para o aluno (veredito dos tiros, faixa pedida,
// quilômetro a quilômetro, semana a semana, planilha por tipo, zonas). Roda antes de cada publicação.
const fs = require('fs');
const path = require('path');
const pega = (arq, a, b) => {
  const src = fs.readFileSync(path.join(__dirname, '../../app/js/' + arq), 'utf8');
  const i = src.indexOf(a),
    f = src.indexOf(b);
  if (i < 0 || f < 0) throw new Error('Bloco não encontrado em ' + arq);
  return src.slice(i, f);
};
const V = new Function(
  pega('15-leitura-nexos.js', '/* voltas:puro:inicio', '/* voltas:puro:fim') + ';return {etapasDasSeries};',
)();
const R = new Function(
  pega('31zz32-relatorio-corrida.js', '/* relcorr:puro:inicio */', '/* relcorr:puro:fim */') +
    ';return {rcVeredito,rcNaFaixa,rcContinuo,rcMontar,rcKms};',
)();
const ok = (c, m) => {
  if (!c) {
    console.error('Relatório de corrida: FALHOU ' + m);
    process.exit(1);
  }
};
// vereditos (ritmos em s/km, na ordem dos tiros)
ok(R.rcVeredito([284, 282, 276, 276, 262]).tipo === 'progressivo', 'progressivo');
ok(R.rcVeredito([300, 301, 299, 300, 302]).tipo === 'regular', 'regular');
ok(R.rcVeredito([290, 292, 300, 306, 312]).tipo === 'caiu', 'caiu no fim');
ok(
  R.rcVeredito([317, 325, 307, 310, 307, 299]).tipo === 'irregular',
  'irregular: melhorou no fim, mas com recuo no meio',
);
ok(R.rcVeredito([300]) === null, 'um tiro só não tem veredito');
// faixa pedida, com 3 s de folga
ok(
  R.rcNaFaixa(276, [255, 280]) === 'dentro' &&
    R.rcNaFaixa(250, [255, 280]) === 'rapido' &&
    R.rcNaFaixa(290, [255, 280]) === 'lento',
  'faixa',
);
ok(R.rcNaFaixa(282, [255, 280]) === 'dentro' && R.rcNaFaixa(276, null) === null, 'folga e sem faixa');
// quilômetro a quilômetro: o pedaço do fim sai; metades; deriva só com o ritmo parado
const cont = R.rcContinuo(
  {
    distancia_m: 8300,
    parciais: [360, 358, 361, 359, 360, 361, 359, 360, 110].map((s, i) => ({ seg: s, fc: i < 4 ? 150 : 158 })),
  },
  [340, 391],
);
ok(
  cont.ps.length === 8 && cont.metades === 'igual' && cont.dentro === 8 && cont.deriva === 8,
  'contínuo regular com deriva',
);
const neg = R.rcContinuo(
  { distancia_m: 6000, parciais: [380, 378, 376, 360, 355, 350].map((s) => ({ seg: s })) },
  null,
);
ok(
  neg.metades === 'negativo' && neg.rap === 5 && neg.len === 0 && neg.dentro === null && neg.deriva === null,
  'fechou forte',
);
// montagem completa com um treino de tiros lido pela estrutura da planilha
const volt = (d, seg, fc, cad) => ({ d, seg, fc, cad });
const tiros = [142, 141, 138, 138, 131];
const voltas = [volt(1000, 393, 150, 170), volt(1000, 364, 155, 172), volt(1000, 374, 158, 172)];
tiros.forEach((s, i) => {
  voltas.push(volt(500, s, 180, 184 + i));
  voltas.push(volt(230, 90, 160, 150));
});
voltas.push(volt(1000, 351, 165, 172));
const dia = (iso) => iso.slice(0, 10);
const M = R.rcMontar({
  ini: '2026-12-01',
  fim: '2026-12-31',
  hoje: '2026-12-25',
  diaDe: (x) => (typeof x === 'string' ? dia(x) : x.toISOString().slice(0, 10)),
  etapas: V.etapasDasSeries,
  zona: (p) => (p <= 283 ? 'intervalado' : p <= 343 ? 'limiar' : p <= 394 ? 'leve' : 'rec'),
  paces: { leve: [340, 391], limiar: [285, 295], intervalado: [255, 280] },
  zonasFc: [107, 140, 159, 169, 178],
  planos: [
    {
      id: 'p1',
      data: '2026-12-22',
      tipo: 'intervalado',
      titulo: '5 × 500 m',
      zona: 'limiar',
      liberado: true,
      estrutura: [
        { k: 'aq', v: 3, med: 'km', z: 'leve' },
        {
          k: 'rep',
          n: 5,
          passos: [
            { k: 'co', v: 500, med: 'm', z: 'intervalado' },
            { k: 'rc', v: 1.5, med: 'min', z: 'rec' },
          ],
        },
        { k: 'dq', v: 1, med: 'km', z: 'leve' },
      ],
    },
    { id: 'p2', data: '2026-12-13', tipo: 'longao', titulo: 'Longão', liberado: true },
    { id: 'p3', data: '2026-12-15', tipo: 'rodagem', titulo: 'Rodagem', liberado: true },
    { id: 'p4', data: '2026-12-29', tipo: 'rodagem', titulo: 'Rodagem futura', liberado: true },
    { id: 'p5', data: '2026-12-10', tipo: 'forca', titulo: 'Força', liberado: true },
  ],
  ant: [],
  corridas: [
    {
      id: 'c2',
      data: '2026-12-13T09:00:00',
      tipo: 'corrida',
      distancia_m: 8000,
      duracao_s: 2880,
      fc_media: 170,
      cadencia: 178,
      plano_id: 'p2',
      parciais: [360, 362, 359, 361, 360, 358, 361, 359].map((s) => ({ seg: s, fc: 170 })),
      est: { h: { 150: 600, 170: 2280 } },
    },
    {
      id: 'c1',
      data: '2026-12-25T10:00:00',
      tipo: 'corrida',
      distancia_m: 7650,
      duracao_s: 2623,
      fc_media: 172,
      cadencia: 176,
      rpe: 7,
      plano_id: 'p1',
      voltas,
      parciais: [],
      est: { h: { 160: 1000, 180: 1600 } },
      tenis_id: 't1',
    },
  ],
});
ok(M.kpis.n === 2 && Math.abs(M.kpis.km - 15.65) < 0.01, 'números do mês');
const b = M.tiros[0];
ok(
  M.tiros.length === 1 && b.tiros.length === 5 && b.tipo === 'progressivo' && b.rot === '5 × 500 m',
  'tiros lidos pela planilha',
);
ok(
  b.tiros.every((t) => t.st === 'dentro') === false && b.tiros.filter((t) => t.st === 'dentro').length === 4,
  'tiros contra a faixa (o último saiu mais rápido que ela)',
);
ok(
  b.pausa && Math.round(b.pausa.seg) === 90 && b.pausa.queda === 20 && b.cadIni === 184 && b.cadFim === 188,
  'pausas e cadência dos tiros',
);
const pt = Object.fromEntries(M.porTipo.map((t) => [t.tipo, t]));
ok(
  pt.intervalado.feitos === 1 &&
    pt.longao.feitos === 1 &&
    pt.rodagem.total === 1 &&
    pt.rodagem.feitos === 0 &&
    !pt.forca,
  'planilha por tipo: futuro e força ficam de fora',
);
ok(
  M.semanas.length === 4 &&
    M.semanas.reduce((a, s) => a + s.n, 0) === 2 &&
    M.semanas[3].aberta &&
    M.semanas[3].var === null,
  'semanas do mês: só até hoje, sem variação na que está em andamento',
);
ok(
  M.melhores.tiros === b && M.melhores.rodagem === null && M.melhores.leve && M.melhores.leveDentro === 1,
  'melhores do mês',
);
ok(
  M.fc && Math.round(M.fc.zonas[3] + M.fc.zonas[4]) === 71 && M.fc.leves === 1 && M.fc.levesAcima === 1,
  'zonas de frequência',
);
ok(
  M.esforco.com === 1 && M.esforco.total === 2 && M.tenis.length === 1 && Math.abs(M.tenis[0].km - 7.65) < 0.01,
  'esforço e tênis',
);
ok(
  M.distrib && Math.round(M.distrib.leve + M.distrib.moderado + M.distrib.forte) === 100 && M.distrib.forte > 0,
  'distribuição de intensidade',
);
ok(!M.faltou.semSeries.length && !M.faltou.semFaixas, 'nada faltou');
console.log('Relatório de corrida: contas conferidas.');
