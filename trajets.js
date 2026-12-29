/* Temps de trajet et alertes. Utilise T, V, km, placed, hour, moment, checks… des autres fichiers.
   Marche : OSRM (FOSSGIS). Transports en commun : TfL à Londres, Transitous ailleurs (transports.js), sinon estimation. Une requête à la fois, résultats gardés. */
const FRESH=30*864e5;
let trips_={},run=0;try{trips_=JSON.parse(localStorage.getItem('trajets2'))||{};localStorage.removeItem('trajets')}catch{}
const near5=x=>(+x.lat).toFixed(4)+','+(+x.lng).toFixed(4),legKey=(a,b)=>near5(a)+'>'+near5(b)+moveKey();
/* moyens de transport du voyage : [clé, nom, détail, pictogramme, modes TfL]. Vélo et voiture sont exclus tant qu'on ne les choisit pas. */
const MOVES=[['tube','Métro','À Londres : métro et DLR','tube',['tube','dlr']],['bus','Bus','','bus',['bus','replacement-bus','coach']],['train','Train','À Londres : Overground, Elizabeth line et trains','tube',['overground','elizabeth-line','national-rail']],['tram','Tram','','tube',['tram']],['boat','Bateau','','boat',['river-bus']],['cable','Téléphérique','','cable',['cable-car']],['bike','Vélo','','bike'],['car','Taxi ou voiture','Durée avec circulation et attente estimées','car']];
const MOVES0=['tube','bus','train','tram','boat','cable'],WALKS=[10,15,25,40,60];
const moves=()=>Array.isArray(T?.moves)?T.moves:MOVES0,walkMax=()=>WALKS.includes(+T?.walk)?+T.walk:25;
const transitModes=()=>MOVES.filter(m=>m[4]&&moves().includes(m[0])).flatMap(m=>m[4]);
/* les durées gardées dépendent des choix ; rien n'est ajouté avec les choix de départ */
const moveKey=()=>{const l=MOVES.map(m=>m[0]).filter(k=>moves().includes(k)).join(),w=walkMax();return(l===MOVES0.join()&&w===25?'':`|${l}|${w}`)+(prefer()?'|'+prefer():'')};
/* façon de se déplacer : le plus rapide (par défaut), le moins de changements ou le moins de marche */
const PREFS=[['','Le plus rapide'],['direct','Le moins de changements'],['peu','Le moins de marche']],prefer=()=>['direct','peu'].includes(T?.prefer)?T.prefer:'';
const walkIn=l=>l.mode==='walk'?l.min:(l.legs||[]).reduce((n,x)=>n+(x.mode==='walking'?x.min:0),0);
/* durée « ressentie » d'un trajet, pour choisir et classer */
const wayCost=l=>{const n=ridesOf(l).length;return l.min+(prefer()==='direct'?20*Math.max(0,n-1):4*n)+(prefer()==='peu'?2*walkIn(l):0)};
const HOW={walk:'à pied',transit:'en transports',bike:'à vélo',car:'en taxi ou voiture'},HOWIC={walk:'walk',transit:'tube',bike:'bike',car:'car'},GMODE={walk:'walking',transit:'transit',bike:'bicycling',car:'driving'};
const linked=(a,b)=>!!a&&!!b&&placed(a)&&placed(b)&&km(a,b)<80;
const mins=m=>m<60?`${m} min`:`${Math.floor(m/60)} h ${m%60?String(m%60).padStart(2,'0'):''}`.trim();
function keepLeg(k,v){
 trips_[k]=v;const all=Object.entries(trips_);if(all.length>150)trips_=Object.fromEntries(all.sort((a,b)=>b[1].at-a[1].at).slice(0,120));
 try{localStorage.setItem('trajets2',JSON.stringify(trips_))}catch{}
}
/* à pied si c'est assez court, sinon le plus rapide des moyens choisis ; estimation à vol d'oiseau tant que rien n'est mesuré */
function autoLeg(a,b){
 const d=km(a,b)*1.3,r=trips_[legKey(a,b)],max=walkMax(),use=moves(),est=(m,mode)=>({min:Math.max(5,Math.round(m/5)*5),mode,walk:r?.walk}),l=[];
 const foot=r?.walk!=null?{min:r.walk,mode:'walk',geo:r.geo,sure:true}:est(d*13,'walk');
 if(r?.walk!=null?r.walk<=max:d*13<=max+1)return foot;
 if(r?.transit!=null)l.push({min:r.transit,mode:'transit',legs:r.legs,walk:r.walk,sure:true});
 else if(transitModes().length&&!r?.none)l.push(est(12+d*3,'transit'));
 if(use.includes('bike'))l.push(r?.bike?{min:r.bike.min,geo:r.bike.geo,mode:'bike',walk:r.walk,sure:true}:est(5+d*4,'bike'));
 if(use.includes('car'))l.push(r?.car?{min:r.car.min,geo:r.car.geo,mode:'car',walk:r.walk,sure:true}:est(8+d*3,'car'));
 const cost=x=>prefer()?wayCost(x):x.min,best=l.sort((x,y)=>cost(x)-cost(y))[0];
 return!best||r?.walk!=null&&cost(foot)<=cost(best)?foot:best;
}
/* trajet d'un lieu à l'autre : celui que l'utilisateur a gardé, sinon celui de l'app */
function leg(a,b){if(!linked(a,b))return null;return trying?.k===routeKey(a,b)?trying.l:myWay(a,b)||autoLeg(a,b)}
/* couleurs officielles des lignes TfL ; les claires prennent un texte foncé */
const LINES={bakerloo:'#b26300',central:'#dc241f',circle:'#ffc80a',district:'#007d32','hammersmith-city':'#f589a6',jubilee:'#838d93',metropolitan:'#9b0058',northern:'#000000',piccadilly:'#0019a8',victoria:'#039be5','waterloo-city':'#76d0bd',elizabeth:'#60399e',dlr:'#00afad',tram:'#5fb526',lioness:'#faa61a',mildmay:'#0077ad',windrush:'#ed1b00',weaver:'#823a62',suffragette:'#5bb972',liberty:'#5d6061'};
const MODES={bus:['Bus','#dc241f'],tube:['Métro','#0019a8'],dlr:['DLR','#00afad'],overground:['Overground','#ee7623'],'elizabeth-line':['Elizabeth line','#60399e'],'national-rail':['Train','#1c3f94'],tram:['Tram','#5fb526'],'river-bus':['Bateau','#039be5'],'cable-car':['Téléphérique','#734fa0'],coach:['Car','#5d6061'],funicular:['Funiculaire','#734fa0'],'replacement-bus':['Bus de remplacement','#dc241f']};
const LIGHT=['#ffc80a','#f589a6','#76d0bd','#faa61a','#5bb972'];
const lineColor=l=>l.color||LINES[l.id]||MODES[l.mode]?.[1]||'#5d6061';
const stopName=t=>String(t||'').replace(/\s+(Underground|DLR|Rail|Tram|Bus)?\s*(Station|Stop)$/i,'').replace(/\s*\(London\)$/,'').trim();
const lineName=l=>{const kind=MODES[l.mode]?.[0]||'Ligne';return l.name&&norm(l.name)!==norm(kind)?(l.mode==='bus'?'Bus ':l.name.length<5&&['tube','tram','national-rail','funicular'].includes(l.mode)?kind+' ':'')+l.name:kind};
function legRow(l){
 if(l.mode==='walking')return`<span class="ride"><span class="on-foot">${ic('walk',16)} ${mins(l.min)}</span></span>`;
 const c=lineColor(l),name=lineName(l);
 return`<span class="ride"><span class="ln" style="background:${c};color:${ink(c)}">${esc(name)}</span><span>${l.dir?`<b>Direction ${esc(l.dir)}</b>`:''}<small>${esc(l.from)} → ${esc(l.to)}</small><small>${l.stops?`${l.stops} arrêt${l.stops>1?'s':''} · `:''}${mins(l.min)}</small></span></span>`;
}
/* une ligne par trajet : durée et lignes prises ; le détail s'ouvre au toucher. Le prochain trajet du jour reste déplié : on a besoin de la direction */
const goingLeg=(a,b)=>{const d=curDay(),i=d.date===today_()&&timed(d)?nextIndex(d):-1;if(i>=0)return d.steps[i]===b&&before_(d,i)===a;const w=d.date===today_()&&homeSeg(d)==='go'?wayHome(d):null;return!!w&&w.from===a&&near5(w.to)===near5(b)};
const linePills=l=>{const r=ridesOf(l);return r.length?`<span class="lns">${r.map(x=>{const c=lineColor(x);return`<span class="ln" style="background:${c};color:${ink(c)}">${esc(lineName(x))}</span>`}).join('')}</span>`:''};
function legText(a,b){
 const l=leg(a,b);if(!l)return'';const open=l.legs&&goingLeg(a,b),foot=open&&l.mode!=='walk'&&l.walk!=null&&l.walk<=60?` (à pied : ${mins(l.walk)})`:'';
 return`<button class="plain topath" data-a="openhop">${ic(HOWIC[l.mode],18)} ${l.sure?'':'environ '}${mins(l.min)}${['bike','car'].includes(l.mode)?' '+HOW[l.mode]:''}${foot}${open?'':linePills(l)} ${ic('next',15)}</button>${open?`<span class="rides">${l.legs.map(legRow).join('')}</span>`:''}${l.mine?'<button class="plain minepath" data-a="openhop">Choisi par toi. <u>Changer</u></button>':''}`}
