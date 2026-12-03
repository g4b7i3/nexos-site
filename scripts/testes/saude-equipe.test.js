// Painel Saúde da Atleta: contas por fase do ciclo e alertas de ciclo irregular.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/31s-saude-equipe.js'), 'utf8');
const pega = (re) => {
  const m = src.match(re);
  if (!m) throw new Error('não encontrado: ' + re);
  return m[0];
};
const codigo = [
  pega(/const SE_JANELA = \d+;/),
  pega(/const SE_MIN = \d+;/),
  pega(/const seSoma = [^\n]+\n/),
  pega(/function saudeEquipeAgrega\([\s\S]*?\n\}/),
  pega(/function saudeEquipeAlerta\([\s\S]*?\n\}/),
].join('\n');
const F = new Function(`${codigo}; return { saudeEquipeAgrega, saudeEquipeAlerta, seSoma };`)();
const ok = (c, msg) => {
  if (!c) throw new Error('Falhou: ' + msg);
};
// fase fictícia: ciclo de 28 dias a partir de 2026-10-01 (dias 1–5 menstrual, 6–12 folicular, 13–15 ovulação, 16–28 lútea)
const faseDe = (a, d) => {
  const n = Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(a.primeiro + 'T12:00:00Z')) / 864e5);
  if (n < 0) return null;
  const x = (n % 28) + 1;
  return x <= 5 ? 'menstrual' : x <= 12 ? 'folicular' : x <= 15 ? 'ovulatoria' : 'lutea';
};
const hoje = '2026-10-28';
const a = {
  primeiro: '2026-10-01',
  // treina nos dias 3 (menstrual) e 8, 10, 20, 22 (fora)
  tr: [
    { dia: '2026-10-03', esforco: 8, ef: 1.0 },
    { dia: '2026-10-08', esforco: 5, ef: 1.1 },
    { dia: '2026-10-10', esforco: 5, ef: 1.1 },
    { dia: '2026-10-20', esforco: 6, ef: 1.05 },
    { dia: '2026-10-22', esforco: 6, ef: 1.05 },
  ],
  pr: [
    { dia: '2026-10-01', energia: 2, sono: 3, dor: 4 },
    { dia: '2026-10-02', energia: 2, sono: 3, dor: 4 },
    { dia: '2026-10-04', energia: 3, sono: 3, dor: 4 },
    { dia: '2026-10-08', energia: 4, sono: 4, dor: 5 },
    { dia: '2026-10-09', energia: 4, sono: 4, dor: 5 },
    { dia: '2026-10-20', energia: 4, sono: 4, dor: 5 },
  ],
  dias: [
    { dia: '2026-10-01', menstruada: true, sintomas: ['colica', 'cansaco'] },
    { dia: '2026-10-02', menstruada: true, sintomas: ['colica'] },
  ],
};
const A = F.saudeEquipeAgrega([a], faseDe, hoje);
ok(A.porFase.menstrual.dias === 5, 'conta 5 dias de menstruação');
ok(
  A.porFase.folicular.dias === 7 && A.porFase.ovulatoria.dias === 3 && A.porFase.lutea.dias === 13,
  'dias de cada fase',
);
ok(Math.abs(A.menstruacao.pctTreino - 1 / 5) < 1e-9, '1 treino em 5 dias de menstruação');
ok(Math.abs(A.outros.pctTreino - 4 / 23) < 1e-9, '4 treinos em 23 dias fora');
ok(Math.abs(A.menstruacao.energia - 7 / 3) < 1e-9, 'energia média na menstruação');
ok(A.menstruacao.esforco === null, 'menos de 3 registros não vira média');
ok(Math.abs(A.outros.esforco - 5.5) < 1e-9, 'esforço médio fora da menstruação');
ok(A.sintomas[0].k === 'colica' && A.sintomas[0].n === 2 && A.diasCiclo === 2, 'sintoma mais registrado');
ok(F.saudeEquipeAgrega([], faseDe, hoje).menstruacao.pctTreino === null, 'sem alunas, sem conta');
// janela: dias antes da janela não entram
const B = F.saudeEquipeAgrega([{ ...a, primeiro: '2026-01-01' }], faseDe, hoje, 28);
ok(
  B.porFase.menstrual.dias + B.porFase.folicular.dias + B.porFase.ovulatoria.dias + B.porFase.lutea.dias === 28,
  'janela de dias',
);
// alertas
const c = (inicios, extra) => ({ ativo: true, situacao: 'regular', inicios, ...extra });
ok(F.saudeEquipeAlerta(c(['2026-10-01', '2026-09-03']), { atraso: 0 }, null) === null, 'ciclo de 28 dias sem alerta');
ok(
  /40 dias/.test(F.saudeEquipeAlerta(c(['2026-10-11', '2026-09-01']), { atraso: 0 }, null)),
  'ciclo longo gera alerta',
);
ok(
  /18 dias/.test(F.saudeEquipeAlerta(c(['2026-09-19', '2026-09-01']), { atraso: 0 }, null)),
  'ciclo curto gera alerta',
);
ok(/9 dias/.test(F.saudeEquipeAlerta(c(['2026-10-01']), { atraso: 9 }, null)), 'atraso grande gera alerta');
ok(F.saudeEquipeAlerta(c(['2026-10-01']), { atraso: 3 }, null) === null, 'atraso pequeno não alerta');
ok(
  /não menstrua/.test(F.saudeEquipeAlerta(c([], { situacao: 'nao_menstrua' }), null, null)),
  'sem menstruar gera alerta',
);
ok(
  F.saudeEquipeAlerta(c([], { situacao: 'nao_menstrua' }), null, { tipo: 'gestante' }) === null,
  'gestante não alerta',
);
ok(
  F.saudeEquipeAlerta(c(['2026-10-01'], { ativo: false }), { atraso: 30 }, null) === null,
  'ciclo desligado não alerta',
);
console.log('Saúde da Atleta: fases, médias e alertas conferidos.');
