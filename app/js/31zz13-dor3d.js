/* Nexos App · Dor em 3D: quando o aluno marca dor num treino, o Corpo 3D anatômico da região aparece no treino,
   com as estruturas da região da dor em azul, para o treinador e para o aluno.
   O local vem em texto livre ("Panturilha esquerda", "Duas panturrilhas", "Panturrilha esquerda e ombro direito"):
   dorRegioes lê o texto e devolve as regiões (as chaves de C3D_DOR) com o lado.
   Os arquivos de app/js dividem o mesmo escopo. */
'use strict';

/* dor3d:puro:inicio */
// região (chave de C3D_DOR): palavras que a identificam e nome. As outras colunas guardam onde fica no corpo
// (altura, parte, face e raio), para um uso futuro. Ordem importa: o mais específico primeiro.
const DOR3D_REG = [
  ['aquiles', /aquil/, 'Tendão de Aquiles', 0.075, 'perna', 't', 0.05],
  ['calcanhar', /calcanh/, 'Calcanhar', 0.03, 'perna', 't', 0.055],
  ['pe', /\bpes?\b|sola|planta do pe|fascit|dedos? do pe|peito do pe/, 'Pé', 0.035, 'perna', 'c', 0.08],
  ['tornozelo', /tornozel/, 'Tornozelo', 0.055, 'perna', 'c', 0.06],
  ['canela', /canel|tibia/, 'Canela', 0.19, 'perna', 'f', 0.065],
  ['panturrilha', /pantu?r?r?ilh|batata da perna|gastrocn|soleo/, 'Panturrilha', 0.235, 'perna', 't', 0.075],
  ['joelho', /joelh|patela|menisco/, 'Joelho', 0.285, 'perna', 'f', 0.065],
  [
    'coxa_t',
    /posterior( d[ae] coxa| das coxas)?|isquio\w*( da coxa)?|(parte de )?(a?tras) da coxa/,
    'Posterior da coxa',
    0.4,
    'perna',
    't',
    0.09,
  ],
  ['coxa_f', /coxa|quadricep/, 'Coxa', 0.4, 'perna', 'f', 0.09],
  ['gluteo', /glute|nadega|bumbum/, 'Glúteo', 0.505, 'perna', 't', 0.085],
  ['quadril', /quadril|virilha|adutor|psoas|bacia/, 'Quadril', 0.5, 'perna', 'l', 0.075],
  ['lombar', /lomb|coluna|parte de baixo das costas/, 'Lombar', 0.64, 'tronco', 't', 0.09],
  ['costas', /costas|dorsal|escapula|omoplata|trapezio/, 'Costas', 0.71, 'tronco', 't', 0.1],
  ['pescoco', /pescoc|cervical|nuca/, 'Pescoço', 0.865, 'tronco', 'c', 0.065],
  ['ombro', /ombro|deltoide/, 'Ombro', 0.81, 'ombro', 'l', 0.075],
  ['antebraco', /antebrac|cotovel/, 'Antebraço', 0.57, 'braco', 'f', 0.06],
  ['triceps', /tricep/, 'Tríceps', 0.69, 'braco', 't', 0.06],
  ['braco', /brac|bicep/, 'Braço', 0.69, 'braco', 'f', 0.06],
  ['mao', /\bmaos?\b|punho|pulso|dedos? da mao/, 'Mão e punho', 0.47, 'braco', 'c', 0.055],
  ['peito', /peito|peitoral|torax/, 'Peito', 0.73, 'tronco', 'f', 0.1],
  ['abdomen', /abdom|barriga/, 'Abdômen', 0.59, 'tronco', 'f', 0.1],
];
// regiões do meio do corpo: sem lado (a menos que o aluno diga)
const DOR3D_MEIO = ['lombar', 'costas', 'pescoco', 'peito', 'abdomen'];
const dor3dNorm = (t) =>
  String(t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
/** texto livre do local da dor → [{k, nome, lado: 'd' | 'e' | null, semLado, rotulo}] (lado null = meio do corpo) */
function dorRegioes(texto) {
  const t = dor3dNorm(texto);
  if (!t.trim()) return [];
  // cada trecho separado por "e", vírgula, ponto e vírgula, barra ou "+" pode ter a própria região e o próprio lado
  const trechos = t.split(/\s+e\s+|,|;|\/|\+|\s+mais\s+/).filter((x) => x.trim());
  const out = [];
  const lados = (x) =>
    /\b(duas|dois|ambos|ambas|as 2|os 2|bilateral)\b/.test(x)
      ? ['d', 'e']
      : /esquerd|\besq\b/.test(x)
        ? /direit|\bdir\b/.test(x)
          ? ['d', 'e']
          : ['e']
        : /direit|\bdir\b/.test(x)
          ? ['d']
          : null;
  trechos.forEach((tr, i) => {
    let resto = tr;
    const achadas = [];
    DOR3D_REG.forEach(([k, re]) => {
      const m = resto.match(re);
      if (!m) return;
      achadas.push(k);
      resto = resto.replace(re, ' '); // "antebraço" não vira também "braço"; "posterior da coxa" não vira "coxa"
    });
    if (!achadas.length) return;
    // sem lado neste trecho: usa o do seguinte quando ele só completa este ("joelho e esquerdo") ou vem no plural
    let ld = lados(tr);
    // ("joelho e tornozelo esquerdos": o plural diz que o lado vale para os dois; "panturrilha e ombro direito" não)
    const prox = trechos[i + 1];
    if (!ld && prox && (!DOR3D_REG.some(([, re]) => re.test(prox)) || /(esquerd|direit)[oa]s\b/.test(prox)))
      ld = lados(prox);
    achadas.forEach((k) => {
      const r = DOR3D_REG.find((x) => x[0] === k);
      const meio = DOR3D_MEIO.includes(k);
      const ls = meio ? (ld && ld.length === 1 ? ld : [null]) : ld || ['d', 'e'];
      ls.forEach((lado) => {
        if (out.some((o) => o.k === k && o.lado === lado)) return;
        const semLado = !meio && !ld;
        const nomeLado = lado === 'd' ? ' direito' : lado === 'e' ? ' esquerdo' : '';
        const fem = ['panturrilha', 'canela', 'coxa_t', 'coxa_f', 'lombar', 'costas', 'mao'].includes(k);
        out.push({
          k,
          nome: r[2],
          lado,
          semLado,
          rotulo:
            r[2] +
            (semLado
              ? ''
              : fem && nomeLado
                ? nomeLado.replace('direito', 'direita').replace('esquerdo', 'esquerda')
                : nomeLado),
        });
      });
    });
  });
  return out;
}
/* dor3d:puro:fim */

/* dor3d:ex:inicio */
/** exercícios para a região da dor: os das condições comuns dessa região no Corpo 3D (o que costuma ajudar) ou,
 *  se a região não tem condição cadastrada, os que fortalecem os músculos dela. Devolve também os sinais de alerta. */
function dor3dExercicios(k) {
  const d = C3D_DOR[k];
  if (!d) return { tipo: null, itens: [], alertas: [], conds: [] };
  const [reg, alvo] = d;
  const conds = (C3D_REG[reg].cond || []).filter((c) => c.alvo.some((n) => alvo.includes(n)));
  if (conds.length) {
    const itens = [];
    conds.forEach((c) =>
      c.ex.forEach((id) => {
        if (!C3D_EX[id]) return;
        const it =
          itens.find((x) => x.id === id) ||
          (itens.push({ id, t: C3D_EX[id].t, r: C3D_EX[id].r, para: [] }), itens[itens.length - 1]);
        it.para.push(c.t);
      }),
    );
    const alertas = [...new Set(conds.flatMap((c) => c.alerta))].slice(0, 4);
    return { tipo: 'cond', itens, alertas, conds: conds.map((c) => ({ id: c.id, t: c.t })), reg };
  }
  let ids = Object.keys(C3D_EX).filter((id) => C3D_EX[id].m.some((n) => alvo.includes(n)));
  if (!ids.length) ids = Object.keys(C3D_EX).filter((id) => C3D_EX[id].r === reg);
  return {
    tipo: 'forca',
    itens: ids.map((id) => ({ id, t: C3D_EX[id].t, r: C3D_EX[id].r, para: [] })),
    alertas: [],
    conds: [],
    reg,
  };
}
/* dor3d:ex:fim */

let dor3dSeq = 0;
const DOR3D_AZUL = '#2f7bff';
/** cartão "Relatou dor" com o Corpo 3D anatômico: as estruturas da região da dor em azul; quem = 'aluno' ou 'equipe' */
function dor3dCardHTML(texto, sexo, quem) {
  const regs = dorRegioes(texto).filter((r) => typeof C3D_DOR !== 'undefined' && C3D_DOR[r.k]);
  const tit = `<span class="eyebrow" style="color:var(--warn)">Relatou dor${texto ? ': ' + esc(texto) : ''}</span>`;
  if (!regs.length || typeof c3dCena !== 'function')
    return `<div class="card" style="margin-top:12px;border-color:rgba(214,120,0,.35)">${tit}</div>`;
  // um modelo por região e lado (sem lado informado, mostra o direito e avisa)
  const vistas = [];
  regs.forEach((r) => {
    const lado = r.lado || 'd';
    if (!vistas.some((v) => v.k === r.k && v.lado === lado)) vistas.push({ ...r, lado });
  });
  const id = 'dor3d-' + ++dor3dSeq;
  const semLado = regs.some((r) => r.semLado);
  setTimeout(() => dor3dMontar(id, vistas), 0);
  return `<div class="card dor3d-card" style="margin-top:12px">${tit}
    ${vistas.length > 1 ? `<div class="chips dor3d-chips" id="${id}-chips">${vistas.map((v, i) => `<button type="button" class="chip${i ? '' : ' on'}" data-i="${i}">${esc(v.semLado ? v.nome : v.rotulo)}</button>`).join('')}</div>` : ''}
    <div class="c3d-vp dor3d-vp" id="${id}"><div class="c3d-carga"><span class="c3d-spin"></span><span class="small muted">Carregando o Corpo 3D</span></div><div class="c3d-rot" hidden></div></div>
    <p class="small" style="margin-top:8px"><span class="dor3d-pt"></span>${quem === 'aluno' ? 'Em azul, as estruturas da região onde você marcou a dor' : 'Em azul, as estruturas da região onde o aluno marcou a dor'}: <b class="dor3d-nome">${esc(vistas[0].semLado ? vistas[0].nome : vistas[0].rotulo)}</b>. Isso mostra a região, não qual estrutura está doendo.${semLado ? ' O lado não foi informado.' : ''}</p>
    <p class="tiny dim dor3d-est" style="margin-top:4px">Gire com um dedo, aproxime com dois e toque numa estrutura para ver o nome.</p>
    ${quem === 'aluno' ? '<p class="tiny dim" style="margin-top:4px">Se a dor continuar nos próximos treinos, avise o seu treinador.</p>' : ''}
    <div class="dor3d-exs"></div>
    <a class="btn ghost sm c3d-bt" id="${id}-abrir" href="${c3dRotaDor(vistas[0].k + '_' + vistas[0].lado)}" style="margin-top:10px">${C3D_IC}Abrir no Corpo 3D</a>
  </div>`;
}

async function dor3dMontar(id, vistas, tentativa = 0) {
  const vp = document.getElementById(id);
  if (!vp) {
    if (tentativa < 40) setTimeout(() => dor3dMontar(id, vistas, tentativa + 1), 50);
    return;
  }
  // só carrega o modelo quando o cartão aparece na tela (economiza dados e bateria)
  if (!vp.dataset.visto && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        io.disconnect();
        vp.dataset.visto = '1';
        dor3dMontar(id, vistas);
      }
    });
    io.observe(vp);
    return;
  }
  const card = vp.closest('.dor3d-card'),
    rot = vp.querySelector('.c3d-rot');
  const carga = () => {
    vp.querySelectorAll('canvas').forEach((c) => c.remove());
    vp.querySelector('.c3d-carga') ||
      vp.insertAdjacentHTML(
        'afterbegin',
        '<div class="c3d-carga"><span class="c3d-spin"></span><span class="small muted">Carregando o Corpo 3D</span></div>',
      );
  };
  let atual = -1,
    carregando = false;
  const mostrar = async (i) => {
    if (i === atual || carregando) return; // uma região de cada vez
    atual = i;
    carregando = true;
    const v = vistas[i];
    const [reg, alvo] = C3D_DOR[v.k];
    const lado = v.lado === 'e' && !C3D_REG[reg].bi ? 'e' : 'd';
    carga();
    card.querySelector('.dor3d-nome').textContent = v.semLado ? v.nome : v.rotulo;
    card.querySelector('.c3d-bt').href = c3dRotaDor(v.k + '_' + v.lado);
    card.querySelectorAll('.dor3d-chips .chip').forEach((b) => b.classList.toggle('on', +b.dataset.i === i));
    let cena;
    try {
      cena = await c3dCena(vp, reg, lado, C3D_DOR_ATRAS.includes(v.k), { cor: DOR3D_AZUL });
    } catch (e) {
      console.error(e);
      carregando = false;
      const c = vp.querySelector('.c3d-carga');
      if (c)
        c.innerHTML = `<span class="small muted" style="text-align:center;padding:0 20px">${e && e.message === 'sem-webgl' ? 'Este aparelho não consegue mostrar 3D.' : 'Não foi possível carregar o Corpo 3D. Confira a internet.'}</span>`;
      return;
    }
    carregando = false;
    if (!vp.isConnected) return;
    const c = vp.querySelector('.c3d-carga');
    if (c) c.remove();
    cena.aoRotulo = (txt, x, y) => {
      rot.hidden = !txt;
      if (txt) {
        rot.textContent = txt;
        rot.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-130%)`;
      }
    };
    cena.aoTocar = (m) => {
      const est = card.querySelector('.dor3d-est');
      if (m) est.textContent = c3dNome(m.userData.nx) + (c3dFunc(m.userData.nx) ? ': ' + c3dFunc(m.userData.nx) : '');
      else cena.condicao(alvo);
    };
    cena.condicao(alvo);
    dor3dExsHTML(card, v, lado, cena, alvo);
  };
  card.querySelectorAll('.dor3d-chips .chip').forEach((b) => (b.onclick = () => mostrar(+b.dataset.i)));
  mostrar(0);
}

// lista de exercícios no cartão: tocar mostra no 3D os músculos que o exercício trabalha
function dor3dExsHTML(card, v, lado, cena, alvo) {
  const box = card.querySelector('.dor3d-exs');
  const ex = dor3dExercicios(v.k);
  const aluno = !S.staff;
  if (!ex.itens.length) {
    box.innerHTML = `<p class="small muted" style="margin-top:12px">${aluno ? 'Converse com o seu treinador sobre exercícios para essa região.' : 'Não há exercícios cadastrados no Corpo 3D para essa região.'}</p>`;
    return;
  }
  const [reg] = C3D_DOR[v.k];
  // a condição de cada exercício só aparece quando muda entre eles (senão já está no texto acima)
  const todasIguais = ex.itens.every((e) => e.para.join() === ex.itens[0].para.join());
  box.innerHTML = `<p class="sec-lbl" style="margin-top:14px">${ex.tipo === 'cond' ? 'Exercícios que costumam ajudar' : 'Exercícios que fortalecem essa região'}</p>
    <p class="tiny dim" style="margin:-2px 0 8px">${
      ex.tipo === 'cond'
        ? `Fortalecimento indicado nas condições mais comuns dessa região em quem corre: ${esc(ex.conds.map((c) => c.t).join(', '))}.`
        : 'Fortalecem os músculos da região. Não são tratamento.'
    } ${aluno ? 'Converse com o seu treinador antes de incluir no treino. Ele ajusta carga e quantidade.' : 'Ajuste carga e quantidade ao momento do aluno.'}</p>
    <div class="stack">${ex.itens
      .map(
        (e) =>
          `<button type="button" class="list-item dor3d-x" data-x="${e.id}" data-r="${e.r}"><span class="ativ-ic">${C3D_IC}</span><div class="grow"><b>${esc(e.t)}</b>${e.para.length && !todasIguais ? `<div class="small muted">${esc(e.para.join(' · '))}</div>` : ''}</div><span class="small muted">${e.r === reg ? 'ver no 3D' : 'abrir'}</span></button>`,
      )
      .join('')}</div>
    <button type="button" class="link-btn small dor3d-volta" hidden style="margin-top:8px">Mostrar de novo a região da dor</button>
    ${
      ex.alertas.length
        ? `<div class="c3d-alerta" style="margin-top:12px"><b>Procure um profissional de saúde se tiver</b><ul>${ex.alertas.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>`
        : ''
    }`;
  const volta = box.querySelector('.dor3d-volta');
  box.querySelectorAll('.dor3d-x').forEach(
    (b) =>
      (b.onclick = () => {
        const id = b.dataset.x;
        // exercício de outra região: abre o Corpo 3D completo nele
        if (b.dataset.r !== reg) return (location.hash = `#/corpo3d/${b.dataset.r}/${lado}/x-${id}`);
        box.querySelectorAll('.dor3d-x').forEach((x) => x.classList.toggle('on', x === b));
        cena.exercicio(C3D_EX[id].m);
        card.querySelector('.dor3d-est').textContent =
          `${C3D_EX[id].t}: em destaque, os músculos que o exercício trabalha.`;
        volta.hidden = false;
        card.querySelector('.dor3d-vp').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }),
  );
  volta.onclick = () => {
    box.querySelectorAll('.dor3d-x').forEach((x) => x.classList.remove('on'));
    cena.condicao(alvo);
    card.querySelector('.dor3d-est').textContent =
      'Gire com um dedo, aproxime com dois e toque numa estrutura para ver o nome.';
    volta.hidden = true;
  };
}

