// Ritmo ajustado à subida (estatísticas da corrida): custo de Minetti e o ritmo equivalente no plano
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/31zw-estatisticas.js'), 'utf8');
const m = src.match(/\/\* gap:puro:inicio \*\/([\s\S]*?)\/\* gap:puro:fim \*\//);
if (!m) throw new Error('bloco gap:puro não encontrado');
const { estCustoRampa, estGAP } = new Function(m[1] + '; return { estCustoRampa, estGAP };')();
const erros = [];
const ok = (c, msg) => c || erros.push(msg);
const perto = (a, b, t) => Math.abs(a - b) <= t;

ok(perto(estCustoRampa(0), 3.6, 1e-9), 'custo no plano é 3,6 J/kg/m');
ok(perto(estCustoRampa(0.1), 5.97, 0.02), 'custo com 10% de subida');
ok(estCustoRampa(-0.1) < 3.6 && estCustoRampa(-0.1) > 1.5, 'descida leve custa menos');
ok(perto(estCustoRampa(0.9), estCustoRampa(0.45), 1e-9), 'rampa limitada a 45%');

// corrida de 5 km a 3,5 m/s, um ponto por segundo
const serie = (altDe) => {
  const S = { t: [], d: [], vel: [], alt: [] };
  for (let i = 0; i <= 1428; i++) {
    S.t.push(i);
    S.d.push(i * 3.5);
    S.vel.push(3.5);
    S.alt.push(altDe(i * 3.5));
  }
  return S;
};
const plano = estGAP(serie(() => 10));
ok(plano && perto(plano.pace, 285.7, 0.5), 'pace do relógio no plano');
ok(plano && perto(plano.paceA, plano.pace, 0.5), 'no plano o ajustado é igual');
ok(plano && plano.sub === 0, 'sem subida no plano');
const sobe = estGAP(serie((d) => 10 + d * 0.05));
ok(sobe && sobe.paceA < sobe.pace - 30, 'subida constante de 5% deixa o ajustado bem mais rápido');
ok(sobe && perto(sobe.sub, 250, 5), 'subida total de 5% em 5 km');
const ida = estGAP(serie((d) => 10 + (d < 2500 ? d : 5000 - d) * 0.03));
ok(ida && ida.paceA < ida.pace, 'ida e volta: a subida custa mais do que a descida devolve');
ok(estGAP({ t: [0, 1], d: [0, 3], vel: [3, 3], alt: [1, 1] }) === null, 'série curta não calcula');

if (erros.length) {
  console.error('Ritmo ajustado à subida: ' + erros.join('; '));
  process.exit(1);
}
console.log('Ritmo ajustado à subida: contas conferidas.');
