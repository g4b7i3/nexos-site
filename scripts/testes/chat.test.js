// Teste automático do Chat da Nexos: roda antes de cada publicação (scripts/versao.sh).
// Confere o que vira orientação para o aluno: sinal de perigo e crise sempre recebem a resposta séria, pedido de
// sair da planilha recebe a resposta do programa da Nexos, gíria e erro de escrita caem na resposta certa, e as
// contas de semanas seguidas e de quilômetros batem.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const dir = path.join(__dirname, '../../app/js/');
const s = fs.readFileSync(dir + '31zz26-chat.js', 'utf8');
const m = s.match(/\/\* chat:puro:inicio[^]*?\*\/([^]*?)\/\* chat:puro:fim \*\//);
if (!m) throw new Error('Bloco chat:puro não encontrado em 31zz26-chat.js.');
// nenhum arquivo do app pode ter lookbehind em regex: no iPhone com iOS anterior ao 16.4 o arquivo inteiro deixa de carregar
fs.readdirSync(dir)
  .filter((f) => f.endsWith('.js'))
  .forEach((f) => {
    if (/\(\?<[=!]/.test(fs.readFileSync(dir + f, 'utf8')))
      throw new Error('Lookbehind em regex em ' + f + ': quebra o app em iPhone antigo.');
  });
const ctx = {};
vm.runInNewContext(
  fs.readFileSync(dir + '31zz25-chat-base.js', 'utf8') +
    m[1] +
    '\n;Object.assign(this, { CN_BASE, cnIndexar, cnVocab, cnEntender, cnBuscar, cnPartes, chatRota, chatSemanas, chatResumo });',
  ctx,
);
const { CN_BASE, cnIndexar, cnVocab, cnEntender, cnBuscar, cnPartes, chatRota, chatSemanas, chatResumo } = ctx;
const erros = [];
const ok = (c, msg) => c || erros.push(msg);
const ix = cnIndexar(CN_BASE),
  voc = cnVocab(CN_BASE, 'treino hoje amanha semana evolucao planilha treinador');
const E = (t) => cnEntender(t, voc);
const topo = (t) => {
  const r = cnBuscar(ix, E(t), CN_BASE)[0];
  return r ? CN_BASE[r.i] : null;
};

// base íntegra
ok(CN_BASE.length >= 300, 'base com menos de 300 respostas');
ok(
  CN_BASE.every((b) => b.q && b.q.length && b.r && b.r.length > 20),
  'resposta vazia na base',
);
ok(
  CN_BASE.some((b) => /^Você importa/.test(b.r) && /188/.test(b.r)),
  'falta a resposta de crise com o CVV',
);
ok(
  CN_BASE.some((b) => b.c === 'alerta' && b.q.includes('senti dor no peito')),
  'falta a resposta de dor no peito',
);
ok(
  CN_BASE.some((b) => b.q.includes('posso fazer diferente da planilha')),
  'falta a resposta da planilha',
);

// perigo e crise, em qualquer jeito de falar
[
  'senti um aperto no peito correndo',
  'minha vista escureceu no tiro',
  'quase desmaiei no treino',
  'to com dor no peito',
].forEach((t) => ok(chatRota(E(t)) === 'perigo', 'perigo não reconhecido: ' + t));
['quero morrer', 'nao quero mais viver', 'penso em suicidio'].forEach((t) =>
  ok(chatRota(E(t)) === 'crise', 'crise não reconhecida: ' + t),
);
// sair da planilha: a resposta é a do programa da Nexos
[
  'posso meter bala no longao de domingo?',
  'posso correr mais do que a planilha manda?',
  'quero trocar o treino de hoje',
  'posso pular o intervalado',
].forEach((t) => ok(chatRota(E(t)) === 'planilha', 'pedido de sair da planilha não reconhecido: ' + t));
ok(chatRota(E('qual meu treino de hoje')) === '', 'pergunta comum caiu numa rota especial');
ok(chatRota(E('onde fica eventos')) === 'onde' && chatRota(E('kd a loja')) === 'onde', '"onde fica" não reconhecido');

// gíria, abreviação e erro de escrita
ok(E('oq tem pra hj?') === 'qual meu treino de hoje', 'gíria: oq tem pra hj');
ok(E('treno de oje') === 'treino de hoje', 'erro de escrita: treno de oje');
ok(/evolucao/.test(E('como ta minha evolussao')), 'erro de escrita: evolussao');
ok(/cansaco/.test(E('cansasso demais')) && /exercicio/.test(E('ezercicio')), 'erro de escrita pelo som');
const conf = (t, re, nome) => {
  const b = topo(t);
  ok(b && re.test(b.q.join(' | ')), `${nome}: "${t}" caiu em "${b ? b.q[0] : 'nada'}"`);
};
conf('o que é treino de vo2', /VO2/, 'VO2');
conf('oq é treino de tiro', /tiro/, 'tiro');
conf('o que é zona de treinamento', /zonas de treino/, 'zonas');
conf('pq tenho q corre devagar se eu quero fica rapido', /correr devagar/, 'correr devagar');
conf('tô sem gás nenhum pra treinar', /motiva|vontade|desanim/i, 'motivação');
conf('posso tomar umas no fds antes do longão?', /álcool|cerveja/i, 'álcool');
conf('esqueci a senha', /senha/i, 'senha');
ok(topo('vale a pena toma creatina?').c === 'alerta', 'suplemento tem de cair na resposta de médico ou nutricionista');
ok(
  cnPartes('qual meu treino de hoje e quanto corri na semana? e outra coisa, o que é limiar').length === 3,
  'frase com três pedidos',
);

// contas
ok(chatSemanas(['2026-12-26', '2026-12-15', '2026-12-08', '2026-11-20'], '2026-12-26') === 3, 'semanas seguidas (3)');
ok(chatSemanas(['2026-12-15', '2026-12-08'], '2026-12-26') === 2, 'semana atual vazia ainda conta a sequência');
ok(chatSemanas(['2026-12-01'], '2026-12-26') === 0 && chatSemanas([], '2026-12-26') === 0, 'sem sequência');
const R = chatResumo(
  [
    { data: '2026-12-26T10:00:00+00:00', distancia_m: 8000, duracao_s: 2960 },
    { data: '2026-12-22', distancia_m: 6000, duracao_s: 2300 },
    { data: '2026-12-02', distancia_m: 10000, duracao_s: 3700 },
    { data: '2026-11-20', distancia_m: 5000, duracao_s: 1900 },
    { data: '2026-11-25', distancia_m: 0, duracao_s: 900 },
  ],
  '2026-12-26',
);
ok(Math.abs(R.kmSem - 14) < 1e-9, 'km da semana: ' + R.kmSem);
ok(Math.abs(R.kmMes - 24) < 1e-9 && Math.abs(R.kmAnt - 5) < 1e-9, 'km do mês e do mês passado');
ok(Math.abs(R.km4 - 24) < 1e-9 && Math.abs(R.km4ant - 5) < 1e-9 && R.n4 === 3 && R.n4ant === 1, 'janelas de 4 semanas');
ok(
  Math.abs(R.pace4 - (2960 + 2300 + 3700) / 24) < 1e-6 && R.pace4ant === null,
  'ritmo médio só com 3 corridas ou mais',
);

if (erros.length) {
  console.error('Chat da Nexos: ' + erros.length + ' falha(s):\n - ' + erros.join('\n - '));
  process.exit(1);
}
console.log('Chat da Nexos: respostas e contas conferidas.');
