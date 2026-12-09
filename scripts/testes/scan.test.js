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
    ';return {scAnalisar, scNotas, scNivel, scAchados, scInclina, scCorpo, scElipse, scNotaGordura, scNotaMusculo, scConfere, scTrecho, scNivelGrav, PS_P, scQuadrilDuvidoso};',
)();
const {
  scAnalisar,
  scNotas,
  scNivel,
  scAchados,
  scInclina,
  scCorpo,
  scElipse,
  scNotaGordura,
  scNotaMusculo,
  scConfere,
  scTrecho,
  scNivelGrav,
  PS_P,
} = api;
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
// 7) composição: silhueta feita à mão (pessoa de 170 cm = 850 px, 5 px por cm)
// de frente, cintura com 30 cm de largura e quadril com 36 cm; de lado, 20 cm e 24 cm de profundidade
const mascara = (larg) => {
  const w = 400,
    h = 900;
  const d = new Uint8Array(w * h);
  for (let y = 25; y < 875; y++) {
    const cm = larg(y);
    const half = (cm * 5) / 2;
    for (let x = Math.round(200 - half); x < Math.round(200 + half); x++) d[y * w + x] = 1;
  }
  return { d, w, h };
};
// ombro em y=225, quadril em y=425 (L=200): cintura procurada entre 315 e 415, quadril entre 405 e 495
const perfil = (cint, quad) => (y) =>
  y < 120
    ? 16
    : y < 225
      ? 40
      : y < 300
        ? cint + 6
        : y < 380
          ? cint
          : y < 440
            ? quad - 2
            : y < 470
              ? quad
              : y < 500
                ? quad - 4
                : 14;
const pose = () => {
  const p = Array.from({ length: 33 }, () => [0, 0, 0]);
  p[P.ombroE] = [240, 225, 1];
  p[P.ombroD] = [160, 225, 1];
  p[P.quadrilE] = [215, 425, 1];
  p[P.quadrilD] = [185, 425, 1];
  p[29] = [190, 874, 1];
  p[30] = [210, 874, 1];
  return p;
};
const frenteC = { p: pose(), mk: mascara(perfil(30, 36)) };
const ladoC = { p: pose(), mk: mascara(perfil(20, 24)) };
const corpo = scCorpo(frenteC, [ladoC, ladoC], 170, 'F', 65);
const cintEsp = scElipse(30, 20),
  quadEsp = scElipse(36, 24);
