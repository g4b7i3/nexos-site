// Texto de agradecimento depois do comprovante: concordância com o sexo do cadastro.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../app/js/22-financeiro.js'), 'utf8');
const m = src.match(/function textoObrigado\(sexo\) \{[\s\S]*?\n\}/);
if (!m) throw new Error('textoObrigado não encontrado');
const textoObrigado = new Function(`${m[0]}; return textoObrigado;`)();
const ok = (c, msg) => {
  if (!c) throw new Error('Falhou: ' + msg);
};
const f = textoObrigado('F'),
  h = textoObrigado('M'),
  n = textoObrigado(null);
ok(f.startsWith('Adoramos treiná-la e ajudá-la a alcançar'), 'aluna no feminino');
ok(h.startsWith('Adoramos treiná-lo e ajudá-lo a alcançar'), 'aluno no masculino');
ok(n.startsWith('Adoramos treinar e ajudar você a alcançar'), 'sem sexo fica neutro');
for (const t of [f, h, n]) {
  ok(t.includes('objetivos pessoais e, consequentemente, a cuidar cada vez mais da sua saúde.'), 'final da frase');
  ok(!/-la.*-lo|-lo.*-la/.test(t), 'sem misturar gênero');
}
console.log('Agradecimento: texto conferido para aluna, aluno e sem sexo.');
