const V='tg-shell-v20',TILES='tg-tiles',LIBS='tg-libs',MEDIA='tg-media';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','https://unpkg.com/leaflet@1.9.4/dist/leaflet.css','https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>![V,TILES,LIBS,MEDIA].includes(x)).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const isTile=u=>/tile\.openstreetmap\.org/.test(u.hostname);
const isLib=u=>/(^|\.)(unpkg\.com|jsdelivr\.net|storage\.googleapis\.com|tfhub\.dev|kaggle\.com)$/.test(u.hostname);
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(isTile(u)){e.respondWith(caches.open(TILES).then(async c=>{const hit=await c.match(r);if(hit)return hit;
  try{const res=await fetch(r);if(res&&res.ok){c.put(r,res.clone());if(Math.random()<.02)c.keys().then(k=>{if(k.length>3000)k.slice(0,k.length-3000).forEach(x=>c.delete(x))})}return res}catch(err){return new Response('',{status:504})}}));return}
 if(isLib(u)){e.respondWith(caches.match(r).then(async hit=>{if(hit)return hit;
  try{const res=await fetch(r);if(res&&(res.ok||res.type==='opaque')){const c=await caches.open(LIBS);c.put(r,res.clone())}return res}catch(err){return new Response('',{status:504})}}));return}
 if(u.origin===location.origin&&/\/media\/[^/]+$/.test(u.pathname)){e.respondWith(mediaResp(r));return}
 if(u.origin===location.origin){
  if(r.mode==='navigate'){e.respondWith((async()=>{const c=await caches.open(V);
   try{const res=await Promise.race([fetch(r),new Promise((_,rej)=>setTimeout(()=>rej(0),3500))]);if(res&&res.ok){c.put('./index.html',res.clone())}return res}
   catch(err){return(await c.match('./index.html'))||(await c.match('./'))||new Response('Offline',{status:504})}})());return}
  e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r,{ignoreSearch:true});
   const net=fetch(r).then(res=>{if(res&&res.ok)c.put(r,res.clone());return res}).catch(()=>null);
   return hit||(await net)||new Response('',{status:504})}))}
});

async function mediaResp(r){
 const c=await caches.open(MEDIA),key=new Request(r.url);let res=await c.match(key);
 if(!res){try{const n=await fetch(key);if(n&&n.ok&&n.status===200){c.put(key,n.clone());res=n}else return n}catch(e){return new Response('',{status:504})}}
 const rg=r.headers.get('range');if(!rg)return res;
 const m=/bytes=(\d*)-(\d*)/.exec(rg);if(!m)return res;
 const b=await res.clone().blob(),sz=b.size;let a=m[1]===''?Math.max(0,sz-+m[2]):+m[1],z=m[1]!==''&&m[2]!==''?Math.min(+m[2],sz-1):sz-1;if(a>=sz)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+sz}});
 return new Response(b.slice(a,z+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type')||b.type||'application/octet-stream','Content-Range':'bytes '+a+'-'+z+'/'+sz,'Content-Length':String(z-a+1),'Accept-Ranges':'bytes'}})}
