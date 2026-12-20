// Teste automático da Câmera do treino: roda antes de cada publicação (scripts/versao.sh) e bloqueia se algo sair errado.
// Confere os ângulos, o padrão de cada exercício e a contagem/nota das repetições com bonecos montados à mão.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/31zz15-camera-treino.js'), 'utf8');
const i = src.indexOf('/* camera:puro:inicio'),
  j = src.indexOf('/* camera:puro:fim */');
if (i < 0 || j < 0) throw new Error('Bloco camera:puro não encontrado');
const { cmvAng, cmvMedir, cmvPadrao, cmvAnalisador, CMV_PADROES, cmvEnquadre } = new Function(
  src.slice(i, j) + ';return {cmvAng, cmvMedir, cmvPadrao, cmvAnalisador, CMV_PADROES, cmvEnquadre};',
)();
const erros = [];
const ok = (c, m) => c || erros.push(m);
const perto = (a, b, t = 1) => a != null && Math.abs(a - b) <= t;
const rad = (g) => (g * Math.PI) / 180;

// ângulo simples
ok(perto(cmvAng([0, 0], [0, 100], [100, 100]), 90), 'ângulo reto');
ok(perto(cmvAng([0, 0], [0, 100], [0, 200]), 180), 'ângulo raso');

/* boneco de lado, olhando para a direita: joelho (ângulo interno), tronco inclinado para a frente, cotovelo */
function ladoBoneco({ joelho = 178, tronco = 5, cotovelo = 170, braco = 10, calc = 0 }) {
  const L = 150,
    T = 200;
  const dobra = 180 - joelho;
  const s = rad(dobra * 0.4),
    t = rad(dobra * 0.6);
  const torn = [300, 600];
  const jo = [torn[0] + L * Math.sin(s), torn[1] - L * Math.cos(s)];
  const qu = [jo[0] - L * Math.sin(t), jo[1] - L * Math.cos(t)];
  const om = [qu[0] + T * Math.sin(rad(tronco)), qu[1] - T * Math.cos(rad(tronco))];
  const co = [om[0] + 110 * Math.sin(rad(braco)), om[1] + 110 * Math.cos(rad(braco))];
  const a2 = rad(braco + (180 - cotovelo));
  const pu = [co[0] + 100 * Math.sin(a2), co[1] + 100 * Math.cos(a2)];
  const ca = [torn[0] - 25, torn[1] + 10 - calc],
    pe = [torn[0] + 45, torn[1] + 12];
  const or = [om[0] + 10, om[1] - 45],
    na = [om[0] + 35, om[1] - 50];
  const lm = Array.from({ length: 33 }, () => [0, 0, 0.9]);
  const pos = (iE, iD, p) => {
    lm[iE] = [p[0], p[1], 0.95];
    lm[iD] = [p[0] + 3, p[1], 0.6];
  };
  lm[0] = [na[0], na[1], 0.95];
  pos(7, 8, or);
  pos(11, 12, om);
  pos(13, 14, co);
  pos(15, 16, pu);
  pos(23, 24, qu);
  pos(25, 26, jo);
  pos(27, 28, torn);
  pos(29, 30, ca);
  pos(31, 32, pe);
  return lm;
}
/* boneco de frente: quadril cai de 0 a 1 (descida), joelhos podem fechar para dentro */
function frenteBoneco({ desce = 0, dentro = 0 }) {
  const lm = Array.from({ length: 33 }, () => [0, 0, 0.9]);
  const qy = 300 + desce * 120;
  const set = (i, x, y) => (lm[i] = [x, y, 0.95]);
  set(0, 300, 60);
  set(7, 330, 70);
  set(8, 270, 70);
  set(11, 360, qy - 200);
  set(12, 240, qy - 200);
  set(13, 380, qy - 100);
  set(14, 220, qy - 100);
  set(15, 385, qy - 10);
  set(16, 215, qy - 10);
  set(23, 340, qy);
  set(24, 260, qy);
  const jx = 50 - dentro * 30;
  set(25, 300 + jx, 450);
  set(26, 300 - jx, 450);
  set(27, 350, 600);
  set(28, 250, 600);
  set(29, 345, 610);
  set(30, 255, 610);
  set(31, 360, 615);
  set(32, 240, 615);
  return lm;
}

