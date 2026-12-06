// Teste automático da Avaliação do movimento: roda antes de cada publicação (scripts/versao.sh) e bloqueia se algo sair errado.
// Confere as contas com bonecos montados à mão (ângulo do joelho, abertura, queda do quadril, canela e as faixas).
const fs = require('fs');
const path = require('path');
const ps = fs.readFileSync(path.join(__dirname, '../../app/js/31p-passada.js'), 'utf8');
const mv = fs.readFileSync(path.join(__dirname, '../../app/js/31v-movimento.js'), 'utf8');
const corta = (s, a, b) => {
  const i = s.indexOf(a),
    j = s.indexOf(b);
  if (i < 0 || j < 0) throw new Error('Bloco não encontrado: ' + a);
  return s.slice(i, j);
};
const api = new Function(
  corta(ps, '/* passada:puro:inicio', '/* passada:puro:fim */') +
    corta(mv, '/* movimento:puro:inicio', '/* movimento:puro:fim */') +
    ';return {mvFppa, mvKasr, mvFundos, mvNivel, mvAnalisar, mvMedirQuadro, mvCoxaVisivel, PS_P, mvTendencia, MV_REPS, mvResumoCorpo};',
)();
const { mvFppa, mvKasr, mvFundos, mvNivel, mvAnalisar, mvMedirQuadro, mvCoxaVisivel, PS_P, mvTendencia, MV_REPS, mvResumoCorpo } = api;
const erros = [];
const ok = (c, m) => c || erros.push(m);
const perto = (a, b, t = 1) => a != null && Math.abs(a - b) <= t;
// joelho esquerdo da pessoa aparece à direita da imagem (filmagem de frente); o meio do corpo fica em x = 300
// quadril (350,300), tornozelo (350,600): joelho em (330,450) vai para o meio do corpo = para dentro
const q = [350, 300],
  t = [350, 600];