ok(
  corpo && perto(corpo.cintura, cintEsp, 1.2),
  'cintura pela elipse ~' + cintEsp.toFixed(1) + ': ' + (corpo && corpo.cintura),
);
ok(
  corpo && perto(corpo.quadril, quadEsp, 1.2),
  'quadril pela elipse ~' + quadEsp.toFixed(1) + ': ' + (corpo && corpo.quadril),
);
const gEsp = 76 - (20 * 170) / corpo.cintura;
ok(perto(corpo.gordura, gEsp, 0.05), 'gordura pela RFM (mulher): ' + corpo.gordura + ' esperado ' + gEsp.toFixed(2));
ok(perto(corpo.magra, 65 * (1 - corpo.gordura / 100), 0.05), 'massa magra pelo peso: ' + corpo.magra);
ok(perto(corpo.ffmi, corpo.magra / 1.7 ** 2, 0.05), 'índice de massa magra: ' + corpo.ffmi);
const corpoM = scCorpo(frenteC, [ladoC], 170, 'M', 65);
ok(perto(corpoM.gordura - corpo.gordura, -12, 0.05), 'homem tem 12 pontos a menos na RFM: ' + corpoM.gordura);
ok(scCorpo(frenteC, [ladoC], null, 'F', 65) === null, 'sem altura não estima');
ok(perto(scElipse(20, 20), Math.PI * 20, 0.01), 'elipse com diâmetros iguais vira círculo');
ok(
  scNotaGordura(20, 'F') === 100 && scNotaGordura(31, 'F') === 70 && scNotaGordura(50, 'F') === 30,
  'faixas de gordura (mulher)',
);
ok(scNotaGordura(15, 'M') === 100 && scNotaGordura(24, 'M') === 70, 'faixas de gordura (homem)');
ok(
  scNotaMusculo(20, 'M') === 100 && scNotaMusculo(16, 'M') === 40 && scNotaMusculo(17, 'F') === 100,
  'faixas do índice de massa magra',
);
const nC = scNotas({ ombros: 0, corpo: { gordura: 31, ffmi: 17, sexo: 'F' } });
ok(
  nC.gordura === 70 && nC.musculo === 100 && nC.total === Math.round((100 + 70 + 100) / 3),
  'nota geral soma postura, gordura e músculo: ' + JSON.stringify(nC),
);
ok(scAchados({ corpo: { gordura: 35, ffmi: 15, sexo: 'F' } }).includes('composicao'), 'gordura alta entra no plano');
// 8) pé sumido da máscara (piso escuro): o chão vem dos pontos do pé, e a medida não muda
const semPe = mascara(perfil(30, 36));
for (let y = 760; y < 900; y++) for (let x = 0; x < 400; x++) semPe.d[y * 400 + x] = 0;
const corpoSemPe = scCorpo({ p: pose(), mk: semPe }, [ladoC, ladoC], 170, 'F', 65);
ok(
  corpoSemPe && perto(corpoSemPe.cintura, corpo.cintura, 0.5),
  'pé fora da máscara não muda a cintura: ' + (corpoSemPe && corpoSemPe.cintura),
);
// 9) cabeça cortada na foto: não estima
const cortada = mascara(perfil(30, 36));
for (let x = 180; x < 220; x++) cortada.d[x] = 1;
ok(scCorpo({ p: pose(), mk: cortada }, [ladoC], 170, 'F', 65) === null, 'cabeça cortada não estima');
// 10) braço encostado na cintura: o pedaço do braço sai da medida
const comBraco = mascara(perfil(30, 36));
for (let y = 230; y < 470; y++) for (let x = 275; x < 285; x++) comBraco.d[y * 400 + x] = 1;
const tr = scTrecho(comBraco, 350, 200, {
  seg: [
    [
      [280, 230],
      [280, 470],
    ],
  ],
  raio: 8,
});
ok(tr && perto(tr.l * 0.2, 30, 0.6), 'braço encostado sai da largura da cintura: ' + (tr && tr.l * 0.2));
// 11) conferência pelo IMC: cintura enorme para o peso vira medida duvidosa
ok(
  !scConfere({ sexo: 'F', altura: 166, peso: 74.7, idade: 30, gordura: 48.5, rcest: 0.73 }).ok,
  'gordura muito acima do esperado pelo IMC fica de fora',
);
ok(
  scConfere({ sexo: 'F', altura: 166, peso: 74.7, idade: 30, gordura: 36, rcest: 0.52 }).ok,
  'gordura perto do esperado pelo IMC passa',
);
ok(
  scNotas({ corpo: { gordura: 48, ffmi: 13, sexo: 'F', duvidosa: true }, ombros: 0 }).gordura == null,
  'medida duvidosa não entra na nota',
);
// 12) nível da câmera pela gravidade: em pé e reto dá zero, no Android (y positivo) e no iPhone (y negativo)
const g = 9.81,
  r5 = (5 * Math.PI) / 180;
ok(
  perto(scNivelGrav(0, g, 0).roll, 0, 0.01) && perto(scNivelGrav(0, -g, 0).roll, 0, 0.01),
  'celular em pé e reto dá zero',
);
ok(
  perto(scNivelGrav(-g * Math.sin(r5), g * Math.cos(r5), 0).roll, 5, 0.05),
  'girado 5° no Android: ' + scNivelGrav(-g * Math.sin(r5), g * Math.cos(r5), 0).roll,
);
ok(perto(scNivelGrav(g * Math.sin(r5), -g * Math.cos(r5), 0).roll, 5, 0.05), 'girado 5° no iPhone dá o mesmo sinal');
ok(scNivelGrav(0, 0.5, g) === null, 'celular deitado não mede o giro');
// revisão com os scans reais (09/12/2026): de lado o quadril mais raso que a cintura não vale (caso real: 100 px × 131 px)
{
  const { scQuadrilDuvidoso } = api;
  const lin = (cint, quad) => ({ cint: { l: cint }, quad: { l: quad } });
  const base = { sexo: 'F', altura: 164, quadril: 86.84, rcq: 0.96 };
  ok(
    scQuadrilDuvidoso({ ...base, linhas: { lado0: lin(131, 100), lado1: lin(131, 100) } }),
    'quadril de lado mais raso que a cintura é duvidoso',
  );
  ok(
    !scQuadrilDuvidoso({ ...base, rcq: 0.8, quadril: 100, linhas: { lado0: lin(110, 125) } }),
    'quadril de lado normal vale',
  );
  ok(
    scQuadrilDuvidoso({ sexo: 'M', altura: 175, quadril: 131.22, rcq: 0.64 }),
    'quadril de 131 cm com 1,75 m é duvidoso',
  );
}
if (erros.length) {
  console.error('Scan corporal: ' + erros.length + ' conta(s) errada(s):\n - ' + erros.join('\n - '));
  process.exit(1);
}
console.log('Scan corporal: contas conferidas.');
