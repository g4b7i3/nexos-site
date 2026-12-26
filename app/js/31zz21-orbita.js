/* ===== Layout Órbita (em teste) =====
   Uma camada por cima das telas que já existem: nada é refeito, então tudo o que a Hoje e o Mais têm continua lá.
   Liga só para as contas da lista abaixo; para o resto do app nada muda. */
const ORBITA_IDS = ['9a921ee2-7964-4a2b-aaa7-cb3d65fd38b8'];
const ORBITA_IC = {
  planilha: '<path d="M4 6h16v14H4zM4 10h16M9 3v4M15 3v4"/>',
  camera: '<path d="M4 8h4l2-2h4l2 2h4v11H4z"/><circle cx="12" cy="13.5" r="3"/>',
  agua: '<path d="M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z"/>',
  conversa: '<path d="M4 5h16v11H9l-5 4z"/>',
  destaque: '<path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6-5.300-3-5.300 3 1.100-6L3.400 9.400l6-.8z"/>',
  treino: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  saude: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  mob: '<circle cx="12" cy="5" r="2"/><path d="M5 10h14M12 10v5M12 15l-4 6M12 15l4 6"/>',
  lazer: '<path d="M4 5h16v12H4zM10 8l5 3-5 3z"/>',
  conta: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 5-6 8-6s7 1 8 6"/>',
};
const orbitaSvg = (d) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const orbitaPolar = (cx, cy, r, g) => [cx + r * Math.cos((g * Math.PI) / 180), cy + r * Math.sin((g * Math.PI) / 180)];

