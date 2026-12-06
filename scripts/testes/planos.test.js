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

// os preços 2027 iguais nos três lugares: app (gerador de link e termo), página /planos e página Empreender
const ler = (f) => fs.readFileSync(path.join(__dirname, '../../', f), 'utf8');
const obj = (t, chave) => {
  const m2 = t.match(new RegExp(chave + ': (\\{[^}]*\\})'));
  if (!m2) return null;
  return JSON.parse(m2[1].replace(/([a-z]+):/g, '"$1":'));
};
const site = ler('planos/index.html'),
  emp = ler('empreender/index.html');
const IDS = [
  ['essencial-2027', "id: 'essencial'", 'corrida_essencial_2027'],
  ['evolucao-2027', "id: 'evolucao'", 'corrida_evolucao_2027'],
  ['integral-2027', "id: 'integral'", 'integral_2027'],
  ['forca_online-2027', "id: 'forca-online'", 'forca_online_2027'],
  ['forca_presencial-2027', "id: 'forca-presencial'", 'forca_presencial_2027'],
];
const PS = ['m', 't', 's', 'a'],
  PE = ['mensal', 'trimestral', 'semestral', 'anual'];
IDS.forEach(([k, idSite, idEmp]) => {
  const a = T.PLANOS_NEXOS_2027.find((p) => p.k === k);
  const iS = site.indexOf(idSite);
  ok(iS > 0, 'plano ' + k + ' na página /planos');
  const tS = site.slice(iS, iS + 700);
  const iE = emp.indexOf('  ' + idEmp + ':');
  ok(iE > 0, 'plano ' + k + ' na página Empreender');
  const tE = emp.slice(iE, emp.indexOf('\n', iE));
  const s = {
    pix: obj(tS, 'pix'),
    cartao: obj(tS, 'cartao'),
    parc: obj(tS, 'parc'),
    avista: +(tS.match(/avista: (\d+)/) || [])[1],
  };
  const e = {
    pix: obj(tE, 'pix'),
    cartao: obj(tE, 'cartao'),
    parc: obj(tE, 'parc'),
    avista: +(tE.match(/avista: (\d+)/) || [])[1],
  };
  [0, 1, 2, 3].forEach((i) => {
    ['pix', 'cartao'].forEach((f) => {
      ok(s[f][PS[i]] === a[f][i], `${k} ${f} ${PS[i]}: site ${s[f][PS[i]]}, app ${a[f][i]}`);
      ok(e[f][PE[i]] === a[f][i], `${k} ${f} ${PE[i]}: Empreender ${e[f][PE[i]]}, app ${a[f][i]}`);
    });
    if (i) {
      ok(s.parc[PS[i]] === a.parc[i], `${k} parcelado ${PS[i]}: site ${s.parc[PS[i]]}, app ${a.parc[i]}`);
      ok(e.parc[PE[i]] === a.parc[i], `${k} parcelado ${PE[i]}: Empreender ${e.parc[PE[i]]}, app ${a.parc[i]}`);
    }
  });
  ok(
    s.avista === a.avista && e.avista === a.avista,
    `${k} à vista: site ${s.avista}, Empreender ${e.avista}, app ${a.avista}`,
  );
});
console.log('preços 2027 iguais no app, no site e na Empreender');
