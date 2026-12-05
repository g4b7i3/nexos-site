// Feedback dos treinos: dias desde o último Visto ou comentário do treinador e a cor do aviso.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/31zz8-contato.js'), 'utf8');
const m = src.match(/\/\* contato:puro:inicio \*\/([\s\S]*?)\/\* contato:puro:fim \*\//);
if (!m) throw new Error('bloco contato:puro não encontrado');
const { contatoMontar, contatoFrase } = new Function(`${m[1]}; return { contatoMontar, contatoFrase };`)();
const ok = (c, msg) => {
  if (!c) throw new Error('Falhou: ' + msg);
};
const D = (s) => Date.parse(s);
const agora = D('2026-12-14T10:00:00-03:00');
const alunos = [
  { id: 'a', desde: D('2026-10-01T10:00:00-03:00'), pend: 1 },
  { id: 'b', desde: D('2026-10-01T10:00:00-03:00'), pend: 2 },
  { id: 'c', desde: D('2026-10-01T10:00:00-03:00'), pend: 0 },
  { id: 'd', desde: D('2026-10-01T10:00:00-03:00'), pend: 3 },
  { id: 'e', desde: D('2026-12-12T10:00:00-03:00'), pend: 1 },
];
const ev = [
  { aluno_id: 'a', quando: D('2026-12-13T20:00:00-03:00'), tipo: 'corrida' },
  { aluno_id: 'a', quando: D('2026-12-01T20:00:00-03:00'), tipo: 'forca' },
  { aluno_id: 'b', quando: D('2026-12-08T08:00:00-03:00'), tipo: 'forca' },
  { aluno_id: 'c', quando: D('2026-11-20T08:00:00-03:00'), tipo: 'corrida' },
  { aluno_id: 'x', quando: D('2026-12-13T08:00:00-03:00'), tipo: 'corrida' },
];
const r = contatoMontar(agora, alunos, ev);
const por = Object.fromEntries(r.map((x) => [x.id, x]));
ok(por.a.dias === 1 && por.a.tipo === 'corrida' && por.a.nivel === 'ok', 'vale o feedback mais recente (ontem)');
ok(por.b.dias === 6 && por.b.nivel === 'atencao', '6 dias com treino esperando fica amarelo');
ok(por.c.dias === 24 && por.c.nivel === 'ok', 'sem treino esperando não fica atrasado, mesmo com muitos dias');
ok(
  por.d.nunca && por.d.dias === 9 && por.d.nivel === 'atrasado',
  'sem feedback conta a partir de 05/12 (início da conta)',
);
ok(por.e.nunca && por.e.dias === 2 && por.e.nivel === 'ok', 'aluno que entrou depois conta a partir da entrada');
ok(!por.x, 'feedback para quem não é aluno do treinador não entra');
ok(r[0].id === 'd' && r[1].id === 'b', 'ordem: vermelhos, depois amarelos');
ok(contatoFrase(por.b) === 'Último feedback: força · 2 treinos esperando', 'frase com o tipo e os treinos esperando');
ok(contatoFrase(por.c) === 'Último feedback: corrida · Nenhum treino esperando', 'frase sem treino esperando');
ok(contatoFrase(por.d) === 'Ainda sem feedback seu · 3 treinos esperando', 'frase de quem nunca recebeu feedback');
console.log('Feedback dos treinos: dias, cores e ordem conferidos.');