// medidas de um quadro
const fL = cmvMedir(ladoBoneco({ joelho: 90, tronco: 30 }), 0);
ok(fL.vista === 'lado', 'boneco de lado reconhecido como lado: ' + fL.vista);
ok(perto(fL.joelho, 90, 1.5), 'joelho 90 medido: ' + fL.joelho);
ok(perto(fL.tronco, 30, 1.5), 'tronco 30 medido: ' + fL.tronco);
const fF = cmvMedir(frenteBoneco({}), 0);
ok(fF.vista === 'frente', 'boneco de frente reconhecido: ' + fF.vista);
ok(fF.valgo > 0.95, 'joelhos alinhados de frente: ' + fF.valgo);
ok(cmvMedir(frenteBoneco({ dentro: 1 }), 0).valgo < 0.9, 'joelhos para dentro de frente');

// padrões dos exercícios
const P = (nome, grupo, categoria) => cmvPadrao({ nome, grupo, categoria }).id;
const casos = [
  ['Agachamento livre com barra', 'Pernas', 'Força', 'agachamento'],
  ['Agachamento goblet', 'Pernas', 'Força', 'agachamento'],
  ['Agachamento búlgaro', 'Glúteos', '', 'unilateral'],
  ['Avanço com halteres', 'Pernas', 'Força', 'unilateral'],
  ['Stiff com barra', 'Posterior', 'Força', 'dobradica'],
  ['Levantamento terra sumô', 'Posterior', 'Força', 'dobradica'],
  ['Swing com kettlebell unilateral', 'Posterior', 'Força', 'dobradica'],
  ['Elevação pélvica com barra', 'Glúteos', 'Força', 'ponte'],
  ['Supino reto com barra', 'Peito', 'Força', 'empurrar'],
  ['Flexão de braços', 'Peito', 'Força', 'empurrar'],
  ['Desenvolvimento com halteres', 'Ombros', 'Força', 'desenvolvimento'],
  ['Remada curvada com barra', 'Costas', 'Força', 'remada'],
  ['Puxada frontal', 'Costas', 'Força', 'puxada'],
  ['Rosca direta com barra', 'Bíceps', 'Força', 'cotovelo'],
  ['Tríceps francês', 'Tríceps', 'Força', 'cotovelo'],
  ['Elevação lateral com halteres', 'Ombros', 'Força', 'elevacao'],
  ['Crucifixo reto com halteres', 'Peito', 'Força', 'abrir'],
  ['Cadeira extensora', 'Pernas', 'Máquina', 'joelhoMaq'],
  ['Leg press', 'Pernas', 'Máquina', 'joelhoMaq'],
  ['Prancha frontal', 'Core', 'Força', 'prancha'],
  ['Agachamento isométrico na parede (cadeirinha)', 'Pernas', 'Força', 'cadeirinha'],
  ['Salto vertical', 'Pliometria', 'Pliometria', 'salto'],
  ['Panturrilha em pé', 'Panturrilha', 'Força', 'panturrilha'],
  ['Power clean', 'Posterior', 'Levantamento olímpico', 'olimpico'],
  ['Alongamento de reto femoral - banco', 'Pernas', '', 'segurar'],
  ['Abdominal supra', 'Core', 'Força', 'abdominal'],
  ['Exercício novo qualquer', 'Funcional', 'Funcional', 'geral'],
  ['Salto com afundo alternado', 'Pliometria', 'Pliometria', 'unilateral'],
  ['Salto tesoura', 'Pliometria', 'Pliometria', 'unilateral'],
  ['Rosca alternada com halteres', 'Bíceps', 'Força', 'cotovelo'],
];
casos.forEach(([n, g, c, esp]) => ok(P(n, g, c) === esp, `padrão de "${n}": ${P(n, g, c)} (esperado ${esp})`));
// todo padrão tem regras ou é de segurar
Object.entries(CMV_PADROES).forEach(([k, pd]) =>
  ok(pd.segurar || pd.regras.length || k === 'geral', 'padrão sem regras: ' + k),
);

