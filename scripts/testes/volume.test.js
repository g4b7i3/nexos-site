// Teste automático do Volume de corrida da equipe: a separação das corridas por semana e o resumo de cada aluno.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/31zz34-volume.js'), 'utf8');
const i = src.indexOf('/* volume:puro:inicio'),
  f = src.indexOf('/* volume:puro:fim');
if (i < 0 || f < 0) throw new Error('Bloco puro não encontrado em 31zz34-volume.js');
const V = new Function(src.slice(i, f) + ';return {volSemanas,volResumo};')();
const ok = (c, m) => {
  if (!c) {
    console.error('Volume de corrida: FALHOU ' + m);
    process.exit(1);
  }
};
const ini0 = Date.UTC(2026, 11, 7); // segunda-feira
const S = V.volSemanas(
  [
    { aluno_id: 'a', data: '2026-12-07T00:00:00Z', distancia_m: 5000 },
    { aluno_id: 'a', data: '2026-12-13T23:59:00Z', distancia_m: 7000 },
    { aluno_id: 'a', data: '2026-12-14T00:00:00Z', distancia_m: 10000 },
    { aluno_id: 'b', data: '2026-12-22T09:00:00Z', distancia_m: 8000 },
    { aluno_id: 'b', data: '2026-12-06T23:59:00Z', distancia_m: 9000 },
    { aluno_id: 'b', data: '2026-12-28T09:00:00Z', distancia_m: 9000 },
    { aluno_id: 'b', data: '2026-12-22T10:00:00Z', distancia_m: 0 },
  ],
  ini0,
  3,
);
ok(S.porAluno.a.join() === '12,10,0' && S.porAluno.b.join() === '0,0,8', 'corridas na semana certa');
ok(S.equipe.join() === '12,10,8', 'soma da equipe');
// resumo: a última semana é a que está em andamento e não entra na média
const R = V.volResumo([10, 10, 10, 10, 20, 20, 20, 20, 5]);
ok(
  R.atual === 5 && R.media4 === 20 && R.ant4 === 10 && R.var === 100 && R.maior === 20 && R.total === 125,
  'resumo com 9 semanas',
);
ok(V.volResumo([30, 30, 30, 30, 24, 24, 24, 24, 0]).var === -20, 'queda de 20%');
ok(V.volResumo([20, 20, 20, 20, 3]).var === null, 'sem as 4 anteriores: sem variação');
ok(V.volResumo([0, 0, 0, 0, 20, 20, 20, 20, 3]).var === null, 'antes era zero: sem variação');
const Z = V.volResumo([0, 0, 0]);
ok(Z.atual === 0 && Z.media4 === 0 && Z.maior === 0 && Z.var === null, 'tudo zerado');
console.log('Volume de corrida: tudo certo');
