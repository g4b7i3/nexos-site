/* Datas da liberação do tema Nexos 2027 e do Feliz Ano Novo: confere que ninguém muda essas datas sem querer
   e que o arquivo do Ano Novo está nas duas áreas do app, antes do último. Roda no scripts/versao.sh. */
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const raiz = path.join(__dirname, '..', '..');
const ler = (f) => fs.readFileSync(path.join(raiz, f), 'utf8');

const orbita = ler('app/js/31zz21-orbita.js');
const ano = ler('app/js/31zz28-ano-novo.js');
const dia = (txt, nome) => {
  const m = txt.match(new RegExp(`const ${nome} = new Date\\((\\d+), (\\d+)(?:, (\\d+))?\\)\\.getTime\\(\\);`));
  assert(m, `${nome} não encontrado`);
  return new Date(+m[1], +m[2], +(m[3] || 1));
};
const iso = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()} ${d.getHours()}:${d.getMinutes()}`;
// o tema foi liberado para todos em 28/12/2026 (decisão do Gabriel Vinícius; antes estava marcado para 31/12)
assert.strictEqual(iso(dia(orbita, 'N27_DIA')), '2026-12-28 0:0');
// o Feliz Ano Novo vale da meia-noite de 1º/1/2027 até o fim de janeiro
assert.strictEqual(iso(dia(ano, 'ANO27_INI')), '2027-1-1 0:0');
assert.strictEqual(iso(dia(ano, 'ANO27_FIM')), '2027-2-1 0:0');
// só para quem já era aluno antes da virada, uma vez por conta
assert(/criado_em\)\.getTime\(\) >= ANO27_INI\) return false/.test(ano), 'falta a trava de aluno novo');
// a marca na conta é gravada ao fechar a tela (não ao aparecer), com a chave ano27b
assert(
  /const ANO27_VISTO = 'ano27b'/.test(ano) && /n27Marcar\(ANO27_VISTO\)/.test(ano),
  'falta marcar o Ano Novo na conta',
);
assert(
  !/anoNovoMostrar\(true\);[^}]*n27Marcar|n27Marcar\([^)]*\);\s*anoNovoMostrar/.test(ano),
  'a marca não pode ser gravada antes de a pessoa fechar a tela',
);
// as travas antigas por conta de teste não podem voltar
fs.readdirSync(path.join(raiz, 'app/js')).forEach((f) =>
  assert(!/ORBITA_IDS/.test(ler('app/js/' + f)), `${f} ainda usa a lista de contas de teste`),
);
for (const f of ['app/index.html', 'treinador/index.html']) {
  const s = ler(f);
  const a = s.indexOf('js/31zz28-ano-novo.js'),
    u = s.indexOf('js/32-erros-inicio.js');
  assert(a > 0 && a < u, `${f}: o arquivo do Ano Novo precisa vir antes do 32-erros-inicio.js`);
}
console.log('Liberação do tema 2027 e Feliz Ano Novo: datas conferidas.');
