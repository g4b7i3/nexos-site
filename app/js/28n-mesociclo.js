/* ---------- mesociclo planejado (tabela por semana) ----------
   O treinador monta as semanas de uma vez: séries, repetições mínima e máxima, cadência, descanso, nome e observações.
   A tabela mostra o volume e a intensidade de cada semana antes de o aluno treinar, para ajustar a periodização (uma
   semana forte demais, uma de competição mais leve). As contas ficam em 10-evolucao-forca.js (mediaReps,
   intensidadeRM, volumeMicro, prescMicro) e têm teste em scripts/testes/forca.test.js. */

// modelo de 10 semanas que a equipe usa (ondulado: volume e intensidade alternam, com picos nas semanas 7 e 10)
const MESO_MODELO = [
  [2, 15, 18],
  [3, 10, 12],
  [3, 12, 15],
  [4, 8, 10],
  [4, 12, 15],
  [3, 15, 18],
  [3, 6, 8],
  [3, 10, 12],
  [3, 15, 18],
  [4, 6, 8],
].map(([series, reps_min, reps_max]) => ({ series, reps_min, reps_max, cadencia: '3-1-2-0', descanso_seg: 120 }));

/** resumo da semana na página de força do aluno (treinador) */
function mesoResumoHTML(alunoId, info) {
  const link = `#/aluno/${alunoId}/meso`;
  if (!info || info.fase !== 'micro' || !info.micro)
    return `<a class="meso-cta" href="${link}"><b>Planejar mesociclo</b><span>Tabela por semana com séries, repetições, cadência e descanso. Mostra o volume e a intensidade antes do treino.</span></a>`;
  const p = prescMicro(info.micro);
  if (!p) return '';
  return `<a class="meso-res-card" href="${link}"><span class="tiny dim">${esc(info.micro.nome || `Semana ${info.k} de ${info.n} do mesociclo`)}</span>
    <b>${p.series} × ${esc(p.reps)}</b>
    <span class="small">${[p.cad ? `cadência ${esc(p.cad)}` : '', p.desc != null ? `descanso ${p.desc} s` : '', `intensidade cerca de ${p.pct}%`].filter(Boolean).join(' · ')}</span>
    ${info.micro.obs ? `<span class="small muted">${esc(info.micro.obs)}</span>` : ''}
    <span class="link-btn small">Abrir a tabela do mesociclo</span></a>`;
}

/** exercícios com peso nos treinos ativos do aluno (os que seguem a tabela e entram no volume) */
async function exComCargaDoAluno(alunoId) {
  const { data } = await sb
    .from('nx_treinos')
    .select(
      'id,ativo,nx_treino_itens(id,series,repeticoes,series_det,extra,nx_exercicios(nome,grupo,categoria,equipamento))',
    )
    .eq('aluno_id', alunoId)
    .eq('org_id', S.org.id)
    .eq('ativo', true);
  return (data || []).flatMap((t) => (t.nx_treino_itens || []).filter((it) => !semCarga(it) && !seriesMontadas(it)))
    .length;
}

