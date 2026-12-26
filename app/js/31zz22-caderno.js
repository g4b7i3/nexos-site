/* Nexos App · Caderno do atleta: tarefas, hábitos, diário e foco do aluno, com o visor (foto ao fundo) como capa na Hoje.
   Parte 31zz22: os arquivos de app/js são carregados em ordem pelo index.html e dividem o mesmo escopo.
   Por enquanto só aparece para quem está no layout Órbita (orbitaOn). Tabelas nx_cad_* (cada aluno mexe só nas próprias
   linhas). A equipe lê os hábitos e as anotações do diário que o aluno abriu; das tarefas e do foco chegam só números
   (função nx_cad_dossie). O lado da equipe fica em 31zz23-caderno-dossie.js. */
'use strict';

/* caderno:puro:inicio — contas sem tela nem banco, com teste em scripts/testes/caderno.test.js */
const cadSoma = (iso, n) => {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
// dia da semana com segunda = 0
const cadDow = (iso) => (new Date(iso + 'T12:00:00Z').getUTCDay() + 6) % 7;
// o hábito vale naquele dia: é um dos dias da semana escolhidos e o hábito já existia
const cadDevido = (h, iso) => h.dias[cadDow(iso)] === '1' && iso >= h.desde;
const cadFeito = (h, mar, iso) => ((mar[h.id] || {})[iso] || 0) >= +h.meta;
// sequência atual: dias devidos cumpridos em seguida; hoje ainda aberto não quebra a sequência
function cadSeq(h, mar, hoje) {
  let n = 0;
  for (let i = 0, d = hoje; i < 400 && d >= h.desde; i++, d = cadSoma(d, -1)) {
    if (!cadDevido(h, d)) continue;
    if (cadFeito(h, mar, d)) n++;
    else if (d === hoje) continue;
    else break;
  }
  return n;
}
function cadMelhor(h, mar, hoje) {
  let m = 0,
    n = 0;
  const ini = cadSoma(hoje, -399);
  for (let d = h.desde > ini ? h.desde : ini; d <= hoje; d = cadSoma(d, 1)) {
    if (!cadDevido(h, d)) continue;
    if (cadFeito(h, mar, d)) {
      n++;
      if (n > m) m = n;
    } else if (d !== hoje) n = 0;
  }
  return m;
}
// % de dias devidos cumpridos nos últimos `dias` dias (contando hoje); null quando o hábito não valia em nenhum deles
function cadTaxa(h, mar, hoje, dias) {
  let dv = 0,
    f = 0;
  for (let i = 0, d = hoje; i < dias; i++, d = cadSoma(d, -1))
    if (cadDevido(h, d)) {
      dv++;
      if (cadFeito(h, mar, d)) f++;
    }
  return dv ? Math.round((f / dv) * 100) : null;
}
const cadPalavras = (t) =>
  (
    String(t || '')
      .trim()
      .match(/\S+/g) || []
  ).length;
// dias seguidos com anotação no diário; hoje sem anotação não quebra
function cadSeqDiario(dias, hoje) {
  const tem = new Set(dias);
  let n = 0;
  for (let d = tem.has(hoje) ? hoje : cadSoma(hoje, -1); tem.has(d); d = cadSoma(d, -1)) n++;
  return n;
}
// média das taxas dos hábitos que valiam no período; null sem nenhum
function cadTaxaMedia(habs, mar, hoje, dias) {
  const v = habs.map((h) => cadTaxa(h, mar, hoje, dias)).filter((x) => x != null);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
}
/* caderno:puro:fim */

const CAD_DS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
const CAD_DSL = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
const CAD_MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const CAD_MESL = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const CAD_CATS = {
  treino: ['Treino', '#2f6bff'],
  trabalho: ['Trabalho', '#7a5cff'],
  estudo: ['Estudo', '#0e9a8a'],
  casa: ['Casa', '#d9822b'],
  saude: ['Saúde', '#0e9a5f'],
  pessoal: ['Pessoal', '#c2417a'],
};
const CAD_CORES = ['#2f6bff', '#0e9a5f', '#7a5cff', '#0e9a8a', '#d9822b', '#c2417a'];
const CAD_ABAS = [
  ['tarefas', 'Tarefas'],
  ['habitos', 'Hábitos'],
  ['diario', 'Diário'],
  ['foco', 'Foco'],
  ['resumo', 'Resumo'],
];
const CAD_CK =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CAD_FOGO =
  '<svg width="13" height="15" viewBox="0 0 14 16" aria-hidden="true"><path fill="currentColor" d="M7 0c1 3 5 5 5 9.5A5 5 0 012 9.5C2 8 2.7 6.500 4 5.5c0 2 1 3 2 3C6 6 5.5 3 7 0z"/></svg>';
const CAD_EST =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.7 6.3.8-4.600 4.300 1.200 6.200-5.600-3.100-5.600 3.100 1.200-6.200L3 9.500l6.300-.8z"/></svg>';
const CAD_IC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6zM6 3v18M3 7h3M3 12h3M3 17h3M10 8h5M10 12h5"/></svg>';
// perguntas para quem trava diante da página em branco; saem em ordem sorteada e só repetem depois de todas
const CAD_PERG = [
  'O que no treino de hoje saiu diferente do que você esperava?',
  'Qual foi o melhor momento do dia?',
  'O que pesou hoje fora do treino?',
  'O que você quer lembrar deste dia daqui a um ano?',
  'O que você faria diferente amanhã?',
  'Do que você se orgulha nesta semana?',
  'Em que parte do treino você pensou em parar, e o que fez você continuar?',
  'Como estava o seu corpo ao acordar?',
  'Qual trecho do treino passou mais rápido?',
  'O que você comeu antes de treinar, e como se sentiu depois?',
  'Como foi a sua noite de sono?',
  'Que pensamento se repetiu enquanto você corria?',
  'O que o seu corpo está pedindo hoje?',
  'Qual foi a parte mais difícil do dia?',
  'O que deu certo hoje sem você planejar?',
  'Com quem você conversou hoje, e o que ficou da conversa?',
  'O que você adiou hoje, e por quê?',
  'Onde você treinou, e o que reparou no caminho?',
  'Que música, cheiro ou paisagem marcou o treino?',
  'O que mudou em você desde que começou a treinar?',
  'Por que você começou a correr?',
  'Qual treino você mais gosta de fazer, e o que ele tem de bom?',
  'Qual treino você mais evita, e do que tem receio nele?',
  'Como estava o tempo, e como você lidou com ele?',
  'O que você aprendeu sobre o seu ritmo hoje?',
  'Em que momento do dia você teve mais disposição?',
  'O que roubou a sua energia hoje?',
  'O que devolveu a sua energia hoje?',
  'Qual foi a última vez que você se surpreendeu com o próprio corpo?',
  'O que você diria a quem está começando agora?',
  'O que você gostaria de ter ouvido quando começou?',
  'Qual prova você sonha em fazer, e o que falta para chegar lá?',
  'Como você imagina o dia da sua próxima prova?',
  'O que deixa você nervoso antes de uma prova?',
  'O que acalma você antes de uma prova?',
  'Qual foi a sua melhor chegada até hoje?',
  'Qual prova não saiu como você queria, e o que ela ensinou?',
  'O que você faz quando o treino não encaixa?',
  'Quem inspira você a continuar?',
  'Quem treina ou já treinou ao seu lado, e o que essa pessoa acrescenta?',
  'O que a sua família pensa da sua rotina de treinos?',
  'Do que você abriu mão para treinar esta semana?',
  'O que o treino devolveu a você esta semana?',
  'Qual dor ou incômodo apareceu hoje, e em que momento?',
  'O que você fez hoje para se recuperar?',
  'Quanta água você bebeu, e o que atrapalhou beber mais?',
  'Qual refeição do dia você faria de novo?',
  'O que você costuma comer quando está cansado?',
  'A que horas você pegou no sono, e o que segurou você acordado?',
  'O que você fez na última hora antes de dormir?',
  'Como foi treinar no horário de hoje?',
  'Qual é o seu melhor horário para treinar, e por quê?',
  'O que você pensou nos primeiros cinco minutos do treino?',
  'O que você pensou nos últimos cinco minutos do treino?',
  'Qual foi o seu ritmo mais confortável hoje?',
  'Em que subida, curva ou trecho você se sentiu forte?',
  'O que você sentiu ao terminar?',
  'Se o treino de hoje tivesse um título, qual seria?',
  'Que palavra resume a sua semana?',
  'O que você quer para a próxima semana?',
  'Qual meta pequena cabe nos próximos sete dias?',
  'O que tem atrapalhado a sua constância?',
  'O que tem ajudado a sua constância?',
  'Qual hábito você quer manter até o fim do ano?',
  'Qual hábito você quer largar?',
  'O que fez você faltar a um treino recentemente?',
  'Como você se trata quando perde um treino?',
  'O que você faz bem e raramente reconhece?',
  'Que elogio você recebeu e não esqueceu?',
  'O que deixou você com raiva hoje?',
  'O que fez você rir hoje?',
  'O que preocupa você neste momento?',
  'O que está sob o seu controle nessa preocupação?',
  'Pelo que você agradece hoje?',
  'Que lugar você gostaria de conhecer correndo?',
  'Qual foi o treino mais bonito que você já fez?',
  'Qual foi o treino mais duro que você já terminou?',
  'O que correr ensinou a você sobre paciência?',
  'Como o trabalho ou o estudo afetou o seu treino hoje?',
  'Como o treino afetou o seu trabalho ou o seu estudo hoje?',
  'O que você faria hoje se tivesse uma hora livre a mais?',
  'Quando foi a última vez que você descansou de verdade?',
  'O que significa descanso para você?',
  'O que você sente falta de fazer?',
  'Que conselho do seu treinador ficou na sua cabeça?',
  'O que você quer perguntar ao seu treinador?',
  'Que tênis, roupa ou equipamento ajudou ou atrapalhou hoje?',
  'Como estava a sua respiração nos trechos fortes?',
  'O que você percebeu na sua passada hoje?',
  'Como você quer estar daqui a seis meses?',
];
let cadPergOrdem = null,
  cadPergI = -1;
function cadPergunta() {
  if (!cadPergOrdem) {
    cadPergOrdem = CAD_PERG.map((_, i) => i);
    for (let i = cadPergOrdem.length - 1; i > 0; i--) {
      const k = Math.floor(Math.random() * (i + 1));
      [cadPergOrdem[i], cadPergOrdem[k]] = [cadPergOrdem[k], cadPergOrdem[i]];
    }
  }
  cadPergI = (cadPergI + 1) % cadPergOrdem.length;
  return CAD_PERG[cadPergOrdem[cadPergI]];
}

const CAD = {
  ok: false,
  uid: null,
  dia: null,
  aba: 'tarefas',
  vh: 'semana',
  dv: 'lista',
  dcal: null,
  fd: 'todas',
  busca: '',
  tar: [],
  hab: [],
  mar: {},
  di: [],
  foco: [],
  foto: null,
  treinos: {},
};
const cadData = (iso) => new Date(iso + 'T12:00:00');
const cadRot = (iso) => {
  const hj = hojeISO();
  if (iso === hj) return 'hoje';
  if (iso === cadSoma(hj, -1)) return 'ontem';
  if (iso === cadSoma(hj, 1)) return 'amanhã';
  const d = cadData(iso);
  return `${CAD_DS[cadDow(iso)]}, ${d.getDate()} ${CAD_MES[d.getMonth()]}`;
};
const cadNum = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const cadPl = (n, um, mais) => `${n} ${n === 1 ? um : mais}`;

async function cadCarregar(forcar) {
  if (CAD.ok && !forcar && CAD.uid === S.user.id) return;
  const u = S.user.id,
    hj = hojeISO();
  const r = await Promise.all([
    sb.from('nx_cad_tarefas').select('*').eq('user_id', u).gte('dia', cadSoma(hj, -60)).order('criado_em'),
    sb.from('nx_cad_habitos').select('*').eq('user_id', u).order('criado_em'),
    sb
      .from('nx_cad_marcas')
      .select('habito_id,dia,valor')
      .eq('user_id', u)
      .gte('dia', cadSoma(hj, -90))
      .order('dia', { ascending: false }),
    sb.from('nx_cad_diario').select('*').eq('user_id', u).order('dia', { ascending: false }).limit(1000),
    sb.from('nx_cad_foco').select('*').eq('user_id', u).gte('dia', cadSoma(hj, -30)),
    sb.from('nx_cad_config').select('foto_url,foto_x,foto_y').eq('user_id', u).maybeSingle(),
  ]);
  const er = r.find((x) => x.error);
  if (er) throw er.error;
  CAD.tar = r[0].data || [];
  CAD.hab = r[1].data || [];
  CAD.mar = {};
  (r[2].data || []).forEach((m) => ((CAD.mar[m.habito_id] = CAD.mar[m.habito_id] || {})[m.dia] = +m.valor));
  CAD.di = r[3].data || [];
  CAD.foco = r[4].data || [];
  CAD.foto = (r[5].data && r[5].data.foto_url) || null;
  CAD.fx = r[5].data && r[5].data.foto_x != null ? r[5].data.foto_x : 50;
  CAD.fy = r[5].data && r[5].data.foto_y != null ? r[5].data.foto_y : 18;
  CAD.uid = u;
  CAD.ok = true;
}
// toda gravação passa por aqui: se falhar, avisa e volta a tela ao que está no banco
async function cadGravar(p) {
  const { data, error } = await p;
  if (!error) return data || true;
  console.error(error);
  toast('Não foi possível salvar. Verifique a internet e tente de novo.', true);
  try {
    await cadCarregar(true);
  } catch {}
  cadPintar();
  return null;
}
const cadBase = () => ({ org_id: S.org.id, user_id: S.user.id });
const cadTarDia = (iso) =>
  CAD.tar
    .filter((t) => t.dia === iso)
    .sort((a, b) => b.prioridade - a.prioridade || (a.hora || '99').localeCompare(b.hora || '99'));
function cadPctDia(iso) {
  const ts = cadTarDia(iso),
    hs = CAD.hab.filter((h) => cadDevido(h, iso));
  const f =
    ts.filter((t) => t.feita).length +
    hs.filter((h) => cadFeito(h, CAD.mar, iso)).length +
    (CAD.di.some((d) => d.dia === iso) ? 1 : 0);
  return f / (ts.length + hs.length + 1);
}

/* ---------- o visor: capa do caderno, na Hoje e no topo do caderno ---------- */
function cadVisorHTML(naHoje) {
  const hj = hojeISO(),
    o = naHoje ? hj : CAD.dia || hj;
  let t = 'Caderno do atleta',
    s = 'abrindo…',
    b = '',
    alvo = 'tarefas',
    p = 0;
  if (CAD.ok) {
    const ts = cadTarDia(o),
      hs = CAD.hab.filter((h) => cadDevido(h, o));
    const tA = ts.find((x) => !x.feita),
      hA = hs.find((h) => !cadFeito(h, CAD.mar, o)),
      escreveu = CAD.di.some((d) => d.dia === o);
    p = cadPctDia(o);
    if (!CAD.tar.length && !CAD.hab.length && !CAD.di.length) {
      t = 'Seu caderno está em branco';
      s = 'comece pela primeira tarefa do dia';
      b = 'Começar';
    } else if (o > hj) {
      t = ts.length ? cadPl(ts.length, 'tarefa planejada', 'tarefas planejadas') : 'Nada planejado ainda';
      s = 'planeje o dia com antecedência';
      b = 'Planejar';
    } else if (tA) {
      t = tA.titulo;
      s = `${tA.prioridade ? 'prioridade' : 'tarefa'}${tA.hora ? ' das ' + tA.hora : ''} · ${ts.filter((x) => x.feita).length} de ${ts.length} ${ts.length === 1 ? 'feita' : 'feitas'}`;
      b = 'Ver tarefas';
    } else if (hA) {
      const q = cadSeq(hA, CAD.mar, hj);
      t = hA.nome;
      s = `hábito do dia · sequência de ${cadPl(q, 'dia', 'dias')}`;
      b = 'Marcar';
      alvo = 'habitos';
    } else if (!escreveu) {
      t = 'Escreva sobre o dia';
      s =
        ts.length || hs.length ? 'tarefas e hábitos em ordem · falta o diário' : 'nenhuma tarefa nem hábito neste dia';
      b = 'Escrever';
      alvo = 'diario';
    } else if (!ts.length && !hs.length) {
      t = 'Anotação guardada';
      s = 'sem tarefas nem hábitos neste dia';
      b = 'Ver diário';
      alvo = 'diario';
    } else {
      t = 'Dia fechado.';
      s = 'tarefas, hábitos e diário em dia';
      b = 'Ver resumo';
      alvo = 'resumo';
    }
  }
  const C = 2 * Math.PI * 24,
    pc = Math.round(p * 100);
  return `<div class="cd-vis${CAD.foto ? ' com-foto' : ''}"${CAD.foto ? ` style="--cd-foto:url('${esc(CAD.foto)}');--cd-fx:${CAD.fx != null ? CAD.fx : 50}%;--cd-fy:${CAD.fy != null ? CAD.fy : 18}%"` : ''}><i class="cd-cn a"></i><i class="cd-cn b"></i>
    <svg class="cd-simb" viewBox="${ORBITA_SIMB_VB}" aria-hidden="true"><path class="cd-sf" d="${ORBITA_SIMB_D}"/><path class="cd-st" pathLength="1" d="${ORBITA_SIMB_D}"/></svg>
    <button type="button" class="cd-tf" data-cad-foto>${CAD.foto ? 'Trocar foto' : 'Pôr foto'}</button>
    <svg class="cd-anel" viewBox="0 0 58 58" role="img" aria-label="${pc} por cento do dia feito"><circle cx="29" cy="29" r="24" fill="rgba(5,11,28,.55)" stroke="rgba(255,255,255,.25)" stroke-width="5"/><circle cx="29" cy="29" r="24" fill="none" stroke="#46d6ff" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 29 29)"/><text x="29" y="34" text-anchor="middle" fill="#fff" font-weight="800" font-size="14">${pc}%</text></svg>
    <span class="cd-vd">caderno do atleta · ${cadRot(o)}${CAD.treinos[o] ? ' · ' + esc(CAD.treinos[o]) : ''}</span>
    <b class="cd-vt">${esc(t)}</b>
    <div class="cd-vr"><span>${esc(s)}</span>${b ? `<button type="button" class="cd-vb" data-cad-ir="${alvo}">${b}</button>` : ''}</div></div>`;
}
// card da capa na tela Hoje (chamado pelo layout Órbita); guarda o treino de cada dia para ligar às anotações
function cadHoje(card, treinos) {
  CAD.treinos = treinos || {};
  card.innerHTML = cadVisorHTML(true);
  cadCarregar()
    .then(() => {
      if (document.body.contains(card)) card.innerHTML = cadVisorHTML(true);
      cadFocoConferir();
    })
    .catch((e) => console.error(e));
}
document.addEventListener('click', (e) => {
  const ir = e.target.closest('[data-cad-ir]');
  if (ir) {
    if (location.hash.startsWith('#/caderno')) return cadIrAba(ir.dataset.cadIr, true);
    CAD.dia = hojeISO();
    return void (location.hash = '#/caderno/' + ir.dataset.cadIr);
  }
  if (e.target.closest('[data-cad-foto]')) cadFoto();
});

// foto do visor: vai para o bucket nx-avatares, na pasta do próprio aluno, reduzida como a foto de capa
function cadFoto() {
  if (S.staff) return;
  let arquivo = null,
    previa = CAD.foto || null,
    px = CAD.fx != null ? CAD.fx : 50,
    py = CAD.fy != null ? CAD.fy : 18;
  openSheet(
    `<p class="eyebrow">Caderno do atleta</p><div class="h2" style="margin-top:4px">Foto do visor</div>
    <p class="small muted" style="margin-top:6px">A foto fica ao fundo da capa do caderno. Depois de escolher, arraste a foto para acertar a parte que aparece.</p>
    <div class="capa-prev cd-fprev${previa ? '' : ' vazia'}" id="cad-f-prev"><span>${I.cam} Nenhuma foto escolhida</span></div>
    <p class="tiny dim" id="cad-f-dica" style="margin-top:6px"${previa ? '' : ' hidden'}>Arraste a foto para ajustar.</p>
    <div class="grid2" style="margin-top:14px"><button type="button" class="btn ghost" id="cad-f-esc">${previa ? 'Trocar' : 'Escolher'}</button><button type="button" class="btn" id="cad-f-salvar"${previa ? '' : ' disabled'}>Salvar</button></div>
    ${CAD.foto ? '<button type="button" class="link-btn small" id="cad-f-tirar" style="margin-top:12px;color:var(--err)">Tirar a foto</button>' : ''}`,
    (r) => {
      const pv = r.querySelector('#cad-f-prev');
      const fim = (url) => {
        CAD.foto = url;
        if (previa && previa.startsWith('blob:')) URL.revokeObjectURL(previa);
        closeSheet();
        document.querySelectorAll('.cd-capa').forEach((c) => (c.innerHTML = cadVisorHTML(!c.closest('#cd-raiz'))));
      };
      const desenhar = () => {
        pv.classList.toggle('vazia', !previa);
        pv.style.backgroundImage = previa ? `url('${previa}')` : '';
        pv.style.backgroundPosition = `${px}% ${py}%`;
        r.querySelector('#cad-f-dica').hidden = !previa;
      };
      desenhar();
      // arrastar muda a parte da foto que aparece, para os lados e para cima ou para baixo
      let ini = null;
      pv.addEventListener('pointerdown', (e) => {
        if (!previa) return;
        ini = { x: e.clientX, y: e.clientY, px, py };
        pv.setPointerCapture(e.pointerId);
      });
      pv.addEventListener('pointermove', (e) => {
        if (!ini) return;
        const lim = (v) => Math.max(0, Math.min(100, Math.round(v)));
        px = lim(ini.px - ((e.clientX - ini.x) / pv.offsetWidth) * 100);
        py = lim(ini.py - ((e.clientY - ini.y) / pv.offsetHeight) * 100);
        pv.style.backgroundPosition = `${px}% ${py}%`;
      });
      const solta = () => (ini = null);
      pv.addEventListener('pointerup', solta);
      pv.addEventListener('pointercancel', solta);
      r.querySelector('#cad-f-esc').onclick = () => {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = 'image/*';
        inp.onchange = async () => {
          const f = inp.files && inp.files[0];
          if (!f) return;
          try {
            const red = await capaReduzir(f);
            arquivo = red.blob;
            if (previa && previa.startsWith('blob:')) URL.revokeObjectURL(previa);
            previa = URL.createObjectURL(arquivo);
            px = 50;
            py = 18;
            r.querySelector('#cad-f-salvar').disabled = false;
            desenhar();
          } catch {
            toast('Não consegui ler essa imagem. Tente outra foto (JPG ou PNG).', true);
          }
        };
        inp.click();
      };
      r.querySelector('#cad-f-salvar').onclick = async (ev) => {
        const b = ev.currentTarget;
        b.disabled = true;
        b.textContent = 'Salvando…';
        try {
          let url = CAD.foto;
          if (arquivo) {
            const caminho = `${S.user.id}/caderno-${Date.now()}.jpg`;
            const { error } = await sb.storage
              .from('nx-avatares')
              .upload(caminho, arquivo, { contentType: 'image/jpeg', cacheControl: '31536000' });
            if (error) throw error;
            url = sb.storage.from('nx-avatares').getPublicUrl(caminho).data.publicUrl;
          }
          const { error: e2 } = await sb
            .from('nx_cad_config')
            .upsert({ ...cadBase(), foto_url: url, foto_x: px, foto_y: py });
          if (e2) throw e2;
          CAD.fx = px;
          CAD.fy = py;
          fim(url);
          toast('Foto do visor salva!');
        } catch (er) {
          console.error(er);
          b.disabled = false;
          b.textContent = 'Salvar';
          toast('Não foi possível salvar a foto. Verifique a internet e tente de novo.', true);
        }
      };
      const tirar = r.querySelector('#cad-f-tirar');
      if (tirar)
        tirar.onclick = async () => {
          const { error } = await sb.from('nx_cad_config').upsert({ ...cadBase(), foto_url: null });
          if (error) return toast('Não foi possível tirar a foto agora.', true);
          fim(null);
          toast('Foto retirada.');
        };
    },
  );
}

/* ---------- tela do caderno ---------- */
// o caderno vale em qualquer tema: no Nexos 2027 ele aparece na tela Hoje; nos outros, pelo item do Mais
function cadernoOn() {
  return n27On();
}
const cadLinhaHTML = () =>
  cadernoOn()
    ? `<a class="list-item" href="#/caderno" style="color:inherit"><span class="ativ-ic">${CAD_IC}</span><div class="grow"><b>Caderno do atleta</b><div class="small muted">Tarefas, hábitos, prioridades do dia e diário</div></div>${I.chev}</a>`
    : '';
async function viewCaderno(aba) {
  if (!cadernoOn()) return void (location.hash = '#/');
  if (!CAD.ok || CAD.uid !== S.user.id) loading();
  try {
    await cadCarregar();
  } catch (e) {
    console.error(e);
    $app.innerHTML = `<a class="back" href="#/">${I.back} Hoje</a><section class="card" style="margin-top:12px"><b>Não foi possível abrir o caderno.</b><p class="small muted" style="margin-top:6px">Verifique a internet e tente de novo.</p><button class="btn" style="margin-top:12px" onclick="location.reload()">Tentar de novo</button></section>`;
    return;
  }
  CAD.dia = CAD.dia || hojeISO();
  if (CAD_ABAS.some((x) => x[0] === aba)) CAD.aba = aba;
  $app.innerHTML = `<a class="back" href="#/">${I.back} Hoje</a>
    <div class="cd" id="cd-raiz"><section class="card cd-capa" aria-label="Capa do caderno"></section>
    <div class="cd-dias" id="cd-dias" role="group" aria-label="Dia"></div>
    <div class="cd-abas" id="cd-abas" role="tablist" aria-label="Páginas do caderno"></div>
    <div id="cd-pg"></div></div>`;
  const raiz = document.getElementById('cd-raiz');
  raiz.addEventListener('click', cadClique);
  raiz.addEventListener('input', (e) => {
    if (e.target.id === 'cd-bus') {
      CAD.busca = e.target.value;
      const p = e.target.selectionStart;
      cadPintar();
      const n = document.getElementById('cd-bus');
      n.focus();
      n.setSelectionRange(p, p);
    } else if (e.target.id === 'cd-f-tx') {
      cadFocoSalvar({ ...cadFocoLer(), txt: e.target.value, tid: null });
      raiz.querySelectorAll('[data-c="foco-tar"]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
    }
  });
  cadPintar();
  await cadFocoConferir();
  cadFocoTic();
}
function cadIrAba(aba, rolar) {
  CAD.aba = aba;
  try {
    history.replaceState(history.state, '', '#/caderno/' + aba);
  } catch {}
  cadPintar();
  cadFocoTic();
  const ab = document.getElementById('cd-abas');
  if (rolar && ab) ab.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function cadPintar() {
  const raiz = document.getElementById('cd-raiz');
  if (!raiz) return;
  const hj = hojeISO();
  raiz.querySelector('.cd-capa').innerHTML = cadVisorHTML(false);
  document.getElementById('cd-dias').innerHTML = [-3, -2, -1, 0, 1, 2, 3]
    .map((n) => {
      const d = cadSoma(hj, n);
      return `<button type="button" data-c="dia" data-v="${d}" aria-pressed="${d === CAD.dia}" class="${n === 0 ? 'hj ' : ''}${n <= 0 && cadPctDia(d) >= 0.999 ? 'tem' : ''}" aria-label="${cadRot(d)}">${CAD_DS[cadDow(d)]}<b>${cadData(d).getDate()}</b><i></i></button>`;
    })
    .join('');
  document.getElementById('cd-abas').innerHTML = CAD_ABAS.map(
    ([k, n]) =>
      `<button type="button" role="tab" data-c="aba" data-v="${k}" aria-selected="${CAD.aba === k}">${n}</button>`,
  ).join('');
  document.getElementById('cd-pg').innerHTML = CAD_PG[CAD.aba]();
}

const CAD_PG = {
  tarefas() {
    const o = CAD.dia,
      hj = hojeISO(),
      ts = cadTarDia(o),
      pri = ts.filter((t) => t.prioridade),
      out = ts.filter((t) => !t.prioridade),
      f = ts.filter((t) => t.feita).length;
    const atr = o === hj ? CAD.tar.filter((t) => t.dia < hj && !t.feita) : [];
    const linha = (t) =>
      `<div class="cd-tar${t.feita ? ' f' : ''}"><button type="button" class="cd-ck" data-c="tar-ck" data-v="${t.id}" aria-pressed="${t.feita}" aria-label="Marcar como feita: ${esc(t.titulo)}">${CAD_CK}</button><button type="button" class="cd-tt" data-c="tar-ed" data-v="${t.id}"><b>${esc(t.titulo)}</b><span class="cd-cat"><i style="background:${CAD_CATS[t.categoria][1]}"></i>${CAD_CATS[t.categoria][0]}${t.hora ? ' · ' + t.hora : ''}</span></button><button type="button" class="cd-est" data-c="tar-pri" data-v="${t.id}" aria-pressed="${t.prioridade}" aria-label="Prioridade">${CAD_EST}</button></div>`;
    return `<section class="card"><div class="cd-rw"><h2 class="cd-h">Tarefas de ${cadRot(o)}</h2><span class="small muted">${f} de ${ts.length} ${ts.length === 1 ? 'feita' : 'feitas'}</span></div><div class="cd-prog" style="margin-top:8px"><i style="width:${ts.length ? (f / ts.length) * 100 : 0}%"></i></div>
      ${atr.length ? `<div class="cd-aviso"><span><b>${atr.length}</b> ${atr.length === 1 ? 'tarefa ficou aberta' : 'tarefas ficaram abertas'} nos dias anteriores</span><button type="button" class="cd-bt s" data-c="tar-trazer">Trazer para hoje</button></div>` : ''}
      <p class="cd-sec">Prioridades · até 3</p>${pri.map(linha).join('') || `<p class="small muted">${ts.length ? 'Toque na estrela de uma tarefa para marcar como prioridade.' : 'Nenhuma tarefa neste dia. Crie a primeira no botão abaixo.'}</p>`}
      <p class="cd-sec">Outras tarefas</p>${out.map(linha).join('') || '<p class="small muted">Nenhuma outra tarefa.</p>'}
      <button type="button" class="cd-bt" data-c="tar-nova" style="width:100%;margin-top:12px">Nova tarefa</button>
      <p class="tiny dim" style="margin-top:10px">Só você lê as suas tarefas. O treinador vê apenas quantas foram feitas.</p></section>`;
  },
  habitos() {
    const o = CAD.dia,
      hj = hojeISO(),
      ini = cadSoma(o, -cadDow(o));
    const cartao = (h) => {
      const v = (CAD.mar[h.id] || {})[o] || 0,
        q = cadSeq(h, CAD.mar, hj),
        tx = cadTaxa(h, CAD.mar, hj, 30);
      const sem = [0, 1, 2, 3, 4, 5, 6]
        .map((i) => {
          const d = cadSoma(ini, i),
            fu = d > hj,
            dv = cadDevido(h, d),
            on = cadFeito(h, CAD.mar, d);
          return `<button type="button" ${fu || !dv ? 'disabled' : ''} data-c="hab-dia" data-v="${h.id}|${d}" class="${on ? 'on ' : ''}${fu ? 'fu ' : ''}${!dv ? 'nd ' : ''}${d === hj ? 'hj' : ''}" style="${on ? 'background:' + h.cor : ''}" aria-pressed="${on}" aria-label="${esc(h.nome)}, ${cadRot(d)}">${CAD_DS[i][0].toUpperCase()}</button>`;
        })
        .join('');
      const fimSem = cadSoma(hj, 6 - cadDow(hj));
      const mapa = Array.from({ length: 35 }, (_, k) => {
        const d = cadSoma(fimSem, k - 34);
        if (d > hj) return '<i class="vz"></i>';
        const on = cadFeito(h, CAD.mar, d),
          par = !on && ((CAD.mar[h.id] || {})[d] || 0) > 0;
        return `<i style="${!cadDevido(h, d) ? 'opacity:.35' : on ? 'background:' + h.cor + ';color:#fff' : par ? 'background:' + h.cor + '55' : ''}">${cadData(d).getDate()}</i>`;
      }).join('');
      const meta =
        (h.tipo === 'sim' ? 'sim ou não' : `${cadNum(+h.meta)} ${esc(h.unidade)}`) +
        ' · ' +
        (h.dias === '1111111'
          ? 'todos os dias'
          : [...h.dias]
              .map((x, i) => (x === '1' ? CAD_DS[i] : ''))
              .filter(Boolean)
              .join(', '));
      return `<div class="cd-hab"><div class="cd-rw"><button type="button" class="cd-hn" data-c="hab-ed" data-v="${h.id}"><b><i style="background:${h.cor}"></i>${esc(h.nome)}</b><span class="small muted">${meta}</span></button><span class="cd-fg">${CAD_FOGO}${cadPl(q, 'dia', 'dias')}</span></div>
        ${CAD.vh === 'semana' ? `<div class="cd-sem">${sem}</div>` : `<div class="cd-mapa">${mapa}</div>`}
        ${h.tipo === 'qtd' && o <= hj && cadDevido(h, o) ? `<div class="cd-qt"><button type="button" data-c="hab-q" data-v="${h.id}|-1" aria-label="Menos">−</button><div><div class="cd-rw small muted"><span>${cadRot(o)}</span><b style="color:var(--ink)">${cadNum(v)} de ${cadNum(+h.meta)} ${esc(h.unidade)}</b></div><div class="cd-prog" style="margin-top:4px"><i style="width:${Math.min(100, (v / +h.meta) * 100)}%;background:${h.cor}"></i></div></div><button type="button" data-c="hab-q" data-v="${h.id}|1" aria-label="Mais">+</button></div>` : ''}
        <div class="small muted" style="margin-top:8px">melhor sequência ${cadMelhor(h, CAD.mar, hj)}${tx == null ? '' : ` · cumprido em ${tx}% dos últimos 30 dias`}</div></div>`;
    };
    return `<section class="card"><div class="cd-rw"><h2 class="cd-h">Hábitos</h2><div class="cd-seg" style="width:170px"><button type="button" data-c="vh" data-v="semana" aria-pressed="${CAD.vh === 'semana'}">Semana</button><button type="button" data-c="vh" data-v="mes" aria-pressed="${CAD.vh === 'mes'}">Mês</button></div></div>
      <div style="margin-top:6px">${CAD.hab.map(cartao).join('') || '<p class="small muted" style="margin:8px 0">Você ainda não criou nenhum hábito. Escolha algo pequeno que queira repetir, como dormir mais cedo ou alongar, e defina a meta e os dias.</p>'}</div>
      <button type="button" class="cd-bt" data-c="hab-novo" style="width:100%;margin-top:6px">Novo hábito</button>
      <p class="tiny dim" style="margin-top:10px">O treinador acompanha os seus hábitos para ajustar o treino.</p></section>`;
  },
  diario() {
    const o = CAD.dia,
      hj = hojeISO();
    const comD = (d) => CAD.di.some((x) => x.dia === d);
    const sq = cadSeqDiario(
        CAD.di.map((d) => d.dia),
        hj,
      ),
      pal = CAD.di.reduce((n, d) => n + cadPalavras(d.texto), 0);
    const bus = CAD.busca.toLowerCase();
    const lista = CAD.di
      .filter(
        (d) =>
          (CAD.fd === 'todas' || (CAD.fd === 'fav' ? d.favorita : d.visivel === 'treinador')) &&
          (CAD.dcal == null || d.dia === CAD.dcal) &&
          (!bus || (d.titulo + ' ' + d.texto).toLowerCase().includes(bus)),
      )
      .sort((a, b) => b.dia.localeCompare(a.dia) || (b.hora || '').localeCompare(a.hora || ''));
    let mesAt = '';
    const linhas = lista
      .map((d) => {
        const dd = cadData(d.dia),
          m = CAD_MESL[dd.getMonth()] + ' de ' + dd.getFullYear(),
          cab = m !== mesAt ? `<p class="cd-sec">${m}</p>` : '',
          np = cadPalavras(d.texto);
        mesAt = m;
        return `${cab}<button type="button" class="cd-an" data-c="di-ed" data-v="${d.id}"><span class="cd-dn"><b>${dd.getDate()}</b><span>${CAD_DS[cadDow(d.dia)]}</span></span><span class="cd-ac"><b>${esc(d.titulo || d.texto.split('\n')[0] || 'Sem título')}</b>${d.titulo && d.texto ? `<span class="cd-ap">${esc(d.texto)}</span>` : ''}<span class="small muted">${d.hora ? d.hora + ' · ' : ''}${cadPl(np, 'palavra', 'palavras')}${d.favorita ? ' · favorita' : ''} · <b class="${d.visivel === 'treinador' ? 'cd-tr' : ''}">${d.visivel === 'treinador' ? (d.lida_em ? 'o treinador leu' : 'o treinador lê') : 'só você'}</b></span></span></button>`;
      })
      .join('');
    const fimSem = cadSoma(hj, 6 - cadDow(hj));
    const cal = Array.from({ length: 35 }, (_, k) => {
      const d = cadSoma(fimSem, k - 34);
      return `<button type="button" data-c="dcal" data-v="${d}" ${d > hj ? 'disabled' : ''} class="${comD(d) ? 'tem' : ''}" aria-pressed="${CAD.dcal === d}" aria-label="${cadRot(d)}">${d > hj ? '' : cadData(d).getDate()}<i></i></button>`;
    }).join('');
    return `<section class="card"><div class="cd-rw"><h2 class="cd-h">Diário</h2><div class="cd-seg" style="width:190px"><button type="button" data-c="dv" data-v="lista" aria-pressed="${CAD.dv !== 'cal'}">Lista</button><button type="button" data-c="dv" data-v="cal" aria-pressed="${CAD.dv === 'cal'}">Calendário</button></div></div>
      <div class="cd-kp"><div><b>${CAD.di.length}</b><span>${CAD.di.length === 1 ? 'anotação' : 'anotações'}</span></div><div><b>${sq}</b><span>${sq === 1 ? 'dia seguido' : 'dias seguidos'}</span></div><div><b>${pal}</b><span>${pal === 1 ? 'palavra' : 'palavras'}</span></div></div>
      ${o > hj ? '<p class="small muted">O diário abre no dia. Escolha hoje ou um dia que já passou para escrever.</p>' : `<button type="button" class="cd-bt" data-c="di-novo" style="width:100%">Escrever${o < hj ? ' em ' + cadRot(o) : ''}</button>`}
      ${
        CAD.dv === 'cal'
          ? `<div class="cd-cal">${cal}</div>${CAD.dcal != null ? `<div class="cd-rw" style="margin-top:8px"><span class="small muted">Mostrando ${cadRot(CAD.dcal)}</span><button type="button" class="cd-bt s" data-c="dcal" data-v="x">Ver todos os dias</button></div>` : ''}`
          : `<input class="input" id="cd-bus" type="search" placeholder="Procurar no diário" aria-label="Procurar no diário" value="${esc(CAD.busca)}" style="margin:10px 0 8px"><div class="cd-tags">${[
              ['todas', 'Todas'],
              ['fav', 'Favoritas'],
              ['tr', 'Abertas ao treinador'],
            ]
              .map(
                ([k, n]) =>
                  `<button type="button" class="cd-chip" data-c="fd" data-v="${k}" aria-pressed="${CAD.fd === k}">${n}</button>`,
              )
              .join('')}</div>`
      }
      ${linhas || `<p class="small muted" style="margin-top:12px">${CAD.di.length ? 'Nenhuma anotação aqui.' : 'Seu diário está em branco. Escreva sobre o treino, o dia ou o que estiver na cabeça.'}</p>`}</section>`;
  },
  foco() {
    const f = cadFocoLer(),
      hj = hojeISO(),
      tot = f.min * 60,
      resta = cadFocoResta(f),
      C = 2 * Math.PI * 96,
      p = 1 - resta / tot;
    const abertas = CAD.tar.filter((t) => t.dia === hj && !t.feita),
      hoje = CAD.foco.filter((x) => x.dia === hj);
    return `<section class="card"><h2 class="cd-h">Foco</h2><span class="small muted">Um bloco de tempo para uma tarefa só, sem interrupção.</span>
      <div class="cd-rel"><svg viewBox="0 0 210 210" aria-hidden="true"><circle cx="105" cy="105" r="96" fill="none" stroke="var(--s2)" stroke-width="12"/><circle id="cd-f-arc" cx="105" cy="105" r="96" fill="none" stroke="var(--acc2)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}"/></svg><div><b id="cd-f-t" role="timer">${cadFocoRelogio(resta)}</b><span class="small muted">${f.fim ? 'em foco' : f.resta != null ? 'pausado' : 'pronto'}</span></div></div>
      <div class="cd-seg" role="group" aria-label="Duração">${[15, 25, 45].map((m) => `<button type="button" data-c="foco-min" data-v="${m}" aria-pressed="${f.min === m}">${m} min</button>`).join('')}</div>
      <label class="cd-fl" for="cd-f-tx">Em que você vai focar</label><input class="input" id="cd-f-tx" maxlength="200" value="${esc(f.txt || '')}" placeholder="Escreva aqui" autocomplete="off">
      ${abertas.length ? `<span class="cd-fl">Ou escolha uma tarefa sua de hoje</span><div class="cd-tags">${abertas.map((t) => `<button type="button" class="cd-chip" data-c="foco-tar" data-v="${t.id}" aria-pressed="${f.tid === t.id}">${esc(t.titulo)}</button>`).join('')}</div>` : ''}
      <div class="cd-rw" style="margin-top:12px"><button type="button" class="cd-bt" data-c="foco-go" style="flex:2">${f.fim ? 'Pausar' : f.resta != null ? 'Continuar' : 'Começar'}</button><button type="button" class="cd-bt s" data-c="foco-zera" style="flex:1">Zerar</button></div>
      <div class="cd-kp" style="margin-top:12px"><div><b>${hoje.length}</b><span>${hoje.length === 1 ? 'bloco hoje' : 'blocos hoje'}</span></div><div><b>${hoje.reduce((s, x) => s + x.minutos, 0)} min</b><span>em foco hoje</span></div><div><b>${abertas.length}</b><span>${abertas.length === 1 ? 'tarefa aberta' : 'tarefas abertas'}</span></div></div>
      <p class="tiny dim" style="margin-top:10px">O relógio continua contando se você sair desta tela. Com o app fechado, o bloco é registrado quando você voltar.</p></section>`;
  },
  resumo() {
    const hj = hojeISO(),
      dias = [-6, -5, -4, -3, -2, -1, 0].map((n) => cadSoma(hj, n)),
      ts = CAD.tar.filter((t) => t.dia >= dias[0] && t.dia <= hj),
      tf = ts.filter((t) => t.feita).length;
    if (!CAD.tar.length && !CAD.hab.length && !CAD.di.length)
      return '<section class="card"><h2 class="cd-h">Resumo dos últimos 7 dias</h2><p class="small muted" style="margin-top:8px">O resumo aparece quando você tiver tarefas, hábitos ou anotações no caderno.</p></section>';
    const escr = dias.map((d) => CAD.di.filter((x) => x.dia === d).length),
      nd = escr.filter(Boolean).length,
      th = cadTaxaMedia(CAD.hab, CAD.mar, hj, 7);
    const comT = CAD.hab.map((h) => [h, cadTaxa(h, CAD.mar, hj, 7)]).filter((x) => x[1] != null),
      mel = comT.slice().sort((a, b) => b[1] - a[1])[0],
      pior = comT.slice().sort((a, b) => a[1] - b[1])[0];
    const abertas = CAD.di.filter((d) => d.visivel === 'treinador' && d.dia >= dias[0]).length,
      foco = CAD.foco.filter((x) => x.dia >= dias[0]);
    return `<section class="card"><h2 class="cd-h">Resumo dos últimos 7 dias</h2>
      <div class="cd-kp" style="margin-top:10px"><div><b>${ts.length ? Math.round((tf / ts.length) * 100) + '%' : '–'}</b><span>tarefas feitas</span></div><div><b>${th == null ? '–' : th + '%'}</b><span>hábitos cumpridos</span></div><div><b>${nd} de 7</b><span>dias com anotação</span></div></div>
      <p class="cd-sec">Hábitos</p>${comT.length ? '' : '<p class="small muted">Nenhum hábito valendo nestes dias.</p>'}${comT.map(([h, t]) => `<div class="cd-bar"><span>${esc(h.nome)}</span><div class="cd-prog"><i style="width:${t}%;background:${h.cor}"></i></div><b>${t}%</b></div>`).join('')}
      <p class="cd-sec">Diário</p><div class="cd-sem">${dias.map((d, i) => `<button type="button" disabled class="${escr[i] ? 'on' : ''}" style="${escr[i] ? 'background:var(--acc2)' : ''}" aria-label="${cadRot(d)}: ${escr[i] ? 'com anotação' : 'sem anotação'}">${CAD_DS[cadDow(d)]}</button>`).join('')}</div>
      <p class="cd-sec">Foco</p><p style="margin:4px 0">${foco.length ? `${cadPl(foco.length, 'bloco', 'blocos')}, ${foco.reduce((s, x) => s + x.minutos, 0)} min no total.` : 'Nenhum bloco de foco nestes dias.'}</p>
      <p class="cd-sec">O que os números dizem</p>
      ${mel ? `<p style="margin:4px 0">O hábito mais firme foi <b>${esc(mel[0].nome)}</b>, cumprido em ${mel[1]}% dos dias.</p>` : ''}
      ${pior && mel && pior[0] !== mel[0] ? `<p style="margin:4px 0">O que mais falhou foi <b>${esc(pior[0].nome)}</b>, com ${pior[1]}%.</p>` : ''}
      <p style="margin:4px 0">Você escreveu no diário em ${nd} de 7 dias${nd < 3 ? '; com mais anotações o resumo fica mais útil' : ''}.</p>
      <div class="cd-aviso"><span><b>${abertas}</b> ${abertas === 1 ? 'anotação aberta' : 'anotações abertas'} ao treinador nesta semana. Tarefas e anotações fechadas continuam só com você.</span></div></section>`;
  },
};

/* ---------- toques ---------- */
async function cadClique(e) {
  const x = e.target.closest('[data-c]');
  if (!x || x.disabled) return;
  const c = x.dataset.c,
    v = x.dataset.v,
    hj = hojeISO();
  if (c === 'aba') return cadIrAba(v);
  if (c === 'dia') CAD.dia = v;
  else if (c === 'vh') CAD.vh = v;
  else if (c === 'dv') CAD.dv = v;
  else if (c === 'fd') CAD.fd = v;
  else if (c === 'dcal') CAD.dcal = v === 'x' || CAD.dcal === v ? null : v;
  else if (c === 'tar-nova') return cadFolhaTarefa();
  else if (c === 'tar-ed') return cadFolhaTarefa(CAD.tar.find((t) => t.id === v));
  else if (c === 'tar-ck') {
    const t = CAD.tar.find((y) => y.id === v);
    t.feita = !t.feita;
    cadPintar();
    return void cadGravar(sb.from('nx_cad_tarefas').update({ feita: t.feita }).eq('id', t.id));
  } else if (c === 'tar-pri') {
    const t = CAD.tar.find((y) => y.id === v);
    if (!t.prioridade && cadTarDia(t.dia).filter((y) => y.prioridade).length >= 3)
      return toast('Três prioridades no máximo. Tire a estrela de uma tarefa para pôr nesta.', true);
    t.prioridade = !t.prioridade;
    cadPintar();
    return void cadGravar(sb.from('nx_cad_tarefas').update({ prioridade: t.prioridade }).eq('id', t.id));
  } else if (c === 'tar-trazer') {
    const ids = CAD.tar.filter((t) => t.dia < hj && !t.feita).map((t) => t.id);
    CAD.tar.forEach((t) => {
      if (ids.includes(t.id)) {
        t.dia = hj;
        t.prioridade = false;
      }
    });
    cadPintar();
    return void cadGravar(sb.from('nx_cad_tarefas').update({ dia: hj, prioridade: false }).in('id', ids));
  } else if (c === 'hab-novo') return cadFolhaHabito();
  else if (c === 'hab-ed') return cadFolhaHabito(CAD.hab.find((h) => h.id === v));
  else if (c === 'hab-dia' || c === 'hab-q') {
    const [id, arg] = v.split('|'),
      h = CAD.hab.find((y) => y.id === id),
      d = c === 'hab-dia' ? arg : CAD.dia,
      m = (CAD.mar[id] = CAD.mar[id] || {});
    const novo =
      c === 'hab-dia'
        ? cadFeito(h, CAD.mar, d)
          ? 0
          : +h.meta
        : Math.max(0, Math.round(((m[d] || 0) + +arg * +h.passo) * 100) / 100);
    m[d] = novo;
    cadPintar();
    return void cadGravar(
      sb
        .from('nx_cad_marcas')
        .upsert({ ...cadBase(), habito_id: id, dia: d, valor: novo }, { onConflict: 'habito_id,dia' }),
    );
  } else if (c === 'di-novo') return cadFolhaDiario();
  else if (c === 'di-ed') return cadFolhaDiario(CAD.di.find((d) => d.id === v));
  else if (c === 'foco-min') cadFocoSalvar({ ...cadFocoLer(), min: +v, fim: null, resta: null });
  else if (c === 'foco-zera') cadFocoSalvar({ ...cadFocoLer(), fim: null, resta: null });
  else if (c === 'foco-tar') {
    const f = cadFocoLer(),
      t = CAD.tar.find((y) => y.id === v),
      on = f.tid !== v;
    cadFocoSalvar({ ...f, tid: on ? v : null, txt: on ? t.titulo : '' });
  } else if (c === 'foco-go') {
    const f = cadFocoLer();
    if (f.fim) cadFocoSalvar({ ...f, fim: null, resta: cadFocoResta(f) });
    else cadFocoSalvar({ ...f, fim: Date.now() + cadFocoResta(f) * 1000, resta: null });
    cadPintar();
    return cadFocoTic();
  } else return;
  cadPintar();
}

/* ---------- folhas de edição ---------- */
const cadUm = (r, sel, x) => r.querySelectorAll(sel).forEach((b) => b.setAttribute('aria-pressed', b === x));
function cadFolhaTarefa(t) {
  const novo = !t,
    hj = hojeISO();
  t = t || { titulo: '', hora: '', categoria: 'pessoal', dia: CAD.dia };
  const dias = [
    [hj, 'Hoje'],
    [cadSoma(hj, 1), 'Amanhã'],
    [t.dia, cadRot(t.dia)],
  ].filter((x, i, a) => a.findIndex((y) => y[0] === x[0]) === i);
  openSheet(
    `<form id="cd-ft" class="cd" autocomplete="off"><div class="h2">${novo ? 'Nova tarefa' : 'Editar tarefa'}</div>
    <label class="cd-fl" for="cd-t-t">O que precisa ser feito</label><input class="input" id="cd-t-t" maxlength="200" value="${esc(t.titulo)}" required${novo ? ' autofocus' : ''}>
    <label class="cd-fl" for="cd-t-h">Horário (opcional)</label><input class="input" id="cd-t-h" type="time" value="${esc(t.hora || '')}">
    <span class="cd-fl">Categoria</span><div class="cd-tags">${Object.entries(CAD_CATS)
      .map(
        ([k, [nm, cor]]) =>
          `<button type="button" class="cd-chip" data-cat="${k}" aria-pressed="${t.categoria === k}"><i class="cd-pt" style="background:${cor}"></i>${nm}</button>`,
      )
      .join('')}</div>
    <span class="cd-fl">Dia</span><div class="cd-seg">${dias.map(([d, nm]) => `<button type="button" data-td="${d}" aria-pressed="${t.dia === d}">${nm}</button>`).join('')}</div>
    <div class="cd-rw" style="margin-top:16px">${novo ? '' : '<button type="button" class="cd-bt p" id="cd-t-x">Excluir</button>'}<button class="cd-bt" style="flex:1">Guardar</button></div></form>`,
    (r) => {
      r.addEventListener('click', (e) => {
        const b = e.target.closest('[data-cat],[data-td]');
        if (b) cadUm(r, b.dataset.cat ? '[data-cat]' : '[data-td]', b);
      });
      const x = r.querySelector('#cd-t-x');
      if (x)
        x.onclick = () => {
          CAD.tar = CAD.tar.filter((y) => y.id !== t.id);
          closeSheet();
          cadPintar();
          cadGravar(sb.from('nx_cad_tarefas').delete().eq('id', t.id));
        };
      r.querySelector('#cd-ft').onsubmit = async (e) => {
        e.preventDefault();
        const dados = {
          titulo: r.querySelector('#cd-t-t').value.trim(),
          hora: r.querySelector('#cd-t-h').value || null,
          categoria: r.querySelector('[data-cat][aria-pressed=true]').dataset.cat,
          dia: r.querySelector('[data-td][aria-pressed=true]').dataset.td,
        };
        if (!dados.titulo) return;
        if (dados.hora) dados.hora = dados.hora.slice(0, 5);
        const bt = e.submitter;
        if (bt) bt.disabled = true;
        if (novo) {
          const d = await cadGravar(
            sb
              .from('nx_cad_tarefas')
              .insert({ ...cadBase(), ...dados })
              .select()
              .single(),
          );
          if (d && d.id) CAD.tar.push(d);
        } else {
          // mudou de dia: a estrela não vai junto, para não passar de três prioridades no dia novo
          if (dados.dia !== t.dia) dados.prioridade = false;
          Object.assign(t, dados);
          await cadGravar(sb.from('nx_cad_tarefas').update(dados).eq('id', t.id));
        }
        closeSheet();
        cadPintar();
      };
    },
  );
}
function cadFolhaHabito(h) {
  const novo = !h;
  h = h || { nome: '', cor: CAD_CORES[0], tipo: 'sim', meta: 1, unidade: '', passo: 1, dias: '1111111' };
  openSheet(
    `<form id="cd-fh" class="cd" autocomplete="off"><div class="h2">${novo ? 'Novo hábito' : 'Editar hábito'}</div>
    <label class="cd-fl" for="cd-h-n">Nome</label><input class="input" id="cd-h-n" maxlength="80" value="${esc(h.nome)}" required placeholder="Ex.: dormir antes das 23h"${novo ? ' autofocus' : ''}>
    <span class="cd-fl">Como medir</span><div class="cd-seg"><button type="button" data-ht="sim" aria-pressed="${h.tipo === 'sim'}">Fiz ou não fiz</button><button type="button" data-ht="qtd" aria-pressed="${h.tipo === 'qtd'}">Quantidade</button></div>
    <div id="cd-h-q" class="cd-g3"${h.tipo === 'sim' ? ' hidden' : ''}><div><label class="cd-fl" for="cd-h-m">Meta por dia</label><input class="input" id="cd-h-m" type="number" inputmode="decimal" step="any" min="0" value="${+h.meta}"></div><div><label class="cd-fl" for="cd-h-u">Unidade</label><input class="input" id="cd-h-u" maxlength="16" value="${esc(h.unidade)}" placeholder="L, min"></div><div><label class="cd-fl" for="cd-h-p">Cada toque soma</label><input class="input" id="cd-h-p" type="number" inputmode="decimal" step="any" min="0" value="${+h.passo}"></div></div>
    <span class="cd-fl">Dias da semana</span><div class="cd-sem">${CAD_DS.map((d, i) => `<button type="button" data-hd="${i}" class="${h.dias[i] === '1' ? 'on' : ''}" aria-pressed="${h.dias[i] === '1'}">${d}</button>`).join('')}</div>
    <span class="cd-fl">Cor</span><div class="cd-cores">${CAD_CORES.map((c) => `<button type="button" data-cor="${c}" style="background:${c}" aria-pressed="${h.cor === c}" aria-label="Cor"></button>`).join('')}</div>
    <div class="cd-rw" style="margin-top:16px">${novo ? '' : '<button type="button" class="cd-bt p" id="cd-h-x">Excluir</button>'}<button class="cd-bt" style="flex:1">Guardar</button></div>
    ${novo ? '' : '<p class="tiny dim" style="margin-top:10px">Excluir apaga também as marcações deste hábito.</p>'}</form>`,
    (r) => {
      r.addEventListener('click', (e) => {
        const b = e.target.closest('[data-ht],[data-hd],[data-cor]');
        if (!b) return;
        if (b.dataset.ht) {
          cadUm(r, '[data-ht]', b);
          r.querySelector('#cd-h-q').hidden = b.dataset.ht === 'sim';
        } else if (b.dataset.cor) cadUm(r, '[data-cor]', b);
        else {
          const on = b.getAttribute('aria-pressed') !== 'true';
          b.setAttribute('aria-pressed', on);
          b.classList.toggle('on', on);
        }
      });
      const x = r.querySelector('#cd-h-x');
      if (x)
        x.onclick = () => {
          if (x.dataset.certo !== '1') {
            x.dataset.certo = '1';
            x.textContent = 'Toque de novo';
            return;
          }
          CAD.hab = CAD.hab.filter((y) => y.id !== h.id);
          delete CAD.mar[h.id];
          closeSheet();
          cadPintar();
          cadGravar(sb.from('nx_cad_habitos').delete().eq('id', h.id));
        };
      r.querySelector('#cd-fh').onsubmit = async (e) => {
        e.preventDefault();
        const tipo = r.querySelector('[data-ht][aria-pressed=true]').dataset.ht,
          num = (id) => Math.max(0.1, +String(r.querySelector(id).value).replace(',', '.') || 1);
        const dados = {
          nome: r.querySelector('#cd-h-n').value.trim(),
          tipo,
          meta: tipo === 'sim' ? 1 : num('#cd-h-m'),
          unidade: tipo === 'sim' ? '' : r.querySelector('#cd-h-u').value.trim(),
          passo: tipo === 'sim' ? 1 : num('#cd-h-p'),
          dias: [...r.querySelectorAll('[data-hd]')]
            .map((b) => (b.getAttribute('aria-pressed') === 'true' ? '1' : '0'))
            .join(''),
          cor: r.querySelector('[data-cor][aria-pressed=true]').dataset.cor,
        };
        if (!dados.nome) return;
        if (dados.dias === '0000000') return toast('Escolha pelo menos um dia da semana.', true);
        const bt = e.submitter;
        if (bt) bt.disabled = true;
        if (novo) {
          const d = await cadGravar(
            sb
              .from('nx_cad_habitos')
              .insert({ ...cadBase(), ...dados, desde: hojeISO() })
              .select()
              .single(),
          );
          if (d && d.id) CAD.hab.push(d);
        } else {
          Object.assign(h, dados);
          await cadGravar(sb.from('nx_cad_habitos').update(dados).eq('id', h.id));
        }
        closeSheet();
        cadPintar();
      };
    },
  );
}
function cadFolhaDiario(d) {
  const novo = !d,
    hj = hojeISO(),
    ag = new Date();
  d = d || {
    dia: CAD.dia > hj ? hj : CAD.dia,
    hora: String(ag.getHours()).padStart(2, '0') + ':' + String(ag.getMinutes()).padStart(2, '0'),
    titulo: '',
    texto: '',
    visivel: 'eu',
    favorita: false,
  };
  const dd = cadData(d.dia);
  openSheet(
    `<form id="cd-fd" class="cd cd-folha" autocomplete="off"><div class="cd-rw"><span class="small muted">${CAD_DSL[cadDow(d.dia)]}, ${dd.getDate()} de ${CAD_MESL[dd.getMonth()]}${d.hora ? ' · ' + d.hora : ''}</span><button class="cd-bt">Guardar</button></div>
    <input id="cd-d-ti" maxlength="120" value="${esc(d.titulo)}" placeholder="Título (opcional)" aria-label="Título">
    <div class="cd-prm" id="cd-d-pr" hidden><span></span><button type="button" class="cd-bt s" data-prm>Outra</button></div>
    <textarea id="cd-d-tx" maxlength="20000" placeholder="Escreva à vontade" aria-label="Texto">${esc(d.texto)}</textarea>
    <div class="cd-rw" style="margin:10px 0 8px"><span class="small muted" id="cd-d-ct"></span><span class="cd-tags"><button type="button" class="cd-chip" data-prm>Sugerir pergunta</button><button type="button" class="cd-chip" id="cd-d-fav" aria-pressed="${!!d.favorita}">Favorita</button></span></div>
    <div class="cd-seg" role="group" aria-label="Quem lê"><button type="button" data-vis="eu" aria-pressed="${d.visivel !== 'treinador'}">Só para mim</button><button type="button" data-vis="treinador" aria-pressed="${d.visivel === 'treinador'}">Mostrar ao treinador</button></div>
    <p class="tiny dim" id="cd-d-quem" style="margin-top:6px"></p>
    ${novo ? '' : '<button type="button" class="cd-bt p" id="cd-d-x" style="margin-top:12px;width:100%">Apagar anotação</button>'}</form>`,
    (r) => {
      const tx = r.querySelector('#cd-d-tx'),
        conta = () => (r.querySelector('#cd-d-ct').textContent = cadPl(cadPalavras(tx.value), 'palavra', 'palavras')),
        quem = () =>
          (r.querySelector('#cd-d-quem').textContent =
            r.querySelector('[data-vis][aria-pressed=true]').dataset.vis === 'eu'
              ? 'Ninguém além de você lê esta anotação.'
              : 'O seu treinador vai ler esta anotação.');
      conta();
      quem();
      tx.addEventListener('input', conta);
      if (novo) setTimeout(() => tx.focus(), 250);
      r.addEventListener('click', (e) => {
        const b = e.target.closest('[data-prm],[data-vis],#cd-d-fav');
        if (!b) return;
        if (b.dataset.vis) {
          cadUm(r, '[data-vis]', b);
          quem();
        } else if (b.id === 'cd-d-fav') b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
        else {
          const p = r.querySelector('#cd-d-pr');
          p.hidden = false;
          p.firstElementChild.textContent = cadPergunta();
          tx.focus();
        }
      });
      const x = r.querySelector('#cd-d-x');
      if (x)
        x.onclick = () => {
          if (x.dataset.certo !== '1') {
            x.dataset.certo = '1';
            x.textContent = 'Toque de novo para apagar';
            return;
          }
          CAD.di = CAD.di.filter((y) => y.id !== d.id);
          closeSheet();
          cadPintar();
          cadGravar(sb.from('nx_cad_diario').delete().eq('id', d.id));
        };
      r.querySelector('#cd-fd').onsubmit = async (e) => {
        e.preventDefault();
        const dados = {
          titulo: r.querySelector('#cd-d-ti').value.trim(),
          texto: tx.value.trim(),
          visivel: r.querySelector('[data-vis][aria-pressed=true]').dataset.vis,
          favorita: r.querySelector('#cd-d-fav').getAttribute('aria-pressed') === 'true',
        };
        if (!dados.titulo && !dados.texto) return tx.focus();
        const bt = e.submitter;
        if (bt) bt.disabled = true;
        if (novo) {
          const n = await cadGravar(
            sb
              .from('nx_cad_diario')
              .insert({ ...cadBase(), ...dados, dia: d.dia, hora: d.hora, treino: CAD.treinos[d.dia] || null })
              .select()
              .single(),
          );
          if (n && n.id) CAD.di.unshift(n);
        } else {
          const n = await cadGravar(sb.from('nx_cad_diario').update(dados).eq('id', d.id).select().single());
          if (n && n.id) Object.assign(d, n);
        }
        closeSheet();
        cadPintar();
      };
    },
  );
}

/* ---------- foco: o relógio fica guardado no aparelho e o bloco concluído vai para o banco ---------- */
const cadFocoChave = () => 'nx-cad-foco:' + (S.user ? S.user.id : '');
function cadFocoLer() {
  let f = null;
  try {
    f = JSON.parse(localStorage.getItem(cadFocoChave()) || 'null');
  } catch {}
  return { min: 25, fim: null, resta: null, txt: '', tid: null, ...(f || {}) };
}
function cadFocoSalvar(f) {
  try {
    localStorage.setItem(cadFocoChave(), JSON.stringify(f));
  } catch {}
}
const cadFocoResta = (f) =>
  f.fim ? Math.max(0, Math.ceil((f.fim - Date.now()) / 1000)) : f.resta != null ? f.resta : f.min * 60;
const cadFocoRelogio = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
let cadFocoGravando = false;
// bloco que chegou ao fim (com a tela aberta ou não): registra uma vez e pergunta pela tarefa
async function cadFocoConferir() {
  const f = cadFocoLer();
  if (!f.fim || f.fim > Date.now() || cadFocoGravando || !CAD.ok) return;
  cadFocoGravando = true;
  cadFocoSalvar({ ...f, fim: null, resta: null });
  const n = await cadGravar(
    sb
      .from('nx_cad_foco')
      .insert({ ...cadBase(), dia: isoDia(f.fim), minutos: f.min, descricao: (f.txt || '').slice(0, 200) })
      .select()
      .single(),
  );
  cadFocoGravando = false;
  if (!n || !n.id) return;
  CAD.foco.push(n);
  vibrar([60, 80, 60]);
  cadPintar();
  const t = f.tid && CAD.tar.find((y) => y.id === f.tid && !y.feita);
  if (!t) return toast(`Bloco de ${f.min} min concluído.`);
  openSheet(
    `<div class="cd"><div class="h2">Bloco concluído</div><p style="margin-top:8px">${f.min} minutos em “${esc(t.titulo)}”. Terminou a tarefa?</p>
    <div class="cd-rw" style="margin-top:14px"><button type="button" class="cd-bt s" id="cd-fo-n" style="flex:1">Ainda não</button><button type="button" class="cd-bt" id="cd-fo-s" style="flex:1">Marcar como feita</button></div></div>`,
    (r) => {
      r.querySelector('#cd-fo-n').onclick = () => closeSheet();
      r.querySelector('#cd-fo-s').onclick = () => {
        t.feita = true;
        closeSheet();
        cadPintar();
        cadGravar(sb.from('nx_cad_tarefas').update({ feita: true }).eq('id', t.id));
      };
    },
  );
}
let cadFocoT = null;
function cadFocoTic() {
  clearInterval(cadFocoT);
  if (!cadFocoLer().fim) return;
  cadFocoT = setInterval(() => {
    const f = cadFocoLer();
    if (!f.fim || !S.user) return clearInterval(cadFocoT);
    const resta = cadFocoResta(f);
    if (resta <= 0) {
      clearInterval(cadFocoT);
      return void cadFocoConferir();
    }
    const el = document.getElementById('cd-f-t');
    if (!el) return;
    const C = 2 * Math.PI * 96;
    el.textContent = cadFocoRelogio(resta);
    document
      .getElementById('cd-f-arc')
      .setAttribute('stroke-dasharray', `${(C * (1 - resta / (f.min * 60))).toFixed(1)} ${C.toFixed(1)}`);
  }, 1000);
}