/* repetições: anima o boneco a 30 quadros por segundo */
function rodar(id, sub, quadroDe, seg, fps = 30) {
  const a = cmvAnalisador(id, sub);
  const reps = [];
  for (let k = 0; k <= seg * fps; k++) {
    const t = k / fps;
    const r = a.quadro(cmvMedir(quadroDe(t), t));
    if (r.evento === 'rep') reps.push(r.rep);
  }
  return { a, reps };
}
// 1 s parado, depois 3 agachamentos de 2,4 s (desce 1,2 s, sobe 1,2 s), parado 0,6 s entre eles
const ciclo = (t, ini = 1, per = 3, dur = 2.4) => {
  if (t < ini) return 0;
  const u = (t - ini) % per;
  return u > dur ? 0 : Math.sin((Math.PI * u) / dur);
};
const bom = rodar(
  'agachamento',
  null,
  (t) => ladoBoneco({ joelho: 178 - ciclo(t) * 98, tronco: 5 + ciclo(t) * 30 }),
  10.2,
);
ok(bom.reps.length === 3, 'agachamento de lado: 3 repetições contadas: ' + bom.reps.length);
ok(
  bom.reps.every((r) => r.nota >= 85),
  'agachamento bom com nota alta: ' + bom.reps.map((r) => r.nota),
);
const raso = rodar(
  'agachamento',
  null,
  (t) => ladoBoneco({ joelho: 178 - ciclo(t) * 55, tronco: 5 + ciclo(t) * 20 }),
  10.2,
);
ok(raso.reps.length === 3, 'agachamento raso: 3 repetições: ' + raso.reps.length);
ok(
  raso.reps.every((r) => r.checks.some((x) => x.k === 'prof' && !x.ok)),
  'agachamento raso: aviso de profundidade',
);
const inclinado = rodar(
  'agachamento',
  null,
  (t) => ladoBoneco({ joelho: 178 - ciclo(t) * 98, tronco: 5 + ciclo(t) * 60 }),
  10.2,
);
ok(
  inclinado.reps.every((r) => r.checks.some((x) => x.k === 'tronco' && !x.ok)),
  'agachamento com tronco caído: aviso',
);
// de frente, com os joelhos fechando no fundo
const valgo = rodar('agachamento', null, (t) => frenteBoneco({ desce: ciclo(t), dentro: ciclo(t) }), 10.2);
ok(valgo.reps.length === 3, 'agachamento de frente: 3 repetições: ' + valgo.reps.length);
ok(
  valgo.reps.every((r) => r.aviso && /Joelhos para fora/.test(r.aviso)),
  'agachamento de frente: aviso de joelho para dentro: ' + valgo.reps.map((r) => r.aviso),
);
const semValgo = rodar('agachamento', null, (t) => frenteBoneco({ desce: ciclo(t), dentro: 0 }), 10.2);
ok(
  semValgo.reps.every((r) => !r.checks.some((x) => x.k === 'valgo' && !x.ok)),
  'agachamento de frente alinhado: sem aviso de joelho',
);
// parado não conta nada
const parado = rodar('agachamento', null, () => ladoBoneco({}), 6);
ok(parado.reps.length === 0, 'parado: nenhuma repetição');
// rosca (sentido descoberto sozinho): 3 repetições, e balançar o tronco gera aviso
const rosca = rodar('cotovelo', null, (t) => ladoBoneco({ cotovelo: 170 - ciclo(t) * 120 }), 10.2);
ok(rosca.reps.length === 3, 'rosca: 3 repetições: ' + rosca.reps.length);
ok(
  rosca.reps.every((r) => r.nota >= 85),
  'rosca limpa com nota alta: ' + rosca.reps.map((r) => r.nota),
);
const roscaEmbalo = rodar(
  'cotovelo',
  null,
  (t) => ladoBoneco({ cotovelo: 170 - ciclo(t) * 120, tronco: 5 - ciclo(t) * 18 }),
  10.2,
);
ok(
  roscaEmbalo.reps.every((r) => r.checks.some((x) => x.k === 'balanco' && !x.ok)),
  'rosca com embalo: aviso',
);
// modo geral acha sozinho a articulação que mexe
const geral = rodar('geral', null, (t) => ladoBoneco({ cotovelo: 170 - ciclo(t) * 100 }), 10.2);
ok(geral.reps.length >= 2, 'modo geral conta as repetições: ' + geral.reps.length);
ok(/cotovelo/.test(geral.a.st.sinal || ''), 'modo geral escolheu o cotovelo: ' + geral.a.st.sinal);
// prancha: quadril caído gera aviso e não conta como tempo bom
const pranchaBoneco = (cai) => {
  const lm = Array.from({ length: 33 }, () => [0, 0, 0.9]);
  const set = (iE, iD, x, y) => ((lm[iE] = [x, y, 0.95]), (lm[iD] = [x + 2, y - 2, 0.6]));
  lm[0] = [560, 330, 0.95];
  set(7, 8, 540, 335);
  set(11, 12, 500, 350);
  set(13, 14, 500, 420);
  set(15, 16, 540, 420);
  set(23, 24, 320, 350 + cai);
  set(25, 26, 220, 365);
  set(27, 28, 120, 380);
  set(29, 30, 105, 385);
  set(31, 32, 115, 400);
  return lm;
};
const pr = rodar('prancha', null, () => pranchaBoneco(0), 3);
ok(pr.a.resumo().bom >= 2.5, 'prancha alinhada conta o tempo: ' + pr.a.resumo().bom);
const prCai = rodar('prancha', null, () => pranchaBoneco(45), 3);
ok(
  prCai.a.resumo().bom < 0.5 && /Quadril caiu/.test(prCai.a.st.aviso || ''),
  'prancha com quadril caído avisa: ' + prCai.a.st.aviso,
);

