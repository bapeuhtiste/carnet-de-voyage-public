/* Échanger deux journées : les visites changent de jour ; vols, trains et hôtels restent à leur date.
   Une réservation cochée reste aussi à sa date, sauf avis contraire. */
let trade=null;
const tradable=d=>d.date>=sim&&!(d.date===sim&&timed(d)&&pastCount(d)>0);
const tradeDays=d=>T.days.filter(x=>x!==d&&tradable(x)&&norm(baseOf(x)?.name||'')===norm(baseOf(d)?.name||'')&&[...x.steps,...d.steps].some(s=>typeOf(s)!=='move'));
const canTrade=d=>tradable(d)&&tradeDays(d).length>0;
const dated=s=>typeOf(s)!=='move'&&(s.booking||hour(s));
/* la journée host après l'échange, avec les visites de guest */
function traded(host,guest,stay_){
 const keep=s=>typeOf(s)==='move'||stay_.has(s),moves_=host.steps.filter(s=>typeOf(s)==='move'),first=host.steps.findIndex(s=>typeOf(s)!=='move'),last=host===T.days.at(-1);
 const at_=first>=0?host.steps.slice(0,first).length:last?firstOf(moves_):moves_.length,steps=[...moves_.slice(0,at_),...guest.steps.filter(s=>!keep(s)),...moves_.slice(at_)];
 for(const s of host.steps)if(stay_.has(s))insert(steps,s);
 const travels=x=>x.steps.some(s=>s.cat==='Transport'),out={...host,_of:host,steps,title:guest.title||''};delete out.start;const start=travels(host)?host.start:travels(guest)?'':guest.start;if(start)out.start=start;return out;
}
async function tradeSheet(d){
 const me=trade={d,trip:T,to:null,stay:new Set(),was:JSON.stringify(T.days)};paintTrade();if(!S.open)S.showModal();S.scrollTop=0;
 if(T.days.some(x=>x.steps.some(s=>hoursOf(s)?.h)))await loadHours().catch(()=>{});
 try{const p=await pointOf(d),l=[d,...tradeDays(d)].map(x=>x.date).filter(x=>Math.round((day_(x)-day_(sim))/864e5)<=15).sort();
  if(p&&l.length){const w=(await json(`https://api.open-meteo.com/v1/forecast?latitude=${+p.lat}&longitude=${+p.lng}&daily=precipitation_probability_max&timezone=auto&start_date=${l[0]}&end_date=${l.at(-1)}`)).daily;me.rain=Object.fromEntries(w.time.map((x,i)=>[x,w.precipitation_probability_max[i]]))}}catch{}
 if(trade===me&&S.open&&$('#trade'))paintTrade();
}
const rainOf=x=>{const r=trade.rain?.[x.date];return r==null?'':`pluie ${Math.round(r)} %`};
const dayName=x=>fr(x.date,{weekday:'long',day:'numeric'});
function paintTrade(){
 const{d,to}=trade,names=x=>x.steps.filter(s=>typeOf(s)!=='move').map(s=>esc(s.name)),y=S.scrollTop;
 if(!to){const l=tradeDays(d),other=T.days.some(x=>x!==d&&tradable(x)&&!l.includes(x)&&x.city&&norm(x.city)!==norm(baseOf(d)?.name||''));
  S.innerHTML=`<div id="trade"><h2 tabindex="-1" autofocus>Échanger le ${dayName(d)}</h2><p>Avec quel jour ?${rainOf(d)?` <small>Le ${dayName(d)} : ${rainOf(d)}.</small>`:''}</p>${l.map(x=>`<button class="info tradeday" data-a="tradeto" data-v="${x.date}"><span><b>${cap(dayName(x))}</b><small>${names(x).join(', ')||'Journée libre'}</small></span>${rainOf(x)?`<em>${rainOf(x)}</em>`:ic('next',18)}</button>`).join('')}${other?'<p><small>Les jours passés dans une autre ville ne sont pas proposés.</small></p>':''}<button class="ghost" data-a="close">Annuler</button></div>`;S.scrollTop=y;return}
 const pair=[traded(d,to,trade.stay),traded(to,d,trade.stay)],fixed=[d,to].flatMap(x=>x.steps.filter(dated).map(s=>({x,s})));
 const card=x=>{const t=schedule(x),al=hoursAlerts(x);return`<div class="choice"><h3>${cap(dayName(x))}${rainOf(x)?`, ${rainOf(x)}`:''}</h3>${x.steps.length?`<ol class="order">${x.steps.map((s,i)=>`<li><small>${fixedTime(x,i)||about5(t[i])}</small><b>${esc(s.name)}</b>${x._of.steps.includes(s)?'':'<em>déplacé</em>'}</li>`).join('')}</ol>`:'<p>Journée libre</p>'}${al.map(a=>`<p class="warn">${esc(a.t)}</p>`).join('')}</div>`};
 S.innerHTML=`<div id="trade"><h2 tabindex="-1" autofocus>Voilà ce que ça donne</h2>${pair.sort((a,b)=>a.date<b.date?-1:1).map(card).join('')}
 ${fixed.length?`<h3>À heure fixe ou à réserver</h3><p><small>Coche ce qui doit rester à sa date.</small></p><div class="staylist">${fixed.map(({x,s},i)=>`<label><span><b>${esc(s.name)}</b><small>${cap(dayName(x))}${hour(s)?` à ${hour(s)}`:''}${checks().includes(resa(x,s))?', réservé':s.booking?`, ${esc(s.booking)}`:''}</small></span><input type="checkbox" data-trade="${i}" ${trade.stay.has(s)?'checked':''}></label>`).join('')}</div>`:''}
 <button class="big" data-a="tradeok">Échanger ces deux journées</button><button class="ghost" data-a="tradeback">Choisir un autre jour</button></div>`;
 trade.fixed=fixed;trade.pair=pair;S.scrollTop=y;
}
S.addEventListener('change',e=>{const k=e.target.dataset?.trade;if(k==null||!trade?.fixed)return;const s=trade.fixed[+k].s;e.target.checked?trade.stay.add(s):trade.stay.delete(s);paintTrade();S.querySelector(`[data-trade="${k}"]`)?.focus({preventScroll:true})});
function doTrade(){
 const me=trade,{d,to}=me;if(!me?.pair)return;trade=null;S.close();if(T!==me.trip||JSON.stringify(T.days)!==me.was)return toast('Le programme a changé entre-temps. Recommence l’échange.');
 const undo=undoTrip(),from=new Map([d,to].flatMap(x=>x.steps.filter(s=>s.booking).map(s=>[s,resa(x,s)]))),done=checks(),swap=new Map();
 for(const p of me.pair){const x=p._of;x.steps=p.steps;x.title=p.title;if(p.start)x.start=p.start;else delete x.start;for(const s of x.steps){const old=from.get(s);if(old&&done.includes(old)&&old!==resa(x,s))swap.set(old,resa(x,s))}}
 if(swap.size)recheck(k=>swap.get(k)||k);edit=false;save();render();toast(`${cap(dayName(d))} et ${dayName(to)} échangés.${swap.size?' Pense à changer tes réservations.':''}`,undo);
}
const tradeActions={
 trade:()=>{const d=curDay();if(!canTrade(d))return toast('Aucun autre jour à échanger avec celui-ci.');tradeSheet(d)},
 tradeto:(b,v)=>{const x=T.days.find(y=>y.date===v),done=checks();trade.to=x;trade.stay=new Set([trade.d,x].flatMap(y=>y.steps.filter(s=>s.booking&&done.includes(resa(y,s)))));paintTrade();S.scrollTop=0;S.querySelector('h2').focus({preventScroll:true})},
 tradeback:()=>{trade.to=null;paintTrade();S.scrollTop=0},tradeok:doTrade,
};
