// Teste automático do Relatório mensal: quando o aviso começa, quanto dura e de que mês ele fala.
// Roda antes de cada publicação (scripts/versao.sh) e bloqueia se alguma data sair errada.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/31zz31-relatorio-mensal.js'), 'utf8');
const i = src.indexOf('/* relmes:puro:inicio */'),
  f = src.indexOf('/* relmes:puro:fim */');
if (i < 0 || f < 0) throw new Error('Bloco do relatório mensal não encontrado.');
const R = new Function(
  src.slice(i, f) + ';return {relmesCiclo,relmesComeco,relmesPorDia,relmesAcomp,RELMES_ACOMP_DESDE};',
)();
const ok = (c, m) => {
  if (!c) {
    console.error('Relatório mensal: FALHOU ' + m);
    process.exit(1);
  }
};
const em = (a, m, d, h = 12) => R.relmesCiclo(new Date(a, m - 1, d, h).getTime());
// antes do primeiro aviso não há ciclo
ok(em(2026, 12, 26) === null && em(2026, 11, 30) === null, 'nada antes de 27/12/2026');
// dezembro de 2026 começa no dia 27 e fica aberto 5 dias (27 a 31)
let c = em(2026, 12, 27, 0);
ok(
  c && c.mes === '2026-12-01' && c.nome === 'dezembro' && c.ini === '2026-12-27' && c.fim === '2026-12-31' && c.aberto,
  '27/12 abre',
);
ok(em(2026, 12, 31, 23).aberto, '31/12 ainda aberto');
c = em(2027, 1, 1, 0);
ok(c.mes === '2026-12-01' && !c.aberto, '1/1: o ciclo de dezembro continua valendo, sem aviso');
ok(em(2027, 1, 29).mes === '2026-12-01', '29/1 ainda é o ciclo de dezembro');
// janeiro: dia 30, com os 5 dias entrando em fevereiro (30, 31, 1, 2, 3)
c = em(2027, 1, 30, 0);
ok(c.mes === '2027-01-01' && c.ini === '2027-01-30' && c.fim === '2027-02-03' && c.aberto, '30/1 abre janeiro');
c = em(2027, 2, 3, 23);
ok(c.mes === '2027-01-01' && c.aberto, '3/2 ainda fala de janeiro');
ok(!em(2027, 2, 4, 0).aberto && em(2027, 2, 4, 0).mes === '2027-01-01', '4/2 fecha o aviso');
// fevereiro não tem dia 30: começa no último dia do mês
c = em(2027, 2, 28, 0);
ok(c.mes === '2027-02-01' && c.ini === '2027-02-28' && c.fim === '2027-03-04' && c.aberto, 'fevereiro abre no dia 28');
ok(R.relmesComeco(2028, 1).getDate() === 29, 'fevereiro bissexto abre no dia 29');
ok(em(2027, 3, 30).mes === '2027-03-01' && em(2027, 3, 29).mes === '2027-02-01', 'março abre no dia 30');
// dezembro de 2027 já segue a regra geral (dia 30)
ok(em(2027, 12, 27).mes === '2027-11-01' && em(2027, 12, 30).mes === '2027-12-01', 'dezembro de 2027 abre no dia 30');
// horários agrupados por dia, na ordem
const g = R.relmesPorDia([
  { inicio: new Date(2026, 11, 29, 7).toISOString() },
  { inicio: new Date(2026, 11, 29, 19).toISOString() },
  { inicio: new Date(2026, 11, 30, 7).toISOString() },
]);
ok(
  g.length === 2 && g[0].dia === '2026-12-29' && g[0].itens.length === 2 && g[1].itens.length === 1,
  'horários por dia',
);
// acompanhamento do relatório enviado: abriu, ouviu, e o que foi enviado antes do registro começar
const depois = new Date(R.RELMES_ACOMP_DESDE + 36e5).toISOString(),
  antesD = new Date(R.RELMES_ACOMP_DESDE - 36e5).toISOString();
ok(R.relmesAcomp(null) === null && R.relmesAcomp({ enviado_em: null }) === null, 'não enviado: sem acompanhamento');
ok(R.relmesAcomp({ enviado_em: antesD }).est === 'antigo', 'enviado antes do registro não vira "não abriu"');
ok(R.relmesAcomp({ enviado_em: antesD, aberto_em: depois }).est === 'aberto', 'antigo que abriu depois conta');
let a = R.relmesAcomp({ enviado_em: depois, audio_path: 'x' });
ok(a.est === 'fechado' && a.tag === 'Não abriu' && a.audio === 'nao' && !a.abriu, 'não abriu');
a = R.relmesAcomp({ enviado_em: depois });
ok(a.est === 'fechado' && a.audio === null, 'sem áudio: não cobra áudio');
a = R.relmesAcomp({ enviado_em: depois, aberto_em: depois });
ok(a.est === 'aberto' && a.tag === 'Abriu' && a.cls === 'ok', 'abriu, sem áudio');
a = R.relmesAcomp({ enviado_em: depois, aberto_em: depois, audio_path: 'x' });
ok(a.tag === 'Não ouviu' && a.cls === 'warn' && a.audio === 'nao', 'abriu e não ouviu');
a = R.relmesAcomp({ enviado_em: depois, aberto_em: depois, audio_path: 'x', audio_ini_em: depois, audio_pct: 42 });
ok(a.est === 'parte' && a.pct === 42 && a.tag === 'Ouviu parte', 'ouviu parte');
a = R.relmesAcomp({ enviado_em: depois, aberto_em: depois, audio_path: 'x', audio_ini_em: depois, audio_pct: 93 });
ok(a.est === 'ouvido' && a.audio === 'todo', '90% ou mais conta como ouvido até o fim');
a = R.relmesAcomp({ enviado_em: depois, aberto_em: depois, audio_path: 'x', audio_fim_em: depois, audio_pct: 100 });
ok(a.est === 'ouvido' && a.tag === 'Abriu e ouviu', 'ouviu tudo');
console.log('Relatório mensal: datas e acompanhamento conferidos.');
