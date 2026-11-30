// Plano de prova km por km: leitura do ritmo digitado e divisão da distância em quilômetros com ritmo próprio
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/17-treino-estruturado.js'), 'utf8');
const m = src.match(/\/\* kmporkm:puro:inicio[^*]*\*\/([\s\S]*?)\/\* kmporkm:puro:fim \*\//);
if (!m) throw new Error('bloco kmporkm:puro não encontrado');
// o resto do app que o bloco usa, na forma mínima
const base = `
const passo = (k, v, med, z) => ({ k, v, med, z });
const PD = { leve: 390, maratona: 345, limiar: 315, intervalado: 290, tiros: 270 };
const paceZona = (z) => PD[z] || 390;
const faixaZona = (z) => [paceZona(z) * 0.96, paceZona(z) * 1.04];
const fmtPace = (s) => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0') + '/km';
`;
const { lerPace, passosKmPorKm, faixaPasso, zonaDoRitmo } = new Function(
  base + m[1] + '; return { lerPace, passosKmPorKm, faixaPasso, zonaDoRitmo };',
)();
const erros = [];
const ok = (c, msg) => c || erros.push(msg);

ok(lerPace('5:40') === 340, 'lê 5:40');
ok(lerPace("5'05") === 305, "lê 5'05");
ok(lerPace('4.50') === 290, 'lê 4.50');
ok(lerPace('abc') === 0 && lerPace('1:00') === 0 && lerPace('20:00') === 0, 'recusa ritmo inválido ou fora da faixa');

const meia = passosKmPorKm(21.1, 340, 320);
ok(meia.length === 22, 'meia: 21 km e a sobra');
ok(meia.slice(0, 21).every((s) => s.med === 'km' && s.v === 1), 'meia: cada passo é 1 km');
ok(meia[21].med === 'm' && meia[21].v === 100, 'meia: sobra de 100 m');
ok(meia[0].pc === 340 && meia[21].pc === 320, 'meia: começa e termina nos ritmos pedidos');
ok(meia.every((s, i) => i === 0 || s.pc <= meia[i - 1].pc), 'progressivo: nunca fica mais lento');
const tot = meia.reduce((a, s) => a + (s.med === 'km' ? s.v : s.v / 1000), 0);
ok(Math.abs(tot - 21.1) < 1e-9, 'meia: soma 21,1 km');

const mar = passosKmPorKm(42.2, 330, 330);
ok(mar.length === 43 && mar[42].v === 200 && mar.every((s) => s.pc === 330), 'maratona em ritmo igual');
const dez = passosKmPorKm(10, 300, 300);
ok(dez.length === 10 && dez.every((s) => s.med === 'km'), '10 km sem sobra');

ok(String(faixaPasso({ pc: 300 })) === '297,303', 'ritmo próprio: faixa de 3 s para cada lado');
ok(faixaPasso({ z: 'leve' })[0] < 390, 'sem ritmo próprio: segue a zona');
ok(zonaDoRitmo(345) === 'maratona' && zonaDoRitmo(392) === 'leve', 'zona mais próxima do ritmo');

if (erros.length) {
  console.error('Plano km por km: ' + erros.join('; '));
  process.exit(1);
}
console.log('Plano km por km: ok');
