// Contato com os alunos: dias sem mensagem ou feedback do treinador e a cor do aviso.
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
const agora = D('2026-12-05T10:00:00-03:00');
const alunos = [
  { id: 'a', desde: D('2026-10-01T10:00:00-03:00') },
  { id: 'b', desde: D('2026-10-01T10:00:00-03:00') },
  { id: 'c', desde: D('2026-12-03T10:00:00-03:00') },
  { id: 'd', desde: D('2026-11-01T10:00:00-03:00') },
];
const ev = [
  { aluno_id: 'a', quando: D('2026-12-04T20:00:00-03:00'), tipo: 'msg' },
  { aluno_id: 'a', quando: D('2026-11-20T20:00:00-03:00'), tipo: 'corrida' },
  { aluno_id: 'b', quando: D('2026-11-29T08:00:00-03:00'), tipo: 'corrida' },
  { aluno_id: 'x', quando: D('2026-12-05T08:00:00-03:00'), tipo: 'msg' },
];
const r = contatoMontar(agora, alunos, ev);
const por = Object.fromEntries(r.map((x) => [x.id, x]));
ok(por.a.dias === 1 && por.a.tipo === 'msg' && por.a.nivel === 'ok', 'vale o contato mais recente (ontem, mensagem)');
ok(por.b.dias === 6 && por.b.nivel === 'atencao', '6 dias fica em atenção');
ok(por.c.nunca && por.c.dias === 2 && por.c.nivel === 'ok', 'entrou há 2 dias sem contato: ainda em dia');
ok(por.d.nunca && por.d.dias === 34 && por.d.nivel === 'atrasado', 'nunca teve contato desde a entrada: atrasado');
ok(r[0].id === 'd' && r[r.length - 1].id === 'a', 'ordem: quem está há mais tempo sem contato primeiro');
ok(!por.x, 'evento de quem não é aluno do treinador não entra');
const r7 = contatoMontar(
  agora,
  [{ id: 'e', desde: 0 }],
  [{ aluno_id: 'e', quando: D('2026-11-28T23:30:00-03:00'), tipo: 'passada' }],
);
ok(r7[0].dias === 7 && r7[0].nivel === 'atrasado', '7 dias corridos fica vermelho');
ok(contatoFrase(por.a) === 'Último: mensagem', 'frase com o tipo do último contato');
ok(contatoFrase(por.d) === 'Ainda sem contato seu desde que entrou', 'frase de quem nunca teve contato');
console.log('Contato com os alunos: dias, cores e ordem conferidos.');
