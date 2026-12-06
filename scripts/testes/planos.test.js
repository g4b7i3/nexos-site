// Planos: os valores antigos nunca mudam e a tabela de cada aluno é reconhecida pelo valor que ele paga.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/12-conversa-saude-formularios.js'), 'utf8');
const m = src.match(/\/\* planos:puro:inicio \*\/([\s\S]*?)\/\* planos:puro:fim \*\//);
if (!m) throw new Error('bloco planos:puro não encontrado');
const T = new Function(
  `${m[1]}; return { PLANOS_NEXOS, PLANOS_NEXOS_2027, planoDaTabela, pctPlano, precoPlanoNexos };`,
)();
const ok = (c, msg) => {
  if (!c) throw new Error('Falhou: ' + msg);
};
const ess = T.PLANOS_NEXOS.find((p) => p.k === 'essencial');
ok(ess.pix.join() === '180,175,169,162' && ess.avista === 1845, 'valores antigos do Essencial intactos');
ok(T.PLANOS_NEXOS.find((p) => p.k === 'forca_online').pix[0] === 190, 'Força antigo continua 190');
ok(T.precoPlanoNexos('essencial', 12, 'pix').mensal === 162, 'link antigo continua com o preço antigo');
ok(T.precoPlanoNexos('essencial-2027', 12, 'pix').mensal === 175, 'link 2027 com o preço novo');
ok(T.precoPlanoNexos('forca_presencial-2027', 1, 'pix').mensal === 250, 'presencial 2027 mensal 250');
ok(T.precoPlanoNexos('integral-2027', 12, 'avista').total === 4045, 'integral à vista 2027');
ok(!T.planoDaTabela('Corrida Essencial · Pix todo mês', 12, 'pix', 162).ano, 'aluno antigo fica na tabela antiga');
ok(T.planoDaTabela('Corrida Essencial', 12, 'pix', 175).ano === 2027, 'aluno 2027 reconhecido');
ok(!T.planoDaTabela('Corrida Essencial', 3, 'parc', 192).ano, 'parcelado antigo 192 não vira o Pix 2027 de 192');
ok(T.planoDaTabela('Corrida Essencial', 12, 'avista', 1990 / 12).ano === 2027, 'à vista 2027 reconhecido');
ok(T.pctPlano(ess, 12) === 10 && T.pctPlano(ess, 3) === 3, 'percentuais antigos 3 e 10');
ok(T.pctPlano(T.PLANOS_NEXOS_2027[0], 12) === 13, 'Essencial 2027 anual 13%');
T.PLANOS_NEXOS_2027.forEach((p) => {
  ok(
    p.pix[0] > p.pix[1] && p.pix[1] > p.pix[2] && p.pix[2] > p.pix[3],
    p.nome + ': quanto maior o período, menor o Pix',
  );
  ok(p.avista < p.pix[3] * 12, p.nome + ': à vista abaixo do anual');
});
// ida e volta: cada plano, período e forma de pagamento é reconhecido de novo na tabela certa
const T2 = new Function(
  `${m[1]}; return { PLANOS_TODOS, PERIODOS_PLANO, formasDoPeriodo, precoPlanoNexos, planoDaTabela };`,
)();
T2.PLANOS_TODOS.forEach((pl) =>
  T2.PERIODOS_PLANO.forEach((per) =>
    T2.formasDoPeriodo(per).forEach((f) => {
      const pr = T2.precoPlanoNexos(pl.k, per, f);
      const volta = T2.planoDaTabela(pl.nome, per, f, pr.mensal);
      ok(volta && volta.k === pl.k, `${pl.k} ${per} ${f} reconhecido como ${volta && volta.k}`);
    }),
  ),
);
ok(!T.planoDaTabela('Corrida Evolução', 12, 'avista', 187.92).ano, 'Evolução antigo à vista (2.255) não vira 2027');
console.log('planos ok');
