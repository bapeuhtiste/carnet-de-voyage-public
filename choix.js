/* Choisir son trajet : les autres façons d'aller d'un lieu au suivant, et celle qu'on garde pour ce voyage.
   T.routes = {'lieu>lieu': {at, mode, min, legs}} ; sans entrée, c'est le choix de l'app (autoLeg). */
const routeKey=(a,b)=>near5(a)+'>'+near5(b);
/* trajet en cours d'examen dans la fenêtre, pour recalculer les heures sans rien enregistrer */
let trying=null;
/* le voyage peut venir d'un autre membre : on ne reprend que des valeurs vérifiées */
const cleanRide=l=>{const t=x=>String(x??'').slice(0,80),n=x=>Math.max(0,Math.min(1440,Math.round(+x)||0));
 return{mode:t(l.mode),min:n(l.min),...(l.mode==='walking'?{}:{name:t(l.name),id:t(l.id),sid:t(l.sid),io:t(l.io),color:hexColor(String(l.color||'').slice(1)),dir:t(l.dir),from:t(l.from),to:t(l.to),stops:n(l.stops)}),
  way:Array.isArray(l.way)&&l.way.length>1&&l.way.length<200&&l.way.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))?l.way:undefined}};
const seenWays=new WeakMap();
const allowedRide=l=>l.mode==='walking'||transitModes().includes(l.mode)||l.mode==='funicular'&&moves().includes('cable');
/* le trajet gardé, s'il existe et si ses moyens de transport sont toujours acceptés */
function myWay(a,b){
 const c=T?.routes?.[routeKey(a,b)];if(!c||typeof c!=='object')return null;const r=trips_[legKey(a,b)],d=km(a,b)*1.3,walk=r?.walk,guess=(m,mode)=>({min:Math.max(5,Math.round(m/5)*5),mode,walk,mine:true});
 if(c.mode==='walk')return walk!=null?{min:walk,mode:'walk',geo:r.geo,sure:true,mine:true}:guess(d*13,'walk');
 if(c.mode==='bike'||c.mode==='car')return!moves().includes(c.mode)?null:r?.[c.mode]?{...r[c.mode],mode:c.mode,walk,sure:true,mine:true}:guess(c.mode==='bike'?5+d*4:8+d*3,c.mode);
 if(c.mode!=='transit'||!Array.isArray(c.legs)||!c.legs.length||!(+c.min>0))return null;
 let l=seenWays.get(c);if(!l)seenWays.set(c,l=c.legs.slice(0,12).filter(x=>x&&typeof x==='object').map(cleanRide));
 return l.some(x=>x.mode!=='walking')&&l.every(allowedRide)?{min:Math.min(1440,Math.round(+c.min)),mode:'transit',legs:l,walk,sure:true,mine:true}:null;
}
const ridesOf=l=>(l?.legs||[]).filter(x=>x.mode!=='walking');
/* deux trajets sont les mêmes s'ils prennent les mêmes lignes */
const wayId=l=>l.mode==='transit'?ridesOf(l).map(x=>x.mode+':'+norm(x.name)).join('|')||'transit':l.mode;
/* ---- autres options ---- */
const found=new Map();
async function otherWays(a,b,date){
 const day=serviceDay(date),time=moment(b)||'11:00',k=legKey(a,b)+day+time;if(found.has(k))return found.get(k);
 const modes=transitModes(),bus=moves().includes('bus')&&modes.some(m=>!['bus','coach','replacement-bus'].includes(m));let l=[],bad=0;
 if(!modes.length)return[];
 if(!isWorld(a,b)){
  const r=await Promise.allSettled([tflWays(a,b,day,time,MOVES0.some(k=>!moves().includes(k))?modes:null),...(bus?[tflWays(a,b,day,time,['bus'])]:[])]);
  l=r.flatMap(x=>x.value||[]);bad=r.filter(x=>x.status==='rejected').length;if(bad===r.length)throw r[0].reason;
 }else{
  l=(await tripPlan(a,b,{date:day,time})).map(x=>({mode:'transit',min:x.min,legs:x.legs}));
  if(bus&&!l.some(x=>ridesOf(x).every(y=>y.mode==='bus'))){await new Promise(r=>setTimeout(r,1000));try{l.push(...(await tripPlan(a,b,{date:day,time,modes:{BUS:'bus'}})).map(x=>({mode:'transit',min:x.min,legs:x.legs})))}catch{bad++}}
 }
 l=l.map(x=>({...x,walk:trips_[legKey(a,b)]?.walk,sure:true}));if(!bad)found.set(k,l);return l;
}
/* le choix de l'app d'abord, puis deux autres trajets en transports au plus (dont un en bus), puis la marche, le vélo, la voiture */
function listWays(a,b,more){
 const auto=autoLeg(a,b),mine=myWay(a,b),r=trips_[legKey(a,b)],out=[],has=new Set(),put=l=>{const k=l&&wayId(l);if(l&&!has.has(k)){has.add(k);out.push(l)}},cost=wayCost;
 if(auto.sure)put(auto);
 const l=more.filter(x=>!has.has(wayId(x))).sort((x,y)=>cost(x)-cost(y)),top=Math.min(...[...out,...l].map(x=>x.min),1440)*1.6+10,ok=l.filter(x=>x.min<=top),bus=ok.find(x=>ridesOf(x).every(y=>y.mode==='bus'));
 const n=out.length;if(bus&&!out.some(x=>x.mode==='transit'&&ridesOf(x).every(y=>y.mode==='bus')))put(bus);for(const x of ok)if(out.length<n+2)put(x);
 if(r?.walk!=null&&r.walk<=90)put({min:r.walk,mode:'walk',geo:r.geo,sure:true});
 for(const k of['bike','car'])if(moves().includes(k)&&r?.[k])put({...r[k],mode:k,walk:r.walk,sure:true});
 /* les cases gardent leur place : le trajet gardé ne s'ajoute que s'il n'est plus proposé */
 if(mine&&!has.has(wayId(mine)))out.splice(auto.sure?1:0,0,mine);
 return out;
}
const kindsOf=l=>[...new Set(ridesOf(l).map(x=>MODES[x.mode]?.[0]||'Ligne'))];
function wayTitles(l){
 const t=l.map(x=>x.mode==='walk'?'À pied':x.mode==='bike'?'Vélo':x.mode==='car'?'Taxi, voiture':ridesOf(x).length===1?lineName(ridesOf(x)[0]):(k=>k.length>2?'Transports':k.map((y,i)=>i?y.toLowerCase():y).join(' et '))(kindsOf(x)));
 return t.map((x,i)=>t.filter(y=>y===x).length>1&&l[i].legs?ridesOf(l[i]).map(lineName).join(', '):x);
}
const lengthOf=g=>g?.length>1?g.slice(1).reduce((n,p,i)=>n+km({lat:g[i][0],lng:g[i][1]},{lat:p[0],lng:p[1]}),0):0;
const changes=l=>{const n=ridesOf(l).length;return n>1?`${n-1} changement${n>2?'s':''}`:n===1?'direct':''};
const wayNote=l=>l.mode==='transit'?changes(l):(x=>x?`${x.toFixed(1).replace('.',',')} km`:'')(lengthOf(l.geo));
const wayIcon=l=>l.mode==='transit'?ridesOf(l).every(x=>x.mode==='bus'||x.mode==='coach')?'bus':'tube':HOWIC[l.mode];
function wayCards(l,on){
 const t=wayTitles(l);return`<div class="waypick n${l.length}" role="group" aria-label="Choisir le trajet">${l.map((x,i)=>`<button data-a="tryway" data-v="${i}" aria-pressed="${i===on}"><span>${ic(wayIcon(x),17)} ${esc(t[i])}</span><b>${mins(x.min)}</b><small>${wayNote(x)}</small></button>`).join('')}</div>`;
}
/* ---- fenêtre ---- */
let wayView=null;
function routeSheet(d,a,b,i,on=-1){
 if(!leg(a,b))return;const me=wayView={d,a,b,i,on,list:null,state:'wait',sel:''};
 S.innerHTML='<div id="wayview"></div>';paintWay();S.staying=null;if(!S.open)S.showModal();S.scrollTop=0;S.querySelector('.here')?.scrollIntoView({block:'nearest'});
 loadWays(me);
}
const wayOpen=me=>wayView===me&&S.open&&!!$('#wayview');
async function loadWays(me){
 const{a,b,d}=me,stop=s=>{if(!wayOpen(me))return;me.list=listWays(a,b,me.more||[]);me.state=s;paintWay();livePass()};me.state='wait';
 if(!navigator.onLine)return stop('off');
 try{
  if(!trips_[legKey(a,b)]||!autoLeg(a,b).sure){const v=await measure(a,b,d.date);if(!T?.days.includes(d))return;keepLeg(legKey(a,b),v);refreshAlerts(d);drawLegs()}
  me.more=await otherWays(a,b,d.date);stop('ok');
 }catch(e){console.warn(e);stop(navigator.onLine?'bad':'off')}
}
const shownWay=me=>me.list?.find(x=>wayId(x)===me.sel)||leg(me.a,me.b);
function paintWay(){
 const me=wayView,{d,a,b,i,list,state}=me,l=shownWay(me),now=leg(a,b),same_=wayId(l)===wayId(now),k=list?list.findIndex(x=>wayId(x)===wayId(l)):-1,focus=S.contains(document.activeElement)&&document.activeElement.dataset?.a==='tryway';
 const pick=list?.length>1?wayCards(list,k):state==='wait'?`<div class="waywait">${waitM('Je cherche les autres trajets…')}</div>`:'';
 const note=state==='off'?'Sans connexion, je ne peux pas chercher d’autres trajets.':state==='bad'?'Les autres trajets ne répondent pas pour l’instant.':state==='ok'&&list.length<2?'Pas d’autre trajet intéressant ici.':'';
 $('#wayview').innerHTML=`<h2 tabindex="-1" autofocus>${esc(b.name)}</h2><p class="rsum"><b>${l.sure?'':'Environ '}${l.sure?cap(travelText(l)):travelText(l).replace(/^environ /i,'')}</b>${changes(l)?', '+changes(l):''}<small>Depuis « ${esc(a.name)} ». ${i>=0?routeTimes(d,i,l):''}</small></p>
 ${pick}${note?`<p><small>${note}</small></p>`:''}${state==='bad'?'<button data-a="moreways">Réessayer</button>':''}
 ${l.legs?.length?`<ol class="route">${l.legs.map((x,k)=>routeRow(x,k,l.legs,b.name,same_&&!me.sel?me.on:-1)).join('')}</ol>`:''}
 ${same_?`<a class="btn big" target="_blank" rel="noopener" href="${goto_(b,GMODE[l.mode])}"><span>Y aller</span>${ic('out',20)}</a>`:'<button class="big" data-a="keepway">Garder ce trajet</button>'}${T.city||T.country?`<button class="plain" data-a="moves">${ic('sort',18)} ${prefer()?PREFS.find(x=>x[0]===prefer())[1]:'Mes préférences de trajet'}</button>`:''}<button class="ghost" data-a="close">Fermer</button>`;
 paintPassing();if(focus)S.querySelector('[data-a=tryway][aria-pressed=true]')?.focus({preventScroll:true});
}
/* enregistre le choix ; reprendre celui de l'app efface l'entrée */
function keepWay(){
 const me=wayView,{a,b}=me,l=shownWay(me),k=routeKey(a,b),before=T.routes&&structuredClone(T.routes),put=r=>{if(r&&Object.keys(r).length)T.routes=r;else delete T.routes;save();render();const d=curDay(),p=pickOf(d);if(p>=0&&map)showPin(d,p)},next={...T.routes};
 delete next[k];if(wayId(l)!==wayId(autoLeg(a,b)))next[k]=JSON.parse(JSON.stringify({at:Date.now(),mode:l.mode,...(l.mode==='transit'?{min:l.min,legs:l.legs.map(({at,...x})=>x)}:{})}));
 const old=Object.entries(next);S.close();
 put(old.length>80?Object.fromEntries(old.sort((x,y)=>(y[1].at||0)-(x[1].at||0)).slice(0,60)):next);
 toast(`Trajet gardé : ${travelText(leg(a,b))}.`,()=>put(before));
}
/* le trajet touché dans la Ligne : on retrouve la journée d'après ses deux lieux */
function openHop(k){
 for(const d of new Set([curDay(),...T.days])){const i=d.steps.findIndex((s,j)=>{const a=prior(d,j);return a&&linked(a,s)&&legKey(a,s)===k});if(i>=0)return routeSheet(d,prior(d,i),d.steps[i],i)}
}
const wayActions={
 tryway:(b,v)=>{wayView.sel=wayId(wayView.list[+v]);paintWay()},keepway:keepWay,moreways:()=>{wayView.state='wait';paintWay();loadWays(wayView)},
 openhop:b=>b.closest('[data-home]')?wayActions.homeway(b):openHop(b.closest('[data-leg]').dataset.leg),
 homeway:b=>{const d=T.days.find(x=>x.date===b.closest('[data-day]').dataset.day),w=d&&wayHome(d);if(w)routeSheet(d,w.from,w.to,-1)},
};
