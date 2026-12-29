/* Lieux autour d'un point et horaires d'ouverture, d'après OpenStreetMap (Overpass). */
const OVERPASS=['https://overpass.private.coffee/api/interpreter','https://overpass-api.de/api/interpreter'];
let server=0; /* dernier serveur qui a répondu */
/* serveurs souvent saturés : un refus est suivi d'un autre essai après une courte pause ; une réponse lente, d'une demande à l'autre serveur sans attendre */
const SLOW=4000;
async function askPlaces(i,q,c){
 const t=setTimeout(()=>c.abort(),15000);
 try{const r=await fetch(OVERPASS[i],{method:'POST',body:new URLSearchParams({data:q}),signal:c.signal});if(!r.ok)throw Error(r.status);const a=await r.json(),l=a.elements||[];/* recherche interrompue : ce n'est pas « rien trouvé » */if(a.remark&&!l.length)throw Error(a.remark);return l}finally{clearTimeout(t)}
}
const overpass=(q,tries=5)=>new Promise((ok,ko)=>{
 let n=0,done=false,timer=0;const first=server,live=new Set(),next=()=>{
  clearTimeout(timer);if(done||n>=tries||live.size>1)return;const i=(first+n++)%OVERPASS.length,c=new AbortController();live.add(c);
  askPlaces(i,q,c).then(l=>{live.delete(c);if(done)return;done=true;clearTimeout(timer);live.forEach(x=>x.abort());server=i;ok(l)},e=>{live.delete(c);if(done||live.size)return;if(n>=tries){done=true;return ko(e)}clearTimeout(timer);timer=setTimeout(next,n===1?300:2500)});
  if(live.size<2)timer=setTimeout(next,SLOW)};
 next();
});
const spot=e=>({lat:e.lat??e.center?.lat,lng:e.lon??e.center?.lon});
/* bibliothèque d'horaires, chargée seulement si besoin */
let ohReady=null;
const script=src=>new Promise((ok,ko)=>{const s=document.createElement('script');s.src='vendor/opening_hours/'+src;s.onload=ok;s.onerror=()=>ko(Error('horaires'));document.head.append(s)});
const loadHours=()=>ohReady??=script('opening_hours.js').catch(e=>{ohReady=null;throw e});
/* pays et région (jours fériés), et fuseau horaire : une demande par ville, à une position arrondie, gardée sur l'appareil */
let zones=ls.get('pays',{});
const EAST='New York|New Jersey|Connecticut|Massachusetts|Rhode Island|Vermont|New Hampshire|Maine|Pennsylvania|Delaware|Maryland|District of Columbia|Virginia|North Carolina|South Carolina|Georgia|Ohio'.split('|');
async function zone(p){
 if(inLondon(p))return;const k=(+p.lat).toFixed(1)+','+(+p.lng).toFixed(1),z=tzKey(p);if(zones[k]&&tzones[z])return;const lat=(+p.lat).toFixed(2),lng=(+p.lng).toFixed(2);
 try{const l=await json(`https://api.transitous.org/api/v1/reverse-geocode?place=${lat},${lng}`),x=l.find(e=>e.country),state=x?.areas?.find(a=>a.adminLevel===4)?.name.split(' / ').at(-1)||'',tz=l.find(e=>e.tz)?.tz||(x?.country==='US'&&EAST.includes(state)?'America/New_York':'');
  if(tz&&!tzones[z]){tzones[z]=tz;quiet('fuseaux',tzones)}if(x&&!zones[k]){zones[k]={country_code:x.country.toLowerCase(),state};quiet('pays',zones)}}catch{}
 if(zones[k])return;
 try{const f=(await json(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`)).features?.[0]?.properties;if(f?.countrycode){zones[k]={country_code:f.countrycode.toLowerCase(),state:f.state||''};quiet('pays',zones)}}catch{}
}
const address=p=>inLondon(p)?{country_code:'gb',state:'England'}:zones[(+p.lat).toFixed(1)+','+(+p.lng).toFixed(1)]||{country_code:'',state:''};
const memo=new Map();
/* créneaux d'ouverture d'un jour : [[début,fin],…] en minutes, null si inconnu */
function slots(hours,date,p){
 if(!hours||!window.opening_hours||/sun(rise|set)|dawn|dusk/.test(hours))return null; /* soleil : dépend du fuseau de l'appareil, donc peu sûr */
 const a=address(p),k=hours+date+a.country_code;if(memo.has(k))return memo.get(k);
 let out=null;try{const from=new Date(date+'T00:00'),to=new Date(add(date,1)+'T00:00'),end=new Date(add(date,2)+'T00:00'),l=new opening_hours(hours,{lat:+p.lat,lon:+p.lng,address:a}).getOpenIntervals(from,end);
  if(!l.some(x=>x[2]))out=l.filter(x=>x[0]<to).map(x=>[Math.round((x[0]-from)/6e4),Math.round((x[1]-from)/6e4)])}catch{}
 memo.set(k,out);return out;
}
const clock=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
/* une heure montrée s'écrit partout « 9 h 30 » ; « 09:30 » reste la forme gardée dans le voyage */
const hm=t=>(typeof t==='number'?clock(t):String(t??'')).replace(/\b(\d?\d):(\d\d)\b/g,(x,h,m)=>`${+h}\u00a0h${m==='00'?'':'\u00a0'+m}`);
const slotText=l=>!l.length?'fermé':l[0][0]===0&&l[0][1]>=1440?'ouvert 24 h/24':l.map(([a,b])=>b>=2880?`de ${hm(a)} jusque tard`:`de ${hm(a)} à ${hm(b)}`).join(' et ');

/* horaires des étapes : on cherche un lieu du même nom à proximité */
let hoursBy=ls.get('horaires',{});
const HOURS_FRESH=14*864e5,SMALL='de du des la le les the of and et a au aux ou en sur'.split(' ');
const words=t=>norm(t).replace(/['’]/g,' ').split(/[^\p{L}\p{N}]+/u).filter(x=>x.length>1&&!SMALL.includes(x));
const hoursKey=s=>near5(s)+'|'+norm(s.name),hoursOf=s=>placed(s)?hoursBy[hoursKey(s)]:null;
const wanted=s=>placed(s)&&['Visite','Musée','Activité','Pause','Restaurant','Supermarché'].includes(s.cat);
function matches(s,g){
 const mine=[s.name,WIKI[s.name]].filter(Boolean).map(words);
 return['name','name:fr','name:en','official_name','alt_name'].flatMap(k=>(g[k]||'').split(';')).some(n=>{const w=words(n);if(!w.length)return false;
  return mine.some(m=>w.every(x=>m.includes(x))&&(w.length>1||m.length===1&&(g.tourism||s.cat==='Restaurant')))});
}
async function findHours(list){
 const part=s=>{const t=[...new Set([s.name,WIKI[s.name]||''].join(' ').split(/[^\p{L}\p{N}]+/u).filter(x=>x.length>3&&!SMALL.includes(norm(x))).map(x=>x.replace(/[^a-zA-Z0-9]/g,'.')))].slice(0,6).join('|');
  return t?`nwr(around:300,${+s.lat},${+s.lng})[opening_hours][~"^(name|name:fr|name:en|official_name|alt_name)$"~"${t}",i];`:''};
 const body=list.map(part).join('');const found=body?await overpass(`[out:json][timeout:20];(${body});out center tags;`):[];
 for(const s of list){const best=found.filter(e=>spot(e).lat!=null&&km(s,spot(e))<.6&&matches(s,e.tags)).sort((a,b)=>km(s,spot(a))-km(s,spot(b)))[0];
  hoursBy[hoursKey(s)]={at:Date.now(),h:best?.tags.opening_hours||'',site:best?.tags.website||best?.tags['contact:website']||''}}
 const all=Object.entries(hoursBy);if(all.length>200)hoursBy=Object.fromEntries(all.sort((a,b)=>b[1].at-a[1].at).slice(0,150));quiet('horaires',hoursBy);
}
let hoursRun=0;
async function hoursDay(d,again=true){
 const me=++hoursRun,trip=T,all=trip.days.flatMap(x=>x.steps).filter(wanted),old=s=>!(hoursOf(s)?.at>Date.now()-HOURS_FRESH);
 try{
  if(all.some(s=>hoursOf(s)?.h)){await loadHours();if(me===hoursRun&&T===trip)refreshAlerts(d)}
  const todo=d.steps.filter(wanted).filter(old);if(!todo.length)return;
  await findHours(todo);if(todo.some(s=>hoursOf(s)?.h)){await loadHours();await zone(todo[0])}
  if(me===hoursRun&&T===trip)refreshAlerts(d);
 }catch(e){console.warn('horaires',e);if(again&&navigator.onLine)setTimeout(()=>{if(me===hoursRun&&T===trip&&onDay())hoursDay(d,false)},15000)}
}
/* arrivée estimée d'après l'enchaînement de la journée : trop tard pour un lieu qui ferme ? */
function tooLate(d,s,i,l,when){
 if(!timed(d)||(d.date===today_()&&when[i]<nowMin()))return[];
 const t=when[i],need=Math.min(stay(s),30),end=l.at(-1)[1];if(end>=t+need)return[];
 const about=hm(Math.round(t/5)*5),left=Math.floor((end-t)/5)*5;
 return[{i,late:true,t:`À ce rythme, tu arriverais vers ${about} à « ${s.name} », qui ferme à ${hm(end)}${left>=5?` : il resterait ${left} min`:''}. À vérifier.`}];
}
function hoursAlerts(d){
 const when=schedule(d);return d.steps.flatMap((s,i)=>{const h=wanted(s)&&hoursOf(s)?.h,l=h&&slots(h,d.date,s);if(!l)return[];
  if(!l.length)return[{i,t:`« ${s.name} » semble fermé ${fr(d.date,{weekday:'long',day:'numeric',month:'long'})}. À vérifier sur le site officiel.`}];
  const f=fixedTime(d,i),t=clock(Math.min(1395,when[i])),p=f?[f,f]:held(s)?span(s):moment(s)?[t,clock(Math.min(1439,when[i]+45))]:null;if(!f&&!held(s)){const z=tooLate(d,s,i,l,when);if(z.length||!p)return z}const a=toMin(p[0]),b=toMin(p[1]);
  return l.some(([x,y])=>x<=b&&(a===b?y>a:y>a+15))?(f?[]:tooLate(d,s,i,l,when)):[{i,t:`« ${s.name} » est prévu ${f?'à '+hm(f):held(s)?`« ${s.time} »`:'vers '+about5(when[i])}, mais les horaires connus sont ${slotText(l)}. À vérifier.`}];
 });
}
/* rien de connu : on le dit, pour un musée ou un restaurant ; une place ou un parc n'a souvent pas d'horaires */
const noHours=(d,s)=>wanted(s)&&['in','eat'].includes(typeOf(s))&&!s.hours?`<p><b>Horaires inconnus</b><small>${hoursOf(s)?'Ils ne sont pas renseignés pour ce lieu.':'Mapstep ne les a pas encore trouvés.'} <a target="_blank" rel="noopener" href="${esc(/^https?:\/\//i.test(hoursOf(s)?.site)?hoursOf(s).site:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.name+', '+whereOf(d))}`)}">Vérifier</a></small></p>`:'';
function hoursLine(d,s){const x=hoursOf(s),l=x?.h&&slots(x.h,d.date,s);if(!l)return noHours(d,s);
 const site=/^https?:\/\//i.test(x.site)?` · <a target="_blank" rel="noopener" href="${esc(x.site)}">Site officiel</a>`:'';
 return`<p><b>Horaires ce jour-là</b><br>${l.length?cap(slotText(l)):'Semble fermé'}<small>D’après OpenStreetMap, à vérifier${site}</small></p>`}

/* autour d'un point */
const KINDS={cafe:['Café','[amenity~"^(cafe|ice_cream)$"]','Restaurant'],resto:['Restaurant','[amenity=restaurant]','Restaurant'],rapide:['Sur le pouce','[~"^(amenity|shop)$"~"^(fast_food|food_court|bakery|sandwich)$"]','Restaurant'],pub:['Pub ou bar','[amenity~"^(pub|bar)$"]','Restaurant'],voir:['À visiter','[tourism~"^(museum|attraction|gallery|viewpoint)$"][name]','Visite'],parc:['Parc','[leisure~"^(park|garden)$"][name]','Pause'],wc:['Toilettes','[amenity=toilets][access!~"^(private|customers|no)$"]','Pause'],courses:['Supermarché','[shop~"^(supermarket|convenience)$"]','Supermarché'],pharma:['Pharmacie','[amenity=pharmacy]','Pause'],argent:['Distributeur','[amenity=atm]','Pause']};
/* secours sans horaires */
const TAGS={cafe:'amenity:cafe',resto:'amenity:restaurant',rapide:'amenity:fast_food',pub:'amenity:pub',voir:'tourism:museum',parc:'leisure:park',wc:'amenity:toilets',courses:'shop:supermarket',pharma:'amenity:pharmacy',argent:'amenity:atm'};
async function photonNear(kind,la,ln){return(await json(`https://photon.komoot.io/reverse?lat=${la}&lon=${ln}&radius=1.5&limit=30&osm_tag=${TAGS[kind]}`)).features.map(f=>({lat:f.geometry.coordinates[1],lng:f.geometry.coordinates[0],g:{name:f.properties.name}}))}
/* recherches gardées sur l'appareil : fraîches une semaine, plus anciennes si le réseau manque */
async function nearbyPlaces(kind,la,ln){
 const k=['4',kind,la,ln].join(),kept=ls.get('autour',{}),old=kept[k];if(old?.at>Date.now()-7*864e5&&!old.poor)return old;
 let l=[],poor=false;
 try{for(const r of[500,1500]){l=(await overpass(`[out:json][timeout:15];nwr(around:${r},${la},${ln})${KINDS[kind][1]};out center tags 250;`,6)).map(e=>({...spot(e),g:e.tags||{}})).filter(x=>x.lat!=null&&!x.g['disused:amenity']);if(l.length>=5)break}}
 catch(e){if(old)return old;l=await photonNear(kind,la,ln);poor=true}
 const c={lat:+la,lng:+ln},pick=({name,opening_hours,cuisine,fee,...g})=>({name:g['name:fr']||name,opening_hours,cuisine,fee,...details(g,cuisine)});
 const v={at:Date.now(),poor,l:l.sort((a,b)=>km(c,a)-km(c,b)).slice(0,60).map(x=>({lat:x.lat,lng:x.lng,g:pick(x.g)}))};
 quiet('autour',Object.fromEntries([[k,v],...Object.entries(kept).filter(x=>x[0]!==k)].slice(0,25)));return v;
}
/* ce que la fiche OpenStreetMap dit du lieu ; beaucoup de fiches sont incomplètes */
const DIETS={vegetarian:'végétarien',vegan:'végan',gluten_free:'sans gluten',lactose_free:'sans lactose',halal:'halal',kosher:'casher'},FOOD=['cafe','resto','rapide','pub'];
const web=u=>{u=String(u||'').split(';')[0].trim();if(/^[\w-]+(\.[\w-]+)+(\/|$)/.test(u))u='https://'+u;return/^https?:\/\//i.test(u)?u:undefined};
function details(g,cuisine=''){
 const diet=Object.keys(DIETS).filter(k=>['yes','only','limited'].includes(g['diet:'+k])||cuisine.split(';').includes(k)).map(k=>g['diet:'+k]==='only'?'100 % '+DIETS[k]:DIETS[k]);
 const price=g['price:range']||g.price_range||g['price_level'];
 return{diet:diet.length?diet:undefined,noveg:g['diet:vegetarian']==='no'||undefined,price:price&&price.length<25?price:undefined,menu:web(g['website:menu'])||web(g['menu:url'])||web(g['contact:menu']),...facts_(g),site:web(g.website)||web(g['contact:website'])||web(g.url),tel:(g.phone||g['contact:phone']||'').split(';')[0].replace(/[^\d+]/g,'')||undefined,book:g.reservation,street:g['addr:street']?[g['addr:housenumber'],g['addr:street'],g['addr:city']].filter(Boolean).join(' '):undefined};
}
/* de quoi écrire une courte description et trouver une photo */
const PLUS={outdoor_seating:'terrasse',takeaway:'à emporter',delivery:'livraison',internet_access:'Wi-Fi',wheelchair:'accès fauteuil roulant',live_music:'musique en direct',real_ale:'bières artisanales'};
function facts_(g){
 const plus=Object.keys(PLUS).filter(k=>g[k]&&!['no','limited','unknown'].includes(g[k])).map(k=>PLUS[k]),t=(g['description:fr']||'').trim();
 return{plus:plus.length?plus:undefined,about:t?t.slice(0,180)+(t.length>180?'…':''):undefined,img:web(g.image),file:/^File:/i.test(g.wikimedia_commons||'')?g.wikimedia_commons.slice(5):undefined,wp:g.wikipedia};
}
const CUISINE={indian:'indienne',south_indian:'sud-indienne',pakistani:'pakistanaise',bangladeshi:'bangladaise',italian:'italienne',italian_pizza:'pizza',pizza:'pizza',pasta:'pâtes',chinese:'chinoise',cantonese:'cantonaise',japanese:'japonaise',sushi:'sushi',ramen:'ramen',noodle:'nouilles',udon:'udon',korean:'coréenne',thai:'thaïe',vietnamese:'vietnamienne',malaysian:'malaisienne',asian:'asiatique',french:'française',british:'britannique',english:'anglaise',regional:'régionale',local:'locale',european:'européenne',spanish:'espagnole',tapas:'tapas',portuguese:'portugaise',greek:'grecque',turkish:'turque',lebanese:'libanaise',middle_eastern:'du Moyen-Orient',mediterranean:'méditerranéenne',israeli:'israélienne',persian:'persane',iranian:'iranienne',moroccan:'marocaine',ethiopian:'éthiopienne',african:'africaine',caribbean:'caribéenne',jamaican:'jamaïcaine',mexican:'mexicaine','tex-mex':'tex-mex',american:'américaine',brazilian:'brésilienne',argentinian:'argentine',peruvian:'péruvienne',german:'allemande',polish:'polonaise',russian:'russe',international:'internationale',fusion:'fusion',burger:'burgers',sandwich:'sandwichs',kebab:'kebab',chicken:'poulet',fish_and_chips:'fish and chips',fish:'poisson',seafood:'fruits de mer',steak_house:'viandes grillées',steak:'viandes grillées',grill:'grillades',barbecue:'barbecue',bbq:'barbecue',breakfast:'petit déjeuner',brunch:'brunch',coffee_shop:'café',coffee:'café',tea:'thé',bubble_tea:'bubble tea',cake:'gâteaux',pastry:'pâtisseries',bakery:'boulangerie',dessert:'desserts',donut:'donuts',bagel:'bagels',crepe:'crêpes',ice_cream:'glaces',juice:'jus de fruits',salad:'salades',soup:'soupes',pie:'tourtes',falafel:'falafels',dumpling:'raviolis',curry:'currys',vegetarian:'végétarienne',vegan:'végane'};
function aboutOf(x,kind){
 if(x.g.about)return x.g.about;
 const l=[...new Set((x.g.cuisine||'').split(';').map(y=>CUISINE[norm(y).replace(/ /g,'_')]).filter(Boolean))].filter(y=>kind!=='cafe'||y!=='café').slice(0,3),dish=y=>/s$|^(pizza|pâtes|sushi|ramen|udon|tapas|kebab|poulet|poisson|fish|barbecue|petit|brunch|café|thé|gâteaux|bubble|boulangerie|tex)/.test(y)&&!/^(du |sud-)/.test(y);
 const a=l.filter(y=>!dish(y)),b=l.filter(dish),p=x.g.plus||[];
 return[{cafe:'Café',resto:'Restaurant',rapide:'Sur le pouce',pub:'Pub ou bar'}[kind]+(a.length?`, cuisine ${a.join(' et ')}`:'')+(b.length?` : ${b.join(', ')}`:''),p.length?cap(p.join(', ')):''].filter(Boolean).join('. ')+'.';
}
/* photo du lieu : celle de sa fiche, sinon Wikipédia, sinon une photo libre de Wikimedia Commons prise à moins de 150 m et dont le titre contient le nom */
const PHOTO_KINDS=['cafe','resto','rapide','pub','voir','parc'],plain_=t=>{const e=new DOMParser().parseFromString(String(t||''),'text/html');return e.body.textContent.trim().slice(0,60)};
const commons=q=>calm('https://commons.wikimedia.org/w/api.php?origin=*&format=json&action=query&prop=imageinfo&iiprop=url%7Cextmetadata%7Cmime&iiurlwidth=640&'+q).then(r=>Object.values(r.query?.pages||{}).sort((a,b)=>(a.index||0)-(b.index||0)).filter(p=>p.imageinfo?.[0]?.thumburl&&/^image\/(jpeg|png|webp)/.test(p.imageinfo[0].mime)).map(p=>{const i=p.imageinfo[0],m=i.extmetadata||{};return{t:p.title,u:i.thumburl,by:[plain_(m.Artist?.value),plain_(m.LicenseShortName?.value)].filter(Boolean).join(', ')||'Wikimedia Commons',l:i.descriptionurl}}));
/* Wikimedia limite les demandes rapprochées (erreur 429, parfois vue comme une panne) : une pause, un seul nouvel essai */
const calm=u=>json(u).catch(async e=>{if(!navigator.onLine||/^\d+$/.test(e.message)&&e.message!=='429')throw e;await new Promise(r=>setTimeout(r,5000));return json(u)});
async function findPhoto(x){
 const name=norm(x.g.name),words=t=>` ${norm(t).replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim()} `;
 let file=x.g.file;const m=(x.g.img||'').match(/^https:\/\/(?:commons\.wikimedia\.org\/wiki\/File:|upload\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?\w\/\w\w\/)([^/?#]+)/);if(!file&&m)try{file=decodeURIComponent(m[1])}catch{}
 if(file){const[p]=await commons('titles='+encodeURIComponent('File:'+file));if(p)return[p]}
 const w=(x.g.wp||'').match(/^([a-z-]{2,12}):(.+)$/);
 if(w){const r=await json(`https://${w[1]}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(w[2])}`).catch(()=>null);if(r?.thumbnail?.source)return[{u:sharper(r.thumbnail.source,{width:1},r.originalimage)[0]||r.thumbnail.source,by:'Wikipédia',l:r.content_urls?.desktop?.page}]}
 if(name.length<4||/^(cafe|coffee|restaurant|the (cafe|kitchen|restaurant)|pub|bar|bakery|kitchen|pizza|sushi|burger|kebab)$/.test(name))return[];
 const l=await commons(`generator=search&gsrnamespace=6&gsrlimit=5&gsrsearch=${encodeURIComponent(`intitle:"${x.g.name.replace(/"/g,'')}" nearcoord:150m,${(+x.lat).toFixed(5)},${(+x.lng).toFixed(5)}`)}`);
 return l.filter(p=>words(p.t).includes(words(x.g.name))).slice(0,3);
}
/* une recherche à la fois, seulement pour les lieux visibles ; le résultat est gardé, même « pas de photo ». Une autre recherche vide la file. */
let photoLine=Promise.resolve();
function photoOf(x,wanted){
 const k=norm(x.g.name)+'|'+near5(x),kept=ls.get('photos',{});if(k in kept)return Promise.resolve(kept[k]);
 return photoLine=photoLine.catch(()=>{}).then(async()=>{if(!wanted())return[];const l=(await findPhoto(x)).map(({u,by,l})=>({u,by,l}));quiet('photos',Object.fromEntries([[k,l],...Object.entries(ls.get('photos',{}))].slice(0,300)));await new Promise(r=>setTimeout(r,600));return l});
}
const cssUrl=u=>`url("${String(u).replace(/["\\\n]/g,encodeURIComponent)}")`;
const credit=p=>`<small class="by">${web(p.l)?`<a target="_blank" rel="noopener" href="${esc(web(p.l))}">${esc(p.by)}</a>`:esc(p.by)}</small>`;
function showPhotos(a){
 const o=new IntersectionObserver(es=>es.forEach(async e=>{if(!e.isIntersecting)return;o.unobserve(e.target);const x=a.list[+e.target.dataset.i];
  const l=(await photoOf(x,()=>S.open&&e.target.isConnected).catch(()=>[])).filter(p=>/^https:/.test(p.u)),f=e.target.querySelector('.shots');if(!l.length||!f)return;x.photo=l[0];
  f.innerHTML=l.map(p=>`<figure><img alt="Photo de ${esc(x.name)}" loading="lazy" src="${esc(p.u)}">${credit(p)}</figure>`).join('');f.querySelectorAll('img').forEach(i=>i.onerror=()=>i.parentNode.remove());f.hidden=false}),{root:S,rootMargin:'200px'});
 document.querySelectorAll('#found .found').forEach(e=>o.observe(e));
}
/* information du lieu si elle existe, sinon simple conseil selon le type de lieu et le jour */
function bookTip(g,kind,date){
 const known={required:'Réservation obligatoire',only:'Réservation obligatoire',members_only:'Réservé aux membres',recommended:'Réservation conseillée',yes:'Réservation possible',no:'Ne prend pas de réservation'}[g.book];if(known)return known;
 if(kind!=='resto')return kind==='pub'?'Conseil : réserve seulement si vous êtes nombreux':'Conseil : pas besoin de réserver en général';
 const w=day_(date).getDay();return w===5||w===6?`Conseil : réserve pour ${w===5?'vendredi':'samedi'} soir, c’est souvent complet`:'Conseil : réserve pour le soir, c’est plus sûr';
}
const mapsPage=x=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.name+' '+(x.g.street||`${+x.lat},${+x.lng}`))}`;
const plansPage=x=>`https://maps.apple.com/?q=${encodeURIComponent(x.name)}&ll=${+x.lat},${+x.lng}`;
/* gamme de prix par personne : celle de la fiche si elle existe, sinon estimation d'après le type de lieu et de cuisine */
const CHEAP=/kebab|sandwich|chicken|fish_and_chips|bagel|falafel|burger|hot_?dog|street|donut|crepe|bubble_tea|coffee|noodle|ramen|dumpling|pie/,DEAR=/steak|fine_dining|french|seafood|oyster|lobster|omakase|kaiseki/,VEGGY=/indian|leban|falafel|pizza|italian|vietnam|thai|mexican|mediterran|ethiopian|middle_east|sri_lanka|nepal|greek|turkish|israeli|asian|salad/;
function priceOf(g,kind){
 const p=String(g.price||'').trim(),sign=p.match(/^[€£$]{1,4}$/),n=(p.match(/\d+(?:[.,]\d+)?/g)||[]).map(x=>+x.replace(',','.')),lvl=k=>'€'.repeat(Math.max(1,Math.min(3,k)));
 if(sign)return{t:lvl(p.length),sure:true};
 if(n.length===1&&/^[1-4]$/.test(p))return{t:lvl(n[0]),sure:true};
 if(n.length){const m=n.slice(0,2).reduce((a,b)=>a+b,0)/Math.min(2,n.length);return{t:lvl(m<15?1:m<=35?2:3),sure:true,note:p}}
 const c=norm(g.cuisine);return{t:lvl(kind==='cafe'||kind==='rapide'?1:kind==='pub'?2:DEAR.test(c)?3:CHEAP.test(c)?1:2),sure:false};
}
const dietOf=g=>g.diet?.length?{t:g.diet.join(', '),sure:true}:g.noveg?{t:'pas d’option végétarienne',sure:true}:VEGGY.test(norm(g.cuisine))?{t:'végétarien probable',sure:false}:null;
const cap=t=>t[0].toUpperCase()+t.slice(1);
const foodInfo=(x,kind,date,noon)=>{if(!FOOD.includes(kind))return'';const p=priceOf(x.g,kind),d=dietOf(x.g);
 return`<span class="tags"><span class="tag${p.sure?' sure':''}"><b>${p.t}</b>${p.sure?p.note?` ${esc(p.note)}`:'':' estimé'}</span><span class="tag${d?.sure&&x.g.diet?' sure':''}">${ic('tree',16)} ${d?esc(cap(d.t)):'Options non renseignées'}</span></span>${noon&&!x.g.book?'':`<small>${bookTip(x.g,kind,date)}</small>`}`};
/* gardé avec l'étape ajoutée */
const foodNote=(x,kind)=>{const p=priceOf(x.g,kind),d=dietOf(x.g);return`${p.t}${p.sure?p.note?` (${p.note})`:'':' (estimation)'}${d?', '+d.t:''}`};
const foodLinks=(x,kind)=>FOOD.includes(kind)?`${x.g.menu||x.g.site?`<a class="btn" target="_blank" rel="noopener" href="${esc(x.g.menu||x.g.site)}">${x.g.menu?'Menu':'Site et menu'}</a>`:''}${x.g.tel&&kind==='resto'?`<a class="btn" href="tel:${esc(x.g.tel)}">Appeler</a>`:''}`:'';
let around=null,search=0;
const filters={open:false,veg:false,price:''};
/* message court, ou rangée de cartes ; filtres à part, en haut */
function setFound(html,bar=''){around.html=html;const b=$('#found');if(!b)return;b.innerHTML=html;b.classList.toggle('cards_',html.includes('class="ncards'));$('#nearbar').innerHTML=bar}
async function look(kind){
 const a=around,me=++search;a.kind=kind;a.list=[];a.quick=false;a.html=`<div class="nsay">${waitM('Recherche…')}</div>`;aroundSheet();
 const label=KINDS[kind][0],la=(+(a.at||a).lat).toFixed(3),ln=(+(a.at||a).lng).toFixed(3); /* position arrondie à 100 m environ */
 const live=()=>me===search&&around===a;
 const show=(l,poor,quick)=>{const now=new Date(),min=now.getHours()*60+now.getMinutes(),m=a.meal;
  a.poor=poor;a.quick=quick;a.all=l.map(x=>{const s=slots(x.g.opening_hours,a.date,x),y=slots(x.g.opening_hours,add(a.date,-1),x),open=s&&(m?s.some(([p,q])=>p<=m.at&&q>m.at):a.step?s.length>0:s.some(([p,q])=>p<=min&&q>min)||!!y?.some(([,q])=>q-1440>min)),d=km(a,x);
   /* au déjeuner : le détour vers l'étape suivante compte, et les enseignes connues passent devant */
   return{...x,d,way:d+(m?.to?km(x,m.to)-km(a,m.to):0)-(m&&kind==='courses'&&SHOPS.test(norm(x.g.name))?.3:0),name:x.g.name||label,s,open,shut:!!s&&!open}}).sort((x,y)=>x.shut-y.shut||x.way-y.way);
  const kept=a.touched&&a.list[nearAt];drawFound();
  /* la liste complète remplace la liste rapide : le lieu regardé reste choisi */
  const i=kept?a.list.findIndex(x=>km(x,kept)<.03&&norm(x.name)===norm(kept.name)):-1;if(i>0)nearPick(i,true)};
 /* réponse lente : une liste rapide, sans horaires, en attendant */
 a.touched=false;let over=false;const quick=setTimeout(async()=>{try{const l=await photonNear(kind,la,ln);if(!over&&live()&&l.length)show(l.map(x=>({...x,g:{...x.g}})),true,true)}catch{}},3500);
 try{const{l,poor}=await nearbyPlaces(kind,la,ln);over=true;
  if(l.some(x=>x.g.opening_hours))await loadHours().catch(()=>{});if(live())show(l,poor);
 }catch(e){over=true;console.warn(e);if(live()&&!a.quick)setFound('<div class="nsay"><p>La recherche ne répond pas. Réessaie dans une minute.</p></div>');else if(live()){a.quick=false;drawFound()}}finally{clearTimeout(quick)}
}
function drawFound(){
 const a=around,kind=a.kind,food=FOOD.includes(kind),m=a.meal,f=filters,any=a.all.length,hours=a.all.some(x=>x.s);
 const pass=x=>(!f.open||!hours||x.open)&&(!food||(!f.veg||/végé|végan/.test(dietOf(x.g)?.t||'')&&!x.g.noveg)&&(!f.price||priceOf(x.g,kind).t===f.price));
 const l=a.all.filter(pass),chip=(k,v,on,t)=>`<button class="chip small ${on?'on':''}" data-a="filter" data-v="${k}" data-x="${v}" aria-pressed="${on}">${t}</button>`;
 a.list=l.slice(0,30);
 const bar=any&&(food||hours)?`<div class="row filters">${hours?chip('open','',f.open,m||a.step?'Ouvert à ce moment':'Ouvert maintenant'):''}${food?chip('veg','',f.veg,'Végétarien')+['€','€€','€€€'].map(p=>chip('price',p,f.price===p,p)).join(''):''}</div>`:'';
 const about=x=>food?aboutOf(x,kind):m?`Sandwichs, salades et boissons à emporter en général.${curOf()==='GBP'&&SHOPS.test(norm(x.g.name))?' Formule déjeuner (« meal deal ») souvent proposée.':''}`:'';
 const plus=!!$('#found')?.classList.contains('vaste'),fine=`<p class="fine"><small>${food?'Par personne : <span class="nb">€ moins de 15 €</span>, <span class="nb">€€ de 15 à 35 €</span>, <span class="nb">€€€ plus de 35 €</span>. « Estimé » : d’après le type de cuisine, pas le vrai menu. ':''}Lieux, horaires, options et prix : © OpenStreetMap, à vérifier sur place.${PHOTO_KINDS.includes(kind)?' Photos : Wikimedia Commons. Quand il n’y en a pas, Google Maps en montre souvent.':''}</small></p>`;
 const card=(x,i)=>`<div class="found" data-i="${i}"><div class="shots" hidden></div><div><b>${esc(x.name)}</b><small class="dist">${x.d<1?Math.max(10,Math.round(x.d*100)*10)+' m':x.d.toFixed(1).replace('.',',')+' km'}${x.g.fee==='yes'?' · payant':x.g.fee==='no'?' · gratuit':''}</small>${x.s?`<small class="${x.shut?'shut':'open'}">${m&&x.shut&&x.s.length?'Fermé à cette heure-là : '+slotText(x.s):a.step?(x.s.length?'Ce jour-là : '+slotText(x.s):'Fermé ce jour-là'):x.open?'Ouvert · '+slotText(x.s):'Fermé en ce moment'}</small>`:''}${about(x)?`<p class="about">${esc(about(x))}</p>`:''}${foodInfo(x,kind,a.date,!!m)}</div><div class="row"><button class="add big" data-a="addfound" data-v="${i}">${ic('more',18)} Ajouter</button>${m?'':`<button data-a="keepfound" data-v="${i}">${kept_(x)?'Gardé':'Garder'}</button>`}<button data-a="nearmore" aria-expanded="${plus}">${plus?'Réduire':'Détails'}</button><a class="btn" target="_blank" rel="noopener" href="${esc(plansPage(x))}">Plans</a><a class="btn" target="_blank" rel="noopener" href="${esc(mapsPage(x))}">Google Maps</a>${foodLinks(x,kind)}</div>${fine}</div>`;
 const hid=f.open&&hours||food&&f.veg,tell=[a.quick?'Liste rapide, les horaires arrivent…':a.poor?'Les horaires ne chargent pas.':'',hid&&l.length?'Les lieux sans information sont masqués.':''].filter(Boolean).join(' ');
 setFound(!any?'<div class="nsay"><p>Rien à moins de 1,5 km. Déplace la carte pour chercher plus loin.</p></div>':!l.length?'<div class="nsay"><p>Aucun lieu avec ces filtres.</p><button data-a="filter" data-v="none">Enlever les filtres</button></div>':(tell?`<p class="ntell">${tell}</p>`:'')+`<div class="ncards">${a.list.map(card).join('')}</div>`,bar);
 nearPaint();
 if(PHOTO_KINDS.includes(kind)&&a.list.length)showPhotos(a);
}
/* étape ou envie tirée d'un résultat */
function foundStep(x,kind){
 const food=FOOD.includes(kind);
 return{cat:KINDS[kind][2],time:'',name:x.name,lat:+(+x.lat).toFixed(5),lng:+(+x.lng).toFixed(5),...(QUICK[kind]?{duration:QUICK[kind]}:{}),...(['courses','pharma'].includes(kind)?{lieu:'Intérieur'}:{}),...(food?{eat:foodNote(x,kind),about:aboutOf(x,kind)}:{}),...(x.photo?{photo:{u:x.photo.u,by:x.photo.by,l:x.photo.l}}:{}),...(food&&['required','only','recommended'].includes(x.g.book)?{booking:'Table à réserver'}:{})};
}
/* un arrêt rapide ne dure pas aussi longtemps qu'une pause */
const QUICK={wc:'5 min',argent:'5 min',pharma:'10 min',courses:'15 min'};
const kept_=x=>wishes().find(w=>w.name===x.name&&placed(w)&&km(w,x)<.02);
/* l'hôtel de la journée : celui du départ, sinon celui du soir */
const bedPoint=(d,eve)=>{const n=T.days.indexOf(d),l=[origin(d),n>0&&nightOf(n-1),nightOf(n),homeOf(d)?.to];return(eve?l.reverse():l).find(x=>x&&placed(x)&&(!x.step||sleeps(x.step)))};
/* hôtel touché, sur la ligne ou sur la carte : ce qu'on peut y faire */
function bedSheet(eve){
 const d=curDay(),h=bedPoint(d,eve);if(!h)return hotelForm();const n=T.days.indexOf(d),a=h.address||h.step?.address||(h.name===T.travel?.hotel?T.travel.hotelAddr:'');
 S.innerHTML=`<div class="phead bedhead"><span class="thumb move">${ic('bed',28)}</span><div class="txt"><h2 tabindex="-1" autofocus>${esc(h.name)}</h2>${a?`<small>${esc(a)}</small>`:''}</div></div><button class="big" data-a="aroundbed" data-v="${eve?'soir':''}">${ic('near',20)} Autour de l’hôtel</button><a class="btn wide" target="_blank" rel="noopener" href="${goto_(h)}">Y aller ${ic('out',20)}</a>${eve&&n===T.days.length-1?'':`<button class="wide" data-a="bededit" data-v="${eve?T.days[n+1].date:d.date}">Modifier l’hôtel</button>`}<button class="ghost" data-a="close">Fermer</button>`;
 if(!S.open)S.showModal();S.scrollTop=0;
}
const bedActions={bed:(b,v)=>bedSheet(v==='soir'),bededit:(b,v)=>{S.close();hotelForm(T.days.find(x=>x.date===v))}};
const placeActions={
 aroundbed:(b,v)=>{const d=T.days.find(x=>x.date===b.closest('[data-day]')?.dataset.day)||curDay(),h=bedPoint(d,v==='soir');if(!h)return;around={step:h,lat:h.lat,lng:h.lng,date:d.date};aroundSheet()},
 /* sans endroit connu (hôtel noté par son nom…), on le cherche d'abord */
 around:async(b,v)=>{const d=T.days.find(x=>x.date===sel)||T.days[0],s=d.steps[+v],trip=T;if(!s)return;
  if(!placed(s)){b.disabled=true;b.textContent='Recherche…';busy++;try{await locate(s,d)}finally{busy--}if(T!==trip)return;if(b.isConnected){b.disabled=false;b.textContent='Autour'}if(!placed(s))return toast('Lieu introuvable. Ajoute son adresse avec « Modifier ».');save();if(!b.isConnected)return render()}
  around={step:s,lat:s.lat,lng:s.lng,date:d.date,after:s};aroundSheet();S.scrollTop=0},
 aroundme:()=>{if(!navigator.geolocation)return toast('Position indisponible.');toast('Recherche de ta position…');navigator.geolocation.getCurrentPosition(p=>{if(!T||S.open)return;document.querySelector('#toast')?.remove();around={lat:p.coords.latitude,lng:p.coords.longitude,date:iso(new Date())};aroundSheet()},()=>toast('Position indisponible. Vérifie l’autorisation de localisation.'),{enableHighAccuracy:true,timeout:15000,maximumAge:60000})},
 kind:(b,v)=>look(v),
 filter:(b,v)=>{if(v==='none')Object.assign(filters,{open:false,veg:false,price:''});else if(v==='price')filters.price=filters.price===b.dataset.x?'':b.dataset.x;else filters[v]=!filters[v];drawFound()},
 keepfound:(b,v)=>{const x=around.list[+v],w=kept_(x);if(w)T.wishes.splice(T.wishes.indexOf(w),1);else(T.wishes??=[]).push(wishFields(foundStep(x,around.kind)));save();b.textContent=w?'Garder':'Gardé';around.changed=true},
 addfound:(b,v)=>{const a=around,x=a.list[+v],before=structuredClone(T.days),date=a.step?a.date:T.days.some(y=>y.date===a.date)?a.date:sel,d=T.days.find(y=>y.date===date)||T.days[0];
  const o={...foundStep(x,a.kind),...(a.meal?{time:'Midi',meal:true,...(['rapide','courses'].includes(a.kind)?{duration:'30 min'}:{})}:{})},i=a.step?d.steps.findIndex(y=>y===a.step||y.name===a.step.name&&y.lat===a.step.lat):-1;
  if(i<0)insert(d.steps,o);else d.steps.splice(i+1,0,o);sel=d.date;S.close();save();render();toast(`« ${o.name} » ajouté au ${fr(d.date)}.`,before)}
};
