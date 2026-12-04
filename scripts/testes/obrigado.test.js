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
// a tela só aparece para quem tem pelo menos um mês de assessoria
const m2 = src.match(/function umMesDeAssessoria\([\s\S]*?\n\}/);
if (!m2) throw new Error('umMesDeAssessoria não encontrado');
const umMes = new Function(`${m2[0]}; return umMesDeAssessoria;`)();
ok(!umMes('2026-12-04T13:00:00Z', '2026-12-04', 0), 'entrou hoje, primeira mensalidade: não aparece');
ok(!umMes('2026-11-10T10:00:00Z', '2026-12-04', 0), 'entrou há 24 dias: não aparece');
ok(umMes('2026-11-04T10:00:00Z', '2026-12-04', 0), 'entrou há 30 dias: aparece');
ok(umMes('2026-12-01T10:00:00Z', '2026-12-04', 1), 'já tem mensalidade paga: aparece');
ok(!umMes(null, '2026-12-04', 0), 'sem data de entrada e sem pagamento: não aparece');
console.log('Agradecimento: texto conferido para aluna, aluno e sem sexo, e só depois de um mês de assessoria.');
