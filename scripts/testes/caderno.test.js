// Teste automático do Caderno do atleta: roda antes de cada publicação (scripts/versao.sh).
// Confere as contas que viram número para o aluno e para o treinador: sequência do hábito, melhor sequência,
// porcentagem de dias cumpridos, dias seguidos de diário e contagem de palavras.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const s = fs.readFileSync(path.join(__dirname, '../../app/js/31zz22-caderno.js'), 'utf8');
const m = s.match(/\/\* caderno:puro:inicio[^]*?\*\/([^]*?)\/\* caderno:puro:fim \*\//);
if (!m) throw new Error('Bloco caderno:puro não encontrado em 31zz22-caderno.js.');
const ctx = {};
vm.runInNewContext(
  m[1] +
    '\n;Object.assign(this, { cadSoma, cadDow, cadDevido, cadFeito, cadSeq, cadMelhor, cadTaxa, cadPalavras, cadSeqDiario, cadTaxaMedia });',
  ctx,
);
const { cadSoma, cadDow, cadDevido, cadSeq, cadMelhor, cadTaxa, cadPalavras, cadSeqDiario, cadTaxaMedia } = ctx;
const erros = [];
const ok = (c, msg) => c || erros.push(msg);
const HOJE = '2026-12-26'; // sábado

ok(cadSoma('2026-12-31', 1) === '2027-01-01', 'cadSoma vira o ano');
ok(cadSoma('2026-03-01', -1) === '2026-02-28', 'cadSoma volta para fevereiro');
ok(cadDow('2026-12-28') === 0 && cadDow('2026-12-26') === 5 && cadDow('2026-12-27') === 6, 'cadDow: segunda = 0');

const h = { id: 'h', dias: '1111111', desde: '2026-12-01', meta: 1 };
const marca = (dias, v = 1) => ({ h: Object.fromEntries(dias.map((d) => [d, v])) });
// hoje ainda aberto não quebra a sequência
ok(cadSeq(h, marca(['2026-12-25', '2026-12-24', '2026-12-23']), HOJE) === 3, 'sequência de 3 com hoje aberto');
ok(cadSeq(h, marca(['2026-12-26', '2026-12-25']), HOJE) === 2, 'sequência conta hoje quando feito');
ok(cadSeq(h, marca(['2026-12-24']), HOJE) === 0, 'ontem em branco zera a sequência');
ok(cadSeq(h, {}, HOJE) === 0, 'sem marca, sequência 0');
// dias que não valem (fim de semana) não quebram
const util = { id: 'h', dias: '1111100', desde: '2026-12-01', meta: 1 };
ok(cadSeq(util, marca(['2026-12-25', '2026-12-24']), '2026-12-28') === 2, 'fim de semana não quebra a sequência');
ok(!cadDevido(util, '2026-12-26') && cadDevido(util, '2026-12-25'), 'sábado não vale para hábito de dias úteis');
// antes de o hábito existir, o dia não conta
const novo = { id: 'h', dias: '1111111', desde: HOJE, meta: 1 };
ok(cadTaxa(novo, marca([HOJE]), HOJE, 7) === 100, 'hábito criado e feito hoje: 100%, não 14%');
ok(cadTaxa(novo, {}, HOJE, 7) === 0, 'hábito criado hoje e não feito: 0%');
ok(cadTaxa({ ...novo, desde: '2027-01-01' }, {}, HOJE, 7) === null, 'hábito que não valia no período: sem porcentagem');
// quantidade: só conta quando chega à meta
const agua = { id: 'h', dias: '1111111', desde: '2026-12-01', meta: 3 };
ok(
  cadTaxa(agua, { h: { '2026-12-26': 3, '2026-12-25': 2.5, '2026-12-24': 3 } }, HOJE, 4) === 50,
  'meta 3 L: 2 de 4 dias',
);
ok(cadTaxa(h, marca(['2026-12-26', '2026-12-25', '2026-12-23']), HOJE, 7) === 43, '3 de 7 dias = 43%');
ok(
  cadMelhor(h, marca(['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-25']), HOJE) === 4,
  'melhor sequência 4',
);
ok(cadMelhor(h, {}, HOJE) === 0, 'melhor sequência 0 sem marca');
ok(
  cadTaxaMedia([h, { ...novo, id: 'n' }], { h: { '2026-12-26': 1 }, n: { '2026-12-26': 1 } }, HOJE, 7) === 57,
  'média de 14% e 100% = 57%',
);
ok(cadTaxaMedia([], {}, HOJE, 7) === null, 'sem hábito, sem média');
ok(
  cadPalavras('  Fui sem vontade\ne saí leve. ') === 6 && cadPalavras('') === 0 && cadPalavras(null) === 0,
  'contagem de palavras',
);
ok(
  cadSeqDiario(['2026-12-25', '2026-12-24', '2026-12-24', '2026-12-22'], HOJE) === 2,
  'diário: 2 dias seguidos com hoje em branco',
);
ok(cadSeqDiario([HOJE], HOJE) === 1 && cadSeqDiario([], HOJE) === 0, 'diário: hoje conta, vazio dá 0');

if (erros.length) {
  console.error('Caderno do atleta: ' + erros.length + ' erro(s):\n- ' + erros.join('\n- '));
  process.exit(1);
}
console.log('Caderno do atleta: contas conferidas.');
