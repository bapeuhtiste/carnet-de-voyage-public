/* Liste d'envies (lieux gardés sans jour) et pause déjeuner. Utilise T, leg, schedule, form… des autres fichiers. */
const wishes=()=>T.wishes||[];
/* pour annuler : remet les jours et les envies ensemble */
const undoAll=()=>{const a=structuredClone(T.days),w=structuredClone(T.wishes);return()=>{T.days=a;if(w)T.wishes=w;else delete T.wishes;save();render()}};
const wishFields=o=>{for(const k of['time','meal','auto'])delete o[k];return o};
/* étape du jour la plus proche d'une envie, à un quart d'heure à pied environ */
function nearStep(d,w){
 if(!placed(w))return null;
 return d.steps.map((s,i)=>placed(s)&&!sleeps(s)&&s.cat!=='Transport'?{s,i,d,km:km(s,w)}:null).filter(x=>x&&x.km<=.95).sort((a,b)=>a.km-b.km)[0]||null;
}
/* une journée finie ne propose plus rien */
const dayOver=d=>d.date<sim||d.date===sim&&d.steps.length>0&&pastCount(d)===d.steps.length;
const nearDay=w=>T.days.filter(d=>!dayOver(d)).map(d=>nearStep(d,w)).filter(Boolean).sort((a,b)=>a.km-b.km)[0]||null;
const nearText=n=>`à ${n.km<.05?'deux pas':mins(Math.max(1,Math.round(n.km*1.3*13)))+' à pied'} de « ${n.s.name} »`;
const shortDay=x=>fr(x,{weekday:'long',day:'numeric'});
function wishBox(){
 return`<div class="wishes"><h2>Envies</h2>${wishes().length?wishes().map((w,i)=>{const n=nearDay(w);return`<button class="dayrow" data-a="wish" data-v="${i}">${thumb(w,'wide')}<span class="txt"><b>${esc(w.name)}</b><small>${n?esc(cap(shortDay(n.d.date))+', '+nearText(n)):placed(w)?'Loin de tes étapes pour l’instant':'Sans adresse'}</small></span></button>`}).join(''):'<p><small>Garde ici les lieux qui te tentent, sans choisir de jour.</small></p>'}<button class="plain" data-a="newwish">${ic('more',18)} Ajouter une envie</button><button class="plain" data-a="pastelist">${ic('paste',18)} Coller une liste de lieux</button></div>`;
}
/* envies proches des étapes d'une journée */
function dayWishes(d){
 if(dayOver(d))return'';const l=wishes().map((w,i)=>({w,i,n:nearStep(d,w)})).filter(x=>x.n).sort((a,b)=>a.n.km-b.n.km).slice(0,3);
 return l.length?`<div class="nearby"><h3>Envies tout près</h3>${l.map(({w,i,n})=>`<div class="hint"><span><b>${esc(w.name)}</b><small>${esc(cap(nearText(n)))}</small></span><button data-a="placewish" data-v="${i}" data-d="${d.date}">Ajouter</button></div>`).join('')}</div>`:'';
}
function wishSheet(i){
 const w=wishes()[i];if(!w)return;const n=nearDay(w),x={...w,g:{}};
 S.innerHTML=`<h2 tabindex="-1" autofocus>${esc(w.name)}</h2>${w.photo?`<div class="cover wishpic" data-p="${esc(w.photo.u)}"></div><span class="by">Photo : ${credit(w.photo)}</span>`:''}${[w.about,w.eat,w.tip,w.address].filter(Boolean).map(t=>`<p>${esc(t)}</p>`).join('')}${n?`<button class="big" data-a="placewish" data-v="${i}" data-d="${n.d.date}">Ajouter au ${shortDay(n.d.date)}</button><p><small>${esc(cap(nearText(n)))}</small></p>`:''}<h3>${n?'Ou un autre jour':'Quel jour ?'}</h3><div class="row">${T.days.filter(d=>d!==n?.d&&(d.date>=sim||T.days.at(-1).date<sim)).map(d=>`<button class="chip" data-a="placewish" data-v="${i}" data-d="${d.date}">${fr(d.date,{weekday:'short',day:'numeric'})}</button>`).join('')}</div><div class="row"><button data-a="editwish" data-v="${i}">${ic('edit',18)} Modifier</button>${placed(w)?`<a class="btn" target="_blank" rel="noopener" href="${esc(plansPage(x))}">Plans</a><a class="btn" target="_blank" rel="noopener" href="${esc(mapsPage(x))}">Google Maps</a>`:''}</div><button class="ghost danger" data-a="delwish" data-v="${i}">Retirer de mes envies</button><button class="ghost" data-a="close">Fermer</button>`;
 S.staying=null;S.showModal();S.scrollTop=0;photos();
}
/* l'envie se place juste après l'étape la plus proche, mais avant un trajet ou le retour à l'hôtel */
function placeWish(i,date){
 const d=T.days.find(x=>x.date===date),undo=undoAll(),w=T.wishes.splice(i,1)[0];if(!d||!w)return;
 const n=d.steps.map((s,k)=>placed(s)&&placed(w)&&typeOf(s)!=='move'?{k,km:km(s,w)}:null).filter(Boolean).sort((a,b)=>a.km-b.km)[0],k=n?n.k+1:slotFor(d.steps,w);
 d.steps.splice(k,0,w);if(S.open)S.close();sel=d.date;save();render();toast(`« ${w.name} » ajouté au ${fr(d.date)}.`,undo);
}

