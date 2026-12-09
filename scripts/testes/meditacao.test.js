// Teste automático das estatísticas da meditação: roda antes de cada publicação (scripts/versao.sh) e bloqueia se algo
// sair errado. Confere a sequência de dias (atual e a maior), as sessões contadas uma vez mesmo pausadas, a semana de
// segunda a domingo com a meta, o humor antes e depois, as conquistas e a meditação do dia.
const fs = require('fs');
const path = require('path');
const md = fs.readFileSync(path.join(__dirname, '../../app/js/31c-meditacao.js'), 'utf8');
const corta = (s, a, b) => {
  const i = s.indexOf(a),
    j = s.indexOf(b);
  if (i < 0 || j < 0) throw new Error('Bloco não encontrado: ' + a);
  return s.slice(i, j);
};
const api = new Function(
  "const MEDIT_RESP = [{ id: 'coerente' }]; const MEDIT_SESSOES = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];" +
    corta(md, '/* meditacao:puro:inicio', '/* meditacao:puro:fim */') +
    ';return { meditStats, meditDoDia, meditTipo };',
)();
const { meditStats, meditDoDia, meditTipo } = api;
const erros = [];
const ok = (c, m) => c || erros.push(m);
// quarta-feira, 9 de dezembro de 2026, 17h
const agora = new Date(2026, 11, 9, 17, 0);
const em = (dd, hh = 8, mm = 0) => new Date(2026, 11, dd, hh, mm).toISOString();
const h = [
  // 1 a 3/12: três dias seguidos (maior sequência fica 3 até a atual passar)
  { d: em(1), m: 5, s: 'acalmar', k: 'a1' },
  { d: em(2), m: 5, s: 'acalmar', k: 'a2' },
  { d: em(3), m: 10, s: 'dormir', k: 'a3', humor: 5, ha: 2 },
  // 5 a 9/12: cinco dias seguidos até hoje
  { d: em(5, 21), m: 10, s: 'pz-mar', k: 'b1' },
  { d: em(6), m: 3, s: 'coerente', k: 'b2', humor: 4, ha: 4 },
  { d: em(7), m: 4, s: 'acalmar', k: 'b3' },
  // sessão pausada: dois pedaços, uma sessão só
  { d: em(8, 7, 0), m: 2, s: 'manha', k: 'b4' },
  { d: em(8, 7, 5), m: 2, s: 'manha', k: 'b4', humor: 4 },
  { d: em(9, 6), m: 5, s: 'livre', k: 'b5' },
];
const E = meditStats(h, agora, 3);
ok(E.seq === 5, 'sequência atual de 5 dias: ' + E.seq);
ok(E.maior === 5, 'maior sequência 5: ' + E.maior);
ok(E.sessoes === 8, 'sessão pausada conta uma vez (8 sessões): ' + E.sessoes);
ok(E.total === 46, 'total de 46 min: ' + E.total);
ok(E.hojeMin === 5, 'hoje 5 min: ' + E.hojeMin);
// semana de segunda (7/12) a domingo (13/12): segunda, terça e quarta com meditação
ok(E.semana[0].k === '2026-12-07' && E.semana[6].k === '2026-12-13', 'semana de segunda a domingo');
ok(E.diasSemana === 3 && E.sesSemana === 3, 'três dias e três sessões na semana: ' + E.diasSemana + ' ' + E.sesSemana);
ok(E.semana[2].hoje && E.semana[3].futuro, 'quarta é hoje e quinta ainda não chegou');
ok(E.metaOk, 'meta de 3 dias cumprida');
ok(!meditStats(h, agora, 5).metaOk, 'meta de 5 dias ainda não');
// humor: depois em 3 sessões (5, 4, 4); antes e depois em 2 (melhorou em 1, +1,5 em média)
ok(Math.abs(E.humorMedio - 13 / 3) < 0.01, 'humor médio depois: ' + E.humorMedio);
ok(
  E.pares === 2 && E.melhorou === 1 && E.melhora === 1.5,
  'antes e depois: ' + E.pares + ' ' + E.melhorou + ' ' + E.melhora,
);
// sequência que quebrou: ontem sem meditação zera; hoje ainda sem meditação não quebra
ok(meditStats(h, new Date(2026, 11, 11, 9), 5).seq === 0, 'dois dias sem meditar zera a sequência');
ok(meditStats(h, new Date(2026, 11, 10, 9), 5).seq === 5, 'hoje ainda sem meditar mantém a sequência de ontem');
// tipos e conquistas
ok(
  meditTipo('pz-mar') === 'sons' &&
    meditTipo('coerente') === 'respiracao' &&
    meditTipo('livre') === 'livre' &&
    meditTipo('acalmar') === 'guiada',
  'tipos de sessão',
);
const marco = (n) => E.marcos.find((x) => x.nome === n);
ok(marco('Primeiro passo').ok && marco('Três dias').ok && !marco('Uma semana').ok, 'conquistas de sequência');
ok(!marco('Uma hora').ok && marco('Dez sessões').ok === false, 'conquistas de minutos e sessões');
ok(E.diasMes === 8 && E.minMes === 46, 'este mês: 8 dias e 46 min');
// meditação do dia: muda de um dia para o outro e é a mesma no mesmo dia
const d1 = meditDoDia(new Date(2026, 11, 9, 8)).id,
  d1b = meditDoDia(new Date(2026, 11, 9, 23)).id,
  d2 = meditDoDia(new Date(2026, 11, 10, 8)).id;
ok(d1 === d1b && d1 !== d2, 'meditação do dia: ' + d1 + ' ' + d1b + ' ' + d2);
ok(meditStats([], agora, 5).seq === 0 && meditStats([], agora, 5).sessoes === 0, 'sem histórico, tudo zero');
if (erros.length) {
  console.error('Meditação: ' + erros.length + ' erro(s)\n - ' + erros.join('\n - '));
  process.exit(1);
}
console.log('Meditação: estatísticas conferidas.');
