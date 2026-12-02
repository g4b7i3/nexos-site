/* Nexos App — service worker: notificações push (v3: só a logo na bolinha, sem imagem à direita) */
// v4: guarda os arquivos do app no aparelho para abrir rápido mesmo com internet ruim
// v5: o código do app vem sempre da internet primeiro (fechar e abrir já atualiza)
// v6: cache novo (apaga as cópias velhas de quem ficou preso numa versão antiga) e espera mais a internet
// v7: notificação de videochamada fica na tela, vibra longo e tem o botão Atender
// v8 (cache nx-app-v7): o código do app abre direto da cópia guardada (abre na hora). Quem troca a cópia é a conferência
//     de versão (checarVersao em 13-fotos-push.js): ao achar versão nova, apaga as cópias e guarda a nova inteira de uma vez
const CACHE = 'nx-app-v7';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('nx-app-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

const ESTATICO = /\.(js|css|woff2|png|svg|jpg|jpeg|webp|webmanifest)$/i;

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.endsWith('/sw.js')) return; // Supabase, Garmin etc. vão direto
  if (url.pathname.startsWith('/espaco/')) return; // Viagem pelo espaço: imagens pesadas, ficam no cache do navegador
  // página (index.html): tenta a internet por até 3,5 s; se demorar ou faltar, abre a cópia guardada
  if (req.mode === 'navigate') {
    const chave = url.origin + url.pathname;
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const rede = fetch(req).then((r) => { if (r.ok && r.type === 'basic' && !r.redirected) cache.put(chave, r.clone()); return r; });
      const guardada = await cache.match(chave);
      if (!guardada) return rede;
      const lento = new Promise((ok) => setTimeout(() => ok(guardada), 2000));
      return Promise.race([rede.catch(() => guardada), lento]);
    })());
    return;
  }
  if (!ESTATICO.test(url.pathname)) return;
  // código do app (app/js e app.css): abre da cópia guardada, sem esperar a internet. Nunca atualiza arquivo por arquivo
  // (misturar versões quebra o app); a versão nova entra inteira pela conferência de versão (checarVersao)
  if (/\/app\/((app|temas)\.css|js\/[^/]+\.js)$/.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const guardada = await cache.match(req, { ignoreSearch: true });
      if (guardada) return guardada;
      const r = await fetch(req, { cache: 'no-cache' });
      if (r.ok && r.type === 'basic') await cache.put(req, r.clone());
      return r;
    })());
    return;
  }
  // demais arquivos (fontes, ícones, bibliotecas): usa a cópia guardada na hora e atualiza por trás
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardada = await cache.match(req, { ignoreSearch: true });
    const rede = fetch(req).then(async (r) => {
      if (r.ok && r.type === 'basic') {
        await cache.put(req, r.clone());
      }
      return r;
    });
    if (guardada) { e.waitUntil(rede.catch(() => {})); return guardada; }
    return rede;
  })());
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'Nexos', body: e.data ? e.data.text() : '' }; }
  const opc = {
    body: d.body || '',
    badge: new URL('icons/badge-96.png', self.location).href, // silhueta branca da logo (Android pinta o ícone pequeno de branco)
    tag: d.tag || undefined,
    renotify: !!d.tag,
    data: { url: d.url || '#/' },
    lang: 'pt-BR',
  };
  // recado do treinador: a foto dele aparece na notificação (no Android; o iPhone mostra sempre o ícone do app)
  if (d.icon) opc.icon = d.icon;
  // videochamada: fica na tela até tocar, vibra como ligação e tem o botão Atender (Android e computador)
  if (d.chamada) Object.assign(opc, { requireInteraction: true, vibrate: [800, 400, 800, 400, 800, 400, 800], actions: [{ action: 'atender', title: 'Atender' }] });
  e.waitUntil(self.registration.showNotification(d.title || 'Nexos', opc));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const alvo = new URL(e.notification.data && e.notification.data.url || '#/', self.registration.scope).href;
  e.waitUntil((async () => {
    const abas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of abas) {
      if (c.url.startsWith(self.registration.scope)) { await c.focus(); try { await c.navigate(alvo); } catch { c.postMessage({ nav: alvo }); } return; }
    }
    await self.clients.openWindow(alvo);
  })());
});