// avanço alternado: cada descida conta uma, com a perna da frente (5 de cada = 10)
function avancoBoneco({ desce = 0, frente = 'E' }) {
  const lm = frenteBoneco({ desce });
  const qy = 300 + desce * 120;
  const jE = frente === 'E' ? qy + 40 + (1 - desce) * 110 : 450 + desce * 110;
  const jD = frente === 'D' ? qy + 40 + (1 - desce) * 110 : 450 + desce * 110;
  lm[25] = [350, jE, 0.95];
  lm[26] = [250, jD, 0.95];
  return lm;
}
const alt = cmvAnalisador('unilateral', 'alternado');
let k2 = 0;
for (let n = 0; n < 4; n++) {
  const fr = n % 2 ? 'D' : 'E';
  for (let q = 0; q <= 60; q++) {
    const t = k2++ / 30;
    alt.quadro(cmvMedir(avancoBoneco({ desce: Math.sin((Math.PI * q) / 60), frente: fr }), t));
  }
}
const rsAlt = alt.resumo();
ok(rsAlt.reps === 4, 'avanço alternado: 4 repetições: ' + rsAlt.reps);
ok(
  rsAlt.porLado && rsAlt.porLado.E === 2 && rsAlt.porLado.D === 2,
  'avanço alternado: 2 de cada lado: ' + JSON.stringify(rsAlt.porLado),
);
const pa = cmvPadrao({ nome: 'Rosca alternada com halteres', grupo: 'Bíceps' });
ok(pa.sub === 'alternado', 'rosca alternada marcada como alternado');

