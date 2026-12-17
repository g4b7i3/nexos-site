// Teste automático da natureza do treino (comparação "na mesma distância" só entre treinos do mesmo tipo).
// As velocidades são de treinos reais de alunos da Nexos (média de 20 s, em décimos de m/s), com o tipo da planilha.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/08-engajamento.js'), 'utf8');
const i = src.indexOf('/* natureza:puro:inicio */'),
  j = src.indexOf('/* natureza:puro:fim */');
if (i < 0 || j < 0) throw new Error('Bloco natureza:puro não encontrado');
const { estruturaDaSerie, naturezaCorrida, mesmaNatureza } = new Function(
  src.slice(i, j) + ';return {estruturaDaSerie, naturezaCorrida, mesmaNatureza};',
)();
const erros = [];
const ok = (c, m) => c || erros.push(m);
const serie = (s) => {
  const v = s.split(',').map((x) => +x / 10);
  return { t: v.map((_, k) => k * 20), vel: v };
};
const corr = (s, extra = {}) => ({ analise: { serie: serie(s) }, ...extra });

// treinos de séries (devem sair 'int' só pela velocidade, sem planilha)
const INT = {
  'Diogo 01/12 tiros de 200 m':
    '37,40,40,31,11,11,22,40,40,29,12,12,24,44,44,32,12,12,21,37,37,30,17,17,20,25,25,25,27,27,22,14,14,24,43,43,31,12,12,24,43,43,31,11,11,18,30,30,28,24,24,19,12,12,24,43,43,31,10,10,19,34,34,29,21,21,17,12,12,23,41,41,30,11,11,24,44,44,31,10,10',
  'Diogo 15/12 6 × 800 m':
    '21,23,23,23,23,23,37,48,48,38,30,30,31,31,31,40,46,46,47,48,48,46,44,44,36,31,31,31,31,31,40,47,47,47,46,46,44,42,42,33,26,26,31,34,34,40,45,45,47,49,49,42,37,37,31,27,27,30,32,32,41,47,47,46,46,46,39,34,34,23,15,15,22,28,28,26,24,24,18,13,13,23,30,30,27,25,25,27,29,29,33,35,35,28,22,22,32,40,40,28,19,19,33,43,43,31,22,22,66,0',
  'tiros 1':
    '0,0,13,13,13,12,13,13,13,13,13,14,14,19,25,24,18,14,14,14,15,23,25,21,14,14,14,14,19,26,23,18,12,13,14,14,23,23,22,7,12,12,12,15,22,23,15,12,13,8,12,19,22,23,13,13,13,13,17,27,22,19,12,12,11,12,21,28,23,14,12,12,12,14,22,24,17,11,12,12,12,21,24,21,14,12,11,11,11,11,11,11,11,11,12,12,13,12,12,12,12,12,11,11,11',
  'tiros 2':
    '0,7,13,14,14,14,14,14,15,15,14,14,14,13,13,14,15,14,14,14,14,14,14,14,14,14,14,14,13,16,27,25,24,20,15,14,15,15,21,25,25,17,14,14,13,14,25,24,16,13,14,14,15,21,26,24,17,14,14,14,16,28,25,22,15,14,14,14,21,27,23,17,14,14,14,14,25,25,20,13,12,14,14,13,13,13,14,14,13,13,12,13,12,11,11,10',
  'intervalado 1':
    '25,29,29,29,29,42,44,43,38,37,36,31,30,30,34,35,35,42,43,43,43,43,43,40,40,40,31,30,30,32,32,33,42,43,43,43,43,42,41,41,41,30,29,29,30,31,31,42,43,43,43,43,43,43,43,42,30,29,29,29,30,30,41,43,42,33,32,32,40,41,41,37,36,36,36,36,37,42,42,42,33,32,35,93',
  'fartlek 1':
    '23,35,35,34,35,35,34,33,35,35,34,37,36,34,36,35,35,35,34,35,35,35,37,36,36,34,35,35,36,35,51,53,54,41,32,35,56,54,53,41,34,34,55,54,50,35,32,36,56,51,53,37,31,36,54,53,51,33,32,35,50,52,53,36,35,35,47,53,50,35,34,34,49,52,51,36,32,33,49,51,51,35,31,36,36,36,36,37,36,37,36,36,38,37,35,36,37,40,38,36,33,37,36,38,36,37,37,38,36,34,35,34,34,35,28',
};
for (const [nome, s] of Object.entries(INT)) {
  const e = estruturaDaSerie(serie(s));
  ok(e && e.int, `${nome}: devia sair treino de séries (${JSON.stringify(e)})`);
}
// treinos contínuos (inclusive rodagem e regenerativo com acelerações no fim)
const CONT = {
  'Diogo 16/12 regenerativo':
    '13,15,15,15,15,19,25,25,26,28,28,27,27,27,27,27,27,27,26,26,26,27,27,26,25,25,25,26,26,26,27,27,27,28,28,27,26,26,26,26,26,25,25,25,25,26,26,26,27,27,27,27,27,27,27,27,27,26,26,26,26,26,26,25,25,26,26,26,26,25,25,25,26,26,26,27,27,40',
  'rodagem com acelerações':
    '22,36,33,34,36,34,37,35,35,35,33,36,36,36,38,34,35,36,35,35,35,34,35,35,35,34,35,37,35,33,33,35,35,34,35,35,34,34,35,35,35,34,34,35,35,35,33,34,35,34,34,34,35,34,33,34,35,35,36,34,33,34,34,34,34,35,34,35,35,35,35,34,35,35,35,35,34,34,34,34,34,34,33,37,35,35,33,34,35,34,33,34,34,35,34,34,35,34,36,36,35,34,34,36,35,35,35,34,33,35,33,34,34,35,35,34,39,42,31,49,37,35,46,29,44,38,32,53,31,46,41,31',
  'regenerativo com acelerações':
    '19,26,23,23,22,23,24,23,26,26,25,27,24,26,29,29,26,26,26,27,27,27,27,27,28,25,26,27,27,28,28,29,28,28,27,28,28,27,28,28,28,27,27,27,27,28,29,29,29,30,29,28,28,28,28,28,30,29,27,28,32,39,37,27,25,27,37,36,37,25,26,29,37,39,30,25,26,36,38,39,29,27,24',
  'rodagem simples':
    '10,24,26,24,25,26,25,26,25,26,27,27,25,25,24,25,24,26,25,26,26,26,26,27,25,26,27,26,25,25,26,24,27,27,25,25,25,25,26,26,29,27,26,26,24,23,25,25,26,25,26,25,25,24,25,25,25,24,24,25,26,26,27,26,26,26,25,25,25,24,26,24,25,25,26,25,24,27,26,24,24,26,26,24,25,25,25,25,24,24,21,24,26,26,25,26,27,25,24,23,21,24,24,23,21,20',
  prova:
    '26,38,34,32,31,32,32,31,31,33,33,33,33,33,34,35,34,34,33,34,33,33,31,31,31,31,32,31,33,33,33,33,32,32,32,32,32,31,30,32,32,32,32,31,31,31,31,31,31,31,30,31,31,31,30,31,31,31,31,30,30,30,31,31,30,30,29,31,30,30,29,30,32,33,35,35,36,40',
  'ritmo contínuo':
    '17,32,30,29,31,29,30,30,33,31,32,33,32,31,33,32,31,32,33,35,34,32,34,33,33,38,34,32,34,34,34,34,36,35,33,35,35,33,34,34,33,35,33,32,34,35,29',
};
for (const [nome, s] of Object.entries(CONT)) {
  const e = estruturaDaSerie(serie(s));
  ok(e && !e.int, `${nome}: devia sair contínuo (${JSON.stringify(e)})`);
}

