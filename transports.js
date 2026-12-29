/* beaucoup de réseaux écrivent leurs arrêts EN CAPITALES : on les rend lisibles, sans toucher aux sigles courts */
const calmCaps=s=>{s=String(s||'');return/\p{Ll}/u.test(s)||!/\p{Lu}{4}/u.test(s)?s:s.replace(/\p{Lu}{4,}/gu,w=>w[0]+w.slice(1).toLowerCase()).replace(/(?<=\s)(DI|DE|DEL|DELLA|DA|DU|DES|LA|LE|LES|AL|EL|E|ET|SUR)(?=\s)/g,w=>w.toLowerCase())};
/* Transports en commun hors de Londres : horaires réunis par Transitous (https://transitous.org, voir transitous.org/sources).
   Service bénévole : une requête à la fois, résultats gardés 30 jours. Là où il ne connaît rien, la durée reste estimée. */
const PLAN='https://api.transitous.org/api/v5/plan?';
/* modes du service pour chaque moyen de transport du voyage, et leur nom ici */
const WORLD={tube:{SUBWAY:'tube'},bus:{BUS:'bus',COACH:'coach'},train:{SUBURBAN:'national-rail',REGIONAL_RAIL:'national-rail',REGIONAL_FAST_RAIL:'national-rail',HIGHSPEED_RAIL:'national-rail',LONG_DISTANCE:'national-rail',NIGHT_RAIL:'national-rail'},tram:{TRAM:'tram'},boat:{FERRY:'river-bus'},cable:{AERIAL_LIFT:'cable-car',FUNICULAR:'funicular'}};
const worldModes=()=>Object.assign({},...moves().map(k=>WORLD[k]||{}));
const isWorld=(a,b)=>!(inLondon(a)&&inLondon(b));
/* fuseau horaire des lieux, appris avec la première réponse ; avant cela, déduit de la longitude */
let tzones={};try{tzones=JSON.parse(localStorage.getItem('fuseaux'))||{}}catch{}
const tzKey=p=>Math.round(p.lat)+','+Math.round(p.lng);
/* « 2027-06-12T21:05 » à l'heure du lieu */
const localTime=(utc,tz)=>new Intl.DateTimeFormat('sv-SE',{timeZone:tz,dateStyle:'short',timeStyle:'short'}).format(new Date(utc)).replace(' ','T');
function toUtc(date,time,p){
 const wall=Date.parse(`${date}T${time}:00Z`),tz=tzones[tzKey(p)];
 if(!tz)return new Date(wall-Math.round(p.lng/15)*36e5);
 let t=wall;for(let i=0;i<2;i++)t+=wall-Date.parse(localTime(t,tz)+':00Z');return new Date(t);
}
/* tracé compressé du service */
function unpack(g){
 const s=g?.points||'',f=10**(g?.precision??6),out=[];let i=0,lat=0,lng=0;
 const next=()=>{let r=0,n=0,b;do{b=s.charCodeAt(i++)-63;r+=(b&31)*2**n;n+=5}while(b>=32&&i<s.length);return r%2?-(r+1)/2:r/2};
 while(i<s.length){lat+=next();lng+=next();out.push([lat/f,lng/f])}return out;
}
const hexColor=c=>/^[0-9a-f]{6}$/i.test(c||'')&&!/^f[0-9a-f]f[0-9a-f]f[0-9a-f]$/i.test(c)?'#'+c.toLowerCase():'';
/* texte foncé sur les couleurs claires */
const ink=c=>{if(LIGHT.includes(c))return'#111';if(Object.values(LINES).includes(c)||Object.values(MODES).some(m=>m[1]===c))return'#fff';const[r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));return r*.299+g*.587+b*.114>150?'#111':'#fff'};
const worldName=l=>String(l.displayName||l.routeShortName||l.routeLongName||'').trim().slice(0,26);
const worldDir=l=>/^[A-Z]{4}$/.test(l.headsign||'')&&/RER|Transilien|SNCF/i.test(l.agencyName||'')?''/* code de mission, pas une destination */:calmCaps(String(l.headsign||'').replace(/^\([^)]*\)\s*/,'').trim().slice(0,60));
function worldLeg(l,names){
 const min=Math.max(1,Math.round(l.duration/60)),w=unpack(l.legGeometry),way=w.length>1?thin(w):undefined;if(l.mode==='WALK')return{mode:'walking',min,way};
 const name=worldName(l);
 return{mode:names[l.mode],min,name,id:'',color:hexColor(l.routeColor),sid:l.from.stopId||'',dir:worldDir(l),from:calmCaps(stopName(l.from.name)),to:calmCaps(stopName(l.to.name)),stops:(l.intermediateStops?.length||0)+1,at:l.startTime,way};
}
/* itinéraires possibles, seulement avec les moyens choisis */
async function tripPlan(a,b,{date,time,arrive=false,modes=worldModes()}){
 const ask=()=>json(PLAN+new URLSearchParams({fromPlace:`${+a.lat},${+a.lng}`,toPlace:`${+b.lat},${+b.lng}`,time:toUtc(date,time,arrive?b:a).toISOString(),arriveBy:arrive,numItineraries:prefer()?5:3,transitModes:Object.keys(modes).join()}),20000);
 const p=arrive?b:a,k=tzKey(p),before=toUtc(date,time,p).getTime();let r=await ask();
 const tz=(r.itineraries||[]).flatMap(i=>i.legs).flatMap(l=>[l.from.tz,l.to.tz]).find(Boolean);
 if(tz&&!tzones[k]){tzones[k]=tz;quiet('fuseaux',tzones);if(Math.abs(toUtc(date,time,p)-before)>=36e5){await new Promise(x=>setTimeout(x,1000));r=await ask()}}
 return(r.itineraries||[]).filter(i=>i.legs.some(l=>l.mode!=='WALK')&&i.legs.every(l=>l.mode==='WALK'||modes[l.mode])&&!i.legs.some(l=>l.cancelled)).map(i=>({min:Math.max(1,Math.round(i.duration/60)),start:i.startTime,rides:i.legs.filter(l=>l.mode!=='WALK').length,legs:i.legs.filter(l=>l.mode!=='WALK'||l.duration>=60).map(l=>worldLeg(l,modes))}));
}
const quickest=l=>l.sort((x,y)=>wayCost(x)-wayCost(y))[0];
/* ---- d'une ville à la suivante ---- */
const townKey=(a,b)=>near5(a)+'>'+near5(b)+'@villes'+moveKey();
function townMove(d){
 const n=T.days.indexOf(d),a=n>0&&baseOf(T.days[n-1]),b=baseOf(d);
 return a&&b&&norm(a.name)!==norm(b.name)&&placed(a)&&placed(b)&&km(a,b)>=4&&km(a,b)<900&&Object.keys(worldModes()).length?{a,b,k:townKey(a,b)}:null;
}
function townText(d){
 const w=townMove(d),r=w&&trips_[w.k];if(!r?.min)return'';const n=r.legs.filter(l=>l.mode!=='walking').length;
 return`<small><b>Environ ${mins(r.min)}</b> de centre à centre, ${n>1?`${n-1} changement${n>2?'s':''}`:'direct'}. Exemple à vérifier avant d’acheter :</small><span class="rides">${r.legs.filter(l=>l.mode!=='walking').map(legRow).join('')}</span>`;
}
async function measureTown(d){
 const w=townMove(d);if(!w||d.date<today_())return;const old=trips_[w.k],day=serviceDay(d.date);
 if(old&&old.at>Date.now()-FRESH&&!(day===d.date&&old.day!==d.date))return;
 try{const x=quickest(await tripPlan(w.a,w.b,{date:day,time:'09:00'}));keepLeg(w.k,{at:Date.now(),day,...(x?{min:x.min,legs:x.legs.map(({way,...l})=>l)}:{})});
  const e=$('#townmove');if(e&&e.dataset.k===w.k)e.innerHTML=townText(d)}catch{}
}
/* ---- mentions demandées par le service ---- */
const SOURCE='https://github.com/bapeuhtiste/carnet-de-voyage-public';
const worldCredits=()=>T.country||T.days.some(d=>d.city||d.steps.some(x=>placed(x)&&!inLondon(x)))?' Transports en commun : <a href="https://transitous.org/sources/" target="_blank" rel="noopener">Transitous et ses sources</a>.':'';
