// Teste automático dos modelos novos do card da corrida: posição do sol (nascer e pôr do sol dentro da corrida),
// quilômetro em que o atleta estava, total do ano, pódio pessoal e voltas de pista. Roda antes de cada publicação.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/31zz33-cards-novos.js'), 'utf8');
const i = src.indexOf('/* cardsnovos:puro:inicio'),
  f = src.indexOf('/* cardsnovos:puro:fim');
if (i < 0 || f < 0) throw new Error('Bloco puro não encontrado em 31zz33-cards-novos.js');
const C = new Function(
  src.slice(i, f) +
    ';return {cnSol,cnAng,cnAltSol,cnSolEvento,cnKmNoTempo,cnAno,cnPodio,cnVoltas,cnKmDosPontos,cnMetades,cnAntes,cnMes,cnMarco,cnChuva,cnAndares,cnSemanaPl,cnFaltam};',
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
// segunda metade mais forte
let M = C.cnMetades([362, 358, 352, 349, 347, 344, 331, 341]);
ok(M && M.a === 355 && M.b === 341 && M.dif === 14 && M.desde === 5, 'metades de 8 km');
M = C.cnMetades([360, 350, 999, 340, 330]);
ok(M && M.a === 355 && M.b === 335 && M.desde === 4, 'número ímpar: o km do meio fica fora');
ok(C.cnMetades([340, 340, 350, 350]) === null, 'segunda metade mais lenta: sem card');
ok(C.cnMetades([350, 350, 349, 349]) === null, 'diferença de 1 s não conta');
ok(C.cnMetades([350, 340, 330]) === null, 'menos de 4 km: sem card');
// antes e agora
const hoje = { id: 9, data: '2026-12-26T08:12:00Z', distancia_m: 8020, duracao_s: 2791 };
const velhas = [
  { data: '2026-03-14T09:00:00Z', distancia_m: 8100, duracao_s: 3175 },
  { data: '2026-06-01T09:00:00Z', distancia_m: 7900, duracao_s: 2900 },
  { data: '2026-12-01T09:00:00Z', distancia_m: 8000, duracao_s: 3300 },
  { data: '2026-02-01T09:00:00Z', distancia_m: 5000, duracao_s: 2100 },
];
let An = C.cnAntes(velhas, hoje);
ok(
  An && An.data === '2026-03-14T09:00:00Z' && An.antes === 392 && An.agora === 348 && An.dif === 44 && An.meses === 9,
  'antes e agora',
);
ok(C.cnAntes([velhas[2]], hoje) === null, 'corrida de menos de 60 dias atrás não serve');
ok(C.cnAntes([velhas[3]], hoje) === null, 'distância diferente não serve');
ok(
  C.cnAntes([{ data: '2026-03-14T09:00:00Z', distancia_m: 8000, duracao_s: 2700 }], hoje) === null,
  'antes era mais rápido: sem card',
);
// mês fechado
const PD = (d) => {
  const x = new Date(d);
  return { ano: x.getUTCFullYear(), mes: x.getUTCMonth(), dia: x.getUTCDate() };
};
const dez = [1, 3, 5, 6, 8].map((d, k) => ({
  id: 'd' + k,
  data: `2026-12-${String(d).padStart(2, '0')}T09:00:00Z`,
  distancia_m: 8000 + k * 2000,
  duracao_s: 3000,
}));
const fimMes = { id: 'f', data: '2026-12-30T09:00:00Z', distancia_m: 8020, duracao_s: 2791 };
let Ms = C.cnMes(
  [
    ...dez,
    { id: 'n', data: '2026-11-30T09:00:00Z', distancia_m: 9000, duracao_s: 3000 },
    { id: 'x', data: '2026-12-31T09:00:00Z', distancia_m: 5000, duracao_s: 1500 },
  ],
  fimMes,
  PD,
);
ok(
  Ms && Ms.n === 6 && Math.abs(Ms.km - 68.02) < 0.001 && Ms.longa === 16 && Ms.ult === 31 && Ms.sem0 === 1,
  'mês fechado: só o mês, até a corrida',
);
ok(Ms.dias.join() === '1,3,5,6,8,30' && Ms.seg === 17791, 'mês fechado: dias e tempo');
ok(C.cnMes(dez, { ...fimMes, data: '2026-12-28T09:00:00Z' }, PD) === null, 'antes dos 3 últimos dias: sem card');
ok(C.cnMes(dez, { ...fimMes, data: '2026-12-29T09:00:00Z' }, PD) !== null, 'dia 29 de um mês de 31 já vale');
ok(C.cnMes(dez.slice(0, 2), fimMes, PD) === null, 'menos de 4 corridas no mês: sem card');
ok(
  C.cnMes(dez, { id: 'fev', data: '2027-02-26T09:00:00Z', distancia_m: 5000, duracao_s: 1500 }, PD) === null,
  'fevereiro: mês novo, sem corridas suficientes',
);
// marco de quilômetros
ok(
  C.cnMarco(495, 503.02) === 500 && C.cnMarco(99.9, 100) === 100 && C.cnMarco(240, 251) === 250,
  'marcos de 100, 250 e 500',
);
ok(C.cnMarco(500, 508) === null && C.cnMarco(503, 511) === null, 'já passou do marco: sem card');
ok(
  C.cnMarco(995, 1003) === 1000 && C.cnMarco(1495, 1502) === 1500 && C.cnMarco(1100, 1110) === null,
  'de 1.000 em diante, a cada 500',
);
ok(C.cnMarco(90, 260) === 250, 'cruzou dois marcos: vale o maior');
// chuva
ok(
  C.cnChuva(63) === 'chuva moderada' && C.cnChuva(81) === 'pancadas de chuva' && C.cnChuva(95) === 'chuva com trovoada',
  'códigos de chuva',
);
ok(
  C.cnChuva(0) === null &&
    C.cnChuva(3) === null &&
    C.cnChuva(45) === null &&
    C.cnChuva(51) === null &&
    C.cnChuva(null) === null,
  'sem chuva (e garoa fraca não conta)',
);
// andares
ok(
  C.cnAndares(42) === 14 && C.cnAndares(15) === 5 && C.cnAndares(13) === 0 && C.cnAndares(null) === 0,
  'subida em andares',
);
// semana da planilha
const diaS = (d) => String(d).slice(0, 10);
const plS = [
  { id: 'p1', data: '2026-12-21', titulo: 'Rodagem' },
  { id: 'p2', data: '2026-12-23', titulo: 'Tiros' },
  { id: 'p3', data: '2026-12-25', titulo: 'Rodagem leve' },
  { id: 'p4', data: '2026-12-27', titulo: 'Longão' },
];
const daSem = [
  { id: 'c1', data: '2026-12-21T09:00:00Z', plano_id: 'p1' },
  { id: 'c2', data: '2026-12-23T09:00:00Z', plano_id: null, avulsa: false },
  { id: 'c9', data: '2026-12-27T09:00:00Z', plano_id: null, avulsa: true },
];
let Sp = C.cnSemanaPl(plS, daSem, { id: 'c3', data: '2026-12-25T08:12:00Z', plano_id: 'p3' }, diaS);
ok(Sp && Sp.total === 4 && Sp.feitos === 3 && Sp.hoje.titulo === 'Rodagem leve', 'semana da planilha: 3 de 4');
ok(Sp.itens[1].feito && !Sp.itens[3].feito && Sp.itens[2].hoje, 'corrida no dia conta; avulsa não conta');
ok(
  C.cnSemanaPl(plS, daSem, { id: 'c3', data: '2026-12-25T08:12:00Z', plano_id: null }, diaS) === null,
  'corrida sem treino ligado: sem card',
);
ok(
  C.cnSemanaPl(plS.slice(2, 3), [], { id: 'c3', data: '2026-12-25T08:12:00Z', plano_id: 'p3' }, diaS) === null,
  'um treino só na semana: sem card',
);
// faltam tantos dias
const provas = [
  { data: '2027-01-29', titulo: 'Meia de São Luís', distancia_km: 21.1 },
  { data: '2027-06-20', titulo: 'Maratona', distancia_km: 42.2 },
  { data: '2026-12-20', titulo: 'Já passou', distancia_km: 10 },
];
let Fp = C.cnFaltam(provas, '2026-12-28');
ok(Fp && Fp.dias === 32 && Fp.titulo === 'Meia de São Luís' && Fp.km === 21.1, 'faltam 32 dias');
ok(C.cnFaltam(provas, '2027-01-29').titulo === 'Maratona', 'no dia da prova, olha a próxima');
ok(
  C.cnFaltam([provas[2]], '2026-12-28') === null && C.cnFaltam([], '2026-12-28') === null,
  'sem prova à frente: sem card',
);
ok(C.cnFaltam([{ data: '2027-12-01', titulo: 'Longe' }], '2026-12-28') === null, 'prova a mais de 200 dias: sem card');
console.log('Cards novos: tudo certo');
