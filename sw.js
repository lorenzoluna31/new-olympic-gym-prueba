// Service worker: deja la app guardada en el celular para abrirla y entrenar sin internet.
// vite.config.ts lo copia a dist/sw.js y completa la versión y la lista de archivos en cada build.

const VERSION = 'd5926b8f61'
const ARCHIVOS = ["assets/AdminApp-DEbkjFHp.css","assets/AdminApp-DnosDwJj.js","assets/Chat-DG4VDTZw.js","assets/ClientApp-BsbejDdy.css","assets/ClientApp-DjRJ1qYx.js","assets/ProfeApp-AKsBgBjx.css","assets/ProfeApp-B2-qeO3l.js","assets/Shell-CmrzZ1bo.js","assets/anton-latin-400-normal-Byf51wtH.woff2","assets/anton-latin-ext-400-normal-SyiqE2Jt.woff2","assets/barlow-latin-500-normal-BPAOfeC8.woff2","assets/barlow-latin-600-normal-DILqtrty.woff2","assets/barlow-latin-700-normal-A9pxMQ4z.woff2","assets/barlow-latin-800-normal-s1sAMnoV.woff2","assets/barlow-latin-ext-500-normal-DOaysfXq.woff2","assets/barlow-latin-ext-600-normal-B8NK_A3D.woff2","assets/barlow-latin-ext-700-normal-BLuWmldJ.woff2","assets/barlow-latin-ext-800-normal-BiucknKG.woff2","assets/drag-measure-C3TKUlwq.js","assets/index-B2ryQsMZ.js","assets/index-Ck2emTuq.css","assets/layout-fetched-DqRKeofU.js","assets/measure-CR51tYuf.js","assets/motor-BHWypWyP.js","assets/receipt-DcitaOW8.js","assets/user-plus-FFuHkzVk.js","cuerpo/cuerpo.bin","favicon.svg","icons/apple-touch-icon-180.png","icons/favicon-48.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","index.html","manifest.webmanifest","media/profes/agus.jpg","media/profes/nico.jpg","media/profes/rodri.jpg"]
const BASE = 'olympic-' // este dominio puede tener otras páginas con sus propios cachés
const CACHE = BASE + VERSION
const INICIO = new URL('index.html', self.registration.scope).href

// Se guarda todo junto o nada: nunca queda una versión a medias.
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS.map((a) => new Request(new URL(a, self.registration.scope), { cache: 'reload' })))))
})

// La versión nueva entra recién cuando se cerró la anterior: no se cambia nada en medio de un entrenamiento.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(BASE) && k !== CACHE).map((k) => caches.delete(k)))))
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
