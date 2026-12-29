const C='carnet-v86',PHOTOS='carnet-photos-v2',OLD='carnet-photos-v1',TILES='carnet-tuiles-v1',FOND='carnet-fond-v1',MAX=800,SHELL=['./','index.html','style.css','app.js','fond.js','traits.js','carte.js','journee.js','vie.js','gestes.js','vues.js','trajets.js','transports.js','config.js','sync.js','historique.js','lieux.js','ordre.js','envies.js','choix.js','itineraire.js','direct.js','echange.js','repartir.js','feries.js','soleil.js','retour.js','idees.js','villes.js','jours.js','comptes.js','verrou.js','membres.js','coller.js','exemple.js','aide.js','bascule.js','ecran.js','vendor/qrcode/qrcode.js','outils.js','listes.js','album.js','confidentialite.html','mentions-legales.html','vendor/opening_hours/opening_hours.js','manifest.json','icon-512.png','apercus/carte.webp','apercus/lisbonne.webp','apercus/castelo.webp','apercus/luzia.webp','apercus/alfama.webp','icon-180.png','voyages.json','vendor/leaflet/leaflet.css','vendor/leaflet/leaflet.js',/* version 53 */'v53/','v53/aide.js','v53/album.js','v53/app.js','v53/bascule.js','v53/carte.js','v53/coller.js','v53/comptes.js','v53/ecran.js','v53/envies.js','v53/exemple.js','v53/historique.js','v53/idees.js','v53/index.html','v53/jours.js','v53/lieux.js','v53/listes.js','v53/membres.js','v53/ordre.js','v53/outils.js','v53/retour.js','v53/style.css','v53/sync.js','v53/trajets.js','v53/transports.js','v53/verrou.js','v53/villes.js','v53/vues.js','v53/apercus/carte.webp'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.allSettled(SHELL.map(u=>c.add(u)))))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('carnet-')&&![C,TILES,FOND,PHOTOS,OLD].includes(k))await caches.delete(k);await clients.claim()})()));
/* tuiles et photos déjà vues : gardées pour le hors ligne, même après une mise à jour du site */
async function keep(q,e,name,max=MAX){
 const c=await caches.open(name),old=await c.match(q);if(old)return old;
 /* photo : demandée de façon à voir si elle est refusée, pour ne jamais garder un refus. Sans réseau ou après un refus, celles gardées avant la version 50 servent encore */
 const pic=name===PHOTOS&&/wikimedia\.org$/.test(new URL(q.url).host)&&q.mode==='no-cors';
 const past=async()=>name===PHOTOS?(await caches.open(OLD)).match(q):undefined;
 const r=await(pic?fetch(q.url,{mode:'cors',credentials:'omit'}).catch(()=>fetch(q)):fetch(q)).catch(async e=>{const x=await past();if(x)return x;throw e});
 if(name===PHOTOS&&!r.ok&&r.type!=='opaque')return(await past())||r;
 if(r.ok||(name===PHOTOS&&!pic&&r.type==='opaque')){const copy=r.clone();e.waitUntil(c.put(q,copy).then(async()=>{const k=await c.keys();if(k.length>max)await Promise.all(k.slice(0,k.length-max).map(x=>c.delete(x)))}).catch(()=>{}))}
 return r;
}
let slow=0;/* réseau jugé lent jusqu'à cette heure : la copie locale est servie sans attendre */
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;
 const u=new URL(q.url);if(/routing\.openstreetmap\.de$|^api\.tfl\.gov\.uk$|^api\.transitous\.org$/.test(u.host)||/^\/(trips|users|recover)\//.test(u.pathname))return;if(u.host==='tile.openstreetmap.org')return e.respondWith(keep(q,e,TILES));if(u.host==='tiles.openfreemap.org')return e.respondWith(keep(q,e,FOND,120));
 const fixed=/fonts\.g|wikimedia|wikipedia/.test(u.host);
 const net=()=>fetch(q).then(r=>{if((r.ok||r.type==='opaque')&&!u.searchParams.has('oobCode')){const c=r.clone();caches.open(C).then(x=>x.put(q,c))}return r});
 if(fixed)return e.respondWith(keep(q,e,PHOTOS));
 if(u.origin!==location.origin)return e.respondWith(net().catch(()=>caches.match(q).then(r=>r||Response.error())));
 /* fichiers du site : le réseau d'abord, mais 3 s au plus si une copie existe */
 const saved=()=>caches.match(q).then(r=>r||(q.mode==='navigate'?caches.match(/\/v53\//.test(u.pathname)?'v53/index.html':'index.html'):undefined)),fresh=net();let done=false;e.waitUntil(fresh.then(()=>{done=true},()=>{done=true}));
 e.respondWith(Promise.race([fresh.catch(()=>null),new Promise(r=>setTimeout(()=>{r()},Date.now()<slow?0:3000)).then(()=>{if(!done)slow=Date.now()+30000})]).then(async r=>r||(await saved())||fresh));
});
