// Teste automático dos modelos novos do card da corrida: posição do sol (nascer e pôr do sol dentro da corrida),
// quilômetro em que o atleta estava, total do ano, pódio pessoal e voltas de pista. Roda antes de cada publicação.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/31zz33-cards-novos.js'), 'utf8');
const i = src.indexOf('/* cardsnovos:puro:inicio'),
  f = src.indexOf('/* cardsnovos:puro:fim');
if (i < 0 || f < 0) throw new Error('Bloco puro não encontrado em 31zz33-cards-novos.js');
const C = new Function(
  src.slice(i, f) + ';return {cnSol,cnAng,cnAltSol,cnSolEvento,cnKmNoTempo,cnAno,cnPodio,cnVoltas,cnKmDosPontos};',
)();
const ok = (c, m) => {
  if (!c) {
    console.error('Cards novos: FALHOU ' + m);
    process.exit(1);
  }
};
const U = (...a) => Date.UTC(...a);
// sol a pino: no equinócio fica em cima do equador; no solstício de dezembro, em 23,4° Sul
ok(Math.abs(C.cnSol(U(2026, 2, 20, 14, 46)).lat) < 0.3, 'equinócio no equador');
ok(Math.abs(C.cnSol(U(2026, 11, 21, 20, 50)).lat + 23.44) < 0.1, 'solstício em 23,4° S');
// ao meio-dia de Greenwich o sol está perto do meridiano 0 (a diferença é a equação do tempo, até 4°)
ok(Math.abs(C.cnSol(U(2026, 5, 15, 12, 0)).lon) < 4.5, 'meio-dia em Greenwich');
// São Luís (2,53° S, 44,30° O), 26/12/2026: o sol nasce perto das 05:50 e se põe perto das 18:06 (hora local, UTC-3)
const SL = [-2.53, -44.3];
const n = C.cnSolEvento(SL[0], SL[1], U(2026, 11, 26, 8, 12), U(2026, 11, 26, 8, 58, 31));
ok(n && n.tipo === 'nascer', 'nascer do sol dentro da corrida');
ok(n.t > U(2026, 11, 26, 8, 47) && n.t < U(2026, 11, 26, 8, 52), 'hora do nascer do sol em São Luís');
const p = C.cnSolEvento(SL[0], SL[1], U(2026, 11, 26, 20, 30), U(2026, 11, 26, 21, 30));
ok(p && p.tipo === 'por', 'pôr do sol dentro da corrida');
ok(p.t > U(2026, 11, 26, 21, 3) && p.t < U(2026, 11, 26, 21, 9), 'hora do pôr do sol em São Luís');
ok(C.cnSolEvento(SL[0], SL[1], U(2026, 11, 26, 13, 0), U(2026, 11, 26, 14, 0)) === null, 'meio do dia: sem evento');
ok(C.cnSolEvento(SL[0], SL[1], U(2026, 11, 26, 2, 0), U(2026, 11, 26, 3, 0)) === null, 'madrugada: sem evento');
// São Paulo (23,55° S, 46,63° O), 21/06/2026: nascer do sol perto das 06:48 (UTC-3)
const sp = C.cnSolEvento(-23.55, -46.63, U(2026, 5, 21, 9, 0), U(2026, 5, 21, 10, 30));
ok(sp && sp.tipo === 'nascer' && sp.t > U(2026, 5, 21, 9, 44) && sp.t < U(2026, 5, 21, 9, 52), 'nascer em São Paulo');
ok(C.cnAltSol(SL[0], SL[1], U(2026, 11, 26, 15, 0)) > 60, 'sol alto ao meio-dia');
ok(C.cnAltSol(SL[0], SL[1], U(2026, 11, 26, 3, 0)) < -30, 'sol abaixo do horizonte de madrugada');
// quilômetro em que o atleta estava
const c = {
  distancia_m: 8020,
  duracao_s: 2791,
  parciais: [362, 358, 352, 349, 347, 344, 331, 341, 7].map((seg, k) => ({ km: k + 1, seg })),
};
ok(C.cnKmNoTempo(c, 0) === 1, 'começo: km 1');
ok(C.cnKmNoTempo(c, 362) === 1 && C.cnKmNoTempo(c, 363) === 2, 'virada do km 1');
ok(C.cnKmNoTempo(c, 2260) === 7, 'sol no km 7');
ok(C.cnKmNoTempo(c, 2790) === 9, 'fim: último pedaço');
ok(C.cnKmNoTempo({ distancia_m: 8020, duracao_s: 2791 }, 2260) === 7, 'sem parciais: pelo ritmo médio');
ok(C.cnKmNoTempo({ distancia_m: 0, duracao_s: 10 }, 5) === null, 'sem distância');
// ano: soma só o ano da corrida, até a data dela, sem contar duas vezes
const anoDe = (d) => new Date(d).getUTCFullYear(),
  mesDe = (d) => new Date(d).getUTCMonth();
const hist = [
  { id: 1, data: '2026-01-10T09:00:00Z', distancia_m: 5000 },
  { id: 2, data: '2026-12-20T09:00:00Z', distancia_m: 10000 },
  { id: 3, data: '2026-12-26T08:12:00Z', distancia_m: 8020 },
  { id: 4, data: '2026-12-27T09:00:00Z', distancia_m: 7000 },
  { id: 5, data: '2025-12-30T09:00:00Z', distancia_m: 9000 },
];
const A = C.cnAno(hist, hist[2], anoDe, mesDe);
ok(A.n === 3 && Math.abs(A.total - 23.02) < 0.001, 'total e ordem da corrida no ano');
ok(Math.abs(A.meses[0] - 5) < 0.001 && Math.abs(A.meses[11] - 18.02) < 0.001 && A.mes === 11, 'km por mês');
ok(C.cnAno([], hist[0], anoDe, mesDe).n === 1, 'primeira corrida do ano');
// pódio pessoal
const ant = [
  { t: 2758, data: '2026-11-14' },
  { t: 2830, data: '2026-10-03' },
  { t: 2900, data: '2026-09-01' },
];
const P = C.cnPodio(ant, 2791, '2026-12-26');
ok(P && P.pos === 2 && P.lista.length === 3 && P.lista[1].hoje && P.lista[0].t === 2758, '2º melhor tempo');
ok(C.cnPodio(ant, 2700, 'x').pos === 1, 'melhor tempo');
ok(C.cnPodio(ant, 2950, 'x') === null, 'fora do pódio');
ok(C.cnPodio(ant.slice(0, 1), 2700, 'x') === null, 'poucas corridas na distância');
ok(C.cnPodio(ant, 2758, 'x').pos === 2, 'empate: a mais antiga fica na frente');
// voltas de pista
ok(C.cnVoltas(8020) === 20 && C.cnVoltas(399) === 0 && C.cnVoltas(400) === 1 && C.cnVoltas(42195) === 105, 'voltas');
// quilômetro de cada ponto do percurso
const rota = Array.from({ length: 101 }, (_, k) => [-2.5, -44.3 + k * 0.001]);
const ix = C.cnKmDosPontos(rota, 4);
ok(ix[0] === 0 && ix[100] === 3 && ix[30] === 1 && ix[60] === 2, 'percurso dividido por quilômetro');
console.log('Cards novos: tudo certo');
