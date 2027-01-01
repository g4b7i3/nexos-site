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
console.log('Teleprompter, nariz fino: conferido.');
