/* Retour à l'hôtel le soir : trajet depuis la dernière étape et dernier départ des métros et trains (TfL à Londres, Transitous ailleurs). */
let returns={};try{returns=JSON.parse(localStorage.getItem('retours'))||{}}catch{}
/* hôtel de la nuit et lieu d'où l'on rentre ; rien le dernier jour ni si la journée finit par un trajet */
function wayHome(d){
 const n=T.days.indexOf(d);if(n<0||n===T.days.length-1||!d.steps.length)return null;
 const z=nightOf(n),h=placed(z)?z.step||z:null;
 let k=d.steps.length-1;const listed=sleeps(d.steps[k]);if(listed)k--;const from=d.steps[k];
 if(!h||!from||!placed(from)||sleeps(from)||from.cat==='Transport'||!linked(from,h)||km(from,h)<.03)return null;
 return{from,to:{...h,time:''},listed,k,leg:leg(from,h)};
}
const railModes=()=>transitModes().filter(m=>!['bus','replacement-bus','coach'].includes(m));
const returnKey=(d,w)=>legKey(w.from,w.to)+'@'+serviceDay(d.date);
/* sans réseau, les horaires déjà vus pour le même jour de la semaine servent encore */
const known=(d,w)=>{const p=legKey(w.from,w.to)+'@';return returns[returnKey(d,w)]||Object.entries(returns).find(([k])=>k.startsWith(p)&&day_(k.slice(p.length)).getDay()===day_(d.date).getDay())?.[1]};
/* minutes depuis le début de la soirée : 00:36 le lendemain vaut 1476 */
const nightMin=(t,day)=>toMin(t.slice(11,16))+(t.slice(0,10)>day?1440:0);
async function lastRide(d){
 const w=wayHome(d);if(!w||d.date<add(sim,-1)||w.leg.mode!=='transit'||!railModes().length)return;
 const world=isWorld(w.from,w.to);if(world&&!w.leg.sure)return;
 const k=returnKey(d,w);if(returns[k]?.at>Date.now()-7*864e5)return;
 const day=serviceDay(d.date),next=add(day,1),london=async(date,time,is,modes)=>((await json(`https://api.tfl.gov.uk/Journey/JourneyResults/${+w.from.lat},${+w.from.lng}/to/${+w.to.lat},${+w.to.lng}?date=${date.replace(/-/g,'')}&time=${time}&timeIs=${is}&mode=${modes.join()}`).catch(e=>{if(e.message==='404')return{};throw e})).journeys||[])
  .map(j=>({start:nightMin(j.startDateTime,day),min:j.duration,rides:j.legs.filter(l=>l.mode.id!=='walking').map(l=>({mode:l.mode.id,id:l.routeOptions?.[0]?.lineIdentifier?.id||'',name:l.routeOptions?.[0]?.name||'',at:nightMin(l.departureTime,day),from:stopName(l.departurePoint?.commonName)}))})).filter(j=>j.rides.length);
 const pickModes=m=>Object.fromEntries(Object.entries(worldModes()).filter(([,x])=>m.includes(x)||x==='funicular'&&m.includes('cable-car')));
 const there=async(date,time,is,m)=>{const l=await tripPlan(w.from,w.to,{date,time:time.slice(0,2)+':'+time.slice(2),arrive:is==='Arriving',modes:pickModes(m)}),tz=tzones[tzKey(w.to)]||tzones[tzKey(w.from)];
  return tz?l.map(j=>({start:nightMin(localTime(j.start,tz),day),min:j.min,rides:j.legs.filter(x=>x.mode!=='walking').map(({mode,name,color,at,from})=>({mode,id:'',name,color,from,at:nightMin(localTime(at,tz),day)}))})):[]};
 const ask=world?there:london,rail=world?pickModes(railModes()):1;if(world&&!Object.keys(rail).length)return;
 const v={at:Date.now()};
 try{
  v.last=(await ask(next,'0300','Arriving',railModes())).filter(j=>j.start>=20*60).sort((a,b)=>b.start-a.start)[0]||null;
  v.night=!!v.last&&v.last.start>=25.75*60; /* des métros circulent encore vers 2 h : service de nuit */
  if(v.last&&!v.night&&moves().includes('bus')){await new Promise(r=>setTimeout(r,500));const t=v.last.start+30;v.bus=(await ask(t>=1440?next:day,clock(t%1440).replace(':',''),'Departing',['bus'])).filter(j=>j.start<t+90).sort((a,b)=>a.min-b.min)[0]||null}
 }catch{return}
 returns=Object.fromEntries([[k,v],...Object.entries(returns).filter(x=>x[0]!==k)].slice(0,40));quiet('retours',returns);
 paintReturn(d);
}
/* 10 minutes de marge, arrondi aux 5 minutes d'avant */
const leaveBy=v=>Math.floor((v.last.start-10)/5)*5;
/* dernier départ du soir ; la ligne à prendre et le bus de nuit n'y sont que le soir même ou si la journée finit tard, jamais avec « short » */
function returnText(d,w=wayHome(d),short=false){
 if(!w)return'';const l=w.leg,v=l.mode==='transit'?known(d,w):null,t=schedule(d),end=t[w.k]+stay(d.steps[w.k]),r=v?.last?.rides[0];
 const line=r&&`<span class="ln" style="background:${lineColor(r)};color:${ink(lineColor(r))}">${esc(lineName(r))}</span>`,full=!short&&(d.date<=today_()||v?.last&&end>leaveBy(v)-90);
 return v?.night?`<small class="last"><b>Métro toute la nuit</b> sur ce trajet</small>`
  :v?.last?`<small class="last${end>leaveBy(v)?' red':''}"><b>Dernier ${{tube:'métro',dlr:'métro',tram:'tram','river-bus':'bateau','cable-car':'départ',funicular:'départ'}[r.mode]||'train'} : pars avant ${hm(leaveBy(v)%1440)}</b></small>${full?`<small>${line} à ${hm(r.at%1440)}${r.from?`, ${esc(r.from)}`:''}</small>`:''}${end>leaveBy(v)?'<small class="red">Ta journée risque de finir après.</small>':''}${full&&v.bus?`<small>Ensuite : bus ${esc(v.bus.rides.map(x=>x.name).join(' puis '))}, ${mins(v.bus.min)}</small>`:''}`
  :l.mode==='transit'&&isWorld(w.from,w.to)?'<small>Vérifie l’heure du dernier départ sur place.</small>':'';
}
const homeOf=d=>d.date<add(sim,-1)?null:wayHome(d);
/* le retour en carte, comme celles des étapes ; « more » : avec la ligne du dernier départ */
function returnRow(d,more){
 const w=homeOf(d);if(!w)return'';
 return`<div class="return" data-day="${d.date}"><div class="phead"><span class="thumb move">${ic('bed',26)}</span><div class="txt"><b>${w.listed?'Pour rentrer':'Retour à l’hôtel'}</b><span class="when"><span class="at" data-hometime="${d.date}">${homeTime(d,w)}</span><small>${travelText(w.leg)}</small></span><span class="rettxt" data-day="${d.date}" ${more?'':'data-short'}>${returnText(d,w,!more)}</span></div></div><span class="livebox" data-i="-1" hidden></span><div class="row"><a class="btn big" target="_blank" rel="noopener" href="${goto_(w.to,GMODE[w.leg.mode])}">Rentrer ${ic('out',20)}</a><button data-a="homeway">Le trajet</button><button data-a="aroundbed">Autour</button></div></div>`;
}
/* le retour, dernière station de la ligne ; si l'hôtel est déjà noté comme étape, seul le dernier départ s'ajoute */
const homeSeg=d=>d.date===today_()&&timed(d)&&nextIndex(d)<0&&nowIndex(d)<0?'go':'rest';
/* arrivée à l'hôtel : après la dernière étape, ou en partant maintenant si elle est déjà finie */
const homeTime=(d,w)=>{const now=nowMin(),t=d.date===today_()?Math.max(endOf(d),now):d.date===add(today_(),-1)&&now<360?now:endOf(d);return`<span class="sr">vers </span><b>${hm(Math.round((t+w.leg.min)/5)*5%1440)}</b>`};
const paintHome=()=>V.querySelectorAll('[data-hometime]').forEach(e=>{const d=T.days.find(x=>x.date===e.dataset.hometime),w=d&&wayHome(d);if(w)put(e,homeTime(d,w))});
function homeStop(d){
 const w=homeOf(d);if(!w)return'';const s=homeSeg(d),txt=`<span class="rettxt" data-day="${d.date}">${returnText(d,w)}</span>`;
 if(w.listed)return`<div class="way a-none homenote">${txt}</div>`;
 return`<div class="way a-${s}"><div class="hop" data-leg="${legKey(w.from,w.to)}" data-home data-day="${d.date}">${legText(w.from,w.to)}</div><span class="livebox" data-i="-1" hidden></span></div>
 <div class="item st homestop ${s==='go'?'go':''} a-${s} b-none"><i class="dot"></i><div class="stop"><span class="txt"><b>Retour à l’hôtel</b><span class="when"><span class="at" data-hometime="${d.date}">${homeTime(d,w)}</span></span>${txt}<button class="plain autbed" data-a="aroundbed">Autour de l’hôtel</button></span><span class="thumb move rond">${ic('bed',24)}</span></div>${s==='go'?`<a class="btn big" target="_blank" rel="noopener" href="${goto_(w.to,GMODE[w.leg.mode])}">Rentrer ${ic('out',20)}</a>`:''}</div>`;
}
function paintReturn(d){document.querySelectorAll('.rettxt').forEach(e=>{if(e.dataset.day===d.date)e.innerHTML=returnText(d,wayHome(d),'short'in e.dataset)});paintHome();paintPassing()}
/* entre minuit et 4 h, on rentre encore de la veille */
const lastNight=()=>{const d=nowMin()<240&&T.days.find(x=>x.date===add(sim,-1));return d&&wayHome(d)?d:null};
