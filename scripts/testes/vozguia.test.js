// Teste automático da voz da corrida guiada: tudo que o app fala no treino precisa existir em trechos gravados.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const raiz = path.join(__dirname, '../..');
const src = fs.readFileSync(path.join(raiz, 'app/js/31zz18-voz-guia.js'), 'utf8');
const m = src.match(/\/\* vozguia:puro:inicio[^]*?\*\/([^]*?)\/\* vozguia:puro:fim \*\//);
const arq = src.match(/VOZ_GUIA_ARQ = '([^']+)'/);
if (!m || !arq) throw new Error('Bloco da voz guiada não encontrado no app (marcadores vozguia:puro).');
const ctx = { TextDecoder };
vm.runInNewContext(
  m[1] + '\n;Object.assign(this, { vozPace, vozMin, vozAlvo, vozDecimal, vozTrechos, vozGuiaLer });',
  ctx,
);
const { vozPace, vozMin, vozAlvo, vozDecimal, vozTrechos } = ctx;
const b = fs.readFileSync(path.join(raiz, 'app', arq[1]));
const n = b.readUInt32LE(0);
const idx = JSON.parse(b.subarray(4, 4 + n).toString());
let falhas = 0;
const ok = (c, msg) => {
  if (!c) {
    falhas++;
    console.error('FALHOU: ' + msg);
  }
};
const tem = (k) => Object.hasOwn(idx, k);
const fala = (t) => ok((vozTrechos(t, tem) || []).length, `sem trecho gravado para: ${t}`);
const ks = (t) => (vozTrechos(t, tem) || []).map((x) => x.k).join('|');
ok(
  Object.values(idx).every(([p, t]) => t > 300 && 4 + n + p + t <= b.length),
  'índice aponta para dentro do arquivo',
);
ok(vozPace(330) === '5 e 30' && vozPace(300) === '5' && vozPace(302) === '5 e 02' && vozPace(359.6) === '6', 'pace');
ok(vozMin(1.5) === '1 minuto e meio' && vozMin(0.5) === '30 segundos' && vozMin(2) === '2 minutos', 'minutos');
ok(ks('Tiro 3 de 6. 2 minutos.') === 'tiro 3|de 6|2 minutos', 'tiro: ' + ks('Tiro 3 de 6. 2 minutos.'));
ok(ks('330 metros.') === '300 e|30|metros', '330 m: ' + ks('330 metros.'));
ok(ks('Pace de 5 e 02 a 6.') === 'pace de 5|e 02|a 6', 'pace: ' + ks('Pace de 5 e 02 a 6.'));
ok(ks('1 vírgula 05 quilômetro.') === '1|vírgula|0|5|quilômetro', '1,05 km: ' + ks('1 vírgula 05 quilômetro.'));
for (let s = 120; s <= 1200; s++) fala(`Pace aproximado ${vozPace(s)}. No ritmo.`);
for (let v = 0.25; v <= 90; v += 0.25) fala(vozAlvo({ t: v * 60, v }) + '.');
for (let d = 20; d <= 42200; d += 10) fala(vozAlvo({ d }) + '.');
for (let x = 10; x <= 250; x++) fala(`Velocidade de ${vozDecimal((x / 10).toFixed(1))} a 9 vírgula 0.`);
const gps = fs.readFileSync(path.join(raiz, 'app/js/20-corrida-gps.js'), 'utf8');
const est = fs.readFileSync(path.join(raiz, 'app/js/17-treino-estruturado.js'), 'utf8');
// nomes das partes e das zonas, do próprio código
const blocoP = est.match(/const PASSOS = \{([^]*?)\};/)[1];
[...blocoP.matchAll(/: '([^']+)'/g)].forEach((x) => {
  for (let i = 1; i <= 30; i++) fala(`${x[1]} ${i} de 30.`);
});
for (let i = 1; i <= 42; i++) ['Tiro', 'Km', 'Volta'].forEach((x) => fala(`${x} ${i}.`));
const blocoZ = est.match(/const ZONAS_INFO = \{([^]*?)\n\};/)[1];
[...blocoZ.matchAll(/ d: '([^']+)'/g)].forEach((x) => fala(x[1].replace(/\s*\(.*\)/, '') + ', pace de 5 a 6.'));
// frases fixas, do próprio código da corrida
const fixas = [...gps.matchAll(/(?:falar\(|dizer\(\[[^\]]*\], |\? |: )'([A-ZÁÉÍÓÚ][^']+\.)'/g)]
  .map((x) => x[1])
  .filter((x) => !/\. O treino/.test(x) && /^(Voz|Corrida i|Paus|Retom|Contin|Agora|Acima|Abaixo|Rápido)/.test(x));
ok(fixas.length >= 10, 'frases fixas encontradas: ' + fixas.length);
fixas
  .concat('Treino completo. Muito bem! Toque em terminar para salvar.', 'Toque em terminar para salvar.')
  .forEach((x) => fala(x));
fala('Volta 3. 2 minutos e 5 segundos. Pace 5 e 10.');
fala('12 quilômetros. Pace 5 e 10.');
if (falhas) {
  console.error(`${falhas} falha(s) na voz guiada.`);
  process.exit(1);
}
console.log('Voz da corrida guiada: ok');