/* ---------- treinos de força: a etiqueta "Dor" abre o boneco numa janela ---------- */
// (numa lista de treinos, um boneco por item pesaria o celular)
function dor3dTagHTML(texto, alunoId) {
  const tx = `Dor${texto ? ': ' + esc(texto) : ''}`;
  if (!dorRegioes(texto).length) return `<span class="tag warn">${tx}</span>`;
  return `<button type="button" class="tag warn dor3d-abrir" data-dor3d-t="${esc(texto || '')}" data-dor3d-a="${esc(alunoId || '')}">${tx} · ver em 3D</button>`;
}
document.addEventListener(
  'click',
  async (e) => {
    const b = e.target.closest && e.target.closest('.dor3d-abrir');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation(); // não abre o histórico nem a conversa do cartão do treino
    const texto = b.dataset.dor3dT,
      id = b.dataset.dor3dA;
    let sexo = S.me && (!S.staff || id === S.user.id) ? S.me.sexo : null;
    if (S.staff && id && id !== S.user.id) {
      const { data } = await sb
        .from('nx_membros')
        .select('sexo')
        .eq('org_id', S.org.id)
        .eq('user_id', id)
        .maybeSingle()
        .then(
          (r) => r,
          () => ({ data: null }),
        );
      sexo = (data || {}).sexo;
    }
    openSheet(`<div class="h2">Treino de força</div>${dor3dCardHTML(texto, sexo, S.staff ? 'equipe' : 'aluno')}`);
  },
  true,
);
