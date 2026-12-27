// Serves the app from the phone, then looks for a newer index.html in the background.
// To release a change, only index.html needs uploading.
const CACHE='consult-playbook-2';
const FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('consult-playbook-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  const key=e.request.mode==='navigate'?'index.html':e.request;
  e.respondWith(caches.open(CACHE).then(c=>c.match(key,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
async function check(client){
  try{
    const r=await fetch('index.html',{cache:'no-store'});
    if(!r.ok||r.redirected)return;
    const c=await caches.open(CACHE),old=await c.match('index.html'),t=await r.clone().text();
    // Ignore Wi-Fi sign-in pages and half-finished uploads
    if(!t.includes('<title>Consult playbook</title>')||!t.trimEnd().endsWith('</html>'))return;
    if(old&&await old.text()===t)return;
    await c.put('index.html',r.clone());await c.put('./',r);client?.postMessage('new');
  }catch{}
}
self.addEventListener('message',e=>{if(e.data==='check')e.waitUntil(check(e.source))});