/* ---------- exercícios complexos: rotação de tronco, fases e velocidade ---------- */
const casosRot = [
  ['Afundo com rotação de tronco', 'Pernas', 'Força', 'unilateral', 'rotacao'],
  ['Lenhador no cabo', 'Core', 'Força', 'rotacao', null],
  ['Russian twist', 'Core', 'Força', 'rotacao', null],
  ['Pallof press', 'Core', 'Força', 'segurar', 'antiRot'],
  ['Rotação externa de ombro com elástico', 'Ombros', 'Força', 'geral', null],
];
casosRot.forEach(([n, g, c, esp, sub]) => {
  const r = cmvPadrao({ nome: n, grupo: g, categoria: c });
  ok(r.id === esp && (sub == null || r.sub === sub), `padrão de "${n}": ${r.id}/${r.sub} (esperado ${esp}/${sub})`);
});
/* boneco de frente que gira os ombros (giro graus) e, se quiser, o quadril junto; com profundidade (z) */
function giroBoneco({ giro = 0, giroQ = 0, lado = 0 }) {
  const lm = frenteBoneco({}).map((p) => [p[0], p[1], p[2], 0]);
  const gira = (iE, iD, cx, meia, g) => {
    const a = rad(g);
    lm[iE][0] = cx + meia * Math.cos(a);
    lm[iD][0] = cx - meia * Math.cos(a);
    lm[iE][3] = -meia * Math.sin(a);
    lm[iD][3] = meia * Math.sin(a);
  };
  gira(11, 12, 300 + lado, 60, giro + giroQ);
  gira(23, 24, 300, 40, giroQ);
  return lm;
}
const fG = cmvMedir(giroBoneco({ giro: 35 }), 0);
ok(perto(Math.abs(fG.giroTronco), 35, 2), 'giro do tronco de 35° medido: ' + fG.giroTronco);
ok(perto(fG.giroQuadril, 0, 1), 'quadril parado no giro: ' + fG.giroQuadril);
// lenhador: gira para um lado e para o outro (4 repetições), quadril firme
const lados = (t) => {
  if (t < 1) return 0;
  const u = (t - 1) % 2.4;
  const sinal = Math.floor((t - 1) / 2.4) % 2 ? -1 : 1;
  return u > 2 ? 0 : sinal * Math.sin((Math.PI * u) / 2);
};
const rotBom = rodar('rotacao', null, (t) => giroBoneco({ giro: lados(t) * 40 }), 10.8);
ok(rotBom.reps.length === 4, 'rotação: 4 repetições contadas: ' + rotBom.reps.length);
ok(
  rotBom.reps.every((r) => r.nota >= 85),
  'rotação com quadril firme: nota alta: ' + rotBom.reps.map((r) => r.nota + ' ' + (r.aviso || '')),
);
ok(
  new Set(rotBom.reps.map((r) => r.lado)).size === 2,
  'rotação: conta os dois lados: ' + rotBom.reps.map((r) => r.lado),
);
const rotQuadril = rodar('rotacao', null, (t) => giroBoneco({ giro: lados(t) * 30, giroQ: lados(t) * 30 }), 10.8);
ok(
  rotQuadril.reps.length >= 3 && rotQuadril.reps.every((r) => r.checks.some((x) => x.k === 'pelve' && !x.ok)),
  'rotação girando a bacia: aviso de quadril: ' + rotQuadril.reps.map((r) => r.aviso),
);
// fases e velocidade: agachamento de 1,2 s de descida e 1,2 s de subida, pessoa de 1,75 m
{
  const a = cmvAnalisador('agachamento', null, { altura: 1.75 });
  const reps = [];
  for (let k = 0; k <= 10.2 * 30; k++) {
    const t = k / 30;
    const r = a.quadro(cmvMedir(ladoBoneco({ joelho: 178 - ciclo(t) * 98, tronco: 5 + ciclo(t) * 30 }), t));
    if (r.evento === 'rep') reps.push(r.rep);
  }
  const n = reps[0] && reps[0].num;
  ok(
    n && perto(n.t1, 1.2, 0.35) && perto(n.t2, 1.2, 0.35),
    'agachamento: descida e subida perto de 1,2 s: ' + JSON.stringify(n),
  );
  ok(
    n && n.vMed > 0.1 && n.vMed < 1.5 && n.vPico >= n.vMed,
    'agachamento: velocidade da subida em m/s: ' + JSON.stringify(n),
  );
  ok(
    reps.length === 3 && reps[2].num.perda != null && Math.abs(reps[2].num.perda) <= 10,
    'reps iguais: sem queda de velocidade',
  );
  const sem = cmvAnalisador('agachamento', null, {});
  let rr = null;
  for (let k = 0; k <= 4.2 * 30; k++) {
    const t = k / 30;
    const r = sem.quadro(cmvMedir(ladoBoneco({ joelho: 178 - ciclo(t) * 98 }), t));
    if (r.evento === 'rep') rr = r.rep;
  }
  ok(rr && rr.num && rr.num.vMed == null && rr.num.t2 > 0, 'sem altura: mostra os tempos, sem velocidade');
}