/* ---- pause déjeuner ---- */
const SHOPS=/tesco|\bco-?op\b|sainsbury|m&s|marks (&|and) spencer|waitrose|morrisons|\baldi\b|\blidl\b|\bspar\b|carrefour|monoprix|franprix/;
const isMeal=s=>s.cat==='Restaurant'||!!s.meal;
/* trou à midi : où tu seras, et à quelle heure */
function lunchGap(d){
 if(d.nolunch||d.date<sim||!d.steps.length||d.date===today_()&&nowMin()>14.5*60)return null;
 const t=schedule(d),end=k=>t[k]+stay(d.steps[k]);
 if(d.steps.some((s,k)=>isMeal(s)&&(norm(s.time)==='midi'||t[k]>=11*60&&t[k]<15*60)))return null;
 if(t[0]>12.5*60||end(d.steps.length-1)<13*60)return null;
 /* l'étape qui finit le plus près de 12 h 45 */
 let i=t.map((x,k)=>k).sort((a,b)=>Math.abs(end(a)-765)-Math.abs(end(b)-765))[0];if(Math.abs(end(i)-765)>120)return null;
 while(i<d.steps.length-1&&norm(d.steps[i+1].time)==='matin')i++;
 const s=d.steps[i];if(!placed(s)||s.cat==='Transport')return null;
 const to=d.steps[i+1];return{i,s,to:to&&placed(to)?to:null,at:Math.min(14*60,Math.max(12*60,Math.round(end(i)/15)*15))};
}
const shopName=()=>curOf()==='GBP'?'Tesco, Co-op…':'Supermarché';
function lunchBox(d){
 const g=lunchGap(d);return g?`<div class="lunch">${ic('food',22)}<div><b>Pas de pause déjeuner prévue</b><small>Vers ${clock(g.at)}, près de « ${esc(g.s.name)} »</small><div class="row"><button data-a="lunch" data-v="resto">Restaurant</button><button data-a="lunch" data-v="courses">${shopName()}</button><button class="plain" data-a="lunch" data-v="no">Pas besoin</button></div></div></div>`:'';
}
const wishActions={
 wish:(b,v)=>wishSheet(+v),
 newwish:()=>stepForm(T.days.find(x=>x.date===sel)||T.days[0],null,true),
 editwish:(b,v)=>{S.close();stepForm(T.days.find(x=>x.date===sel)||T.days[0],wishes()[+v],true)},
 placewish:(b,v)=>placeWish(+v,b.dataset.d),
 delwish:(b,v)=>{const undo=undoAll(),[w]=T.wishes.splice(+v,1);S.close();save();render();toast(`« ${w.name} » retiré.`,undo)},
 lunch:(b,v)=>{const d=T.days.find(x=>x.date===sel)||T.days[0],g=lunchGap(d);if(!g)return;
  if(v==='no'){const undo=undoAll();d.nolunch=true;save();render();return toast('Plus de rappel pour ce jour.',undo)}
  around={step:g.s,lat:g.s.lat,lng:g.s.lng,date:d.date,meal:g};aroundSheet();S.scrollTop=0;look(v)}
};
/* un lieu gardé depuis « Autour » apparaît dès que la fenêtre se ferme */
S.addEventListener('close',()=>{if(!S.open&&around?.changed&&T){around.changed=false;render()}});
