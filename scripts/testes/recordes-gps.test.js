// Teste automático dos recordes: km com salto de GPS nunca vira recorde.
// Caso real (2/1/2027): o relógio de um aluno devolveu 340 m de uma vez no fim da corrida e o app mostrou
// "1 km em 3:07" quando o km mais rápido dele tinha sido 3:57.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/09-tour-recordes-hidratacao.js'), 'utf8');
const i = src.indexOf('const DIST_REC = ['),
  f = src.indexOf('/* ---------- card de conquista para os stories');
if (i < 0 || f < 0) throw new Error('melhoresDaCorrida não encontrada');
const melhores = new Function(src.slice(i, f) + ';return melhoresDaCorrida;')();
const ok = (c, m) => {
  if (!c) {
    console.error('Recordes e salto de GPS: FALHOU ' + m);
    process.exit(1);
  }
};
const km = (seg, extra) => seg.map((s, k) => ({ km: k + 1, seg: s, ...(extra && extra[k]) }));
// a corrida como o relógio mandou: último km com salto (3:11), marcado
let r = melhores({
  tipo: 'corrida',
  distancia_m: 5030,
  duracao_s: 1236,
  parciais: km([304, 249, 247, 243, 191], { 4: { gps: true } }),
});
ok(r[1] === 243, 'o km com salto não pode ser o melhor 1 km (saiu ' + r[1] + ')');
ok(r[5] === Math.round((1236 * 5000) / 5030), 'os 5 km saem do total da corrida, que está certo (saiu ' + r[5] + ')');
// a mesma corrida sem a marca mostraria o erro: é a marca que protege
r = melhores({ tipo: 'corrida', distancia_m: 5030, duracao_s: 1236, parciais: km([304, 249, 247, 243, 191]) });
ok(r[1] === 191, 'sem a marca o teste precisa enxergar o km errado');
// a corrida depois de corrigida no banco
r = melhores({ tipo: 'corrida', distancia_m: 5030, duracao_s: 1236, parciais: km([251, 247, 247, 245, 239]) });
ok(r[1] === 239 && r[5] === 1229, 'corrida corrigida: 1 km em 3:59 e 5 km pela soma dos km');
// salto no meio: nenhuma soma de km passa por ele
r = melhores({
  tipo: 'corrida',
  distancia_m: 12000,
  duracao_s: 3600,
  parciais: km([300, 300, 300, 300, 300, 120, 300, 300, 300, 300, 300, 300], { 5: { gps: true } }),
});
ok(r[1] === 300 && r[5] === 1500 && r[10] === undefined, 'salto no meio não entra em 1, 5 nem 10 km');
// corrida normal continua igual
r = melhores({
  tipo: 'corrida',
  distancia_m: 10050,
  duracao_s: 3000,
  parciais: km([310, 305, 300, 295, 290, 300, 305, 300, 295, 300]),
});
ok(r[1] === 290 && r[5] === 1490 && r[10] === 3000, 'corrida sem salto não muda');
ok(
  Object.keys(
    melhores({ tipo: 'esteira', distancia_m: 5000, duracao_s: 1500, parciais: km([300, 300, 300, 300, 300]) }),
  ).length === 0,
  'esteira não gera recorde',
);
console.log('Recordes e salto de GPS: conferido.');
