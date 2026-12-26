// Teste automático do card de Hyrox: roda antes de cada publicação (scripts/versao.sh).
// Confere os números que saem no card que o aluno compartilha: tempo escrito, soma da corrida, das estações e do
// total com as transições, e a regra que decide se o treino abre como Hyrox.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const s = fs.readFileSync(path.join(__dirname, '../../app/js/31zz24-hyrox-card.js'), 'utf8');
const m = s.match(/\/\* hxcard:puro:inicio \*\/([^]*?)\/\* hxcard:puro:fim \*\//);
if (!m) throw new Error('Bloco hxcard:puro não encontrado em 31zz24-hyrox-card.js.');
const ctx = {};
vm.runInNewContext(m[1] + '\n;Object.assign(this, { hxcTempo, hxcResumo, hxcAuto, hxcEstLimpa });', ctx);
const { hxcTempo, hxcResumo, hxcAuto, hxcEstLimpa } = ctx;
const erros = [];
const ok = (c, msg) => c || erros.push(msg);

ok(hxcTempo(1986) === '33:06', 'hxcTempo 33:06');
ok(hxcTempo(5075) === '1:24:35', 'hxcTempo 1:24:35');
ok(hxcTempo(59.6) === '1:00', 'hxcTempo arredonda');
ok(hxcTempo(0) === '0:00' && hxcTempo(null) === '0:00' && hxcTempo(-5) === '0:00', 'hxcTempo sem valor');
ok(hxcTempo(3600) === '1:00:00', 'hxcTempo uma hora');

const kms = [312, 320, 331, 328, 336, 330, 342, 351],
  est = [278, 185, 252, 340, 284, 130, 266, 190];
const partes = kms.flatMap((k, i) => [k, est[i]]);
const r = hxcResumo(partes, 500);
ok(r && r.corrida === 2650 && r.estacoes === 1925 && r.rox === 500 && r.total === 5075, 'hxcResumo somas');
ok(
  r && r.linhas.length === 8 && r.linhas[0].km === 312 && r.linhas[0].est === 278 && r.linhas[7].est === 190,
  'hxcResumo linhas',
);
ok(hxcResumo(partes, null).total === 4575, 'hxcResumo sem transições');
ok(hxcResumo(partes.slice(0, 15), 0) === null, 'hxcResumo exige 16 partes');
ok(hxcResumo(new Array(16).fill(0), 0) === null, 'hxcResumo sem tempos');
ok(hxcResumo(null, 0) === null && hxcResumo('x', 0) === null, 'hxcResumo sem lista');
ok(hxcResumo(partes.map(String), '500').total === 5075, 'hxcResumo aceita texto');

ok(hxcAuto(null, 'Cardiovascular', false) === false, 'treino comum abre como treino');
ok(hxcAuto(null, 'Simulado HYROX', false) === true, 'nome com Hyrox abre como Hyrox');
ok(hxcAuto(null, 'Corrida', true) === true, 'simulado abre como Hyrox');
ok(hxcAuto('treino', 'Hyrox', true) === false, 'a escolha do aluno vence (treino)');
ok(hxcAuto('hyrox', 'Força', false) === true, 'a escolha do aluno vence (hyrox)');

ok(JSON.stringify(hxcEstLimpa([7, 0, 0, 3, 9, -1, 'a', 2.5])) === '[0,3,7]', 'hxcEstLimpa');
ok(hxcEstLimpa(null).length === 0, 'hxcEstLimpa vazio');

if (erros.length) {
  console.error('Card de Hyrox: ' + erros.length + ' erro(s):\n- ' + erros.join('\n- '));
  process.exit(1);
}
console.log('Card de Hyrox: contas conferidas.');
