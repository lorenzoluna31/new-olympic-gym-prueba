// Service worker: deja la app guardada en el celular para abrirla y entrenar sin internet.
// vite.config.ts lo copia a dist/sw.js y completa la versión y la lista de archivos en cada build.

const VERSION = 'e163717759'
const ARCHIVOS = ["assets/AdminApp-BS44tP7F.js","assets/AdminApp-DEbkjFHp.css","assets/Chat-P8hUaT-X.js","assets/ClientApp-0PjNigJQ.css","assets/ClientApp-BuQ0laJs.js","assets/Figura-CYo6ChE8.js","assets/Figura-mAlAHUij.css","assets/ProfeApp-AKsBgBjx.css","assets/ProfeApp-CEERhlwU.js","assets/anton-latin-400-normal-Byf51wtH.woff2","assets/anton-latin-ext-400-normal-SyiqE2Jt.woff2","assets/barlow-latin-500-normal-BPAOfeC8.woff2","assets/barlow-latin-600-normal-DILqtrty.woff2","assets/barlow-latin-700-normal-A9pxMQ4z.woff2","assets/barlow-latin-800-normal-s1sAMnoV.woff2","assets/barlow-latin-ext-500-normal-DOaysfXq.woff2","assets/barlow-latin-ext-600-normal-B8NK_A3D.woff2","assets/barlow-latin-ext-700-normal-BLuWmldJ.woff2","assets/barlow-latin-ext-800-normal-BiucknKG.woff2","assets/drag-measure-Fs01hUsP.js","assets/index-BPHEVEbG.js","assets/index-Ck2emTuq.css","assets/layout-fetched-BRf1dwFA.js","assets/measure-CdxHveJ1.js","assets/motor-mwK8Goq-.js","assets/receipt-Dd7fDnB5.js","assets/user-plus-CEgLbmU0.js","cuerpo/cuerpo.bin","favicon.svg","icons/apple-touch-icon-180.png","icons/favicon-48.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","index.html","manifest.webmanifest","media/profes/agus.jpg","media/profes/nico.jpg","media/profes/rodri.jpg"]
const BASE = 'olympic-' // este dominio puede tener otras páginas con sus propios cachés
const CACHE = BASE + VERSION
/** Las dos primeras versiones publicadas no saben avisar: a esas se las reemplaza de una y se recarga la página. */
const SIN_AVISO = (k) => ['d5926b8f61', '8e97d709ba'].includes(k.slice(BASE.length))
const INICIO = new URL('index.html', self.registration.scope).href

// Se guarda todo junto o nada: nunca queda una versión a medias.
self.addEventListener('install', (e) => {
  const guardar = async () => {
    const c = await caches.open(CACHE)
    await c.addAll(ARCHIVOS.map((a) => new Request(new URL(a, self.registration.scope), { cache: 'reload' })))
    if ((await caches.keys()).some(SIN_AVISO)) await self.skipWaiting()
  }
  e.waitUntil(guardar())
})

// La versión nueva espera a que la app le avise (src/offline.ts): no se cambia nada en medio de un entrenamiento.
self.addEventListener('message', (e) => {
  if (e.data === 'entrar') self.skipWaiting()
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(async (ks) => {
      const viejas = ks.filter((k) => k.startsWith(BASE) && k !== CACHE)
      await Promise.all(viejas.map((k) => caches.delete(k)))
      if (!viejas.some(SIN_AVISO)) return
      await self.clients.claim()
      for (const c of await self.clients.matchAll({ type: 'window' })) {
        const url = new URL(c.url)
        url.searchParams.set('v', VERSION) // con la misma dirección, el # haría que no recargue
        c.navigate(url.href).catch(() => {})
      }
    }),
  )
})

self.addEventListener('fetch', (e) => {
  const { request } = e
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope) || request.headers.has('range')) return

  if (request.mode === 'navigate') {
    // solo la app: otra página de la misma carpeta (un formulario, por ejemplo) sigue yendo a la red
    const dir = url.origin + url.pathname
    if (dir !== self.registration.scope && dir !== INICIO) return
    e.respondWith(caches.match(INICIO, { cacheName: CACHE }).then((r) => r || fetch(request)))
    return
  }

  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const guardado = await cache.match(request, { ignoreVary: true })
      if (guardado) return guardado
      const res = await fetch(request)
      // lo que no vino de entrada (las fotos de la web) queda guardado la primera vez que se ve
      if (res.ok && res.type === 'basic') e.waitUntil(cache.put(request, res.clone()))
      return res
    }),
  )
})
