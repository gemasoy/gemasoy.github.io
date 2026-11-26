/* Service worker de SOY GEMA: hace la app instalable y la abre rápido.
   Estrategia: red primero (siempre trae la versión más nueva) y, si no hay internet, usa lo guardado. */
const V='soygema-v7';
const SHELL=['./','index.html','app.js','gems.js','invite.js','cert.js','extras.js','extras.css','tienda.css','tienda.js','galeria.js','firma-data.js','firebase-config.js','cloudinary-config.js','manifest.webmanifest','icon-192.png','icon-512.png','favicon.png','firma.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
 e.respondWith(fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp)).catch(()=>{})}return res}).catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):Response.error()))))});

/* Avisos: al tocar una notificación se abre o enfoca la app. Si algún día se conecta un servidor de avisos (push), también se muestran aquí. */
self.addEventListener('notificationclick',e=>{e.notification.close();const url=(e.notification.data&&e.notification.data.url)||'./';e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if('focus' in c){try{c.postMessage({go:url})}catch(x){}return c.focus()}}return clients.openWindow(url)}))});
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data&&e.data.text()}}e.waitUntil(self.registration.showNotification(d.title||'SOY GEMA',{body:d.body||'Tienes novedades 🌸',icon:'icon-192.png',badge:'icon-192.png',data:{url:d.url||'./'}}))});
