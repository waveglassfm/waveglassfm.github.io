const C='waveglass-v2',F=["./", "extra.js", "fa.css", "hls.min.js", "icon-192.png", "icon-512.png", "index.html", "inter.woff2", "manifest.webmanifest"];
oninstall=e=>{skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))};
onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('waveglass-')&&n!=C).map(n=>caches.delete(n)))).then(()=>clients.claim()));
// Only the app's own files are cached. Live streams and station lists always use the network.
onfetch=e=>{if(e.request.method=='GET'&&new URL(e.request.url).origin==location.origin)e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true})))};
