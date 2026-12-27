// Teste automático da Conferência dos registros: as contas que o app faz para comparar com o banco
// e a comparação em si. Roda antes de cada publicação (scripts/versao.sh) e bloqueia se algo sair errado.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/31zz30-conferencia.js'), 'utf8');
const i = src.indexOf('/* conferencia:puro:inicio */'),
  f = src.indexOf('/* conferencia:puro:fim */');
if (i < 0 || f < 0) throw new Error('Bloco da conferência não encontrado.');
const C = new Function(src.slice(i, f) + ';return {cfrContar,cfrComparar};')();
const ok = (c, m) => {
  if (!c) {
    console.error('Conferência: FALHOU ' + m);
    process.exit(1);
  }
};
const diaDe = (d) => d.slice(0, 10);
const d = {
  planos: [
    { id: 'p1', aluno_id: 'a', data: '2026-12-01', tipo: 'rodagem', liberado: true },
    { id: 'p2', aluno_id: 'a', data: '2026-12-02', tipo: 'ritmo', liberado: true },
    { id: 'p3', aluno_id: 'a', data: '2026-12-03', tipo: 'rodagem', liberado: true },
    { id: 'p4', aluno_id: 'a', data: '2026-12-04', tipo: 'folga', liberado: true },
    { id: 'p5', aluno_id: 'a', data: '2026-12-05', tipo: 'longao', liberado: false },
    { id: 'p6', aluno_id: 'a', data: '2026-11-20', tipo: 'rodagem', liberado: true }, // fora do período
  ],
  corridas: [
    { aluno_id: 'a', data: '2026-12-08T06:00', tipo: 'corrida', distancia_m: 5000, plano_id: 'p1' }, // ligada, feita depois
    { aluno_id: 'a', data: '2026-12-02T06:00', tipo: 'corrida', distancia_m: 8000 }, // mesmo dia
    { aluno_id: 'a', data: '2026-12-03T06:00', tipo: 'corrida', distancia_m: 3000, avulsa: true }, // por fora
    { aluno_id: 'a', data: '2026-12-03T18:00', tipo: 'forca', distancia_m: 0 }, // força do relógio
    { aluno_id: 'a', data: '2026-11-10T06:00', tipo: 'corrida', distancia_m: 9000 }, // fora do período
    { aluno_id: 'b', data: '2026-12-02T06:00', tipo: 'corrida', distancia_m: 7000 },
  ],
  sessoes: [
    { aluno_id: 'a', iniciado_em: '2026-12-06T07:00' },
    { aluno_id: 'a', iniciado_em: '2026-11-01T07:00' },
  ],
};
const a = C.cfrContar('a', d, '2026-12-01', '2026-12-28', diaDe);
ok(a.corridas === 3 && a.metros === 16000 && a.outras === 1, 'corridas, metros e outras');
ok(a.sessoes === 1, 'treinos de força');
ok(a.previstos === 3 && a.feitos === 2, 'previstos e cumpridos');
// comparação: igual passa; um número diferente aparece com o nome do campo
const igual = C.cfrComparar([{ aluno_id: 'a', ...a }], { a });
ok(igual.total === 1 && igual.iguais === 1 && !igual.dif.length, 'contas iguais');
const dif = C.cfrComparar([{ aluno_id: 'a', ...a, feitos: 3, metros: 16001 }], { a });
ok(
  dif.iguais === 0 && dif.dif[0].campos.length === 1 && dif.dif[0].campos[0].nome === 'treinos cumpridos',
  'diferença apontada',
);
ok(C.cfrComparar([{ aluno_id: 'z', ...a }], { a }).total === 0, 'aluno fora da lista não entra');
console.log('Conferência: contas conferidas.');
