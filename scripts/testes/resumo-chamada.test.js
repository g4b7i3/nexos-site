// Teste automático do Resumo do mês na videochamada: até onde a folha rola e a conversão do toque para o desenho.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/31zz35-resumo-chamada.js'), 'utf8');
const i = src.indexOf('/* resumochamada:puro:inicio'),
  f = src.indexOf('/* resumochamada:puro:fim');
if (i < 0 || f < 0) throw new Error('Bloco puro não encontrado em 31zz35-resumo-chamada.js');
const R = new Function(src.slice(i, f) + ';return {vsrLimite,vsrPonto};')();
const ok = (c, m) => {
  if (!c) {
    console.error('Resumo na chamada: FALHOU ' + m);
    process.exit(1);
  }
};
ok(R.vsrLimite([1000], 14, 1280) === 0, 'folha menor que o quadro não rola');
ok(R.vsrLimite([2000, 500], 14, 1280) === 2000 + 500 + 14 - 1280, 'limite soma as partes e o vão');
ok(R.vsrLimite([], 14, 1280) === 0, 'sem partes não rola');
// quadro largo (computador): a folha fica no meio, com tarja dos lados
let p = R.vsrPonto({ left: 0, top: 0, width: 1440, height: 640 }, 720, 320, 720, 1280);
ok(Math.abs(p.k - 0.5) < 1e-9 && Math.abs(p.x - 360) < 1e-6 && Math.abs(p.y - 640) < 1e-6, 'centro do quadro largo é o centro do desenho');
// quadro alto e estreito (celular): tarja em cima e embaixo
p = R.vsrPonto({ left: 10, top: 100, width: 360, height: 800 }, 10, 180, 720, 1280);
ok(Math.abs(p.k - 0.5) < 1e-9 && Math.abs(p.x) < 1e-6 && Math.abs(p.y) < 1e-6, 'canto de cima do desenho no quadro alto');
console.log('Resumo na chamada: ok');
