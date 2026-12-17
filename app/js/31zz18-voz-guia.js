/* Nexos App · Voz da corrida guiada.
   As falas do treino saem em trechos gravados (app/vozes/guia-vN.bin, feitos por scripts/voz/gerar.py) tocados pelo Web
   Audio, que mistura com a música do aluno. A voz do próprio iPhone (speechSynthesis) parava o Spotify a cada aviso. */
'use strict';

const VOZ_GUIA_ARQ = 'vozes/guia-v1.bin';

/* vozguia:puro:inicio (contas sem tela: testadas em scripts/testes/vozguia.test.js) */
// pace em fala: 330 s -> "5 e 30", 300 s -> "5"
const vozPace = (s) => {
  const x = Math.round(s),
    r = x % 60;
  return `${Math.floor(x / 60)}${r ? ` e ${String(r).padStart(2, '0')}` : ''}`;
};
// minutos em fala: 1 -> "1 minuto", 1.5 -> "1 minuto e meio", 0.5 -> "30 segundos"
const vozMin = (v) => {
  const tot = Math.round(v * 60),
    m = Math.floor(tot / 60),
    sg = tot % 60;
  const seg = `${sg} segundo${sg === 1 ? '' : 's'}`;
  if (!m) return seg;
  return `${m} minuto${m > 1 ? 's' : ''}${sg === 30 ? ' e meio' : sg ? ` e ${seg}` : ''}`;
};
const vozDecimal = (x) =>
  String(x)
    .replace(/[.,]0$/, '')
    .replace(/[.,]/, ' vírgula ');
const vozAlvo = (s) => {
  if (s.t) return vozMin(s.v);
  if (s.d < 1000) return `${Math.round(s.d)} metros`;
  const km = +(s.d / 1000).toFixed(2);
  return `${vozDecimal(km)} quilômetro${km < 2 ? '' : 's'}`;
};
// corta o texto nos trechos gravados (sempre o mais comprido que existir). Devolve [{ k, pausa }] ou null se faltar algum
function vozTrechos(texto, tem) {
  const out = [];
  for (const fr of String(texto).toLowerCase().split('.')) {
    const ps = [];
    fr.split(/\s+/).forEach((w) => {
      const l = w.replace(/[^0-9a-zà-ú]/g, '');
      if (!l) return;
      const virg = /,$/.test(w);
      const num = /^\d+$/.test(l);
      if (num && l.length > 1 && l[0] === '0' && ps.length && ps[ps.length - 1].w !== 'e')
        [...l].forEach((d, i) => ps.push({ w: d, virg: virg && i === l.length - 1 }));
      else ps.push({ w: l, virg });
    });
    let i = 0;
    while (i < ps.length) {
      let n = ps.length - i;
      while (n && !tem(chaveDe(ps, i, n))) n--;
      if (!n) {
        const v = +ps[i].w;
        if (v > 100 && v < 1000 && /^\d+$/.test(ps[i].w)) {
          // 330 -> "300 e" + "30"
          ps.splice(i, 1, { w: `${Math.floor(v / 100)}00 e` }, { w: String(v % 100), virg: ps[i].virg });
          continue;
        }
        return null;
      }
      out.push({ k: chaveDe(ps, i, n), pausa: ps[i + n - 1].virg ? 0.12 : 0 });
      i += n;
    }
    if (out.length && ps.length) out[out.length - 1].pausa = 0.24;
  }
  return out;
}
function chaveDe(ps, i, n) {
  return ps
    .slice(i, i + n)
    .map((p) => p.w)
    .join(' ');
}
// arquivo: 4 bytes com o tamanho do índice, índice JSON { trecho: [posição, tamanho] } e os mp3 em sequência
function vozGuiaLer(ab) {
  const n = new DataView(ab).getUint32(0, true);
  return { idx: JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))), ab, base: 4 + n };
}
/* vozguia:puro:fim */

let vozGuiaP = null;
/** baixa os trechos uma vez e guarda no celular, para falar sem internet; null quando não deu */
function vozGuia() {
  return (
    vozGuiaP ||
    (vozGuiaP = (async () => {
      const url = new URL('/app/' + VOZ_GUIA_ARQ, location.origin).href;
      let cache = null,
        r = null;
      try {
        cache = await caches.open('nx-voz-guia');
        r = await cache.match(url);
      } catch {}
      if (!r) {
        r = await fetch(url);
        if (!r.ok) throw new Error('voz ' + r.status);
        if (cache) {
          const copia = r.clone();
          (await cache.keys()).forEach((q) => q.url !== url && cache.delete(q));
          await cache.put(url, copia).catch(() => {});
        }
      }
      return Object.assign(vozGuiaLer(await r.arrayBuffer()), { buf: {} });
    })().catch(() => {
      vozGuiaP = null; // tenta de novo na próxima fala
      return null;
    }))
  );
}
/** agenda a fala no Web Audio a partir de t0; devolve { fontes, fim } ou null se algum trecho não existir */
async function vozGuiaTocar(ctx, texto, t0, vale) {
  const g = await vozGuia();
  const ks = g && vozTrechos(texto, (k) => Object.hasOwn(g.idx, k));
  if (!ks || !ks.length) return null;
  const bufs = await Promise.all(
    ks.map(({ k }) => {
      if (g.buf[k]) return g.buf[k];
      const [p, n] = g.idx[k];
      const ab = g.ab.slice(g.base + p, g.base + p + n);
      return (g.buf[k] = new Promise((ok, er) => ctx.decodeAudioData(ab, ok, er)).catch((e) => {
        delete g.buf[k];
        throw e;
      }));
    }),
  );
  if (!vale()) return { fontes: [], fim: 0 };
  let t = Math.max(ctx.currentTime + 0.04, t0 || 0);
  const fontes = bufs.map((b, i) => {
    const f = ctx.createBufferSource();
    f.buffer = b;
    f.connect(ctx.destination);
    f.start(t);
    t += b.duration + ks[i].pausa;
    return f;
  });
  return { fontes, fim: t };
}