// o caso do Diogo: tiros de 01/12 (sem planilha) não podem ser comparados com o regenerativo de 16/12
const tiros = naturezaCorrida(corr(INT['Diogo 01/12 tiros de 200 m'], { titulo: 'Night Run' }), null);
const regen = naturezaCorrida(corr(CONT['Diogo 16/12 regenerativo'], { rpe: 3 }), {
  tipo: 'regenerativo',
  titulo: 'Regenerativo 4 km',
});
ok(tiros.n === 'int', 'tiros sem planilha reconhecidos pela velocidade');
ok(regen.n === 'leve', 'regenerativo pela planilha');
ok(!mesmaNatureza(regen, tiros, 384, 395), 'tiros x regenerativo não se comparam');
// mesma sessão de séries da planilha se compara; sessões diferentes não
const a = naturezaCorrida(corr(INT['Diogo 15/12 6 × 800 m']), { tipo: 'intervalado', titulo: '6 × 800 m + 4 × 200 m' });
const b = naturezaCorrida(corr(INT['intervalado 1']), { tipo: 'intervalado', titulo: '6 × 800 m + 4 × 200 m' });
const c = naturezaCorrida(corr(INT['intervalado 1']), { tipo: 'intervalado', titulo: '4 × 800 m + 4 × 200 m' });
ok(mesmaNatureza(a, b, 290, 300), 'mesma sessão de séries se compara');
ok(!mesmaNatureza(a, c, 290, 300), 'sessões de séries diferentes não se comparam');
// rodagem x rodagem da planilha se compara mesmo com pace diferente (é a evolução); rodagem x ritmo não
const r1 = naturezaCorrida(corr(CONT['rodagem simples']), { tipo: 'rodagem' });
const r2 = naturezaCorrida(corr(CONT['rodagem com acelerações']), {
  tipo: 'rodagem',
  titulo: 'Rodagem 5 km + 4 acelerações',
});
const rt = naturezaCorrida(corr(CONT['ritmo contínuo']), { tipo: 'ritmo' });
ok(r1.n === 'leve' && r2.n === 'leve', 'rodagens leves (as acelerações não viram tiros)');
ok(mesmaNatureza(r1, r2, 400, 360), 'rodagem com rodagem');
ok(!mesmaNatureza(r1, rt, 400, 330), 'rodagem com ritmo não');
// sem planilha e sem esforço anotado: só com ritmo parecido
const s1 = naturezaCorrida(corr(CONT['rodagem simples'], { titulo: 'Evening Run' }), null);
const s2 = naturezaCorrida(corr(CONT['prova'], { titulo: 'Morning Run' }), null);
ok(s1.n === 'cont' && s2.n === 'cont', 'contínuo sem tipo conhecido');
ok(mesmaNatureza(s1, s2, 400, 385), 'contínuos com pace parecido');
ok(!mesmaNatureza(s1, s2, 400, 330), 'contínuos com pace muito diferente não');

if (erros.length) {
  console.error('natureza.test.js: FALHOU\n - ' + erros.join('\n - '));
  process.exit(1);
}
console.log('natureza.test.js: ok');