async function staffMeso(alunoId) {
  loading();
  const hojeSeg = isoDia(inicioSemana());
  const [{ data: m }, { data: salvas }, nEx] = await Promise.all([
    sb.from('nx_membros').select('nome').eq('org_id', S.org.id).eq('user_id', alunoId).maybeSingle(),
    sb
      .from('nx_forca_micro')
      .select('semana,series,reps_min,reps_max,cadencia,descanso_seg,nome,obs')
      .eq('aluno_id', alunoId)
      .gte('semana', somaDias(hojeSeg, -7 * 26))
      .order('semana'),
    exComCargaDoAluno(alunoId).catch(() => 0),
  ]);
  const antigas = (salvas || []).map((r) => r.semana);
  // começa no bloco que ainda não terminou (o mais recente); sem tabela, na semana que vem
  let ini = somaDias(hojeSeg, 7);
  let n = 1; // tabela nova: monta a semana 1 e duplica
  if (antigas.length) {
    const fimUlt = antigas[antigas.length - 1];
    let w = fimUlt;
    while (antigas.includes(somaDias(w, -7))) w = somaDias(w, -7);
    ini = w;
    n = Math.max(1, Math.round((Date.parse(fimUlt) - Date.parse(ini)) / (7 * 864e5)) + 1);
  }
  const porSemana = Object.fromEntries((salvas || []).map((r) => [r.semana, r]));
  const vazio = () => ({ series: '', reps_min: '', reps_max: '', cadencia: '', descanso_seg: '', nome: '', obs: '' });
  let linhas = Array.from({ length: n }, (_, i) => ({ ...vazio(), ...(porSemana[somaDias(ini, 7 * i)] || {}) }));
  linhas.forEach((l) => delete l.semana);

  const num = (v) => (String(v ?? '').trim() === '' ? null : Number(v));
  const doRow = (l) => ({
    series: num(l.series),
    reps_min: num(l.reps_min),
    reps_max: num(l.reps_max) ?? num(l.reps_min),
    cadencia: String(l.cadencia || '').trim() || null,
    descanso_seg: num(l.descanso_seg),
  });
  const vaziaL = (l) => ['series', 'reps_min', 'reps_max'].every((k) => String(l[k] ?? '').trim() === '');
  const calc = (l) => {
    const r = doRow(l);
    if (!microValido(r)) return null;
    return { pct: intensidadeRM(mediaReps(r)), vol: volumeMicro(r, nEx), media: mediaReps(r) };
  };
  const opcoesIni = () => {
    const out = [];
    for (let i = -8; i <= 26; i++) out.push(somaDias(hojeSeg, 7 * i));
    if (!out.includes(ini)) out.unshift(ini);
    return out
      .map(
        (w) =>
          `<option value="${w}" ${w === ini ? 'selected' : ''}>${diaMes(dia(w))}${w === hojeSeg ? ' (esta semana)' : w === somaDias(hojeSeg, 7) ? ' (semana que vem)' : ''}</option>`,
      )
      .join('');
  };
  const grafico = () => {
    const cs = linhas.map(calc);
    const vmax = Math.max(1, ...cs.map((c) => (c ? c.vol : 0)));
    const W = 320,
      H = 120,
      pad = 18,
      bw = (W - pad * 2) / Math.max(1, linhas.length);
    const yI = (p) => H - pad - ((p - 50) / 45) * (H - pad * 2);
    const pts = cs.map((c, i) => (c ? [pad + bw * i + bw / 2, yI(Math.min(95, Math.max(50, c.pct)))] : null));
    const linha = pts
      .filter(Boolean)
      .map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`)
      .join(' ');
    return `<svg viewBox="0 0 ${W} ${H}" class="meso-graf" role="img" aria-label="Volume e intensidade por semana">
      ${cs
        .map((c, i) =>
          c
            ? `<rect x="${(pad + bw * i + bw * 0.18).toFixed(1)}" y="${(H - pad - (c.vol / vmax) * (H - pad * 2)).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${((c.vol / vmax) * (H - pad * 2)).toFixed(1)}" rx="2" class="mg-v"/>`
            : '',
        )
        .join('')}
      ${linha ? `<path d="${linha}" class="mg-i"/>` : ''}
      ${pts.map((p) => (p ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" class="mg-ip"/>` : '')).join('')}
      ${linhas.map((_, i) => `<text x="${(pad + bw * i + bw / 2).toFixed(1)}" y="${H - 4}" class="mg-t">${i + 1}</text>`).join('')}
    </svg><div class="meso-leg"><span><i class="lv"></i>Volume</span><span><i class="li"></i>Intensidade (50 a 95%)</span></div>
    <table class="meso-tab"><thead><tr><th>Sem.</th><th>Séries × reps</th><th>Int.</th><th>Volume</th></tr></thead><tbody>${linhas
      .map((l, i) => {
        const c = cs[i];
        return `<tr><td>${i + 1}</td><td>${c ? `${l.series} × ${l.reps_min}${+l.reps_max !== +l.reps_min ? `–${l.reps_max}` : ''}` : '<span class="dim">sem plano</span>'}</td><td>${c ? c.pct + '%' : ''}</td><td>${c ? c.vol : ''}</td></tr>`;
      })
      .join('')}</tbody></table>`;
  };
  const resTxt = (l) => {
    const c = calc(l);
    if (!c) return vaziaL(l) ? 'Sem plano: vale a fase ou o que está escrito' : 'Confira séries e repetições';
    return `Intensidade <b>${c.pct}%</b> · Volume <b>${c.vol}</b>`;
  };
  const linhaHTML = (l, i) => {
    const w = somaDias(ini, 7 * i);
    const c = calc(l);
    const atual = w === hojeSeg;
    return `<div class="meso-sem ${atual ? 'atual' : ''}" data-i="${i}">
      <div class="meso-h"><div class="meso-ht"><b>${esc(l.nome || `Semana ${i + 1}`)}</b><span class="tiny dim">${diaMes(dia(w))} a ${diaMes(dia(somaDias(w, 6)))}${atual ? ' · esta semana' : ''}</span></div>
        <div class="meso-acoes"><button type="button" class="btn ghost sm" data-dup="${i}" aria-label="Duplicar a semana ${i + 1}">Duplicar</button>${linhas.length > 1 ? `<button type="button" class="icon-btn sm" data-tira="${i}" aria-label="Tirar a semana ${i + 1}">×</button>` : ''}</div></div>
      <div class="meso-g">
        <label class="c2"><span>Séries</span><input class="input" inputmode="numeric" data-k="series" value="${esc(l.series ?? '')}"></label>
        <label class="c2"><span>Reps mín.</span><input class="input" inputmode="numeric" data-k="reps_min" value="${esc(l.reps_min ?? '')}"></label>
        <label class="c2"><span>Reps máx.</span><input class="input" inputmode="numeric" data-k="reps_max" value="${esc(l.reps_max ?? '')}"></label>
        <label class="c3"><span>Cadência</span><input class="input" data-k="cadencia" placeholder="3-1-2-0" value="${esc(l.cadencia ?? '')}"></label>
        <label class="c3"><span>Descanso (s)</span><input class="input" inputmode="numeric" data-k="descanso_seg" value="${esc(l.descanso_seg ?? '')}"></label>
      </div>
      <div class="meso-bar"><i style="width:${c ? Math.max(0, Math.min(100, ((c.pct - 50) / 45) * 100)) : 0}%"></i></div>
      <p class="small meso-r">${resTxt(l)}</p>
      <details class="meso-mais" ${l.nome || l.obs ? 'open' : ''}><summary class="small">Nome e observações da semana</summary>
        <label class="field"><span>Nome</span><input class="input" data-k="nome" maxlength="60" placeholder="Semana ${i + 1}" value="${esc(l.nome ?? '')}"></label>
        <label class="field"><span>Observações (o aluno vê no treino)</span><textarea class="textarea" data-k="obs" maxlength="500" placeholder="Ex.: semana de competição, cargas mais leves">${esc(l.obs ?? '')}</textarea></label>
      </details>
    </div>`;
  };
  const draw = () => {
    $app.innerHTML = `
      <a class="back" href="#/aluno/${alunoId}/forca">${I.back} ${esc((m && m.nome) || 'Aluno')}</a>
      <p class="eyebrow">Força</p><h1 class="h1" style="margin-top:2px">Mesociclo planejado</h1>
      <p class="small muted" style="margin-top:6px">Monte as semanas uma vez. Ao salvar, elas já ficam liberadas e mudam sozinhas a cada semana. Séries, repetições, cadência e descanso valem para todos os exercícios com peso da semana. Mobilidade, core, pliometria e exercícios por tempo seguem como estão escritos.</p>
      <div class="card" style="margin-top:12px">
        <div class="meso-top">
          <label class="field"><span>Começa na semana de</span><select class="input" id="ms-ini">${opcoesIni()}</select></label>
          <div class="meso-ex"><span class="tiny dim">Exercícios com peso</span><b>${nEx}</b><span class="tiny dim">nos treinos ativos</span></div>
        </div>
        <div id="ms-graf">${grafico()}</div>
        <p class="tiny dim">Volume = séries × repetições médias × exercícios com peso. Intensidade = % da força máxima pelas repetições médias, a mesma conta do máximo estimado do app. É uma referência para planejar; a carga de cada aluno sai do desempenho dele.</p>
        <div class="meso-qtd"><span class="small" style="font-weight:700">Quantas semanas</span><div class="meso-qtd-b">${[
          4, 6, 8, 10, 12, 16,
        ]
          .map((q) => `<button type="button" class="${linhas.length === q ? 'on' : ''}" data-qtd="${q}">${q}</button>`)
          .join(
            '',
          )}</div><p class="tiny dim">Para mais semanas, a última preenchida é duplicada. Depois é só ajustar cada uma.</p></div>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">
          <button type="button" class="btn ghost sm" id="ms-modelo">Usar o modelo de 10 semanas</button>
          <button type="button" class="btn ghost sm" id="ms-copiar">Repetir cadência e descanso da semana 1</button>
        </div>
      </div>
      <div class="meso-lista">${linhas.map(linhaHTML).join('')}</div>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin:12px 0">
        <button type="button" class="btn ghost sm" id="ms-mais">Adicionar semana (cópia da última)</button>
        ${linhas.length > 1 ? '<button type="button" class="btn ghost sm" id="ms-menos">Tirar a última semana</button>' : ''}
      </div>
      <button type="button" class="btn block" id="ms-salvar">Salvar mesociclo</button>
      ${antigas.length ? '<button type="button" class="link-btn small" id="ms-apagar" style="margin:14px auto 0;display:block">Apagar o mesociclo</button>' : ''}
      <div style="height:24px"></div>`;
    ligar();
  };
  const atualizaLinha = (box, i) => {
    const l = linhas[i];
    const c = calc(l);
    box.querySelector('.meso-r').innerHTML = resTxt(l);
    box.querySelector('.meso-bar i').style.width = `${c ? Math.max(0, Math.min(100, ((c.pct - 50) / 45) * 100)) : 0}%`;
    document.getElementById('ms-graf').innerHTML = grafico();
  };
  const ligar = () => {
    $app.querySelectorAll('.meso-sem').forEach((box) => {
      const i = +box.dataset.i;
      box.querySelectorAll('[data-k]').forEach((inp) => {
        inp.oninput = () => {
          linhas[i][inp.dataset.k] = inp.value;
          atualizaLinha(box, i);
        };
      });
    });
    const ultimaCheia = () => [...linhas].reverse().find((l) => !vaziaL(l)) || vazio();
    $app.querySelectorAll('[data-dup]').forEach(
      (b) =>
        (b.onclick = () => {
          const i = +b.dataset.dup;
          linhas.splice(i + 1, 0, { ...linhas[i], nome: '' });
          draw();
          const nova = $app.querySelector(`.meso-sem[data-i="${i + 1}"]`);
          if (nova) nova.scrollIntoView({ block: 'center' });
          toast(`Semana ${i + 1} duplicada. As seguintes passaram uma semana para a frente.`);
        }),
    );
    $app.querySelectorAll('[data-tira]').forEach(
      (b) =>
        (b.onclick = () => {
          linhas.splice(+b.dataset.tira, 1);
          draw();
        }),
    );
    $app.querySelectorAll('[data-qtd]').forEach(
      (b) =>
        (b.onclick = () => {
          const q = +b.dataset.qtd;
          if (q < linhas.length) {
            const somem = linhas.slice(q).filter((l) => !vaziaL(l)).length;
            if (somem && !confirm(`Tirar as últimas ${linhas.length - q} semanas (${somem} preenchida(s))?`)) return;
            linhas = linhas.slice(0, q);
          } else while (linhas.length < q) linhas.push(vazio());
          // semanas vazias depois da última preenchida viram cópia dela (como duplicar o microciclo)
          let modelo = null;
          linhas = linhas.map((l) => {
            if (!vaziaL(l)) return (modelo = l);
            return modelo ? { ...modelo, nome: '', obs: '' } : l;
          });
          draw();
        }),
    );
    document.getElementById('ms-ini').onchange = (e) => {
      ini = e.target.value;
      draw();
    };
    document.getElementById('ms-modelo').onclick = () => {
      if (linhas.some((l) => !vaziaL(l)) && !confirm('Trocar as semanas preenchidas pelo modelo de 10 semanas?'))
        return;
      linhas = MESO_MODELO.map((x) => ({ ...vazio(), ...x }));
      draw();
    };
    document.getElementById('ms-copiar').onclick = () => {
      const a = linhas[0];
      linhas.forEach((l) => {
        if (!vaziaL(l) || l === a) Object.assign(l, { cadencia: a.cadencia, descanso_seg: a.descanso_seg });
      });
      draw();
    };
    document.getElementById('ms-mais').onclick = () => {
      linhas.push({ ...ultimaCheia(), nome: '', obs: '' });
      draw();
    };
    const menos = document.getElementById('ms-menos');
    if (menos)
      menos.onclick = () => {
        linhas.pop();
        draw();
      };
    const apagar = document.getElementById('ms-apagar');
    if (apagar)
      apagar.onclick = async () => {
        if (
          !confirm('Apagar o mesociclo deste aluno? As semanas voltam a seguir a fase ou o que está escrito no treino.')
        )
          return;
        const { error } = await sb.from('nx_forca_micro').delete().eq('aluno_id', alunoId).in('semana', antigas);
        if (error) return toast('Não foi possível apagar.', true);
        toast('Mesociclo apagado.');
        location.hash = `#/aluno/${alunoId}/forca`;
      };
    document.getElementById('ms-salvar').onclick = async (ev) => {
      const rows = [];
      for (let i = 0; i < linhas.length; i++) {
        const l = linhas[i];
        if (vaziaL(l)) continue;
        const r = doRow(l);
        if (!microValido(r)) {
          $app.querySelector(`.meso-sem[data-i="${i}"]`).scrollIntoView({ block: 'center' });
          return toast(`Semana ${i + 1}: séries de 1 a 10 e repetições mínima até a máxima (até 50).`, true);
        }
        if (r.descanso_seg != null && !(r.descanso_seg >= 0 && r.descanso_seg <= 900))
          return toast(`Semana ${i + 1}: descanso de 0 a 900 segundos.`, true);
        rows.push({
          org_id: S.org.id,
          aluno_id: alunoId,
          semana: somaDias(ini, 7 * i),
          ...r,
          cadencia: r.cadencia ? r.cadencia.slice(0, 20) : null,
          nome:
            String(l.nome || '')
              .trim()
              .slice(0, 60) || null,
          obs:
            String(l.obs || '')
              .trim()
              .slice(0, 500) || null,
          criado_por: S.user.id,
        });
      }
      const b = ev.currentTarget;
      b.disabled = true;
      const novas = new Set(rows.map((r) => r.semana));
      const sair = antigas.filter((w) => !novas.has(w));
      const r1 = sair.length
        ? await sb.from('nx_forca_micro').delete().eq('aluno_id', alunoId).in('semana', sair)
        : { error: null };
      const r2 = rows.length
        ? await sb.from('nx_forca_micro').upsert(rows, { onConflict: 'aluno_id,semana' })
        : { error: null };
      b.disabled = false;
      if (r1.error || r2.error) {
        console.error(r1.error || r2.error);
        return toast('Não foi possível salvar o mesociclo.', true);
      }
      // as semanas da tabela já ficam liberadas: o treinador monta uma vez e não precisa voltar toda semana
      if (rows.length) {
        const lib = rows
          .filter((r) => r.semana >= hojeSeg)
          .map((r) => ({ org_id: S.org.id, aluno_id: alunoId, semana: r.semana, liberado_por: S.user.id }));
        if (lib.length) {
          const { error: e3 } = await sb
            .from('nx_forca_semanas')
            .upsert(lib, { onConflict: 'aluno_id,semana', ignoreDuplicates: true });
          if (e3) console.error(e3);
          else if (lib.some((r) => r.semana === hojeSeg)) notificarAluno('planilha_forca', alunoId);
        }
      }
      toast(
        rows.length
          ? `Mesociclo salvo e liberado: ${rows.length} semana(s). O aluno vê cada semana na hora certa.`
          : 'Mesociclo vazio salvo.',
      );
      location.hash = `#/aluno/${alunoId}/forca`;
    };
  };
  draw();
}