/* posição na tela: corpo inteiro, tamanho, meio e ângulo certo */
{
  const lmF = frenteBoneco({}),
    fF2 = cmvMedir(lmF, 0);
  const A = (x0, x1, y0, y1) => ({ x0, x1, y0, y1 });
  ok(cmvEnquadre(lmF, A(0, 600, 0, 700), CMV_PADROES.unilateral, fF2) === null, 'posição boa de frente no avanço');
  ok(
    /de lado/.test(cmvEnquadre(lmF, A(0, 600, 0, 700), CMV_PADROES.agachamento, fF2) || ''),
    'agachamento pede de lado',
  );
  ok(
    /mais perto/.test(cmvEnquadre(lmF, A(0, 600, 0, 2200), CMV_PADROES.unilateral, fF2) || ''),
    'corpo pequeno: chegar perto',
  );
  ok(/meio/.test(cmvEnquadre(lmF, A(0, 1500, 0, 700), CMV_PADROES.unilateral, fF2) || ''), 'fora do meio');
  ok(
    /corpo inteiro/.test(cmvEnquadre(lmF, A(0, 600, 100, 700), CMV_PADROES.unilateral, fF2) || ''),
    'cabeça cortada: afastar',
  );
  // sentado: não libera exercício feito em pé, mas libera exercício de braço
  const lmL = ladoBoneco({ joelho: 178 }),
    fL = cmvMedir(lmL, 0);
  const AL = A(0, 600, 0, 700);
  ok(
    cmvEnquadre(lmL, AL, CMV_PADROES.agachamento, fL, { emPe: true, inicio: true }) === null,
    'em pé: agachamento liberado',
  );
  const lmS = ladoBoneco({ joelho: 95 }),
    fS = cmvMedir(lmS, 0);
  ok(
    /de pé/.test(cmvEnquadre(lmS, AL, CMV_PADROES.agachamento, fS, { emPe: true, inicio: true }) || ''),
    'sentado: agachamento pede para ficar de pé',
  );
  ok(
    !/de pé/.test(cmvEnquadre(lmS, AL, CMV_PADROES.cotovelo, fS, { emPe: false, inicio: true }) || ''),
    'sentado: rosca não pede para ficar de pé',
  );
  // no meio da série (terra parado embaixo) o joelho dobrado não trava a contagem
  ok(
    !/de pé/.test(cmvEnquadre(lmS, AL, CMV_PADROES.dobradica, fS, { emPe: true, inicio: false }) || ''),
    'no meio da série não pede para ficar de pé',
  );
  // deitado (flexão, prancha): o tamanho conta pela largura, não pela altura
  const lmD = ladoBoneco({}).map((p) => [p[1], 900 - p[0], p[2]]),
    fD = cmvMedir(lmD, 0);
  ok(fD.deitado, 'boneco deitado reconhecido');
  ok(cmvEnquadre(lmD, A(0, 700, 0, 1200), CMV_PADROES.prancha, fD, {}) === null, 'prancha deitada: posição boa');
  // exercícios que aceitam os dois ângulos não travam
  ok(cmvEnquadre(lmL, AL, CMV_PADROES.unilateral, fL, {}) === null, 'avanço de lado: liberado');
  ok(
    /de frente/.test(cmvEnquadre(lmL, AL, CMV_PADROES.unilateral, fL, { sub: 'rotacao' }) || ''),
    'avanço com giro: pede de frente',
  );
  ok(
    !/de lado/.test(cmvEnquadre(lmF, A(0, 600, 0, 700), CMV_PADROES.desenvolvimento, fF2, {}) || ''),
    'desenvolvimento de frente: liberado',
  );
}

