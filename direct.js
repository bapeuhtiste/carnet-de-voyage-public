/* Prochains passages, le jour même : temps réel de TfL à Londres, Transitous ailleurs (temps réel là où le réseau le publie, sinon horaire prévu).
   Seulement pour le trajet à faire maintenant, et tant que l'app est à l'écran. */
const passing=new Map(),stopsOf=new Map();
const sameLine=(x,r)=>norm(x)===norm(r.name);
/* arrêt de départ inconnu (trajet gardé par une ancienne version) : retrouvé en redemandant le même itinéraire */
async function withStops(a,b,date,l){
 if(ridesOf(l).every(r=>r.sid))return l;const k=routeKey(a,b)+wayId(l);
 if(!stopsOf.has(k))stopsOf.set(k,await otherWays(a,b,date).then(w=>w.find(x=>wayId(x)===wayId(l))||null).catch(()=>null));
 return stopsOf.get(k)||l;
}
const passKey=r=>r.sid+'|'+(r.id||r.name)+'|'+(r.io||r.dir);
async function askPassing(r,world){
 const k=passKey(r),old=passing.get(k);if(old&&Date.now()-old.asked<(world?55e3:28e3))return;
 passing.set(k,{at:0,list:[],...old,asked:Date.now()});let l;
 if(world)l=((await json('https://api.transitous.org/api/v5/stoptimes?'+new URLSearchParams({stopId:r.sid,time:new Date().toISOString(),n:40}))).stopTimes||[])
  .filter(x=>!x.cancelled&&!x.tripCancelled&&!x.place?.cancelled&&sameLine(worldName(x),r)&&(x.place?.stopId===r.sid||norm(worldDir(x))===norm(r.dir))).map(x=>({t:Date.parse(x.place.departure||x.place.scheduledDeparture),real:!!x.realTime,to:worldDir(x)}));
 else l=(await json(`https://api.tfl.gov.uk/Line/${encodeURIComponent(r.id)}/Arrivals/${encodeURIComponent(r.sid)}`)).filter(x=>!r.io||x.direction===r.io).map(x=>({t:Date.parse(x.expectedArrival),real:true,to:stopName(x.towards||x.destinationName).replace(/ via .*$/i,'')}));
 passing.set(k,{asked:Date.now(),at:Date.now(),list:l.filter(x=>x.t>0).sort((x,y)=>x.t-y.t)});
}
/* passages encore à venir ; une réponse de plus de trois minutes ne vaut plus rien */
const nextPass=r=>{const x=passing.get(passKey(r));return x&&x.at>Date.now()-18e4?x.list.filter(y=>y.t>Date.now()-15e3&&y.t<Date.now()+90*6e4).slice(0,3):[]};
const inMin=t=>Math.max(0,Math.floor((t-Date.now())/6e4));
function passText(r,full,walk){
 const l=r?.sid?nextPass(r):[];if(!l.length)return'';const[a,...z]=l.map(x=>inMin(x.t)),c=lineShade(r),real=l[0].real,to=[...new Set(l.map(x=>x.to).filter(Boolean))];
 return`<i class="beacon${real?' on':''}"></i><span>${full?'':`<span class="ln" style="background:${c};color:${ink(c)}">${esc(lineName(r))}</span> `}<b>${a?`Dans ${mins(a)}`:'Maintenant'}</b>${z.length?`, puis ${z.map(mins).join(' et ')}`:''}<small>${real?'En direct':'Horaire prévu'}${full?to.length>1?` : ${l.map(x=>esc(x.to)).join(', ')}`:'':r.from?`, à ${esc(r.from)}${walk>1?` (${mins(walk)} à pied)`:''}`:''}</small></span>`;
}
/* trajet à faire maintenant : celui de la prochaine étape, puis le retour à l'hôtel */
function liveLeg(){
 if(!T||T.days.every(d=>d.date!==today_()))return null;const d=T.days.find(x=>x.date===today_());if(!timed(d))return null;const i=nextIndex(d);
 if(i<0){const w=wayHome(d);return w&&w.leg.legs?{d,a:w.from,b:w.to,i:-1,l:w.leg}:null}
 const a=before_(d,i),b=d.steps[i],l=a&&leg(a,b);return l?.legs&&schedule(d)[i]-ahead(b)-l.min-nowMin()<=45?{d,a,b,i,l}:null;
}
function liveView(){
 const g=liveLeg();if(!g)return null;const w=wayView&&S.open&&$('#wayview')&&wayView.d===g.d&&routeKey(wayView.a,wayView.b)===routeKey(g.a,g.b)?wayView:null;
 return{...g,sheet:!!w,l:w?shownWay(w):g.l};
}
function paintPassing(g=liveView()){
 const l=g&&ridesOf(stopsOf.get(routeKey(g.a,g.b)+wayId(g.l))||g.l)||[],put_=(e,h)=>{if(e._h!==h){e._h=h;e.innerHTML=h;e.hidden=!h}};
 V.querySelectorAll('.livebox').forEach(e=>{const x=+e.dataset.i;put_(e,g&&!g.sheet&&(x===g.i)?passText(l[0],false,g.l.legs?.[0]?.mode==='walking'?g.l.legs[0].min:0):'')});
 S.querySelectorAll('.livebox').forEach(e=>put_(e,g?.sheet?passText(l[+e.dataset.ride],true):''));
}
let passBusy=false;
async function livePass(){
 if(document.hidden||!T||!onDay()&&!S.open)return;const g=liveView();paintPassing(g);if(!g||passBusy||!navigator.onLine||S.open&&!g.sheet)return;
 passBusy=true;try{const world=isWorld(g.a,g.b),l=ridesOf(await withStops(g.a,g.b,g.d.date,g.l)).filter(r=>r.sid&&(world||r.id)).slice(0,g.sheet?3:1);
  for(const r of l){await askPassing(r,world).catch(()=>{});paintPassing();if(world&&l.length>1)await new Promise(x=>setTimeout(x,1000))}}finally{passBusy=false}
}
setInterval(livePass,10000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)livePass()});