const hop=(a,b)=>linked(a,b)?`<div class="hop" data-leg="${legKey(a,b)}">${legText(a,b)}</div>`:'';
/* les horaires publiés s'arrêtent à quelques semaines : au-delà, on prend le même jour d'une semaine proche, hors fêtes */
function serviceDay(date){
 const today=iso(new Date());if(date>=today&&date<=add(today,10))return date;
 let d=add(today,1);while(day_(d).getDay()!==day_(date).getDay()||/-12-(2[4-9]|3\d)$|-01-0[12]$/.test(d))d=add(d,1);return d;
}
const inLondon=x=>+x.lat>51.28&&+x.lat<51.7&&+x.lng>-.56&&+x.lng<.34;
const thin=l=>{const n=Math.ceil(l.length/40);return l.filter((_,i)=>i%n===0||i===l.length-1).map(p=>p.map(x=>+x.toFixed(5)))};
async function json(u,ms=15000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(t)}}
async function road(kind,a,b){
 const r=(await json(`https://routing.openstreetmap.de/routed-${kind}/route/v1/${kind}/${+a.lng},${+a.lat};${+b.lng},${+b.lat}?overview=simplified&geometries=geojson`)).routes?.[0];
 return r&&{min:Math.max(1,Math.round(r.duration/60)),geo:thin(r.geometry.coordinates.map(([x,y])=>[y,x]))};
}
/* itinéraires de TfL ; only : seulement ces moyens de transport */
async function tflWays(a,b,day,time,only){
 const r=await json(`https://api.tfl.gov.uk/Journey/JourneyResults/${+a.lat},${+a.lng}/to/${+b.lat},${+b.lng}?date=${day.replace(/-/g,'')}&time=${time.replace(':','')}&timeIs=Departing&journeyPreference=${{direct:'LeastInterchange',peu:'LeastWalking'}[prefer()]||'LeastTime'}${only?'&mode='+only.join():''}`).catch(e=>{if(e.message==='404')return{};throw e});
 return(r.journeys||[]).filter(x=>x.legs.some(l=>l.mode.id!=='walking')&&(!only||x.legs.every(l=>l.mode.id==='walking'||only.includes(l.mode.id)))).map(x=>({mode:'transit',min:x.duration,legs:x.legs.map(l=>{const o=l.routeOptions?.[0]||{};let way;try{way=thin(JSON.parse(l.path.lineString))}catch{}
  return l.mode.id==='walking'?{mode:'walking',min:l.duration,way}:{mode:l.mode.id,min:l.duration,name:o.name||'',id:o.lineIdentifier?.id||'',sid:(/bus/.test(l.mode.id)&&l.departurePoint.individualStopId)||l.departurePoint.naptanId||'',io:/^(in|out)bound$/i.test(o.direction||'')?o.direction.toLowerCase():'',dir:(o.directions||[]).filter(Boolean).slice(0,2).map(stopName).join(' ou '),from:stopName(l.departurePoint.commonName),to:stopName(l.arrivalPoint.commonName),stops:l.path.stopPoints?.length||0,way}})}));
}
async function measure(a,b,date){
 const far=km(a,b),max=walkMax(),use=moves(),modes=transitModes(),out={at:Date.now(),walk:null,transit:null},pause=()=>new Promise(r=>setTimeout(r,1000));
 if(far<6){const r=await road('foot',a,b);if(r){out.walk=r.min;out.geo=r.geo}}
 if(out.walk!=null&&out.walk<=max)return out;
 for(const k of['bike','car'])if(use.includes(k)){await pause();const r=await road(k,a,b);
  /* le service donne une durée sans circulation ni attente */
  if(r)out[k]={min:k==='car'?Math.round(r.min*1.5)+5:r.min+3,geo:r.geo}}
 if(modes.length&&inLondon(a)&&inLondon(b)){
  out.day=serviceDay(date);
  const best=(await tflWays(a,b,out.day,moment(b)||'11:00',MOVES0.some(k=>!use.includes(k))?modes:null)).sort((x,y)=>wayCost(x)-wayCost(y))[0];
  if(!best)out.none=true;else{out.transit=best.min;out.legs=best.legs}
 }else if(modes.length)try{
  out.day=serviceDay(date);out.world=true;
  const x=quickest(await tripPlan(a,b,{date:out.day,time:moment(b)||'11:00'}));if(x){out.transit=x.min;out.legs=x.legs}
 }catch{out.at=Date.now()-FRESH+36e5}/* nouvel essai dans une heure */
 return out;
}
/* chaque journée part de l'hôtel, sauf la première (on arrive) : dernier hôtel placé des jours d'avant, sinon l'adresse du voyage */
const sleeps=x=>['Hôtel','Logement'].includes(x.cat);
function hotel(d){
 const n=T?.days.indexOf(d._of||d);if(!(n>0)||!d.steps.length||sleeps(d.steps[0]))return null;
 return nightOf(n-1);
}
const origin=d=>{const h=hotel(d);return h&&placed(h)?h:null};
/* première activité (après une étape « Départ de l'hôtel »), et heure fixée : la sienne, ou celle choisie pour débuter la journée */
const firstOf=l=>l[0]&&sleeps(l[0])?1:0;
const fixedTime=(d,i)=>hour(d.steps[i])||(d.start&&i===firstOf(d.steps)?d.start:'');
/* à l'aéroport deux heures avant le décollage */
const ahead=s=>s?.cat==='Transport'&&/^decollage/.test(norm(s.name))?120:0;
const prior=(d,i)=>i?d.steps[i-1]:origin(d);
/* complète les trajets de la journée affichée, puis met à jour textes, alertes et carte */
async function measureDay(d){
 const me=++run,pairs=d.steps.map((b,i)=>[prior(d,i),b]).filter(([a,b])=>linked(a,b)&&km(a,b)>.03),home=wayHome(d);if(home)pairs.push([home.from,home.to]);
 const soon=serviceDay(d.date)===d.date,fresh=r=>r&&r.at>Date.now()-FRESH&&!(soon&&r.day&&r.day!==d.date);
 /* trajets estimés avant que les horaires hors de Londres soient connus : à refaire */
 const guess=(a,b,r)=>r&&!r.world&&!r.none&&r.transit==null&&isWorld(a,b)&&transitModes().length&&!(r.walk!=null&&r.walk<=walkMax());
 for(const[a,b]of pairs.filter(([a,b])=>{const r=trips_[legKey(a,b)];return!fresh(r)||guess(a,b,r)})){
  if(me!==run)return;
  try{const k=legKey(a,b);keepLeg(k,await measure(a,b,d.date));
   V.querySelectorAll('[data-leg]').forEach(x=>{if(x.dataset.leg===k)x.innerHTML=legText(a,b)});if(me!==run)return;
   refreshAlerts(d);drawLegs()}catch{if(!navigator.onLine)return}
  await new Promise(r=>setTimeout(r,1000));
 }
 if(me===run){await measureTown(d);if(me!==run)return;lineStatus(d);lastRide(d);const y=lastNight();if(y&&onDay())lastRide(y)}
}

