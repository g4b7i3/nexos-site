/* Demonstração do app (nexosperformanceesaude.com.br/demonstracao).
   Este arquivo só é carregado pela página /demonstracao/. Ele troca o servidor por um "servidor de mentira" que
   mora na memória do navegador: o app inteiro roda igual, com os dados fictícios de app/demo/dados.json, e nada é
   gravado nem enviado a lugar nenhum. Nenhuma conta real, nenhum dado de aluno. */
(function () {
  window.NX_DEMO = true;
  /* O que o app guarda no aparelho fica separado na demonstração (prefixo "demo:"): quem é aluno e abre a
     demonstração no mesmo celular não tem as preferências do app de verdade trocadas. */
  try {
    const P = Storage.prototype,
      g = P.getItem,
      st = P.setItem,
      rm = P.removeItem;
    P.getItem = function (k) {
      return g.call(this, 'demo:' + k);
    };
    P.setItem = function (k, v) {
      return st.call(this, 'demo:' + k, v);
    };
    P.removeItem = function (k) {
      return rm.call(this, 'demo:' + k);
    };
    // telas de primeira vez que não fazem sentido para o visitante
    [
      ['nx-tour', 'nao'],
      ['nx-apres-2027', '1'],
      ['nx-loja-visto', '1'],
      ['nx-retro-nexos-visto', '1'],
    ].forEach(([k, v]) => localStorage.getItem(k) == null && localStorage.setItem(k, v));
  } catch {}
  const DIA = 864e5;
  let DB = null,
    META = null;
  const rnd = (function () {
    let s = 20270101;
    return () => ((s = (s * 1664525 + 1013904223) % 4294967296), s / 4294967296);
  })();

  /* ----- datas: os dados foram tirados num domingo; tudo anda em semanas inteiras até a semana de hoje ----- */
  const ISO = /^\d{4}-\d\d-\d\d(T[\d:.]+(Z|[+-]\d\d:?\d\d)?)?$/;
  function deslocar(o, dias, chave) {
    if (Array.isArray(o)) return o.map((x) => deslocar(x, dias));
    if (o && typeof o === 'object') {
      for (const k in o) if (k !== 'nascimento' && k !== 'nx_orgs') o[k] = deslocar(o[k], dias, k);
      return o;
    }
    if (typeof o === 'string' && ISO.test(o)) {
      if (o.length === 10) {
        const d = new Date(o + 'T12:00:00Z');
        d.setUTCDate(d.getUTCDate() + dias);
        return d.toISOString().slice(0, 10);
      }
      return new Date(Date.parse(o) + dias * DIA).toISOString();
    }
    return o;
  }
  const hojeISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const pronto = fetch('/app/demo/dados.json')
    .then((r) => r.json())
    .then((S) => {
      META = { aluno: S.aluno, org: S.org, rpc: S.rpc || {} };
      const semanas = Math.floor((Date.parse(hojeISO() + 'T12:00:00Z') - Date.parse(S.hoje + 'T12:00:00Z')) / DIA / 7);
      DB = {};
      for (const k in S) if (Array.isArray(S[k])) DB[k] = deslocar(S[k], semanas * 7);
      const org = DB.nx_orgs[0];
      DB.nx_membros.forEach((m) => (m.nx_orgs = org));
      // resumo do mês já enviado pelo treinador (este mês e os dois anteriores) e a escolha do relatório já feita
      const mesDe = (n) => {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - n);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
      };
      const tr = (DB.nx_membros.find((m) => m.user_id === S.aluno) || {}).treinador_id;
      DB.nx_resumos = [0, 1, 2].map((n) => ({
        id: 'dr' + n,
        org_id: S.org,
        aluno_id: S.aluno,
        mes: mesDe(n),
        fortes:
          'Regularidade: você treinou em todas as semanas do mês.\nOs treinos leves ficaram dentro da faixa, que é o que constrói a base.\nO ritmo dos tiros ficou parelho do primeiro ao último.',
        melhorar:
          'Segurar o ritmo no primeiro quilômetro do longão.\nRegistrar o esforço percebido depois de cada treino.',
        metas:
          'Manter quatro corridas por semana.\nChegar ao longão de 12 km sem acelerar no começo.\nDois treinos de força por semana.',
        recado: null,
        dados: null,
        pdf_path: null,
        audio_path: null,
        audio_seg: null,
        criado_por: tr,
        enviado_em: new Date(Date.now() - n * 30 * DIA - 3600e3).toISOString(),
        criado_em: new Date(Date.now() - n * 30 * DIA - 7200e3).toISOString(),
        atualizado_em: new Date(Date.now() - n * 30 * DIA - 3600e3).toISOString(),
      }));
      DB.nx_relmes = [0, 1].map((n) => ({
        org_id: S.org,
        aluno_id: S.aluno,
        mes: mesDe(n),
        escolha: 'audio',
        escolhido_em: new Date(Date.now() - n * 30 * DIA - DIA).toISOString(),
      }));
    });

  /* ----- corridas fictícias: uma para cada treino da planilha das últimas 12 semanas, no ritmo das faixas ----- */
  let corridasFeitas = false;
  function gerarCorridas() {
    if (corridasFeitas || typeof perfilCorrida !== 'function') return;
    corridasFeitas = true;
    const eu = DB.nx_membros.find((m) => m.user_id === META.aluno);
    let paces = null;
    try {
      paces = perfilCorrida(eu).paces;
    } catch {}
    paces = paces || {
      leve: [400, 440],
      maratona: [360, 375],
      limiar: [335, 345],
      intervalado: [305, 315],
      tiros: [280, 295],
    };
    const meio = (z) => {
      const f = paces[z] || paces.leve;
      return f[0] + (f[1] - f[0]) * (0.3 + rnd() * 0.4);
    };
    const rec = () => paces.leve[1] * 1.12;
    const hoje = hojeISO(),
      de = new Date(Date.now() - 84 * DIA).toISOString().slice(0, 10);
    const FORA = ['folga', 'forca', 'bike', 'natacao', 'caminhada', 'alongamento', 'teste'];
    const lista = [];
    DB.nx_plano_corrida
      .filter((p) => p.data >= de && p.data < hoje && !FORA.includes(p.tipo) && p.liberado !== false)
      .forEach((p, i) => {
        if (i % 9 === 5) return; // um treino ou outro fica sem fazer, como na vida real
        const segs = []; // { d (metros), pace (s/km), volta: true = volta própria do relógio }
        const dist = (e, pace) =>
          e.med === 'km'
            ? e.v * 1000
            : e.med === 'm'
              ? e.v
              : e.med === 'min'
                ? ((e.v * 60) / pace) * 1000
                : e.med === 's'
                  ? (e.v / pace) * 1000
                  : 1000;
        const est = Array.isArray(p.estrutura) ? p.estrutura : [];
        est.forEach((e) => {
          if (!e) return;
          if (e.k === 'rep')
            for (let n = 0; n < (e.n || 1); n++)
              (e.passos || []).forEach((x) => {
                const pc = x.k === 'rc' || x.z === 'rec' ? rec() : meio(x.z || 'intervalado');
                segs.push({ d: dist(x, pc), pace: pc, volta: true });
              });
          else {
            const pc = meio(e.z && e.z !== 'rec' ? e.z : 'leve');
            segs.push({ d: dist(e, pc), pace: pc });
          }
        });
        if (!segs.length) {
          const pc = meio(p.tipo === 'ritmo' ? 'limiar' : 'leve');
          segs.push({
            d: p.distancia_km ? p.distancia_km * 1000 : (((p.duracao_min || 40) * 60) / pc) * 1000,
            pace: pc,
          });
        }
        // voltas do relógio: trecho contínuo vira uma volta por quilômetro; tiro e pausa têm volta própria
        const voltas = [];
        segs.forEach((s) => {
          if (s.volta) return voltas.push({ d: Math.round(s.d), seg: Math.round((s.d / 1000) * s.pace), fc: 0 });
          let falta = s.d;
          while (falta > 1) {
            const d = Math.min(1000, falta),
              pc = s.pace * (0.985 + rnd() * 0.03);
            voltas.push({ d: Math.round(d), seg: Math.round((d / 1000) * pc), fc: 0 });
            falta -= d;
          }
        });
        const total = voltas.reduce((a, v) => a + v.d, 0),
          tempo = voltas.reduce((a, v) => a + v.seg, 0);
        // parciais por quilômetro, andando pela linha do tempo das voltas
        const parciais = [];
        let km = 1,
          acD = 0,
          acT = 0,
          tKm = 0;
        voltas.forEach((v) => {
          let d = v.d;
          const pc = v.seg / v.d;
          while (acD + d >= km * 1000 - 0.5) {
            const usa = km * 1000 - acD;
            acT += usa * pc;
            parciais.push({ km, seg: Math.round(acT - tKm), fc: 0 });
            tKm = acT;
            acD += usa;
            d -= usa;
            km++;
          }
          acD += d;
          acT += d * pc;
        });
        if (total - (km - 1) * 1000 > 80)
          parciais.push({ km: Math.round(total / 10) / 100, seg: Math.round(acT - tKm), fc: 0, parcial: true });
        const forte =
          est.some((e) => e && e.k === 'rep') || ['ritmo', 'intervalado', 'tiros', 'fartlek', 'prova'].includes(p.tipo);
        const fcB = forte ? 158 : 142;
        voltas.forEach((v, k) => {
          v.fc = Math.round(fcB - 12 + Math.min(k, 6) * 2.5 + rnd() * 4);
          v.cad = Math.round(166 + rnd() * 8);
        });
        parciais.forEach((x, k) => (x.fc = Math.round(fcB - 12 + Math.min(k, 6) * 2.5 + rnd() * 4)));
        lista.push({
          id: 'dc' + String(i).padStart(3, '0') + '-0000-4000-8000-000000000000',
          aluno_id: META.aluno,
          org_id: META.org,
          data: new Date(p.data + 'T05:40:00-03:00').toISOString(),
          tipo: 'corrida',
          titulo: p.titulo || 'Corrida',
          distancia_m: Math.round(total),
          duracao_s: Math.round(tempo),
          fc_media: Math.round(fcB + rnd() * 5),
          fc_max: Math.round(fcB + 16 + rnd() * 6),
          cadencia: Math.round(167 + rnd() * 6),
          elevacao_m: Math.round(10 + rnd() * 40),
          rpe: forte ? 6 + Math.round(rnd()) : 3 + Math.round(rnd()),
          dor: false,
          dor_local: null,
          cansaco: 0,
          sono: 0,
          plano_id: p.id,
          avulsa: false,
          fonte: 'garmin',
          parciais,
          analise: { voltas },
          est: null,
          tenis_id: p.tipo === 'prova' ? 'dt2' : 'dt1',
          visto_treinador: true,
          visto_por: p.criado_por || null,
          visto_em: new Date(Date.parse(p.data + 'T12:00:00-03:00')).toISOString(),
          comentario: null,
          comentario_treinador:
            i % 4 === 0 ? 'Treino dentro da faixa do começo ao fim. É assim que se constrói a base.' : null,
          comentario_treinador_em: null,
          criado_em: new Date(p.data + 'T07:00:00-03:00').toISOString(),
        });
      });
    DB.nx_corridas = lista;
    // conversa do treino de exemplo na corrida mais recente: o visitante vê o fio e pode responder
    const ult = lista.slice().sort((x, y) => new Date(y.data) - new Date(x.data))[0];
    if (ult && !(DB.nx_treino_msgs || []).length) {
      const tr = ult.visto_por || (DB.nx_membros.find((m) => m.papel !== 'aluno') || {}).user_id || 'treinador';
      const t0 = Date.parse(ult.criado_em);
      const msg = (n, autor, min, texto, lida) => ({
        id: 'dm' + n,
        org_id: META.org,
        aluno_id: META.aluno,
        autor_id: autor,
        ref: 'plano:' + ult.plano_id,
        titulo: ult.titulo,
        texto,
        criado_em: new Date(t0 + min * 60000).toISOString(),
        lida_em: lida ? new Date(t0 + (min + 20) * 60000).toISOString() : null,
      });
      DB.nx_treino_msgs = [
        msg(1, META.aluno, 5, 'Fiz tudo. No fim as pernas pesaram um pouco.', true),
        msg(2, tr, 95, 'Normal para esta semana. Você segurou o ritmo até o fim, era esse o objetivo.', true),
        msg(3, META.aluno, 110, 'Boa! Posso fazer o de quinta na esteira?', true),
        msg(4, tr, 180, 'Pode. Deixei a inclinação anotada no treino de quinta.', false),
      ];
    }
  }

  /* ----- leitura de colunas: "apelido:coluna->campo", "tabela(colunas)" e "*" ----- */
  const PAI = {
    nx_orgs: 'org_id',
    nx_plano_corrida: 'plano_id',
    nx_exercicios: 'exercicio_id',
    nx_treinos: 'treino_id',
    nx_sessoes: 'sessao_id',
    nx_tenis: 'tenis_id',
    nx_treino_itens: 'treino_item_id',
  };
  const FILHO = { nx_treino_itens: 'treino_id', nx_registros: 'sessao_id' };
  function partes(sel) {
    const out = [];
    let nivel = 0,
      at = '';
    for (const ch of sel) {
      if (ch === '(') nivel++;
      if (ch === ')') nivel--;
      if (ch === ',' && !nivel) {
        out.push(at.trim());
        at = '';
      } else at += ch;
    }
    if (at.trim()) out.push(at.trim());
    return out;
  }
  function projetar(linha, sel, tabela) {
    const o = Object.assign({}, linha);
    if (!sel || sel === '*') return o;
    partes(sel).forEach((p) => {
      const m = /^(?:([\w]+):)?([\w]+)(?:![\w]+)?\((.*)\)$/s.exec(p);
      if (m) {
        const [, apelido, tb, dentro] = m,
          nome = apelido || tb;
        if (o[nome] && typeof o[nome] === 'object' && tb === 'nx_orgs') return;
        const fk = PAI[tb];
        if (fk && fk in linha) {
          const alvo = (DB[tb] || []).find((x) => x.id === linha[fk]);
          o[nome] = alvo ? projetar(alvo, dentro, tb) : null;
        } else if (FILHO[tb])
          o[nome] = (DB[tb] || []).filter((x) => x[FILHO[tb]] === linha.id).map((x) => projetar(x, dentro, tb));
        else if (tb === 'nx_membros') {
          const alvo = (DB.nx_membros || []).find(
            (x) => x.user_id === (linha.aluno_id || linha.user_id || linha.autor_id),
          );
          o[nome] = alvo ? projetar(alvo, dentro, tb) : null;
        } else o[nome] = null;
        return;
      }
      const j = /^(?:([\w]+):)?([\w]+)((?:->>?[\w]+)+)$/.exec(p);
      if (j) {
        const caminho = j[3].split(/->>?/).filter(Boolean);
        let v = linha[j[2]];
        caminho.forEach((c) => (v = v == null ? v : v[c]));
        o[j[1] || caminho[caminho.length - 1]] = v === undefined ? null : v;
        return;
      }
      const a = /^([\w]+):([\w]+)$/.exec(p);
      if (a) o[a[1]] = linha[a[2]];
    });
    return o;
  }

  /* ----- consulta ----- */
  const num = (a) =>
    typeof a === 'string' && /^\d{4}-\d\d-\d\d/.test(a) ? Date.parse(a.length === 10 ? a + 'T00:00:00-03:00' : a) : a;
  // '*' nos dados fictícios vale para qualquer valor pedido (por exemplo, a versão do termo aceito)
  const igual = (a, b) => a === b || a === '*' || (a != null && b != null && String(a) === String(b));
  const campo = (r, k) => {
    if (!/->/.test(k)) return r[k];
    const c = k.split(/->>?/);
    let v = r[c[0]];
    c.slice(1).forEach((x) => (v = v == null ? v : v[x]));
    return v;
  };
  function consulta(t) {
    const f = [];
    let um = false,
      op = 'select',
      val = null,
      sel = '*',
      ordem = [],
      lim = null,
      faixa = null,
      contar = false,
      cabeca = false;
    const cmp = (k, v, fn) =>
      /\./.test(k) ? api : (f.push((r) => campo(r, k) != null && fn(num(campo(r, k)), num(v))), api);
    const api = {
      select(s, o) {
        if (op === 'select') sel = s || '*';
        if (o && o.count) contar = true;
        if (o && o.head) cabeca = true;
        return api;
      },
      order(k, o) {
        ordem.push([k, !o || o.ascending !== false]);
        return api;
      },
      limit(n) {
        lim = n;
        return api;
      },
      range(a, b) {
        faixa = [a, b];
        return api;
      },
      eq: (k, v) => (/\./.test(k) ? api : (f.push((r) => igual(campo(r, k), v)), api)),
      neq: (k, v) => (f.push((r) => !igual(campo(r, k), v)), api),
      gt: (k, v) => cmp(k, v, (a, b) => a > b),
      gte: (k, v) => cmp(k, v, (a, b) => a >= b),
      lt: (k, v) => cmp(k, v, (a, b) => a < b),
      lte: (k, v) => cmp(k, v, (a, b) => a <= b),
      in: (k, v) => (f.push((r) => (v || []).some((x) => igual(campo(r, k), x))), api),
      is: (k, v) => (f.push((r) => (campo(r, k) ?? null) === v), api),
      not(k, o, v) {
        if (o === 'is') f.push((r) => (campo(r, k) ?? null) !== v);
        else if (o === 'eq') f.push((r) => !igual(campo(r, k), v));
        else if (o === 'in') {
          const l = String(v).replace(/[()]/g, '').split(',');
          f.push((r) => !l.some((x) => igual(campo(r, k), x.replace(/"/g, ''))));
        }
        return api;
      },
      like: (k, v) => (
        f.push((r) =>
          new RegExp(
            '^' +
              String(v)
                .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
                .replace(/%/g, '.*') +
              '$',
          ).test(campo(r, k) || ''),
        ),
        api
      ),
      ilike: (k, v) => (
        f.push((r) =>
          new RegExp(
            '^' +
              String(v)
                .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
                .replace(/%/g, '.*') +
              '$',
            'i',
          ).test(campo(r, k) || ''),
        ),
        api
      ),
      contains: () => api,
      overlaps: () => api,
      or: () => api,
      filter: () => api,
      match(o) {
        Object.keys(o || {}).forEach((k) => api.eq(k, o[k]));
        return api;
      },
      // gravar: na demonstração nada muda. Devolve a linha "como se" tivesse gravado, para a tela seguir sem erro
      insert(v) {
        op = 'grava';
        val = v;
        return api;
      },
      upsert(v) {
        op = 'grava';
        val = v;
        return api;
      },
      update(v) {
        op = 'muda';
        val = v;
        return api;
      },
      delete() {
        op = 'muda';
        val = null;
        return api;
      },
      single() {
        um = true;
        return api;
      },
      maybeSingle() {
        um = true;
        return api;
      },
      abortSignal: () => api,
      returns: () => api,
      then(ok, erro) {
        return pronto
          .then(() => {
            gerarCorridas();
            let d;
            if (op === 'grava') {
              d = (Array.isArray(val) ? val : [val]).map((x, i) =>
                Object.assign(
                  { id: 'demo-' + Date.now() + '-' + i, criado_em: new Date().toISOString() },
                  // na conversa do treino o banco preenche quem escreveu: aqui é sempre o visitante
                  t === 'nx_treino_msgs' ? { autor_id: META.aluno } : null,
                  x,
                ),
              );
              // a conversa do treino fica na memória até fechar a página, para o visitante ver a própria mensagem
              if (t === 'nx_treino_msgs') DB[t] = (DB[t] || []).concat(d);
            } else {
              d = (DB[t] || []).filter((x) => f.every((g) => g(x)));
              if (op === 'muda') d = d.map((x) => Object.assign({}, x, val || {}));
              ordem
                .slice()
                .reverse()
                .forEach(([k, asc]) =>
                  d.sort((a, b) => {
                    const x = num(campo(a, k)),
                      y = num(campo(b, k));
                    return (x == null ? 1 : y == null ? -1 : x > y ? 1 : x < y ? -1 : 0) * (asc ? 1 : -1);
                  }),
                );
            }
            const n = d.length;
            if (faixa) d = d.slice(faixa[0], faixa[1] + 1);
            if (lim != null) d = d.slice(0, lim);
            if (op === 'select') d = d.map((x) => projetar(x, sel, t));
            d = JSON.parse(JSON.stringify(d));
            return { data: cabeca ? null : um ? d[0] || null : d, error: null, count: contar ? n : null, status: 200 };
          })
          .then(ok, erro);
      },
    };
    return api;
  }

  /* ----- funções do servidor: as poucas que a área do aluno precisa para montar a tela ----- */
  function rpc(nome, p) {
    const api = {
      then(ok, erro) {
        return pronto
          .then(() => {
            let d = null;
            if (nome in META.rpc) d = JSON.parse(JSON.stringify(META.rpc[nome]));
            else if (nome === 'nx_minha_adesao') d = { ok: true, aceito: true };
            else if (nome === 'nx_relmes_horarios')
              d = {
                treinadores: META.rpc.nx_equipe.map((e) => ({ id: e.user_id, nome: e.nome, papel: 'corrida' })),
                treinador: null,
                abertos: 0,
                horarios: [],
              };
            return { data: d, error: null };
          })
          .then(ok, erro);
      },
      single: () => api,
      maybeSingle: () => api,
      select: () => api,
    };
    return api;
  }

  const usuario = () => ({ id: META.aluno, email: 'demonstracao@nexosperformanceesaude.com.br' });
  const nada = async () => ({ data: null, error: null });
  const cliente = {
    from: consulta,
    rpc,
    auth: {
      getSession: () =>
        pronto.then(() => ({ data: { session: { user: usuario(), access_token: 'demo' } }, error: null })),
      getUser: () => pronto.then(() => ({ data: { user: usuario() }, error: null })),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      startAutoRefresh: nada,
      stopAutoRefresh: nada,
      signOut: async () => {
        aviso('Esta é a demonstração: não há conta para sair.');
        return { error: null };
      },
      signInWithPassword: nada,
      updateUser: nada,
      verifyOtp: nada,
      resetPasswordForEmail: nada,
    },
    storage: {
      from: () => ({
        createSignedUrl: nada,
        createSignedUrls: async (l) => ({ data: (l || []).map((path) => ({ path, signedUrl: null })), error: null }),
        getPublicUrl: () => ({ data: { publicUrl: '' } }),
        upload: async () => ({ data: null, error: { message: 'demonstração' } }),
        remove: nada,
        list: async () => ({ data: [], error: null }),
        download: nada,
      }),
    },
    functions: { invoke: nada },
    channel() {
      const c = {
        on: () => c,
        subscribe: () => c,
        unsubscribe: () => c,
        send: nada,
        track: nada,
        presenceState: () => ({}),
      };
      return c;
    },
    removeChannel: nada,
    removeAllChannels: nada,
    getChannels: () => [],
    realtime: { setAuth() {} },
  };
  window.supabase = { createClient: () => cliente };

  /* ----- faixa fixa no alto: avisa que é demonstração e leva para os planos ----- */
  function aviso(t) {
    if (typeof toast === 'function') toast(t);
  }
  function faixaDemo() {
    if (document.getElementById('nx-demo-faixa')) return;
    const el = document.createElement('div');
    el.id = 'nx-demo-faixa';
    el.innerHTML =
      '<span>Demonstração do app</span><button type="button" id="nx-demo-tour">Tour</button><a href="/planos/">Quero treinar</a>';
    el.querySelector('#nx-demo-tour').onclick = () => {
      if (typeof iniciarTour === 'function' && !document.querySelector('.tour')) iniciarTour();
    };
    document.body.appendChild(el);
    document.documentElement.classList.add('nx-demo');
  }
  if (document.body) faixaDemo();
  else document.addEventListener('DOMContentLoaded', faixaDemo);
})();
