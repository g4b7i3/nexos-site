// Dor em 3D: o texto livre do local da dor vira as regiões certas, com o lado certo.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/31zz13-dor3d.js'), 'utf8');
const m = src.match(/\/\* dor3d:puro:inicio \*\/([\s\S]*?)\/\* dor3d:puro:fim \*\//);
if (!m) throw new Error('bloco dor3d:puro não encontrado');
const { dorRegioes } = new Function(`${m[1]}; return { dorRegioes };`)();
const ok = (c, msg) => {
  if (!c) throw new Error('Falhou: ' + msg);
};
const v = (t) =>
  dorRegioes(t)
    .map((r) => r.k + ':' + (r.lado || '-'))
    .sort()
    .join(' ');
// textos reais que os alunos já escreveram
ok(v('Panturilha esquerda') === 'panturrilha:e', 'Panturilha esquerda (com erro de digitação)');
ok(v('Duas panturrilhas') === 'panturrilha:d panturrilha:e', 'duas panturrilhas');
ok(v('Panturrilha esquerda e ombro direito') === 'ombro:d panturrilha:e', 'panturrilha esquerda e ombro direito');
ok(v('Parte posterior da coxa') === 'coxa_t:d coxa_t:e', 'posterior da coxa, sem lado: os dois');
ok(v('Senti um pouco de desconforto na panturrilha esquerda') === 'panturrilha:e', 'frase longa');
ok(v('Panturrilha') === 'panturrilha:d panturrilha:e', 'sem lado: os dois');
ok(v('Ombro direito') === 'ombro:d', 'ombro direito');
ok(v('Ombro') === 'ombro:d ombro:e', 'ombro sem lado');
// outros jeitos de escrever
ok(v('antebraço direito') === 'antebraco:d', 'antebraço não vira braço');
ok(v('dor na lombar') === 'lombar:-', 'lombar fica no meio');
ok(v('joelho e tornozelo esquerdos') === 'joelho:e tornozelo:e', 'lado no fim vale para os dois');
ok(v('canelite na perna direita') === 'canela:d', 'canelite');
ok(v('sola do pé esquerdo') === 'pe:e', 'sola do pé');
ok(v('tendão de aquiles direito') === 'aquiles:d', 'aquiles');
ok(v('') === '' && v(null) === '' && v('cansaço geral') === '', 'sem região reconhecida');
ok(dorRegioes('Panturilha esquerda')[0].rotulo === 'Panturrilha esquerda', 'rótulo corrigido e no feminino');
ok(dorRegioes('joelho direito')[0].rotulo === 'Joelho direito', 'rótulo no masculino');
console.log('Dor em 3D: locais e lados conferidos.');

// exercícios da região: os das condições do Corpo 3D, e fortalecimento quando a região não tem condição
const dados = fs.readFileSync(path.join(__dirname, '../../app/js/31zd-corpo3d-dados.js'), 'utf8');
const mx = src.match(/\/\* dor3d:ex:inicio \*\/([\s\S]*?)\/\* dor3d:ex:fim \*\//);
if (!mx) throw new Error('bloco dor3d:ex não encontrado');
const { dor3dExercicios, C3D_DOR } = new Function(`${dados}; ${mx[1]}; return { dor3dExercicios, C3D_DOR };`)();
const ids = (k) => dor3dExercicios(k).itens.map((e) => e.id);
ok(
  dor3dExercicios('panturrilha').tipo === 'cond' && ids('panturrilha').includes('panturrilha-pe'),
  'panturrilha: elevação de panturrilha',
);
ok(ids('coxa_t').includes('nordica'), 'posterior da coxa: nórdica');
ok(ids('ombro').includes('rotacao-externa'), 'ombro: rotação externa');
ok(ids('lombar').includes('bird-dog'), 'lombar: bird-dog');
ok(dor3dExercicios('panturrilha').alertas.length > 0, 'panturrilha tem sinais de alerta');
ok(dor3dExercicios('peito').tipo === 'forca' && ids('peito').includes('supino'), 'peito: fortalecimento');
// toda região de dor do Corpo 3D tem exercício, menos o pescoço (sem exercício cadastrado)
Object.keys(C3D_DOR).forEach((k) => ok(k === 'pescoco' || ids(k).length > 0, 'exercícios para ' + k));
console.log('Dor em 3D: exercícios de cada região conferidos.');