/* mentions des sources ; celles de TfL seulement pour un voyage à Londres */
const credits=()=>`<details class="sources"><summary>Sources : OpenStreetMap${T.days.some(d=>d.steps.some(x=>placed(x)&&inLondon(x)))?', TfL':''}${worldCredits()?', Transitous':''}</summary>`+'<p><small>Trajets à pied : © OpenStreetMap.'+(T.days.some(d=>d.steps.some(x=>placed(x)&&inLondon(x)))?' Transports à Londres : Powered by TfL Open Data. Contains OS data © Crown copyright and database rights 2016 and Geomni UK Map data © and database rights 2019.':'')+worldCredits()+' Durées indicatives. Horaires d’ouverture : © OpenStreetMap. <a href="'+SOURCE+'" target="_blank" rel="noopener">Code source et contact</a>.</small></p></details>';

/* état actuel des lignes utilisées aujourd'hui (TfL) */
const STATUS={'Minor Delays':'légers retards','Severe Delays':'gros retards','Part Closure':'en partie fermée','Planned Closure':'fermée','Closed':'fermée','Service Closed':'fermée pour le moment','Part Suspended':'en partie interrompue','Suspended':'interrompue','Reduced Service':'service réduit','Special Service':'service modifié','Bus Service':'remplacée par des bus'};
let lineNews={key:'',at:0,list:[]};
async function lineStatus(d){
 if(d.date!==iso(new Date()))return;
 const ids=[...new Set(d.steps.flatMap((b,i)=>leg(prior(d,i),b)?.legs||[]).map(l=>l.id).filter(x=>LINES[x]))].sort(),key=ids.join();
 if(!ids.length||lineNews.key===key&&lineNews.at>Date.now()-3e5)return;
 try{const r=await json(`https://api.tfl.gov.uk/Line/${key}/Status`);
  lineNews={key,at:Date.now(),list:r.flatMap(l=>{const bad=l.lineStatuses.filter(x=>x.statusSeverity<10||STATUS[x.statusSeverityDescription]);return bad.length?[`Ligne ${l.name} : ${[...new Set(bad.map(x=>STATUS[x.statusSeverityDescription]||'perturbée'))].join(', ')} en ce moment.`]:[]})};
  if(T?.days.includes(d)&&sel===d.date)refreshAlerts(d)}catch{}
}

