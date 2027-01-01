// Teste automático do nariz fino do teleprompter: o oval do nariz sai dos pontos certos do rosto e a suavização não pula.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../teleprompter/index.html'), 'utf8');
const i = src.indexOf('/* nariz:puro:inicio'),
  f = src.indexOf('/* nariz:puro:fim');
if (i < 0 || f < 0) throw new Error('Bloco puro do nariz não encontrado em teleprompter/index.html');
const F = new Function(src.slice(i, f) + ';return {narizOval,narizSuave};')();
const ok = (c, m) => {
  if (!c) {
    console.error('Teleprompter, nariz fino: FALHOU ' + m);
    process.exit(1);
  }
};
const p = Array.from({ length: 68 }, () => ({ x: 0.5, y: 0.5 }));
p[27] = { x: 0.5, y: 0.4 };
p[29] = { x: 0.5, y: 0.47 };
p[31] = { x: 0.45, y: 0.52 };
p[33] = { x: 0.5, y: 0.53 };
p[35] = { x: 0.55, y: 0.52 };
const o = F.narizOval(p);
ok(Math.abs(o.c[0] - 0.5) < 1e-9, 'o centro fica no meio das narinas');
ok(o.c[1] > 0.47 && o.c[1] < 0.53, 'o centro fica entre o meio e a base do nariz');
ok(o.r[0] > 0.1 && o.r[0] < 0.13, 'o oval é pouco mais largo que o nariz');
ok(o.r[1] > 0.09 && o.r[1] < 0.12, 'o oval cobre a altura do nariz');
ok(F.narizOval(p.map(() => ({ x: 0.5, y: 0.5 }))) === null, 'rosto sem tamanho não vale');
const s = F.narizSuave({ c: [0, 0], r: [0.1, 0.1] }, { c: [1, 1], r: [0.2, 0.2] }, 0.5);
ok(Math.abs(s.c[0] - 0.5) < 1e-9 && Math.abs(s.r[1] - 0.15) < 1e-9, 'a suavização fica no meio do caminho');
// o filtro só deforma dentro do oval e com força limitada
ok(/\(conf\.nariz \/ 10\) \* 0\.34/.test(src), 'a força máxima do nariz mudou');
ok(/if \(r2 < 1\.0\)/.test(src), 'o efeito precisa ficar só dentro do oval');
// enquadramento: o zoom pedido é repartido entre a câmera e o filtro
const qi = src.indexOf('/* quadro:puro:inicio'),
  qf = src.indexOf('/* quadro:puro:fim');
if (qi < 0 || qf < 0) throw new Error('Bloco puro do enquadramento não encontrado');
const Q = new Function(src.slice(qi, qf) + ';return quadroDividir;')();
let d = Q(1.4, undefined, undefined);
ok(d.camera === null && Math.abs(d.digital - 1.4) < 1e-9, 'sem zoom na câmera, o filtro aproxima tudo');
d = Q(0.72, undefined, undefined);
ok(d.camera === null && Math.abs(d.digital - 0.72) < 1e-9, 'sem zoom na câmera, o filtro afasta a imagem dentro do quadro');
d = Q(0.72, 1, 4);
ok(d.camera === 1 && Math.abs(d.digital - 0.72) < 1e-9, 'câmera que só começa em 1x: o filtro afasta');
d = Q(0.72, 0.5, 4);
ok(d.camera === 0.72 && d.digital === 1, 'com lente aberta, o longe usa só a câmera');
d = Q(1.9, 1, 1.5);
ok(d.camera === 1.5 && Math.abs(d.digital - 1.9 / 1.5) < 1e-9, 'o que a câmera não alcança, o filtro completa');
d = Q(1, 1, 4);
ok(d.camera === 1 && d.digital === 1, 'normal é 1x sem filtro');
console.log('Teleprompter, nariz fino e enquadramento: conferido.');
