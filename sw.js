'use strict';
const CACHE='favorite-spots-static-v9';
const FILES=['./index.html','./style.css','./app.js','./backup.js','./place-share.js','./wifi-qr.js','./vendor/jsQR.js','./icon.svg','./icon-192.png','./icon-512.png','./icon-maskable.png','./manifest.webmanifest','./vendor/qrcode.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('favorite-spots-static-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
 const fallback=e.request.mode==='navigate'?'./index.html':e.request;
 e.respondWith(fetch(e.request).then(r=>r.ok?r:caches.match(fallback).then(hit=>hit||r)).catch(()=>caches.match(fallback).then(hit=>hit||Response.error())));
});