/* alertes */
const STAY={Visite:60,Musée:120,Activité:90,Restaurant:75,Pause:45};
/* temps sur place : durée saisie, sinon estimation d'après le nom puis la catégorie */
const STAYS=[[/british museum|louvre|versailles|vatican|metropolitan museum|prado\b/,180],[/tour de londres|tower of london|\bzoo\b|aquarium|chateau de|castle/,150],[/musee|museum|galerie|gallery|\btate\b/,120],[/releve de la garde/,60],[/pont\b|bridge|\bplace\b|square|circus|piazza|plaza|statue|fontaine|big ben/,20],[/abbaye|abbey|cathedrale|cathedral|basilique|palais|palace/,75],[/eglise|church|chapelle/,30],[/camden|notting hill/,90],[/parc|park\b|jardin/,60]];
const guessStay=s=>['Restaurant','Transport'].includes(s.cat)||sleeps(s)?STAY[s.cat]??0:STAYS.find(([x])=>x.test(norm(s.name)))?.[1]??STAY[s.cat]??0;
const stay=s=>duration(s.duration)??guessStay(s);
const stayText=s=>{const g=duration(s.duration),m=g??guessStay(s);return m?`${g==null?'environ ':''}${mins(m)} sur place`:''};
/* réglage du temps sur place ; vide = estimation */
const stepper=(s,live='')=>`<div class="stepper"><button type="button" data-a="stay" data-v="-1" aria-label="Moins longtemps">−</button><input name="duration" value="${esc(s.duration)}" placeholder="environ ${mins(guessStay(s))}" data-est="${guessStay(s)}" ${live} autocomplete="off" aria-label="Temps sur place"><button type="button" data-a="stay" data-v="1" aria-label="Plus longtemps">+</button><button type="button" class="plain" data-a="stay" data-v="0">Estimation</button></div>`;
function changeStay(b,v){
 const f=b.closest('.stepper').querySelector('input'),m=duration(f.value)??+f.dataset.est;
 f.value=v==='0'?'':mins(v==='1'?m<30?m+5:(Math.floor(m/15)+1)*15:Math.max(5,m<=30?m-5:(Math.ceil(m/15)-1)*15));f.dispatchEvent(new Event('input',{bubbles:true}));
}
/* bilan d'une journée */
function dayTotal(d){
 /* temps de trajet, retour à l'hôtel compris ; le temps sur place se lit déjà dans les heures du titre */
 const w=homeOf(d),l=d.steps.map((s,i)=>leg(prior(d,i),s)).concat(w&&!w.listed?w.leg:[]).filter(Boolean),t=l.reduce((n,x)=>n+x.min,0),r=mins(Math.round(t/15)*15||t);
 return t?`${ic(l.every(x=>x.mode==='walk')?'walk':'tube',18)} <span class="sr">Environ </span>${r}<span class="sr"> de trajets</span>`:'';
}
/* « 1h30 », « 2 h », « 90 » ou « 45 min » */
function duration(t){const s=norm(t).replace(/\s/g,'');let m;if(m=s.match(/^(\d{1,2})h(\d{1,2})?(?:min|m)?$/))return+m[1]*60+ +(m[2]||0);if(m=s.match(/^(\d{1,3})(?:min|mn|m)?$/))return+m[1];return null}
const toMin=t=>+t.slice(0,2)*60+ +t.slice(3);
/* alertes d'une journée : {i:étape concernée, t:texte} ; sans i, elles valent pour toute la journée */
const dayAlerts=d=>alertsOf(d).map(x=>x.t);
function alertsOf(d){
 if(d.date<today_())return[];
 const out=[],push=(i,t)=>out.push({i,t});let last=-1,total=0;
 d.steps.forEach((s,i)=>{
  total+=stay(s)+(leg(prior(d,i),s)?.min||0);
  if(!fixedTime(d,i))return;
  if(last>=0){
   const a=d.steps[last],mine=fixedTime(d,i),his=fixedTime(d,last),gap=toMin(mine)-toMin(his),early=ahead(s);let travel=0,stay=0;
   for(let k=last;k<i;k++){travel+=leg(d.steps[k],d.steps[k+1])?.min||0;stay+=duration(d.steps[k].duration)||0}
   const names=`« ${s.name} » (${hm(mine)})`;
   if(gap<0)push(i,`${names} est placé après « ${a.name} » (${hm(his)}) : l’ordre est à revoir.`);
   else if(gap===0||gap<travel+stay+early)push(i,`${names} sera difficile à tenir : ${gap?mins(gap)+' seulement':'aucun écart'} après « ${a.name} » (${hm(his)})${travel+stay+early?`, pour ${[stay&&mins(stay)+' sur place',travel&&mins(travel)+' de trajet',early&&mins(early)+' d’avance à l’aéroport'].filter(Boolean).join(', ').replace(/, ([^,]*)$/,' et $1')}`:''}.`);
  }
  last=i});
 if(total>11*60)push(undefined,`Journée très chargée : environ ${Math.round(total/60)} h de visites et de trajets.`);
 return[...out,...hoursAlerts(d)];
}
/* met à jour les alertes, les horaires et les points des jours sans tout redessiner */
function refreshAlerts(d){
 const l=alertsOf(d);paintTips(d,l);
 V.querySelectorAll('[data-al]').forEach(p=>{const w=l.filter(x=>x.i===+p.dataset.al);p.hidden=!w.length;p.innerHTML=w.length?ic('alert',16)+' '+w.map(x=>esc(x.t)).join('<br>')+(!edit&&w.some(x=>x.late)&&movable(d).length>1?'<button data-a="opt">Voir d’autres ordres</button>':''):''});
 paintReturn(d);
 paintStart(d);
 const sum=$('#total');if(sum)put(sum,dayTotal(d));
 {const t=schedule(d);V.querySelectorAll('[data-at]').forEach(x=>{if(d.steps[+x.dataset.at])x.innerHTML=startAt(d,+x.dataset.at,t)})}
 V.querySelectorAll('[data-sub]').forEach(x=>{const s=d.steps[+x.dataset.sub];if(s)x.textContent=rowText(d,s)});
 V.querySelectorAll('.days [data-a=day],.dlist [data-a=openday]').forEach(b=>{const x=T.days.find(y=>y.date===b.dataset.v),e=b.querySelector('em');if(!x)return;const bad=alertsOf(x).length>0;if(bad&&!e)b.insertAdjacentHTML('beforeend','<em title="Alerte ce jour"></em>');else if(!bad&&e)e.remove()});
 if(onDay()){const x=curDay();V.querySelectorAll('[data-goto]').forEach(e=>{if(x.steps[+e.dataset.goto])e.textContent=goText(x,+e.dataset.goto)});/* les vrais temps de trajet changent aussi la phrase du haut */if(!edit)paintLead(x);tick()}
}
function dayWarn(d,l){
 const now=d.date===iso(new Date())&&lineNews.at>Date.now()-18e5?lineNews.list:[],all=[...now,...l.filter(x=>x.i==null).map(x=>x.t)];
 return all.length?`<div class="warn">${all.map(x=>`<p>${ic('alert',16)} ${esc(x)}</p>`).join('')}</div>`:'';
}