const v1 = mvFppa(q, [330, 450], t, 300);
ok(v1 > 0 && perto(v1, 15.2, 0.5), 'joelho para dentro dá ângulo positivo de ~15°: ' + v1);
const v2 = mvFppa(q, [370, 450], t, 300);
ok(v2 < 0, 'joelho para fora dá ângulo negativo: ' + v2);
ok(perto(mvFppa(q, [350, 450], t, 300), 0, 0.01), 'perna reta dá zero');
ok(perto(mvKasr([280, 450], [320, 450], [250, 600], [350, 600]), 0.4, 0.001), 'abertura dos joelhos 0,4');
// fundos de 3 agachamentos (y do quadril sobe e desce)
const ys = [];
for (let i = 0; i < 90; i++)
  ys.push(300 + 100 * Math.max(0, Math.sin((i / 30) * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5));
ok(mvFundos(ys, 30).length === 3, '3 repetições achadas: ' + mvFundos(ys, 30).length);
ok(
  mvNivel('unipodal', 'valgo', 6) === 'ok' &&
    mvNivel('unipodal', 'valgo', 12) === 'atencao' &&
    mvNivel('unipodal', 'valgo', 18) === 'fora',
  'faixas do joelho',
);
ok(mvNivel('unipodal', 'valgo', -10) === 'ok', 'joelho para fora não conta como joelho para dentro');
ok(
  mvNivel('salto', 'valgoE', 14) === 'atencao' &&
    mvNivel('agach_frente', 'valgoE', 14) === 'atencao' &&
    mvNivel('salto', 'valgoE', 11) === 'ok',
  'faixas do salto',
);
ok(
  mvNivel('tornozelo', 'canela', 42) === 'ok' &&
    mvNivel('tornozelo', 'canela', 36) === 'atencao' &&
    mvNivel('tornozelo', 'canela', 30) === 'fora',
  'faixas do tornozelo',
);
ok(
  mvNivel('unipodal', 'pelve', -9) === 'ok' && mvNivel('unipodal', 'pelve', 9) === 'fora',
  'quadril que sobe não conta como queda',
);
ok(mvNivel('salto', 'kasr', 0.9) === 'ok' && mvNivel('salto', 'kasr', 0.5) === 'fora', 'faixas da abertura');
// boneco do teste do joelho na parede: canela a 40° da vertical
const boneco = (ang) => {
  const p = Array.from({ length: 33 }, () => [0, 0, 0]);
  const T = [400, 700],
    r = (ang * Math.PI) / 180;
  const J = [T[0] + 200 * Math.sin(r), T[1] - 200 * Math.cos(r)];
  p[PS_P.tornE] = [...T, 1];
  p[PS_P.joelhoE] = [...J, 1];
  p[PS_P.quadrilE] = [J[0] - 60, J[1] - 200, 1];
  p[PS_P.calcE] = [T[0] - 20, T[1] + 10, 1];
  p[PS_P.pontaE] = [T[0] + 60, T[1] + 10, 1];
  return { p };
};
const fr = [];
for (let i = 0; i < 40; i++) fr.push(boneco(i < 10 ? 20 : i < 30 ? 20 + (i - 10) : 40));
const an = mvAnalisar('tornozelo', fr, 30, 'E');
ok(perto(an.m.canela, 40, 1), 'canela a 40°: ' + an.m.canela);
// coxa apontada para a câmera (fundo do agachamento visto de frente): não mede o joelho
ok(!mvCoxaVisivel([350, 560], [345, 590], [350, 700]), 'coxa encurtada não conta como visível');
ok(mvCoxaVisivel([350, 300], [345, 450], [350, 600]), 'coxa inteira conta como visível');
const vazio = () => Array.from({ length: 33 }, () => [0, 0, 0]);
// agachamento de frente: desce até a coxa sumir; os joelhos só podem ser medidos onde a coxa aparece
const agach = (prof) => {
  const p = vazio();
  const yq = 300 + prof * 170; // quadril desce até a altura do joelho: a coxa some na imagem
  const yj = 470;
  p[PS_P.quadrilE] = [380, yq, 1];
  p[PS_P.quadrilD] = [320, yq, 1];
  p[PS_P.joelhoE] = [392, yj, 1];
  p[PS_P.joelhoD] = [308, yj, 1];
  p[PS_P.tornE] = [380, 600, 1];
  p[PS_P.tornD] = [320, 600, 1];
  p[PS_P.ombroE] = [385, yq - 200, 1];
  p[PS_P.ombroD] = [315, yq - 200, 1];
  return { p };
};
const frA = [];
for (let i = 0; i < 120; i++) frA.push(agach(Math.max(0, Math.sin((i / 40) * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5)));
const anA = mvAnalisar('agach_frente', frA, 30, null);
ok(
  [anA.m.valgoE, anA.m.valgoD].every((v) => v == null || Math.abs(v) <= 45),
  'agachamento fundo não dá joelho com mais de 45°: ' + anA.m.valgoE + ' / ' + anA.m.valgoD,
);
ok(anA.m.valgoE != null && anA.m.valgoE < 0, 'joelhos abertos medidos acima do fundo: ' + anA.m.valgoE);
ok(/coxa fica de frente/.test(anA.aviso || ''), 'aviso de que mediu acima do fundo');
// step down (chave "unipodal"): perna de apoio parada em cima do step de 15 cm; a outra desce até o chão.
// O app troca os nomes: a perna de apoio de verdade vem como "D" e a que desce como "E"
const step = (prof) => {
  const p = vazio();
  const yq = 300 + prof * 60;
  p[PS_P.quadrilE] = [380, yq, 1];
  p[PS_P.quadrilD] = [320, yq, 1];
  p[PS_P.joelhoD] = [315 + prof * 8, 450, 1];
  p[PS_P.tornD] = [320, 600, 1]; // em cima do step, parado
  p[PS_P.joelhoE] = [392, 450 + prof * 40, 1];
  p[PS_P.tornE] = [400, 600 + prof * 90, 1]; // desce até o chão a cada repetição
  p[PS_P.ombroE] = [385, yq - 200, 1];
  p[PS_P.ombroD] = [315, yq - 200, 1];
  return { p };
};
const onda = (i, per) => Math.max(0, Math.sin((i / per) * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5);
const frU = [];
for (let i = 0; i < 200; i++) frU.push(step(onda(i, 40)));
const anU = mvAnalisar('unipodal', frU, 30, 'E');
ok(anU.ladoMedido === 'D', 'step down: perna de apoio é a do pé parado no step: ' + anU.ladoMedido);
ok(anU.m.valgo != null && Math.abs(anU.m.valgo) < 20, 'joelho da perna de apoio, não o da que desce: ' + anU.m.valgo);
ok(anU.reps === 5 && !anU.aviso, 'step down com 5 repetições, sem aviso: ' + anU.reps + ' ' + anU.aviso);
ok(anU.m.serie && anU.m.serie.valgo && anU.m.serie.valgo.length === 5, 'guarda o joelho de cada uma das 5 repetições');
// menos de 5 repetições: avisa que o protocolo pede 5
const frU3 = [];
for (let i = 0; i < 120; i++) frU3.push(step(onda(i, 40)));
const anU3 = mvAnalisar('unipodal', frU3, 30, 'E');
ok(anU3.reps === 3 && /no mínimo 5/.test(anU3.aviso || ''), 'aviso com 3 repetições: ' + anU3.aviso);
ok(MV_REPS === 5, 'protocolo de 5 repetições');
// salto: 5 saltos, cada um com 2 aterrissagens (queda do caixote e volta do salto) = 5 repetições, não 10
const frS = [];
for (let s = 0; s < 5; s++) {
  for (let i = 0; i < 30; i++) frS.push(agach(0.05)); // em cima do caixote
  for (let i = 0; i < 30; i++) frS.push(agach(i < 15 ? onda(i, 30) * 0.5 : onda(i - 15, 30) * 0.4)); // 2 aterrissagens em 1 s
  for (let i = 0; i < 45; i++) frS.push(agach(0.05)); // volta para o caixote
}
const anS = mvAnalisar('salto', frS, 30, null);
ok(anS.reps === 5, 'salto: 5 saltos contados como 5: ' + anS.reps);
// tendência das repetições
ok(mvTendencia('valgo', [5, 6, 8, 11, 12]).k === 'piora', 'joelho entrando mais no fim = piora');
ok(mvTendencia('valgo', [12, 11, 8, 6, 5]).k === 'melhora', 'joelho entrando menos no fim = melhora');
ok(mvTendencia('valgo', [6, 7, 6, 7, 6]).k === 'constante', 'joelho estável = constante');
ok(mvTendencia('valgo', [4, 14, 5, 13, 6]).k === 'varia', 'joelho indo e voltando = varia');
ok(mvTendencia('canela', [40, 39, 37, 35, 34]).k === 'piora', 'canela (maior é melhor) caindo = piora');
ok(mvTendencia('valgo', [5, 6]) === null, 'com menos de 3 repetições não lê tendência');
// tornozelo: perna de trás ajoelhada vem com o nome da da frente
const torn = () => {
  const p = boneco(35).p;
  // perna "D" ajoelhada: canela deitada no chão
  p[PS_P.joelhoD] = [250, 700, 1];
  p[PS_P.tornD] = [100, 690, 1];
  p[PS_P.quadrilD] = [260, 520, 1];
  return { p };
};
const frT = Array.from({ length: 30 }, torn);
const anT = mvAnalisar('tornozelo', frT, 30, 'D');
ok(
  anT.ladoMedido === 'E' && perto(anT.m.canela, 35, 1),
  'mede a perna da frente: ' + anT.ladoMedido + ' ' + anT.m.canela,
);
// medida de um quadro conferido à mão
const mq = mvMedirQuadro('tornozelo', boneco(30), 'E', { canela: 99 });
ok(perto(mq.canela, 30, 0.5), 'quadro conferido refaz a canela: ' + mq.canela);
const mq2 = mvMedirQuadro('agach_frente', agach(0.3), null, {});
ok(mq2.valgoE != null && mq2.kasr != null && mq2.desvio != null, 'quadro conferido refaz joelhos, abertura e desvio');
// resultado final: junta os testes, separa qualidades e limitações, acha diferença entre as pernas e o que falta
const res = mvResumoCorpo([
  { teste: 'tornozelo', lado: 'E', metricas: { canela: 41 } },
  { teste: 'tornozelo', lado: 'D', metricas: { canela: 31 } },
  { teste: 'tornozelo', lado: 'D', metricas: { canela: 45 } }, // mais antigo: não conta
  { teste: 'unipodal', lado: 'E', metricas: { valgo: 4, pelve: 2, troncoLat: 3, serie: { valgo: [3, 4, 6, 9, 11] } } },
  { teste: 'agach_frente', lado: null, metricas: { valgoE: 3, valgoD: 17, kasr: 0.9, desvio: 4 } },
]);
ok(res.feitos === 4 && res.faltam.length === 4, 'feitos 4 de 8: ' + res.feitos + ' / faltam ' + res.faltam.length);
ok(res.qualidades.some((q) => q.k === 'canela' && q.lado === 'E'), 'tornozelo esquerdo é qualidade');
ok(res.limitacoes.some((q) => q.k === 'canela' && q.lado === 'D' && q.v === 31), 'tornozelo direito (o mais recente, 31°) é limitação');
ok(res.limitacoes.some((q) => q.k === 'valgoD' && /no agachamento/.test(q.txt)), 'joelho direito para dentro no agachamento');
ok(res.diferencas.some((d) => d.k === 'canela' && d.dif === 10 && d.pior === 'D'), 'diferença de 10° no tornozelo, pior na direita');
ok(res.cansaco.some((c) => c.k === 'valgo'), 'joelho do step down piora com o cansaço');
ok(mvResumoCorpo([]).feitos === 0, 'sem testes, sem resultado');
if (erros.length) {
  console.error('Avaliação do movimento: ' + erros.length + ' conta(s) errada(s):\n - ' + erros.join('\n - '));
  process.exit(1);
}
console.log('Avaliação do movimento: contas conferidas.');
