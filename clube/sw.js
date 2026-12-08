/* Clube de Leitura Nexos: avisos no celular e leitura sem internet.
   O app (html, js, css) vem sempre da rede quando há internet; a cópia guardada só é usada sem conexão,
   então ninguém fica preso numa versão velha. Livros e áudios baixados ficam em "clube-baixados". */
const CASCA = 'clube-casca-v1';
const BAIXADOS = 'clube-baixados';
const ARQS = [
  './',
  'index.html',
  'clube.css',
  'clube.js',
  'leitor-fontes.css',
  'mapa.json',
  'img/icone.png',
  'fonts/literata.woff2',
  'fonts/literata-italic.woff2',
  'fonts/inter.woff2',
  'vendor/epub.min.js',
  'vendor/jszip.min.js',
  '../app/supabase.js',
  '../app/qr.js',
];
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CASCA)
      .then((c) => c.addAll(ARQS))
      .catch(() => {}),
  );
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) =>
        Promise.all(ks.filter((k) => k.startsWith('clube-casca-') && k !== CASCA).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // livro ou áudio baixado: usa a cópia do aparelho
  if (
    /\/storage\/v1\/object\/public\/clube-livros\//.test(u.pathname) ||
    u.pathname.startsWith('/clube/meus/') ||
    (u.origin !== location.origin && /\.(mp3|m4a|ogg|epub|jpe?g|png|webp)$/i.test(u.pathname))
  ) {
    e.respondWith(caches.open(BAIXADOS).then((c) => c.match(r, { ignoreSearch: true }).then((m) => m || fetch(r))));
    return;
  }
  if (u.origin !== location.origin) return;
  if (!(u.pathname.startsWith('/clube/') || u.pathname === '/app/supabase.js' || u.pathname === '/app/qr.js')) return;
  // o app: rede primeiro, cópia só sem internet
  e.respondWith(
    fetch(r)
      .then((resp) => {
        if (resp.ok) {
          const cp = resp.clone();
          caches.open(CASCA).then((c) => c.put(r, cp));
        }
        return resp;
      })
      .catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || caches.match('index.html'))),
  );
});
self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    d = { title: 'Clube de Leitura Nexos', body: e.data ? e.data.text() : '' };
  }
  e.waitUntil(
    self.registration.showNotification(d.title || 'Clube de Leitura Nexos', {
      body: d.body || '',
      icon: new URL('img/icone.png', self.location).href,
      tag: d.tag || undefined,
      data: { url: d.url || '#/' },
      lang: 'pt-BR',
    }),
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const alvo = new URL((e.notification.data && e.notification.data.url) || '#/', self.registration.scope).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((abas) => {
      for (const c of abas)
        if (c.url.startsWith(self.registration.scope)) return c.focus().then(() => c.navigate(alvo));
      return self.clients.openWindow(alvo);
    }),
  );
});
