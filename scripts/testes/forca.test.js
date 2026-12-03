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
  const re = new RegExp(`^(async )?function ${nome}\\(|^const ${nome} =\\s`, 'm');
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
  'SEM_CARGA_NOME',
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
  'semanaFixa',
  'seriesMontadas',
  'juntarSeriesIguais',
  'faseDoTreino',
  'mediaReps',
  'intensidadeRM',
  'volumeMicro',
  'microValido',
  'prescMicro',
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
  F.prescSemana(
    'hipertrofia',
    3,
    it({ repeticoes: '12', series_det: [{ reps: 12 }, { reps: 10 }, { reps: 8 }] }),
    null,
  ) === null,
  'pirâmide não muda',
);
// séries iguais gravadas uma a uma (12, 12) são série comum: a fase vale
p = F.prescSemana('hipertrofia', 3, it({ repeticoes: '12', series_det: [{ reps: '12' }, { reps: '12' }] }), null);
ok(p && p.reps === '10', 'séries iguais uma a uma seguem a fase');
let j = F.juntarSeriesIguais({
  series: 2,
  repeticoes: '12',
  series_det: [{ reps: '15' }, { reps: '15' }, { reps: '15' }],
});
ok(j.series === 3 && j.repeticoes === '15' && j.series_det === null, 'séries iguais viram série comum');
j = F.juntarSeriesIguais({ series: 3, series_det: [{ reps: '12' }, { reps: '10' }] });
ok(Array.isArray(j.series_det), 'pirâmide continua montada');
// conjugada e ondulatório: cada treino tem a sua faixa pela letra
ok(F.faseDoTreino('conjugada', { titulo: 'Treino A' }, 1) === 'forca', 'conjugada A = esforço máximo');
ok(F.faseDoTreino('conjugada', { titulo: 'Treino B' }, 1) === 'potencia', 'conjugada B = esforço dinâmico');
ok(F.faseDoTreino('conjugada', { titulo: 'Treino C' }, 1) === 'hipertrofia', 'conjugada C = repetições');
ok(F.faseDoTreino('ondulatorio', { titulo: 'Treino A' }, 2) === 'hipertrofia', 'ondulatório gira a cada semana');
ok(F.faseDoTreino('hipertrofia', { titulo: 'Treino A' }, 1) === 'hipertrofia', 'fase comum não muda');
for (const f of ['resistencia', 'hipertrofia', 'forca', 'potencia', 'deload', 'flexivel', 'ondulatorio', 'conjugada']) {
  for (const l of ['A', 'B', 'C', 'D', 'Superiores']) {
    const ft = F.faseDoTreino(f, { titulo: 'Treino ' + l }, 1);
    const r = F.prescSemana(ft, 1, it({ repeticoes: '15' }), 6);
    ok(r && r.series >= 2 && r.series <= 5 && String(r.reps).trim(), `fase ${f}, treino ${l}: prescrição válida`);
  }
}
ok(
  F.prescSemana(
    'hipertrofia',
    1,
    { series: 2, repeticoes: '12', nx_exercicios: { nome: 'Mobilidade de ombro com o bastão', grupo: 'Ombros' } },
    null,
  ) === null,
  'mobilidade no grupo de um músculo não muda',
);
ok(
  F.prescSemana(
    'hipertrofia',
    1,
    { series: 2, repeticoes: '12', nx_exercicios: { nome: 'Rotação', grupo: 'Ombros', categoria: 'Alongamento' } },
    null,
  ) === null,
  'categoria alongamento não muda',
);
ok(
  F.prescSemana(
    'hipertrofia',
    1,
    { series: 3, repeticoes: '15', nx_exercicios: { nome: 'Superman', grupo: 'Abdômen' } },
    null,
  ) === null,
  'abdômen não muda',
);
ok(
  F.prescSemana(
    'hipertrofia',
    1,
    {
      series: 3,
      repeticoes: '15',
      nx_exercicios: { nome: 'Flexão de braços com pés na bola', grupo: 'Peito', equipamento: 'Bola suíça' },
    },
    null,
  ) === null,
  'peso do corpo na bola não muda',
);
ok(
  F.prescSemana(
    'hipertrofia',
    1,
    { series: 3, repeticoes: '15-18', nx_exercicios: { nome: 'Puxada triângulo', grupo: 'Costas' } },
    null,
  )?.reps === '12',
  'exercício com peso sem equipamento cadastrado segue a fase',
);
// mesociclo planejado: a tabela do Orlando (10 semanas, 44 exercícios) dá o mesmo volume
const orl = [
  [2, 15, 18, 1496, 64],
  [3, 10, 12, 1452, 73],
  [3, 12, 15, 1848, 68],
  [4, 8, 10, 1584, 77],
  [4, 12, 15, 2464, 68],
  [3, 15, 18, 2244, 64],
  [3, 6, 8, 924, 81],
  [3, 10, 12, 1452, 73],
  [3, 15, 18, 2244, 64],
  [4, 6, 8, 1232, 81],
];
for (const [series, reps_min, reps_max, vol, pct] of orl) {
  const m = { series, reps_min, reps_max };
  ok(F.volumeMicro(m, 44) === vol, `volume ${series}×${reps_min}-${reps_max} = ${vol} (deu ${F.volumeMicro(m, 44)})`);
  ok(F.intensidadeRM(F.mediaReps(m)) === pct, `intensidade ${reps_min}-${reps_max} = ${pct}%`);
}
const mic = { series: 3, reps_min: 10, reps_max: 12, cadencia: '3-1-2-0', descanso_seg: 120 };
p = F.prescSemana('micro', 1, it({ repeticoes: '15', _micro: mic }), null);
ok(
  p && p.series === 3 && p.reps === '10 a 12' && p.alvo === 11 && p.cad === '3-1-2-0' && p.desc === 120,
  'mesociclo manda na semana',
);
p = F.prescSemana('micro', 1, it({ repeticoes: '8 cada lado', _micro: { ...mic, reps_min: 8, reps_max: 8 } }), null);
ok(p && p.reps === '8 cada lado', 'mesociclo mantém "cada lado"');
ok(
  F.prescSemana('micro', 1, it({ repeticoes: '30 s', _micro: mic }), null) === null,
  'mesociclo não mexe em exercício por tempo',
);
ok(F.prescSemana('micro', 1, it({ repeticoes: '12' }), null) === null, 'mesociclo sem tabela vale o escrito');
ok(!F.microValido({ series: 3, reps_min: 12, reps_max: 10 }), 'mínimo maior que máximo é inválido');
ok(!F.microValido({ series: 0, reps_min: 8, reps_max: 10 }), 'zero séries é inválido');
ok(F.volumeMicro({ series: 3, reps_min: 8, reps_max: 10 }, 0) === 0, 'sem exercícios, volume zero');
const am = F.alvoDaFase('micro', { _micro: mic }, null);
ok(am && am.reps === 11 && am.rir === 2, 'alvo do mesociclo = repetições médias, sobrando 2');
// mudança só nesta semana (treinador) passa na frente da fase e do mesociclo
const base = { series: 3, repeticoes: '12' };
ok(F.semanaFixa(base, { series: '4', repeticoes: '8' }), 'mudou séries e repetições: fixa');
ok(!F.semanaFixa(base, { series: '3', repeticoes: '12', carga: '20 kg' }), 'só a carga mudou: a fase continua');
ok(!F.semanaFixa(base, { observacao: 'devagar' }), 'só a observação mudou: a fase continua');
ok(
  F.prescSemana('hipertrofia', 3, it({ series: 4, repeticoes: '8', _fixo: true }), null) === null,
  'semana fixa vale o escrito',
);
ok(
  F.prescSemana('micro', 1, it({ repeticoes: '8', _fixo: true, _micro: mic }), null) === null,
  'semana fixa vale até no mesociclo',
);
ok(F.prescSemana('autorregulada', 1, it({ repeticoes: '15' }), null) === null, 'autorregulada vale o escrito');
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
