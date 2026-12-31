/* Junta o código da demonstração em um arquivo só (demonstracao/app.js) e troca, em demonstracao/index.html,
   as mais de cem linhas <script src="js/..."> por uma. O visitante baixa um arquivo em vez de cem: abre mais rápido.
   Chamado pelo scripts/versao.sh a cada commit, com a versão como argumento. */
const fs = require('fs');
const v = process.argv[2] || String(Date.now());
const pag = 'demonstracao/index.html';
let html = fs.readFileSync(pag, 'utf8');
const re = /<script src="(js\/\d[^"]*\.js)"><\/script>\n?/g;
const arquivos = [];
let m;
while ((m = re.exec(html))) arquivos.push(m[1]);
if (arquivos.length < 50 || arquivos[0] !== 'js/00-demo.js') {
  console.error('demo-pacote: lista de arquivos inesperada (' + arquivos.length + ', começa em ' + arquivos[0] + ')');
  process.exit(1);
}
// o ";" na frente impede que o 'use strict' do primeiro arquivo passe a valer para todos os outros
const junto = arquivos.map((a) => ';/* ' + a + ' */\n' + fs.readFileSync('app/' + a, 'utf8')).join('\n');
fs.writeFileSync('demonstracao/app.js', junto);
let posto = false;
html = html.replace(re, () => {
  if (posto) return '';
  posto = true;
  return '<script src="/demonstracao/app.js?v=' + v + '"></script>\n';
});
// os dados fictícios começam a baixar junto com a página, sem esperar o código
html = html.replace(
  '<base href="/app/">',
  '<base href="/app/">\n<link rel="preload" href="/app/demo/dados.json" as="fetch" crossorigin>',
);
fs.writeFileSync(pag, html);