/* roteamento: nomes que caíam no padrão errado */
{
  const casos = [
    ['Leg curl em pé', 'joelhoMaq'],
    ['Flexão nórdica', 'joelhoMaq'],
    ['Bench press', 'empurrar'],
    ['Supino reto drop set', 'empurrar'],
    ['Elevação lateral drop-set', 'elevacao'],
    ['Dead hang', 'segurar'],
    ['Drop jump', 'salto'],
    ['Remada curvada', 'remada'],
    ['Clean com afundo (split clean)', 'olimpico'],
    ['Clean pull', 'dobradica'],
    ['Agachamento frontal com pegada clean', 'agachamento'],
    ['JM press', 'cotovelo'],
    ['Elevação posterior com halteres e testa apoiada no banco', 'elevacao'],
    ['Flexão de braço inclinada com salto de profundidade', 'empurrar'],
    ['Remada na barra fixa com peso do corpo', 'remada'],
    ['Desenvolvimento unilateral em posição de afundo', 'desenvolvimento'],
  ];
  ok(P('Círculos com os braços', 'Alongamento', 'Alongamento') !== 'segurar', 'círculos contam repetição');
  ok(P('Posição da criança', 'Alongamento', 'Alongamento') === 'segurar', 'posição da criança segura');
  ok(P('Elevação lateral de perna em pé') !== 'elevacao', 'elevação de perna não é de ombro');
  ok(cmvPadrao({ nome: 'Elevação frontal com barra acima da cabeça' }).alta, 'elevação acima da cabeça');
  casos.forEach(([n, id]) => ok(P(n) === id, `${n} -> ${id} (veio ${P(n)})`));
  ok(P('Curl up') !== 'cotovelo', 'curl up não é rosca');
  ok(P('Medicine ball throw') !== 'remada', 'throw não é remada');
  ok(cmvPadrao({ nome: 'Agachamento livre' }).emPe, 'agachamento é em pé');
  ok(!cmvPadrao({ nome: 'Russian twist' }).emPe, 'russian twist é sentado');
  ok(!cmvPadrao({ nome: 'Panturrilha em pé' }).emPe, 'panturrilha não trava pelas pernas');
  ok(cmvPadrao({ nome: 'Rosca unilateral' }).sub === 'unilateral', 'rosca unilateral');
}

/* quem sai da tela e volta mais perto não ganha repetição falsa */
{
  const an = cmvAnalisador('agachamento', null, {});
  let n = 0;
  for (let k = 0; k < 60; k++) an.quadro(cmvMedir(ladoBoneco({}), k / 30));
  an.reinicia();
  const perto = ladoBoneco({}).map((p) => [p[0] * 1.35, p[1] * 1.35 - 160, p[2]]);
  for (let k = 0; k < 90; k++) if (an.quadro(cmvMedir(perto, 2 + k / 30)).evento === 'rep') n++;
  ok(n === 0, 'depois de reiniciar, parado não conta repetição');
  const an2 = cmvAnalisador('agachamento', null, {});
  for (let k = 0; k <= 4.2 * 30; k++) an2.quadro(cmvMedir(ladoBoneco({ joelho: 178 - ciclo(k / 30) * 98 }), k / 30));
  an2.reinicia();
  let r2 = 0;
  for (let k = 0; k <= 7.5 * 30; k++)
    if (an2.quadro(cmvMedir(ladoBoneco({ joelho: 178 - ciclo(k / 30) * 98 }), 5 + k / 30)).evento === 'rep') r2++;
  ok(r2 >= 2, 'depois de reiniciar, continua contando as repetições de verdade (' + r2 + ')');
}
if (erros.length) {
  console.error('Câmera do treino: ' + erros.length + ' erro(s)\n - ' + erros.join('\n - '));
  process.exit(1);
}
console.log('camera.test.js: ok');
