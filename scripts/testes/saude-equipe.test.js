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
  pega(/function seVolumeCarga\([\s\S]*?\n\}/),
  pega(/function seZonaCorrida\([\s\S]*?\n\}/),
  pega(/function seDiario\([\s\S]*?\n\}/),
].join('\n');
const F = new Function(
  `${codigo}; return { saudeEquipeAgrega, saudeEquipeAlerta, seSoma, seVolumeCarga, seZonaCorrida, seDiario };`,
)();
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
// volume, carga, zonas e PSE não informada
const faseDia = (a, d) => {
  const f = faseDe(a, d);
  if (!f) return null;
  const n = Math.round((Date.parse(d + 'T12:00:00Z') - Date.parse(a.primeiro + 'T12:00:00Z')) / 864e5);
  return { fase: f, dia: (n % 28) + 1 };
};
const b = {
  primeiro: '2026-10-01',
  tr: [
    { dia: '2026-10-02', tipo: 'corrida', km: 5, min: 30, zona: 1, esforco: 6 },
    { dia: '2026-10-03', tipo: 'corrida', km: 5, min: 30, zona: 3, esforco: null },
    { dia: '2026-10-04', tipo: 'forca', min: 50, carga: 2000, esforco: 7 },
    { dia: '2026-10-10', tipo: 'corrida', km: 10, min: 60, zona: null, esforco: 5 },
    { dia: '2026-10-20', tipo: 'forca', min: 50, carga: 4600, esforco: null },
  ],
};
const C = F.saudeEquipeAgrega([b], faseDia, hoje);
const Mz = C.menstruacao;
ok(Mz.km === 10 && Math.abs(Mz.kmDia - 2) < 1e-9, 'km e km por dia na menstruação');
ok(Mz.corridas === 2 && Mz.forcas === 1 && Mz.carga === 2000, 'treinos e carga de força na menstruação');
ok(Mz.zonas[1] === 1 && Mz.zonas[3] === 1 && Mz.zonasPct[1] === 0.5, 'zonas das corridas');
ok(Mz.semPse === 1 && Math.abs(Mz.pctPse - 2 / 3) < 1e-9, 'PSE não informada é contada');
ok(Math.abs(Mz.cargaIntDia - (6 * 30 + 7 * 50) / 5) < 1e-9, 'carga interna só com PSE informada');
ok(C.outros.semZona === 1 && C.outros.carga === 4600, 'corrida sem FC e força fora da menstruação');
ok(
  C.ciclo.find((x) => x.dia === 2).kmDia === 5 && C.ciclo.find((x) => x.dia === 1).fase === 'menstrual',
  'dia do ciclo',
);
ok(F.seVolumeCarga({ carga_kg: 10, reps: '12', reps_feitas: 10, feito: true }, 3) === 300, 'volume com reps feitas');
ok(
  F.seVolumeCarga({ carga_kg: 18, reps: '15-18', reps_feitas: null, feito: true }, 3) === 810,
  'volume com reps prescritas',
);
ok(F.seVolumeCarga({ carga_kg: 10, reps: '12', feito: false }, 3) === 0, 'exercício não feito não conta');
const zs = [{ de: 95 }, { de: 114 }, { de: 133 }, { de: 152 }, { de: 171 }];
ok(F.seZonaCorrida(zs, 150) === 2 && F.seZonaCorrida(zs, 175) === 4 && F.seZonaCorrida(zs, 100) === 0, 'zona pela FC');
ok(F.seZonaCorrida(zs, null) === null && F.seZonaCorrida(null, 150) === null, 'sem FC ou sem zonas');
const dd = F.seDiario(b, faseDia, '2026-09-25', hoje);
ok(dd.length === 5 && dd[0].dia === '2026-10-05' && dd[2].tr[0].esforco === null, 'diário dos dias de menstruação');
console.log('Saúde da Atleta: fases, médias, volume, carga, zonas e alertas conferidos.');
