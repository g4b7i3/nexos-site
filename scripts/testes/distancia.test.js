// Teste automático: quando o aluno corrige a distância do GPS, os tiros, as voltas e as parciais acompanham na proporção.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/14-corrida.js'), 'utf8');
const m = src.match(/\/\* distancia:puro:inicio[^]*?\*\/([^]*?)\/\* distancia:puro:fim \*\//);
if (!m) throw new Error('Bloco da distância não encontrado no app (marcadores distancia:puro).');
const ctx = {};
vm.runInNewContext(
  m[1] + '\n;Object.assign(this, { escalarAnalise, parciaisDaSerie, tempoOficial, ehProvaC, melhorTrecho });',
  ctx,
);
const { escalarAnalise, parciaisDaSerie, tempoOficial, ehProvaC, melhorTrecho } = ctx;
let falhas = 0;
const ok = (c, msg) => {
  if (!c) {
    falhas++;
    console.error('FALHOU: ' + msg);
  }
};
// tiros de 2 min e trotes, GPS marcou 2.000 m e o certo era 2.500 m
const a = {
  v: 1,
  serie: { t: [0, 120, 240, 360, 480], d: [0, 600, 800, 1400, 2000], vel: [5, 5, 1.7, 5, 5] },
  voltas: [
    { d: 600, seg: 120 },
    { d: 200, seg: 120 },
    { d: 600, seg: 120 },
    { d: 600, seg: 120 },
  ],
  extras: { dispositivo: 'Celular (GPS)' },
};
const r = escalarAnalise(a, 2500 / 2000);
ok(r.voltas.length === 4 && r.voltas[0].d === 750 && r.voltas[1].d === 250, 'os tiros acompanham a distância certa');
ok(
  r.voltas.every((v, i) => v.seg === a.voltas[i].seg),
  'o tempo de cada tiro não muda',
);
ok(r.serie.d[4] === 2500 && r.serie.vel[0] === 6.25 && r.serie.t[4] === 480, 'a série acompanha, o tempo fica');
ok(
  r.extras.dispositivo === 'Celular (GPS)' && r.extras.distancia_corrigida === 1.25,
  'guarda que a distância foi corrigida',
);
ok(a.voltas[0].d === 600, 'não mexe no original');
const p = parciaisDaSerie(r.serie);
ok(p.length === 2 && p[0].km === 1 && p.reduce((x, y) => x + y.seg, 0) <= 480, 'parciais por km a partir da série');
ok(parciaisDaSerie(null) === null && parciaisDaSerie({ t: [0], d: [0] }) === null, 'sem série, sem parciais');
// tempo na distância oficial da prova (caso real: meia de BH, GPS 21,29 km, passagem nos 21,1 km com 1h56min30s)
const meia = {
  titulo: 'Belo Horizonte - Prova 21km',
  distancia_m: 21289,
  duracao_s: 7048,
  analise: {
    serie: { d: [20953, 21012, 21072, 21131, 21192, 21249, 21289], t: [6947, 6965, 6983, 7000, 7018, 7036, 7047] },
  },
};
const of = tempoOficial(meia, ehProvaC(meia));
ok(
  of && of.m === 21097.5 && of.nome === '21,1 km' && of.t === 6990,
  'meia: passagem nos 21,1 km pela série (1h56min30s)',
);
ok(Math.round(of.pace) === 331, 'meia: ritmo na distância oficial 5:31/km');
ok(tempoOficial(meia, false) === null, 'treino comum não ganha tempo oficial');
ok(
  ehProvaC({ titulo: 'Rodagem leve' }, { tipo: 'prova' }) && !ehProvaC({ titulo: 'Rodagem leve' }, { tipo: 'rodagem' }),
  'prova pela planilha',
);
ok(tempoOficial({ ...meia, distancia_m: 21090 }, true) === null, 'GPS abaixo da distância oficial: sem tempo oficial');
ok(tempoOficial({ ...meia, distancia_m: 23500 }, true) === null, 'mais de 5% acima: não é a mesma prova');
const dezk = {
  titulo: 'Prova 10k',
  distancia_m: 10120,
  analise: { serie: { d: [9900, 10050, 10120], t: [3000, 3045, 3066] } },
};
ok(tempoOficial(dezk, true).t === 3030 && tempoOficial(dezk, true).nome === '10 km', '10 km: interpolação certa');
// prova de 5 km na planilha cujo percurso mediu 5,9 km: vale a passagem nos 5 km
const cincoLongo = {
  titulo: 'São Luís - Prova',
  distancia_m: 5908,
  analise: { serie: { d: [4800, 4980, 5020, 5908], t: [930, 964, 972, 1146] } },
};
ok(tempoOficial(cincoLongo, true) === null, 'sem a distância da planilha, 18% a mais não vira tempo oficial');
const p5 = tempoOficial(cincoLongo, true, 5);
ok(p5 && p5.t === 968 && p5.nome === '5 km', 'com a prova de 5 km na planilha: passagem nos 5 km');
ok(tempoOficial({ ...cincoLongo, distancia_m: 7000 }, true, 5) === null, 'mais de 35% acima da prova: outra coisa');
const p8 = tempoOficial(
  { ...cincoLongo, distancia_m: 8300, analise: { serie: { d: [7900, 8100, 8300], t: [2000, 2050, 2100] } } },
  true,
  8,
);
ok(p8 && p8.nome === '8 km' && p8.t === 2025, 'distância fora da lista oficial usa o nome da planilha');

// prova de 5 km com GPS longo e final forte: passagem nos 5 km x melhor trecho de 5 km (caso real, 20/12/2026)
{
  const d = [],
    t = [];
  const voltas = [199, 200, 193, 186, 182];
  let tt = 0;
  for (let k = 0; k < 5; k++)
    for (let x = 0; x < 50; x++) {
      d.push(k * 1000 + x * 20 + 20);
      tt += voltas[k] / 50;
      t.push(tt);
    }
  for (let x = 1; x <= 6; x++) {
    d.push(5000 + x * 25);
    tt += 25 / 6;
    t.push(tt);
  }
  const s = { d, t };
  const p5 = tempoOficial({ analise: { serie: s }, distancia_m: 5150, titulo: 'Prova 5 km' }, true, 5);
  ok(p5 && p5.passagem === 960, 'passagem nos 5 km = soma das voltas (16:00): ' + (p5 && p5.passagem));
  ok(
    p5 && p5.t < 960 && p5.melhor && p5.t === p5.melhor.t,
    'tempo da prova = melhor 5 km dentro dela, como no relógio: ' + (p5 && p5.t),
  );
  const mt = melhorTrecho(s, 5000);
  ok(
    mt && mt.t < 960 && mt.t >= 950 && mt.desde > 100,
    'melhor trecho de 5 km sai antes de 16:00 e começa depois da largada: ' + JSON.stringify(mt),
  );
}
if (falhas) process.exit(1);
console.log('Distância corrigida: tiros e parciais conferidos.');