function orbitaOn() {
  return !!(S.user && !S.staff && !S.espiar && ORBITA_IDS.includes(S.user.id));
}
// liga ou desliga a camada; o layout novo vale só no tema padrão da Nexos (escuro, sem época do ano)
function orbitaAplicar() {
  const de = document.documentElement,
    on = orbitaOn();
  if (on) {
    const mudou = de.dataset.layout !== 'orbita';
    de.dataset.layout = 'orbita';
    de.dataset.tema = 'escuro';
    delete de.dataset.paleta;
    delete de.dataset.estilo;
    if (mudou) sazonalAplicar();
  } else if (de.dataset.layout) {
    delete de.dataset.layout;
    sazonalAplicar();
  }
  return on;
}
// barra de baixo: uma bolha desliza até a aba aberta e abre um recorte na barra
function orbitaDock() {
  if (!orbitaAplicar() || $dock.hidden) return;
  const on = [...$dock.querySelectorAll('a.on')].find((a) => a.offsetWidth && !a.classList.contains('dock-eu'));
  const bol = document.createElement('span');
  bol.className = 'ob-bol';
  bol.setAttribute('aria-hidden', 'true');
  if (on) {
    bol.innerHTML = on.querySelector('svg') ? on.querySelector('svg').outerHTML : '';
    $dock.style.setProperty('--ox', on.offsetLeft + on.offsetWidth / 2 + 'px');
  } else {
    bol.hidden = true;
    $dock.style.setProperty('--ox', '-90px');
  }
  $dock.appendChild(bol);
}
// Hoje: disco do treino com atalhos em órbita e os próximos dias em degraus
function orbitaHoje(x) {
  if (!orbitaOn()) return;
  const hero = $app.querySelector('.hoje-hero');
  if (!hero || $app.querySelector('.ob-orb')) return;
  const corr = x.corrDoDia[0],
    feitoC = corr && x.corrSem.find((c) => c.plano_id === corr.id);
  let rot = 'treino de hoje',
    tit = 'Dia livre',
    sub = 'sem treino marcado',
    acao = '',
    alvo = '';
  if (corr) {
    tit = corr.titulo || nomeTipo(corr.tipo);
    sub = corr.distancia_km ? `${f1(+corr.distancia_km)} km` : corr.duracao_min ? `${corr.duracao_min} min` : 'corrida';
    acao = feitoC ? 'Feito' : 'Ver treino';
    alvo = '.corr-home';
  } else if (x.prox) {
    tit = x.prox.titulo || 'Musculação';
    sub = 'musculação';
    acao = 'Abrir';
    alvo = '.wcard';
  } else if (x.descanso) {
    rot = 'hoje';
    tit = 'Descanso';
    sub = 'recuperar também é treino';
  }
  // anel: dias desta semana com atividade, de 7
  const dias = new Set([
    ...x.corrSem.map((c) => isoDia(c.data)),
    ...x.sessoes.filter((s) => isoDia(s.iniciado_em) >= isoDia(inicioSemana())).map((s) => isoDia(s.iniciado_em)),
  ]).size;
  const seg = Array.from({ length: 7 }, (_, i) => {
    const [x0, y0] = orbitaPolar(120, 120, 108, -90 + i * (360 / 7) + 4),
      [x1, y1] = orbitaPolar(120, 120, 108, -90 + (i + 1) * (360 / 7) - 4);
    return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)}A108 108 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${i < dias ? 'var(--p1)' : 'rgba(255,255,255,.12)'}" stroke-width="10" stroke-linecap="round" fill="none"/>`;
  }).join('');
  const sats = [
    ['planilha', 'Planilha', '#/planilha', -48],
    ['camera', 'Câmera', '#/camera', -16],
    ['agua', 'Água', '#/agua', 16],
    ['conversa', 'Treinador', '#/conversa', 48],
  ]
    .map(([ic, n, href, g]) => {
      const [sx, sy] = orbitaPolar(120, 150, 158, g);
      return `<a class="ob-sat" href="${href}" style="left:${sx.toFixed(0)}px;top:${sy.toFixed(0)}px">${orbitaSvg(ORBITA_IC[ic])}${n}</a>`;
    })
    .join('');
  hero.insertAdjacentHTML(
    'afterend',
    `<section class="ob-orb" aria-label="Treino de hoje"><div class="ob-trilho"></div>
      <button type="button" class="ob-disco" id="ob-disco"><svg viewBox="0 0 240 240" aria-hidden="true">${seg}</svg>
        <span class="ob-c"><small>${rot}</small><b>${esc(tit)}</b><small>${esc(sub)}</small>${acao ? `<i>${acao}</i>` : ''}</span></button>
      ${sats}<span class="ob-sem">${dias} de 7 dias ativos nesta semana</span></section>`,
  );
  document.getElementById('ob-disco').onclick = () => {
    const el = alvo && $app.querySelector(alvo);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  // próximos 7 dias, um degrau por dia
  const DS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const deg = Array.from({ length: 7 }, (_, i) => {
    const d = isoDia(Date.now() + i * 864e5),
      ps = x.planoSem.filter((p) => p.data === d),
      p = ps.find((q) => !semCorrida(q)) || ps[0];
    const t = p ? (p.tipo === 'folga' ? 'Descanso' : p.titulo || nomeTipo(p.tipo)) : 'Sem treino marcado';
    const s = p && p.distancia_km ? `${f1(+p.distancia_km)} km` : p && p.duracao_min ? `${p.duracao_min} min` : '';
    const feito = p && x.corrSem.find((c) => c.plano_id === p.id);
    return `<a href="#/planilha" class="ob-dg${i === 0 ? ' hoje' : ''}" style="width:${100 - i * 5}%"><span class="ob-dd">${i === 0 ? 'hoje' : DS[new Date(d + 'T12:00:00').getDay()]}</span><span class="ob-dt"><b>${esc(t)}</b>${s ? `<small>${s}</small>` : ''}</span>${feito ? '<span class="ob-ds">feito</span>' : ''}</a>`;
  }).join('');
  const rec = document.getElementById('rec-box');
  if (rec)
    rec.insertAdjacentHTML('beforebegin', `<p class="sec-lbl">Próximos dias</p><div class="ob-deg">${deg}</div>`);
}
// Mais: os setores em arco ao redor do símbolo; cada toque mostra os cards daquele setor
function orbitaMais() {
  if (!orbitaOn() || $app.querySelector('.ob-arco')) return;
  const grupos = [{ n: 'Destaques', ic: 'destaque', nos: [] }];
  const IC = { treino: 'treino', saúde: 'saude', alongamento: 'mob', entretenimento: 'lazer', conta: 'conta' };
  let ancora = null;
  [...$app.children].forEach((el) => {
    if (el.matches('.eyebrow, h1, .busca-campo')) return;
    if (el.matches('p.sec-lbl')) {
      const nome = el.textContent.trim();
      el.hidden = true;
      // a Ajuda (tour) fica junto da Conta
      if (/^ajuda$/i.test(nome) && grupos.length > 1) return;
      const k = Object.keys(IC).find((c) => nome.toLowerCase().startsWith(c));
      grupos.push({ n: nome, ic: IC[k] || 'destaque', nos: [] });
      return;
    }
    if (!ancora) ancora = el;
    grupos[grupos.length - 1].nos.push(el);
  });
  const vivos = grupos.filter((g) => g.nos.some((n) => n.tagName === 'A' || n.querySelector('a, button')));
  if (vivos.length < 2 || !ancora) return;
  let sel = 0;
  try {
    sel = Math.min(vivos.length - 1, +sessionStorage.getItem('nx-orbita-setor') || 0);
  } catch {}
  const passo = Math.min(26, 124 / (vivos.length - 1)),
    ini = (-passo * (vivos.length - 1)) / 2;
  const arco = document.createElement('section');
  arco.className = 'ob-arco';
  arco.setAttribute('aria-label', 'Setores');
  arco.innerHTML =
    `<div class="ob-sol"><div><img src="icons/simbolo.svg" alt=""><small>setor</small><b id="ob-sol-n"></b></div></div>` +
    vivos
      .map((g, i) => {
        const [px, py] = orbitaPolar(14, 190, 190, ini + i * passo);
        return `<button type="button" class="ob-pla" data-g="${i}" style="left:${px.toFixed(0)}px;top:${py.toFixed(0)}px"><span>${orbitaSvg(ORBITA_IC[g.ic])}</span><em>${esc(g.n)}</em></button>`;
      })
      .join('');
  ancora.before(arco);
  vivos.forEach((g, i) => {
    const cx = document.createElement('div');
    cx.className = 'ob-grupo';
    cx.dataset.g = i;
    arco.after(cx);
    g.nos.forEach((n) => cx.appendChild(n));
    g.cx = cx;
  });
  // a ordem na tela segue a do arco
  vivos.forEach((g) => $app.appendChild(g.cx));
  grupos.filter((g) => !vivos.includes(g)).forEach((g) => g.nos.forEach((n) => (n.hidden = true)));
  const pinta = () => {
    vivos.forEach((g, i) => (g.cx.hidden = i !== sel));
    arco.querySelectorAll('.ob-pla').forEach((b, i) => b.setAttribute('aria-pressed', i === sel));
    document.getElementById('ob-sol-n').textContent = vivos[sel].n;
  };
  arco.addEventListener('click', (e) => {
    const b = e.target.closest('.ob-pla');
    if (!b) return;
    sel = +b.dataset.g;
    try {
      sessionStorage.setItem('nx-orbita-setor', sel);
    } catch {}
    pinta();
  });
  pinta();
}
