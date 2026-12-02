// Teste automático da força: roda antes de cada publicação (scripts/versao.sh) e bloqueia se algo sair errado.
// Confere a fase da semana mandando em séries e repetições e a sugestão de carga (antes do treino e durante ele).
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '../../app/js');
const src = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.js'))
  .sort()
  .map((f) => fs.readFileSync(path.join(dir, f), 'utf8'))
  .join('\n');
// pega a declaração completa (função ou constante) pelo nome, contando chaves, colchetes e parênteses
function pega(nome) {
  const re = new RegExp(`^(async )?function ${nome}\\(|^const ${nome} = `, 'm');
  const m = re.exec(src);
  if (!m) throw new Error('Não achei ' + nome);
  const i = m.index;
  const fecha = (j0) => {
    let d = 0;
    for (let j = j0; j < src.length; j++) {
      const c = src[j];
      if ('{(['.includes(c)) d++;
      else if ('})]'.includes(c)) d--;
      if (d === 0 && '})]'.includes(c)) return j;
    }
    throw new Error('Declaração incompleta: ' + nome);
  };
  if (/function/.test(m[0])) {
    const fimParams = fecha(src.indexOf('(', i));
    return src.slice(i, fecha(src.indexOf('{', fimParams)) + 1);
  }
  // constante: até o ponto e vírgula fora de chaves, parênteses e colchetes
  let d = 0;
  for (let j = i + m[0].length; j < src.length; j++) {
    const c = src[j];
    if ('{(['.includes(c)) d++;
    else if ('})]'.includes(c)) d--;
    else if (c === ';' && d === 0) return src.slice(i, j + 1);
  }
  throw new Error('Declaração incompleta: ' + nome);
}
const nomes = [
  'numInt',
  'numCarga',
  'fmtKg',
  'passoCarga',
  'arred',
  'TEMPO_RE',
  'ehTempo',
  'SEM_CARGA_G',
  'semCarga',
  'rmEstimado',
  'ALVO_F',
  'alvoDaFase',
  'cargaDoAlvo',
  'alvoHoje',
  'ajusteAoVivo',
  'PSR_BAIXA',
  'psrReduz',
  'sugerirCarga',
  'sugerirCargaBase',
  'PRESC_F',
  'prescSemana',
  'prescFase',
];
const F = new Function(nomes.map(pega).join('\n') + `;return {${nomes.join(',')}};`)();
const erros = [];
const ok = (c, m) => c || erros.push(m);
const ex = { grupo: 'Ombros', equipamento: 'Halteres' };
const it = (o) => ({ series: 3, nx_exercicios: ex, ...o });
// fase manda em séries e repetições, mesmo com repetições escritas
let p = F.prescSemana('hipertrofia', 3, it({ repeticoes: '15' }), null);
ok(p && p.series === 4 && p.reps === '10', 'hipertrofia semana 3 com 3×15 escrito vira 4×10');
p = F.prescSemana('hipertrofia', 3, it({ repeticoes: '8 cada lado' }), null);
ok(p && p.reps === '10 cada lado', 'mantém "cada lado"');
ok(F.prescSemana('hipertrofia', 3, it({ repeticoes: '30 s' }), null) === null, 'exercício por tempo não muda');
ok(
  F.prescSemana('hipertrofia', 3, it({ repeticoes: '12', series_det: [{ reps: 12 }] }), null) === null,
  'pirâmide não muda',
);
ok(
  F.prescSemana('hipertrofia', 3, { series: 3, repeticoes: '12', nx_exercicios: { grupo: 'Core' } }, null) === null,
  'sem carga não muda',
);
ok(F.prescSemana(null, 1, it({ repeticoes: '12' }), null) === null, 'sem fase vale o escrito');
p = F.prescSemana('deload', 1, it({ series: 4, repeticoes: '12' }), null);
ok(p && p.series === 2 && p.reps === '12', 'semana leve: mesmas repetições, metade das séries');
p = F.prescSemana('forca', 1, it({ repeticoes: '' }), null);
ok(p && +p.alvo <= 6, 'força: até 6 repetições');
// sugestão antes do treino
const i10 = it({ repeticoes: '10' });
i10._presc = F.prescSemana('hipertrofia', 1, i10, null);
let s = F.sugerirCarga({ carga_kg: 20, reps_feitas: 16, rir: 2, sessao: {} }, null, 'hipertrofia', i10, null);
ok(s && s.kg > 20, 'fez 16 com 2 sobrando, acima do alvo: sobe (' + (s && s.kg) + ')');
s = F.sugerirCarga({ carga_kg: 20, reps_feitas: 6, rir: 0, sessao: {} }, null, 'hipertrofia', i10, null);
ok(s && s.kg < 20, 'fez 6 sem sobrar num alvo de 10: desce (' + (s && s.kg) + ')');
s = F.sugerirCarga({ carga_kg: 20, reps_feitas: 15, rir: 2, sessao: { dor: true } }, null, 'hipertrofia', i10, null);
ok(s && s.kg === 20, 'com dor: mantém');
s = F.sugerirCarga({ carga_kg: 20, rm: 30, sessao: {} }, null, 'hipertrofia', i10, null);
ok(s && s.kg > 0 && s.kg <= 30, 'com máximo estimado: carga abaixo do máximo');
s = F.sugerirCarga(null, 15, 'hipertrofia', i10, null);
ok(s && s.kg === 15, 'sem histórico: carga do treinador');
ok(F.sugerirCarga(null, null, 'hipertrofia', i10, null) === null, 'sem histórico e sem carga: sem sugestão inventada');
s = F.sugerirCarga({ carga_kg: 40, reps_feitas: 10, rir: 2, sessao: {} }, null, 'hipertrofia', i10, 2);
ok(s && s.kg < 40, 'muito cansado: mais leve');
// durante o treino
let a = F.ajusteAoVivo(20, 15, 3, { reps: 10, rir: 2 });
ok(a && a.sobe && a.kg > 20, 'série fácil demais: subir na próxima');
a = F.ajusteAoVivo(20, 5, 0, { reps: 10, rir: 2 });
ok(a && !a.sobe && a.kg < 20, 'série pesada demais: mais leve na próxima');
a = F.ajusteAoVivo(20, 10, 2, { reps: 10, rir: 2 });
ok(a && a.igual, 'no alvo: mantém');
ok(F.ajusteAoVivo(20, 10, null, { reps: 10, rir: 2 }) === null, 'sem saber quantas sobravam: não sugere');
for (const [kg, r, rr] of [
  [2, 30, 4],
  [100, 1, 0],
  [7.5, 12, 1],
]) {
  const x = F.ajusteAoVivo(kg, r, rr, { reps: 10, rir: 2 });
  ok(x && x.kg > 0 && Number.isFinite(x.kg), `ajuste sempre positivo e finito (${kg} kg × ${r})`);
}
if (erros.length) {
  console.error('Força: ' + erros.length + ' conta(s) errada(s):\n - ' + erros.join('\n - '));
  process.exit(1);
}
console.log('Força: fase, sugestão e ajuste da carga conferidos.');
