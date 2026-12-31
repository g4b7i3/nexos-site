// Teste automático da Conversa do treino em um fio só: ordem das mensagens e dos áudios, separador de dia e contagem.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/31zn-audio-treino.js'), 'utf8');
const i = src.indexOf('/* fio:puro:inicio'),
  f = src.indexOf('/* fio:puro:fim');
if (i < 0 || f < 0) throw new Error('Bloco puro não encontrado em 31zn-audio-treino.js');
const F = new Function(src.slice(i, f) + ';return {fioItens,fioContagem,fioResumo};')();
const ok = (c, m) => {
  if (!c) {
    console.error('Conversa do treino: FALHOU ' + m);
    process.exit(1);
  }
};
const msgs = [
  { id: 'm1', autor_id: 'aluno', criado_em: '2026-12-29T10:12:00', lida_em: '2026-12-29T11:00:00' },
  { id: 'm2', autor_id: 'aluno', criado_em: '2026-12-29T12:41:00', lida_em: null },
  { id: 'm3', autor_id: 'tr', criado_em: '2026-12-30T08:05:00', lida_em: null },
];
const audios = [{ id: 'a1', autor_id: 'tr', criado_em: '2026-12-29T12:30:00', ouvido_em: null }];
const it = F.fioItens(msgs, audios);
ok(it.map((x) => (x.m || x.a).id).join() === 'm1,a1,m2,m3', 'o áudio entra na ordem do horário, entre as mensagens');
ok(it[0].dia === it[1].dia && it[2].dia !== it[3].dia, 'o separador muda só quando muda o dia');
ok(it[1].autor === 'tr' && !!it[1].a, 'o áudio leva o autor');
ok(F.fioItens(null, null).length === 0, 'sem nada, fio vazio');
// aluno: mensagem do treinador não lida + áudio não ouvido
let c = F.fioContagem(msgs, audios, 'aluno', false);
ok(c.n === 4 && c.novas === 2, 'aluno vê 4 itens e 2 novidades');
// treinador: só a mensagem do aluno ainda não lida; áudio não ouvido não é novidade para quem gravou
c = F.fioContagem(msgs, audios, 'tr', true);
ok(c.n === 4 && c.novas === 1, 'treinador vê 1 novidade');
ok(F.fioResumo({ n: 1, novas: 0 }, false) === '1 mensagem', 'singular');
ok(F.fioResumo({ n: 4, novas: 2 }, false) === '4 mensagens · 2 novas', 'plural com novas');
ok(F.fioResumo({ n: 3, novas: 1 }, true) === '3 mensagens · 1 nova', 'uma nova');
ok(
  /Escreva/.test(F.fioResumo({ n: 0, novas: 0 }, false)) && /Nenhuma/.test(F.fioResumo({ n: 0, novas: 0 }, true)),
  'vazio',
);
console.log('Conversa do treino: fio conferido.');
