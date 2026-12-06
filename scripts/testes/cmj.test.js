// Teste automático das contas do salto vertical (CMJ): altura pelo tempo de voo, potência, força e a detecção
// da decolagem e do pouso num salto simulado quadro a quadro.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/31zz12-salto.js'), 'utf8');
const b = src.match(/\/\* cmj:puro:inicio[^]*?\*\/([^]*?)\/\* cmj:puro:fim \*\//);
if (!b) throw new Error('Bloco cmj:puro não encontrado no app.');
const ctx = {};
vm.runInNewContext(
  b[1] +
    '\n;Object.assign(this, { slAltura, slVelDec, slSayers, slSamozino, slMargem, slDetectar, slMedir, slResumo, slMudanca, slVivoPasso, slVivoFechar });',
  ctx,
);
const {
  slAltura,
  slVelDec,
  slSayers,
  slSamozino,
  slMargem,
  slDetectar,
  slMedir,
  slResumo,
  slMudanca,
  slVivoPasso,
  slVivoFechar,
} = ctx;
let falhas = 0;
const ok = (cond, msg) => {
  if (!cond) {
    falhas++;
    console.error('FALHOU: ' + msg);
  }
};
const perto = (a, b, tol) => Math.abs(a - b) <= tol;

// contas básicas
ok(perto(slAltura(0.5), 0.3066, 0.0005), 'altura de 500 ms de voo = 30,7 cm');
ok(perto(slVelDec(0.5), 2.4525, 0.0005), 'velocidade de decolagem');
ok(perto(slSayers(30, 70), 2937, 0.5), 'potência de Sayers');
const sz = slSamozino(0.3, 0.4, 70);
ok(sz && perto(sz.F, 1201.7, 0.5) && perto(sz.V, 1.2131, 0.001) && perto(sz.P, 1457.8, 1), 'Samozino');
ok(slSamozino(0.3, 0, 70) === null, 'Samozino sem distância de impulsão');
ok(perto(slMargem(0.5, 30), 4.09, 0.05) && perto(slMargem(0.5, 240), 0.51, 0.02), 'margem pelo número de quadros');
ok(!slMudanca(30, 31).real && slMudanca(30, 32).real, 'mudança real só acima de 5%');
ok(!slMudanca(30, 32, 3.1).real, 'mudança dentro da margem da câmera de 30 quadros');

// salto simulado: 120 quadros por segundo, 400 px por metro
function simular(fps, voo, desce = 0.35, ombroTorn = 520) {
  const pxm = 400,
    chao = 1000,
    g = 9.81;
  const v0 = (g * voo) / 2;
  const fr = [];
  const quadril0 = chao - 0.9 * pxm; // em pé
  const t1 = 1.0, // começa a descer
    t2 = t1 + 0.5, // ponto mais baixo
    t3 = t2 + 0.3, // decolagem
    t4 = t3 + voo; // pouso
  for (let i = 0; i < Math.round(3.5 * fps); i++) {
    const t = i / fps;
    let qy = quadril0,
      pe = chao;
    if (t >= t1 && t < t2) qy = quadril0 + desce * pxm * Math.sin(((t - t1) / (t2 - t1)) * (Math.PI / 2));
    else if (t >= t2 && t < t3) qy = quadril0 + desce * pxm - (desce + 0.05) * pxm * ((t - t2) / (t3 - t2));
    else if (t >= t3 && t < t4) {
      const z = v0 * (t - t3) - (g * (t - t3) ** 2) / 2;
      qy = quadril0 - 0.05 * pxm - z * pxm;
      pe = chao - z * pxm;
    } else if (t >= t4) qy = quadril0;
    const p = [];
    const pt = (x, y) => [x, y, 0.99];
    p[11] = p[12] = pt(500, qy - 0.5 * pxm);
    p[23] = pt(500, qy);
    p[24] = pt(505, qy);
    p[25] = p[26] = pt(510, (qy + pe) / 2);
    p[27] = p[28] = pt(500, pe - 10);
    p[29] = p[30] = pt(490, pe - 2);
    p[31] = p[32] = pt(530, pe);
    fr.push({ t, p });
  }
  return { fr, t3, t4 };
}
// fração de quadro: com 30 quadros o erro cai bem abaixo de um quadro
{
  const { fr } = simular(30, 0.5);
  const d = slDetectar(fr);
  const m = slMedir(fr, d.saltos[0], d.L, 30);
  ok(Math.abs(m.voo - 0.5) < 0.4 / 30, `voo com fração de quadro em 30 quadros: ${m.voo.toFixed(4)}`);
}
for (const fps of [30, 60, 120, 240]) {
  const voo = 0.5;
  const { fr, t3, t4 } = simular(fps, voo);
  const d = slDetectar(fr);
  ok(d.saltos.length === 1, `um salto achado (${fps} quadros)`);
  if (!d.saltos.length) continue;
  const m = slMedir(fr, d.saltos[0], d.L, fps);
  ok(Math.abs(m.voo - voo) <= 1.01 / fps + 1e-9, `tempo de voo certo em até 1 quadro (${fps}): ${m.voo.toFixed(4)}`);
  ok(Math.abs(fr[d.saltos[0].dec].t - t3) <= 1.01 / fps + 1e-9, `decolagem no quadro certo (${fps})`);
  ok(Math.abs(fr[d.saltos[0].pouso].t - t4) <= 1.01 / fps + 1e-9, `pouso no quadro certo (${fps})`);
  if (fps >= 120) {
    ok(m.tMov && perto(m.tMov, 0.8, 0.06), `tempo até decolar ≈ 0,8 s (${fps}): ${m.tMov}`);
    ok(m.hpo && perto(m.hpo, 0.4, 0.05), `distância de impulsão ≈ 0,40 m (${fps}): ${m.hpo}`);
    ok(m.prof && perto(m.prof, 0.35, 0.05), `profundidade ≈ 0,35 m (${fps}): ${m.prof}`);
    ok(m.tExc && perto(m.tExc, 0.5, 0.06), `descida ≈ 0,5 s (${fps}): ${m.tExc}`);
    ok(m.tCon && perto(m.tCon, 0.3, 0.03), `subida ≈ 0,3 s (${fps}): ${m.tCon}`);
    ok(m.ftct && perto(m.ftct, 0.5 / 0.8, 0.07), `FT:CT ≈ 0,63 (${fps}): ${m.ftct}`);
    ok(m.vCon && perto(m.vCon, 0.4 / 0.3, 0.2), `velocidade média da subida ≈ 1,33 m/s (${fps}): ${m.vCon}`);
  }
}
// com ruído do detector (desvio de 1,5 px): erro de no máximo 2 quadros
{
  let sem = 7;
  const rnd = () => ((sem = (sem * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
  const ruido = () => (rnd() + rnd() + rnd()) * 1.5;
  for (const fps of [60, 120, 240]) {
    const { fr } = simular(fps, 0.45);
    fr.forEach((f) => f.p.forEach((q) => q && (q[1] += ruido())));
    const d = slDetectar(fr);
    ok(d.saltos.length === 1, `salto achado com ruído (${fps})`);
    if (d.saltos.length) {
      const m = slMedir(fr, d.saltos[0], d.L, fps);
      ok(Math.abs(m.voo - 0.45) <= 2.01 / fps, `voo com ruído em até 2 quadros (${fps}): ${m.voo.toFixed(4)}`);
    }
  }
}
// sem salto: só agachamento
{
  const { fr } = simular(60, 0.5);
  fr.forEach((f) => {
    if (f.t > 1.8) {
      f.p[31] = f.p[32] = [530, 1000, 0.99];
      f.p[29] = f.p[30] = [490, 998, 0.99];
    }
  });
  ok(slDetectar(fr).saltos.length === 0, 'agachar sem tirar o pé do chão não é salto');
}
// câmera ao vivo: três saltos seguidos, quadro a quadro como chegam da câmera
function vivo(fr, fps) {
  const E = {},
    acum = [],
    achados = [];
  let L = null;
  for (const f of fr) {
    acum.push(f);
    if (!L && acum.length > 20) L = 500;
    const ev = slVivoPasso(E, acum, L);
    if (ev && ev.fechar != null) {
      const r = slVivoFechar(acum, ev.fechar, fps);
      if (r) achados.push(r.m);
    }
  }
  return achados;
}
for (const fps of [30, 60]) {
  const vs = [0.48, 0.52, 0.45];
  const partes = vs.map((v) => simular(fps, v).fr);
  const fr = [];
  partes.forEach((ps, k) => ps.forEach((f) => fr.push({ t: f.t + k * 3.5, p: f.p })));
  const ach = vivo(fr, fps);
  ok(ach.length === 3, `ao vivo achou os 3 saltos (${fps}): ${ach.length}`);
  ach.forEach((m, k) =>
    ok(Math.abs(m.voo - vs[k]) < 0.5 / fps, `ao vivo, salto ${k + 1} (${fps}): ${m.voo.toFixed(4)} vs ${vs[k]}`),
  );
}
// agachar e levantar sem saltar não vira salto ao vivo
{
  const { fr } = simular(30, 0.5);
  fr.forEach((f) => {
    if (f.t > 1.75) {
      f.p[31] = f.p[32] = [530, 1000, 0.99];
      f.p[29] = f.p[30] = [490, 998, 0.99];
      f.p[27] = f.p[28] = [500, 990, 0.99];
    }
  });
  ok(vivo(fr, 30).length === 0, 'ao vivo, agachar não é salto');
}
// resumo com peso
const r = slResumo(
  [
    { cm: 30, h: 0.3, voo: 0.4946, v: 2.43, hpo: 0.4 },
    { cm: 28, h: 0.28, voo: 0.478, v: 2.34 },
  ],
  70,
);
ok(
  r && r.melhor_cm === 30 && perto(r.media_cm, 29, 1e-9) && perto(r.sayers, 2937, 0.5) && r.F > 1000,
  'resumo do teste',
);

if (falhas) {
  console.error(`cmj.test.js: ${falhas} falha(s)`);
  process.exit(1);
}
console.log('cmj.test.js: ok');
