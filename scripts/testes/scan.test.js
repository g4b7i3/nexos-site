// Teste automático do Scan corporal: roda antes de cada publicação (scripts/versao.sh) e bloqueia se algo sair errado.
// Confere as contas com bonecos montados à mão: ombro e quadril desnivelados, celular torto (que precisa ser descontado),
// joelho para dentro, cabeça à frente nas fotos de lado e a nota.
const fs = require('fs');
const path = require('path');
const ps = fs.readFileSync(path.join(__dirname, '../../app/js/31p-passada.js'), 'utf8');
const sc = fs.readFileSync(path.join(__dirname, '../../app/js/31zs-scan-corporal.js'), 'utf8');
const corta = (s, a, b) => {
  const i = s.indexOf(a),
    j = s.indexOf(b);
  if (i < 0 || j < 0) throw new Error('Bloco não encontrado: ' + a);
  return s.slice(i, j);
};
const api = new Function(
  corta(ps, '/* passada:puro:inicio', '/* passada:puro:fim */') +
    corta(sc, '/* scan:puro:inicio', '/* scan:puro:fim */') +
    ';return {scAnalisar, scNotas, scNivel, scAchados, scInclina, PS_P};',
)();
const { scAnalisar, scNotas, scNivel, scAchados, scInclina, PS_P } = api;
const erros = [];
const ok = (c, m) => c || erros.push(m);
const perto = (a, b, t = 0.3) => a != null && Math.abs(a - b) <= t;
const P = PS_P;
const gira = (p, g, c = [300, 400]) => {
  const r = (g * Math.PI) / 180;
  const x = p[0] - c[0],
    y = p[1] - c[1];
  return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r), 1];
};
const tg = (g) => Math.tan((g * Math.PI) / 180);
// boneco de frente: lado esquerdo da pessoa à direita da imagem. ombroEsqAlto: graus que o ombro esquerdo está mais alto.
// costas: o lado esquerdo da pessoa fica à esquerda da imagem. cam: celular girado (graus, mesmo sentido nas duas fotos)
function frontal(vista, { ombro = 0, pelve = 0, cam = 0, valgoE = 0 } = {}) {
  const p = Array.from({ length: 33 }, () => [0, 0, 0]);
  const s = vista === 'frente' ? 1 : -1; // x do lado esquerdo da pessoa
  const pos = (lado, x, yMeio, incl) => [300 + s * lado * x, yMeio - lado * s * x * tg(incl) * s, 1];
  // lado: +1 esquerdo da pessoa, -1 direito; mais alto = y menor
  const ponto = (lado, x, y, alto) => [300 + s * lado * x, y - lado * x * tg(alto), 1];
  p[P.ombroE] = ponto(1, 80, 200, ombro);
  p[P.ombroD] = ponto(-1, 80, 200, ombro);
  p[P.quadrilE] = ponto(1, 50, 400, pelve);
  p[P.quadrilD] = ponto(-1, 50, 400, pelve);
  // joelho esquerdo para dentro: puxado para o meio do corpo
  p[P.joelhoE] = [300 + s * (50 - 150 * tg(valgoE / 2) * 2), 550, 1];
  p[P.joelhoD] = [300 - s * 50, 550, 1];
  p[P.tornE] = [300 + s * 50, 700, 1];
  p[P.tornD] = [300 - s * 50, 700, 1];
  p[7] = ponto(1, 20, 120, 0);
  p[8] = ponto(-1, 20, 120, 0);
  p[P.nariz] = [300, 125, 1];
  void pos;
  return { p: p.map((q) => (q[2] ? gira(q, cam) : q)) };
}
// boneco de lado: dir = +1 olhando para a direita da imagem. cabeca: graus da orelha à frente do ombro
function lateral(dir, { cabeca = 0, cam = 0 } = {}) {
  const p = Array.from({ length: 33 }, () => [0, 0, 0]);
  const X = (dx) => 300 + dir * dx;
  p[P.tornE] = p[P.tornD] = [X(0), 700, 1];
  p[P.joelhoE] = p[P.joelhoD] = [X(0), 550, 1];
  p[P.quadrilE] = p[P.quadrilD] = [X(0), 400, 1];
  p[P.ombroE] = p[P.ombroD] = [X(0), 200, 1];
  p[7] = p[8] = [X(80 * tg(cabeca)), 120, 1];
  p[P.nariz] = [X(80 * tg(cabeca) + 25), 125, 1];
  return { p: p.map((q) => (q[2] ? gira(q, cam) : q)) };
}
// 1) corpo reto, celular reto
let an = scAnalisar({ frente: frontal('frente'), costas: frontal('costas'), esq: lateral(-1), dir: lateral(1) });
ok(
  perto(an.m.ombros, 0) && perto(an.m.pelve, 0),
  'corpo reto: ombros e quadril nivelados ' + an.m.ombros + ' ' + an.m.pelve,
);
ok(perto(an.m.cabecaFrente, 0) && perto(an.m.tronco, 0), 'corpo reto de lado: zero ' + an.m.cabecaFrente);
ok(scNotas(an.m).total === 100, 'corpo reto dá nota 100: ' + scNotas(an.m).total);
// 2) ombro esquerdo 3° mais alto, com o celular girado 4°: o app precisa achar 3° e avisar do celular
an = scAnalisar({
  frente: frontal('frente', { ombro: 3, cam: 4 }),
  costas: frontal('costas', { ombro: 3, cam: 4 }),
  esq: lateral(-1),
  dir: lateral(1),
});
ok(perto(an.m.ombros, 3, 0.4), 'ombro esquerdo 3° mais alto, com celular torto: ' + an.m.ombros);
ok(perto(an.m.pelve, 0, 0.4), 'quadril nivelado com celular torto: ' + an.m.pelve);
ok(an.cam != null && Math.abs(Math.abs(an.cam) - 4) < 0.5, 'celular torto 4°: ' + an.cam);
ok(
  an.avisos.some((a) => a.includes('celular estava inclinado')),
  'avisa do celular torto',
);
// 3) ombro direito mais alto dá sinal negativo
an = scAnalisar({ frente: frontal('frente', { ombro: -2.5 }), costas: frontal('costas', { ombro: -2.5 }) });
ok(perto(an.m.ombros, -2.5, 0.4), 'ombro direito mais alto: ' + an.m.ombros);
// 4) cabeça à frente 25°, com o celular girado 5° nas fotos de lado: a média dos dois lados desconta
an = scAnalisar({ esq: lateral(-1, { cabeca: 25, cam: 5 }), dir: lateral(1, { cabeca: 25, cam: 5 }) });
ok(perto(an.m.cabecaFrente, 25, 0.6), 'cabeça 25° à frente com celular torto: ' + an.m.cabecaFrente);
ok(scNivel('cabecaFrente', an.m.cabecaFrente) === 'atencao', 'cabeça 25° fica em atenção');
ok(scAchados(an.m).includes('cabeca'), 'cabeça à frente entra no plano');
// 5) joelho esquerdo para dentro só no esquerdo
an = scAnalisar({ frente: frontal('frente', { valgoE: 12 }), costas: frontal('costas') });
ok(
  an.m.joelhoE > 5 && perto(an.m.joelhoD, 0, 0.5),
  'joelho esquerdo para dentro: ' + an.m.joelhoE + ' / ' + an.m.joelhoD,
);
ok(scAchados(an.m).includes('valgo'), 'joelho para dentro entra no plano');
ok(scNotas(an.m).simetria < 100, 'diferença entre joelhos baixa a simetria');
// 6) faixas
ok(
  scNivel('ombros', 1.5) === 'ok' && scNivel('ombros', 3) === 'atencao' && scNivel('ombros', -5) === 'fora',
  'faixas dos ombros',
);
ok(
  scNivel('quadrilFrente', 3) === 'ok' && scNivel('quadrilFrente', 12) === 'fora',
  'quadril à frente conta a partir de 3°',
);
ok(perto(scInclina([0, 10], [100, 0]), 5.71, 0.05), 'inclinação da linha');
if (erros.length) {
  console.error('Scan corporal: ' + erros.length + ' conta(s) errada(s):\n - ' + erros.join('\n - '));
  process.exit(1);
}
console.log('Scan corporal: contas conferidas.');
