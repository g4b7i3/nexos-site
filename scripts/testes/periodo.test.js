// Teste automático das contas de período do Laboratório (Dossiê do atleta e Evolução dos alunos) e do Dashboard:
// quanto do período o aluno já tem de Nexos, quando há comparação, planilha cumprida e força do relógio.
const fs = require('fs');
const path = require('path');
const pega = (arq, a, b) => {
  const src = fs.readFileSync(path.join(__dirname, '../../app/js/' + arq), 'utf8');
  const i = src.indexOf(a),
    f = src.indexOf(b);
  if (i < 0 || f < 0) throw new Error('Bloco não encontrado em ' + arq);
  return src.slice(i, f);
};
const P = new Function(
  pega('29-laboratorio.js', '/* periodo:puro:inicio */', '/* periodo:puro:fim */') +
    ';return {periodoCobertura,planilhaFeitos,forcaDoRelogio,periodoAviso};',
)();
const D = new Function(
  pega('31r-dashboard.js', '/* dash:puro:inicio */', '/* dash:puro:fim */') + ';return {dashMontar};',
)();
const ok = (c, m) => {
  if (!c) {
    console.error('Período: FALHOU ' + m);
    process.exit(1);
  }
};
const dia = 864e5,
  t1 = Date.parse('2026-12-28T00:00:00-03:00');
const cob = (diasDeNexos, sem) =>
  P.periodoCobertura(t1 - diasDeNexos * dia, t1 - sem * 7 * dia, t1 - 2 * sem * 7 * dia, t1);
// 12 semanas pedidas, aluno com 5 semanas: período incompleto, 5 de 12, sem comparação
let c = cob(35, 12);
ok(!c.completo && !c.comparar && c.semanas === 5 && c.pedidas === 12, '5 de 12 semanas');
// 4 semanas pedidas, aluno com 6 semanas: período inteiro, mas ainda sem comparação
c = cob(42, 4);
ok(c.completo && !c.comparar && c.semanas === 4, '4 semanas inteiras, sem comparação');
// 4 semanas pedidas, aluno com 8 semanas: compara
c = cob(56, 4);
ok(c.completo && c.comparar, 'compara com 8 semanas');
// entrou 2 dias depois do começo do período: conta como inteiro; nunca mostra "8 de 8"
c = cob(54, 8);
ok(c.completo && c.semanas === 8, 'folga de meia semana');
c = cob(50, 8);
ok(!c.completo && c.semanas === 7, 'incompleto nunca iguala o pedido');
ok(cob(2, 4).semanas === 1, 'mínimo de 1 semana');
// avisos
ok(P.periodoAviso(cob(56, 4), 'Ana', '3 de nov', '4 semanas') === '', 'sem aviso quando compara');
ok(/há 5 semanas/.test(P.periodoAviso(cob(35, 12), 'Ana', '23 de nov', '12 semanas')), 'aviso de período incompleto');
ok(/Sem comparação/.test(P.periodoAviso(cob(42, 4), 'Ana', '16 de nov', '4 semanas')), 'aviso sem comparação');
// planilha: ligada conta; mesmo dia conta; "por fora" e força não contam; ligada a outro treino não marca o dia
const diaDe = (d) => d.slice(0, 10);
const planos = ['01', '02', '03', '04', '05'].map((d) => ({ id: 'p' + d, aluno_id: 'a', data: '2026-12-' + d }));
const corridas = [
  { aluno_id: 'a', data: '2026-12-09T06:00', tipo: 'corrida', plano_id: 'p01' }, // feita depois, ligada ao dia 1
  { aluno_id: 'a', data: '2026-12-02T06:00', tipo: 'corrida' }, // mesmo dia, sem ligação
  { aluno_id: 'a', data: '2026-12-03T06:00', tipo: 'corrida', avulsa: true }, // por fora
  { aluno_id: 'a', data: '2026-12-04T06:00', tipo: 'forca' }, // força do relógio
  { aluno_id: 'b', data: '2026-12-05T06:00', tipo: 'corrida' }, // outro aluno
];
ok(
  P.planilhaFeitos(planos, corridas, diaDe)
    .map((p) => p.id)
    .join() === 'p01,p02',
  'planilha cumprida',
);
// força do relógio só em dia sem treino no app
const rel = P.forcaDoRelogio(
  [...corridas, { aluno_id: 'a', data: '2026-12-06T18:00', tipo: 'forca' }],
  [{ aluno_id: 'a', iniciado_em: '2026-12-06T07:00' }],
  diaDe,
);
ok(rel.length === 1 && rel[0].data.startsWith('2026-12-04'), 'força do relógio');
// Dashboard: treino de força não conta como corrida da planilha
const agora = Date.parse('2026-12-17T18:00:00-03:00');
const M = D.dashMontar({
  agora,
  alunos: [
    { id: 'a', nome: 'A' },
    { id: 'b', nome: 'B' },
  ],
  plano: [
    { aluno_id: 'a', data: '2026-12-14', tipo: 'rodagem', liberado: true },
    { aluno_id: 'a', data: '2026-12-16', tipo: 'ritmo', liberado: true },
    { aluno_id: 'b', data: '2026-12-15', tipo: 'rodagem', liberado: true },
  ],
  forca: [],
  treinos: [
    { aluno_id: 'a', quando: Date.parse('2026-12-14T06:00:00-03:00'), km: 6, dor: false, corr: true },
    { aluno_id: 'a', quando: Date.parse('2026-12-15T18:00:00-03:00'), km: 0, dor: false, corr: false },
    { aluno_id: 'b', quando: Date.parse('2026-12-15T18:00:00-03:00'), km: 0, dor: false, corr: false },
    { aluno_id: 'b', quando: Date.parse('2026-12-16T18:00:00-03:00'), km: 0, dor: false, corr: false },
  ],
});
const la = M.linhas.find((l) => l.id === 'a'),
  lb = M.linhas.find((l) => l.id === 'b');
ok(la.feitos === 2 && la.feitosPl === 1 && la.previstos === 2, 'dashboard: aluno A');
ok(lb.feitos === 2 && lb.feitosPl === 0 && lb.previstos === 1, 'dashboard: força não vira corrida');
ok(M.k.cumprido === 33, 'dashboard: corrida cumprida');
console.log('Período: contas conferidas.');
